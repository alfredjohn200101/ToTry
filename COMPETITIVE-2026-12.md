# What competitors added since October, and what is worth bringing in

9 December 2026

**How to read this**
- The search covered 1 August to 9 December 2026. Anything marked **new** shipped after the last competitive read on 26 October.
- All dates are 2026. App Store pages leave the year off, so it was worked out from the order of releases.
- Code locations are in `src/app/` unless they name `shell-head.html`.

## The short version

The biggest change since October is AI. Seven apps (Hevy, Strava, Cronometer, YNAB, Monarch, Copilot and Up) now let people hand their data to ChatGPT or Claude, and three money apps built an assistant that speaks first. ToTry already has a coach that reads the whole person after one consent, so those connectors stay out: they would send private data somewhere the privacy policy does not cover. Most of the rest, ToTry either already has or has ruled out on purpose, and none of it is a reason to hold up the App Store build. The best things to bring in are small:
- make the subscription finder catch app-store charges and yearly renewals
- say a person's own words back to them on the urge screen
- let a fight be a break until a date they choose
- finish the half-built pieces for the four traditions other than Christianity

Three are timely: the year in review (offered 27 to 31 December) could end with an intention, Advent is under way, and Ramadan 2027 starts around 8 February.

## Worth building

The ranking is: what it does for a person, times how well it fits ToTry, divided by the effort. Where the effort is the same, anything that protects someone or keeps a promise the app already makes comes first.

### Do first (small)

