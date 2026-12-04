// Setup asks for a name and a path. Somebody who skipped it is offered both on the first-steps card, and is never chased.
module.exports = H => {
  H.section('somebody who skipped setup is offered their name and their path');
  const src = ['firstRunWho', 'getFirstRunSteps'].map(n => H.extractFn(n)).join('\n');
  const steps = (store, vices, s) => new Function('ls', 'loadV', 'vices', 'faithChosen', (s || src) + '; return getFirstRunSteps();')(
    k => store[k] === undefined ? null : store[k], () => {}, vices || [], () => !!store.totry_faith_tradition);
  const labels = (store, v, s) => steps(store, v, s).map(x => x.label + (x.done ? ' ✓' : '')).filter(l => /name|path/.test(l)).join(' | ');
  const guest = { totry_guest: true };
  H.eq(labels(guest), 'Tell me your name | Do you have a path?', 'a guest from the Feeling Door is asked both');
  H.eq(labels({ ...guest, totry_name: 'Sam' }), 'Tell me your name ✓ | Do you have a path?', 'an answer is ticked, not asked again');
  H.eq(labels({ totry_onboarded: true, totry_name: 'Sam', totry_faith_tradition: 'islam' }), '', 'somebody who did setup sees neither');
  H.eq(labels({ totry_onboarded: true, totry_name: 'Sam' }), 'Do you have a path?', 'somebody who left setup early is asked only what they were never asked');
  H.eq(labels({ ...guest, totry_faith_door_seen: 1 }), 'Tell me your name', 'a path already refused on Soul is not asked for twice');
  const rest = { ...guest, totry_identity: 'steady', totry_habits_touched: true, totry_coach_history: [{}] };
  H.ok(labels(rest, [{ n: 'Weed' }]) === '' && steps(rest, [{ n: 'Weed' }]).every(x => x.done), 'once the other four are done the card can close: an offer left alone is an answer');
  H.ok(labels(rest, [{ n: 'Weed' }], src.replace('if(restDone) return [];', '')) !== '', 'CALIBRATION: without that line the two rows would hold the card open');
  H.ok(steps(guest).every(x => H.html.includes('function ' + (x.action.match(/^(\w+)\(/) || [])[1] + '(')), 'every row opens something that exists');

  H.section('the path sheet is the Settings list with nothing answered for them, and it changes only what they tap');
  const opt = tr => { const c = new Set(['faithtr-opt', tr === 'secular' ? 'active' : 'x']); const on = [];
    return { tr, c, on, attrs: { 'aria-pressed': 'true' }, classList: { remove: x => c.delete(x) }, removeAttribute(a) { delete this.attrs[a]; }, addEventListener: (e, f) => on.push(f) }; };
  const picker = code => { const opts = ['christianity', 'islam', 'hinduism', 'buddhism', 'secular'].map(opt), went = []; let shown = null, html = '';
    const m = { style: {}, set innerHTML(h) { html = h; }, get innerHTML() { return html; }, querySelectorAll: () => opts, remove() { shown = false; } };
    new Function('document', 'go', code + '; openPathPicker();')({ getElementById: id => id === 'faith-tradition-options' ? { innerHTML: '<LIST>' } : null, createElement: () => m, body: { appendChild() { shown = true; } } }, t => went.push(t));
    return { opts, went, html, shown: () => shown }; };
  const pp = H.extractFn('openPathPicker'), p = picker(pp);
  H.ok(p.shown() && /<LIST>/.test(p.html) && /Not now/.test(p.html), 'it opens with the five rows and a way out');
  H.ok(p.opts.every(o => !o.c.has('active') && !('aria-pressed' in o.attrs)), 'none is ticked, because nobody has answered yet');
  H.ok(picker(pp.replace("b.classList.remove('active');", '')).opts.some(o => o.c.has('active')), 'CALIBRATION: without that the default reads as their answer');
  p.opts[1].on.forEach(f => f()); H.ok(p.shown() === false && p.went.join() === 'home', 'a tap closes it and Home speaks from their path at once');
  const list = H.html.slice(H.html.indexOf('id="faith-tradition-options"'), H.html.indexOf('ios-footnote', H.html.indexOf('id="faith-tradition-options"')));
  H.ok((list.match(/onclick="setFaithTradition\('/g) || []).length === 5, 'and each row it borrows sets a path by itself');
  const cn = H.code(H.extractFn('changeName'));
  H.ok(/value:\s*ls\('totry_name'\)\|\|''/.test(cn) && !/value:[^}]*userName/.test(cn), 'the name box opens empty, not with "Friend" already typed in it');
};
