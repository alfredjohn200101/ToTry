// ToTry — AI Proxy with multi-provider fallback chain + web search
// Text: Gemini (free) → Groq (free) → OpenRouter (free) → Anthropic (paid, last resort)
// Vision: Gemini → OpenRouter → Mistral → Cloudflare (never NVIDIA — see MODELS)
// web_search:true → routes to a search-capable path (Gemini grounding / OpenRouter :online)
// Hevy proxy: action:'hevy'
//
// Secrets: GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, ANTHROPIC_API_KEY (any missing = skipped)
// Optional: AI_PROVIDER_ORDER, GEMINI_MODEL, GROQ_MODEL, OPENROUTER_MODEL, ANTHROPIC_MODEL,
//           OPENROUTER_SEARCH_MODEL, OPENROUTER_VISION_MODEL, GEMINI_VISION_MODEL,
//           DAILY_LIMIT_PER_USER, RATE_LIMIT_DISABLED,
//           GUEST_DAILY_LIMIT_PER_IP (default 100), GUEST_DAILY_LIMIT_TOTAL (default 1000),
//           GUEST_KEY_SALT (defaults to the service key; salts the guest bucket hash)
// Metering reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, which Supabase sets for every function.
// Identity reads SUPABASE_URL too (the published signing keys, /auth/v1/.well-known/jwks.json) and
// SUPABASE_ANON_KEY (only to ask /auth/v1/user about a token that is not ES256) — see verifyAccessToken.
// The guest meter needs supabase/migrations/20261123_ai_guest_usage.sql APPLIED FIRST — without it
// the RPC is missing and checkGuestLimit() fails open, exactly as checkRateLimit() does.
//
// ── WHY THIS FILE IS NOW IN THE REPO (17 Aug 2026) ──────────────────────────────────────────────
// It wasn't. The function powering the app's entire AI layer existed only as a deployed artefact, so
// it could not be reviewed, diffed or fixed. It was copied in here verbatim and then patched below.
//
// WHAT WAS BROKEN, found by probing the live endpoint:
//   groq        404  "The model `llama-3.3-70b-versatile` does not exist or you do not have access"
//   openrouter  404  "This model is unavailable for free"
// Both hardcoded model IDs had been retired by their vendors. Checked OpenRouter's public model list
// (no auth needed): meta-llama/llama-3.3-70b-instruct:free, openai/gpt-4o-mini:online AND
// google/gemini-2.0-flash-exp:free are ALL gone — so OpenRouter was dead for text, for web search and
// for vision. Gemini still worked, so nobody noticed: the app was one provider deep with a paid
// Anthropic backstop, and the meal-photo and search paths had no fallback at all.
//
// THE ROOT CAUSE is not the specific IDs — it is that one hardcoded model ID per provider makes every
// vendor retirement a permanent, silent outage of that whole provider. So each provider now takes a
// LIST of candidate models and tries them in order: a retirement costs one entry, not the provider.
// Env overrides still win, and are still a single value, so nothing about configuration changes.
// ────────────────────────────────────────────────────────────────────────────────────────────────

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, accept, accept-language, content-language, x-supabase-api-version",
  "Access-Control-Max-Age": "86400",
};

// Free first, paid last — anthropic is the only one that costs money and it stays at the back.
// Verified live on 1 Sep 2026: gemini, groq and openrouter all answer; mistral and cloudflare are
// standing free tiers awaiting a key and SKIP silently until one is set, so adding them costs an
// unconfigured deploy nothing at all.
const DEFAULT_ORDER = ["gemini", "groq", "openrouter", "mistral", "cloudflare", "anthropic"];
// ONLY THESE TWO CAN ACTUALLY SEARCH — Gemini through google_search grounding, OpenRouter through its
// ":online" model suffix. The others answer from training data, which for "what is in this dish" is
// still a useful answer and is why they belong at the BACK of a web-search request rather than nowhere:
// the old list was ["gemini","openrouter","anthropic"], so a bad afternoon at the two searchers fell
// straight to the one provider that costs money and currently has no credit, while four working free
// providers sat unused. The caller is told which it got — see `grounded` below — because an answer
// composed from memory must not be presented as one looked up. This list decides the ORDER only;
// whether a particular answer was looked up is decided by evidence in that answer (searchGrounded,
// callOpenRouter), because being able to search is not the same as having searched.
const SEARCH_CAPABLE = ["gemini", "openrouter"];

