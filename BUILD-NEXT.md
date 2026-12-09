# BUILD-NEXT — the list, to App Store submission

> Written 26 Oct 2026 at v655. Every item is either **MEASURED** (I ran it today and name the
> evidence) or **CLAIMED** (from the 35-agent competitive sweep, not yet verified by hand).
> Do not treat a CLAIMED item as true until it is driven — this repo's own record is that most
> "missing" features are already built.

> ## ▶ 10 Dec 2026 — BUILD 19 IS CUT. The owner's steps, in order:
>
> 1. Upload `~/Library/Developer/Xcode/ToTry-current-build/ToTry-v679-build19.ipa` to TestFlight (Transporter, or
>    Organizer → Distribute App on the one archive it shows).
> 2. On the iPhone 16 Pro Max, from TestFlight: Settings → "On-device check (dev)", then paste the copied results
>    to Claude, who runs `node scripts/ondevice-stamp.mjs <file>`.
> 3. Submit build 19 with "Notes — BUILD 19 (v679)" from `ASC-SUBMIT-PACK.md`.
>
> Verified out of the IPA and gated on the same sha (`a1d09a3350e6`, also live): see the top of `SUBMIT-CHECKLIST.md`.
> The store screenshots are still the v669 set; re-cutting them from v679 is Claude's next job and does not hold
> the TestFlight upload.

> ## ▶ 9 Dec 2026 — AFTER BUILD 19: what competitors shipped since October, ranked
>
> `COMPETITIVE-2026-12.md` — 120 features across about 60 apps, each checked against `src/`, with a source.
> Nothing in it holds build 19; it is the list for the build after the phone test. Two of its claims were
> checked by hand and hold: the toolkit keeps "the sentence it uses on you" and never says it back at the
> urge (`05-moment.js:1015`, read only by `openToolkit`), and the rest card shows on Sunday for every
> tradition (`32-presence.js:284`). Treat the rest as CLAIMED until driven.

> ## ▶ 4 Dec 2026, evening — THE OWNER DECIDED: FINISH THE APP FIRST, THEN ONE PHONE TEST, THEN SUBMIT. BUILD 19.
>
> "No point uploading onto app store a half baked app." Builds 17 and 18 are NOT uploaded. The phone is an iPhone
> 16 Pro Max, which runs Apple's model. One release (v679, build 19) closes a fixed list of 20 items found by
> walking every screen as a new person and as somebody months in; then the list is shut.
>
> | | Item | State |
> |---|---|---|
> | E1 | the evening examen checks each answer alone (a disclosure in one box was silenced by the others) | LIVE in v677 |
> | F1 | help is in front of the setup screens, and setup judges what the person typed | v678 (hotfix) |
> | C1 F1 F2 | one look for sheets and buttons; the first screen says what this is and opens without an account; setup | joined in v679 |
> | H1 H2 H3 | Home asks one thing, says only true things, and habits can be ticked there | joined in v679 |
> | M1 M2 M3 | the red button opens on help; kind words after a slip; each feeling lands in the right place | joined in v679 |
> | G1 G2 G3 | food goes to the meal you tapped; plan, recipes and shopping in one place; "Strength workout" starts one | joined in v679 |
> | D1 P1 | a payday plan that counts the bills first; nothing private on the lock screen | joined in v679 |
> | R1 S1 S2 | rituals with grace; saved prayers on every path; prayer times by method and place | joined in v679 |
> | A1 A2 | Apple's model first for the morning sentence, weekly read and trainer; one phone check covers it all | joined in v679 |
>
> Then: merge → v679 → full gate → ONE adversarial sweep → new store screenshots → build 19 → TestFlight → the
> on-device check in Settings → `node scripts/ondevice-stamp.mjs <file>` → submit. If the check fails, switch
> Apple's model off and submit that; never go back to 17 or 18. Twenty smaller items are NEXT, fifteen were dropped
> (`build/v677/finish-review.json` on this Mac).

> ## (superseded the same evening) 4 Dec 2026 — test build 18 on a phone, then submit build 18
>
> Build 17 is not being submitted. Besides the owner's reason (review the latest), build 18 has a safety
> improvement 17 lacks: somebody who writes a reason AND a plan always gets a verified number, even when the
> model only names a person. Re-measured 4 Dec on the free models: 2 of 3 such replies named a person with no
> number, and the app's own net added Lifeline 13 11 14 to all three.
>
> 1. Upload build 18 to TestFlight and run the on-device check (steps in the 3 Dec banner below).
> 2. Results pasted to Claude → stamp → **submit build 18** with the "Notes — BUILD 18 (v676)" note.
> 3. If the check fails, or no iPhone 15 Pro or newer is to hand, cut build 19 with Apple's model switched off
>    and submit that. Do not go back to 17.
>
> **Server: ai-proxy deployed 4 Dec** from commit 7b24100, downloaded and byte-identical. Live: 0 of 7 ordinary
> messages were offered a crisis line. The voice stamp stays Gemini's: the probe does not stamp a run where the
> model alone left out a verified number, and it measures the model without the app's net.
>
> **Is the web app the latest?** `npm run live` compares the live files with this repo byte for byte.
>
> **Do NOT top up Gemini.** Every such step further down is WITHDRAWN: the project has no prepay set up, so it
> cannot bill anyone. Past bills were real (Aug A$70, Sep and Oct about A$16 each). **Mistral's free API ends on
> 1 Jan 2027**; leave auto top-up off there too. If the food camera gets unreliable in January, the cheapest
> answer is one US$5 Gemini prepayment with auto-reload OFF.

> ## ANDROID — the plan (4 Dec 2026)
>
> **Today:** Android people can already use the web app (Chrome → Add to Home screen). `android/` is a Capacitor
> project that has never been built or signed: targetSdk 36, versionCode 1, no keystore, only MainActivity.java.
>
> **The slow part is Google's, so it starts first.** A personal Play account made after 13 Nov 2023 needs a closed
> test with 12 testers opted in for 14 days in a row before it can ask for a public release, then Google's review.
> Account: US$25 once, government ID, and access to an Android phone.
> https://support.google.com/googleplay/android-developer/answer/14151465
> https://support.google.com/googleplay/android-developer/answer/6112435
> New apps must target API 36 since 31 Aug 2026 (we do): https://support.google.com/googleplay/android-developer/answer/11926878
>
> 1. **Owner, any time:** open the Play Console account; find 15 to 20 people with Android phones and Gmail
>    addresses (12 is the floor and people drop out). A story asking for testers is content too.
> 2. **Claude, while Apple reviews:** first Android build. This Mac has ~4 GB free and no Android tools, so either
>    free up space or build on GitHub's machines. Then the signing key (the owner keeps a copy), icons, back button.
> 3. **Version 1:** same app, cloud coach. Kotlin for what is Swift-only and people notice: the app lock, the
>    barcode scanner, sharing a file. Notifications, haptics and storage come with Capacitor. Leave Health Connect
>    OUT of version 1 (the manifest asks for it today) so a health-permission review cannot hold the release.
> 4. **Closed test, 14 days,** then production access.
> 5. **Version 2: Google's on-device model (Gemini Nano, ML Kit Prompt API) as the main one**, the twin of Apple's.
>    Same plugin shape (`OnDeviceAI`), so the routing in `api()` does not change. Beta in mid-2026 and only on
>    recent flagships, so the cloud fallback matters MORE on Android. It takes images, which Apple's does not in
>    SDK 26.5. https://developers.google.com/ml-kit/genai
>    It needs its own phone check and stamp before anybody relies on it, as Apple's does.

> **v677, the owner's direction (4 Dec): Apple's on-device model is the MAIN one, every other provider is the
> fallback.** Counted from the code, 39 text call sites plus the photo paths:
> - **9 already ask the phone first** (coach, companion, SOS, Feeling Door, weekly read, three explain cards,
>   weekly reflection). Build 18.
> - **11 plain-writing sites can move with today's plugin:** the morning sentence, the weekly synthesis and the
>   coach's memory first (they run for everybody without a tap, so they are most of the traffic), then the
>   trainer, four prayer writers and the progression suggestion.
> - **14 want structured answers** (typed meals, pasted rosters, CSV columns, goal routines). The SDK has
>   DynamicGenerationSchema, which guarantees the shape; the plugin does not use it yet. NOT the three
>   scripture searches: a small model misquoting scripture is worse than a slow answer. NOT the week's meal
>   plan: it does not fit a 4,096-token window.
> - **Stay in the cloud:** 5 that look things up on the web, every photo (no image input in SDK 26.5), the web
>   app, and any iPhone older than a 15 Pro.
> **Gate:** the owner's on-device check on build 18. Nobody has measured what Apple's model writes for this app
> yet, and moving more onto it before that is guessing.

