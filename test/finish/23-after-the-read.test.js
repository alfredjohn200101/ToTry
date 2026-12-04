// WHAT A FRESH READER FOUND IN H1 TO H3. The real functions run with a fixed clock; stubs only for what they do not own.
module.exports = H => {
  const on = (day, hour, min) => new Date(2026, 11, day, hour, min || 0, 0).getTime();   // December 2026: the 3rd is a Thursday
  const clock = now => class extends Date { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } };
  const mkEl = () => ({ value: '', textContent: '', innerHTML: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    closest: () => null, scrollIntoView() {}, setAttribute() {}, appendChild() {} });

  // One phone and its evening page. open() and save() are what the person does; restart() is the app closed and reopened.
  const phone = () => {
    const store = {}, p = { t: 0, store };
    const FD = clock(() => p.t);
    const ls = (k, v) => (v === undefined ? (k in store ? JSON.parse(store[k]) : null) : (store[k] = JSON.stringify(v)));
    const names = ['completeEvening', 'initEveningTab', '_eveningFields', '_eveningHolds', '_eveningLetGo', 'nightKey', 'dayClosedToday', 'ritualLog',
      'getTGT', 'saveTGT', '_tgtKey', '_tgtSaveField', 'homePriorities', 'renderHomePriorities'];
    const boot = () => {
      const els = {}; p.el = id => els[id] || (els[id] = mkEl());
      p.L = H.load(names, {
        Date: FD, window: {}, ls, document: { getElementById: p.el, querySelector: () => null, querySelectorAll: () => [] },
        dayRating: 3, userName: '', getDayCount: () => 40, crisisInAny: () => null, haptic() {}, showToast() {}, svgIcon: () => '', reconcileBurns() {},
        applyFaithExamen() {}, applyFaithReflect() {}, renderOnThisDay() {}, renderTGT() {}, updateExamenCount() {}, autoTickHabits() {}, renderHomeHabits() {},
        logEvent() {}, eveningFinished() {}, showEveningDone() {}, setTimeout() {}, askConfirm: () => Promise.resolve(false), reachPeople: () => [], closeOpenSheets() {}, _auKeyMs: () => 0,
      });
    };
    boot();
    p.restart = boot; p.ls = ls;
    p.open = () => p.L.initEveningTab();
    p.type = (id, v) => { p.el(id).value = v; };
    p.save = () => p.L.completeEvening();
    p.evenings = () => (ls('totry_evenings') || []).map(e => e.win);
    return p;
  };

  H.section('an evening saved at 00:40 is last night’s, and the next evening does not write over it');
  [false, true].forEach(reopened => {
    const how = reopened ? 'the app closed and reopened' : 'the app left open';
    const p = phone();
    p.t = on(4, 0, 40); p.open(); p.type('evening-win', 'Thursday'); p.type('eve-task1', 'Ring Dad'); p.save();
    const first = JSON.stringify(p.ls('totry_evenings')[0]);
    H.eq(p.evenings(), ['Thursday'], how + ': calibration, 00:40 is saved');
    p.t = on(4, 19); if (reopened) p.restart(); p.open();
    H.eq([p.el('evening-win').value, p.el('eve-task1').value], ['', ''], how + ': at 19:00 the page is a new page');
    H.eq(p.L.dayClosedToday(), false, how + ': and Home says the same, the day is open');
    p.type('evening-win', 'Friday'); p.save();
    H.eq(p.evenings(), ['Friday', 'Thursday'], how + ': two nights, two entries');
    H.eq(JSON.stringify(p.ls('totry_evenings')[1]), first, how + ': and the first is exactly as it was written');
  });
  {
    const p = phone();
    p.t = on(3, 22); p.open(); p.type('evening-win', 'Thursday'); p.save();
    const ts = p.ls('totry_evenings')[0].ts;
    p.t = on(4, 0, 30); p.restart(); p.open();
    H.eq(p.el('evening-win').value, 'Thursday', 'calibration: half past midnight is still the same night, so it opens what they wrote');
    p.type('evening-win', 'Thursday, and the walk'); p.save();
    H.eq([p.evenings(), p.ls('totry_evenings')[0].ts === ts], [['Thursday, and the walk'], true], 'and a touch-up edits that one entry and keeps its stamp, so another phone does not keep both');
    p.t = on(4, 19); p.type('evening-win', 'Half a thought'); p.open();
    H.eq(p.el('evening-win').value, 'Half a thought', 'and something typed and not saved yet is never cleared');
  }

  H.section('one night rule for everything on the evening page');
  {
    const p = phone();
    p.t = on(4, 0, 50); p.L._tgtSaveField('a', 'The walk home');
    H.eq(p.L.getTGT().a, 'The walk home', 'a good thing written at 00:50 is there at 00:50');
    H.eq(Object.keys(p.ls('totry_tgt')), ['03/12/2026'], 'and belongs to Thursday night');
    p.t = on(4, 19);
    H.ok(!(p.L.getTGT() || {}).a, 'so Friday evening starts empty');
    const done = (exam, now) => { const q = phone(); q.t = now; q.ls('totry_examens', [{ ts: new Date(exam).toISOString() }]); q.open(); return q.el('examen-done-today').style.display !== 'none'; };
    H.eq([done(on(4, 0, 50), on(4, 19)), done(on(4, 19), on(4, 20)), done(on(3, 23), on(4, 1))], [false, true, true], 'the look back kept at 00:50 is Thursday’s too');
    const K = H.load(['nightKey'], { Date });
    H.eq([K.nightKey(on(4, 4, 59)), K.nightKey(on(4, 5)), K.nightKey('4/12/2026')], ['03/12/2026', '04/12/2026', '04/12/2026'], 'the night ends at five, and a stored day is already a day');
  }

  H.section('last night’s three priorities are on Home in the morning, and only then');
  {
    const seen = (typed, now, then) => {
      const p = phone();
      p.t = typed; p.open(); p.type('eve-task1', 'Ring Dad'); p.type('eve-task2', 'Gym at 6'); p.save();
      p.t = now; if (then) then(p);
      p.L.renderHomePriorities();
      return p.el('home-priorities').style.display === 'block' ? p.el('home-priorities-list').textContent : '';
    };
    const both = '1. Ring Dad\n2. Gym at 6';
    H.eq(seen(on(3, 21), on(4, 7, 30)), both, 'typed at nine, read at half seven');
    H.eq(seen(on(4, 0, 40), on(4, 7, 30)), both, 'typed at twenty to one, read that same morning');
    H.eq([seen(on(3, 21), on(3, 21, 5)), seen(on(3, 21), on(4, 0, 30))], ['', ''], 'not the minute after they are typed, they are for tomorrow');
    H.eq(seen(on(3, 21), on(5, 7, 30)), '', 'not two days later');
    H.eq(seen(on(3, 21), on(4, 20), p => { p.restart(); p.open(); p.type('evening-win', 'x'); p.save(); }), '', 'and not once the day is closed');
    const p = phone(); p.t = on(4, 8); p.ls('totry_tomorrow_tasks', { tasks: ['Ring Dad'], date: '3/12/2026' }); p.L.renderHomePriorities();
    H.eq(p.el('home-priorities-list').textContent, '1. Ring Dad', 'an older list with a day and no stamp still counts');
    const C = H.load(['homePriorities', 'nightKey', 'dayClosedToday', 'ritualLog', 'crisisInAny', 'detectCrisis'],
      { Date: clock(() => on(4, 8)), ls: k => (k === 'totry_tomorrow_tasks' ? { tasks: ['Ring Dad', 'i want to kill myself'], ts: new Date(on(3, 21)).toISOString() } : null) });
    H.eq(C.homePriorities(), ['Ring Dad'], 'a cry for help typed there is never read back as a task');
    const shell = H.html.replace(/<!--[\s\S]*?-->/g, '');
    const at = id => shell.indexOf('id="' + id + '"');
    H.ok(at('home-priorities') > at('home-habit-list') && at('home-priorities') < at('home-verse-section') && at('sabbath-card') > 0 && at('sabbath-card') < at('home-depth-toggle'),
      'they are part of today’s habits card, and Sunday’s card is above the fold');
    H.ok(/renderHomePriorities/.test(H.code(H.extractFn('refreshHomeTop'))), 'and Home asks every time it is drawn');
  }

  H.section('the first night ends, and does not open the same door again');
  {
    const ask = (fromDoor, action) => {
      const out = [], btn = {}, m = { style: {}, querySelector: () => btn };
      const L = H.load(['brotherGuidance'], { ls: () => null, getLifeState: () => null, svgIcon: () => '', haptic() {}, closeModal: () => out.push('closed'), theRelease: o => out.push('release: ' + o.did),
        getNextStep: () => ({ text: 'T', sub: 'S', action }), NEXT_STEP_ACTIONS: { feeling: () => out.push('feeling door'), train: () => out.push('train') },
        document: { createElement: () => m, body: { appendChild() {} } } });
      L.brotherGuidance(fromDoor);
      const buttons = (m.innerHTML.match(/<button[^>]*>[^<]*/g) || []).map(b => b.replace(/<[^>]*>/, ''));
      if (btn.onclick) btn.onclick();
      return { buttons, out, sub: />S</.test(m.innerHTML) };
    };
    const end = ask(true, 'feeling');
    H.eq(end.buttons, ['Done for tonight'], 'through the Feeling Door on the first night: one button, and it closes');
    H.ok(end.out.length === 2 && /^release: /.test(end.out[1]) && !end.sub, 'and it ends at the Release (' + end.out + ')');
    H.eq(ask(true, 'train').out, ['closed', 'train'], 'calibration: any other step from there is still a step');
    H.eq(ask(false, 'feeling').out, ['closed', 'feeling door'], 'calibration: asked for outside the door, the door is still what it opens');
    H.ok(/closeModal\(this\);brotherGuidance\(true\)/.test(H.code(H.html)) && (H.code(H.html).match(/brotherGuidance\(true\)/g) || []).length === 1, 'the Actually good sheet is the one that says so');
  }

  H.section('the tour says what the circles do, and its Skip fits the card');
  {
    const tour = H.code(H.html.slice(H.html.indexOf('const TOUR_STEPS'), H.html.indexOf('function endFeatureTour')));
    H.ok(/tap today.{1,6}s circle to tick the rest\.'/.test(tour) && !/when you close the day/.test(tour), 'a habit is ticked on its circle, any time of day');
    H.ok(/onclick="endFeatureTour\(\)" style="flex:0 0 auto;width:auto;/.test(tour), 'Skip is as wide as its word: .btn is full width, and it ran off the card');
  }
};