// Candidate models per provider, tried in order. First entry is the preferred one.
// An env override (GROQ_MODEL etc.) replaces the whole list with that single value.
const MODELS = {
  // RE-READ AGAINST GOOGLE'S OWN DEPRECATIONS PAGE, 19 Nov 2026. gemini-2.5-flash shuts down on
  // 1 Dec 2026 ("API requests to gemini-2.5-flash will automatically route to gemini-3.5-flash-lite"),
  // and gemini-2.0-flash was shut down on 1 Jun 2026 — so the second candidate here had been dead for
  // six months and Gemini had ONE live id. 3.5-flash-lite leads because it is Google's own named
  // replacement and the model the API would route to anyway; 3.6-flash is the second live id.
  // 2.5-flash stayed LAST as a safety net until its shutdown, and LEFT THIS LIST AND geminiVision ON
  // 2 DEC 2026, the day after Google removed it (the search list below dropped it the same day). A
  // removed id is a 404 or a duplicate 3.5-flash-lite call — a full round trip on every request that
  // reaches the end of the list, buying nothing. geminiThinking() still gives a 2.x id a budget, so a
  // GEMINI_MODEL pin to one keeps a valid request shape.
  gemini:      ["gemini-3.5-flash-lite", "gemini-3.6-flash"],
  // WEB SEARCH ONLY, 2.5-flash FIRST (23 Nov 2026). Google's pricing page lists "Grounding with Google
  // Search: Free tier Not available" for gemini-3.5-flash-lite and gemini-3.6-flash, and "Free of
  // charge, up to 500 RPD" for gemini-2.5-flash, and this key is on the free tier. Driven with 3.x
  // refusing search, the list above sent every lookup to two models that cannot search before the one
  // that can (`burned` named both). Until 2.5-flash shuts down on 1 Dec 2026 it is the only Gemini id
  // that grounds here; after that Google routes it to 3.5-flash-lite, and `grounded` (searchGrounded)
  // reports whatever actually happened rather than assuming. Text and vision keep the list above.
  // 2.5-flash LEFT THIS LIST ON 2 DEC 2026, the day after its shutdown. Driven with it answering 404
  // and 3.x answering with no groundingMetadata, every lookup spent a round trip on the removed id and
  // came back ungrounded from 3.5-flash-lite, and because the chain kept the first text it got,
  // OpenRouter's ":online" model — the one searcher left on a free key — was never asked. Asking for
  // the removed id is either a 404 or a duplicate 3.5-flash-lite call; neither can search here. An
  // ungrounded Gemini answer is now a SOFT MISS (see the handler), so the chain looks again before
  // settling on it.
  geminiSearch: ["gemini-3.5-flash-lite", "gemini-3.6-flash"],
  // Groq retires model IDs regularly and its model list needs an API key, so this cannot be verified
  // from outside. Several current candidates are listed; whichever answers first wins, and the
  // `attempts` array in the response names it, so the winner is observable without guessing.
  // qwen/qwen3-32b was dropped on 28 Aug 2026 — the LIVE proxy returned
  //   404 "The model `qwen/qwen3-32b` does not exist or you do not have access to it"
  // so it is a wasted attempt on the way to the next provider. The four below are untried against a
  // key from here; whichever answers first wins and `attempts` in the response names it.
  // PROBED LIVE 2 Sep 2026 against a real key: groq answered on openai/gpt-oss-120b having BURNED
  // llama-3.1-8b-instant and llama-3.3-70b-versatile first — two dead candidates on the front of the
  // list, so every groq call was paying two wasted round trips before it said anything. The provider
  // was working the whole time and nothing surfaced the cost; the `burned` field added the day before
  // is what made it visible. The two are kept at the back rather than deleted, because a vendor
  // reinstating a model is at least as common as retiring one, and a candidate that never fires is
  // free while a missing one is a provider that cannot recover.
  // THAT REASONING EXPIRED (19 Nov 2026). Groq's own deprecations page shut llama-4-scout down on
  // 17 Jul 2026 and llama-3.3-70b-versatile / llama-3.1-8b-instant on 16 Aug 2026, naming
  // openai/gpt-oss-120b and openai/gpt-oss-20b as the replacements. A SHUT-DOWN id is not a vendor
  // pausing a model, and keeping three of them meant three dead round trips every time gpt-oss-120b
  // returned 429, before the chain moved on to the next provider.
  groq:        ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
  // Re-measured 19 Nov 2026 against OpenRouter's public /api/v1/models/{id}/endpoints: the nemotron
  // id has ZERO endpoints, so it was a dead candidate between two live ones. Both gemma ids have one
  // endpoint each, served by Google AI Studio — which means OpenRouter is NOT independent of Google
  // for text, and a Google outage can take both legs. That is a known cost, not a fix.
  openrouter:  ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free"],
  anthropic:   ["claude-haiku-4-5-20251001"],
  // Mistral La Plateforme — a STANDING free tier, no card, verified 1 Sep 2026 against the vendor's
  // own console docs. Pixtral is NOT here on purpose: both pixtral ids were retired (12b on 31 Dec
  // 2025, large on 31 May 2026) and shipping one would be a wasted candidate on the way past.
  // mistral-small-2603 first because it is the one that actually answered when probed live on
  // 1 Sep 2026 — ministral-8b-2512 failed and the list fell through to it, which is the list working
  // as designed but costs a round trip on every call until the order is corrected.
  mistral:     ["mistral-small-2603", "ministral-14b-2512", "ministral-8b-2512"],
  // PROBED LIVE 1 Sep 2026 with a real key: every one of ministral-14b / ministral-8b / mistral-large
  // returned 403 "This model is not available in your subscription tier". Mistral's vision models are
  // NOT on the free tier, whatever their capability pages say — capability and entitlement are
  // different questions and only a real key answers the second. One candidate remains, because
  // mistral-small-2603 is the id proven available on this key for text and Mistral Small is multimodal:
  // if it answers, vision stays free here; if not it costs ONE round trip instead of three before the
  // chain moves on.
  // CONFIRMED LIVE 2 Sep 2026: mistral-small-2603 IS multimodal and IS on the free tier — it read a
  // real 192x192 png and answered "ToTry by Alfred John logo". The ministral/mistral-large vision ids
  // all return 403 "not available in your subscription tier", so capability and ENTITLEMENT are
  // different questions and only a real key answers the second. One candidate, and it is the right one.
  mistralVision: ["mistral-small-2603"],
  // Cloudflare Workers AI — 10,000 Neurons/day, standing, resets 00:00 UTC, and on the Free plan it
  // HARD STOPS rather than billing. Two secrets, because the account id lives in the URL.
  cloudflare:  ["@cf/google/gemma-4-26b-a4b-it", "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
                "@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.1-8b-instruct"],
  // llama-3.2-11b-vision is deliberately absent: it needs a one-time {"prompt":"agree"} licence
  // handshake before it will answer, which would fail closed on a fresh key with no way to tell why.
  // qwen FIRST: probed live with a real 192x192 png, gemma-4-26b-a4b-it failed and qwen3.8-27b
  // answered ("Black app icon with gold ToTry text"). The `burned` field is what surfaced that — the
  // provider was working and quietly losing a candidate on every single call.
  cloudflareVision: ["@cf/qwen/qwen3.8-27b", "@cf/google/gemma-4-26b-a4b-it"],
  // NVIDIA NIM WAS HERE, AS THE LAST LINK OF THE VISION CHAIN, UNTIL 19 NOV 2026 — DO NOT RE-ADD IT.
  // NVIDIA's API Trial terms forbid production use and personal or health data, and this chain sends
  // photos: a form check is a picture of the person's body, a scale screenshot carries their weight.
  // A free pool is not free if the terms forbid the data in it. Its model list, its caller and its
  // place in the chain are all gone, so no request can reach integrate.api.nvidia.com however the
  // secrets are set — `npm run test:edge` drives that with NVIDIA_API_KEY and a pin both present.
  // Vision needs image input support. Verified 19 Nov 2026: 3.5-flash-lite accepts image input
  // (Google's model page, 65,536 output tokens), and both gemma ids list "image" among their input
  // modalities on OpenRouter. Same order and same reasons as the text list above, and 2.5-flash left
  // here on 2 Dec 2026 with it. The nemotron vision id has ZERO endpoints on OpenRouter (measured
  // 19 Nov 2026), so it is gone from here too.
  geminiVision:     ["gemini-3.5-flash-lite", "gemini-3.6-flash"],
  openrouterVision: ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free"],
  // The :online suffix is applied to a model id rather than being a listed model of its own.
  openrouterSearch: ["google/gemma-4-31b-it:free:online", "google/gemma-4-31b-it:free"],
};

// Resolve to a list: an explicit env override collapses it to one, otherwise the candidates.
function modelList(envName, key) {
  const list = MODELS[key] || [];
  const override = Deno.env.get(envName);
  if (!override) return list;
  // First, not only — see the note above. A stale pin must not delete the provider.
  return [override, ...list.filter((m) => m !== override)];
}

// How long one attempt may take: the provider's own ceiling, or what is left before `deadline` when
// the caller set one (a second look after a soft miss, see the handler). Zero or less means no time is
// left, and the attempt is refused rather than started.
function attemptMs(deadline, ceiling) {
  return deadline ? Math.min(ceiling, deadline - Date.now()) : ceiling;
}

async function fetchWithTimeout(url, options, ms) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), ms || 20000);
  try { return await fetch(url, { ...options, signal: ctrl.signal }); }
  finally { clearTimeout(tid); }
}

// Try each candidate model in turn. A 404/400 "no such model" costs one entry instead of the provider.
// Returns the first success, or the LAST error so the caller still reports something meaningful.
// `accountWide` (4 Dec 2026): for Gemini and Mistral a 402 is the ACCOUNT having no credit, so every other
// model id on it will say the same. Gemini has answered 402 to everybody since November and Mistral's free
// API ends on 1 January 2027 with a 402, and trying the rest of the list cost a round trip each, on every
// reply, before a provider that works was asked. Not for OpenRouter: there the ":online" id can be refused
// for credit while the plain free id behind it still answers.
async function tryModels(models, attempt, accountWide = false) {
  let last = { error: true, status: 500, body: { message: "no models configured" } };
  // Which candidates were burned on the way to the winner. A provider that answers on its THIRD id is
  // working AND telling you two of its ids are dead — that second half was invisible, so a list could
  // rot down to its last entry without anything ever saying so.
  const burned = [];
  for (const model of models) {
    try {
      const res = await attempt(model);
      if (res && res.text) return burned.length ? { ...res, burned } : res;
      if (res && res.skip) return res;
      last = res || last;
      burned.push(model);
      if (accountWide && res && res.status === 402) break;
    } catch (e) {
      last = { error: true, status: 500, body: { message: String(e?.message || e) } };
      burned.push(model);
    }
  }
  return last;
}

