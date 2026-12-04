
// ── THE LIFE BALANCE SHEET ───────────────────────────────────────────────────────────────────
// Importing transactions only ever stored them, and storage isn't counsel. Everything below reads
// the ledger and says the thing a person can act on: where the money actually goes, the one place
// to lock in, and — the part no single-purpose money app can do — whether the spending matches
// what's claimed over in the Fight. Cash is invisible to a bank export; that gets said plainly
// rather than pretended away.

// A transaction's identity, so re-uploading an overlapping statement can't double-count. Same day,
// same payee, same cents, same direction = the same event, whatever order the rows arrive in.
function _txFingerprint(t){
  const d = new Date(t.ts);
  // DELIBERATELY UTC, and the only one left in the app. Every other toISOString().slice(0,10) was
  // a local date computed in UTC and shipped the wrong day; this one is a cross-device dedup key,
  // so it must be the SAME string on every device. A local date would give two phones in two
  // timezones different fingerprints for one transaction and the dedup would stop working.
  const day = isNaN(d.getTime()) ? '' : d.toISOString().slice(0,10);
  const desc = String(t.note || t.desc || '').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,24);
  return day+'|'+desc+'|'+Math.round((t.amount||0)*100)+'|'+(t.type||'');
}
function _existingFingerprints(){
  const set = new Set();
  (ls('totry_transactions')||[]).forEach(t => set.add(_txFingerprint(t)));
  return set;
}

// Merchants that give a vice away. Gambling is the one that leaves a perfect paper trail — which
// is why a bank export can tell someone the true number they've been avoiding.
const VICE_MERCHANTS = {
  gambling: ['sportsbet','ladbrokes','bet365','pointsbet','neds','betfair','tabcorp','tab ','crownbet','unibet','betr ','dabble','casino','pokies','keno','lottery','lotto','tatts','sportingbet','picklebet'],
  tobacco:  ['tobacco','tobacconist','smokemart','smoke mart','cigarette','ciggie','vape','shisha'],
  alcohol:  ['liquor','bws','dan murphy','liquorland','bottle shop','bottleshop','first choice liq','cellarbrations','sip n save','thirsty camel'],
};
function _viceKindFor(v){
  const n = String((v && v.n) || v || '').toLowerCase();
  if(/gambl|bet|punt|pokie|casino/.test(n)) return 'gambling';
  if(/smok|cig|tobac|nicotine|vape/.test(n)) return 'tobacco';
  if(/drink|alcohol|booze|beer|wine/.test(n)) return 'alcohol';
  return null;
}
// What the bank says a vice actually cost, over a window. Returns null when there's nothing to go on.
function viceSpendFromBank(kind, sinceTs){
  const kws = VICE_MERCHANTS[kind]; if(!kws) return null;
  const list = (ls('totry_transactions')||[]).filter(t => t.type==='expense');
  if(!list.length) return null;
  const hits = list.filter(t => {
    if(sinceTs && new Date(t.ts).getTime() < sinceTs) return false;
    const d = String(t.note||'').toLowerCase();
    return kws.some(k => d.includes(k));
  });
  if(!hits.length) return { total:0, count:0, hits:[] };
  return {
    total: hits.reduce((s,t)=>s+(t.amount||0),0),
    count: hits.length,
    hits: hits.slice(0,6),
    firstTs: Math.min(...hits.map(t=>new Date(t.ts).getTime())),
  };
}

// Categories a person can actually move, and can name. Rent and power aren't a discipline problem;
// "Other" isn't advice you can act on; and vices are confronted by the ledger below, not softened
// into a "lock in here" nudge. What's left is honest, movable, and specific.
const _DISCRETIONARY = ['Eating out','Shopping','Subscriptions','Entertainment'];

// The whole picture, normalised to a month so any length of statement reads the same.
function spendingRead(){
  const list = ls('totry_transactions')||[];
  if(list.length < 5) return null;
  const times = list.map(t=>new Date(t.ts).getTime()).filter(t=>!isNaN(t));
  if(!times.length) return null;
  const spanDays = Math.max(1, (Math.max(...times) - Math.min(...times))/86400000);
  const months = Math.max(0.5, spanDays/30.44);
  // A monthly figure from six days of data is a guess wearing a number's clothes. Callers get the real
  // span so they can withhold the /mo line until there is a month behind it — see enoughForMonthly.
  const enoughForMonthly = spanDays >= 21;
  const exp = list.filter(t=>t.type==='expense');
  const inc = list.filter(t=>t.type==='income');
  const spend = exp.reduce((s,t)=>s+(t.amount||0),0);
  const income = inc.reduce((s,t)=>s+(t.amount||0),0);
  // Income is PERIODIC — see the note above. Normalise it by its own covered span, not the raw
  // transaction span, or a salary at each end of a one-month export reads as two months' pay.
  const incTimes = inc.map(t=>new Date(t.ts).getTime()).filter(t=>!isNaN(t)).sort((a,b)=>a-b);
  let incomeMonths = months;
  if(incTimes.length >= 2){
    const incSpan = (incTimes[incTimes.length-1] - incTimes[0])/86400000;
    const n = incTimes.length;
    incomeMonths = Math.max(0.5, (incSpan * (n/(n-1)))/30.44);
  } else if(incTimes.length === 1){
    incomeMonths = 1;                          // one deposit is one month's pay, not a fraction of one
  }
  const byCat = {};
  exp.forEach(t => { const c=t.category||'Other'; byCat[c]=(byCat[c]||0)+(t.amount||0); });
  const cats = Object.keys(byCat).map(c=>({
    name:c, total:byCat[c], perMonth:byCat[c]/months, share: spend>0 ? byCat[c]/spend : 0
  })).sort((a,b)=>b.total-a.total);
  const lockIn = cats.filter(c=>_DISCRETIONARY.indexOf(c.name)>=0 && c.perMonth>=40)[0] || null;
  return {
    months, spend, income, net: income-spend,
    spendPerMonth: spend/months, incomePerMonth: income/incomeMonths,
    netPerMonth: (income/incomeMonths) - (spend/months),
    cats, lockIn, count: list.length,
    from: new Date(Math.min(...times)), to: new Date(Math.max(...times)),
    spanDays, enoughForMonthly
  };
}

function openTransactionLogger(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:14px">Log a transaction</h3>' +
    '<div style="display:flex;gap:6px;margin-bottom:14px">' +
      '<button class="meal-chip selected" id="trans-type-expense" data-type="expense" onclick="selectTransType(\'expense\')" style="flex:1">− Expense</button>' +
      '<button class="meal-chip" id="trans-type-income" data-type="income" onclick="selectTransType(\'income\')" style="flex:1">+ Income</button>' +
    '</div>' +
    '<div class="eyebrow">Amount</div>' +
    '<input type="number" id="trans-amount" step="0.01" placeholder="'+curSym()+'0.00" style="font-size:var(--t-hd);padding:14px;margin-bottom:14px">' +
    '<div class="eyebrow">Category</div>' +
    '<div id="trans-category-grid" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px"></div>' +
    '<div class="eyebrow">Note (optional)</div>' +
    '<input type="text" id="trans-note" placeholder="What was it for..." style="margin-bottom:14px">' +
    '<button class="btn primary" onclick="saveTransaction()" style="margin-bottom:8px">Save transaction</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  window.__transType = 'expense';
  window.__transCategory = '';
  renderTransCategories();
  setTimeout(() => document.getElementById('trans-amount')?.focus(), 100);
}
function selectTransType(type){
  window.__transType = type;
  window.__transCategory = '';
  document.getElementById('trans-type-expense')?.classList.toggle('selected', type === 'expense');
  document.getElementById('trans-type-income')?.classList.toggle('selected', type === 'income');
  renderTransCategories();
}
function renderTransCategories(){
  const grid = document.getElementById('trans-category-grid');
  if(!grid) return;
  const cats = window.__transType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  grid.innerHTML = cats.map(c => '<button class="meal-chip' + (window.__transCategory === c ? ' selected' : '') + '" onclick="selectTransCategory(\'' + c + '\')">' + c + '</button>').join('');
}
function selectTransCategory(c){
  window.__transCategory = c;
  renderTransCategories();
}
// THE MONEY THRESHOLD. Deliberately conservative, because this is an UNPROMPTED voice and the app's
// own soul statement is "quiet by default, there and ever-present, never overbearing".
//   - expenses only; income is not a threshold
//   - SILENT FOR A BRAND NEW PERSON. A zero is information with history and an accusation without
//     it, so a thin ledger says nothing at all.
//   - the debt has to actually be on their shoulders, because the line says it is
//   - and the trigger is RELATIVE TO THEIR OWN monthlyPaymentRate(), never a hardcoded figure:
//     $1,800 is a rounding error to one person and a month of freedom to another.
// brotherSpeaks already throttles itself per kind (3h), so there is no second throttle here.
function _maybeSpendThreshold(amount){
  try{
    if(typeof brotherSpeaks !== 'function') return;
    if(window.__transType !== 'expense') return;
    const amt = parseFloat(amount) || 0;
    if(!(amt > 0)) return;
    const list = ls('totry_transactions') || [];
    if(list.length < 10) return;                       // not enough history to read anything from
    const rate = (typeof monthlyPaymentRate === 'function') ? (parseFloat(monthlyPaymentRate()) || 0) : 0;
    if(!(rate > 0)) return;                            // no payment history: nothing to be relative to
    if(amt < rate) return;                             // the line is a month of their own progress
    let debt = 0;
    try{ const m = (typeof getLifeState === 'function') ? (getLifeState().money || {}) : {};
         debt = parseFloat(m.totalDebt) || 0; }catch(_){ }
    if(!(debt > 0)) return;
    brotherSpeaks({ kind:'spendHeavy', detail:{ amount: amt, rate: rate, debt: debt } });
  }catch(_){ }
}

