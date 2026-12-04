# Reels — 12 shootable scripts

> Read `CREATOR-PLAYBOOK.md` first: it governs *why* and *when* you publish.
> This file is *what to point the camera at*. `REELS-INVENTORY.md` ranks what to shoot after these;
> `REELS-SYSTEM.md` is the daily/weekly system that makes it sustainable.

<!-- Generated from a research pass over index.html, originally verified at v369 and RE-VERIFIED
     label by label against the shipped v667 bundle on 28 Oct 2026.
     Spot-checked: the ten Feeling Door chips, 'Lock in my plan', 'The plan you set for this',
     'Restless energy', 'Go outside and look up', and the dynamic '🔒 Make my plan for next time'
     label all exist in the code exactly as written here. If you change a label, fix it here too. -->

<!-- AND IT CANNOT GO STALE SILENTLY AGAIN. `test/reels-labels.json` holds 199 UI strings from the
     SCREEN ACTIONS and BEFORE THE TAKE blocks below, each one PROVEN present in the shipped bundle
     at the moment it was written, and `npm test` re-checks every one of them. Rename a button in
     the app and the gate goes red naming the script that still says the old words.
     If you deliberately change a label AND the script that names it, regenerate:
         node scripts/reels-labels.mjs            # report only
         node scripts/reels-labels.mjs --write    # rewrite the measured set
     It is deliberately NOT part of the gate: a check that regenerates its own expectations cannot
     fail. Voiceover, on-screen text, captions and CTAs are never checked — those are your words
     about the app, not claims about what is on screen. -->

## TO TRY — 12 SHOOTABLE SCRIPTS

Companion to `CREATOR-PLAYBOOK.md`. That file governs *why* and *when* you publish; this one is the *what to point the camera at*. Same rules apply here: past tense, reps not resolutions, scars not wounds, and every video useful even to someone who never installs anything.

**Before you shoot anything (read once, then forget it):**
- iPhone screen record: Settings → Control Centre → add Screen Recording. Long-press the button → mic ON if you're talking over it, OFF for the silent ones.
- Turn on Do Not Disturb first. A notification banner mid-take kills the take.
- Talking-head bits: phone against a wall at chest height, one window to your side, stand 60cm back. That's the whole lighting rig.
- Record voiceover separately in Voice Memos while walking around your room. You'll sound like a person instead of a presenter.
- Do the screen actions **slowly** — about 30% slower than you'd naturally tap. Viewers can't follow your thumb.
- One take is allowed to be the take. Being a beginner on camera is the trust; polish is what people distrust.
- Every script below is written so nothing on screen is invented — these are the real labels, real copy, real buttons, **re-verified against v667 on 28 Oct 2026**.

**Before you shoot — the app's own state (added 28 Oct 2026, every line measured on v667):**
- **Turn Reduce Motion OFF** (Settings → Accessibility → Motion). With it on, sheets stop sliding and *pop* — measured 0.42s → 0.00001s — so script 1's "sheet slides up" doesn't happen. Guided breathing still animates either way; it's deliberately exempt.
- **Two sheets can open on their own, 1.2s and 2.6s after launch** — "How are you, really?" and the hard-hour greeting. Neither can fire if you have no urge logged in the last 3 hours, no slip in the last 12, and you're outside the block the app has learned is your risk window. If you're not sure: open the app, dismiss whatever appears, close it, then open it again for the real take. The first open stamps both.
- **Don't film signed out.** In guest mode the Release screen adds a "Keep this →" button and a sign-up line under it — in frame, on the one reel whose whole argument is that no engagement app could ship that screen.
- **Check Settings → About you has your name on it.** "What are you feeling, Alfy?" and "Now put me down, Alfy." both read it live. Blank, and they render without the name.
- **The orb doesn't pulse any more.** It's a flat iOS-blue circle with a white speech-bubble icon in it, bottom-right. Don't hold the frame waiting for a breath — there isn't one.
- **The emoji are gone from rows and chips.** Every row is a coloured stroke-icon tile now. Any line below that lists 🫁 💬 ✎ 🌄 🔒 is describing v367, not what you'll see.
- **Scripts 6 and 7 put real bank data on camera.** The found-subscriptions card prints raw merchant strings straight from your statement.
- **The app counts your rehearsals.** Tap the same feeling three times and it names the pattern out loud; the plan row relabels itself "Make" → "Update" once one is saved. Rehearse on a *different* feeling than the one you film.

---

## 1 · THE ONE BUTTON
**Format: silent screen-record, text only (no voice at all)**

**HOOK (0–2s)**
Spoken: *nothing.* This one is silent on purpose.
On-screen text: **"I put one button on every screen. It isn't a menu."**
Visual: home screen, thumb resting near the small blue orb bottom-right — a flat iOS-blue circle with a white speech-bubble icon in it. It does **not** pulse any more, so hold the frame still for two beats instead of waiting for a breath.

**THE PROBLEM**
It's 11pm, you feel something you can't name, and your thumb is already on Instagram before you've noticed you're upset.

**SCREEN ACTIONS**
- 0–3s — Home. Hero, the **NEXT** row under it, and the top of the **"Your life, woven"** card below that. ‹ **The woven card does NOT fit in the first frame** — measured with the inset a real iPhone actually has, it starts at 483px and runs 558px, so about **two thirds reads at 393×852 and four fifths at 440×956**, and the bottom two life rows are below the fold. Frame for the eyebrow and the count, not the whole card. › Orb sitting still bottom-right.
- 3–6s — Tap the orb. Sheet slides up: **"What are you feeling, Alfy?"** — it reads your saved name live, so check Settings → About you before the take; blank, and it renders with no name at all. ‹ With **"Alfy"** it is ONE line at both phone sizes. It only wraps to two with a longer name like "Alfred" — which is what the test seed writes, not what your phone says. ›
- 6–12s — **No scroll needed — all ten chips fit, two to a row.** Hold on the full sheet and let the eye travel them: The pull · Restless / Flat · Anxious / Heavy · Heartache / Avoiding · Can’t start / Fired up · Actually good. Pause a half-beat on "Can’t start — frozen, staring at it".
- 12–17s — Tap **Restless — can’t settle, antsy**. Card: **"Restless energy"** — *"That buzz wants OUT, not in. Don’t scroll it away — that just traps it."*  ‹ **Rehearse on a different feeling.** This card counts your taps: the third tap of Restless adds a line naming the pattern, so a rehearsed take and the real one won’t match. ›
- 17–23s — **No pan needed either — the whole card fits**, exactly like the sheet before it (measured: it does not scroll at either phone size, and "Not now" sits 74px clear of the bottom). Let the eye travel it. **No emoji — each row is a coloured stroke-icon tile.** **Log a quick workout** (the blue button), then one grouped list: **Take a breath first** (teal, and it states its own mechanism underneath) · **Just talk** · **Write it down** (orange) · **Go outside and look up** (yellow) · **Make my plan for next time** (indigo padlock).
- 23–29s — Tap **Make my plan for next time**. Sheet: eyebrow **"A PLAN FOR NEXT TIME"** over **"When I feel restless, I will…"**, and the box is already filled in: *"burn it off — 20 push-ups or a fast walk, not the scroll."* Tap **Lock in my plan**. Toast: **"Plan locked in"** · *"Next time this hits, I’ll hand you back your own words."*
- 29–34s — **You don’t have to do anything — the card re-opens itself 180ms after the plan saves.** Under the body paragraph sits a panel (plain dark, not gold) labelled in small grey caps: **"THE PLAN YOU SET FOR THIS"** — with his own sentence in it. One continuous take, no backing out, no second tap.

**VOICEOVER**
None. Silence is the point of this one.

**ON-SCREEN TEXT**
1. "I put one button on every screen. It isn't a menu."
2. "It asks one question."
3. "Ten answers. No typing."
4. "It doesn't log the feeling. It moves you out of it."
5. "And you can write the plan while you're calm…"
6. "…so next time, it hands you back your own words."

