// Run the ai-proxy edge function locally, with Deno and fetch stubbed.
//
// This function is the AI layer for the whole app and had no test of any kind. Two of its defects had
// already shipped and gone unnoticed for an unknown length of time: every OpenRouter model id had been
// retired by the vendor (so vision and web search had NO fallback), and identity was taken from a
// client-supplied field, so the public anon key was enough to spend another person's daily quota.
//
//   node --experimental-strip-types test/aiproxy.test.mjs
let handler = null;
const ENV = {};
globalThis.Deno = { serve: (h) => { handler = h; }, env: { get: (k) => ENV[k], toObject: () => ({ ...ENV }) } };

// ── REAL SIGNING KEYS (2 Dec 2026) ──────────────────────────────────────────────────────────────
// The proxy verifies an access token against the project's published JWKS, so the tokens here are
// SIGNED, with real ES256 keys made by Node's WebCrypto — the same algorithm, curve and JWS signature
// format as the project's own (measured: its JWKS publishes one ES256 / P-256 key). A fake three-part
// token is now a FORGERY, which is exactly what it always was.
const subtle = globalThis.crypto.subtle;
const b64u = (buf) => Buffer.from(buf).toString('base64url');
const mkKey = async (kid) => {
  const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await subtle.exportKey('jwk', kp.publicKey);
  return { kid, priv: kp.privateKey,
           jwk: { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y, kid, alg: 'ES256', use: 'sig', key_ops: ['verify'], ext: true } };
};
const KEY_A = await mkKey('kid-A'), KEY_B = await mkKey('kid-B');
const KEY_EVIL = await mkKey('kid-A');        // claims the real kid; its key is in nobody's JWKS
const sign = async (key, payload, header = {}) => {
  const h = b64u(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: key.kid, ...header }));
  const p = b64u(JSON.stringify(payload));
  const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key.priv, new TextEncoder().encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(sig);
};
// The claims Supabase puts in an access token, for an auth base (SUPABASE_URL) of `base`.
const claims = (sub, base = 'http://db', o = {}) => ({
  sub, role: 'authenticated', aud: 'authenticated', iss: base + '/auth/v1', is_anonymous: false,
  iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, ...o });
// What the stubbed auth server publishes and answers, per auth base. A base not named here publishes
// KEY_A, so every existing section that sets SUPABASE_URL can be signed into with KEY_A.
const JWKS_DOCS = new Map();                  // base -> { keys } | 'down' | 'throw'
const AUTH_USERS = new Map();                 // token -> user id that /auth/v1/user answers 200 with
let jwksFetches = [], authUserCalls = [];
const baseOf = (u) => u.replace(/\/auth\/v1\/.*$/, '');

// Each stubbed provider records its calls and can be told to fail, so the fallback chain is observable.
let calls = [], behaviour = {};
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes('/auth/v1/.well-known/jwks.json')) {
    jwksFetches.push(baseOf(u));
    const doc = JWKS_DOCS.has(baseOf(u)) ? JWKS_DOCS.get(baseOf(u)) : { keys: [KEY_A.jwk] };
    if (doc === 'throw') throw new Error('auth unreachable');
    if (doc === 'down') return { ok: false, status: 503, json: async () => ({ message: 'down' }), text: async () => 'down' };
    // Headers arrive, the body never does. fetchWithTimeout's timer is already cleared by then.
    if (doc === 'stall') return new Response(new ReadableStream({ start() {} }), { status: 200 });
    return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(doc)), text: async () => '' };
  }
  if (u.includes('/auth/v1/user')) {
    const hdr = opts?.headers || {};
    const tok = String(hdr.Authorization || hdr.authorization || '').replace(/^Bearer\s+/i, '');
    authUserCalls.push({ base: baseOf(u), token: tok, apikey: hdr.apikey });
    const id = AUTH_USERS.get(tok);
    if (id === 'STALL') return new Response(new ReadableStream({ start() {} }), { status: 200 });
    return id ? { ok: true, status: 200, json: async () => ({ id, role: 'authenticated' }), text: async () => '' }
              : { ok: false, status: 403, json: async () => ({ code: 403, error_code: 'bad_jwt', msg: 'invalid JWT' }), text: async () => '' };
  }
  const who = u.includes('generativelanguage') ? 'gemini'
            : u.includes('groq') ? 'groq'
            : u.includes('openrouter') ? 'openrouter'
            : u.includes('anthropic') ? 'anthropic'
            : u.includes('api.mistral.ai') ? 'mistral'
            : u.includes('api.cloudflare.com') ? 'cloudflare'
            : u.includes('integrate.api.nvidia.com') ? 'nvidia'
            : u.includes('/rpc/') ? 'quota' : 'other';
  const model = (() => {
    try { const b = JSON.parse(opts.body); return b.model || (u.match(/models\/([^:]+):/) || [])[1] || null; }
    catch (_) { return (u.match(/models\/([^:]+):/) || [])[1] || null; }
  })();
  // The BODY is recorded too: three of the new providers differ in the shape they need, and a wrong
  // shape returns a 4xx that reads exactly like a dead model. Asserting the shape is the only way to
  // tell those apart before a person meets it.
  let sentBody = null; try { sentBody = JSON.parse(opts.body); } catch (_) {}
  calls.push({ who, model, body: sentBody, url: u });
  const b = behaviour[who];
  if (typeof b === 'function') return b(model, opts);
  if (b === 'fail') return { ok: false, status: 500, json: async () => ({ error: { message: who + ' down' } }), text: async () => 'down' };
  if (who === 'quota') return { ok: true, json: async () => ({ allowed: true, used: 1, bonus_remaining: 0 }) };
  const shapes = {
    gemini:    { candidates: [{ content: { parts: [{ text: 'from ' + who }] }, finishReason: 'STOP' }] },
    groq:      { choices: [{ message: { content: 'from ' + who } }] },
    openrouter:{ choices: [{ message: { content: 'from ' + who } }] },
    anthropic: { content: [{ text: 'from ' + who }] },
    mistral:   { choices: [{ message: { content: 'from ' + who } }] },
    cloudflare:{ choices: [{ message: { content: 'from ' + who } }] },
    nvidia:    { choices: [{ message: { content: 'from ' + who } }] },
  };
  return { ok: true, status: 200, json: async () => shapes[who] || {}, text: async () => '' };
};

await import('../supabase/functions/ai-proxy/index.ts');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
// An UNSIGNED token: what getUserId() used to believe. Only ever used below as a forgery.
const unsigned = (payload) => 'x.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.y';
const call = async (body, headers = {}) => {
  calls = [];
  const res = await handler(new Request('http://x/', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }));
  return { status: res.status, body: await res.json() };
};
const reset = (o = {}) => { for (const k of Object.keys(ENV)) delete ENV[k];
  Object.assign(ENV, { GEMINI_API_KEY: 'g', GROQ_API_KEY: 'gr', OPENROUTER_API_KEY: 'or', ANTHROPIC_API_KEY: 'an', ...o });
  behaviour = {}; };

console.log('\nai-proxy, run locally\n');

// ── identity: a signed token must beat anything the caller says about itself ────────────────────
reset({ SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'svc', DAILY_LIMIT_PER_USER: '200' });
let seen = null;
behaviour.quota = () => { seen = 'called'; return { ok: true, json: async () => ({ allowed: true, used: 1 }) }; };
let quotaBody = null;
// Every RPC is recorded by NAME as well as body. The two checks below used to assert `quotaBody ===
// null` — "nothing was metered" — which was the hole itself written down as a pass: a caller with no
// token went to no meter at all. Since 2 Dec 2026 a guest goes to check_guest_quota, so the question
// is no longer WHETHER an RPC ran but WHICH one, and what it was told.
let rpcs = [];
const origFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (String(url).includes('/rpc/')) {
    quotaBody = JSON.parse(opts.body);
    rpcs.push({ name: String(url).split('/rpc/')[1], body: quotaBody, raw: String(opts.body) });
    return { ok: true, json: async () => ({ allowed: true, used: 1 }) };
  }
  return origFetch(url, opts);
};
await call({ messages: [{ role: 'user', content: 'hi' }], user_id: 'VICTIM-uuid' },
           { authorization: 'Bearer ' + await sign(KEY_A, claims('REAL-uuid')) });
ok(quotaBody && quotaBody.p_user_id === 'REAL-uuid',
   'the (signed) JWT subject is billed, NOT the user_id in the body (was: the body won)');

const onlyGuestMeter = (label) => {
  const names = rpcs.map(x => x.name);
  ok(names.length === 1 && names[0] === 'check_guest_quota' && !('p_user_id' in (rpcs[0]?.body || {})),
     label + ' is metered as a GUEST — the only RPC is check_guest_quota, with no p_user_id (' + (names.join(',') || 'no RPC at all') + ')');
};
quotaBody = null; rpcs = [];
await call({ messages: [{ role: 'user', content: 'hi' }], user_id: 'FORGED-uuid' }, { 'x-forwarded-for': '203.0.113.50' });
onlyGuestMeter('with no token, a caller who names a user_id in the body');
ok(rpcs.length === 1 && !rpcs.some(x => x.raw.includes('FORGED-uuid')),
   'and the body-supplied user_id reaches no meter at all — it is not an identity');

quotaBody = null; rpcs = [];
await call({ messages: [{ role: 'user', content: 'hi' }] },
           { authorization: 'Bearer ' + await sign(KEY_A, claims('STALE-uuid', 'http://db', { exp: Math.floor(Date.now() / 1000) - 60 })),
             'x-forwarded-for': '203.0.113.51' });
onlyGuestMeter('an EXPIRED token');
ok(rpcs.length === 1 && !rpcs.some(x => x.raw.includes('STALE-uuid')),
   'and the expired subject is never billed — letting a token lapse is not a way around the meter');
globalThis.fetch = origFetch;

