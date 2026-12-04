# App Privacy — the answers, derived from the code

Written 17 Aug 2026 at v462. **Re-audited 19 Aug 2026 at v512 — two rows were wrong and are corrected
below.** This is the App Store Connect "App Privacy" questionnaire, answered from what the code
**actually does**, with the evidence for each answer. Fill the form from this rather than from memory —
a wrong declaration is a compliance problem, not a paperwork one, and the honest answers here are all
defensible.

**Corrected 19 Aug 2026 — this table disagreed with the shipped `PrivacyInfo.xcprivacy`, which is the
manifest Apple cross-checks your form answers against:**
- **Contact Info → Name** was missing. `totry_name` is in `SYNC_KEYS` (`src/app/00-boot.js:790`), so
  the person's first name goes to Supabase with everything else. It is **Yes**.
- **Diagnostics → Crash Data** was listed as No. A global `window.addEventListener('error', …)` at
  `src/app/28-init.js:359` sends the message, filename and line number through `logEvent()` into the
  `app_events` table (capped at five per session, no personal data). That is **Yes**, unlinked.

Ten rows now, matching `ios/App/App/PrivacyInfo.xcprivacy` exactly. If the two ever disagree again,
the manifest is the one to trust — it ships inside the binary.

**Re-audited 10 Oct 2026 at v610, and they DID disagree again — in the direction that matters.**
The manifest declares **eleven** collected types and this table listed ten of them. The missing one is
**Photos or Videos**, and it is genuinely collected: the food camera base64s a downscaled JPEG and
sends it to the `ai-proxy` edge function, which forwards it to a third-party vision model
(`src/app/14-nourish.js:1158` builds the base64, `:1168` invokes
`sb.functions.invoke('ai-proxy', { body:{ action:'vision', image_base64:base64, … } })`). Both
`NSPhotoLibraryUsageDescription` and `NSPhotoLibraryAddUsageDescription` ship in `Info.plist`.
**Anyone filling the form from the old table would have under-declared.** The row is added below.

Two smaller corrections from the same audit:
- **`SYNC_KEYS` is 187 keys, not 178.** Six were added between v512 and v610, and three after it
  (`totry_sex_door_seen`, a flag that the one-time "About you" question was answered, `totry_salah`,
  which prayer-time calculation and Asr somebody follows, and `totry_payday`,
  how often they are paid and what they live on, which is more of the financial data already declared). None of them opens a new
  Apple category — the new keys are more of what is already declared.
- **"Contacts → No" is correct, and the reason was never written down, which made it look like an
  assumption.** It is defensible on evidence: there is **no `NSContactsUsageDescription`** in
  `Info.plist` and **no address-book API anywhere** in the bundle or the Swift. The app does hold a
  short list of other people — `totry_your_few`, which syncs — but every entry is
  `{name, note}` with the name **typed by the person** and capped at 40 characters
  (`src/app/23-evening.js:1345`), never read from the device. Say that if review asks.

Every claim below was checked against `index.html`, re-verified at v610.

---

## The short version

| Apple category | Collected? | Linked to the user? | Used for tracking? |
|---|---|---|---|
| Contact Info → Email Address | **Yes** | Yes | No |
| Contact Info → Name | **Yes** | Yes | No |
| Health & Fitness → Health | **Yes** | Yes | No |
| Health & Fitness → Fitness | **Yes** | Yes | No |
| Financial Info → Other Financial Info | **Yes** | Yes | No |
| Sensitive Info | **Yes** | Yes | No |
| User Content → Other User Content | **Yes** | Yes | No |
| User Content → Photos or Videos | **Yes** | **No** | No |
| Identifiers → User ID | **Yes** | Yes | No |
| Usage Data → Product Interaction | **Yes** | **No** | No |
| Location | **Yes** (coarse) | No | No |
| Diagnostics → Crash Data | **Yes** | **No** | No |
| Contacts, Browsing History, Search History, Purchases, Financial→Payment Info | No | — | — |

**"Used for Tracking" is No across the board.** Nothing is shared with a data broker or joined with
third-party data for advertising. That means **no ATT prompt is required**.

---

## Why each answer, with evidence

### Contact Info → Email Address — collected, linked
Account sign-in is email-based and `totry_user_email` is one of the **187 keys in `SYNC_KEYS`**, so it
is stored in the Supabase project alongside everything else. Purpose: **App Functionality**.

### Health & Fitness — collected, linked
Synced keys include workouts, body measurements, weight history, steps, sleep, nutrition and menstrual
cycle data. The app also reads and writes **Apple Health** (`NSHealthShareUsageDescription` /
`NSHealthUpdateUsageDescription`, plus the `com.apple.developer.healthkit` entitlement).
It does NOT carry background delivery — this line used to claim it did, and the shipping IPA's
entitlements carry `com.apple.developer.healthkit` alone. A doc that restates a mutable fact
about the binary is wrong the moment the binary changes, which is why this one now names the
exact key: verify with `codesign -d --entitlements - --xml <app>` against the IPA, never the
archive.
Purpose: **App Functionality**.

