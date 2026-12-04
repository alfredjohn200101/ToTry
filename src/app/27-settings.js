// ── SETTINGS ──────────────────────────────────────────────────
// Absent means ON — the switch exists to turn something OFF, so a person who has never opened this
// screen keeps the haptics the app has always had.
function hapticsOn(){ try{ return ls('totry_haptics') !== 'off'; }catch(_){ return true; } }
function toggleHaptics(){
  const on = !hapticsOn();
  ls('totry_haptics', on ? 'on' : 'off');
  renderHapticsRow();
  // Fire one AFTER saving so the confirmation is the thing itself: switching it on is felt, and
  // switching it off is silent, which is the honest demonstration of what the switch does.
  if(on && typeof haptic==='function') haptic('tap');
  if(typeof showToast==='function') showToast(on ? 'Haptics on' : 'Haptics off',
    on ? 'You will feel the breath counted out.' : 'Nothing in the app will buzz.');
}
// Can this device produce a haptic AT ALL? Native gets the Taptic Engine; a browser only has the
// Vibration API, which Android Chrome has and WebKit has never shipped. So on an iPhone running the
// PWA there is no haptic of any kind — and the switch was rendered there anyway, offering to turn
// off something that could never happen and promising, in its own toast, that they would feel the
// breath counted out. A control for a capability the device does not have is a lie with a button on it.
function hapticsPossible(){
  try{
    if(typeof isNativeApp==='function' && isNativeApp()) return true;
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }catch(_){ return false; }
}
function renderHapticsRow(){
  try{
    // A switch now, not an 'On \u2713' text button: its state is the stored truth, set here after every change.
    const b=document.getElementById('haptics-btn');
    if(b) b.checked = hapticsOn();
    const card=document.getElementById('haptics-card');
    if(card) card.style.display = hapticsPossible() ? '' : 'none';
  }catch(_){}
}
// What a group row says on its trailing edge — the choice already made inside it, the way Settings.app
// writes "On" beside Bluetooth. Called on open and by the two setters, so the value never lags the
// checkmark underneath it.
function renderSettingsSummaries(){
  try{
    const sx = (typeof userSex==='function') ? userSex() : ls('totry_sex');
    const sv = document.getElementById('settings-sex-value');
    if(sv) sv.textContent = sx==='female' ? 'Female' : (sx==='male' ? 'Male' : '');
    document.querySelectorAll('.sex-opt').forEach(function(b){ const on=b.dataset.sex===sx; b.classList.toggle('active',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  }catch(_){}
  try{
    const tr = (typeof faithTradition==='function') ? faithTradition() : null;
    const fv = document.getElementById('settings-faith-value');
    if(fv) fv.textContent = (tr && typeof FAITHS!=='undefined' && FAITHS[tr] && FAITHS[tr].label) || '';
  }catch(_){}
}

function initSettingsTab(){
  try{ if(typeof renderLockRow==='function') renderLockRow(); }catch(_){}
  try{ renderHapticsRow(); }catch(_){}
  // One source of truth for this copy — see RAFFLE_ACTIVE.
  try{ const _rl=document.getElementById('feedback-raffle-line'); if(_rl && typeof _raffleCopy==='function') _rl.textContent=_raffleCopy('card'); }catch(_){}
  // Honest beta framing on web only — inside the native app it's not a beta, so hide it.
  // Same gate, same reason as the support card below: what is fine on the web is a 3.1.1 problem in
  // the App Store build.
  try{ const sc=document.getElementById('support-card'); if(sc) sc.style.display = (typeof isNativeApp==='function' && isNativeApp()) ? 'none' : ''; }catch(_){}
  // A GUEST IS NOT IN AN ACCOUNT. This note says everything is "real and saved to your account" —
  // true for a signed-in web user, and the exact opposite of a guest's situation: their work lives
  // in this browser and clearing it loses the lot. Settings is the one screen that could warn them
  // and it was reassuring them instead. Swapped rather than hidden, because the warning is the
  // useful half — and it carries the way out.
  try{ const bn=document.getElementById('beta-web-note');
    if(bn){
      const _native = (typeof Notify!=='undefined' && Notify.isNative());
      const _guest = (typeof isGuest==='function') && isGuest();
      bn.style.display = _native ? 'none' : 'block';
      // BOTH WAYS. The guest copy was assigned with no else, and the signed-in wording lives only in
      // static markup this assignment has already destroyed — so the person the guest-to-account flow
      // was built for (guest door, Feeling Door, "Keep this →", account made) opened Settings and was
      // told their new account does not exist. proceedAfterAuth does not reload the page, so the stale
      // copy is re-asserted on every Settings open for the rest of the session.
      bn.innerHTML = _guest
        ? '<div class="card-title">You are here as a guest.</div><p class="card-body">Everything you have done is real and it is saved \u2014 but only in this browser, on this device. Clearing your browser data, or picking up another phone, loses it. Making an account keeps it and carries it with you.</p>'
        : '<div class="card-title">You\u2019re on the ToTry beta</div><p class="card-body">This is the web version \u2014 everything here is real and saved to your account.</p>';
    } }catch(_){}
  // AND THE WAY OUT IT TALKS ABOUT. The card above says an account "keeps it and carries it with you",
  // and enterAsGuest() tells every guest to "add an account any time" \u2014 but no row in Settings did it.
  // Its own block, and NOT gated on native like the card is: the card is hidden in the App Store build
  // because "beta" is a 3.1.1 problem there, and a guest's work is exactly as local on a phone.
  try{ const kr=document.getElementById('settings-keep-row'); if(kr) kr.style.display=((typeof isGuest==='function') && isGuest()) ? '' : 'none'; }catch(_){}
  // Reflect the CURRENT faith level when Settings opens — it was only highlighted on click, so on
  // open neither option looked selected (that's the "faith level looks messed up"). Now it's clear.
  // The two faith pickers are pick-one lists: the choice in force carries .active, which shows its
  // checkmark. They used to be painted with an inline border colour and fill, which only this code knew.
  try{ const fl=(typeof faithLevel==='function')?faithLevel():'full'; document.querySelectorAll('.faith-opt').forEach(b=>{ const on=b.dataset.faith===fl; b.classList.toggle('active',on); b.setAttribute('aria-pressed',on?'true':'false'); }); }catch(_){}
  try{ const tr=(typeof faithTradition==='function')?faithTradition():'secular'; document.querySelectorAll('.faithtr-opt').forEach(b=>{ const on=b.dataset.tr===tr; b.classList.toggle('active',on); b.setAttribute('aria-pressed',on?'true':'false'); }); }catch(_){}
  try{ renderSettingsSummaries(); }catch(_){}
  const n=document.getElementById('settings-name-display');if(n)n.textContent=ls('totry_name')||'Not set';
  // Signed-in email — was stuck on "Loading..." because nothing populated it.
  const emailEl=document.getElementById('settings-email-display');
  if(emailEl){
    if(currentUser && currentUser.email){ emailEl.textContent = currentUser.email; }
    else if(sb && sb.auth){
      emailEl.textContent = 'Not signed in';
      sb.auth.getSession().then(({data})=>{
        if(data && data.session && data.session.user){ currentUser = data.session.user; emailEl.textContent = data.session.user.email; }
      }).catch(()=>{ emailEl.textContent = 'Not signed in'; });
    } else { emailEl.textContent = 'Not signed in'; }
  }
  const s=document.getElementById('settings-start-date');
  if(s){
    const override=ls('totry_journey_start');
    const st=override||ls('totry_start');
    if(st){
      // A trailing row value, so the short date: 'Friday 10 April 2026' truncated to 'Friday 10 A…'.
      s.textContent=new Date(st).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})+(override?' (custom)':'');
    }
  }
  const dc=document.getElementById('settings-day-count');if(dc)dc.textContent='Day '+getDayCount();
  try{ renderAffirmList(); }catch(e){ console.warn('[settings] renderAffirmList', e); }
  try{ renderWinsLog(); }catch(e){ console.warn('[settings] renderWinsLog', e); }
  try{ const strat=ls('totry_debt_strategy')||'snowball';setDebtStrategy(strat); }catch(e){ console.warn('[settings] setDebtStrategy', e); }
  
  // Load preferences into selects
  const curSel = document.getElementById('settings-currency');
  if(curSel) curSel.value = ls('totry_currency') || 'AUD';
  const wuSel = document.getElementById('settings-weight-unit');
  if(wuSel) wuSel.value = ls('totry_weight_unit') || 'kg';
  const duSel = document.getElementById('settings-distance-unit');
  if(duSel) duSel.value = ls('totry_distance_unit') || 'km';
  const themeSel = document.getElementById('settings-theme');
  if(themeSel) themeSel.value = ls('totry_theme') || 'system';
  
  // Populate year-review dropdown
  const yrSel = document.getElementById('year-review-select');
  if(yrSel){
    const startYear = new Date(ls('totry_start') || Date.now()).getFullYear();
    const currentYear = new Date().getFullYear();
    yrSel.innerHTML = '';
    for(let y = currentYear; y >= startYear; y--){
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      yrSel.appendChild(opt);
    }
  }
  
  // Reminder times live in totry_push_prefs and are rendered by the reminders card itself
  // (renderPushSetting → #push-time-morning / #push-time-evening, saved by savePushTimes). This used to
  // restore them from `totry_reminder_times` — a key nothing has ever written — into #notif-morning /
  // #notif-evening, ids that were replaced when that card became dynamic. Both reads were guarded, so it
  // silently did nothing; the harm was the false trail it left about where a person's times are kept.
  
  // Apply theme on load
  applyTheme(ls('totry_theme') || 'system');
  if(typeof updateSynthesisCount === 'function') updateSynthesisCount();
  if(typeof renderActivityHeatmap === 'function') renderActivityHeatmap();
  
  // Dev-only: show usage stats card ONLY for the developer account.
  // Hard gate — even if init runs before currentUser loads, default is hidden.
  if(typeof checkDevPanelVisibility === 'function') checkDevPanelVisibility();
}

// THE DEV GATE, AS ONE PREDICATE (v676). The list lived inside checkDevPanelVisibility; the on-device
// check asks the same question again when it is tapped (a card shown by an earlier call is not a gate),
// so it is one function rather than a second copy of the list.
function isDevAccount(){
  // +studio is a plus-address: it delivers to the same inbox but is a DIFFERENT ToTry account with
  // no real data in it. That is the account tutorials get filmed on, so a real vice, a real debt
  // figure or a real journal entry can never end up in a frame.
  const DEV_EMAILS = ['alfredjohn200101@gmail.com','alfredjohn200101@yahoo.com','alfredjohn200101+studio@gmail.com'];
  try{
    const userEmail = (currentUser?.email || '').toLowerCase().trim();
    return !!userEmail && DEV_EMAILS.includes(userEmail);
  }catch(_){ return false; }
}
// Dev panel gate — called on every settings open AND on auth state change
function checkDevPanelVisibility(){
  const usageCard = document.getElementById('usage-stats-card');
  const demoCard = document.getElementById('demo-mode-card');
  const isDev = isDevAccount();
  if(usageCard){
    usageCard.style.display = isDev ? 'block' : 'none';
    if(isDev && typeof renderUsageStats === 'function') renderUsageStats();
  }
  if(demoCard){ demoCard.style.display = isDev ? 'block' : 'none'; }
  const modCard = document.getElementById('moderation-card');
  if(modCard){
    modCard.style.display = isDev ? 'block' : 'none';
    if(isDev && typeof loadPendingSubmissions === 'function') loadPendingSubmissions();
  }
  // The on-device check reaches Apple's model through the iPhone app and nowhere else, so it is shown
  // only there; runOnDeviceCheck() asks both questions again when it is tapped.
  const odCard = document.getElementById('ondevice-check-card');
  if(odCard){ odCard.style.display = (isDev && typeof isNativeApp === 'function' && isNativeApp()) ? 'block' : 'none'; }
}
// ── DEMO DATA SEED (for the dedicated test/recording account) ─
// Writes a content-grade, "relatable struggle, winning now" dataset into THIS account so every
// screen is camera-ready. No backup/restore — meant for a dedicated test account that holds it.
// Persona: ~90 days in, heavy early slips, clean and climbing now; weight trending down; varied
// training; debt shrinking; net worth rising. Built to look alive and aspirational-but-believable.
// \u2500\u2500 DEMO MODE SAFETY \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// The dev panel is gated by DEV_EMAILS \u2014 which is Alfy's REAL account, because it has to be. So the
// "Load demo data" button appears while he is signed in as himself, one confirm away from replacing
// ninety-odd days of his own life with a persona called Alex. The old note said "no swap/restore,
// meant for a dedicated test account", but nothing enforced that, and the failure is unrecoverable:
// local data gone, and then pullFromCloud MERGES the demo values with his real cloud rows (arrays
// union, newer scalars win) and the next edit pushes the franken-state back up.
//
// So demo mode is now reversible and cannot touch the cloud:
//   1. snapshot every key locally BEFORE writing anything, and download a JSON backup as well
//   2. hard-disable sync for the duration, so no fake row can ever reach his account
//   3. an unmissable banner, because the real danger is forgetting which data you are looking at
//   4. one tap to put his real life back
const DEMO_SNAP = 'totry_demo_snapshot';
const DEMO_FLAG = 'totry_demo_mode';
function inDemoMode(){ try{ return localStorage.getItem(DEMO_FLAG)==='1'; }catch(_){ return false; } }
function _demoSnapshot(){
  try{
    const snap={};
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(typeof k==='string' && k.indexOf('totry_')===0 && k!==DEMO_SNAP && k!==DEMO_FLAG){
        snap[k]=localStorage.getItem(k);
      }
    }
    localStorage.setItem(DEMO_SNAP, JSON.stringify(snap));
    return Object.keys(snap).length;
  }catch(_){ return -1; }
}
async function exitDemoMode(){
  if(!inDemoMode()){ showToast('Not in demo mode','Nothing to restore.'); return; }
  if(!(await askConfirm('Restore your real data and clear the demo dataset?'))) return;
  try{
    const raw=localStorage.getItem(DEMO_SNAP);
    const snap=raw?JSON.parse(raw):null;
    if(!snap){ tellUser('Nothing was changed', 'The snapshot is missing \u2014 NOT clearing anything, so nothing else can be lost. Restore from your downloaded backup file instead (Settings \u2192 Your data \u2192 Restore).'); return; }
    // Remove demo keys, then put the real ones back exactly as they were.
    const kill=[];
    for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i);
      if(typeof k==='string' && k.indexOf('totry_')===0 && k!==DEMO_SNAP && k!==DEMO_FLAG) kill.push(k); }
    kill.forEach(k=>{ try{ localStorage.removeItem(k); }catch(_){} });
    Object.keys(snap).forEach(k=>{ try{ localStorage.setItem(k, snap[k]); }catch(_){} });
    localStorage.removeItem(DEMO_SNAP);
    localStorage.removeItem(DEMO_FLAG);
    try{ const _h=document.querySelector('.hdr'); if(_h) _h.style.paddingTop = _h.dataset._padWas || '';
         const _b=document.getElementById('demo-mode-banner'); if(_b) _b.remove(); }catch(_){}
    try{ syncEnabled = true; }catch(_){}
    showToast('Your data is back','Demo dataset cleared and syncing again. Reloading.');
    setTimeout(function(){ location.reload(); }, 900);
  }catch(e){ tellUser('Restore failed', (e&&e.message||e)+'\n\nNothing was cleared. Use your downloaded backup file.'); }
}
function _demoBanner(){
  try{
    let b=document.getElementById('demo-mode-banner');
    if(!inDemoMode()){ if(b) b.remove(); return; }
    if(!b){
      b=document.createElement('div'); b.id='demo-mode-banner';
      b.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;background:#7a2e2e;color:#fff;'+
        // DM Mono was the last live font-family naming a face this app stopped shipping, so it rendered
        // in the system monospace. Dev-only (#demo-mode-card is data-dev-only and gated on DEV_EMAILS),
        // so nobody shipped a broken screen — the cost was that a sweep for the dropped face kept
        // finding a live hit. 11px, not 9: this is a dev banner rather than a chart annotation, and
        // the two decided exceptions to the 13px floor are the tab bar and chart labels, not this.
        'font-family:var(--font-text);font-size:11px;letter-spacing:0.07em;text-transform:uppercase;'+
        'padding:6px 10px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 2px 14px rgba(0,0,0,.4)';
      b.innerHTML='<span>'+svgIcon("film")+' Demo data \u00b7 sync off</span>'+
        '<button onclick="exitDemoMode()" style="background:#fff;color:#7a2e2e;border:none;border-radius:100px;'+
        'padding:4px 10px;font-family:inherit;font-size:var(--t-micro);text-transform:uppercase;letter-spacing:0.01em;cursor:pointer;white-space:nowrap">Restore</button>';
      document.body.appendChild(b);
      // Give the header enough top padding to clear the banner, so it never clips the wordmark or the
      // day counter — both in shot on almost every tutorial. It has to be the HEADER and not the body:
      // .app is a fixed 100dvh flex column, so padding the body would just push the tab bar off-screen.
      try{
        const h=document.querySelector('.hdr');
        if(h){ const bh=Math.ceil(b.getBoundingClientRect().height);
               h.dataset._padWas = h.style.paddingTop || '';
               h.style.paddingTop = 'calc(var(--st) + 14px + '+bh+'px)'; }
      }catch(_){}
    }
  }catch(_){}
}