// ── THE TOKEN IS VERIFIED, NOT DECODED (2 Dec 2026) ─────────────────────────────────────────────
// getUserId() used to atob the payload and believe its `sub`. A forged token naming any sub was billed
// through check_ai_quota as that "user"; a sub that is no real user makes that RPC error, the fallback
// error, and checkRateLimit() fail OPEN — so a forgery was unmetered and unlimited and never met the
// guest meter. The forgery case is asked FIRST below, on the code path as it now stands. Every forgery
// must land on check_guest_quota and NEVER on check_ai_quota; every real token on check_ai_quota with
// its OWN subject. "Metered as a guest" is asserted as WHICH RPC ran — zero RPCs is the hole itself.
{
  const U = 'http://db';
  let rp = [];
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('/rpc/')) {
      rp.push({ name: String(url).split('/rpc/')[1], body: JSON.parse(opts.body), raw: String(opts.body) });
      return { ok: true, json: async () => ({ allowed: true, used: 1 }) };
    }
    return origFetch(url, opts);
  };
  const ENVV = { SUPABASE_URL: U, SUPABASE_SERVICE_ROLE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon-key' };
  const HI = { messages: [{ role: 'user', content: 'hi' }] };
  // How ONE call carrying `token` was metered, and what it cost the auth server.
  const meter = async (token, base = U) => {
    reset({ ...ENVV, SUPABASE_URL: base }); rp = [];
    const a0 = authUserCalls.length, j0 = jwksFetches.length;
    const res = await call(HI, { authorization: 'Bearer ' + token, 'x-forwarded-for': '203.0.113.60' });
    const acct = rp.filter(x => x.name === 'check_ai_quota' || x.name === 'increment_ai_usage');
    return { status: res.status, names: rp.map(x => x.name), sub: acct.length ? acct[0].body.p_user_id : null,
             asked: authUserCalls.length - a0, jwks: jwksFetches.length - j0, raw: rp.map(x => x.raw).join('|') };
  };
  // A call that has not answered in `ms` is HUNG — a regression here would otherwise hang the suite.
  const settled = (p, ms = 6000) => Promise.race([p, new Promise((r) => setTimeout(() => r({ status: 'HUNG', names: [], sub: null, raw: '', jwks: 0, asked: 0 }), ms))]);
  const asUser = (m, sub) => m.status === 200 && m.names.join(',') === 'check_ai_quota' && m.sub === sub;
  const asGuest = (m) => m.status === 200 && m.names.join(',') === 'check_guest_quota' && m.sub === null;
  const label = (m) => '(' + (m.names.join(',') || 'NO RPC AT ALL') + (m.sub ? ' as ' + m.sub : '') + ')';
  const nowS = () => Math.floor(Date.now() / 1000);
  const RealNow = Date.now; let skew = 0;
  Date.now = () => RealNow.call(Date) + skew;
  // An unhandled rejection can end a Deno worker, taking every request on it with it. The stalled
  // bodies below are REAL locked streams, so a cleanup that touches them (body.cancel() rejects on a
  // locked stream) is counted here rather than passing silently.
  const unhandled = []; const onUnhandled = (e) => unhandled.push(String(e && e.message || e));
  process.on('unhandledRejection', onUnhandled);
  try {
    // 1. the real thing — the calibration every guest verdict below leans on.
    const good = await sign(KEY_A, claims('ALICE-uuid'));
    let m = await meter(good);
    ok(asUser(m, 'ALICE-uuid'),
       'a token SIGNED by the project key is metered by its own subject through check_ai_quota, not the guest meter ' + label(m));

    // 2. every forgery is a guest, its subject reaches no RPC, and none of them costs the auth server a call.
    const [gh, gp, gs] = good.split('.');
    const enc = (o) => b64u(JSON.stringify(o));
    const noSub = claims('NOSUB-x'); delete noSub.sub;
    const noExp = claims('NOEXP-uuid'); delete noExp.exp;
    const FORGED = [
      ['UNSIGNED — the exact token getUserId() used to believe', 'FORGED-uuid', unsigned(claims('FORGED-uuid'))],
      ['the real signature lifted onto a payload naming somebody else', 'MALLORY-uuid', gh + '.' + enc(claims('MALLORY-uuid')) + '.' + gs],
      ['signed by a key that is not the project\'s, claiming the project\'s kid', 'EVIL-uuid', await sign(KEY_EVIL, claims('EVIL-uuid'))],
      ['alg "none" with an empty signature', 'NONE-uuid', enc({ alg: 'none', typ: 'JWT' }) + '.' + enc(claims('NONE-uuid')) + '.'],
      ['alg "none" carrying a real signature', 'NONE2-uuid', enc({ alg: 'none', typ: 'JWT' }) + '.' + enc(claims('NONE2-uuid')) + '.' + gs],
      ['alg "NONE", capitalised', 'NONE3-uuid', enc({ alg: 'NONE', typ: 'JWT' }) + '.' + enc(claims('NONE3-uuid')) + '.x'],
      ['no alg at all', 'NOALG-uuid', enc({ typ: 'JWT', kid: 'kid-A' }) + '.' + enc(claims('NOALG-uuid')) + '.' + gs],
      ['EXPIRED, correctly signed', 'LAPSED-uuid', await sign(KEY_A, claims('LAPSED-uuid', U, { exp: nowS() - 1 }))],
      ['role "anon", correctly signed', 'ANON-uuid', await sign(KEY_A, claims('ANON-uuid', U, { role: 'anon' }))],
      ['role "service_role", correctly signed', 'SVC-uuid', await sign(KEY_A, claims('SVC-uuid', U, { role: 'service_role' }))],
      ['NO sub, correctly signed', 'NOSUB-x', await sign(KEY_A, noSub)],
      ['NO exp, correctly signed', 'NOEXP-uuid', await sign(KEY_A, noExp)],
      ['another project\'s issuer, correctly signed', 'OTHER-uuid', await sign(KEY_A, claims('OTHER-uuid', 'https://evil.example'))],
      ['an exp 400 days out, correctly signed', 'FOREVER-uuid', await sign(KEY_A, claims('FOREVER-uuid', U, { exp: nowS() + 400 * 86400 }))],
      ['an exp ten minutes past the 7-day maximum, correctly signed', 'PASTMAX-uuid', await sign(KEY_A, claims('PASTMAX-uuid', U, { exp: nowS() + 7 * 86400 + 600 }))],
      ['not valid for another hour (nbf), correctly signed', 'EARLY-uuid', await sign(KEY_A, claims('EARLY-uuid', U, { nbf: nowS() + 3600 }))],
      ['from an ANONYMOUS sign-in, correctly signed', 'ANONYMOUS-uuid', await sign(KEY_A, claims('ANONYMOUS-uuid', U, { is_anonymous: true }))],
      ['a truncated signature', 'ALICE-uuid', gh + '.' + gp + '.' + gs.slice(0, 40)],
      ['a signature that is not base64url', 'ALICE-uuid', gh + '.' + gp + '.!!!!'],
      ['garbage: not.a.jwt', 'not', 'not.a.jwt'],
      ['garbage: three empty parts', 'nothing', '..'],
      ['garbage: a JSON array for a header', 'ALICE-uuid', enc([1]) + '.' + gp + '.' + gs],
      ['garbage: 10,000 characters', 'xxxx', 'x'.repeat(10000)],
    ];
    for (const [what, sub, token] of FORGED) {
      m = await meter(token);
      ok(asGuest(m) && !m.raw.includes(sub) && m.asked === 0,
         'a token ' + what + ' is metered as a GUEST, its subject reaches no RPC, and the auth server is not asked ' +
         label(m) + (m.asked ? ', asked ' + m.asked : ''));
    }
    // The other side of three of those bounds, so none of them can pass by refusing everybody.
    m = await meter(await sign(KEY_A, claims('SOON-uuid', U, { nbf: nowS() + 30 })));
    ok(asUser(m, 'SOON-uuid'), 'a token whose nbf is 30s ahead (the clocks disagree a little) is still metered as itself ' + label(m));
    m = await meter(await sign(KEY_A, claims('MAXLIFE-uuid', U, { exp: nowS() + 7 * 86400 + 120 })));
    ok(asUser(m, 'MAXLIFE-uuid'),
       'a token at the 7-day maximum read by a clock two minutes behind the auth server is still metered as itself ' + label(m));
    const plain = claims('NOFIELD-uuid'); delete plain.is_anonymous;
    m = await meter(await sign(KEY_A, plain));
    ok(asUser(m, 'NOFIELD-uuid'), 'a token with NO is_anonymous field (an older token) is still metered as itself ' + label(m));

    // 3. a LEGACY token (HS256, from before the key rotation) is asked of the auth server, whose word decides.
    const hs = (sub, o) => enc({ alg: 'HS256', typ: 'JWT' }) + '.' + enc(claims(sub, U, o)) + '.' + b64u(Buffer.from('a-signature-only-gotrue-can-check'));
    const hsForged = hs('HSFORGED-uuid');
    m = await meter(hsForged);
    ok(m.asked === 1 && asGuest(m) && !m.raw.includes('HSFORGED-uuid'),
       'an HS256 token the auth server REFUSES (403) is metered as a GUEST ' + label(m) + ', asked ' + m.asked);
    const hsReal = hs('HSCLAIMED-uuid'); AUTH_USERS.set(hsReal, 'HSREAL-uuid');
    m = await meter(hsReal);
    const lastAsk = authUserCalls[authUserCalls.length - 1] || {};
    ok(m.asked === 1 && asUser(m, 'HSREAL-uuid'),
       'an HS256 token the auth server ACCEPTS is metered by the id IT answers with, not the payload\'s claim ' + label(m));
    ok(lastAsk.base === U && lastAsk.token === hsReal && lastAsk.apikey === 'anon-key',
       'and it was asked at SUPABASE_URL/auth/v1/user with that token as the bearer and the anon key (' +
       [lastAsk.base, lastAsk.token === hsReal, lastAsk.apikey].join(', ') + ')');
    m = await meter(hs('HSLAPSED-uuid', { exp: nowS() - 1 }));
    ok(asGuest(m) && m.asked === 0, 'an EXPIRED HS256 token is a guest without a round trip to the auth server (asked ' + m.asked + ')');

    // 4. the JWKS unreachable: a guest, never unmetered, never the unverified subject — and it recovers.
    //    (The key set is held for ONE auth base at a time, so each base's steps run together.)
    const DOWN = 'http://jwks-503', GONE = 'http://jwks-unreachable';
    JWKS_DOCS.set(DOWN, 'down');
    m = await meter(await sign(KEY_A, claims('DOWN-uuid', DOWN)), DOWN);
    ok(m.jwks === 1 && asGuest(m) && !m.raw.includes('DOWN-uuid'),
       'with the JWKS answering 503, a correctly signed token is metered as a GUEST — never unmetered, never by its unverified subject ' +
       label(m) + ', ' + m.jwks + ' JWKS fetch');
    m = await meter(await sign(KEY_A, claims('DOWN2-uuid', DOWN)), DOWN);
    ok(asGuest(m) && m.jwks === 0, 'a failed key set is not refetched on the very next request — an outage is not hammered (' + m.jwks + ' fetches)');
    JWKS_DOCS.set(DOWN, { keys: [KEY_A.jwk] });
    skew = 5100;
    m = await meter(await sign(KEY_A, claims('BACK-uuid', DOWN)), DOWN);
    ok(asUser(m, 'BACK-uuid') && m.jwks === 1, 'and once the JWKS answers again, five seconds later, signed-in people are metered as themselves ' + label(m));
    skew = 0;
    JWKS_DOCS.set(GONE, 'throw');
    m = await meter(await sign(KEY_A, claims('GONE-uuid', GONE)), GONE);
    ok(m.jwks === 1 && asGuest(m) && !m.raw.includes('GONE-uuid'),
       'with the JWKS unreachable (the fetch throws), a correctly signed token is metered as a GUEST, never unmetered ' +
       label(m) + ', ' + m.jwks + ' JWKS fetch');
    m = await meter(await sign(KEY_A, claims('GONE2-uuid', GONE)), GONE);
    ok(asGuest(m) && m.jwks === 0, 'a key set that THREW is not refetched on the very next request either (' + m.jwks + ' fetches)');
    // A body that STALLS after its headers. Before jsonWithin() the load never settled, so every
    // signed-in call on the isolate awaited it forever.
    {
      const STALL = 'http://jwks-stall';
      JWKS_DOCS.set(STALL, 'stall');
      const t0 = Date.now();
      m = await settled(meter(await sign(KEY_A, claims('STALL-uuid', STALL)), STALL));
      const waited = Date.now() - t0;
      ok(m.status !== 'HUNG' && asGuest(m) && !m.raw.includes('STALL-uuid') && waited < 5000,
         'a JWKS whose BODY stalls at a cold start is cut off and the call is metered as a GUEST, not hung (' + label(m) + ', ' + waited + 'ms)');
      const t1 = Date.now();
      m = await settled(meter(await sign(KEY_A, claims('STALL2-uuid', STALL)), STALL));
      ok(m.status !== 'HUNG' && asGuest(m) && Date.now() - t1 < 1000,
         'and the next call does not wait on the stalled load — it answers at once (' + label(m) + ', ' + (Date.now() - t1) + 'ms)');
      JWKS_DOCS.set(STALL, { keys: [KEY_A.jwk] });
      skew = 5100;
      m = await settled(meter(await sign(KEY_A, claims('STALL3-uuid', STALL)), STALL));
      ok(asUser(m, 'STALL3-uuid'), 'and once the JWKS answers, signed-in people are metered as themselves again ' + label(m));
      skew = 0;
    }
    {
      const hsStall = enc({ alg: 'HS256', typ: 'JWT' }) + '.' + enc(claims('HSSTALL-uuid', U)) + '.' + b64u(Buffer.from('stalls'));
      AUTH_USERS.set(hsStall, 'STALL');
      const t0 = Date.now();
      m = await settled(meter(hsStall));
      ok(m.status !== 'HUNG' && asGuest(m) && Date.now() - t0 < 5000 && !m.raw.includes('HSSTALL-uuid'),
         'an auth server whose answer STALLS after its headers is cut off, and the legacy token is a GUEST (' + label(m) + ', ' + (Date.now() - t0) + 'ms)');
    }

    // 5. a flood of unknown kids refetches the key set ONCE in five minutes — and that one refetch is real.
    {
      const base = 'http://kid-flood';
      JWKS_DOCS.set(base, { keys: [KEY_A.jwk] });
      m = await meter(await sign(KEY_A, claims('FLOOD-A-uuid', base)), base);
      ok(asUser(m, 'FLOOD-A-uuid') && m.jwks === 1, 'calibration — the flood\'s project is signed into with one JWKS fetch ' + label(m));
      JWKS_DOCS.set(base, { keys: [KEY_A.jwk, KEY_B.jwk] });                // the project rotates a key in
      const tB = await sign(KEY_B, claims('FLOOD-B-uuid', base));
      skew = 5 * 60 * 1000 + 1000;                                            // the refetch window has passed
      const j0 = jwksFetches.length, a0 = authUserCalls.length; const floods = [];
      for (let i = 0; i < 20; i++) {
        floods.push(await meter(await sign(KEY_EVIL, claims('KID' + i + '-uuid', base), { kid: 'random-' + i + '-' + Math.random() }), base));
      }
      const refetches = jwksFetches.length - j0;
      ok(floods.every(asGuest), '20 tokens carrying random kids are all metered as guests (' + floods.filter(asGuest).length + ' of 20)');
      ok(refetches === 1, '20 random kids refetch the key set ONCE in the five-minute window, not once each (' + refetches + ' JWKS fetches)');
      ok(authUserCalls.length - a0 === 0, 'and not one of them falls through to /auth/v1/user (' + (authUserCalls.length - a0) + ' calls)');
      m = await meter(tB, base);
      ok(asUser(m, 'FLOOD-B-uuid') && m.jwks === 0,
         'and that one refetch loaded the ROTATED key: a token it signed is metered as itself, with no further fetch ' + label(m));
      skew = 0;
    }

    // 6. a verified token is cached — keyed by a hash, bounded, and never outliving the token.
    {
      let verifies = 0;
      const realVerify = subtle.verify;
      subtle.verify = async function (...a) { verifies++; return realVerify.apply(this, a); };
      try {
        const t = await sign(KEY_A, claims('CACHED-uuid'));
        const v0 = verifies; const m1 = await meter(t); const v1 = verifies; const m2 = await meter(t); const v2 = verifies;
        ok(v1 - v0 === 1, 'calibration — the instrument counts the proxy\'s signature verification (' + (v1 - v0) + ')');
        ok(v2 - v1 === 0, 'the same valid token twice is verified ONCE — the second answer comes from the cache (' + (v2 - v0) + ' verifications)');
        ok(asUser(m1, 'CACHED-uuid') && asUser(m2, 'CACHED-uuid'),
           'and the cached call is still METERED by its subject — a cache hit is not a free pass ' + label(m2));
        const short = await sign(KEY_A, claims('SHORT-uuid', U, { exp: nowS() + 120 }));
        const s1 = await meter(short);
        skew = 121000;
        const s2 = await meter(short);
        skew = 0;
        ok(asUser(s1, 'SHORT-uuid') && asGuest(s2),
           'a cached verification does not outlive its token: two minutes on, the same token is a guest ' + label(s1) + ' then ' + label(s2));
        const first = await sign(KEY_A, claims('FIRST-uuid'));
        await meter(first);
        for (let i = 0; i < 600; i++) await meter(await sign(KEY_A, claims('FILL' + i + '-uuid')));
        const vb = verifies; const mb = await meter(first);
        ok(verifies - vb === 1 && asUser(mb, 'FIRST-uuid'),
           'the cache is BOUNDED: after 600 other tokens the first is verified again, and still metered as itself (' + (verifies - vb) + ')');
      } finally { subtle.verify = realVerify; }
    }

    // 7. a REVOKED key stops verifying new tokens within ten minutes, even though its kid is known.
    {
      const base = 'http://revoke';
      JWKS_DOCS.set(base, { keys: [KEY_A.jwk] });
      m = await meter(await sign(KEY_A, claims('REV-0-uuid', base)), base);
      ok(asUser(m, 'REV-0-uuid') && m.jwks === 1, 'calibration — the revoking project is signed into with one JWKS fetch ' + label(m));
      JWKS_DOCS.set(base, { keys: [KEY_B.jwk] });                             // the project revokes kid-A
      skew = 9 * 60 * 1000;
      m = await meter(await sign(KEY_A, claims('REV-9-uuid', base)), base);
      ok(asUser(m, 'REV-9-uuid') && m.jwks === 0,
         'nine minutes on, the set is not yet refreshed — the window is bounded, not zero ' + label(m) + ', ' + m.jwks + ' fetches');
      skew = 10 * 60 * 1000 + 1000;
      m = await meter(await sign(KEY_A, claims('REV-10-uuid', base)), base);
      ok(asGuest(m) && m.jwks === 1 && !m.raw.includes('REV-10-uuid'),
         'ten minutes on, the set is refreshed and a NEW token from the revoked key is a GUEST ' + label(m) + ', ' + m.jwks + ' fetch');
      m = await meter(await sign(KEY_B, claims('REV-B-uuid', base)), base);
      ok(asUser(m, 'REV-B-uuid') && m.jwks === 0, 'and the key that replaced it verifies with no further fetch ' + label(m));
      JWKS_DOCS.set(base, 'down');
      skew = 21 * 60 * 1000;
      m = await meter(await sign(KEY_B, claims('REV-DOWN-uuid', base)), base);
      ok(asUser(m, 'REV-DOWN-uuid') && m.jwks === 1,
         'a refresh that FAILS keeps the set it had — an outage at refresh time does not turn everybody into a guest ' + label(m));
      m = await meter(await sign(KEY_B, claims('REV-DOWN2-uuid', base)), base);
      ok(asUser(m, 'REV-DOWN2-uuid') && m.jwks === 0, 'and the failed refresh is not retried on the very next call (' + m.jwks + ' fetches)');
      // The likelier outage shape: the fetch THROWS (a timeout, an unreachable host), not a tidy 503.
      JWKS_DOCS.set(base, 'throw');
      skew = 32 * 60 * 1000;
      m = await meter(await sign(KEY_B, claims('REV-THROW-uuid', base)), base);
      ok(asUser(m, 'REV-THROW-uuid') && m.jwks === 1, 'a refresh that THROWS also keeps the set it had ' + label(m) + ', ' + m.jwks + ' fetch');
      m = await meter(await sign(KEY_B, claims('REV-THROW2-uuid', base)), base);
      ok(asUser(m, 'REV-THROW2-uuid') && m.jwks === 0, 'and a thrown refresh is not retried on the very next call either (' + m.jwks + ' fetches)');
      // And a refresh whose body STALLS: before jsonWithin(), this one call hung and so did every later one.
      JWKS_DOCS.set(base, 'stall');
      skew = 43 * 60 * 1000;
      const t0 = Date.now();
      m = await settled(meter(await sign(KEY_B, claims('REV-STALL-uuid', base)), base));
      ok(m.status !== 'HUNG' && asUser(m, 'REV-STALL-uuid') && Date.now() - t0 < 5000,
         'a refresh whose body STALLS is cut off and the old set is kept ' + label(m) + ', ' + (Date.now() - t0) + 'ms');
      JWKS_DOCS.set(base, { keys: [KEY_B.jwk] });
      // Ten minutes after the stalled refresh the NEXT one is due. Before the fix it awaited the same
      // stuck load and hung — the shape review reproduced as "it never recovers".
      skew = 54 * 60 * 1000;
      const t1 = Date.now();
      m = await settled(meter(await sign(KEY_B, claims('REV-AFTER-uuid', base)), base));
      ok(m.status !== 'HUNG' && asUser(m, 'REV-AFTER-uuid') && m.jwks === 1 && Date.now() - t1 < 1000,
         'and the next refresh, ten minutes on, is a real fetch that answers promptly (' + label(m) + ', ' + m.jwks + ' fetch, ' + (Date.now() - t1) + 'ms)');
      skew = 0;
    }
    await new Promise((r) => setTimeout(r, 50));
    ok(unhandled.length === 0, 'no unhandled promise rejection anywhere in token verification, stalled bodies included (' + (unhandled.join(' | ') || 'none') + ')');
  } finally { Date.now = RealNow; globalThis.fetch = origFetch; process.off('unhandledRejection', onUnhandled); }
}