> Note for the HealthKit review question: HealthKit data is used only to show the person their own
> figures and to inform in-app coaching. It is not used for advertising, and it is not sold or shared
> with third parties. Be ready to say that in the review notes.

### User Content → Photos or Videos — collected, linked
**Added 10 Oct 2026. Corrected 15 Oct 2026 — "the only photo path" was never true, and this is the
THIRD time a doc that merely DESCRIBES behaviour has gone stale underneath it.** There are **six**
user-facing image paths, not one, and every one of them transmits: a form check, a meal photo, a
barcode/package photo when the scanner cannot read the code, a workout screenshot, a smart-scale
screenshot, and a recipe screenshot (the last added in this release). Counted, not recalled — the
shipped bundle carries 8 `image_base64` call sites, of which 6 are reachable by a person choosing an
action. The ANSWER is unchanged (Yes / collected / linked, because the question asks whether photos
leave the device, not how many doors do it), but the reasoning under it was wrong, and
`privacy.html` + `showPrivacyPolicy()` both enumerate the set EXHAUSTIVELY — so a new path is a
copy change in three files or the promise becomes false. `downscaleImage`
re-encodes the picture at 1280px / quality 0.8 (`src/app/14-nourish.js:1125`), the data URL is split to
base64 (`:1158`), and that base64 goes to the `ai-proxy` edge function with `action:'vision'`, which
forwards it to a third-party vision model for a meal estimate. The photo is not stored in Supabase —
only the resulting food entry is — but it **leaves the device**, which is what the question asks.
`NSPhotoLibraryUsageDescription` and `NSPhotoLibraryAddUsageDescription` are both in `Info.plist`, and
`NSCameraUsageDescription` covers the live capture and the barcode scanner.
Purpose: **App Functionality**.

### Financial Info → Payment Info — NOT collected, and the one thing that looks like it isn't
Worth recording because a text search suggests otherwise: grepping for `stripe` matches
`src/app/14-nourish.js:2211`, which is **UI copy about a barcode's stripes**. There is no card field,
no payment SDK and no checkout anywhere in the app. The claim below is correct.

### Financial Info → Other Financial Info — collected, linked
Debts, logged payments, spending, budgets, subscriptions, assets and giving all sync. **Payment Info is
NOT collected** — there is no card handling anywhere in the app. Purpose: **App Functionality**.

### Sensitive Info — collected, linked
This one is easy to under-declare and must not be. Apple's "Sensitive Info" explicitly includes
**religious belief**, and `totry_faith_tradition` syncs. So do `totry_confessions`, `totry_journal` and
`totry_sex`. Purpose: **App Functionality**.

**And once the coach is on, religious belief reaches the AI providers too (named v675).** `brotherSys()`
appends `faithVoiceNote()` ("the person follows <tradition>", plus a note when they set faith lighter)
to every prompt, and `lifeStateBrief()` carries a live fast season and the person's giving (amounts left
out under quiet). Neither privacy copy nor the permission sheet named any of it until v675; all three
do now, and `aiConsentVersion()` went `v1` → `v2` by the rule written beside it (a category the sheet
did not name), so everybody who said yes to the v1 sheet is asked once more. This changes no answer
here: Sensitive Info was already declared, and the question is whether it leaves the device.

### User Content → Other User Content — collected, linked
Journal entries, prayers, letters to a future self, and `totry_coach_history` (conversations with the
in-app coach) all sync.

**Progress photos do NOT leave the device** — `totry_progress_photos` is deliberately *not* in
`SYNC_KEYS`. This is worth saying plainly in the privacy policy too, because it is better than what
most apps in this category do.

⛔ **"Do not tick Photos" used to be the next sentence, and it contradicted this file's own table 71
lines above it** (`User Content → Photos or Videos | **Yes**`). Both halves were written honestly and
about different things: progress photos stay on the device, and the FOOD CAMERA transmits. **Photos
or Videos IS declared** in `PrivacyInfo.xcprivacy` and must be ticked — as NOT linked, because the
image is neither stored nor tied to the account. A sheet that argues with itself gets answered from
whichever half you read last.

### Identifiers → User ID — collected, linked
The Supabase auth user id. There is no advertising identifier anywhere in the app.

### Usage Data → Product Interaction — collected, **not** linked
Two destinations:
- an `app_events` table in the app's own Supabase project, keyed by `_anonId()` — a random UUID
  generated on device (`crypto.randomUUID()`), deliberately **not** the account id;