**THE TURN**
At 29s, when his own sentence comes back to him. Every other app would have saved the *feeling* and shown him a chart of it next month. This saved the *decision* and gave it back at the exact moment he'd have forgotten it.

**CTA**
On-screen, small, last frame: *"Free. Link in bio if you want it. If you don't — write your own version on a bit of paper. Same mechanism."*

**CAPTION**
No voiceover on this one because I want you to just watch the thing. The whole app has one button on every screen and it asks what you're feeling, not what you did. Ten answers, no typing — because nobody types when they're in it. Write your plan while you're clear-headed and it reads it back to you when you're not. That's it. That's the trick.
`#reels #mentalhealthapp #dopaminedetox #buildinpublic #selfimprovement #habits #indiedev`

---

## 2 · THE APP THAT TELLS YOU TO PUT IT DOWN
**Format: problem-then-demo**

**HOOK (0–2s)**
Spoken: *"Every app on your phone is built so you don't leave. I built the ending in on purpose."*
On-screen text: **"THE ONLY SCREEN I'M PROUD OF"**
Visual: you, close, phone in hand, screen facing away from camera.

**THE PROBLEM**
A phone has no last page — no credits, no bottom — so you never actually finish. You just eventually stop.

**BEFORE THE TAKE (this script only — the universal rules are at the top of the file):**
- **Film this on a SUBSTANCE vice** — a name containing smok/cig/tobac/nicotine/vape/weed/cannabis/drink/alcohol/booze/beer/wine — set to an abstinence goal, with a cost recorded under Manage, at stage "Ready", and at least one clean day. A behaviour vice shows a shield row about self-respect where the $ row should be; a gambling vice opens a different screen headed "Before you put it on".
- **Sign in.** In guest mode the Release screen adds a "Keep this →" sign-up button and a line under it — in frame, on the one reel whose whole argument is that no engagement app could ship that screen.
- If somebody is named in your reach-out list and not held quietly, the Release screen offers a quiet second button, *"…or go message <name>"*. That is the app pointing beyond itself, in shot — use it or avoid it on purpose, but know it is there.
- **Four things on the 8–14s screen render conditionally — set them up or they are simply absent:** the gold **"YOUR PLAN — IN YOUR WORDS"** card needs a plan saved on that vice (Manage → its "why" and "your move"), or it returns nothing; **"came back N times"** only appears once that count is above zero; the **reframe** line can be empty, and the exact sentence quoted here is the hardest of its three forms to get — it needs that morning’s ritual completed with an identity line in it.
- **The Fight tab’s lede has three forms and one of them is silence.** *"You stayed in it N of the last 14 days."* is the form that needs a LOGGED SLIP in the window. With none, you get a different sentence or none at all — so check what is actually on screen before you roll.
- The **Nh Nm** on the vice card is time elapsed *within today*, not total hours, so it will read small beside the day count. That is correct, not a bug.

**SCREEN ACTIONS**
- 0–4s — Talking head, one line.
- 4–8s — Cut to screen. Fight tab. **The 48px "DAYS CLEAN" clock with ticking seconds is gone — deliberately deleted, and what replaced it is a better shot.** Large title **Fight**, then the lede: *"You stayed in it N of the last 14 days."* Scroll one screen to the vice card: big number **"Day N of the fight"** at 58px, and under it *N days clean · came back N times · Nh Nm* — the clock still ticks, hours and minutes, no seconds. A number that never resets, beside a streak that does.
- 8–14s — Tap the red button on the vice card, **"I’m feeling it — come here first"** → **"You came here first"** (no full stop). First the gold card **"YOUR PLAN — IN YOUR WORDS"** with his own words quoted back, then the reframe (*"This morning you said who you’d be today: ‘…’. This is the exact moment that meant."*). Then the stakes rows — **gold stroke icons, not emoji**: *[leaf] N days clean. This is the moment that keeps it, or ends it — nothing else does.* · *[wallet] $X already reclaimed by not buying. Falling now spends the streak AND restarts the meter.* · *[bulb] What’s this really about right now — tired, bored, stressed, alone? The urge is usually managing something else. Name that, and it loosens.*
- 14–19s — Tap **"The wave’s passing — I’m good"**. ‹ Curly apostrophes and **no full stop** on the real button — the script’s straight-quoted version with a period is not what is on screen. ›
- 19–27s — Full screen goes dark green-black. 🕊️ **"You came here instead."** Then: *"The wave passed — and you didn’t. Not falling was the whole thing; the feeling goes, this is what stays."* Then a small box, **ONE SMALL REAL THING** — *"When I put this down, I’ll [go for a walk]."* Then: *"Now put me down, Alfy. Go live the next hour — the real one, off the glass. I’m right here if the wave comes back. But you don’t need me right now."*
- 27–32s — Tap **"I'm putting it down."** Screen: **"Go well."** — fades to nothing. Phone goes in pocket, on camera.
- 32–38s — **The Release overlay leaves you on the FIGHT tab, so this needs one more tap: bottom bar → Today** (the first button; there is no control labelled "Home" — the five read Today · Fight · Grow · Money · Soul). Scroll to the **"Your life, woven"** card. Under its eyebrow sits a big count at 52px — **"N woven days"** — and beneath it the headline *"N times, you came here and walked back into your life."*  ‹ **Those are two different numbers and they will not match.** The 52px one counts tended days; the headline counts releases. Don’t write a graphic that assumes they agree. ›  ‹ The Release screen carries the fuller version of the sentence and it is the better-written one: *"N times now, you’ve come here and walked back into your life instead of down the glass."* ›

**VOICEOVER**
"Every other app is measured by how long you stay. So I built the opposite — the only number this thing is proud of. Not time in the app. The times you came in, sorted yourself out, and left. It says it out loud: put me down, go and live the next hour. And then it actually goes away. No 'what's next.' No feed underneath. That's the whole screen."

**ON-SCREEN TEXT**
- "no last page = you never stop"
- "so I built one"
- "'Now put me down.'"
- "the only metric it keeps: times you LEFT"

**THE TURN**
"Go well" fading to a blank screen. No engagement app can ship that frame — it's revenue walking out the door. That's the proof the incentive is different, and you don't have to argue for it, you just show it.

**CTA**
"It's free and there's nothing to buy in it, so I've got no reason to keep you here. If you take one thing from this: decide in advance what the *end* of your phone session looks like. It won't happen by itself."

**CAPTION**
Adam Alter's line stuck with me — a phone has no last page, so we never put it down. So I built a last page. When you get through a hard moment in To Try it doesn't congratulate you and drop you into a feed; it tells you to put the phone down and go live the next hour, then it disappears. The only number it counts is how many times you left. Anti-engagement isn't a bug in this one.
`#dopaminedetox #screentime #mentalhealth #appdesign #buildinpublic #digitalminimalism`

---

## 3 · WHY I REFUSED TO PAYWALL THE SKILLS
**Format: "I built this because" — talking head, then screen**

**HOOK (0–2s)**
Spoken: *"Every app teaches you this in the middle of the crisis. Nobody teaches it to you on a Tuesday afternoon when nothing's wrong."*
On-screen text: **"learn the tool BEFORE the moment"**
Visual: you sitting, not standing. Lower energy than the other videos. This one's a conversation.

**THE PROBLEM**
The techniques that get you through 11pm are the ones you've never once practised at 3pm.

**BEFORE THE TAKE (this script only):**
- **Check what is at the top of the sheet before you roll, and know you cannot clear it.** If you have ever saved your own sentence in lesson 3 it sits in a gold card above the eight, headed **"THE SENTENCE YOU TOLD ME ABOUT"** — your own words, on camera, and it syncs down from the cloud onto a freshly installed phone. There is **no delete control** and a blank save is refused; it can only be OVERWRITTEN, and overwriting marks lesson 3 as picked up (so the gold eyebrow moves to a different row than the one you rehearsed) and then drops you into The Release, which you have to exit. So: read it, and either frame it out or accept it in shot.
- Every lesson’s evidence block ends with a **"Where it comes from:"** line naming the actual primary literature. That is free credibility in frame and your voiceover does not claim it — consider resting on one.