// ── THE CACHE IS KEYED BY A HASH, NEVER BY THE TOKEN (2 Dec 2026) ───────────────────────────────
// Review found this had no assertion: `const cacheKey = token;` left all 177 checks green. The harm is
// quiet — live session tokens sitting in function memory, where a heap dump would hold them. The Map
// is internal to index.ts and not exported, so this reads the source with comments stripped (the
// comment above the Map says "sha256(token)", which an unstripped read would find on broken code).
{
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../supabase/functions/ai-proxy/index.ts', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(?<!:)\/\/[^\n]*/g, '');
  const assigns = src.match(/\bcacheKey\s*=[^=][^;]*;/g) || [];
  const gets = src.match(/\bverified\.get\(([^)]*)\)/g) || [];
  const sets = src.match(/\bverified\.set\(([^,)]*)/g) || [];
  const remembers = [...src.matchAll(/(function\s+)?\brememberVerified\(([^,)]*)/g)].filter(x => !x[1]).map(x => 'rememberVerified(' + x[2]);
  ok(assigns.length === 1 && /^cacheKey\s*=\s*await sha256hex\(token\);$/.test(assigns[0]),
     'the verified-token cache key is assigned exactly once, from sha256hex(token) (' + JSON.stringify(assigns) + ')');
  ok(gets.length >= 1 && gets.every(g => g === 'verified.get(cacheKey)'),
     'every cache READ is by that hash (' + JSON.stringify(gets) + ')');
  ok(remembers.length >= 1 && remembers.every(r => r === 'rememberVerified(cacheKey'),
     'every cache WRITE is handed that hash (' + JSON.stringify(remembers) + ')');
  ok(sets.length === 1 && sets[0] === 'verified.set(k',
     'and the one Map write is the bounded helper\'s, keyed by what it was handed (' + JSON.stringify(sets) + ')');
}

