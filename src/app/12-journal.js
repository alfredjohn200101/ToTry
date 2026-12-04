// ── JOURNAL ───────────────────────────────────────────────────
let curMood='\u{1F610}';
const PROMPTS=[
  'What was the hardest moment today and how did you handle it?','What did you choose well today, even if it was small?',
  'What is one thing you want to do differently tomorrow?','{faith}',
  'What vice tried to take hold today and what happened?','What are you most grateful for right now?',
  'What does the person you\'re becoming look like today?','What fear are you still carrying that you need to let go?',
  '{divine}','What would you tell yourself from a month ago?',
  'What does winning actually look like for you today?','Who are you doing this for, really?',
  'What is the one thing you\'re avoiding that you know you need to face?','How did your body feel today and what does that tell you?',
  'What does discipline feel like right now \u2014 punishment or identity?','What is the difference between who you were and who you\'re becoming?',
  'What do you need to forgive yourself for today?','What would you do tomorrow if you weren\'t afraid?',
  'If someone watched your whole day on replay, what would they see?','What promise did you keep today, even a small one?',
];
// Two of the twenty asked every reader about their faith and about God, two days in every twenty.
// They are tokens now, so the rotation stays at twenty and each reader is asked in their own words —
// a secular person, or anyone with faith dialled to light, gets a question that needs no belief.
function _journalPrompt(day){
  const p=PROMPTS[day%PROMPTS.length];
  if(p!=='{faith}'&&p!=='{divine}') return p;
  let id='secular', divine=null;
  try{ id=faithNudgeWords().id; divine=(id!=='secular')?(curFaith().divine||null):null; }catch(_){ id='secular'; divine=null; }
  if(p==='{faith}') return id==='secular'?'What did you stand for today, even quietly?':'How did your '+(divine?'faith':'practice')+' show up \u2014 or not \u2014 today?';
  return divine?'Where did '+divine+' show up today, even in something small?':'What small good thing showed up today that you almost missed?';
}
function openJournal(){
  curMood='\u{1F610}';
  document.querySelectorAll('.mood-btn').forEach(b=>b.classList.remove('on'));
  document.getElementById('journal-text').value='';
  document.getElementById('j-urges').value='';
  document.getElementById('j-wins').value='';
  const day=getDayCount();
  document.getElementById('journal-prompt').textContent='Day '+day+' \u2014 '+_journalPrompt(day);
  document.getElementById('journal-modal').classList.add('open');
}

// ── UNIVERSAL QUICK-JOURNAL (floating button) ─────────────────
// One-tap entry from anywhere in the app. Mood + 1 textarea + Save.
// Same data shape as the full journal so entries appear in the main list.
let _qjMood = '\u{1F642}';
function openQuickJournal(){
  try{ if(typeof haptic==='function') haptic('light'); }catch(_){ }   // parity with the chip beside it
  _qjMood = '\u{1F642}';
  closeOpenSheets();
  
  const moods = ['\u{1F60A}','\u{1F642}','\u{1F610}','\u{1F614}','\u{1F62D}','\u{1F621}','\u{1F914}','\u{1F525}'];
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:80vh"><div class="modal-handle"></div>' +
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">' +
      '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em">Quick journal · Day ' + getDayCount() + '</div>' +
    '</div>' +
    '<h3 style="margin-bottom:6px">Get it out</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:12px;line-height:1.55">Drop a thought, a feeling, what just happened. Saves straight to your journal.</p>' +
    
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px">How am I right now</div>' +
    '<div id="qj-mood-grid" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' +
      moods.map((mo, i) => '<button type="button" class="qj-mood-btn' + (i === 1 ? ' on' : '') + '" data-mood="' + mo + '" onclick="setQuickMood(this)" style="font-size:var(--t-title1);width:44px;height:44px;background:var(--bg3);border-radius:var(--rm);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.15s">' + mo + '</button>').join('') +
    '</div>' +
    
    '<textarea id="qj-text" placeholder="What\'s going on..." style="min-height:120px;font-size:var(--t-base);line-height:1.6;margin-bottom:14px" autofocus></textarea>' +
    '<button class="btn primary" onclick="saveQuickJournal()" style="margin-bottom:8px">Save entry</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  
  // Style the selected mood
  setTimeout(() => {
    const onBtn = m.querySelector('.qj-mood-btn.on');
    if(onBtn){ onBtn.style.background = 'var(--go)'; onBtn.style.borderColor = 'var(--go)'; }
    document.getElementById('qj-text')?.focus();
  }, 50);
}