function saveTransaction(){
  const amount = parseFloat(document.getElementById('trans-amount')?.value || 0);
  if(amount <= 0){ showToast('Invalid amount', 'Enter a positive amount.'); return; }
  if(!window.__transCategory){ showToast('Pick a category', 'Tap a category chip.'); return; }
  const note = document.getElementById('trans-note')?.value.trim() || '';
  const list = ls('totry_transactions') || [];
  list.unshift({
    id: Date.now(),
    type: window.__transType,
    amount: amount,
    category: window.__transCategory,
    note: note,
    ts: new Date().toISOString(),
    date: dayKeyOf()
  });
  ls('totry_transactions', list.slice(0, 1000)); // unified with confirmCSVImport — was 500 here, so one quick spend after a CSV import deleted 500 transactions
  closeOpenSheets();
  renderTransactions();
  // The quick-spend path (line ~123) already formats to two decimals. The same £12 logged through
  // this door read "−$12" there and "−$12.00" here, so the app looked like it had recorded two
  // different things.
  showToast('Logged', (window.__transType === 'expense' ? '−' : '+') + curSym() + _moneyG(amount) + ' · ' + window.__transCategory);
  // MONEY WAS THE ONLY PILLAR WITH NO THRESHOLD VOICE. The soul document says this app "speaks at
  // thresholds (about to cross a line)", and brotherSpeaks declares four kinds — viceOver,
  // trainTired, calorieOver and spendHeavy — but only three were ever called. The spendHeavy branch
  // at 03-person.js:435 is complete and renders correctly when invoked by hand; nothing called it.
  // So a person with debt on screen logged a large expense and got a grey "Logged" toast.
  //
  // AFTER the row is persisted and after the toast, never before: a threshold must never be able to
  // cost somebody their entry. That is the same ordering rule the crisis gates follow.
  try{ _maybeSpendThreshold(amount); }catch(_){ }
  haptic('success');
}
// Every other record here can be corrected — debts, bills, assets, subscriptions. A transaction
// could only be deleted, and a miscategorised spend skews the category breakdown and the lock-in
// card for as long as it exists. Same shape as editDebt: prefilled, validated, writes back by id.
// The month view shows eight rows of the current calendar month, so on the 1st a person's whole
// ledger disappears while the maths above it is still computed from all of it. This is the way back.
function openAllTransactions(){
  const list = ls('totry_transactions') || [];
  if(!list.length){ if(typeof showToast==='function') showToast('Nothing yet','Log a spend or import a statement first.'); return; }
  const byMonth = {};
  list.forEach(function(t){
    const d = new Date(t.ts || t.date);
    const k = isNaN(d) ? 'Undated' : d.toLocaleDateString('en-AU', { month:'long', year:'numeric' });
    (byMonth[k] = byMonth[k] || []).push(t);
  });
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:88vh;overflow-y:auto"><div class="modal-handle"></div>'+
    '<div style="font-family:var(--font-serif);font-size:var(--t-xl);font-style:italic;color:var(--tx);margin-bottom:4px">Everything you have logged</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:14px">' + list.length + ' entries. Tap one to correct it.</div>'+
    Object.keys(byMonth).map(function(k){
      const rows = byMonth[k];
      const tot = rows.filter(function(t){ return t.type==='expense'; }).reduce(function(a,t){ return a+(t.amount||0); },0);
      return '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin:14px 0 6px">'+
          _escFew(k) + ' \u00b7 ' + curSym() + Math.round(tot).toLocaleString() + ' out</div>' +
        rows.map(function(t){
          const sign = t.type === 'expense' ? '\u2212' : '+';
          const color = t.type === 'expense' ? 'var(--re)' : (t.type === 'transfer' ? 'var(--tx3)' : 'var(--gr)');
          return '<div onclick="closeModal(this);editTransaction(' + _jsCode(JSON.stringify(t.id)) + ')" style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--bd);font-size:var(--t-sm);cursor:pointer">'+
            '<span style="flex:1;min-width:0;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + _escFew(t.note || t.category || 'Transaction') + '</span>'+
            '<span style="font-family:var(--font-text);color:' + color + ';flex-shrink:0">' + sign + curSym() + _moneyG(t.amount||0) + '</span></div>';
        }).join('');
    }).join('') +
    '<button class="btn subtle" onclick="closeModal(this)" style="margin-top:16px">Close</button>'+
  '</div>';
  document.body.appendChild(m);
}
function editTransaction(id){
  const list = ls('totry_transactions') || [];
  const t = list.find(x => x && x.id === id);
  if(!t){ if(typeof showToast==='function') showToast('That entry is gone','It may have been removed on another device.'); return; }
  const cats = (typeof EXPENSE_CATEGORIES !== 'undefined' && EXPENSE_CATEGORIES.length)
    ? EXPENSE_CATEGORIES : ['Food','Rent/bills','Transport','Health','Entertainment','Shopping','Other'];
  openFormModal('Edit transaction', 'Correct what it was, or what it cost.',
    [ {id:'note', label:'What was it', type:'text', value: t.note || ''},
      {id:'amount', label:'Amount', type:'number', prefix:curSym(), value: (t.amount != null ? t.amount : '')},
      // A chooser, not free text: the valid names used to live only in this label, so a typo or a
      // lowercase spelling silently created a category the budgets could never match.
      {id:'category', label:'Category', type:'select', options: cats,
       value: (function(){ const c = t.category || t.cat || '';
         const hit = cats.find(x => String(x).toLowerCase() === String(c).toLowerCase());
         return hit || c || cats[0]; })()} ],
    'Save changes',
    function(v){
      const amt = parseFloat(v.amount);
      if(!(amt > 0)) return 'An amount needs to be a number above zero.';
      const fresh = ls('totry_transactions') || [];
      const row = fresh.find(x => x && x.id === id);
      if(!row) return 'That entry is gone \u2014 close this and try again.';
      row.note = (v.note || '').trim();
      row.amount = amt;
      const c = (v.category || '').trim();
      if(c){ row.category = c; row.cat = c; }
      ls('totry_transactions', fresh);
      if(typeof syncToCloud==='function') syncToCloud();
      renderTransactions();
      if(typeof haptic==='function') haptic('success');
      if(typeof showToast==='function') showToast('Updated', row.note || 'Transaction saved.');
      return true;
    });
}
async function deleteTransaction(id){
  if(!(await askConfirm('Delete this transaction?'))) return;
  const list = ls('totry_transactions') || [];
  const next = list.filter(t => t.id !== id);
  // Record the removal so the cloud union cannot bring it back — see the note above.
  try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_transactions', list, next); }catch(_){ }
  ls('totry_transactions', next);
  renderTransactions();
}
function renderTransactions(){
  // One giving record missing an `amount` threw inside renderGiving, and because these ran as a bare
  // sequence the exception escaped go('money') — so the whole tab, including the debts and the
  // spending read that were perfectly fine, rendered nothing at all. A card that cannot draw itself
  // should cost that card. Same lesson as the nutrition log: real stores hold half-synced and
  // old-format rows, and the person holding them cannot repair what they cannot see.
  // Every money writer calls this, so it owns the rest of the surface too — see the note above.
  // Deferred to the end of the turn so it cannot recurse if a renderer below ever calls back in.
  setTimeout(function(){
    try{ if(typeof renderMoneyGate==='function') renderMoneyGate(); }catch(_){ }
    try{ renderMoneyNext(); renderMoneyFolds(); }catch(_){ }
  }, 0);
  const summary = document.getElementById('money-month-summary');
  const breakdown = document.getElementById('money-category-breakdown');
  const recent = document.getElementById('money-recent-transactions');
  if(!summary) return;
  
  const list = ls('totry_transactions') || [];
  // Filter this month
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const thisMonth = list.filter(t => new Date(t.ts).getTime() >= monthStart);
  
  const income = thisMonth.filter(t => t.type === 'income').reduce((a,t)=>a+t.amount, 0);
  const expenses = thisMonth.filter(t => t.type === 'expense').reduce((a,t)=>a+t.amount, 0);
  // IN $0 · OUT $43 · NET $-42 on one card, from a single $42.50 expense: Math.round(42.5) is 43 but
  // Math.round(-42.5) is -42, JavaScript rounding half AWAY from zero upward, so the two tiles the
  // person can see disagree by a dollar and the third does not reconcile with either. Round the parts
  // once, then derive the whole from the parts that are actually on screen — a money card whose own
  // three numbers do not add up is the fastest way to lose someone's trust in every other number.
  const inR  = Math.round(income);
  const outR = Math.round(expenses);
  const net  = inR - outR;
  
  // One to four entries are shown as themselves, never as a month.
  const few = list.length > 0 && list.length < 5;
  const hd = document.getElementById('money-month-hd'), rows = document.getElementById('money-month-rows'), foot = document.getElementById('money-month-foot');
  if(hd) hd.textContent = few ? 'So far' : 'This month';
  if(foot) foot.textContent = few ? NOT_A_MONTH : '';
  summary.innerHTML = (few || !thisMonth.length) ? '' : '<div class="ios-stats three">' +
    '<div class="ios-stat"><div class="ios-stat-label">In</div><div class="ios-stat-value good">'+curSym() + inR.toLocaleString() + '</div></div>' +
    '<div class="ios-stat"><div class="ios-stat-label">Out</div><div class="ios-stat-value">'+curSym() + outR.toLocaleString() + '</div></div>' +
    '<div class="ios-stat"><div class="ios-stat-label">Left over</div><div class="ios-stat-value ' + (net >= 0 ? 'good' : 'bad') + '">'+(net < 0 ? '\u2212' : '') + curSym() + Math.abs(net).toLocaleString() + '</div></div>' +
  '</div>';
  if(rows){
    let read = null; try{ read = few ? null : spendingRead(); }catch(_){ }
    rows.innerHTML = (few ? _soFarRows(list) : '') +
      iosRow({ title: few ? 'Log another' : 'Log a spend', tint:true, chevron:false, onclick:'openTransactionLogger()' }) +
      iosRow({ title:'Import a bank statement', tint:true, chevron:false, onclick:'openCSVImport()' }) +
      (read ? iosRow({ title:'See the full read', onclick:'openSpendingRead()' }) : '');
  }
  
  // Category breakdown for expenses
  if(breakdown){
    const byCategory = {};
    thisMonth.filter(t => t.type === 'expense').forEach(t => {
      // ...and fold the spellings together. The two spend-entry paths wrote the same category with
      // different casing, and existing rows still carry both, so "Food" and "food" showed as two
      // lines splitting one month's spend. Match against the canonical list when one fits.
      let _c = t.category || 'Uncategorised';   // was t.category — an unset one keyed the string "undefined"
      try{
        if(typeof EXPENSE_CATEGORIES !== 'undefined'){
          const _hit = EXPENSE_CATEGORIES.find(x => String(x).toLowerCase() === String(_c).toLowerCase());
          if(_hit) _c = _hit;
        }
      }catch(_){ }
      byCategory[_c] = (byCategory[_c] || 0) + t.amount;
    });
    const cats = Object.entries(byCategory).sort((a,b)=>b[1]-a[1]);
    if(cats.length){
      breakdown.className = 'ios-section';
      breakdown.innerHTML = '<div class="ios-header">Spending by category</div><div class="ios-list">' +
        cats.map(([cat, amt]) => {
          const pct = expenses > 0 ? Math.round((amt / expenses) * 100) : 0;
          return '<div class="ios-row">' +
            '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(cat) + '</span>' +
              '<span class="ios-row-sub" style="display:block">' + pct + '% of what went out</span></span>' +
            '<span class="ios-row-value">'+curSym() + Math.round(amt).toLocaleString() + '</span>' +
          '</div>';
        }).join('') + '</div>';
    } else {
      breakdown.className = '';
      breakdown.innerHTML = '';
    }
  }
  
  if(recent){
    // "Recent" must mean recent, not "first eight in whatever order the array happens to be in".
    // This relied on the store being newest-first, which is true only for a bank export that
    // happened to be sorted that way \u2014 import an oldest-first statement, or merge two devices, and
    // the card headed "Recent (this month)" showed the OLDEST eight of the month.
    const recentList = thisMonth.slice().sort(function(a,b){
      const ta = new Date((a && (a.ts || a.date)) || 0).getTime();
      const tb = new Date((b && (b.ts || b.date)) || 0).getTime();
      return (isFinite(tb)?tb:0) - (isFinite(ta)?ta:0);
    }).slice(0, 8);
    if(!recentList.length){
      recent.className = 'ios-section';
      recent.innerHTML = list.length ? '<div class="ios-list">' + iosRow({ title:'See all ' + list.length, tint:true, onclick:'openAllTransactions()' }) + '</div>' : '';
    } else {
      // "RECENT (THIS MONTH)" was an 11px caps label with a parenthesis inside it — a sentence in a
      // header's clothes. The header is the one word, the parenthesis is the section's footnote, and
      // the eight lines under it are rows: what it was, when and which category, the amount as the
      // row's value. The sign already says which way the money went, so only INCOMING is tinted — a
      // column of eight red amounts is the screen shouting at somebody for buying groceries.
      recent.className = 'ios-section';
      recent.innerHTML = '<div class="ios-header">Recent</div><div class="ios-list">' +
        recentList.map(t => {
          const sign = t.type === 'expense' ? '\u2212' : '+';
          const when = t.date || (t.ts ? new Date(t.ts).toLocaleDateString('en-AU') : '');
          return '<div class="ios-row tap" onclick="editTransaction(' + _jsCode(JSON.stringify(t.id)) + ')">' +
            '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(t.note || t.category || 'Transaction') + '</span>' +
              '<span class="ios-row-sub" style="display:block">' + _escFew(when) + ((t.category || t.cat) ? ' \u00b7 ' + _escFew(t.category || t.cat) : '') + '</span></span>' +
            '<span class="ios-row-value"' + (t.type === 'expense' ? '' : ' style="color:var(--gr)"') + '>' + sign + curSym() + _moneyG(t.amount) + '</span>' +
            '<button class="ios-row-x" aria-label="Delete this transaction" onclick="event.stopPropagation();deleteTransaction(' + _jsCode(JSON.stringify(t.id)) + ')">&#215;</button>' +
          '</div>';
        }).join('') +
        ((list.length > recentList.length)
          ? '<button type="button" class="ios-row tint" onclick="openAllTransactions()"><span class="ios-row-body"><span class="ios-row-title" style="display:block">See all ' + list.length + '</span></span><span class="ios-row-chevron">' + svgIcon('chevronright', 14) + '</span></button>'
          : '') +
        '</div><div class="ios-footnote">This month only. Tap a row to correct it.</div>';
    }
  }
  
  // Render the new cards
  try{ renderSubscriptions(); }catch(_e){ console.warn('renderSubscriptions failed', _e); }
  try{ if(typeof renderFamilyContribution==='function') renderFamilyContribution(); }catch(_e){ console.warn('renderFamilyContribution failed', _e); }
  try{ if(typeof renderGiving==='function') renderGiving(); }catch(_e){ console.warn('renderGiving failed', _e); }
  try{ renderSubDetect(); }catch(_){}
  try{ if(typeof renderPoker==='function') renderPoker(); }catch(_e){ console.warn('renderPoker failed', _e); }
  try{ renderBills(); }catch(_e){ console.warn('renderBills failed', _e); }
  try{ renderBudgets(); }catch(_e){ console.warn('renderBudgets failed', _e); }
  try{ renderNetWorth(); }catch(_e){ console.warn('renderNetWorth failed', _e); }
}

// What is nearest, and the tick for it, without opening anything.
function renderMoneyNext(){
  const box = document.getElementById('money-next-list'); if(!box) return;
  const b = (ls('totry_bills') || []).filter(x => x && !x.paid && x.due && _dueLocalMidnight(x.due))
    .sort((a, c) => _dueLocalMidnight(a.due) - _dueLocalMidnight(c.due))[0];
  if(!b){ box.innerHTML = ''; return; }
  const name = b.name || b.n || 'Bill';
  box.innerHTML = iosRow({ tag:'div', html:true, title:_escFew(name),
    sub:'<span style="color:' + _dueColor(b.due) + '">' + _escFew(_dueLabel(b.due)) + '</span>',
    value: curSym() + _moneyG(Number(b.amount != null ? b.amount : b.amt) || 0),
    trailing:'<button class="ios-row-x" style="color:var(--gr)" aria-label="Mark ' + _jsAttr(name) + ' paid" onclick="markBillPaid(' + b.id + ')">' + svgIcon('check', 18) + '</button>' });
}
// A poker ledger is not offered to someone fighting gambling. The sessions stay stored.
function _hasGamblingFight(){
  return (ls('totry_v') || []).some(v => v && v.kind !== 'letgo' && (_viceStakeKind(v) === 'gambling' || classifyVice(v.n) === 'gambling'));
}
// Each fold carries its own number; one with nothing in it is only its Add row.
function renderMoneyFolds(){
  const adds = document.getElementById('money-adds'); if(!adds) return;
  const cs = curSym(), whole = n => cs + Math.round(n).toLocaleString(), rows = [];
  const ms = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const fold = (id, value, add) => {
    const f = document.getElementById('fold-' + id), v = document.getElementById('fold-' + id + '-v');
    if(f) f.style.display = value == null ? 'none' : '';
    if(v) v.textContent = value || '';
    if(value == null && add) rows.push(iosRow(Object.assign({ tint:true, chevron:false }, add)));
  };
  const tx = ls('totry_transactions') || [];
  const out = _txSum(tx.filter(t => t && new Date(t.ts).getTime() >= ms), 'expense');
  fold('spending', tx.length < 5 ? null : out > 0 ? whole(out) : tx.length + ' logged');
  const bills = (ls('totry_bills') || []).filter(b => b && !b.paid);
  fold('bills', bills.length ? whole(bills.reduce((a, b) => a + (Number(b.amount != null ? b.amount : b.amt) || 0), 0)) : null,
    { title:'Add a bill', onclick:'openBillLogger()' });
  const subs = ls('totry_subscriptions') || [];
  fold('subs', subs.length ? whole(subs.reduce((a, x) => a + monthlyEquivalent(x), 0)) + ' a month' : null,
    { title:'Add a subscription', sub:'Netflix, Spotify, the gym \u2014 anything that leaves every month.', onclick:'openSubscriptionLogger()' });
  const bud = ls('totry_budgets') || {}, cats = Array.isArray(bud) ? [] : Object.keys(bud);
  let left = cats.reduce((a, c) => a + (Number(bud[c]) || 0), 0);
  tx.forEach(t => { if(t && t.type === 'expense' && new Date(t.ts).getTime() >= ms && cats.indexOf(_budgetBucket(t.category, cats)) > -1) left -= (parseFloat(t.amount) || 0); });
  fold('budgets', cats.length ? whole(Math.abs(left)) + (left < 0 ? ' over' : ' left') : null, { title:'Add a budget', onclick:'openBudgetLogger()' });
  const assets = ls('totry_assets') || [];
  loadF();
  const net = Math.round(assets.reduce((a, x) => a + ((x && x.value) || 0), 0)) - Math.round(debts.reduce((a, d) => a + (d.t - d.p), 0));
  fold('worth', assets.length ? (net < 0 ? '\u2212' : '') + whole(Math.abs(net)) : null,
    { title:'Add an asset', sub:'Savings, a car, shares \u2014 for your net worth.', onclick:'openAssetLogger()' });
  const fam = ls('totry_family_contrib') || [], target = ls('totry_family_target');
  fold('family', (fam.length || (target && target.amount)) ? whole(fam.reduce((a, x) => a + (new Date(x.date).getTime() >= ms ? (Number(x.amount) || 0) : 0), 0)) + ' this month' : null,
    { title:'Log money for family', onclick:'openFamilyContribution()' });
  const poker = ls('totry_poker_sessions') || [];
  fold('poker', poker.length && !_hasGamblingFight() ? plural(poker.length, 'session') : null);
  adds.innerHTML = rows.join('');
  adds.style.display = rows.length ? '' : 'none';
}
// Every writer below changes one of those numbers, so they share one redraw at the end of the turn.
let _moneySoonT = 0;
function _moneySoon(){
  clearTimeout(_moneySoonT);
  _moneySoonT = setTimeout(function(){ try{ renderMoneyGate(); renderMoneyNext(); renderMoneyFolds(); }catch(_){ } }, 0);
}

