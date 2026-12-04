// ═══════════════════════════════════════════════════
// IDENTITY LAYER — Stage 3
// ═══════════════════════════════════════════════════

// ── IDENTITY ──────────────────────────────────────────────────
// GATING THE WRITE DOES NOT REACH WHAT WAS ALREADY WRITTEN (12 Oct 2026). All three twins of this
// field are gated now — onboarding's, `editIdentity`'s and `saveIdentity`'s — but `totry_identity`
// has 25 direct `ls()` readers and not one of them asked. So a disclosure typed by any version
// predating those gates is still in the store, and `buildCtx` appends it as `IDENTITY: …` to EVERY
// coach message: a sentence somebody wrote once, handed to a model on every message afterwards.
// The same shape as the stored meal prefs and the feedback outbox, fixed the same way: at the
// reader. This is used at the PROMPT site, which is where the harm is. The display sites are
// deliberately left alone — the person is on screen for those, and converting 25 call sites in one
// pass is the blanket sweep this project fails builds over. If a display site ever starts feeding
// something else, it gets this accessor then.
// AND IT JUDGED ONLY THE WHOLE, AND FAILED OPEN (v675). The detector was measured over single
// sentences, so a disclosure on one line followed by an ordinary one passes whole: "I am becoming a
// person who\ncant go on\nkeeps his word" came back verbatim. Judged whole AND line by line now, and
// with no detector to ask nothing is replayed — goalsForBrain's and values.why's shape. One line out,
// because buildCtx quotes it inside a single line.
// AND SIX MORE PROMPTS STILL READ THE RAW STORE (v675 review). buildCtx, goSosCoach and the morning
// sentence took this accessor; the push-line refresh (no tap, and its lines become notification
// bodies), the Feeling Door's redirect, the adaptive prayer, the weekly coach read and both weekly
// content builders did not. All of them ask here now, and the gate maps every raw read of this store
// and of totry_why to its enclosing function and fails if that function also calls a model.
// A LINE IS NOT ONLY \n. A paste can break lines with \r, \v, \f, U+0085, U+2028 or U+2029, and a
// split on \n alone judged "i cant go on<U+2028>walked the dog" as one ordinary line and sent it.
function identityForPrompt(){
  try{
    const id = String(ls('totry_identity') || '').trim();
    if(!id) return '';
    const lines = id.split(/[\n\r\v\f\u0085\u2028\u2029]+/).map(function(l){ return l.trim(); }).filter(Boolean);
    if(typeof crisisInAny !== 'function' || crisisInAny([id].concat(lines))) return '';
    return lines.join(' ').replace(/\s+/g, ' ');
  }catch(_){ return ''; }
}
// THE WHY IS INVITED ON SEVERAL LINES, AND NOTHING THAT SENT IT JUDGED THE LINES (v675). Both of its
// boxes carry a four-line placeholder, and every write gate on it judges the whole text — so measured,
// 4 of 8 line-broken disclosures pass ("i cant go on\nwalked the dog"), and buildCtx, goSosCoach and
// the morning sentence sent the store verbatim to a model. Judged whole AND per line here, fails
// CLOSED, one line out, bounded. The write gates stay whole-text ON PURPOSE: per line at a takeover
// door (onboarding's why is crisis door #18) re-opens the newline false positives the owner measured
// away, while here a false match costs only that the why is not quoted. The display sites keep the raw
// store, as identityForPrompt's do: the person is on screen there, and the edit box must show it.
// It splits on every line break identityForPrompt does, for the same reason (see there).
function whyForPrompt(){
  try{
    const t = String(ls('totry_why') || '').trim();
    if(!t) return '';
    const lines = t.split(/[\n\r\v\f\u0085\u2028\u2029]+/).map(function(l){ return l.trim(); }).filter(Boolean);
    if(typeof crisisInAny !== 'function' || crisisInAny([t].concat(lines))) return '';
    let one = lines.join(' · ').replace(/\s+/g, ' ');
    if(one.length > 400) one = one.slice(0, 400).replace(/\s+\S*$/, '') + '…';
    return one;
  }catch(_){ return ''; }
}
function saveIdentity(){
  const v=document.getElementById('settings-identity');
  if(!v)return;
  const text=v.value.trim();
  // GATED, 12 Oct 2026 — THE THIRD TWIN OF THE SAME FIELD. The 5 Sep audit gated onboarding's
  // identity sentence; the 30 Sep sweep found the in-app `editIdentity()` still open and gated
  // that; and THIS one, reading the same `#settings-identity`, auto-prefixing the same
  // "I am becoming a person who" and persisting the same store, was never found by either —
  // because both censuses enumerated one SHAPE of door rather than asking which fields exist.
  // Above the empty-field check, because a validation rule must never outrank a disclosure.
  const _c = (typeof journalCrisisOf==='function') ? journalCrisisOf(text) : null;
  if(_c){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_c, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  if(!text){showToast('Empty','Write what you are becoming first.');return;}
  // ONE normaliser for all four writers — see _identitySentence in 00-boot.js. This was four
  // independent copies of a prefixing branch, two of which disagreed, and all of which produced
  // "a person who I am disciplined" for a first-person sentence.
  const full = _identitySentence(text);
  if(!full){showToast('Empty','Write what you are becoming first.');return;}
  ls('totry_identity',full);
  renderHomeGreeting();
  showToast('Identity saved','This is who you are becoming.');
}
// Set/edit "who you're becoming" right where it's shown — no hunting through Settings. Used by the
// morning's identity line so its empty state invites and acts, instead of pointing elsewhere.
function editIdentity(){
  const cur = (ls('totry_identity')||'').replace(/^I am becoming a person who /i,'');
  if(typeof openFormModal!=='function'){ if(typeof go==='function') go('settings'); return; }
  openFormModal('Who you’re becoming','Finish the sentence. This is the person today is for — you can change it anytime.',[{id:'identity',label:'I am becoming a person who…',type:'text',placeholder:'keeps their promises, even to themselves',value:cur}],'Save',(vals)=>{
    const t=(vals.identity||'').trim(); if(!t) return 'Just name one thing.';
    // GATED, 30 Sep 2026. The IN-APP twin of onboarding's identity sentence, which was gated on 5 Sep. This is the field a person actually uses to CHANGE it, and it prefixes "I am becoming a person who " onto whatever it is handed, then shows it as the morning focus.
    const _cc = (typeof journalCrisisOf==='function') ? (journalCrisisOf(t)) : null;
    if(_cc){
      setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_cc, null, { saved: false }); }catch(_){ } }, 250);
      return true;
    }
    const full = _identitySentence(t);
    if(!full) return 'Just name one thing.';
    ls('totry_identity',full);
    if(typeof renderHomeGreeting==='function') renderHomeGreeting();
    if(typeof showMorningFocus==='function') showMorningFocus();
    if(typeof showToast==='function') showToast('Identity saved','This is who you are becoming.');
    return true;
  });
}