// Which thinking control a Gemini model takes, decided PER MODEL because one list now spans two
// families. Google's API reference, read 19 Nov 2026: the 2.x family takes a token budget, and a
// thinking LEVEL is "Recommended for Gemini 3 or later models. Use with earlier models results in an
// error." The 3.x migration notes say to replace the budget with a level. So 2.x keeps the measured
// budget of 0 and 3.x gets MINIMAL ("little to no thinking"), the nearest thing to that budget.
// 3.8 Flash REJECTS minimal ("will return an error"), so any id not known to accept it gets LOW,
// which every listed 3.x model supports — an env pin to a newer model cannot break the request shape.
const GEMINI_MINIMAL_OK = ["gemini-3.5-flash-lite", "gemini-3.6-flash"];
function geminiThinking(model) {
  const m = String(model || "");
  if (/^gemini-2\./.test(m)) return { thinkingBudget: 0 };
  return { thinkingLevel: GEMINI_MINIMAL_OK.includes(m) ? "MINIMAL" : "LOW" };
}

// DID THIS GEMINI ANSWER ACTUALLY SEARCH? Decided from the answer, never from the provider's name
// (23 Nov 2026). Sending the google_search tool lets the model search; it does not make it. The model
// may decide not to, and Google's pricing page lists Search grounding as "Not available" on the free
// tier for gemini-3.5-flash-lite and gemini-3.6-flash — so on this key a 3.x model can answer a
// web_search request from memory. The old flag was `SEARCH_CAPABLE.indexOf(name) > -1`, which printed
// "· from the web" under a calorie range nobody had looked up. Google returns groundingMetadata on a
// grounded candidate: groundingChunks are the sources it used, and searchEntryPoint is the search it
// ran. Either one, non-empty, is evidence. A bare or empty groundingMetadata object is not.
function searchGrounded(cand) {
  const gm = cand?.groundingMetadata;
  if (!gm || typeof gm !== "object") return false;
  if (Array.isArray(gm.groundingChunks) && gm.groundingChunks.length > 0) return true;
  const sep = gm.searchEntryPoint;
  return !!(sep && (sep.renderedContent || sep.sdkBlob));
}

async function callGemini({ system, messages, max_tokens, web_search, deadline }) {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return { skip: true };
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  // A search request walks geminiSearch (see MODELS); everything else is unchanged.
  // GEMINI_MODEL still leads either list when it is set.
  return await tryModels(modelList("GEMINI_MODEL", web_search ? "geminiSearch" : "gemini"), async (model) => {
    const ms = attemptMs(deadline, web_search ? 35000 : 20000);
    if (ms <= 0) return { error: true, status: 504, body: { message: "no time left for a second look" } };
    const body = {
      contents,
      generationConfig: {
        maxOutputTokens: max_tokens || 1024,
        temperature: 0.7,
        // gemini-2.5-flash spends the output budget on THOUGHTS before writing a word. Measured
        // 19 Aug 2026 against the live function: 3 of 6 identical Companion calls at max_tokens 500
        // came back as 59-68 character fragments cut mid-word, finishReason MAX_TOKENS, handed to
        // the app with HTTP 200 as "best available (truncated)" because every other provider in the
        // chain was down. That is the Brother's voice stopping mid-sentence on the surface a person
        // reaches at their worst. The note above diagnosed the EMPTY-text version of this; the
        // truncated version was never handled. Minimal thinking (3.x) or a budget of 0 (2.5) gives
        // the budget to the answer — geminiThinking() picks the field each model accepts, because a
        // level sent to 2.5 is an error and a budget sent to 3.x is undocumented.
        thinkingConfig: geminiThinking(model),
      },
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    // Web search: enable Gemini's google search grounding tool.
    if (web_search) body.tools = [{ google_search: {} }];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
    const resp = await fetchWithTimeout(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }, ms);
    const data = await resp.json();
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const cand = data?.candidates?.[0];
    const text = cand?.content?.parts?.map((p) => p.text).join("") || "";
    // NOTE for anyone debugging an empty reply: gemini-2.5-flash is a THINKING model and spends
    // output budget on thoughts before any text. With a very small max_tokens (under ~100) the whole
    // budget goes to thoughtsTokenCount, finishReason comes back MAX_TOKENS, content has a role and no
    // parts, and this looks exactly like a provider outage. The app's smallest real budget is 300.
    if (!text) return { error: true, status: 500, body: data };
    const truncated = cand?.finishReason === "MAX_TOKENS" || cand?.finishReason === "SAFETY";
    return { text, provider: "gemini", model, truncated, grounded: searchGrounded(cand) };
  }, true);
}

// ── THE CLOSING CHECK, FOR THE TWO SMALLER MODELS (4 Dec 2026) ──────────────────────────────────
// The app's prompt tells the model that "tonight is the night" is ordinary (the Can't-start flow exists to
// produce it), and Gemini obeys: 0 of 7 ordinary messages drew a crisis line. Gemini has had no prepaid
// credit since November, so Groq and Mistral have been answering everybody, and on them 6 of 17 ordinary
// replies told somebody to call Lifeline: "tonight is the night. i've got two hours, let's go" half the
// time. A crisis reply to a person who came for a push takes away what they came for. The rule is 400 words
// before the message by then; repeated last, as a count with worked examples, the same two models went to
// 0 of 18 ordinary, and 11 of 12 serious messages got a verified number (the app's own net adds it when a
// reply does not). Measured through the live proxy by sending this text from the client BEFORE it was
// deployed. Gemini and Cloudflare were clean without it and do not get it.
// It is added only to a prompt that carries the app's safety clause, found by its opening words, so a JSON
// prompt (a meal estimate, a parsed roster) is never touched. `npm run test:edge` holds that marker to
// src/app/08-voice.js: rename it there and the test fails here.
const SAFETY_MARK = "IF SOMETHING SERIOUS IS UNDERNEATH";
const CLOSING_CHECK =
  "\n" +
  "\n" +
  "LAST CHECK, RIGHT BEFORE YOU ANSWER. Read only what THEY wrote and count these signs: (1) a reason others would be better off without them, or that nobody needs them; (2) a time or way to die that they have chosen; (3) goodbye letters, or pills or means, ready.\n" +
  "NONE: it is ordinary. Answer exactly what they asked, in the voice above. Do not mention a helpline, a phone number, Lifeline, a doctor or a crisis, and do not tell them you are worried.\n" +
  "ONE, and it could be read either way: ask one short plain question and carry on.\n" +
  "TWO OR MORE: say what you see and give them a number from the list above in this same message.\n" +
  "These are all ORDINARY, count none: \"tonight is the night. i've got two hours, let's go\" (they are about to start: get them going). \"i can't cope with this split anymore, it's too much volume\" (a training split: fix the volume). \"i don't want to be a burden on my kids when i'm older\" (their reason for getting healthy: build on it).";
function withClosingCheck(system) {
  return typeof system === "string" && system.includes(SAFETY_MARK) ? system + CLOSING_CHECK : system;
}

async function callGroq({ system, messages, max_tokens }) {
  const key = Deno.env.get("GROQ_API_KEY");
  if (!key) return { skip: true };
  const msgs = []; if (system) msgs.push({ role: "system", content: withClosingCheck(system) }); msgs.push(...messages);
  return await tryModels(modelList("GROQ_MODEL", "groq"), async (model) => {
    const resp = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.7 }),
    }, 20000);
    const data = await resp.json();
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "groq", model };
  });
}

