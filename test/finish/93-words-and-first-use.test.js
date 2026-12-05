// Words that were not true for the person reading them, and a few first-time moments that went wrong.
// Every check runs the shipped function out of index.html and reads what a person would meet. Each one carries a
// CALIBRATION that puts the old behaviour back into the code it reads and shows the same check failing on it.
module.exports = H => {
  const fs = require('fs'), path = require('path');
  const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  // A registry or bank, executed rather than read. It must be declared once, or the check says so instead of guessing.
  const literal = name => {
    const ms = [...H.html.matchAll(new RegExp('const ' + name + '\\s*=\\s*([\\[{])', 'g'))];
    H.ok(ms.length === 1, name + ' is declared exactly once in the bundle (found ' + ms.length + ')');
    if (ms.length !== 1) return null;
    const m = ms[0], end = H.html.indexOf(m[1] === '[' ? '\n];' : '\n};', m.index);
    return new Function('return ' + H.html.slice(m.index + m[0].length - 1, end + 2))();
  };
  // A stand-in page that keeps what each sheet drew.
  const page = els => {
    const drawn = [];
    const node = () => ({ style: {}, dataset: {}, className: '', innerHTML: '', setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], remove() {}, addEventListener() {}, appendChild() {} });
    return { drawn, document: { createElement: node, body: { appendChild: m => drawn.push(m.innerHTML) }, getElementById: id => (els || {})[id] || null, querySelector: () => null, querySelectorAll: () => [] } };
  };
  const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#8594;|&rarr;/g, '→').replace(/\s+/g, ' ').trim();
  const _escFew = H.load(['_escFew'])._escFew;

  // ── joins-1 ──────────────────────────────────────────────────────────────────────────────────────────────
  H.section('a cycle chip that was tapped looks tapped, and says so to VoiceOver');
  const chip = () => { const cls = new Set(['qb']), attrs = {};
    return { cls, attrs, style: {}, dataset: { on: '0' }, classList: { toggle(c, v) { if (v === undefined) v = !cls.has(c); if (v) cls.add(c); else cls.delete(c); return v; } },
      setAttribute(k, v) { attrs[k] = String(v); } }; };
  const looks = b => [b.dataset.on, b.cls.has('on'), b.attrs['aria-pressed']];
  const chipRow = n => { const bs = Array.from({ length: n }, chip), p = { querySelectorAll: () => bs }; bs.forEach(b => { b.parentNode = p; }); return bs; };
  const runCyc = src => { const f = new Function('haptic', src + '; return _cycPick;')(() => {}), flow = chipRow(3), sym = chipRow(2);
    f(flow[0], 1); f(flow[2], 1); f(sym[0], 0); f(sym[1], 0); f(sym[1], 0);
    return [flow.map(looks), sym.map(looks)]; };
  const cyc = H.extractFn('_cycPick');
  const CYC_WANT = [[['0', false, 'false'], ['0', false, 'false'], ['1', true, 'true']], [['1', true, 'true'], ['0', false, 'false']]];
  H.eq(runCyc(cyc), CYC_WANT, 'flow is one choice and symptoms are many: what is saved as on is drawn on and read as pressed, and nothing else is');
  const cycOld = cyc.replace("b.classList.toggle('on',v); b.setAttribute('aria-pressed',v?'true':'false');", '');
  H.ok(cycOld !== cyc && JSON.stringify(runCyc(cycOld)) !== JSON.stringify(CYC_WANT), 'CALIBRATION: saving data-on alone leaves a tapped chip looking untouched');
  const cpg = page();
  new Function('document', 'haptic', '_cycDayKey', 'CYCLE_SYMPTOMS', '_escFew', H.extractFn('openCycleLog') + '; openCycleLog();')(cpg.document, () => {}, () => '2026-12-05', literal('CYCLE_SYMPTOMS'), _escFew);
  const cycChips = (cpg.drawn[0] || '').match(/<button type="button" class="qb"[^>]*>/g) || [];
  H.ok(cycChips.length === 11 && cycChips.every(c => /aria-pressed="false"/.test(c)), 'all 11 chips start as not pressed (' + cycChips.length + ' found)');
  H.ok(/[,}]\.qb\.on[,{][^{]*\{background:var\(--go-fill\)/.test(H.html), 'and .qb.on is the shared filled look they now use');

  // ── joins-2 ──────────────────────────────────────────────────────────────────────────────────────────────
  H.section('a verse from the Psalms opens the Psalms, and a reference that cannot be placed still opens the Bible');
  const BOOKS = literal('BIBLE_BOOKS');
  const readAt = (src, ref) => { const did = [], els = { 'br-book': { value: '' }, 'br-chapter': { value: '' } };
    new Function('BIBLE_BOOKS', 'go', 'setBibleTab', 'document', 'onBibleBookChange', 'loadBibleChapter', src + '; readVerseContext(' + JSON.stringify(encodeURIComponent(ref)) + ');')(
      BOOKS, t => did.push('go:' + t), t => did.push('tab:' + t), { getElementById: id => els[id] || null }, () => {}, () => did.push('load'));
    return [did.join(' '), els['br-book'].value, String(els['br-chapter'].value)]; };
  const rv = H.extractFn('readVerseContext');
  H.eq(readAt(rv, 'Psalm 46:10 (ESV)'), ['go:bible tab:read load', 'psalms', '46'], 'Psalm 46:10 opens Psalms at chapter 46');
  H.eq(readAt(rv, 'John 3:16 (ESV)'), ['go:bible tab:read load', 'john', '3'], 'control: John 3:16 still opens John 3');
  H.eq(readAt(rv, 'Bhagavad Gita 6:5'), ['go:bible tab:read', '', ''], 'a reference with no Bible book opens the Bible instead of doing nothing');
  const unplaced = literal('VS_CHRISTIANITY').filter(v => readAt(rv, v.r)[1] === '').map(v => v.r);
  H.eq(unplaced, [], 'every verse in the Christian bank opens at its own book');
  const rvOld = rv.replace(".replace(/^psalm$/i,'Psalms')", '');
  H.ok(rvOld !== rv && readAt(rvOld, 'Psalm 46:10 (ESV)')[1] === '', 'CALIBRATION: without the Psalm-to-Psalms step, Psalm 46:10 finds no book');
  const rvDead = rv.replace('}else{', '}else if(false){');
  H.ok(rvDead !== rv && readAt(rvDead, 'Bhagavad Gita 6:5')[0] === '', 'CALIBRATION: without the fallback, an unplaced reference is a dead tap');

  // ── traditions-4 ─────────────────────────────────────────────────────────────────────────────────────────
  H.section('winding down with faith set to light closes the day without a God they turned down');
  const wind = (src, t, lvl) => { const pg = page();
    new Function('document', 'closeOpenSheets', 'faithTradition', 'faithLevel', 'iosList', 'iosRow', 'haptic', src + '; openWindDown();')(
      pg.document, () => {}, () => t, () => lvl, a => a.join(''), o => '<i>' + o.title + ' | ' + o.sub + '</i>', () => {});
    return text(((pg.drawn[0] || '').match(/<i>[^<]*<\/i>/g) || [])[3] || ''); };
  const wd = H.extractFn('openWindDown');
  const SECULAR_CLOSE = 'One slow minute | Set the day down. It is finished, whether or not it went well.';
  const TRADS = ['christianity', 'islam', 'hinduism', 'buddhism', 'secular'];
  H.eq(TRADS.map(t => wind(wd, t, 'light')), TRADS.map(() => SECULAR_CLOSE), 'at light, every path gets the plain closing line');
  H.ok(/Commend the day to God/.test(wind(wd, 'christianity', 'full')) && /Allah/.test(wind(wd, 'islam', 'full')), 'control: at full, each path keeps its own');
  const wdOld = wd.replace("[soft ? 'secular' : t]", '[t]');
  H.ok(wdOld !== wd && /God/.test(wind(wdOld, 'christianity', 'light')), 'CALIBRATION: looked up by path alone, light still hands the day to God');

  // ── reviewer-5 ───────────────────────────────────────────────────────────────────────────────────────────
  H.section('the first open anybody ever makes is not a "welcome back"');
  const init = H.extractFn('initApp'), wi = init.indexOf('// Welcome back if installed PWA'), bs = init.indexOf('if(isStandalone()){', wi);
  let be = bs; for (let d = 0; be < init.length; be++) { if (init[be] === '{') d++; else if (init[be] === '}') { d--; if (d === 0) { be++; break; } } }
  const welcome = init.slice(bs, be);
  H.ok(wi > 0 && bs > wi && bs - wi < 80 && /totry_last_open/.test(welcome), 'the welcome block was found');
  const greet = (src, last) => { const store = { totry_last_open: last }, toasts = [];
    new Function('isStandalone', 'dayKeyOf', 'ls', 'setTimeout', 'showToast', 'getDayCount', 'userName', src)(
      () => true, () => '05/12/2026', (k, v) => { if (v === undefined) return store[k] == null ? null : store[k]; store[k] = v; }, f => f(), (a, b) => toasts.push(a + ' / ' + b), () => 1, 'Sam');
    return [toasts.length, store.totry_last_open]; };
  H.eq(greet(welcome, null), [0, '05/12/2026'], 'the first open ever: no "good to see you back", and the day is still recorded');
  H.eq(greet(welcome, '04/12/2026'), [1, '05/12/2026'], 'control: a later day is welcomed back');
  H.eq(greet(welcome, '05/12/2026'), [0, '05/12/2026'], 'and a second open the same day says nothing');
  const welcomeOld = welcome.replace('if(_lastOpen) setTimeout', 'setTimeout');
  H.ok(welcomeOld !== welcome && greet(welcomeOld, null)[0] === 1, 'CALIBRATION: without the check, a brand-new person is welcomed back');

  // ── newperson-7 ──────────────────────────────────────────────────────────────────────────────────────────
  H.section('adding a habit ticks the setup step behind the sheet straight away');
  const habit = (src, addResult) => { const order = [], store = {}; let cb;
    new Function('openFormModal', 'addHabit', 'ls', 'refreshHomeTop', 'haptic', 'showToast', src + '; openAddHabit();')(
      (t, s, f, b, fn) => { cb = fn; }, () => addResult, (k, v) => { order.push('ls:' + k); store[k] = v; }, () => order.push('refresh:' + !!store.totry_habits_touched), () => {}, () => order.push('toast'));
    return [cb({ habit: 'Read 10 pages', perweek: '' }), order.join(' ')]; };
  const ah = H.extractFn('openAddHabit');
  H.eq(habit(ah, true), [true, 'ls:totry_habits_touched refresh:true toast'], 'the step is stored first, then Today is redrawn with it ticked');
  H.eq(habit(ah, 'dupe'), ['That one is already on your list.', ''], 'control: a habit already on the list stores and redraws nothing');
  const ahOld = ah.replace("try{ if(typeof refreshHomeTop==='function') refreshHomeTop(); }catch(_){}", '');
  H.ok(ahOld !== ah && habit(ahOld, true)[1].indexOf('refresh') < 0, 'CALIBRATION: without the redraw the step stays unticked until they leave');

  // ── newperson-5 ──────────────────────────────────────────────────────────────────────────────────────────
  H.section('saving a plan with nothing written says the goal was saved, not that a why will be said back');
  const plan = (src, v, act) => {
    const parts = {}, toasts = [], saved = [];
    const el = () => { const cls = new Set(); const e = { style: {}, dataset: {}, value: '', innerHTML: '', children: [], className: '',
      classList: { toggle(c, on) { if (on === undefined) on = !cls.has(c); if (on) cls.add(c); else cls.delete(c); } }, setAttribute() {}, appendChild(c) { e.children.push(c); }, remove() {} }; return e; };
    const m = el(); m.querySelector = sel => (parts[sel] = parts[sel] || el());
    const list = [v];
    new Function('document', 'loadV', 'vices', 'faithNudgeWords', 'iosList', 'iosRow', 'journalCrisisOf', 'journalMeetCrisis', 'saveV', 'renderVices', 'logEvent', 'showToast', 'haptic', 'setTimeout', src + '; openVicePlan(0);')(
      { createElement: tag => tag === 'div' ? m : el(), body: { appendChild() {} } }, () => {}, list, () => ({ move: '' }), a => a.join(''), () => '', () => null, () => {},
      () => saved.push([list[0].mode, list[0].plan.why, list[0].plan.move].join('|')), () => {}, () => {}, (a, b) => toasts.push(a + ' / ' + b), () => {}, f => f());
    act(m.querySelector);
    m.querySelector('.vp-save').onclick();
    return [toasts, saved];
  };
  const vp = H.extractFn('openVicePlan');
  const quit = q => q('.vp-mode').children[0].onclick();
  H.eq(plan(vp, { n: 'Drinking', mode: 'watch' }, quit), [['Goal saved / Add your why and what helps whenever you’re ready.'], ['quit||']],
    'changing only the goal saves the goal, and the toast promises nothing about a why');
  H.eq(plan(vp, { n: 'Drinking', mode: 'watch' }, q => { q('.vp-moves').children[0].onclick(); }), [['Plan saved / I’ll bring up what helps you when it’s hard.'], ['watch||Walk it off']],
    'choosing what helps, with no why, is a plan, and it says what will be brought up');
  H.eq(plan(vp, { n: 'Drinking', mode: 'watch' }, q => { q('.vp-why').value = 'For my kids'; }), [['Plan saved / I’ll shape the help around this — and say your why back when it’s hard.'], ['watch|For my kids|']],
    'control: a written why still gets the promise to say it back');
  const vpOld = vp.replace(/if\(typeof showToast==='function'\)\{[\s\S]*?\n    \}/, "if(typeof showToast==='function') showToast('Plan saved','I’ll shape the help around this — and say your why back when it’s hard.');");
  H.ok(vpOld !== vp && /say your why back/.test(plan(vpOld, { n: 'Drinking', mode: 'watch' }, quit)[0][0] || ''), 'CALIBRATION: the old toast promised to say back a why nobody wrote');

  // ── newperson-2 ──────────────────────────────────────────────────────────────────────────────────────────
  H.section('every setup step opens at its own top');
  const OB = literal('OB_STEPS');
  const dots = (src, withProg) => { const ob = { scrollTop: 900 }, prog = { children: [], innerHTML: '', setAttribute() {} };
    new Function('document', 'OB_STEPS', src + '; obDots("ob2");')({ getElementById: id => id === 'onboard' ? ob : (id === 'ob-prog' && withProg) ? prog : null, querySelector: () => null }, OB);
    return ob.scrollTop; };
  const od = H.extractFn('obDots');
  H.eq([dots(od, true), dots(od, false)], [0, 0], 'moving to a step scrolls the setup back to its top, with or without the progress dots');
  const odOld = od.replace(/const _ob = document\.getElementById\('onboard'\); if\(_ob\) _ob\.scrollTop = 0;/, '');
  H.ok(odOld !== od && dots(odOld, true) === 900, 'CALIBRATION: without the reset, the next step opens scrolled to where the last one ended');

  // ── reviewer-1 ───────────────────────────────────────────────────────────────────────────────────────────
  H.section('Apple Health is switched in one place, and the cross on an old row really switches it off');
  const REG = literal('APP_REGISTRY');
  const unlink = (src, id, connected, yes) => {
    const store = { totry_apps_used: ['hevy', 'applehealth'], totry_health_connected: connected }, toasts = [], asked = [];
    const f = new Function('ls', 'askConfirm', 'renderConnectedApps', 'showToast', 'APP_REGISTRY', 'logEvent', 'renderHealthCard',
      src + '\n' + H.extractFn('disconnectAppleHealth') + '; return removeLinkedApp;')(
      (k, v) => { if (v === undefined) return store[k] == null ? null : store[k]; store[k] = v; }, async q => { asked.push(q); return yes; }, () => {},
      (a, b) => toasts.push(a + ' / ' + b), REG, () => {}, () => {});
    return Promise.resolve(f(id)).then(() => ({ rows: store.totry_apps_used.join(','), on: !!store.totry_health_connected, toasts: toasts.map(t => t.split(' / ')[0] + (/Grow, then Track/.test(t) ? ' (Grow, then Track)' : '')), asked: asked.length }));
  };
  const rl = H.extractFn('removeLinkedApp'), rlOld = rl.replace("appId === 'applehealth' && !!ls('totry_health_connected')", 'false');
  H.defer(Promise.all([unlink(rl, 'applehealth', true, true), unlink(rl, 'applehealth', true, false), unlink(rl, 'applehealth', false, true), unlink(rl, 'hevy', true, true), unlink(rlOld, 'applehealth', true, true)])
    .then(([yes, no, off, hevy, old]) => {
      H.eq(yes, { rows: 'hevy', on: false, toasts: ['Apple Health off'], asked: 1 }, 'with Health on, the cross asks, turns Apple Health off, removes the row, and says so once');
      H.eq(no, { rows: 'hevy,applehealth', on: true, toasts: [], asked: 1 }, 'if they change their mind, Health stays on and the row stays');
      H.eq(off, { rows: 'hevy', on: false, toasts: ['Removed (Grow, then Track)'], asked: 0 }, 'with Health already off, the row goes and they are told where Health is switched');
      H.eq(hevy, { rows: 'applehealth', on: true, toasts: ['Removed'], asked: 0 }, 'control: removing another app touches nothing of Health');
      H.ok(rlOld !== rl && old.on === true && old.rows === 'hevy', 'CALIBRATION: the old cross removed the row and left Apple Health reading');
    }));
  const offered = (src, used) => { const pg = page();
    new Function('ls', 'APP_REGISTRY', 'isStravaApproved', 'isNativeApp', 'svgIcon', 'showToast', 'document', src + '; showAddAppPicker();')(
      k => k === 'totry_apps_used' ? used : null, REG, () => false, () => true, () => '', () => {}, pg.document);
    return ((pg.drawn[0] || '').match(/addLinkedApp\('([a-z]+)'\)/g) || []).map(s => s.slice(14, -2)); };
  const sp = H.extractFn('showAddAppPicker'), spOld = sp.replace(".filter(([id]) => id !== 'applehealth')", '');
  const picker = offered(sp, []);
  H.ok(picker.indexOf('applehealth') < 0 && picker.indexOf('hevy') >= 0, 'the Add an app list no longer offers Apple Health (control: Hevy is still offered) — ' + picker.join(','));
  H.ok(spOld !== sp && offered(spOld, []).indexOf('applehealth') >= 0, 'CALIBRATION: without the filter it is offered again');
  H.ok(/Turn off Apple Health/.test((H.html.match(/id="health-off-row"[\s\S]{0,700}?<\/button>/) || [''])[0]), 'the place both policies name is a real row on Track');
  const inAppPolicy = src => { const pg = page(); new Function('document', src + '; showPrivacyPolicy();')(pg.document); return text(pg.drawn[0] || ''); };
  const pol = inAppPolicy(H.extractFn('showPrivacyPolicy'));
  const web = text(R('privacy.html'));
  for (const [name, t] of [['the in-app policy', pol], ['privacy.html', web]]) {
    H.ok(/Grow → Track → Turn off Apple Health/.test(t) && !/Settings → Connected apps/.test(t), name + ' says Apple Health is turned off on Grow → Track, not in Settings');
  }
  const plist = (() => { try { return R('ios/App/App/Info.plist'); } catch (_) { return ''; } })();
  H.ok(!plist || !/Connected apps|Settings →/.test((plist.match(/NSHealth\w+UsageDescription<\/key>\s*<string>[^<]*/g) || []).join(' ')), 'the Health permission strings name no place in the app that could go stale');

  // ── reviewer-2 ───────────────────────────────────────────────────────────────────────────────────────────
  H.section('the build 19 review note fits, is counted truly, and quotes only what is on screen');
  const pack = R('ASC-SUBMIT-PACK.md');
  const head = pack.match(/^### Notes — BUILD 19 \(v\d+\) — (\d+)\/4000/m);
  const note = ((pack.split(/^### Notes — BUILD 19 \(v\d+\) — /m)[1] || '').match(/```\n([\s\S]*?)\n```/) || [])[1] || '';
  H.ok(note.length > 3000, 'the build 19 note was found (' + note.length + ' characters)');
  H.ok(head && Number(head[1]) === [...note].length, 'its heading says ' + (head && head[1]) + ', and it is ' + [...note].length);
  H.ok(Buffer.byteLength(note, 'utf8') <= 4000, 'under 4000 even counted in bytes (' + Buffer.byteLength(note, 'utf8') + ')');
  H.ok(!/strava/i.test(note), 'it no longer mentions Strava, which a reviewer is not shown');
  H.ok(/Grow → Track/.test(note) && /"Set my foundation first"/.test(note) && /Settings → Faith & meaning/.test(note), 'it names where Apple Health and the path are actually chosen');
  const shell = H.html.replace(/\\u2019|&rsquo;|&#8217;|’/g, "'").replace(/\\u2192|&rarr;|&#8594;/g, '→').replace(/&amp;/g, '&');
  const missing = n => [...n.matchAll(/"([^"]{4,60})"/g)].map(m => m[1].replace(/’/g, "'")).filter(l => shell.indexOf(l) < 0);
  H.eq(missing(note), [], 'every label the note puts in quotes is in the app');
  H.eq(['Your data & account', 'Faith & meaning', 'Report shared content', 'Grow'].filter(l => shell.indexOf(l) < 0), [], 'and so is every place it sends the reviewer');
  H.eq(missing(note + ' "Link Apple Health here"'), ['Link Apple Health here'], 'CALIBRATION: a quoted label the app does not have is reported');
  // The group a Settings row sits in is the title of the last group header above it.
  const groupOf = needle => { const i = H.html.indexOf(needle); if (i < 0) return null;
    const t = H.html.slice(H.html.lastIndexOf('<summary class="ios-row has-icon">', i), i).match(/class="ios-row-title"[^>]*>([^<]*)</);
    return t ? t[1].replace(/&amp;/g, '&') : null; };
  const accGroup = groupOf('id="settings-keep-row"');
  H.eq([accGroup, groupOf('onclick="deleteAccount()"')], ['Your data & account', 'Your data & account'], 'both account rows sit in the Settings group "Your data & account"');
  H.ok(note.indexOf('Settings → ' + accGroup + ' has "Make an account"') >= 0, 'and the note sends the reviewer to that group by its own name');
  // Reviewed: the coach switch sits in the same group, and the note named it "Settings -> Your data" four lines
  // further down. A group has one name, so the note uses it both times.
  const aiGroup = groupOf('id="ai-toggle-sub"');
  H.eq(aiGroup, 'Your data & account', 'the coach switch sits in that group too');
  const sendsTo = n => (n.match(/Settings (?:→|->) ([^"→]*?) (?:→|->) "Let the coach read my data"/) || [])[1];
  H.eq(sendsTo(note), aiGroup, 'and the note names that group in full when it says where the coach is switched off');
  H.ok(sendsTo(note.replace('Settings → Your data & account → "Let', 'Settings -> Your data -> "Let')) === 'Your data', 'CALIBRATION: the short name it used before is read and reported');

  // ── reviewer-4 ───────────────────────────────────────────────────────────────────────────────────────────
  H.section('the policy says things are kept on this device, and how to clear them on the web and on the phone');
  H.ok(/\(a\) On this device, in the app's own storage\./.test(pol), 'where it lives: on this device, not "your browser"');
  H.ok(!/browser's local storage|by clearing your browser/i.test(pol), 'nothing tells an iPhone person to clear a browser they never used');
  H.ok(/Reset all local data/.test(pol) && /Deleting the iPhone app, or clearing this site's data in your browser/.test(pol), 'how to clear it names the real Settings row, the phone and the web');
  H.ok(/onclick="resetAll\(\)"[\s\S]{0,600}?Reset all local data|Reset all local data[\s\S]{0,300}?resetAll\(\)/.test(H.html), 'and "Reset all local data" is a real button');
  H.ok(!/\(a\) On this device/.test(inAppPolicy(H.extractFn('showPrivacyPolicy').replace('(a) On this device', '(a) In your browser'))), 'CALIBRATION: the check reads the policy as drawn');

  // ── newperson-1 ──────────────────────────────────────────────────────────────────────────────────────────
  H.section('where what they write is kept is said truly for somebody with no account');
  const NOACC = 'It is backed up once you have an account, and lives only on this device until then.';
  const ACC = 'It is backed up to your account, so a lost phone can’t take it.';
  const wk = H.extractFn('whereItIsKept');
  const kept = (user, src) => new Function('currentUser', (src || wk) + '; return whereItIsKept();')(user);
  H.eq([kept(null), kept({ id: 'u1' })], [NOACC, ACC], 'no account: kept on this device until there is one; an account: backed up');
  H.ok(kept(null, wk.replace('currentUser ?', 'true ?')) === ACC, 'CALIBRATION: said to everybody, a guest is told it is already backed up');
  const journalEmpty = user => { const list = { innerHTML: '' };
    new Function('document', 'ls', 'ritualLog', 'svgIcon', 'currentUser', wk + '\n' + H.extractFn('renderJournal') + '; renderJournal();')(
      { getElementById: id => id === 'journal-list' ? list : null }, () => null, () => [], () => '', user);
    return text(list.innerHTML); };
  H.ok(journalEmpty(null).indexOf('Nobody else reads your journal. ' + NOACC) >= 0 && !/backed up to your account/.test(journalEmpty(null)), 'the empty journal tells a guest the truth');
  H.ok(journalEmpty({ id: 'u1' }).indexOf(ACC) >= 0, 'control: somebody signed in is told it is backed up');
  const fightKept = user => { const k = { textContent: '' };
    new Function('vices', 'loadV', 'document', 'iosRow', 'iosList', 'viceFrequencyRead', 'viceFightDays', 'viceCleanDays', 'viceMode', 'viceIsAbstinence', 'window', 'viceNeedsCheckIn', 'currentUser',
      wk + '\n' + H.extractFn('renderVices') + '; try{ renderVices(); }catch(_){ }')(
      [], () => {}, { getElementById: id => id === 'v-track-kept' ? k : { innerHTML: '', appendChild() {}, style: {} }, createElement: () => ({ style: {}, classList: { add() {} } }) },
      () => '', () => '', () => null, () => 0, () => 0, v => v.mode, () => true, {}, () => false, user);
    return k.textContent; };
  H.eq([fightKept(null), fightKept({ id: 'u1' })], [NOACC, ACC], 'the fight form’s "track my patterns" line follows the person too');
  H.eq((H.html.match(/<span id="v-track-kept">([^<]*)<\/span>/) || [])[1], NOACC, 'and before anything runs it says the no-account sentence, which is also true while an account is still answering');

  // ── traditions-2 ─────────────────────────────────────────────────────────────────────────────────────────
  H.section('the evening review and the prayers are called what the person’s own path calls them');
  const FACE = literal('_EXAMEN_FACE');
  const nounSrc = ['_examenNoun', '_examenCountNoun', '_examenPrayerListEnd', '_examenCountLabel', '_prayersAddedRow', '_keptWords', '_prayerNoun', 'faithPrayer', 'plural', '_keptSource', '_syncExamenNounLabels'].map(H.extractFn).join('\n');
  const words = t => new Function('faithTradition', '_EXAMEN_FACE', nounSrc + '; return { label: _examenCountLabel(), list: _examenPrayerListEnd(), row: _prayersAddedRow(4, 1), past: [plural(1, _examenCountNoun()), plural(3, _examenCountNoun()), plural(2, _prayerNoun())] };')(() => t, FACE);
  const WANT = {
    christianity: { label: 'Examens', list: ', examens and prayers', row: ['Prayers added', '4 (1 answered)'], past: ['1 examen', '3 examens', '2 prayers'] },
    islam: { label: 'Muhāsabas', list: ', muhāsabas and du’as', row: ['Du’as added', '4 (1 answered)'], past: ['1 muhāsaba', '3 muhāsabas', '2 du’as'] },
    hinduism: { label: 'Evening reflections', list: ', evening reflections and prayers', row: ['Prayers added', '4 (1 answered)'], past: ['1 evening reflection', '3 evening reflections', '2 prayers'] },
    buddhism: { label: 'Evening reflections', list: ' and reflections', row: ['Reflections added', '4 (1 settled)'], past: ['1 evening reflection', '3 evening reflections', '2 reflections'] },
    secular: { label: 'Evening reviews', list: ', evening reviews and reflections', row: ['Reflections added', '4 (1 settled)'], past: ['1 evening review', '3 evening reviews', '2 reflections'] },
  };
  for (const t of TRADS) H.eq(words(t), WANT[t], t + ': counted, listed and kept in its own words');
  const views = (t, edit) => { const pg = page();
    const env = { document: pg.document, faithTradition: () => t, _EXAMEN_FACE: FACE, closeOpenSheets: () => {}, svgIcon: () => '', curSym: () => '$', _moneyG: String, onDeviceNoteInto: () => {}, haptic: () => {}, wDelta: String, _escFew,
      ls: k => k === 'totry_syntheses' ? [{ date: '30 Nov', text: 'A good week.', stats: { examens: 3, prayers: 1 } }] : null,
      computeYearInReview: () => ({ examens: 5, prayers: 4, answered: 1, weightChange: null }), iosRow: o => '<i>' + o.title + ' = ' + o.value + '</i>' };
    let src = nounSrc + '\n' + ['showSynthesisHistory', 'showWeeklySynthesisModal', 'showYearInReview'].map(H.extractFn).join('\n');
    if (edit) src = edit(src);
    const ks = Object.keys(env);
    new Function(...ks, src + '; showSynthesisHistory(); showWeeklySynthesisModal({ date: "30 Nov", text: "x", stats: { examens: 3, prayers: 4, answeredPrayers: 1 } }); showYearInReview(2026);')(...ks.map(k => env[k]));
    return pg.drawn.map(text); };
  const [secHist, secWeek, secYear] = views('secular');
  H.ok(/3 evening reviews · 1 reflection/.test(secHist), 'Past Sundays, secular: "3 evening reviews · 1 reflection" — ' + (secHist.match(/A good week\.(.*?)$/) || [, ''])[1].trim());
  H.ok(/Evening reviews 3/.test(secWeek) && /Reflections added 4 \(1 settled\)/.test(secWeek), 'the Sunday sheet, secular: evening reviews and reflections');
  H.ok(/Evening reviews = 5/.test(secYear) && /Reflections added = 4 \(1 settled\)/.test(secYear), 'the year, secular: evening reviews and reflections');
  H.ok(![secHist, secWeek, secYear].some(s => /examen|ignatian|\bprayers?\b/i.test(s)), 'and nothing on those three says examen, Ignatian or prayer to somebody secular');
  const [budHist, , budYear] = views('buddhism');
  H.ok(/3 evening reflections · 1 reflection/.test(budHist) && /Reflections added = 4 \(1 settled\)/.test(budYear), 'Buddhist: evening reflections, and reflections kept');
  const [, chrWeek, chrYear] = views('christianity');
  H.ok(/Examens 3/.test(chrWeek) && /Prayers added 4 \(1 answered\)/.test(chrWeek) && /Examens = 5/.test(chrYear), 'control: a Christian still reads Examens and prayers answered');
  H.ok(/Ignatian Examens/.test(views('secular', s => s.replace('[_examenCountLabel(), stats.examens]', "['Ignatian Examens', stats.examens]"))[2]), 'CALIBRATION: the old year label is caught');
  const search = (t, q, edit) => { const box = { innerHTML: '' };
    let src = nounSrc + '\n' + H.extractFn('runUniversalSearch'); if (edit) src = edit(src);
    const store = { totry_journal: [{ text: 'a calm walk', date: '1 Dec' }], totry_sv: [{ verse: 'be calm and still', reference: 'Psalm 46:10' }], totry_examens: [{ gratitude: 'calm morning', date: '2 Dec' }],
      totry_prayers: [{ text: 'calm for mum', createdAt: Date.now(), status: 'answered' }], totry_wins: [{ text: 'stayed calm', date: '3 Dec' }] };
    new Function('document', 'ls', 'faithTradition', '_EXAMEN_FACE', 'setTimeout', 'journalCrisisOf', 'journalMeetCrisis', src + '; runUniversalSearch(' + JSON.stringify(q) + ');')(
      { getElementById: id => id === 'search-results' ? box : null }, k => store[k] || null, () => t, FACE, () => 0, () => null, () => {});
    return box.innerHTML; };
  const sources = h => (h.match(/search-hit-source">[^<]*/g) || []).map(s => s.slice(19));
  // Reviewed: the hit is labelled with the COUNT noun. The bare one made a Buddhist's evening reflection and a
  // reflection they had kept both read "Reflection", and the label is the only thing on a hit that tells them apart.
  const SRC_NOW = 'source: _examenCountNoun().charAt(0).toUpperCase() + _examenCountNoun().slice(1),';
  H.ok(H.extractFn('runUniversalSearch').indexOf(SRC_NOW) >= 0, 'the search hit is labelled from the count noun (so the calibrations below really edit it)');
  H.eq(sources(search('secular', 'calm')), ['Journal', 'Evening review', 'Verse', 'Win', 'Reflection · settled'], 'searching, secular: the review is named as theirs and still sorts beside the journal');
  H.eq(sources(search('buddhism', 'calm')), ['Journal', 'Evening reflection', 'Verse', 'Win', 'Reflection · settled'], 'searching, Buddhist: the evening reflection and a kept reflection read as two different things');
  H.eq(sources(search('islam', 'calm')), ['Journal', 'Muhāsaba', 'Verse', 'Win', 'Du’a · answered'], 'searching, Muslim: muhāsaba and du’a');
  H.eq(sources(search('christianity', 'calm')), ['Journal', 'Examen', 'Verse', 'Win', 'Prayer · answered'], 'control: the Christian order and names are as before');
  H.ok(text(search('secular', 'c')).indexOf('saved verses, evening reviews and reflections.') >= 0 && text(search('buddhism', 'c')).indexOf('saved verses and reflections.') >= 0, 'the search box says what it searches in their words');
  H.ok(sources(search('secular', 'calm', s => s.replace(SRC_NOW, "source: 'Examen',"))).indexOf('Examen') >= 0, 'CALIBRATION: the old fixed name is caught');
  H.eq(sources(search('buddhism', 'calm', s => s.replace(SRC_NOW, 'source: _examenNoun(),'))), ['Journal', 'Reflection', 'Verse', 'Win', 'Reflection · settled'], 'CALIBRATION: with the bare noun, a Buddhist reads two "Reflection" hits');
  H.eq(sources(search('secular', 'calm', s => s.replace('rank: 2,', ''))), ['Journal', 'Verse', 'Win', 'Evening review', 'Reflection · settled'], 'CALIBRATION: named by path without its rank, the review falls to the bottom');
  const sn = { textContent: '' };
  new Function('faithTradition', '_EXAMEN_FACE', 'document', nounSrc + '; _syncExamenNounLabels();')(() => 'buddhism', FACE, { getElementById: id => id === 'examen-noun-search' ? sn : null });
  H.eq(sn.textContent, ' and reflections', 'the Soul footnote is swapped too');
  H.eq((H.html.match(/saved verses<span id="examen-noun-search">([^<]*)<\/span>\./) || [])[1], WANT.christianity.list,
    'and its swapped span holds the whole end of that list, so a path’s words drop in without a stray comma or a second "prayers"');
  H.ok(!/examen|ignatian/i.test(literal('TOUR_STEPS').map(s => s.title + ' ' + s.caption).join(' ')), 'the guided tour shown to everybody does not name the Ignatian examen');
  H.ok(!/examens/i.test(pol) && !/examens/i.test(web), 'and neither policy lists "examens" among what everybody logs');

  // ── traditions-3 ─────────────────────────────────────────────────────────────────────────────────────────
  H.section('the Stoic and Buddhist lines are said by who said them, and labelled with where');
  const SEC = literal('VS_SECULAR'), BUD = literal('VS_BUDDHIST');
  H.eq([SEC.length, BUD.length], [24, 22], 'both banks keep their size');
  H.eq(SEC.filter(v => !/\d/.test(v.r)).map(v => v.r), ['Seneca'], 'every secular line names its book and chapter, except one that could not be traced either way');
  H.ok(SEC.every(v => /^(Marcus Aurelius, Meditations|Epictetus, (Discourses|Enchiridion)|Seneca)/.test(v.r)), 'and every one is from the three Stoics the secular readings come from');
  const GONE = ['You have power over your mind', 'It is not what happens to you', 'No one is free who is not master of himself', 'Wealth consists', 'He who is brave is free',
    'Luck is what happens', 'precious privilege', 'Embody it', 'While we wait for life, life passes'];
  const code = H.code(H.html);
  H.eq(GONE.filter(g => code.indexOf(g) >= 0), [], 'the misattributed lines are gone from everything the app shows');
  H.eq(GONE.filter(g => (code + ' You have power over your mind').indexOf(g) >= 0), ['You have power over your mind'], 'CALIBRATION: one put back is found');
  H.eq((BUD.find(v => /though wronged, bears no ill will/.test(v.t)) || {}).r, 'Dhammapada 399', 'the line about bearing wrongs is Dhammapada 399, not 400');
  const detect = H.load(['detectCrisis']).detectCrisis;
  H.eq(SEC.concat(BUD).filter(v => detect(v.t)).map(v => v.r), [], 'no line in either bank trips the crisis detector');
  H.eq(SEC.concat(BUD).filter(v => /['"]/.test(v.t)).map(v => v.r), [], 'and they use curly quotes, not straight ones');
  const themesOf = new Function(H.extractFn('verseThemes') + '; return verseThemes;')();
  const covered = new Set(); SEC.forEach(v => themesOf(v).forEach(k => covered.add(k)));
  H.eq(['strength', 'perseverance', 'rest'].filter(k => !covered.has(k)), [], 'every theme the secular bank answered before, it still answers');
};
