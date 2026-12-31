// v679.3 (the live site): the year turns without the app getting the year wrong.
// Found by driving the live bytes with the clock across midnight on 31 Dec 2026, each finding reproduced by a second
// reader: (1) the year review was offered only 27-31 December, so one that waited for a calm Home (v679.2) and did not
// get it was never offered; (2) Soul's year picker defaulted to the current year, so on 1 January it opened
// "2027 in review", empty; (3) catholicFastingDay said "Friday — the Church's ancient day of penance" on Christmas Day
// and on 1 January, both solemnities, when canon 1251 lifts Friday abstinence; (4) the eating-disorder card gave
// Butterfly's number with no sign it closes on national public holidays, and 1 January is one.
// Each check runs the shipped function on a pinned clock; each injection puts one defect back and must be caught.
module.exports = H => {
  H.section('v679.3: the year turns — review window, year picker, Friday on a solemnity, Butterfly\'s hours');
  let CHECK = '', CLEAR = '', CTRL = '', FAST = '', EASTER = '';
  try { CHECK = H.extractFn('checkYearInReviewPrompt'); CLEAR = H.extractFn('_homeIsClear'); CTRL = H.extractFn('renderRecordControls');
    FAST = H.extractFn('catholicFastingDay'); EASTER = H.extractFn('easterDate'); } catch (e) { }
  H.ok(!!(CHECK && CLEAR && CTRL && FAST && EASTER), 'v679.3: the five functions were found by name');
  if (!(CHECK && CLEAR && CTRL && FAST && EASTER)) return;
  const pinned = when => { const T = new Date(when).getTime(); return class D extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; };

  // (1) the review window
  const prompt = (src, when) => {
    const store = {}, shown = [], timers = [];
    const tab = { classList: { contains: c => c === 'active' } };
    const document = { visibilityState: 'visible', getElementById: id => id === 'tab-home' ? tab : null, querySelector: () => null };
    const G = { document, getComputedStyle: () => ({ display: 'none' }), Date: pinned(when), ls: (k, v) => { if (v === undefined) return store[k]; store[k] = v; },
      daysInstalled: () => 90, setTimeout: f => { timers.push(f); return 1; }, showYearInReview: y => shown.push(y) };
    const fn = new Function(...Object.keys(G), CLEAR + '\n' + src + '\nreturn checkYearInReviewPrompt;')(...Object.values(G));
    fn(); timers.splice(0).forEach(f => f());
    return shown;
  };
  // (2) the year picker
  const picker = (src, when) => {
    const sel = { value: '', innerHTML: '', closest: () => ({ style: {} }) };
    const G = { document: { getElementById: id => id === 'year-review-select' ? sel : null }, Date: pinned(when), updateSynthesisCount: () => {},
      ls: k => (k === 'totry_start' ? new Date(2026, 2, 1).getTime() : null) };
    new Function(...Object.keys(G), src + '\nreturn renderRecordControls;')(...Object.values(G))();
    return sel.value;
  };
  // (3) Friday penance
  const fast = src => new Function('faithTradition', EASTER + '\n' + src + '\nreturn catholicFastingDay;')(() => 'christianity');
  const kind = (f, y, m, d) => { const r = f(new Date(y, m - 1, d, 12)); return r ? r.kind : null; };

  const CHECKS = {
    window: s => JSON.stringify(prompt(s, '2027-01-03T10:00:00')) === '[2026]' && JSON.stringify(prompt(s, '2026-12-29T10:00:00')) === '[2026]' && prompt(s, '2027-01-09T10:00:00').length === 0,
    picker: s => picker(s, '2027-01-01T09:00:00') === '2026' && picker(s, '2027-02-01T09:00:00') === '2027',
    solemnity: s => { const f = fast(s); return kind(f, 2027, 1, 1) === null && kind(f, 2026, 12, 25) === null && kind(f, 2027, 4, 2) === null && kind(f, 2027, 6, 4) === null && kind(f, 2027, 3, 19) === null; },
    ordinary: s => { const f = fast(s); return kind(f, 2027, 1, 8) === 'Friday' && kind(f, 2027, 3, 12) === 'Lenten Friday' && kind(f, 2027, 3, 26) === 'Good Friday' && kind(f, 2027, 2, 10) === 'Ash Wednesday' && kind(f, 2027, 1, 2) === null; },
  };
  H.ok(CHECKS.window(CHECK), 'the year review is offered from 27 December to 7 January, and in January it is 2026\'s; on 9 January nothing opens');
  H.ok(CHECKS.picker(CTRL), 'Soul\'s year picker opens 2026 on 1 January, and 2027 from February');
  H.ok(CHECKS.solemnity(FAST), 'no Friday penance on a solemnity: 1 Jan 2027, Christmas 2026, Easter Friday, the Sacred Heart, and St Joseph inside Lent');
  H.ok(CHECKS.ordinary(FAST), 'calibration: an ordinary Friday, a Lenten Friday, Good Friday and Ash Wednesday still say so, and a Saturday says nothing');
  const butterfly = /Butterfly Foundation[^\n]*closed on national public holidays/.test(H.html);
  H.ok(butterfly, 'the eating-disorder card says Butterfly is open 8am to midnight and closed on national public holidays');

  const inject = (src, a, b) => { if (src.split(a).length !== 2) throw new Error('anchor not found once: ' + a.slice(0, 50)); return src.replace(a, () => b); };
  H.ok(!CHECKS.window(inject(CHECK, 'if(dec || jan){', 'if(dec){')), 'INJECT: closing the window at midnight on the 31st is caught');
  H.ok(!CHECKS.picker(inject(CTRL, ': def);', ': now);')), 'INJECT: a picker that defaults to the new year is caught');
  H.ok(!CHECKS.solemnity(inject(FAST, 'if(dow===5 && _solemnity) return null;', '')), 'INJECT: Friday penance on a solemnity again is caught');
};