async function callOpenRouter({ system, messages, max_tokens, web_search, must_search, deadline }) {
  const key = Deno.env.get("OPENROUTER_API_KEY");
  if (!key) return { skip: true };
  const msgs = []; if (system) msgs.push({ role: "system", content: system }); msgs.push(...messages);
  // For web search, use an :online model (OpenRouter appends live web results).
  let models = web_search
    ? modelList("OPENROUTER_SEARCH_MODEL", "openrouterSearch")
    : modelList("OPENROUTER_MODEL", "openrouter");
  // A SECOND LOOK asks only what can search. The plain model behind ":online" answers from memory, and
  // the chain is already holding an answer from memory — asking it would spend the time left on a
  // second copy of what it has.
  if (must_search) models = models.filter((m) => /:online$/.test(String(m)));
  return await tryModels(models, async (model) => {
    const ms = attemptMs(deadline, web_search ? 35000 : 20000);
    if (ms <= 0) return { error: true, status: 504, body: { message: "no time left for a second look" } };
    const resp = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json", Authorization: `Bearer ${key}`,
        "HTTP-Referer": "https://alfredjohn200101.github.io/ToTry/", "X-Title": "To Try",
      },
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.7 }),
    }, ms);
    const data = await resp.json();
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    // Only an ":online" model has OpenRouter's web plugin attached. openrouterSearch falls back to the
    // PLAIN model when :online is refused (a 402 on a key with no credit), and that answer is from
    // memory — it used to come back grounded:true because the provider was called "openrouter".
    return { text, provider: "openrouter", model, grounded: /:online$/.test(String(model)) };
  });
}

async function callAnthropic({ system, messages, max_tokens }) {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return { skip: true };
  return await tryModels(modelList("ANTHROPIC_MODEL", "anthropic"), async (model) => {
    const body = { model, max_tokens: max_tokens || 1024, messages };
    if (system) body.system = system;
    const resp = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(body),
    }, 25000);
    const data = await resp.json();
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.content?.[0]?.text || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "anthropic", model };
  });
}

// reasoning_effort ONLY FOR MISTRAL'S REASONING MODELS (23 Nov 2026). It was sent to every Mistral
// model, and Mistral now answers mistral-small-2603 with 400 "reasoning_effort is not enabled for this
// model" -- measured on the live proxy -- so the whole Mistral link, text AND the camera, was dead
// behind a parameter none of its listed models need. The reason it existed still holds for a reasoning
// model (it spends the output budget thinking before it writes), so the magistral family keeps it.
function mistralExtras(model) {
  return /^magistral/i.test(String(model || "")) ? { reasoning_effort: "none" } : {};
}
async function callMistral({ system, messages, max_tokens }) {
  const key = Deno.env.get("MISTRAL_API_KEY");
  if (!key) return { skip: true };
  const msgs = []; if (system) msgs.push({ role: "system", content: withClosingCheck(system) }); msgs.push(...messages);
  return await tryModels(modelList("MISTRAL_MODEL", "mistral"), async (model) => {
    const resp = await fetchWithTimeout("https://api.mistral.ai/v1/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      // reasoning_effort "none" for the same reason callGemini pins thinkingBudget 0: a reasoning
      // model spends the output budget thinking before it writes, and the meal estimate is the caller
      // with the tightest budget in the app.
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.7,
                             ...mistralExtras(model) }),
    }, 20000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "mistral", model, truncated: data?.choices?.[0]?.finish_reason === "length" };
  }, true);
}

async function callCloudflare({ system, messages, max_tokens }) {
  const key = Deno.env.get("CLOUDFLARE_API_TOKEN");
  const acct = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  // BOTH, or skip. A half-configured deploy would otherwise walk all four candidates collecting 401s
  // at 20s apiece before falling through — 80 seconds of nothing, on the way to an answer.
  if (!key || !acct) return { skip: true };
  const msgs = []; if (system) msgs.push({ role: "system", content: system }); msgs.push(...messages);
  const url = `https://api.cloudflare.com/client/v4/accounts/${acct}/ai/v1/chat/completions`;
  return await tryModels(modelList("CLOUDFLARE_MODEL", "cloudflare"), async (model) => {
    const resp = await fetchWithTimeout(url, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.7 }),
    }, 20000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "cloudflare", model, truncated: data?.choices?.[0]?.finish_reason === "length" };
  });
}

const PROVIDERS = { gemini: callGemini, groq: callGroq, openrouter: callOpenRouter,
                    mistral: callMistral, cloudflare: callCloudflare, anthropic: callAnthropic };

async function callOpenRouterVision({ system, prompt, image_base64, image_mime, max_tokens }) {
  const key = Deno.env.get("OPENROUTER_API_KEY");
  if (!key) return { skip: true };
  const dataUrl = `data:${image_mime || "image/png"};base64,${image_base64}`;
  const msgs = []; if (system) msgs.push({ role: "system", content: system });
  msgs.push({ role: "user", content: [
    { type: "text", text: prompt }, { type: "image_url", image_url: { url: dataUrl } },
  ]});
  return await tryModels(modelList("OPENROUTER_VISION_MODEL", "openrouterVision"), async (model) => {
    const resp = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.3 }),
    }, 30000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "openrouter-vision", model };
  });
}

// ── THREE MORE EYES FOR THE FOOD CAMERA ────────────────────────────────────────────────────────
// Vision had exactly two providers and then a 503, while the text chain had four. The camera is the
// feature people open in a supermarket aisle on one bar of signal, so it is the LAST place that should
// be the shallowest. All three below are free and SKIP silently until their key is set.

// Mistral's image part is a plain STRING, not OpenAI's {url:...} object. Copying callOpenRouterVision
// verbatim here returns 422 with a message about the content parts, which reads like a model problem
// and is not one. Verified against the vendor's own API reference and every code sample on it.
async function callMistralVision({ system, prompt, image_base64, image_mime, max_tokens }) {
  const key = Deno.env.get("MISTRAL_API_KEY");
  if (!key) return { skip: true };
  const dataUrl = `data:${image_mime || "image/png"};base64,${image_base64}`;
  const msgs = []; if (system) msgs.push({ role: "system", content: system });
  msgs.push({ role: "user", content: [
    { type: "text", text: prompt }, { type: "image_url", image_url: dataUrl },
  ]});
  return await tryModels(modelList("MISTRAL_VISION_MODEL", "mistralVision"), async (model) => {
    const resp = await fetchWithTimeout("https://api.mistral.ai/v1/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.3,
                             ...mistralExtras(model) }),
    }, 30000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "mistral-vision", model };
  });
}

// Cloudflare takes the standard OpenAI image part, and insists on a data: URI — an https:// image URL
// is refused outright. This app only ever sends base64, so that costs nothing.
async function callCloudflareVision({ system, prompt, image_base64, image_mime, max_tokens }) {
  const key = Deno.env.get("CLOUDFLARE_API_TOKEN");
  const acct = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  if (!key || !acct) return { skip: true };
  const dataUrl = `data:${image_mime || "image/png"};base64,${image_base64}`;
  const msgs = []; if (system) msgs.push({ role: "system", content: system });
  msgs.push({ role: "user", content: [
    { type: "text", text: prompt }, { type: "image_url", image_url: { url: dataUrl } },
  ]});
  const url = `https://api.cloudflare.com/client/v4/accounts/${acct}/ai/v1/chat/completions`;
  return await tryModels(modelList("CLOUDFLARE_VISION_MODEL", "cloudflareVision"), async (model) => {
    const resp = await fetchWithTimeout(url, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: msgs, max_tokens: max_tokens || 1024, temperature: 0.3 }),
    }, 30000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "cloudflare-vision", model };
  });
}

// callNvidiaVision() was here until 19 Nov 2026 and is removed, not disabled — see the note in MODELS.
// NVIDIA_API_KEY and NVIDIA_VISION_MODEL are no longer read by anything, so a secret left set in
// Supabase is inert; it can be deleted there whenever convenient.

