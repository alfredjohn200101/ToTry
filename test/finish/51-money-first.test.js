// Money helps with rent, bills and food before it talks about anything extra. The real functions run here: the payday sum
// in every shape a pay can take, the first spend, the folds, and who is ever shown a poker ledger.
module.exports = H => {
  const TODAY = new Date(2026, 11, 4);
  const P = H.load(['paydayPlan', '_nextPayday', '_dueLocalMidnight', '_sortDebtsByStrategy', '_debtBalance'], {});
  const plan = o => P.paydayPlan(Object.assign({ today: TODAY, every: 'fortnight', living: 900, bills: [], subsMonthly: 0, debts: [], strategy: 'snowball' }, o));
  const kinds = p => p.steps.map(s => s.kind).join(' ');
  const of = (p, k) => p.steps.filter(s => s.kind === k);
  const day = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const REGO = { id: 1, name: 'Car rego', amount: 892, due: '2026-12-09', paid: false };
  const VISA = { n: 'Visa', t: 1450, p: 900, due: '', interest: 19.9 }, CAR = { n: 'Car loan', t: 8200, p: 2400, due: '', interest: 9.5 };
  const GOAL = { id: 5, name: 'Emergency fund', target: 5000, current: 1850 };

  H.section('a pay that does not reach is said plainly, and nothing extra is asked of it');
  const short = plan({ amount: 1200, bills: [REGO], debts: [VISA, CAR], goal: GOAL, giving: { mode: 'percent', percent: 10 } });
  H.eq([short.state, short.gap, kinds(short)], ['short', 59200, 'bill living'], 'bills and living over the pay: short by the real gap, with no giving, debt or savings line');
  const even = plan({ amount: 1792, bills: [REGO], debts: [VISA], goal: GOAL });
  H.eq([even.state, kinds(even), even.left], ['even', 'bill living', 0], 'nothing left over: it stops there');

  H.section('only the bills due before the next pay are held back');
  const set = [REGO, { name: 'Power', amount: 100, due: '2026-12-14' }, { name: 'On payday', amount: 100, due: '2026-12-18' }, { name: 'Insurance', amount: 100, due: '2026-12-30' },
    { name: 'Late', amount: 100, due: '2026-11-20' }, { name: 'Done', amount: 100, due: '2026-12-08', paid: true }, { name: 'No date', amount: 100 }];
  const names = every => of(plan({ amount: 9000, every, bills: set }), 'bill').map(s => s.title).join(', ');
  H.eq(names('week'), 'Late, Car rego', 'paid weekly: the overdue one and the one due this week');
  H.eq(names('fortnight'), 'Late, Car rego, Power', 'paid fortnightly: ten days out is in, the one due on the next payday is not');
  H.eq(names('month'), 'Late, Car rego, Power, On payday, Insurance', 'paid monthly: everything before 4 January, never one already paid or with no date');
  H.eq([['week', [2026, 11, 4]], ['fortnight', [2026, 11, 25]], ['month', [2027, 0, 31]], ['month', [2026, 11, 31]]].map(([e, d]) => day(P._nextPayday(new Date(...d), e))),
    ['2026-12-11', '2027-1-8', '2027-2-28', '2027-1-31'], 'the next pay date, over a year end and from the 31st into February');

  H.section('what is truly left is shared, and only then');
  H.eq(kinds(plan({ amount: 2400, debts: [VISA], goal: GOAL })), 'living debt savings', 'no bills: living, then the rest');
  const subs = plan({ amount: 2400, subsMonthly: 130 });
  H.eq(of(subs, 'subs')[0].cents, 6000, 'a fortnight carries its own share of the month’s subscriptions');
  const give = g => of(plan({ amount: 2000, giving: g }), 'giving').map(s => s.cents)[0];
  H.eq([give({ mode: 'percent', percent: 10 }), give({ mode: 'amount', amount: 130 }), give({ mode: 'off', percent: 10 }), give(undefined)], [20000, 6000, undefined, undefined],
    'giving: a tenth of the pay, or this pay’s share of a monthly amount, and never when no measure is set');
  const thin = of(plan({ amount: 950, giving: { mode: 'percent', percent: 10 } }), 'giving')[0];
  H.eq([thin.cents, thin.part], [5000, true], 'a measure bigger than what is left gives what is there and says so');
  const two = plan({ amount: 2900, debts: [VISA, CAR], goal: GOAL });
  H.eq(of(two, 'debt').map(s => [s.debt, s.cents]), [['Visa', 55000], ['Car loan', 45000]], 'half of what is left goes to debt, the smallest first, spilling into the next and never past a balance');
  H.eq(of(plan({ amount: 1900, debts: [VISA, Object.assign({}, CAR, { due: '2026-12-10' })] }), 'debt').map(s => s.debt), ['Car loan'], 'a debt due before the next pay goes first');
  H.eq(of(plan({ amount: 1900, debts: [VISA, CAR], strategy: 'avalanche' }), 'debt')[0].debt, 'Visa', 'highest interest first when that is the order they chose');
  H.eq([of(plan({ amount: 1900, goal: GOAL }), 'savings')[0].cents, of(plan({ amount: 1900, goal: Object.assign({}, GOAL, { current: 4990 }) }), 'savings')[0].cents, of(plan({ amount: 1900 }), 'savings').length],
    [50000, 1000, 0], 'savings: half with no debts, never past the target, and nothing at all without a goal');
  H.section('a bill the next pay can’t cover on its own is put by for, before anything extra');
  const wk = (bills, o) => plan(Object.assign({ amount: 700, every: 'week', living: 500, bills, debts: [VISA], goal: GOAL }, o));
  const RENT = { name: 'Bond', amount: 350, due: '2026-12-14' };
  const ahead = wk([RENT]);
  H.eq([of(ahead, 'aside').map(s => [s.title, s.cents]), of(ahead, 'debt').map(s => s.cents)], [[['Put by for Bond', 15000]], [2500]], 'paid weekly, $200 spare a week, $350 due just after the next pay: $150 waits for it and debt only shares the other $50');
  H.eq([kinds(wk([Object.assign({}, RENT, { amount: 900 })])), kinds(wk([Object.assign({}, RENT, { amount: 180 })])), kinds(wk([Object.assign({}, RENT, { paid: true })]))],
    ['living aside', 'living debt savings', 'living debt savings'], 'a bigger one takes all of it, and one the next pay covers, or one already paid, takes none');
  H.eq(of(wk([{ name: 'Rego', amount: 500, due: '2026-12-20' }]), 'aside').map(s => s.cents), [10000], 'two pays away counts both pays');
  H.eq(of(wk([RENT, { name: 'Power', amount: 100, due: '2026-12-15' }]), 'aside').map(s => [s.title, s.cents]), [['Put by for bills coming up', 20000]], 'two together are added up');
  H.ok(!of(wk([RENT], { living: 350 }), 'aside').length, 'and a week with room for it holds nothing back');
  let seed = 7, bad = [];
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 3000; i++) {
    const o = { amount: rnd(400000) / 100 + 0.01, every: ['week', 'fortnight', 'month'][rnd(3)], living: rnd(200000) / 100, subsMonthly: rnd(20000) / 100, strategy: ['snowball', 'avalanche'][rnd(2)],
      bills: Array.from({ length: rnd(4) }, (_, k) => ({ name: 'b' + k, amount: rnd(90000) / 100, due: '2026-12-' + String(rnd(28) + 1).padStart(2, '0') })),
      debts: Array.from({ length: rnd(4) }, (_, k) => ({ n: 'd' + k, t: rnd(900000) / 100 + 1, p: 0, interest: rnd(30), due: rnd(2) ? '2026-12-08' : '' })),
      goal: rnd(2) ? { id: 1, name: 'g', target: rnd(5000), current: rnd(6000) } : null, giving: { mode: ['off', 'percent', 'amount'][rnd(3)], percent: rnd(100) + 1, amount: rnd(900) } };
    const p = plan(o), sum = p.steps.reduce((a, s) => a + s.cents, 0);
    if (sum + p.left !== Math.round(o.amount * 100) + p.gap || p.steps.some(s => !(s.cents > 0) || !Number.isInteger(s.cents)) || p.left < 0 ||
      (p.state !== 'ok' && /giving|debt|savings|aside/.test(kinds(p)))) bad.push(i);
  }
  H.eq(bad.length, 0, '3,000 made-up pays: the rows always add back to the pay, to the cent, and nothing is ever negative');

  // ── the screen ──
  const page = () => {
    const el = {};
    const get = id => el[id] || (el[id] = { id, innerHTML: '', textContent: '', value: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, scrollIntoView() {}, insertAdjacentHTML(_, h) { this.innerHTML += h; } });
    return { el, document: { getElementById: get, querySelector: s => get(s), querySelectorAll: () => [] } };
  };
  const esc = v => String(v == null ? '' : v).replace(/</g, '&lt;');
  const common = (store, extra) => Object.assign({
    ls: (k, v) => { if (v !== undefined) store[k] = JSON.parse(JSON.stringify(v)); return store[k] === undefined ? null : JSON.parse(JSON.stringify(store[k])); },
    curSym: () => '$', _escFew: esc, _jsAttr: esc, _jsCode: esc, svgIcon: () => '', haptic() {}, syncToCloud() {}, setTimeout: f => f(), clearTimeout() {},
    window: {}, NOT_A_MONTH: 'Not a month yet', EXPENSE_CATEGORIES: ['Food'], _BUDGET_BUCKET: {}, DEBT_ORDER: { snowball: 'smallest first', avalanche: 'highest interest first' }, isFinite, Intl, Infinity,
  }, extra);
  const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  H.section('payday: asked once, kept, and kind when it is short');
  const pay = (store, fields) => {
    const d = page(), toasts = [];
    Object.keys(fields).forEach(k => { d.document.getElementById(k).value = fields[k]; });
    const g = common(store, { document: d.document, window: {}, debts: store.debts || [], loadF() {}, saveF() {}, go() {}, showToast: t => toasts.push(t), givingPledge: () => ({ mode: 'off' }), curGiving: () => ({ kind: 'alms' }),
      _priorityGoal: () => (store.totry_finance_goals || [])[0] || null, _moneyLineFor: () => ({ contact: '1800 007 007' }), _moneyLineHTML: r => 'National Debt Helpline ' + r.contact, renderFinance() {}, renderFinanceGoals() {}, checkMilestones() {} });
    const L = H.load(['calcPayday', 'openPayday', '_paySetup', '_showPaydayPlan', 'applyPaydayAllocation', 'paydayPlan', '_nextPayday', '_dueLocalMidnight', '_daysUntilDue', '_dueLabel', '_sortDebtsByStrategy', '_debtBalance',
      'monthlyEquivalent', '_moneyG', '_moneyGshort', 'iosRow'], g);
    return { L, d, toasts, store, out: () => text(d.el['payday-result'] ? d.el['payday-result'].innerHTML : '') };
  };
  const s1 = {};
  const blank = pay(s1, { 'paid-amt': '1200', 'paid-every': 'week', 'paid-living': '' });
  blank.L.calcPayday();
  H.ok(!s1.totry_payday && blank.out() === '' && blank.toasts.length === 1, 'no plan is made up when living costs are blank: it asks');
  const first = pay(s1, { 'paid-amt': '1200', 'paid-every': 'week', 'paid-living': '1500' });
  first.L.calcPayday();
  H.eq(s1.totry_payday, { every: 'week', living: 1500 }, 'what they told it is kept');
  H.ok(/doesn’t reach/.test(first.out()) && /not a verdict on you/.test(first.out()) && /Short by Less anything you have already put by \$300/.test(first.out()) && /1800 007 007/.test(first.out()), 'a short pay says so without blame, with the gap and a free person to ring');
  H.ok(!/applyPaydayAllocation/.test(first.d.el['payday-result'].innerHTML) && !/ask for more time/.test(first.out()), 'and has nothing to record, and nobody to ring about a bill that isn’t there');
  const owing = pay({ totry_bills: [{ id: 1, name: 'Rego', amount: 892, due: '2020-01-01' }] }, { 'paid-amt': '1200', 'paid-every': 'week', 'paid-living': '500' });
  owing.L.calcPayday();
  H.ok(/Rego .*overdue/.test(owing.out()) && /Ring whoever a bill is from and ask for more time/.test(owing.out()), 'with a bill in it, it says who to ring, in words that fit one already late');
  H.section('a debt due before the next pay is never left out of the words');
  const on = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const said = (amt, living, debts, extra) => { const p = pay(Object.assign({ debts }, extra), { 'paid-amt': amt, 'paid-every': 'fortnight', 'paid-living': living }); p.L.calcPayday(); return p.out(); };
  const owe = (n, due) => ({ n, t: 600, p: 100, due });
  const flat = said('1400', '1400', [owe('Visa', on(5))]);
  H.ok(/all spoken for/.test(flat) && /Visa is due in 5 days, and nothing extra is left for it/.test(flat) && /ring whoever you owe/.test(flat) && /1800 007 007/.test(flat) && !/Covered|nothing you need to find/.test(flat), 'a pay used up exactly, with a debt due: it names it and says who to ring: ' + flat.slice(0, 120));
  H.ok(/If that repayment isn’t already in your living costs/.test(flat) && !/not covered|isn’t covered|unpaid/i.test(flat), 'and never claims it goes unpaid, because the living figure is asked to hold repayments');
  H.ok(/Visa is 3 days overdue, and nothing/.test(said('1400', '1200', [owe('Visa', on(-3))], { totry_bills: [{ id: 1, name: 'Power', amount: 200, due: on(3) }] })), 'one already late is said as late');
  H.ok(/Zip is due today, Visa is due tomorrow and Car is due in 9 days, and nothing extra is left for them\. If those repayments aren’t/.test(said('1400', '1400', [owe('Car', on(9)), owe('Zip', on(0)), owe('Visa', on(1))])), 'several are all named, soonest first');
  const low = said('700', '900', [owe('Visa', on(5))]);
  H.ok(/doesn’t reach/.test(low) && /Visa is due in 5 days too\. Ring whoever you owe and ask for more time/.test(low), 'a short pay names it too, with no bill in it');
  H.ok(/all spoken for/.test(said('1401.5', '1400', [owe('Visa', on(5))])), 'a dollar over even says the same');
  H.ok([[owe('Visa', '')], [owe('Visa', on(40))], [Object.assign(owe('Visa', on(5)), { p: 600 })], []].every(l => /Covered until/.test(said('1400', '1400', l)) && /nothing you need to find/.test(said('1400', '1400', l))), 'no date, due later, paid off or no debts at all: covered, as before');
  H.ok(/&lt;img/.test((() => { const p = pay({ debts: [owe('<img src=x>', on(5))] }, { 'paid-amt': '1400', 'paid-every': 'week', 'paid-living': '1400' }); p.L.calcPayday(); return p.d.el['payday-result'].innerHTML; })()), 'a name someone typed is text, not markup');
  const fine = said('2000', '1400', [owe('Visa', on(5)), owe('Car', on(6))]);
  H.ok(/Visa .*Due in 5 days, so it goes first \$300/.test(fine) && !/spoken for|1800/.test(fine), 'a pay with room puts it first in the plan, and says nothing more');
  H.section('payday: the second time, and the plan when there is room');
  const again = pay(s1, {});
  again.L.openPayday();
  H.ok(again.d.el['pay-setup'].style.display === 'none' && again.d.el['pay-known-t'].textContent === 'Paid every week' && /\$1,500/.test(again.d.el['pay-known-s'].textContent), 'the second time it only asks what came in');
  const s2 = { debts: [{ n: 'Car loan', t: 8000, p: 0 }, { n: 'Visa', t: 500, p: 0 }], totry_finance_goals: [{ id: 9, name: 'Trip', target: 900, current: 0 }] };
  const ok = pay(s2, { 'paid-amt': '2000', 'paid-every': 'fortnight', 'paid-living': '1600' });
  ok.L.calcPayday();
  H.ok(/Visa .*\$200/.test(ok.out()) && /Trip .*\$100/.test(ok.out()) && /Left for you .*\$100/.test(ok.out()) && /any bills/.test(ok.out()), 'the plan shows debt, savings and what is theirs, and says no bills were added');
  s2.debts.reverse();
  ok.L.applyPaydayAllocation(); ok.L.applyPaydayAllocation();
  H.eq([s2.debts.map(d => [d.n, d.p]), s2.totry_finance_goals[0].current, s2.totry_payments.length], [[['Visa', 200], ['Car loan', 0]], 100, 1], 'recording it lands on the named debt, even if the list has been reordered, and only once');
  const html = H.html;
  ['Non-negotiable', 'Never take advantage', 'Quick spend', 'Aknin', 'calcViceSavings'].forEach(t => H.ok(!H.code(html).includes(t), 'gone: ' + t));

  H.section('the first spend shows straight away, and is never called a month');
  const gate = (store, extra) => {
    const d = page();
    const L = H.load(['renderMoneyGate', '_soFarRows', '_txSum', '_moneyG', 'iosRow', 'reclaimedFigure', 'plural'],
      common(store, Object.assign({ document: d.document, debts: [], usaS: 0, indiaS: 0, vices: [], loadF() {}, loadV() {}, totalReclaimed: () => 0, spendingRead: () => null }, extra)));
    L.renderMoneyGate();
    return { gate: text(d.el['money-gate'].innerHTML), read: text(d.el['money-read-card'].innerHTML), hero: d.el['saved-hero'].style.display, gauge: d.el['#tab-money .money-gauge'].style.display, more: d.el['money-more-row'].style.display };
  };
  const spend = (n, ts) => Array.from({ length: n }, (_, i) => ({ id: i + 1, type: 'expense', amount: 42.5, category: 'Food', note: 'Groceries', ts: ts || new Date().toISOString() }));
  const one = gate({ totry_transactions: spend(1) });
  H.ok(/So far/.test(one.gate) && /Groceries/.test(one.gate) && /Total so far \$42\.50/.test(one.gate) && /Log another/.test(one.gate) && /Not a month yet/.test(one.gate), 'one spend: it is there, with the total, and no monthly figure: ' + one.gate.slice(0, 90));
  H.ok(!/don’t know anything/.test(one.gate) && one.more === '', 'the empty card is gone, and the rest still waits behind one row');
  H.ok(/Total so far \$170\.00/.test(gate({ totry_transactions: spend(4) }).gate), 'four spends add up');
  H.ok(/don’t know anything/.test(gate({}).gate), 'nothing logged: the one card that says so');
  H.eq(gate({ totry_finance_goals: [{ id: 1, name: 'Trip', target: 900, current: 0 }] }).more, 'none', 'a person with only a savings goal is not treated as empty');
  H.eq(gate({ totry_payday: { every: 'week', living: 500 } }).more, 'none', 'nor is one who has said how they are paid');
  const log = [], more = { style: {}, scrollIntoView() { log.push('scroll'); } };
  H.load(['showMoneyMore'], { window: {}, document: { querySelectorAll: () => [more], querySelector: () => more, getElementById: () => ({ style: {} }) }, haptic() {},
    renderTransactions: () => log.push('month'), renderMoneyGate: () => log.push('gate'), renderMoneyNext: () => log.push('next'), renderMoneyFolds: () => log.push('folds') }).showMoneyMore();
  H.eq(log.join(' '), 'month gate next folds scroll', 'opening the rest draws it all first, so it lands on the first row and not past it');
  H.eq([gate({ totry_bills: [REGO] }).hero, gate({ totry_bills: [REGO] }).gauge], ['none', 'none'], 'no $0 reclaimed and no $0 debt tiles');
  H.ok(gate({ totry_vs: { saved: 640, weekly: 80, weeks: 8 }, totry_bills: [REGO] }).hero === '', 'a figure from the old weekly form is still shown');
  const thinRead = days => gate({ totry_transactions: spend(6, '2026-01-02T00:00:00Z') }, { spendingRead: () => ({ spanDays: days, enoughForMonthly: false, income: 0, spend: 90, to: new Date() }) }).read;
  H.ok(/The last day/.test(thinRead(1)) && !/\b1 days/.test(thinRead(1)) && /The last 6 days/.test(thinRead(6)) && !/month(?!ly| yet)/.test(thinRead(6)), 'a few days are called a few days, one day is called one');
  const readText = days => { const R = H.load(['spendingReadHTML'], common({}, { _moneyG: String, viceLedgerHTML: () => '', spendingRead: () => ({ spanDays: days, enoughForMonthly: false, income: 0, spend: 90, count: 6, cats: [], months: 0.5, incomePerMonth: 0, to: new Date() }) })); return text(R.spendingReadHTML()); };
  H.ok(/the last day of your money/.test(readText(1)) && /the last 4 days/.test(readText(4)), 'and the full read says it the same way');

  H.section('an empty section is one Add row, and poker is never put in front of a gambling fight');
  const folds = store => {
    const d = page();
    const L = H.load(['renderMoneyFolds', '_hasGamblingFight', '_viceStakeKind', 'classifyVice', '_txSum', 'monthlyEquivalent', '_budgetBucket', 'iosRow', 'plural'], common(store, { document: d.document, debts: [], loadF() {} }));
    L.renderMoneyFolds();
    return { adds: text(d.el['money-adds'].innerHTML), show: id => d.el['fold-' + id].style.display === '', v: id => d.el['fold-' + id + '-v'].textContent };
  };
  const none = folds({});
  H.ok(['Add a bill', 'Add a subscription', 'Add a budget', 'Add an asset', 'Log money for family'].every(t => none.adds.includes(t)) && !/\$0|poker|session/i.test(none.adds), 'nothing yet: five rows to add something, no zeros and no poker');
  H.ok(['spending', 'bills', 'subs', 'budgets', 'worth', 'family', 'poker'].every(id => !none.show(id)), 'and nothing to unfold');
  const full = folds({ totry_bills: [REGO, { amount: 100, paid: true }], totry_subscriptions: [{ amount: 72, period: 'monthly' }, { amount: 120, period: 'year' }], totry_budgets: { Food: 100 }, totry_transactions: spend(5), totry_assets: [{ value: 4200 }] });
  H.eq([full.v('bills'), full.v('subs'), full.v('budgets'), full.v('worth'), full.v('spending')], ['$892', '$82 a month', '$113 over', '$4,200', '$213'], 'each one carries its own number');
  H.ok(!/bill|subscription|budget|asset/i.test(full.adds), 'and its Add row moves inside it');
  const ledger = { totry_poker_sessions: [{ id: 1, net: 10 }] };
  const withFight = n => { const st = JSON.parse(JSON.stringify(ledger)); if (n) st.totry_v = [{ n }]; const r = folds(st); return r.show('poker') + '|' + st.totry_poker_sessions.length + '|' + /poker|session/i.test(r.adds); };
  H.eq(withFight(''), 'true|1|false', 'somebody with sessions keeps their ledger');
  H.eq(['Gambling', 'Pokies', 'Sportsbet', 'online casino'].map(withFight), Array(4).fill('false|1|false'), 'with a gambling fight it is out of sight, and the sessions are kept');
  H.eq(withFight('Vaping'), 'true|1|false', 'another fight does not hide it');

  H.section('anyone whose fight costs money can say what it cost, and nobody else is asked');
  const chips = [...html.matchAll(/toggleChip\(this,'([^']+)'\)">/g)].map(m => m[1]);
  const door = (v, store) => {
    const d = page(), sheet = { style: {} }, st = Object.assign({}, store), vices = [].concat(v).map(x => typeof x === 'string' ? { n: x } : x);
    d.document.createElement = () => sheet; d.document.body = { appendChild() {} };
    const L = H.load(['renderFinance', 'openViceManage', 'viceCostsMoney', 'viceMayCostMoney', '_viceStakeKind', 'classifyVice', 'viceMode', 'viceIsAbstinence', '_debtBalance', 'iosRow', 'iosList'], common(st, { document: d.document, debts: [], vices, loadF() {}, loadV() {}, viceModeLabel: () => '',
      viceMoneySaved: () => 0, totalReclaimed: () => 0, renderMoneyGate() {}, renderReclaimed() {}, renderReclaimedBuysFreedom() {}, viceSpendPicture: () => null, renderTransactions() {}, renderDebtTruth() {}, calcDebtFreeDate() {} }));
    L.renderFinance(); L.openViceManage(0);
    const ra = d.el['reclaim-add'].innerHTML;
    return { money: text(ra), opens: (ra.match(/editViceCost\((\d+)\)/) || [])[1], fight: /Track the money it costs/.test(sheet.innerHTML) };
  };
  const both = n => { const r = door(n); return r.money !== '' && r.fight; }, neither = n => { const r = door(n); return r.money === '' && !r.fight; };
  H.eq([chips.length, chips.filter(both), chips.filter(n => !both(n) && !neither(n))], [12, ['Weed', 'Vaping', 'Gambling', 'Alcohol', 'Overspending'], []], 'of the twelve fights onboarding offers, these five are asked about money, on Money and on the fight');
  const paid = ['Vape', 'Juul', 'Pot', 'Marijuana', 'Cocaine', 'Coke', 'Meth', 'Ice', 'Snus', 'Kratom', 'Oxy', 'Heroin', 'Xanax', 'Drugs', 'Cigarettes', 'Pokies', 'Online shopping', 'Impulse buying', 'Uber Eats', 'OnlyFans'];
  H.eq(paid.filter(n => !both(n)), [], 'and so is every other fight that is paid for');
  const never = ['Lust', 'Porn', 'Temper', 'Binge eating', 'Cutting', 'Self harm', 'Shoplifting', 'Spending too much time alone', 'Spending all night on my phone', 'Gossip', 'My ex'];
  H.eq(never.filter(n => !neither(n)), [], 'and nobody is asked what lust, a temper or a binge costs in money');
  // A name no list knows may still cost something, so its own settings sheet keeps the row. Money never asks.
  H.eq(['Method acting', 'Ice cream', 'Potatoes', 'Warhammer', 'PMO'].filter(n => door(n).money !== ''), [], 'and Money never asks about a name it does not know');
  H.ok(neither({ n: 'My drinking dad', kind: 'letgo' }) && neither({ n: 'Weed', mode: 'letgo' }), 'nor what they are letting go of');
  const held = door({ n: 'Weed', mode: 'moderate' });
  H.ok(held.fight && held.money === '', 'a limit, not a quit: it stays on the fight, and Money does not promise what staying clean gives back');
  H.eq(door(['Anger', 'Lust', 'Vaping']).opens, '2', 'the row on Money opens the fight that costs something, not the first one');
  const older = door('Vaping', { totry_vs: { weekly: 40, saved: 160 } });
  H.ok(/Update what it was costing/.test(older.money) && older.fight, 'a figure from the old weekly form can still be brought up to date');
  H.eq(door({ n: 'Vaping', costAmount: 40 }).money, '', 'once it is told, Money stops asking');
  const did = [], told = [{ n: 'Vaping' }], box = { 'vc-amount': { value: '40' }, 'vc-per': { value: 'week' } };
  H.load(['saveViceCost'], common({}, { document: { getElementById: id => box[id] || null, querySelectorAll: () => [] }, vices: told, loadV() {}, saveV: () => did.push('kept ' + told[0].costAmount), renderVices() {},
    renderFinance: () => did.push('drawn'), viceMoneySaved: () => 160, showToast() {} })).saveViceCost(0);
  H.eq(did.join(', '), 'kept 40, drawn', 'and the figure is on Money as soon as it is saved, not the next time they open it');

  H.section('debts, goals and giving are added from a sheet, and refuse kindly');
  const st = {}, D = { list: [] };
  const A = H.load(['addDebt', 'addFinanceGoal', 'renderFinanceGoals', 'iosRow', '_moneyG'], common(st, Object.assign(page(), { debts: D.list, loadF() {}, saveF() {}, renderFinance() {}, renderMoneyGate() {}, scheduleBillReminders() {}, showToast() {}, tombstoneRevoke() {}, localStorage: { removeItem() {} } })));
  H.eq([A.addDebt({ n: ' Visa ', t: '1450', p: '', due: '', interest: '' }), D.list], [true, [{ n: 'Visa', t: 1450, p: 0, due: '', interest: 0 }]], 'a name and an amount are enough');
  H.ok([{ n: '', t: '5' }, { n: 'x', t: '' }, { n: 'x', t: '5', p: '9' }, { n: 'visa', t: '5' }].every(v => typeof A.addDebt(v) === 'string') && D.list.length === 1, 'no name, no amount, paid more than owed, or a name already used: it says which, and keeps nothing');
  H.ok(typeof A.addFinanceGoal({ name: 'Trip', target: '0' }) === 'string' && A.addFinanceGoal({ name: '<b>Trip', target: '900', current: '300' }) === true && st.totry_finance_goals.length === 1, 'a goal needs a name and a target');
  const giving = (mode, store, quiet) => {
    const d = page(), G = { tithe: { mode: 'tithe', title: 'Tithe', sub: 'S', quiet: 'Q — Matthew 6:3' }, zakat: { mode: 'zakat', title: 'Zakat', sub: 'S', quiet: 'Q' }, pledge: { mode: 'pledge', title: 'Giving', sub: 'S', quiet: 'Given quietly. Nothing here is shared, ranked or shown to anyone.' } }[mode];
    const L = H.load(['renderGiving', '_givingRecordRows', '_hawlLine', '_hawlStartMs', 'givingTotals', 'iosRow', 'plural', '_moneyG'], common(store, { document: d.document, curGiving: () => G, givingLog: () => store.g || [], monthIncome: () => 1900, hijriParts: () => null,
      givingPledge: () => Object.assign({ mode: 'off', percent: 10, amount: 0, quiet: !!quiet }, store.p), zakatState: () => store.z || {} }));
    L.renderGiving();
    return { t: text(d.el['giving-body'].innerHTML), foot: d.el['giving-foot'].textContent, rec: text(d.el['giving-record'].innerHTML) };
  };
  const gifts = [{ id: 1, amount: 50, to: 'the parish', ts: new Date().toISOString() }, { id: 2, amt: 20, ts: new Date().toISOString() }];
  H.ok(/\$190/.test(giving('tithe', {}).t) && /Set a measure/.test(giving('tithe', {}).t) && /Log giving/.test(giving('tithe', {}).t) && !/Hide amounts/.test(giving('tithe', {}).t), 'the old tenth as a figure, a measure of their own, and one row to log');
  H.ok(/Given this year \$50/.test(giving('pledge', { g: gifts }).t) && /Hide amounts/.test(giving('pledge', { g: gifts }).t) && giving('pledge', { g: gifts }).foot.startsWith('Given quietly.'), 'what was given, with a switch to hide it, and an old row with no amount does no harm');
  ['tithe', 'zakat', 'pledge'].forEach(m => {
    const q = giving(m, { g: gifts, p: { mode: 'amount', amount: 80 }, z: { last: { due: 300, net: 12000, nisab: 900 } } }, true);
    H.ok(!/\$\d/.test(q.t + q.rec) && /2 times/.test(q.t), 'amounts hidden means every amount, the measure and the zakat included (' + m + ')');
  });

  H.section('the order of the Money tab, and no open forms on it');
  const tab = html.slice(html.indexOf('<div id="tab-money"'), html.indexOf('<div id="tab-reflect"'));
  const order = ['About to buy something?', 'id="money-gate"', 'id="saved-hero"', 'id="money-next"', 'class="ios-stats money-gauge"', 'id="debt-list"', 'id="finance-goals-list"', 'id="giving-body"', 'id="money-month-rows"', 'id="sub-detect"', 'id="fold-spending"', 'id="money-adds"'];
  const at = order.map(x => tab.indexOf(x));
  H.ok(at.every((x, i) => x > -1 && (!i || x > at[i - 1])), 'reclaimed, next, debts, goals, giving, this month, then everything else: ' + at.join(' '));
  H.eq((tab.match(/<(input|select|textarea)\b[^>]*>/g) || []).filter(t => !/type="file"/.test(t)), [], 'there is no open form on the tab');
  H.ok(/'totry_payday'/.test(html.slice(html.indexOf('const SYNC_KEYS'), html.indexOf('];', html.indexOf('const SYNC_KEYS')))), 'how they are paid follows them to a new phone');
};