// ── …AND ASKED OF THE FUNCTION'S OWN MEMORY, NOT ONLY ITS SOURCE (2 Dec 2026) ───────────────────
// Review found five edits that put raw tokens back into long-lived memory and kept the text check above
// green — sha256hex simply returning its input among them. So a COPY of index.ts is loaded with every
// module-level Map exposed, one signed token is driven through its real handler twice, and every key
// and value is searched for the token and for its signature segment. Calibrated both ways: the search
// must find a token planted in a Map, and the drive must actually have cached something.
{
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const src = fs.readFileSync(new URL('../supabase/functions/ai-proxy/index.ts', import.meta.url), 'utf8');
  const mapNames = [...src.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*new Map\(/gm)].map(x => x[1]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aiproxy-heap-'));
  const copy = path.join(dir, 'index.ts');
  fs.writeFileSync(copy, src + '\n;globalThis.__aiproxyHeap = { ' + mapNames.map(n => n + ': ' + n).join(', ') + ' };\n');
  const realServe = globalThis.Deno.serve; let h2 = null;
  globalThis.Deno.serve = (h) => { h2 = h; };
  try { await import(pathToFileURL(copy).href); } finally { globalThis.Deno.serve = realServe; }
  const heap = globalThis.__aiproxyHeap || {};
  const holds = (maps, needles) => {
    for (const [name, mp] of Object.entries(maps)) {
      if (!(mp instanceof Map)) continue;
      for (const [k, v] of mp) {
        let vs = ''; try { vs = JSON.stringify(v) || ''; } catch (_) { vs = String(v); }
        for (const n of needles) if (String(k).includes(n) || vs.includes(n)) return name;
      }
    }
    return null;
  };
  reset({ SUPABASE_URL: 'http://heap', SUPABASE_SERVICE_ROLE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon-key' });
  const tok = await sign(KEY_A, claims('HEAP-uuid', 'http://heap'));
  const needles = [tok, tok.split('.')[2]];
  const size = () => Object.values(heap).reduce((n, mp) => n + (mp instanceof Map ? mp.size : 0), 0);
  const before = size();
  for (let i = 0; i < 2; i++) {
    await h2(new Request('http://x/', { method: 'POST',
      headers: { 'Content-Type': 'application/json', authorization: 'Bearer ' + tok, 'x-forwarded-for': '203.0.113.61' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }) }));
  }
  ok(mapNames.length >= 1 && size() > before,
     'calibration — a copy of the proxy loads with its module-level Maps exposed (' + mapNames.join(', ') + '), and the drive cached something in them (' + before + ' -> ' + size() + ')');
  ok(holds({ planted: new Map([['x', { t: tok }]]) }, needles) === 'planted',
     'calibration — the memory search finds a token planted in a Map');
  const where = holds(heap, needles);
  ok(where === null, 'after a signed call, no module-level Map holds the access token or its signature, as a key or inside a value (' + (where || 'none') + ')');
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
}

// ── A GUEST IS METERED, BY CONNECTION (2 Dec 2026) ──────────────────────────────────────────────
// Driven before the fix with SUPABASE_URL and the service key set, so the limiter was armed: 250 guest
// calls in a row, 0 refused, 0 RPCs. A guest sends the publishable key, which is not a JWT, so
// getUserId() returned null and checkRateLimit() allowed null. The stub below mirrors
// supabase/migrations/20261123_ai_guest_usage.sql exactly: the caller's bucket is counted first and
// refused over p_per_bucket; then the day's '*' total is counted and refused over p_total.
{
  const GUEST_ENV = { SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'svc' };
  let gdb = new Map(), grpcs = [], rpcMode = 'mirror';
  const bump = (k) => { const v = (gdb.get(k) || 0) + 1; gdb.set(k, v); return v; };
  const mirror = (b) => {
    if (b.p_bucket != null && bump(b.p_bucket) > b.p_per_bucket) return { allowed: false, why: 'mine' };
    if (bump('*') > b.p_total) return { allowed: false, why: 'all' };
    return { allowed: true };
  };
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes('/rpc/')) {
      const name = u.split('/rpc/')[1], b = JSON.parse(opts.body);
      grpcs.push({ name, body: b, raw: String(opts.body) });
      if (name === 'check_guest_quota') {
        if (rpcMode === 'error500') return { ok: false, status: 500, json: async () => ({ message: 'boom' }) };
        if (rpcMode === 'throw') throw new Error('network down');
        return { ok: true, json: async () => mirror(b) };
      }
      return { ok: true, json: async () => ({ allowed: true, used: 1 }) };
    }
    return origFetch(url, opts);
  };
  const greset = (o = {}) => { reset({ ...GUEST_ENV, ...o }); gdb = new Map(); grpcs = []; rpcMode = 'mirror'; };
  const HI = { messages: [{ role: 'user', content: 'hi' }] };
  const from = (ip) => ({ 'x-forwarded-for': ip });
  const providerCalls = () => calls.filter(c => !['quota', 'other'].includes(c.who)).length;
  const lastBucket = () => (grpcs.filter(x => x.name === 'check_guest_quota').pop() || {}).body?.p_bucket;

  // 1. one connection gets its 100, then the warm refusal; a different connection is untouched.
  greset();
  let served = 0, firstRefusal = null;
  for (let i = 0; i < 101; i++) {
    const res = await call(HI, from('203.0.113.7'));
    if (res.status === 200 && res.body.text) served++;
    else if (!firstRefusal) firstRefusal = { i, res, providers: providerCalls() };
  }
  ok(served === 100 && firstRefusal?.i === 100,
     'a guest connection is served 100 times and refused on the 101st (served ' + served + ', first refusal at call ' +
     (firstRefusal ? firstRefusal.i + 1 : 'never') + ')');
  ok(firstRefusal?.res.status === 429 && firstRefusal.res.body.error === 'rate_limited' && firstRefusal.res.body.needs_credits === false,
     'the refusal is a 429 the app already understands — error "rate_limited", needs_credits false (' +
     firstRefusal?.res.status + ' ' + firstRefusal?.res.body.error + ')');
  const _mine = String(firstRefusal?.res.body.message || '');
  ok(/within a day/.test(_mine) && /keeps working/.test(_mine) && /Making an account gives you your own allowance/.test(_mine),
     'and it says what is true: it is back within a day, the rest of the app works, making an account gives an allowance (' + _mine.slice(0, 60) + '…)');
  // THE BUCKET IS A WHOLE IPv4 ADDRESS, and a carrier's shared address, a campus or a café puts many
  // people behind one, so this can be somebody's FIRST request (2 Dec 2026). It said "You've used
  // today's coach" — a claim about what they did. It must not say they used it, and must say who else
  // can be on the connection.
  ok(!/\byou(?:'|’)?ve used\b|\byou used\b|\byou have used\b/i.test(_mine),
     'the per-connection refusal never tells the person THEY used the coach up (' + _mine.slice(0, 60) + '…)');
  ok(/this connection/.test(_mine) && /other people/.test(_mine) && /(Wi-Fi|network)/.test(_mine),
     'and it says the allowance belongs to the connection, which can include other people on the same Wi-Fi or network');
  ok(!/Signing in/.test(_mine), 'and it uses the app\'s own words for the way out — "Making an account", not "Signing in"');
  ok(firstRefusal && firstRefusal.providers === 0, 'a refused guest call reaches no model (' + firstRefusal?.providers + ' provider calls)');
  let other = await call(HI, from('198.51.100.9'));
  ok(other.status === 200 && other.body.text === 'from gemini',
     'while a guest on a DIFFERENT connection is still served — the limit is theirs, not everyone\'s (' + other.status + ')');

  // 2. the day's total across every guest.
  greset({ GUEST_DAILY_LIMIT_TOTAL: '5' });
  const totals = [];
  for (let i = 1; i <= 6; i++) totals.push(await call(HI, from('192.0.2.' + i)));
  ok(totals.slice(0, 5).every(x => x.status === 200) && totals[5].status === 429,
     'GUEST_DAILY_LIMIT_TOTAL bounds the day across six different connections — five served, the sixth refused (' +
     totals.map(x => x.status).join(',') + ')');
  ok(/as many people without an account as it can today/.test(String(totals[5].body.message)) &&
     /Making an account gives you your own allowance/.test(String(totals[5].body.message)) &&
     !/Signing in/.test(String(totals[5].body.message)),
     'and the sixth is told the coach is full for people without an account today, not that THEY used it up — and "Making an account", not "Signing in"');
  ok(grpcs.every(x => x.body.p_per_bucket === 100 && x.body.p_total === 5),
     'the per-connection limit defaults to 100 and the env total is the one sent (' +
     JSON.stringify(grpcs[0]?.body && { p: grpcs[0].body.p_per_bucket, t: grpcs[0].body.p_total }) + ')');
  greset();
  await call(HI, from('192.0.2.1'));
  ok(grpcs[0]?.body.p_total === 1000, 'and the day\'s total defaults to 1000 (' + grpcs[0]?.body.p_total + ')');

  // 3. the address never reaches the database, and a bucket cannot be followed across days or salts.
  greset();
  await call(HI, from('203.0.113.7'));
  const b1 = lastBucket();
  ok(/^[0-9a-f]{32}$/.test(String(b1)) && !grpcs.some(x => x.raw.includes('203.0.113.7')),
     'the bucket is 32 hex characters and the address appears nowhere in what is sent (' + b1 + ')');
  const RealDate = Date;
  const onDay = async (iso, fn) => {
    const fixed = RealDate.parse(iso);
    globalThis.Date = class extends RealDate {
      constructor(...a) { super(...(a.length ? a : [fixed])); }
      static now() { return fixed; }
    };
    try { return await fn(); } finally { globalThis.Date = RealDate; }
  };
  const dayA = await onDay('2026-12-02T09:00:00Z', async () => { greset(); await call(HI, from('203.0.113.7')); return lastBucket(); });
  const dayA2 = await onDay('2026-12-02T21:00:00Z', async () => { greset(); await call(HI, from('203.0.113.7')); return lastBucket(); });
  const dayB = await onDay('2026-12-03T09:00:00Z', async () => { greset(); await call(HI, from('203.0.113.7')); return lastBucket(); });
  ok(dayA && dayA === dayA2, 'calibration — the same connection on the same UTC day keeps one bucket (' + dayA + ')');
  ok(dayA && dayB && dayA !== dayB, 'the same connection on the NEXT day gets a different bucket, so nothing links the two (' + dayB + ')');
  greset({ GUEST_KEY_SALT: 'salt-one' }); await call(HI, from('203.0.113.7')); const s1 = lastBucket();
  greset({ GUEST_KEY_SALT: 'salt-two' }); await call(HI, from('203.0.113.7')); const s2 = lastBucket();
  ok(s1 && s2 && s1 !== s2, 'GUEST_KEY_SALT is in the hash — two salts, two buckets for one address');

  // 4. IPv6 by /64, and IPv4 carried inside IPv6 is still that IPv4 address.
  const bucketOf = async (ip) => { greset(); await call(HI, from(ip)); return lastBucket(); };
  const v6a = await bucketOf('2001:db8:1:2::a'), v6b = await bucketOf('2001:db8:1:2:ffff::b');
  const v6pad = await bucketOf('2001:0DB8:0001:0002:0000:0000:0000:0001');
  const v6other = await bucketOf('2001:db8:1:3::a');
  ok(v6a && v6a === v6b && v6a === v6pad,
     'two addresses in one IPv6 /64 share a bucket, however they are written (' + v6a + ')');
  ok(v6other && v6other !== v6a, 'calibration — the NEXT /64 is a different bucket, so the bucket is not a constant');
  const mapped7 = await bucketOf('::ffff:203.0.113.7'), plain7 = await bucketOf('203.0.113.7');
  const mapped9 = await bucketOf('::ffff:198.51.100.9');
  ok(mapped7 === plain7 && mapped9 !== mapped7,
     'an IPv4-mapped address is its IPv4 address — not one 0:0:0:0 bucket shared by every such client (' + mapped7 + ' / ' + mapped9 + ')');

  // 5. no address: the total still applies, and nobody is lumped into one shared bucket.
  greset({ GUEST_DAILY_LIMIT_PER_IP: '1', GUEST_DAILY_LIMIT_TOTAL: '2' });
  const n1 = await call(HI), n2 = await call(HI), n3 = await call(HI);
  ok(grpcs.length === 3 && grpcs.every(x => x.name === 'check_guest_quota' && x.body.p_bucket === null),
     'a guest with no address header is still metered, with p_bucket null (' + JSON.stringify(grpcs.map(x => x.body.p_bucket)) + ')');
  ok(n1.status === 200 && n2.status === 200,
     'two address-less guests are NOT lumped into one bucket — with a per-connection limit of 1 both are served (' + n1.status + ',' + n2.status + ')');
  ok(n3.status === 429 && /as many people without an account/.test(String(n3.body.message)),
     'and the day\'s total still bounds them (' + n3.status + ')');
  greset();
  await call(HI, { 'cf-connecting-ip': '198.51.100.20', 'x-forwarded-for': '203.0.113.7' });
  const cfB = lastBucket();
  greset(); await call(HI, from('198.51.100.20'));
  ok(cfB && cfB === lastBucket(), 'cf-connecting-ip is read before x-forwarded-for');
  greset(); await call(HI, from('198.51.100.21, 10.0.0.1, 10.0.0.2'));
  const xffB = lastBucket(); greset(); await call(HI, from('198.51.100.21'));
  ok(xffB && xffB === lastBucket(), 'and the LEFTMOST x-forwarded-for entry is the client');

  // 6. a signed-in person is never sent to the guest meter.
  greset({ GUEST_DAILY_LIMIT_TOTAL: '0' });
  const signed = await call(HI, { authorization: 'Bearer ' + await sign(KEY_A, claims('REAL-uuid')),
                                   'x-forwarded-for': '203.0.113.7' });
  ok(signed.status === 200 && grpcs.length === 1 && grpcs[0].name === 'check_ai_quota',
     'a signed-in caller is metered by account and never by the guest meter, even with the guest pool at 0 (' +
     grpcs.map(x => x.name).join(',') + ')');

  // 7. fail open, exactly as checkRateLimit does: a missing migration must not silence the coach.
  greset({ GUEST_DAILY_LIMIT_TOTAL: '0' }); rpcMode = 'error500';
  const e500 = await call(HI, from('203.0.113.7'));
  greset({ GUEST_DAILY_LIMIT_TOTAL: '0' }); rpcMode = 'throw';
  const eThrow = await call(HI, from('203.0.113.7'));
  ok(e500.status === 200 && eThrow.status === 200,
     'an RPC that errors or throws fails OPEN, so a missing migration cannot silence the coach (' + e500.status + ',' + eThrow.status + ')');

  // 8. the output ceiling — clamped, never refused, and the app's own sizes are untouched.
  greset();
  const outOf = () => (calls.find(c => c.who === 'gemini') || {}).body?.generationConfig?.maxOutputTokens;
  await call({ ...HI, max_tokens: 1000000 }, from('203.0.113.7'));
  const big = outOf();
  await call({ ...HI, max_tokens: 4000 }, from('203.0.113.7'));
  const app4k = outOf();
  await call({ ...HI, max_tokens: 6000 }, from('203.0.113.7'));
  const retry6k = outOf();
  await call(HI, from('203.0.113.7'));
  const dflt = outOf();
  ok(big === 6000, 'max_tokens 1,000,000 reaches Gemini as 6000, the most the app ever asks for (' + big + ')');
  ok(app4k === 4000 && retry6k === 6000 && dflt === 1024,
     'and the app\'s own sizes pass unchanged — 4000, the 6000 retry, and the 1024 default (' + [app4k, retry6k, dflt].join(',') + ')');
  await call({ action: 'vision', prompt: 'x', image_base64: 'aGk=', max_tokens: 999999 }, from('203.0.113.7'));
  const vBig = outOf();
  await call({ action: 'vision', prompt: 'x', image_base64: 'aGk=', max_tokens: 4000 }, from('203.0.113.7'));
  const v4k = outOf();
  ok(vBig === 6000 && v4k === 4000, 'the camera path is clamped the same way, and its real 4000 is untouched (' + vBig + ',' + v4k + ')');
  greset({ MISTRAL_API_KEY: 'm' });
  await call({ ...HI, max_tokens: 50000, prefer: 'mistral' }, from('203.0.113.7'));
  ok((calls.find(c => c.who === 'mistral') || {}).body?.max_tokens === 6000,
     'and an OpenAI-shaped provider is sent the clamped value too, not only Gemini');

  // 9 + 10. size refused BEFORE anything is counted or forwarded.
  const tooBig = async (body) => {
    greset(); const res = await call(body, from('203.0.113.7'));
    return { res, rpc: grpcs.length, providers: providerCalls() };
  };
  const p1 = await tooBig({ messages: [{ role: 'user', content: 'x'.repeat(200001) }] });
  ok(p1.res.status === 413 && p1.res.body.error === 'too_large',
     'a 200,001-character prompt is refused with 413 too_large (' + p1.res.status + ')');
  ok(p1.rpc === 0 && p1.providers === 0,
     'before ANY counting or forwarding — 0 RPCs, 0 provider calls (' + p1.rpc + ' RPC, ' + p1.providers + ' provider)');
  const p0 = await tooBig({ system: 's'.repeat(20000), messages: Array.from({ length: 20 }, (_, i) =>
    ({ role: i % 2 ? 'assistant' : 'user', content: 'y'.repeat(6500) })) });
  ok(p0.res.status === 200 && p0.rpc === 1,
     'while 150,000 characters across twenty messages and a system prompt — the coach\'s worst real case — is served (' + p0.res.status + ')');
  const pMany = await tooBig({ messages: Array.from({ length: 20000 }, () => ({ role: 'user', content: '' })) });
  ok(pMany.res.status === 413 && pMany.providers === 0,
     'twenty thousand EMPTY messages are refused too — every message counts, not only its content (' + pMany.res.status + ')');
  const pSys = await tooBig({ system: 'z'.repeat(150000), prompt: 'z'.repeat(60000), action: 'vision', image_base64: 'aGk=' });
  ok(pSys.res.status === 413, 'the system and prompt fields count toward the ceiling on the camera path (' + pSys.res.status + ')');
  const img = await tooBig({ action: 'vision', prompt: 'x', image_base64: 'A'.repeat(4000001) });
  ok(img.res.status === 413 && img.rpc === 0 && img.providers === 0,
     'a 4,000,001-character image is refused with 413, uncounted and unforwarded (' + img.res.status + ')');
  const imgOk = await tooBig({ action: 'vision', prompt: 'x', image_base64: 'A'.repeat(4000000) });
  ok(imgOk.res.status === 200 && imgOk.res.body.provider === 'gemini-vision',
     'while a 4,000,000-character image is still read (' + imgOk.res.status + ')');

  // 12. the signed-in refusal is honest too: no credits anyone can buy, no "midnight".
  greset();
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('/rpc/check_ai_quota')) return { ok: true, json: async () => ({ allowed: false, used: 201, bonus_remaining: 0 }) };
    return origFetch(url, opts);
  };
  const refusedSigned = await call(HI, { authorization: 'Bearer ' + await sign(KEY_A, claims('REAL-uuid')) });
  const sMsg = String(refusedSigned.body.message || '');
  ok(refusedSigned.status === 429 && refusedSigned.body.error === 'rate_limited' && /comes back within a day/.test(sMsg),
     'a signed-in person over their limit is told it comes back within a day (' + refusedSigned.status + ')');
  ok(!/credit/i.test(sMsg + _mine + totals[5].body.message) && !/midnight/i.test(sMsg + _mine + totals[5].body.message),
     'and no refusal promises credits nobody can buy, or a "midnight" that is 00:00 UTC (' + sMsg + ')');
  globalThis.fetch = origFetch;
}

