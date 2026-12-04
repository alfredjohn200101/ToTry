// What the fresh read of C1 and F2 found: a crisis card that left its own sheet, a card drawn behind setup, and
// new kinds of fight answered as if they were a drink. The real functions run; each check also runs over a copy
// with its defect put back.
module.exports = H => {
  const swap = (src, from, to) => { const out = src.split(from).join(to); if (out === src) throw new Error('the injection changed nothing: ' + from); return out; };
  const objAt = name => { const i = H.html.indexOf('\nconst ' + name + ' = {'); let d = 0, j = H.html.indexOf('{', i);
    const s = j; for (; j < H.html.length; j++) { if (H.html[j] === '{') d++; else if (H.html[j] === '}' && --d === 0) break; } return H.html.slice(s, j + 1); };

  H.section('a crisis card stays in the sheet it was put in, even while that sheet is still sliding up');
  // A phone 956 tall. The sheet starts a full height below where it lands, and an endless pulse cannot be finished.
  const slide = (src, opts) => {
    const added = [];
    let off = opts.sliding ? 700 : 0;
    const node = (parent, anims) => ({ parentElement: parent, getAnimations: () => anims || [] });
    const bg = node(null), modal = node(bg, opts.sliding
      ? [{ finish() { throw new Error('infinite'); } }, { finish() { off = 0; } }] : []);
    const card = node(node(modal)); card.parent = 'sheet';
    card.getBoundingClientRect = () => { const top = opts.lands + off; return { top, bottom: top + 500, left: 0, right: 440, width: 440, height: 500 }; };
    card.scrollIntoView = card.focus = () => {};
    const mk = () => ({ style: {}, setAttribute() {}, appendChild(x) { if (x === card) card.parent = 'overlay'; } });
    new Function('window', 'document', 'msg', src + '; _crisisMustBeSeen(msg);')(
      { innerHeight: 956, innerWidth: 440 }, { createElement: mk, body: { appendChild: x => added.push(x) } }, card);
    return card.parent + '/' + added.length;
  };
  const must = H.extractFn('_crisisMustBeSeen');
  H.eq(slide(must, { sliding: true, lands: 300 }), 'sheet/0', 'mid-slide: the card is left where it is, and no second screen is opened over it');
  H.eq(slide(must, { sliding: false, lands: 300 }), 'sheet/0', 'already settled: nothing moves');
  H.eq(slide(must, { sliding: false, lands: 1200 }), 'overlay/1', 'a card that really is off the screen is still lifted to where it can be seen');
  H.eq(slide(must, { sliding: true, lands: 1200 }), 'overlay/1', 'and so is one whose sheet lands off the screen');
  H.eq(slide(swap(must, 'a.finish()', 'a.id'), { sliding: true, lands: 300 }), 'overlay/1', 'CALIBRATION: without settling the slide, the card is thrown out of its sheet');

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
  H.ok(!meet(swap(jm, "zIndex = '1000'", "zIndex = '100000'")), 'CALIBRATION: any higher and it would show through a locked app');

  // Setup's own twelve, stored by setup's own function.
  const i = H.html.indexOf('id="vchip-wrap"'), wrap = H.html.slice(i, H.html.indexOf('id="ob-custom"', i));
  const chips = [...wrap.matchAll(/toggleChip\(this,'([^']+)'\)/g)].map(m => m[1]);
  const L = H.load(['classifyVice', 'viceMode'], {});
  const store = {};
  new Function('document', 'ls', 'journalCrisisOf', 'classifyVice', 'obVices', 'partnerAnswered', 'hasPartner', H.extractFn('obPersistVices') + '; obPersistVices();')(
    { getElementById: () => null }, (k, v) => { if (v === undefined) return store[k] || null; store[k] = v; }, () => null, L.classifyVice, chips.slice(), false, false);
  const fights = store.totry_v || [];
  H.ok(chips.length === 12 && fights.length === 12, 'all twelve of setup’s fights were stored and read back (' + fights.length + ')');

  H.section('in the hard moment, only a drink or a smoke is told to pace its drink');
  const PB = new Function('return (' + objAt('VICE_PLAYBOOK') + ')')();
  const play = src => new Function('VICE_PLAYBOOK', 'viceMode', 'classifyVice', src + '; return getVicePlaybook;')(PB, L.viceMode, L.classifyVice);
  const now = play(H.extractFn('getVicePlaybook'));
  const PACED = /drink\/smoke|between sips|driving|next round|drunk with wine/i;
  const words = p => [p.science, p.firstMove, p.verse].concat(p.actions, p.questions).join(' ');
  const SIP = { Weed: 1, Vaping: 1, Alcohol: 1 };
  const wrong = get => fights.filter(v => !SIP[v.n] && PACED.test(words(get(v)))).map(v => v.n);
  H.ok(PACED.test(words(PB.moderate)), 'the pacing words are the ones that playbook really uses');
  H.eq(wrong(now), [], 'nobody who ticked the phone, food, loneliness or anger is told to put their drink down');
  H.ok(now(fights.find(v => v.n === 'Doomscrolling')) === PB.scrolling && now(fights.find(v => v.n === 'Food binging')) === PB.food && now(fights.find(v => v.n === 'Loneliness')) === PB.general,
    'the phone and food get their own moves, and loneliness gets the ones that fit anybody');
  H.ok(['Alcohol', 'Beer', 'Weed', 'Vaping', 'Smoking', 'Whisky', 'Gin', 'rum and coke', 'a joint', 'Shisha'].every(n => ['moderate', 'watch'].every(mode => now({ n, mode, type: L.classifyVice(n) }) === PB.moderate)),
    'somebody limiting a drink or a smoke still gets the pacing moves');
  H.ok(['Imagining the worst', 'Screenshots', 'Grumpiness', 'Potato chips', 'Pornography', 'Xanax'].every(n => now({ n, mode: 'watch', type: L.classifyVice(n) }) !== PB.moderate), 'and those short words are not found inside other words');
  H.ok(now({ n: 'Alcohol', mode: 'quit', type: 'alcohol' }) === PB.alcohol && now({}) === PB.general && now(undefined) === PB.general, 'quitting is unchanged, and no fight at all is still answered');
  const old = play('function getVicePlaybook(v){ if(v && (viceMode(v) === "moderate" || viceMode(v) === "watch")) return VICE_PLAYBOOK.moderate; return VICE_PLAYBOOK[v.type] || VICE_PLAYBOOK.general; }');
  H.ok(wrong(old).length === 7, 'CALIBRATION: the old rule gives all seven new kinds the drinking moves (' + wrong(old).length + ')');

  H.section('logging honestly asks about money only where money could be part of it');
  const asks = (srcs, v) => { let html = '';
    new Function('vices', 'loadV', 'document', '_todayLocalISO', 'curSym', 'classifyVice', '_escFew', 'ls', srcs + '; openLogUse(0);')(
      [v], () => {}, { createElement: () => ({ style: {}, set innerHTML(h) { html = h; } }), body: { appendChild() {} } }, () => '2026-12-05', () => '$', L.classifyVice, x => x, () => null);
    if (!/id="lu-date"/.test(html) || !/id="lu-qty"/.test(html) || !/saveViceUse\(0\)/.test(html)) return 'BROKEN SHEET';
    return /id="lu-cost"/.test(html) && /id="lu-credit"/.test(html); };
  const log = ['openLogUse', 'viceCostsMoney', '_viceStakeKind', 'viceMode'].map(n => H.extractFn(n)).join('\n');
  const list = (srcs, want) => fights.filter(v => asks(srcs, v) === want).map(v => v.n).sort();
  H.eq(list(log, true), ['Alcohol', 'Gambling', 'Overspending', 'Vaping', 'Weed'], 'asked for the five where money goes');
  H.eq(list(log, false), ['Anger', 'Doomscrolling', 'Food binging', 'Laziness', 'Loneliness', 'Lust / porn', 'Overthinking'], 'and never for the seven where it does not');
  H.ok(['cocaine', 'takeaways', 'scratchies', 'Vodka', 'bingo', 'loot boxes', 'binge shopping'].every(n => asks(log, { n, mode: 'quit', type: L.classifyVice(n) }) === true), 'something they named themselves is still asked, so a real debt is not lost');
  H.ok(asks(log, { n: 'Anger', mode: 'watch', lastPurchase: '2026-12-01' }) === true, 'and a fight that has already logged a cost keeps its boxes');
  const saved = {}, gone = { 'lu-date': { value: '2026-12-05' }, 'lu-qty': { value: '2' } }, lonely = { n: 'Loneliness', mode: 'watch' };
  new Function('vices', 'loadV', 'saveV', 'document', 'ls', 'viceIsAbstinence', 'viceMode', 'closeOpenSheets', '_todayLocalISO', H.extractFn('saveViceUse') + '; saveViceUse(0);')(
    [lonely], () => {}, () => {}, { getElementById: id => gone[id] || null }, (k, v) => { if (v === undefined) return saved[k]; saved[k] = v; }, () => false, L.viceMode, () => {}, () => '2026-12-05');
  const row = (saved.totry_vice_uses || [])[0] || {};
  H.ok(row.v === 'Loneliness' && row.qty === 2 && row.cost === undefined && lonely.owed === undefined, 'and with no money boxes on the sheet, the log is still kept');
  H.ok(asks(swap(log, '(viceCostsMoney(v)\n', '(true\n'), { n: 'Loneliness', mode: 'watch' }) === true, 'CALIBRATION: asked of everybody, loneliness is asked what it cost');

  H.section('"When an urge hits, tap it" is only said under a card that has the button');
  const rv = H.extractFn('renderVices');
  const hint = (src, vices, open) => {
    const els = {}, el = () => ({ style: {}, dataset: {}, classList: { add() {} }, appendChild() {}, innerHTML: '', get firstElementChild() { return el(); } });
    const known = { vices, window: { __fightOpen: open, __viceTickerRunning: true }, viceMode: L.viceMode, viceIsAbstinence: v => L.viceMode(v) === 'quit', viceNeedsCheckIn: () => false,
      leadFightIdx: new Function('vices', 'viceNeedsCheckIn', H.extractFn('leadFightIdx') + '; return leadFightIdx;')(vices, () => false),
      viceCleanDays: () => 0, viceFightDays: () => 1, viceFrequencyRead: () => null, ls: () => null,
      document: { getElementById: id => els[id] || (els[id] = el()), createElement: el, querySelectorAll: () => [], querySelector: () => null } };
    const scope = new Proxy(known, { has: (t, k) => typeof k === 'string' && k !== 'renderVices', get: (t, k) => k === Symbol.unscopables ? undefined : k in t ? t[k] : k in globalThis ? globalThis[k] : () => '' });
    try { new Function('S', 'with(S){' + src + '; renderVices();}')(scope); } catch (e) { return 'THREW ' + e.message; }
    return els['fight-tap-hint'] ? els['fight-tap-hint'].style.display : 'never reached';
  };
  const W = { n: 'Loneliness', mode: 'watch' }, Q = { n: 'Weed', mode: 'quit' }, M = { n: 'Doomscrolling', mode: 'moderate' };
  H.eq([hint(rv, [W]), hint(rv, [Q]), hint(rv, [M]), hint(rv, [W, Q], 0), hint(rv, [W, Q], 1), hint(rv, [])], ['none', '', '', 'none', '', 'none'],
    'not under a fight that is only watched, even with another fight in the list; still under one with a way through');
  H.eq(hint(swap(rv, "&& viceMode(vices[_openIdx])!=='watch'", ''), [W]), '', 'CALIBRATION: without that, it points a lonely person at a button that is not there');
};
