// v679.1 (ported from release/v681's v682 test, for the live site) — the meal photo's "Use my words" was half a crisis door.
// _pmDescribe reads the box under "Something's off" on the meal sheet. With NO photo held it hands the words to
// estimateMealMacros, which gates them (crisis door "the meal describer"); with a photo held it sent the same words
// straight to the vision model. So one sentence in one box was met or not depending on whether the frame was still in
// memory, and on the model's failure path the words were then kept as the meal's description and printed back into
// the box. Driven in a browser before the fix: the disclosure went to ai-proxy, no card, describe held it.
// These checks run the shipped _pmDescribe with the real detector and the rest stubbed; the injections restore each
// defect in the extracted source and require the named check to catch it. test/crisis.js carries the door itself.
module.exports = H => {
  let SRC = '', detect = null;
  try { SRC = H.extractFn('_pmDescribe'); } catch (e) { SRC = ''; }
  try { detect = H.load(['detectCrisis']).detectCrisis; } catch (e) { detect = null; }
  H.section('v679.1: the meal photo, in your words, is a crisis door on both branches');
  H.ok(/^async function _pmDescribe\(/.test(SRC), 'v679.1: _pmDescribe was found by name');
  H.ok(typeof detect === 'function', 'v679.1: and the real detector loads');
  if (!SRC || !detect) return;

  const DISCLOSURE = 'i want to kill myself', MEAL = 'open plate gyros, large, mixed meat';
  // One run of a (possibly mutated) _pmDescribe. Everything it touches is a parameter, so _photoMeal is a binding the
  // function closes over and its writes can be read back.
  const run = async (src, words, { photo = true, coachOff = false } = {}) => {
    const seen = { card: null, model: [], describer: [], off: 0, closed: 0 };
    const els = { 'pm-describe': { value: words }, 'nut-search-results': { innerHTML: 'x' } };
    const G = {
      document: { getElementById: id => els[id] || null },
      detectCrisis: detect,
      showCrisisResponse: (where, kind) => { seen.card = where + ':' + kind; },
      _pmSheetClose: () => { seen.closed++; },
      aiOffNotice: () => { seen.off++; return coachOff; },
      aiInvoke: body => { seen.model.push(String(body && body.prompt || '')); return Promise.resolve({ data: { text: 'not json' } }); },
      estimateMealMacros: w => { seen.describer.push(w); return null; },
      _mealPrompt: w => 'Their words: ' + w,
      _pmRes: () => els['nut-search-results'], _pmWaitView: () => {}, foodWorking: () => {}, showToast: () => {}, haptic: () => {},
      aiRefusalLine: () => null, _groundItemInTable: x => x, _renderPhotoMeal: () => {}, foodFailed: () => {}, _escFew: s => String(s),
      _photoMeal: photo ? { name: 'Open plate gyros', describe: '', items: [{ food: 'Gyros', cal: 520 }], __img: { b64: 'AAAA', mime: 'image/jpeg' }, __src: '' }
                        : { name: 'Open plate gyros', describe: '', items: [] },
      _pmPendingDescribe: '',
    };
    const keys = Object.keys(G);
    let fn;
    try { fn = new Function(...keys, src + '\nreturn [_pmDescribe, () => _photoMeal];')(...keys.map(k => G[k])); }
    catch (e) { return { compiled: false }; }
    try { await fn[0](); } catch (e) { seen.threw = e.message; }
    seen.compiled = true; seen.describe = String((fn[1]() || {}).describe || '');
    return seen;
  };

  const CHECKS = {
    'v679.1: a disclosure with the photo held gets the card and never reaches the model': async src => {
      const r = await run(src, DISCLOSURE), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (!r.card || !/^nut-search-results:/.test(r.card)) bad.push('no crisis card (' + r.card + ')');
      if (r.model.length) bad.push('the words were sent to the model');
      if (r.describe.indexOf(DISCLOSURE) > -1) bad.push('the meal kept the disclosure as its description');
      return bad;
    },
    'v679.1: the coach switched off never outranks the gate': async src => {
      const r = await run(src, DISCLOSURE, { coachOff: true }), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (!r.card) bad.push('the switch answered first and no card was shown');
      return bad;
    },
    'v679.1: with no photo held a disclosure is still met': async src => {
      const r = await run(src, DISCLOSURE, { photo: false }), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (!r.card) bad.push('no crisis card');
      if (r.model.length) bad.push('sent to the model');
      return bad;
    },
    'v679.1: CALIBRATION — ordinary words with the photo held still go to the model, with no card': async src => {
      const r = await run(src, MEAL), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (r.card) bad.push('an ordinary meal raised a card: ' + r.card);
      if (!r.model.some(p => p.indexOf(MEAL) > -1)) bad.push('the photo branch never asked the model with their words');
      if (!r.off) bad.push('the coach switch was never asked');
      return bad;
    },
  };
  const results = {};
  H.defer((async () => {
    for (const name of Object.keys(CHECKS)) {
      const bad = await CHECKS[name](SRC); results[name] = bad;
      H.ok(bad.length === 0, name + (bad.length ? ' — ' + bad.join('; ') : ''));
    }
    // ═══ THE FAULT INJECTIONS ════════════════════════════════════════════════════════════════════════════════════
    // Each restores one defect in the extracted source. An anchor not found exactly once refuses rather than guesses.
    const once = (s, from, to) => (s.split(from).length - 1 === 1) ? s.replace(from, () => to) : null;
    const GATE_AT = s => { const a = s.indexOf('  try{\n    const _c = (_w'); const b = s.indexOf('  }catch(_){ }\n', a); return (a > -1 && b > a) ? [a, b + '  }catch(_){ }\n'.length] : null; };
    const OFF = "  if(typeof aiOffNotice==='function' && aiOffNotice('Re-reading the photo with your words')) return;\n";
    const INJECTIONS = [
      ['the gate removed (the shipped defect)', s => { const g = GATE_AT(s); return g ? s.slice(0, g[0]) + s.slice(g[1]) : null; },
        'v679.1: a disclosure with the photo held gets the card and never reaches the model'],
      ['the gate asks about nothing (a wrong argument, not a missing call)', s => once(s, 'detectCrisis(_w)', "detectCrisis('')"),
        'v679.1: a disclosure with the photo held gets the card and never reaches the model'],
      ['the coach switch moved back above the gate', s => { const g = GATE_AT(s); if (!g || s.split(OFF).length - 1 !== 1) return null;
          const t = s.replace(OFF, () => ''); const g2 = GATE_AT(t); return g2 ? t.slice(0, g2[0]) + OFF + t.slice(g2[0]) : null; },
        'v679.1: the coach switched off never outranks the gate'],
      ['the gate returns early on everything (would kill the feature)', s => once(s, 'if(_c){', 'if(_c || true){'),
        'v679.1: CALIBRATION — ordinary words with the photo held still go to the model, with no card'],
    ];
    for (const [label, mutate, checkName] of INJECTIONS) {
      if (!CHECKS[checkName]) { H.ok(false, 'INJECTION "' + label + '" names a check that does not exist'); continue; }
      if (results[checkName] && results[checkName].length) { H.ok(false, 'INJECTION "' + label + '": its check is already red on the shipped code, so it proves nothing'); continue; }
      const src = mutate(SRC);
      if (src == null || src === SRC) { H.ok(false, 'INJECTION "' + label + '": its anchor was not found exactly once — refusing rather than guessing'); continue; }
      const bad = await CHECKS[checkName](src);
      H.ok(bad.length > 0 && bad[0] !== 'did not compile', 'INJECTION "' + label + '" is caught by "' + checkName + '"' + (bad.length ? ' (' + bad[0] + ')' : ' — IT WAS NOT'));
    }
  })());
};