function setQuickMood(btn){
  _qjMood = btn.dataset.mood;
  document.querySelectorAll('.qj-mood-btn').forEach(b => {
    b.classList.remove('on');
    b.style.background = 'var(--bg3)';
    b.style.borderColor = 'var(--bd)';
  });
  btn.classList.add('on');
  btn.style.background = 'var(--go)';
  btn.style.borderColor = 'var(--go)';
}

const JOURNAL_MAX = 20000;   // ~4,000 words. Long enough for anything real, short enough to not eat the device.
// Wins logged TODAY, from the dated record. Both journal writers used to compute
//   todayWins = (sum of every vice's lifetime w) - (ls('totry_wins_yesterday') || 0)
// and nothing in the app has ever written totry_wins_yesterday — zero write sites. So prevWins was
// always 0 and every journal entry was stamped with the person's LIFETIME win total as if it were that
// day's: someone 200 wins in wrote "47 wins" on a day they won twice. totry_fight_log is the honest
// dated record (each entry carries won + ts + date), so count from that instead of a phantom baseline.
function _winsOnDay(dayKey){
  try{
    const key = dayKey || dayKeyOf();
    return (ls('totry_fight_log')||[]).filter(function(e){
      if(!e || e.won !== true) return false;
      if(dayKeyNorm(e.date) === key) return true;
      if(e.ts){ try{ return dayKeyOf(e.ts) === key; }catch(_){ return false; } }
      return false;
    }).length;
  }catch(_){ return 0; }
}
function saveQuickJournal(){
  let text = document.getElementById('qj-text')?.value.trim();
  if(!text){ showToast('Empty', 'Write a few words first.'); return; }
  let _trimmed = false;
  if(text.length > JOURNAL_MAX){ text = text.slice(0, JOURNAL_MAX); _trimmed = true; }
  
  loadV();
  const todayKey = dayKeyOf();
  const autoUrges = vices.reduce((a,v) => a + (v.urgelog || []).filter(t => dayKeyOf(t) === todayKey).length, 0);
  const todayWins = _winsOnDay(todayKey);
  
  // "Get it out" is the fastest way into this app's journal and it had NO gate: someone typing the
  // hardest sentence of their life got "Saved \u2014 In your journal." and nothing else.
  const _qjCrisis = journalCrisisOf(text);

  const entries = ls('totry_journal') || [];
  entries.unshift({
    date: new Date().toLocaleDateString('en-AU', {weekday:'long', day:'numeric', month:'short', year:'numeric'}),
    ts: new Date().toISOString(),
    day: getDayCount(),
    mood: _qjMood,
    text: text,
    flagged: !!_qjCrisis,
    urges: autoUrges,
    wins: todayWins,
    quick: true
  });
  ls('totry_journal', entries.slice(0, 1200)); // was an inconsistent 90 here vs 365 elsewhere — unified to a years-long cap
  
  closeOpenSheets();
  if(typeof renderJournal === 'function') renderJournal();
  // Saved first, above \u2014 then met. Never celebrate over a disclosure.
  // Tell them their words were cut BEFORE the bridge takes over the screen. The crisis return sits above
  // the only line that honours _trimmed, so someone who wrote past the cap and ended on a disclosure had
  // their text silently truncated and was never told — at the one moment every word mattered most.
  if(_trimmed && _qjCrisis && typeof showToast==='function'){
    showToast('Saved', 'In your journal \u2014 though it was very long, so the last part was trimmed.');
  }
  if(journalMeetCrisis(_qjCrisis)) return;
  // Never trim someone's words without telling them.
  showToast('Saved', _trimmed ? 'In your journal \u2014 though it was very long, so the last part was trimmed.' : 'In your journal.');
  haptic('success');
}


