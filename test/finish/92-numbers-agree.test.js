// v679: one number for one thing. Each check below RUNS the shipped functions out of index.html against a stand-in
// phone, and asks whether two places that report the same fact now say the same thing.
module.exports = H => {
  // A table out of the bundle, by its declaration, found exactly once.
  const table = (name, open, close) => {
    const at = H.html.indexOf('const ' + name + ' = ' + open), end = H.html.indexOf(close, at);
    H.ok(at > -1 && end > at && H.html.indexOf('const ' + name + ' = ' + open, at + 5) === -1, name + ' was found once in the bundle');
    return new Function(H.html.slice(at, end + close.length) + '; return ' + name + ';')();
  };
  const store = seed => {
    const db = JSON.parse(JSON.stringify(seed || {}));
    return { db, ls: (k, v) => v === undefined ? (db[k] === undefined ? null : JSON.parse(JSON.stringify(db[k]))) : (db[k] = JSON.parse(JSON.stringify(v))) };
  };
  // A clock stopped at one local moment, for every `new Date()` and `Date.now()` the functions make.
  const clockAt = T => class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
  const keyOf = (y, m, d) => H.load(['dayKeyOf'], {}).dayKeyOf(new Date(y, m, d, 12));

  // ── olddata-1 ────────────────────────────────────────────────────────────────────────────────────────
  H.section('an evening closed after midnight puts its steps and its burn on the day it was about');
  {
    const close = (T, seed) => {
      const s = store(seed), F = clockAt(T);
      const els = { 'evening-steps': { value: '9000' }, 'evening-move': { value: '400' } };
      const L = H.load(['completeEvening', 'nightKey'], { Date: F, ls: s.ls, window: {},
        document: { getElementById: id => els[id] || null, querySelectorAll: () => [] },
        crisisInAny: () => null, reconcileBurns() {}, getDayCount: () => 12, dayRating: 7, _eveningHolds() {},
        showEveningDone() {}, haptic() {}, showToast() {} });
      L.completeEvening();
      return s.db;
    };
    const thu = keyOf(2026, 11, 3), fri = keyOf(2026, 11, 4);
    const late = close(new Date(2026, 11, 4, 0, 30).getTime());
    H.eq([Object.keys(late.totry_trackers || {}), (late.totry_trackers || {})[thu] && late.totry_trackers[thu].steps],
      [[thu], 9000], 'at half past midnight the steps go on Thursday, the evening they belong to');
    H.eq(Object.keys(late.totry_watch_burns_byday || {}), [thu], 'and so does the watch burn');
    H.eq(late.totry_today_steps, undefined, 'and Friday’s "steps today" is not set from Thursday’s');
    H.eq(late.totry_evenings[0] && late.totry_evenings[0].steps, 9000, 'the evening record keeps them');
    // Control: the same evening before midnight is unchanged.
    const ten = close(new Date(2026, 11, 4, 23, 50).getTime());
    H.eq([Object.keys(ten.totry_trackers), Object.keys(ten.totry_watch_burns_byday), ten.totry_today_steps],
      [[fri], [fri], 9000], 'CONTROL: closed at ten to midnight it is that day’s, as before');
    // A day already holding sleep keeps it.
    const kept = close(new Date(2026, 11, 4, 0, 30).getTime(), { totry_trackers: { [thu]: { water: 3, sleep: 7, steps: 0 } } });
    H.eq(kept.totry_trackers[thu], { water: 3, sleep: 7, steps: 9000 }, 'and the steps join what that day already held');
  }

  // ── dayandmoney-1 ────────────────────────────────────────────────────────────────────────────────────
  H.section('telling the truth about a slip is not counted as walking away');
  {
    const run = (fn, arg) => {
      const s = store({ totry_releases: [{ ts: 1 }, { ts: 2 }, { ts: 3 }] }), drawn = [];
      const L = H.load(['theRelease', '_logRelease', 'releaseCount', '_graceGo'], { ls: s.ls, haptic() {}, logEvent() {},
        requestAnimationFrame() {},
        document: { querySelectorAll: () => [], body: { appendChild: o => drawn.push(o.innerHTML) },
          createElement: () => ({ style: {}, innerHTML: '', querySelector: () => ({ style: {} }), remove() {} }) } });
      L[fn](arg);
      return { n: s.db.totry_releases.length, html: drawn.join('') };
    };
    const slip = run('_graceGo');
    H.eq(slip.n, 3, 'after a slip nothing is added to the count of times they came here instead');
    H.ok(/You came back\./.test(slip.html) && !/You came here instead/.test(slip.html), 'the screen says "You came back."');
    H.ok(!/times now/.test(slip.html), 'and does not say how many times they walked back into their life');
    H.ok(/You told the truth about it/.test(slip.html), 'it still says what they did');
    const walk = run('theRelease', { did: 'You rode it out.' });
    H.eq(walk.n, 4, 'CONTROL: an urge met and turned away is still counted');
    H.ok(/You came here instead\./.test(walk.html) && /4 times now/.test(walk.html), 'and still told, with the count');
  }

  // ── dayandmoney-2, dayandmoney-5 ─────────────────────────────────────────────────────────────────────
  H.section('a food logged a second time adds what it added the first time');
  const RAW = table('COMMON_FOODS_RAW', '[', '\n];');
  const nutMicroKeys = H.load(['nutMicroKeys'], {}).nutMicroKeys;
  const NUTRIENTS = new Function('nutMicroKeys', H.html.slice(H.html.indexOf('const NUTRIENTS = ['), H.html.indexOf(';', H.html.indexOf('const NUTRIENTS = [')) + 1) + ' return NUTRIENTS;')(nutMicroKeys);
  H.ok(NUTRIENTS.length === 28 && NUTRIENTS.indexOf('sodium') > -1, 'the app\u2019s nutrient list was read (' + NUTRIENTS.length + ')');
  const _FIX_KEYS = table('_FIX_KEYS', '[', '];');
  const KEYS = ['cal', 'pro', 'carb', 'fat', 'fiber', 'sugar', 'sodium', 'copper'];
  const kitchen = (ov, held) => {
    const s = store(), els = {}, toasts = [];
    const el = id => els[id] || (els[id] = { id, value: '', textContent: '', innerHTML: '', style: {},
      classList: { add() {}, remove() {}, toggle() {} }, appendChild() {} });
    const L = H.load(['openServingModal', 'updateServingPreview', 'addFoodToLog', '_nutrientInServing', 'applyFoodOverride',
      'rememberRecentFood', 'logRecentFood', 'quickLogRecent', 'quickLogSearchFood', '_quickServing', 'nutPick', 'editFoodEntry',
      '_recipeTake', '_buildCommonFood'], {
      ls: s.ls, currentFood: null, NUTRIENTS, _FIX_KEYS, window: { __currentMeal: 'lunch' }, _bcDraining: false,
      document: { getElementById: el, createElement: () => ({}), querySelector: () => null, querySelectorAll: () => [] },
      getFoodOverride: () => (held ? held.v : ov) || null, nutDayKey: () => '5/12/2026', nutStampFor: () => '2026-12-05T02:00:00.000Z',
      showToast: (a, b) => toasts.push(a + ' / ' + b), haptic() {}, renderNutritionLog() {}, _pruneNutLog() {}, nutAdded() {},
      nutGentle: () => false, selectMealChip() {}, currentMealSlot: () => 'lunch', setTimeout() {} });
    const rows = () => (s.db.totry_nutlog || {})['5/12/2026'] || [];
    // A nutrient the row leaves out and one it records as 0 add the same to the day.
    const pick = r => KEYS.reduce((o, k) => { o[k] = (r && r[k]) || 0; return o; }, {});
    const confirm = (i, q) => { el('sm-serving-select').value = String(i); el('sm-qty').value = String(q); L.updateServingPreview(); L.addFoodToLog(); return rows()[rows().length - 1]; };
    return { L, s, els, el, rows, pick, toasts,
      sheet: (food, i, q) => { L.openServingModal(food); return confirm(i, q); },        // search result, serving sheet
      plus: name => { L.quickLogRecent(name); return rows()[rows().length - 1]; },       // the + on the Yours row
      again: (name, i, q) => { L.logRecentFood(name); return confirm(i, q); },             // tapping the Yours row
      searchPlus: food => { L.quickLogSearchFood(food); return rows()[rows().length - 1]; },
      preview: () => el('sm-micros-preview').innerHTML };
  };
  const common = name => {
    const row = RAW.find(r => r[0] === name);
    H.ok(!!row, name + ' is in the app’s own food table');
    return H.load(['_buildCommonFood'], {})._buildCommonFood(row);
  };

  { // Oats, weighed: 80 g.
    const k = kitchen(), oats = common('Oats, dry');
    const first = k.sheet(oats, 1, 80);
    H.eq([first.serving, first.fiber, first.cal], ['g', 8, 303], '80 g of oats is 8 g of fibre, from 10 g per 100 g (it was 3.2)');
    H.ok(/Fibre 8g/.test(k.preview()), 'and the sheet showed the same 8 g before it was saved');
    const tub = k.sheet(common('Oats, dry'), 0, 1);
    H.eq([tub.serving, tub.fiber], ['1/2 cup (40g)', 4], 'its own half cup (40 g) is 4 g');
    H.eq(k.pick(k.plus('Oats, dry')), k.pick(tub), 'the + on Yours adds exactly what the sheet adds for its first serving');
    H.eq(k.pick(k.again('Oats, dry', 1, 80)), k.pick(first), 'and logging 80 g again from Yours adds what it added the first time');
  }
  { // Chicken breast: typed 170 g, the 100 g row, and its own breast.
    const k = kitchen(), ch = common('Chicken breast, cooked');
    const typed = k.sheet(ch, 1, 170);
    H.ok(/type the exact amount/.test(ch.servings[1].name), 'CALIBRATION: the second choice on the sheet is "type the exact amount"');
    H.eq(typed.sodium, 125.8, '170 g of chicken typed in is 125.8 mg of sodium (it was 213.9)');
    H.ok(/Sodium 126mg/.test(k.preview()), 'and the sheet showed 126 mg, the same figure rounded');
    const hundred = k.sheet(common('Chicken breast, cooked'), 2, 1);
    H.eq([hundred.serving, hundred.sodium], ['100 g', 74], 'its 100 g row is 74 mg, which is what the table says per 100 g');
    H.eq(k.sheet(common('Chicken breast, cooked'), 1, 255).sodium, 188.7, 'and 255 g is 188.7 mg');
    const breast = k.sheet(common('Chicken breast, cooked'), 0, 1);
    H.eq(k.pick(k.plus('Chicken breast, cooked')), k.pick(breast), 'the + adds what the sheet adds for one breast');
    H.eq(k.pick(k.again('Chicken breast, cooked', 1, 170)), k.pick(typed), 'and 170 g again from Yours is the same as the first time');
  }
  { // Banana, and an edited row comes back the same.
    const held = { v: null }, k = kitchen(null, held), ban = common('Banana');
    const two = k.sheet(ban, 0, 2);
    H.eq([two.fiber, two.sugar], [6.2, 28.4], 'two medium bananas carry their fibre and sugar');
    H.eq(k.pick(k.plus('Banana')), k.pick(k.sheet(common('Banana'), 0, 1)), 'the + equals the sheet for one banana');
    k.L.editFoodEntry('5/12/2026', two.id);
    H.eq(k.preview().match(/Fibre [\d.]+g/) && k.preview().match(/Fibre [\d.]+g/)[0], 'Fibre 6.2g', 'editing that row shows the fibre it saved');
    k.el('sm-serving-select').value = '0'; k.L.addFoodToLog();
    const edited = k.rows().find(r => r.id === two.id);
    H.eq(k.pick(edited), k.pick(two), 'and saving the edit unchanged keeps every figure');
    // A label correction saved since does not move one figure of the row while its calories stay put.
    held.v = { fiber: 9 };
    k.L.editFoodEntry('5/12/2026', two.id); k.el('sm-serving-select').value = '0'; k.L.addFoodToLog();
    H.eq(k.pick(k.rows().find(r => r.id === two.id)), k.pick(two), 'editing it after a correction was saved keeps its figures together');
  }
  { // A scanned product: per 100 g, with its own 45 g serving, as the scanner queue hands it over.
    const scan = () => ({ per100: true, name: 'Protein bar', cal: 400, pro: 30, carb: 40, fat: 12, fiber: 10, sugar: 5, sodium: 300, copper: 0.012,
      servings: [{ name: '1 bar (45g)', gramsEquiv: 45, cal: 180, pro: 13.5, carb: 18, fat: 5.4 }, { name: '100g', cal: 400, pro: 30, carb: 40, fat: 12 }] });
    const k = kitchen();
    const searchPlus = k.searchPlus(scan());
    H.eq([searchPlus.serving, searchPlus.fiber, searchPlus.sodium], ['1 bar (45g)', 4.5, 135], 'the + on a scanned bar adds one bar’s fibre and sodium');
    const bar = k.sheet(scan(), 0, 1);
    H.eq(k.pick(bar), k.pick(searchPlus), 'the sheet adds the same for one bar');
    H.eq(k.pick(k.plus('Protein bar')), k.pick(bar), 'and so does the + on Yours afterwards');
    H.eq(bar.copper, 0.01, 'a small figure like its copper is kept (0.0054 mg, saved to the hundredth)');
    H.eq(k.pick(k.again('Protein bar', 0, 1)), k.pick(bar), 'and tapping it on Yours adds the same, its copper included');
  }
  { // A food the web search found: figures for one serving, no per 100 g.
    const web = () => ({ name: 'Greek yoghurt tub', cal: 120, pro: 15, carb: 8, fat: 3, fiber: 1, sugar: 6, sodium: 70, per100: false, source: 'Web',
      servings: [{ name: '1 tub (170g)', cal: 120, pro: 15, carb: 8, fat: 3 }] });
    const k = kitchen();
    const tub = k.sheet(web(), 0, 1);
    H.eq([tub.fiber, tub.sodium], [1, 70], 'a web food’s figures are for its one tub');
    H.eq(k.pick(k.plus('Greek yoghurt tub')), k.pick(tub), 'and the + on Yours adds the same');
    H.eq(k.sheet(web(), 1, 85).sodium, 35, 'half its weight typed in is half the sodium');
    H.eq(k.pick(k.searchPlus(web())), k.pick(tub), 'the + in search agrees with the sheet');
  }
  { // A label correction reaches every weighed serving, the + included.
    const k = kitchen({ cal: 150, sodium: 200 });
    H.eq(k.sheet(common('Chicken breast, cooked'), 0, 1).sodium, 340, 'a corrected 200 mg per 100 g makes one 170 g breast 340 mg');
    H.eq(k.searchPlus(common('Chicken breast, cooked')).sodium, 340, 'and the + says 340 too');
  }

  // ── dayandmoney-3 ────────────────────────────────────────────────────────────────────────────────────
  H.section('money from not buying is counted per purchase skipped, not per week');
  {
    const L = H.load(['viceSpendPicture'], { viceCleanDays: v => v._clean, viceIsAbstinence: () => true });
    const ago = d => new Date(Date.now() - d * 86400000).toISOString();
    const buy = (clean, sinceBuy) => L.viceSpendPicture({ costAmount: 200, costPer: 'purchase', lastsDays: 30, lastPurchase: ago(sinceBuy), _clean: clean });
    H.eq(buy(5, 8).avoided, 0, '$200 that lasts 30 days, bought 3 days before the clean start: nothing reclaimed at 5 days (it said $143)');
    H.eq(buy(67, 70).avoided, 400, 'and two skipped buys, $400, at 67 days (it said $1,914)');
    H.eq(buy(5, 8).nextBuyInDays, 22, 'the next buy would have been in 22 days');
    H.eq(L.viceSpendPicture({ costAmount: 35, costPer: 'week', _clean: 5 }).avoided, 25, 'CONTROL: $35 a week for 5 days is still $25');
    H.eq(L.viceSpendPicture({ costAmount: 10, costPer: 'day', _clean: 5, cleanDaysTotal: 3 }).avoided, 80, 'CONTROL: and $10 a day over 8 banked days is $80');
  }

  // ── dayandmoney-4 ────────────────────────────────────────────────────────────────────────────────────
  H.section('the burn is described where it really shows, and nowhere it does not');
  {
    const drawn = [], toasts = [];
    const L = H.load(['showWorkoutSummary', 'confirmScreenshotWorkout', '_todayLocalISO'], { ls: store().ls, _escFew: x => x,
      recomputeWorkoutBurns() {}, defaultNutGoals: () => ({ pro: 170 }), nutGentle: () => false, haptic() {}, getDayCount: () => 3,
      _capWorkouts: a => a, showToast: (a, b) => toasts.push(a + ' / ' + b),
      document: { createElement: () => ({ style: {} }), body: { appendChild: m => drawn.push(m.innerHTML) }, getElementById: () => ({}) } });
    L.showWorkoutSummary({ durationMin: 43, vol: 4000, sets: 12, exercises: 4, prs: [] });
    const said = drawn.join('').replace(/<[^>]+>/g, '');
    H.ok(/~258 cal burned\. It shows under Net today in Nourish\./.test(said), 'the finished-workout sheet says the burn shows under Net today');
    H.ok(/does not add to your calories left, because your target already counts training/.test(said), 'and that it does not add to calories left');
    H.ok(!/added to today/.test(said), 'it no longer says the burn was added to today');
    L.confirmScreenshotWorkout({ workoutType: 'Run', durationMinutes: 30, calories: 310 });
    H.ok(/30 min · 310 cal burned\.$/.test(toasts[0] || ''), 'and the screenshot import says "310 cal burned", not "added to today": ' + toasts[0]);
  }

  // ── dayandmoney-6 ────────────────────────────────────────────────────────────────────────────────────
  H.section('the weekly review counts the urges the Fight tab counts');
  {
    const now = Date.now(), day = 86400000, tiles = [];
    const log = [1, 2, 3, 4, 5].map(d => ({ ts: new Date(now - d * day).toISOString(), won: true }))
      .concat([{ ts: new Date(now - day).toISOString(), won: false }, { ts: new Date(now - 10 * day).toISOString(), won: true }]);
    const L = H.load(['initReviewTab'], { ls: store({ totry_fight_log: log, totry_wins: [] }).ls, loadV() {}, getDayCount: () => 40,
      getStreak: () => 2, renderReviewHistory() {},
      document: { createElement: () => ({}), getElementById: id => id === 'week-stats' ? { appendChild: m => tiles.push(m.innerHTML) } : null } });
    L.initReviewTab();
    const read = tiles.map(t => t.replace(/<div class="ios-stat-label">([^<]*)<\/div><div class="ios-stat-value">([^<]*)<\/div>/, '$1=$2'));
    H.eq(read, ['Day=40', 'Urges met=5', 'Habits=2'], 'five urges met this week reads 5, under the Fight tab’s own words (it read "Vice wins 0")');
  }

  // ── dayandmoney-7, newperson-6 (the year) ────────────────────────────────────────────────────────────
  H.section('the year in review has no win rate, and a first lift is not a record');
  {
    const yr = new Date().getFullYear(), at = d => new Date(yr, 0, d, 12).toISOString(), drawn = [];
    const s = store({ totry_fight_log: [{ ts: at(2), won: true }, { ts: at(3), won: false }, { ts: at(4), won: true }],
      totry_prs: { 'Bench Press': { orm: 100 }, 'Back Squat': { orm: 120, first: true } } });
    const L = H.load(['computeYearInReview', 'showYearInReview'], { ls: s.ls, ritualLog: k => s.ls(k) || [], loadV() {}, vices: [],
      viceCleanDays: () => 0, totalReclaimed: () => 0, curSym: () => '$', wDelta: x => String(x), haptic() {},
      iosRow: o => '[' + o.title + '=' + o.value + ']', document: { createElement: () => ({}), body: { appendChild: m => drawn.push(m.innerHTML) } } });
    const st = L.computeYearInReview(yr);
    H.eq([st.totalWins, st.totalFights, 'winRate' in st], [2, 3, false], 'the year keeps its wins and fights and no rate between them');
    L.showYearInReview(yr);
    const html = drawn.join('');
    H.ok(!/win rate/i.test(html), 'the sheet has no "Battle win rate" row');
    H.ok(/\[Exercises with PRs=1\]/.test(html), 'and counts one lift with a record, not the squat whose only figure is its first');
  }

  // ── dayandmoney-8 ────────────────────────────────────────────────────────────────────────────────────
  H.section('cardio logged this morning is stamped this morning');
  {
    const CARDIO_TYPES = table('CARDIO_TYPES', '{', '\n};');
    const T = new Date(2026, 11, 5, 7, 5).getTime(), F = clockAt(T);
    const iso = d => H.load(['_todayLocalISO'], {})._todayLocalISO(d);
    const g = (s, els) => ({ Date: F, ls: s.ls, CARDIO_TYPES, _capWorkouts: a => a, recomputeWorkoutBurns() {}, haptic() {}, showToast() {},
      nutGentle: () => false, dispToM: x => x * 1000, document: { getElementById: id => els[id] || null } });
    const add = date => {
      const s = store(), els = { 'cardio-type': { value: 'Other' }, 'cardio-time': { value: '30' }, 'cardio-date': { value: date } };
      H.load(['saveCardioManually', '_parseCardioTime', '_todayLocalISO'], g(s, els)).saveCardioManually();
      return s.db.totry_workouts[0].ts;
    };
    H.eq(add(iso(new Date(T))), new Date(T).toISOString(), 'a walk logged at 7:05 for today is stamped 7:05 (it was noon, in the future)');
    H.eq(add(iso(new Date(2026, 11, 3))), new Date(2026, 11, 3, 12).toISOString(), 'CONTROL: one for an earlier day is still noon that day');
    const edit = (ts, date) => {
      const s = store({ totry_workouts: [{ id: 'w1', ts, type: 'Other' }] });
      const els = { 'edit-cardio-type': { value: 'Other' }, 'edit-cardio-date': { value: date } };
      H.load(['saveEditTraining', '_parseCardioTime', '_todayLocalISO'], g(s, els)).saveEditTraining('w1');
      return s.db.totry_workouts[0].ts;
    };
    const six = new Date(2026, 11, 5, 6, 30).toISOString();
    H.eq(edit(six, iso(new Date(T))), six, 'editing this morning’s session without moving it keeps 6:30');
    H.eq(edit(new Date(2026, 11, 2, 18).toISOString(), iso(new Date(T))), new Date(T).toISOString(), 'moved onto today it is stamped now, not noon');
    H.eq(edit(six, iso(new Date(2026, 11, 3))), new Date(2026, 11, 3, 12).toISOString(), 'CONTROL: moved to an earlier day it is noon that day');
  }

  // ── newperson-3 ──────────────────────────────────────────────────────────────────────────────────────
  H.section('"Done for today" with nothing logged does not mark the day logged');
  {
    const tap = seed => {
      const s = store(seed), said = [], felt = [];
      let painted = 0;
      H.load(['markDailyLogsDone'], { ls: s.ls, renderDailyDoneState: () => { painted++; }, haptic: h => felt.push(h),
        showToast: (a, b) => said.push(a + ' / ' + b) }).markDailyLogsDone();
      const today = H.load(['dayKeyOf'], {}).dayKeyOf();
      return { flag: s.db['totry_daily_logged_' + today], painted, said: said[0], felt: felt[0] };
    };
    const none = tap({});
    H.eq([none.flag, none.painted, none.felt], [undefined, 0, 'tap'], 'with nothing logged the day is not flagged and the button is not turned to "Logged"');
    H.ok(/^Nothing logged yet/.test(none.said), 'and the toast still says what to do');
    const today = H.load(['dayKeyOf'], {}).dayKeyOf();
    const some = tap({ totry_trackers: { [today]: { sleep: 7 } } });
    H.eq([some.flag, some.painted, some.felt], [1, 1, 'success'], 'CONTROL: with sleep logged it is flagged as before');
  }

  // ── newperson-4 ──────────────────────────────────────────────────────────────────────────────────────
  H.section('exercise search finds a push-up however it is spelled');
  {
    const EXERCISE_DB = table('EXERCISE_DB', '{', '\n};');
    const search = (q, mine) => {
      const shown = [];
      const res = { className: '', innerHTML: '', appendChild: e => shown.push(e.innerHTML) };
      const g = { EXERCISE_DB, _exSearchGen: 0, getCustomExercises: () => mine || [], getSharedExercises: () => [], api: async () => '[]',
        _escFew: x => x, _jsAttr: x => x, svgIcon: () => '', addExerciseToSession() {}, openCreateExercise() {}, console,
        document: { getElementById: id => id === 'pt-ex-results' ? res : (id === 'pt-pick' ? { classList: { add() {} } } : null), createElement: () => ({}) } };
      return H.load(['searchExercises', '_exerciseSpellingKey', '_exerciseQueryKey'], g).searchExercises(q, { typeahead: true }).then(() => shown.map(h => (h.match(/<div class="ex-name">([^<]*)/) || [])[1]).filter(n => n && !/Create a new/.test(n)));
    };
    H.defer(Promise.all(['push ups', 'pushup', 'press up', 'press-ups', 'pushups', 'squats', 'pull ups', 'situps'].map(q => search(q)))
      .then(r => {
        ['push ups', 'pushup', 'press up', 'press-ups', 'pushups'].forEach((q, i) =>
          H.eq(r[i][0], 'Push-Up', '"' + q + '" finds the Push-Up first (' + r[i].length + ' found)'));
        H.ok(r[5].length > 3 && r[5].every(n => /squat/i.test(n)), '"squats" finds the squats');
        H.eq(r[6][0], 'Pull-Up', '"pull ups" finds the Pull-Up first');
        H.ok(r[7].some(n => /sit-?up/i.test(n)), '"situps" finds a sit-up');
      }));
    // CONTROLS: what matches as typed is listed first, exactly as before, in the library's own order. Worked out
    // here from the table itself, the way the search always did it, so the new spellings can only come after.
    const asTyped = q => { const seen = new Set(), out = [];
      Object.keys(EXERCISE_DB).forEach(bp => EXERCISE_DB[bp].forEach(e => {
        if (![e.name, e.primary].some(t => t && String(t).toLowerCase().includes(q))) return;
        const k = e.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(e.name); } }));
      return out; };
    const CONTROLS = ['push-up', 'pull-up', 'sit-up', 'lunge', 'squat', 'plank', 'deadlift', 'bench', 'abs'];
    H.defer(Promise.all(CONTROLS.map(q => search(q))).then(now => CONTROLS.forEach((q, i) => {
      const was = asTyped(q);
      H.ok(was.length > 0, 'CALIBRATION: "' + q + '" matches ' + was.length + ' as typed');
      H.eq(now[i].slice(0, was.length), was, '"' + q + '" still lists those first, in the same order (top: ' + now[i][0] + ')');
    })));
    // And a match only by another spelling comes after them, even one of their own.
    H.defer(search('push-up', [{ name: 'Pushups on rings', primary: 'chest' }]).then(r => {
      const was = asTyped('push-up');
      H.eq([r.slice(0, was.length), r[was.length]], [was, 'Pushups on rings'], 'their own "Pushups on rings" is found by "push-up", after the library\u2019s Push-Ups');
    }));

    // THE ROUTINE BUILDER HAS ITS OWN BOX (Train \u2192 Build a routine), and it said "No library match \u2014 tap
    // + Add" to "push ups", so + Add put a second name for the Push-up into the routine, with its own records.
    const build = q => {
      const box = { innerHTML: '' };
      H.load(['builderSearchExercises', '_exerciseSpellingKey', '_exerciseQueryKey'], { EXERCISE_DB,
        document: { getElementById: id => id === 'builder-ex-suggestions' ? box : null } }).builderSearchExercises(q);
      return (box.innerHTML.match(/<div style="font-size:var\(--t-base\)">[^<]*/g) || []).map(d => d.replace(/^.*>/, ''));
    };
    ['push ups', 'pushup', 'press-ups', 'pushups'].forEach(q =>
      H.eq(build(q)[0], 'Push-Up', 'in the routine builder "' + q + '" offers the Push-Up first'));
    H.eq(build('pull ups')[0], 'Pull-Up', 'and "pull ups" offers the Pull-Up');
    H.ok(build('lunges').length > 2 && build('lunges').every(n => /lunge/i.test(n)), 'and "lunges" offers lunges');
    // CONTROLS: what matched as typed is offered first and in the same order, body-part matches included.
    const builderAsTyped = q => { const out = [];
      Object.keys(EXERCISE_DB).forEach(bp => EXERCISE_DB[bp].forEach(e => {
        if (e.name.toLowerCase().includes(q) || bp.includes(q) || String(e.primary || '').toLowerCase().includes(q)) out.push(e.name); }));
      return out.slice(0, 8); };
    ['bench', 'squat', 'chest', 'push-up', 'curl'].forEach(q => {
      const was = builderAsTyped(q);
      H.ok(was.length > 0, 'CALIBRATION: "' + q + '" matches ' + was.length + ' in the builder as typed');
      H.eq(build(q).slice(0, was.length), was, 'the builder still offers "' + q + '" matches first, in the same order');
    });
    H.ok(/No library match/.test((() => { const box = { innerHTML: '' }; H.load(['builderSearchExercises', '_exerciseSpellingKey', '_exerciseQueryKey'],
      { EXERCISE_DB, document: { getElementById: () => box } }).builderSearchExercises('zqxwv'); return box.innerHTML; })()),
      'and a word that is no exercise still says so');
  }

  // ── newperson-6 ──────────────────────────────────────────────────────────────────────────────────────
  H.section('the first figure for a lift is a starting point, not a personal record');
  {
    const gym = seed => {
      const s = store(seed);
      const L = H.load(['detectAndRecordPRs', '_liftHasPast', 'estE1RM', '_ptIntel'], { ls: s.ls, syncToCloud() {} });
      return { s, L };
    };
    const sets = (w, r) => [{ name: 'Back Squat', sets: [{ weight: w, reps: r, done: true }] }];
    const session = { exercises: sets(80, 5) };

    // At the finish, with no tick before it: the saved session is the only one there is.
    const alone = gym({ totry_workouts: [session] });
    H.eq(alone.L.detectAndRecordPRs(session.exercises), [], 'finishing a first session lists no record');
    H.eq(alone.s.db.totry_prs && alone.s.db.totry_prs['Back Squat'] && alone.s.db.totry_prs['Back Squat'].first, true, 'and keeps the figure as the first');

    // At the tick, the live code from renderSets.
    const code = H.code(H.html), open = "if(w&&r&&(s.type||'normal')!=='warmup'){";
    const at = code.indexOf(open);
    H.ok(at > -1 && code.indexOf(open, at + 1) === -1, 'the tick’s record check was found once');
    let i = at + open.length - 1, d = 0;
    for (; i < code.length; i++) { if (code[i] === '{') d++; else if (code[i] === '}' && !--d) break; }
    const tickSrc = code.slice(at, i + 1);
    const tick = (g, w, r) => {
      const said = [];
      const pr = new Function('w', 'r', 's', 'ex', 'ls', 'estE1RM', '_liftHasPast', 'showToast', 'showVerseToast', 'setTimeout',
        'let _sessionPRs=[];' + tickSrc + ';return _sessionPRs;')(w, r, {}, { name: 'Back Squat' }, g.s.ls, g.L.estE1RM, g.L._liftHasPast,
        (a, b) => said.push(a + ' / ' + b), () => said.push('verse'), f => f());
      return { said, pr };
    };

    const fresh = gym({});
    const t1 = tick(fresh, 80, 5);
    H.eq([t1.said, t1.pr], [[], []], 'ticking the very first squat set says nothing about a record');
    H.eq(fresh.s.db.totry_prs['Back Squat'].first, true, 'the figure is kept, marked as the first');
    H.eq(tick(fresh, 85, 5).said, [], 'and a heavier set in that same first session is still not a record');
    fresh.s.ls('totry_workouts', [session]);
    H.eq(fresh.L.detectAndRecordPRs(session.exercises), [], 'the finish sheet lists no record for it');
    H.ok(!/NEW PRs/.test(fresh.L._ptIntel()), 'and the coach is not told to celebrate it');
    H.ok(/Back Squat ~/.test(fresh.L._ptIntel()), 'though it does know the figure');

    // Another day, beaten: that IS a record, celebrated in all three places.
    const later = gym({ totry_prs: { 'Back Squat': { orm: 93, date: '1 Dec 2026', first: true } }, totry_workouts: [session] });
    const t2 = tick(later, 90, 5);
    H.ok(/^New PR!/.test(t2.said[0] || '') && t2.pr.length === 1, 'beating it on a later day is celebrated at the tick');
    H.ok(!later.s.db.totry_prs['Back Squat'].first, 'and is a record, not a first figure');
    const later2 = gym({ totry_prs: { 'Back Squat': { orm: 93, date: '1 Dec 2026', first: true } }, totry_workouts: [session] });
    later2.s.ls('totry_workouts', [session, { exercises: sets(90, 5) }]);
    H.eq(later2.L.detectAndRecordPRs(sets(90, 5)).length, 1, 'and in the finish sheet');
    H.ok(/NEW PRs this week \(celebrate\): Back Squat/.test(later2.L._ptIntel()), 'and to the coach');

    // History counts even with no stored best (a record list cleared, or kept before records existed).
    const known = gym({ totry_workouts: [session] });
    H.eq(tick(known, 85, 5).pr.length, 1, 'CONTROL: a lift already in their history is a real record when beaten');
  }
};