// ── SUBSCRIPTIONS ────────────────────────────────────────────
const SUBSCRIPTION_PERIODS = ['weekly','monthly','quarterly','annual'];
function openSubscriptionLogger(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:14px">Add subscription</h3>' +
    '<div class="eyebrow">Name</div>' +
    '<input type="text" id="sub-name" placeholder="e.g. Netflix, Spotify, gym membership" style="margin-bottom:10px">' +
    '<div style="display:flex;gap:8px;margin-bottom:10px">' +
      '<div style="flex:1"><div class="eyebrow">Amount '+curSym()+'</div><input type="number" id="sub-amount" step="0.01" placeholder="14.99"></div>' +
      '<div style="flex:1"><div class="eyebrow">Period</div><select id="sub-period"><option value="weekly">Weekly</option><option value="monthly" selected>Monthly</option><option value="quarterly">Quarterly</option><option value="annual">Annual</option></select></div>' +
    '</div>' +
    '<div class="eyebrow">Note (optional)</div>' +
    '<input type="text" id="sub-note" placeholder="Why you have it" style="margin-bottom:14px">' +
    '<button class="btn primary" onclick="saveSubscription()" style="margin-bottom:8px">Save subscription</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('sub-name')?.focus(), 100);
}
function saveSubscription(){
  const name = document.getElementById('sub-name')?.value.trim();
  const amount = parseFloat(document.getElementById('sub-amount')?.value || 0);
  const period = document.getElementById('sub-period')?.value || 'monthly';
  const note = document.getElementById('sub-note')?.value.trim() || '';
  if(!name || amount <= 0){ showToast('Need name + amount', 'Both are required.'); return; }
  const list = ls('totry_subscriptions') || [];
  list.unshift({id: Date.now(), name, amount, period, note, addedAt: new Date().toISOString()});
  ls('totry_subscriptions', list);
  closeOpenSheets();
  renderSubscriptions();
  showToast('Subscription tracked', name);
  haptic('success');
}
async function deleteSubscription(id){
  if(!(await askConfirm('Remove this subscription from tracking?'))) return;
  const list = ls('totry_subscriptions') || [];
  const next = list.filter(s => s.id !== id);
  // Tombstone the removal so the cloud union cannot resurrect it — see deleteTransaction.
  try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_subscriptions', list, next); }catch(_){ }
  ls('totry_subscriptions', next);
  renderSubscriptions();
}
function monthlyEquivalent(sub){
  // TWO VOCABULARIES REACH HERE. Subscriptions added by hand carry 'weekly'/'monthly'/'quarterly'/
  // 'annual'; detectSubscriptions() emits 'week'/'month'/'year'. Only the first set was tested, so
  // tapping "Track" on a DETECTED subscription fell through to the monthly branch: a $10-a-week
  // charge counted as $10 a month (4.3x too low) and a $120-a-year one as $120 a month (12x too
  // high). Both feed the monthly total a person budgets against. Accept either spelling.
  const p = String(sub && sub.period || '').toLowerCase();
  const amt = parseFloat(sub && sub.amount) || 0;
  if(p === 'weekly' || p === 'week') return amt * 4.345;
  if(p === 'fortnightly' || p === 'fortnight') return amt * 2.1725;
  if(p === 'quarterly' || p === 'quarter') return amt / 3;
  if(p === 'annual' || p === 'annually' || p === 'year' || p === 'yearly') return amt / 12;
  return amt; // monthly
}
// ── FAMILY CONTRIBUTION ──────────────────────────────
// Reusable validated input modal — replaces fragile native prompt() for money/number entry.
function openFormModal(title, subtitle, fields, submitLabel, onSubmit){
  const m = document.createElement('div');
  m.className = 'modal-bg open'; m.id = 'form-modal';
  const fieldHtml = fields.map(f => {
    const pre = f.prefix ? '<span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--tx3);font-size:var(--t-base);pointer-events:none">'+f.prefix+'</span>' : '';
    const pad = f.prefix ? 'padding-left:26px' : '';
    const inMode = f.type==='number' ? ' inputmode="decimal"' : '';
    const val = (f.value!=null && f.value!=='') ? ' value="'+String(f.value).replace(/"/g,'&quot;')+'"' : '';
    // type:'textarea' renders a real multi-line field. It used to fall through to <input type="text">,
    // which silently turned a "write me a few sentences" prompt into a one-line box — the form looked
    // fine and quietly discouraged the very answer it was asking for.
    // type:'select' renders a real chooser from f.options. The transaction editor asked for a
    // category as FREE TEXT with the valid names only in the label — so typing "food" created a
    // second category beside "Food", and the budget for Food never saw that spend again.
    if(f.type === 'select' && Array.isArray(f.options)){
      const _esc = t => String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
      return '<label for="fm-'+f.id+'" class="eyebrow" style="display:block">'+(f.label||'')+'</label>'+
        '<div style="position:relative;margin-bottom:14px">'+
        '<select id="fm-'+f.id+'" style="width:100%;min-height:44px">'+
        f.options.map(function(o){
          const sel = (String(o).toLowerCase() === String(f.value==null?'':f.value).toLowerCase()) ? ' selected' : '';
          return '<option value="'+_esc(o)+'"'+sel+'>'+_esc(o)+'</option>';
        }).join('')+'</select></div>';
    }
    if(f.type === 'textarea'){
      return '<label for="fm-'+f.id+'" class="eyebrow" style="display:block">'+f.label+'</label>'+
        '<div style="position:relative;margin-bottom:14px">'+
        '<textarea id="fm-'+f.id+'" rows="3" placeholder="'+(f.placeholder||'').replace(/"/g,'&quot;')+'" '+
        'style="width:100%;min-height:74px;resize:vertical;line-height:1.55">'+
        String(f.value==null?'':f.value).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</textarea></div>';
    }
    return '<label for="fm-'+f.id+'" class="eyebrow" style="display:block">'+f.label+'</label>'+
      '<div style="position:relative;margin-bottom:14px">'+pre+
      '<input type="'+(f.type==='date'?'date':'text')+'"'+inMode+' id="fm-'+f.id+'"'+val+' placeholder="'+(f.placeholder||'').replace(/"/g,'&quot;')+'" style="'+pad+'"></div>';
  }).join('');
  // THE SHEET TITLE IS A SHEET TITLE. Five money sheets are built by this helper \u2014 log a payment,
  // edit a debt, a family contribution, a monthly target, a poker session \u2014 and every one of them
  // announced itself in 17px semibold San Francisco, the same size as the row it was opened from,
  // while every other sheet in the app speaks its title in the ToTry serif at 26. One <h3>, and the
  // app sounds like itself on all five.
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>'+
    '<h3>'+title+'</h3>'+
    (subtitle?'<div class="modal-sub">'+subtitle+'</div>':'<div style="margin-bottom:8px"></div>')+
    fieldHtml+
    '<div id="fm-error" role="alert" aria-live="assertive" style="display:none;color:var(--re);font-size:var(--t-sm);margin-bottom:10px"></div>'+
    '<button class="btn primary" id="fm-submit" style="margin-bottom:8px">'+submitLabel+'</button>'+
    '<button class="btn" onclick="closeModal(this)">Cancel</button></div>';
  document.body.appendChild(m);
  const getVals = () => { const v={}; fields.forEach(f=>{ const el=document.getElementById('fm-'+f.id); v[f.id] = el? el.value.trim() : ''; }); return v; };
  document.getElementById('fm-submit').onclick = () => {
    const vals = getVals();
    const res = onSubmit(vals);
    if(res === true){ m.remove(); }
    else if(typeof res === 'string'){
      const e=document.getElementById('fm-error');
      if(e){ e.textContent=res; e.style.display='block'; }
      // put the cursor back where the fix has to happen, not left on a button that did nothing
      try{ const first=document.getElementById('fm-'+fields[0].id); if(first) first.focus(); }catch(_){ }
    }
  };
  setTimeout(()=>{ const first=document.getElementById('fm-'+fields[0].id); if(first) first.focus(); }, 100);
}

function openFamilyContribution(){
  openFormModal('Log a family contribution', 'Money you gave to family.',
    [ {id:'amount', label:'Amount', type:'number', prefix:curSym(), placeholder:'e.g. 200'},
      {id:'note', label:'Note (optional)', type:'text', placeholder:'e.g. rent help, groceries'} ],
    'Save contribution',
    (v) => {
      const n = parseFloat(v.amount);
      if(isNaN(n) || n<=0) return 'Enter an amount greater than 0.';
      const list = ls('totry_family_contrib') || [];
      list.unshift({ id: Date.now(), amount: n, note: (v.note||'').trim(), date: new Date().toISOString() });
      ls('totry_family_contrib', list.slice(0,200));
      if(typeof syncToCloud==='function') syncToCloud();
      renderFamilyContribution(); haptic('success'); showToast('Logged', curSym()+_moneyG(n)+' contribution saved.');
      return true;
    });
}
async function deleteFamilyContribution(id){
  // A one-tap destructive action on a glyph a few pixels wide, with no undo anywhere in the app.
  if(!(await askConfirm('Delete this contribution? It is part of your record of what you gave.'))) return;
  const _before = ls('totry_family_contrib')||[];
  const list = _before.filter(x=>x.id!==id);
  tombstoneRemoved('totry_family_contrib', _before, list);
  ls('totry_family_contrib', list); if(typeof syncToCloud==='function') syncToCloud(); renderFamilyContribution();
}
// Set a recurring monthly family-contribution target (treated like a commitment/subscription).
function setFamilyTarget(){
  const cur = ls('totry_family_target') || {};
  openFormModal('Monthly family target', 'A recurring amount to contribute each month, like a commitment.',
    [ {id:'amount', label:'Target amount', type:'number', prefix:curSym(), placeholder:'e.g. 500', value: cur.amount||''},
      {id:'dueDay', label:'Day of month it\u2019s due (1\u201328)', type:'number', placeholder:'e.g. 1', value: cur.dueDay||'1'} ],
    'Set target',
    (v) => {
      if(!v.amount){ localStorage.removeItem('totry_family_target'); if(typeof syncToCloud==='function') syncToCloud(); renderFamilyContribution(); showToast('Target cleared','No monthly family target set.'); return true; }
      const n = parseFloat(v.amount);
      if(isNaN(n)||n<=0) return 'Enter an amount greater than 0 (or clear it).';
      const d = Math.max(1, Math.min(28, parseInt(v.dueDay)||1));
      ls('totry_family_target', { amount: n, dueDay: d });
      if(typeof syncToCloud==='function') syncToCloud();
      renderFamilyContribution(); haptic('success'); showToast('Target set',curSym()+_moneyG(n)+'/month by the '+d+(d===1?'st':d===2?'nd':d===3?'rd':'th')+'.');
      return true;
    });
}
function renderFamilyContribution(){
  _moneySoon();
  const wrap = document.getElementById('family-contribution-list');
  const totalEl = document.getElementById('family-contribution-total');
  if(!wrap) return;
  const list = ls('totry_family_contrib') || [];
  const target = ls('totry_family_target') || null;
  // Target progress strip (recurring monthly commitment, like a subscription you owe).
  const now = new Date();
  const monthGiven = list.filter(c=>{const d=new Date(c.date); return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();}).reduce((a,c)=>a+c.amount,0);
  let targetHtml = '';
  if(target && target.amount){
    const pct = Math.min(100, Math.round((monthGiven/target.amount)*100));
    const remaining = Math.max(0, target.amount - monthGiven);
    const met = monthGiven >= target.amount;
    const dueStr = target.dueDay + (target.dueDay===1?'st':target.dueDay===2?'nd':target.dueDay===3?'rd':'th');
    // It was a bordered panel whose 11px caps label carried a whole phrase ("THIS MONTH'S TARGET \u00b7
    // DUE 1ST") with an "Edit" link crowded beside it. One row: what is given against the target,
    // the remainder underneath, and the bar the rest of the app uses.
    targetHtml = '<div class="ios-row tap" onclick="setFamilyTarget()">'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">This month\u2019s target</span>'+
        '<span class="ios-row-sub" style="display:block">due the '+dueStr+(met?' \u00b7 met':' \u00b7 '+curSym()+remaining.toLocaleString()+' to go')+'</span>'+
        '<span class="bar-wrap"><span class="bar'+(met?'':' warn')+'" style="width:'+pct+'%"></span></span></span>'+
      '<span class="ios-row-value"'+(met?' style="color:var(--gr)"':'')+'>'+curSym()+monthGiven.toLocaleString()+' / '+curSym()+target.amount.toLocaleString()+'</span>'+
      '</div>';
  }
  // Two ways in, as rows, instead of an italic centred sentence with a blue micro-link inside it and
  // a dashed-border "+ Set a recurring monthly target" strip under it.
  const famRows = '<button type="button" class="ios-row tint" onclick="openFamilyContribution()" aria-label="Log a family contribution">'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Log a contribution</span></span></button>'+
    (target ? '' : '<button type="button" class="ios-row tint" onclick="setFamilyTarget()">'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Set a monthly target</span></span></button>');
  if(!list.length){
    wrap.innerHTML = targetHtml + famRows;
    if(totalEl) totalEl.textContent='';
    return;
  }
  wrap.__targetHtml = targetHtml;
  wrap.innerHTML = (wrap.__targetHtml||'') + list.slice(0,12).map(c=>{
    const when = new Date(c.date).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});
    return '<div class="ios-row">'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">'+curSym()+c.amount.toLocaleString()+'</span>'+
        '<span class="ios-row-sub" style="display:block">'+when+(c.note?' \u00b7 '+c.note.replace(/</g,'&lt;'):'')+'</span></span>'+
      '<button class="ios-row-x" aria-label="Delete this contribution" onclick="deleteFamilyContribution('+c.id+')">&#215;</button></div>';
  }).join('') + famRows;
  const total = list.reduce((a,c)=>a+c.amount,0);
  // monthGiven was already computed above for the target strip — reuse it.
  if(totalEl) totalEl.textContent = curSym()+total.toLocaleString()+' all time, '+curSym()+monthGiven.toLocaleString()+' this month.';
}

// ── POKER TRACKER ────────────────────────────────────────────
function openPokerSession(){
  openFormModal('Log a poker session', 'Track buy-in vs cash-out to see if you\u2019re up or down over time.',
    [ {id:'buyin', label:'Buy-in', type:'number', prefix:curSym(), placeholder:'e.g. 100'},
      {id:'cashout', label:'Cash-out (0 if you busted)', type:'number', prefix:curSym(), placeholder:'e.g. 240'},
      {id:'note', label:'Note (optional)', type:'text', placeholder:'e.g. venue or game type'} ],
    'Save session',
    (v) => {
      const bi = parseFloat(v.buyin);
      if(isNaN(bi) || bi<0) return 'Enter a valid buy-in.';
      const co = parseFloat(v.cashout);
      if(isNaN(co) || co<0) return 'Enter a valid cash-out (0 if you busted).';
      const list = ls('totry_poker_sessions') || [];
      list.unshift({ id: Date.now(), buyin: bi, cashout: co, net: co-bi, note: (v.note||'').trim(), date: new Date().toISOString() });
      ls('totry_poker_sessions', list.slice(0,300));
      if(typeof syncToCloud==='function') syncToCloud();
      renderPoker(); haptic(co>=bi?'success':'warning');
      const net = co-bi;
      showToast(net>=0?'Session logged \u2014 up '+curSym()+_moneyG(net):'Session logged \u2014 down '+curSym()+_moneyG(Math.abs(net)), 'Tracked honestly.');
      return true;
    });
}
async function deletePokerSession(id){
  // A one-tap destructive action on a glyph a few pixels wide, with no undo anywhere in the app.
  if(!(await askConfirm('Delete this session? Its result comes out of your totals.'))) return;
  const _before = ls('totry_poker_sessions')||[];
  const list = _before.filter(x=>x.id!==id);
  tombstoneRemoved('totry_poker_sessions', _before, list);
  ls('totry_poker_sessions', list); if(typeof syncToCloud==='function') syncToCloud(); renderPoker();
}
function renderPoker(){
  _moneySoon();
  const wrap = document.getElementById('poker-list');
  const sumEl = document.getElementById('poker-summary');
  if(!wrap) return;
  const list = ls('totry_poker_sessions') || [];
  const addPoker = '<button type="button" class="ios-row tint" onclick="openPokerSession()" aria-label="Log a poker session">'+
    '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Log a session</span></span></button>';
  if(!list.length){ wrap.innerHTML = addPoker; if(sumEl) sumEl.innerHTML=''; return; }
  const totalNet = list.reduce((a,s)=>a+s.net,0);
  const sessions = list.length;
  const wins = list.filter(s=>s.net>0).length;
  if(sumEl){
    sumEl.innerHTML = '<div class="ios-stats"><div class="ios-stat">'+
      '<div class="ios-stat-label">Lifetime net</div>'+
      '<div class="ios-stat-value '+(totalNet>=0?'good':'bad')+'">'+(totalNet>=0?'+'+curSym():'\u2212'+curSym())+Math.abs(totalNet).toLocaleString()+'</div>'+
      '<div class="ios-stat-note">'+sessions+' session'+(sessions===1?'':'s')+', '+wins+' winning</div></div></div>';
  }
  wrap.innerHTML = list.slice(0,15).map(p=>{
    const when = new Date(p.date).toLocaleDateString('en-AU',{day:'numeric',month:'short'});
    return '<div class="ios-row">'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">'+when+'</span>'+
      '<span class="ios-row-sub" style="display:block">in '+curSym()+p.buyin.toLocaleString()+', out '+curSym()+p.cashout.toLocaleString()+(p.note?' \u00b7 '+p.note.replace(/</g,'&lt;'):'')+'</span></span>'+
      '<span class="ios-row-value" style="color:'+(p.net>=0?'var(--gr)':'var(--re)')+'">'+(p.net>=0?'+'+curSym():'\u2212'+curSym())+Math.abs(p.net).toLocaleString()+'</span>'+
      '<button class="ios-row-x" aria-label="Delete this session" onclick="deletePokerSession('+p.id+')">&#215;</button></div>';
  }).join('') + addPoker;
}


// ── SUBSCRIPTION AUTO-DETECTION ───────────────────────────────────────────────────────────────
// The one real Money gap against Rocket Money — and the importer already exists, so this is just
// pattern-matching on top of it. A subscription is the purest form of money leaking without a
// decision: nobody chooses it monthly, they chose it once and then stopped noticing. Finding them is
// not a gotcha, it is handing back a decision. It never cancels anything or judges a single charge.
// The one description a charge is known by, most specific first. `desc` comes only from the CSV
// importer, `note` only from the in-app logger, and `category` is the coarse fallback for a row that
// carries neither — reading any subset of the three is how each of the two detectors this replaced
// ended up blind to half the app's own transactions.
function _subDesc(t){ return String((t && (t.desc || t.description || t.note || t.category)) || ''); }
function _subNorm(str){
  return String(str||'').toLowerCase()
    .replace(/\b(pty|ltd|inc|llc|com|au|usa?)\b/g,'')
    .replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim().slice(0,28);
}
function detectSubscriptions(){
  try{
    const tx=(ls('totry_transactions')||[]).filter(function(t){ return t && t.type==='expense' && t.amount>0 && (t.ts||t.date); });
    if(tx.length<6) return [];
    const groups={};
    tx.forEach(function(t){
      // EVERY FIELD BOTH DETECTORS READ. This one saw note/category and was blind to `desc`, which is
      // the only field the CSV importer writes — the mirror of the bug v564 fixed in the other one.
      // Most specific first: a statement's merchant beats what the person typed, which beats a coarse
      // category. With both detectors collapsed into this one, no field is left unread.
      const k=_subNorm(_subDesc(t));
      if(!k || k.length<3) return;
      (groups[k]=groups[k]||[]).push({ amt:Math.round(t.amount*100)/100, ts:new Date(t.ts||t.date).getTime(), note:_subDesc(t).slice(0,40) });
    });
    // MATCHED BY PREFIX, NOT BY EQUALITY. A person types "Netflix"; their statement says
    // "NETFLIX.COM SYDNEY". Exact-match dedupe never saw those as the same thing, so the app offered
    // to track a subscription the person had already told it about — and, in the detector this one
    // replaces, tapping the offer added a second copy and doubled the subscriptions total.
    const known=(ls('totry_subscriptions')||[]).map(function(x){ return _subNorm(x.name); })
      .filter(function(n){ return n && n.length>=3; });
    const dismissed=ls('totry_sub_dismissed')||[];
    const out=[];
    Object.keys(groups).forEach(function(k){
      if(dismissed.indexOf(k)>=0) return;
      if(known.some(function(n){ return n===k || k.indexOf(n)===0 || n.indexOf(k)===0; })) return;
      const g=groups[k].sort(function(a,b){ return a.ts-b.ts; });
      if(g.length<3) return;
      // same-ish amount every time — a real subscription barely moves
      const amts=g.map(function(x){ return x.amt; });
      const avg=amts.reduce(function(a,b){ return a+b; },0)/amts.length;
      if(avg<=0) return;
      const spread=Math.max.apply(null,amts)-Math.min.apply(null,amts);
      if(spread > Math.max(2, avg*0.12)) return;
      // and it lands on a rhythm — monthly, or roughly weekly/yearly
      const gaps=[]; for(let i=1;i<g.length;i++) gaps.push(Math.round((g[i].ts-g[i-1].ts)/86400000));
      const avgGap=gaps.reduce(function(a,b){ return a+b; },0)/gaps.length;
      let period=null;
      if(avgGap>=25 && avgGap<=35) period='month';
      else if(avgGap>=6 && avgGap<=8) period='week';
      else if(avgGap>=350 && avgGap<=380) period='year';
      if(!period) return;
      const drift=gaps.filter(function(x){ return Math.abs(x-avgGap) > Math.max(4, avgGap*0.3); }).length;
      if(drift > Math.floor(gaps.length/2)) return;
      out.push({ key:k, name:g[g.length-1].note || k, amount:Math.round(avg*100)/100, period:period, seen:g.length, yearly:Math.round(avg*(period==='month'?12:period==='week'?52:1)) });
    });
    return out.sort(function(a,b){ return b.yearly-a.yearly; }).slice(0,8);
  }catch(_){ return []; }
}
function renderSubDetect(){
  const el=document.getElementById('sub-detect'); if(!el) return;
  const found=detectSubscriptions();
  if(!found.length){ el.style.display='none'; el.innerHTML=''; return; }
  const total=found.reduce(function(a,f){ return a+f.yearly; },0);
  el.style.display='block';
  el.innerHTML='<div style="background:var(--bg3);border-radius:var(--rm);padding:13px 15px;margin-bottom:12px">'+
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);letter-spacing:0.01em;text-transform:uppercase;margin-bottom:6px">Found in your statements</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6;margin-bottom:10px">'+found.length+' charge'+(found.length===1?'':'s')+(found.length===1?' that repeats':' that repeat')+' like subscriptions \u2014 about <b style="color:var(--tx)">'+curSym()+total.toLocaleString()+'/year</b> between them. Not an accusation, just the ones you may have stopped noticing.</div>'+
    found.map(function(f){ return '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--bd)">'+
      '<div style="flex:1;min-width:0"><div style="font-size:var(--t-base);color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+_escFew(f.name)+'</div>'+
      '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3)">'+curSym()+_moneyG(f.amount)+'/'+_period1(f.period)+' \u00b7 seen '+f.seen+'\u00d7 \u00b7 ~'+curSym()+f.yearly.toLocaleString()+'/yr</div></div>'+
      '<button class="btn" style="width:auto;padding:5px 10px;font-size:var(--t-cap);background:var(--go-bg);color:var(--go)" onclick="_subAccept(\''+String(f.key).replace(/'/g,"")+'\')">Track</button>'+
      '<button class="btn" style="width:auto;padding:5px 8px;font-size:var(--t-cap);color:var(--tx3)" onclick="_subDismiss(\''+String(f.key).replace(/'/g,"")+'\')">Not one</button>'+
    '</div>'; }).join('')+
  '</div>';
}
function _subAccept(key){
  const f=detectSubscriptions().find(function(x){ return x.key===key; }); if(!f) return;
  try{
    const list=ls('totry_subscriptions')||[];
    list.unshift({id:Date.now(), name:f.name, amount:f.amount, period:f.period, note:'found in your statements', addedAt:new Date().toISOString()});
    ls('totry_subscriptions', list);
  }catch(_){}
  try{ if(typeof renderSubscriptions==='function') renderSubscriptions(); }catch(_){}
  renderSubDetect();
  try{ showToast('Tracked', f.name+' \u2014 about '+curSym()+f.yearly.toLocaleString()+' a year. Now it is a decision again.'); }catch(_){}
}
function _subDismiss(key){
  try{ const d=ls('totry_sub_dismissed')||[]; d.push(key); ls('totry_sub_dismissed', d.slice(-100)); }catch(_){}
  renderSubDetect();
}

// ── ON THIS DAY — resurfacing as witness, never as a metric ───────────────────────────────────
// Pull, never push: it appears in the reflect tab, not as a notification. Showing someone how they
// wrote about the same struggle a season ago is the only proof of change that doesn't require them
// to trust the app's arithmetic — it's their own handwriting.
function onThisDay(){
  try{
    // A ROW THE CRISIS GATE FLAGGED IS NEVER HANDED BACK. This is the one surface that resurfaces a
    // person's own old words UNPROMPTED ("You wrote this about a year ago"), and it read the raw
    // store -- so a disclosure came back a year later with nobody on screen to meet it. Every
    // model-facing reader already goes through safeJournal(); the replaying one did not.
    const j=(typeof safeJournal==='function') ? safeJournal() : (ls('totry_journal')||[]).filter(function(e){ return e && !e.flagged; });
    if(j.length<8) return null;
    const now=Date.now();
    const scored=j.map(function(e){
      if(!e||!e.ts||!e.text||e.text.length<40) return null;
      const age=Math.floor((now-new Date(e.ts).getTime())/86400000);
      if(age<150) return null;                         // needs real distance to mean anything
      // prefer close to a year, then any older entry
      const d=Math.abs(age-365);
      return { e:e, age:age, score:d };
    }).filter(Boolean).sort(function(a,b){ return a.score-b.score; });
    return scored.length ? scored[0] : null;
  }catch(_){ return null; }
}
function renderOnThisDay(){
  const el=document.getElementById('on-this-day'); if(!el) return;
  const hit=onThisDay();
  const seen=ls('totry_otd_seen')||'';
  const key=hit?String(hit.e.ts):'';
  if(!hit || seen===key){ el.style.display='none'; el.innerHTML=''; return; }
  const months=Math.round(hit.age/30);
  const when = hit.age>=330 ? 'about a year ago' : (months+' months ago');
  el.style.display='block';
  // It sits in the evening, so it wears the evening's card roles: the label (it was 11px tint
  // capitals), their own words upright at body size (they were a 15px italic serif), the sentence under
  // it in the secondary grey, and its three actions as full buttons rather than three hand-sized ones.
  el.innerHTML='<div class="card ritual-card">'+
    '<div class="eyebrow">You wrote this '+when+'</div>'+
    '<div class="card-text otd-quote">\u201c'+_escFew(String(hit.e.text).slice(0,340))+(String(hit.e.text).length>340?'\u2026':'')+'\u201d</div>'+
    '<div class="card-body">Not to make you feel anything in particular \u2014 just so you can hear how you were speaking then, and notice whether it has moved.</div>'+
    // "Read it" used to hide the card and jump to Reflect \u2014 it never opened anything, and it burned
    // the entry: totry_otd_seen was stamped so it could never resurface. The card is already the
    // entry, so the only honest actions are: show the rest of it, respond to it, or put it down.
    (String(hit.e.text).length>340 ? '<button class="btn quiet" onclick="_otdExpand()">Read the rest</button>' : '')+
    '<button class="btn" onclick="_otdRespond()">Write to that version of me</button>'+
    '<button class="btn quiet" onclick="_otdSeen()">Put it down</button>'+
  '</div>';
}
// Show the whole entry in place. No navigation, no dismissal \u2014 they asked to read, so let them read.
function _otdExpand(){
  try{
    const hit=onThisDay(); if(!hit) return;
    const el=document.getElementById('on-this-day'); if(!el) return;
    // .otd-quote, by role. This looked for an inline "Cormorant" the quote had not carried for a long
    // time (it named var(--font-serif)), so "Read the rest" removed itself and revealed nothing.
    const q=el.querySelector('.otd-quote');
    if(q) q.innerHTML='\u201c'+_escFew(String(hit.e.text))+'\u201d';
    const b=el.querySelector('button'); if(b && /Read the rest/.test(b.textContent||'')) b.remove();
    if(typeof haptic==='function') haptic('tap');
  }catch(_){}
}
// Respond to it. This is the one move that earns the resurfacing: then vs now, in their own hand.
function _otdRespond(){
  try{
    const hit=onThisDay();
    if(hit){ try{ ls('totry_otd_seen', String(hit.e.ts)); }catch(_){} window.__otdPrompt = String(hit.e.text).slice(0,300); }
    const el=document.getElementById('on-this-day'); if(el){ el.style.display='none'; el.innerHTML=''; }
    if(typeof go==='function') go('reflect');
    setTimeout(function(){
      try{
        // Open the JOURNAL properly. #journal-input has never existed in this file; the old fallback
        // took the first textarea in the reflect tab, which is the evening "one win" box — so their
        // answer to their own past self was filed as tonight's win.
        if(typeof setReflectTab==='function') setReflectTab('journal');
        if(typeof openJournal==='function') openJournal();
        const ta=document.getElementById('journal-text');
        if(ta){
          ta.placeholder='You wrote that '+(hit?(hit.age>=330?'about a year ago':Math.round(hit.age/30)+' months ago'):'a while back')+'. What would you say to yourself now?';
          ta.focus();
        }
      }catch(_){}
    }, 420);
  }catch(_){}
}
// Put it down. Marks it seen so it doesn't chase them \u2014 that's the anti-engagement promise.
function _otdSeen(){
  const hit=onThisDay(); if(hit){ try{ ls('totry_otd_seen', String(hit.e.ts)); }catch(_){} }
  const el=document.getElementById('on-this-day'); if(el){ el.style.display='none'; el.innerHTML=''; }
  if(typeof haptic==='function') haptic('tap');
}

// ── THE CHARGES YOU FORGOT ───────────────────────────────────────────────────────────────────
// The one thing every budgeting app is actually FOR — Rocket Money, Emma, YNAB all lead with it —
// and RESEARCH-BACKLOG has carried it as a gap since the beginning. The app already holds every
// transaction and a subscriptions store; nothing looked between them. A person with four months of
// NETFLIX.COM at $17.99 and Spotify at $12.99 in their imported statement was shown "No
// subscriptions tracked yet. Add Netflix, Spotify, gym, anything recurring." — the app naming the
// exact two charges it was sitting on and asking the person to type them in.
//
// Deterministic, no model: same merchant, same-ish amount, roughly a month apart, three times or
// more. It offers; it never adds anything on its own, and it goes quiet once the person has said no.
// ONE DETECTOR, NOT TWO. v564 added a second one (_subMerchantKey / detectRecurringCharges /
// renderRecurringFound) beside detectSubscriptions above, and v568's `|| t.note` woke it up: the
// Subscriptions card then asked the same question twice, a few hundred pixels apart — "CHARGES YOU
// HAVE NOT TOLD ME ABOUT" and "FOUND IN YOUR STATEMENTS" — naming the same merchants. The two keyed
// the shared totry_sub_dismissed differently (first-two-words vs the whole name), so saying "Not one"
// in either left it standing in the other. The one kept is the richer: it checks that the amount
// barely moves, works out the period, and can say what the charge costs a YEAR, which is the counsel.
// It has taken the other's only real advantage — reading the CSV importer's `desc` field — with it.
function renderSubscriptions(){
  _moneySoon();
  const list = ls('totry_subscriptions') || [];
  const box = document.getElementById('subscriptions-list');
  const totalBox = document.getElementById('subscriptions-total');
  if(!box) return;
  // ONE ADD ROW, AT THE FOOT OF THE LIST. The way in used to be a small grey "+ Add" crowded against
  // the section heading; iOS puts it in the list, at full row height, saying what it adds.
  const addRow = '<button type="button" class="ios-row tint" onclick="openSubscriptionLogger()" aria-label="Add a subscription">' +
    '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Add a subscription</span></span></button>';
  if(!list.length){
    box.innerHTML = addRow;
    if(totalBox) totalBox.textContent = '';
    return;
  }
  // Sort by monthly equivalent descending
  list.sort((a, b) => monthlyEquivalent(b) - monthlyEquivalent(a));
  let monthlyTotal = 0;
  let annualTotal = 0;
  box.innerHTML = list.map(s => {
    const monthly = monthlyEquivalent(s);
    monthlyTotal += monthly;
    annualTotal += monthly * 12;
    return '<div class="ios-row">' +
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(s.name) + '</span>' +
        '<span class="ios-row-sub" style="display:block">'+curSym() + _money2(s.amount) + ' / ' + _escFew(_period1(s.period)) + (s.note ? ' · ' + _escFew(s.note) : '') + '</span></span>' +
      '<span class="ios-row-value">~'+curSym() + monthly.toFixed(2) + '/mo</span>' +
      '<button class="ios-row-x" aria-label="Stop tracking ' + _jsAttr(s.name) + '" onclick="deleteSubscription(' + s.id + ')">&#215;</button>' +
    '</div>';
  }).join('') + addRow;
  if(totalBox){
    // ROUND ONCE, THEN DERIVE. The two figures were rounded independently, so the same line could
    // say ~$81/mo and ~$977/year — and 81 x 12 is 972. Whichever a person checked, the app was wrong.
    const _mo = Math.round(monthlyTotal);
    // It was centred, 15px, third grey, under a hairline of its own; it is the section's footnote.
    totalBox.textContent = 'About '+curSym() + Math.round(_mo).toLocaleString() + ' a month, '+curSym() + Math.round(_mo * 12).toLocaleString() + ' a year.';
  }
}

// ── BILLS WITH DUE DATES ─────────────────────────────────────
// A REMINDER NOTHING EVER SET. The bills empty state read "Add ones with due dates to get reminders"
// and nothing in this codebase ever scheduled one — Notify.schedule exists and is used for the
// reach-out nudges, but no bill ever reached it. So the promise was made on the screen where a person
// decides whether to trust the app with a due date, and then quietly not kept.
//
// Web browsers cannot fire a background notification, so on web this schedules nothing and says so
// rather than queueing a phantom (the same trap _sendReachOuts documents at 02-native.js:681).
function _billNotifId(b){ return 'bill_' + String(b && b.id); }
// ONE construction, used by both the schedule and the cancel. Written out twice, a cancel that does
// not reproduce the id byte-for-byte silently cancels nothing, and the notification fires anyway.
// NO INDEX IN THE ID. Every other part of the app identifies a debt by its lowercased NAME — the
// cloud merge (_dKey in 01-sync.js) and the deletion tombstone both do — and this was the only place
// that used the array position. A splice shifts every later index, so deleting one debt orphaned its
// own 9am reminder for ever (nothing can name it to cancel it, not even the master switch) and gave
// every debt after it a second, differently-keyed notification: the same bill buzzing twice, one of
// them for a debt that no longer exists. A cloud reorder does the same without anyone deleting
// anything. The index parameter is kept only as a last-resort label for a debt with no name at all.
function _debtNotifId(d, i){ return 'debt_due_' + String((d && d.n) || i).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,24); }
// Everything money schedules, taken back down. disablePushReminders() cancelled reminder_morning,
// reminder_evening and the reach-out windows and nothing else — so someone who entered their rent
// and car rego, decided the app buzzed too much and switched reminders OFF, still had their phone
// go off at 9am with "Rent is due today — $1,850" while the Settings card said reminders were off.
// The only way to stop it was to delete the bill.
function _cancelBillReminders(){
  try{
    if(typeof Notify==='undefined' || !Notify.cancel) return;
    (ls('totry_bills') || []).forEach(function(b){ if(b) try{ Notify.cancel(_billNotifId(b)); }catch(_){} });
    ((ls('totry_f') || {}).d || []).forEach(function(d, i){ if(d) try{ Notify.cancel(_debtNotifId(d, i)); }catch(_){} });
  }catch(_){}
}
// A due date is a DAY, not an instant. `new Date('2026-08-19')` parses as UTC midnight, and east of
// Greenwich that reads as the next local day — so "Due today" arrived the day after it was due, which
// for a bill is the one day the reminder had to be right. This was written out inline in renderBills
// and again in scheduleBillReminders; a debt's due date, meanwhile, was shown as a raw ISO string with
// no urgency and no reminder at all, despite the Add form inviting the person to enter it.
function _dueLocalMidnight(str){
  const parts = String(str || '').split('-').map(Number);
  const d = (parts.length === 3 && !parts.some(isNaN))
    ? new Date(parts[0], parts[1]-1, parts[2])
    : new Date(str);
  if(isNaN(d.getTime())) return null;
  d.setHours(0,0,0,0);
  return d;
}
function _daysUntilDue(str){
  const d = _dueLocalMidnight(str);
  if(!d) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}
// "Due 3 Sep" / "Due today" / "9 days overdue" — the same words the bills list uses.
function _dueLabel(str){
  const n = _daysUntilDue(str);
  if(n === null) return '';
  if(n < 0) return Math.abs(n) + ' day' + (Math.abs(n)===1?'':'s') + ' overdue';
  if(n === 0) return 'Due today';
  if(n === 1) return 'Due tomorrow';
  if(n <= 14) return 'Due in ' + n + ' days';
  const d = _dueLocalMidnight(str);
  return 'Due ' + d.toLocaleDateString('en-AU', { day:'numeric', month:'short' });
}
function _dueColor(str){
  const n = _daysUntilDue(str);
  if(n === null) return 'var(--tx3)';
  if(n <= 3) return 'var(--re)';
  if(n <= 7) return 'var(--go)';
  return 'var(--tx3)';
}
// Read on a locked phone, so never a name, an amount or the word debt. The day before leaves time to do something
// about it; if that morning has already gone, the day itself.
function _dueNudge(parts){
  const eve = new Date(parts[0], parts[1]-1, parts[2]-1, 9, 0, 0, 0);
  const early = eve.getTime() > Date.now() + 60000;
  return { at: early ? eve : new Date(parts[0], parts[1]-1, parts[2], 9, 0, 0, 0),
    body: 'A bill is due ' + (early ? 'tomorrow' : 'today') + '. Tap to see it.' };
}
function scheduleBillReminders(){
  try{
    if(typeof Notify==='undefined' || !Notify.schedule) return 0;
    if(!(Notify.isNative && Notify.isNative())) return 0;   // web cannot background-fire
    // THE MASTER SWITCH GOVERNS THESE TOO. Adding a bill re-armed its reminder no matter what
    // Settings said, so even cancelling on the way out would have been undone by the next edit.
    try{ if(typeof _pushPrefs==='function' && !_pushPrefs().enabled){ _cancelBillReminders(); return 0; } }catch(_){}
    const list = ls('totry_bills') || [];
    let n = 0;
    list.forEach(function(b){
      if(!b || !b.due) return;
      Notify.cancel(_billNotifId(b));          // always re-arm from scratch: dates and paid state move
      if(b.paid) return;
      // Local midnight, not UTC — `new Date('2026-08-19')` is UTC and east of Greenwich that fires the
      // reminder on the wrong day, which for a bill is the one day it had to be right.
      const parts = String(b.due).split('-').map(Number);
      if(parts.length !== 3 || parts.some(isNaN)) return;
      const at = new Date(parts[0], parts[1]-1, parts[2], 9, 0, 0, 0);
      if(at.getTime() <= Date.now() + 60000) return;        // already due or past — a nudge is noise now
      const nudge = _dueNudge(parts);
      Notify.schedule(_billNotifId(b), 'ToTry', nudge.body, nudge.at, { route:'money' });
      n++;
    });

    // Debts with a due date get the same treatment. A person is invited to enter one in the Add form,
    // and until now nothing was ever done with it — no reminder, no urgency, not even a readable date,
    // while every bill beside it was reminding properly.
    const f = ls('totry_f') || {};
    (f.d || []).forEach(function(d, i){
      if(!d || !d.due) return;
      const id = _debtNotifId(d, i);
      Notify.cancel(id);
      const outstanding = (Number(d.t)||0) - (Number(d.p)||0);
      if(outstanding <= 0.005) return;                     // cleared — a nudge would be noise
      const parts = String(d.due).split('-').map(Number);
      if(parts.length !== 3 || parts.some(isNaN)) return;
      const at = new Date(parts[0], parts[1]-1, parts[2], 9, 0, 0, 0);
      if(at.getTime() <= Date.now() + 60000) return;
      const nudge = _dueNudge(parts);
      Notify.schedule(id, 'ToTry', nudge.body, nudge.at, { route:'money' });
      n++;
    });
    return n;
  }catch(_){ return 0; }
}
function openBillLogger(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:14px">Add upcoming bill</h3>' +
    '<div class="eyebrow">Bill name</div>' +
    '<input type="text" id="bill-name" placeholder="e.g. Car rego, electricity, rent" style="margin-bottom:10px">' +
    '<div style="display:flex;gap:8px;margin-bottom:10px">' +
      '<div style="flex:1"><div class="eyebrow">Amount '+curSym()+'</div><input type="number" id="bill-amount" step="0.01" placeholder="0.00"></div>' +
      '<div style="flex:1"><div class="eyebrow">Due date</div><input type="date" id="bill-due"></div>' +
    '</div>' +
    '<button class="btn primary" onclick="saveBill()" style="margin-bottom:8px">Save bill</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('bill-name')?.focus(), 100);
}
function saveBill(){
  const name = document.getElementById('bill-name')?.value.trim();
  const amount = parseFloat(document.getElementById('bill-amount')?.value || 0);
  const due = document.getElementById('bill-due')?.value;
  if(!name || amount <= 0 || !due){ showToast('Need all fields', 'Name, amount and due date.'); return; }
  const list = ls('totry_bills') || [];
  list.push({id: Date.now(), name, amount, due, paid: false});
  ls('totry_bills', list);
  closeOpenSheets();
  renderBills();
  try{ scheduleBillReminders(); }catch(_){ }
  showToast('Bill tracked', name);
  haptic('success');
}
function markBillPaid(id){
  const list = ls('totry_bills') || [];
  const b = list.find(b => b.id === id);
  if(!b) return;
  b.paid = true;
  b.paidAt = new Date().toISOString();
  ls('totry_bills', list);
  renderBills();
  // Nothing is more annoying than being reminded about a bill you already paid.
  try{ if(typeof Notify!=='undefined' && Notify.cancel) Notify.cancel(_billNotifId(b)); }catch(_){ }
  showToast('Marked paid', b.name);
}
async function deleteBill(id){
  if(!(await askConfirm('Delete this bill?'))) return;
  const list = ls('totry_bills') || [];
  const next = list.filter(b => b.id !== id);
  // Tombstone the removal so the cloud union cannot resurrect it — see deleteTransaction.
  try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_bills', list, next); }catch(_){ }
  ls('totry_bills', next);
  try{ if(typeof Notify!=='undefined' && Notify.cancel) Notify.cancel('bill_' + String(id)); }catch(_){ }
  renderBills();
}
function renderBills(){
  _moneySoon();
  const list = ls('totry_bills') || [];
  const box = document.getElementById('bills-list');
  if(!box) return;
  // Remove paid bills older than 30 days
  const now = Date.now();
  const cleaned = list.filter(b => {
    if(!b.paid) return true;
    return new Date(b.paidAt || now).getTime() > now - 30 * 86400000;
  });
  // A HOUSEKEEPING PRUNE IS STILL A DELETE. totry_bills is unioned across devices, so writing the
  // shorter list without a tombstone meant the next pull brought every pruned bill back, the next
  // render pruned them again, and the two never settled \u2014 and on a second device they simply
  // reappeared. Found by the class scanner the moment its two defects were repaired; the broken
  // version could not see this shape at all.
  if(cleaned.length !== list.length){
    try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_bills', list, cleaned); }catch(_){ }
    ls('totry_bills', cleaned);
  }
  
  const unpaid = cleaned.filter(b => !b.paid).sort((a, b) => new Date(a.due) - new Date(b.due));
  const addBill = '<button type="button" class="ios-row tint" onclick="openBillLogger()" aria-label="Add a bill">' +
    '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Add a bill</span></span></button>';
  if(!unpaid.length){
    box.innerHTML = addBill;
    return;
  }
  box.innerHTML = unpaid.slice(0, 8).map(b => {
    // `new Date('2026-08-19')` is parsed as UTC MIDNIGHT, and `now` is local. East of Greenwich that
  // makes a bill due today look like it is due tomorrow all day — "Due today" arrives the day after
  // it was due, which for a bill is the one day the reminder had to be right. Compare local midnights.
  const daysUntil = _daysUntilDue(b.due);
    let urgency;
    if(daysUntil < 0) urgency = {color: 'var(--re)', label: Math.abs(daysUntil) + 'd overdue', bg: 'rgba(216,93,75,0.1)', border: 'var(--re)'};
    else if(daysUntil <= 3) urgency = {color: 'var(--re)', label: daysUntil === 0 ? 'Due today' : daysUntil + ' day' + (daysUntil===1?'':'s'), bg: 'rgba(216,93,75,0.08)', border: 'var(--re-bd)'};
    else if(daysUntil <= 7) urgency = {color: 'var(--go)', label: daysUntil + ' days', bg: 'var(--go-bg)', border: 'var(--go-bd)'};
    else urgency = {color: 'var(--tx3)', label: daysUntil + ' days', bg: 'var(--bg3)', border: 'var(--bd)'};
    // Each bill was its own tinted, bordered, rounded panel in one of four urgency skins, so a list of
    // bills read as a stack of alerts. They are rows now and the urgency lives where it belongs — in
    // the subtitle's colour. The tick was a 12px glyph on a solid green block with black ink on it.
    return '<div class="ios-row">' +
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(b.name||b.n||'Bill') + '</span>' +
        '<span class="ios-row-sub" style="display:block;color:' + urgency.color + '">' + urgency.label + '</span></span>' +
      '<span class="ios-row-value">'+curSym() + _moneyG(Number(b.amount!=null?b.amount:b.amt)||0) + '</span>' +
      '<button class="ios-row-x" style="color:var(--gr)" aria-label="Mark ' + _jsAttr(b.name||b.n||'bill') + ' paid" onclick="markBillPaid(' + b.id + ')">' + svgIcon('check', 18) + '</button>' +
      '<button class="ios-row-x" aria-label="Delete ' + _jsAttr(b.name||b.n||'bill') + '" onclick="deleteBill(' + b.id + ')">&#215;</button>' +
    '</div>';
  }).join('') + addBill;
}

// ── CATEGORY BUDGETS ─────────────────────────────────────────
// THE ROWS ON SCREEN ARE THE AUTHORITY, NOT THE CONSTANT. The editor built inputs only for the seven
// EXPENSE_CATEGORIES and saveBudgets rebuilt the whole map from those same seven — so any budget with a
// key outside that list (a legacy category, one seeded by demo data, one renamed since) had no field,
// could not be edited, and was silently DESTROYED the next time "Save budgets" was tapped, under a
// toast that said it had saved. Show everything that exists; save exactly what was shown.
function _budgetEditorCats(budgets){
  const seen = new Set(EXPENSE_CATEGORIES.map(c => String(c).toLowerCase()));
  const extra = Object.keys(budgets || {}).filter(c => !seen.has(String(c).toLowerCase()));
  return EXPENSE_CATEGORIES.concat(extra);
}
function _budgetInputId(cat){ return 'budget-' + String(cat).replace(/[^a-z0-9]/gi, ''); }
// Money is written to 2dp everywhere it is SAID (showToast at :123 uses toFixed(2)) but the lists
// printed the raw stored number — "−$88.2" for 88.20, "+$3200" for 3200.00 — directly under a summary
// that was correctly formatted. And subscriptions carried two vocabularies for one idea: detection
// stores period "month", the manual form stores "monthly", so the same list read "/ month" beside
// "/ monthly". One shape for each, at the point of display.
function _money2(v){ const n = Number(v); return isFinite(n) ? n.toFixed(2) : String(v == null ? '' : v); }
// Same two decimals, WITH thousands grouping — _money2 alone turns 1200.5 into "1200.50", which
// reads worse than the raw number it replaced. Every amount a person typed goes through this.
function _moneyG(v){ const n = Number(v);
  return isFinite(n) ? n.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})
                     : String(v == null ? '' : v); }