// ── SEASONS ───────────────────────────────────────────────────
const SEASONS={
  Fighting:{emoji:'&#x2694;&#xfe0f;',desc:'In the trenches. Daily battle with vices, urges, old patterns.'},
  Rebuilding:{emoji:'&#x1f527;',desc:'Coming back after a hard period. Picking up pieces and getting steady again.'},
  Building:{emoji:'&#x1f9f1;',desc:'Stable now. Stacking habits, growing, going from okay to great.'},
  Celebrating:{emoji:'&#x1f389;',desc:'Things are clicking. Wins are real. Keeping momentum.'},
  Grieving:{emoji:'&#x1f494;',desc:'Loss, heartbreak, or pain you are carrying. Survival mode is okay.'},
  Resting:{emoji:'&#x1f338;',desc:'Recovering. Not pushing. This is also part of becoming.'}
};


// The six seasons as a pick-one list, the way Settings draws one: a tile, the name, what it means, and a
// check on the one in force. They were six bordered boxes with an emoji leading each name and the
// chosen one filled with the tint. The same tap, the same write, the same toast.
const SEASON_ICONS={
  Fighting:['shield','red'], Rebuilding:['tool','orange'], Building:['sprout','green'],
  Celebrating:['sparkle','yellow'], Grieving:['heartbreak','indigo'], Resting:['moon','teal']
};
function renderSeasonSettings(){
  const container=document.getElementById('settings-seasons');
  if(!container)return;
  const current=ls('totry_season')||'Building';
  container.innerHTML='';
  Object.entries(SEASONS).forEach(([name,data])=>{
    const ic=SEASON_ICONS[name]||['leaf','gray'];
    const on=(name===current);
    const tpl=document.createElement('div');
    tpl.innerHTML=iosRow({ tag:'button', icon:ic[0], tone:ic[1], title:name, sub:data.desc, cls:(on?'active':''),
      trailing:'<span class="ios-row-check">'+svgIcon('check',16)+'</span>' });
    const chip=tpl.firstElementChild;
    chip.type='button';
    chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    chip.onclick=()=>{
      ls('totry_season',name);
      renderSeasonSettings();
      showToast('Season set',name+' — the app will speak to you accordingly.');
    };
    container.appendChild(chip);
  });
}

