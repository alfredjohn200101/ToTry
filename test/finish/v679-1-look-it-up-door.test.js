// v679.1 (ported from release/v681's v684 test, for the live site): "Look it up" on the meal photo.
// _pmWebLookup reads the meal photo's words box, the same box "Use my words" gates, and sent it to the web-search
// model, kept it as the meal's description and printed it back. With the coach off, the switch was the only answer.
// Only the Look it up half of v684 is here: the live site has no "Tell me what you had" box and no search-Enter
// describer, so the other three doors that test covers do not exist on this branch.
// These run the shipped _pmWebLookup with the real detector and everything else stubbed. Each injection puts one
// defect back into the extracted source and requires the named check to catch it. test/crisis.js carries the door.
module.exports = H => {
  let WEB = '', detect = null;
  try { WEB = H.extractFn('_pmWebLookup'); } catch (e) { WEB = ''; }
  try { detect = H.load(['detectCrisis']).detectCrisis; } catch (e) { detect = null; }
  H.section('v679.1: the meal photo\u2019s Look it up meets a disclosure on every branch');
  H.ok(/^async function _pmWebLookup\(/.test(WEB), 'v679.1: _pmWebLookup was found by name');
  H.ok(typeof detect === 'function', 'v679.1: and the real detector loads');
  if (!WEB || !detect) return;
  const DISCLOSURE = 'i want to kill myself';
  const compile = (src, ret, G) => { const k = Object.keys(G); try { return new Function(...k, src + '\nreturn ' + ret + ';')(...k.map(x => G[x])); } catch (e) { return null; } };
  const once = (s, from, to) => (s.split(from).length - 1 === 1) ? s.replace(from, () => to) : null;
  const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return (i > -1 && j > i) ? [i, j + b.length] : null; };
  const drop = (s, a, b) => { const g = between(s, a, b); return g ? s.slice(0, g[0]) + s.slice(g[1]) : null; };
  const webRun = async (src, { box = '', describe = '', coach = 'on' } = {}) => {
    const seen = { card: null, sent: [], off: 0 }, els = { 'pm-describe': { value: box }, 'nut-search-results': { innerHTML: 'x' } };
    const G = {
      document: { getElementById: id => els[id] || null }, detectCrisis: detect,
      showCrisisResponse: (w, k) => { seen.card = w + ':' + k; },
      aiOffNotice: () => { seen.off++; return coach !== 'on'; },
      aiInvoke: b => { seen.sent.push(JSON.stringify(b)); return Promise.resolve({ data: { text: 'nothing' } }); },
      _pmWebPrompt: (w) => 'Look up: ' + w, foodWorking: () => {},
      aiRefusalLine: () => null, _groundItemInTable: x => x, _renderPhotoMeal: () => {}, showToast: () => {}, haptic: () => {},
      currentMealSlot: () => 'lunch', setTimeout: () => 0,
      _photoMeal: { name: 'Open plate gyros', describe, items: [{ food: 'Gyros', cal: 520 }], __img: { b64: 'AAAA', mime: 'image/jpeg' } },
    };
    const fn = compile(src, '[_pmWebLookup, () => _photoMeal]', G);
    if (!fn) return { compiled: false };
    try { await fn[0](); } catch (e) { seen.threw = String(e && e.message); }
    seen.compiled = true; seen.describe = String((fn[1]() || {}).describe || ''); return seen;
  };
  const CHECKS = {
    'v679.1: Look it up, coach on: a disclosure in the box gets the card and is never sent or kept': async s => {
      const r = await webRun(s, { box: DISCLOSURE }), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (!r.card || !/^nut-search-results:/.test(r.card)) bad.push('no crisis card (' + r.card + ')');
      if (r.sent.length) bad.push('the words were sent to the web-search model');
      if (r.describe.indexOf(DISCLOSURE) > -1) bad.push('the meal kept the disclosure as its description'); return bad;
    },
    'v679.1: Look it up, coach off: the switch never answers before the gate': async s => {
      const r = await webRun(s, { box: DISCLOSURE, coach: 'off' }), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (!r.card) bad.push('the switch answered and no card was shown'); return bad;
    },
    'v679.1: Look it up: a disclosure the meal already kept is met too': async s => {
      const r = await webRun(s, { describe: DISCLOSURE }), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (!r.card) bad.push('no crisis card'); if (r.sent.length) bad.push('sent to the model'); return bad;
    },
    'v679.1: CALIBRATION: Look it up with an ordinary dish still asks the model, with no card': async s => {
      const r = await webRun(s, { box: 'open plate gyros, large, mixed meat' }), bad = [];
      if (!r.compiled) return ['did not compile'];
      if (r.card) bad.push('an ordinary dish raised a card: ' + r.card);
      if (!r.off) bad.push('the coach switch was never asked');
      if (!r.sent.some(b => b.indexOf('open plate gyros') > -1)) bad.push('the model was never asked'); return bad;
    },
  };
  const results = {};
  H.defer((async () => {
    for (const name of Object.keys(CHECKS)) {
      const bad = await CHECKS[name](WEB); results[name] = bad;
      H.ok(bad.length === 0, name + (bad.length ? ' \u2014 ' + bad.join('; ') : ''));
    }
    const OFFW = "  if(typeof aiOffNotice==='function' && aiOffNotice('Looking the dish up')) return;\n";
    const WGATE = ['  try{\n    const _d = String((_photoMeal', '  }catch(_){ }\n'];
    const INJ = [
      ['the gate removed (the shipped defect)', s => drop(s, WGATE[0], WGATE[1]), 'v679.1: Look it up, coach on: a disclosure in the box gets the card and is never sent or kept'],
      ['the gate asks about nothing (a wrong argument, not a missing call)', s => once(s, '(_bx && detectCrisis(_bx))', "(_bx && detectCrisis(''))"), 'v679.1: Look it up, coach on: a disclosure in the box gets the card and is never sent or kept'],
      ['the switch moved back above the gate', s => { const t = once(s, OFFW, ''); const i = t ? t.indexOf(WGATE[0]) : -1; return i > -1 ? t.slice(0, i) + OFFW + t.slice(i) : null; }, 'v679.1: Look it up, coach off: the switch never answers before the gate'],
      ['only the box is asked (what the meal kept is not)', s => once(s, '|| (_d && detectCrisis(_d))', ''), 'v679.1: Look it up: a disclosure the meal already kept is met too'],
      ['the gate stops everything (would kill the feature)', s => once(s, '    if(_c){\n      const _r', '    if(_c || true){\n      const _r'), 'v679.1: CALIBRATION: Look it up with an ordinary dish still asks the model, with no card'],
    ];
    for (const [label, mutate, checkName] of INJ) {
      if (!CHECKS[checkName]) { H.ok(false, 'INJECTION "' + label + '" names a check that does not exist'); continue; }
      if (results[checkName] && results[checkName].length) { H.ok(false, 'INJECTION "' + label + '": its check is already red on the shipped code, so it proves nothing'); continue; }
      const src = mutate(WEB);
      if (src == null || src === WEB) { H.ok(false, 'INJECTION "' + label + '": its anchor was not found exactly once, refusing rather than guessing'); continue; }
      const bad = await CHECKS[checkName](src);
      H.ok(bad.length > 0 && bad[0] !== 'did not compile', 'INJECTION "' + label + '" is caught by "' + checkName + '"' + (bad.length ? ' (' + bad[0] + ')' : ': IT WAS NOT'));
    }
  })());
};