function _period1(p){
  const k = String(p == null ? '' : p).toLowerCase();
  if(k.startsWith('week')) return 'week';
  if(k.startsWith('year') || k.startsWith('annual')) return 'year';
  if(k.startsWith('quarter')) return 'quarter';   // "/ quarterly" sat among "/ week", "/ month", "/ year"
  if(k.startsWith('fortnight') || k.startsWith('biweek')) return 'fortnight';
  if(k.startsWith('month')) return 'month';
  return k || 'month';
}
function openBudgetLogger(){
  const budgets = ls('totry_budgets') || {};
  const CATS = _budgetEditorCats(budgets);
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:14px">Set category budgets</h3>' +
    '<p class="modal-sub">Monthly limit per expense category. Leave blank to skip.</p>' +
    // Rows, not a hand-built flex line per category: one height, one separator inset, the field on
    // the trailing edge the way a value sits on any other row in the app.
    '<div class="ios-list" style="margin-bottom:16px">' + CATS.map(cat =>
      '<div class="ios-row">' +
        '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(cat) + '</span></span>' +
        '<input type="number" id="' + _budgetInputId(cat) + '" step="10" aria-label="Monthly limit for ' + _jsAttr(cat) + '" value="' + (budgets[cat] || '') + '" placeholder="'+curSym()+'" style="max-width:104px;text-align:right;margin:0">' +
      '</div>'
    ).join('') + '</div>' +
    '<button class="btn primary" onclick="saveBudgets()" style="margin-top:14px;margin-bottom:8px">Save budgets</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
}
function saveBudgets(){
  const out = {};
  // Same list the editor rendered — including any category outside EXPENSE_CATEGORIES — so a budget
  // this screen never showed can never be dropped by a save it took no part in.
  _budgetEditorCats(ls('totry_budgets') || {}).forEach(cat => {
    const v = parseFloat(document.getElementById(_budgetInputId(cat))?.value || 0);
    if(v > 0) out[cat] = v;
  });
  ls('totry_budgets', out);
  closeOpenSheets();
  renderBudgets();
  showToast('Budgets saved', Object.keys(out).length + ' categor' + (Object.keys(out).length === 1 ? 'y' : 'ies') + ' tracked.');
  haptic('success');
}
// Budget limits are keyed to EXPENSE_CATEGORIES ('Food', 'Rent/bills', 'Entertainment'...), but the bank
// importer labels rows with _autoCategory's richer vocabulary ('Groceries', 'Eating out', 'Bills',
// 'Subscriptions', 'Gambling'...). Nothing reconciled the two, so for anyone who used the CSV import —
// the flagship money feature — a Food budget read $0 spent no matter how much they spent on food, and an
// Entertainment budget could never be spent against at all. Budgets looked permanently, reassuringly
// untouched. This maps any incoming category onto the budget bucket it belongs to, without migrating
// stored data, so both vocabularies land in the same place.
const _BUDGET_BUCKET = {
  'groceries':'Food', 'eating out':'Food', 'food':'Food',
  'bills':'Rent/bills', 'rent/bills':'Rent/bills', 'rent':'Rent/bills',
  'subscriptions':'Entertainment', 'entertainment':'Entertainment', 'going out':'Entertainment',
  'transport':'Transport', 'health':'Health', 'shopping':'Shopping'
};
function _budgetBucket(cat, budgetCats){
  const raw = String(cat == null ? '' : cat).trim();
  if(!raw) return 'Uncategorised';
  // An exact budget name always wins, so a person who set a budget literally called "Gambling" or
  // "Groceries" sees their own spend against it rather than having it folded away.
  if(budgetCats && budgetCats.some(c => String(c).toLowerCase() === raw.toLowerCase())){
    return budgetCats.find(c => String(c).toLowerCase() === raw.toLowerCase());
  }
  return _BUDGET_BUCKET[raw.toLowerCase()] || raw;
}
function renderBudgets(){
  _moneySoon();
  let budgets = ls('totry_budgets') || {};
  // Legacy/malformed guard: older data (and a bad demo seed) stored an ARRAY of {cat,limit}; the render
  // expects a {category: limit} map. Coerce so we never show "$[object Object]" / "$NaN left".
  if(Array.isArray(budgets)){ const _o={}; budgets.forEach(b=>{ if(b&&b.cat!=null) _o[b.cat]=Number(b.limit)||0; }); budgets=_o; ls('totry_budgets', budgets); }
  const box = document.getElementById('budgets-list');
  if(!box) return;
  const cats = Object.keys(budgets);
  const addBudget = '<button type="button" class="ios-row tint" onclick="openBudgetLogger()" aria-label="Set category budgets">' +
    '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Set monthly limits</span></span></button>';
  if(!cats.length){
    box.innerHTML = addBudget;
    return;
  }
  // Get this month's transactions by category
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const transactions = (ls('totry_transactions') || []).filter(t => t.type === 'expense' && new Date(t.ts).getTime() >= monthStart);
  const spentByCat = {};
  transactions.forEach(t => { const c = _budgetBucket(t.category, cats); spentByCat[c] = (spentByCat[c] || 0) + (parseFloat(t.amount)||0); });
  
  // A budget was three stacked lines at 15px, 11px and a bar the block drew itself at a fourth height
  // and a fourth radius \u2014 so the "$512 left" that is the whole point of the row was the smallest
  // type on the screen. One row: the category, what is left, the spend against the limit as the
  // value, and the app's own bar under it.
  box.innerHTML = cats.map(cat => {
    const limit = budgets[cat];
    const spent = spentByCat[cat] || 0;
    const pct = Math.min(100, Math.round((spent / limit) * 100));
    const over = spent > limit;
    const barCls = over ? ' over' : pct >= 80 ? ' warn' : '';
    const remaining = limit - spent;
    // WHAT IS LEFT IS THE ANSWER, so it is the row's value; the spend against the limit is the
    // working, so it is the subtitle. The other way round put "$88.40 / $600.00" in a column capped
    // at 45% of the row and it was clipped mid-number on a 393pt screen.
    return '<div class="ios-row">' +
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(cat) + '</span>' +
        '<span class="ios-row-sub" style="display:block">'+curSym() + _moneyG(spent) + ' of '+curSym() + Math.round(limit).toLocaleString() + '</span>' +
        '<span class="bar-wrap"><span class="bar' + barCls + '" style="width:' + pct + '%"></span></span></span>' +
      '<span class="ios-row-value"' + (over ? ' style="color:var(--re)"' : '') + '>' + (over ? curSym() + Math.round(Math.abs(remaining)).toLocaleString() + ' over' : curSym() + Math.round(remaining).toLocaleString() + ' left') + '</span>' +
    '</div>';
  }).join('') + addBudget;
}