| # | What | Who shipped it | What it would do for a person here | Effort | Source |
|---|---|---|---|---|---|
| 1 | Make the subscription finder catch subscriptions that share a merchant, and yearly ones | Monarch, rebuilt Recurring, 30 Nov (new) | Two app-store subscriptions billed under one name (say $2.99 and $14.99) are both missed today. A yearly renewal needs about two years of statements before it is found. Split one merchant's charges by amount, and accept a single earlier charge about a year back. The offer-and-decline card stays the same. | Small | [Monarch blog](https://monarch.com/blog/november-product-update) |
| 2 | Say their own "sentence it uses on you" on the urge screen | Freedom, custom block message, 19 Oct | The toolkit promises "I'll keep it and say it back when it turns up", and nothing says it back. Show it beside their why at the moment of the pull. No new data needed. | Small | [Freedom release notes](https://support.freedom.to/en/articles/7020261-freedom-for-ios-release-notes) |
| 3 | Let a fight be "a break, until a date I choose" | I Am Sober, 30-day alcohol-free tool, 18 Nov (new) | Someone who wants a month off drinking does not have to call it quitting forever. It reuses the alcohol timeline already written up to day 30. At the end the app asks a calm question rather than passing a verdict. | Small | [App Store](https://apps.apple.com/us/app/i-am-sober-sobriety-counter/id672904239) |
| 4 | A Feeling Door chip: "A thought won't leave me alone" | How We Feel, start from a thought, about 9 Dec (new) | This is for the person at 11pm with a loud thought and no word for the feeling. Offer common thoughts as taps. Each leads to a feeling the door already handles, or to the companion's help for stepping back from a thought. Anything typed goes through the companion's existing crisis check. | Small | [App Store](https://apps.apple.com/us/app/id1562706384) |
| 5 | The companion waits for a burst of messages, and can read replies aloud | Wysa, 13 Aug | People in distress type in bursts, and today each fragment gets its own reply. Fold the burst into one turn, but still crisis-check each message on its own. Add a Listen button using the voice already in the app. | Small | [App Store](https://apps.apple.com/us/app/id1166585565) |
| 6 | When her logged cycles turn irregular, say so and point to a GP | Flo, perimenopause clinic, 3 Dec (new, select US users) | Irregular cycles now just read as "rough" or "Unclear". Say it plainly and hand her to a GP through the healthdirect finder the app already has. No clinic, no diagnosis, and nobody new sees her data. | Small | [FemTech Insider](https://femtechinsider.com/flo-health-acquires-elektra-launches-virtual-perimenopause-care/) |
| 7 | Help find a real local community through the phone's Maps | Plum Village, sangha finder, 12 Nov (new) | One row under "Your community" opens Maps on a plain search: mosque, Buddhist temple, church or Hindu temple. It points beyond the app, sends no location, and favours no single group's directory. | Small | [App Store](https://apps.apple.com/us/app/-/id1273719339) |
| 8 | Passages matched to a feeling, and Listen, for all five traditions | Bible Chat, feeling-to-chapter and new reader, 27 Oct (new) | Today only Christians get a passage matched to a feeling, and only the Bible reader has Listen. Send the other four traditions' feeling chips to their own bundled lines. Add Listen to the Qur'an, Gita, Dhammapada and Meditations readers, reading the English translation only. Also highlight the sentence being read. No voice input. | Small | [App Store](https://apps.apple.com/us/app/-/id6448849666) |
| 9 | End the year in review with one intention | Stoic Wrapped, about 3 Dec (new) | The review already offers itself from 27 to 31 Dec. A last step would save one intention for next year into their yearly goal. Leave out the guess-your-totals game and the badge. Timely. | Small | [App Store](https://apps.apple.com/us/app/id1312926037) |
| 10 | Small acts of kindness for Advent and each tradition's season of giving | Bible Chat, Advent door, 1 Dec (new) | Small acts for someone else already exist, but a person only meets them in the middle of an urge. Offer them as an optional seasonal line, with no daily door and no badges. Advent is under way now. | Small | [App Store](https://apps.apple.com/us/app/-/id6448849666) |
| 11 | A quiet line before Ramadan and Lent | Athan, Ramadan 2027 prep, 28 Nov (new) | Ramadan 2027 starts around 8 February, and the app says nothing until day one. Add one line the person can choose to open in the weeks before (Sha'ban for Ramadan, the days before Ash Wednesday for Lent): make up missed fasts, plan suhoor protein, set an intention. No good-deed tally and no countdown on Home. | Small | [App Store](https://apps.apple.com/us/app/id505858403) |
| 12 | Give interest and bank fees their own category | YNAB, 7 Oct | An imported interest charge lands in "Other" today, counts as spending, and can turn a budget red. Keep it out of budgets and mention it once, as part of what the debt costs, on the debt card where that is already discussed. | Small | [YNAB release notes](https://www.ynab.com/release-notes) |
| 13 | Let Bible chapter text grow with iOS Text Size | YouVersion, accessible verse numbers, 14 Oct | Someone who turns up Text Size gets bigger text everywhere except the Bible chapter itself. It is a two-line fix. Skip red letters. | Small | [App Store](https://apps.apple.com/us/app/bible/id282935706) |
| 14 | Make the weekly rest card follow the person's tradition | Hallow, a routine per weekday, 15 Oct | The rest card shows on Sunday for everyone, including Muslims, whose day is Friday. Let it follow their tradition and offer that day's practice. No seven-routine editor. | Small | [App Store](https://apps.apple.com/us/app/hallow-prayer-meditation/id1405323394) |
| 15 | A separate switch for the two AI writes nobody asked for | Stoic, per-feature AI controls, 16 Nov (new) | Someone could keep the coach and still stop the morning sentence and the weekly read. ToTry already has an on-device fallback and a sheet showing what gets sent. No usage meter is needed, because the app is free. | Small | [App Store](https://apps.apple.com/us/app/id1312926037) |
| 16 | Offer the matching reading plan at the moment it fits | YouVersion, personalised Discover, 12 Nov (new) | "Starting again" the morning after a slip. "When fear has you" after an anxious check-in. Offered once and worked out on the phone. No endless feed. | Small | [App Store](https://apps.apple.com/us/app/bible/id282935706) |
| 17 | "Send to someone" on a journal entry | Daylio, 24 Nov (new) | Turns a hard day into a message to a real person. Their own words go out unchanged through the phone's share sheet. They can pick from Your few, and it counts as a reach-out. Nothing is uploaded. | Small | [App Store](https://apps.apple.com/us/app/id1194023242) |
| 18 | Point the scrolling fight at iOS Screen Time limits | Apple, iOS 27 Screen Time, 14 Sep | If adults can set limits by category and by time of day on their own phone, one line gives them a real, phone-level way to hold their line. Check on an iOS 27 phone first, because Apple describes it for parents. | Small | [Apple Newsroom](https://www.apple.com/newsroom/2026/09/apples-new-child-safety-features-now-available/) |
| 19 | An optional reason for each habit | Bearable, 9 Sep | Saying a habit's own reason back on the day they are about to skip it is counsel, not tracking. It is a new free-text box, so it needs a crisis check, and the same day it needs adding to the test that checks every typed box shows real help. | Small | [App Store](https://apps.apple.com/us/app/id1482581097) |
| 20 | Undo a bank statement import | Monarch, undo after bulk edits, 30 Nov (new) | Loading the wrong file today means deleting rows one at a time, each with its own confirm. One undo removes exactly what that import added, and syncing cannot bring the rows back. | Small | [App Store](https://apps.apple.com/us/app/monarch-budget-track-money/id1459319842) |
| 21 | Make the see-through top and bottom bars solid when iOS Reduce Transparency is on | Cronometer, 30 Nov (new) | The blurred header and tab bar stay readable for people who turn that setting on. | Small | [App Store](https://apps.apple.com/us/app/cronometer-calorie-counter/id1145935738) |
| 22 | "Prefer not to say" for sex, and a Home row for an unfinished workout | Google Health 5.13, 20 Nov (new) | Once a sex is chosen it cannot be cleared, so the calorie calculator never goes back to asking. An unfinished session is kept in Train, but nothing on Home mentions it. Add one quiet row: "Session still open: finish it or let it go". | Small | [Droid Life](https://www.droid-life.com/2026/11/20/11-big-changes-arrive-in-new-google-health-update/) |
| 23 | Ask about minutes per session and equipment when suggesting a split | MacroFactor Workouts, 30 Sep and about 3 Dec (new) | Ask whether they train at a gym, with dumbbells, at home or with bodyweight only, and how long they have. The plan then fits a real week. Skip the video library. | Small | [App Store](https://apps.apple.com/us/app/macrofactor-workouts-tracker/id6737156524) |
| 24 | Record each deposit to a savings goal, with a date | Up, Saver Insights, 20 Oct | The goal can then say what they have done, in words: "You have put $340 by since August, most of it in the week after payday." Debt payments already work this way. | Small | [Up blog](https://up.com.au/blog/saver-insights/) |
| 25 | "Make a card" from every place people pick verses | Hallow, verse sharing, 4 Nov (new) | Cards exist, but not on kept-verse rows, in the chapter reader or on search results. One button on each kept-verse row covers all five traditions. | Small | [App Store](https://apps.apple.com/us/app/hallow-prayer-meditation/id1405323394) |
| 26 | This year's best, as one quiet line | Hevy, yearly personal records, 28 Nov (new) | Someone older, back from injury, or starting again after a slip sees real progress when their all-time numbers are out of reach. No badge. | Small | [App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350) |
| 27 | A typed "what I've already got" line in the fuel plan | MyFitnessPal, fridge scan, 1 Dec (new) | The plan cooks around what is already at home. Typed rather than a photo, because every new way of sending a photo has to be added to both privacy copies and the consent sheet. | Small | [App Store](https://apps.apple.com/us/app/myfitnesspal-calorie-counter/id341232718) |

### Next (medium)

| # | What | Who shipped it | What it would do for a person here | Effort | Source |
|---|---|---|---|---|---|
| 28 | A declared "on a GLP-1" state | MyFitnessPal, GLP-1 support, 18 Aug | Someone on a GLP-1 eats little by design, so the app's low-intake eating-disorder check will misread them. Change how the check reads them, but never switch it off: protein and fluids matter, and side effects go to the prescriber. It is not a dose tracker. | Medium | [App Store](https://apps.apple.com/us/app/myfitnesspal-calorie-counter/id341232718) |
| 29 | Perimenopause and after menopause, chosen by her | Apple Health, iOS 27 cycle tracking, 14 Sep | A woman in her late forties now gets wrong or "unknown" phase guesses. Let her say where she is, never guessed by the app. That stops the phase guessing, swaps the food, training and sleep lines, and tells the coach. If she logs bleeding after menopause, show a calm "worth seeing your GP soon" line with a real number. | Medium | [Apple Newsroom](https://apple.com/newsroom/2026/09/apple-advances-health-and-fitness-capabilities-using-apple-intelligence/) |
| 30 | Plain form tips for the most-used lifts | Strava, guided strength, about 15 Oct | Every "how to do it" tap now says "No reference for this one", because both free sources died. Write one or two tips per lift in the house voice, the way the warm-up already does. | Medium | [bike-magazin](https://www.bike-magazin.de/en/training/fitness/new-feature-strava-brings-guided-strength-training-sessions-to-the-app/) |
| 31 | Give the coach a one-line summary of the person's money | Copilot, Money Assistant, 27 Oct (new) | The suggested question about clearing debt asks the coach to answer "based on my actual income and spending", which the coach is never given. After an import, give it money in, money out and the biggest cost they can change. Also offer last month's real spending as an editable starting budget. Only when they ask. | Medium | [Copilot](https://www.copilot.money/dispatch/meet-your-money-assistant) |
| 32 | Set tonight's limit; raising it later takes a pause and a sentence | ScreenZen, settings lock, 6 Sep | Fixing your own limit before the night starts is real help. In "Keeping it in check" mode, raising it mid-evening takes a 90-second pause and a sentence in their own words. Nobody is told, and there is no accountability partner. | Medium | [App Store](https://apps.apple.com/us/app/-/id1541027222) |
| 33 | A 7-day experiment for sleep | Oura, Advisor plans, 3 Nov (new) | Pick one small change (a wind-down, morning light, phone out of the bedroom) and tick it yes or no on Home. On day seven, read in plain words what moved in their own sleep, urges and mood. The AI only drafts the options and the comparison is simple sums. It ends by itself, with no streak. Keep Oura's refusals: no diet, weight-loss or medication plans. | Medium | [Oura blog](https://ouraring.com/blog/personalized-plans-with-oura-advisor/) |
| 34 | A cycle summary to take to a GP | Clue, Doctor's Report, 25 Nov (new) | One page of her own cycle lengths, how much they vary, flow and symptoms. Made on the phone and opened in her share sheet. Free, stays on her phone, no diagnosis. | Medium | [App Store](https://apps.apple.com/us/app/id657189652) |
| 35 | A one-page summary of what they logged, to print or share | Google Health Guardian, 24 Sep; Daylio PDF export, 20 Aug | Sleep, mood, urges, weight trend and recent weekly reads, plus a readable journal. Made on the phone for them to print or share. It points them to a real person. Leave out the sensor trends. | Medium | [Google blog](https://blog.google/products-and-platforms/products/google-health/health-guardian-features-live/), [App Store](https://apps.apple.com/us/app/id1194023242) |
| 36 | "Away until [date]" | Opal, Vacation Mode, 12 Oct | Someone going phone-free on holiday now gets reminders, then three "the door is still open" nudges. One switch holds them all and comes back on by itself. It must also tell the server that sends reminders, or web reminders keep coming. | Medium | [App Store](https://apps.apple.com/us/app/id1497465230) |
| 37 | Point out a price rise, a free trial that started charging, or a double charge | Rocket Money, Rowan, 25 Aug | Shown in the existing "Found in your statements" card, worked out without AI, and the person decides. No agent that messages first, cancels or contacts companies. | Medium | [Rocket Money](https://www.rocketmoney.com/learn/personal-finance/what-is-rowan) |
| 38 | Flag "this hurts" on a body part | Hevy, injury management, 6 Aug | Exercises that use that part carry a quiet note until the flag is cleared. If it is still flagged after about two weeks, point them to a physio or GP rather than training around pain forever. Suggest lighter recovery weeks when readiness is low, not on a fixed schedule. | Medium | [Hevy community update](https://www.hevyapp.com/community-updates/october-26/) |
| 39 | One sentence when something drifts from their own normal | Bearable, personal baselines, 9 Nov (new) | After about four weeks of data, say when sleep or mood has dropped below their usual. A sentence, never a chart band or a number to beat. | Medium | [App Store](https://apps.apple.com/us/app/id1482581097) |
| 40 | A worship event type with an optional reminder | YouVersion, church events, 21 Aug | A reminder before their own Mass, Jumu'ah or satsang, named in their tradition, using the reminders the app already sends. The week plan can avoid putting training on top of it. No church feed. | Medium | [App Store](https://apps.apple.com/us/app/bible/id282935706) |
| 41 | A small set of authentic duas, each with its source | Athan, duas refresh, 14 Oct | Words from their own tradition for the moments the Feeling Door meets (anxiety, grief, anger, before sleep), instead of words an AI wrote. Each new devotional text must be run through the crisis check first. | Medium | [App Store](https://apps.apple.com/us/app/id505858403) |
| 42 | Photograph a nutrition label to make a custom food | MacroFactor, label scanner, 25 Aug | When a barcode is in no database, they do not have to type the numbers in by hand. It is a new way of sending a photo, so the privacy copies and the photo-count check change in the same release. It is already on the plan for after launch. | Medium | [App Store](https://apps.apple.com/us/app/macrofactor-macro-tracker/id1553503471) |
| 43 | Sort the "Other" rows by payee after an import | YNAB, batch filters, 23 Nov (new) | Choose a category once for each payee, and the app remembers it for the next statement, instead of forty single edits. A one-off tidy-up, not a daily queue. Ship it together with the import undo (#20). | Medium | [YNAB release notes](https://www.ynab.com/release-notes) |
| 44 | Paste a workout from a whiteboard or paper log | Strava, strength logging, 4 Nov (new) | They get an editable draft of their sets. AI is used only to read the messy text. No voice and no photo. | Medium | [App Store](https://apps.apple.com/us/app/strava-run-bike-walk/id426826309) |
| 45 | Let a person hide a part of life they do not use from Home | Google Health 5.14, 4 Dec (new) | For example, money stops appearing on Home but still counts when the app reads the whole person. Not a drag-and-drop dashboard. | Medium | [Digital Trends](https://digitaltrends.com/phones/google-health-5-14-metric-search-today-tab) |
| 46 | Lectio Divina, novenas and the Divine Mercy chaplet | Bible Chat, Catholic Living, 7 Aug | These sit beside the rosary. Lectio Divina would be a slow-reading mode over passages already in the app, so each tradition gets its own form. A novena would be a private nine-day intention with no streak. | Medium | [App Store](https://apps.apple.com/us/app/-/id6448849666) |
| 47 | Keep Bible chapters on the phone once read | Bible Chat, offline reading, 14 Aug | Someone reading on a train, or in a church with no signal, hits a wall today. Also offer "keep this book" for the free, out-of-copyright translations. Check the ESV's terms before storing its text. | Medium | [App Store](https://apps.apple.com/us/app/-/id6448849666) |
| 48 | A year-to-date line under a month that ran over | Monarch, year-to-date budget, 30 Nov (new) | "October ran over, but across the year Food is $40 under what you planned." Only shown when there are enough months for it to be true. No year-long grid of red. | Medium | [Monarch blog](https://monarch.com/blog/november-product-update) |

### After launch (work in the iPhone app itself)

The competitive plan rates widgets, Siri and the Watch as worth nothing before there are users.

| # | What | Who shipped it | What it would do for a person here | Effort | Source |
|---|---|---|---|---|---|
| 49 | A Home Screen or Lock Screen widget that opens the Feeling Door | Opal, widgets, 22 and 26 Sep; Daylio, calendar widget, 10 Sep | "Something's pulling at me" one tap away at 11pm. No streak and no count. | Medium to large | [Opal App Store](https://apps.apple.com/us/app/id1497465230), [Daylio App Store](https://apps.apple.com/us/app/id1194023242) |
| 50 | One shortcut: "Open the Feeling Door" | one sec, one-tap setup, 14 Sep; Stoic, Siri and Shortcuts, 14 Sep | The person can attach it to their own "when Instagram opens" automation, set up in one tap, and can always carry on into the app. Siri must never read or search the journal, which sits behind Face ID. | Medium to large | [one sec App Store](https://apps.apple.com/us/app/id1532875441), [Stoic App Store](https://apps.apple.com/us/app/id1312926037) |
| 51 | An adult-content filter the person sets for themselves, through Screen Time | Freedom, 16 Nov (new) | It stays on the phone and needs no VPN. Its button opens the Feeling Door. Turning it off takes a short pause and a sentence, and nobody is told. It needs Apple's Family Controls permission, which has its own approval queue: worth joining early. | Large | [Freedom release notes](https://support.freedom.to/en/articles/7020261-freedom-for-ios-release-notes) |
| 52 | If a Screen Time block screen exists, its button opens ToTry's breathing, a lesson or the Feeling Door | ScreenZen, Practice, 6 Sep | It reaches the moment the thumb opens a feed. Never a currency of earned opens. | Large | [App Store](https://apps.apple.com/us/app/-/id1541027222) |
| 53 | A place the person names brings back their limit | Opal, location rules, 30 Nov (new) | Walking into the pub or the TAB brings back the limit or the if-then plan they wrote. The place stays on the phone and is never synced. It needs "Always" location access and a strong reason for App Review. | Large | [App Store](https://apps.apple.com/us/app/id1497465230) |
| 54 | Log a feeling from the Apple Watch, by tapping only | Daylio, Watch logging, 30 Oct (new) | A chip on the wrist logs a feeling or opens the Feeling Door on the phone. No dictation until the crisis check can handle speech without punctuation. | Large | [App Store](https://apps.apple.com/us/app/id1194023242) |

## Already in ToTry

Competitors shipped these after or around the October read, and ToTry already does them.

| Their feature | Who, when | Where it lives in ToTry | Note | Source |
|---|---|---|---|---|
| Hide the AI Coach | Google Health, 14 Aug | `aiConsent`/`aiOff`/`toggleAICoach` `03-person.js:1733-1800`; morning card `25-soul.js:678`; companion opens only at real thresholds `04-fight.js:2801` | ToTry goes further: nothing is sent until the person says yes. Its switch is all or nothing (see #15). | [Droid Life](https://www.droid-life.com/2026/08/14/google-health-update-lets-you-get-rid-of-the-coach/) |
| Daily Readiness score | Apple Watch, Sep | `computeReadiness` `19-workout.js:739`; Home card from day 3 `31-nextstep.js:284` | Works without a watch. Apple's needs a new one. | [Apple Support](https://support.apple.com/en-au/128112) |
| Log a meal by photo or chat; coach memory | Google Health, by 12 Oct | `handleMealPhoto` `14-nourish.js:1139`; `estimateMealMacros` `:1854`; `maybeUpdateCoachMemory` `03-person.js:3530` | | [Google blog](https://blog.google/products-and-platforms/products/google-health/fitbit-google-health-updates/) |
| Ask an AI about your Strava activities | Strava, Sep (single source) | `stravaCtx` `03-person.js:1522-1524`; merged in `:588-594` | Sending data out to an outside AI stays refused. | [the5krunner](https://the5krunner.com/2026/09/15/strava-september-update/) |
| Claude connector; send a workout to ChatGPT or Claude | Hevy, 20 Nov (new); 3 Sep | `importHevyRoutines` `37-hevy.js:57`; `pushRoutineToHevy` `:146`; `generateGoalRoutine` `22-train-deep.js:2344` | Same refusal of the outward connector. | [App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350) |
| ChatGPT and Codex plugin | Cronometer, 9 Nov (new) | `lifeStateBrief` `03-person.js:862`; consent sheet `:1700-1738` | Same refusal of the outward connector. | [Cronometer blog](https://cronometer.com/blog/cronometer-updates-whats-new-improved) |
| Phone out of the bedroom (Brick Night, $129 device) | Brick, 22 Oct | `openWindDown` `04-fight.js:1721`, first step `:1731`; quiet hours `02-native.js:608-618` | | [The Gadgeteer](https://the-gadgeteer.com/2026/10/29/brick-night-blocks-selected-apps-inside-a-bluetooth-zone/) |
| Waiting Room tasks before giving in | Opal, 24 Nov and Dec (new) | SOS `startLiveIntervention` `04-fight.js:1159`; HALT `05-moment.js:1065`; breath `:1765`; two-minute start `:1168` | ToTry teaches a real skill instead. Brain games stay out. | [App Store](https://apps.apple.com/us/app/id1497465230) |
| A daily screen time goal | ScreenZen, 6 Sep | Keeping-it-in-check `09-fight-deep.js:1321-1327`; Just watching `:795-805` | A whole-day budget treats every minute on the phone as the enemy, so it stays out. | [App Store](https://apps.apple.com/us/app/-/id1541027222) |
| Pair a cue with something to do instead (Halo) | ScreenZen, 6 Sep | Habit anchoring `10-habits.js:535-560`; `nextSmallThingHTML` `06-train.js:396` | | [App Store](https://apps.apple.com/us/app/-/id1541027222) |
| Reasons tab | I Am Sober, 28 Sep | Your Why tab `shell-head.html:4753-4761`; `saveWhyEdit` `25-soul.js:389`; "Remember why" `04-fight.js:1180-1191` | See cheap wins below. | [App Store](https://apps.apple.com/us/app/i-am-sober-sobriety-counter/id672904239) |
| Custom intentions | one sec, 30 Aug | If-then plans `05-moment.js:143-200`; daily pledge `04-fight.js:623-631` | | [App Store](https://apps.apple.com/us/app/id1532875441) |
| Monthly calendar of sober days | I Am Sober, 21 Sep | Show-up heatmap `23-evening.js:724-729`; 30-day count `09-fight-deep.js:801` | Do not build a per-fight "sober days" calendar: a day with no logged slip is not an act. | [App Store](https://apps.apple.com/us/app/i-am-sober-sobriety-counter/id672904239) |
| Pray for a named person each day | Hallow, 10 Nov (new) | `openBlessing` `05-moment.js:1306-1356`; evening `23-evening.js:1454`; "Bless your people" `shell-head.html:4592` | In the person's own tradition's words. | [App Store](https://apps.apple.com/us/app/hallow-prayer-meditation/id1405323394) |
| Streak protection | Bible Chat, 22 Aug | `_lifeHappenedNotSlip` `04-fight.js:1466-1495` | ToTry's grace is not rationed by the month. | [App Store](https://apps.apple.com/us/app/-/id6448849666) |
| Who can see your highlights | YouVersion, about 4 Dec (new) | Kept verses `totry_sv`, synced only to the person's own account `00-boot.js:1336` | Nobody else can see them at all. | [App Store](https://apps.apple.com/us/app/bible/id282935706) |
| Suggest a tool after a check-in | How We Feel, 25 Nov (new) | `_feelMove` `05-moment.js:213`; `feelingPattern` `:115` | This is the Feeling Door's whole design. | [App Store](https://apps.apple.com/us/app/id1562706384) |
| New Today layout and simpler onboarding | How We Feel, 24 Sep and 2 Oct | `OB_STEPS` `03-person.js:5374`; `applyHomeProgressiveDisclosure` `31-nextstep.js:273`; `renderLifeWoven` `:403` | | [How We Feel post](https://howwefeel.substack.com/p/what-comes-next) |
| Cheaper back-and-forth with an AI mentor | Stoic, 4 Nov (new) | `_companionSay` `08-voice.js:566-604` | Already back-and-forth, and free. | [App Store](https://apps.apple.com/us/app/id1312926037) |
| Gratitude in the check-in | Bearable, 22 Oct | Three Good Things `23-evening.js:998`, "Tell them" `:1038` | ToTry goes further and offers to tell the person. | [App Store](https://apps.apple.com/us/app/id1482581097) |
| Suggest savings before you ask | Monarch, 2 Nov (new) | `detectSubscriptions` `18-money-deep.js:772-851`; where to lock in `17-fuelplan.js:2197-2216`; debt order `16-money.js:52-65` | Duplicate charges are the one gap (#37). | [Monarch blog](https://monarch.com/blog/october-product-update) |
| Essentials: put bill money aside each pay | Up, 1 Sep | "I just got paid" `shell-head.html:6728` → `paydayPlan` `18-money-deep.js:1640-1681`; bill reminders `:1078` | | [Up blog](https://up.com.au/blog/essentials/) |
| Plan Reset | YNAB, 16 Sep | `renderBudgets` `18-money-deep.js:1333-1337`; editor `:1259-1293` | Every month already starts clean. | [YNAB support](https://support.ynab.com/en_us/updates-to-ynab-S1f4aRLeC.md) |
| New assign mode, "Add Half" | YNAB, 18 Nov (new) | `paydayPlan` `18-money-deep.js:1660-1667`; one-tap record `:1766-1796` | | [YNAB release notes](https://www.ynab.com/release-notes) |
| Exclude filters | Monarch, 2 Nov (new) | `_DISCRETIONARY` `18-money-deep.js:63` | Rent and bills are already left out of the "where to lock in" read. | [Monarch blog](https://monarch.com/blog/october-product-update) |
| Ask the assistant from any screen | Copilot, 23 Nov (new) | The floating orb `04-fight.js:2973-2979`; suggested coach questions `33-coach-replies.js:69`, `:128` | | [App Store](https://apps.apple.com/us/app/copilot-track-budget-money/id1447330651) |
| Treemap of spending | Monarch, 28 Aug | Proportional bars `17-fuelplan.js:2181-2195`; `18-money-deep.js:340-367` | | [Monarch blog](https://monarch.com/blog/august-product-update) |

### Built, but not where people meet it (cheap wins)

- **Small acts of kindness** (`openServiceExit`, `04-fight.js:1817-1846`) only appear in the middle of an urge (`05-moment.js:1089`). See #10.
- **"The sentence it uses on you"** is stored, but it is only read back at the top of the toolkit sheet (`05-moment.js:940`). See #2.
- **Each fight's why** is not listed on the Why tab, and the pledge sheet (`04-fight.js:633-655`) does not show it. Two small touches.
- **The show-up heatmap** stops at 12 weeks and cannot step back a month at a time (`23-evening.js:724-729`). A small, safe addition.
- **Listen** (`26-share.js:50-130`) works only in the Bible reader. The other four traditions' readers and companion replies do not have it. See #5 and #8.
- **Matching a verse to a feeling** works only for Christians. Everyone else is sent to their book with no match (`11-scripture.js:10-15`). See #8.
- **Verse cards** exist (`26-share.js:25-46`) but not on kept verses, in the chapter reader or on search results. See #25.
- **Reading plans** are only offered from the plans list (`03-person.js:7532`), even when the app knows a plan would fit. See #16.
- **The debt question** (`33-coach-replies.js:128`) promises an answer based on income and spending that the coach is never given (`03-person.js:809-814`). See #31.
- **"How to do it"** on every exercise says "No reference for this one" (`22-train-deep.js:255-310`). See #30.
- **The Bible chapter** is the one text that ignores iOS Text Size (`shell-head.html:1057-1058`). See #13.
- **An unfinished workout** is saved (`22-train-deep.js:528-557`), but Home never mentions it. See #22.

## Not bringing in, and why

| What | Who, when | The rule it breaks | Source |
|---|---|---|---|
| Follow friends and family | WHOOP Humans, 12 Nov (new) | No social feeds. The fight and the journal sync alongside the money, so any shared view risks exposing them. ToTry points people to their own named few instead. | [Medianet](https://newshub.medianet.com.au/2026/11/whoop-launches-whoop-humans-the-most-verifiably-human-social-network/181552/) |
| Shared household money | Copilot for Households, 2 Dec (new) | Same rule. It would expose the fight and the journal along with the finances, which is dangerous for someone with a controlling partner. | [Copilot](https://www.copilot.money/dispatch/copilot-for-households) |
| Moderated community forum | Clue, 25 Nov (new) | A social feed and an endless scroll, plus moderation one person cannot staff, on a place where people disclose things. | [App Store](https://apps.apple.com/us/app/id657189652) |
| Thank the people who prayed for you | Hallow, 15 Oct | It needs strangers praying over posted requests, which is a social network. The private version already exists. | [App Store](https://apps.apple.com/us/app/hallow-prayer-meditation/id1405323394) |
| Friends' activity in a 30-day challenge | YouVersion, Nov (single source) | A streak with a deadline, plus a social network. | [Webull](https://www.webull.com/news/15701196259132416) |
| Bible Loop teen app with an anonymous leaderboard | YouVersion, 4 Nov (new) | An anonymous leaderboard is still a leaderboard, and a teen product clashes with the case for ToTry's 16+ rating. | [Christian Post](https://www.christianpost.com/news/youversion-launches-bible-loop-app-to-help-teens-study-scripture.html) |
| Gym feed and gym leaderboards | Hevy, 28 Oct (new) | Social feeds and leaderboards. The yearly best is taken instead (#26). | [App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350) |
| Live count of people focusing nearby | Freedom, 16 Nov (new) | A count of strangers is the thinnest kind of company, and a number to compare yourself with. "Nearby" would also send location to a server. | [Freedom release notes](https://support.freedom.to/en/articles/7020261-freedom-for-ios-release-notes) |
| Connect money data to ChatGPT and Claude | YNAB, 19 Nov (new) | Sends private data to an outside AI that the privacy policy does not name and the coach switch cannot reach. Write access would let it change records. | [YNAB](https://www.ynab.com/whats-new/connect-ynab-to-chatgpt-claude) |
| Read-only AI connection | Up, 29 Nov (new) | Same rule, even read-only. Better met by #31. | [Up blog](https://up.com.au/blog/mcp/) |
| Money Connector for AI tools | Copilot, 3 Nov (new) | Same rule, plus a new way into the server data where money sits beside the journal. | [Copilot](https://www.copilot.money/dispatch/copilot-money-connector) |
| Monarch connection for AI tools | Monarch, 21 Oct | Same rule. Its read-and-write option lets an outside AI change records. | [Monarch blog](https://monarch.com/blog/monarch-mcp) |
| Several photos in one coach message | MyFitnessPal, 6 Oct | More photos sent to outside AI for convenience. The fridge idea is covered by #27. | [App Store](https://apps.apple.com/us/app/myfitnesspal-calorie-counter/id341232718) |
| Best-streak cards and sobriety coins | I Am Sober, 19 and 22 Oct | No streaks or badges. | [App Store](https://apps.apple.com/us/app/i-am-sober-sobriety-counter/id672904239) |
| Gem rewards and today's top three apps | Opal, 19 Oct | Turning recovery into a game. The top-apps list is the counting the "tool, not villain" idea warns against. | [App Store](https://apps.apple.com/us/app/id1497465230) |
| Current and best streak for each task | Streaks, 19 Nov (new) | No streaks. "Only when needed" is already covered by if-then plans. | [App Store](https://apps.apple.com/us/app/id963034692) |
| Chance of Success forecast | Monarch, 30 Nov (new) | Turns a future into one score, and comes close to investment advice. | [Monarch blog](https://monarch.com/blog/november-product-update) |
| A profile of member stats | Waking Up, 13 Aug | A scoreboard in another form. | [App Store](https://apps.apple.com/us/app/id1307736395) |
| Heart, fitness and cardio-load scores | Samsung, Galaxy Watch8, 23 Nov (new) | More scores, and they need a wrist sensor. The useful parts are already in ToTry. | [Samsung Newsroom](https://news.samsung.com/uk/samsung-expands-advanced-health-features-to-galaxy-watch8-series-with-one-ui-9-watch) |
| Swipe-to-approve transaction cards | YNAB, 16 Sep | A daily queue built to be cleared keeps people coming back for its own sake. ToTry has no live bank feed to fill one. | [YNAB](https://www.ynab.com/whats-new/meet-card-mode-transactions-meant-to-be-swiped) |
| Removing a lock's exits for good | Freedom, 4 Sep | Any lock must be leavable at 2am with a pause and a sentence. A lock with no exit cannot be left in a real emergency either. | [Freedom release notes](https://support.freedom.to/en/articles/7020261-freedom-for-ios-release-notes) |
| Countdown on the Lock Screen | Opal, 2 Nov (new) | Keeps the app in view right after it told the person "Now put me down". | [App Store](https://apps.apple.com/us/app/id1497465230) |
| Social apps without Reels or Shorts | ScreenZen, 6 Sep | ToTry would have to hold the person's Instagram and TikTok logins. That is new private data, and it would make ToTry a place to scroll. | [App Store](https://apps.apple.com/us/app/-/id1541027222) |
| An AI agent that messages first, cancels and negotiates | Rocket Money, Rowan, 25 Aug | Nagging, outside access to accounts, and dependence. The plain flags are taken (#37). | [Rocket Money](https://www.rocketmoney.com/learn/personal-finance/what-is-rowan) |
| Bill negotiation behind a $15 plan | Rocket Money, 2 Nov (new) | A paywall, and an outside company gets the person's bill accounts. ToTry tells them to ring and names a free financial counsellor. | [Rocket Money help](https://help.rocketmoney.com/en/articles/17141357-bill-negotiations-is-moving-to-premium) |
| One-tap Sadaqah (charity) | Athan, 24 Oct | A giving marketplace and a new payment flow. A daily "give" goal is a quota. | [App Store](https://apps.apple.com/us/app/id505858403) |
| A library of companion voices | Rosebud, 6 Nov (new) | Depends on voice entry, which waits until the crisis check can handle speech. Also leans toward depending on a companion. | [App Store](https://apps.apple.com/us/app/id6451135127) |
| Spoken AI workout feedback | Apple, watchOS 27, 14 Sep | Needs live pace from a watch, which is health depth ToTry stopped chasing. It would also send workout data to an AI all session. | [Apple Newsroom](https://apple.com/newsroom/2026/09/apple-advances-health-and-fitness-capabilities-using-apple-intelligence/) |
| Route search and offline routes | Strava, 22 Oct | Maps and GPS are Strava's job. ToTry reads what people did on Strava into the rest of their life. | [9to5Mac](https://9to5mac.com/2026/10/22/strava-revamps-route-discovery-with-smarter-search-offline-improvements-more/) |
| Fertility status from a band or ring | Natural Cycles, 17 Nov (new) | The cycle feature's own rules rule out fertility status, and it needs hardware. | [Natural Cycles](https://www.naturalcycles.com/cyclematters/meet-the-nc-collection) |
| Fertility status from a WHOOP band | Natural Cycles, Aug | Same rule. WHOOP's sleep and steps already reach ToTry through Apple Health. | [Natural Cycles](https://www.naturalcycles.com/cyclematters/get-natural-cycles-with-whoop) |
| Shift bilateral audio | Calm, 27 Oct (new) | Produced audio is on hold, and the evidence outside therapy is thin, which breaks the "no false claims about how it works" line. The breathing exercises already do this job. | [Calm](https://www.calm.com/blog/press-releases/shift) |
| Ask Siri to play Bible audio | YouVersion, 16 Sep | Needs Siri support in the iPhone app and audio that keeps playing with the app closed, both on hold until there are users. Listen inside the app covers it. | [App Store](https://apps.apple.com/us/app/bible/id282935706) |

**Parts left out of the items being adapted**
- ScreenZen: no accountability partner who holds your keys, and no earned-opens currency.
- Apple: no "your patterns suggest perimenopause" notice. It is her choice, never guessed by the app.
- Google: no blood pressure, insulin or breathing trends (no sensor, and that is medical-device ground), and no drag-and-drop Home.
- MacroFactor: no library of 500 videos.
- Hevy: no fixed lighter-week schedule.
- Stoic: no guessing game and no badge, and Siri never reads the journal.
- Bible Chat: no daily Advent door, no badges, no community groups.
- Bible Chat: a personal note on a verse would be a new free-text box needing a crisis check.
- Athan: no good-deed tally and no countdown on Home.
- Hallow: no seven-routine editor.
- YouVersion: no red letters.
- Opal: no "tap the streak" prompt.
- Daylio Watch: no dictation.
- Copilot: no assistant working in the background and no cards nobody asked for.
- Monarch: no year-long grid of red.

## Could not verify

**Only one source**
- Strava's "Ask Claude" (the5krunner only).
- YouVersion's friends' progress in the November challenge. It comes from a pre-launch press release, and the in-app feature was not confirmed.
- Quittr being removed from the US App Store. Only the tracker AppGoblin says so; it gives 23 Jun as the last update.
- WeMoney's AI lending check. It is a tool for lenders, and only secondary sites carry it ([Windsor Drake](https://windsordrake.com/market-intelligence/product-launches/wemoney-product-launch-2026-10-02)).

**Undecided (worth a call later, not now)**
- Opal's Home bar with one-tap Unblock (28 Oct). There is nothing to show without a blocker. If #32 is built, an easy exit is the right shape, but a bar on Home all day is not quiet.
- one sec's one-time or recurring block (20 Oct). There is nothing to attach it to. If built, one-time is the honest default.
- Bearable's medication schedules (19 Nov). It breaks no rule, but it is health-tracking depth, and the iPhone Health app already does it. Decide only if people ask.
- Ticking off tasks by talking to Siri (Streaks, 14 Sep). It helps little. It could ride along with #50 later.

**Announced or in beta, not shipped**
- WHOOP's September roadmap: journal behaviours, natural-language logging, activity targets, a new live-workout screen, pause and resume, one-rep-max estimates. One forum post says the activity items had not arrived by the end of November. MotionTrace is due February 2027.
- Apple's redesigned Health app (AI Insights, Longevity, Health Age, $119 lab booking) is only in the iOS 27.3 beta.
- MacroFactor's Apple Watch workouts app is still in beta testing.
- Rocket Money's Rowan is limited to some Premium+ members, with no date for everyone.
- Monarch's money-saving moves are early access, on the web.
- Opal teases a "Christmas surprise".
- Up: Up Home is a teaser. Top Merchants was due 9 December. Auto-tags could not be found on any Up page.
- The Glorify Ring shows estimated delivery of 18 to 24 December.
- Pillars' local mosque prayer times say "coming soon".
- Flo: its Google Health syncing starts "early next year", and its clinic launches to all eligible US adults in early 2027.
- Strava's turn-by-turn audio is "coming later".

**Unclear details**
- Lose It!'s GLP-1 support could not be dated.
- Clue's Doctor's Report: the release note says Clue Plus, while the help page says a one-time purchase.
- Bearable's "now available to everyone" does not say who had it before.
- How We Feel's thought-first check-in may be a re-release of something from 2025.
- Natural Cycles' Activity Insights is confirmed only by its own page.
- Apple's iOS 27 Screen Time is described for parents. Whether adults can use it on their own phone is unconfirmed (check before #18).
- Freedom's rebuilt Windows app and Brick's "Brick Zone" device have no dates.
- Finch's "self care areas" appears only on Reddit, undated.
- A claim that Fabulous added a weekly habit tracker was not verified.

## Apps checked

**Food, training, sleep and wearables:** MyFitnessPal, MacroFactor (and MacroFactor Workouts), Cronometer, Cal AI, Lose It!, Hevy, Strong, Strava, WHOOP, Oura, Rise Science, Fitbit / Google Health, Apple Health and Apple Fitness, Samsung Health.

**Quitting, urges and phone use:** I Am Sober, Quittr, Reframe, Quit Genius, Opal, one sec, ScreenZen, Brick, Freedom, Ever Accountable, Covenant Eyes (Victory Shield), Apple Screen Time.

**Faith, prayer and stillness:** Hallow, YouVersion (and Bible Loop), Bible Chat, Glorify, Pray.com, Muslim Pro, Pillars, Athan, Insight Timer, Plum Village, Headspace, Calm, Waking Up, Sri Mandir.

**Journaling, companions, habits and cycle:** Rosebud, Finch, Replika, Wysa, How We Feel, Daylio, Stoic, Fabulous, Streaks, Bearable, Flo, Clue, Natural Cycles.

**Money:** YNAB, Rocket Money, Monarch Money, Copilot Money, Frollo, Up, WeMoney.

**Nothing meaningful found**
- Cal AI: generic release notes only. MyFitnessPal bought it in March 2026.
- Lose It!: bug fixes only.
- Rise Science: generic notes only.
- Quittr: not on the US App Store.
- Reframe: "Bugfixes" only.
- Quit Genius: no consumer listing. It appears to sell to employers and health plans now.
- Ever Accountable: fixes only in the window. Its main features shipped January to July.
- Covenant Eyes: fixes and VoiceOver work.
- Glorify: the same note repeated in every release.
- Pray.com: fixes, a refreshed Home and bedtime audio only.
- Muslim Pro: polish only. Its big features shipped in July.
- Pillars, Insight Timer, Headspace, Sri Mandir: nothing new. Smaller Hindu apps were undated.
- Finch: seasonal content only.
- Fabulous: bug fixes only.
- Replika: a rebuild and profile polish only.
- Frollo: background updates only. PocketSmith now offers a way to move from Frollo ([PocketSmith](https://www.pocketsmith.com/news/2026-03-25-frollo-importer-to-help-you-migrate-to-pocketsmith/)).
- WeMoney: minor fixes only.
- Strong: only small items (a rest timer on the Lock Screen on 12 Aug; formatted notes and workout time zones on 19 Nov).

**Patterns worth knowing**
- Seven apps opened people's data to outside AI. Three money apps built assistants that speak first with suggestions the person approves.
- The two designs closest to ToTry's are Google's switch to hide its coach and Oura's list of plans it refuses to make (no diets, weight loss or medication).
- Privacy has been costly for others:
  - Press in March 2026 reported a data-exposure flaw in Quittr, since fixed.
  - A May 2026 data breach at Reframe was reported.
  - Wysa removed itself from the UK's medical-device register on 31 August and now presents as wellness only.
- Bible Chat, Athan and Waking Up all added support for iPhone Duo, and Waking Up and Athan moved to Apple's Liquid Glass look.