**SCREEN ACTIONS**
- 0–7s — Talking head only. Don't touch the phone yet.
- 7–11s — Screen: Fight tab, **scroll down about 1.5 screens** — the card sits ~1368px down, well below the fold. Below your fight card the order is **The toolkit** → People, not just an app → Add another to the fight. Stop on the one with the gold eyebrow **THE TOOLKIT**. Tap **"Learn the tools — 2 min each"** — the sheet opens headed **"The tools I use with you."**
- 11–18s — Scroll the eight slowly. **Gold line icons, not emoji** — each row is a title with a grey subtitle under it: Riding the wave · Thoughts as weather · Catching the sentence before the slip · Why one becomes five · Why the hard voice loses · Doing it when you don’t feel like it · Action comes first · The need under the urge.  ‹ **The gold "MAYBE START HERE" eyebrow is NOT read from your fight**, in the normal case: it marks the first lesson you have not picked up, in registry order — so on a clean account it sits on **row 1, Riding the wave**. It is fight-derived only if you have reset an abstinence streak in the last two days. And if you have picked up all eight, **no row wears it at all**. ›
- 18–26s — Open **"Action comes first."** Scroll to its evidence block and let the camera sit on it long enough to read: *"Behavioural activation is the strongest-evidenced thing on this list… it performs about as well as full cognitive behavioural therapy for depression."*
- 26–33s — Open **"The need under the urge"** and rest on ITS evidence line:   ‹ **Rehearsing costs you nothing here: OPENING a lesson never marks it.** The italic *"You’ve picked this one up before"* line appears only if you previously tapped that lesson’s own practice button — so open these as often as you like. (It applies equally to "Action comes first" at 18–26s; they behave the same.) ›
- 33–40s — **The honest limit is not at the bottom of the lesson — it is at the bottom of the shelf.** Tap **Back to the toolkit** — which does **not** return you where you were: it destroys the sheet and builds a new one, so you land at the TOP and scroll down again. Then, under the eight: *"These are skills, not treatment… If what you’re facing is bigger than an hour, that deserves a real person, not a better exercise."*  ‹ The last control under it is a button reading **"This is bigger than a skill — point me to real help"**. That is a stronger last frame than the sentence alone. ›

**VOICEOVER**
"There are eight of these. Two minutes each, free, no streak, no percentage, nothing to complete. And the bit I actually care about — every single one tells you how good the evidence for it is. This one's got the best track record on the list, and it says so. And this one — the hungry-angry-lonely-tired thing everyone quotes — it just tells you straight: that's a mnemonic somebody made up in recovery rooms, nobody's ever tested the acronym. Judge it on whether it helps you. I'm not going to overclaim a technique to somebody who's suffering. That's just a nicer way of lying to them."

**ON-SCREEN TEXT**
- "8 skills · 2 min each · free"
- "no streak. nothing to finish."
- "every lesson tells you how strong the evidence ISN'T"
- "'not a tested intervention' — in the app itself"

**THE TURN**
26–33s. Watching an app argue *against* its own feature. Nobody does that, because nobody's incentive allows it. That single screen tells a stranger more about who built it than any founder story would.

**CTA**
"If you never open my app, open the idea: go and learn one of these while you're calm. Behavioural activation. Look it up, it takes ten minutes. It's the one with the receipts."

**CAPTION**
Eight CBT and ACT skills, two minutes each, free — the same ones the app uses with you at 11pm, taught somewhere nothing is happening. The part I'd defend to anyone: each lesson carries its own honest evidence line, including the ones where the evidence is thin. HALT is a mnemonic, not a tested intervention, and the app says so. Overclaiming to someone who's suffering is just a polite way of lying to them.
`#cbt #act #recoverysupport #mentalhealth #buildinpublic #freetools`

---

## 4 · "URGES LAST 15 MINUTES" — WHERE THAT ACTUALLY COMES FROM
**Format: myth-correction**

**HOOK (0–2s)**
Spoken: *"You've heard cravings last 15 to 20 minutes. That number isn't from a study."*
On-screen text: **"15–20 MINUTES"** with a line struck through it.
Visual: you, mid-sentence, no intro. Straight in.

**THE PROBLEM**
You white-knuckle to twenty minutes, it's still there at twenty-five, and now you think you're the exception — so you fold.

**BEFORE THE TAKE (this script only):**
- **Your struck-through "15–20 MINUTES" and the app’s sentence say different numbers.** The app says 15–30, and calls it *"a clinical rule of thumb, not a measured law — yours may be shorter or longer."* Your line is about the number people *hear*, which is 15–20, so both are defensible — but both will be on camera in the same video. Pick one on purpose: either the graphic reads 15–30 to match the screen, or you say out loud that the internet says 20 and the clinical figure is 15–30. Your words, your call.
- **FIXED IN THE APP on 28 Oct 2026 — this reel is now true everywhere.** Four surfaces used to state the window as fact while this lesson called it a rule of thumb: `playTheTape` ("it always does, usually within 20 minutes"), the companion’s OFFLINE step ("Urges crest in 15–30 minutes and ALWAYS pass"), and both branches of the urge door. All four now carry the hedge, and a test holds it. So you can re-route the breath beats through the urge door without tapping through a sentence that contradicts you.

**SCREEN ACTIONS**
- 0–8s — Talking head, direct to camera.
- 8–14s — Screen: Fight tab, scroll down to the **"The toolkit"** card → **"Learn the tools — 2 min each"** → first row, **"Riding the wave"**.  ‹ On an account that has never tapped a practice button it is row 1 AND wears the gold **MAYBE START HERE** tag — so **shoot this beat BEFORE you rehearse 21–28s**, because tapping "Breathe one through now" marks this lesson picked up and moves the tag to another row. ›  Read the top: *"An urge is not a straight line that climbs until you give in. It rises, it peaks, and it comes down — whether or not you feed it."*
- 14–21s — Scroll to the evidence block and hold: *"The 'urges pass in 15–30 minutes' line you hear everywhere is a clinical rule of thumb, not a measured law — yours may be shorter or longer."*
- 21–28s — Tap **"Try the practice — one minute"**, then **"Breathe one through now."** **This launches SETTLE, not Reset** — the label reads **SETTLE**, the cues are **"Breathe in"** then **"Slow out"**, counting **"Round 1 of 8"**. There is no "Sip a little more" / "Long slow out" on this path. Let two full cycles play (about 20s), no talking over them.  ‹ **"Change breath" is on screen throughout the run** — you can pick Reset by name without leaving the Toolkit flow, if you want the cadence you originally wrote. ›
- 28–34s — **There is no 0–10 after-rating on this path — it is deliberately suppressed here.** It ends on *"Rest here a moment. That was a work — small, real, yours."* with a single button, **"I’m ready."** Tap it. Cut.  ‹ To film the 0–10 rating, shoot 21–34s from the urge door instead — and every word of your voiceover, CTA and caption stays true as written. ›

**VOICEOVER**
"The shape is real — up, peak, down, whether you feed it or not. That's the whole reason you can outlast one. The *number* is a rule of thumb from clinical practice, not something anyone measured. And that matters, because if you've been told twenty minutes and you're still standing there at twenty-five, you decide you're broken. You're not. Yours is just yours. So the app doesn't sell you a stopwatch — it gives you something to do with your body while it passes. Two of these. In, sip a bit more, long slow out. That's the fastest way down there is."

**ON-SCREEN TEXT**
- "the SHAPE is real"
- "the NUMBER is a rule of thumb"
- "not a measured law"
- "if it's still there at 25 min — you're not the exception"

**THE TURN**
21s. The app hands you a mechanism instead of a countdown — and it corrected the myth the entire self-help internet repeats, including the version most quitting apps put on their home screen.

**CTA**
"Stop timing it. Next one, just do the breath — in, sip, long slow out — and stop checking the clock. Costs nothing, no app needed."