async function loadDemoData(){
  if(inDemoMode()){ showToast('Already in demo mode','Restore your real data first (red bar at the bottom).'); return; }
  if(!(await askConfirm('Load the camera-ready demo dataset?\n\nYour real data is snapshotted first and a backup file is downloaded, syncing is switched OFF so nothing fake can reach your account, and one tap puts everything back.\n\nContinue?'))) return;
  // Belt: the in-browser snapshot. Braces: a file on disk, in case the browser store is ever cleared.
  const n=_demoSnapshot();
  if(n < 0){ tellUser('Nothing was changed', 'Could not snapshot your current data, so I have not touched anything. Nothing was changed.'); return; }
  try{ if(typeof exportFullBackup==='function') exportFullBackup(); }catch(_){}
  try{ syncEnabled = false; }catch(_){}                 // nothing fake may ever reach the cloud
  try{ localStorage.setItem(DEMO_FLAG,'1'); }catch(_){}
  const now = new Date();
  const iso = d => d.toISOString();
  const dayAgo = n => new Date(now.getTime() - n*86400000);
  const auKey = d => dayKeyOf(d);
  // Identity / journey (~92 days in)
  ls('totry_name','Alex');
  ls('totry_identity','I am becoming a person who keeps their promises, even to themselves.');
  ls('totry_why','For my future family, and the man I know God made me to be.');
  ls('totry_season','Building');
  ls('totry_journey_start', iso(dayAgo(92)));
  ls('totry_start', iso(dayAgo(92)));
  ls('totry_onboarded', true);
  ls('totry_firstrun_dismissed', true);
  ls('totry_partner', true);
  // Vices: the comeback. Lust — long clean streak now, but real slips early. Doomscroll — recovering.
  ls('totry_v',[
    {n:'Lust',t:'Late nights, alone, phone in hand',w:54,total:54,relapseCount:7,startDate:iso(dayAgo(23)),lastWin:iso(dayAgo(0)),urgelog:[]},
    {n:'Doomscrolling',t:'First thing in the morning, in bed',w:38,total:38,relapseCount:11,startDate:iso(dayAgo(4)),lastWin:iso(dayAgo(0)),urgelog:[]},
  ]);
  ls('totry_ms',['d7','d14','d30','d60','w1','w10','w25','w50']); // milestones already earned
  // Habits — strong recent week
  ls('totry_h',[
    {n:'Morning ritual done',d:[1,1,1,1,1,0,1]},
    {n:'No vice today',d:[1,1,1,0,1,1,1]},
    {n:'Prayer / scripture',d:[1,1,0,1,1,1,1]},
    {n:'Gym session',d:[1,0,1,1,0,1,1]},
    {n:'Hit nutrition goal',d:[1,1,1,0,1,1,1]},
    {n:'Evening check-in',d:[1,1,1,1,0,1,1]},
  ]);
  // Training — varied, recent, so the unified card + pace trend both fire on camera.
  const W = [];
  // 5 indoor walks getting FASTER over 3 weeks (pace trend: improving)
  [ [21,60,3000,104],[18,58,3050,103],[15,56,3000,101],[12,54,3000,100],[1,52,3050,99] ].forEach((x,i)=>{
    W.push({id:'demo_w'+i,source:'manual',type:'Indoor Walk',durationMinutes:x[1],distance:x[2],calories:Math.round(x[2]*0.115),averageHeartRate:x[3],exercises:[],ts:iso(dayAgo(x[0]))});
  });
  W.push({id:'demo_c1',source:'manual',type:'Indoor Cycle',durationMinutes:30,calories:405,averageHeartRate:128,exercises:[],ts:iso(dayAgo(0))});
  W.push({id:'demo_p1',source:'hevy',type:'Push Day',splitFocus:'Push',exercises:[{name:'Bench Press'},{name:'Overhead Press'},{name:'Dips'}],volume:4350,completedSets:16,durationMinutes:58,ts:iso(dayAgo(1))});
  W.push({id:'demo_pl1',source:'hevy',type:'Pull Day',splitFocus:'Pull',exercises:[{name:'Deadlift'},{name:'Rows'},{name:'Pulldowns'}],volume:5100,completedSets:15,durationMinutes:61,ts:iso(dayAgo(3))});
  W.push({id:'demo_l1',source:'hevy',type:'Leg Day',splitFocus:'Legs',exercises:[{name:'Squat'},{name:'RDL'},{name:'Leg Press'}],volume:6200,completedSets:14,durationMinutes:64,ts:iso(dayAgo(5))});
  ls('totry_workouts', W);
  ls('totry_calorie_burns',{[auKey(dayAgo(0))]:405,[auKey(dayAgo(1))]:351,[auKey(dayAgo(12))]:345});
  // Weight — visibly down over the journey
  ls('totry_body',[
    {date:auKey(dayAgo(0)),ts:iso(dayAgo(0)),weight:82.1,bf:0},
    {date:auKey(dayAgo(10)),ts:iso(dayAgo(10)),weight:83.4,bf:0},
    {date:auKey(dayAgo(24)),ts:iso(dayAgo(24)),weight:84.9,bf:0},
    {date:auKey(dayAgo(45)),ts:iso(dayAgo(45)),weight:86.7,bf:0},
    {date:auKey(dayAgo(70)),ts:iso(dayAgo(70)),weight:88.5,bf:0},
    {date:auKey(dayAgo(90)),ts:iso(dayAgo(90)),weight:90.2,bf:0},
  ]);
  ls('totry_body_goal', 80);
  ls('totry_height', 180);
  // Money — debt shrinking, net worth climbing, family target met, honest poker
  ls('totry_f',{d:[{n:'Credit card',t:4000,p:2600,due:''},{n:'Car loan',t:12000,p:5200,due:''}], u:0, i:0});
  ls('totry_payments',[{amt:300,ts:iso(dayAgo(5)),date:iso(dayAgo(5)),debt:'Credit card'},{amt:250,ts:iso(dayAgo(20)),date:iso(dayAgo(20)),debt:'Car loan'},{amt:300,ts:iso(dayAgo(35)),date:iso(dayAgo(35)),debt:'Credit card'}]);
  ls('totry_bills',[{id:1,name:'Rent',amount:1800,due:iso(dayAgo(-9)),paid:false},{id:2,name:'Gym',amount:60,due:iso(dayAgo(-3)),paid:false}]);
  ls('totry_budgets',{'Food':600,'Going out':300});
  ls('totry_assets',[{id:1,name:'Savings',value:8400},{id:2,name:'Super',value:21000},{id:3,name:'Car',value:9000}]);
  ls('totry_family_contrib',[{id:1,amount:500,note:'monthly help',date:iso(dayAgo(2))},{id:2,amount:500,note:'monthly help',date:iso(dayAgo(33))},{id:3,amount:200,note:'groceries',date:iso(dayAgo(48))}]);
  ls('totry_family_target',{amount:500,dueDay:1});
  ls('totry_poker_sessions',[{id:1,buyin:100,cashout:285,net:185,note:'home game',date:iso(dayAgo(6))},{id:2,buyin:150,cashout:0,net:-150,note:'casino',date:iso(dayAgo(19))},{id:3,buyin:100,cashout:140,net:40,note:'home game',date:iso(dayAgo(40))}]);
  // Reflections that read well on camera
  ls('totry_mornings',[
    {ts:iso(dayAgo(0)),gratitude:'Woke up before the alarm. Clear head. Grateful for another clean morning.',intention:'Train legs, stay off the phone till after prayer, be present with family tonight.'},
    {ts:iso(dayAgo(1)),gratitude:'A hard conversation that went better than I feared.',intention:'Lead with patience today.'},
  ]);
  ls('totry_evenings',[{date:dayAgo(0).toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'}),day:92,rating:4,win:'Said no to the late-night scroll and read instead.',release:'The frustration from work — handing it over.',tasks:['Call mum','Meal prep'],ts:iso(dayAgo(0))}]);
  ls('totry_examens',[
    {ts:iso(dayAgo(0)),answers:['Grateful for discipline today','Felt God in the quiet this morning','I was impatient at lunch','Tomorrow: more patience, less reaction','Lord, thank you for carrying me this far']},
    {ts:iso(dayAgo(1)),answers:['Grateful for my family','Noticed peace after prayer','Slipped on the phone before bed','Tomorrow: phone out of the bedroom','Help me keep this promise']},
  ]);
  ls('totry_journal',[{ts:iso(dayAgo(0)),text:'92 days ago I couldn\u2019t go three days. Today the streak feels normal. Not because it\u2019s easy \u2014 because I stopped doing it alone.'}]);
  ls('totry_prayers',[{ts:iso(dayAgo(1)),text:'For patience with the people I love, and strength to keep the promises I\u2019ve made.'}]);

  // \u2500\u2500 EVERYTHING BUILT SINCE THIS SEEDER WAS WRITTEN \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  // The dataset above stopped at v~250 and covered 30 keys. Twenty-three were missing, and the
  // omissions were exactly the features worth filming \u2014 most painfully totry_nutlog, so the food
  // diary, the most visual screen in the whole app, recorded as an empty plate. A tutorial of an
  // empty feature is worse than no tutorial. Everything below exists so every tab films alive.

  // FOOD \u2014 14 days of real meals, so the diary, the macro rings, the by-meal split, the weekly
  // digest, adaptive TDEE and "copy yesterday" all have something to show.
  (function(){
    const MEALS=[
      [['Greek yoghurt, berries, honey',320,24,38,6,'1 bowl','breakfast'],['Chicken, rice, broccoli',620,52,68,12,'1 plate','lunch'],['Salmon, potatoes, salad',680,46,52,28,'1 plate','dinner'],['Protein shake',180,30,6,2,'1 scoop','snack']],
      [['Three eggs on sourdough',420,26,32,20,'2 slices','breakfast'],['Beef burrito bowl',740,48,72,26,'1 bowl','lunch'],['Stir-fry with tofu',560,32,64,18,'1 plate','dinner'],['Apple and peanut butter',210,7,24,11,'1 serve','snack']],
      [['Oats, banana, whey',480,34,66,9,'1 bowl','breakfast'],['Tuna salad wrap',520,42,44,18,'1 wrap','lunch'],['Roast chicken and veg',700,58,48,26,'1 plate','dinner']],
    ];
    const log={};
    for(let i=0;i<14;i++){
      const d=dayAgo(i); const k=auKey(d); const set=MEALS[i%MEALS.length];
      log[k]=set.map(function(m,j){
        const t=new Date(d); t.setHours(8+j*4, 15, 0, 0);
        return {id:'demo_f'+i+'_'+j, name:m[0], cal:m[1], pro:m[2], carb:m[3], fat:m[4],
                serving:m[5], qty:1, meal:m[6], ts:t.toISOString()};
      });
    }
    ls('totry_nutlog', log);
  })();
  // _ts, like every real save writes. Without it the app classes this target as "not personalised"
  // and shows the demo persona — 92 days in — a strip reading "your target is a generic starting
  // point", which is both wrong about them and the first thing in frame when the food tab is filmed.
  ls('totry_nut_goals',{cal:2600,pro:180,_ts:dayAgo(88).getTime()});
  ls('totry_nut_macros',{carb:280,fat:80});
  ls('totry_water',{[auKey(dayAgo(0))]:2100});
  ls('totry_water_goal',3000);
  ls('totry_recent_foods',[
    {name:'Chicken breast',cal:165,pro:31,carb:0,fat:3.6,serving:'100g'},
    {name:'Jasmine rice, cooked',cal:130,pro:2.7,carb:28,fat:0.3,serving:'100g'},
    {name:'Whey protein',cal:120,pro:24,carb:3,fat:1.5,serving:'1 scoop'},
  ]);

  // THE FIGHT'S REAL HISTORY \u2014 this is what teaches the risk window, the hard hour, the patterns
  // panel and the reach-out. Without it every pattern surface says "not enough logged moments yet".
  (function(){
    const fl=[]; const TRIG=['bored','tired','alone','stressed','scrolling in bed'];
    for(let i=1;i<=40;i++){
      const d=dayAgo(i);
      d.setHours(i%4===0?23:(i%3===0?22:21), 20, 0, 0);          // clusters at night \u2192 a learnable window
      fl.push({vice:'Lust', ts:iso(d), won:(i%5!==0), trigger:TRIG[i%TRIG.length]});
    }
    for(let i=1;i<=18;i++){
      const d=dayAgo(i); d.setHours(7,10,0,0);                    // morning-in-bed cluster
      fl.push({vice:'Doomscrolling', ts:iso(d), won:(i%3!==0), trigger:'first thing in the morning'});
    }
    ls('totry_fight_log', fl);
  })();
  ls('totry_moments_won',[
    {v:'Lust', ts:iso(dayAgo(0)), kind:'urge'},
    {v:'Doomscrolling', ts:iso(dayAgo(1)), kind:'urge'},
    {v:'Lust', ts:iso(dayAgo(2)), kind:'urge'},
  ]);
  ls('totry_wins',[
    {text:'Defeated an urge to lust \u2014 chose who I\u2019m becoming.', ts:iso(dayAgo(0)), date:auKey(dayAgo(0)), source:'vice'},
    {text:'Put the phone in the kitchen before bed.', ts:iso(dayAgo(1)), date:auKey(dayAgo(1)), source:'manual'},
    {text:'Trained when I did not feel like it.', ts:iso(dayAgo(2)), date:auKey(dayAgo(2)), source:'train'},
  ]);
  // totry_cravings has no writer in the real app — seeding it made a dead field look alive in the
  // one dataset anybody demos with, which is how it survived this long. Left unseeded deliberately.

  // The Fight's deeper tools, each with the person's OWN words in it \u2014 the ledger and the walk-back
  // are mirrored back at the threshold, so they need content or that moment shows nothing.
  (function(){
    const v=ls('totry_v')||[];
    if(v[0]){
      v[0].stage='ready';
      v[0].plan={why:'I want to be the same man alone at midnight as I am at noon.',
                 move:'Phone out of the room \u00b7 cold water \u00b7 ten slow breaths', updatedAt:Date.now()};
      v[0].cba={cost:'It steals the morning after, and it makes me quieter with the people I love.',
                free:'Clear-headed. Not hiding anything. Able to look my future wife in the eye.',
                ts:iso(dayAgo(20))};
      v[0].walkbacks=[{chain:'stayed up past midnight \u2192 took my phone to bed \u2192 told myself I\u2019d just check one thing \u2192 forty minutes gone',
                       catch:'Phone charges in the kitchen, not the bedroom.', ts:iso(dayAgo(18))}];
    }
    if(v[1]){
      v[1].stage='shaky';
      v[1].plan={why:'The first ten minutes of the day set the other fifteen hours.',
                 move:'Feet on the floor \u00b7 curtains open \u00b7 no phone until after prayer', updatedAt:Date.now()};
    }
    ls('totry_v', v);
  })();
  ls('totry_if_then',[
    {feeling:'restless', label:'Restless', action:'Ten minutes outside, no phone, no destination.', ts:iso(dayAgo(9))},
    {feeling:'lonely',   label:'Lonely',   action:'Text Dan. Not about anything \u2014 just text him.',  ts:iso(dayAgo(14))},
  ]);
  ls('totry_toolkit',{seen:{wave:iso(dayAgo(11)), defuse:iso(dayAgo(7)), halt:iso(dayAgo(3))},
                      myLine:'A craving is a wave, not an order. I am allowed to let it pass without obeying it.'});

  // BODY \u2014 sleep, steps and water, so the readiness read and the whole-person brief are real.
  (function(){
    const tr={};
    const SL=[7.5,6.2,8.1,7.0,5.4,7.8,8.0,6.9,7.4,7.1,6.0,7.6,8.2,7.3];
    for(let i=0;i<14;i++){ tr[auKey(dayAgo(i))]={sleep:SL[i], steps:6200+((i*937)%5200), water:1600+((i*311)%1500)}; }
    ls('totry_trackers', tr);
    ls('totry_today_steps', 8420);
  })();
  ls('totry_step_goal',10000); ls('totry_sleep_goal',8);

  // MONEY \u2014 transactions are what make subscription auto-detection and the balance sheet demo-able.
  (function(){
    const tx=[]; let id=0;
    for(let m=0;m<5;m++){                                        // a real monthly rhythm
      tx.push({id:'d'+(id++),type:'expense',amount:22.99,note:'NETFLIX.COM',       ts:iso(dayAgo(m*30+3))});
      tx.push({id:'d'+(id++),type:'expense',amount:12.99,note:'SPOTIFY P1DE4B',    ts:iso(dayAgo(m*30+8))});
      tx.push({id:'d'+(id++),type:'expense',amount:59.00,note:'FITNESS FIRST DD',  ts:iso(dayAgo(m*30+1))});
      tx.push({id:'d'+(id++),type:'income', amount:3200,  note:'SALARY',            ts:iso(dayAgo(m*30+15))});
    }
    [88.20,143.55,61.10,102.40,37.85,74.20].forEach(function(a,i){
      tx.push({id:'g'+(id++),type:'expense',amount:a,note:'WOOLWORTHS METRO',ts:iso(dayAgo(i*5+2))});
    });
    [18.50,22.00,15.75].forEach(function(a,i){
      tx.push({id:'e'+(id++),type:'expense',amount:a,note:'UBER EATS',ts:iso(dayAgo(i*11+4))});
    });
    ls('totry_transactions', tx);
  })();
  ls('totry_subscriptions',[]);                                   // left empty so DETECTION is what shows
  // totry_goals is a MAP of period key → text (the Goals screen); this line used to write a money goal
  // here as an ARRAY, so the Goals screen read nothing and a goal set on camera vanished on save while
  // the toast said "Saved". The money goal goes where its shape belongs, and this key gets real goals.
  ls('totry_finance_goals',[{id:1,name:'Emergency fund',target:5000,current:2150,created:iso(dayAgo(60)),priority:1}]);
  ls('totry_goals',{
    [getCurrentPeriodKey('yearly')]: 'Debt-free, and the same man alone at midnight as I am at noon.',
    [getCurrentPeriodKey('weekly')]: 'Train four times.\nPhone charges in the kitchen every night.\nCall Mum on Sunday.',
  });
  ls('totry_giving',[
    {id:1,amount:120,kind:'tithe',to:'Parish',        ts:iso(dayAgo(4))},
    {id:2,amount:50, kind:'alms', to:'Vinnies',       ts:iso(dayAgo(26))},
  ]);
  ls('totry_giving_pledge',{pct:10});

  // SOUL + PEOPLE \u2014 the threads, the plans, the values, the people he carries.
  ls('totry_read_plans',{ pull:{d:4,tr:'christianity',ts:iso(dayAgo(2)),done:false},
                          fear:{d:7,tr:'christianity',ts:iso(dayAgo(21)),done:true} });
  ls('totry_values',{v:['Honesty','Discipline','Family','Faith','Courage'],
                     why:'Because the man I want to be is decided in the small hours, not the big ones.',
                     ts:iso(dayAgo(30))});
  ls('totry_blessings',[{ts:iso(dayAgo(1)),reach:'Dad',faith:'christianity'},
                        {ts:iso(dayAgo(6)),reach:'Dan',faith:'christianity'}]);
  ls('totry_your_few',[{name:'Mum',note:''},{name:'Dad',note:''},{name:'Dan',note:'oldest mate'},{name:'Fr. Peter',note:''}]);
  ls('totry_reachouts',[{name:'Dan',ts:iso(dayAgo(5))},{name:'Mum',ts:iso(dayAgo(12))}]);
  ls('totry_promises',[
    {id:1,text:'Phone stays out of the bedroom.',to:'myself',status:'kept',  created:iso(dayAgo(18))},
    {id:2,text:'Call Mum every Sunday.',         to:'Mum',   status:'kept',  created:iso(dayAgo(40))},
  ]);
  ls('totry_tgt',{[auKey(dayAgo(0))]:{a:'Trained even though I was flat.',b:'Read instead of scrolling at night.',
                                      c:'Dan called just to check in.',person:'Dan',told:false,ts:iso(dayAgo(0))}});
  ls('totry_feeling_wins',[{feeling:'restless',moved:'walk',ts:iso(dayAgo(0))},
                           {feeling:'lonely',moved:'reach out',ts:iso(dayAgo(3))}]);
  ls('totry_relationships',[{id:1,name:'Mum',lastContact:iso(dayAgo(3))},{id:2,name:'Dan',lastContact:iso(dayAgo(5))}]);

  // FIRST-RUN GATES A 92-DAY PERSON WOULD HAVE PASSED LONG AGO — a tour offer, a first-win banner, a
  // one-time Nourish note — so the persona does not look established everywhere except the surfaces
  // that gate on them.
  // totry_first_moment is the record of the first feeling they ever named, seeded so the persona has
  // a history rather than a blank. It does NOT gate the Feeling Door. This comment used to claim that
  // leaving it unset rendered a "two-option beginner stub" instead of the real door; that was measured
  // and is false — the door renders all ten feelings either way, to a brand-new person and a 92-day
  // one alike, which is right: meeting someone in their exact feeling matters most on day one.
  ls('totry_first_moment',{feeling:'restless', ts:iso(dayAgo(90))});
  ls('totry_tour_offered', true);
  ls('totry_first_win_done', true);
  ls('totry_nourish_care_shown', true);
  try{ localStorage.setItem('totry_home_depth_open','1'); }catch(_){}   // depth open, so Home films full

  if(typeof initApp === 'function') initApp();
  // Guarantee a VISIBLE app afterwards. initApp() alone does not reveal it, so if the auth overlay
  // happened to be up the person was left staring at a sign-in spinner with demo data silently loaded
  // behind it — the one thing that must never happen when the next action is "press record".
  try{ const ac=document.getElementById('auth-container'); if(ac) ac.style.display='none'; }catch(_){}
  try{ const ob=document.getElementById('onboard'); if(ob){ ob.classList.remove('active'); ob.style.display='none'; } }catch(_){}
  try{ document.querySelectorAll('.app').forEach(function(a){ a.classList.add('app-ready'); }); }catch(_){}
  if(typeof go === 'function') go('home');
  _demoBanner();
  haptic('success'); showToast('Demo data loaded','Camera-ready. Your real data is saved — the red bar puts it back.');
}

// ── GUIDED FEATURE TOUR (for tutorials) ───────────────────────
// Steps through the main tabs with a caption overlay, so you can screen-record a clean walkthrough.
// Interactive tour: each step navigates to a tab, spotlights a real element, and explains how to
// USE it. Steps with no `target` show a centered card (intro/outro). `tab` is the tab to open;
// `find` returns the element to highlight (a function so it runs after the tab is shown).
const TOUR_STEPS = [
  { tab:'home', title:'Welcome to ToTry', caption:'A 60-second walk through how it all fits together. Tap Next \u2014 or Skip anytime.' },
  { tab:'home', find:()=>document.getElementById('home-habit-list'),
    title:'Your daily habits', caption:'These are the things you\u2019re building \u2014 the last seven days at a glance. Workouts and prayer tick themselves when you log them; you tick the rest when you close the day.' },
  // WAS #home-quickwin-list, inside the depth fold — invisible to the only person this tour is
  // auto-offered to, so the caption was read over a dimmed screen with nothing in it. #home-woven
  // is always rendered and now sits third on Home, and it is the owner's own stated hook: "they
  // saw their whole life in one place". The fight still gets its own step on the Fight tab below.
  { tab:'home', find:()=>document.getElementById('home-woven'),
    title:'Your whole life, in one place', caption:'Your fight, your body, your spirit, your money \u2014 one line each, every one of them a door. This is the part no single-purpose app can do: what it says to you is shaped by all four at once.' },
  // The orb opens the FEELING DOOR, not the coach \u2014 orbTap() calls openFeelingDoor(). This step used
  // to call it "your AI coach, 24/7", which taught people the wrong thing about the single most
  // important action in the app. The Feeling Door IS the thesis: you come because you FEEL something.
  { tab:'home', find:()=>document.getElementById('need-talk-btn'),
    title:'The one button that matters', caption:'Tap this whenever you feel anything \u2014 restless, low, tempted, wired, ashamed. It asks what you\u2019re feeling, then moves you through it. This is the thing to open instead of your feed.' },
  { tab:'home', find:()=>document.getElementById('need-talk-btn'),
    title:'It knows your whole life', caption:'Whatever it says is shaped by everything else in here \u2014 how you slept, whether you trained, where the money is, how the week has gone in your fight. That is the part a single-purpose app cannot do.' },
  { tab:'nourish', find:()=>document.getElementById('nut-search-in'),
    title:'Log food in plain words', caption:'Just describe a meal \u2014 \u201c200g chicken, 1 cup rice\u201d or \u201cdinner out\u201d \u2014 and the AI works out the macros. Give exact amounts when you want it precise.' },
  { tab:'nourish', find:()=>document.getElementById('nut-gentle-toggle'),
    title:'Or turn the numbers off', caption:'If counting is the thing that hurt you, tap this. You still log food, you just never see a number \u2014 and the coach is told never to say one either.' },
  { tab:'fight', find:()=>document.getElementById('toolkit-card'),
    title:'Learn the tools before 11pm', caption:'Eight skills, two minutes each \u2014 urge surfing, defusion, HALT. Learn them while you\u2019re calm, so they\u2019re already yours in the moment. Free, and nothing to finish.' },
  // WAS #sub-detect, which renderMoneyGate keeps display:none until there are imported repeating
  // transactions — so on an empty Money tab this step spotlighted nothing. #money-gate IS the empty
  // state, and is what a new person is looking at. The caption no longer opens with "import a
  // statement" either: that is the largest ask in the app at the smallest amount of earned trust.
  { tab:'money', find:()=>document.getElementById('money-gate'),
    title:'Money, honestly', caption:'Log what you spend, name what you owe, and see what a habit actually costs you a year \u2014 the same habit you\u2019re fighting one tab over. Start with one number; it builds from there.' },
  { tab:'soul', title:'Faith, woven in \u2014 or not', caption:'A daily verse, the Examen, and prayer. It works for Christian, Muslim, Hindu, Buddhist and secular \u2014 Settings lets you choose, or dial faith all the way down. Nothing is forced on you.' },
  { tab:'reflect', title:'Close the day', caption:'Each evening: one win, one thing to release, tomorrow\u2019s priorities, ending in the Examen. You can edit it right up until midnight.' },
  { tab:'home', title:'It won\u2019t chase you', caption:'No streak held over your head, no guilt, no notifications begging you back. At most a few quiet check-ins a week, before your hardest hour \u2014 and you can turn even those off.' },
  { tab:'home', title:'Free, and built with care', caption:'No ads, no paywall \u2014 this was made to help, not to profit. The goal is to keep it free for as long as that\u2019s possible.' },
];
let _tourIdx = 0;
// Counts consecutive steps skipped for having no visible target, so a run of them cannot recurse
// to the end of the tour. Reset whenever a step actually renders.
let _tourSkips = 0;
// Onboarding trigger: brand-new users get the tour automatically on first Home view; people who
// were already signed in before the tour existed get a one-time gentle prompt. Either way, once
// they've been offered (and chosen), it never shows again.
function renderTourPrompt(){
  const card = document.getElementById('home-tour-prompt');
  if(!card) return;
  if(ls('totry_tour_offered')){ card.style.display='none'; return; }
  // Don't compete with the multi-day first-run onboarding card.
  // TWO GREETINGS STACKED ON THE VERY FIRST HOME VIEW. go('home') runs this BEFORE checkPreviewBanner,
  // which is what renders the first-run card — so on a new person's first Home the card still held its
  // static display:none, this read "not active", and "Welcome in." rendered under "Welcome. Let's set
  // the foundation". Two cards introducing the app, one above the other. Ask the card for its real
  // state first; renderFirstRun is idempotent, so running it twice per Home view costs nothing.
  if(typeof renderFirstRun==='function'){ try{ renderFirstRun(); }catch(_){ } }
  const firstRunActive = document.getElementById('firstrun-card')?.style.display === 'block';
  if(firstRunActive){ card.style.display='none'; return; }
  // Brand-new user (onboarded this session, barely any history): start the tour automatically once.
  // "There's a lot new in here" is written for somebody who was here BEFORE the tour existed. It was
  // gated on getDayCount() <= 1, so a newcomer on days 2 to 10 — or on day 1 with a journey start set
  // back to the day they quit (getDayCount honours that override and reads "Day 401") — was told the
  // app had changed around them. How long they have HAD the app is daysInstalled(), and it is the
  // first-run card's own ten-day window.
  const dayCount = (typeof daysInstalled==='function') ? daysInstalled()
    : (typeof getDayCount==='function') ? getDayCount() : 99;
  const brandNew = dayCount <= 10;
  if(brandNew){
    // Don't ambush someone with an 8-step tour the second they finish onboarding — that's the whole
    // cathedral before they've touched anything. Land them on the home (hero + the one next step),
    // and OFFER the tour gently. One clear thing first; the guided walk is one tap away if they want it.
    // The headline named its own family and set font-weight:700 on it. This face ships ONE roman
    // weight and font-synthesis is off globally, so the 700 declared an intention the font cannot
    // honour; .card-say is the role, and it already speaks in our face.
    // A SECOND WELCOME, OPENING WITH THE SAME SENTENCE. Inside this window the tour card only shows
    // once the first-run card has gone, and that card has already said "Welcome. Let's set the
    // foundation" and "Start wherever you feel something." So tapping its x (or finishing all four
    // steps, which dismisses it) brought up "Welcome in." over that same first line, on the next Home
    // view. Once the checklist has greeted them this card only offers the tour. "Welcome in." is kept
    // for the one path where nothing greeted them: renderFirstRun failed and its card never rendered.
    card.style.display='block';
    card.innerHTML = ls('totry_firstrun_dismissed')
      ? '<div class="card-say">A 60-second look around?</div>'+
        '<div class="card-body">How it all fits together, whenever you want it.</div>'
      : '<div class="card-say">Welcome in.</div>'+
        '<div class="card-body">Start wherever you feel something. Or, if you\u2019d rather, take a 60-second look at how it all fits together.</div>';
    card.innerHTML += '<div class="btn-row"><button class="btn" onclick="acceptTourPrompt()">Show me around</button>'+
      '<button class="btn" onclick="dismissTourPrompt()">I\u2019ll explore</button></div>';
    return;
  }
  // Returning user: gentle one-time offer.
  card.style.display='block';
  card.innerHTML='<div class="card-say">A quick look around?</div>'+
    '<div class="card-body">There\u2019s a lot new in here. Want a 60-second tour of how it all fits together?</div>'+
    '<div class="btn-row"><button class="btn" onclick="acceptTourPrompt()">Show me</button>'+
    '<button class="btn" onclick="dismissTourPrompt()">No thanks</button></div>';
}
function acceptTourPrompt(){ ls('totry_tour_offered', true); const c=document.getElementById('home-tour-prompt'); if(c)c.style.display='none'; if(typeof startFeatureTour==='function') startFeatureTour(); }
function dismissTourPrompt(){ ls('totry_tour_offered', true); const c=document.getElementById('home-tour-prompt'); if(c)c.style.display='none'; }
function startFeatureTour(){
  _tourIdx = 0; _tourSkips = 0;
  // Build the overlay layers once: a dimming backdrop with a "spotlight" hole, plus a tooltip card.
  let ov = document.getElementById('tour-overlay');
  if(!ov){
    ov = document.createElement('div');
    ov.id = 'tour-overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none';
    ov.innerHTML =
      '<div id="tour-spot" style="position:absolute;border-radius:var(--r);box-shadow:0 0 0 9999px rgba(0,0,0,0.78);transition:all 0.3s cubic-bezier(.4,0,.2,1);pointer-events:none;border:2px solid var(--go)"></div>'+
      '<div id="tour-card" style="position:absolute;left:16px;right:16px;background:var(--bg2);border-radius:var(--r);padding:16px;box-shadow:0 12px 40px rgba(0,0,0,0.6);pointer-events:auto;transition:top 0.3s,bottom 0.3s"></div>';
    document.body.appendChild(ov);
  }
  ov.style.display = 'block';
  renderTourStep();
}
function renderTourStep(){
  const ov = document.getElementById('tour-overlay');
  if(!ov) return;
  const step = TOUR_STEPS[_tourIdx];
  if(typeof go === 'function' && step.tab) go(step.tab);
  // Some targets live inside a collapsed section ("More of your day"), so the spotlight had nothing
  // to point at and the step silently fell back to a centred card — the tour talked about a thing the
  // viewer could not see. `prep` opens whatever needs opening first.
  if(typeof step.prep === 'function'){ try{ step.prep(); }catch(_){ } }
  const spot = document.getElementById('tour-spot');
  const card = document.getElementById('tour-card');
  // Give the tab a moment to render/layout, then find + spotlight the target element.
  setTimeout(()=>{
    let rect = null;
    if(step.find){
      try{
        const elTarget = step.find();
        if(elTarget && elTarget.scrollIntoView){ elTarget.scrollIntoView({block:'center', behavior:'instant'}); }
        if(elTarget && elTarget.getBoundingClientRect){
          const r = elTarget.getBoundingClientRect();
          if(r.width>0 && r.height>0) rect = r;
        }
      }catch(_){ }
    }
    // A STEP THAT POINTS AT NOTHING IS WORSE THAN NO STEP. `prep` above was written for exactly
    // this and cannot always win: step 3's target sits inside the depth fold, and
    // renderHomeDepthFold re-CLOSES that fold when day-1 progressive disclosure has hidden all of
    // its children — which is the state of the only person the tour is ever auto-offered to
    // (renderTourPrompt offers it in a newcomer's first days). So the person read "Your vices live here
    // … Tap one the moment you're tempted" over a dimmed screen with no hole in it. A step that
    // declares a target and cannot find one is skipped now, rather than narrated at nothing.
    if(step.find && !rect){
      if(_tourSkips < TOUR_STEPS.length && _tourIdx < TOUR_STEPS.length - 1){
        _tourSkips++; _tourIdx++; renderTourStep(); return;
      }
    }
    _tourSkips = 0;
    if(rect && spot){
      // Spotlight the element (with a little padding).
      const pad = 8;
      spot.style.display='block';
      spot.style.top = (rect.top - pad) + 'px';
      spot.style.left = (rect.left - pad) + 'px';
      spot.style.width = (rect.width + pad*2) + 'px';
      spot.style.height = (rect.height + pad*2) + 'px';
    } else if(spot){
      // No target → no hole; just dim the screen (centered card).
      spot.style.display='block';
      spot.style.top='50%'; spot.style.left='50%'; spot.style.width='0px'; spot.style.height='0px';
    }
    // Position the card: below the element if it's in the top half, above if in the bottom half;
    // centered when there's no target.
    if(card){
      if(rect){
        const vh = window.innerHeight || 700;
        if(rect.top < vh*0.5){ card.style.top = Math.min(rect.bottom + 18, vh-220) + 'px'; card.style.bottom='auto'; }
        else { card.style.bottom = (vh - rect.top + 18) + 'px'; card.style.top='auto'; }
      } else {
        card.style.top='50%'; card.style.bottom='auto'; card.style.transform='translateY(-50%)';
      }
      if(!rect){ card.style.transform='translateY(-50%)'; } else { card.style.transform='none'; }
      card.innerHTML =
        '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px">Tour \u00b7 '+(_tourIdx+1)+' of '+TOUR_STEPS.length+'</div>'+
        '<div style="font-family:var(--font-display);font-size:var(--t-xl);font-weight:700;color:var(--tx);margin-bottom:6px">'+step.title+'</div>'+
        '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6;margin-bottom:14px">'+step.caption+'</div>'+
        '<div style="display:flex;gap:8px;align-items:center">'+
          (_tourIdx>0?'<button class="btn subtle" onclick="tourPrev()" style="flex:1">Back</button>':'')+
          (_tourIdx<TOUR_STEPS.length-1
            ? '<button class="btn primary" onclick="tourNext()" style="flex:2;font-size:var(--t-base)">Next \u2192</button>'
            : '<button class="btn primary" onclick="endFeatureTour()" style="flex:2;font-size:var(--t-base)">Got it</button>')+
          '<button class="btn" onclick="endFeatureTour()" style="flex:0 0 auto;padding:10px 12px;background:none;border:none;color:var(--tx3);font-size:var(--t-sm)">Skip</button>'+
        '</div>';
    }
  }, step.tab ? 220 : 0);
}
function tourNext(){ if(_tourIdx < TOUR_STEPS.length-1){ _tourIdx++; renderTourStep(); } else { endFeatureTour(); } }
function tourPrev(){ if(_tourIdx > 0){ _tourIdx--; renderTourStep(); } }
function endFeatureTour(){ const ov=document.getElementById('tour-overlay'); if(ov) ov.style.display='none'; if(typeof go==='function') go('home'); }


// ── PREFERENCE HELPERS ───────────────────────────────────────
function savePref(key, value){
  ls(key, value);
}

// Apply theme — light mode swaps CSS variables for warm-on-cream palette
function applyTheme(theme){
  // APPLE-NATIVE APPEARANCE. The colours are CSS now — :root holds dark, and two blocks hold light (the
  // phone's own appearance, and an explicit choice). This function only says WHICH: it sets
  // data-theme="light" / "dark", or removes the attribute for "system" so prefers-color-scheme decides.
  // It used to paint twenty-odd tokens inline with setProperty, which is how --bg4 was forgotten for
  // years; a token that lives in one stylesheet block cannot be half-applied by a function.
  const root = document.documentElement;
  const t = (theme === 'light' || theme === 'dark') ? theme : 'system';
  // Clear anything an older build painted inline during this session, or it would outrank the CSS.
  ['bg','bg2','bg3','bg4','tx','tx2','tx3','bd','bd2'].forEach(function(n){ root.style.removeProperty('--'+n); });
  ['go','gr','re','bl','pu'].forEach(function(n){ ['','-bg','-bd'].forEach(function(x){ root.style.removeProperty('--'+n+x); }); });
  if(t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  // The status bar and the browser chrome follow the RESOLVED appearance, not the setting.
  const dark = t === 'dark' || (t === 'system' && !(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches));
  try{ const m = document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', dark ? '#000000' : '#F2F2F7'); }catch(_){ }
  // Mirror the choice where the native side can see it. ViewController.preferredStatusBarStyle reads
  // CapacitorStorage.totry_theme: "light" draws dark content, "dark" draws light content, and "system"
  // hands the decision back to the device — which is what a first-party app does.
  try{
    const P = (window.Capacitor && window.Capacitor.Plugins) || {};
    if(P.Preferences && P.Preferences.set) P.Preferences.set({ key:'totry_theme', value: t });
  }catch(_){ }
  // Following the system means following it LIVE: a phone that switches to dark at sunset should take
  // the meta colour with it. The CSS already moves on its own.
  try{
    if(window.matchMedia && !applyTheme._listening){
      applyTheme._listening = true;
      window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function(){
        if(!document.documentElement.hasAttribute('data-theme')) applyTheme('system');
      });
    }
  }catch(_){ }
}

// ── ACCOUNT DELETION ─────────────────────────────────────────
async function deleteAccount(){
  const confirm1 = await askConfirm('Delete your account permanently?\n\nThis will:\n• Sign you out\n• Delete ALL your data from the cloud\n• Clear everything on this device\n\nThis cannot be undone.');
  if(!confirm1) return;
  
  const confirm2 = await askText('Last chance', 'Type DELETE in capitals to confirm permanent account deletion:');
  if(confirm2 !== 'DELETE'){
    showToast('Cancelled', 'Your account is safe.');
    return;
  }
  
  // SIGNED OUT, NOTHING REACHES THE SERVER. Every server call below sits behind `sb && currentUser`, but
  // the confirm promises "Delete ALL your data from the cloud" and the success toast says "Account
  // deleted". Signed out, this wiped the device and claimed the account was gone while it sat untouched
  // on the server with their email on it. Say so instead, before they type DELETE.
  if(!(sb && currentUser)){
    const _local = Object.keys(localStorage).filter(function(k){ return k.indexOf('totry_') === 0; }).length;
    if(!(await askConfirm('You are signed out, so I cannot reach your account from here.\n\nI can clear all ' + _local +
                ' items on THIS DEVICE now, but your account and anything synced to it will still exist.\n\n' +
                'To delete the account itself: sign in first, then use this button again.\n\nClear this device anyway?'))) return;
    try{
      const keep = ['totry_theme'];
      Object.keys(localStorage).forEach(function(k){ if(k.indexOf('totry_') === 0 && keep.indexOf(k) === -1) localStorage.removeItem(k); });
    }catch(_){ }
    tellUser('This device is cleared', 'Your ACCOUNT was not deleted — I could not reach the server while signed out. Sign in and use Delete account again to remove it, or email totrybyaj@gmail.com and I will do it by hand.');
    setTimeout(function(){ location.reload(); }, 1200);
    return;
  }

  try{
    if(sb && currentUser){
      // Delete EVERY row that is tied to them, not just user_data. The confirm promises "delete ALL
      // your data from the cloud", and two tables were being left behind: push_subscriptions (keyed by
      // user_id, so a stale device row outlived the account) and feedback (which stores their email
      // address alongside whatever they wrote to me). app_events is deliberately left — it is keyed by a
      // random anon_id that is not the email and holds no content, so there is nothing there to identify.
      //
      // CHECK THE RESULT, DON'T ASSUME IT. supabase-js does NOT throw when a delete is refused — an RLS
      // policy that has no DELETE rule returns {error} (or silently affects zero rows) and resolves
      // normally. So try/catch caught nothing, the {error} was discarded, and the app said "Account
      // deleted" whether or not anything was. That is a false statement to the person, a broken promise
      // in the privacy policy, and an App Store 5.1.1(v) failure. Now every delete is verified and the
      // toast tells the truth.
      const _uid = currentUser.id, _email = currentUser.email || null;
      const _failed = [];
      const _del = async (table, col, val, label) => {
        try{
          const { error } = await sb.from(table).delete().eq(col, val);
          if(error){ _failed.push(label); console.warn('[delete] '+table+':', error); }
        }catch(e){ _failed.push(label); console.warn('[delete] '+table+':', e); }
      };
      await _del('user_data', 'user_id', _uid, 'your logged data');
      await _del('push_subscriptions', 'user_id', _uid, 'your notification registration');
      if(_email) await _del('feedback', 'email', _email, 'messages you sent me');
      // THE ACCOUNT ITSELF — the auth.users row, which is what holds their email address. Deleting rows
      // is not deleting an account: signing in with the same email returned the same user id, so the app
      // said "Account deleted" while the account was still there. That needs the service-role key, which a
      // browser must never hold, so it lives in the delete-user edge function
      // (supabase/functions/delete-user/index.ts). Must run BEFORE signOut — afterwards there is no JWT to
      // authorise it with. If it fails, or is not deployed yet, it joins _failed and the person is told the
      // truth rather than a comforting lie.
      // Two routes, because removing an auth.users row needs privileges a browser must never hold.
      // PREFERRED: delete_own_account(), a SECURITY DEFINER Postgres function. It takes no arguments and
      // can only ever delete auth.uid(), so there is no id for anyone to tamper with, and no service-role
      // key exists anywhere in the system. FALLBACK: the delete-user edge function, for a project whose
      // SQL role lacks rights on the auth schema. If neither answers, this joins _failed and the person is
      // told the truth instead of a comforting lie.
      let _acctGone = false;
      try{
        const { data, error } = await sb.rpc('delete_own_account');
        const r = Array.isArray(data) ? data[0] : data;
        if(!error && r && (r.ok === true || r === true)) _acctGone = true;
        else console.warn('[delete] delete_own_account:', error || r);
      }catch(e){ console.warn('[delete] delete_own_account threw:', e); }
      if(!_acctGone){
        try{
          const { data, error } = await sb.functions.invoke('delete-user');
          if(!error && data && data.ok) _acctGone = true;
          else console.warn('[delete] delete-user:', error || data);
        }catch(e){ console.warn('[delete] delete-user threw:', e); }
      }
      if(!_acctGone) _failed.push('your account itself (your email address and sign-in)');
      window.__deleteFailures = _failed;
      // Sign out
      try{ await sb.auth.signOut(); }catch(e){ console.warn('[delete] signOut failed:', e); }
    }
  }catch(e){
    console.error('[delete] error:', e);
  }
  
  // Wipe local
  // Keep theme so post-delete login isn't jarring, and keep the two device privacy refusals for the
  // reason in signOut(): they are about this phone, not the account being deleted, and inheriting
  // "do not send" fails safe. "Start fresh on this device" deliberately keeps NEITHER -- its copy
  // says it clears everything on this phone, and it asks twice.
  const keep = ['totry_theme', 'totry_ai_off', 'totry_no_metrics'];
  Object.keys(localStorage).forEach(k => {
    if(k.startsWith('totry_') && !keep.includes(k)) localStorage.removeItem(k);
  });
  
  const _f = window.__deleteFailures || [];
  if(_f.length){
    // Never claim a deletion that did not happen. Local data is gone either way, so say precisely what
    // is still on the server and give them a person to ask — that is the only honest move left here.
    tellUser('Wiped, but not everywhere', 'This device has been wiped and you are signed out.\n\nBut the server refused to delete:\n\n\u2022 '
      + _f.join('\n\u2022 ')
      + '\n\nI will not tell you it is gone when it is not. Email totrybyaj@gmail.com and I will delete it by hand '
      + 'and confirm to you. I am sorry \u2014 this is my bug, not something you did wrong.');
    showToast('Partly deleted', 'This device is wiped. Please email me about the rest.');
  } else {
    showToast('Account deleted', 'Goodbye. The door is always open.');
  }
  setTimeout(() => location.reload(), 1500);
}

// ── PRIVACY / TERMS ──────────────────────────────────────────
function showPrivacyPolicy(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>Privacy policy</h3>' +
    // Sentence case under the title. It was 11px caps in the third grey, and at phone width the one
    // line wrapped to two — the caps-that-wrap shape, on the page a reviewer reads.
    '<p class="modal-sub">ToTry · Last updated December 2026 · Plain English</p>' +
    '<div class="legal">' +
    
      '<p>This is a one-person project, not a corporation. I (Alfred) built this and I run it. I will not pretend the app does more privacy work than it does. Here is exactly what happens to your data.</p>' +
    
      '<h4>1. What is collected</h4>' +
      '<p>Your email (to sign in), and everything you log inside the app: vices, habits, journal entries, training, nutrition, finances, prayers, goals, reflections, scripture, examens, measurements. Plus an anonymous identifier that links your data to your sign-in.</p>' +
    
      '<h4>2. Where it lives</h4>' +
      '<p>Two places. (a) On your device, in your browser\'s local storage. (b) In a Supabase database hosted on AWS in Sydney, Australia. Supabase encrypts data at rest. I (Alfred), as the project owner, can technically read this database — I have not, and I don\'t intend to, but it is not zero-knowledge encryption. If that matters to you, you should know it.</p>' +
    
      '<h4>3. What gets sent to third parties</h4>' +
      '<p>Some app features call external services to work. Each one sees something specific:</p>' +
      '<ul>' +
        // MEASURED, NOT ASSUMED, 30 Oct 2026. This bullet said "your message + relevant context", which
      // told a reader that an AI send always accompanies something they typed. Driven on the shipping
      // bundle in chromium AND webkit with every outbound request captured and fulfilled locally, 20s
      // idle, zero interaction: TWO unprompted ai-proxy POSTs fire on launch, and the `messages` array
      // of each holds exactly one app-authored entry — no message from the person at all. Between them
      // they carry totry_why verbatim, the identity sentence, every vice name with its clean-day count,
      // body weight, calories and protein, debt remaining, money in/out, average day rating, sleep
      // (HealthKit-sourced included) and up to FOUR journal entries word for word.
      // The old sentence was the basis on which somebody would judge the risk, and it was false.
      // AND IT NEVER NAMED FAITH (v675). brotherSys() appends faithVoiceNote() — "the person follows
      // <tradition>", plus a lighter-intensity note — to every prompt, and the brief carries a live fast
      // season and their giving. Religious belief is a special category; the list named none of it.
      // AND "UNTIL THEN NOTHING GOES TO A MODEL AT ALL" STOPPED BEING TRUE (v676). In the iPhone app with
      // Apple Intelligence on, the text surfaces in onDeviceReplyCaps() are answered by the phone's own model
      // for somebody who never said yes, the morning sentence and the weekly read with nobody asking (v678). What stays true is narrower, and it is said narrowly: no AI PROVIDER until the yes,
      // and off means no model at all. Never "nothing is sent" about the phone — the coach conversation
      // still syncs with the logs. The coach's phone turns carry od:true and api() drops them from every
      // cloud body (maybeUpdateCoachMemory too), which is what makes "stays off a provider even if you say
      // yes later" true. Its one residual: a copy of the app older than v676 on another device ignores the
      // tag until it updates (through api() and through its memory summary). The sentence said the promise
      // with no condition, so it now names that copy itself (v676 fix) — consent is per device and the
      // history syncs, so a yes given on an older copy is enough. Same sentences as privacy.html.
      // AND THE TAG ONLY EVER COVERED TURNS WITH NO YES BEHIND THEM (v676 fix2). "What it reads to answer you
      // goes to no AI provider" was false for anybody who had said yes: a turn the phone writes after a yes
      // carries no od tag (onDeviceNoteText's comment), so the next provider call takes it as context and
      // maybeUpdateCoachMemory can summarise it. Driven: a yes, a phone-answered turn, then a turn the phone
      // could not fit — both the cloud body and the memory summary carried the phone's turn. So the promise
      // is "until you say yes", the later-yes sentence names whose conversation it covers, and the policy
      // says what a yes does to the rest.
      '<li><strong>Coach &amp; AI features</strong> — two kinds of send, and the second one was not disclosed until 30 Oct 2026. FIRST: when you write to the coach, your message goes with relevant context (recent state from your logs). SECOND, once you have said yes to an AI provider: on your first open of the day — and again when it writes the weekly reflection — the app sends that context <strong>on its own, with no message from you</strong>, to write the day’s sentence (in the iPhone app, with Apple Intelligence on, only when the phone could not write it itself). That context is a summary of your whole day: sleep, recent training, your weight, calories and protein, the meal plan you saved (its meals, which of them you have eaten today, and what its shopping list costs against your budget), your clean-day counts for each thing you are fighting, money in and out, how you have rated your days, the sentence you wrote about who you are becoming and why this matters to you, what you wrote that you set out to do this week and last week, the values you chose and what you wrote about the first one, the feeling that most often brings you to the app, your biological sex if you have given it (it sets your targets and how the coach speaks to you), your faith tradition (or that you follow none) and how strongly you want it reflected, a season of fasting if your tradition is in one or you have set one, the giving you have logged or pledged (without the amounts if you have hidden them), and <strong>the text of your few most recent journal entries, word for word</strong>. It goes to whichever AI provider responds first: Google (Gemini), Groq, OpenRouter, Mistral, Cloudflare, or Anthropic. These companies have their own privacy policies. Many retain prompts for safety review for around 30 days, and some may use prompts to improve models unless an enterprise tier is used. I use standard API tiers — assume both your messages <em>and that daily context</em> may be reviewed by automated systems and retained briefly by the provider. Some answers are looked up on the web by the provider’s own search tool. <strong>Nothing is sent until you say yes.</strong> The first time a coach feature would send anything to a provider, the app tells you what is sent and asks. Until then, nothing goes to an AI provider — the two sends above included. In the iPhone app, with Apple Intelligence on, the coach answers what it can on the phone itself, with Apple’s built-in model, and your conversations with the coach and the PT are saved with your logs, like your journal. Until you say yes, nothing goes to an AI provider for those answers. There it also writes the day’s sentence and the weekly read without being asked, whether or not you have said yes, from the same summary of your day. A conversation the coach or the PT had on your phone while you had not said yes stays off a provider even if you say yes later, on any device running the current version of the app; an older copy of the app on another device of yours, where you have said yes, does not know to leave it out, and can send it to a provider until that copy is updated. Once you have said yes, your conversations with the coach and the PT — including what the phone answered — can go to a provider as context when one answers you next, and your coach conversation when the coach updates its short memory of what you have been working through. Whenever you switch it off in Settings → Your data → “Let the coach read my data”, nothing goes to a model at all — not a provider, and not the one on your phone — and everything else keeps working: your logs, reminders, backups, your reading plan and saved verses, the fight, food search and barcodes. What stops is anything the coach writes for you: a searched verse, a written prayer, a meal plan, a photo read.</li>' +
        '<li><strong>Photos you send to the coach</strong> \u2014 six things can send an image, and all of them go to whichever vision model answers first (Google Gemini, then OpenRouter, Mistral or Cloudflare as fallbacks): a <strong>form check</strong> (a photo of you doing the movement \u2014 your body is in it), a <strong>meal photo</strong>, a <strong>barcode or package photo</strong> when the scanner cannot read the code, a <strong>workout screenshot</strong>, a <strong>smart-scale screenshot</strong> (your weight and body composition are in it), and a <strong>recipe screenshot</strong> (a photo of a recipe card or page, or a screenshot of one \u2014 whatever is in that picture goes with it). Each is sent when you choose that action, never in the background, and is not stored by me.</li>' +
        '<li><strong>Food search</strong> — when you type a food name, that text goes to <strong>four</strong> nutrition databases at once, and the first useful answers are merged: USDA (api.nal.usda.gov), FatSecret, Open Food Facts (au.openfoodfacts.org) and Nutritionix. FatSecret and Nutritionix are reached through my own server, which holds the keys, so they see the words you typed and not you. This used to be described as "the barcode is sent to OpenFoodFacts", which was true of scanning and understated searching — corrected 30 Oct 2026.</li><li><strong>Barcode scanning</strong> — the barcode number is sent to Open Food Facts. If the camera cannot read the code, the photo path above applies instead.</li>' +
        
        '<li><strong>Messages you send me</strong> — if you write to me through Help improve ToTry, report shared content, or answer the progress check-in, your message and the email address you give reach my inbox by email through Resend (api.resend.com). Resend sees both.</li>' +
        '<li><strong>Apple Health</strong> — on iPhone, only if you grant it. Your steps, sleep and imported workout summaries (type, duration, distance, calories, average heart rate) are saved to your account so they follow you between devices. Once you have said yes to an AI provider, your sleep and recent training form part of the context sent to it whenever a provider writes coaching for you — including the day’s sentence on your first open each day, when the phone did not write it; until then none of it goes to an AI provider. The model on your phone reads the same summary on the phone itself. See the first item in this list. Never sold, never advertising. Turn it off any time in Settings, and revoke it in iOS Settings &#8594; Health.</li>' +
        '<li><strong>Prayer times</strong> — if you use them, your location is rounded to about a kilometre and sent to api.aladhan.com to work out the times where you are. The rounded figure is not stored on my server and is not linked to your account. You can skip location entirely and type your city instead.</li>' +
        // Exercise GIFs were listed here and no longer happen: a census of every https:// in src/
        // finds ZERO requests to exercisedb or wger (calibrated against api.aladhan.com, which
        // returns five). Disclosing a host the app does not contact is the same kind of untruth as
        // hiding one it does — this list is the one place a person is told exactly who hears from them.
        // cpbjr.github.io was named in NEITHER policy and is fetched automatically whenever a Christian
        // opens the Morning tab — no tap, no choice. An undisclosed automatic request is the worst
        // shape of this defect, so it gets its own bullet rather than a clause on someone else's.
        '<li><strong>The day\u2019s readings</strong> \u2014 if your tradition is Christian, the Mass readings for today are fetched from cpbjr.github.io when you open Morning. It sees the date, nothing about you.</li>' +
        '<li><strong>Scripture you read</strong> \u2014 the passage you open is fetched live, so the service sees which one: the Qur\u2019an from api.alquran.cloud, the Bhagavad Gita from vedicscriptures.github.io, and the Dhammapada from suttacentral.net; the Stoic readings come from en.wikisource.org. The Bible is fetched the same way: the ESV goes through my own server when it is available, but the public translations (ASV, KJV, WEB) and the study notes come straight from bible.helloao.org, bible-api.com and cdn.jsdelivr.net, so those services see the passage \u2014 and an ESV request falls back to them if my server is down. Nothing about you is attached to any of them.</li>' +
        // Currency rates were listed here and no longer happen: fetchCurrencyRates() was removed at
        // v600.4 because nothing had ever read the rates it cached. A privacy page that claims a
        // request the app does not make is wrong in the direction that matters least, and still
        // wrong — this list is the one place a person is told exactly who hears from them.
        '<li><strong>Strava</strong> — if you connect it, Strava sees your access tokens and serves your activities. You explicitly authorise this via OAuth.</li>' +
        '<li><strong>Hevy</strong> — if you enter an API key, Hevy sees your sync requests. You explicitly authorise this.</li>' +
        '<li><strong>Bible verse lookups</strong> — verse references go to api.esv.org.</li>' +
      '</ul>' +
    
      '<h4>4. What never leaves your device</h4>' +
      '<p>Progress photos. They are stored only in your browser\'s local storage. They are not uploaded to my database, not synced across devices, not sent to any AI provider. If you clear your browser data, they\'re gone.</p>' +
      '<p>Your cycle data, if you track it. Period dates, flow and symptoms are stored in local storage on your device only. They are not written to my database and not synced. They are never sent to any AI provider \u2014 with one exception you control: if you switch on Settings &rarr; Your cycle &rarr; "Let the coach see my phase" (off by default), the coach is told the phase word only (e.g. "luteal"), never your dates, flow or symptoms. Leave it off and nothing about your cycle ever leaves the device. Backing them up to your account is off by default and only happens if you switch it on yourself in Settings &rarr; Your cycle &mdash; which also has a one-tap delete that erases them here and on the server. I will not sell, share or hand this data to anyone, and while backup is off there is nothing on my server for anyone to ask me for.</p>' +
    
      '<h4>5. What I do not do</h4>' +
      '<p>I do not run ads. I do not sell or share your data with advertisers or data brokers. No third party pays me to feature their service. There is no advertising or profiling SDK in this app.</p>' +
      // THREE, NOT TWO (v675). This said "Two things do count usage" as a closed list, and "switch both
      // off" as though that covered everything. ai-proxy also counts coach requests per day: by account
      // (check_ai_quota, which predates this) and, once the guest meter deploys, per connection for
      // somebody without an account. A closed list in a policy is a promise, and the analytics switch has
      // no effect on that count; only switching the coach off does. Same sentence as privacy.html.
      '<p>Three things count <em>usage</em>, and you should know exactly what they are. <strong>A visitor counter</strong> (GoatCounter) records page views and where visits came from — cookie-free, no personal data, no cross-site tracking, no profile of you. <strong>Anonymous feature counts</strong> go to my own database against a random ID that is not your email — which <em>features</em> got used, with no content attached: &ldquo;app opened&rdquo;, &ldquo;reminder set&rdquo;, &ldquo;import run&rdquo;, &ldquo;a breathing exercise was done&rdquo;. Neither of those two ever includes what you log: your vices, prayers, journal, food, money and body data are never in it. They record <em>that</em> a feature was used, never what you put into it — not the feeling you picked, not the vice, not your day rating, not the name you gave anything. <strong>One exception, and it is the only one:</strong> if the app hits an error, it sends the error message and the line it came from, so I can fix it. That text comes from the code, not from you \u2014 but I would rather tell you it exists than let you find it. There is no per-person record of whether you slipped or held on; watching someone&rsquo;s fight from the outside is the opposite of what this is for. You can switch both of those off with &ldquo;Count my usage&rdquo; in Settings &rarr; Your data, and the app works exactly the same — though a message you send me still reaches me, because you pressed send. <strong>The third is a daily count of coach requests.</strong> So that nobody can use up the free coach for everyone else, my server counts how many coach requests each account makes in a day. For people without an account it counts per connection instead, using a one-way code made from the internet address that changes every day and is deleted within two days &mdash; the address itself is never stored. Nothing you typed is attached to either count. It happens only while the coach is on: switching the coach off stops it, and switching off &ldquo;Count my usage&rdquo; does not.</p>' +
    
      '<h4>6. What I cannot control</h4>' +
      '<p>Once your Coach message or a photo reaches Google, Groq, OpenRouter, Mistral, Cloudflare or Anthropic, that data is governed by their privacy policies, not mine. I have no influence over their model-training practices or retention periods. If a provider has a security breach, I cannot prevent it. Treat your Coach messages the way you would treat a message to any cloud service — not a sealed diary. Apple’s built-in model, which answers on your phone in the iPhone app, is not one of those providers.</p>' +
    
      '<h4>7. Your control</h4>' +
      '<p>Export everything (Settings → Your data → Export). Delete your account and all server-side data (Settings → Account → Delete account permanently). Clear local data by clearing your browser. You can do any of these at any time without asking me.</p>' +
    
      '<h4>8. Children</h4>' +
      '<p>ToTry is not designed for users under 16. I cannot verify age. If you are under 16, please don\'t use this app without a parent\'s knowledge.</p>' +
    
      '<h4>9. Contact</h4>' +
      '<p>Email <strong>totrybyaj@gmail.com</strong> or DM <strong>@totry_aj</strong> on Instagram if you have a privacy concern. I respond personally — there is no support team.</p>' +
    
      '<h4>10. Changes</h4>' +
      '<p>If this policy changes, the date at the top updates and the change goes in-app. I will not silently expand what I do with your data.</p>' +
    
    '</div>' +
    '<button class="btn legal-close" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

function showTermsOfUse(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>Terms of use</h3>' +
    '<p class="modal-sub">ToTry · Last updated October 2026</p>' +
    '<div class="legal">' +
    
      '<p>By using ToTry, you agree to these terms. They are written in plain English so you can actually read them.</p>' +
    
      '<h4>1. What this app is</h4>' +
      '<p>A free self-improvement app built on a Christian foundation. It tracks habits, training, nutrition, finances, faith practices, and provides AI coaching. Use it for personal growth.</p>' +
    
      '<h4>2. Not professional advice</h4>' +
      '<p>Nothing in this app is medical, psychiatric, legal, financial, or pastoral advice. The Coach is an AI — it can be wrong, it can be insensitive, it can hallucinate facts. If you have a real problem (mental health crisis, physical injury, financial emergency, suicidal thoughts), you need a real human professional. The app has a crisis-detection layer that will point you to one when it can — but it is not a substitute for one.</p>' +
    
      // This said the app "reflects a Christian worldview" and that people of other faiths get "the
      // practical features". That was true when it was written and is no longer: the faith registry
      // serves Christianity, Islam, Hinduism, Buddhism and a fully secular path, each with its own
      // scripture, prayer language and practice — and the default is SECULAR. Telling a Muslim only the
      // training and money features work for him is now simply false, and it is the kind of sentence
      // that makes someone close the app before they find what is actually there.
      '<h4>3. Where this comes from</h4>' +
      '<p>I built this honestly from what I believe — I am Catholic, and that is the heart it was made with. It is not built to convert you. The app follows <em>your</em> path: set it in Settings &#8594; Faith and the whole app moves with you — Christianity, Islam, Hinduism, Buddhism, or none at all, which is the default. Your scripture or none, your prayer or a plain reflection, your practice, your fasting season. If you want the faith side turned down or off entirely, that dial is yours too, and everything else works exactly the same.</p>' +
    
      '<h4>4. Acceptable use</h4>' +
      '<p>Don\'t use this app to plan harm to yourself or others. Don\'t attempt to reverse-engineer, scrape, or abuse the service. Don\'t share your account with others. Don\'t use the AI Coach to generate content for purposes outside personal growth.</p>' +
    
      '<h4>5. No guarantees</h4>' +
      '<p>The app is provided "as is." It might break, it might lose data despite my best efforts, the AI might say something you disagree with, a third-party service might go down. I will work to fix things, but I cannot promise uninterrupted service or be liable for damages from app failure. Export your important data regularly.</p>' +
    
      '<h4>6. Free, sustained by goodwill</h4>' +
      '<p>This app is free and ad-free. Running it costs me money in AI API calls and hosting. ' +
      // The support link is hidden in the App Store build (Guideline 3.1.1), so the terms must not
      // point at it there — otherwise this promises a button that isn't on the screen.
      ((typeof isNativeApp==='function' && isNativeApp())
        ? 'Nothing is paywalled, and no feature is ever unlocked by paying.'
        : 'If you find it valuable and want to help keep it free for others, you can support the project (link in Settings). Donations are entirely optional and never unlock features.') +
      '</p>' +
    
      '<h4>7. Your data, your account</h4>' +
      '<p>One account per person. You can export your data or delete your account at any time. See the Privacy policy for how data is handled.</p>' +
    
      '<h4>8. Changes</h4>' +
      '<p>Features may change. ToTry is free today and the intention is to keep it free for as long as it can be sustained — but that can\'t be guaranteed forever. If anything about cost or terms changes materially, I\'ll tell you in-app first.</p>' +
    
      '<h4>9. Contact</h4>' +
      '<p><strong>totrybyaj@gmail.com</strong> · <strong>@totry_aj</strong> on Instagram · <strong>@alfred_john</strong> (personal).</p>' +
    
    '</div>' +
    '<button class="btn legal-close" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}


function changeName(){openFormModal('Your name','What should the app call you?',[{id:'name',label:'First name',type:'text',placeholder:'Your first name',value: (typeof userName!=='undefined'?userName:'')}],'Save',(vals)=>{if(!vals.name||!vals.name.trim())return 'Enter a name.';userName=vals.name.trim();ls('totry_name',userName);initSettingsTab();showToast('Name updated','Hey '+userName+'.');return true;});}
function logQuickWin(){
  const input=document.getElementById('quick-win-input');const text=input?.value.trim();
  // GATED, 12 Oct 2026. Persisted to `totry_wins` and replayed in the wins log afterwards.
  const _c = (typeof journalCrisisOf==='function') ? journalCrisisOf(text) : null;
  if(_c){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_c, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  if(!text)return;
  const wins=ls('totry_wins')||[];
  wins.unshift({id:Date.now(),text,date:new Date().toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'}),ts:new Date().toISOString(),day:getDayCount()});
  ls('totry_wins',wins.slice(0,500));input.value='';renderWinsLog();showToast('Win logged',text.slice(0,50));
}
function renderWinsLog(){
  const wins=ls('totry_wins')||[];const list=document.getElementById('wins-log-list');if(!list)return;
  // The log is a list under the field it is written from. Empty, it says so as a footnote — it was a
  // centred italic in the tertiary grey with a line break in the middle of it.
  if(!wins.length){list.innerHTML='<div class="ios-footnote">No wins logged yet. Type one above — even getting out of bed counts on a hard day.</div>';return;}
  list.innerHTML='';
  const group=document.createElement('div');group.className='ios-list';list.appendChild(group);
  wins.slice(0,20).forEach(w=>{
    const el=document.createElement('div');el.className='ios-row win-item';
    const icon = w.source==='vice' ? svgIcon("shield") : svgIcon("sparkle");
    const dateLine = _escFew(String(w.date||'')) + (w.day ? ' · Day '+_escFew(String(w.day)) : '');
    el.innerHTML='<span class="win-icon">'+icon+'</span><span class="ios-row-body"><span class="ios-row-title win-text" style="display:block">'+(w.text||'').replace(/</g,'&lt;')+'</span><span class="ios-row-sub" style="display:block">'+dateLine+'</span></span>';
    group.appendChild(el);
  });
}

// ── UNIVERSAL SEARCH ────────────────────────────────────────
// Search across journal, wins, saved verses, examens, prayers. One bar, all your text history.
function openUniversalSearch(){
  try{ runUniversalSearch._metFor = null; }catch(_){ }   // a new sheet is a new conversation
  // The blurb below the bar names what is searchable, and one of those nouns belongs to a tradition.
  // _syncExamenNounLabels runs from initEveningTab, which a person who never opens the Evening tab has
  // never triggered — so this line kept saying "examens" to a secular or Muslim user. Sync on open,
  // where it costs nothing and cannot be missed.
  try{ if(typeof _syncExamenNounLabels==='function') _syncExamenNounLabels(); }catch(_){ }
  closeOpenSheets();
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>Search your history</h3>' +
    '<p class="modal-sub">Across journal, wins, saved verses, examens, prayers. Type 2+ characters.</p>' +
    '<input type="text" id="search-input" class="search-field" placeholder="Try a word, a name, a feeling..." oninput="runUniversalSearch(this.value)" autofocus>' +
    '<div id="search-results" class="search-results"></div>' +
    '<button class="btn legal-close" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => {
    document.getElementById('search-input')?.focus();
    runUniversalSearch('');
  }, 100);
}

// A SEARCH RESULT MUST LAND ON THE PERSON'S OWN SHELF. Both of these used to be
// `go('bible');setBibleTab(...)` inline, which is the Christian tab. openMyBook() and
// openPrayerSection() both already branch on faithTradition() — openPrayerSection's own comment
// records this exact violation being fixed for its other callers — so these just defer to them.
function _searchOpenSaved(){
  try{
    if((typeof faithTradition==='function' ? faithTradition() : 'secular') === 'christianity'){
      if(typeof go==='function') go('bible');
      setTimeout(function(){ if(typeof setBibleTab==='function') setBibleTab('saved'); }, 100);
      return;
    }
  }catch(_){ }
  if(typeof openMyBook==='function') openMyBook();
  else if(typeof go==='function') go('soul');
}
function _searchOpenPrayer(){
  if(typeof openPrayerSection==='function'){ openPrayerSection(); return; }
  if(typeof go==='function') go('soul');
}
function runUniversalSearch(query){
  const box = document.getElementById('search-results');
  if(!box) return;
  // JUDGE A SETTLED QUERY, NOT A PREFIX (12 Oct 2026). The first version of this gate sat at the top
  // of a handler wired `oninput="runUniversalSearch(this.value)"`, so it asked the detector about
  // every intermediate PREFIX of what somebody was typing. Every innocent completion in this
  // detector is a SUFFIX test — the hymn, the devotional idiom, the pill organiser, the fast, the
  // surrender idiom — and a suffix nobody has typed yet cannot suppress anything.
  // Measured against `npm run crisis`'s OWN cried-wolf panel: 19 of its 25 ordinary sentences raised
  // a card here while the full sentence returns null. "take my life" fires before "and let it be";
  // "better off dead" before "deadlifting"; "i took all my pills" returns MEDICAL, an ambulance card,
  // before "this morning". Worst of them: "not worth living" IS the string the secular examen prints
  // every night (`_EXAMEN_CLOSE.secular.q`), and examens are one of the things this box searches —
  // so looking up the app's own words raised six helplines and deleted the search.
  // THE SUITE COULD NOT SEE IT: every door's `fire` passes the whole string in one call, and this is
  // the only door whose live handler runs per keystroke. Widening a bound would be the wrong repair.
  try{
    clearTimeout(runUniversalSearch._t);
    runUniversalSearch._t = setTimeout(function(){
      try{
        // LATCH ON THE SENTENCE, NOT ON THE SHEET. The first version set a bare `_met` the moment a
        // card showed and then returned on it forever, so once ANY query raised a card — including
        // the one residual named in the test, "not worth living", which is the string the secular
        // examen prints — a REAL disclosure typed afterwards in the same sheet was met with
        // nothing. A silenced disclosure, created by the fix for a noisy one, in the same session.
        // So the quiet only covers the sentence already answered: still typing it, or backspacing
        // inside it, stays quiet; clearing it and typing something else is met.
        const _el = document.getElementById('search-input');
        const _q = _el ? String(_el.value || '') : '';
        const _m = runUniversalSearch._metFor;
        if(_m && (_q.indexOf(_m) === 0 || _m.indexOf(_q) === 0)) return;
        const _sc = (typeof journalCrisisOf === 'function') ? journalCrisisOf(_q) : null;
        if(!_sc) return;
        runUniversalSearch._metFor = _q;
        // A ROUTE BACK, and it is not optional here: `journalMeetCrisis` clears
        // `.modal-bg:not([id])`, and this sheet is built with no id, so meeting the person DELETES
        // the search they were using. And `saved:false` because a search keeps nothing.
        if(typeof journalMeetCrisis === 'function')
          journalMeetCrisis(_sc, { label: 'Back to search', onclick: 'openUniversalSearch()' }, { saved: false });
      }catch(_){ }
    }, 500);
  }catch(_){ }

  const q = (query || '').trim().toLowerCase();
  if(q.length < 2){
    // An empty state, so centred — but upright, in the secondary grey. It was italic in the third grey.
    box.innerHTML = '<div class="ios-empty"><div class="ios-empty-body">Start typing to search across your journal entries, wins, saved verses, examens, and prayers.</div></div>';
    return;
  }
  
  const results = [];
  
  // Search journal
  (ls('totry_journal') || []).forEach((e, i) => {
    if(e.text && e.text.toLowerCase().includes(q)){
      results.push({
        source: 'Journal',
        sourceColor: 'var(--go)',
        // Entries written by the journal carry a date string; older ones carry only ts, and printed "undefined".
        date: e.date || (e.ts ? new Date(e.ts).toLocaleDateString('en-AU',{day:'numeric',month:'short'}) : ''),
        body: e.text,
        mood: e.mood,
        onclick: 'closeOpenSheets();go(\'reflect\');setTimeout(()=>setReflectTab(\'journal\'),100)'
      });
    }
  });
  
  // Search wins
  (ls('totry_wins') || []).forEach(w => {
    if(w.text && w.text.toLowerCase().includes(q)){
      results.push({
        source: 'Win',
        sourceColor: 'var(--gr)',
        date: w.date + (w.day ? ' · Day ' + w.day : ''),
        body: w.text,
        onclick: 'closeOpenSheets();go(\'reflect\');setTimeout(()=>setReflectTab(\'wins\'),100)'
      });
    }
  });
  
  // Search saved verses
  (ls('totry_sv') || []).forEach(v => {
    if((v.verse && v.verse.toLowerCase().includes(q)) || (v.reference && v.reference.toLowerCase().includes(q))){
      results.push({
        source: 'Verse',
        sourceColor: 'var(--go)',
        date: v.reference || '',
        body: v.verse,
        verse: true,
        // ROUTE THROUGH THE TRADITION-AWARE OPENER. `go('bible')` is the Christian "Scripture / The
        // Word" tab. totry_sv is SHARED and _planCarry writes it for every tradition, so a Muslim,
        // Hindu, Buddhist or secular person who saved a passage from their own reader, searched for
        // it and tapped the result landed on somebody else's screen — their passage displayed
        // correctly, which is what made it read as working. openMyBook() already branches, so this
        // closes the route with no new gating logic.
        onclick: 'closeOpenSheets();_searchOpenSaved()'
      });
    }
  });
  
  // Search examens — any of the 5 step answers
  (ls('totry_examens') || []).forEach((e, i) => {
    const allText = [e.gratitude, e.petition, e.review, e.repent, e.renewal].filter(Boolean).join(' ').toLowerCase();
    if(allText.includes(q)){
      const preview = [e.gratitude, e.review, e.repent, e.renewal].filter(Boolean).find(t => t.toLowerCase().includes(q)) || '';
      results.push({
        source: 'Examen',
        sourceColor: 'var(--pu)',
        date: e.date + (e.day ? ' · Day ' + e.day : ''),
        body: preview,
        onclick: 'closeOpenSheets();showExamenDetail(' + i + ')'
      });
    }
  });
  
  // Search prayers
  (ls('totry_prayers') || []).forEach(p => {
    if(p.text && p.text.toLowerCase().includes(q)){
      const created = new Date(p.createdAt);
      const days = Math.floor((Date.now() - created.getTime()) / 86400000);
      results.push({
        source: 'Prayer · ' + (p.status === 'answered' ? 'answered' : 'praying'),
        sourceColor: p.status === 'answered' ? 'var(--gr)' : 'var(--tx2)',
        date: days === 0 ? 'today' : days + ' day' + (days===1?'':'s') + ' ago',
        body: p.text,
        onclick: 'closeOpenSheets();_searchOpenPrayer()'
      });
    }
  });
  
  if(!results.length){
    box.innerHTML = '<div class="ios-empty"><div class="ios-empty-body">Nothing found for "' + q.replace(/</g, '&lt;') + '". Try a different word.</div></div>';
    return;
  }
  
  // Sort: journal/examen first (richest content), then verses, then wins, then prayers
  const order = {Journal: 1, Examen: 2, Verse: 3, Win: 4};
  results.sort((a, b) => (order[a.source.split(' ')[0]] || 5) - (order[b.source.split(' ')[0]] || 5));
  
  // Highlight matched word in preview
  const highlight = (text, q) => {
    if(!text) return '';
    const safe = text.replace(/</g, '&lt;');
    const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return safe.replace(re, '<mark>$1</mark>');
  };
  
  // Take 1-line preview around the match
  const previewText = (body, q) => {
    if(!body) return '';
    const idx = body.toLowerCase().indexOf(q);
    if(idx === -1) return body.slice(0, 140) + (body.length > 140 ? '…' : '');
    const start = Math.max(0, idx - 40);
    const end = Math.min(body.length, idx + q.length + 100);
    return (start > 0 ? '…' : '') + body.slice(start, end) + (end < body.length ? '…' : '');
  };
  
  // One list, the way Mail draws a result: where it came from as the row's title, when on the trailing
  // edge, the words around the match underneath. It was a stack of cards, each with an 11px caps source
  // label in one of five colours (one a pale green that vanished on white) and an 11px date beside it.
  box.innerHTML = '<div class="ios-header">' + results.length + ' result' + (results.length===1?'':'s') + '</div>' +
    '<div class="ios-list">' + results.slice(0, 60).map(r => {
      const preview = previewText(r.body, q);
      return '<button type="button" class="ios-row search-hit" onclick="' + r.onclick + '">' +
        '<span class="ios-row-body">' +
          '<span class="search-hit-top"><span class="search-hit-source">' + r.source + '</span><span class="search-hit-date">' + r.date + '</span></span>' +
          '<span class="search-hit-text' + (r.verse ? ' verse' : '') + '">' + highlight(preview, q) + '</span>' +
        '</span>' +
      '</button>';
    }).join('') + '</div>';
}

// ── FULL BACKUP / RESTORE ─────────────────────────────────────
// Downloads every ToTry key as one JSON file — the safety net against device loss or
// sync failure. Restore reads it back. Uses SYNC_KEYS as the canonical list of app data.
async function exportFullBackup(){
  // "FULL" MUST MEAN FULL. This walked SYNC_KEYS — the keys that go to the cloud — and so produced 68
  // keys where its sibling exportAllData produces 87 from the same device, while both write the SAME
  // filename (totry-backup-<date>.json) and therefore overwrite each other in Downloads. The button
  // labelled "Download everything as one file" was the SMALLER of the two, and anything local-only was
  // silently absent from the file someone keeps before wiping their phone. Same source of truth as
  // exportAllData now: everything on the device except sign-in and API tokens.
  const data = {};
  let count = 0;
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if(!k) continue;
    if(typeof backupSafeKey === 'function' && !backupSafeKey(k)) continue;
    const v = localStorage.getItem(k);
    if(v !== null){ data[k] = v; count++; }
  }
  const backup = {
    app: 'ToTry',
    version: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v40'),
    exportedAt: new Date().toISOString(),
    keyCount: count,
    data: data
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'});
  // The one SaveFile caller that threw its result away, so a CANCELLED share sheet and an outright
  // failed write both produced "Backup saved". Its sibling exportAllData already does this correctly.
  const _r = await SaveFile.save(blob, 'totry-backup-' + _todayLocalISO() + '.json', 'ToTry backup');
  if(_r === null) return;                                   // dismissed — they chose; say nothing
  if(!_r){ showToast('Not saved', 'Nothing was written. Try again in a moment.'); return; }
  // Name the exclusions. Progress photos and un-backed-up cycle data never leave the device by design
  // (see the privacy policy), so a "full backup" does not contain them — and someone about to wipe their
  // phone needs to know that BEFORE they wipe it, not after.
  const _omitted = [];
  try{ if((ls('totry_progress_photos')||[]).length) _omitted.push('progress photos'); }catch(_){}
  try{ const _c=ls('totry_cycle'); if(_c && !_c.backup && (_c.log||[]).length) _omitted.push('cycle data'); }catch(_){}
  showToast('Backup saved', count + ' data sets downloaded.' +
    (_omitted.length ? ' Not included: ' + _omitted.join(' and ') + ' — those stay on this device only.' : ' Keep it somewhere safe.'));
  haptic('success');
}

function restoreFullBackup(event){
  const file = event.target.files?.[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try{
      const backup = JSON.parse(e.target.result);
      if(!backup || String(backup.app||'').replace(/\s+/g,'') !== 'ToTry' || !backup.data){
        showToast('Not a ToTry backup', 'That file isn\'t a valid ToTry backup.');
        event.target.value = '';
        return;
      }
      const keys = Object.keys(backup.data);
      // Confirm before overwriting — this replaces current data
      const m = document.createElement('div');
      m.className = 'modal-bg open';
      m.style.alignItems = 'center';
      m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
        '<h3>Restore this backup?</h3>' +
        '<p class="modal-sub">From <strong>' + (backup.exportedAt ? new Date(backup.exportedAt).toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'}) : 'unknown date') + '</strong> · ' + keys.length + ' data sets.</p>' +
        '<p class="modal-sub warn">This replaces your current data on this device with the backup. Your cloud will then sync to match.</p>' +
        '<button class="btn primary" onclick="confirmRestore()">Yes, restore it</button>' +
        '<button class="btn sheet-alt" onclick="closeModal(this);window.__pendingRestore=null">Cancel</button>' +
      '</div>';
      document.body.appendChild(m);
      window.__pendingRestore = backup.data;
    }catch(err){
      console.error('Restore parse failed:', err);
      showToast('Restore failed', 'Couldn\'t read that backup file.');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function confirmRestore(){
  const data = window.__pendingRestore;
  if(!data){ closeOpenSheets(); return; }
  // FILTERED, like importAllData (restoreKeys does the filtering for both). v430 closed this on export
  // and on the secondary import path, but this is the restore half of the prominent Settings pair and it
  // wrote every key in the file verbatim — including totry_auth_session. Restoring someone else's backup
  // installed THEIR live session on this device: the account-takeover direction the BACKUP_NEVER comment
  // already warns about. It also had no totry_ prefix check at all, so any key in a hand-edited file
  // landed in localStorage.
  const r = restoreKeys(data);
  window.__pendingRestore = null;
  closeOpenSheets();
  const rep = restoreReport(r);
  showToast(r.failed.length ? rep.title : 'Restored ✓', rep.body);
  haptic(r.failed.length ? 'warning' : 'celebrate');
  setTimeout(() => window.location.reload(), r.failed.length ? 5600 : 1400);
}

function exportJournal(){
  const entries=ls('totry_journal')||[];if(!entries.length){showToast('No entries','Write journal entries first.');return;}
  const text=entries.map(e=>'=== '+e.date+' (Day '+e.day+') ===\nMood: '+e.mood+'\n\n'+e.text+'\n').join('\n\n');
  copyToClipboard(text);showToast('Copied!',entries.length+' '+(entries.length===1?'entry':'entries')+' copied to clipboard.');
}
function exportWins(){
  const wins=ls('totry_wins')||[];if(!wins.length){showToast('No wins','Log some wins first.');return;}
  // Only the wins typed on this screen carry `day`; the ones the Fight logs do not, so every one of
  // those exported as "Day undefined". renderWinsLog() three hundred lines up already guards this
  // exact field — `w.date + (w.day ? ' · Day '+w.day : '')` — and the export did not. Same guard.
  const text=wins.map(w=>'\u2b50 ' + (w.day ? 'Day '+w.day+' \u2014 ' : '') + w.date + '\n' + w.text).join('\n\n');
  copyToClipboard(text);showToast('Copied!',wins.length+' wins copied to clipboard.');
}
function copyToClipboard(text){
  if(navigator.clipboard){navigator.clipboard.writeText(text).catch(()=>fallbackCopy(text));}else fallbackCopy(text);
}
function fallbackCopy(text){
  const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.focus();ta.select();document.execCommand('copy');document.body.removeChild(ta);
}
async function resetAll(){
  // SAY WHAT THIS ACTUALLY DOES. It clears localStorage and nothing else — the account, and everything
  // already synced to it, survives — while the old text promised "permanently delete ALL your data".
  // Someone reaching for this button is usually trying to erase something they regret, and telling them
  // it is gone when it is on a server is the worst possible moment to be imprecise.
  const _signedIn = !!(typeof currentUser !== 'undefined' && currentUser);
  if(!(await askConfirm('Start fresh on this device?\n\nThis clears everything stored on THIS PHONE.' +
    (_signedIn
      ? '\n\nYour account and anything already synced to it are NOT deleted — signing in again will bring the synced data back. To delete the account itself, use Settings \u2192 Delete account permanently.'
      : '\n\nIf you have an account, anything already synced to it is NOT deleted.'))))return;
  if(!(await askConfirm('Last check \u2014 clear this device and start fresh?'))) return;
  Object.keys(localStorage).filter(k=>k.startsWith('totry_')||k.startsWith('strava_')).forEach(k=>localStorage.removeItem(k));
  window.location.reload();
}

// ── PWA INSTALL ───────────────────────────────────────────────
let deferredInstallPrompt=null;
window.addEventListener('beforeinstallprompt',(e)=>{
  e.preventDefault();deferredInstallPrompt=e;
  if(!isNativeApp() && !ls('totry_pwa_dismissed'))setTimeout(()=>{const b=document.getElementById('pwa-banner');if(b)b.style.display='block';},2000);
});
window.addEventListener('appinstalled',()=>{ls('totry_pwa_installed',true);showToast('ToTry installed \u2713','Find it on your home screen.');});

function isIOSSafari(){const ua=navigator.userAgent;return /iP(ad|hone|od)/.test(ua)&&/WebKit/.test(ua)&&!/(CriOS|FxiOS|OPiOS|mercury)/.test(ua);}
// ── "IS THIS AN INSTALLED APP, OR A BROWSER TAB?" ────────────────────────────────────────────────
// Every functional use of this asks that question, and the old answer was wrong in the one place it
// matters most: inside the native App Store build. A Capacitor WKWebView reports display-mode
// "browser", and navigator.standalone is a Safari-only property that is undefined there — so
// isStandalone() returned FALSE in the native app while isIOSSafari() returned TRUE (the user agent
// genuinely says iPhone + WebKit).
//
// The result, confirmed on a device: the native app told people to
//   "Install ToTry on your iPhone — 1. Tap the Share button at the bottom of Safari"
// inside an app that has no Safari and no Share button, and the notification settings told them to add
// the app to their Home Screen before reminders would work. It also silently withheld the daily
// "good to see you back" greeting from native users, because that was gated on the same check.
//
// A native build IS the installed app, so it answers true. isNativeApp() stays separate for the cases
// that genuinely mean "has native APIs" (HealthKit, local notifications) rather than "is installed".
function isNativeApp(){
  try{ return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  catch(_){ return false; }
}
function isStandalone(){
  if(isNativeApp()) return true;
  return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
}
function checkIOSInstall(){
  if(isNativeApp() || !isIOSSafari() || isStandalone() || ls('totry_pwa_dismissed')) return;
  
  // Show on first open after 8 seconds, then every 3 days if still not installed/dismissed
  const lastShown = ls('totry_ios_shown_ts') || 0;
  const daysSince = (Date.now() - lastShown) / 86400000;
  const isFirstTime = !lastShown;
  
  if(isFirstTime || daysSince >= 3){
    setTimeout(() => {
      const b = document.getElementById('ios-install-banner');
      if(b && !isStandalone()){
        b.style.display = 'block';
        ls('totry_ios_shown_ts', Date.now());
      }
    }, isFirstTime ? 8000 : 5000);
  }
}
function dismissPWA(){
  ls('totry_pwa_dismissed',true);
  ['pwa-banner','ios-install-banner'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none';});
}
async function requestPersistentStorage(){if(navigator.storage&&navigator.storage.persist){await navigator.storage.persist();}}

