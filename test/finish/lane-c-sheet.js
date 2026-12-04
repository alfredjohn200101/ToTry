// Runs a real sheet-opening function from the shipped bundle against a stand-in page, and reads back what it drew:
// the words, the buttons in order, and which one is filled.
module.exports = H => {
  const strip = h => String(h).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const read = html => ({
    html, text: strip(html), words: strip(html).split(' ').filter(w => /[a-z0-9]/i.test(w)).length,
    buttons: (html.match(/<(button|a)\b[\s\S]*?<\/\1>/g) || []).map(b => ({
      text: strip(b), filled: /class="btn primary"/.test(b), quiet: /class="btn quiet"/.test(b), row: /class="ios-row/.test(b),
      act: (b.match(/onclick="([^"]*)"/) || [, ''])[1].replace(/&quot;/g, '"') })),
  });
  // `names` are the real functions to run; `globals` are stand-ins for what they call (`els` is the page's elements by id). Returns {drawn[], calls[], fns}.
  const stage = (names, globals, edit) => {
    const drawn = [], calls = [];
    const note = n => (...a) => { calls.push([n].concat(a)); };
    const doc = { createElement: () => ({ style: {}, dataset: {}, className: '', innerHTML: '', setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], remove() {}, addEventListener() {}, focus() {} }),
      body: { appendChild: m => { drawn.push(read(m.innerHTML)); } }, getElementById: id => ((globals || {}).els || {})[id] || null, querySelector: () => null, querySelectorAll: () => [] };
    const g = Object.assign({ document: doc, window: {}, setTimeout: f => { try { f(); } catch (_) {} }, haptic() {}, loadV() {}, saveV: note('saveV'), curSym: () => '$',
      renderVices() {}, renderScoreboard() {}, syncToCloud() {}, showToast: note('toast'), theRelease: note('release'), showVerseToast: note('verse'), isFinite, Set, Map }, globals || {});
    const shared = ['dayKeyNorm', 'dayKeyOf', '_dayKeyEnginePads'].filter(n => names.indexOf(n) < 0);
    let src = shared.concat(names).map(H.extractFn).join('\n\n');
    if (edit) { const was = src; src = edit(src); H.ok(src !== was, 'CALIBRATION: the injection changed the code it corrupts'); }
    if (!('closeOpenSheets' in g)) g.closeOpenSheets = () => {};
    const ks = Object.keys(g);
    const fns = new Function(...ks, src + '\n;return {' + names.join(',') + '};')(...ks.map(k => g[k]));
    return { drawn, calls, fns, g };
  };
  return { read, stage, strip };
};