function setMood(btn,mood){curMood=mood;document.querySelectorAll('.mood-btn').forEach(b=>b.classList.remove('on'));btn.classList.add('on');}
// Resolve an optional backdate <input type="date"> into the {ts,date,day} an entry expects.
// If blank or invalid, falls back to right now — so normal entries behave exactly as before.
function _resolveEntryDate(inputId){
  const el = document.getElementById(inputId);
  const v = el && el.value ? el.value.trim() : '';
  let d;
  if(v && /^\d{4}-\d{2}-\d{2}$/.test(v)){
    // Anchor to local noon so the date can't slip a day from timezone math.
    d = new Date(v + 'T12:00:00');
    if(isNaN(d.getTime())) d = new Date();
  } else { d = new Date(); }
  const now = new Date();
  if(d.getTime() > now.getTime()) d = now;           // never allow a future date
  return {
    ts: d.toISOString(),
    date: d.toLocaleDateString('en-AU', {weekday:'long', day:'numeric', month:'short', year:'numeric'}),
    day: (typeof getDayCountForDate === 'function') ? getDayCountForDate(d) : getDayCount(),
    backdated: !!v
  };
}
// THE ONLY JOURNAL READER ANY AI PATH MAY USE.
// v439 gated saveEntry, marked the entry flagged, and its comment named all three downstream leaks by
// name — "buildCtx's RECENT JOURNAL on every coach message, the morning prompt, and the weekly synthesis"
// — then claimed "it is marked so it never becomes AI context again". Only buildCtx was actually filtered.
// showAIMorningSentence took entry [0], the NEWEST one, which is precisely the entry just flagged, and
// generateWeeklySynthesis filtered by date but not by flag. Both run unconditionally on every Home tap.
// A person wrote the worst sentence they will ever type, got the crisis card, tapped Today — and the app
// sent that sentence to a third-party model twice. Proven by capturing the outbound request body.
//
// So the fix is not three filters, it is ONE ACCESSOR. Any path that feeds a model reads through this;
// forgetting it is now a visible choice rather than an oversight.
// The morning ritual's equivalent of safeJournal(). v463 made completeMorning PERSIST a flagged row
// instead of discarding the person's words — right, and it created a store that can now hold a
// disclosure. Two readers were filtered at the time (buildCtx and getLifeState) and the others were not,
// so the companion's prompt still shipped it to a model, and _wholeLifeReframe quoted it back mid-urge
// as "This morning you said…" — turning the worst sentence someone wrote into their stated aspiration.
//
// Fixing readers one at a time is what produced this; there are twenty-two of them. Anything that sends
// a morning anywhere — a model, or back to the person as encouragement — uses this. Counts, dates and
// streaks may keep using the raw store: they never surface the words.
function safeMornings(){
  try{ return (ls('totry_mornings') || []).filter(function(m){ return m && !m.flagged; }); }
  catch(_){ return []; }
}
function safeJournal(){
  try{ return (ls('totry_journal') || []).filter(function(e){ return e && !e.flagged; }); }
  catch(_){ return []; }
}

