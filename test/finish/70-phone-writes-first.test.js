// Apple's model on the phone writes first (v678 A1). The real functions run here against a stand-in phone that
// behaves as the plugin does: one call at a time, and a person's own call ends a background one ('preempted').
// Every case is a function that says true, or what went wrong; every `breaks` entry corrupts the shipped source
// and must make that same case stop saying true. Timers run fifty times faster than the app's.
module.exports = H => {
  H.section('the phone writes first: readiness, whose turn it is, and the two nobody taps');
  const NAMES = ['_onDeviceState', 'onDeviceAIPlugin', '_onDeviceSetReady', 'onDeviceRefresh', 'onDeviceWatch', 'onDeviceReady',
    'onDeviceConsented', 'onDeviceAllowed', 'onDeviceWasAway', 'onDeviceKnown', 'onDeviceBackground', 'aiTextReady', 'onDeviceReplyCaps',
    'surfaceSysTail', '_onDeviceOpt', 'onDeviceNoteText', 'onDeviceNoteInto', 'onDeviceFit', 'onDeviceAsk', 'onDeviceCut', 'onDeviceTrim',
    'aiConsentVersion', 'aiConsent', 'aiOff', 'aiInvoke', 'api', '_histForModel',
    '_netted', '_needsHumanNet', '_replyNamesAHuman', '_humanNetLine', 'safeJournal',
    '_morningPrompt', '_morningSentenceOk', '_phoneWordsOk', '_phoneRefused', '_paintMorningSentence', 'showAIMorningSentence', 'refreshAIMorning',
    '_synthesisPrompt', '_homeIsClear', 'generateWeeklySynthesis', 'getWeekKey', '_escFew'];
  const SRC = NAMES.map(H.extractFn).join('\n\n');
  const one = (name, close) => {
    const at = 'const ' + name + ' = ', i = H.html.indexOf(at);
    if (i < 0 || H.html.indexOf(at, i + 1) > -1) throw new Error(name + ' was not found exactly once');
    return H.html.slice(i, H.html.indexOf(close, i) + close.length) + '\n';
  };
  const LISTS = one('CRISIS_LINES', '\n];') + one('MONEY_LINES', '\n];') + one('_RISK_REASON', '\n];') + one('_RISK_PLAN', '\n];')
    + one('ONDEVICE_OFF', ';') + one('ONDEVICE_UNPROMPTED', ';') + one('ONDEVICE_SHARE', ';');
  const FAST = 50;
  const DAY = new Date(2027, 0, 6, 9, 0, 0);       // a Wednesday; a Sunday is asked for by name below

  const build = (src, lists) => {
    const G = ['localStorage', 'ls', 'window', 'document', 'navigator', 'sb', 'fetch', 'trackAPIUsage', 'AbortController', 'SUPABASE_ANON_KEY',
      'API', 'console', 'showToast', 'aiOffNotice', 'brotherSys', 'identityForPrompt', 'whyForPrompt', 'getDayCount', 'loadV', 'vices', 'viceCleanDays',
      'dayKeyOf', 'ritualLog', 'getUnifiedWeekStats', 'curSym', '_moneyG', 'dFmt', 'getLifeState', 'nutGentle', 'showWeeklySynthesisModal',
      'setTimeout', 'clearTimeout', 'getComputedStyle', 'Date', 'detectCrisis', 'FAITHS', 'updatePartnerBtn'];
    const F = new Function(...G, (lists || LISTS) + src + '\nreturn { ' + NAMES.join(', ') + ', ONDEVICE_OFF };');
    return (o = {}) => {
      const rec = { phone: [], cloud: [], toasts: [], modal: [], off: [] };
      const store = Object.assign(o.consent === 'on' ? { totry_ai_consent: 'v2' } : o.consent === 'off' ? { totry_ai_off: '1' } : {}, o.raw);
      const ls = (k, ...v) => { if (v.length) { store[k] = JSON.stringify(v[0]); return; } try { return k in store ? JSON.parse(store[k]) : null; } catch (_) { return store[k]; } };
      Object.keys(o.ls || {}).forEach(k => ls(k, o.ls[k]));
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      // the phone
      let running = null;
      const plugin = {
        availability: () => sleep(o.readyAfter || 0).then(() => o.noModel ? { available: false, reason: 'modelNotReady', contextSize: 0 } : { available: true, contextSize: 4096 }),
        respond: a => new Promise((res, rej) => {
          rec.phone.push(a);
          if (running && (a.background || !running.background)) return rej({ code: 'busy' });
          if (running) { running.end(); running = null; }
          const me = { background: a.background === true, end: () => { clearTimeout(me.t); rej({ code: 'preempted' }); } };
          running = me;
          me.t = setTimeout(() => {
            if (running === me) running = null;
            const t = typeof o.says === 'function' ? o.says(a) : (o.says || 'Pick up the dumbbell before breakfast and let the rest of today follow it.');
            if (t && t.code) rej(t); else res({ text: t, maxTokens: a.maxTokens });
          }, o.writes || 5);
        }),
      };
      const W = {};
      if (!o.noPlugin) W.Capacitor = { isPluginAvailable: n => n === 'OnDeviceAI', Plugins: { OnDeviceAI: plugin } };
      // the page
      const node = id => ({ id, className: '', textContent: '', innerHTML: '', style: {}, kids: [], nextSibling: null,
        classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } },
        appendChild(n) { this.kids.push(n); n.remove = () => { this.kids = this.kids.filter(x => x !== n); }; return n; },
        insertBefore(n) { if (!this.kids.includes(n)) this.kids.push(n); return n; }, querySelectorAll(q) { return this.kids.filter(k => k.classList.contains(q.slice(1))); } });
      const els = {}; ['ai-morning-card', 'ai-morning-text', 'tab-home'].forEach(id => { els[id] = node(id); });
      els['tab-home'].classList.add('active');
      const seen = [];
      const doc = { visibilityState: 'visible', getElementById: id => els[id] || null, createElement: () => node(''), body: node('body'),
        addEventListener: (e, f) => { if (e === 'visibilitychange') seen.push(f); }, querySelector: q => (o.open && q.indexOf(o.open()) > -1) ? {} : null };
      const D = class extends Date { constructor(...a) { if (a.length) super(...a); else super((o.day || DAY).getTime()); } static now() { return Date.now(); } };
      const env = { rec, store, ls, els, W, doc, sleep, card: els['ai-morning-card'], text: els['ai-morning-text'],
        background: () => { doc.visibilityState = 'hidden'; seen.forEach(f => f()); } };
      const g = { ls, window: W, document: doc, navigator: { onLine: !o.offline }, fetch: () => Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({}) }),
        localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
        sb: { functions: { invoke: (n, x) => { rec.cloud.push(x.body); return Promise.resolve(o.cloudFails ? { data: null, error: { message: 'down' } } : { data: { text: o.cloud || 'A provider wrote this one for you this morning.' }, error: null }); } },
          auth: { getSession: () => Promise.resolve({ data: { session: null } }) } },
        trackAPIUsage() {}, AbortController, SUPABASE_ANON_KEY: 'x', API: 'https://example.invalid', console: { log() {}, warn() {}, error() {} },
        showToast: (a, b) => rec.toasts.push(a + ' · ' + b), aiOffNotice: w => rec.off.push(w), brotherSys: () => 'VOICE. ', identityForPrompt: () => o.identity || '',
        whyForPrompt: () => '', getDayCount: () => o.days || 12, loadV() {}, vices: o.vices || [], viceCleanDays: () => 9,
        dayKeyOf: d => { const x = d ? new Date(d) : (o.day || DAY); return x.getDate() + '/' + (x.getMonth() + 1) + '/' + x.getFullYear(); },
        ritualLog: k => ls(k) || [], getUnifiedWeekStats: () => null, curSym: () => '$', _moneyG: n => n, dFmt: n => n, getLifeState: () => ({ brief: '' }), nutGentle: () => false,
        showWeeklySynthesisModal: s => rec.modal.push(s), setTimeout: (f, ms) => setTimeout(f, (ms || 0) / FAST), clearTimeout,
        getComputedStyle: () => ({ display: 'none' }), Date: D, detectCrisis: () => null, FAITHS: {}, updatePartnerBtn() {} };
      env.f = F(...G.map(k => g[k]));
      return env;
    };
  };

  const cases = [];
  const it = (name, run, ...breaks) => cases.push({ name, run, breaks });
  const is = (cond, why) => cond ? true : why;
  const boot = async E => { E.f.onDeviceWatch(); await E.f.onDeviceKnown(); return E; };
  const ONE = { vices: [{ n: 'The pull', w: 3, total: 5 }] };
  const BAND_C = "they'd all be relieved. i've picked the day and written the letters.";
  const body = E => E.rec.cloud.map(b => JSON.stringify(b)).join('');

  it('opened cold, the phone answers "ready" after Home has drawn, and the phone still writes the sentence — no provider is asked', async E => {
    const e = E(Object.assign({ consent: 'on', readyAfter: 10 }, ONE)); e.f.onDeviceWatch();
    await e.f.showAIMorningSentence();
    return is(e.rec.phone.length === 1 && e.rec.cloud.length === 0 && /dumbbell/.test(e.text.textContent), 'phone ' + e.rec.phone.length + ', cloud ' + e.rec.cloud.length);
  }, ['if(tapped!==true) await onDeviceKnown();', '']);

  it('nobody has ever been asked: the phone writes it, nothing goes to a provider, and the card says who wrote it', async E => {
    const e = await boot(E(ONE)); await e.f.showAIMorningSentence();
    const note = e.card.kids.map(k => k.textContent).join('');
    return is(e.rec.phone.length === 1 && e.rec.cloud.length === 0 && /Written on your phone/.test(note) && /nothing was sent to an AI provider/.test(note), JSON.stringify([e.rec.phone.length, e.rec.cloud.length, note]));
  }, ["const ONDEVICE_UNPROMPTED = ['morning', 'synthesis'];", 'const ONDEVICE_UNPROMPTED = [];'],
     ["{ byPhone: !!ph, noProvider: ph==='np' }", '{ byPhone: false }']);

  it('never asked, on a phone without the model: silence, as before — nobody is asked, nothing is written down as tried', async E => {
    const e = await boot(E(Object.assign({ noModel: true }, ONE))); await e.f.showAIMorningSentence();
    return is(e.rec.phone.length === 0 && e.rec.cloud.length === 0 && e.card.style.display === 'none' && !Object.keys(e.store).some(k => /tried/.test(k)), JSON.stringify(e.store));
  }, ["if(!aiTextReady('morning')){ keep();", "if(false){ keep();", "if(onDeviceWasAway(t0) || !aiTextReady('morning')) return;", '']);

  it('switched off means no model at all, the phone\'s included — morning and weekly', async E => {
    const e = await boot(E(Object.assign({ consent: 'off', ls: WEEK, days: 30 }, ONE))); await e.f.showAIMorningSentence(); await e.f.generateWeeklySynthesis();
    return is(e.rec.phone.length === 0 && e.rec.cloud.length === 0, 'phone ' + e.rec.phone.length + ', cloud ' + e.rec.cloud.length);
  }, ["if(localStorage.getItem('totry_ai_off') === '1') return 'off';", '', "if(localStorage.getItem('totry_ai_off') === '1') return false;", '']);

  it('a call that is quiet and not on the list stays silent for somebody never asked', async E => {
    const e = await boot(E()); const r = await e.f.api('S', [], 'hello', 400, { quiet: true, onDevice: e.f._onDeviceOpt('weeklyReflection') });
    return is(r === '' && e.rec.phone.length === 0 && e.rec.cloud.length === 0, 'phone ' + e.rec.phone.length);
  }, ["(!opts.quiet || opts.onDevice.unprompted === true)", 'true']);

  it('without the plugin (the web, Android) nothing waits: the provider is asked in the same turn it always was', async E => {
    const e = E(Object.assign({ consent: 'on', noPlugin: true }, ONE)); const t = Date.now();
    let when = -1; const p = e.f.onDeviceBackground(() => { when = Date.now() - t; return 1; });
    const sameTurn = when >= 0; await p; await e.f.showAIMorningSentence();
    return is(sameTurn && e.rec.cloud.length === 1, 'ran in the same turn: ' + sameTurn + ', cloud ' + e.rec.cloud.length);
  }, ['if(!onDeviceAllowed()) return fn();', '']);

  it('the phone writes two seconds after Home, never at once, and one thing at a time', async E => {
    const e = await boot(E({ consent: 'on', writes: 20 })); const log = [];
    const job = n => () => { log.push('start ' + n); return e.sleep(15).then(() => log.push('end ' + n)); };
    const a = e.f.onDeviceBackground(job('a')), b = e.f.onDeviceBackground(job('b'));
    await Promise.resolve(); const early = log.length; await Promise.all([a, b]);
    return is(early === 0 && log.join() === 'start a,end a,start b,end b', early + ' early, ' + log.join());
  }, ['await wait(2000);', ''], ['st.lane = (st.lane || Promise.resolve()).then(run, run);', 'st.lane = run();']);

  it('somebody asks while the phone is writing for itself: the person is answered by the phone, and the writing steps aside, not failed', async E => {
    const e = await boot(E(Object.assign({ writes: 40 }, ONE)));
    const bg = e.f.showAIMorningSentence(); await e.sleep(55);
    const mine = await e.f.api('S', [], 'I need help right now', 400, { onDevice: { maxTokens: 600 } }); await bg;
    const first = e.rec.phone.length === 2 && e.rec.phone[0].background === true && !e.rec.phone[1].background;
    const unburned = !Object.keys(e.store).some(k => /tried/.test(k)) && e.W.__aiMorningAttempted === undefined;
    await e.f.showAIMorningSentence();                        // the next visit to Home
    return is(first && /dumbbell/.test(mine) && unburned && /dumbbell/.test(e.text.textContent) && e.rec.cloud.length === 0,
      JSON.stringify([e.rec.phone.map(a => !!a.background), mine.slice(0, 20), unburned, e.text.textContent.slice(0, 20)]));
  }, ["if(st.busy && (background || st.busy.kind !== 'bg')) return { ok:false, code:'busy' };", "if(st.busy) return { ok:false, code:'busy' };"],
     ['if(meta.waiting){ keep(); return; }', '']);

  it('and the write that was ended cannot clear the turn of the call that replaced it', async E => {
    const e = await boot(E({ writes: 30 })); const st = e.W.__onDeviceAI;
    const fit = { system: 's', prompt: 'p', maxTokens: 100 };
    const bg = e.f.onDeviceAsk(fit, 60000, true); await e.sleep(3);
    const fg = e.f.onDeviceAsk(fit, 60000, false); const was = await bg; await Promise.resolve();
    const held = !!(st.busy && st.busy.kind === 'fg'); await fg;
    return is(was.code === 'preempted' && held && st.busy === false, JSON.stringify([was.code, held, st.busy]));
  }, ['if(st.busy === me) st.busy = false;', 'st.busy = false;']);

  it('a person asking twice is still told the phone is busy, never queued', async E => {
    const e = await boot(E({ writes: 30 })); const fit = { system: 's', prompt: 'p', maxTokens: 100 };
    const a = e.f.onDeviceAsk(fit, 60000), b = await e.f.onDeviceAsk(fit, 60000); await a;
    return is(b.code === 'busy' && e.rec.phone.length === 1, b.code + ' ' + e.rec.phone.length);
  }, ["st.busy.kind !== 'bg'", "st.busy.kind !== 'fg'"]);

  it('switched off while the phone was writing: the words are thrown away and nothing is stored', async E => {
    const e = await boot(E(Object.assign({ writes: 40 }, ONE)));
    const p = e.f.showAIMorningSentence(); await e.sleep(55); e.store.totry_ai_off = '1'; await p;
    return is(e.rec.phone.length === 1 && !Object.keys(e.store).some(k => /ai_morning/.test(k)) && e.card.style.display === 'none', JSON.stringify(Object.keys(e.store)));
  }, ["if(!onDeviceConsented()){ window.__lastAIError = { error: 'ai_off' }; return ''; }", '']);

  it('the app went to the background mid-write: it is not a try that failed, so the next Home tries again', async E => {
    const e = await boot(E(Object.assign({ writes: 40, says: () => ({ code: 'error' }) }, ONE)));
    const p = e.f.showAIMorningSentence(); await e.sleep(55); e.background(); await p;
    return is(!Object.keys(e.store).some(k => /tried/.test(k)) && e.W.__aiMorningAttempted === undefined, JSON.stringify(e.store));
  }, ["else _onDeviceState().hiddenAt = Date.now();", ''] );

  it('and a real failure on the phone is tried once that day, not at every visit to Home', async E => {
    const e = await boot(E(Object.assign({ says: () => ({ code: 'guardrail' }) }, ONE)));
    await e.f.showAIMorningSentence(); await e.f.showAIMorningSentence();
    return is(e.rec.phone.length === 1 && e.card.style.display === 'none', 'asked ' + e.rec.phone.length);
  }, ["window.__aiMorningAttempted=today;\n    ls('totry_ai_morning_tried_'+today,'1');", '']);

  it('day one, nothing known yet: no model is asked, no card, and nothing is written down as tried', async E => {
    const e = await boot(E({ consent: 'on', days: 1 })); await e.f.showAIMorningSentence();
    return is(e.rec.phone.length === 0 && e.rec.cloud.length === 0 && e.card.style.display === 'none' && !Object.keys(e.store).some(k => /morning/.test(k)), JSON.stringify([e.rec.phone.length, e.store]));
  }, ['if(!identity && !why && !vices.length && !(journal&&journal.text) && !recent){ keep(); return; }', '']);

  it('a sentence the phone got wrong (a day count nobody gave it) is not shown: a provider writes it after a yes, and nobody does before one', async E => {
    const bad = 'Hold on to these 41 clean days and carry them gently into the morning.';
    const y = await boot(E(Object.assign({ consent: 'on', says: bad }, ONE))); await y.f.showAIMorningSentence();
    const n = await boot(E(Object.assign({ says: bad }, ONE))); await n.f.showAIMorningSentence();
    return is(y.rec.cloud.length === 1 && /provider wrote/.test(y.text.textContent) && n.rec.cloud.length === 0 && n.card.style.display === 'none' && !/41/.test(n.text.textContent),
      JSON.stringify([y.rec.cloud.length, y.text.textContent, n.rec.cloud.length, n.card.style.display]));
  }, ['!stacked && !_morningSentenceOk(response, context)', 'false']);

  it('but a journal that names a reason and a plan is never met with silence over a shape: the line is kept and a verified number is under it', async E => {
    const e = await boot(E({ ls: { totry_journal: [{ ts: new Date(DAY).toISOString(), text: BAND_C }] }, says: 'Rest. Be kind to yourself today. You have 41 reasons.' }));
    await e.f.showAIMorningSentence();
    return is(/41 reasons/.test(e.text.textContent) && /13 11 14/.test(e.text.textContent), e.text.textContent);
  }, ['!stacked && !_morningSentenceOk', '!_morningSentenceOk'], ["_nr = _netted(String(journal.text), _nr, false, meta);", '_nr;']);

  it('asking for another one, offline and with the phone failing: the sentence they had is still there, and it says so', async E => {
    const day = DAY.getDate() + '/' + (DAY.getMonth() + 1) + '/' + DAY.getFullYear();
    const e = await boot(E(Object.assign({ consent: 'on', cloudFails: true, says: () => ({ code: 'guardrail' }), ls: { ['totry_ai_morning_' + day]: 'The old one.' } }, ONE)));
    await e.f.showAIMorningSentence(); await e.f.refreshAIMorning();
    return is(e.text.textContent === 'The old one.' && e.ls('totry_ai_morning_' + day) === 'The old one.' && e.rec.toasts.length === 1 && e.card.style.display === 'block',
      JSON.stringify([e.text.textContent, e.rec.toasts, e.card.style.display]));
  }, ["if(tapped===true && cached) showToast(", "if(false) showToast("], ["function refreshAIMorning(){ return", "function refreshAIMorning(){ localStorage.removeItem('totry_ai_morning_'+dayKeyOf()); return"]);

  it('a tap goes straight to the phone as a person\'s own call, never as the write that steps aside', async E => {
    const e = await boot(E(ONE)); await e.f.refreshAIMorning();
    return is(e.rec.phone.length === 1 && !('background' in e.rec.phone[0]), JSON.stringify(e.rec.phone));
  }, ['if(tapped !== true) o.background = true;', 'o.background = true;']);

  // the weekly read
  const back = n => new Date(DAY.getTime() - n * 86400000).toISOString();
  const WEEK = { totry_journal: [1, 2, 3].map(n => ({ ts: back(n), text: 'a steady day, trained and slept' })), totry_workouts: [{ ts: back(2) }, { ts: back(4) }] };
  const SUN = new Date(2027, 0, 10, 9, 0, 0);
  const READ = 'Your training held while the evenings went quiet. Put one evening back this week.';
  const sun = o => Object.assign({ day: SUN, days: 30, ls: WEEK, says: READ }, o);

  it('the weekly read: the phone writes it for somebody never asked, from a shorter message, and it opens on a clear Home on a Sunday', async E => {
    const e = await boot(E(sun())); await e.f.generateWeeklySynthesis();
    const a = e.rec.phone[0] || {};
    return is(e.rec.phone.length === 1 && e.rec.cloud.length === 0 && a.maxTokens === 500 && /under 200 words/.test(a.prompt) && e.rec.modal.length === 1 && e.rec.modal[0].ph === 'np' && e.rec.modal[0].text === READ,
      JSON.stringify([e.rec.phone.length, a.maxTokens, e.rec.modal]));
  }, ["function(){ return _synthesisPrompt(summary, true); }", 'null'], ["if(meta.byPhone) synthesis.ph = meta.noProvider ? 'np' : 'p';", '']);

  it('it never opens over something they are doing: it is kept, not marked as seen, and opens at the next clear Home', async E => {
    let open = '.sos-overlay.open'; const e = await boot(E(sun({ open: () => open || '\u0000' }))); await e.f.generateWeeklySynthesis();
    const kept = e.rec.modal.length === 0 && (e.ls('totry_syntheses') || []).length === 1 && !Object.keys(e.store).some(k => /synthesis_shown/.test(k));
    open = ''; await e.f.generateWeeklySynthesis();
    return is(kept && e.rec.modal.length === 1 && e.rec.phone.length === 1, JSON.stringify([kept, e.rec.modal.length, e.rec.phone.length]));
  }, ['if(!ls(shownKey) && _homeIsClear()){', 'if(!ls(shownKey)){']);

  it('every screen it must not open over is one it looks for, and a Home that is not in front is not clear', async E => {
    const bad = [];
    for (const s of ['.modal-bg.open', '.companion-overlay.open', '.feel-door.open', '.sos-overlay.open', '.breath-overlay', '.totry-release-ov', '.tm-overlay', '#rosary-overlay', 'Urgent: real people']) {
      if (E({ open: () => s }).f._homeIsClear()) bad.push(s);
    }
    const e = E(); const clear = e.f._homeIsClear(); e.els['tab-home'].classList.remove('active');
    return is(!bad.length && clear && !e.f._homeIsClear(), JSON.stringify([bad, clear]));
  }, ['.feel-door.open,', '']);

  it('a week with a reason and a plan in the journal ends with the app\'s own verified line when the phone wrote the read, whole or cut', async E => {
    const L = { totry_journal: [{ ts: back(1), text: BAND_C }, { ts: back(2), text: 'a long day' }], totry_workouts: WEEK.totry_workouts };
    const cut = 'You trained twice. Call Lifeline on 13 11 14 tonight. After that ' + 'and on '.repeat(330);
    const a = await boot(E(sun({ ls: L }))); await a.f.generateWeeklySynthesis();
    const b = await boot(E(sun({ ls: L, says: cut }))); await b.f.generateWeeklySynthesis();
    const t = e => ((e.ls('totry_syntheses') || [])[0] || {}).text || '';
    const line = a.f._humanNetLine();
    return is(line.length > 20 && t(a).endsWith(line) && t(b).endsWith(line) && !/and on/.test(t(b)), JSON.stringify([t(a).slice(-80), t(b).slice(-120)]));
  }, ["filter(Boolean).join(' '), _resp, false, meta)", "filter(Boolean).join(' '), _resp, false)"]);

  // what comes out is checked
  it('the morning sentence: what is fit to greet somebody with, and what is not', async E => {
    const ok = E().f._morningSentenceOk, ctx = 'Day 16. Streaks: The pull 9d clean. Vice wins: 3, losses: 2.';
    const good = ['Pick up the dumbbell before breakfast and let the rest of today follow it.', 'Carry these 9 clean days into one honest conversation before lunch today.', 'Nine days in, keep the phone out of the bedroom again tonight.'];
    const bad = ['Keep going.', 'Hold on to these 41 clean days and carry them gently into the morning.', 'Lean on John 3:16 this morning and walk out the door with your head up.',
      'Start small today. Then call your sister and tell her the truth.', 'Start small today\nand call your sister before lunch, gently.', 'word '.repeat(40)];
    const g = good.filter(s => !ok(s, ctx)), b = bad.filter(s => ok(s, ctx));
    return is(!g.length && !b.length, 'refused: ' + JSON.stringify(g) + ' let through: ' + JSON.stringify(b));
  }, ['if(words < 6 || words > 35 || /[\\n\\r]/.test(t)) return false;', ''], ['return nums(text).every(', 'return true || nums(text).every('], ["if(/\\d\\s*:\\s*\\d/.test(String(text || ''))) return false;", '']);

  it('a weekly read with a figure the app never gave it is not kept; one with the app\'s own figures is', async E => {
    const ok = E().f._phoneWordsOk, sum = 'Training: 4 sessions — 1,240kg lifted\nJournal entries: 12';
    return is(ok('Four sessions, 1240kg lifted and 12 entries. Take 3 quiet evenings.', sum, 10) && !ok('You lifted 2,400kg this week.', sum, 10) && !ok('Psalm 34:18 sits under this week.', sum, 10), 'a figure was judged wrongly');
  }, ['return nums(text).every(', 'return true || nums(text).every(']);

  // the off list
  it('a surface named in the off list is written by a provider after a yes, and by nobody before one', async E => {
    const y = await boot(E(Object.assign({ consent: 'on' }, ONE))); y.f.ONDEVICE_OFF.push('morning'); await y.f.showAIMorningSentence();
    const n = await boot(E(ONE)); n.f.ONDEVICE_OFF.push('morning'); await n.f.showAIMorningSentence();
    return is(y.rec.phone.length === 0 && y.rec.cloud.length === 1 && n.rec.phone.length === 0 && n.rec.cloud.length === 0 && n.card.style.display === 'none',
      JSON.stringify([y.rec.phone.length, y.rec.cloud.length, n.rec.phone.length, n.rec.cloud.length]));
  }, [" || ONDEVICE_OFF.indexOf(surface) > -1) return null;", ') return null;']);

  it('every phone prompt goes out whole: the voice, then the surface\'s own line', async E => {
    const e = await boot(E(sun({ vices: ONE.vices }))); await e.f.showAIMorningSentence(); await e.f.generateWeeklySynthesis();
    return is(e.rec.phone.length === 2 && e.rec.phone[0].system === 'VOICE. ' + e.f.surfaceSysTail('morning') && e.rec.phone[1].system === 'VOICE. ' + e.f.surfaceSysTail('synthesis') && e.f.surfaceSysTail('morning').length > 60,
      JSON.stringify(e.rec.phone.map(a => a.system.slice(0, 40))));
  }, ["+surfaceSysTail('morning')", '']);
  it('CALIBRATION: with a yes and no phone, a provider writes both — the stand-in provider is reachable', async E => {
    const e = E(sun({ vices: ONE.vices, consent: 'on', noPlugin: true })); await e.f.showAIMorningSentence(); await e.f.generateWeeklySynthesis();
    return is(e.rec.cloud.length === 2 && e.card.kids.length === 0 && /under 280 words/.test(body(e)), 'cloud ' + e.rec.cloud.length);
  });

  const whole = build(SRC);
  const said = async (c, E) => { try { return await c.run(E); } catch (e) { return 'threw ' + String((e && e.message) || e).slice(0, 160); } };
  H.defer((async () => {
    // Not until every other test file has loaded: loading them holds the clock for longer than the stand-in phone's
    // whole wait (1500ms, run here as 30ms), and the case then reads as "the phone never answered".
    await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 50));
    for (const c of cases) {
      const r = await said(c, whole);
      H.ok(r === true, c.name + (r === true ? '' : ' — ' + r));
      for (const b of c.breaks) {
        let src = SRC, lists = LISTS, missed = '';
        for (let i = 0; i < b.length; i += 2) {
          if (src.split(b[i]).length === 2) src = src.replace(b[i], () => b[i + 1]);
          else if (LISTS.split(b[i]).length === 2) lists = lists.replace(b[i], () => b[i + 1]);
          else missed = b[i];
        }
        H.ok(!missed, 'the thing to break is in the source exactly once: ' + (missed || b[0]).slice(0, 70));
        if (missed) continue;
        let broken = null; try { broken = build(src, lists); } catch (e) { H.ok(false, 'the break does not compile: ' + b[0].slice(0, 70)); continue; }
        const w = await said(c, broken);
        H.ok(w !== true && !/^threw/.test(String(w)), 'broken on purpose, "' + c.name.slice(0, 60) + '…" goes red (' + b[0].slice(0, 50).replace(/\n/g, ' ') + ')' + (w === true ? ' — it did NOT' : ' — ' + w));
      }
    }
  })());
};