**CAPTION**
Correcting something I used to repeat: "urges last 15–20 minutes" is a clinical rule of thumb, not a finding. The shape is real — an urge rises, peaks and falls whether you feed it or not. The stopwatch isn't. And the difference matters, because when the timer runs out and it's still there, people decide they're the exception and give in. In · sip a little more · long slow out. Two of those.
`#mythbusting #cravings #recovery #urgesurfing #breathwork #mentalhealth`

---

## 5 · "DOES THIS WORK IF I'M NOT RELIGIOUS?"
**Format: answering a real question a user would ask**

**HOOK (0–2s)**
Spoken: *"Someone asked me this and it's the fairest question I've had: I'm not religious — is this app for me?"*
On-screen text: **"'I'm not religious. Is this for me?'"**
Visual: you, phone face-down on the table in front of you. Pick it up when you switch to screen.

**THE PROBLEM**
You want the practical help, and you're not signing up for someone else's God to get it.

**BEFORE THE TAKE (this script only):**
- **Leave "How much surfaces" on *Full — woven through*.** This is the one that will cost you the whole take: on *Lighter*, every tradition falls back to a generic "Presence / Receive / Let go" and **the dhikr never appears** — so the 30–37s punchline silently dies, on the setting you point the camera at eleven seconds earlier.
- Secular **is** the default, which is what your CTA claims — confirmed in the code.

**SCREEN ACTIONS**
- 0–6s — Talking head.
- 6–11s — Screen: tap the gear top-right → Settings → tap the group row **Faith & meaning** (third down: Preferences · About you · Faith & meaning) to expand it. It shows the current choice on its trailing edge, the way Settings.app writes "On" beside Bluetooth. Show the two **How much surfaces** choices — *Full — woven through* / *Lighter — mostly the systems* — and the tradition options: Christianity · Islam · Hinduism · Buddhism · **Secular / None**.
- 11–16s — Set it to **Secular / None**. A toast names the change in that path’s own vocabulary. Back out to the Soul tab — and **the top of the Soul tab is the best shot in this script**: a still-centre card, which is the one place the app speaks differently per path. More changes than you claim, too: the section header goes "Draw near" → "Steady yourself", and switching to Islam also removes the "Shared threads" row while leaving "A season of fasting" in place.
- 16–23s — Open **Stillness & breath** — the **fifth** row in that group, mint icon, subtitled *"A minute of guided breathing — just you and the breath, no belief required."*  ‹ **Not the row titled "Stillness" directly above it** — on secular that is the practice card and it opens something else. ›  The menu is headed **"Take a breath."** over *"The one work you can always do. Pick what fits right now."* and has **eight** options, not six: Settle · Reset · Steady · Cool it · Wind down · Presence · Lift (*· intense*) · Ride the wave (*· intense*).
- 23–30s — Back (the nav bar reads **‹ Soul**), tap **Reading plans** — the screen is titled **Short plans**. Three: **When fear has the wheel** (7 days) · **When you are flat** (7 days) · **Starting again** (5 days). The footer prints the path’s own label **inline** — *"Written for your path — Secular / None — not translated from someone else’s"* — so it is a live before/after, not a static claim.
- 30–37s — Switch the setting to **Islam** to prove it. The sixth breath row is now **"Dhikr on the breath — Carry the remembrance of Allah on your breath"** where "Presence" was. Tap it — same engine, same paced breathing (8 rounds, 5s in / 6s out, identical) — and the words are now **"Lā ilāha" / "illā Allāh."**

**VOICEOVER**
"Short answer, yes. I'm Catholic, I built it from that, and I'm not hiding it. But there's a dial. Set it to secular and the faith stuff goes — you keep every mechanism: the breathing, the urge tools, the money side, the whole thing. And this bit matters to me: it's not one app with Christian bits switched off. Set it to Islam and the breath prayer is dhikr, in the actual words. Set it to Hinduism, you get So'ham. The reading plans are written five separate times, one per path — not translated from mine. Because handing a Muslim brother the Jesus Prayer while calling it dhikr would make the whole promise a lie at the most private moment in the app."

**ON-SCREEN TEXT**
- "Settings → Faith"
- "Christian · Muslim · Hindu · Buddhist · Secular"
- "secular = every mechanism, none of the scripture"
- "written five times over. not translated."

**THE TURN**
34s. Same breathing engine, tradition's own words. It's the difference between "inclusive" as a marketing word and inclusive as a build cost — and you can see the build cost on screen.

**CTA**
"So — that's a yes. And if you'd rather have none of it, none of it is the default I'd want you on. No sign-up needed to have a look."

**CAPTION**
Best question I've been asked about this app: "I'm not religious, is it for me?" Yes. There's a dial in Settings — secular keeps every mechanism and drops the scripture. And it isn't my version with the Christian bits hidden: the breath prayer becomes dhikr in the actual words, the reading plans are written separately for each path rather than translated from mine. Faith full, never forced. I'm Catholic and I'd still rather you had the honest version than my version.
`#faith #interfaith #secular #mentalhealthapp #buildinpublic #inclusivedesign`

---

## 6 · £/$ FOUND IN MY OWN BANK STATEMENT
**Format: before/after**

**HOOK (0–2s)**
Spoken: *"I imported my own statement into my app to test a feature and it found money I forgot I was spending."*
On-screen text: **"BEFORE"** over the empty Money tab. **The old line this shot was built on — *"No subscriptions tracked yet."* — no longer exists anywhere in the app.** Empty now reads: one row, **"Add a subscription"**, with *"Netflix, Spotify, the gym — anything that leaves every month."* under it, near the foot of the tab. *"Track recurring expenses. Cancel what doesn’t serve you."* only shows once something is tracked and the Subscriptions row is open.
Visual: straight to screen. No face on this one until the end.

**THE PROBLEM**
The £11 a month you cancelled in your head two years ago and never actually cancelled.

**BEFORE THE TAKE (this script only):**
- **This puts your real bank data on camera.** Three of these screens show it, and the found card prints raw merchant strings straight out of your statement. Decide what is in frame before you hit record, not after.
- **It is one take per state.** The BEFORE shot needs an empty subscriptions list and the AFTER needs a tracked one, so to reshoot you have to clear the two keys again — plan the order, or you will be re-importing between takes.
- **The detector itself is measured-true**, which is what the caption claims: driven on a seeded statement it found exactly the 3 planted recurring charges and correctly rejected 6 grocery rows with swinging amounts and 6 coffees with no rhythm.
- The floating orb overlaps the right-hand **Not one** buttons at some scroll positions. Scroll so the row you are tapping is clear of it.

**SCREEN ACTIONS**
- 0–4s — Money tab. Title reads **"Stewardship"** (no full stop). If the tab is empty, tap the **"Also here"** row (*"Debts, bills, subscriptions, budgets and giving"*) first. Then scroll to the foot, under the caps header **ALSO HERE**: with nothing tracked, subscriptions is one blue row, **Add a subscription**.
- 4–10s — Scroll up to the **This month** section (caps header, **THIS MONTH**, no emoji). **The import is three sheets, not one tap:** tap the row **Import a bank statement** → sheet **"Import transactions"** → **Choose CSV file** → pick the export → sheet **"Review import"** (*"N new: X expenses (−$Y), Z income (+$W)"* over a preview of the first 8 rows) → confirm.
- 10–18s — **A flat grey card** appears just above **ALSO HERE** (not gold, no border), with a small blue label at its top: **"FOUND IN YOUR STATEMENTS"** — then *"N charges that repeat like subscriptions — about **$X/year** between them. Not an accusation, just the ones you may have stopped noticing."*  ‹ **That last clause is the one line the app changed on you.** Your voiceover and ON-SCREEN TEXT say *"the ones you might not be choosing any more"*. Either say the screen’s words, or change `src/app/18-money-deep.js` back to yours before filming — your call, not mine. ›
- 18–26s — Each row: name, then `$amount/month · seen 5× · ~$X/yr`, with **Track** and **Not one** buttons. Tap **Track** on one of the **monthly** charges — on a monthly the card figure and the AFTER total agree exactly; on a weekly they differ by about $7. Toast: title **"Tracked"**, body *"<merchant> — about $X a year. Now it is a decision again."*
- 26–32s — **Subscriptions** is now one closed row showing *"$X a month"*. Tap it open. Freeze-frame text: **AFTER** over the list with its total underneath — *"About $X a month, $Y a year."* — and the standing footnote *"Track recurring expenses. Cancel what doesn’t serve you."* below that.
- 32–38s — Your face for the first time, one line to camera.

