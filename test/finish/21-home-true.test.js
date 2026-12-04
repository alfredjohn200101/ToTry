// HOME ONLY SAYS THINGS THAT ARE TRUE. The real functions run with a fixed clock; stubs only for what they do not own.
module.exports = H => {
  const at = (hour, min) => new Date(2026, 10, 18, hour, min || 0, 0).getTime();       // a Wednesday
  const clock = t => class extends Date { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } };
  const mkEl = () => ({ style: { display: 'none' }, innerHTML: '', textContent: '', dataset: {}, setAttribute() {}, querySelector: () => null });
  const DAY = 86400000, iso = t => new Date(t).toISOString();
  const key = t => H.load(['dayKeyOf'], {}).dayKeyOf(new Date(t));
  const G = (t, store, more) => Object.assign({
    Date: clock(t), window: {}, ls: (k, v) => (v === undefined ? (k in store ? store[k] : null) : (store[k] = v)),
    lsArr: k => (Array.isArray(store[k]) ? store[k] : []), loadV() {}, vices: store.totry_v || [],
  }, more || {});

  // The woven card for one person at one moment, with the real week and the real lead fight.
  const woven = (t, store, life, away) => {
    const box = mkEl();
    const names = ['renderLifeWoven', 'wovenWeek', 'wovenDays', 'leadFightIdx', 'viceNeedsCheckIn', '_viceLastWord', 'viceCleanDays', 'viceIsAbstinence', 'viceMode',
      'viceStreakAnchor', '_calDaysSince', '_urgeTs', 'ritualLog', 'dayClosedToday', 'nightKey', 'plural'];
    const V = H.load(['viceCleanDays', 'viceIsAbstinence', 'viceMode', 'viceStreakAnchor', '_calDaysSince'], G(t, store));
    const L = H.load(names, G(t, store, {
      document: { getElementById: id => (id === 'home-woven' ? box : mkEl()) }, _heroHasButton: () => true, homeSlot: () => '', nutGentle: () => false,
      getLifeState: () => Object.assign({ fight: { vices: (store.totry_v || []).map(v => ({ name: v.n, mode: V.viceMode(v), kind: v.kind, cleanDays: V.viceIsAbstinence(v) ? V.viceCleanDays(v) : null, letGoDays: v.kind === 'letgo' ? 12 : null })) },
        training: { sessions7: (store.totry_workouts || []).length }, nutrition: {}, money: {} }, life || {}),
      getUnifiedTraining: () => store.totry_workouts || [], iosRow: o => '<row>' + o.title + '|' + (o.sub || '') + '|' + o.value + '</row>', iosList: a => a.join(''),
      _esc: s => s, curSym: () => '$', svgIcon: () => '', releaseCount: () => 0, welcomeBackDays: () => away || 0,
    }));
    L.renderLifeWoven('home-woven', '');
    return { html: box.innerHTML, fight: (box.innerHTML.match(/<row>(The fight.*?)<\/row>/) || [])[1], lead: L.leadFightIdx() };
  };
  const fight = (n, cleanDays, t, more) => Object.assign({ n, startDate: iso(t - cleanDays * DAY), lastConfirm: iso(t - DAY) }, more || {});
  const trained = ts => ({ totry_workouts: ts.map(t => ({ ts: iso(t) })) });

  H.section('Home: the fight row speaks for one fight, by name, the one the Fight tab leads with');
  {
    const t = at(9);
    const two = [fight('Weed', 30, t), fight('Gambling', 2, t, { lastLoss: iso(t - 2 * DAY) })];
    const r = woven(t, Object.assign({ totry_v: two }, trained([t - DAY, t - 3 * DAY])));
    H.eq(r.fight, 'The fight|Gambling|2 days clean', 'thirty days clean of one and two of the other: the row names the one just slipped in, and its own days');
    H.ok(!/clean through every one/.test(r.html) && !/30 days/.test(r.html), 'and the sentence does not claim a clean week');
    H.ok(/2 sessions in seven days\./.test(r.html), 'it says what is true instead, and not "this week", which the habits count from Monday');
    const due = [fight('Weed', 3, t), fight('Porn', 20, t, { lastConfirm: iso(t - 9 * DAY) })];
    H.eq(woven(t, { totry_v: due }).fight, 'The fight|Porn|20 days clean', 'a check-in due leads, as it does in the tab');
    H.ok(/\? window\.__fightOpen : leadFightIdx\(\);/.test(H.code(H.extractFn('renderVices'))), 'and the tab asks the same function');
    H.eq(woven(t, { totry_v: [fight('Weed', 0, t)] }).fight, 'The fight|Weed|Day one', 'no full day yet is day one');
    H.eq(woven(t, { totry_v: [{ n: 'Her', kind: 'letgo' }] }).fight, 'The fight|Her|Letting go, day 12', 'letting go has its own words');
    H.eq(woven(t, {}).fight, 'The fight||Yours to name', 'and nobody is given a fight they never named');
  }

  H.section('Home: "clean through every one" only after a whole week with no slip in any fight');
  {
    const t = at(9), s = /2 sessions in seven days, and you were clean through every one\./;
    const wk = trained([t - DAY, t - 3 * DAY]);
    H.ok(s.test(woven(t, Object.assign({ totry_v: [fight('Weed', 30, t)] }, wk)).html), 'calibration: thirty days clean and trained, it says so');
    H.ok(!s.test(woven(t, Object.assign({ totry_v: [fight('Weed', 4, t)] }, wk)).html), 'four days in, the week was not all clean');
    H.ok(/2 sessions in seven days\./.test(woven(t, Object.assign({ totry_v: [fight('Weed', 30, t)] }, wk), null, 5).html), 'nor for somebody just back from five days away: nobody here knows how those went');
    const other = { totry_v: [fight('Weed', 30, t), fight('Beer', 20, t, { mode: 'moderate' })], totry_vice_uses: [{ v: 'Beer', ts: iso(t - 2 * DAY) }] };
    H.ok(!s.test(woven(t, Object.assign(other, wk)).html), 'nor with a slip logged in another fight');
    const hist = { totry_v: [fight('Weed', 30, t), fight('Porn', 12, t, { relapseHistory: [{ date: iso(t - 4 * DAY) }] })] };
    H.ok(!s.test(woven(t, Object.assign(hist, wk)).html), 'in either store that holds one');
  }

  H.section('Home: "you trained today" is about today');
  {
    const t = at(9), ate = { nutrition: { todayCal: 600 } }, say = /You trained today, and you fuelled it\./;
    H.ok(!say.test(woven(t, trained([t - DAY]), ate).html), 'yesterday’s session at 8am is not today’s');
    H.ok(say.test(woven(t, trained([t - 3600000]), ate).html), 'calibration: a session an hour ago is');
  }

  H.section('Home: "you’ve done enough today" comes in the evening, for something done');
  {
    const day = t => ({ totry_workouts: [{ ts: iso(t - 3600000) }], totry_mornings: [{ ts: iso(at(7)) }], totry_trackers: { [key(t)]: { sleep: 8 } } });
    const enough = (t, s) => /done enough today/.test(woven(t, s).html);
    H.ok(enough(at(18), day(at(18))), 'trained and kept the morning, 18:00');
    H.ok(!enough(at(8), day(at(8))), 'never at 8am');
    const slept = day(at(18)); delete slept.totry_mornings;
    H.ok(!enough(at(18), slept), 'a night’s sleep is not one of the two');
    H.ok(!enough(at(18), Object.assign(day(at(18)), { totry_evenings: [{ ts: iso(at(17, 30)) }] })), 'and a closed day has already been told');
  }

  H.section('lastWroteAnywhere: every place a person writes counts as being here');
  {
    const t = at(10), w = t - 2 * DAY, old = { totry_evenings: [0, 1, 2, 3, 4].map(i => ({ ts: iso(t - (20 + i) * DAY) })) };
    const names = ['lastWroteAnywhere', 'daysSinceWrote', 'welcomeBackDays', '_wroteTimes', '_wallClockZToUtc', '_auKeyMs', '_urgeTs', '_calDaysSince', 'ritualLog'];
    const R = store => H.load(names, G(t, Object.assign({}, old, store)));
    H.eq(R({}).welcomeBackDays(), 20, 'calibration: five evenings three weeks ago and nothing since is twenty days away');
    // Strava's own shape: the clock on the wall with a Z on the end.
    const wallZ = x => iso(x - new Date(x).getTimezoneOffset() * 60000).replace('.000', '');
    const wrote = {
      food: { totry_nutlog: { [key(w)]: [{ name: 'Eggs', cal: 200 }] } }, water: { totry_water: { [key(w)]: 500 } },
      weight: { totry_body: [{ ts: iso(w), weight: 80 }] }, prayers: { totry_prayers: [{ id: 1, createdAt: iso(w) }] },
      examens: { totry_examens: [{ ts: iso(w) }] }, mornings: { totry_mornings: [{ ts: iso(w) }] }, journal: { totry_journal: [{ ts: iso(w) }] },
      'check-ins': { totry_checkins: [{ ts: iso(w) }] }, workouts: { totry_workouts: [{ ts: iso(w) }] },
      'an urge (a number)': { totry_v: [{ n: 'x', urgelog: [w] }] }, 'an urge (a row)': { totry_v: [{ n: 'x', urgelog: [{ ts: iso(w), won: true }] }] },
      'a slip': { totry_v: [{ n: 'x', lastLoss: iso(w) }] }, 'a use': { totry_vice_uses: [{ v: 'x', ts: iso(w) }] },
      'a spend': { totry_transactions: [{ id: w, ts: iso(w - 9 * DAY), amount: 4 }] }, 'a held spend': { totry_impulse_holds: [{ ts: w }] },
      'a habit ticked by hand': { totry_h: [{ n: 'Read', d: [0, 0, 0, 0, 0, 0, 0], t: w }] }, 'three good things': { totry_tgt: { [key(w)]: { a: 'x', ts: iso(w) } } },
      'a hand-typed night': { totry_trackers: { [key(w)]: { sleep: 7 } } }, 'a letter': { totry_letters: [{ id: w, written: iso(w), deliverAt: iso(t + 90 * DAY) }] },
      'a synced run': { totry_strava_activities: [{ id: 7, date: wallZ(w) }] }, 'a reading plan': { totry_read_plans: { psalms: { day: 3, ts: w } } },
      'a blessing sent': { totry_blessings: [{ ts: iso(w) }] }, 'an if-then plan': { totry_if_then: [{ ts: w }] }, 'someone they spoke to': { totry_relationships: [{ name: 'Mum', lastContact: iso(w) }] },
      'a saved meal': { totry_saved_meals: [{ id: w }] }, 'their values': { totry_values: { ts: iso(w) } }, 'a lesson': { totry_toolkit: { seen: { surf: iso(w) } } },
      'their place in the Bible': { totry_bible_last_position: { book: 'John', ts: w } }, 'a fast still running': { totry_fasting: { startTs: w } },
      'a rosary begun': { totry_rosary_progress: { i: 4, date: key(w) } }, 'a pros and cons': { totry_v: [{ n: 'x', cba: { ts: iso(w) } }] }, 'a stage': { totry_v: [{ n: 'x', stageAt: iso(w) }] },
      'an event': { totry_cal_events: [{ id: w, day: 2, start: '09:00' }] }, 'a bill': { totry_bills: [{ id: w, due: '15' }] }, 'a savings value': { totry_assets: [{ id: 1, updatedAt: iso(w) }] },
      'a fast': { totry_fast_log: [{ startTs: w - 3600000, endTs: w }] }, 'a breath': { totry_breath_log: [{ ts: w }] }, 'a gift': { totry_giving: [{ ts: iso(w) }] },
    };
    Object.keys(wrote).forEach(n => { const r = R(wrote[n]); H.ok(r.daysSinceWrote() === 2 && r.welcomeBackDays() === 0, n + ' two days ago: two days, and no welcome back (' + r.daysSinceWrote() + ')'); });
    // Ten hours ahead of UTC, a run at 07:00 read as written would not have happened yet. The zone is pinned: at UTC the two readings agree.
    const zone = process.env.TZ; process.env.TZ = 'Australia/Brisbane';
    try {
      const now = new Date(2026, 10, 18, 10, 0, 0).getTime();
      const days = H.load(names, G(now, { totry_strava_activities: [{ id: 7, date: '2026-11-18T07:00:00Z' }] })).daysSinceWrote();
      H.ok(new Date(now).getTimezoneOffset() === -600 && days === 0, 'this morning’s run counts this morning (' + days + ')');
    } finally { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; }
    H.eq(R({ totry_trackers: { [key(w)]: { sleep: 7, _sleepSrc: 'health', steps: 9000 } } }).daysSinceWrote(), 20, 'what the watch filled in is not them');
    H.eq(R({ totry_h: [{ n: 'Stay clean', d: [1, 1, 1, 0, 0, 0, 0] }] }).daysSinceWrote(), 20, 'nor is a habit that ticked itself');
    H.eq(R({ totry_transactions: [{ ts: iso(t + 5 * DAY), amount: 4 }] }).daysSinceWrote(), 20, 'nor is a date that has not come yet');
    H.eq(R({ totry_letters: [{ deliverAt: iso(t - DAY) }], totry_evenings: [] }).daysSinceWrote(), null, 'and somebody who has not started is null, not a number');
    H.eq(H.load(names, G(t, { totry_evenings: [{ ts: iso(t - 5 * DAY) }] })).welcomeBackDays(), 0, 'one day, once, is not a rhythm to welcome somebody back to');
    const prays = { totry_evenings: [], totry_prayers: [5, 6, 7].map(i => ({ createdAt: iso(t - i * DAY) })) };
    H.eq(R(prays).welcomeBackDays(), 5, 'somebody who only prays is welcomed back too');
    H.ok(/daysQuiet = \(typeof daysSinceWrote==='function'\) \? daysSinceWrote\(\) : null/.test(H.code(H.extractFn('getLifeState'))), 'the state every voice reads asks it');
    H.ok(/habits\[hi\]\.t = Date\.now\(\)/.test(H.code(H.extractFn('toggleEveningHabit'))), 'and a hand tick is what leaves the mark it reads');
  }

  H.section('welcome back: said once, in words, with no count of the days');
  {
    const t = at(10);
    const nudge = (away, slot) => H.load(['computeProactiveNudge', '_awayWords'], G(t, {}, { getLifeState: () => ({}), welcomeBackDays: () => away })).computeProactiveNudge(slot);
    const n = nudge(9, 'hard');
    H.ok(!!n && /^quiet/.test(n.id) && /a week or more/.test(n.text) && !/\d/.test(n.text), 'the gone-quiet card asks the same reader and gives no number (' + (n && n.text) + ')');
    H.eq(nudge(9, 'back'), null, 'and stays quiet when Home’s slot is already the welcome');
    H.eq(nudge(0, ''), null, 'calibration: nobody away, nothing said');
    const toast = (days, slot) => {
      const out = [];
      H.load(['checkGoneQuietWelcome', '_awayWords'], G(t, {}, { isSetUpPerson: () => true, getLifeState: () => ({ activity: { daysQuiet: days } }), homeSlot: () => slot,
        setTimeout: f => f(), showToast: (a, b) => out.push(a + ' ' + b) })).checkGoneQuietWelcome();
      return out;
    };
    H.ok(toast(30, '').length === 1 && /It’s been a while/.test(toast(30, '')[0]), 'a month away is not "a few days" (' + toast(30, '')[0] + ')');
    H.eq(toast(30, 'back'), [], 'the toast leaves it to the card when the card is there');
    const opened = (slot, closed) => {
      const out = [];
      H.load(['checkReturnNudge'], G(t, { totry_last_open_ts: t - 5 * DAY }, { homeSlot: () => slot, dayClosedToday: () => closed, loadH: () => {}, tIdx: () => 0,
        habits: [{ n: 'Walk', d: [0] }], setTimeout: f => f(), showToast: (a, b) => out.push(a + ' ' + b) })).checkReturnNudge();
      return out;
    };
    H.ok(opened('', false).length === 1, 'calibration: an ordinary day away still hears about open habits');
    H.eq([opened('back', false), opened('grace', false), opened('', true)], [[], [], []], 'no second welcome over the welcome card, none over a slip, and nothing counted open on a closed day');
  }

  H.section('the Monday look at the week: the good first, and only the life they use');
  {
    const t = new Date(2026, 10, 16, 9, 0, 0).getTime();     // a Monday
    const card = (store, life, gentle) => {
      const box = mkEl();
      const L = H.load(['renderWeeklyCheckin', 'weekRead', '_isoWeekKey', 'ritualLog', 'plural'], G(t, store, {
        document: { getElementById: () => box }, getLifeState: () => life || {}, getUnifiedTraining: () => store.totry_workouts || [],
        nutGentle: () => !!gentle, fastSeasonNow: () => null, curSym: () => '$',
      }));
      return { on: L.renderWeeklyCheckin(), say: (box.innerHTML.match(/card-say">([^<]*)/) || [])[1], html: box.innerHTML };
    };
    const eve = n => ({ totry_evenings: Array.from({ length: n }, (_, i) => ({ ts: iso(t - (i + 1) * DAY) })) });
    const rest = card(eve(4), { fight: { wins7: 2, momentsWon7: 3 } });
    H.eq(rest.say, 'You turned away from 3 urges.', 'the good comes first');
    H.ok(!/train|session|gym|protein/i.test(rest.html), 'and somebody who has never trained hears nothing about training (' + rest.html.replace(/<[^>]+>/g, ' ') + ')');
    const was = card(Object.assign(eve(3), trained([t - 10 * DAY])), {});
    H.ok(/^You kept a morning or an evening on 3 days\.$/.test(was.say) && /No session made it in\. One this week is plenty\./.test(was.html), 'somebody who trains is told once, after the good');
    H.ok(/Open Train/.test(was.html) && !/Read the full week/.test(was.html), 'and the button says where it goes');
    const food = { nutrition: { daysLogged7: 5, avgPro7: 90 } }, goals = { totry_nut_goals: { cal: 2000, pro: 150 } };
    H.ok(/Protein ran about 60g/.test(card(goals, food).html), 'calibration: protein under target is named');
    H.ok(!/Protein|\dg/.test(card(goals, food, true).html), 'never to somebody who has numbers hidden');
    H.eq(card({}, {}).on, false, 'and a week with nothing to say shows no card');
  }

  H.section('the identity line on Home opens its own editor');
  {
    const row = (H.html.match(/<[a-z]+ [^>]*id="hero-identity"[^>]*>/) || [''])[0];
    H.ok(/^<button type="button"/.test(row) && /onclick="editIdentity\(\)"/.test(row), 'a real button, and it edits the sentence (' + row + ')');
    H.ok(!/most important one of all is here too/.test(H.html.replace(/<!--[\s\S]*?-->/g, '')), 'and Settings no longer says it holds a thing it does not');
  }
};