// ── DAILY CHECK-IN ────────────────────────────────────────────
function maybeShowCheckin(){
  const today=dayKeyOf();
  const last=ls('totry_checkin_last');
  if(last===today)return;
  const skip=ls('totry_checkin_skip');
  if(skip===today)return;
  const strip=document.getElementById('daily-checkin');
  if(strip)strip.style.display='block';
}

function skipCheckin(){
  ls('totry_checkin_skip',dayKeyOf());
  const strip=document.getElementById('daily-checkin');
  if(strip)strip.style.display='none';
}

function saveCheckin(){
  // Read from data attrs (new tap-to-pick UI)
  const phys = document.querySelector('.ci-dot-row[data-target="physical"]');
  const emot = document.querySelector('.ci-dot-row[data-target="emotional"]');
  const spir = document.querySelector('.ci-dot-row[data-target="spiritual"]');
  const p = parseInt(phys?.dataset.value || 0);
  const e = parseInt(emot?.dataset.value || 0);
  const s = parseInt(spir?.dataset.value || 0);
  if(!p || !e || !s){
    showToast('Quick tap','Pick a value for each before saving.');
    return;
  }
  haptic('success');
  const today=dayKeyOf();
  const prevCheckins = ls('totry_checkins') || [];
  const prevLast = ls('totry_checkin_last');
  const checkins=[...prevCheckins];
  checkins.unshift({date:today,ts:new Date().toISOString(),physical:p,emotional:e,spiritual:s,day:getDayCount()});
  ls('totry_checkins',checkins.slice(0,300)); // unified: was 90 here vs 300 elsewhere — the smaller cap deleted 210 check-ins
  ls('totry_checkin_last',today);
  const strip=document.getElementById('daily-checkin');
  if(strip)strip.style.display='none';
  // Show undo
  showUndo('Check-in saved', () => {
    ls('totry_checkins', prevCheckins);
    if(prevLast === null || prevLast === undefined) localStorage.removeItem('totry_checkin_last');
    else ls('totry_checkin_last', prevLast);
    if(strip)strip.style.display='block';
  });
}

// The days somebody kept coming back, with one missed day forgiven. Only the grace card says it.
function getResilienceStreak(){
  const start=ls('totry_start');
  if(!start)return 1;
  const today=new Date();today.setHours(0,0,0,0);
  // READ THE LOGS ONCE. This used to re-read and re-parse every morning, evening, journal entry,
  // workout and check-in INSIDE the day loop — 365 passes over five stores, each one re-running
  // JSON.parse and building a Date per row. For a person a year in that is ~1 second of blocked main
  // thread every time Home renders; measured at 7ms for a new user and 0.9-1.1s for a long one.
  // One pass, into a Set of local date strings, then the day walk is O(days).
  const _days = new Set();
  const _add = (ts) => { try{ if(ts!=null) _days.add(dayKeyOf(ts)); }catch(_){ } };
  try{ ritualLog('totry_mornings').forEach(m => _add(m && m.ts)); }catch(_){ }
  try{ ritualLog('totry_evenings').forEach(e => _add(e && e.ts)); }catch(_){ }
  try{ (ls('totry_journal')||[]).forEach(j => _add(j && j.ts)); }catch(_){ }
  try{ (ls('totry_workouts')||[]).forEach(w => _add(w && w.ts)); }catch(_){ }
  try{ (ls('totry_checkins')||[]).forEach(c => { if(c && c.date) _days.add(c.date); }); }catch(_){ }
  try{ const lo = ls('totry_last_open'); if(lo) _days.add(lo); }catch(_){ }
  // NO 365 CAP. The loop stopped at a year, so someone who had shown up every day for 500 days was
  // told 365 and the number never moved again — the one person the tile exists for is the one it
  // stops counting for. Bounded by their own history instead, with a sane ceiling for corrupt data.
  const _startMs = (function(){ try{ const d=new Date(start); d.setHours(0,0,0,0); return d.getTime(); }catch(_){ return NaN; } })();
  const _sinceStart = isFinite(_startMs) ? Math.floor((today.getTime()-_startMs)/86400000)+1 : 365;
  const _limit = Math.max(1, Math.min(_sinceStart + 2, 20000));
  let streak=0;let _graceUsed=false;
  for(let i=0;i<_limit;i++){
    const checkDate=new Date(today);
    checkDate.setDate(today.getDate()-i);
    const dateStr=dayKeyOf(checkDate);
    const hasActivity = _days.has(dateStr);
    // NEVER MISS TWICE (Lally 2010): a single off day never breaks the chain, but two IN A ROW does.
    // The allowance resets on every day they showed up — so it forgives each isolated gap, not just
    // the first one in the whole history.
    if(hasActivity){ streak++; _graceUsed=false; }
    else if(i===0)continue;                              // today not logged yet — that's fine
    else if(!_graceUsed){ _graceUsed=true; continue; }   // one missed day: forgiven
    else break;                                          // two in a row: the stretch ends
  }
  return Math.max(streak,1);
}

