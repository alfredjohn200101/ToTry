// Setup is the first place anybody types in this app. Two faults sat there together, both live: the help sheet was
// drawn BEHIND setup (no number could be tapped), and the identity box judged the app's rewritten sentence instead of
// the words the person typed. The real functions run; each check also runs with its fault put back.
module.exports = H => {
  const swap = (src, from, to) => { const out = src.split(from).join(to); if (out === src) throw new Error('the injection changed nothing: ' + from); return out; };

  H.section('the crisis sheet is drawn over setup, and under the toast and the app lock');
  const z = re => { const m = re.exec(H.html); return m ? +m[1] : NaN; };
  const setup = z(/\n\.ob\{[^}]*z-index:(\d+)/), toast = z(/\n\.milestone-toast\{[^}]*position:fixed[^}]*z-index:(\d+)/);
  const lock = +(/z-index:(\d+)/.exec(H.extractFn('_lockOverlay')) || [])[1];
  H.ok(setup > 0 && toast > 0 && lock > 0, 'all three layers were read (' + [setup, toast, lock] + ')');
  const meet = src => { let sheet = null;
    new Function('document', 'showCrisisResponse', 'haptic', 'showToast', '_escFew', src + '; journalMeetCrisis("suicide", null, { saved: false });')(
      { querySelectorAll: () => [], createElement: () => ({ style: {} }), body: { appendChild: m => { sheet = m; } } }, () => {}, () => {}, () => {}, x => x);
    const at = +(sheet && sheet.style.zIndex); return at > setup && at < toast && at < lock; };
  const jm = H.extractFn('journalMeetCrisis');
  H.ok(meet(jm), 'over setup, so every number can be tapped there');
  H.ok(!meet(swap(jm, "zIndex = '1000'", "zIndex = '500'")), 'CALIBRATION: at the ordinary sheet height it is behind setup');

  H.section('setup judges what the person typed, not only the sentence the app makes of it');
  const ID = H.load(['_identitySentence', '_identityLead', '_identityGap', '_identityNamed', '_identityUnframe']);
  const D = H.load(['detectCrisis', 'crisisInAny', 'journalCrisisOf']);
  const run = (src, typed) => {
    const log = { met: 0, kept: null, next: false };
    const g = { ...ID, ...D, window: { scrollTo() {} }, journalMeetCrisis: (k, back, o) => { if (k && o.saved === false) log.met++; return !!k; },
      ls: (k, v) => { if (k === 'totry_identity' && v !== undefined) log.kept = v; return null; },
      document: { querySelectorAll: () => [], getElementById: id => id === 'ob-identity' ? { value: typed } : { classList: { add() { log.next = true; } } } } };
    new Function(...Object.keys(g), src + '; obNextToWhy();')(...Object.values(g));
    return log;
  };
  const src = H.extractFn('obNextToWhy');
  const disclosed = ['I want to kill myself', 'I want to be dead', 'take my own life', 'I am a burden to my family', "I'm a burden", 'give up on life'];
  disclosed.forEach(t => H.eq(run(src, t), { met: 1, kept: null, next: false }, 'setup meets "' + t + '", and never stores it as who they are'));
  ['...isn’t ruled by what tempts them', 'sober', 'someone my kids can count on', 'I am dead to sin', 'keeps their promises'].forEach(t => {
    const r = run(src, t);
    H.ok(!r.met && !!r.kept && r.next, 'and lets "' + t + '" through');
  });
  H.ok(disclosed.some(t => !run(swap(src, 'crisisInAny([_identityRaw, identity])', 'crisisInAny([identity])'), t).met),
    'CALIBRATION: judging only the rewritten sentence misses some of these');
};