**VOICEOVER**
"It's not doing anything clever. It looks for a charge that turns up three times or more, for near enough the same amount, on an actual rhythm — monthly, weekly, yearly. Groceries don't survive that test. Random coffees don't survive it. Subscriptions do. And then it doesn't cancel anything or tell me off — the line I wrote for it is 'not an accusation, just the ones you might not be choosing any more.' The toast when you track one says it better than I can: *now it is a decision again.* That's all I wanted. Not less spending. Chosen spending."

**ON-SCREEN TEXT**
- "BEFORE"
- "one CSV import"
- "3+ hits · same amount · real rhythm"
- "'not an accusation'"
- "AFTER"
- "now it's a decision again"

**THE TURN**
The framing at 18s. A money app finds these and shames you into cancelling. This one sits in an app that also knows the vice you're quitting and the reason you started — so it treats a leak like a craving: name it, no lecture, choose again.

**CTA**
"You don't need my app for this. Export your last three months, sort by description, look for anything that appears three times. Do it tonight, it takes ten minutes and you'll find something."

**CAPTION**
Tested the subscription detector on my own statement. It looks for a charge appearing 3+ times, near-identical amount, on a real rhythm — groceries and one-offs don't survive that. It doesn't cancel anything or tell you off. The message when you keep one is the whole point: *now it is a decision again.* Money in this app sits next to the fight and the reason you started, so a leak gets treated like a craving, not a budget failure.
`#moneytips #subscriptions #budgeting #stewardship #buildinpublic #personalfinance`

---

## 7 · THE THING I DO NOW BEFORE I BUY ANYTHING
**Format: day-in-the-life — the feature appears naturally**

**HOOK (0–2s)**
Spoken: *"Right. I want this and I don't need it."*
On-screen text: none for the first 2s — let the shot carry it.
Visual: shot from the hip, in a shop, holding the thing. Handheld, slightly wobbly, real. Not a set-up.

**THE PROBLEM**
Standing in a shop at the exact moment your bank balance stops being a fact and becomes a feeling.

**BEFORE THE TAKE (this script only):**
- **Fill in your "why" first, and it is NOT in Settings.** The *"Why you started"* line at 21–28s — the beat you call THE TURN — renders only when `totry_why` is non-empty. Its editor is **Soul → the "Your Why" row → "Edit my why"**.
- **Open the app once and let it sit five seconds before rolling, on BOTH days.** A companion sheet ("How are you, really?") can arrive 1.2s after a cold launch, and an "I’m here." sheet at 2.6s — either would land in the middle of a day-in-the-life take.
- Theme does not matter for this one (the Release screen carries its own ink). If you do want to set it, the row is **Settings → Theme**, with System / Light / Dark — there is no "Appearance" row.

**SCREEN ACTIONS**
- 0–5s — In the shop. Item in hand. You look at it, put it down, get the phone out.
- 5–9s — Money tab (bottom bar reads **Money**; the screen header reads **"Stewardship"**). The FIRST control on the screen, tapped — and the tab always lands at the top, so no scrolling: a grouped row, **no emoji**, with an **orange 29px tile holding a WHITE octagon-and-X** and a chevron: **"About to buy something?"** / *"Let’s look at it together first — no lecture."*
- 9–14s — Form: **"Before you buy"** — *"No judgement — most of this is just a feeling looking for an exit. What is it, and what’s it cost?"* Type the item into "What is it?" — ‹ **pick a name with no apostrophe.** The saved hold strips apostrophes, so a "Levi’s" named on day one comes back as "Levis" on the day-two card: the same object, spelled two ways across your hard cut. › Type a number in "Roughly how much? ($)" — the placeholder carries your own currency symbol. Tap **Next**.
- 14–21s — **"What's underneath it?"** Five options visible: 😖 Stressed or wound up · 😐 Bored · 😔 Flat or low · 🥳 Actually happy — celebrating · 🤷 I want it and I don't know why. Tap **Bored**.
- 21–28s — Response: *"Boredom is the cheapest trigger there is, and the most expensive to obey. This is the one most worth sleeping on."* Then **The 24-hour hold** panel, and under it your own words: *"Why you started: …"* Two buttons: **Hold it for a day** and **I'm buying it anyway — that's allowed.**
- 28–33s — Tap **Hold it for a day** (the other button reads **"I’m buying it anyway — that’s allowed"**, no full stop). Straight into the 🕊️ Release screen: **"You came here instead."** then *"You stopped before you spent, and named what was actually going on. That’s the whole move."* ‹ **Check what else is on it before the take:** there is also a **"ONE SMALL REAL THING"** panel, and on a device with history a closing line *"N times now, you’ve come here and walked back into your life instead of down the glass."* › Phone in pocket **without tapping** — "I’m putting it down" swaps the screen for "Go well." and clears itself in about 2.3s.
- 33–40s — Hard cut. Next day, kitchen, morning light. Open the app and **scroll Today down about two-thirds of a screen** to the card headed **"You slept on it"** — *"yesterday you held off on [item] (about $180). Still want it? Either answer is fine — the point was deciding it awake instead of in the moment."* Tap **"Nah, it passed"** — the **second of two full-width stacked buttons** ("Still want it" is the filled blue one directly above it, so go by the words, not by position). Toast: *"Still yours — that’s about $X held onto by just waiting a day."*

**VOICEOVER**
"I've stopped pretending this is maths. A spending urge is the same loop as any other one — spike when you decide, crash twenty minutes later, then the guilt, then the next one. So the money bit of the app asks the same question the craving bit asks: what's actually going on. Bored. It's almost always bored. Then it doesn't stop me — look, that button says 'I'm buying it anyway, that's allowed,' because I'm not building something that tells grown adults off. It just asks me to decide tomorrow instead of now. And then it actually comes back and asks."

**ON-SCREEN TEXT**
- "about to buy something?"
- "what's underneath it?"
- "bored. it's always bored."
- "'I'm buying it anyway — that's allowed'"
- "next day →"

**THE TURN**
21s. The line *"Why you started"* — your own reason, pulled from a completely different part of the app, surfacing in a shop. Nothing that's only a budgeting app has that sentence to give you.

**CTA**
"Steal the mechanism, not the app: name the feeling, then decide tomorrow. Seven out of ten of these are gone by then."

**CAPTION**
What I do now instead of buying things. A spending urge runs on the same loop as any other craving — spike, crash, guilt, repeat — so the money side of To Try asks what's underneath it instead of lecturing you about a budget. Then a 24-hour hold, and it comes back the next day and asks. Note the second button: "I'm buying it anyway — that's allowed." I'm not building something that tells adults off.
`#impulsespending #moneymindset #budgeting #dayinmylife #buildinpublic #selfcontrol`

---

