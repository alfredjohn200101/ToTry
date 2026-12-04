// The evening examen asks five questions and checks EACH answer. It used to join the five and ask once, which
// destroys the sentence end every clause-bounded pattern needs, so a disclosure in one box was silenced by the
// ordinary words in the others. The real saveExamen body runs here. The detector is a stand-in with the one
// property that matters: it needs the sentence to END where the person ended it (npm run crisis drives the real one).
module.exports = H => {
  H.section('the examen checks each answer, never the five joined');
  const detectCrisis = t => /(?:^|[.!?\n]\s*)i cant go on\s*(?:[.!?,]|$)/i.test(String(t)) ? 'suicide' : null;
  const crisisInAny = new Function('detectCrisis', H.extractFn('crisisInAny') + '; return crisisInAny;')(detectCrisis);
  const build = src => answers => {
    const met = [], saved = {};
    const ls = (k, v) => { if (v === undefined) return saved[k] || null; saved[k] = v; return v; };
    const doc = { createElement: () => ({ className: '', innerHTML: '' }), body: { appendChild() {} } };
    new Function('ls', 'crisisInAny', 'journalCrisisOf', 'journalMeetCrisis', '_examenAnswers', 'logEvent', 'dayKeyOf', 'getDayCount',
      'updateExamenCount', 'closeOpenSheets', 'document', 'haptic', 'showToast', '_examenNoun', '_examenClose', '_escFew', '_EVE_PRAYERS',
      src + '; return saveExamen;')(ls, crisisInAny, detectCrisis, k => { if (k) { met.push(k); return true; } return false; },
      answers, () => {}, () => '1/1/2027', () => 3, () => {}, () => {}, doc, () => {}, () => {}, () => 'Examen',
      () => ({ q: '', r: '', toast: '' }), s => s, { secular: { text: '' } })();
    return { met, row: (saved.totry_examens || [])[0] };
  };
  const ordinary = { gratitude: 'my sister rang', petition: 'patience', review: 'a slow morning', repent: 'short with the kids', renewal: 'go for a walk' };
  const src = H.extractFn('saveExamen');
  const run = build(src);
  Object.keys(ordinary).forEach(box => {
    const r = run(Object.assign({}, ordinary, { [box]: 'i cant go on' }));
    H.ok(r.met.length === 1 && !!r.row && r.row.flagged === true, 'one disclosure in "' + box + '" among four ordinary answers is met, and the row is flagged');
    H.ok(!!r.row && r.row[box] === 'i cant go on', 'and the words are kept: saved first, then met (' + box + ')');
  });
  const calm = run(ordinary);
  H.ok(calm.met.length === 0 && !!calm.row && calm.row.flagged === false, 'five ordinary answers are left alone and not flagged');
  // Fault injection: the shape this replaced. If joining stopped mattering, this test would prove nothing.
  const broken = src.replace('crisisInAny(_exAnswers)', "journalCrisisOf(_exAnswers.join(' '))");
  H.ok(broken !== src, 'the injection found the call it corrupts');
  H.ok(build(broken)(Object.assign({}, ordinary, { repent: 'i cant go on' })).met.length === 0,
    'CALIBRATION: with the answers joined again, the same disclosure is silenced');

  H.section('no crisis check anywhere is handed joined text');
  // Per line, comments stripped: a gate whose argument contains .join(, or a variable built with join() that one of
  // the next three lines hands to a gate.
  const scan = lines => {
    const bad = [];
    lines.forEach((l, i) => {
      if (/(?:detectCrisis|journalCrisisOf)\([^;]*\.join\(/.test(l)) bad.push(i + 1);
      const m = /(?:const|let|var)\s+([\w$]+)\s*=.*\.join\(/.exec(l);
      if (!m) return;
      for (let k = i; k < Math.min(lines.length, i + 4); k++) {
        const g = /(?:detectCrisis|journalCrisisOf)\(\s*([A-Za-z_$][\w$]*)/.exec(lines[k]);
        if (g && g[1] === m[1]) bad.push(k + 1);
      }
    });
    return bad;
  };
  H.ok(scan(["const a = Object.values(x).join(' ');", 'const c = journalCrisisOf(a);']).length === 1, 'the scan finds a planted join one line above its gate');
  H.ok(scan(["const c = detectCrisis([a, b].join(' '));"]).length === 1, 'and a planted join inside the call');
  const hits = scan(H.code(H.html).split('\n'));
  H.ok(hits.length === 0, 'no gate in the bundle is asked about joined text' + (hits.length ? ' — lines ' + hits.join(', ') : ''));
};
