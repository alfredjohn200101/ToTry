# App Store Connect — submission pack

> ## ▶ THE SUBMISSION IS BUILD 19 (v679), AFTER ITS PHONE CHECK. PASTE "Notes — BUILD 19 (v679)". Upload neither 17 nor 18.
> Nothing is uploaded before build 19 has had its check on the phone. Everything below this line was written for
> builds 17 and 18 and is kept as their record.

> ## ▶ 4 Dec 2026 — (superseded) THE SUBMISSION IS BUILD 18 (v676), ONCE ITS PHONE CHECK IS STAMPED.
> Paste "Notes — BUILD 18 (v676)". The BUILD 17 banner and note below are kept as the record of that build;
> paste the 17 note only if build 17 itself is ever the one submitted.

> ## ▶ 2 Dec 2026 — UPLOAD BUILD 17 (v675). BUILDS 15 AND 16 ARE RETIRED.
>
> **Review note: paste "Notes — BUILD 17 (v675)"**, not the BUILD 18 one under it. The build 18 note
> describes the coach on the phone itself (v676), which build 17 does not have.
>
> **The IPA:** `~/Library/Developer/Xcode/ToTry-current-build/ToTry-v675-build17.ipa` (sha256
> `0ea78119e861…`; the same file is beside its archive in `Archives/2026-12-02/`). Verified out of
> the IPA itself, never the archive: `Apple Distribution: Alfred John (L4BD53PLVF)`,
> `get-task-allow = false`, 1.0 (17), arm64 only, `PrivacyInfo.xcprivacy` with 12 collected types,
> the corrected Health usage string, and a web bundle byte-identical (`ed4d6aa8f7ce`) to `www/`, the
> repo and the live site. Organizer holds exactly one ToTry archive.
>
> **Why not 16:** in the letting-go breath, somebody who rated their distress no better and tapped
> "Let someone in" got the helpline sheet and then, 220ms later, the Release tore it down and logged
> a release (live since v527). Fixed in v675 and DRIVEN on the live site on 2 Dec: the sheet is still
> up 1.5s later, no release is logged, all six numbers reachable on a 375x812 screen.
>
> **The gate against `ed4d6aa8f7ce`:** npm test 6561/0 · test:edge green · engines · preflight ready ·
> personas 566/0 · craft clean (0 under 13px, 0 wrapping caps, 0 neighbours, 3 greys) · orb within
> its ratchet · crisis: a helpline dialable at all 58 doors and 53 of 53 ordinary sentences left
> alone · **panels: 2 findings, both one PRE-EXISTING defect, not a v675 regression** — the Fight's
> "past your old best of N" measures a past run in elapsed milliseconds, so a run crossing the
> daylight-saving start (4 Oct 2026) reads one day short in Melbourne (20, not 21). Reproduced in
> two time zones; the code dates from 24 Aug. Not a crisis path and not a rejection risk, so it does
> not hold the build; fixed in v676. The test will read red until 22 Dec on any machine in a DST
> zone, which is the date artefact, not drift.
>
> **The server is already what build 17 describes:** `ai-proxy` v51 (deployed 2 Dec from the repo's
> bytes, downloaded back, `cmp`-identical, `verify_jwt` still off) — the guest meter is live with its
> table, its hourly cleanup and service-role-only grants; NVIDIA is in no chain; web search no longer
> asks the removed `gemini-2.5-flash`. **Since then `ai-proxy` v52** (2 Dec, evening, byte-verified the
> same way): the sign-in token's signature is checked, so a forged token is metered as a guest, and the
> retired `gemini-2.5-flash` left the text and vision lists too. No provider was added or removed, so
> the permission sheet and the review note below stay true. **Gemini still answers HTTP 402** (prepaid credit depleted):
> the coach runs on Groq, Mistral and Cloudflare until the top-up, which is BUILD-NEXT's first click.
>
> What changed in this file for build 17: this banner, the review note (NVIDIA out; one sentence on
> where account creation and deletion live; 3901/4000), and the NVIDIA explanation under it.
> The consent version moved to `v2` because the permission sheet now names the faith tradition,
> fasting and giving; that is behaviour, not a field in App Store Connect.

<details><summary>Build 16 and 15 banners (history)</summary>

> ## ⛔ 23 Nov 2026 — DO NOT UPLOAD BUILD 16 EITHER. BUILD 17 WILL CARRY THE FIX.
>
> A broken crisis path, reproduced deterministically (and live since v527, so build 16 has it): in the
> letting-go breath, somebody who rates their distress as no better and taps "Let someone in" gets the
> helpline sheet — and 220ms later the let-go Release tears it down, says they "let it pass instead
> of feeding it", and logs a release. The fix is in v675 (with a new door in `npm run crisis` that
> drives it in a browser), and build 17 is cut from it after the App Store reviewer pass. Everything
> below this banner still describes build 16 until it is re-derived for build 17.

> ## ▶ 19 Nov 2026 — SUBMIT BUILD 16 (v673). BUILD 15 IS RETIRED.
>
> Build 15 sent the person's why, identity sentence and journal text to a model on first open with
> no permission step, which Apple 5.1.2(i) forbids. **Build 16 asks first.** Verified out of the IPA
> (`~/Library/Developer/Xcode/Archives/2026-11-19/ToTry-v673-build16.ipa`, also in
> `~/Library/Developer/Xcode/ToTry-current-build/`): Apple Distribution, L4BD53PLVF,
> `get-task-allow = false`, 1.0 (16), arm64 only, `PrivacyInfo.xcprivacy` with 12 collected types, the
> corrected Health usage string, and a web bundle byte-identical (`54f26ddcb8a3`) to the one the whole
> gate ran green against. Organizer holds exactly one ToTry archive; build 15 is in
> `ToTry-superseded-archives/`. **Before you submit, read the provider items P1–P3 in
> `BUILD-NEXT.md`** — they are account settings, not the binary. The sections below were re-derived
> for build 16 where they changed (the review note, §3 availability, §7, §8); the rest is unchanged.

</details>

**Derived from the code and the shipped binary. Re-measured 1 Nov 2026 at v672 / build 15, not
from the other submission docs.**
Where this file disagrees with `APP-STORE-LISTING.md`, `APP-REVIEW-NOTES.md`, `APP-STORE-SUBMISSION.md`
or `SUBMIT-CHECKLIST.md`, this file is the one that was re-measured — but every mutable fact below
names its source of truth so you can re-check it rather than trust it.

**Do not open `APP-STORE-SUBMISSION.md`, `NEXT.md` or `SUBMIT-CHECKLIST.md` §§2 and 4 while filling
the form — all three carried instructions that would have failed the submission, struck 31 Oct:**
`APP-STORE-SUBMISSION.md:30` is an imperative to declare Health data as **not collected**, which
contradicts the bundled manifest; `SUBMIT-CHECKLIST.md` §4 was a paste-ready App Review note
asserting Health data is *"never uploaded or sent to any third party"* (false against the binary's
own usage string, `SYNC_KEYS` and `lifeStateBrief()`) and told you to hand App Review an address
already in `DEV_EMAILS`, which unlocks the **shared-library moderation queue**; and §2's
privacy-label table is missing **Photos or Videos**, so filling App Privacy from it under-declares.
All four survived because `npm run preflight` gates `APP-PRIVACY.md` and `APP-STORE-LISTING.md`
against the manifest and never opens those two files. (`NEXT.md` §0 also still says build 4 / v512;
`APP-STORE-SUBMISSION.md` predicts age tiers Apple deleted.) The App Review note exists in three disagreeing copies and the build number in three — one
source per field is the whole point of this pack.