// ── THE PROXY AND THE MIGRATION AGREE ON THE CALL ───────────────────────────────────────────────
// The stub above mirrors the SQL, and nothing tied the two together. PostgREST answers a wrong RPC name
// or a wrong argument name with 404, checkGuestLimit() reads non-OK and fails OPEN — every guest
// uncapped in production with this whole suite green. So the call the handler ACTUALLY makes is
// compared with the function the migration ACTUALLY declares (comments stripped first, because the
// migration's own explanation names things it does not do).
{
  const fs = await import('node:fs');
  const sql = fs.readFileSync(new URL('../supabase/migrations/20261123_ai_guest_usage.sql', import.meta.url), 'utf8')
    .replace(/--.*$/gm, '');
  const sig = sql.match(/create or replace function public\.(\w+)\s*\(([^)]*)\)/i);
  const sqlName = sig ? sig[1] : null;
  const sqlParams = (sig ? sig[2] : '').split(',').map(s => s.trim().split(/\s+/)[0]).filter(Boolean).sort();
  reset({ SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'svc' });
  const seenRpc = [];
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes('/rpc/')) {
      seenRpc.push({ name: String(url).split('/rpc/')[1], keys: Object.keys(JSON.parse(opts.body)).sort() });
      return { ok: true, json: async () => ({ allowed: true }) };
    }
    return origFetch(url, opts);
  };
  await call({ messages: [{ role: 'user', content: 'hi' }] }, { 'x-forwarded-for': '203.0.113.7' });
  globalThis.fetch = origFetch;
  ok(sqlName === 'check_guest_quota' && seenRpc.length === 1 && seenRpc[0].name === sqlName,
     'the guest meter calls the RPC the migration declares (' + (seenRpc[0] && seenRpc[0].name) + ' vs ' + sqlName + ')');
  ok(sqlParams.length === 3 && JSON.stringify(seenRpc[0] && seenRpc[0].keys) === JSON.stringify(sqlParams),
     'with exactly the argument names it declares — a mismatch would be a 404 and a silent fail-open (' +
     JSON.stringify(seenRpc[0] && seenRpc[0].keys) + ' vs ' + JSON.stringify(sqlParams) + ')');
  ok(/'why'\s*,\s*'mine'/.test(sql) && /'why'\s*,\s*'all'/.test(sql),
     'and the SQL returns the two refusal reasons the proxy turns into words, "mine" and "all"');
  // A direct call from any client with p_total 0 would spend the day's whole guest pool for everyone,
  // so the anon and signed-in roles must not be able to execute it, and nothing may grant it back.
  const revoke = sql.match(/revoke all on function public\.check_guest_quota\([^)]*\) from ([^;]+);/i);
  ok(!!revoke && ['public', 'anon', 'authenticated'].every(r => new RegExp('\\b' + r + '\\b').test(revoke[1])),
     'public, anon and authenticated cannot execute check_guest_quota (' + (revoke ? revoke[1].trim() : 'no revoke found') + ')');
  ok(!/grant[^;]*check_guest_quota[^;]*\bto\b[^;]*\b(anon|authenticated|public)\b/i.test(sql) &&
     /grant execute on function public\.check_guest_quota\([^)]*\) to service_role/i.test(sql),
     'and the only grant is to service_role, which is what the proxy calls it with');
  ok(/alter table public\.ai_guest_usage enable row level security/i.test(sql) && !/create policy/i.test(sql),
     'the counts table has row level security and no policy, so only the service role can read it');
}

// ── THE HEVY BRANCH IS NOT A PROXY TO ANYWHERE (2 Dec 2026) ─────────────────────────────────────
// It runs before any identity check and built "https://api.hevyapp.com" + path, so a path of
// ".evil.example/x" resolved to host api.hevyapp.com.evil.example. Every Hevy path the app sends
// begins /v1/.
{
  reset();
  const hevy = async (p) => { const res = await call({ action: 'hevy', hevy_key: 'k', hevy_path: p });
    return { res, urls: calls.map(c => c.url) }; };
  const okPath = await hevy('/v1/workouts?page=1');
  ok(okPath.res.status === 200 && okPath.urls.length === 1 && okPath.urls[0] === 'https://api.hevyapp.com/v1/workouts?page=1',
     'calibration — a real Hevy path is still proxied, to Hevy (' + okPath.urls.join(',') + ')');
  for (const bad of ['.evil.example/x', '@evil.example/x', ':443@evil.example/v1/', 'v1/workouts', '/v2/x']) {
    const h = await hevy(bad);
    ok(h.res.status === 400 && h.res.body.error === 'bad_hevy_path' && h.urls.length === 0,
       'Hevy path ' + JSON.stringify(bad) + ' is refused with 400 and nothing is fetched (' + h.res.status + ', ' + h.urls.length + ' fetches)');
  }
}

// ── the fallback chain ──────────────────────────────────────────────────────────────────────────
reset();
let r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(r.body.provider === 'gemini' && r.body.text === 'from gemini', 'the free provider answers first');

reset(); behaviour.gemini = 'fail';
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(r.body.provider === 'groq', 'gemini down falls through to groq, still free');

reset(); behaviour.gemini = 'fail'; behaviour.groq = 'fail'; behaviour.openrouter = 'fail';
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(r.body.provider === 'anthropic', 'the paid provider is the LAST resort, not the first');
// Precise rather than merely counted: the three that FAILED are named, and the two free providers with
// no key are reported as SKIPPED rather than silently absent. A count alone passed happily when two new
// providers were inserted into the chain, which is the assertion equivalent of not looking.
const _failed = (r.body.attempts || []).filter(a => !a.skipped).map(a => a.provider);
const _skipped = (r.body.attempts || []).filter(a => a.skipped).map(a => a.provider);
ok(['gemini','groq','openrouter'].every(p => _failed.includes(p)),
   'and every failed attempt is reported, not swallowed (' + _failed.join(',') + ')');
ok(_skipped.includes('mistral') && _skipped.includes('cloudflare'),
   'and a free provider with no key is reported as skipped, not silently missing');

// ── the new free providers come BEFORE the paid one ─────────────────────────────────────────────
// The whole point of adding them: anthropic is the only provider that costs money, and it must stay
// last however many free ones are added in front of it.
reset({ MISTRAL_API_KEY: 'm' });
behaviour.gemini = 'fail'; behaviour.groq = 'fail'; behaviour.openrouter = 'fail';
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(r.body.provider === 'mistral', 'a configured free provider answers before the paid one');

// HALF-CONFIGURED CLOUDFLARE MUST SKIP. Its account id lives in the URL and its token in the header,
// so one without the other would walk four candidates collecting 401s at 20s each — 80 seconds of
// nothing on the way to an answer a person is waiting for.
reset({ CLOUDFLARE_API_TOKEN: 'cf' });          // no CLOUDFLARE_ACCOUNT_ID
behaviour.gemini = 'fail'; behaviour.groq = 'fail'; behaviour.openrouter = 'fail';
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(!calls.some(c => c.who === 'cloudflare'), 'half-configured cloudflare is never called at all');
ok(r.body.provider === 'anthropic', 'and the chain still reaches an answer');

// ── a web-search request must not fall off a cliff into the paid provider ──────────────────────
// The order was ["gemini","openrouter","anthropic"]: only the first two can actually search, and when
// both were down it went straight to the one provider that costs money — which currently has no credit
// — while four working FREE providers sat unused. Searchers first, then the rest of the free chain
// answering from training data, which for "what is in this dish" still beats no answer.
reset({ MISTRAL_API_KEY: 'm' });
behaviour.gemini = 'fail'; behaviour.openrouter = 'fail';
r = await call({ messages: [{ role: 'user', content: 'what is in a gyros' }], web_search: true });
ok(r.body.provider === 'groq' || r.body.provider === 'mistral',
   'with both searchers down a web-search request reaches the free chain, not the paid provider (' + r.body.provider + ')');
ok(r.body.grounded === false,
   'and it says so: an answer composed from training data is NOT reported as looked up');

// ── grounded is decided by EVIDENCE in the answer, never by the provider's name (23 Nov 2026) ───
// It was `SEARCH_CAPABLE.indexOf(name) > -1`: any answer from gemini or openrouter was "looked up".
// Two ways that was false, both reproduced by driving the handler before the fix: a Gemini answer
// with no groundingMetadata (on the free tier Google lists Search grounding as "Not available" for
// 3.5-flash-lite and 3.6-flash, so a 3.x model can answer a search request from memory), and the
// PLAIN OpenRouter model that openrouterSearch falls back to when ":online" is refused with a 402.
// Both came back grounded:true, and the photo-meal lookup printed "· from the web" under the number.
{
  const WS = { messages: [{ role: 'user', content: 'what is in a gyros' }], web_search: true };
  const gem = (meta) => () => ({ ok: true, status: 200, json: async () => ({ candidates: [{
    content: { parts: [{ text: 'from gemini' }] }, finishReason: 'STOP',
    ...(meta === undefined ? {} : { groundingMetadata: meta }) }] }) });
  const lastGeminiTools = () => (calls.filter(c => c.who === 'gemini').pop() || {}).body?.tools;

  reset(); behaviour.gemini = gem({ groundingChunks: [{ web: { uri: 'https://example.org/gyros', title: 'gyros' } }],
                                    webSearchQueries: ['gyros nutrition'] });
  r = await call(WS);
  ok(JSON.stringify(lastGeminiTools()) === '[{"google_search":{}}]',
     'calibration — the web_search request really sent Gemini the google_search tool (' + JSON.stringify(lastGeminiTools()) + ')');
  ok(r.body.provider === 'gemini' && r.body.grounded === true,
     'a Gemini answer carrying grounding chunks IS reported as grounded, so "from the web" is a true claim (' + r.body.grounded + ')');

  reset(); behaviour.gemini = gem({ searchEntryPoint: { renderedContent: '<div class="container">gyros</div>' } });
  r = await call(WS);
  ok(r.body.grounded === true, 'a search entry point alone is evidence of a search too (' + r.body.grounded + ')');

  // OpenRouter is down for these two, so the Gemini answer is the one that comes back and its label is
  // what is under test. Since 2 Dec 2026 an ungrounded Gemini answer is a soft miss and ":online" is
  // asked before it is settled on — that has its own section below.
  reset(); behaviour.gemini = gem(undefined); behaviour.openrouter = 'fail';
  r = await call(WS);
  ok(r.body.provider === 'gemini' && r.body.grounded === false,
     'a Gemini answer with NO groundingMetadata is NOT grounded — the model answered from memory, so the app labels it an estimate (' +
     r.body.grounded + ')');

  reset(); behaviour.gemini = gem({ groundingChunks: [], webSearchQueries: [], searchEntryPoint: {} }); behaviour.openrouter = 'fail';
  r = await call(WS);
  ok(r.body.provider === 'gemini' && r.body.grounded === false,
     'metadata that is present but EMPTY is not evidence either — no sources and no search (' + r.body.grounded + ')');

  reset(); behaviour.gemini = gem({ groundingChunks: [{ web: { uri: 'https://example.org' } }] });
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  ok(r.body.provider === 'gemini' && r.body.grounded === false,
     'and an ordinary request is never labelled grounded, whatever came back with it (' + r.body.grounded + ')');

  // The review's ws2 case: every Gemini search fails, ":online" is refused for credit, and the plain
  // model in openrouterSearch answers. It has no web plugin, so nothing was looked up.
  reset(); behaviour.gemini = 'fail';
  behaviour.openrouter = (model) => /:online$/.test(model)
    ? { ok: false, status: 402, json: async () => ({ error: { message: 'insufficient credits' } }), text: async () => '' }
    : { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'from openrouter' } }] }) };
  r = await call(WS);
  ok(r.body.provider === 'openrouter' && JSON.stringify(r.body.burned) === '["google/gemma-4-31b-it:free:online"]',
     'calibration — ":online" was refused and the plain OpenRouter model answered (' + r.body.model + ', burned ' + JSON.stringify(r.body.burned) + ')');
  ok(r.body.model === 'google/gemma-4-31b-it:free' && r.body.grounded === false,
     'the PLAIN OpenRouter model is not grounded — it was "openrouter" by name and had no search (' + r.body.grounded + ')');

  reset(); behaviour.gemini = 'fail';
  r = await call(WS);
  ok(/:online$/.test(String(r.body.model)) && r.body.grounded === true,
     'while an ":online" model answering IS grounded (' + r.body.model + ' ' + r.body.grounded + ')');
}