- **GoatCounter** (`totry.goatcounter.com`), a third-party analytics service — a third party receiving
  data, which the privacy policy must name.

Both are gated by `metricsOff()`. **Analytics is ON by default**; the opt-out is a reachable button in
Settings (`#metrics-toggle-btn` → `toggleMetrics()`), and its label is refreshed on Settings render so
it tells the truth about the current state.

**A third count, not gated by that switch (named v675).** `ai-proxy` counts coach requests per day so
nobody can drain the free chain: by account through `check_ai_quota` (keyed by the user id; this
predates v675 and was undisclosed), and, once the guest meter is deployed, per connection for somebody
without an account through `check_guest_quota` — 32 hex chars of SHA-256(address | UTC day | salt),
never the address, with rows older than yesterday deleted on each guest call. Nothing typed is
attached to either. Only switching the coach off stops it. Both privacy copies now list it as the
third thing that counts usage, and the analytics toast no longer says "You won't be counted at all".
Two honest limits, left to the owner: the bucket is pseudonymous rather than anonymous (whoever holds
the salt can enumerate IPv4 against it), and the two-day deletion used to run only when a guest call arrived — since 2 Dec 2026 an hourly
job (`totry-guest-usage-cleanup`, measured live) drops every row before today, so nothing outlives ~25 hours.
Whether the per-account count changes the Usage Data answer (it is keyed to the account, for
App Functionality) is decision **C2** in `ASC-SUBMIT-PACK.md`, which recommends Linked = Yes — the
per-account count predates v675, so the guest meter does not change that answer.

> **Worth a decision before launch:** on-by-default analytics with a named third party is fine for the
> App Store, but for a GDPR-region user the safer posture is opt-in, or at minimum a first-run mention.
> The mechanism to flip it is one line — `metricsOff()` reads `totry_no_metrics==='1'`; inverting the
> default means treating absent-or-'0' as off until they choose. Your call, but make it deliberately.

### Location — collected coarse, not linked
Used **only** for prayer times. `NSLocationWhenInUseUsageDescription` says exactly that, the coordinate
is rounded to ~1km by `geoCoarse()` **before** it leaves the device, and it goes to `api.aladhan.com`.
Declare as **Coarse Location**, purpose App Functionality, not linked.

---

## Third parties that receive data (name these in the privacy policy)

| Service | What reaches it |
|---|---|
| **Supabase** (own project) | everything in `SYNC_KEYS` — the account's whole record |
| **AI providers** via the `ai-proxy` edge function. Read from `supabase/functions/ai-proxy/index.ts`, not from memory — this list said "Gemini → Groq → OpenRouter → Anthropic" and was short three. TEXT (`DEFAULT_ORDER`): Gemini → Groq → OpenRouter → Mistral → Cloudflare → Anthropic. VISION (`visionChain`): Gemini → OpenRouter → Mistral → Cloudflare. **NVIDIA left the vision chain on 19 Nov 2026** — its API Trial terms forbid production use and personal or health data, and a photo here can be a form check of the person's body — so it is named in neither policy in source any more (build 16's binary still names it in its in-app policy and permission sheet, which over-discloses one provider — the safe direction); naming a recipient the app no longer contacts is the same untruth as hiding one it does. That takes effect for real people only when `ai-proxy` is deployed. `npm test` now reads both lists out of the function and holds every policy copy and the permission sheet to them, both directions. This row is not in that check, and it once sat three providers short while `privacy.html` was right — re-read the function before filling anything from it | the person's messages plus `lifeStateBrief()`, which summarises health, fitness, money and faith context |
| **GoatCounter** | page/event pings, pseudonymous |
| **api.aladhan.com** | coarse (~1km) location, for prayer times |
| **api.esv.org**, api.alquran.cloud, bible-api.com, vedicscriptures.github.io | scripture requests |
| **Strava**, **Hevy** | account-linked fitness sync (user-initiated) |
| OpenFoodFacts, FatSecret, wger, ExerciseDB | food/exercise lookups |

**v673: NOTHING GOES TO A MODEL UNTIL THE PERSON SAYS YES, AND THE ANSWERS STILL DO NOT CHANGE.**
Apple 5.1.2(i) asks for explicit permission before personal data goes to a third-party AI; v671
shipped the switch on by default. Since v673 the coach is OFF until a permission sheet is accepted
(`aiConsent()`: never asked / no / yes). The answers below are unchanged: the label asks whether data
leaves the device, and for anybody who turns the coach on it does.