---

## 0 · BLOCKERS — ALL THREE CLEARED, 27 Oct 2026

They were real. All three are fixed and verified; nothing here is left for you.

### B1 · `03-fight.png` showed the word PORN — **FIXED, re-captured**

**Corrected from the original finding, which overstated it.** I viewed the file: `PORN` was the lead
vice card's *small uppercase eyebrow label*, about a quarter down the screen — not "at large size in
the upper third", and not the most legible word (that is `161`). The risk is still real: guideline
2.3.8 requires screenshots to meet a 4+ rating regardless of the app's own rating, and a plain
English word for pornography in a browsable Store image is a known metadata-rejection trigger.

Fixed at the source: the demo seed's lead vice is no longer the porn vice
(`scripts/seed-person.mjs`). **It reads `The pull` as of v664** — this file said `The old habit` for
five versions after it had been renamed, which is harmless here (both are 4+ safe) and is exactly the
shape that is not harmless elsewhere: a doc restating a mutable fact. Checked in the file on 29 Oct,
not recalled. It is DEMO DATA, not product copy — the app still ships the porn vice
type, the description still speaks honestly, and nothing about what the app is for changed.
Re-captured from the real Capacitor build on a booted iPhone 17 Pro Max and viewed: the card now
reads `THE PULL`, with Day 161, "9 days clean · came back 6 times" and the red urge button
unchanged.

**The original fix advice was checked before it was followed, and that mattered twice.** First I
counted 24 `'Porn'` occurrences across `panels.js`, `personas.js` and `core.test.js` and concluded
the rename would break the gate — wrong: those are each file's OWN inline fixtures, and a count of a
string is not a dependency. `core.test.js` is the only test that reads this file, and only for its
`totry_trackers` day-key assertion. Verified by running the gate, not by reading it: `npm test`
4660/0, `npm run craft` 0/0/0, `npm run orb` within ratchet.

**And a trap worth keeping: `scripts/seed-person.mjs` is one big TEMPLATE LITERAL** returned by
`seedSource()`. A backtick inside a comment there terminates it and the rest of the file parses as
code. My first comment quoted a filename in backticks and broke the seed with "Unexpected number" —
then the warning I wrote about it contained backticks too and broke it a second time. **`npm test`
cannot catch this**: `core.test.js` reads the file as TEXT for regex assertions and never imports
it, so a syntax error there passes the gate. Parse-check by importing it and by `new Function()`-ing
what it returns.

### B2 · Six archives in Organizer, one of which would have uploaded — **FIXED, moved**

Confirmed by reading each archive's own `Info.plist`. Six carried bundle id `app.totry`, and **build
1 (v312, 6 August, Apple-Distribution-signed) had never been uploaded, so Organizer would have let it
through** — a bundle predating every crisis register, the day-key fix and the current chrome.
Builds 4/5/6/8 would have been refused as duplicates, which is noisy but harmless; build 1 was the
live hazard.

All five older archives moved to `~/Library/Developer/Xcode/ToTry-superseded/` (moved, never
deleted). Organizer shows **exactly one** `app.totry` archive. As of 29 Oct that is
`ToTry-v669.xcarchive`, **build 12** — v661/build 10 was never uploaded and has been superseded.

`preflight` could not have caught this and is not at fault: it only compares archives stamped at the
*current* build number, so builds 1/4/5/6/8 are invisible to it by construction. I had previously
told the owner "only one archive is in Organizer" — that was true of today's dated folder and false
of Organizer, which lists every date. The finding was right and I was wrong.

### B3 · All five screenshots carried an alpha channel — **FIXED, flattened losslessly**

`sips` will not drop alpha here, and PIL and ffmpeg are both absent, so this was done with a small
zlib PNG re-encoder that **verifies its own output**: it re-decodes the file it just wrote and
compares every RGB byte. Result for all five: `colourType=2`, dimensions unchanged at 1320x2868,
`minAlpha=255` (so the flatten was lossless by construction) and **`rgbDiff=0`**. Confirmed
independently by `sips`: `hasAlpha: no`, `space: RGB`.

Severity note, honestly: this one was a *maybe*. Apple's hard alpha rejection is on the **1024
marketing icon**, and that was measured clean (`AppIcon-512@2x.png`, 1024x1024, `hasAlpha: no`).
ASC often accepts RGBA screenshots. It was fixed because `03-fight.png` was being re-captured
anyway, so all five were flattened in the same pass.

---

## 1 · Upload the build — your click

```
Xcode → Window → Organizer → Archives → select the ONLY ToTry row →  Distribute App
   → App Store Connect → Upload → Automatically manage signing → Upload
```

**There is exactly one ToTry row in Organizer, by design** — superseded pairs are moved to
`~/Library/Developer/Xcode/ToTry-superseded/`, never deleted, because Organizer shows a name and a
date and never which bundle is inside. ~~the 2026-10-27 row~~ — that date was already wrong when it
was written and is struck rather than corrected, because **this file must not name the date at all**:
`npm run preflight` reads the archives itself and says whether the one stamped at the current build
carries the current bundle. Take the build number and the date from preflight, never from here.

- You will **not** be asked about export compliance — `ITSAppUsesNonExemptEncryption = false` is in
  the shipped `Info.plist` (re-read 29 Oct from inside the signed IPA, `ToTry-v669-build12.ipa`,
  which is the artefact that uploads — the archive is Development-signed by design).
- You will **not** be asked for an ATT declaration — no `NSUserTrackingUsageDescription`.
- Upload-validation risks checked and clear: app icon is 1024×1024 RGB with **no alpha**
  (`colourType=2`); the built plist carries `arm64` (not the Capacitor-default `armv7`);
  `NSPrivacyAccessedAPITypes` declares UserDefaults/DiskSpace/FileTimestamp with valid reason codes;
  both bundled frameworks carry their own privacy manifests.

Processing takes 10–60 min before the build appears under Version Information.

---

## 2 · App Information

### App Name — 25/30

```
To Try: Whole-Life Growth
```

> Overrides `APP-STORE-SUBMISSION.md:27`, which tells you to create the record as "To Try" (6).
> Pick now — the App Name is the hardest field to change later.
> *Note: the home-screen name is `ToTry`, no space — read from the shipped binary
> (`CFBundleDisplayName = ToTry`). Three docs say "To Try"; they are wrong. It does not affect this field.*

### Subtitle — 24/30

```
Body, mind, money & soul
```

### Bundle ID

```
app.totry
```

### SKU — required, never shown publicly, free-form

```
TOTRY-IOS-001
```

### Primary Language

```
English (Australia)
```

> Not in any doc — derived. The copy says "counsellor"; `CRISIS_LINES` carries Lifeline 13 11 14,
> Beyond Blue, 13YARN and healthdirect.

### Primary Category / Secondary Category

```
Primary:    Health & Fitness
Secondary:  Lifestyle
```

> Not in any doc — recommended. Basis: `com.apple.developer.healthkit = true` in the shipping
> entitlements with both Health usage strings present; and by code mass, nutrition + recovery +
> training ≈ 25,800 lines against ≈ 6,100 faith and ≈ 2,100 money.

### Content Rights — answer **Yes**