// ── NET WORTH (assets + linked to debts) ─────────────────────
function openAssetLogger(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:14px">Add asset</h3>' +
    '<p class="modal-sub">Cash, savings accounts, investments, property, vehicles. Anything that has value.</p>' +
    '<div class="eyebrow">Asset name</div>' +
    '<input type="text" id="asset-name" placeholder="e.g. Savings account, car, ETF holdings" style="margin-bottom:10px">' +
    '<div class="eyebrow">Current value ('+curSym()+')</div>' +
    '<input type="number" id="asset-value" step="0.01" placeholder="0.00" style="margin-bottom:14px">' +
    '<button class="btn primary" onclick="saveAsset()" style="margin-bottom:8px">Save asset</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('asset-name')?.focus(), 100);
}
function saveAsset(){
  const name = document.getElementById('asset-name')?.value.trim();
  const value = parseFloat(document.getElementById('asset-value')?.value || 0);
  if(!name || value <= 0){ showToast('Need name + value', 'Both are required.'); return; }
  const list = ls('totry_assets') || [];
  list.unshift({id: Date.now(), name, value, addedAt: new Date().toISOString(), updatedAt: new Date().toISOString()});
  ls('totry_assets', list);
  closeOpenSheets();
  renderNetWorth();
  showToast('Asset added', name);
  haptic('success');
}
function updateAsset(id){
  const list = ls('totry_assets') || [];
  const a = list.find(a => a.id === id);
  if(!a) return;
  openFormModal('Update '+a.name, 'Current value of this asset.',
    [ {id:'value', label:'Value', type:'number', prefix:curSym(), placeholder:'e.g. 8400', value: a.value} ],
    'Save',
    (vals) => {
      const v = parseFloat(vals.value);
      if(isNaN(v) || v < 0) return 'Enter a value of 0 or more.';
      a.value = v; a.updatedAt = new Date().toISOString();
      ls('totry_assets', list); if(typeof syncToCloud==='function') syncToCloud(); renderNetWorth();
      return true;
    });
}
async function deleteAsset(id){
  if(!(await askConfirm('Remove this asset?'))) return;
  const list = ls('totry_assets') || [];
  const next = list.filter(a => a.id !== id);
  // Tombstone the removal so the cloud union cannot resurrect it — see deleteTransaction.
  try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_assets', list, next); }catch(_){ }
  ls('totry_assets', next);
  renderNetWorth();
}
function renderNetWorth(){
  _moneySoon();
  const assets = ls('totry_assets') || [];
  const summary = document.getElementById('networth-summary');
  const box = document.getElementById('assets-list');
  if(!summary || !box) return;
  
  const totalAssets = assets.reduce((s, a) => s + (a.value || 0), 0);
  loadF();
  const totalDebts = (typeof debts !== 'undefined' && debts) ? debts.reduce((s, d) => s + (d.t - d.p), 0) : 0;
  // ROUND ONCE, THEN SUBTRACT. Each tile rounded its own figure independently, so the card could
  // print three numbers where the first two did not make the third — assets 1,234.6 and debts 200.4
  // display as 1,235 and 200 while the net rounds 1,034.2 to 1,034, and 1,235 − 200 is 1,035. A
  // person checking the app's arithmetic against itself found it wrong by a pound.
  const _rAssets = Math.round(totalAssets);
  const _rDebts = Math.round(totalDebts);
  const netWorth = _rAssets - _rDebts;
  
  summary.innerHTML = !assets.length ? '' : '<div class="ios-stats three">' +
    '<div class="ios-stat"><div class="ios-stat-label">Assets</div><div class="ios-stat-value good">'+curSym() + _rAssets.toLocaleString() + '</div></div>' +
    '<div class="ios-stat"><div class="ios-stat-label">Debts</div><div class="ios-stat-value bad">'+curSym() + _rDebts.toLocaleString() + '</div></div>' +
    '<div class="ios-stat"><div class="ios-stat-label">Net</div><div class="ios-stat-value ' + (netWorth >= 0 ? 'good' : 'bad') + '">'+curSym() + netWorth.toLocaleString() + '</div></div>' +
  '</div>';
  
  const addAsset = '<button type="button" class="ios-row tint" onclick="openAssetLogger()" aria-label="Add an asset">' +
    '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Add an asset</span></span></button>';
  if(!assets.length){
    box.innerHTML = addAsset;
    return;
  }
  // "Tap to update" was an 11px instruction repeated under every asset's name. The row says it.
  box.innerHTML = assets.map(a =>
    '<div class="ios-row tap" onclick="updateAsset(' + a.id + ')">' +
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">' + _escFew(a.name) + '</span></span>' +
      '<span class="ios-row-value">'+curSym() + Math.round(a.value).toLocaleString() + '</span>' +
      '<button class="ios-row-x" aria-label="Delete ' + _jsAttr(a.name) + '" onclick="event.stopPropagation();deleteAsset(' + a.id + ')">&#215;</button>' +
    '</div>'
  ).join('') + addAsset;
}
function openDebtLogger(){
  openFormModal('Add a debt', 'Only who and how much are needed. The rest can come later.',
    [ {id:'n', label:'Owed to', type:'text', placeholder:'e.g. Visa, car loan, a friend'},
      {id:'t', label:'Total owed', type:'number', prefix:curSym(), placeholder:'e.g. 2400'},
      {id:'p', label:'Paid so far (optional)', type:'number', prefix:curSym(), placeholder:'e.g. 300'},
      {id:'due', label:'Due date (optional)', type:'date'},
      {id:'interest', label:'Interest % per year (optional)', type:'number', placeholder:'e.g. 19.9'} ],
    'Add this debt', addDebt);
}
// Returns true, or the sentence the sheet shows under its fields.
function addDebt(v){
  loadF();
  const n = String(v.n || '').trim(), t = parseFloat(v.t), p = Math.max(0, parseFloat(v.p) || 0), interest = Math.max(0, parseFloat(v.interest) || 0);
  if(!n) return 'Who is it owed to? Give it a name so you can tell them apart.';
  if(!(t > 0)) return 'How much is owed? It needs a number above zero.';
  if(p > t) return 'Paid so far is more than the total. Check the two numbers.';
  // The name IS the identity: the cloud merge and the tombstones are keyed on it, lowercased, so a second
  // debt with the same name would be dropped with its payments on the next pull.
  if(debts.some(function(d){ return d && String(d.n||'').toLowerCase() === String(n).toLowerCase(); }))
    return 'You already have a debt called that. Give them names you can tell apart \u2014 "Visa" and "Mastercard".';
  try{ if(typeof tombstoneRevoke==='function') tombstoneRevoke('totry_f', String(n).toLowerCase()); }catch(_){ }
  debts.push({ n, t, p, due: v.due || '', interest });
  saveF();
  if(typeof syncToCloud==='function') syncToCloud();
  renderFinance();
  try{ scheduleBillReminders(); }catch(_){ }
  haptic('success');
  return true;
}
// A debt could be created and paid down but never CORRECTED. A typo in the name, a total entered as
// 1200 instead of 12000, an interest rate learned later, a card that was closed — all of it was
// permanent, and the freedom date was computed off the wrong number for as long as the app lived.
async function editDebt(idx){
  loadF();
  const d = debts[Number(idx)];
  if(!d){ if(typeof showToast==='function') showToast('That debt is gone','It may have been removed on another device.'); return; }
  openFormModal('Edit debt', 'Correct the details, or remove it if it no longer applies.',
    [ {id:'n', label:'Owed to', type:'text', value:d.n||''},
      {id:'t', label:'Total owed', type:'number', prefix:curSym(), value:(d.t!=null?d.t:'')},
      {id:'p', label:'Paid so far', type:'number', prefix:curSym(), value:(d.p!=null?d.p:'')},
      {id:'due', label:'Due date (optional)', type:'date', value:d.due||''},
      {id:'interest', label:'Interest % per year (optional)', type:'number', value:(d.interest!=null?d.interest:'')} ],
    'Save changes',
    function(v){
      const name = (v.n||'').trim();
      if(!name) return 'Give the debt a name so you can tell them apart.';
      const t = parseFloat(v.t);
      if(!(t>0)) return 'The total owed needs to be a number above zero.';
      let p = parseFloat(v.p); if(isNaN(p) || p<0) p = 0;
      // Paid can never exceed the total: that would render a negative remaining and a bar past 100%.
      if(p > t) p = t;
      let interest = parseFloat(v.interest); if(isNaN(interest) || interest<0) interest = '';
      loadF();
      const cur = debts[Number(idx)];
      if(!cur) return 'That debt is gone \u2014 close this and try again.';
      cur.n = name; cur.t = t; cur.p = p; cur.due = v.due||''; cur.interest = interest;
      saveF();
      if(typeof syncToCloud==='function') syncToCloud();
      renderFinance(); try{ calcDebtFreeDate(); }catch(_){ }
      if(typeof haptic==='function') haptic('success');
      if(typeof showToast==='function') showToast('Updated', name+' saved.');
      return true;
    });
  // A remove option, inside the same sheet, guarded — this is part of someone's record.
  try{
    const m = document.getElementById('form-modal');
    const box = m && m.querySelector('.modal');
    if(box){
      // .btn carries `color:var(--go) !important`, so the inline `color:var(--re)` this used to set
      // could not apply and "Remove this debt" rendered in the tint, reading as an ordinary action.
      // .btn.danger is the role and it is declared at the same weight, so it wins.
      const del = document.createElement('button');
      del.className='btn danger';
      del.style.marginTop='8px';
      del.textContent='Remove this debt';
      del.onclick=async function(){
        if(!(await askConfirm('Remove '+(d.n||'this debt')+'? Payments you already logged against it stay in your history.'))) return;
        loadF();
        const _gone = debts[Number(idx)];
        // Take its reminder down BEFORE the splice, while we still have the object to name it by.
        try{ if(_gone && typeof Notify!=='undefined' && Notify.cancel) Notify.cancel(_debtNotifId(_gone, Number(idx))); }catch(_){ }
        debts.splice(Number(idx),1);
        // Tell every other device it was removed on purpose, or the cloud union brings it back.
        try{ if(_gone && _gone.n && typeof _tombAdd === 'function') _tombAdd('totry_f', String(_gone.n).toLowerCase()); }catch(_){ }
        saveF();
        if(typeof syncToCloud==='function') syncToCloud();
        m.remove();
        renderFinance(); try{ calcDebtFreeDate(); }catch(_){ }
        if(typeof showToast==='function') showToast('Removed', 'That debt is off your list.');
      };
      box.appendChild(del);
    }
  }catch(_){ }
}
// One correct debt ordering for BOTH the list and the payday allocator. Avalanche ranks by interest
// (highest first, ties → smaller balance), but ONLY when interest is actually known; otherwise it
// falls back to smallest-balance-first so the "attack this first" star is never on an arbitrary debt.
// ── HONEST DEBT MATH ──────────────────────────────────────────────────────────────────────────
// A freedom date you can plan your life around has to include what the debt actually COSTS. The old
// projection was owed ÷ average-payment: interest ignored entirely, and every logged payment treated
// as a month (pay weekly and the date was nonsense). This simulates month by month with real
// compounding, applying the payment in the chosen strategy's order — and tells the truth when a
// payment is too small to ever clear the balance, instead of printing a comforting date.
function _debtMonthlyRate(d){ return (parseFloat(d.interest)||0)/100/12; }
function _debtBalance(d){ return Math.max(0, (parseFloat(d.t)||0) - (parseFloat(d.p)||0)); }
function totalMonthlyInterest(list){
  return (list||[]).reduce((a,d)=> a + _debtBalance(d)*_debtMonthlyRate(d), 0);
}
// Real monthly payment rate from dated history (fixes "every payment = one month").
function monthlyPaymentRate(){
  // Accept `date` as well as `ts`: the main logging path wrote only `date` for a long time, so requiring
  // ts made every one of those payments invisible and this function returned null forever.
  const _T=p=>new Date(p.ts||p.date);
  const pays=(ls('totry_payments')||[]).filter(p=>p&&(parseFloat(p.amt)||0)>0&&(p.ts||p.date))
    .sort((a,b)=>_T(a)-_T(b));
  if(pays.length<2) return null;
  const spanDays=(_T(pays[pays.length-1])-_T(pays[0]))/86400000;
  // FENCEPOST. n payments span only n-1 gaps, but they COVER n periods. Dividing the total by the span
  // alone overstated the rate by n/(n-1) — 20% with six payments and a full 100% with two, which is
  // exactly where a new user starts. An overstated rate means a debt-free date that arrives sooner than
  // the money ever will, and it also suppresses the "the interest is outrunning your payments" warning,
  // which is the one thing that person most needs to hear. Scale the span up by one average interval so
  // the last payment is credited with the period it actually bought.
  // A SPAN OF ONE DAY IS NOT A MONTHLY RATE. The payday allocator books several payments in a single tap,
  // so pays.length >= 2 is satisfied instantly while spanDays is ~0 — and with months floored at 1 below,
  // the entire lump was reported as the amount this person pays EVERY month. One tap of the allocator
  // therefore produced a debt-free date years too soon, on the screen someone is most likely to believe.
  // Distinct DAYS is the honest unit, and a real month of history is the honest minimum: until then this
  // returns null, which callers already treat as "not enough dated history to say" and print no date.
  const distinctDays = new Set(pays.map(p => dayKeyOf(_T(p)))).size;
  if(distinctDays < 2 || spanDays < 25) return null;
  // PAYMENT OCCASIONS, NOT PAYMENT RECORDS. Paying three debts on payday is three records and ONE
  // occasion; using the record count inflates the covered span, which inflates the monthly rate,
  // which brings the debt-free date forward. Measured on six months of two-debts-on-one-day history:
  // it reported $605/mo against a true $550/mo, and a $12,000 balance cleared "in 20 months" instead
  // of 22. The more debts a person is juggling, the more optimistic the date they are told.
  const n=distinctDays;
  const covered=spanDays * (n/(n-1));
  const months=Math.max(1, covered/30.44);            // never claim a rate faster than monthly
  const total=pays.reduce((a,p)=>a+(parseFloat(p.amt)||0),0);
  return total/months;
}
// Simulate payoff. Returns {months, interestPaid} | {neverClears, monthlyInterest} | null.
function projectPayoff(list, monthlyPayment, strategy){
  const items=_sortDebtsByStrategy(list||[], strategy)
    .map(d=>({ b:_debtBalance(d), r:_debtMonthlyRate(d) })).filter(x=>x.b>0);
  if(!items.length || !(monthlyPayment>0)) return null;
  const firstInterest=items.reduce((a,x)=>a+x.b*x.r,0);
  // If the payment can't even cover the interest, the balance GROWS. Say so — never print a date.
  if(monthlyPayment<=firstInterest) return { neverClears:true, monthlyInterest:Math.round(firstInterest) };
  let months=0, interest=0;
  while(items.some(x=>x.b>0.01) && months<600){
    months++;
    items.forEach(x=>{ const i=x.b*x.r; x.b+=i; interest+=i; });
    let pay=monthlyPayment;
    for(const x of items){ if(pay<=0) break; const use=Math.min(pay,x.b); x.b-=use; pay-=use; }
  }
  return { months, interestPaid: Math.round(interest) };
}