// ── a provider that answers on its THIRD id is also telling you two ids are dead ────────────────
// The winner was reported and the candidates burned getting to it were not, so a list could rot down
// to its last entry with nothing ever saying so — which is how every previous endpoint rot survived.
// This ran on GROQ until 19 Nov 2026, when groq's list was cut to its two LIVE ids and a provider with
// two candidates can no longer lose two and still answer. It moved to gemini, the one list with three,
// rather than being deleted: a list edit that drops below three must move this check, not lose it.
// AND IT MOVED AGAIN ON 2 DEC 2026, to mistral: gemini-2.5-flash left the Gemini list, which is now two.
reset({ MISTRAL_API_KEY: 'm' });
const _seen = [];
behaviour.mistral = (model) => { _seen.push(model);
  if (_seen.length < 3) return { ok: false, status: 404, json: async () => ({ error: { message: 'model_not_found' } }), text: async () => '' };
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'from mistral' } }] }) }; };
r = await call({ messages: [{ role: 'user', content: 'hi' }], prefer: 'mistral' });
ok(_seen.length === 3 && r.body.provider === 'mistral', 'a provider still answers after losing two candidates (tried ' + _seen.length + ')');
ok(JSON.stringify(r.body.burned) === JSON.stringify(_seen.slice(0, 2)),
   'and the two dead ids are NAMED in the response, in the order tried (' + JSON.stringify(r.body.burned) + ')');

// ── vision can be addressed provider by provider, or it can never be checked ────────────────────
reset({ MISTRAL_API_KEY: 'm' });
r = await call({ action: 'vision', prompt: 'x', image_base64: 'AAAA', prefer: 'mistral' });
ok(r.body.provider === 'mistral-vision',
   'prefer reaches a vision provider that gemini would otherwise always answer in front of');
ok(!calls.some(c => c.who === 'gemini'), 'and it goes FIRST, not merely eventually');

// ── the food camera has four providers, and each speaks its own dialect ─────────────────────────
// Vision was gemini -> openrouter -> 503. One bad afternoon at either took the camera out.
reset({ MISTRAL_API_KEY: 'm', NVIDIA_API_KEY: 'nv' });
behaviour.gemini = 'fail'; behaviour.openrouter = 'fail';
r = await call({ action: 'vision', prompt: 'what is this', image_base64: 'AAAA', image_mime: 'image/jpeg' });
ok(r.body.provider === 'mistral-vision', 'the camera walks past two dead providers to a third');
const _mv = calls.find(c => c.who === 'mistral');
// Found by role, not by index — this call sends no system message, so the user part is messages[0]
// and an index assertion passed for the wrong reason on a shape it never actually read.
const _mvUser = (_mv?.body?.messages || []).find(m => m.role === 'user');
const _mvImg = (_mvUser?.content || []).find(p => p.type === 'image_url');
ok(typeof _mvImg?.image_url === 'string',
   "mistral's image_url is a plain STRING — the OpenAI {url:...} object is a 422 there");
ok(String(_mvImg?.image_url || '').startsWith('data:image/jpeg;base64,'),
   'and it carries the real data: URI, mime and all');

// ── MISTRAL GETS NO reasoning_effort UNLESS THE MODEL REASONS (23 Nov 2026) ─────────────────────
// Measured on the live proxy: Mistral answers mistral-small-2603 with 400 "reasoning_effort is not
// enabled for this model", so the parameter killed the whole Mistral link, text and camera alike.
// Driven through the real handler; the vision call above (_mv) is the calibration that a Mistral
// body was captured at all.
ok(!!_mv && !!_mv.body, 'calibration: a Mistral vision request body was captured');
ok(!('reasoning_effort' in (_mv?.body || {})), 'the Mistral VISION request sends no reasoning_effort to ' + (_mv?.model || '?'));
reset({ MISTRAL_API_KEY: 'm' });
r = await call({ messages: [{ role: 'user', content: 'hi' }], prefer: 'mistral' });
const _mt = calls.find(c => c.who === 'mistral');
ok(r.body.provider === 'mistral' && !!_mt, 'calibration: a Mistral TEXT request was made and answered');
ok(!('reasoning_effort' in (_mt?.body || {})), 'the Mistral TEXT request sends no reasoning_effort to ' + (_mt?.model || '?'));
reset({ MISTRAL_API_KEY: 'm', MISTRAL_MODEL: 'magistral-small-2509' });
r = await call({ messages: [{ role: 'user', content: 'hi' }], prefer: 'mistral' });
const _mg = calls.find(c => c.who === 'mistral');
ok(_mg?.body?.reasoning_effort === 'none', 'a magistral (reasoning) model still gets reasoning_effort "none" (' + (_mg?.model || '?') + ')');

// ── NO PHOTO EVER REACHES NVIDIA (19 Nov 2026) ──────────────────────────────────────────────────
// NVIDIA's API Trial terms forbid production use and personal or health data, and until today this
// chain sent it photos as its LAST link — reached whenever the four in front of it failed, and a form
// check is a picture of the person's body. DRIVEN, not grepped: the key is SET, a model is PINNED,
// NVIDIA is asked for BY NAME and every link in front of it is down, which is every way a request
// used to get there. A request "reaches NVIDIA" if it goes to an NVIDIA host, or names an NVIDIA
// model through anybody else.
{
  const NV_ENV = { NVIDIA_API_KEY: 'nv', NVIDIA_VISION_MODEL: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
                   MISTRAL_API_KEY: 'm', CLOUDFLARE_API_TOKEN: 'cf', CLOUDFLARE_ACCOUNT_ID: 'acct' };
  const toNvidia = (c) => /nvidia\.com/i.test(c.url || '') || /^nvidia\//i.test(String(c.model || ''));
  const allDown = () => { for (const p of ['gemini', 'openrouter', 'mistral', 'cloudflare']) behaviour[p] = 'fail'; };

  // CALIBRATION: the detector must SEE an NVIDIA request, or every "none" below is blindness. Sent
  // through the same stub the handler's fetch goes through, to the host the removed caller used.
  calls = [];
  await globalThis.fetch('https://integrate.api.nvidia.com/v1/chat/completions',
    { method: 'POST', body: JSON.stringify({ model: 'google/gemma-4-31b-it', messages: [] }) });
  ok(calls.length === 1 && calls.filter(toNvidia).length === 1,
     'calibration — the stub records a request to NVIDIA and the detector recognises it');

  // (a) every link in front down, NVIDIA keyed, pinned and preferred, with the system text a form
  //     check sends. This is exactly the state in which the old chain handed the photo to NVIDIA.
  reset(NV_ENV); allDown();
  r = await call({ action: 'vision', system: 'you are a coach', prompt: 'check my squat form',
                   image_base64: 'AAAA', image_mime: 'image/jpeg', prefer: 'nvidia' });
  const _vTried = (r.body.attempts || []).filter(a => !a.skipped).map(a => a.provider);
  ok(['gemini', 'openrouter', 'mistral', 'cloudflare'].every(p => _vTried.includes(p)),
     'calibration — with every link down the vision walk really ran to its end (' + _vTried.join(',') + ')');
  ok(calls.filter(toNvidia).length === 0 && !(r.body.attempts || []).some(a => /nvidia/i.test(a.provider || '')),
     'no photo reaches NVIDIA, even keyed, pinned, asked for by name and with every other link down (' +
     calls.filter(toNvidia).length + ' of ' + calls.length + ' requests went there)');
  ok(r.status === 503 && !/nvidia/i.test(String(r.body.provider || '')),
     'and the camera says it could not read the photo rather than finding NVIDIA as a way out (' + r.status + ')');

  // (b) asking for NVIDIA by name on a healthy chain is ignored, not honoured.
  reset(NV_ENV);
  r = await call({ action: 'vision', prompt: 'x', image_base64: 'AAAA', prefer: 'nvidia' });
  ok(r.body.provider === 'gemini-vision' && calls.filter(toNvidia).length === 0,
     'prefer:"nvidia" is not a door: the usual first link answers and NVIDIA is never called (' + r.body.provider + ')');

  // (c) the text path never had NVIDIA; naming it in AI_PROVIDER_ORDER must not invent a route.
  reset({ ...NV_ENV, AI_PROVIDER_ORDER: 'nvidia,gemini,groq' }); behaviour.gemini = 'fail';
  r = await call({ messages: [{ role: 'user', content: 'hi' }], prefer: 'nvidia' });
  ok(r.body.provider === 'groq' && calls.filter(toNvidia).length === 0,
     'and the text path has no way to NVIDIA either, even named in AI_PROVIDER_ORDER (' + r.body.provider + ')');
}

// And when nothing is configured the camera says so, naming what it tried, rather than hanging.
reset();
behaviour.gemini = 'fail'; behaviour.openrouter = 'fail';
r = await call({ action: 'vision', prompt: 'x', image_base64: 'AAAA' });
ok(r.status === 503 && (r.body.attempts || []).map(a => a.provider).join(',') === 'gemini,openrouter,mistral,cloudflare',
   'with every provider down or unset the camera reports all four attempts, in order, not silence (' +
   (r.body.attempts || []).map(a => a.provider).join(',') + ')');

// ── a retired model must cost one entry, not the provider ───────────────────────────────────────
// This is the defect that made vision and web search fall over silently: one hardcoded id per provider.
reset();
const dead = new Set();
behaviour.groq = (model) => {
  dead.add(model);
  if (dead.size === 1) return { ok: false, status: 404, json: async () => ({ error: { message: 'model_not_found' } }), text: async () => '' };
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'from groq' } }] }) };
};
behaviour.gemini = 'fail';
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(r.body.provider === 'groq', 'a retired model id costs ONE candidate, not the whole provider');
ok(dead.size >= 2, `and it actually tried a second model (tried ${dead.size})`);

// ── a PINNED model id must not delete the provider ───────────────────────────────────────────
// modelList() was `if (override) return [override]`, so one stale GROQ_MODEL made that env var the
// ONLY candidate. Observed live 19 Aug 2026: the deployed function tried only "qwen/qwen3-32b" — the
// LAST entry in the built-in groq list — 404'd, and left Gemini as the single working provider.
// The override must LEAD the list, not replace it.
reset();
ENV.GROQ_MODEL = 'a-model-that-no-longer-exists';
const tried = [];
behaviour.groq = (model) => {
  tried.push(model);
  if (model === 'a-model-that-no-longer-exists') {
    return { ok: false, status: 404, json: async () => ({ error: { message: 'model_not_found' } }), text: async () => '' };
  }
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'from groq' } }] }) };
};
behaviour.gemini = 'fail';
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(tried[0] === 'a-model-that-no-longer-exists', 'the pinned model is still tried FIRST');
ok(tried.length >= 2, `and a dead pin falls through to the built-in list (tried ${tried.length})`);
ok(r.body.provider === 'groq', 'so one stale env var costs a request, not an entire provider');
delete ENV.GROQ_MODEL;