**The history, kept as the record:** the AI send could be declined since v671. `aiOff()`
(Settings → Your data → *Let the coach read my data*) was ON by default and refused at every one of
the thirteen outbound doors, so with it off nothing reaches a model at all — including the two
unprompted launch POSTs. Every "collected / linked" answer above STAYS: the question is whether the
data leaves the device, and for anybody who keeps the coach it does. An opt-out never converts a
Yes into a No. What it changes is 5.1.1(ii)'s question about choice, which this app could not
previously answer: the analytics row already said "the opt-out is a reachable button", and until
v671 the AI row had no equivalent sentence.

**v672 corrected the switch itself.** Its confirmation toast said "What you log stays on this phone and in your own backup", which is FALSE for a signed-in person: `totry_journal`, `totry_v`, `totry_identity` and `totry_why` are all in `SYNC_KEYS`, so every journal entry is upserted to Supabase exactly as before. The switch governs what a MODEL is shown and has never governed cloud sync, which is the Supabase row above. On a full device the write threw, the catch swallowed it, and the row still rendered OFF while `aiOff()` read false — measured, so the toggle reads the write back now. Neither changes an answer on this page; both changed what the person was told.

**v676: IN THE iPHONE APP, WITH APPLE INTELLIGENCE ON, SOME ANSWERS ARE WRITTEN ON THE PHONE ITSELF —
AND NO ANSWER ON THIS PAGE CHANGES.** Twelve text surfaces (the coach chat, the PT, the SOS coach, the
companion, the Feeling Door, the weekly check-in reply, the three explain cards, the weekly reflection, and
the morning sentence and weekly read; nine until v678, which added the PT and the last two) ask
Apple's on-device model first (FoundationModels, through `ios/App/App/OnDeviceAIPlugin.swift`). The morning
sentence and the weekly read are written there with nobody tapping. It runs
for a person who was never asked, because nothing goes to a third party for it: Apple's built-in model
is not a recipient, so the AI-provider row above is unchanged and `aiConsentVersion()` stays `v2` by its
own rule (a bump is for a new recipient, or a category the sheet does not name). With the switch off it
does not run either. The coach and PT conversations it has are saved in `totry_coach_history` and `totry_pt_history` like every other
turn — already declared under User Content → Other User Content, collected and linked — and the turns
it writes while nobody has said yes are tagged so `api()` never sends them to a provider, even after a
later yes (one residual: a copy of the
app older than v676 on another device ignores the tag until it updates — consent is per device and the
history syncs, so a yes given on that older copy is enough, and it replays the tagged turns both in its
next coach call and in its memory summary. Both policy copies a person reads now say so in the sentence
itself, scoped to "any device running the current version of the app", rather than promising it
unconditionally; the live PWA should be on v676 before build 18 is released, so that build 17 is the only
older copy left). **A turn the phone writes AFTER a yes is not tagged** (`onDeviceNoteText()`'s comment
says why), so the next provider call carries it as context and `maybeUpdateCoachMemory()` can summarise
it — driven at v676 fix2 through the real `sendCoach`: a yes, a turn the phone answered, then a turn too
long for it, and both the cloud body and the memory summary carried the phone's turn, where the same
drive with no yes carried it in neither. Every copy a person reads said "nothing goes to an AI provider"
for the phone's answers with no condition; each now says it UNTIL the yes, and says that after one the
conversation, what the phone answered included, can go to a provider as context. The label is
unchanged by it: that is the coach conversation reaching the AI-provider row above, which a yes
already covers. Every reply the phone writes carries a line under it saying so — "Written on your phone
by Apple's on-device model", plus "nothing was sent to an AI provider" where no yes existed — because the
sheet that told a never-asked person a model would answer never opens on such a phone. Photos, web lookups,
meal numbers and plans, prayers, and every surface that finds or quotes scripture stay on the provider path and
still wait for the yes; the two unprompted writes go to a provider only after a yes, and then only when the phone
could not write them. In the iPhone app nothing is sent to a provider for reminder wording any more (v678): those
reminders are fixed lines, and what came back was never read there. The label asks what leaves the device; this only reduces it, so every answer above
stands. The copy says "until you say yes, nothing goes to an AI provider" for the phone's answers —
never the promise without its condition, and never "nothing is sent", because the conversation still
syncs.

The full outbound host list is maintained in `sw.js` (`apiHosts`) — that array is the most reliable
inventory of where the app talks to, and is a good thing to re-read before each submission.

---

## Still yours to do in App Store Connect

1. **Age rating.** Consider it carefully: the app addresses addiction, self-harm/crisis, and sexual
   content as a vice category. It is not 4+.
2. **Review notes.** Say what HealthKit is used for (above), and that the crisis features hand off to
   real helplines rather than attempting treatment.
3. **Account deletion** — required for any app with accounts. `public.delete_own_account()` exists
   (security definer, authenticated only) and the app calls it; confirm the path end to end on device.
4. **Privacy policy URL** must name GoatCounter, the AI providers, and Supabase.