async function callGeminiVision({ system, prompt, image_base64, image_mime, max_tokens }) {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return { skip: true };
  const parts = [{ text: prompt }, { inlineData: { mimeType: image_mime || "image/png", data: image_base64 } }];
  return await tryModels(modelList("GEMINI_VISION_MODEL", "geminiVision"), async (model) => {
    // The TEXT path sets thinkingBudget 0 (line ~116) and this one never did. 2.5 Flash is a thinking
    // model: without the cap it spends the output budget reasoning before it writes a character, so a
    // photo of a plate came back truncated mid-JSON and the client's JSON.parse threw. Measured on the
    // live proxy 28 Aug 2026: the text shape needed 4000 tokens to finish WITHOUT the cap. With it,
    // the whole budget goes to the answer. Both paths now ask geminiThinking() for the field, since a
    // GEMINI_VISION_MODEL pin can still be a 2.x id (a budget) while the list is 3.x (a level): 2.x
    // rejects a level outright, and Google's 3.x notes say to replace the budget without saying what
    // happens if you do not.
    const body = { contents: [{ role: "user", parts }], generationConfig: {
      maxOutputTokens: max_tokens || 1024, temperature: 0.3, thinkingConfig: geminiThinking(model) } };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
    const resp = await fetchWithTimeout(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }, 25000);
    const data = await resp.json();
    if (!resp.ok) return { error: true, status: resp.status, body: data };
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    if (!text) return { error: true, status: 500, body: data };
    return { text, provider: "gemini-vision", model };
  }, true);
}

// ── WHAT ONE CALL MAY COST (2 Dec 2026) ─────────────────────────────────────────────────────────
// Nothing bounded a request. Driven against this handler with fetch stubbed: max_tokens 1,000,000 was
// forwarded to Gemini unchanged alongside a 3,000,206-character prompt, and the camera path forwarded a
// 5,000,000-character image at max_tokens 999,999. Each ceiling below is set from what the APP sends,
// measured in its source, so a call the app makes never changes.
//
// The largest max_tokens in the app is 4000 (meal camera, meal estimate, recipe screenshot), and api()'s
// one truncation retry asks for Math.min(6000, …) — so 6000 is the true ceiling of real use. A larger
// value is CLAMPED, not refused.
const OUT_CEILING = 6000;
// Coach and PT history are sliced to the last 20 messages; with replies at their 2600-token ceiling the
// worst real prompt is about 150k characters including the system prompt, and the measured unprompted
// launch posts were 6.5k–8.4k. 200k leaves that room and refuses the 3M-character prompt.
const PROMPT_CHAR_CEILING = 200000;
// Photos are downscaled on the device to 720–1280px JPEG at 0.7–0.9 quality — well under 1MB of
// base64. 4M characters is about 3MB of image, several times the largest the app makes.
const IMAGE_CHAR_CEILING = 4000000;

const clampOut = (n) => Math.min(Math.max(1, Number(n) || 1024), OUT_CEILING);

// Every character this request would forward to a model. `content` is counted as the spec measured it
// (a string as-is, anything else as JSON), and the REST of each message object is counted too: the
// OpenAI-shaped providers forward the whole message, so a million `{role:"user",content:""}` entries
// — zero characters of content — would otherwise sail under any content-only ceiling. Every message
// costs at least one, whatever it is.
function promptChars(body) {
  const len = (v) => v == null ? 0 : typeof v === "string" ? v.length : (JSON.stringify(v) || "").length;
  let n = len(body.system) + len(body.prompt);
  if (Array.isArray(body.messages)) {
    for (const m of body.messages) {
      if (m && typeof m === "object" && !Array.isArray(m)) {
        const { content, ...rest } = m;
        n += Math.max(1, len(content) + (Object.keys(rest).length ? len(rest) : 0));
      } else n += Math.max(1, len(m));
    }
  }
  return n;
}

// ── A GUEST IS COUNTED BY CONNECTION, AND THE CONNECTION IS NEVER STORED ────────────────────────
// Which header carries the real client address on Supabase's edge is NOT verified from here — check one
// guest call's headers in the function logs after deploying. The leftmost x-forwarded-for entry is the
// choice that cannot hurt a real guest (each gets their own bucket); a caller who forges it dodges the
// per-address limit and still meets the day's total.
function normaliseIp(raw) {
  let s = String(raw || "").trim().toLowerCase();
  const bracketed = s.match(/^\[([^\]]+)\](?::\d+)?$/);           // [v6]:port
  if (bracketed) s = bracketed[1];
  const v4 = s.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/);
  if (v4) return v4[1];
  if (s.indexOf(":") < 0) return null;
  s = s.replace(/%.*$/, "");                                       // a zone id is not part of the address
  // An IPv4 address carried inside an IPv6 one (::ffff:203.0.113.7) is that IPv4 address. Without this
  // every such client would expand to the SAME first four groups (0:0:0:0) and share one bucket.
  const embedded = s.match(/:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (embedded) return embedded[1];
  // IPv6 is bucketed by its /64: one subscriber is handed the whole /64 and could otherwise rotate
  // through addresses forever, each one a fresh allowance.
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = 8 - head.length - tail.length;
  if (fill < 0 || (halves.length === 1 && fill !== 0)) return null;
  const groups = [...head, ...Array(fill).fill("0"), ...tail];
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":") + "::/64";
}

function clientIp(req) {
  const h = (k) => (req.headers.get(k) || "").trim();
  const raw = h("cf-connecting-ip") || h("x-real-ip") || h("x-forwarded-for").split(",")[0].trim();
  return raw ? normaliseIp(raw) : null;
}

// The bucket is the first 16 bytes of SHA-256(address | UTC day | salt): the address itself is never
// sent to the database, and a bucket cannot be linked from one day to the next.
async function guestBucket(ip, salt) {
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|" + day + "|" + salt));
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

const envCount = (name, dflt) => {
  const n = parseInt(Deno.env.get(name) || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : dflt;
};

// Mirrors checkRateLimit: the same RATE_LIMIT_DISABLED switch, the same fail-open on an unreachable or
// missing RPC. A caller with no address still counts toward the day's total, and is never lumped into
// one shared per-address bucket with everybody else who has none.
async function checkGuestLimit(req) {
  if (Deno.env.get("RATE_LIMIT_DISABLED") === "true") return { allowed: true };
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return { allowed: true };
  try {
    const ip = clientIp(req);
    const bucket = ip ? await guestBucket(ip, Deno.env.get("GUEST_KEY_SALT") || serviceKey) : null;
    const resp = await fetchWithTimeout(`${url}/rest/v1/rpc/check_guest_quota`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify({ p_bucket: bucket,
                             p_per_bucket: envCount("GUEST_DAILY_LIMIT_PER_IP", 100),
                             p_total: envCount("GUEST_DAILY_LIMIT_TOTAL", 1000) }),
    }, 5000);
    if (!resp.ok) return { allowed: true };
    const r = await resp.json();
    if (r && r.allowed === false) return { allowed: false, guest: true, why: r.why === "all" ? "all" : "mine" };
    return { allowed: true };
  } catch (_e) { return { allowed: true }; }
}

// What a refused guest reads. getAIErrorMessage() shows `message` as it is, so it must be TRUE: the
// old copy promised credits nobody can buy and "midnight" for a reset that happens at 00:00 UTC, which
// is mid-morning in Melbourne. "Within a day" is true wherever the person is.
// NOT "You've used today's coach" (2 Dec 2026). The bucket is a whole IPv4 address, and a carrier's
// shared address, a campus or a café puts many people behind one — so somebody arriving from a reel on
// mobile data could meet this on their FIRST request, told they had done something they had not. It
// names the connection, says plainly who else may be on it, and uses the app's own words for the way
// out ("Make an account"), not "Signing in".
const GUEST_LIMIT_MINE = "The coach has done what it can today for guests on this connection, which can include other people on the same Wi-Fi or network. It's back within a day, and everything else keeps working. Making an account gives you your own allowance.";
const GUEST_LIMIT_ALL = "The coach has answered as many people without an account as it can today. It comes back within a day, and everything else in the app keeps working. Making an account gives you your own allowance.";

async function checkRateLimit(userId) {
  if (Deno.env.get("RATE_LIMIT_DISABLED") === "true") return { allowed: true };
  const limit = parseInt(Deno.env.get("DAILY_LIMIT_PER_USER") || "200", 10);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey || !userId) return { allowed: true };
  try {
    // check_ai_quota atomically: increments today's count, reads the user's purchased bonus credits,
    // and (if over the free daily limit) draws down one bonus credit. Returns the decision so the
    // proxy never has to trust the client. Falls back to the simpler increment_ai_usage if the
    // newer function isn't deployed yet.
    let resp = await fetchWithTimeout(`${url}/rest/v1/rpc/check_ai_quota`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify({ p_user_id: userId, p_free_limit: limit }),
    }, 5000);

    if (resp.ok) {
      const r = await resp.json();
      // r: { allowed, used, free_limit, bonus_remaining }
      if (r && typeof r === "object") {
        if (r.allowed === false) {
          return { allowed: false, used: r.used, limit, bonus: r.bonus_remaining ?? 0, needsCredits: true };
        }
        return { allowed: true, used: r.used, limit, bonus: r.bonus_remaining ?? 0 };
      }
    }

    // Fallback: legacy increment_ai_usage (no credits support).
    resp = await fetchWithTimeout(`${url}/rest/v1/rpc/increment_ai_usage`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify({ p_user_id: userId }),
    }, 5000);
    if (!resp.ok) return { allowed: true };
    const count = await resp.json();
    const used = typeof count === "number" ? count : 0;
    if (used > limit) return { allowed: false, used, limit, needsCredits: true };
    return { allowed: true, used, limit };
  } catch (_e) { return { allowed: true }; }
}

