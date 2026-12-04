// The SOS, a slip and a win: a real person is always one tap away, the truth is met the same kind way whichever button
// told it, and both endings hand the person back to their life. The real functions run here against a stand-in page.
module.exports = H => {
  const S = require('./lane-c-sheet.js')(H);
  const DRAW = ['iosRow', 'iosList', 'svgIcon', '_escFew', 'plural', '_todayLocalISO', 'viceMode', 'viceIsAbstinence', 'viceCleanDays', 'viceStreakAnchor', '_calDaysSince'];
  const SLIP = ['logLoss', 'logHonestLoss', 'saveViceUse', 'openLogUse', 'viceCostsMoney', '_viceStakeKind', 'classifyVice', 'saveQuickLog', '_graceAfterRelapse', '_graceGo',
    'logHonestlyBeforeIntervention', 'promptLossDate'].concat(DRAW);
  const ago = d => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString(); };
  const quit = o => Object.assign({ n: 'Porn', mode: 'quit', startDate: ago(12), cleanDaysTotal: 44 }, o || {});
  const stage = (v, o, edit, names) => {
    o = o || {};
    const store = Object.assign({ totry_name: 'Sam' }, o.store || {});
    const page = { undo: null, sosOpen: true, closed: 0 };
    const s = S.stage(names || SLIP, Object.assign({
      vices: [v], curVice: 0, _qlOutcome: o.ql === undefined ? null : o.ql, els: o.els || {},
      ls: (k, x) => { if (x === undefined) return store[k]; store[k] = x; },
      closeSos: () => { page.sosOpen = false; }, closeOpenSheets: () => { page.closed++; }, showUndo: (m, f) => { page.undo = { m, f }; },
      renderDayCounter() {}, renderHomeQuickWins() {}, autoTickHabits() {}, renderHomeHabits() {}, renderUrgeInsights() {}, renderWinsLog() {}, renderViceSavingsTotal() {}, renderFinance() {},
      _recordFightMoment() {}, crisisInAny: () => null, tombstoneRemoved() {}, postUrgeReflection: () => s.calls.push(['form']), checkMilestones() {},
      _faithLine: f => (o.faith === undefined ? f : o.faith) }, o.globals || {}), edit);
    return Object.assign(s, { store, v, page });
  };
  const lu = (date, qty) => ({ 'lu-date': { value: date }, 'lu-qty': { value: String(qty || 1) } });
  const day = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

  // ── the SOS screen itself ──
  const shell = H.html.slice(H.html.indexOf('<div class="sos-overlay" id="sos-overlay"'), H.html.indexOf('<!-- REST TIMER -->'));
  const phase = n => { const a = shell.indexOf('id="sos-p' + n + '"'), b = shell.indexOf('id="sos-p' + (n + 1) + '"'); return shell.slice(a, b < 0 ? undefined : b); };
  const person = h => S.read(h).buttons.filter(b => b.text === 'Help me reach a real person' && b.act === "closeSos();bridgeToRealHelp('heavy')");
  H.section('the SOS always offers a real person (v678)');
  H.ok(shell.length > 4000, 'the SOS markup was found (' + shell.length + ' characters)');
  [3, 4].forEach(n => H.ok(person(phase(n)).length === 1, 'step ' + n + ' has "Help me reach a real person", and it opens the help sheet with this screen out of the way'));
  const box = phase(3).slice(phase(3).indexOf('id="sos-p3-btns"')), inner = box.slice(0, box.indexOf('</div>'));
  H.ok(/logLoss\(\)/.test(inner) && person(inner).length === 0, 'and on step 3 it is outside the box that is rewritten for each kind of goal');
  H.ok(H.extractFn('goSosP3').indexOf("getElementById('sos-p3-btns')") > 0, 'CALIBRATION: that box is the one goSosP3 rewrites');
  H.ok(!/<button[^>]*opacity/.test(shell), 'no SOS button is faded: a pale button reads as one that does not work');
  H.ok(/<button[^>]*opacity/.test(shell.replace('class="btn quiet" style="margin-top:10px"', 'class="btn quiet" style="margin-top:10px;opacity:0.6"')), 'CALIBRATION: a faded one is caught');
  const words = shell.replace(/<!--[\s\S]*?-->/g, '') + ['goSosP3', 'startQuickLog', 'renderVices'].map(f => H.extractFn(f).replace(/(?<!:)\/\/[^\n]*/g, '')).join('\n');
  H.ok(!/I gave in|I failed|I used\b|I.ve used|I\\u2019ve used/.test(words), 'nobody is asked to say they failed, gave in or used');
  ['It already happened. Tell me the truth.', 'It happened — log it honestly', 'No — it happened'].forEach(t => H.ok(words.replace(/&#8212;/g, '—').indexOf(t) > 0, '"' + t + '" is what it says'));

  // ── a slip ──
  const graceOf = s => s.drawn.filter(d => /is not the end of anything/.test(d.text));
  const judge = (d, say) => {
    const f = d.buttons.filter(b => b.filled);
    say(f.length === 1 && f[0].act === '_graceGo()', 'one filled button, and it leads out');
    say(/Still yours 5\d clean days\. Nothing takes them back\./.test(d.text), 'it says the days that are still theirs');
    say(d.buttons.some(b => b.row && b.text === 'Reach a real person' && /bridgeToRealHelp\('heavy'\)/.test(b.act)), 'a real person is a row');
    say(d.buttons.some(b => b.row && /openCompanionForUrge\(\)/.test(b.act)) && d.buttons.some(b => b.row && /go\('coach'\)/.test(b.act)), 'so are sitting with it and the coach');
    say(!/relapse|failed|streak|back to zero|lost\b/i.test(d.text), 'no word of it shames');
  };
  const DOORS = {
    'the SOS button': s => s.fns.logLoss(),
    'the first SOS screen': s => s.fns.logHonestlyBeforeIntervention(),
    'the fight card': s => s.fns.saveViceUse(0),
    'the quick log': s => s.fns.saveQuickLog(),
  };
  const run = (name, v, o, edit) => { const s = stage(v || quit(), Object.assign({ els: lu(day(0)), ql: false }, o || {}), edit); DOORS[name](s); return s; };
  H.section('every slip in a quit fight ends on the same kind sheet, then the Release (v678)');
  Object.keys(DOORS).forEach(k => {
    const s = run(k), g = graceOf(s);
    H.ok(g.length === 1 && s.drawn.length === 1, k + ': one sheet opens, and it is the grace sheet');
    if (g[0]) judge(g[0], (ok, m) => H.ok(ok, k + ': ' + m));
    H.ok(!s.calls.some(c => c[0] === 'toast'), k + ': and no pop-up talks over it');
    H.eq(S.read('') && s.fns.viceCleanDays(s.v), 0, k + ': the count is honest, today is day 0');
    H.ok(s.v.relapseHistory.length === 1 && s.v.cleanDaysTotal === 56, k + ': and the 12 days they had are banked, once');
  });
  const r = stage(quit()); r.fns._graceGo();
  H.ok(r.calls.length === 1 && r.calls[0][0] === 'release' && /told the truth/.test(r.calls[0][1].did), '"Thank you. I’m back." goes to the Release');
  const first = run('the first SOS screen'); H.ok(!first.page.sosOpen, 'the SOS screen is closed before the sheet opens, so it is not hidden behind it');
  const u = run('the SOS button');
  H.ok(u.page.undo && /honesty/.test(u.page.undo.m), 'a thumb that slipped still gets Undo');
  const c0 = u.page.closed; u.page.undo.f(); H.ok(u.page.closed > c0 && u.v.cleanDaysTotal === 44 && !u.v.relapseHistory.length, 'and taking it back closes the sheet and puts everything back');
  H.ok(/body\.sheet-open \.undo-snack/.test(H.html), 'and Undo sits at the top while the sheet is open, not on its buttons');

  H.section('the sheet fits who they are');
  const nil = graceOf(run('the fight card', quit(), { faith: '' }))[0];
  H.ok(nil && !/“/.test(nil.text) && !/righteous/i.test(nil.text), 'somebody with no path, or light faith, gets no verse');
  H.ok(/righteous falls seven times/.test(graceOf(run('the fight card'))[0].text), 'and the line is asked for through _faithLine, which picks their own tradition');
  H.ok(!/<img/.test(graceOf(run('the fight card', quit(), { store: { totry_name: '<img src=x>' } }))[0].html), 'a name is a name, never markup');
  const one = graceOf(run('the fight card', quit({ startDate: new Date(Date.now() - 60000).toISOString(), cleanDaysTotal: 0 })))[0];
  H.ok(one && !/Still yours/.test(one.text), 'somebody on their first day is not told that 0 days are still theirs');

  H.section('the morning after, and a week later: if the count restarts, they are met');
  // "Last night" is the commonest slip there is, and the card stores a day that is not today at noon.
  [[1, 'logged the next morning with yesterday’s date'], [5, 'owned up to five days later']].forEach(([n, why]) => {
    const s = run('the fight card', quit({ startDate: ago(30) }), { els: lu(day(n)) }), g = graceOf(s);
    H.ok(g.length === 1 && !s.calls.some(c => c[0] === 'toast') && s.fns.viceCleanDays(s.v) === n, why + ': the same kind sheet, and the count is ' + s.fns.viceCleanDays(s.v) + ', from the real day');
    const b = stage(quit({ startDate: ago(30) })); b.fns.logLoss(ago(n));
    H.ok(graceOf(b).length === 1 && b.page.undo, 'the same from "It happened earlier" (' + n + '), with Undo');
  });

  H.section('filling in an old day, a limit and a watch goal keep the plain line');
  const old = run('the fight card', quit({ startDate: ago(3) }), { els: lu(day(20)) });
  H.ok(!old.drawn.length && old.fns.viceCleanDays(old.v) === 3 && old.calls.some(c => c[0] === 'toast' && /honest/.test(c[2])), 'a day from before this count began changes nothing, so it gets a thank you and no sheet');
  ['moderate', 'watch'].forEach(mode => {
    const start = ago(12), mk = () => ({ n: 'Scrolling', mode, startDate: start, modLimit: 2 });
    ['the SOS button', 'the first SOS screen'].forEach(k => {
      const s = run(k, mk());
      H.ok(s.drawn.length === 1 && /Log it honestly/.test(s.drawn[0].text) && s.v.startDate === start && !s.v.relapseCount && !s.page.sosOpen, mode + ', ' + k + ': opens the plain log and resets nothing');
    });
    const q = run('the quick log', mk());
    H.ok(!q.drawn.length && q.v.startDate === start && !q.v.relapseCount && q.store.totry_vice_uses.length === 1 && q.calls.some(c => c[0] === 'toast'), mode + ', the quick log: it is counted, and nothing is reset');
  });
  const early = run('the fight card');
  H.ok(new Date(early.store.totry_vice_uses[0].ts).getTime() <= Date.now() + 1000 && new Date(early.v.startDate).getTime() <= Date.now() + 1000, 'a slip logged in the morning is not stamped at noon, hours in the future');

  // ── a win ──
  H.section('a win ends in the Release, never in a form or a verse card (v678)');
  const WIN = ['logWin'].concat(DRAW), wins = [0, 1].map(() => ({ vice: 'Porn', won: true, ts: ago(1) }));
  const won = edit => { const s = stage(quit({ trackPatterns: true }), { store: { totry_fight_log: wins.slice() } }, edit, WIN); s.fns.logWin(); return s; };
  const w = won();
  H.ok(w.calls.filter(c => c[0] === 'release').length === 1 && /passed/.test(w.calls.find(c => c[0] === 'release')[1].did), '"I beat it" goes to the Release');
  H.ok(!w.drawn.length && !w.calls.some(c => c[0] === 'verse' || c[0] === 'form' || c[0] === 'toast'), 'with their third win and patterns on: no form, no verse, nothing on top');
  H.eq([w.v.w, w.v.total, w.store.totry_fight_log.length, w.store.totry_wins.length], [1, 1, 3, 1], 'and the win itself is recorded as before');
  // Holding to a limit, from the SOS and from the fight card. The page is open or shut when it is asked, not when it is told.
  const within = (open, edit) => { let s; const els = { 'sos-overlay': { classList: { contains: c => c === 'open' && s.page.sosOpen } } };
    s = stage({ n: 'Scrolling', mode: 'moderate', modLimit: 2 }, { els }, edit, ['logModerateWithin'].concat(DRAW)); s.page.sosOpen = open; s.fns.logModerateWithin(); return s; };
  const judgeWithin = (s, say) => { const c = s.calls.filter(x => x[0] === 'release' || x[0] === 'toast');
    say(c.length === 1 && c[0][0] === 'release' && c[0][1].did === 'You stayed inside the line you set.', '"I stayed within my limit" on the SOS ends in the Release, with no pop-up'); };
  H.ok(/logModerateWithin\(\)">I stayed within my limit/.test(H.extractFn('goSosP3')), 'that is the button a limit goal gets on step 3');
  const held = within(true); judgeWithin(held, H.ok);
  H.ok(!held.page.sosOpen && held.v.modWithin === 1 && held.v.modLog.length === 1 && held.v.modLog[0].within === true, 'the SOS is closed and the day is counted once, as before');
  const card = within(false).calls.filter(x => x[0] === 'release' || x[0] === 'toast');
  H.ok(card.length === 1 && card[0][0] === 'toast', 'and the fight card’s own button, which only notes a day, keeps its line');
  const G = ['_gambleWin', '_confirmRedirect', '_riskGreetSteady'].concat(DRAW);
  const gs = f => { const s = stage(quit({ n: 'Pokies' }), { store: { totry_finance_goals: [] }, globals: { loadF() {}, debts: [], _sortDebtsByStrategy: d => d, _priorityGoal: () => null } }, null, G); f(s.fns); return s.calls.filter(c => c[0] === 'release' || c[0] === 'toast'); };
  [['the gambling win', f => f._gambleWin(0, 80), /\$80 still yours/], ['the cash moved to a debt', f => f._confirmRedirect(0, 80, 'debt'), /\$80 moved.*freedom date/], ['"I’m steady tonight"', f => f._riskGreetSteady(0), /hard hour/]].forEach(x => {
    const c = gs(x[1]); H.ok(c.length === 1 && c[0][0] === 'release' && x[2].test(c[0][1].did), x[0] + ' ends in the Release, and only there');
  });

  // ── the log, Manage and the add row ──
  H.section('money is asked about only where money is part of the fight (v678)');
  const ask = (v, store) => { const s = stage(v, { store }); s.fns.openLogUse(0); return s.drawn[0]; };
  ['Late-night scrolling', 'Porn', 'Anger', 'Loneliness', 'Overeating'].forEach(n => { const d = ask({ n }); H.ok(d && !/buy|cost|credit/i.test(d.text) && /id="lu-date"/.test(d.html), n + ': when, and how many times. Nothing about buying'); });
  const PAID = ['Weed', 'Vaping', 'Gambling', 'Oxycodone', 'Online shopping', 'Alcohol', 'Marijuana', 'Pot', 'THC', 'Edibles', 'Meth', 'Ice', 'Ketamine', 'MDMA', 'Coke', 'Crack', 'Zyn', 'Scratchies', 'Uber Eats', 'Steroids', 'Adderall', 'OnlyFans'];
  PAID.forEach(n => H.ok(/Did you buy\?/.test(ask({ n }).text), n + ': still asked'));
  H.ok(/Did you buy\?/.test(ask({ n: 'Anger', costAmount: 20 }).text), 'and so is any fight they gave a price to themselves');
  H.ok(!/color-scheme/.test(['openLogUse', 'promptLossDate', 'addMassLossRow', 'editViceCost'].map(H.extractFn).join('')), 'the date boxes follow light and dark');

  H.section('Manage is the standard list (v678)');
  const MAN = ['openViceManage', 'viceModeLabel', 'viceCostsMoney', 'viceMayCostMoney', '_viceStakeKind', 'classifyVice'].concat(DRAW);
  const man = (v, store, edit) => { const s = stage(v, { store, globals: { viceMoneySaved: () => 120 } }, edit, MAN); s.fns.openViceManage(0); return s.drawn[0]; };
  const m1 = man(quit({ n: 'Weed', costAmount: 30, trackPatterns: true }), { totry_fight_log: [{ vice: 'Weed', won: true }] });
  const acts = m1.buttons.map(b => b.act);
  ['openVicePlan(0)', 'changeViceMode(0)', 'toggleVicePatterns(0)', 'postUrgeReflection(vices[0].n)', 'editViceCost(0)', 'editViceStart(0)', 'restartVice(0)', 'promptLossDate()', 'promptMassAddLosses()', 'resetViceCompletely(0)', 'removeVice(0)']
    .forEach((a, i) => H.ok(acts[i] && acts[i].endsWith(a), 'row ' + (i + 1) + ' is ' + a));
  H.ok(m1.buttons.slice(0, -1).every(b => b.row) && m1.buttons[m1.buttons.length - 1].quiet, 'every one is a standard row, and Done is the quiet line at the end');
  H.ok((m1.html.match(/ios-row destructive/g) || []).length === 2 && /destructive/.test(m1.html.split('resetViceCompletely')[0].slice(-200)), 'only the last two are red: clear, and remove');
  H.ok(!/money it costs/i.test(man(quit({ n: 'Lust' })).text) && !/What helped/.test(man(quit({ n: 'Lust' })).text), 'lust is not asked what it costs, and nobody without a win is asked what helped');
  // A name no list has heard of still has somewhere to put what it costs; once it has a price, the log asks too.
  const cost = (n, edit) => man(quit({ n }), {}, edit).buttons.some(b => /editViceCost/.test(b.act));
  PAID.concat('Crystal', 'Vodka', 'Video games', 'Sneakers').forEach(n => H.ok(cost(n), n + ': Manage has a place to say what it costs'));
  ['Lust / PMO', 'Late-night scrolling', 'TikTok', 'Anger', 'Loneliness', 'Overthinking', 'Laziness', 'Social media', 'Nail biting'].forEach(n => H.ok(!cost(n), n + ': nobody pays for it, so it is not asked'));
  const lg = man({ n: 'Them', kind: 'letgo' }).buttons.map(b => b.act).join(' ');
  H.ok(/removeVice/.test(lg) && !/editViceCost|restartVice|promptLossDate|promptMassAddLosses|resetVice/.test(lg), 'letting go has no slips to confess');

  H.section('the "Add another" row keeps its icon and its shape (v678)');
  const label = { textContent: 'Add another to the fight' }, tog = { style: {}, lastElementChild: label, set textContent(x) { this.wiped = x; } }, body = { style: { display: 'none' } };
  const add = S.stage(['toggleAddVice'], { els: { 'add-vice-body': body, 'add-vice-toggle': tog } });
  add.fns.toggleAddVice(); H.ok(body.style.display === 'block' && label.textContent === 'Close' && tog.wiped === undefined, 'open: the form shows, the label says Close, the icon is untouched');
  add.fns.toggleAddVice(); H.ok(body.style.display === 'none' && label.textContent === 'Add another to the fight' && tog.wiped === undefined, 'closed again: as it was');
  H.ok(/avTog\.style\.display\s*=\s*has \? 'flex'/.test(H.extractFn('renderVices')), 'and the row is drawn as a row, icon beside words');

  // Fault injection: each old ending, put back, has to fail.
  H.section('CALIBRATION: the old endings are caught');
  const cor = (k, edit, why, bad) => H.ok(bad(run(k, null, null, edit)), 'CALIBRATION: ' + why);
  cor('the fight card', s => s.replace('if(restarted){ _graceAfterRelapse(v.n); return; }', ''), 'the card ending in a pop-up is caught', s => !graceOf(s).length && s.calls.some(c => c[0] === 'toast'));
  H.ok(!graceOf(run('the fight card', quit({ startDate: ago(30) }), { els: lu(day(1)) }, s => s.replace('restarted=_movesAnchor;', 'restarted=_movesAnchor && dayKeyOf(ts)===dayKeyOf();'))).length, 'CALIBRATION: kindness for today only is caught, the morning after gets a pop-up again');
  cor('the first SOS screen', s => s.replace("  _graceAfterRelapse(v.n);\n}", '}'), 'the SOS ending in silence is caught', s => !graceOf(s).length);
  cor('the SOS button', s => s.replace("row('users','green','Reach a real person'", "row('users','green','Later'"), 'a sheet with no real person is caught', s => { let n = 0; judge(graceOf(s)[0], ok => { if (!ok) n++; }); return n === 1; });
  const lost = won(s => s.replace(/theRelease\(\{did:'You stayed[^\n]*/, "showVerseToast('win','Word for your win');"));
  H.ok(!lost.calls.some(c => c[0] === 'release') && lost.calls.some(c => c[0] === 'verse'), 'CALIBRATION: a win that ends in the verse card is caught');
  let red = 0; judgeWithin(within(true, s => s.replace(/( {2}const fromSos=[^\n]*\n)( {2}closeSos\(\);\n)/, '$2$1')), ok => { if (!ok) red++; });
  H.ok(red === 1, 'CALIBRATION: asking whether the SOS is open after closing it is caught, the win is a pop-up again');
  const meth = stage({ n: 'Marijuana' }, {}, s => s.replace('|marijuana|', '|')); meth.fns.openLogUse(0);
  H.ok(!/Did you buy\?/.test(meth.drawn[0].text), 'CALIBRATION: Marijuana missing from the list is caught');
  H.ok(!cost('Video games', s => s.replace('if(viceMayCostMoney(v)) about', 'if(viceCostsMoney(v)) about')), 'CALIBRATION: a name we do not know left with nowhere to enter a cost is caught');
  const noGuard = (() => { const s = stage({ n: 'Scrolling', mode: 'watch', startDate: ago(12) }, {}, x => x.replace(/ {2}if\(curVice>=0 && vices\[curVice\] && !viceIsAbstinence[^\n]*/, '')); s.fns.logLoss(); return s; })();
  H.ok(noGuard.v.relapseCount === 1, 'CALIBRATION: a watch goal being reset is caught');
};