// ── THE JOURNAL CONTRACT, IN ONE PLACE ───────────────────────────────────────────────────────────
// FOUR surfaces write to totry_journal: the full journal (saveEntry), the quick "get it out" note
// (saveQuickJournal), the letting-go door (_letGoSaveJournal, placeholder "I miss…") and a reading-plan
// answer (_planAnswerSave, prompted with "However it comes out. Nobody reads this but you.").
// Only saveEntry gated. The other three saved a disclosure with a cheerful toast, left it UNFLAGGED —
// so safeJournal() above handed it to the model on the next request — and never showed anyone the
// bridge to real help. The two most likely places for a first disclosure were the two least guarded.
//
// Three copies of a gate are three things to remember; one is none. Same lesson as safeJournal() and
// geoCoarse(): make the safe path the only path.
//
// The contract, unchanged from saveEntry: the entry is ALWAYS saved, exactly as written. It is marked,
// never censored, never refused, never thrown back at the person. Grace over shame.
function journalCrisisOf(text){
  try{ return (typeof detectCrisis === 'function') ? detectCrisis(text) : null; }catch(_){ return null; }
}
// Call AFTER the entry is persisted. Returns true when it met the person, so the caller skips its
// ordinary success toast and any celebratory UI.
// `back` is an optional ROUTE BACK, and it exists because of one measured harm. At the Can't-start
// door a non-null from detectCrisis REPLACES the two-minute help-me-start flow with this card and
// no way to the thing the person came for — CLAUDE.md names that as the one door where a false
// positive is a takeover rather than noise. The bound was tightened on 7 Oct (15 of 15 ordinary
// sentences down to 4) and the four that remain are the measured cost of a bound that cannot tell
// "i cant cope anymore, i dont know what to do" from "there's nothing left, i don't know where to
// begin" — one word apart. So the door stops being all-or-nothing instead.
// IT DOES NOT WEAKEN THE CARD: the helpline keeps the screen and the primary position, the route
// back is a quiet secondary below Close, and every other caller passes nothing and is unchanged.
function journalMeetCrisis(kind, back, opts){
  if(!kind) return false;
  try{
    // :not([id]) is load-bearing — #journal-modal, #payday-modal and #rest-timer-overlay are STATIC
    // elements carrying .modal-bg, and the bare selector deleted them from the DOM permanently.
    document.querySelectorAll('.modal-bg:not([id])').forEach(function(m){ m.remove(); });
    const m = document.createElement('div');
    m.className = 'modal-bg open';
    m.style.alignItems = 'center';
    m.style.zIndex = '1000';   // setup covers the whole screen at 999; toasts (1200) and the app lock stay above this
    m.innerHTML = '<div class="modal" style="max-width:92vw"><div class="modal-handle"></div>' +
      '<div id="jgate-crisis-slot"></div>' +
      '<button class="btn" onclick="closeModal(this)" style="background:transparent;color:var(--tx3);font-size:var(--t-sm);margin-top:10px;background:var(--fill2)">Close</button>' +
      ((back && back.label && back.onclick)
        ? '<button class="btn quiet" onclick="closeModal(this);' + back.onclick + '" style="margin-top:6px">' + _escFew(back.label) + '</button>'
        : '') + '</div>';
    document.body.appendChild(m);
    if(typeof showCrisisResponse === 'function') showCrisisResponse('jgate-crisis-slot', kind);
  }catch(_){ }
  try{ if(typeof haptic === 'function') haptic('warning'); }catch(_){ }
  // DO NOT CLAIM A SAVE THAT DID NOT HAPPEN. Every door that reached here until now was a door
  // that had just PERSISTED what the person wrote, so 'Saved' was true. The universal search
  // stores nothing — it is a read — so the app was telling somebody it had kept a sentence it
  // had not kept, on the one surface where being believed matters most. `opts.saved === false`
  // is opt-in, so all nine existing callers keep the wording they were measured with.
  try{ if(typeof showToast === 'function'){
    if(opts && opts.saved === false) showToast('I read that', 'Please look at this.');
    else showToast('Saved', 'I read what you wrote. Please look at this.');
  } }catch(_){ }
  return true;
}