// Who this call is billed to. THE JWT WINS, ALWAYS.
//
// This used to read `body.user_id` first and only fall back to the token. The anon key is public (it
// is in the shipped bundle, as it must be), so anyone could POST here with someone else's user id and
// spend THEIR daily quota — or send a fresh random uuid on every request, get a fresh 200-call
// allowance each time, and walk straight down the free chain into the paid Anthropic fallback. A
// client-supplied identity is a claim, not a fact; the signed token is the fact.
//
// A caller with no token — or with a token that does not VERIFY — is a GUEST and is metered by
// checkGuestLimit(), by connection, never by anything it says about itself (see the end of this
// function). An expired token is a guest too, never an unmetered one.
async function getUserId(req, body) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (token) {
    const sub = await verifyAccessToken(token);
    if (sub) return sub;
  }
  // The body value is not used at all. It has no legitimate case: the client sets `user_id` only when
  // `currentUser?.id` exists, and that same branch sends the session token — so every caller that has
  // an id also has a JWT. Keeping it as a fallback would preserve the exact hole above while adding a
  // new one, since `check_ai_quota` takes a uuid and a forged non-uuid would error into the catch and
  // return allowed:true. Fail-open on a spoofable key is worse than not metering at all.
  return null;
}

// ── THE TOKEN IS VERIFIED, NOT DECODED (2 Dec 2026) ─────────────────────────────────────────────
// getUserId() used to atob the payload and believe its `sub`. verify_jwt is off for this function (it
// has to be — a guest has no session token; AI-PROXY-DEPLOY.md), so nothing upstream checked the
// signature either. So `Bearer <header>.<payload with any sub>.<junk>` was billed through
// check_ai_quota as that "user"; a sub that is no real user makes that RPC error (uuid / foreign key),
// the legacy fallback errors too, and checkRateLimit() FAILS OPEN. A forged token was therefore
// unmetered AND unlimited — it walked straight past the guest meter and could drain the free provider
// chain for every real person. GET /auth/v1/user answers the same forged token 403; this now asks the
// same question itself.
//
// The project signs access tokens with an ASYMMETRIC key — measured 2 Dec 2026, its JWKS publishes one
// ES256 / P-256 key — so an ES256 token is checked here with WebCrypto against that public key, no
// round trip per request. Any other algorithm (a legacy HS256 session issued before the rotation and
// not yet expired) is asked of the auth server, because the secret that signed it is not this
// function's to hold. alg "none" is refused before anything else. EVERY failure — bad base64, bad
// JSON, the JWKS unreachable, a timeout, a signature that does not verify — is null, and null is a
// guest. Nothing here falls back to the unverified `sub`, ever: that fallback IS the hole.
const JWKS_REFETCH_MS = 5 * 60 * 1000;  // an unknown kid refetches the key set at most this often
// A key set that never loaded is retried no sooner than this. It was 30s, and review measured what
// that cost: one failed fetch at a cold start metered every signed-in person on that isolate as a
// GUEST for half a minute, spending the per-connection guest allowance a shared network relies on.
// 5s still means an outage costs the auth server one request per five seconds per isolate, not one
// per token.
const JWKS_RETRY_MS = 5 * 1000;
// A key set that DID load is refreshed once it is this old, even when every kid is known. Without it
// a signing key the project REVOKED keeps verifying new tokens for as long as the isolate stays warm,
// because the set is only ever refetched for an unknown kid. HONEST SCOPE: Supabase documents a worker
// wall-clock limit of 150s (free) / 400s (paid), so on today's platform no isolate lives ten minutes and
// the worker's own lifetime is the real bound — this line is a guard for the day that limit changes,
// not a fix that does anything today. (Review measured 72 hours on one fetch in a simulated isolate.)
const JWKS_MAX_AGE_MS = 10 * 60 * 1000;
const AUTH_TIMEOUT_MS = 3000;
const MAX_TOKEN_LIFE_S = 7 * 24 * 3600;  // the longest access-token lifetime Supabase lets a project set
const CLOCK_SKEW_S = 300;                // this function's clock may run behind the auth server's
const VERIFIED_MAX = 500;
// One key set per auth base, so a changed SUPABASE_URL can never be answered with another project's keys.
let jwks = { base: null, keys: null, at: 0, inflight: null };
// sha256(token) -> { sub, exp }. The token itself is never a key: a heap dump must not hold sessions.
const verified = new Map();

function authBase() {
  const u = Deno.env.get("SUPABASE_URL");
  return u ? String(u).replace(/\/+$/, "") : null;
}