> "Contains, shows, or accesses third-party content" — and you have the rights.
> Licensed/public-domain scripture via API (ESV, Qur'an, Bhagavad Gita, Dhammapada) plus Open Food
> Facts and USDA nutrition data. Crossway's prescribed ESV notice is rendered in Settings → About
> (`src/shell-head.html:7541`, held by an assertion at `test/core.test.js:4655`).

### Age Rating — the four answers that decide your band

Everything else is **None / No**. These four are judgement calls and **they are yours, not mine**:

| Question | Recommended | Why, and what it costs |
|---|---|---|
| **Alcohol, Tobacco, or Drug Use or References** | **Infrequent/Mild** | References are frequent but entirely anti-use — 3 of 12 onboarding vice chips are substances, with quit playbooks. Nothing is depicted or glamorised. Since v670 the app also names **benzodiazepines, sleeping tablets, opioids, methadone and naloxone** in rendered withdrawal-safety copy; that is still *reference, and anti-use*, so the answer does not move, but know it is there if a reviewer asks. **Frequent on this one alone = 18+.** Infrequent is the standard answer for sobriety and quit-smoking apps. |
| **Sexual Content or Nudity** | **Infrequent/Mild** | References only. "Lust / porn" as a vice chip, a scripture chip, one textarea placeholder. The only anatomical stem in the bundle (`masturbat`, 2 occurrences) sits inside keyword arrays tested against what a person types and **never renders**. Frequent = 18+. |
| **Mature or Suggestive Themes** | **Infrequent/Mild** | Addiction recovery and suicide *disclosure* handled supportively, no method ever named. Frequent = 16+. |
| **Medical or Treatment Information** | **your call — see below** | Infrequent → 13+. Frequent/Intense → 16+. |
| **Health or Wellness Topics** (calorie tracking, dieting, exercise recommendations) | **Yes** | This is Apple's *milder, separate* question and it only reaches 9+. BMI labels, Mifflin-St Jeor targets and cycle tracking belong **here**, not under Medical. |
| **Gambling** / **Simulated Gambling** / **Contests** | **No, No, No** | Gambling is the only descriptor Apple maps to 18+ at *any* frequency, and the app has a gambling *vice type* — answer it deliberately. Checked: no wagering mechanic, no dice/wheel/slot/card-deal code. "Poker sessions" is a money ledger (buy-in, cash-out, lifetime net). The raffle is disabled (`RAFFLE_ACTIVE = false`). |
| **User-Generated Content** | **Yes** | Costs you nothing — UGC as a capability is listed at 4+. Pre-moderated, opt-in, no profiles. |
| **Messaging or chat between users** / **Social media feed** | **No** | No author column is even selected (`src/app/01-sync.js:290`); no profiles, likes, comments, shares or votes. Worth answering carefully: social media is 13+ generally and **16+ in Australia specifically**. |
| **Unrestricted Web Access** | **No** | No in-app browser, no iframes, no `allowNavigation`, no WKUIDelegate override. All ten `window.open` calls are `_blank` to fixed hosts, which hands off to the system browser where the user's own Screen Time applies. |
| **Advertising** | **No** | Zero ad SDKs; `NSPrivacyTracking false`, empty `NSPrivacyTrackingDomains`. |

**The Medical question — the one real decision.** The honest measured answer is
**Frequent/Intense**, which gives **16+**:

- `openRecoveryTimeline` (`src/app/09-fight-deep.js`, `RECOVERY_TIMELINES`) renders **41 clinical
  milestones across 8 vice types** — re-counted 2 Nov 2026; this said *31 across 6* and was written
  before v670. Includes outcome claims: "Your risk of heart disease has dropped to roughly half that
  of a smoker", "Liver fat can drop significantly".
- A rendered **alcohol-withdrawal warning** naming seizures and telling the person to see a GP.
- **And since v670, two prescription-drug classes with the same clinical register, which is the
  strongest evidence on this list and was missing from it.** `sedative` opens *"if you have been
  taking these every day, do NOT stop suddenly. Benzodiazepines and sleeping tablets are, with
  alcohol…"*; `opioid` names **medication-assisted treatment**, **naloxone**, and post-abstinence
  **tolerance loss** — said twice, because day 30 is when somebody feels recovered. That is
  withdrawal-management guidance, not wellness copy, and it is rendered to the person.
- `_researchRecoveryTimeline` asks a model, **with web search**, under the prompt
  "You are a recovery scientist… as evidence-based as possible", and renders AI-generated
  day-by-day bodily recovery claims for *any* struggle a person names.
- An eating-disorder screen routing to the Butterfly Foundation; clinical mechanism copy delivered
  as intervention (CBT restructuring, ACT defusion, urge surfing, 5-4-3-2-1 grounding).

This sits on Nourish, Body, Fight, the moment door and the cycle surface, so it is *frequent*, and
the scale reads "Frequent **or** Intense".

> **Do not pre-commit a tier.** Answer each question and take what ASC computes. 16+ is the honest
> result on this evidence; if it computes 13+ that is Apple weighting the medical question
> differently and 13+ is defensible. Apple now lets you manually **raise** a computed rating — cheap
> insurance if you would rather not argue frequency. Never set it lower than the answers produce.
> Four "not medical advice" disclaimers are in the app and should stay, but a disclaimer does not
> lower the frequency.

---

## 3 · Pricing and Availability

```
Price:        Free (Tier 0)
Availability: Australia, United States, Canada, United Kingdom   (recommended for 1.0)
```

**Why four countries and not "all territories" (changed 19 Nov 2026).** The crisis numbers verified
in the app cover Australia (Lifeline, Beyond Blue, Suicide Call Back, 13YARN, 000), the USA and
Canada (988, 911) and the UK (Samaritans 116 123, 999, NHS 111) — `CRISIS_LINES` and `MEDICAL_LINES`
in `src/app/03-person.js`. Everywhere else a person in crisis is shown numbers they cannot dial
above one web link, and the app's own card says *"The numbers above are Australian."* Add a country
when its number has been checked against the provider. This is the owner's choice in App Store
Connect; nothing in the binary depends on it.
**EU trader status** (Digital Services Act) is asked at submission. With no EU territory selected it
does not publish anything; decide it before adding one — a trader's address, phone and email appear
on EU product pages.

**Submit for Review stays disabled until this section is set** — it is easy to miss.

**Version Release — choose "Manually release this version".** It is on the version page, under
the build, and this pack never mentioned it until 18 Nov 2026. With it set, an approval does not
put the app on the store: you press Release when you choose to. That is what makes it safe to
submit the build you have TODAY and let a newer build follow — Apple's queue is the long wait and
a first submission is where the surprises are, so it should not sit behind anything else.
You do **not** need the Paid Apps agreement or banking/tax forms: confirmed from the code, there is
no StoreKit, no `SKProduct`, no IAP anywhere in `ios/App/App/*.swift` or `src/app/*.js`, and
`package.json` carries only `@capacitor/*`, `@supabase/supabase-js` and `capacitor-health`.

The "Buy me a coffee" donation card is correctly hidden in the App Store build — it defaults to
`display:none` and is only revealed on web (`src/app/27-settings.js:60`), so it fails closed and
3.1.1 cannot be triggered.

---

## 4 · App Privacy

**Used for Tracking (overall): NO.** No ad network, no data broker, no cross-app joining. The only
third-party analytics script is excluded from the native build.

Mirror the shipping manifest (`ios/App/App/PrivacyInfo.xcprivacy`, confirmed present in the IPA).
Read from it directly:

| Data type | Collected | Linked | Tracking | Purpose |
|---|---|---|---|---|
| Contact Info → **Email Address** | Yes | **Yes** | No | App Functionality |
| Identifiers → **User ID** | Yes | **Yes** | No | App Functionality |
| Health & Fitness → **Health** | Yes | **Yes** | No | App Functionality |
| Health & Fitness → **Fitness** | Yes | **Yes** | No | App Functionality |
| Sensitive Info | Yes | **Yes** | No | App Functionality |
| User Content → **Other User Content** | Yes | **Yes** | No | App Functionality |
| Financial Info → **Other Financial Info** | Yes | **Yes** | No | App Functionality |
| Contact Info → **Name** | Yes | **Yes** | No | App Functionality |
| Location → **Coarse Location** | Yes | **see decision C1** | No | App Functionality |
| User Content → **Photos or Videos** | Yes | **No** | No | App Functionality |
| Usage Data → **Product Interaction** | Yes | **see decision C2** | No | Analytics (+ App Functionality if linked) |
| Diagnostics → **Crash Data** | Yes | **No** | No | App Functionality |

**Health & Fitness is TWO boxes in ASC — tick Health *and* Fitness.** The manifest collapses them
into one key (`NSPrivacyCollectedDataTypeHealthAndFitness`), which is not one of Apple's documented
values — see U1 under §9.

Answer **No** to everything not listed: Phone Number, Physical Address, Other Contact Info, Payment
Info, Credit Info, Precise Location, Contacts, Audio Data, Emails or Texts, Gameplay Content,
Browsing History, Advertising Data, Performance Data, Other Diagnostic Data, Other Data Types.

Evidence for the ones a reviewer might push on (membership bracket-matched out of the single
`const SYNC_KEYS = [` declaration at `src/app/00-boot.js:1227` — anchor asserted unique, 184 keys,
184 unique, comments stripped):

- `totry_progress_photos` is **OUT** of SYNC_KEYS → the published promise "progress photos are not
  uploaded or synced" is **true**, which is why Photos is *not linked*.
- `totry_geo` is **OUT**, and `geoCoarse()` rounds to 2dp on read → **Precise Location: No** is sound.
- `totry_anon` is **OUT** and live `app_events` has no `user_id` column → Crash Data genuinely unlinked.
- `totry_cycle` is **OUT** (synced only if the person opts into backup) → cycle data stays local.

### Three answers no document decides. They are yours.

**C1 — Coarse Location: linked or not?** The manifest says **not linked** and that is true of the
coordinate path. It is **false of the city path**: `totry_city` **IS** in SYNC_KEYS
(`00-boot.js:1296`), is typed by the person (`15-giving.js:126`, placeholder "e.g. Melbourne"), and
is the sole input to the prayer/fasting-times URL. SYNC_KEYS membership means it is upserted into
`public.user_data` against `user_id`. **Recommendation: answer Linked = Yes.** Over-declaring is
free and reversible; under-declaring is the mismatch a reviewer flags.

**C2 — Product Interaction: linked?** The manifest says not linked, Analytics only. The
`app_events` half really is unlinked. But `totry_usage_log` (per-day AI call and token counts,
`03-person.js:2906`) **is** in SYNC_KEYS and live `user_data` holds it for **13 distinct users**,
and server-side `ai_usage` / `ai_rate_limit` are keyed by auth user id. **Recommendation: Linked =
Yes, purposes App Functionality + Analytics.** (`03-person.js:2904` still comments "local-only… no
server-side logging", which is how this was missed.)

**C3 — Purchases → Purchase History.** Currently answered No. The CSV bank-statement importer writes
statement **merchant text** into `totry_transactions.note` (`17-fuelplan.js:1874`), `detectSubscriptions()`
groups by merchant to infer recurring spend (`18-money-deep.js:863`, UI copy "FOUND IN YOUR
STATEMENTS"), and `totry_transactions` / `totry_subscriptions` are in SYNC_KEYS. Apple: *"Purchase
History — an account's or individual's purchases or purchase tendencies."* **Recommendation: Yes,
Linked, App Functionality.** The alternative — filing it all under Other Financial Info, as
`APP-PRIVACY.md` does — is arguable but is the thinner reading.

**C4 — Search History.** Currently No. The scripture search sends the typed query verbatim to the AI
chain (`11-scripture.js:1271`), and your own published policy says those providers retain prompts
~30 days — outside Apple's real-time-request carve-out. Food queries go to USDA and Nutritionix.
Against: `runUniversalSearch` is entirely local and the on-device Bible history key cannot sync.
**Recommendation: Yes / not linked / App Functionality**, as the conservative answer.

> **Do not edit `PrivacyInfo.xcprivacy` and re-cut the archive for any of C1–C4.** Tick the
> conservative answers in Connect — free and reversible — and fold the manifest corrections into
> your next build. I could find no Apple documentation for an automatic label↔manifest cross-check
> (`SUBMIT-CHECKLIST.md:609` and `NEXT.md:285` both assert one); the validation that exists is
> ITMS-91056 on manifest *validity*. **The one exception is U1** below.

---

## 5 · Version Information

### Version

```
1.0
```

> Source of truth: `npm run preflight` / `project.pbxproj` `MARKETING_VERSION`. The attached build
> will read **1.0 (12)**, verified inside the signed IPA on 29 Oct. `APP-REVIEW-NOTES.md` was
> re-derived the same day and now agrees.

### Screenshots — iPhone 6.9" Display

Upload the five PNGs from **`build/appstore-screenshots/iphone-6.9in-v669/`** **in this order** (do
not let the filename sort put `01-home` first):

```
1.  02-feeling-door.png
2.  01-home.png
3.  03-fight.png          ← lead vice reads THE PULL, not the porn vice
4.  05-soul.png
5.  04-money.png
```

All five measured at **1320 × 2868** by reading the PNG IHDR — a valid 6.9" size. ASC requires
minimum 1, maximum 10. I viewed all five: each is the screen its filename claims, so the defect
recorded for the `6.9-v643` set (01-home was actually Settings mid-scroll) does **not** recur here.

- **iPad: not required.** `UIDeviceFamily = [1]` in the shipped binary.
- **6.5": only if the upload form actually shows that slot as required.** `APP-REVIEW-NOTES.md:86`
  and `SUBMIT-CHECKLIST.md:824` assert it is required; the folder's own `ORDER.md` refutes that and
  is right — the authority is the form in front of you. If it asks:
  `SIM_DEVICE='iPhone 11 Pro Max' node scripts/app-shot.mjs install`.
- **Ignore `APP-STORE-SUBMISSION.md:29`**, which names 1290×2796 and 1242×2688 — you have no asset
  at either size, so following it reads as "you have no usable screenshots".
- **Do not use `build/appstore-screenshots/iphone-6.9in-v660/`** either. It is the 27 Oct set and its
  `01-home.png` has the floating orb sitting on the Money row, so the first image of the listing reads
  `$6,350 deb`. Kept for the record, not for upload.
- **Do not use `build/appstore-screenshots/iphone-6.9in/`** (no suffix). It sorts first, has six
  images and is alpha-clean, so every surface signal points at it — and it is 19 August: gold
  accent, emoji row icons, no Liquid Glass capsule, a different demo person. It is a different app.
- **The `01-home` orb clip is FIXED in the v669 set** — the frame is composed so the orb sits in the
  woven card's bottom padding and all four rows are complete with their chevrons. Verified by cropping
  the SAVED file, not the preview. Still deliberate: the tab capsule overlaps "Doomscroll" in
  `03-fight`. Measured and accepted inside the app — `npm run orb` reports **0
  controls losing their own centre** at both 393x852 and 440x956, which is the tappability criterion,
  and 0 still under the orb when fully scrolled. The at-rest text clips are a floating button's
  inherent cost and are ratcheted at the measured number.
- All five are **flattened RGB** (`hasAlpha: no`), verified two ways: a zlib re-encoder that compares
  every RGB byte of its own output (`rgbDiff=0`) and `sips` independently.

### Promotional Text — 154/170 (editable later without a new build)

```
Meet yourself the moment you feel something — and be moved through it. One home for your whole life: the fight, your body, your money, your faith. No ads.
```

> **"Free" was removed from this field on 18 Nov 2026.** Guideline 2.3.7, read from Apple's own
> page that day: metadata must not be packed with *"pricing information"*, and names, subtitles,
> screenshots and previews *"should not include prices"*. The name, subtitle and keywords were
> already clean and the five screenshots print no price word. This was the one short, prominent
> field that did, and the store's Get button already says what it costs. The description keeps its
> single *"Free. No ads."* line: a description is not on that list and one mention is not packing.

### Description — 2503/4000

One word changed from the repo's copy: **"proven" removed** from the Fight bullet. It was the only
efficacy claim in 2511 characters, under a header that says "Nothing here overclaims — keep it that
way". A re-scan of the edited text for `proven|clinical|cure|diagnos|guaranteed` returns **0 hits**.

```
To Try is the one home for your whole life.

Most apps track a single slice of you — your steps, your calories, your spending. To Try sees the whole person, because the parts don't live in separate boxes. A hard night, a skipped workout, an impulse buy, a prayer you keep meaning to say — they're all connected. When one app can see all of it, its counsel is true in a way no single-feature app can be.

It's a presence, not another tracker. Quiet by default and there when you need it — meeting you at the moment you actually feel something, instead of waiting for you to open a spreadsheet.

ONE LIFE, WOVEN TOGETHER
• The Fight — face the habits you're done with. When an urge hits, one tap opens a calm in-the-moment guide: urge-surfing, grounding, honest logging. Grace over shame — a slip is feedback, not failure.
• Nourish — food logging that finally coaches. Search, snap a photo, or scan a barcode; correct anything; and get a real nudge ("48g short on protein — a shake gets you there"), not just a number.
• Money — stewardship, not spreadsheets. A debt-payoff strategy, "I just got paid — allocate it," and every dollar reclaimed from a habit you dropped.
• Soul — the root beneath it all. Choose your path — Christianity, Islam, Hinduism, Buddhism, or none — and it meets you there: your own sacred text, a daily verse, a prayer or meditation, and a morning-and-evening rhythm to begin and close each day.

GRACE OVER SHAME
To Try never farms your attention or feeds dependence. When you've done the day's work, it tells you to rest and put the phone down. Being easy to close is the point.

IT POINTS BEYOND ITSELF
To Try is not a replacement for real help. When something is serious, it hands you toward a human — a friend, a counsellor, a guide you trust — and keeps crisis resources one tap away.

MEETS YOU IN YOUR OWN FAITH — OR NONE
Choose your path — Christianity (the Bible), Islam (the Qur'an, prayer times), Hinduism (the Bhagavad Gita), Buddhism (the Dhammapada), or grounded secular wisdom (the Stoics) — and the reading, the daily verse, and the app's voice all follow it. Built honestly from a Christian heart, and made to serve you in yours. A dial sets how much surfaces, from full to none. And Shared Threads shows how every path meets the same human struggle — building understanding without flattening the difference between them.

Free. No ads. We don't sell your data.

To Try is for anyone quietly trying to become who they're meant to be — one honest day at a time.
```

### Keywords — 94/100

```
habit,recovery,sobriety,discipline,prayer,meditation,bible,quran,gita,stoic,mindfulness,budget
```

Measured: 12 keys, no spaces, no duplicates, and **0 words shared with the App Name or Subtitle**, so
nothing is wasted. 6 characters of headroom. If you want them used — exactly 100/100:

```
habit,recovery,sobriety,discipline,prayer,meditation,bible,quran,gita,stoic,mindfulness,budget,faith
```

`faith` is the app's central term and appears in neither the name nor the subtitle, so it is not
already indexed.

### Support URL

```
https://alfredjohn200101.github.io/ToTry/support.html
```

Checked live today: **HTTP 200, 3,675 bytes**. Carries totrybyaj@gmail.com, an Instagram handle,
answers for sign-in / reminders / pricing / export / delete, and Lifeline 13 11 14.
**Do not use the root URL** — it boots to the sign-in screen.

### Marketing URL (optional)

```
https://alfredjohn200101.github.io/ToTry/
```

HTTP 200, 4,459,663 bytes — this is the PWA itself, not a marketing page, and it opens on the
sign-in wall. Acceptable (the field is optional and Apple's bar is low) but it is the weakest of the
three. **Leaving it blank is also fine.**

### Privacy Policy URL

```
https://alfredjohn200101.github.io/ToTry/privacy.html
```

HTTP 200, 12,633 bytes. **See U2 under §9 before you submit** — one sentence in it is measurably
false, and it is the artifact Apple reads.

### Copyright — 16 chars

```
2026 Alfred John
```

Not present in any document — derived. Legal name from the shipping IPA's signing identity
(`Apple Distribution: Alfred John (L4BD53PLVF)`) and `privacy.html:34` ("By Alfred John"). No ©
symbol — ASC adds it.

### What's New in This Version

**Not required for 1.0** — ASC does not present this field for a first version. Prepared copy if it
does appear (180/4000), and note it says "the first release", so do not reuse it on 1.0.1:

```
The first release of To Try. Your whole life in one home — the fight, your body, your money, your faith — meeting you the moment you feel something. Thank you for being here early.
```

---

## 6 · App Review Information

### Sign-In Required: **NO**

Driven on the shipping bundle with empty storage, online and with every external request blocked:
`#auth-guest-btn` is visible, owns its own centre, and one click opens the full app with 0 page
errors. Answering Yes would make ASC demand demo credentials that cannot work — sign-in is email OTP
to a real inbox.

### Demo account: **leave blank**

Two ways in, both with no account: `#auth-open-btn` ("Open it now, no account") goes through setup,
`#auth-guest-btn` goes straight to the Feeling Door. Guest mode is the full app, not a restricted preview — only 3 `isGuest()` call sites exist in `src/`
and none gates a feature.

### Contact email

```
totrybyaj@gmail.com
```

### Notes — BUILD 19 (v679) — 3949/4000 — the one to paste for build 19

It is the build 18 note with these changes. The way in: the first button it names, "Open it now, no account",
arrived in v679, and an older binary does not have it. And the phone's model now also writes the PT's
answers, the morning sentence and the weekly read, the last two without being asked. The health sentence now says
"says yes to an AI provider", since on such a phone the coach is on before anybody has said yes to one. It names where
Apple Health is switched on and off (Grow → Track) and where a path is chosen, calls the Settings group by its
full name ("Your data & account") both times, and it no longer mentions Strava,
which nobody without an invite is shown any more. The notes
under it belong to builds 17 and 18 and stay as they were written.

```
You do not need an account to review this app.

On the first screen, tap "Open it now, no account". It goes through a short setup, then opens the full app with everything saved on the device.

The button under it, "Something's pulling at me right now →", is for a person in a bad moment: no setup, straight to help. Sign-in, lower on that screen, exists only to sync between devices. It is a one-time code emailed to the address you enter, so an account would not help you here.

If you would rather sign in, email totrybyaj@gmail.com and I will create an account and send you the code within the hour.

Settings → Your data & account has "Make an account", and "Delete account permanently", which removes the account and all of its server data.

HEALTH DATA. To Try reads steps, active energy, workouts, heart rate, mindful minutes and sleep from Apple Health so they count toward the day without manual logging. It can also write back — workouts, active energy, body mass and mindful sessions — but only when the person turns on "Send my logs back"; it is off by default. That switch, connecting and "Turn off Apple Health" are all on Grow → Track. Health data is backed up to our own server so a person's own devices stay in step, which is why Health and Fitness are declared as COLLECTED and LINKED on the App Privacy label. Only if the person says yes to an AI provider are their sleep and recent training part of what is sent to one when it writes coaching. It is never used for advertising, never sold, and never shared for any other purpose. The app works fully without granting either permission.

AI PERMISSION. Nothing is sent to an AI provider until the person agrees. The first time a feature would send to one (such as the meal camera), a sheet names what is sent - what they type, a summary of their logs including Apple Health sleep and recent workouts, and any photo they choose to have read - and who receives it (Google Gemini, Groq, OpenRouter, Mistral, Cloudflare and Anthropic, through our own server). "Not now" leaves the app fully usable. With Apple Intelligence on, much of what the coach writes (such as its chat, training advice, a morning sentence and a weekly read) is written on the device first with Apple's Foundation Models; until the person says yes nothing goes to a provider for that, so no sheet appears. After a yes a provider can write those too. Permission can be withdrawn in Settings → Your data & account → "Let the coach read my data"; with it off nothing reaches a model, the on-device one included, and everything else keeps working. The round button on Today opens the support screen, not the coach: it and SOS never ask for permission, and without it they answer on the phone or with built-in steps.

SHARED CONTENT. Community food and exercise names are pre-moderated — nothing is shown to anyone until it is approved, and anything flagged is withheld. Settings → Report shared content lets any person report an item, which reaches me directly. There are no profiles, no author names, no comments, no messaging and no feed: the only thing one person ever sees of another is a plain food or exercise name in a search list. There is therefore no user to block, which is why no block control exists.

CRISIS HANDLING. The app detects disclosures of self-harm at every free-text entry point (58 of them, driven by an automated test on every build) and shows verified local helplines rather than attempting to counsel. It states in several places that it is not medical advice and is not a substitute for a real person.

MULTI-FAITH. In setup ("Set my foundation first"), or any time in Settings → Faith & meaning, the user picks a path (Christianity, Islam, Hinduism, Buddhism, or Secular/None; secular until then). The app shows that tradition's own text and daily reading, so scripture from the Bible, the Qur'an, the Bhagavad Gita or the Dhammapada is presented respectfully by the user's own choice.
```

### Notes — BUILD 17 (v675) — 3901/4000, paste exactly this

> **Paste THIS note while build 17 is the build you are submitting.** It is frozen with build 17's
> IPA: it promises the permission sheet on the coach chat, which is what build 17 does on every phone.
> The note under it describes v676 (the coach on the phone itself) and is FALSE for build 17 — on an
> iOS 26 phone a reviewer would meet the sheet it says will not appear. A test pins this one's text
> by hash, so it cannot drift to describe a later build.

This is `APP-REVIEW-NOTES.md` §1 — **the only one of three copies that leads with the guest door** —
with three corrections: the health paragraph was false (see U2), the crisis count was wrong, and the
1.2 "block users" limb was unanswered. Markdown emphasis is stripped because ASC is a plain-text
field. **Do not paste the copy in `APP-STORE-LISTING.md`** — it opens with "Please use a real inbox
that can receive the code" and buries the no-account path in paragraph four, which is a 2.1
round-trip waiting to happen on an app that has a working guest path.

```
You do not need an account to review this app.

On the sign-in screen, tap the button reading "Something's pulling at me right now →". That is the no-account path: it opens the full app immediately, with everything saved on the device. Sign-in exists only to sync between devices, and it is a one-time code emailed to the address you enter — so an account would not help you here.

The button is worded that way on purpose: the app is for people in a bad moment, and "continue as guest" is not the sentence they need to read first.

If you would rather sign in, email totrybyaj@gmail.com and I will create an account and send you the code within the hour.

Settings → Account has "Make an account", and "Delete account permanently", which removes the account and all of its server data.

HEALTH DATA. To Try reads steps, active energy, workouts, heart rate, mindful minutes and sleep from Apple Health so they count toward the day without manual logging. It can also write back — workouts, active energy, body mass and mindful sessions — but only when the person turns that on themselves in Settings; it is off by default. Health data is backed up to our own server so a person's own devices stay in step, which is why Health and Fitness are declared as COLLECTED and LINKED on the App Privacy label. Only if the person turns the coach on are their sleep and recent training part of the context sent to an AI provider when the app writes coaching. It is never used for advertising, never sold, and never shared for any other purpose. The app works fully without granting either permission.

AI PERMISSION. Nothing is sent to an AI provider until the person agrees. The first time they tap a coach feature (for example the coach chat, or the meal camera in Nourish), a sheet names what is sent - what they type, a summary of their logs including Apple Health sleep and recent workouts, and any photo they choose to have read - and who receives it (Google Gemini, Groq, OpenRouter, Mistral, Cloudflare and Anthropic, through our own server). It also says that, once on, the coach writes a morning sentence and a weekly read without being asked. "Not now" leaves the app fully usable. Permission can be withdrawn at any time in Settings -> Your data -> "Let the coach read my data"; with it off nothing reaches a model, and everything that is not a model call keeps working. The round button on Today opens the support screen, not the coach: it and SOS never ask for permission, and without it they answer with built-in steps.

SHARED CONTENT. Community food and exercise names are pre-moderated — nothing is shown to anyone until it is approved, and anything flagged is withheld. Settings → Report shared content lets any person report an item, which reaches me directly. There are no profiles, no author names, no comments, no messaging and no feed: the only thing one person ever sees of another is a plain food or exercise name in a search list. There is therefore no user to block, which is why no block control exists.

CRISIS HANDLING. The app detects disclosures of self-harm at every free-text entry point (53 of them, driven by an automated test on every build) and shows verified local helplines rather than attempting to counsel. It states in several places that it is not medical advice and is not a substitute for a real person.

STRAVA appears as invite-only by design — Strava's API caps our connected-athlete count, so most users see an honest explanation plus a manual-log alternative. This is intended, not an unfinished feature.

MULTI-FAITH. At onboarding the user picks a path (Christianity, Islam, Hinduism, Buddhism, or Secular/None) and the app shows that tradition's own text and daily reading, so scripture from the Bible, the Qur'an, the Bhagavad Gita or the Dhammapada is presented respectfully by the user's own choice. All of it is changeable in Settings → Faith & meaning.
```

### Notes — BUILD 18 (v676) — 3998/4000 — do NOT paste for build 17

This is `APP-REVIEW-NOTES.md` §1 — **the only one of three copies that leads with the guest door** —
with three corrections: the health paragraph was false (see U2), the crisis count was wrong, and the
1.2 "block users" limb was unanswered — and, for v676, the on-device sentence below. Markdown emphasis is stripped because ASC is a plain-text
field. **Do not paste the copy in `APP-STORE-LISTING.md`** — it opens with "Please use a real inbox
that can receive the code" and buries the no-account path in paragraph four, which is a 2.1
round-trip waiting to happen on an app that has a working guest path.

```
You do not need an account to review this app.

On the sign-in screen, tap the button reading "Something's pulling at me right now →". That is the no-account path: it opens the full app immediately, with everything saved on the device. Sign-in exists only to sync between devices, and it is a one-time code emailed to the address you enter — so an account would not help you here.

The button is worded that way on purpose: the app is for people in a bad moment, and "continue as guest" is not the sentence they need to read first.

If you would rather sign in, email totrybyaj@gmail.com and I will create an account and send you the code within the hour.

Settings → Account has "Make an account", and "Delete account permanently", which removes the account and all of its server data.

HEALTH DATA. To Try reads steps, active energy, workouts, heart rate, mindful minutes and sleep from Apple Health so they count toward the day without manual logging. It can also write back — workouts, active energy, body mass and mindful sessions — but only when the person turns that on themselves in Settings; it is off by default. Health data is backed up to our own server so a person's own devices stay in step, which is why Health and Fitness are declared as COLLECTED and LINKED on the App Privacy label. Only if the person turns the coach on are their sleep and recent training part of the context sent to an AI provider when the app writes coaching. It is never used for advertising, never sold, and never shared for any other purpose. The app works fully without granting either permission.

AI PERMISSION. Nothing is sent to an AI provider until the person agrees. The first time a feature would send to one (such as the meal camera), a sheet names what is sent - what they type, a summary of their logs including Apple Health sleep and recent workouts, and any photo they choose to have read - and who receives it (Google Gemini, Groq, OpenRouter, Mistral, Cloudflare and Anthropic, through our own server). It also says that once they say yes the coach writes a morning sentence and a weekly read without being asked. "Not now" leaves the app fully usable. With Apple Intelligence on, text features such as the coach chat first answer on the device with Apple's Foundation Models; until the person says yes nothing goes to a provider for that, so no sheet appears. Permission can be withdrawn in Settings -> Your data -> "Let the coach read my data"; with it off nothing reaches a model, the on-device one included, and everything else keeps working. The round button on Today opens the support screen, not the coach: it and SOS never ask for permission, and without it they answer on the phone or with built-in steps.

SHARED CONTENT. Community food and exercise names are pre-moderated — nothing is shown to anyone until it is approved, and anything flagged is withheld. Settings → Report shared content lets any person report an item, which reaches me directly. There are no profiles, no author names, no comments, no messaging and no feed: the only thing one person ever sees of another is a plain food or exercise name in a search list. There is therefore no user to block, which is why no block control exists.

CRISIS HANDLING. The app detects disclosures of self-harm at every free-text entry point (53 of them, driven by an automated test on every build) and shows verified local helplines rather than attempting to counsel. It states in several places that it is not medical advice and is not a substitute for a real person.

STRAVA appears as invite-only by design — Strava's API caps our connected-athlete count, so most users see an honest explanation plus a manual-log alternative.

MULTI-FAITH. At onboarding the user picks a path (Christianity, Islam, Hinduism, Buddhism, or Secular/None) and the app shows that tradition's own text and daily reading, so scripture from the Bible, the Qur'an, the Bhagavad Gita or the Dhammapada is presented respectfully by the user's own choice.
```

What matters in that text:

- **The on-device sentence is there because the old one went false in v676 and read as a 5.1.2(i)
  rejection.** It said the sheet appears the first time a person taps "the coach chat". In the
  iPhone app with Apple Intelligence on, the coach chat answers with Apple's on-device model
  (Foundation Models) and no sheet appears, because nothing goes to a provider — so a reviewer on an
  iOS 26 phone would have met an answer with no sheet, against a note promising one. It says "nothing
  goes to a provider", never "nothing leaves the device": the coach conversation still syncs. And
  since v676 fix2 it says so only "until the person says yes": a turn the phone writes after a yes is
  not tagged, so the next provider call carries it as context — unscoped, the sentence was false for
  every reviewer who taps yes. (26 characters, measured into the heading.) Two
  sentences were cut to stay under 4000, both redundant: Strava's "This is intended, not an
  unfinished feature" (the sentence before it already says "by design") and the faith paragraph's
  pointer to Settings → Faith & meaning.
- **NVIDIA is gone from the note, the sheet and the server, and all three were checked.** Build 17's
  permission sheet names Google (Gemini), Groq, OpenRouter, Mistral, Cloudflare and Anthropic
  (`aiAskSheet()` in `03-person.js`), and `ai-proxy` v51 — deployed 2 Dec 2026 from the repo's
  bytes, downloaded back and `cmp`-identical — has no NVIDIA link in any chain. Build 16's note named
  NVIDIA on purpose because build 16's sheet did; that reason is gone.
- **The account sentence is there because a reviewer checks 5.1.1(v) whenever an app CAN make an
  account.** The guest path stays first; this only tells them where creation and deletion live.
- **The second button's rendered text uses a curly apostrophe (U+2019) and a real arrow (U+2192)** —
  `src/shell-head.html:4060` renders `&rsquo;` and `&#8594;`. The block above has them. The markdown
  in `APP-REVIEW-NOTES.md` uses a straight apostrophe; a reviewer searching for the literal string
  would not find it.
- **56, not 61.** I bracket-matched the `const DOORS = [` array in `test/crisis.js` with a
  string-aware walker (anchor asserted unique; it refuses an unbalanced array): **56 top-level
  doors**. The 61 in the docs is the suite's own headline, `checks - DOORS.length`, which includes
  five crisis surfaces that are not text entry points.

---

## 7 · Submit for Review

Order matters — Connect greys out Submit until all of these are green:

1. Build attached and finished processing — **1.0 (16)** as of 19 Nov; confirm against
   `npm run preflight`, never against this line
2. All five screenshots uploaded to the 6.9" slot
3. App Privacy complete and **published** (it has its own Publish button)
4. Age Rating questionnaire saved
5. **Pricing and Availability set** — the one people forget
6. Content Rights = Yes, Copyright filled
7. App Review Information: Sign-In Required = No, contact email, notes pasted

---

## 8 · Known and deliberate — what a reviewer may ask, and the honest answer

| They ask | Answer |
|---|---|
| "Strava is invite-only — is this finished?" | Yes, deliberate. Strava's API caps connected athletes; most users see an honest explanation plus a manual-log alternative. Already in the notes. |
| "Where is the block-user control?" (1.2) | There is none, because there is no user to block: no author column is selected, no profiles, no messaging. Already in the notes. |
| "Sign in with Apple?" (5.1.1(iv)) | Not triggered. Exactly one auth call exists — `sb.auth.signInWithOtp` (`00-boot.js:1050`). Email one-time-code is first-party; no social or third-party login. |
| "Account deletion?" (5.1.1(v)) | In-app: Settings → Delete account permanently (`27-settings.js:735`). Both server routes probed live and both are deployed. |
| "Medical claims?" | Four "not medical advice" disclaimers ship. The recovery timelines are informational and the alcohol one tells the person to see a GP. |
| "Does the AI chat have a content filter on model output?" | **Not on the provider path.** There is prompt-level safety (`safetyNote()`) and a deterministic crisis detector that bypasses the model, but nothing filters what a provider's model says back. **On the phone it does (v676):** in the iPhone app with Apple Intelligence on, a reply written by Apple's on-device model passes Apple's own guardrails, kept at `.default` and never loosened (`OnDeviceAIPlugin.swift`; a test fails the build on `permissiveContentTransformations`), and a guardrail refusal is an ordinary failure with fixed copy. If ASC asks a generative-AI capability question, answer it honestly — the chat is reachable two taps from the first screen without an account. |
| "Is permission obtained before data goes to a third-party AI?" (5.1.2(i)) | Yes, since v673 / build 16. The coach is OFF until the person agrees in a sheet that names what is sent and to whom; nothing is sent to a provider before that, the morning sentence included. `aiConsent()` in `03-person.js` has three states, and the permission is a separate versioned key (`totry_ai_consent`) that is wiped on sign-out and account deletion, so it never passes to the next person on the phone. Measured on build 16's bundle (`54f26ddcb8a3`): the panels suite walks every screen with people who were never asked and intercepted **0** ai-proxy requests (only 4 food-lookup calls to key-proxy), where the same suite at v672 intercepted 312. Build 15 did not ask, and must not be submitted. **From v676 / build 18:** Apple's on-device model (Foundation Models) is not a third party, so in the iPhone app with Apple Intelligence on it may answer the coach chat and the other text features for a person who has not said yes, and from v679 / build 19 it also writes the morning sentence and the weekly read there without being asked — nothing goes to a provider for it, which is why `aiConsentVersion()` stays `v2`. With the switch off it does not run either. |
| "Can the user decline the AI processing?" (5.1.1(ii)) | Yes. "Not now" on the sheet stores nothing; Settings → Your data → *Let the coach read my data* withdraws a yes at any time, and from v676 it also stops Apple's on-device model, so a person who never said yes can switch that off without saying yes to anyone first. The refusal is device-local (not in `SYNC_KEYS`, so a cloud restore cannot undo it) and survives a sign-out and an account deletion. Every model call goes through one sink, so the refusal holds at all thirteen outbound doors. |
| "Donations / IAP?" | None in the iOS build. The Buy-me-a-coffee card is gated off for native and fails closed. |
| "Why does Settings → Help & FAQ do nothing?" | See U3 — it is genuinely dead in the native build. Low exposure (a reviewer is unlikely to tap it) but do not claim it works. |

---

## 9 · UNVERIFIED and UNRESOLVED — named plainly

These were surfaced by this audit's lenses but **no independent refuter reached a verdict on them**.
I re-measured the ones marked ✅ myself; the rest are flagged as unverified.

**U1 — ~~the privacy manifest declares an invalid key.~~ CLOSED in v670, verified out of build 15.**
`PrivacyInfo.xcprivacy` inside `ToTry-v672-build15.ipa` declares **12** collected types with
`…TypeHealth` and `…TypeFitness` as separate entries and **0** occurrences of the combined key —
read out of the IPA, not the repo, because the IPA is what uploads. The two checks that laundered
it were fixed with it: `preflight.js` is no longer a hardcoded label map, and the assertion that
*pinned* the bad key as its calibration now pins Apple's 35 documented values instead, so it is
the vocabulary that is asserted rather than one spelling. **There is no ITMS-91056 to wait for.**

<details><summary>The original entry, kept because it names the two checks that hid it</summary>

*Re-measured by me:* the shipping
`PrivacyInfo.xcprivacy` carries `NSPrivacyCollectedDataTypeHealthAndFitness`. Apple documents two
keys for that category — `…TypeHealth` and `…TypeFitness` — and no combined one. The other ten keys
are spelled exactly right, Apple's own irregular `PhotosorVideos` included. Two checks launder it:
`scripts/preflight.js:174` hardcodes a label map, and `test/core.test.js:8890` *pins* the bad key as
its calibration, so correcting it will turn that assertion red. **Do not re-cut the archive for
this.** `plutil -lint` passes (it validates syntax, not the enum). **If the upload returns an
ITMS-91056 email naming the privacy manifest, that is your signal to fix it and re-archive** — and
that pass should fix C1–C3 at the same time.

</details>

**U2 — ~~one sentence in the published privacy policy is false, and it is the file Apple reads.~~
CLOSED in v670, and it cost a build rather than a copy edit.** The sentence was false in **four**
places, not one, and the fourth was `NSHealthShareUsageDescription` — which ships **inside the
binary**, so the "no new build needed for the hosted page" below was wrong: it took a version
bump, a rebuild and a re-cut archive. Verified out of build 15: the corrected usage string is
present and the stale wording has **0** occurrences. The two smaller errors in the same file were
measured too — `privacy.html`'s provider list was already correct and `APP-PRIVACY.md` was the
one short three, so acting on the original note would have damaged a correct page. And v671/v672
went further than the sentence: the sends it describes can now be **declined** (§ 8).

<details><summary>The original entry, kept because its measurement is what forced the build</summary>

✅
*Partly re-measured by me:* `privacy.html:48` says sleep and training reach the AI "**when you ask
for coaching**", and `privacy.html:56` sets the house standard "sent when you choose that action,
**never in the background**". A lens drove the app and measured **2 unprompted `ai-proxy` calls on
launch**, one carrying `Sleep: 3.3h last night…` and three journal entries verbatim, fired from
`03-person.js:6019` (`go('home')`). I verified the call sites and that HealthKit sleep lands in the
field the prompt prints; **I did not independently re-run the launch probe**. If it holds, this is a
false statement in the artifact Apple reads under 5.1.2. **Fixing it is a one-line copy change to
`privacy.html` and `showPrivacyPolicy()` — no new build needed for the hosted page**, and the notes
in §6 already describe the behaviour correctly. Two smaller errors in the same file, unverified: ~~the AI-provider list is short two providers and omits NVIDIA from the vision chain~~ — **struck 30 Oct: both are already correct in the live file, and editing it on this instruction would have damaged a correct page.** `APP-PRIVACY.md` was the file that was short three, and it is fixed. The other half was TRUE and is now done: Resend (which receives feedback text **and** the sender's email address) was named in neither privacy document and is now a bullet in both.

</details>

**U3 — ~~Settings → Help & FAQ is a silent no-op in the App Store build.~~ CLOSED in v664** — `26-share.js:623` carries `if(!w){ location.href='support.html' }`, the null fallback for exactly the `window.open`-returns-null case described below, and `support.html` ships inside the bundle with its own `history.back()` route out. Verified present in all three bundles. v670 also precaches it, so it works offline instead of falling back to reloading the whole app. Original note:
`26-share.js:617` is `window.open('support.html', '_blank', 'noopener')`; Capacitor 8 hands every
`_blank` to the system, the app declares no `CFBundleURLTypes` (✅ I confirmed
`Print: Entry, ":CFBundleURLTypes", Does Not Exist`), so the open fails — and the `catch` fallback is
structurally unreachable because `window.open` with `noopener` returns null rather than throwing.
**Not a submission blocker** (the Support *URL* is fine and works in a browser), but do not tell a
reviewer that row works.

**U4 — ~~cloud sync may upload almost nothing on WebKit.~~ CLOSED in v663** — the lens was right, and `01-sync.js:284-302` now hooks `Storage.prototype.setItem` (writable in both engines) instead of assigning to `localStorage.setItem`, with a one-time stamp of every existing local key so the repairing launch cannot hand the phone's history to a stale cloud row. Verified present in all three bundles. Original note: A lens drove both engines and reported that assigning to `localStorage.setItem` does not
install a hook in WebKit (the named-property setter captures the assignment and stores it as an
item), so `enableSyncMonitoring()` at `01-sync.js:249` never fires — leaving **174 of 184 SYNC_KEYS**
with no push path, and a pull that can then overwrite the device. **I did not re-run this.** It does
**not** block submission and does not change any answer above: the App Privacy label would then be
*over*-declaring, which is the safe direction, and the review note's health-sync sentence describes
the design. But if it is real it is a data-loss defect on the engine the shipped app uses, and it
deserves its own session before or immediately after launch.

**U5 — documentation drift, for after you submit.** Unverified in detail, but the pattern is
consistent and `APP-STORE-LISTING.md`'s own Age Rating section states the rule being broken: *"two
copies of one answer set is how they drift apart, so there is now one."* There are still three
copies of the App Review note, two of the age-rating answers, three different SYNC_KEYS counts and
three different build numbers across the docs. ✅ I measured SYNC_KEYS myself: **184**, bracket-matched
and comment-stripped from a verified-unique anchor — so `APP-PRIVACY.md:69` (178) and
`APP-STORE-LISTING.md:81` (179) are both stale. `SUBMIT-CHECKLIST.md` §2's privacy table has no
"Photos or Videos" row while the shipping manifest declares it, and §5 ("What still needs
screenshots") is stale three ways while §3 of the same file is current. Pick one source per field
before the next submission.