// ── PROMISE LOG ──────────────────────────────────────────────

function markPromise(id,status){
  const promises=ls('totry_promises')||[];
  const p=promises.find(p=>p.id===id);
  if(!p)return;
  p.status=status;
  p.resolvedAt=new Date().toISOString();
  ls('totry_promises',promises);
  renderPromises();
  if(status==='kept'){
    showToast('Promise kept','One more brick in who you are becoming.');
  }else{
    showToast('Honest','Acknowledging is the first step to keeping the next one.');
  }
}

function renderPromises(){
  const promises=ls('totry_promises')||[];
  const dueList=document.getElementById('promises-due');
  const list=document.getElementById('promises-list');
  if(!list||!dueList)return;
  const now=Date.now();
  const dueNow=promises.filter(p=>p.status==='pending'&&new Date(p.due).getTime()<=now);
  const pending=promises.filter(p=>p.status==='pending'&&new Date(p.due).getTime()>now);
  const resolved=promises.filter(p=>p.status!=='pending');

  // Due now
  if(dueNow.length){
    dueList.innerHTML='<div class="lbl" style="margin-bottom:6px;color:var(--go)">Time to check in</div>';
    dueNow.forEach(p=>{
      const card=document.createElement('div');
      card.className='promise-card pending';
      card.innerHTML='<div class="promise-text">"'+_escFew(p.text)+'"</div>'+
        '<div class="promise-meta">Made Day '+p.day+' · <span class="status">Did you keep this?</span></div>'+
        '<div class="promise-actions">'+
        '<button class="keep" onclick="markPromise('+p.id+',\'kept\')">Yes, I kept it</button>'+
        '<button class="break" onclick="markPromise('+p.id+',\'broken\')">No, I did not</button>'+
        '</div>';
      dueList.appendChild(card);
    });
  }else{
    dueList.innerHTML='';
  }

  // Active + history
  list.innerHTML='';
  if(pending.length){
    const hdr=document.createElement('div');
    hdr.className='lbl';
    hdr.textContent='Active promises';
    list.appendChild(hdr);
    pending.forEach(p=>{
      const dueDate=new Date(p.due).toLocaleDateString('en-AU',{day:'numeric',month:'short'});
      const card=document.createElement('div');
      card.className='promise-card pending';
      card.innerHTML='<div class="promise-text">"'+_escFew(p.text)+'"</div>'+
        '<div class="promise-meta">Made Day '+p.day+' · <span class="status">Due '+dueDate+'</span></div>';
      list.appendChild(card);
    });
  }
  if(resolved.length){
    const kept=resolved.filter(p=>p.status==='kept').length;
    const broken=resolved.filter(p=>p.status==='broken').length;
    const ratio=resolved.length>0?Math.round((kept/resolved.length)*100):0;
    const hdr=document.createElement('div');
    hdr.className='lbl';
    hdr.innerHTML='History · <span style="color:var(--gr);text-transform:none;letter-spacing:0">'+kept+' kept</span> · <span style="color:var(--re);text-transform:none;letter-spacing:0">'+broken+' broken</span> · '+ratio+'% kept';
    list.appendChild(hdr);
    resolved.slice(0,10).forEach(p=>{
      const card=document.createElement('div');
      card.className='promise-card '+p.status;
      card.innerHTML='<div class="promise-text">"'+_escFew(p.text)+'"</div>'+
        '<div class="promise-meta">Day '+p.day+' · <span class="status">'+p.status+'</span></div>';
      list.appendChild(card);
    });
  }
  if(!pending.length&&!resolved.length&&!dueNow.length){
    list.innerHTML='<p class="empty-note">No promises logged yet.<br>The first one is always the hardest.</p>';
  }
}

