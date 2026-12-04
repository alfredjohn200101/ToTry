// The first screen says what ToTry is and lets a stranger in without an account. The real enterAsGuest and
// guestKeepThis run here; each rule is also run on a copy with the defect put back.
module.exports = H => {
  H.section('the first screen says what this is, and one tap gets in with no account');
  const fs = require('fs'), path = require('path');
  const text = t => t.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&mdash;/g, '—').replace(/&rsquo;/g, '’').replace(/&#8594;/g, '→').replace(/\s+/g, ' ').trim();
  const a = H.html.indexOf('id="auth-email"'), b = H.html.indexOf('id="auth-otp"');
  const step = H.html.slice(a, b).replace(/<!--[\s\S]*?-->/g, '');
  H.ok(a > 0 && b > a && step.length > 2000, 'the email step was found between its own ids');
  const start = fs.readFileSync(path.join(__dirname, '..', '..', 'start.html'), 'utf8');
  const pick = (re, t) => text((t.match(re) || ['', ''])[1]);
  H.eq(pick(/<div class="auth-title">([\s\S]*?)<\/div>/, step), pick(/<h1>([\s\S]*?)<\/h1>/, start), 'the headline is the one on start.html');
  H.eq(pick(/<div class="auth-sub">([\s\S]*?)<\/div>/, step), pick(/<p class="lede">([\s\S]*?)<\/p>/, start), 'and so is the sentence under it');

  // In reading order: what it is, the two ways in, the helplines, then email.
  const at = s => step.indexOf(s);
  const orderOk = t => { const i = ['class="auth-title"', 'id="auth-open-btn"', 'id="auth-guest-btn"', 'class="auth-help"', 'id="auth-email-input"'].map(s => t.indexOf(s)); return i.every((v, k) => v >= 0 && (k === 0 || v > i[k - 1])); };
  H.ok(orderOk(step), 'what it is, the two ways in, the helplines, then the email box');
  const help = step.slice(at('<div class="auth-help">'), at('<div class="auth-mail">'));
  H.ok(help.length > 1000 && !orderOk(step.replace(help, '') + help), 'CALIBRATION: with the helplines pushed under the email box the same check fails');
  // Every line on the crisis card is on this screen too, one tap each.
  const lit = (H.html.match(/const CRISIS_LINES = (\[[\s\S]*?\n\]);/) || ['', '[]'])[1], lines = new Function('return ' + lit)().map(l => l.contact);
  const linkOf = c => /^[\d ]+$/.test(c) ? 'href="tel:' + c.replace(/ /g, '') + '"' : 'href="https://' + c + '"';
  const missing = t => lines.filter(c => !t.includes(linkOf(c))).join();
  H.ok(lines.length === 7 && missing(help) === '', 'all seven helplines are there to tap, above the email box (missing: ' + (missing(help) || 'none') + ')');
  H.ok(missing(help.replace('href="tel:139276"', '')) === '13 92 76', 'CALIBRATION: take one away and it is named');
  const btn = (id, t) => (t.match(new RegExp('<button[^>]*id="' + id + '"[^>]*>[\\s\\S]*?</button>')) || [''])[0];
  H.ok(/class="btn primary"/.test(btn('auth-open-btn', step)) && /onclick="enterAsGuest\(\{setup:true\}\)"/.test(btn('auth-open-btn', step)) && text(btn('auth-open-btn', step)) === 'Open it now, no account',
    'the filled button is "Open it now, no account", and it goes to setup');
  H.eq((step.match(/class="btn primary"/g) || []).length, 1, 'and it is the only filled button on the screen');
  H.ok(/onclick="enterAsGuest\(\)"/.test(btn('auth-guest-btn', step)) && text(btn('auth-guest-btn', step)) === 'Something’s pulling at me right now →', 'the second one still goes straight to the Feeling Door');
  H.ok(/We only use your email to sign you in and keep your things safe\./.test(text(step.slice(at('class="auth-mail"')))), 'the email box says what the email is for');
  H.ok(!/autofocus/.test(step), 'and it does not open the keyboard over the headline');

  H.section('both ways in are guests; only one goes through setup');
  const run = (src, opts) => {
    const seen = [], store = {}, els = {};
    const el = id => els[id] || (els[id] = { id, style: {}, classes: new Set(), classList: { add: c => els[id].classes.add(c), remove: c => els[id].classes.delete(c) } });
    el('onboard').style.display = 'none'; el('auth-container').style.display = 'flex';
    const page = new Function('ls', 'logEvent', 'showToast', 'setTimeout', 'document', 'initApp', 'openFeelingDoor', 'obDots', 'let _guestSetup = false;' + src + '; return { enter: enterAsGuest, inSetup: () => _guestSetup };')(
      (k, v) => { if (v === undefined) return store[k] || null; store[k] = v; }, () => {}, () => {}, f => f(),
      { getElementById: el, querySelectorAll: () => [] }, () => seen.push('home'), () => seen.push('door'), () => seen.push('dots'));
    page.enter(opts);
    return { inSetup: page.inSetup(), seen, store, ob: els.onboard, auth: els['auth-container'].style.display };
  };
  const src = H.extractFn('enterAsGuest');
  const setup = run(src, { setup: true }), door = run(src);
  const setupOk = r => r.ob.style.display === 'block' && r.ob.classes.has('active') && r.auth === 'none' && r.store.totry_guest === true && r.inSetup === true && r.seen.join() === 'dots';
  H.ok(setupOk(setup), '"Open it now" shows setup, keeps the guest mark, and opens neither Home nor the Feeling Door over it (' + setup.seen + ')');
  H.ok(door.seen.join() === 'home,door' && door.ob.style.display === 'none' && door.auth === 'none' && door.store.totry_guest === true && door.inSetup === false, '"Something’s pulling at me" opens the app and the Feeling Door, no setup (' + door.seen + ')');
  const broken = src.replace('opts && opts.setup', 'false');
  H.ok(broken !== src && !setupOk(run(broken, { setup: true })), 'CALIBRATION: with the setup branch dead, the first check fails');

  // The same check runs again when the signal comes back. A guest half-way through setup must keep their place.
  const again = (src2, inSetup) => {
    const seen = [], el = { style: {}, classList: { add() {}, remove() {} } };
    const f = new Function('_takeDoorParam', '_splashWatch', 'sb', 'ls', 'document', 'initApp', 'currentUser', '_guestSetup', 'setTimeout', src2 + '; return checkAuthAndStart;')(
      () => false, () => {}, { auth: { getSession: async () => ({ data: { session: null } }) } }, k => k === 'totry_guest' ? true : null,
      { getElementById: () => el, querySelectorAll: () => [] }, async () => { seen.push('home'); }, null, inSetup, () => 0);
    return f().then(() => seen.join());
  };
  const cas = H.extractFn('checkAuthAndStart');
  H.defer(Promise.all([again(cas, true), again(cas, false), again(cas.replace(/if\([^\n]*_guestSetup\) return;/, ''), true)]).then(r => {
    H.eq(r[0], '', 'signal coming back while a guest is in setup does not open Home over it');
    H.eq(r[1], 'home', 'a guest coming back later still opens straight to Home');
    H.eq(r[2], 'home', 'CALIBRATION: without the guard the first case does open Home');
  }));

  H.section('a guest making an account from inside is not offered the way in again');
  const K = {}; const ac = { style: {}, classList: { add: c => { K[c] = 1; } } };
  new Function('logEvent', 'document', 'authShowStep', 'setTimeout', H.extractFn('guestKeepThis') + '; return guestKeepThis;')(
    () => {}, { querySelectorAll: () => [], getElementById: id => id === 'auth-container' ? ac : null }, () => {}, () => {})();
  H.ok(K['auth-keep'] === 1 && /\.auth-container\.auth-keep \.auth-door\{display:none\}/.test(H.html), 'the two ways in are hidden on that visit, so neither can restart setup over a running app');
  H.ok(/\.auth-container\.auth-keep \.auth-rest\{display:flex;flex-direction:column-reverse\}/.test(H.html) && at('class="auth-rest"') > 0 && at('class="auth-rest"') < at('<div class="auth-help">') && at('<div class="auth-mail">') > at('<div class="auth-help">'), 'and the email box comes first there, with the helplines under it');
  H.ok(/<div class="auth-door">/.test(step) && at('<div class="auth-door">') < at('id="auth-open-btn"') && at('id="auth-guest-btn"') < at('<div class="auth-help">'), 'and the helplines are outside what it hides');
};
