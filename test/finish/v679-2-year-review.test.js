// v679.2 (the live site): the year in review never opens over help.
// checkYearInReviewPrompt runs every time Home opens and, from 27 December, showed a modal 1.5s later with no look
// at what was on screen — so the companion's sheet, the SOS, the Feeling Door, a crisis card or the breath could be
// covered by a review of the year, and since launch opens Home it raced the companion's own unbidden sheet. It now
// asks _homeIsClear() when the timer fires, and leaves the seen flag unset when it is not clear.
// These run the shipped checkYearInReviewPrompt AND the shipped _homeIsClear against a small fake page, with the
// clock pinned. Each injection puts one defect back into the extracted source and must be caught by the named check.
module.exports = H => {
  let CHECK = '', CLEAR = '';
  try { CHECK = H.extractFn('checkYearInReviewPrompt'); } catch (e) { CHECK = ''; }
  try { CLEAR = H.extractFn('_homeIsClear'); } catch (e) { CLEAR = ''; }
  H.section('v679.2: the year in review never opens over help, and waits for a calm Home instead');
  H.ok(/^function checkYearInReviewPrompt\(/.test(CHECK), 'v679.2: checkYearInReviewPrompt was found by name');
  H.ok(/^function _homeIsClear\(/.test(CLEAR), 'v679.2: and _homeIsClear, the question it asks, was found by name');
  if (!CHECK || !CLEAR) return;

  // A fake page: Home active or not, and a set of open things matched by selector.
  const page = () => {
    const st = { home: true, hidden: false, open: new Set(), shown: [] };
    const tab = { classList: { contains: c => c === 'active' && st.home } };
    const document = {
      get visibilityState() { return st.hidden ? 'hidden' : 'visible'; },
      getElementById: id => id === 'tab-home' ? tab : (['auth-container', 'onboard', 'app-lock'].indexOf(id) > -1 ? { id } : null),
      querySelector: sel => { for (const s of st.open) { if (sel.split(',').map(x => x.trim()).indexOf(s) > -1) return { s }; } return null; },
    };
    return { st, document, getComputedStyle: () => ({ display: 'none' }) };
  };
  // One person, one clock, one store; timers are held so a test fires them when it wants.
  const run = (src, { when = '2026-12-29T09:00:00', installed = 60 } = {}) => {
    const p = page(), store = {}, timers = [];
    const FIXED = new Date(when).getTime();
    class D extends Date { constructor(...a) { if (a.length) super(...a); else super(FIXED); } }
    const G = {
      document: p.document, getComputedStyle: p.getComputedStyle, Date: D,
      ls: (k, v) => { if (v === undefined) return store[k]; store[k] = v; },
      daysInstalled: () => installed,
      setTimeout: (f, ms) => { timers.push(f); return timers.length; },
      showYearInReview: y => { p.st.shown.push(y); },
    };
    const k = Object.keys(G);
    let fns = null;
    try { fns = new Function(...k, CLEAR + '\n' + src + '\nreturn [checkYearInReviewPrompt];')(...k.map(x => G[x])); } catch (e) { return { compiled: false, err: String(e) }; }
    const fire = () => { const t = timers.splice(0); t.forEach(f => f()); return t.length; };
    return { compiled: true, check: fns[0], fire, timers, store, st: p.st, key: 'totry_year_review_shown_2026' };
  };

  const HELP = ['.companion-overlay.open', '.sos-overlay.open', '.feel-door.open', '.breath-overlay', '.modal-bg.open',
    '[aria-label="Urgent: real people you can contact right now"]'];
  const CHECKS = {
    'v679.2: CALIBRATION: a calm Home on 29 December shows the year in review once, and remembers it': s => {
      const r = run(s), bad = [];
      if (!r.compiled) return ['did not compile: ' + r.err];
      r.check(); r.fire();
      if (r.st.shown.length !== 1 || r.st.shown[0] !== 2026) bad.push('shown ' + JSON.stringify(r.st.shown));
      if (!r.store[r.key]) bad.push('the seen flag was not set');
      r.check(); r.fire();
      if (r.st.shown.length !== 1) bad.push('it showed again on the next visit'); return bad;
    },
    'v679.2: with help on screen when the timer fires, nothing opens and the seen flag stays unset': s => {
      const bad = [];
      for (const h of HELP) {
        const r = run(s);
        if (!r.compiled) return ['did not compile: ' + r.err];
        r.check(); r.st.open.add(h); r.fire();
        if (r.st.shown.length) bad.push('opened over ' + h);
        if (r.store[r.key]) bad.push('marked as seen while ' + h + ' was open');
      }
      return bad;
    },
    'v679.2: after a visit with help open, a later calm visit to Home shows it': s => {
      const r = run(s), bad = [];
      if (!r.compiled) return ['did not compile: ' + r.err];
      r.check(); r.st.open.add('.companion-overlay.open'); r.fire();
      r.st.open.clear(); r.check(); r.fire();
      if (r.st.shown.length !== 1) bad.push('a calm visit after a skipped one showed ' + r.st.shown.length + ' times'); return bad;
    },
    'v679.2: left Home or put the app away before the timer: nothing opens, and it is not marked seen': s => {
      const bad = [];
      for (const how of ['left', 'hidden']) {
        const r = run(s);
        if (!r.compiled) return ['did not compile: ' + r.err];
        r.check(); if (how === 'left') r.st.home = false; else r.st.hidden = true; r.fire();
        if (r.st.shown.length) bad.push('opened after the person ' + how);
        if (r.store[r.key]) bad.push('marked seen after the person ' + how);
      }
      return bad;
    },
    'v679.2: Home opened twice inside 1.5s keeps one timer and shows once': s => {
      const r = run(s), bad = [];
      if (!r.compiled) return ['did not compile: ' + r.err];
      r.check(); r.check();
      if (r.timers.length !== 1) bad.push(r.timers.length + ' timers were waiting');
      r.fire();
      if (r.st.shown.length !== 1) bad.push('shown ' + r.st.shown.length + ' times');
      r.check();
      if (r.timers.length) bad.push('a new timer started after it was shown'); return bad;
    },
    'v679.2: marked seen elsewhere while the timer waited (a sync from another phone): it does not open': s => {
      const r = run(s), bad = [];
      if (!r.compiled) return ['did not compile: ' + r.err];
      r.check(); r.store[r.key] = true; r.fire();
      if (r.st.shown.length) bad.push('it opened although it had been seen'); return bad;
    },
    // v679.3 moved the window's end from 31 December to 7 January (test/finish/v679-3-new-year.test.js), so the
    // January day asked about here is the 8th, the first day outside it.
    'v679.2: unchanged outside 27 December to 7 January, and for someone here under 30 days': s => {
      const bad = [];
      for (const when of ['2026-12-26T09:00:00', '2027-01-08T09:00:00', '2026-06-29T09:00:00']) {
        const r = run(s, { when });
        if (!r.compiled) return ['did not compile: ' + r.err];
        r.check();
        if (r.timers.length) bad.push('a timer started on ' + when);
      }
      const n = run(s, { installed: 10 });
      n.check();
      if (n.timers.length) bad.push('a timer started for someone here 10 days');
      if (!n.store[n.key]) bad.push('the under-30-days branch no longer marks the year as seen');
      return bad;
    },
  };

  const results = {};
  for (const name of Object.keys(CHECKS)) {
    const bad = CHECKS[name](CHECK); results[name] = bad;
    H.ok(bad.length === 0, name + (bad.length ? ' \u2014 ' + bad.join('; ') : ''));
  }

  const once = (s, from, to) => (s.split(from).length - 1 === 1) ? s.replace(from, () => to) : null;
  const SHIPPED = "    if(!ls(seenKey)){\n      ls(seenKey, true);\n      setTimeout(() => showYearInReview(year), 1500);\n    }\n";
  const NOW_START = '    if(!ls(seenKey) && !checkYearInReviewPrompt._pending){';
  const restoreShipped = s => { const i = s.indexOf(NOW_START), j = s.indexOf('      }, 1500);\n    }\n', i); return (i > -1 && j > i) ? s.slice(0, i) + SHIPPED + s.slice(j + '      }, 1500);\n    }\n'.length) : null; };
  const INJ = [
    ['the shipped v679.1 code put back (flag set first, nothing asked)', restoreShipped, 'v679.2: with help on screen when the timer fires, nothing opens and the seen flag stays unset'],
    ['the clear-Home question removed', s => once(s, "        if(typeof _homeIsClear === 'function' && !_homeIsClear()) return;\n", ''), 'v679.2: with help on screen when the timer fires, nothing opens and the seen flag stays unset'],
    ['the flag set before the question (a skipped visit is lost)', s => { const t = once(s, "        if(typeof _homeIsClear === 'function' && !_homeIsClear()) return;\n        ls(seenKey, true);\n", "        ls(seenKey, true);\n        if(typeof _homeIsClear === 'function' && !_homeIsClear()) return;\n"); return t; }, 'v679.2: after a visit with help open, a later calm visit to Home shows it'],
    ['the one-timer guard removed', s => once(s, ' && !checkYearInReviewPrompt._pending', ''), 'v679.2: Home opened twice inside 1.5s keeps one timer and shows once'],
    ['the seen flag not asked again when the timer fires', s => once(s, '        if(ls(seenKey)) return;\n', ''), 'v679.2: marked seen elsewhere while the timer waited (a sync from another phone): it does not open'],
    ['the pending mark never cleared (it could never show again after a skip)', s => once(s, '        checkYearInReviewPrompt._pending = false;\n', ''), 'v679.2: after a visit with help open, a later calm visit to Home shows it'],
  ];
  for (const [label, mutate, checkName] of INJ) {
    if (!CHECKS[checkName]) { H.ok(false, 'INJECTION "' + label + '" names a check that does not exist'); continue; }
    if (results[checkName] && results[checkName].length) { H.ok(false, 'INJECTION "' + label + '": its check is already red on the shipped code, so it proves nothing'); continue; }
    const src = mutate(CHECK);
    if (src == null || src === CHECK) { H.ok(false, 'INJECTION "' + label + '": its anchor was not found exactly once, refusing rather than guessing'); continue; }
    const bad = CHECKS[checkName](src);
    H.ok(bad.length > 0 && !/^did not compile/.test(bad[0]), 'INJECTION "' + label + '" is caught by "' + checkName + '"' + (bad.length ? ' (' + bad[0] + ')' : ': IT WAS NOT'));
  }
};
