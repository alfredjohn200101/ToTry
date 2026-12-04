// TICK A HABIT WHERE YOU SEE IT. Home and the evening run on one ring and one toggle.
module.exports = H => {
  const T = new Date(2026, 10, 18, 9, 0, 0).getTime();       // a Wednesday: two days of this week behind it
  const DAY = 86400000, iso = t => new Date(t).toISOString();
  const clock = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
  const MON = '2026-11-16';
  const mkList = () => ({ innerHTML: '', kids: [], appendChild(k) { this.kids.push(k); } });
  const app = (habits, o) => {
    o = o || {};
    const store = Object.assign({ totry_h: habits }, o.store);
    const els = { 'home-habit-list': mkList(), 'evening-habit-tick-list': mkList() };
    const said = [];
    const document = { activeElement: null, getElementById: id => els[id] || null, querySelectorAll: () => [], createElement: () => {
      const n = mkList(); n.attrs = {}; n.setAttribute = (k, v) => { n.attrs[k] = v; }; return n; } };
    const names = ['renderHomeHabits', 'renderEveningHabitTickList', 'toggleEveningHabit', 'addHabit', 'autoTickHabits', 'habitAnchor', 'tIdx', '_habitWeekStamp', '_calDaysSince', '_escFew', 'isFaithHabitName'];
    const L = H.load(names, {
      Date: clock, document, ls: (k, v) => (v === undefined ? (k in store ? store[k] : null) : (store[k] = v)),
      loadH() {}, saveH() { store.totry_h = habits; }, habits, loadV() {}, vices: [], _goalDir: () => '', daysInstalled: () => o.inst || 60,
      svgIcon: n => '<i ' + n + '>', haptic: k => said.push(k), showToast: (a, b) => said.push(a + ' ' + b), syncToCloud() {}, renderHabits() {}, curFaith: () => ({}), faithTradition: () => 'secular',
      localStorage: { getItem: () => null, setItem() {} },
    });
    const home = () => {
      L.renderHomeHabits();
      return els['home-habit-list'].innerHTML.split('<div class="hab-row">').slice(1).map(r => ({
        n: (r.match(/hab-n">([^<]*)/) || [])[1], note: (r.match(/hab-sub">([^<]*)/) || [])[1] || '',
        days: [...r.matchAll(/class="hab-day( none| on)?"/g)].map(m => (m[1] === ' on' ? 'x' : m[1] === ' none' ? '-' : 'o')).join(''),
        today: (r.match(/aria-checked="(true|false)"/) || [])[1], label: (r.match(/role="checkbox"[^>]*aria-label="([^"]*)"/) || [])[1], tap: (r.match(/role="checkbox"[^>]*onclick="([^"]*)"/) || [])[1],
      }));
    };
    const evening = () => { els['evening-habit-tick-list'].kids = []; L.renderEveningHabitTickList(); return els['evening-habit-tick-list'].kids[0].kids.map(k => k.attrs['aria-checked']); };
    return { L, home, evening, store, said, html: () => els['home-habit-list'].innerHTML };
  };
  const read = more => Object.assign({ n: 'Read 10 pages', d: [0, 0, 0, 0, 0, 0, 0], w: MON }, more);

  H.section('Home habits: today’s circle ticks and unticks, and the evening shows the same');
  {
    const a = app([read()]);
    const r = a.home()[0];
    H.ok(r.today === 'false' && r.label === 'Read 10 pages, today', 'it is a checkbox with the habit’s name on it (' + r.label + ')');
    H.eq(r.tap, 'toggleEveningHabit(0)', 'and its tap is the evening’s own toggle');
    a.L.toggleEveningHabit(0);
    H.ok(/aria-checked="true"/.test(a.html()), 'one tap: ticked, and Home has redrawn itself');
    H.eq(a.evening(), ['true'], 'the evening shows the same tick');
    H.eq(a.home()[0].note, '1 this week', 'and the row says one this week');
    a.L.toggleEveningHabit(0);
    H.eq([a.home()[0].today, a.evening()[0], a.home()[0].note], ['false', 'false', ''], 'a second tap takes it back in both, and nothing is said about nought');
    H.ok(a.said.every(x => x === 'light'), 'a light touch and no celebration (' + a.said.join(',') + ')');
    H.eq(a.store.totry_habits_touched, true, 'ticking here is the person making the list theirs');
  }

  H.section('Home habits: a habit that ticked itself can be unticked, and stays unticked today');
  {
    const a = app([{ n: 'Journal', d: [0, 0, 0, 0, 0, 0, 0], w: MON }], { store: { totry_journal: [{ ts: iso(T - 3600000), text: 'x' }] } });
    H.eq(a.home()[0].today, 'true', 'calibration: writing in the journal ticked it');
    a.L.toggleEveningHabit(0);
    H.eq([a.home()[0].today, a.evening()[0]], ['false', 'false'], 'their own untick stands');
    a.L.toggleEveningHabit(0);
    H.eq(a.home()[0].today, 'true', 'and they can tick it again');
  }

  H.section('Home habits: a day before the habit was theirs is a dash, never a miss');
  {
    const row = (h, inst) => app([h], { inst }).home()[0].days;                     // Thu Fri Sat Sun | Mon Tue
    H.eq(row(read({ c: iso(T - 30 * DAY) })), '----oo', 'a month old: this week’s two days are empty circles, last week is not on record');
    H.eq(row(read({ c: iso(T) })), '------', 'added this morning: no day before it was missed');
    H.eq(row(read({ c: iso(T - DAY) })), '-----o', 'added yesterday: yesterday counts and Monday does not');
    H.eq(row(read({ c: iso(T), d: [1, 0, 0, 0, 0, 0, 0] })), '----x-', 'a tick they really have is still shown');
    H.eq(row(read(), 2), '-----o', 'a habit from before the date was kept falls back to the day they installed');
    const b = app([]);
    b.L.addHabit('Walk after dinner');
    H.ok(b.store.totry_h.length === 1 && new Date(b.store.totry_h[0].c).getTime() === T, 'adding a habit keeps the day it was added');
    H.eq(b.home()[0].days, '------', 'so a new one starts with no misses');
  }

  H.section('Home habits: no score');
  {
    const a = app([read({ d: [1, 1, 0, 0, 0, 0, 0], pw: 3 }), read({ n: 'Pray', d: [0, 0, 0, 0, 0, 0, 0] })]);
    H.eq(a.home().map(r => r.note), ['2 of 3 this week', ''], 'a week they set a number for is measured by it; an empty one says nothing');
    H.ok(!/perfect|streak|day one|\d\/\d|Tap /i.test(a.html()), 'no perfect days, no fractions, no instructions');
    H.ok(/\.hab-tick\{width:44px;height:44px/.test(H.html), 'and the circle sits in a 44pt button');
  }
};