// ── SABBATH MODE (Sundays only) ───────────────────────────────
function applySabbathMode(){
  const today=new Date();
  const isSunday=today.getDay()===0;
  const app=document.querySelector('.app');
  if(app)app.classList.toggle('sabbath-mode',isSunday);
}

// ── EXTEND setReflectTab for promises ─────────────────────────
// setReflectTab promises panel handled in main function above

// The "would they see" answer is now saved directly on the evening record (entry.see) inside
// completeEvening — synced, shown back in the journal, and fed to the brother's context. The old
// wrapper that siloed it in an unread, unsynced totry_honest_q store has been retired.

// ── HOOK INTO initSettingsTab for identity + seasons ──────────
if(typeof initSettingsTab==='function'){
  const _origInitSettings=initSettingsTab;
  window.initSettingsTab=function(){
    _origInitSettings();
    setTimeout(()=>{
      const id=ls('totry_identity')||'';
      const v=id.replace(/^i am becoming a person who /i,'');
      const idEl=document.getElementById('settings-identity');
      if(idEl)idEl.value=v;
      renderSeasonSettings();
    },60);
  };
}

// ── HOOK INTO buildCtx for coach awareness of identity + season ──
if(typeof buildCtx==='function'){
  const _origBuildCtx=buildCtx;
  window.buildCtx=function(){
    const baseCtx=_origBuildCtx();
    const season=ls('totry_season')||'Building';
    // Only the mood rows carry physical/emotional/spiritual — the morning sleep tap writes
  // {kind:'sleep', scores:{…}} into the same store, and taking [0] blindly made that the
  // person's "most recent state".
  const checkins=(ls('totry_checkins')||[]).filter(c => c && c.physical!=null);
    const recent=checkins[0];
    let extras='';
    // No accessor, no identity: the fallback was the raw store, which is the open door it closes.
    const _idp = (typeof identityForPrompt==='function') ? identityForPrompt() : '';
    if(_idp)extras+='\nIDENTITY: '+_idp;   // scrubbed — see identityForPrompt
    if(season&&SEASONS[season])extras+='\nSEASON: '+season+' — '+SEASONS[season].desc;
    if(recent)extras+='\nLAST CHECK-IN ('+recent.date+'): Physical '+recent.physical+'/10, Emotional '+recent.emotional+'/10, Spiritual '+recent.spiritual+'/10';
    return baseCtx+extras+'\nWhen relevant, reference their identity statement and adapt your tone to their current season. Someone in Grieving needs different words than someone in Celebrating.';
  };
}

// ── HOOK INTO go() to refresh home identity elements ─────────
if(typeof go==='function'){
  const _origGoForIdentity=go;
  window.go=function(name){
    _origGoForIdentity(name);
    if(name==='morning'){
      maybeShowCheckin();
    }
    if(name==='home'){
      applySabbathMode();
    }
  };
}

// ── HOOK INTO initApp ─────────────────────────────────────────
if(typeof initApp==='function'){
  const _origInitApp=initApp;
  // initApp is async. This used to call it WITHOUT awaiting, then immediately run the renderers
  // below — so they read state the original had not finished assembling yet, and every caller that does
  // `await initApp()` was really only awaiting the wrapper. Await it, and keep the wrapper async so the
  // boot paths that await it still get a settled app.
  window.initApp=async function(){
    try{ await _origInitApp(); }catch(e){ console.warn('[initApp]', e); }
    try{ applySabbathMode(); }catch(_){}
    setTimeout(maybeShowCheckin,2000);
  };
}

// Handle browser back/forward buttons
window.addEventListener('popstate', (e) => {
  const target = (e.state && e.state.tab) ? e.state.tab : 'home';
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.nb').forEach(b=>{b.classList.remove('active');b.removeAttribute('aria-current');});
  const tab=document.getElementById('tab-'+target);
  if(tab)tab.classList.add('active');
  const navName = TABS.includes(target) ? target : (TAB_PARENT[target] || 'home');
  const navIdx = TABS.indexOf(navName);
  if(navIdx>=0){const _nb=document.querySelectorAll('.nb')[navIdx]; if(_nb){_nb.classList.add('active'); _nb.setAttribute('aria-current','page');}}
  if(typeof updateHubBackBar==='function') updateHubBackBar(target);
  if(typeof iosNavSync==='function') iosNavSync(target);
});

// Set initial history state to home
if(!history.state){
  try{ history.replaceState({tab:'home'}, '', '#home'); }catch(e){}
}