function saveEntry(){
  const text=document.getElementById('journal-text').value.trim();if(!text)return;
  // "Write honestly. This is just for you..." is an invitation to say the hardest thing, and this was the
  // one place that asked for it and then did nothing with it. No gate here, and the entry is fed back to
  // the AI three separate ways afterwards (buildCtx's RECENT JOURNAL on every coach message, the morning
  // prompt, and the weekly synthesis) — so a disclosure written here was quietly narrated to a model for
  // days. GRACE OVER SHAME: the entry is always saved, exactly as written. It is marked, not censored.
  let _jCrisis = null;
  try{ if(typeof detectCrisis === 'function') _jCrisis = detectCrisis(text); }catch(_){ }
  // Auto-pull vice stats from today's data
  loadV();
  // _urgeTs, not the raw entry: an urge logged through the deep-fight path is stored as
  // {ts, won} and dayKeyOf() returns '' for an object, so those never counted here at all.
  const autoUrges=vices.reduce((a,v)=>a+(v.urgelog||[]).filter(t=>dayKeyOf(_urgeTs(t))===dayKeyOf()).length,0);
  const todayWins=_winsOnDay();
  const entries=ls('totry_journal')||[];
  const when=_resolveEntryDate('journal-date');
  // If the user typed urge/win numbers, honour them (esp. useful when backdating a past day).
  const manualUrges=parseInt((document.getElementById('j-urges')||{}).value||'');
  const manualWins=parseInt((document.getElementById('j-wins')||{}).value||'');
  entries.push({date:when.date,ts:when.ts,day:when.day,mood:curMood,text,flagged:!!_jCrisis,urges:isNaN(manualUrges)?(when.backdated?0:autoUrges):manualUrges,wins:isNaN(manualWins)?(when.backdated?0:todayWins):manualWins,backdated:when.backdated});
  // Keep newest-first by timestamp so a backdated entry lands in the right place in the timeline.
  entries.sort((a,b)=>new Date(b.ts)-new Date(a.ts));
  ls('totry_journal',entries.slice(0,1200)); // unified journal cap — reflections persist for years
  const dm=document.getElementById('journal-modal'); if(dm) dm.classList.remove('open');
  const di=document.getElementById('journal-date'); if(di) di.value='';
  renderJournal();
  // If they wrote something serious, stop and meet them. The entry is already saved above — nothing they
  // wrote is refused or thrown back at them — and it is marked so it never becomes AI context again.
  if(_jCrisis){
    try{
      document.querySelectorAll('.modal-bg:not([id])').forEach(function(m){ m.remove(); });  /* :not([id]) is load-bearing. #journal-modal, #payday-modal and #rest-timer-overlay are STATIC elements that carry .modal-bg, so the bare selector deleted them from the DOM permanently. Three of these four sites are crisis paths I added in v434/v439 — meaning that after a person disclosed something serious, openJournal() threw on its first line ('Cannot set properties of null') and the journal composer was dead for the rest of the session. I diagnosed this exact symptom earlier as MY TEST's fault, which it also was; I did not check whether the shipped code did the same thing. It did. */
      const m = document.createElement('div');
      m.className = 'modal-bg open';
      m.style.alignItems = 'center';
      m.innerHTML = '<div class="modal" style="max-width:92vw"><div class="modal-handle"></div>' +
        '<div id="journal-crisis-slot"></div>' +
        '<button class="btn" onclick="closeModal(this)" style="background:transparent;color:var(--tx3);font-size:var(--t-sm);margin-top:10px;background:var(--fill2)">Close</button></div>';
      document.body.appendChild(m);
      if(typeof showCrisisResponse === 'function') showCrisisResponse('journal-crisis-slot', _jCrisis);
    }catch(_){ }
    if(typeof haptic==='function') haptic('warning');
    showToast('Saved', 'I read what you wrote. Please look at this.');
    return;
  }
  // saveQuickJournal fires haptic('success') for the same store. The longer, more deliberate write
  // got no confirmation at all — the person who invested most got the least.
  haptic('success');
  showToast(when.backdated?'Added':'Saved', when.backdated?('Backdated to '+when.date):'In your journal.');
}
function renderJournal(){
  const list=document.getElementById('journal-list');if(!list)return;
  // Unified timeline: journal entries + morning rituals + evening reflections, newest first,
  // so the whole inner life is reviewable in one place. Rituals are read-only here.
  const journal=(ls('totry_journal')||[]).map(e=>({kind:'journal', ts:e.ts||e.date, e}));
  const mornings=ritualLog('totry_mornings').map(m=>({kind:'morning', ts:m.ts, e:m}));
  const evenings=ritualLog('totry_evenings').map(v=>({kind:'evening', ts:v.ts, e:v}));
  const all=[...journal,...mornings,...evenings].sort((a,b)=>new Date(b.ts||0)-new Date(a.ts||0));
  // Empty: the app's empty state, with the privacy promise as its footnote. It was a centred italic
  // serif in the tertiary grey over a centred paragraph, also tertiary, holding three sentences.
  if(!all.length){list.innerHTML='<div class="ios-empty">'+svgIcon('book',44)+'<div class="ios-empty-title">Your journal is empty.</div><div class="ios-empty-body">Tap New entry, or complete a morning or evening reflection — they all gather here.</div></div><div class="ios-footnote">Nobody else reads your journal. It is backed up to your account so a lost phone can’t take it, and the coach sees a short excerpt so it can speak to what you’re actually carrying. Settings → Your data says exactly what goes where.</div>';return;}
  list.innerHTML='';
  // ONE ENTRY, ONE SHAPE, three kinds. Each was a grey-bordered box with its date in 11px tint, the mood
  // at 22px on a line of its own, the words at 15px secondary and its tags as 11px pills — green for
  // wins, RED for battles, on a screen that means grace. Now: the mood or the ritual's icon beside the
  // date as a footnote, the words at body size, and the facts as one footnote line.
  const sheet=(top, mood, body, actions)=>{const m=document.createElement('div');m.className='modal-bg open';
    m.innerHTML='<div class="modal"><div class="modal-handle"></div><div class="eyebrow">'+top+'</div><div class="je-sheet-mood">'+mood+'</div><div class="je-sheet-body">'+body+'</div>'+actions+'</div>';document.body.appendChild(m);};
  const qa=(q, a)=>'<div class="je-q">'+q+'</div><div class="selectable">'+a.replace(/</g,"&lt;")+'</div>';
  const closeBtn='<button class="btn" onclick="this.closest(\'.modal-bg\').remove()">Close</button>';
  all.forEach(rec=>{
    const e=rec.e;
    const item=document.createElement('div');item.className='j-entry';
    if(rec.kind==='journal'){
      const meta=[]; if(e.day) meta.push('Day '+e.day); if(e.wins>0) meta.push('<span class="good">+'+plural(e.wins,'win')+'</span>'); if(e.urges>0) meta.push(plural(e.urges,'battle'));
      item.innerHTML='<div class="je-top"><span class="je-mood">'+_escFew(e.mood||'')+'</span><span class="je-date">'+_escFew(e.date||'')+'</span></div><div class="je-prev">'+_escFew(String(e.text||'').slice(0,240))+'</div>'+(meta.length?'<div class="je-meta">'+meta.join(' · ')+'</div>':'');
      item.onclick=()=>sheet(_escFew(e.date||'')+(e.day?' — Day '+e.day:''), _escFew(e.mood||''),
        '<div class="selectable">'+_escFew(e.text||'')+'</div>',
        '<button class="btn danger" onclick="this.closest(\'.modal-bg\').remove();deleteJournalEntry(\''+String(e.ts||'').replace(/[\\'"\\\\]/g,'')+'\')">Delete this entry</button>'+closeBtn);
    } else if(rec.kind==='morning'){
      const parts=[]; if(e.gratitude)parts.push('Grateful: '+_escFew(e.gratitude)); if(e.intention)parts.push('Intention: '+_escFew(e.intention));
      const hasContent = e.gratitude || e.intention;
      const preview = parts.join(' · ') || (hasContent ? 'Morning ritual' : 'Morning completed — no notes written');
      item.innerHTML='<div class="je-top"><span class="je-mood">'+svgIcon("sunrise")+'</span><span class="je-date">'+_escFew(e.date||'')+'</span></div><div class="je-prev">'+preview+'</div><div class="je-meta">Morning'+(e.day?' — Day '+e.day:'')+'</div>';
      item.onclick=()=>sheet(_escFew(e.date||'')+' — Morning'+(e.day?', Day '+e.day:''), svgIcon("sunrise",26),
        hasContent
          ? ((e.gratitude?qa('One thing I was grateful for', e.gratitude):'')+(e.intention?qa('My intention', e.intention):''))
          : '<div class="card-body">You completed your morning ritual this day, but didn’t write a gratitude or intention. That’s okay — showing up is what counts.</div>',
        closeBtn);
    } else {
      const RAT=['','Rough','Hard','Okay','Good','Strong'];
      const parts=[]; if(e.win)parts.push('Win: '+_escFew(e.win)); if(e.release)parts.push('Released: '+_escFew(e.release)); if(e.see)parts.push('Honest: '+_escFew(e.see));
      const meta=['Evening'+(e.rating?' — '+RAT[e.rating]:'')]; if(e.steps) meta.push(e.steps+' steps');
      item.innerHTML='<div class="je-top"><span class="je-mood">'+svgIcon("moon")+'</span><span class="je-date">'+_escFew(e.date||'')+'</span></div><div class="je-prev">'+(parts.join(' · ')||'Evening reflection')+'</div><div class="je-meta">'+meta.join(' · ')+'</div>';
      item.onclick=()=>sheet(_escFew(e.date||'')+' — Evening'+(e.rating?', '+RAT[e.rating]:''), svgIcon("moon",26),
        (e.win?qa('One win', e.win):'')+(e.release?qa('Released', e.release):'')+(e.see?qa('If the people they love had watched today', e.see):'')+(e.goalsHit?'<div class="je-q">Goals hit: '+_escFew(String(e.goalsHit))+'</div>':''),
        closeBtn);
    }
    list.appendChild(item);
  });
}