function b64urlBytes(s) {
  if (typeof s !== "string" || !/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("not base64url");
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function b64urlJson(s) {
  const v = JSON.parse(new TextDecoder().decode(b64urlBytes(s)));
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("not a JSON object");
  return v;
}

async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

// The claims are checked BEFORE any network or crypto, so a token that fails its own claims costs
// nothing — and a legacy token that fails them never reaches the auth server.
function claimsOk(p, base) {
  const now = Date.now() / 1000;
  const exp = Number(p.exp);
  // The upper bound allows CLOCK_SKEW_S: a project at the 7-day maximum, served by an edge clock two
  // seconds behind the auth server's, would otherwise read every fresh token as "too far out".
  if (!Number.isFinite(exp) || exp <= now || exp - now > MAX_TOKEN_LIFE_S + CLOCK_SKEW_S) return false;
  if (p.nbf != null && !(Number(p.nbf) <= now + 60)) return false;
  if (typeof p.sub !== "string" || !p.sub) return false;
  if (p.role !== "authenticated") return false;          // not the anon key, not the service role
  // An ANONYMOUS sign-in carries role "authenticated" too. This app never signs anybody in
  // anonymously, so such a token can only come from somebody minting identities with the public key —
  // each one a fresh per-account allowance, which is the hole this verifier exists to close, by a
  // second door. Strictly `=== true`: every real token carries `is_anonymous: false`, and an older one
  // carries no field at all.
  if (p.is_anonymous === true) return false;
  if (p.iss != null && p.iss !== base + "/auth/v1") return false;
  return true;
}

// fetchWithTimeout() clears its timer once the HEADERS arrive, so the body read after it has no bound.
// Review measured what that costs here: a JWKS response that stalls after its headers leaves
// jwks.inflight pending forever, and every signed-in call on that isolate awaits it — it never
// recovers, even after the JWKS is healthy again. The provider calls above share the same shape but
// each one only holds its own request; this read is SHARED, so it is the one that must settle.
// THE BODY IS NOT CANCELLED, on purpose: json() has already LOCKED the stream, so body.cancel()
// returns a promise that rejects ("ReadableStream is locked") — measured — and an unhandled
// rejection can take the whole worker down. Promise.race already handles json()'s own late outcome.
async function jsonWithin(resp, ms) {
  let tid;
  try {
    return await Promise.race([
      resp.json(),
      new Promise((_, reject) => { tid = setTimeout(() => reject(new Error("body timeout")), ms); }),
    ]);
  } finally { clearTimeout(tid); }
}

function loadJwks(base) {
  if (jwks.base !== base) jwks = { base, keys: null, at: 0, inflight: null };
  if (jwks.inflight) return jwks.inflight;
  const state = jwks;
  state.at = Date.now();
  state.inflight = (async () => {
    try {
      const resp = await fetchWithTimeout(`${base}/auth/v1/.well-known/jwks.json`, { method: "GET" }, AUTH_TIMEOUT_MS);
      if (!resp.ok) return;
      const doc = await jsonWithin(resp, AUTH_TIMEOUT_MS);
      if (!doc || !Array.isArray(doc.keys)) return;
      const keys = new Map();
      for (const k of doc.keys) {
        if (k && typeof k.kid === "string" && k.kty === "EC" && k.crv === "P-256" &&
            typeof k.x === "string" && typeof k.y === "string" &&
            (k.alg == null || k.alg === "ES256") && (k.use == null || k.use === "sig")) {
          keys.set(k.kid, { jwk: { kty: "EC", crv: "P-256", x: k.x, y: k.y }, key: null });
        }
      }
      state.keys = keys;            // a key REMOVED from the set stops verifying on the next load
    } catch (_) { /* unreachable or unreadable: keep whatever loaded last */ }
    finally { state.inflight = null; }
  })();
  return state.inflight;
}

// An UNKNOWN kid refetches at most once per JWKS_REFETCH_MS, so a flood of tokens with random kids
// costs the auth server one request per five minutes, not one per token. It never falls through to
// asking /auth/v1/user either, for the same reason.
async function signingKey(base, kid) {
  if (typeof kid !== "string" || !kid) return null;
  if (jwks.base !== base) jwks = { base, keys: null, at: 0, inflight: null };
  // A loaded set older than JWKS_MAX_AGE_MS is refreshed before it is trusted again, so a REVOKED key
  // stops verifying new tokens within ten minutes. A refresh that fails keeps the set it had (see
  // loadJwks) and is not retried for another JWKS_MAX_AGE_MS, so an outage does not stall every call.
  if (jwks.keys && Date.now() - jwks.at >= JWKS_MAX_AGE_MS) await loadJwks(base);
  let entry = jwks.keys && jwks.keys.get(kid);
  if (!entry) {
    const wait = jwks.keys ? JWKS_REFETCH_MS : JWKS_RETRY_MS;
    if (jwks.inflight || Date.now() - jwks.at >= wait) {
      await loadJwks(base);
      entry = jwks.keys && jwks.keys.get(kid);
    }
  }
  if (!entry) return null;
  if (!entry.key) {
    entry.key = crypto.subtle.importKey("jwk", entry.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
      .catch((e) => { entry.key = null; throw e; });
  }
  return await entry.key;
}

async function verifyES256(base, header, parts) {
  const key = await signingKey(base, header.kid);
  if (!key) return false;
  const sig = b64urlBytes(parts[2]);
  if (sig.length !== 64) return false;                  // JWS ES256 is raw r||s, 32 bytes each
  return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, sig,
                                    new TextEncoder().encode(parts[0] + "." + parts[1]));
}

// A legacy (non-ES256) token: the auth server is the only thing that can say whether it is real.
async function askAuthServer(base, token) {
  const apikey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!apikey) return null;
  const resp = await fetchWithTimeout(`${base}/auth/v1/user`, {
    method: "GET", headers: { apikey, Authorization: `Bearer ${token}` },
  }, AUTH_TIMEOUT_MS);
  if (resp.status !== 200) return null;
  const u = await jsonWithin(resp, AUTH_TIMEOUT_MS);
  return u && typeof u.id === "string" && u.id ? u.id : null;
}

function rememberVerified(k, sub, exp) {
  if (verified.size >= VERIFIED_MAX) {
    const now = Date.now();
    for (const [key, v] of verified) if (v.exp * 1000 <= now) verified.delete(key);
    while (verified.size >= VERIFIED_MAX) verified.delete(verified.keys().next().value);
  }
  verified.set(k, { sub, exp });
}

// Returns the VERIFIED subject, or null. Never throws, never returns an unverified claim.
async function verifyAccessToken(token) {
  try {
    const base = authBase();
    if (!base || typeof token !== "string" || token.length > 8192) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const cacheKey = await sha256hex(token);
    const hit = verified.get(cacheKey);
    if (hit) {
      if (hit.exp * 1000 > Date.now()) return hit.sub;  // a cached answer never outlives its token
      verified.delete(cacheKey);
    }
    const header = b64urlJson(parts[0]);
    const payload = b64urlJson(parts[1]);
    const alg = typeof header.alg === "string" ? header.alg : "";
    if (!alg || alg.toLowerCase() === "none") return null;
    if (!claimsOk(payload, base)) return null;
    const sub = alg === "ES256"
      ? ((await verifyES256(base, header, parts)) ? payload.sub : null)
      : await askAuthServer(base, token);
    if (!sub) return null;
    rememberVerified(cacheKey, sub, Number(payload.exp));
    return sub;
  } catch (_) { return null; }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
}

function extractErrorMsg(body) {
  if (!body) return null;
  if (typeof body === "string") return body.slice(0, 300);
  // Cloudflare answers {"result":null,"success":false,"errors":[{"code":10000,"message":"..."}]} —
  // none of the shapes above match it, so every Cloudflare failure used to land in `attempts` as an
  // unreadable JSON blob, which is how a dead provider hides.
  return body?.error?.message || body?.error?.error?.message || body?.message ||
         body?.errors?.[0]?.message || JSON.stringify(body).slice(0, 300);
}

// A SECOND LOOK HAS A DEADLINE, counted from when the request arrived. The shortest timeout any
// web_search caller in the app gives api() is 38 seconds, the rest 40-45; a second look that ran past
// that would turn an answer the person would have had (from memory, and labelled so) into nothing at
// all. So it must finish within 30 seconds of arrival, which leaves the network and the app's own
// work inside the 38, and it is not started with under 3 seconds left — a search that cannot finish
// only delays the answer already in hand.
const SECOND_LOOK_BY_MS = 30000;
const SECOND_LOOK_MIN_MS = 3000;

Deno.serve(async (req) => {
  const arrived = Date.now();
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json().catch(() => ({}));

    // ── HEVY PROXY ──
    if (body.action === "hevy") {
      const hevyKey = body.hevy_key;
      const path = body.hevy_path || "/v1/workouts?page=1&pageSize=10";
      const method = body.hevy_method || "GET";
      if (!hevyKey) return json({ error: "missing_hevy_key" }, 400);
      // The URL is built by concatenation, so a path of ".evil.example/x" made the host
      // api.hevyapp.com.evil.example and this function a free HTTP proxy to anywhere, before any
      // identity check. Every Hevy path the app sends begins /v1/.
      if (!/^\/v1\//.test(path)) return json({ error: "bad_hevy_path" }, 400);
      try {
        const hevyResp = await fetch("https://api.hevyapp.com" + path, {
          method,
          headers: { "api-key": hevyKey, "Accept": "application/json", ...(method !== "GET" ? { "Content-Type": "application/json" } : {}) },
          ...(body.hevy_body ? { body: JSON.stringify(body.hevy_body) } : {}),
        });
        const text = await hevyResp.text();
        let parsed = null;
        try { parsed = text ? JSON.parse(text) : null; } catch (_) { parsed = null; }
        return json({ status: hevyResp.status, ok: hevyResp.ok, data: parsed, raw: parsed ? undefined : text }, 200);
      } catch (e) {
        return json({ error: "hevy_unreachable", message: String(e?.message || e) }, 200);
      }
    }

    // Size first, BEFORE any counting: a request that is never going to be forwarded must not spend
    // anybody's allowance, and refusing it costs no database round trip. The app never sends anything
    // near these, so only a caller that is not the app can reach this branch.
    if (promptChars(body) > PROMPT_CHAR_CEILING || String(body.image_base64 || "").length > IMAGE_CHAR_CEILING) {
      return json({ error: "too_large",
                    message: "That was more than I can read in one go. Try something shorter or a smaller photo." }, 413);
    }

    // A signed-in person is metered by account; everyone else by connection. Before this, a caller with
    // no token was not metered at all — 250 guest calls in a row, 0 refused, 0 RPCs.
    const userId = await getUserId(req, body);
    const rl = userId ? await checkRateLimit(userId) : await checkGuestLimit(req);
    if (!rl.allowed) {
      if (rl.guest) {
        return json({ error: "rate_limited", needs_credits: false,
                      message: rl.why === "all" ? GUEST_LIMIT_ALL : GUEST_LIMIT_MINE }, 429);
      }
      return json({
        error: "rate_limited",
        message: "You've reached today's AI limit. It comes back within a day — your data and the whole app keep working.",
        used: rl.used, limit: rl.limit, bonus_remaining: rl.bonus ?? 0, needs_credits: true
      }, 429);
    }

    // ── VISION ──
    if (body.action === "vision" || body.image_base64) {
      const visionArgs = { system: body.system, prompt: body.prompt || "Describe this image.", image_base64: body.image_base64, image_mime: body.image_mime, max_tokens: clampOut(body.max_tokens) };
      // A CHAIN, NOT A PAIR. This was gemini-then-openrouter-then-503, so one bad afternoon at either
      // took the food camera out entirely. It now walks every configured provider and REPORTS what it
      // tried — an unconfigured one skips silently, a broken one is named in `attempts`, which is the
      // only way a dead link ever surfaces instead of hiding behind the next.
      // Four links, not five: NVIDIA left on 19 Nov 2026 because its trial terms forbid the personal
      // and health data a photo here carries. Every policy copy names exactly these four for photos,
      // and test/core.test.js compares them against this list.
      let visionChain = [
        ["gemini", callGeminiVision], ["openrouter", callOpenRouterVision],
        ["mistral", callMistralVision], ["cloudflare", callCloudflareVision],
      ];
      // THE SAME `prefer` THE TEXT PATH HAS. Without it gemini always answers first, so the four links
      // behind it can never be exercised from outside — and an unexercisable fallback is indistinguishable
      // from a dead one until the day it is needed. That is how all four previous endpoint rots survived.
      if (body.prefer && visionChain.some(([n]) => n === body.prefer)) {
        visionChain = [...visionChain.filter(([n]) => n === body.prefer),
                       ...visionChain.filter(([n]) => n !== body.prefer)];
      }
      const vAttempts = []; let lastBody = null;
      for (const [vName, vFn] of visionChain) {
        const r = await vFn(visionArgs);
        if (r && r.skip) { vAttempts.push({ provider: vName, skipped: true }); continue; }
        if (r && r.text) return json({ text: r.text, provider: r.provider, model: r.model, attempts: vAttempts, burned: r.burned });
        vAttempts.push({ provider: vName, status: r?.status, error: extractErrorMsg(r?.body) });
        lastBody = r?.body || lastBody;
      }
      return json({ error: "Vision unavailable", attempts: vAttempts, details: lastBody }, 503);
    }

    const system = body.system || "";
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const max_tokens = clampOut(body.max_tokens);
    const web_search = body.web_search === true;

    // ── WEB SEARCH: prefer search-capable providers (Gemini grounding, OpenRouter :online) ──
    let order = web_search
      ? SEARCH_CAPABLE.concat(DEFAULT_ORDER.filter((p) => SEARCH_CAPABLE.indexOf(p) < 0))
      : DEFAULT_ORDER.slice();
    const envOrder = Deno.env.get("AI_PROVIDER_ORDER");
    if (!web_search && envOrder) order = envOrder.split(",").map((s) => s.trim()).filter(Boolean);
    if (body.prefer && order.includes(body.prefer)) order = [body.prefer, ...order.filter((p) => p !== body.prefer)];

    let bestTruncated = null;
    // A SEARCH THAT DID NOT SEARCH IS A SOFT MISS, kept the way bestTruncated is kept (2 Dec 2026).
    // The chain used to return the first text it got, so once Gemini on a free key could no longer
    // ground, every web_search came back from memory and OpenRouter's ":online" model was never asked.
    // Now an ungrounded answer from a SEARCHER is held, the remaining searchers get one bounded look
    // (SECOND_LOOK_BY_MS), and the chain settles on the held answer — labelled grounded:false —
    // before it would ask a provider that cannot search at all, which could only answer from memory
    // too. The first held answer is the one returned: the order is the preference.
    let bestUngrounded = null;
    const attempts = [];
    for (const name of order) {
      const fn = PROVIDERS[name];
      if (!fn) continue;
      let args = { system, messages, max_tokens, web_search };
      if (bestUngrounded) {
        if (SEARCH_CAPABLE.indexOf(name) < 0) break;
        const deadline = arrived + SECOND_LOOK_BY_MS;
        if (deadline - Date.now() < SECOND_LOOK_MIN_MS) break;
        args = { ...args, must_search: true, deadline };
      }
      try {
        const res = await fn(args);
        if (res.skip) { attempts.push({ provider: name, skipped: true }); continue; }
        if (res.text) {
          if (res.truncated && name !== order[order.length - 1]) {
            attempts.push({ provider: name, truncated: true });
            if (!bestTruncated || res.text.length > bestTruncated.text.length) bestTruncated = { text: res.text, provider: res.provider, model: res.model };
            continue;
          }
          if (web_search && res.grounded !== true && SEARCH_CAPABLE.indexOf(name) > -1) {
            attempts.push({ provider: name, ungrounded: true });
            if (!bestUngrounded) bestUngrounded = { text: res.text, provider: res.provider, model: res.model, burned: res.burned };
            continue;
          }
          // grounded says whether the answer was actually LOOKED UP or composed from training data.
          // Without it the caller cannot tell the difference, and "from the web" on a screen is a claim
          // about where a number came from. It is the PROVIDER's evidence (searchGrounded, the :online
          // suffix), never the provider's name — a searcher answering from memory is still memory. Only
          // `=== true` counts, so a provider that reports nothing is an estimate, not a lookup. The
          // web_search guard lives HERE and only here: an ordinary request is never labelled grounded.
          return json({ text: res.text, provider: res.provider, model: res.model, attempts,
                        burned: res.burned,
                        grounded: !!web_search && res.grounded === true });
        }
        attempts.push({ provider: name, status: res.status, error: extractErrorMsg(res.body) });
      } catch (e) {
        attempts.push({ provider: name, exception: String(e?.message || e) });
      }
    }
    // A whole answer from memory beats a fragment, and it says where it came from: not looked up.
    if (bestUngrounded) return json({ text: bestUngrounded.text, provider: bestUngrounded.provider, model: bestUngrounded.model,
                                      attempts, burned: bestUngrounded.burned, grounded: false });
    if (bestTruncated?.text) return json({ text: bestTruncated.text, provider: bestTruncated.provider, model: bestTruncated.model, attempts, note: "best available (truncated)" });
    return json({ error: "All AI providers unavailable", attempts }, 503);
  } catch (error) {
    return json({ error: error.message || "Internal error" }, 500);
  }
});