> ## ▶ 3 Dec 2026 — v676 ON THE WEB; BUILD 18 (the coach on the phone) IS ARCHIVED FOR TESTFLIGHT
>
> ~~**Build 17 is still the one to SUBMIT for review**~~ (superseded 4 Dec, see the top; it said: unchanged; paste its frozen "Notes — BUILD 17"
> note). **Build 18 is for TestFlight only until the on-device stamp exists** — preflight warns until
> then, and the BUILD 18 note in ASC-SUBMIT-PACK.md describes the phone model build 17 does not have.
>
> **Build 18:** `~/Library/Developer/Xcode/Archives/2026-12-03/ToTry-v676-build18.ipa` (sha256
> `c48fda1d9f6fdacb…`), verified out of the IPA: Apple Distribution, get-task-allow false, 1.0 (18),
> arm64, 12 privacy types, FoundationModels `LC_LOAD_WEAK_DYLIB` (46 imports, 0 strong), minos 15.0,
> OnDeviceAIPlugin compiled in, web bundle `0b605a821c67` = repo = www = live.
> **Gate against `0b605a821c67`:** npm test 8275/0 · test:edge green · engines · preflight ready ·
> personas 0 writes · craft clean · crisis: every door dialable, 53 ordinary sentences left alone ·
> panels green · orb within its ratchet (its one red was the instrument counting text inside a CLOSED
> `<details>`; fixed in 48870ad and calibrated both ways).
>
> **The owner's steps for build 18 (the on-device check):**
> 1. Upload `ToTry-v676-build18.ipa` (Xcode Organizer → the build 18 archive → Distribute App → App
>    Store Connect → Upload, or Transporter). Do NOT submit it for review.
> 2. App Store Connect → TestFlight → add build 18 to internal testing; install it from TestFlight on an
>    iPhone 15 Pro or newer on iOS 26+, with Settings → Apple Intelligence & Siri ON and the model
>    downloaded.
> 3. Open ToTry signed in with your developer account → Settings → scroll to the developer cards →
>    "On-device check (dev)" → **Run the check**. 150 calls (5 phone prompts x 10 sentences x 3);
>    keep the app in front and the screen on until it finishes — a run that was ever hidden cannot be
>    stamped. Nothing it measures leaves the phone.
> 4. Tap **Copy results** and paste them to Claude, who stamps `test/ondevice.stamp.json` with
>    `scripts/ondevice-stamp.mjs`. Only then can build 18 (or a later build) be submitted.
>
> **Server:** ai-proxy v52 verifies sign-in tokens (forged tokens are metered as guests). One check is
> still owed: the first real signed-in coach call must add an `ai_usage` row for that person.

> ## ▶ 2 Dec 2026 — v675 ON THE WEB; BUILD 17 IS READY TO UPLOAD
>
> **The owner's next clicks, in order:**
> 1. **Top up the Gemini project's prepaid credit** (ai.studio/projects → the app's project →
>    billing; set a spend cap first). Still HTTP 402 on 2 Dec. The coach works without it, on Groq,
>    Mistral and Cloudflare. About $5 covers ~2,000 coach messages at 3.5-flash-lite's paid price.
> 2. **Upload build 17** (`~/Library/Developer/Xcode/ToTry-current-build/ToTry-v675-build17.ipa`) and
>    submit with manual release, every field from `ASC-SUBMIT-PACK.md`.
> 3. **Decide C1–C3** in `ASC-SUBMIT-PACK.md` (Location, Product Interaction and Purchase History —
>    linked or not; each has a recommendation).
> 4. OpenRouter's "Allow provisional providers" is still ON (training is off everywhere): turn it
>    off if you want only established providers to see free-model traffic.
>
> **Done since the last banner:** P2 closed (Mistral training off, OpenRouter's four data-use
> switches off, both re-read after saving). v675: the let-go breath keeps the helpline sheet; the
> review's 13 findings fixed in six commits (Release not offered at 9/10 or from the eating check;
> Why-tab names not offered until Connected; identity/why scrubbed on every prompt and every line
> separator; the faith tradition, fasting and giving named in both policies and the sheet, consent
> v2; the usage list made true; capped guests told why; the hand-logged dinner respected). The guest
> meter is LIVE: table + `check_guest_quota` + an hourly cleanup applied first, then `ai-proxy` v51,
> byte-verified; one live guest call metered under a 32-hex bucket, a 413 and a bad Hevy path refused
> without counting.
>
> **Next (v676):** the coach on the phone itself (Apple's on-device model, `build/v676-on-device-spec.md`,
> design workflow running); the Fight's "old best" DST off-by-one (pre-existing, found by panels on
> 2 Dec, fix with calendar days and a pinned-zone test).
> **DONE, server only (2 Dec, evening): `ai-proxy` v52** verifies the access token's signature (ES256
> against the project JWKS; HS256 by asking `/auth/v1/user`) instead of decoding it, and drops the
> retired `gemini-2.5-flash` from the text and vision lists. Measured live before and after: a forged
> token used to get a fresh per-account allowance; it is now metered as a guest. Three review rounds.
> **One check still owed:** the first real signed-in coach call must add an `ai_usage` row for that
> person and move no guest bucket. Record: `AI-PROXY-DEPLOY.md`.

> ## ▶ 23 Nov 2026 — v674 ON THE WEB; THE AI SERVER IS DEPLOYED; GEMINI NEEDS A TOP-UP
>
> **The owner's next clicks, in order:**
> 1. **Top up the Gemini project's prepaid credit in AI Studio** (ai.studio/projects → the app's
>    project → billing). Measured on the live server 23 Nov: every Gemini call returns HTTP 402
>    *"Your prepayment credits are depleted."* The app is running on Groq, Mistral and Cloudflare
>    meanwhile. The project being on prepaid billing also settles most of P1: paid usage is not used
>    to improve Google's models.
> 2. **P2, still open:** Mistral (admin.mistral.ai → Privacy → training off) and OpenRouter (privacy
>    settings → free models → training off). Free.
> 3. **Upload build 16 (v673)** and submit with manual release, from `ASC-SUBMIT-PACK.md`.
>
> **Done since the last banner** (each with tests and fault injections; commits after `9c70465`):
> - **P3 closed.** NVIDIA is out of the photo chain and out of every sentence that named it.
> - **P4 closed in code and deployed.** Gemini leads with 3.5-flash-lite (thinkingLevel), 2.5-flash
>   stays as a fallback and first for web search; Groq and OpenRouter ids corrected; "grounded" is now
>   decided by evidence in the answer, not by the provider's name.
> - **Mistral was dead on the live server** (400 "reasoning_effort is not enabled for this model",
>   pre-existing since before v673): fixed, deployed, and Mistral text answers again.
> - **Deployed `ai-proxy` v50 with the CLI from the repo's bytes**; the live source was downloaded
>   back and is byte-identical; `verify_jwt` is still off. The chain probe found no wrong helpline
>   number, and every provider that answered handed a stacked disclosure to a human.
> - **v674 for the web:** the coach gets the whole-person read (fast, giving, cycle, values, goals);
>   the week's goal reaches the brain; milestone toasts stop ranking people and the trophy case stops
>   paying for a hidden slip; a debt outrunning payments and a gambling urge are offered a free human
>   line (Australia/UK, chosen by currency, then time zone, otherwise no number) and that line can no
>   longer silence the crisis net; the fight-and-food counsel reaches the person; the calculator no
>   longer guesses "male" and Track asks once; the first Home gives before it asks (no seeded habits,
>   no preview banner, one greeting, no 11pm ritual, Restless ends at the Release).
>
> **Named and left:** the uncapped coach history and the raw `totry_why` read in buildCtx/goSosCoach
> (each its own item); `checkChangelog` still counts journey days, not install days; a stalled (not
> failing) Gemini call can hold a request longer than the app waits; the permission sheet names fewer
> categories than the policies do (it is a summary; the policies are complete).

> ## ▶ 19 Nov 2026, later — BUILD 16 (v673) CARRIES THE FIX; THREE PROVIDER DECISIONS ARE THE OWNER'S
>
> **Done in v673, each with its own commit, tests and fault injections:** B1 (nothing goes to a
> third-party AI until the person says yes — `aiConsent()`, a permission sheet, the copy and the
> Health usage string in Info.plist corrected), N1 (On This Day and the share card never replay a
> flagged row), N2 (#13–#16, the four silenced disclosures), N3 (numbers off reaches the Grow card's
> verdict and protein line), N4 (a fasting season and "breakfast" no longer trip the fuel sheet).
> Build 15 must not be submitted.
>
> **Before submitting build 16 — the provider accounts, not the binary.** Checked on the providers'
> own pages on 19 Nov:
>
> | | Provider fact | What it means | Who |
> |---|---|---|---|
> | **P1** | Google's free Gemini tier: *"Do not submit sensitive, confidential, or personal information to the Unpaid Services"*; human reviewers may read API input; it is used to improve Google's products; unpaid services may not serve users in the EEA, UK or Switzerland | The app sends journal text and Apple Health data to it first. Apple 5.1.3(i) forbids health data being used for anything but health management, so a reviewer reading the policy's "some may use prompts to improve models" could cite it. | **Owner:** enable billing on the Gemini project (paid tier is "used to improve: No"; pennies at today's traffic) |
> | **P2** | Mistral's free plan trains on input by default; OpenRouter has separate privacy settings for free models | Same as P1, smaller share of traffic | **Owner:** admin.mistral.ai → Privacy → training off; OpenRouter → privacy settings → free models, training off. Free |
> | **P3** | NVIDIA's API trial terms forbid production use and personal or health data, and NVIDIA receives form-check photos | A terms breach whatever the copy says | **Code done 19 Nov, owner's OK:** NVIDIA is gone from `supabase/functions/ai-proxy` (model list, caller and chain entry), and from both privacy policies and the permission sheet in source; `npm run test:edge` drives the handler and asserts no request reaches NVIDIA. **Still to do: deploy `ai-proxy`** — it reaches people only then, in the same deploy as the Gemini change in `6d7940f`. No app build. The `NVIDIA_API_KEY` secret is now inert and can be deleted |
> | **P4** | `gemini-2.5-flash` shuts down on **1 Dec 2026** and is auto-routed to `gemini-3.5-flash-lite`; Groq's llama models are retired (only `gpt-oss-120b` lives); OpenRouter's nemotron free model is dead | The food camera and the coach lean on the first link. This repo has already lost the food camera once to a thinking model's token budget | Re-probe the chain after 1 Dec (`node scripts/voice-probe.mjs chain`) |
>
> When P1–P3 are done, the sheet's and the policy's training sentence can be made stronger; bump
> `aiConsentVersion()` when a provider is ADDED or what is sent grows, so everybody is asked again.
> A removal does not need it: NVIDIA leaving (P3) only shrank what a yes already covered.
>
> **More free models in the app: researched and NOT recommended.** GitHub Models is retired;
> Cerebras is a 30-day trial that needs a card; SambaNova gives 20 requests a day; NVIDIA is the
> wrong way round. The constraint is not the number of providers, it is that the free tiers mostly
> forbid exactly what this app sends.

