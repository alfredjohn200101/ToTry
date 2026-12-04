// The words say what the phone writes, and the iPhone app sends a provider nothing it will never read (v678 A2).
// The sheet, the toasts and the in-app policy are executed, never matched in the source.
module.exports = H => {
  const fs = require('fs'), path = require('path');
  const R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const make = (names, G, cut) => {
    let src = names.map(H.extractFn).join('\n\n');
    if (cut) { if (src.split(cut[0]).length !== 2) throw new Error('the injection is wrong: ' + cut[0].slice(0, 60)); src = src.replace(cut[0], () => cut[1]); }
    return new Function(...Object.keys(G), src + '\nreturn { ' + names.join(', ') + ' };')(...Object.values(G));
  };

  H.section('reminder wording: a provider is asked for it only where web push will read it');
  const ask = async (native, cut) => {
    const calls = [], rows = [];
    const f = make(['refreshAIPushMessages'], {
      Notify: { isNative: () => native }, currentUser: { id: 'u' }, _pushPrefs: () => ({ enabled: true }), ls: () => null,
      identityForPrompt: () => 'someone who keeps his word', faithVoiceNote: () => '', faithTradition: () => 'christianity',
      sb: { from: () => ({ update: r => ({ eq: async () => { rows.push(r); } }) }) },
      api: async (...a) => { calls.push(a); return '{"morning":["One honest step."],"evening":["Rest now."]}'; } }, cut);
    await f.refreshAIPushMessages({}); await f.refreshAIPushMessages({ force: true });
    return calls.length + ' asked, ' + rows.length + ' saved';
  };
  const LINE = ["if(typeof Notify !== 'undefined' && Notify.isNative && Notify.isNative()) return;", ''];
  H.defer((async () => {
    H.eq(await ask(true), '0 asked, 0 saved', 'reminders: in the iPhone app no provider is asked, even when forced');
    H.eq(await ask(false), '2 asked, 2 saved', 'reminders: on the web it still is, and what comes back is saved for web push');
    H.eq(await ask(true, LINE), '2 asked, 2 saved', 'reminders: with the line taken out, the iPhone app asks again');
  })());

  H.section('the words: what the phone writes, and what still asks');
  const person = (consent, ready, off, cut) => {
    const store = consent === 'on' ? { totry_ai_consent: 'v2' } : {}, toasts = [], els = {};
    const node = () => ({ id: '', innerHTML: '', style: {}, remove() { delete els[this.id]; } });
    const f = make(['aiConsentVersion', 'aiConsent', 'aiOff', 'onDeviceReady', 'onDeviceConsented', 'onDeviceAllowed', 'aiTextReady', 'aiSwitchSub',
      'aiSwitchReflect', 'aiAskSheet', 'aiKeepOnPhone', 'toggleAICoach', '_onDeviceState'], {
      localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
      window: ready ? { __onDeviceAI: { ready: true, ctx: 4096, refused: false } } : {}, ONDEVICE_OFF: off || [],
      document: { getElementById: id => els[id] || null, createElement: node, body: { appendChild(n) { els[n.id] = n; } } },
      showToast: (a, b) => toasts.push(b), closeModal() {} }, cut);
    return { f, toasts, els };
  };
  const sheet = (ready, cut) => { const E = person('unasked', ready, [], cut); E.f.aiAskSheet(); return E.els['ai-ask-sheet'].innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  const keep = cut => { const E = person('unasked', true, [], cut); E.f.aiKeepOnPhone(null); return E.toasts.join(' '); };
  const off = (consent, ready, list, cut) => { const E = person(consent, ready, list, cut); E.f.toggleAICoach(false); return E.toasts.join(' '); };
  const box = {};
  H.load(['showPrivacyPolicy'], { document: { createElement: () => box, body: { appendChild() {} } } }).showPrivacyPolicy();
  const bullet = (t, head) => { const i = t.indexOf('<strong>' + head); return i < 0 ? '' : t.slice(i, t.indexOf('</li>', i)).replace(/&rsquo;/g, '’'); };
  const policy = { 'privacy.html': R('privacy.html'), 'the in-app policy': box.innerHTML };
  const AI = 'Coach &amp; AI features';

  // Nobody asked for these two and nobody tapped, so everyone who could have them written there is told.
  const UNASKED = /(?:each morning|the day’s sentence)[^.]*weekly read[^.]*without (?:being asked|you asking)/;
  const told = [['the sheet', sheet(true)], ['the line under the switch', H.footnoteAfter('ai-toggle-btn')]].concat(Object.keys(policy).map(k => [k, bullet(policy[k], AI)]));
  told.forEach(([name, t]) => H.ok(UNASKED.test(t), 'words: ' + name + ' says the phone writes the morning sentence and the weekly read without being asked'));
  H.ok(/each morning/.test(keep()) && /weekly read/.test(keep()), 'words: so does "Keep it on this phone"');
  H.ok(!/this phone writes/.test(sheet(false)) && /Once you say yes, the coach also writes you a sentence each morning/.test(sheet(false)),
    'words: a phone that cannot write them is not told it does; there a yes is what starts them');
  H.ok(!/this phone writes/.test(sheet(true, ["(phone\n        ? 'With the coach on", "(!phone\n        ? 'With the coach on"])),
    'words: with the two sheets swapped, the phone that writes them stops saying so');

  // The off toast names the morning sentence exactly where one was being written.
  const M = /That includes the sentence the coach writes you each morning\./;
  H.eq([['unasked', true], ['on', true], ['on', false], ['unasked', false]].map(c => M.test(off(c[0], c[1]))), [true, true, true, false],
    'words: switching off names the morning sentence for whoever had one, the phone\'s or a provider\'s');
  H.ok(!M.test(off('unasked', true, ['morning'])), 'words: and not for a person whose phone was never writing it (switched off in ONDEVICE_OFF)');
  H.ok(M.test(off('unasked', true, ['morning'], ["aiTextReady('morning') : was === 'on'", "aiTextReady() : was === 'on'"])),
    'words: asked about the coach in general instead, it would claim one');

  // What the policies say, in the same words, with the condition on the provider's half.
  const pair = Object.keys(policy).map(k => bullet(policy[k], AI));
  H.ok(pair[0].length > 3000 && pair[0] === pair[1], 'words: the coach paragraph is the same, word for word, in both policies');
  H.ok(/SECOND, once you have said yes to an AI provider: /.test(pair[0]) && /only when the phone could not write it itself/.test(pair[0]) && !/once you have turned the coach on/.test(policy['privacy.html'] + policy['the in-app policy']),
    'words: what goes to a provider unasked needs a yes to a provider, and only where the phone could not write it');
  Object.keys(policy).forEach(k => {
    const h = bullet(policy[k], 'Apple Health');
    H.ok(/once you have said yes to an AI provider/i.test(h) && /whenever a provider writes coaching/.test(h) && /The model on your phone reads the same summary on the phone itself\./.test(h),
      'words: ' + k + ' — sleep and training reach a provider only after a yes, and the phone\'s own model reads them there');
  });
  H.ok(/^Much of what the coach writes is written on this phone first\./.test(person('on', true).f.aiSwitchSub()), 'words: the line on the switch says much of it, never all');

  // A surface named in ONDEVICE_OFF is not written by the phone, so no copy may still say it is.
  const note = ((R('ASC-SUBMIT-PACK.md').split(/^### Notes — BUILD 19 \(v\d+\) — /m)[1] || '').match(/```\n([\s\S]*?)\n```/) || [])[1] || '';
  const COPIES = told.concat([['"Keep it on this phone"', keep()], ['the build 19 review note', note]]);
  const SAYS = { coach: /such as (?:its|the coach) chat/, pt: /such as [^.]*(?:\bPT\b|training advice)[^.]*(?:phone|device) first/,
    morning: /(?:(?:sentence each morning|morning sentence)(?: and a weekly read)|writes the day’s sentence)/, synthesis: /and (?:a|the) weekly read/ };
  const stale = list => { const out = []; list.forEach(s => { if (SAYS[s]) COPIES.forEach(([name, t]) => { if (SAYS[s].test(t)) out.push(s + ': ' + name); }); }); return out; };
  H.ok(stale(['pt']).length === 2 && stale(['morning']).length === 6 && stale(['synthesis']).length === 6 && stale(['coach']).length === 2 && stale(['explainPlateau']).length === 0,
    'words: the check below finds each copy that names a surface (' + ['coach', 'pt', 'morning', 'synthesis'].map(s => s + ' ' + stale([s]).length).join(', ') + ')');
  H.eq(stale(H.onDeviceOffList() || []), [], 'words: no copy says the phone writes something ONDEVICE_OFF has switched off — reword the ones named here');
};