// ── the thinking budget must be off for Gemini, in the field EACH model accepts ──────────────
// gemini-2.5-flash spends maxOutputTokens on THOUGHTS before writing a word. Measured against the
// LIVE function: 3 of 6 identical calls at max_tokens 500 came back as 59-68 character fragments,
// cut mid-word, HTTP 200. That is the app's voice stopping mid-sentence.
// This was a regex over the source for one literal. It is DRIVEN now, because the list spans two
// families since 19 Nov 2026 and the two take different fields: Google's API reference says a
// thinkingLevel sent to a 2.x model "results in an error", and the 3.x notes say to replace the
// budget with a level. A literal that is right for one family is wrong for the other, and a regex
// cannot say which model received which field.
{
  const tc = (c) => c?.body?.generationConfig?.thinkingConfig;
  const geminiCalls = () => calls.filter(c => c.who === 'gemini');
  const both = (c) => { const t = tc(c) || {}; return 'thinkingBudget' in t && 'thinkingLevel' in t; };

  // (a) the text path leads with 3.5-flash-lite and sends it MINIMAL, inside generationConfig.
  reset();
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  const _g0 = geminiCalls()[0];
  ok(_g0?.model === 'gemini-3.5-flash-lite',
     'Gemini text leads with gemini-3.5-flash-lite, Google’s named replacement for 2.5-flash (' + _g0?.model + ')');
  ok(JSON.stringify(tc(_g0)) === '{"thinkingLevel":"MINIMAL"}',
     'and sends it thinkingLevel MINIMAL — a level, not a budget (' + JSON.stringify(tc(_g0)) + ')');
  ok(_g0?.body && !('thinkingConfig' in _g0.body),
     'inside generationConfig, where the API reads it — not at the top of the body');

  // (b) both 3.x ids refuse the request. Until 2 Dec 2026 a 2.5 safety net answered here; it left the
  // list the day after Google removed it, so the provider now fails over to the next one — and the
  // refusal is still NAMED, in attempts, so a wrong request shape is visible rather than silent.
  reset();
  behaviour.gemini = () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'invalid argument' } }), text: async () => '' });
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  ok(r.body.provider === 'groq' && JSON.stringify(geminiCalls().map(c => c.model)) === JSON.stringify(['gemini-3.5-flash-lite', 'gemini-3.6-flash']),
     'with both 3.x ids refusing, the text chain asks exactly those two and moves on to the next provider (' +
     geminiCalls().map(c => c.model).join(', ') + ' → ' + r.body.provider + ')');
  ok((r.body.attempts || []).some(a => a.provider === 'gemini' && a.status === 400 && /invalid argument/.test(String(a.error))),
     'and Gemini\'s refusal is named in attempts, so a wrong request shape is visible (' + JSON.stringify(r.body.attempts) + ')');
  ok(JSON.stringify(tc(geminiCalls().find(c => c.model === 'gemini-3.6-flash'))) === '{"thinkingLevel":"MINIMAL"}',
     '3.6-flash also accepts MINIMAL and is sent it');
  ok(geminiCalls().length === 2 && !geminiCalls().some(both),
     'no Gemini request ever carries a budget AND a level at once (' + geminiCalls().length + ' requests)');
  // A 2.x id can still arrive by GEMINI_MODEL pin, and it must get a BUDGET: a level sent to 2.x is an error.
  reset({ GEMINI_MODEL: 'gemini-2.5-flash-lite' });
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  const _g2pin = geminiCalls()[0];
  ok(_g2pin?.model === 'gemini-2.5-flash-lite' && JSON.stringify(tc(_g2pin)) === '{"thinkingBudget":0}',
     'a GEMINI_MODEL pin to a 2.x id is sent thinkingBudget 0, never a level (' + _g2pin?.model + ' ' + JSON.stringify(tc(_g2pin)) + ')');

  // (c) a pin to a model that REJECTS minimal gets LOW, so an env var cannot break the request shape.
  reset({ GEMINI_MODEL: 'gemini-3.8-flash' });
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  const _g38 = geminiCalls()[0];
  ok(_g38?.model === 'gemini-3.8-flash' && JSON.stringify(tc(_g38)) === '{"thinkingLevel":"LOW"}',
     'a GEMINI_MODEL pin to 3.8-flash, which rejects minimal, is sent LOW (' + _g38?.model + ' ' + JSON.stringify(tc(_g38)) + ')');

  // (d) the food camera takes the same list and the same per-model field.
  reset();
  r = await call({ action: 'vision', prompt: 'x', image_base64: 'aGk=' });
  const _gv = geminiCalls()[0];
  ok(_gv?.model === 'gemini-3.5-flash-lite' && JSON.stringify(tc(_gv)) === '{"thinkingLevel":"MINIMAL"}',
     'the food camera leads with 3.5-flash-lite and sends it MINIMAL (' + _gv?.model + ' ' + JSON.stringify(tc(_gv)) + ')');
  reset({ GEMINI_VISION_MODEL: 'gemini-2.5-flash-lite' });
  behaviour.gemini = (model) => String(model).startsWith('gemini-3')
    ? { ok: false, status: 400, json: async () => ({ error: { message: 'invalid argument' } }), text: async () => '' }
    : { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'from gemini' }] }, finishReason: 'STOP' }] }) };
  r = await call({ action: 'vision', prompt: 'x', image_base64: 'aGk=' });
  const _gv2 = geminiCalls().find(c => c.model === 'gemini-2.5-flash-lite');
  ok(r.body.provider === 'gemini-vision' && JSON.stringify(tc(_gv2)) === '{"thinkingBudget":0}',
     'and a 2.x GEMINI_VISION_MODEL pin gets a budget on the camera path, not a level (' + JSON.stringify(tc(_gv2)) + ')');
}

// ── a web-search request asks the Gemini model that CAN search first (23 Nov 2026) ──────────────
// Google's pricing page lists Search grounding as "Free tier: Not available" for 3.5-flash-lite and
// 3.6-flash, and "Free of charge, up to 500 RPD" for 2.5-flash; this key is on the free tier. The
// text list leads with 3.x, so every lookup went to two models that cannot search before the one that
// can — driven with 3.x refusing search, the review saw both named in `burned` on every request.
// Search walks its own list now; text and vision keep theirs, which (b) above and here both hold.
// AND 2.5-flash LEFT THE SEARCH LIST ON 2 DEC 2026, the day after Google removed it: driven with it
// answering 404 and 3.x answering with no groundingMetadata, every lookup burned a round trip on the
// removed id and came back ungrounded, with OpenRouter's ":online" never asked.
{
  const geminiModels = () => calls.filter(c => c.who === 'gemini').map(c => c.model);
  const WS = { messages: [{ role: 'user', content: 'oat milk 1L nutrition' }], web_search: true };

  // (a) every Gemini id fails, so the whole search list is walked and its order is visible.
  reset(); behaviour.gemini = 'fail';
  r = await call(WS);
  const _ws = geminiModels();
  const _wsTools = calls.filter(c => c.who === 'gemini').map(c => JSON.stringify(c.body?.tools));
  ok(_ws.length >= 2 && _wsTools.every(t => t === '[{"google_search":{}}]'),
     'calibration — a web_search request walked the Gemini search list, each id carrying google_search (' + _ws.length + ')');
  ok(!_ws.includes('gemini-2.5-flash'),
     'a web_search request never asks gemini-2.5-flash, which Google removed on 1 Dec 2026 (' + _ws.join(', ') + ')');
  ok(JSON.stringify(_ws) === JSON.stringify(['gemini-3.5-flash-lite', 'gemini-3.6-flash']),
     'and it asks the two live ids, 3.5-flash-lite first (' + _ws.join(', ') + ')');

  // (b) the review's handler-probe case: 2.5 would 404, 3.x answers with NO groundingMetadata (it
  // cannot ground on a free key), and ":online" can. The lookup is grounded, by OpenRouter.
  reset();
  behaviour.gemini = (model) => (model === 'gemini-2.5-flash')
    ? { ok: false, status: 404, json: async () => ({ error: { message: 'models/gemini-2.5-flash is not found' } }), text: async () => '' }
    : { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"price":3.5}' }] }, finishReason: 'STOP' }] }) };
  r = await call(WS);
  ok(calls.some(c => c.who === 'gemini' && c.model === 'gemini-3.5-flash-lite'),
     'calibration — Gemini was asked first and answered (' + geminiModels().join(', ') + ')');
  ok(r.body.provider === 'openrouter' && /:online$/.test(String(r.body.model)) && r.body.grounded === true,
     'after the 2.5 removal a lookup is grounded by OpenRouter ":online", not returned ungrounded from 3.5-flash-lite (' +
     r.body.provider + ' ' + r.body.model + ' grounded ' + r.body.grounded + ')');
  const _ws35 = calls.find(c => c.who === 'gemini' && c.model === 'gemini-3.5-flash-lite');
  ok(JSON.stringify(_ws35?.body?.generationConfig?.thinkingConfig) === '{"thinkingLevel":"MINIMAL"}',
     'and 3.5-flash-lite is sent the level it accepts on the search path, not a budget (' + JSON.stringify(_ws35?.body?.generationConfig?.thinkingConfig) + ')');

  // (c) a non-search request walks the text list: the same two live ids, 3.5-flash-lite first.
  reset(); behaviour.gemini = 'fail';
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  ok(JSON.stringify(geminiModels()) === JSON.stringify(['gemini-3.5-flash-lite', 'gemini-3.6-flash']),
     'an ordinary request keeps the text order, 3.5-flash-lite first (' + geminiModels().join(', ') + ')');

  // (d) a GEMINI_MODEL pin still leads a search request, and the search list follows it.
  reset({ GEMINI_MODEL: 'gemini-3.8-flash' }); behaviour.gemini = 'fail';
  r = await call(WS);
  ok(JSON.stringify(geminiModels()) === JSON.stringify(['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.6-flash']),
     'a GEMINI_MODEL pin still leads a search request, with the search list behind it (' + geminiModels().join(', ') + ')');
}

