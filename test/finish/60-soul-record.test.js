// The year picker and the Sundays count moved to Soul and kept being filled only by Settings, so a person who never
// opened Settings read an empty picker and a 0. The real filler runs here against a stand-in <select>.
module.exports = H => {
  H.section('Soul fills its own year picker and Sundays count');
  const run = (start, held, sundays) => {
    const row = { style: {} }, count = { textContent: '' };
    const sel = { _h: '', value: held, set innerHTML(v) { this._h = v; this.value = ''; }, get innerHTML() { return this._h; }, closest: () => row };
    const S = H.load(['renderRecordControls', 'updateSynthesisCount'], {
      ls: k => (k === 'totry_start' ? start : k === 'totry_syntheses' ? sundays : null),
      document: { getElementById: id => (id === 'year-review-select' ? sel : id === 'synthesis-count' ? count : null) },
    });
    S.renderRecordControls();
    return { years: (sel._h.match(/value="(\d+)"/g) || []).map(x => +x.match(/\d+/)[0]), value: sel.value, hidden: row.style.display === 'none', count: String(count.textContent) };
  };
  const now = new Date().getFullYear();
  const one = run(now + '-01-02T00:00:00Z', '', [1, 2, 3]);
  H.eq(one.years, [now], 'somebody in their first year has this year in the picker, never an empty one');
  H.ok(one.value === String(now) && one.hidden, 'it is chosen, and with one year there is no row to pick from');
  H.eq(one.count, '3', 'the Sundays count is the real one');
  const two = run((now - 2) + '-06-02T00:00:00Z', String(now - 1), []);
  H.eq(two.years, [now, now - 1, now - 2], 'every year since they started, newest first');
  H.ok(two.value === String(now - 1) && !two.hidden, 'a year already picked is kept, and the row shows');
  H.eq(run('not a date', '', null).years, [now], 'a broken start date still leaves one year');
  const go = H.code(H.html).split('\n').find(l => /if\(name==='soul'\)\{/.test(l)) || '';
  H.ok(/renderRecordControls\(\)/.test(go), 'opening Soul calls the filler');
  H.ok(/_syncExamenNounLabels\(\)/.test(go), 'and puts the tradition\'s own word for the examen on the same screen');
};