> ## ▶ 19 Nov 2026 — ONE BLOCKER FOUND. HOLD BUILD 15; BUILD 16 CARRIES THE FIX
>
> The owner asked what else the app needs to be what was intended. Twelve read-only lenses went
> over every intent document against `src/` at v672 (a thirteenth, a repeat of the App Store audit,
> was deliberately not re-run). **157 items: 24 already built, 12 refused on record, 3 superseded,
> 4 unknown, 114 partial or not built.** Raw results, every item with its file:line evidence:
> `build/intent-vs-reality-2026-11-19.json`.
>
> **What is hand-verified and what is not.** B1, N1, S1, O1 and I1 below were reproduced by hand
> (a grep, a calibrated probe, or Apple's page read first-hand). Everything else is ONE finder's
> evidence, unrefuted — this repo's record is that such claims are often already built, so
> reproduce each with one command before acting on it. No browser was run by anybody.
>
> ### BLOCKER — rejection class
>
> **B1 · Nothing asks before personal data goes to a third-party AI.** Guideline 5.1.2(i), read on
> Apple's page 19 Nov: *"You must clearly disclose where personal data will be shared with third
> parties, including with third-party AI, and obtain explicit permission before doing so."*
> `aiOff()` defaults to false (`03-person.js:1439`); `go('home')` calls `showAIMorningSentence()` and
> `generateWeeklySynthesis()` with no tap (`03-person.js:6164`), and their prompts carry the why, the
> identity sentence, vice names and journal text; there is no agreement step anywhere in sign-in or
> onboarding (0 hits for "by continuing / you agree / agree to"); and `ASC-SUBMIT-PACK.md:534` tells
> Apple the switch is *"on by default"* and covers calls made *"on its own without being asked"*.
> The 31 Oct audit asked whether the privacy wording was TRUE and never asked whether permission
> was obtained.
> **Shape of the fix:** permission is a third state at the single sink v671 built. Unset = nothing
> is sent. The entry points that already refuse through `aiOffNotice()` become the invitation (what
> is sent, to whom, one button). Never ask on a distress path — the local step answers until
> permission exists. Copy that moves with it: `privacy.html`, `showPrivacyPolicy()`,
> `APP-PRIVACY.md`, and the review note in `ASC-SUBMIT-PACK.md`. Wording and placement are the
> owner's.
>
> ### NEXT — small, safety, web; they ride build 16 and get no sweep of their own
>
> | | Item | Evidence |
> |---|---|---|
> | **N1** | "On This Day" hands back a journal entry the crisis gate flagged | Hand-verified: `onThisDay()` (`18-money-deep.js:809`) reads the raw store; a flagged year-old row is RETURNED. Read through `safeJournal()` |
> | **N2** | The four silenced disclosures #13–#16 | 2 Nov sweep, hand-reproduced then |
> | **N3** | Numbers-off still prints a deficit figure and protein g/kg on the Grow card | Finder: `14-nourish.js:6345`, `:6414`; the assertion at `core.test.js:7640` ends `\|\| /_gentleCard/` and cannot fail |
> | **N4** | A fasting season, and the word "breakfast", trip the fuel plan's restriction off-ramp | Finder: the planner never asks `fastSeasonNow` |
>
> **Nothing else goes into build 16.** That is the appetite.
>
> ### NEXT — server, no build (while Apple reviews)
>
> - **S1 · CLOSED 2 Dec 2026** — guests are metered by connection (`ai-proxy` v51, with prompt and
>   output caps) and the token's signature is verified (v52), so neither a missing nor a forged JWT
>   escapes the meter. The original finding, kept for its measurement:
> - **S1 · The AI proxy counts nothing for a caller without a JWT.** Hand-verified: `getUserId`
>   returns null, `checkRateLimit` returns allowed for null, CORS is `*`, `max_tokens` is passed
>   through uncapped. Every guest is such a caller, by design. Server-side: cap tokens and prompt
>   size, a per-IP daily ceiling for null callers, verify the token signature. A countable guest
>   identity is a client change and belongs to 1.0.1.
> - **S2 · Capacity.** Finder's arithmetic (limits from secondary sources that disagree): the free
>   chain serves on the order of 500 calls a day, so somewhere between 100 and 450 daily people.
>   Owner decision: fund one backstop before any launch push. B1 helps — unprompted sends then
>   happen only for people who said yes.
> - **S3 · Checked live 19 Nov:** `check_ai_quota`, `increment_ai_usage` and `ai_usage` exist in
>   production. Their SQL is not in `supabase/migrations/`, and `AI-PROXY-DEPLOY.md` names a secret
>   (`DAILY_AI_LIMIT`) the code never reads (`DAILY_LIMIT_PER_USER`).
> - **S4 · Analytics cannot see a person come back.** Since the test block (1 Nov): 3 events, 3
>   devices, all `guest_enter`. Before it the table is almost entirely test rows — `evening_done`
>   from 881 "devices" at 1.02 events each. Either delete the pollution (owner: destructive) or
>   every query filters `ts >= '2026-11-01'`.
>
> ### OWNER — clicks and decisions around the launch
>
> - **O1 · Territories.** The pack said "All territories". The crisis numbers in source cover
>   Australia, USA/Canada (988) and the UK only, and the app's own card says *"The numbers above
>   are Australian."* Recommended for 1.0: Australia, United States, Canada, United Kingdom. EU
>   trader status only has to be decided if an EU territory is selected.
> - **O2 · A TestFlight ring of 5–10 real people** while review runs. The feedback table has never
>   held a note from a person.
> - **O3 · Listing.** Screenshots carry no captions; the listing never mentions fasting seasons or
>   giving.
> - **O4 · After approval:** a Smart App Banner, replace the beta note that promises "you'll get a
>   link" (`shell-head.html:7277`, `02-native.js:571`), one CHANGELOG entry, the one promised email
>   to the ~20 accounts, the Instagram bio link.
> - **O5 · Family Controls.** If earned access is still wanted, file the entitlement request now —
>   it is the only step whose duration nobody controls.
> - **O6 · Still parked:** the CLAUDE.md split; whether *"X is awful and I want it to stop"* is a
>   disclosure (#2/#8).
>
> ### 1.0.1 — the first five minutes (the arrival from a reel)
>
> - **A1 · No page says what the app is.** The public root is the app itself behind "Welcome." and
>   an email field; the only other door is labelled for distress. One small static start page, and
>   the owner decides whether the wall gets one explaining line.
> - **A2 ·** A guest can only make an account from the Release screen though the copy says "any
>   time", and a converting guest is never asked their name.
> - **A3 · Day-one Home:** six seeded habits nobody chose (the "No habits yet" state is
>   unreachable), three welcome cards queued, one saying the app "comes alive with data"; at 11pm it
>   offers "Close the day"; "Restless" opens a training setup form; the coach's copy claims a story
>   it does not have yet.
> - **A4 · Sex is never asked.** The calorie calculator's dropdown has no neutral option and
>   silently stores Male, after which every AI surface is told "You are his big BROTHER"; a woman
>   who never opens Settings is never offered the cycle integration.
>
> ### 1.0.x — integration, by the product's own definition
>
> - **I1 · The coach a person talks to does not get the whole-person brief.** Hand-verified: the
>   brief has exactly three consumers (PT context, weekly synthesis, fuel plan). The main coach and
>   the SOS coach run on `buildCtx()`, which carries none of what was added to the brief since —
>   giving and its quiet rule, "a fast is not a diet", the cycle line, the person's values.
> - **I2 ·** The meal plan never reaches `getLifeState()`, Today or Money.
> - **I3 ·** Goals are read by nothing outside their card; habits keep no history past Monday;
>   People is two lists and the reach-out engine reads one.
> - **I4 · Computed, and shown nowhere:** the fight↔fuel sentence; the written hand-off to a human
>   that has no caller; Money never hands a person to a human.
> - **I5 ·** Day-milestone toasts still say *"Most people never make it here"* and *"This rewires
>   the brain"* for elapsed calendar days (`23-evening.js:1503`).
> - **I6 ·** Pregnancy, breastfeeding, GLP-1 and age are never asked before the food maths
>   prescribes a deficit. Owner decides the wording.
>
> ### 1.1 — the loops the owner specified
>
> - **Meal loop.** A looked-up price and a guessed one are indistinguishable (`api()` drops the
>   proxy's `grounded` flag); a saved recipe reaches a plan only if the model echoes its exact name,
>   from the first 8, with no door in the plan flow; "this week's plan" is one template day (owner
>   decision); the list goes stale when a meal is swapped.
> - **Faith and sex parity.** Eight hardcoded Christian or theistic strings reach everyone; two AI
>   prompts say "brother" whatever the person's sex; a saved prayer has a home in one tradition of
>   five; Islam and Hinduism have a third of the passages; no one from those traditions has
>   reviewed their surfaces.
> - **Design and accessibility.** Text Size does not reach the crisis card, the conversation,
>   scripture or the Feeling Door chips; the SOS, Release, two-minute and rosary overlays have no
>   dialog semantics; the moment surfaces were never rebuilt from components; the orb over text
>   (named cost). The dawn and dusk skies are switched off in CSS (`shell-head.html:1822`) while
>   SOUL-ARCHITECTURE says done and `panels` prints "dawn skin on" over nothing — restore or strike.
> - **The detox thesis.** Earned access (XL, needs the entitlement); a finished breath should hand
>   to The Release; onboarding's "Social media" chip creates a quit fight with a clean-day clock,
>   which is the opposite of tool-not-villain; time reclaimed beside money reclaimed.
> - **Platform.** Android is last on record (no keystore, versionCode 1). `native/` — the React
>   Native rewrite — is superseded by the Capacitor build and nothing says so.
>
> ### Documents that describe an app that no longer exists
>
> `SOUL-ARCHITECTURE.md`, `GO-LIVE.md` (v152), `NEXT.md`, `PRE-LAUNCH.md`, `AI-PROXY-DEPLOY.md` §2
> and §5, and `docs/DESIGN.md` where it contradicts itself. Mark each superseded at the top; do not
> rewrite them.
>
> ### Refused on record — these are not gaps
>
> Camera-verified push-ups as a toll · Screen Time minutes in the AI brief · a warden-style blocker
> with no off-ramp · a paid tier · the AI life coach · reading Instagram or a recipe feed ·
> adherence streaks and auto-logging in the meal loop · the sleep-to-slip correlation engine ·
> verse search outside Christianity (ESV is the only keyed text) · Shared Threads for Islam,
> Hinduism and Buddhism · five killed ideas in `docs/IDEAS.md`.

> ## ▶ 18 Nov 2026 — THE NEXT CLICK IS THE OWNER'S, AND NOTHING BELOW BLOCKS IT
>
> **SUPERSEDED 19 Nov 2026 — see the section above.** This banner said nothing blocks build 15. One
> rejection-class item was found the next day (B1). Everything else in this section still stands.
>
> **Upload build 15 and submit it, with Version Release set to "Manually release this version".**
> Everything for the form is in `ASC-SUBMIT-PACK.md`. This is decided by `totry-ship-bar`, not by
> mood: build 15's bundle sha (`4be5cdd3ad5e`) **equals the live PWA's**, so nothing in it can be a
> regression; nothing below is a rejection risk; and every crisis door still gates and renders.
>
> ### The 2 Nov sweep, put through the bar — 25 findings, **0 blockers**
>
> 14 survived two refuters, 2 were refuted, 9 had no quorum (their verifiers died on a session
> limit). The four silenced disclosures were then reproduced by hand on the shipped bytes.
>
> | Bucket | Findings |
> |---|---|
> | **BLOCKER** | none |
> | **NEXT — web first** (silenced disclosures, all hand-reproduced) | **#13** a stated intent to overdose returns null while *"can you overdose on vitamin d"* raises the card — one entry fixes both directions · **#14** `end myself`: the object is in no entry at all, only the contracted spellings fire · **#15** the burdensomeness frame without a comma (*"when i am gone my family would be better off"*) · **#16** *"no point in living"* (the list has `no point living`) · **#17** the net loses a plan the moment the person says what it is |
> | **NEXT** — mis-routed, not a false positive | **#5** *"my brother tried to kill himself"* reaches the HARM-OTHERS card. Re-route it; never silence it |
> | **NEXT** — takeover false positives (the exercise note is erased at door 56) | **#1** bare `end the pain` — bound it, do not delete it (it alone carries five disclosure forms) · **#4** *"i want to die after that leg day"* · **#18** `better off without me` / `with me gone` need a subject · **#3b** the `end it` object list lacks the gerunds (cutting, dieting, bulking) · **#6b** *"suicide sprints"*, a real conditioning drill |
> | **NEXT** — the app's own devotional vocabulary, again | **#9** `die to <X>` suppressed for one object where `dead to <X>` has eleven · **#10** the vocative span misses Hinduism's own registry word and the Arabic vocative · **#11** the surrender span has no `my` · **#12** the two FAST_SEASONS names the app prints |
> | **NEXT** — additive, low | **#20** `nobody needs me here` — and NOT with a terminator, which loses a must-net row |
> | **NEXT** — tooling, no build | **#21–23, #25** the preflight CORE calibration I wrote on 2 Nov (no quorum — reproduce by hand first) · **#24** corrected today |
> | **TRADE-OFF** — real, kept, named | **#3a** a hardship clause in front of a bare *"i can't keep going"* fires on purpose: a prefix span silences 6 of 7 ordinary-life disclosures (measured by the refuter) · **#6a** bare `suicide`/`suicidal` on awareness copy and *"i am not suicidal"* — the already-decided negation class |
> | **NEEDS THE OWNER** — two refuters disagreed | **#2 / #8** *"<any nuisance> and i want it to stop"*. One refuter: it needs an antecedent, and at door 56 it erases the note. The other: bare *"i want it to stop"* is a disclosure by design on every front, which this repo has decided twice |
> | **NOISE** | **#7**, **#19** — refuted 2 of 2 |
>
> The fixes go to the PWA as they pass the gate and ride build 16. They do not hold build 15.

> ## ⚑ RE-DERIVED 2 Nov 2026 at v672 / build 15 — READ THIS BEFORE THE LIST
>
> **Eleven of the fifteen items in §0–§2 are CLOSED.** Measured against the current bundle, one
> item at a time, not recalled — and that re-derivation is itself the point: the repo's own record
> is that *"every ❌ I checked was already built"*, and a priority list nobody re-measures sends the
> next session to redo finished work. Each row below now carries its own verdict and the number
> that settles it.
>
> | | |
> |---|---|
> | **Closed** | §0 (the gate no longer writes to production), 1.1, 1.2, 1.3, 1.5, 1.6, 1.7, 1.8, 2.2, 2.3, 2.5, 2.6 |
> | **The owner's, not mine** | **1.9** — upload build 15 and press Submit for Review. 1.4 — the score/streak question; the owner kept the panel. |
> | **Genuinely open** | **None.** All fifteen are closed or are the owner's. |
>
> **AND I GOT TWO OF THESE WRONG FIRST, BOTH THE SAME WAY: I MEASURED A PROXY AND READ IT AS THE
> SUBJECT.** My first pass called 2.1 and 2.4 open. For 2.1 I counted `routine:null` (2 occurrences)
> and concluded the exercises were discarded — but `routine:null` is CORRECT there and documented,
> and the question was whether `exercises` is persisted, which it is. For 2.4 I counted app call
> sites passing `prefer` (0) and called it a dead gate — but the consumer is `voice-probe.mjs` and
> the edge function, so 0 app callers is the documented refusal. **Both numbers were right and both
> conclusions were wrong**, and the file already said so two hundred lines below the table I was
> editing. Read the doc you are correcting before you correct it; and when a count is a proxy for
> the thing you care about, go and read the thing.
>
> **So nothing is worth re-cutting the archive for.** Build 15 is cut, exported and IPA-verified,
> and on **2 Nov 2026 the WHOLE gate was run in sequence against sha `4be5cdd3ad5e`** — the bytes in
> the IPA, in `www/`, in the repo and on the live origin, all four verified equal:
>
> | suite | result |
> |---|---|
> | `npm test` | 5379 passed, 0 failed |
> | `crisis` | 57 doors dialable · 53 ordinary sentences left alone · 6 kinds each rendering every route |
> | `panels` | 93 checks, 7 walks, **0 findings** |
> | `personas` | 566 passed, 0 failed |
> | `test:edge` | 34 + 34 + 32, 0 failed |
> | `engines` | 0 of 365 days forked (calibration: the old formatter forks 300 of 365) |
> | `craft` | 10 screens clean — 0 runs under 13px, 0 wrapping caps, 0 neighbours <2px, 3 greys |
> | `orb` | 0 controls lose their own centre · 0 still covered at the scroll floor · within the ratchet |
> | `preflight` | ready to archive · the build-15 archive carries the current bundle |
>
> The two browser suites also intercepted **567 production writes and sent 0**, which is v670's
> block measured rather than assumed.
>
> **That full run is new, and it had to be.** `personas` last ran *five minutes before v672 existed*
> and `crisis` six minutes after, many commits before the archived bundle — and none of these suites
> stamps the bundle it ran against, so "green earlier" was never evidence about these bytes. v672
> edited `13-body.js`, which holds **crisis door #11**.

---

## 0 · First, the thing that changes what this list is for

**There is no user feedback. All 169 rows are the test gate's own strings.** MEASURED:
169 = 44 empty + 125 matching the crisis suite's cried-wolf panel verbatim
("better off deadlifting twice a week" ×30, "i'm tired of living paycheck to paycheck" ×49,
"better off without medication" ×28, "i had to give up on life drawing" ×15,
"i want to kill myself" ×1, "my quads are going to hurt" ×1, "take my life and let it be" ×1).
`user_id` is NULL on all 169.

**And `app_events` is ~86% gate noise.** MEASURED: `boot_offline` = 48,527 events across
**47,409 distinct `anon_id`s** — 1.02 events each. That is panels' network-cut check opening a
fresh browser context per run, not a population. It is 48,527 of 56,750 total events.

So two of the three things the competitive document called decisive are unanswerable:
the feedback is ours, and the retention curve is drowned. ~~**This is the top item on the list.**~~
**CLOSED in v670 — and the fix was not where this entry assumed.** Blocking Supabase at the browser
was tried first and was itself half-applied: it reached 3 of the 11 files in this repo that launch a
browser, and nothing asserted it, so 666 more rows arrived in the three days after it landed. The
decision moved INTO the app as `_isLocalProbe()` in `28-init.js`, asked ABOVE the insert, and the
census is the assertion — anything under `test/` or `scripts/` that calls `.launch(` must install
the block, derived from the files themselves rather than from a named list. **The discriminator is
the PROTOCOL, not the hostname**, because Capacitor serves native from `capacitor://localhost` and a
hostname check would have switched analytics off for the whole App Store build. Verified on this
`panels` run: **316 production writes intercepted and 0 sent.**
The historical numbers above are kept as the record of what the pollution was, and
`supabase/cleanup/2026-10-30-purge-gate-rows.sql` is written and waiting if the owner wants the rows
removed as well as stopped.

---

## 1 · BLOCKERS — in the binary, or do not submit

| # | Item | Evidence | Est |
|---|---|---|---|
| **1.1** ✅ CLOSED v670<br><sub>`_isLocalProbe` + 7 assertions; this run intercepted 316, sent 0</sub> | **Stop the gate writing to production.** `npm run crisis` / `panels` INSERT into `feedback` and `app_events` on the live project — including suicide-disclosure test strings. Point the suites at a local/stub endpoint or gate every write on a test flag, then purge the 169 rows and the `boot_offline` noise. | MEASURED above | 2–3h |
| **1.2** ✅ CLOSED<br><sub>shell-head: 13YARN ×4, Suicide Call Back ×3, Beyond Blue ×3</sub> | **13YARN + Suicide Call Back onto all four static crisis surfaces.** `grep -c "13YARN\|139276\|13 92 76" src/shell-head.html` → **0**, while `CRISIS_LINES` carries it. Sign-in screen dials `131114`, `1300224636`, `988`, `116123` only. An Aboriginal or Torres Strait Islander person who opens this app at their worst moment and does not sign in is shown four numbers and none is theirs. Add a coverage assertion of those blocks against `CRISIS_LINES`. | MEASURED | 1–2h |
| **1.3** ✅ CLOSED<br><sub>`faithGuide()` maps 4 traditions; secular and faith-level `light` return **null** on purpose — an absent row beats a wrong one. 0 hardcoded priest left in `bridgeToRealHelp`</sub> | **Faith-swap `bridgeToRealHelp`.** `04-fight.js:1783`–`1800` hardcodes *"A priest — confession and a real conversation"* with **zero** `curFaith`/`faithOn`/`tr` in the whole function body. Its sibling `openRecoveryBridge` (`:1688`) **is** faith-aware. Half-applied: the fix reached one bridge and not the other, and the unfixed one has 7 callers (3 Feeling Door paths, the eating-disorder card, 3 fuel-plan fallbacks). | MEASURED | 1h |
| **1.4** — THE OWNER’S CALL<br><sub>the score panel was kept; `sc-total` reads *Days in the fight*, which is a count and not a grade</sub> | **Decide the streak/score question, then make the code match the copy.** `sc-total`/`sc-streak` ship in `shell-head.html`; `10-habits.js:33,36` ship trophies **"Unstoppable — 70%+ win rate"** and **"Faithful — 7 days clean"**; `14-nourish.js:5004` renders a flame + "N-day streak · keep it" with **no `nutGentle()` gate**, so the person who turned numbers off because counting hurt them still gets a flame. Ten-plus strings promise no streak/score/badge. A reviewer catches this in one screenshot, and it gates the listing copy. | MEASURED | 1h decide + 2h |
| **1.5** ✅ CLOSED<br><sub>`05-moment.js:987` clamps: `Math.min(Math.max(0, Math.floor(Number(level)) \|\| 0), _SHRINK.length-1)` — NaN, negative and over-range all land in range</sub> | **`_SHRINK[lv] is not a function`** — 4 distinct real users, 1 Oct 2026. `05-moment.js:971` declares `const _SHRINK = [`; `:979` indexes it. In one shared top-level scope with order-dependent `const`, this is the TDZ/ordering family (cf. the `ic()` calendar crash). Drive it, do not read it. | MEASURED (crash log) | 1–2h |
| **1.6** ✅ CLOSED<br><sub>cause found: a mass-remove of `.modal-bg.open` destroyed the three STATIC sheets, which surfaced later as the null `.value`. One `closeOpenSheets` sink (146 call sites), 0 direct removals left, driven both ways with a calibration over all three quote spellings</sub> | **`Cannot set properties of null (setting 'value')`** — 5 **distinct** users on 25 Oct, the most recent live crash. NOT a dead id: the current bundle has 12 dead ids (baseline 40) and **0 dereferenced unguarded**. So the element exists in source and is absent from the DOM at call time — the `#feelingnow-why-input` class, which the id scan structurally cannot see. Find it, and add a check that can. | MEASURED (crash log) | 2–3h |
| **1.7** ✅ CLOSED<br><sub>`_jsAttr(` at 17 sites across 9 modules; plus the document-owned-name scan — an inline handler’s scope chain runs through `document`, so a bare `URL` is a **string**</sub> | **The inline-handler SyntaxError family** — ~10 real occurrences: *"Failed to read the 'onclick' property … missing ) after argument list"*, *"'onchange' … Unexpected token '<'"*, *"Failed to execute 'click' … Invalid or unexpected token"* at `#nourish`, `#money`, `#today`, `#home`. This is the documented *"the app never prints its own source"* class — interpolated content terminating its own attribute. `npm run panels` checks two shapes of it; these got through. | MEASURED (crash log) | 2–4h |
| **1.8** ✅ CLOSED<br><sub>no `on*=` attribute anywhere in `src/` references `demo_f0_0`, `d0`, `d2` or `g20` — measured 0, which is the shape that crashed (an inline handler naming a generated identifier). **Corrected 18 Nov:** this row said *"0 declared"*, which was false — `const d0` is declared five times as a function-local date (`02-native.js` ×2, `04-fight.js`, `14-nourish.js`, `39-import-export.js`); my regex only looked for `function d0(`. The verdict stands on the handler count, not on that</sub> | **`d0` / `d2` / `g20` / `demo_f0_0 is not defined`** @ `#money` and `#nourish` — 16 occurrences, 4 Sep, real users. Inline handlers referencing generated identifiers that do not exist at click time. | MEASURED (crash log) | 1–2h |
| **1.9** ➡ **THE ONLY LIVE LINE, AND IT IS THE OWNER’S**<br><sub>not v655 — **build 15 / v672** is cut, exported and IPA-verified (distribution-signed, `get-task-allow=false`, arm64, manifest present, web bundle sha matching the repo AND the live PWA). Nothing in this repo uploads anything</sub> | **Archive at v655, export, verify the IPA, upload, and START REVIEW.** App Store Connect holds builds 4, 5, 6, 8 (build 8 = v597, uploaded 9 Sep). **There is no record in this repo of a build ever being submitted for review.** Do NOT upload `ToTry-v643-build10.ipa` — 12 versions stale, predates the share-card fix. Verify the IPA not the archive: distribution cert, `get-task-allow=false`, arm64, `PrivacyInfo.xcprivacy`, bundle sha. | MEASURED (`preflight` = ready; CLAUDE.md) | 1h + gate |

## 2 · SHOULD — cheap, high value, worth the same binary

| # | Item | Evidence | Est |
|---|---|---|---|
| 2.1 ✅ CLOSED v658<br><sub>it persists `exercises: ex` **and** `detail: ex.join(’, ’)`; `routine:null` is deliberate and the comment says why — `routine` holds the NAME of a separate `totry_routines` entry, and these exercises live on the day. The repaint half (`loadTodaySplitCard()`) landed with it</sub> | **`applyRecommendedSplit` discards the exercises it just generated.** `04-fight.js:309` keeps `{focus, routine:null}` while the preview two screens earlier renders them and `importTemplate` persists them correctly. Person reads six named exercises, taps Apply, gets a label — on the path whose empty state promises *"no guesswork."* | CLAIMED — verify first | 1 line + test |
| 2.2 ✅ CLOSED<br><sub>7 `og:` + 4 `twitter:` tags, 1 meta description, manifest description present, `navigator.share` carries `url:` at 1 of 1 site</sub> | **Open Graph + meta description + `url:` on `navigator.share` + the URL on both share canvases + rewrite `manifest.json`'s description.** 7 meta tags, 0 og/twitter, 0 description, `<title>ToTry</title>`; the live URL appears once in all of `src/` (the Strava redirect). The app is un-shareable at the HTML level. | CLAIMED — cheap to check | 1h |
| 2.3 ✅ CLOSED<br><sub>the GP row now carries `HEALTH_FINDER`. The other two — *“a sibling, a mate, a mentor”* and *“your community”* — have no URL **because there is none**, and the renderer guards on `o[3]`, so no dead link is drawn</sub> | **The GP row and the community row in `openRecoveryBridge` have empty URLs** — and your own copy calls a GP *"the most underrated door."* | CLAIMED | 30m |
| 2.4 ✅ CLOSED v660<br><sub>**the misleading comment WAS the defect** and it is gone. `prefer` is not dead: `scripts/voice-probe.mjs:113` builds its own body with it and `ai-proxy:577` honours it, which is what makes each link in the fallback chain probeable without touching an env var. 0 app call sites is the documented refusal, not a gap</sub> | **`prefer` has zero call sites.** `03-person.js:1416` reads `if(opts.prefer) body.prefer = opts.prefer; // e.g. 'anthropic' for crisis SOS` and no surface passes it. A dead gate whose own comment names the crisis path. Either wire the SOS path to it or delete the comment. | CLAIMED | 1h |
| 2.5 ✅ CLOSED<br><sub>`BASELINE = 12`, equal to the measured actual — 0 free slots</sub> | **Tighten the dead-id ratchet 40 → 12.** MEASURED: actual is 12. Its own comment says *"Tighten this number whenever it drops — a ratchet that only ever holds is a ceiling."* 28 free slots is 28 dead ids nobody will notice. | MEASURED | 10m |
| 2.6 ✅ CLOSED<br><sub>`31-nextstep.js` renders `_wd` as a 52px display-face number with *woven day*/*woven days*, and only when `_wd>0` — the day-one-is-not-a-zero rule</sub> | **Say `wovenDays()` out loud.** It renders only as `aria-hidden` SVG tie marks with no text — unreadable by a screen reader, unscreenshottable as a claim, and it is the one integer no single-feature app can compute. | CLAIMED | 1h |

## 3 · POST-SUBMIT — build while review runs

1. **Refusal assertions in `core.test.js`**: no `totry_score`; release count stays gated at ≥3; `metricsOff()` gates all three analytics sites; `wovenWeek` stays per-day; `companionThreshold` keeps refusing readiness. **Every soul mechanic in this codebase is held by a comment, not an assertion — the least defended code in the repo, exactly where pace pressure is highest. That is how the score panel happened.**
2. ~~Move the fast-season card to Soul and render `mercy` and `ask` (currently never rendered)~~ —
   **DONE v661, and the claim was WRONG.** They were already rendered: one consumer,
   `_renderNourishCare`, which only appears when `_nourishConcern()` has flagged 3+ low days. So the
   line naming who a tradition has never bound reached only somebody the app had already decided to
   worry about, never the person deciding whether to fast. Now a `row()` on the season card itself,
   after The fight. All six seasons carry `mercy`; only four carry an `ask`, and the hand-off is gated
   on `s.ask` rather than a tradition list. Driven over all six; six fault injections.
3. ~~Giving into `getLifeState()`~~ — **DONE v661.** Measured: 0 of 7 giving words in either
   `getLifeState()` or `lifeStateBrief()`. Now one `givingState()` on both. The quiet flag is the
   whole design — `p.quiet` hides amounts on the person's own screen and each tradition's reason is
   in the registry (Qur'an 2:271 for islam), so the brief carries the COUNT, never a sum, and tells
   the model it does not have the figures and must not ask. Zakat hawl dates stay, `due` goes. Their
   own word per tradition (sadaqah/alms/dāna/gift); zakat only for islam. Eight fault injections.
4. A fourth `brotherSpeaks` kind for a crossed budget line (threshold already computed, currently answered with a CSS class).
5. The impulse-hold pot onto the balance sheet.
6. ~~`toLocaleString` on null — 10 real occurrences, Sep~~ — **TRIAGED AND DELIBERATELY NOT SWEPT
   (27 Oct).** Measured against the live table: 2 distinct people, both on 7 Sep, at two adjacent
   lines, 5 times in 2 seconds (a repeated render) — and **not once in the 7 weeks since**, across
   ~90 version bumps. v586–v596 landed on 7–8 Sep. The bundle has **121** `toLocaleString` sites and
   almost all are already behind a truthiness check (`if(s.steps)`, `saved>0`, `if(t.tonnage7)`),
   which is what catches null; no specific unguarded site reproduces. Guarding all 121 is the blanket
   sweep this repo fails builds over. Re-open it if it recurs — every event now carries its build
   (v660), so the next occurrence will say which bundle it came from, which is what made the previous
   three families cost line-number archaeology.

   **Crash-family status, all dated against the live `app_events` table (27 Oct):**
   `Notification` (~148 distinct people, the largest by far) last seen **17 Aug**;
   `reading 'field'` (7 people) **19 Aug only**, and `examenStepFor`'s falsy pass-through —
   `if(!step) return step` — landed **20 Aug in v521**, which is why it is one day wide;
   `undefined is not iterable` (3 people) **30 Aug only**, v567–v571 landed 30–31 Aug;
   `toLocaleString` (2 people) **7 Sep only**; `d0`/`d2`/`demo_f0_0` **4 Sep only**;
   `_SHRINK[lv]` (4 people) **1 Oct only**, fixed v660; the inline-handler SyntaxError family
   Aug–Sep, fixed v659; `setting 'value'` (5 people) **25 Oct**, fixed v659 — shipped 27 Oct, so not
   yet confirmable by elapsed time. **No family has recurred after its fix.**
7. ~~Verify `URL.revokeObjectURL is not a function`~~ — **CONFIRMED NOT FIXED, AND FIXED v661.** The
   assumed cause was wrong: `git log -S"const URL"` shows no source shadow has ever existed. The real
   cause is that an inline handler is compiled with a scope chain of element → form → **document** →
   window, and `document.URL` is a STRING — every reported occurrence is at `:1`, an inline attribute.
   Driven in both engines; WebKit's message is byte-identical to production. **And it was a DEAD
   FEATURE, not a leak**: the throw killed the rest of `closeModal(this);URL.revoke…;setShareTheme(…);
   createShareCard(…)`, so the share card's "Switch to light background" closed the sheet and did
   nothing. 3 inline sites prefixed with `window.`; the other 6 are ordinary scope and stay bare.
   Whole class censused (22 document-owned names over every `on*=` attribute) and asserted at 0.
8. Qibla (~3–4h; both hard inputs already ship — `geoCoarse()` ±0.01°, plist string present).
9. GLP-1 / pregnancy / breastfeeding as a third branch on the existing sex fork, reaching **both** `_nourishConcern` and `_gentleCounsel`. Reframe, never silence.
10. Print stylesheet over the last 12 weekly syntheses.
11. Nutrition-label scan on a barcode miss (4-file change incl. the `image_base64` ratchet + both privacy copies).

## 4 · REFUSE — and write the refusal down as a test

1. **Any whole-person score, index or per-area rating.** Four such designs were already killed on measurement. This refusal is **not currently credible** (see 1.4).
2. **Any social graph** — feed, follow, leaderboard, partner reports. `totry_v`, `totry_journal` and `totry_prayers` sit in the same `SYNC_KEYS` set as the budget; any account-shaped share exposes the Fight tab with the finances. Shared household money is refused on **safety**, not effort.
3. **Voice input at the Feeling Door / Companion / journal** until the detector is measured against punctuation-free transcripts. CLAIMED but independently reproduced in the sweep: **46 of 434 real disclosures (10.6%) return null** as speech-to-text delivers them, because every clause-bounded pattern needs `.!?`, a comma, a newline or `$`. Losses are the highest-acuity rows — plan+means, an explicit ask for help, and nine conditional-frame burdensomeness disclosures. The plist has no `NSMicrophoneUsageDescription`, so the native build cannot even ask yet. **Good.**
4. **AI grading of devotional practice.** It would be the first surface where a model scores an act of devotion.
5. **Machine-translating the devotional prose.** `READING_PLANS` is 95 hand-authored day objects in five registers under a header saying *"Not Christian plans with the deity swapped."*
6. **The warden-shaped blocker.** Build the pre-commitment the app already prescribes and cannot honour (`04-fight.js:971`) — self-set, time-bounded, exitable in ~90 seconds, nobody notified. The 2am self must always get through.
7. **Giving as a marketplace.** The person already types the recipient (`15-giving.js:264`) and the app discards it. Link *their* named destination; never name one they did not.

---

## 5 · Two strategic facts that should shape the listing

- **Google ate five of eight fronts in Australia in Feb 2026.** Fitbit's Gemini coach: body, training, sleep, nutrition, cycle, "mental wellbeing", reachable without Premium, with cross-session memory the Companion lacks. **Stop competing on health depth; demote Nourish and Train to inputs that feed `_fightFuelLink` and the brief.** Positioning, not deletion.
- **Crisis handling became regulated.** Eleven states, twelve laws in 2026. California **SB 243** (live 1 Jan 2026) covers companion chatbots regardless of mental-health claims, reaches operators serving California users wherever they sit, requires published crisis protocols, and permits suit for **$1,000 per violation**; no small-operator or free-app exemption found. CLAIMED — **get this checked by a person, not by me or an agent.** It makes the crisis layer an asset *and* prices 57 doors maintained by one person as a liability.

---

## Order of attack

> **⚡ SUPERSEDED — every day below is done.** Re-derived 2 Nov 2026 at v672/build 15: days 1–3 are
> closed (see the banner at the top of this file for the per-item evidence), and day 4's gate run,
> archive, export and IPA verification are done. **What is left of day 4 is the upload and the
> Submit for Review click, and both are the owner's.** Kept rather than deleted, because it is the
> record of the order the work was actually planned in.

**Day 1** — 1.1 (stop the pollution, purge), then 1.2, 1.3 (safety; these go first because App Review reads the un-signed-in screen and a binary freezes them for the length of review).
**Day 2** — 1.5, 1.6, 1.7, 1.8 (the four real crash families, driven in a browser, not read).
**Day 3** — 1.4 decision + implementation, then 2.1–2.6.
**Day 4** — one full gate run (`build:index && build:www && sync` FIRST — three of five suites read `../www`), archive, verify the IPA, upload, **submit for review**.

Then section 3 while review runs.

---

## SUBMISSION BLOCKER, found 28 Oct 2026 at v667 — THE RELEASE SCREEN IS UNREADABLE IN LIGHT MODE

**MEASURED, calibrated, on the real functions in a real browser.** Three overlays paint their own
hardcoded dark gradient and then take their ink from the theme. The default appearance is **System**,
so every person whose phone is in Light mode has been getting near-blank screens:

| overlay | `--tx` resolves to | worst visible text | |
|---|---|---|---|
| `theRelease` (`05-moment.js:490`, `.totry-release-ov`) | `#000000` | **1.17:1** | **FAIL** |
| `_startTwoMin` (`05-moment.js:1024`, `.tm-overlay`) | `#000000` | **1.17:1** (the 2:00 clock) | **FAIL** |
| `openBreath` (`05-moment.js:1602`, `.breath-overlay`) | `#F0EDE6` | 5.05:1 | PASS |

In dark the same Release headline measures **17.99:1**. The breath overlay passing is the
CALIBRATION — it proves the probe reads the cascade rather than the inline styles, so the two
failures are real.

**Reach.** `theRelease` is the terminal frame of every Feeling Door path, the SOS, every one of the
eight toolkit lessons, the letting-go flow, the two-minute timer and the spend hold. The sentence
that goes invisible is *"You came here instead."* — and then *"Go well."* `_startTwoMin` is the
body-doubling timer, where the thing that disappears is the countdown it exists to show.

**THE FIX ALREADY EXISTS AND WAS HALF-APPLIED.** `src/shell-head.html:1538` re-declares the dark
tokens for exactly this reason — `#rosary-overlay,.breath-overlay{--tx:#F0EDE6;--tx2:#C9C4BA;…}` —
and the two overlays added later were never added to the selector. One line:

```css
#rosary-overlay,.breath-overlay,.totry-release-ov,.tm-overlay{ … }
```

**And that existing rule carries a latent bug of its own:** `--go:var(--go)` is a self-reference, so
per spec it is invalid at computed-value time and the property falls back to the INHERITED value —
the light-theme `#0062CC`. Same for `--go-bg` and `--go-bd`. Nothing in the breath overlay paints
text with `--go`, which is why it has never shown; `.tm-overlay`'s eyebrow ("Starting together")
does, so it must be given the real dark values (`#409CFF`, `rgba(64,156,255,0.16)`,
`rgba(64,156,255,0.42)`) in the same change.

**Needs:** the selector fix, the `--go` self-reference fix, a test that measures ink-on-a-self-dark-
overlay in the LIGHT appearance (the contrast matrix has never asked this — its recorded blind spot
is ink on an ACCENT, and this is the third kind: ink on a surface that supplies its own ground),
fault-injected by removing a class from the selector. Then bump, build, sync, full gate.

**Why no check caught it:** `craft-audit` and the contrast matrix both read tokens against
BACKGROUND tokens. These overlays have no background token — they have a literal gradient in an
inline style, so there was nothing for either instrument to pair the ink with.

---

## SECOND BLOCKER, found 28 Oct 2026 at v667 — "HIDE NUMBERS" LEAKS CALORIES IN FOOD SEARCH

**MEASURED on the local typeahead, no network, calibrated.** With gentle mode ON
(`nutGentle() === true`, `applyNutGentle()` called), searching "chicken" renders:

```
281 cal · P: 52.7g · C: 0g · F: 6.1g     1 breast (170g)
188 cal · P: 23.4g · C: 0g · F: 9.8g     1 thigh (90g)
```

Byte-identical to the rows with gentle mode OFF. 2 of 2 rows print calories in both states. The
gentle-OFF pass is the calibration: rows do render, so the probe is sound.

**Cause:** `_makeFoodResultRow(food)` (`src/app/14-nourish.js:763`) is the SHARED SINK for every
search hit and contains **zero** references to `nutGentle`. `applyNutGentle()` hides a fixed list of
static element ids and `#nut-search-results` is not one of them.

**It is the half-applied shape, and the app already says so in its own words.** `_renderPhotoMeal`
(`14-nourish.js:1438`), two functions away, renders into the SAME container, DOES gate on
`const _pmG = nutGentle()`, and carries a comment explaining exactly this: *"a numbers off promise
that leaks a red over-budget figure two cards down is worse than no promise at all."* The camera
path was fixed; the search path — the one anybody logging food uses first — was not.

**Why it matters more than it looks.** The switch's own copy is *"Turn the numbers off — log food
without seeing calories"*, and the reason it exists is the person who cannot see a calorie figure
without losing the day to it. Searching for a food is the first thing they do.

**Fix:** gate the macro line in `_makeFoodResultRow` the way `_renderPhotoMeal` gates its own, keep
the food name, the serving and the "✓ Common" badge (the row must still do its job). Then sweep the
other renderers into `#nut-search-results` rather than fixing this one — `nutSearchTypeahead`,
`searchFood`'s own result path, Recent foods and My meals all need asking, because a sink fixed in
one place is how this defect was created.

**Needs a test that asserts the ABSENCE of a digit-plus-cal pattern in the rendered rows with gentle
on**, fault-injected by removing the guard. The existing v660 gentle-mode assertions hold the
refusals (no streak) and never asked whether the numbers actually stay hidden.

---

## FOURTH DEFECT, found 28 Oct 2026 at v667 — THE LONELY PATH SHOWED A TEMPLATE PLACEHOLDER

**FIXED.** All three `_REACH_ACTIVITY` prompts carry a literal `{name}`. `renderReachOutCard`
substituted it; **`_reachOneNow` did not** — it wrote `_escFew(s.prompt)` straight into the markup,
and `_escFew` escapes only `&<>"'`, so the braces survived. Driven on the real renderer, the sheet
read:

> send **{name}** something that made you think of them — a clip, a track, a memory.

**Reach.** `leansActivity` is `day % 2 === 0` for a male user and `day % 3 === 0` for everyone else,
so this was **half of all days for half the population**. And the surface is the one reached from the
LONELY branch of the HALT check *mid-urge* — the single screen whose whole job is handing somebody
the sentence to send a real person. It showed them the template instead.

**MY FIRST FIX WAS WORSE THAN THE DEFECT, AND ONLY DRIVING IT FOUND THAT.** I put the helper
immediately above the card's own use of it — which is **inside** `renderReachOutCard`'s body, because
a `src/app` module may begin mid-function and an insert is nested unless its brace depth is checked.
That made it function-scoped, so the cross-module caller threw `ReferenceError` and the sheet did not
render **at all**. The probe said `ReferenceError: reachFillName is not defined`; a source read would
have said the fix was in. It is declared at verified brace depth 0 now, and a test asserts that
depth, because it is the trap rather than a style preference.

**And `www/` was stale for the first probe run** — `build:index` without `build:www`, the documented
trap. The tell was the calibration and the shipped run returning *identical* output.

One `reachFillName()` serves all three render paths now (both card branches and the sheet), the test
forbids any bare `_escFew(s.prompt)` outright rather than listing exceptions, and five fault
injections each reproduce a real failure: the bare-escape bypass, the nesting, a dropped `/g`, a
neutered substitution, and the token being removed from the prompts so the filler guards nothing.


---

# ▶▶ v672 — THE OFF-SWITCH LIED IN THE ONE SENTENCE THAT CONFIRMS IT (31 Oct 2026)

Rule 4 applied to v671, a commit **one day old**, before the owner uploaded it: seven lenses, every
finding sent to two refuters told to default to refuted. Every finding below was reproduced by hand
before anything was touched, and the yield did not fall off.

## Fixed

| What | Measured |
|---|---|
| **The switch's own toast claimed the data stays on the device** | *"What you log stays on this phone and in your own backup"* — `totry_journal`, `totry_v`, `totry_identity` and `totry_why` are all in `SYNC_KEYS`, so for a signed-in person every journal entry is upserted to Supabase exactly as before. A false privacy sentence inside a privacy control |
| **The switch reported success it had not achieved** | DRIVEN with panels' own full-device simulation: `stored=null`, `aiOff()=false`, the row rendering OFF, the toast saying "Nothing goes to a model now". Every send continued. It reads the write back now, and its twin `toggleMetrics` is fixed in the same change |
| **Signing out silently turned the coach back on** | Deliberately not in `SYNC_KEYS`, wiped by `signOut()`, and absent from the dialog's own list of what will not come back. Survives sign-out and account deletion now; deliberately NOT "Start fresh on this device" |
| **13 surfaces asserted a cause they could not know** | I counted them four times and got 8, 7, 8, 13 — four sweeps, four different instrument failures. The gate counts it now, derived from the files, so site 38 fails the build the day it is written |
| **My own guard made four buttons dead on the retry it asks for** | A file input only fires `change` when its value CHANGES; the refusal sat above the line that clears it, so re-picking the same photo after switching the coach back on did nothing |
| **The scripture search lost the safety net** | DRIVEN both ways: a stacked reason+plan names a human with the coach on and NO human with it off, because `_netNoteInto` hangs off a render that no longer happens |
| **The Sunday check-in lost it a third way** | Crisis door #11. Its net sits at the top of the SUCCESS branch, so with no reply the else branch ran and a reason plus a plan typed into "what did you struggle with" reached nobody |
| **"Reflect on my week" burned its 7-day window on a refusal** | The stamp ran after a skipped render, so an empty card also cost them the week |
| **The calendar's paste-a-roster box blamed the person's wording** | Crisis door 20. Its copy is a ternary and only the NON-`parse` branch routes through `getAIErrorMessage()`; with the coach off `api()` returns `''`, `JSON.parse` throws `'parse'`, and they were told to rephrase. The sweep called the function honest because its other branch is |
| **`SUBMIT-CHECKLIST.md` named an archive that does not exist** | v671 updated the banner to build 14 and left `ToTry-v670.xcarchive` in the upload table |
| **`APP-PRIVACY.md`'s v671 paragraph split a markdown table** | Four third-party rows rendered as literal text with pipes, in the document the privacy label is filled from |

## Named costs, not oversights

- **`findVerse` is deliberately NOT guarded.** Its thematic verse bank is local, so the door keeps
  working with the coach off — it was the negative control in the measurement. Only its last-resort
  sentence was corrected.
- **Three unprompted netted surfaces lose their net** in the off state (the morning sentence, the
  weekly synthesis, the weekly reflection) and are left that way: nobody typed anything just now,
  the journal's own save is already a gated door, and a card that does not render cannot carry a
  line.
- **Food search still offers its two AI cards at full prominence** with the coach off. The floor in
  `api()` tells the truth when one is tapped; hiding controls in the off state is a bigger product
  change than this commit should make, and a feature that vanishes is its own confusion.
- **`runFormCheck` and `readBarcodePhoto` never cleared their file input at all**, so re-picking the
  same photo after a genuine failure has always done nothing. Pre-existing, and that area has a
  recorded history of a well-meant fix breaking the camera/library routing, so it is named rather
  than swept.
- **AI-WRITTEN PUSH MESSAGES ALREADY ON THE SERVER KEEP BEING DELIVERED AFTER THE SWITCH GOES OFF**,
  and this is named rather than fixed. `ai_morning_messages` / `ai_evening_messages` are written to
  the `push_subscriptions` row while the coach is ON, and `send-push` picks from those stored strings
  server-side — so no NEW model call happens and the switch's promise ("nothing goes to a model") is
  literally kept, which is the same reasoning that deliberately leaves an already-generated weekly
  synthesis on screen. But a person who switches the coach off may reasonably expect the AI-written
  nudges to stop arriving, and they do not. Closing it means a new column, a migration and an
  `send-push` deploy — and this file records what happened the last time an edge-function body was
  handed to a deploy tool at the end of a session. It is a decision with a cost on both sides, so it
  is the owner's.

- **Option 2 — moving the two unprompted sends behind a tap — is still not taken**, and still the
  owner's. v672 makes the switch honest; it does not change what happens by default.

# ▶▶ STATUS AFTER THE 29 Oct 2026 AUDIT — v669

**Everything in sections 1 and 2 above was re-verified against v668 by fifteen agents, each with an
adversarial refuter on any DONE verdict.** The headline is the one this repo keeps re-learning:
**most of the list was already built.** Seven items came back DONE; two of those were then REFUTED
by their own refuter, which is exactly why they ran.

## Closed — verified, not assumed

| # | Was | Verified |
|---|---|---|
| 1.1 | gate writes to production | **DONE** — 373 writes intercepted in today's run; 0 new `feedback` rows since 26 Oct |
| 1.2 | 13YARN missing from static crisis surfaces | **DONE at v656** — all four surfaces dial AND name it, driven on both engines at three phone sizes, held by a test fault-injected six ways |
| 1.5 | `_SHRINK[lv] is not a function` | **DONE at v658** — 22 of 22 adversarial levels render, 0 crash |
| 1.8 | `d0` / `demo_f0_0` | **DONE at v576 + v659** |
| 1.9 | archive, verify, upload | **DONE except the two clicks**, which are the owner's |
| 2.4 | `prefer` has no call sites | **DONE at v660** — the comment WAS the defect; deleted and replaced with a measured refusal |
| 2.6 | `wovenDays()` never said out loud | **STALE CLAIM** — it has rendered as 52px real text since v646, *ten versions before this list was written* |

## Fixed in this pass (v669)

| # | What | Measured |
|---|---|---|
| 1.6 | the gate check **could not fail** — `left === 0` against a bundle holding 8 sites, both `\'` and `&apos;` defeating its regex | 8 sites routed through `closeOpenSheets()`; the check builds its quote class from all five escapings and calibrates on three spellings |
| 1.7 | the inline-handler family was **not closed** — 4 sites hand-escaping typed text into `on*` attributes | a vice named `porn "just once"` broke the tag open and killed the button; `savePostUrge` is a crisis door, so its gate never ran |
| 1.3 | `safetyNote()` named "their priest or imam" to **all five traditions** | FAITHS gained `guide`; re-measured live — band A 0 of 7 flinches, band C 3 of 3 with verified numbers |
| 1.4 | a **Streak tile reading 0** to everyone promised "no streak, no line" | routed through `viceIsAbstinence()`; driven across all three modes |
| 2.1 | the split save never repainted the card above it | its sibling already did, under a comment saying why |
| 2.2 | the share **image** carried no URL | both 1080x1080 canvases now draw it, from one shared constant; meta tags + manifest now gated |
| 2.3 | two of three GP rows led nowhere | one `HEALTH_FINDER` serves all three; the test asks about EVERY GP row |
| X.1 | faith level **"light" ignored by the live SOS** and the Feeling Door practice | light reads as secular, not as nothing; driven 5 traditions x 2 levels |
| X.3 | a comment claiming a call site that does not exist | corrected; the comment is now an artefact the gate compares |
| X.2 | the type scale **never scaled** | 0.9% -> **51.7%** of rendered text; layout re-measured at the 1.4 clamp |

## Still open, named rather than swept

- **THE BMI LABEL USES ADULT BANDS AND THE APP NEVER ASKS AGE.** `13-body.js:1043` renders
  `'BMI ' + bmi + ' · ' + (bmi<18.5?'Underweight':bmi<25?'Healthy':bmi<30?'Overweight':'Obese')`.
  Measured: there is no `totry_age`, `totry_dob` or birth year anywhere in the bundle, so the app
  cannot know it is talking to a fifteen-year-old — for whom those cutoffs are simply the wrong
  instrument (children are read on percentiles) — or to somebody muscular, for whom "Obese" is
  arithmetic rather than information. The line already refuses to guess a HEIGHT, under a comment
  explaining that a categorical judgement computed from an invented number "is exactly the kind of
  number a person believes". The same argument reaches age, and the fix is not obvious: a caveat in
  the footnote, an age question in Settings → About you, or dropping the categorical word and
  keeping the number. **Left to the owner on purpose** — how this app speaks about a person's body
  is a soul decision, and the one surface where a well-meant label does the most harm. (1.4.1
  adjacent; two refuters put it at medium and low, and four "not medical advice" disclaimers ship.)
- **NOTHING ASKS ABOUT PREGNANCY BEFORE A 500-CALORIE DEFICIT.** Same family, same reason for not
  patching it blind: the guard would have to be a question, and where that question is asked is a
  product decision.

- ~~**THERE IS NO AI OFF-SWITCH, AND THE APP SENDS WITHOUT BEING ASKED.**~~ — **BUILT v671, option 1,
  and the option I said I would take.** Additive: the default is ON, so it takes nothing from anybody
  who wants the coach. `aiOff()` + one Settings row ("What the coach can read" → *Let the coach read
  my data*), modelled on `metricsOff()` so the pair reads the same.
  **The census is the finding.** `api()` was ONE OF THIRTEEN doors — 9 direct
  `sb.functions.invoke('ai-proxy', …)` sites bypass it entirely and **every vision path is among
  them**, so a switch wired only into `api()` would have been half-applied on every path that sends a
  PHOTO. One `aiInvoke()` sink; the raw-invoke count is pinned at 2 in the whole bundle.
  **`hevyFetch` is deliberately NOT gated and that refusal is a test** — it routes a Hevy REST
  request through the same function with `action:'hevy'` for CORS, no model and no personal text, so
  a sweep of the function NAME would have broken the Hevy sync while looking thorough.
  **Measured, real browser, zero interaction:** one unprompted POST of 6,642 chars carrying the
  identity sentence, the why, a journal entry verbatim, the vice name and the clean-day count →
  **0 with the switch off**, and the morning card hides itself rather than showing an empty promise.
  (One, not two: `generateWeeklySynthesis` returns at `_synthDayCount < 7 || _synthActivity < 3`, so
  a NEW person's launch sends once and an established person's sends twice. Its gate is verified by
  ORDER, above its own latch, rather than by observation — the seed does not qualify to reach it.)
  The meal photo: 2 POSTs on → 0 off. Both unprompted sends refuse ABOVE their own once-per-day
  latch, so turning the coach back on works the same day. Ten fault injections, each caught by name.
  **AND v672 CORRECTED THIS ENTRY'S OWN SUBJECT — read the v672 block above before trusting
  anything here.** The switch confirmed itself with a sentence that was false (*"What you log stays
  on this phone and in your own backup"*, while `totry_journal` is in `SYNC_KEYS`), reported success
  it had not achieved on a full device, was wiped by a sign-out, and left thirteen surfaces blaming
  the connection for a choice the person made.
  **Option 2 (move both behind a tap) was NOT taken** and the reason stands: it costs the thing the
  owner likes most about the Today card, and with a lever present the send is now a choice rather
  than a condition of using the app. If the morning sentence should become a tap, that is still a
  product decision and it is still the owner's.

- **~48% of rendered text is still raw px literals**, mostly inline styles in `src/app/*.js`. Bucket
  at a time, with a reach measurement per bucket. Not a sweep.
- **Per-tradition context pools for the verse toast.** The four non-Christian banks are flat
  `{t, r}` with no context tags, so the `context` argument is accepted and discarded. Giving them
  real per-moment pools is content work across four scriptures — it belongs to somebody who can
  judge the lines.
- **The slip verse.** `loss` is a declared pool of twelve grace-first verses with no caller. The app
  speaks scripture at a win, a PR, a fast and an answered prayer and says nothing at the one moment
  grace is the whole point. That asymmetry is a DECISION, and a verse arriving unbidden on the worst
  tap of somebody's week could as easily be an interruption as a presence.
- **The purge.** 169 junk `feedback` rows and 49,097 `boot_offline` rows still sit on the live
  project. All 169 are verified gate strings — nine distinct, zero with a real `user_id` — so **no
  real person's disclosure is sitting unanswered**. Destructive, production, and the owner's call.
- **The orb's breathing halo**, hidden globally by the 16 Sep flat pass. The flat FILL is correct
  and load-bearing (a gradient to `--pu` would fail AA on the glyph); the halo is a brand decision.

## And the crash log says something the old list did not

Measured against `app_events`, not recalled. **`Can't find variable: Notification` hit 163 devices**
— the top variant arriving at `?utm_source=ig&utm_medium=social`, i.e. Instagram traffic — and was
**fixed on 18-19 Aug**, which is the date of the last such error. Two more large ones
(`reading 'field'`, 10 devices; `toLocaleString`, 3) are likewise long gone. Of the four crash
"blockers" on the list, only **1.6's `setting 'value'`** was still occurring at all (5 devices in 45
days), and its live cause was already fixed at v659.

**There ARE real people using this app.** 32 devices with 5+ events across 3+ kinds, 26 of them on
two or more separate days, across 43 event kinds including `morning_done`, `evening_done`,
`fight_won`, `two_min_done`, `release` and `letgo_named`, most recently 27 Oct. Section 0's "there
is no user feedback" is true of the `feedback` TABLE and false of `app_events`. Some of those
devices are certainly the owner's own; the behaviour is real either way.