function _sortDebtsByStrategy(list, strategy){
  const arr=[...list];
  const anyInterest=arr.some(d=>(parseFloat(d.interest)||0)>0);
  if(strategy==='avalanche' && anyInterest){
    return arr.sort((a,b)=> ((parseFloat(b.interest)||0)-(parseFloat(a.interest)||0)) || ((a.t-a.p)-(b.t-b.p)));
  }
  return arr.sort((a,b)=>(a.t-a.p)-(b.t-b.p)); // snowball, or avalanche w/o interest data
}
// updateSavings() lived here. It read #usa-in and #india-in, neither of which exists in the markup any
// more, so it would have thrown on the first line if anything had called it — and nothing did. Savings
// moved to totry_finance_goals (see the migration in renderSavingsGoals). Deleted rather than left
// lying around, because dead code that looks like a savings entry point is how the Zakat modal came to
// read usaS/indiaS and always show $0.
// ── PAYDAY ────────────────────────────────────────────────────
function _nextPayday(from, every){
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if(every === 'month'){
    const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + 1);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  } else d.setDate(d.getDate() + (every === 'week' ? 7 : 14));
  return d;
}
// Bills before the next pay, then living, then giving if they set one, then any bill ahead that the pays before it will
// not reach. Debt and savings only ever share what is left. Whole cents throughout, so the rows add back up to the pay.
function _moneyGshort(v){ return Number.isInteger(Number(v)) ? Number(v).toLocaleString() : _moneyG(v); }
function paydayPlan(o){
  const cents = v => Math.max(0, Math.round((parseFloat(v) || 0) * 100));
  const whole = c => Math.floor(c / 100) * 100;
  const next = _nextPayday(o.today, o.every);
  const share = o.every === 'month' ? 1 : o.every === 'week' ? 12/52 : 12/26;
  const steps = [], owed = b => cents(b.amount != null ? b.amount : b.amt);
  const dated = (o.bills || []).filter(b => b && !b.paid && b.due).map(b => ({ b, at:_dueLocalMidnight(b.due) })).filter(x => x.at).sort((a, c) => a.at - c.at);
  let left = cents(o.amount);
  const take = (step, c) => { if(c > 0){ steps.push(Object.assign(step, { cents:c })); left -= c; } };
  dated.filter(x => x.at < next).forEach(x => take({ kind:'bill', title: x.b.name || x.b.n || 'Bill', due: x.b.due }, owed(x.b)));
  take({ kind:'subs', title:'Subscriptions' }, cents((o.subsMonthly || 0) * share));
  take({ kind:'living', title:'Living' }, cents(o.living));
  const at = d => { const t = d.due && _dueLocalMidnight(d.due); return t && t < next ? t.getTime() : Infinity; };
  const open = _sortDebtsByStrategy((o.debts || []).filter(d => d && _debtBalance(d) > 0.005), o.strategy);
  const dueDebts = open.filter(d => at(d) < Infinity).sort((a, c) => at(a) - at(c));
  if(left < 0) return { state:'short', next, steps, gap: -left, left:0, dueDebts };
  if(left === 0) return { state:'even', next, steps, gap:0, left:0, dueDebts };
  const g = o.giving || {};
  const measure = g.mode === 'percent' ? cents(o.amount) * (parseFloat(g.percent) || 0) / 100 : g.mode === 'amount' ? cents(g.amount) * share : 0;
  take({ kind:'giving', title: g.word || 'Giving', part: Math.round(measure) > left }, Math.min(left, Math.round(measure)));
  const spare = cents(o.amount) - steps.filter(s => s.kind === 'subs' || s.kind === 'living').reduce((a, s) => a + s.cents, 0);
  let need = 0, sum = 0, far = [], pays = 0, pay = next;
  dated.filter(x => x.at >= next && owed(x.b) > 0).forEach((x, i, all) => {
    while(pays < 60 && pay <= x.at){ pays++; pay = _nextPayday(pay, o.every); }
    sum += owed(x.b);
    if(sum - pays * spare > need){ need = sum - pays * spare; far = all.slice(0, i + 1); }
  });
  take({ kind:'aside', title:'Put by for ' + (far.length === 1 ? far[0].b.name || far[0].b.n || 'a bill' : 'bills coming up'), due: far.length === 1 ? far[0].b.due : '' }, Math.min(left, Math.ceil(need / 100) * 100));
  const free = left;
  const order = dueDebts.concat(open.filter(d => at(d) === Infinity));
  let extra = whole(free / 2);
  order.forEach(d => {
    const c = Math.min(extra, cents(_debtBalance(d)));
    take({ kind:'debt', title: d.n, debt: d.n, due: at(d) < Infinity ? d.due : '' }, c);
    extra -= c;
  });
  if(o.goal){
    const room = o.goal.target > 0 ? cents(o.goal.target - (o.goal.current || 0)) : Infinity;
    take({ kind:'savings', title: o.goal.name || 'Savings', goal: o.goal.id }, Math.min(room, whole(open.length ? free / 4 : free / 2)));
  }
  return { state:'ok', next, steps, gap:0, left, dueDebts };
}
function _paySetup(show){
  const s = document.getElementById('pay-setup'), k = document.getElementById('pay-known');
  if(s) s.style.display = show ? '' : 'none';
  if(k) k.style.display = show ? 'none' : '';
}
function openPayday(){
  const set = ls('totry_payday'), known = !!(set && set.living != null);
  const val = (id, v) => { const el = document.getElementById(id); if(el) el.value = v; };
  val('paid-amt', '');
  val('paid-every', known ? set.every : 'fortnight');
  val('paid-living', known ? set.living : '');
  if(known){
    document.getElementById('pay-known-t').textContent = 'Paid every ' + set.every;
    document.getElementById('pay-known-s').textContent = curSym() + _moneyGshort(set.living) + ' to live on from each pay';
  }
  _paySetup(!known);
  document.getElementById('payday-modal').classList.add('open');
}
function calcPayday(){
  const read = id => String((document.getElementById(id) || {}).value || '').trim();
  const amt = parseFloat(read('paid-amt')), every = read('paid-every') || 'fortnight', living = parseFloat(read('paid-living'));
  if(!(amt > 0)){ showToast('How much came in?', 'The amount that landed is all I need.'); return; }
  if(!(living >= 0)){ _paySetup(true); showToast('What do you live on?', 'A rough figure is fine. Put 0 if someone else covers it.'); return; }
  ls('totry_payday', { every, living });
  if(typeof syncToCloud === 'function') syncToCloud();
  loadF();
  const pledge = givingPledge();
  const plan = paydayPlan({ amount:amt, every, living, today:new Date(), bills:ls('totry_bills'),
    subsMonthly:(ls('totry_subscriptions') || []).reduce((a, x) => a + monthlyEquivalent(x), 0),
    giving:{ mode:pledge.mode, percent:pledge.percent, amount:pledge.amount, word:({ alms:'Almsgiving', sadaqah:'Sadaqah', dana:'D\u0101na' })[curGiving().kind] || 'Giving' },
    debts, strategy:ls('totry_debt_strategy') || 'snowball', goal:_priorityGoal() });
  document.getElementById('payday-modal').classList.remove('open');
  go('money');
  document.querySelectorAll('#tab-money .money-more').forEach(el => { el.style.display = ''; });
  _showPaydayPlan(plan, amt);
}
function _showPaydayPlan(plan, amt){
  const el = document.getElementById('payday-result'); if(!el) return;
  const cs = curSym(), money = c => cs + _moneyGshort(c / 100);
  const until = plan.next.toLocaleDateString(undefined, { day:'numeric', month:'short' });
  const sub = s => s.kind === 'bill' ? _dueLabel(s.due) : s.kind === 'subs' ? 'This pay\u2019s share of them'
    : s.kind === 'living' ? 'Rent, food and the rest, until ' + until
    : s.kind === 'giving' ? (s.part ? 'Less than your measure this time, and that is all right' : 'The measure you set')
    : s.kind === 'aside' ? (s.due ? _dueLabel(s.due) + ', so it isn\u2019t all out of one pay' : 'So they don\u2019t all come out of one pay')
    : s.kind === 'debt' ? (s.due ? _dueLabel(s.due) + ', so it goes first' : 'Extra, on top of what you have to repay') : 'Toward your goal';
  const rows = plan.steps.map(s => iosRow({ title:s.title, sub:sub(s), value:money(s.cents) })).join('') +
    (plan.state === 'ok' && plan.left > 0 ? iosRow({ title:'Left for you', sub:'To spend or to keep', value:money(plan.left) }) : '') +
    (plan.state === 'short' ? iosRow({ title:'Short by', sub:'Less anything you have already put by', value:money(plan.gap) }) : '');
  const debt = plan.steps.some(s => s.kind === 'debt'), save = plan.steps.some(s => s.kind === 'savings');
  // Debts due before the next pay that nothing here goes to. The living figure may already hold the repayment, so it can't say they go unpaid.
  const dueNow = debt ? [] : plan.dueDebts.map(d => _escFew(d.n) + ' is ' + _dueLabel(d.due).replace(/^D/, 'd'));
  const due = dueNow.length > 1 ? dueNow.slice(0, -1).join(', ') + ' and ' + dueNow[dueNow.length - 1] : dueNow[0] || '';
  const line = _moneyLineFor('debt');
  const help = '<span style="display:block;margin-top:8px">You don\u2019t have to sort it alone. ' +
    (line ? 'Someone whose job this is will go through it with you, in confidence. ' + _moneyLineHTML(line)
          : 'If there is a free, not-for-profit debt adviser where you live, this is what they are for.') + '</span>';
  let say = '', body = '';
  if(plan.state === 'short'){
    say = 'This pay doesn\u2019t reach all of it.';
    body = 'That is a sum, not a verdict on you. Food and a roof come first. ' + (due ? due + ' too. ' : '') +
      (due ? 'Ring whoever you owe and ask for more time, the sooner the better. '
        : plan.steps.some(s => s.kind === 'bill') ? 'Ring whoever a bill is from and ask for more time, the sooner the better. ' : '') +
      'Nothing extra goes on debts or savings from this one.' + help;
  } else if(due){
    const many = dueNow.length > 1;
    say = 'This pay is all spoken for.';
    body = due + ', and nothing extra is left for ' + (many ? 'them' : 'it') + '. If ' + (many ? 'those repayments aren' : 'that repayment isn') +
      '\u2019t already in your living costs, ring whoever you owe and ask for more time, the sooner the better.' + help;
  } else if(plan.state === 'even'){
    say = 'Covered until ' + until + '.';
    body = 'Bills and living use all of this pay. Nothing spare to share out, and nothing you need to find.';
  }
  window.__paydaySteps = plan.steps.filter(s => s.kind === 'debt' || s.kind === 'savings');
  el.innerHTML = '<div class="ios-header">This pay, ' + cs + _moneyGshort(amt) + '</div>' +
    (say ? '<div class="card"><div class="say">' + say + '</div><div class="say-body" style="margin-bottom:0">' + body + '</div></div>' : '') +
    '<div class="ios-list">' + rows + '</div>' +
    '<div class="ios-footnote">' + ((ls('totry_bills') || []).length ? '' : 'You haven\u2019t added any bills, so none are held back here. ') +
      (plan.state === 'ok' ? 'A starting point, not a rule. Move it as you need to.' : 'Worked out to your next pay, around ' + until + '.') + '</div>' +
    ((debt || save) ? '<button class="btn" style="margin-top:14px" onclick="applyPaydayAllocation()">Record the ' + (debt && save ? 'debt and savings' : debt ? 'debt payment' : 'savings') + '</button>' : '') +
    '<button class="btn quiet" style="margin-top:8px" onclick="document.getElementById(\'payday-result\').style.display=\'none\'">Close</button>';
  el.style.display = 'block';
  try{ el.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(_){ }
}
// One tap instead of typing each number again. Found by name and id, never by position: a pull can reorder both lists.
function applyPaydayAllocation(){
  const steps = window.__paydaySteps || [];
  window.__paydaySteps = [];
  loadF();
  let onDebts = 0, toSavings = 0, goalName = '';
  const pays = ls('totry_payments') || [], goals = ls('totry_finance_goals') || [], now = new Date().toISOString();
  steps.forEach(s => {
    const amt = s.cents / 100;
    if(s.kind === 'debt'){
      const d = debts.find(x => x && x.n === s.debt); if(!d) return;
      d.p = Math.min((parseFloat(d.p) || 0) + amt, d.t);
      onDebts += amt;
      pays.push({ amt, ts:now, debt:d.n });
    } else if(s.kind === 'savings'){
      const g = goals.find(x => x && x.id === s.goal); if(!g) return;
      g.current = (parseFloat(g.current) || 0) + amt;
      toSavings += amt; goalName = g.name || 'your goal';
    }
  });
  if(onDebts > 0){ ls('totry_payments', pays.slice(-200)); saveF(); }
  if(toSavings > 0) ls('totry_finance_goals', goals);
  try{ if(typeof syncToCloud==='function') syncToCloud(); }catch(_){}
  try{ renderFinance(); renderFinanceGoals(); if(onDebts > 0) checkMilestones(); }catch(_){}
  const el = document.getElementById('payday-result'); if(el) el.style.display = 'none';
  const bits = [];
  if(onDebts > 0) bits.push(curSym() + _moneyGshort(onDebts) + ' onto your debts');
  if(toSavings > 0) bits.push(curSym() + _moneyGshort(toSavings) + ' to ' + goalName);
  if(!bits.length) return;
  haptic('success');
  showToast('Recorded', bits.join(', '));
}