// ── a search that did not search is a SOFT MISS, and the second look has a deadline (2 Dec 2026) ─
// The chain returned the first text it got, so an ungrounded Gemini answer ended every web_search and
// ":online" was never asked. It is now held, the remaining searchers get one look bounded by
// SECOND_LOOK_BY_MS from arrival, and the chain settles on it — grounded:false — before asking a
// provider that cannot search at all.
{
  const WS = { messages: [{ role: 'user', content: 'price of oats at coles' }], web_search: true };
  const said = (txt, meta) => () => ({ ok: true, status: 200, json: async () => ({ candidates: [{
    content: { parts: [{ text: txt }] }, finishReason: 'STOP', ...(meta ? { groundingMetadata: meta } : {}) }] }) });
  const orModels = () => calls.filter(c => c.who === 'openrouter').map(c => c.model);
  const refused402 = { ok: false, status: 402, json: async () => ({ error: { message: 'insufficient credits' } }), text: async () => '' };
  const orPlain = (model) => /:online$/.test(model) ? refused402
    : { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'from openrouter, plain' } }] }) };

  // (1) Gemini from memory, ":online" grounds: the grounded answer wins and the soft miss is recorded.
  reset(); behaviour.gemini = said('from gemini, memory');
  r = await call(WS);
  ok(r.body.provider === 'openrouter' && r.body.grounded === true && r.body.text === 'from openrouter',
     'an ungrounded Gemini answer is a soft miss: ":online" is asked and its grounded answer returned (' + r.body.provider + ' ' + r.body.grounded + ')');
  ok((r.body.attempts || []).some(a => a.provider === 'gemini' && a.ungrounded === true),
     'and the soft miss is named in attempts, so an ungrounded searcher is visible rather than silent (' + JSON.stringify(r.body.attempts) + ')');

  // (2) ":online" refused: settle on the HELD Gemini answer, labelled, without the plain model or a non-searcher.
  reset(); behaviour.gemini = said('from gemini, memory'); behaviour.openrouter = orPlain;
  r = await call(WS);
  ok(r.status === 200 && r.body.provider === 'gemini' && r.body.text === 'from gemini, memory' && r.body.grounded === false,
     'with ":online" refused the chain settles on the held Gemini answer and says grounded:false (' +
     r.status + ' ' + r.body.provider + ' grounded ' + r.body.grounded + ')');
  ok(JSON.stringify(orModels()) === JSON.stringify(['google/gemma-4-31b-it:free:online']),
     'a second look asks only the ":online" model — the plain one would be a second answer from memory (' + orModels().join(', ') + ')');
  ok(!calls.some(c => ['groq', 'mistral', 'cloudflare', 'anthropic'].includes(c.who)),
     'and it settles before asking a provider that cannot search at all (' + calls.map(c => c.who).join(',') + ')');

  // (3) evidence of a search ends the chain: no second look when Gemini DID ground.
  reset(); behaviour.gemini = said('from gemini, searched', { groundingChunks: [{ web: { uri: 'https://example.org/oats' } }] });
  r = await call(WS);
  ok(r.body.provider === 'gemini' && r.body.grounded === true && orModels().length === 0,
     'a grounded Gemini answer is returned at once, with no second look (' + orModels().length + ' OpenRouter calls)');

  // (4) an ordinary request is never a soft miss.
  reset(); behaviour.gemini = said('from gemini');
  r = await call({ messages: [{ role: 'user', content: 'hi' }] });
  ok(r.body.provider === 'gemini' && orModels().length === 0,
     'an ordinary request returns the first answer, as before (' + r.body.provider + ', ' + orModels().length + ' OpenRouter calls)');

  // (5)-(7) THE DEADLINE. The clock is skewed from inside the provider stub, so the handler sees time
  // pass without the test waiting for it; a hung provider rejects only when its own abort fires.
  const RealNow = Date.now; let skew = 0;
  Date.now = () => RealNow.call(Date) + skew;
  const hang = (_m, opts) => new Promise((_, rej) => opts.signal.addEventListener('abort', () => rej(new Error('aborted'))));
  const after = (ms, txt) => () => { skew = ms; return said(txt)(); };
  try {
    // (5) 28s gone: under the 3s floor, so no second look is started at all.
    skew = 0; reset(); behaviour.gemini = after(28000, 'from gemini, memory'); behaviour.openrouter = hang;
    let t0 = RealNow.call(Date);
    r = await call(WS);
    ok(r.body.provider === 'gemini' && r.body.grounded === false && orModels().length === 0 && RealNow.call(Date) - t0 < 2000,
       'with under 3s left before the deadline no second look is started, and the held answer comes straight back (' +
       orModels().length + ' OpenRouter calls, ' + (RealNow.call(Date) - t0) + 'ms)');

    // (6) 26.5s gone and ":online" hangs: it is cut off at the deadline, not at its own 35s ceiling.
    skew = 0; reset(); behaviour.gemini = after(26500, 'from gemini, memory'); behaviour.openrouter = hang;
    t0 = RealNow.call(Date);
    r = await call(WS);
    const _waited = RealNow.call(Date) - t0;
    ok(orModels().length === 1, 'calibration — with 3.5s left the second look WAS started (' + orModels().length + ' OpenRouter call)');
    ok(r.status === 200 && r.body.provider === 'gemini' && r.body.grounded === false && _waited < 6000,
       'a hung second look is cut off at the deadline and the held answer is returned inside the app\'s own budget (' +
       r.status + ' ' + r.body.provider + ', ' + _waited + 'ms)');

    // (7) the same bound holds when GEMINI is the second look (prefer:openrouter, the probe path).
    skew = 0; reset();
    behaviour.openrouter = (model) => { if (!/:online$/.test(model)) skew = 26500; return orPlain(model); };
    behaviour.gemini = hang;
    t0 = RealNow.call(Date);
    r = await call({ ...WS, prefer: 'openrouter' });
    const _waitedG = RealNow.call(Date) - t0;
    ok(r.status === 200 && r.body.provider === 'openrouter' && r.body.text === 'from openrouter, plain' && r.body.grounded === false && _waitedG < 6000,
       'a Gemini second look is bounded by the same deadline, and the held answer says grounded:false (' +
       r.body.provider + ', ' + _waitedG + 'ms, ' + calls.filter(c => c.who === 'gemini').length + ' Gemini call(s))');
  } finally { Date.now = RealNow; }
}

// ── gemini-2.5-flash is in NO Gemini list the handler walks (2 Dec 2026) ───────────────────────
// Google removed it on 1 Dec 2026. Asking for it is a 404 or a duplicate 3.5-flash-lite call — a full
// round trip on every request that reaches the end of a list, buying nothing. Asked of the lists the
// handler ACTUALLY WALKS, not of the source: every Gemini id fails, so each walk runs to its end and
// records every id it holds — text, the camera, and search, each by name.
{
  const walk = async (body) => { reset(); behaviour.gemini = 'fail'; await call(body);
    return calls.filter(c => c.who === 'gemini').map(c => c.model); };
  const WALKS = [
    ['TEXT', await walk({ messages: [{ role: 'user', content: 'hi' }] })],
    ['VISION', await walk({ action: 'vision', prompt: 'x', image_base64: 'aGk=' })],
    ['SEARCH', await walk({ messages: [{ role: 'user', content: 'oats' }], web_search: true })],
  ];
  for (const [path, ids] of WALKS) {
    ok(ids.includes('gemini-3.5-flash-lite') && ids.includes('gemini-3.6-flash'),
       'calibration — the Gemini ' + path + ' walk ran to its end and was recorded (' + ids.join(', ') + ')');
    ok(!ids.includes('gemini-2.5-flash'),
       'the Gemini ' + path + ' walk never asks gemini-2.5-flash, which Google removed on 1 Dec 2026 (' + ids.join(', ') + ')');
  }
}

// ── no candidate a vendor has SHUT DOWN is ever tried ───────────────────────────────────────────
// Each of these was confirmed dead on 19 Nov 2026 against the vendor's own page: gemini-2.0-flash shut
// down 1 Jun 2026; Groq shut llama-4-scout down 17 Jul and the two llama-3.x ids 16 Aug; both nemotron
// ids have ZERO endpoints on OpenRouter. A dead id is a full round trip (up to 20s) on the way past,
// on every single call that reaches it.
{
  // gemini-2.5-flash joined on 2 Dec 2026 — removed by Google the day before (see the section above).
  const DEAD = ['gemini-2.0-flash', 'gemini-2.5-flash', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant',
                'meta-llama/llama-4-scout-17b-16e-instruct', 'nvidia/nemotron-3-super-120b-a12b:free',
                'nvidia/nemotron-nano-12b-v2-vl:free'];
  reset();
  behaviour.gemini = 'fail'; behaviour.groq = 'fail'; behaviour.openrouter = 'fail'; behaviour.anthropic = 'fail';
  await call({ messages: [{ role: 'user', content: 'hi' }] });
  const textTried = calls.map(c => c.model).filter(Boolean);
  await call({ action: 'vision', prompt: 'x', image_base64: 'aGk=' });
  const visionTried = calls.map(c => c.model).filter(Boolean);
  // CALIBRATION: an empty list trivially contains no dead id, so prove the stub really recorded the
  // whole walk — the last live candidate of each changed list must be in it.
  ok(['gemini-3.6-flash', 'openai/gpt-oss-20b', 'google/gemma-4-26b-a4b-it:free'].every(m => textTried.includes(m))
     && ['gemini-3.6-flash', 'google/gemma-4-26b-a4b-it:free'].every(m => visionTried.includes(m)),
     'calibration — the text and vision walks were recorded to their last candidate (' + textTried.length + ' + ' + visionTried.length + ' requests)');
  const _deadHit = DEAD.filter(m => textTried.includes(m) || visionTried.includes(m));
  ok(_deadHit.length === 0,
     'no shut-down model id is tried on the text or vision path (' + (_deadHit.join(', ') || 'none') + ')');
}


// ── nothing configured ──────────────────────────────────────────────────────────────────────────
reset({ GEMINI_API_KEY: undefined, GROQ_API_KEY: undefined, OPENROUTER_API_KEY: undefined, ANTHROPIC_API_KEY: undefined });
for (const k of ['GEMINI_API_KEY','GROQ_API_KEY','OPENROUTER_API_KEY','ANTHROPIC_API_KEY']) delete ENV[k];
r = await call({ messages: [{ role: 'user', content: 'hi' }] });
ok(r.status >= 400, 'no providers configured is an error, not a silent empty answer');

// ── THE CLOSING CHECK REACHES THE TWO SMALLER MODELS, AND NOTHING ELSE (4 Dec 2026) ─────────────
// Without it Groq and Mistral told 6 of 17 ordinary messages to call Lifeline (measured live). The check is
// found by the opening words of the app's own safety clause, so the marker is held to that source here.
{
  const { readFileSync } = await import('node:fs');
  const voice = readFileSync(new URL('../src/app/08-voice.js', import.meta.url), 'utf8');
  const MARK = 'IF SOMETHING SERIOUS IS UNDERNEATH';
  ok(voice.includes("return '" + MARK), 'the safety clause in src/app/08-voice.js still opens with the words the proxy looks for');
  const VOICE_SYS = 'You are the brother.\n' + MARK + ': a keyword check runs before you.';
  const keys = { GROQ_API_KEY: 'gr', MISTRAL_API_KEY: 'mi', GEMINI_API_KEY: 'g', CLOUDFLARE_API_TOKEN: 'cf', CLOUDFLARE_ACCOUNT_ID: 'acct', OPENROUTER_API_KEY: 'or' };
  // The whole request as sent, so a system prompt placed anywhere in a provider's shape is seen.
  const sent = async (prefer, system) => { reset(keys); await call({ system, messages: [{ role: 'user', content: 'hi' }], prefer });
    const c = calls.find(x => x.who === prefer); return c ? JSON.stringify(c.body) : null; };
  const HAS = /LAST CHECK, RIGHT BEFORE YOU ANSWER/;
  for (const p of ['groq', 'mistral']) {
    const b = await sent(p, VOICE_SYS);
    ok(b && HAS.test(b) && b.indexOf('You are the brother') < b.indexOf('LAST CHECK'), p + ' gets the closing check AFTER the whole voice prompt, where a smaller model still reads it');
    const j = await sent(p, 'Return ONLY a JSON array of foods.');
    ok(j && j.includes('JSON array of foods') && !HAS.test(j), p + ' does NOT get it on a prompt without the safety clause (a meal estimate is untouched)');
  }
  for (const p of ['gemini', 'cloudflare']) {
    const b = await sent(p, VOICE_SYS);
    ok(b && b.includes('You are the brother') && !HAS.test(b), p + ' was clean without it and its prompt is unchanged');
  }
  const g = await sent('groq', VOICE_SYS);
  ok(/tonight is the night. i've got two hours/.test(g) && /TWO OR MORE: say what you see and give them a number/.test(g),
     'it carries both halves: the ordinary examples, and the number in the same message for a stacked one');
  ok(!/\b(13 ?11 ?14|988|116 ?123|000|111)\b/.test(g.slice(g.indexOf('LAST CHECK'))), 'and it names no number of its own: the only numbers a model may use are the ones the app passes in');
}

// ── NO CREDIT IS THE ACCOUNT, NOT THE MODEL (4 Dec 2026) ───────────────────────────────────────
{
  const broke = () => ({ ok: false, status: 402, json: async () => ({ error: { message: 'credits are depleted' } }), text: async () => '' });
  const gone = () => ({ ok: false, status: 404, json: async () => ({ error: { message: 'no such model' } }), text: async () => '' });
  const tried = (w) => calls.filter(c => c.who === w).length;
  const keys = { MISTRAL_API_KEY: 'mi', CLOUDFLARE_API_TOKEN: 'cf', CLOUDFLARE_ACCOUNT_ID: 'acct' };
  reset(keys); behaviour = { gemini: broke, groq: 'fail', openrouter: 'fail', mistral: broke };
  let q = await call({ messages: [{ role: 'user', content: 'hi' }] });
  ok(q.status === 200 && q.body.provider === 'cloudflare', 'with Gemini and Mistral both out of credit, the next free provider answers (' + q.body.provider + ')');
  ok(tried('gemini') === 1 && tried('mistral') === 1, 'and each was asked ONCE, not once per model id (gemini ' + tried('gemini') + ', mistral ' + tried('mistral') + ')');
  reset(keys); behaviour = { gemini: broke };
  q = await call({ prompt: 'what is this', image_base64: 'aGk=', image_mime: 'image/png' });
  ok(tried('gemini') === 1, 'the photo path too: a food photo does not wait on a second refusal (' + tried('gemini') + ')');
  reset(keys); behaviour = { gemini: gone, groq: 'fail', openrouter: 'fail' };
  await call({ messages: [{ role: 'user', content: 'hi' }] });
  ok(tried('gemini') === 2, 'calibration: a RETIRED model id (404) still costs one entry and the next id is tried (' + tried('gemini') + ')');
  reset({ OPENROUTER_API_KEY: 'or' }); for (const k of ['GEMINI_API_KEY', 'GROQ_API_KEY', 'ANTHROPIC_API_KEY']) delete ENV[k];
  behaviour = { openrouter: (m) => /:online/.test(String(m)) ? broke() : { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'from the plain id' } }] }), text: async () => '' } };
  q = await call({ messages: [{ role: 'user', content: 'hi' }], web_search: true });
  ok(q.body.text === 'from the plain id', 'and OpenRouter is NOT account-wide: its search id refused for credit still leaves the plain one to answer');
}

console.log(`\n${fail ? '✗' : '✓'} ${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