## 8 · TWO MINUTES, AND IT SHRINKS UNTIL YOU CAN
**Format: silent screen-record, text only (second one — but faster cuts and a real timer on screen, so it doesn't feel like #1)**

**HOOK (0–2s)**
Spoken: *nothing.*
On-screen text: **"For the thing you've been staring at for three days."**
Visual: the Feeling Door already open, thumb hovering over **"Can't start — frozen, staring at it."**

**THE PROBLEM**
It's not that you're avoiding it. You're sat right in front of it and you cannot make your hands move.

**BEFORE THE TAKE (this script only):**
- **This is the body-doubling script and you are not using the best of it.** At 2:00 the clock reads **"done"** and the line becomes *"That’s two minutes. Still going, or is that enough for tonight?"* with two buttons: **"Two more, with me"** and **"I’m going / done"**. Take the extension once and at 4:00 it says *"That’s four. Whatever happens now, you started — go on without me."* and the extension button is gone — exactly one extension, by design. With #adhd in your hashtags, "go on without me" is the strongest four words in this reel.
- Two more lines appear on their own during the run, at 45s and 95s: *"Still here. Whatever you have done so far is more than the version of tonight where you did not start."* and *"Nearly. Do not tidy it, do not restart it — just keep your hands on it."* If you shoot a longer cut, they are free.

**SCREEN ACTIONS**
- 0–3s — Feeling Door. Tap **Can't start — frozen, staring at it.**
- 3–7s — Form: **"What can't you start?"** — *"Name it in a few words. Naming it is already the first inch."* Type: `the assignment`. Tap **Make it smaller**.
- 7–11s — Card: **"Two minutes. That's the whole ask."** — *"Do the smallest visible piece of 'the assignment' — just enough that it's started."*
- 11–15s — Tap **"Still too big — make it smaller."** → *"Smaller: open it. Put the file, the page or the app on your screen and nothing else."*
- 15–19s — Tap it again → *"Smaller still: stand up and put one object where it needs to be. **That’s it.**"*
- 19–24s — Once more → *"Then just this: sit where you’d do it, for two minutes, doing nothing. **Starting is allowed to be that small.**"*  And underneath, where the "Still too big" button was: *"If even that’s too much today, that’s information about your capacity, not your character. Rest counts."*
- 24–30s — Tap **Start two minutes.** Full-screen, black. **The heading is NOT "You started"** — that sentence lives on the Release screen one tap later. It reads **"STARTING TOGETHER"** in gold caps over a real clock counting **2:00 → 1:59 → 1:58**, and under it, in serif italic and in frame from the first instant: *"I’m here. You don’t have to do it well — just do it while I’m sitting with you."* The button reads **"I’m going / done"**. Let it actually run for four seconds on camera.
- 30–34s — Cut to the desk, laptop open, you working. Timer still visible on the phone beside it — **shoot this inside the two minutes** (the clock runs 120 real seconds from the tap, so 30–34s is comfortably inside it).  ‹ **Keep the screen awake and the app in front.** The countdown is a tick counter, not a clock — it decrements once a second and never reads the time — so it freezes if the phone sleeps or you switch apps, and then disagrees with real time for the rest of the take. ›

**VOICEOVER**
None.

**ON-SCREEN TEXT**
1. "For the thing you've been staring at for three days."
2. "name it →"
3. "too big?"
4. "smaller."
5. "smaller."
6. "smaller."
7. "'that's information about your capacity, not your character.'"
8. "2:00"
9. "(still going, 40 min later)"

**THE TURN**
19–24s. It keeps shrinking the task until it hits *"sit there and do nothing for two minutes"* — and then tells you rest counts if even that's too much. It never once decides you're lazy. Nothing that runs on streaks can afford to say that.

**CTA**
Last frame, text only: *"Free. Or just do this yourself: halve the task until it's stupid, then start."*

**CAPTION**
Being frozen isn't the same as avoiding something, and it doesn't feel like laziness from the inside — it feels like the residue of every time you tried before. So this door just makes the thing smaller. And smaller. Until it's "sit where you'd do it for two minutes, doing nothing." And if that's still too much, it says: that's information about your capacity, not your character. Rest counts. Then a visible two minutes, because two abstract minutes aren't real.
`#adhd #procrastination #executivedysfunction #twominuterule #studytok #mentalhealth`

---

## 9 · BEFORE YOU FIGHT THE URGE — FOUR TAPS
**Format: talking-head then screen**

**HOOK (0–2s)**
Spoken: *"Half the time you're not craving anything. You just haven't eaten since one o'clock."*
On-screen text: **"H · A · L · T"**
Visual: you, kitchen, evening, actually eating something. Talk with your mouth half full if that's what happens.

**THE PROBLEM**
11pm, the pull is enormous, and you're gearing up for a battle of willpower you were never going to win in that state.

**BEFORE THE TAKE (this script only):**
- **Film this on a vice that is NOT in moderation mode and NOT a gambling one.** A third kind removes the route entirely, so check the vice first — the "Wait — am I hungry…" button is not on every vice’s urge sheet.
- **Your VOICEOVER and CAPTION both say "it takes me to tonight’s call".** It does not — it opens a sheet without leaving the Fight tab, which is better and is what the screen will show. Both lines say the same thing, so change both or neither; your words either way.
- ‹ A template-placeholder bug on this exact beat (the sheet printing a literal `{name}` on half of all days) was **found and fixed in the app on 28 Oct 2026** while re-verifying this script. Nothing to check here any more. ›

**SCREEN ACTIONS**
- 0–8s — Talking head in the kitchen.
- 8–12s — Screen: Fight tab → the vice card → red **"I’m feeling it — come here first"** → in the sheet that opens (**"You came here first"**), **third button down**: **"Wait — am I hungry, angry, lonely or tired?"** (cutlery icon, not an emoji).
- 12–17s — **"Before anything else — what's actually going on?"** — *"An urge is often a different need wearing a disguise. Pick whichever is truest right now. More than one can be."* Four buttons: 🍽 Hungry · 🔥 Angry · 🫂 Lonely · 😴 Tired.
- 17–23s — Tap **Lonely.** Response: *"This one matters most."*  ‹ There are FIVE buttons on that screen, not four — Hungry · Angry · Lonely · Tired, and underneath them **"None of these — just stay with me"**. ›
- 23–28s — Tap it. **It does NOT leave the Fight tab** — a sheet opens on the spot: **"Message <name>."** (whoever you have gone longest without contacting), how long it has been, the sentence to actually send, and **"I reached out"**. ‹ "Tonight’s call" still exists, but in Reflect — it is a separate shot, not where this button goes. ›
- 28–34s — Re-open the four (urge door → "Wait — am I hungry…") and tap **Hungry** instead. Button: **Go log something to eat** — and it drops you into the Nourish tab: the calorie ring, and the food search box (*"Search or describe a meal"*) already on screen. One tap and the keyboard is up.
- 34–40s — Re-open the four and tap any one of them. Bottom option on that screen, under "Back": **"Do something for someone else instead"** (two-people icon, not an emoji). It opens a different act each day, rotating through five.

**VOICEOVER**
"Four questions before any clever technique, because if you've had no food, no sleep and you've spoken to nobody all day, no exercise is going to hold. You're not weak in that state, you're empty — different problem, different fix. Here's the bit I couldn't have built any other way: 'lonely' doesn't give me a paragraph about loneliness, it takes me to tonight's call and tells me what to say. 'Hungry' drops me in the food diary. A single-purpose quitting app can only ever hand you advice here. This one can hand you dinner."

**ON-SCREEN TEXT**
- "hungry · angry · lonely · tired"
- "an urge is often a different need in a costume"
- "lonely → the actual person"
- "hungry → the actual food diary"
- "not advice. the next tap."

**THE TURN**
28–34s. "Hungry" opens a food diary. That's the whole thesis of the app in one tap, and it's only possible because body, mind, money and spirit live in the same place. Every rival has to end that sentence with "…so, eat something."

**CTA**
"Do the four next time, before you fight anything. Hungry, angry, lonely, tired. Fair warning — it's usually tired."

**CAPTION**
Four taps before any technique. If you've not eaten since one, not slept, and not spoken to a human all day, no clever exercise is going to hold — that's not weakness, it's depletion, and it has a different fix. What I couldn't do without the whole life in one app: "lonely" doesn't give you a paragraph, it takes you to tonight's call. "Hungry" opens the food diary. Not advice — the next tap.
`#halt #recovery #urges #mentalhealth #wholeperson #buildinpublic`

---

## 10 · A CALORIE TRACKER YOU CAN USE WITH THE NUMBERS OFF
**Format: problem-then-demo (quiet, gentle version — slow this one right down)**

**HOOK (0–2s)**
Spoken: *"Some people can't look at a calorie number without it taking the whole day off them. So I put a switch on it."*
On-screen text: **"numbers on → numbers off"**
Visual: screen only. Calm. No music, or something very quiet.

**THE PROBLEM**
You want to eat properly and the moment you see "1,340 cal left" you're somewhere you spent years getting out of.

**BEFORE THE TAKE (this script only):**
- **In-app voice dictation is gone on iPhone by design.** The old "Say it" beat is now: **More ways to log → Say it**, which focuses the search box and tells you *"Use your keyboard’s mic"* — you then dictate with the iPhone keyboard’s own mic. Film that, or drop the beat.
- **The hunger check moved into a sheet**: **More ways to log → "Am I actually hungry?" / "Six seconds, before you eat."** The old dashed button on the main screen was deliberately deleted.
- **The "4 times this week" line needs three prior taps of the SAME reason inside 7 days.** Tap "Bored" (or whichever you film) three times in the week before the shoot, or the line simply will not render and the beat has no payoff.
- Your CTA and CAPTION say "five-second"; the app’s own subtitle says **"Six seconds, before you eat."** Your words — just know both will be on camera.
- ‹ A real leak on this exact script’s premise — food-search rows and the barcode card printing full calories while "Hide numbers" was ON — was **found and fixed in the app on 28 Oct 2026** while re-verifying this script. The 16–22s payoff line "Still no numbers" is now true on the search path too. ›

**SCREEN ACTIONS**
- 0–5s — **Nourish is not a bottom tab any more: Grow → Nourish, the SECOND row under "Health"** (Train, then Nourish). The ring showing **cal left**, the equation **N base − N eaten = N left** (the last word reads "over" when you are above target), the macro bars.
- 5–10s — Zoom to the small **blue** label top-right of that card — it reads **"Hide numbers"**, not "numbers on". Tap it.
- 10–16s — Everything numeric goes: the equation, the macro figures, the burn line. ‹ **The ring STAYS** — its number becomes a word ("On your way" / "Nourished" / "Fed well") and the coloured arcs remain. Sit on it for two full seconds. › Then **scroll PAST the diary** — the written line of counsel has not taken the numbers’ place on the card; it sits below the diary, where the coaching nudge normally goes.
- 22–30s — **The dashed button is gone.** Tap **More ways to log** → **"Am I actually hungry?"** / *"Six seconds, before you eat."*  — the sheet’s own sub reads *"No wrong answer, no judgement. One honest second before you eat — the thing a calorie count can never tell you."*
- 30–36s — Response: **"Boredom, not hunger."** — *"The mouth just wants something to do. Water or a 2-minute move often scratches the same itch — no shame if you eat anyway."*  Under it: **"Eat anyway — no shame"**, which is the best line on the screen for this reel and the script does not use it.
- 36–42s — Show the pattern line: *"That’s 4 times this week you’ve eaten for this, not hunger. Worth knowing — gently."* ‹ It renders only once that reason has been tapped three times in the last seven days — see BEFORE THE TAKE. ›
- 36–42s — Show the pattern line that appears once it's happened a few times: *"That's 4 times this week you've eaten for this, not hunger. Worth knowing — gently."*

**VOICEOVER**
"One tap, and every number in the diary goes away. You can still log food, still eat properly, still get counsel — you just don't get a figure that ruins your afternoon. And the coach doesn't cheat either: with numbers off it isn't allowed to say the figures back to you. I had that bug, actually. Fixed it. Then this — the thing no calorie counter does, because they only ever ask *what* you ate. Bored, not hungry. It doesn't stop you eating. 'No shame if you eat anyway' is right there in the copy. It just makes you awake to it. And after a few, it tells you gently what the pattern is."

**ON-SCREEN TEXT**
- "one tap"
- "numbers off — still logs, still coaches"
- "'hungry — or something else?'"
- "'no shame if you eat anyway'"
- "4× this week. gently."

**THE TURN**
30s. A food app that responds to *why* you're reaching for the fridge — and lets you go ahead. Impossible for a pure calorie counter: knowing you're bored isn't nutrition data, it's the same emotional read the app uses on cravings.

**CTA**
"If numbers are a problem for you, you're allowed to track without them — in my app or on a bit of paper. And try the five-second question tonight, before you open the fridge."

**CAPTION**
For anyone who can't look at a calorie number without it costing them the day: there's a switch. Numbers off, everything else still works — you can log by voice, you still get counsel, and the coach isn't allowed to say the figures back to you either. Plus the thing no calorie counter does: a five-second "hungry, or something else?" It doesn't stop you eating. "No shame if you eat anyway" is in the copy. It just makes you awake to it.
`#gentlenutrition #foodfreedom #caloriecounting #edrecoveryfriendly #mentalhealth #buildinpublic`

---

## 11 · THE HOUR BEFORE THE MOMENT
**Format: story from a healed place, then screen (the "scar, not wound" one — only shoot this if you can take a careless comment on it)**

**HOOK (0–2s)**
Spoken: *"I used to think it happened at 11pm. It didn't. It happened at half nine when I took my phone to bed."*
On-screen text: **"it doesn't start where you think it starts"**
Visual: you, dim room, sat on the end of a bed or on the floor. Low light, low volume. No cuts for the first eight seconds.

**THE PROBLEM**
By the time you're fighting it, you already lost — the losing happened an hour earlier, in a decision that felt like nothing.

**BEFORE THE TAKE (this script only):**
- **SHOOT 27–34s BEFORE you rehearse 14–22s — or re-save the link right before it.** The panel shows the **most recently saved walk-back across EVERY fight**, so any rehearsal take overwrites what appears in the payoff shot.
- **The walk-back is not on the vice card face.** Nothing on the card opens it; the route is Manage → the plan sheet → "How did I get there?". (The card does carry three rows once the fight has a stage, with "Where you are with this" sitting ABOVE the red urge door.)
- A brand-new fight gives you a clean sheet with no prior chain in it. If you are on demo data, the first fight already holds a seeded link — check what is in the panel before the payoff shot.
- This is the "scar, not wound" one. The shooting order parks it under **"when you’re ready, not before"** for a reason: only shoot it if a careless comment underneath wouldn’t touch you.

**SCREEN ACTIONS**
- 0–9s — Talking head. One continuous shot. Don't fill the pauses.
- 9–14s — Screen: Fight tab → the **open fight card** → **Manage** (sub: "Start date, cost, mode, remove") → **"Your plan — how you want to handle this"** → **"How did I get there?"**, which is already fully on screen (that sheet does **not** scroll — do not go hunting). ‹ With more than one fight, only ONE is a card; the rest are rows under **"Your other fights"**, so tap the row first if the one you want is not open. ›  **"How did you get there?"** — *"Think of the last time it got you — and work backwards. Not the moment itself: the hour before, and the hour before that. What were the small, innocent-looking decisions that quietly put you in the room?"*
- 14–22s — Type the real chain into the box: `stayed up past midnight → took my phone to bed → told myself I’d just check one thing → forty minutes gone`. ‹ It renders as **three lines inside the box and does not overflow** — no scrolling, no dragging. But the field’s grey placeholder is your first three links almost word for word, so either cut away before you start typing or accept that the ghost text pre-empts you. ›
- 22–27s — Second field — its placeholder reads **"Which link could you realistically break next time?"** and disappears the moment you type, so hold on the empty field for a beat first. Type: `phone charges in the kitchen`. Tap **Save this**. Toast: **Saved** · *"That chain is the thing to interrupt — miles earlier than the moment itself."* ‹ The toast title is NOT a big display face — an `!important` rule makes it the same 15px as the sentence under it. Don’t frame for a headline. ›
- 27–34s — Cut. Different lighting, clearly another night. Tap the red **"I’m feeling it — come here first"** on the vice card → **"You came here first."** → **"Stay with me — full SOS"** → tap a location chip (e.g. **"In bed / late night"**) → **"Done early →"** → on step 3 of 3, tap **"Play the tape forward ▶"**. The panel is the LAST block inside that tape, and the tape auto-centres itself when it opens, so it is already in view — you are not scrolling past seven blocks. The panel: **"THE LINK YOU SAID YOU’D BREAK"** — *• phone charges in the kitchen* — *"You worked that out when you were clear-headed. It is still true now."*
- 34–40s — Close the phone. Put it face-down on the kitchen counter, walk out of frame.

**VOICEOVER**
"Marlatt called them seemingly irrelevant decisions. The small, innocent-looking choices that quietly walk you into the room. And you cannot see them from inside the moment — an urge can't see its own runway. So you do it in the calm, on a Tuesday, when nothing's happening. Write the chain backwards. Then pick one link you could actually break. Not the last one — that one's already too late. And then the only part that makes it worth doing: it hands it back to you. Not my advice. My own sentence, from the version of me that was thinking clearly."

**ON-SCREEN TEXT**
- "not 11pm. 9:30."
- "'seemingly irrelevant decisions'"
- "work it backwards"
- "which link could you break?"
- "→ handed back, at the threshold"
- "your own words. not mine."

**THE TURN**
27–34s. Your own sentence, written on a calm Tuesday, arriving on screen at the exact moment you'd have argued with anyone else. That loop — calm you coaching 11pm you — needs an app that holds both, and it's the one thing a chatbot in the moment structurally cannot do.

**CTA**
"Do this on paper tonight if you want. Last time it got you — work backwards an hour. Circle one link. That's the whole exercise, and it's free everywhere, not just here."

**CAPTION**
Something I can only talk about now that it's behind me: the slip never started where I thought. Marlatt called them seemingly irrelevant decisions — the small innocent choices that quietly walk you into the room. You can't see them from inside the moment, so you trace them in the calm and name one link to break. Then the app hands your own sentence back to you at the threshold. Not my advice. Yours, from when you were thinking clearly.
`#relapseprevention #recovery #habits #selfawareness #buildinpublic #mentalhealth`

---

## 12 · SET IT AT DAWN, LAY IT DOWN AT DUSK
**Format: day-in-the-life, two halves of one day**

**HOOK (0–2s)**
Spoken: *"This morning I wrote one sentence. Tonight the app read it back to me."*
On-screen text: **"6:40am"**
Visual: genuine morning. Kettle, curtains, bad hair. Do not tidy the room.

**THE PROBLEM**
You start the day meaning something, and by 9pm you couldn't tell anyone what it was.

**BEFORE THE TAKE (this script only):**
- **Shoot the night half BEFORE midnight.** Both evening cards are keyed to today’s DATE, not the hour — after 00:00 the morning’s sentence and the chips are gone and cannot be recovered. A "two halves of one day" reel has to be one real day.
- **The morning is ONE TAKE.** The tap that completes it locks it for the day, and the intention is read from the field **at that tap and never again** — a blank box at that instant means the evening has nothing to read back and the second half has no payoff.
- **There are no dawn or dusk skins any more.** Both daypart washes were deliberately removed, so do not frame either hero for a sunrise or a sunset wash; the light has to come from your room.
- **Your ON-SCREEN TEXT, THE TURN and the CAPTION all say "The day you actually lived".** That string no longer exists on screen (see 31–37s). Your words — but the graphic will not match the card, so decide before you cut.
- Both evening cards are hidden until they have something to show: the recall needs a morning intention, the evidence card needs things logged during the day.

**SCREEN ACTIONS**
- 0–4s — Morning, real. Timestamp **6:40am** on screen. Phone in hand.
- 4–9s — Soul tab → **Morning.** ‹ **There is no "dawn hero" any more** — the daypart skin was deliberately removed, so do not frame for a sunrise wash. › Hero: **"Set your intention"** — *"Before the world starts pulling, choose who you’ll be in it. Take it at your own pace — there’s no wrong way."*
- 9–13s — Tap **"Begin with a breath."** One cycle of the orb expanding, then out.
- 13–17s — **"How did you sleep?"** — one tap. A readiness line appears underneath about what that means for today.
- 17–22s — **"My intention for today"** — type one real sentence. Not a slogan. Something like `be patient with mum today`. ‹ **ONE TAKE.** The tap that completes the morning locks it for the day, and the intention is read from the field **at that tap and never again** — so a blank box at that moment means the evening has nothing to read back, and the whole second half of this reel has no payoff. ›
- 22–25s — Hard cut to night. Timestamp **9:55pm.** Different light, lamp on. ‹ **Shoot this before midnight.** Both evening cards are keyed to today’s DATE, not to the hour — after 00:00 the morning’s sentence and the chips are gone and cannot be recovered. ›
- 25–31s — **Soul tab → Reflect** (or, after 5pm, the **"Reflect on today →"** button already sitting on Today). It lands with the **Evening** chip already lit — Evening | Journal | Goals | Weekly — so it is ONE tap, not two. ‹ **No "dusk hero" either**; the daypart skin is gone here too. ›
- 31–37s — The next card down. ‹ **Both of this beat’s quoted strings are gone**, deliberately: the eyebrow **"THE DAY YOU ACTUALLY LIVED"** was cut as one of the loudest generated-looking things in the app, and the footnote *"However it felt, this is real. You showed up."* was cut because it repeated the reassurance four lines above it. › It now reads eyebrow **"Your day"**, then the chips drawn from everything logged across the day, then **"Drawn from what you logged today."**  ‹ The card above it closes with *"Did you live it? No score — just honesty. Carry what’s true into tomorrow."* — which is the better line for THE TURN than either of the two you lost. ›
- 37–43s — **"One win from today"** and **"One thing to release."** Type both, short. Screen off. Lamp off.

**VOICEOVER**
"Morning takes about three minutes. Breath, how I slept, one honest sentence about who I'm trying to be today. Then the day happens and I forget it completely, like everyone does. And tonight — there it is. My own sentence, at the top of the evening. No score. It just asks whether I lived it. And then this card, which is the one I actually needed and didn't know I needed: the day I actually lived, pulled from everything the app already knows. Because on the days it feels like I did nothing, that list says otherwise. And it's not encouragement — it's evidence."

**ON-SCREEN TEXT**
- "6:40am — one sentence"
- "…12 hours…"
- "9:55pm"
- "'This morning you set…'"
- "'The day you actually lived'"
- "however it felt — this is real"

**THE TURN**
31–37s. "The day you actually lived," assembled from training, food, the fight, prayer, money — the whole day, on the night you're convinced you wasted it. No single-purpose app has enough of your life to build that card. That's the entire reason the app is one app.

**CTA**
"You don't need any of this to try it. Write one sentence in your notes tomorrow morning, and read it before you sleep. That's the whole loop."

**CAPTION**
One day, both ends. Morning: a breath, how I slept, one honest sentence about who I'm trying to be. Then twelve hours where I forget it entirely, like everyone does. Evening: my own sentence back at the top of the page, no score, just — did you live it. And the card I didn't know I needed: "the day you actually lived," built from everything already logged, for the nights you're sure you did nothing. Not encouragement. Evidence.
`#morningroutine #eveningroutine #dayinthelife #intention #reflection #buildinpublic`

---

## SHOOTING ORDER (so you're not staring at twelve)

Batch these — one screen-record session, one talking-head session, and two you have to catch in real life.

| Shoot together | Scripts | Why |
|---|---|---|
| **Session A — screen only, ~40 min** | 1, 8, 6, 10 | No face, no lighting, no nerves. Ship one of these first. |
| **Session B — talking head + screen, one sitting, same shirt is fine** | 3, 4, 5, 9 | Four hooks back-to-back, then all the screen b-roll after. |
| **Catch in the wild — no scheduling** | 7 (next time you're in a shop), 12 (any real morning + that same night) | These only work if they're actually real. Don't stage them. |
| **When you're ready, not before** | 2, 11 | 2 is the thesis video — worth being rested for. 11 is the scar one: only shoot it if a careless comment underneath wouldn't touch you. |

**Post #1 should be script 1.** Silent, no face, no voice, 34 seconds, and it shows the single most distinctive thing in the app. If it goes nowhere you've lost forty minutes and learned the format. If it lands, you have eleven more ready.

**Two rules from the playbook that apply hardest to these twelve:** every CTA above gives the mechanism away free so the video still helps someone who never installs anything — that's what stops a tutorial being an advert. And none of them claims a transformation, promises a timeline, or announces who you're becoming. They report what the thing does, in past tense, and let people draw their own conclusion.
