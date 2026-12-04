// ── WEIGHT UNITS ─────────────────────────────────────────────────────────────────────────────
// Storage is ALWAYS kilograms. The whole app's maths depends on it — Mifflin-St Jeor takes kg, the
// recomp read compares kg, the CSV importers convert lb to kg on the way in. Nothing below changes a
// stored number; this layer converts only at the two edges, display and entry.
//
// Before this existed, the weight-unit setting relabelled exactly ONE line and converted nothing, so
// picking "lb" showed a person their 82.4kg as "82.4 lb" — a real number, a real unit, and the wrong
// reading by a factor of 2.2 — while "82.4kg" sat three lines below it on the same screen. Worse, a
// person typing 180 meaning pounds had 180 stored and fed to the calorie maths as kilograms, which
// produces a confidently wrong target. The setting was honest about this in its own label ("lb (label
// only)") rather than sweeping half the sites, which was the right call until someone did the work.
//
// Body weight only. A lifted load is a different quantity and stays in kg — see the note on the
// setting itself.
// The static labels are markup, so they have to be told. Called on boot, on tab changes and by the
// setting itself — a label still saying "(kg)" over a box a person is typing pounds into is exactly
// how 180lb got stored as 180kg.
// Open on the day it is for, or the moment it is asked for; a Sunday-night reflection has no business
// standing between a Tuesday and their weight history. If one is already part-written it stays open,
// because a half-finished answer that disappears behind a tap is the same as a lost one.
function toggleWeeklyCheckin(){
  const body = document.getElementById('wk-body');
  const btn = document.getElementById('wk-open');
  if(!body || !btn) return;
  const open = body.style.display === 'none';
  window.__wkUserSet = open;          // their choice outranks the day-of-week default for the session
  body.style.display = open ? '' : 'none';
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if(open) try{ body.scrollIntoView({behavior:'smooth', block:'start'}); }catch(_){ }
}

function syncWeeklyCheckin(){
  const body = document.getElementById('wk-body');
  const btn = document.getElementById('wk-open');
  const sum = document.getElementById('wk-open-sum');
  if(!body || !btn) return;
  const dow = new Date().getDay();               // 0 Sun, 1 Mon
  let started = false;
  try{
    started = ['wk-win','wk-struggle','wk-focus'].some(function(id){
      const el = document.getElementById(id); return !!(el && String(el.value || '').trim());
    });
  }catch(_){ }
  const due = dow === 0 || dow === 1;
  // This ran on every entry to Track and set the display from scratch, so closing the panel on a
  // Sunday and stepping away for one screen brought all 1,123px straight back. A person's own tap has
  // to outrank the default, or the default is not a default — it is an argument.
  const open = (window.__wkUserSet != null) ? window.__wkUserSet : (due || started);
  body.style.display = open ? '' : 'none';
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if(sum) sum.textContent = started ? 'in progress' : (due ? 'due today' : 'about 4 minutes');
}

function syncWeightUnitLabels(){
  const u = wUnit();
  const lbl = document.getElementById('tdee-weight-label');
  if(lbl) lbl.textContent = 'Weight (' + u + ')';
  // The box under that label kept a hardcoded "75" — a kilogram hint sitting beneath the word (lb),
  // so the one example the app offers a pounds user was a number no adult weighs in pounds. The label
  // was already swapping here; the placeholder simply never came with it.
  const tw = document.getElementById('tdee-weight');
  if(tw) tw.placeholder = String(Math.round(kgToDisp(75)));
  const bw = document.getElementById('bod-weight');
  if(bw) bw.placeholder = 'Weight (' + u + ')';
  document.querySelectorAll('[data-weight-unit]').forEach(function(el){ el.textContent = u; });
}
const _LB_PER_KG = 2.20462262;
function wUnit(){ return (ls('totry_weight_unit') === 'lb') ? 'lb' : 'kg'; }
// kg → whatever the person reads in
function kgToDisp(kg){
  const n = parseFloat(kg);
  if(!isFinite(n)) return n;
  return wUnit() === 'lb' ? Math.round(n * _LB_PER_KG * 10) / 10 : n;
}
// what the person typed → kg. Rounded to 2dp so a lb entry round-trips to the same tenth it was
// typed as, instead of drifting by a gram every time it is redisplayed.
function dispToKg(v){
  const n = parseFloat(v);
  if(!isFinite(n)) return n;
  return wUnit() === 'lb' ? Math.round((n / _LB_PER_KG) * 100) / 100 : n;
}
// The one formatter. Pass kg, get the string a person should see.
function wFmt(kg, opts){
  opts = opts || {};
  const n = parseFloat(kg);
  if(!isFinite(n)) return opts.blank != null ? opts.blank : '\u2014';
  const d = kgToDisp(n);
  const r = (opts.round === 0) ? Math.round(d) : Math.round(d * 10) / 10;
  const sign = (opts.signed && r > 0) ? '+' : '';
  return sign + r + (opts.bare ? '' : wUnit());
}
// A CHANGE in weight converts as a magnitude — never call kgToDisp on a difference and then add a
// unit by hand, because a delta of 0 must stay 0 and a negative must stay negative.
function wDelta(kgDiff, opts){
  opts = opts || {};
  const n = parseFloat(kgDiff);
  if(!isFinite(n)) return opts.blank != null ? opts.blank : '\u2014';
  if(n === 0) return opts.zero != null ? opts.zero : ('0' + wUnit());
  // A MINUS SIGN IS NOT A HYPHEN. This inherited JavaScript's ASCII '-' from Number#toString, so the
  // Change tile read "-3.7kg" while the same component in Money writes '−' into its own stat
  // value. One component, two ways of spelling one sign. Display only — the number is untouched.
  const s = wFmt(n, { signed:true });
  return s.charAt(0) === '-' ? '−' + s.slice(1) : s;
}

// THE RESPONSE TO A DISCLOSURE IS NOT A STEP IN A HAPPY PATH. It used to live inline at the bottom of
// logBody, below two early returns — so v568's new 20–400 weight band, sitting 80 lines above it, could
// outrank it: a man who wrote "i want to kill myself" under "What got in your way? Honest answers
// only." AND fat-fingered 854 into the weight box (the patch's own example of a missed decimal) got a
// grey "Check that weight" toast and nothing else. No card, no helpline, no bridge to a human. The
// identical sentence with the weight box left blank reached the full crisis response, so the validation
// rule was the only difference. That is the same fail-open shape as the smart-quote gate, and CLAUDE.md
// is explicit that every entry point stays gated. One implementation now, reachable from every exit.
function _wkCrisisRespond(c){
  if(!c) return;
  haptic('warning');
  // Presented as a modal, the same way the weekly read itself is — an inline card at the top of the
  // Track tab could be scrolled past by someone who has just closed the form.
  try{
    if(typeof showCrisisResponse === 'function'){
      document.querySelectorAll('.modal-bg:not([id])').forEach(function(m){ m.remove(); });  /* :not([id]) is load-bearing. #journal-modal, #payday-modal and #rest-timer-overlay are STATIC elements that carry .modal-bg, so the bare selector deleted them from the DOM permanently. Three of these four sites are crisis paths I added in v434/v439 — meaning that after a person disclosed something serious, openJournal() threw on its first line ('Cannot set properties of null') and the journal composer was dead for the rest of the session. I diagnosed this exact symptom earlier as MY TEST's fault, which it also was; I did not check whether the shipped code did the same thing. It did. */
      const m = document.createElement('div');
      m.className = 'modal-bg open';
      m.style.alignItems = 'center';
      m.innerHTML = '<div class="modal" style="max-width:92vw">' +
        '<div class="modal-handle"></div>' +
        '<div id="wk-crisis-slot"></div>' +
        '<button class="btn" onclick="closeModal(this)" style="background:transparent;color:var(--tx3);font-size:var(--t-sm);margin-top:10px;background:var(--fill2)">Close</button>' +
      '</div>';
      document.body.appendChild(m);
      showCrisisResponse('wk-crisis-slot', c);
    }
  }catch(_){ }
}
// ── BODY ──────────────────────────────────────────────────────
async function logBody(){
  const w=dispToKg(parseFloat(document.getElementById('bod-weight').value||'0'));   // typed in their unit, stored in kg
  // A SLIDER NOBODY MOVED IS NOT A 5. These read .value unconditionally, and a range input's value
  // is its midpoint whether or not anyone touched it — so an entirely untouched weekly check-in
  // saved a full record of six 5/10s. Those numbers are not inert: they feed computeReadiness(),
  // they go to the coach in the brief, and the Track history card prints them back at the person as
  // "Train 5/10 · Food 5/10 · Sleep 5/10" — six answers they never gave. The sliders now mark
  // themselves on first move (see the oninput handlers in shell-head.html); unanswered reads null,
  // and null means the question was not answered rather than answered in the middle.
  const _score = id => { const el = document.getElementById(id);
    return (el && el.dataset && el.dataset.touched) ? parseInt(el.value || 0) : null; };
  const trainScore=_score('wk-train');
  const nutScore=_score('wk-nut');
  const sleepScore=_score('wk-sleep');
  const stressScore=_score('wk-stress');
  const energyScore=_score('wk-energy');
  const faithScore=_score('wk-faith');
  const winText=document.getElementById('wk-win')?.value.trim()||'';
  const struggleText=document.getElementById('wk-struggle')?.value.trim()||'';
  const focusText=document.getElementById('wk-focus')?.value.trim()||'';
  // Detected HERE, where the text is read — not further down where it used to be. My first attempt at
  // flagging the stored entry referenced _wkCrisis before its `let`, which is a TDZ ReferenceError; and
  // because that line sat inside a try/catch the error would have been SWALLOWED and the flag silently
  // never set. A gate that appears to work and does nothing is the exact failure this file keeps having.
  let _wkCrisis = null;
  // EACH FIELD, NEVER THE JOIN — see crisisInAny. The Sunday check-in is crisis door #11 and its
  // three boxes were judged as one string, so a disclosure in the win box was silenced by an
  // ordinary struggle or focus typed after it.
  try{ if(typeof crisisInAny === 'function') _wkCrisis = crisisInAny([winText, struggleText, focusText]); }catch(_){ }

  
  // THE SAME 20-400 BAND THE OTHER THREE WEIGH-IN DOORS ENFORCE. saveQuickWeight and both import
  // paths all refuse a number outside it; this door — the Sunday check-in — took anything. A missed
  // decimal point (854 for 85.4) was accepted in silence and did not stop at a wrong tile: the weight
  // feeds the calorie and macro maths, so one fat-finger permanently rewrote the daily targets, and
  // the person is then coached against them. Weight is OPTIONAL here, so a blank field still passes —
  // it is only a number that cannot be a body that is refused.
  if(w && (w < 20 || w > 400)){
    _wkCrisisRespond(_wkCrisis);   // a number no body can be never outranks a sentence like that one
    showToast('Check that weight', 'Between ' + wFmt(20, {round:0}) + ' and ' + wFmt(400, {round:0}) + '. Nothing else you typed is lost.');
    return;
  }
  // Require AT LEAST weight OR scores OR text - some data to be useful
  // trainScore was always 5 and therefore always truthy, so this guard was dead code and a wholly
  // empty check-in saved silently. With an untouched slider now reading null it can actually fire.
  const hasAnyData = w > 0 || trainScore != null || nutScore != null || sleepScore != null ||
                     stressScore != null || energyScore != null || faithScore != null ||
                     winText || struggleText || focusText;
  if(!hasAnyData){
    showToast('Add some data','Fill in at least weight, scores, or text before logging.');
    return;
  }
  
  const entries=ls('totry_body')||[];
  const newEntry={
    date:new Date().toLocaleDateString('en-AU',{day:'numeric',month:'short'}),
    ts:new Date().toISOString(),
    weight:w,
    // NO bf KEY AT ALL. This read #bod-bf, which has never existed in the markup (bod-weight and
    // bod-note beside it both do), so it was always 0 — and the same-day merge below is an
    // Object.assign that guards weight and photo but not this. Someone who photographed their
    // smart-scale screen, let the app read 18.4% into today's entry, then did their Sunday
    // check-in the same day watched the body-fat line vanish and the stored value become 0.
    // Omitting the key lets the merge keep prev.bf, and the `e.bf>0` readers handle undefined.
    // Body fat has a real home in the Measurements card (#meas-bf), where this card's copy points.
    note:document.getElementById('bod-note')?.value.trim()||'',
    photo:_pendingBodyPhoto,
    // New PT-coach dimensions
    scores:{
      train:trainScore,
      nutrition:nutScore,
      sleep:sleepScore,
      stress:stressScore,
      energy:energyScore,
      faith:faithScore
    },
    win:winText,
    struggle:struggleText,
    focus:focusText
  };
  // FLAG IT, like the journal does. v434 gated this surface — the crisis card fires and the AI weekly
  // read is skipped — but it never MARKED what it stored, so the struggle text sat unflagged in
  // totry_body and every later reader could still hand it to a model. Gating the moment is not the
  // same as gating the record; that is the whole lesson of v449.
  try{ if(_wkCrisis) newEntry.flagged = true; }catch(_){ }
  // ONE WEIGH-IN PER DAY, WHICHEVER DOOR YOU CAME THROUGH. saveQuickWeight already finds today's
  // entry and replaces it; this unconditionally unshifted a second one — and in a different date
  // format ("4 Sept" here vs "04/09/2026" there), so RECENT WEIGH-INS showed the same day twice with
  // two different weights and no way to tell which was current. Same identity test saveQuickWeight
  // uses (ts first, falling back to either date string), and a merge rather than a clobber so a
  // check-in with no weight typed cannot wipe a weight logged earlier the same day.
  const _todayFull = dayKeyOf();
  const _todayShort = new Date().toLocaleDateString('en-AU',{day:'numeric',month:'short'});
  const _iToday = entries.findIndex(e => e && (e.ts
    ? dayKeyOf(e.ts) === _todayFull
    : (e.date === _todayShort || dayKeyNorm(e.date) === _todayFull)));
  if(_iToday > -1){
    const prev = entries[_iToday];
    const merged = Object.assign({}, prev, newEntry);
    if(!(newEntry.weight > 0) && prev.weight > 0) merged.weight = prev.weight;   // never lose a weight
    if(!newEntry.photo && prev.photo) merged.photo = prev.photo;
    // AND NEVER LOSE AN ANSWER EITHER. The weight and the photo were guarded and the six weekly
    // scores, the win, the struggle, the focus and the note were not — so a second check-in the same
    // day (to add a weight they had remembered, which is the ordinary reason) overwrote everything the
    // first one recorded. It has always done that; what changed in v600.4 is that an untouched slider
    // now reads null instead of a fabricated 5, so the destruction is visible rather than disguised.
    // Merge per field: a value they gave this time wins, anything they left blank keeps what was there.
    if(prev.scores){
      const _ps = prev.scores, _ns = newEntry.scores || {}, _ms = {};
      ['train','nutrition','sleep','stress','energy','faith'].forEach(function(f){
        _ms[f] = (_ns[f] != null) ? _ns[f] : (_ps[f] != null ? _ps[f] : null);
      });
      merged.scores = _ms;
    }
    ['win','struggle','focus','note'].forEach(function(f){
      const _n = newEntry[f];
      if((_n == null || _n === '') && prev[f]) merged[f] = prev[f];
    });
    merged.date = prev.date;                                   // keep the day's existing identity
    entries[_iToday] = merged;
  } else {
    entries.unshift(newEntry);
  }
  ls('totry_body',entries.slice(0,1000));
  
  // Reset form
  ['bod-weight','bod-note','wk-win','wk-struggle','wk-focus'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.value='';
  });
  ['wk-train','wk-nut','wk-sleep','wk-stress','wk-energy','wk-faith'].forEach(id=>{
    // CLEAR THE FLAG WITH THE VALUE. "A slider nobody moved is not a 5" was fixed at the READ
    // (_score returns null unless dataset.touched) and never at the reset, so the flag survived
    // the first check-in of a session: doing a second one ten minutes later, to add a weight they
    // had remembered, recorded six scores of 5 they never gave — which then fed readiness and
    // the weekly read. The label already shows a dash for unanswered; this makes the data agree.
    const el=document.getElementById(id);
    if(el){ el.value=5; try{ delete el.dataset.touched; }catch(_){} }
    const valEl=document.getElementById(id+'-val');if(valEl)valEl.textContent='—';
  });
  
  _pendingBodyPhoto = null;
  // #bod-photo / #bod-photo-preview are from a photo-in-the-check-in design that no longer exists;
  // progress photos live in #progress-photo-input / handleProgressPhoto().
  
  renderBody();
  renderBodyCollage();
  
  // Auto-adjust calorie target if weight trend supports it
  adjustCaloriesFromWeightTrend();
  
  // THE 8TH FREE-TEXT -> LLM SURFACE, and it had no crisis gate at all.
  // "What got in your way? Honest answers only." invites exactly the sentence that matters most, and
  // every other AI entry point in this app runs detectCrisis() before api(). This one went straight from
  // the textarea into generateWeeklyCoachResponse -> "Biggest struggle: ..." -> a third-party model.
  // Someone answering that prompt honestly at their worst got no resources and no bridge to a human.
  //
  // GRACE OVER SHAME: their words are already saved above, and they stay saved. Nothing they wrote is
  // discarded or thrown back at them. What changes is that the app stops to meet them instead of sending
  // the sentence off for a cheerful weekly read.
  if(_wkCrisis){
    _wkCrisisRespond(_wkCrisis);
    showToast('Check-in saved', 'I read what you wrote. Please look at this.');
    return;                                    // no AI weekly read on top of a disclosure
  }
  
  haptic('celebrate');
  showToast('Check-in logged','Your coach is reading your week...');
  
  // If we have scores/text, trigger AI coach response
  if(trainScore != null && (winText || struggleText || focusText)){
    setTimeout(()=>generateWeeklyCoachResponse(newEntry), 1500);
  }
}

// Dynamic calorie adjustment based on weight trend
function adjustCaloriesFromWeightTrend(){
  const entries = ls('totry_body') || [];
  if(entries.length < 3) return; // Need at least 3 data points
  // HONOUR THE THROTTLE THAT WAS ALREADY BEING WRITTEN. totry_weight_trend stores a lastCheck on every
  // adjustment and nothing ever read it, while all three call sites are weigh-in saves — so someone who
  // logged their weight three times in a week had the same +/-150 calorie shift applied three times,
  // compounding one weekly decision into a 450-calorie swing they never agreed to. A weight trend is a
  // weekly signal; act on it weekly.
  try{
    const _prev = ls('totry_weight_trend');
    if(_prev && _prev.lastCheck){
      const _days = (Date.now() - new Date(_prev.lastCheck).getTime()) / 86400000;
      if(_days >= 0 && _days < 7) return;
    }
  }catch(_){ }
  
  // let, not const: the floor fix below re-derives all four macros and rebinds this. As a const it
  // parsed perfectly and threw "Assignment to constant variable" only when a weight trend actually
  // fired — the exact shape of bug this file keeps getting caught by.
  let goals = ls('totry_nut_macros') || ls('totry_nut_goals');
  if(!goals || !goals.cal) return;
  
  // Get last 4 weeks of weight data
  const recent = entries.slice(0, 4);
  const withWeight = recent.filter(e => e.weight > 0);
  if(withWeight.length < 2) return;
  
  const newest = withWeight[0];
  const oldest = withWeight[withWeight.length - 1];
  const weeksDiff = (new Date(newest.ts) - new Date(oldest.ts)) / (1000 * 60 * 60 * 24 * 7);
  if(weeksDiff < 1) return;
  
  const weeklyChange = (newest.weight - oldest.weight) / weeksDiff;
  
  // Determine user's goal from their TDEE setup
  // We infer: if they had a deficit set, they're cutting. If surplus, bulking. Otherwise maintaining.
  const tdeeData = ls('totry_tdee_data');
  let userGoal = 'maintain';
  if(tdeeData && tdeeData.goal){
    userGoal = tdeeData.goal; // 'lose', 'maintain', or 'gain'
  } else if(goals.cal){
    // Fallback: check if there's a stored goal preference
    // _goalDirRaw(), not the raw key: a stored 'manual' is not a direction and would make the
    // weight-change bands below match nothing. See _goalDirRaw() in 14-nourish.js.
    const pref = (typeof _goalDirRaw==='function') ? _goalDirRaw() : ls('totry_calorie_goal_type');
    if(pref) userGoal = pref;
  }
  
  // Define target ranges by goal (kg per week)
  let targetMin, targetMax, adjustmentMsg = '';
  if(userGoal === 'lose'){
    targetMin = -0.9;  // not more than 0.9kg loss per week
    targetMax = -0.3;  // at least 0.3kg loss per week
  } else if(userGoal === 'gain'){
    targetMin = 0.2;   // at least 0.2kg gain
    targetMax = 0.5;   // not more than 0.5kg per week
  } else {
    targetMin = -0.3;
    targetMax = 0.3;
  }
  
  // Determine if adjustment needed
  let calAdjustment = 0;
  let reason = '';
  
  if(weeklyChange < targetMin){
    // Losing/gaining too fast (or losing too much for maintenance)
    if(userGoal === 'lose'){
      calAdjustment = 150;  // add calories - losing too fast
      reason = 'You\'re dropping ' + wFmt(Math.abs(weeklyChange)) + '/week (target: ' + wFmt(0.3,{bare:true}) + '-' + wFmt(0.9) + '). Bumping your calories up.';
    } else if(userGoal === 'maintain'){
      calAdjustment = 200;
      reason = 'You\'ve lost ' + wFmt(Math.abs(weeklyChange)) + '/week. Bumping calories up to maintain.';
    } else {
      calAdjustment = -100;  // gaining but losing weight, contradiction
      reason = 'Trend shows weight loss when bulking. Reviewing your calories.';
    }
  } else if(weeklyChange > targetMax){
    if(userGoal === 'lose'){
      calAdjustment = -150;  // cutting harder
      reason = 'Weight is up ' + wFmt(weeklyChange) + ' this week. Tightening your calories.';
    } else if(userGoal === 'gain'){
      calAdjustment = -100;
      reason = 'Gaining too fast at ' + wDelta(weeklyChange) + '/week. Pulling calories back.';
    } else {
      calAdjustment = -150;
      reason = 'Trending up at ' + wDelta(weeklyChange) + '/week. Adjusting to hold steady.';
    }
  } else {
    // On target - no change
    ls('totry_weight_trend', {weeklyChange, status: 'on_target', lastCheck: new Date().toISOString()});
    return;
  }
  
  // Apply the adjustment to displayed targets
  if(calAdjustment !== 0 && Math.abs(calAdjustment) >= 100){
    const oldCal = goals.cal;
    // THE ED-SAFE FLOOR, not a hardcoded 1200.
    // _calFloor() is 1500 for a man and 1200 for a woman, and goalAdjustedTarget() already clamps to it
    // under the comment "never prescribe a reckless deficit". This path did not — and this is the path
    // where the APP itself moves the target off a weight trend, with no one asking it to. So a man whose
    // trend looked slow could be walked down to 1200: three hundred calories under the app's own stated
    // minimum, announced as "Coach update — Your targets shifted" with a success haptic. The floor is the
    // one promise that must hold hardest in an app used by people fighting their own discipline.
    const _floor = (typeof _calFloor === 'function') ? _calFloor() : 1200;
    const _wanted = oldCal + calAdjustment;
    const newCal = Math.max(_floor, Math.min(5000, _wanted));
    const _clampedAtFloor = _wanted < _floor;
    
    if(newCal !== oldCal){
      // Re-derive all four macros for the new figure instead of scaling protein down with the calories.
      // Scaling protein DOWN in a deficit is backwards — it is the one macro to protect when calories
      // fall — and because carb and fat were left untouched, the four saved numbers stopped summing to
      // the target the macro ring draws, so the ring and the goal disagreed. macrosForCalories() already
      // does this properly: protein from bodyweight, "protein is sacred", fat trimmed first if tight,
      // and it never drops below a protein the person deliberately set higher.
      const _derived = (typeof macrosForCalories === 'function')
        ? macrosForCalories(newCal, { proPerKg: calAdjustment < 0 ? 2.2 : 1.8 })
        : null;
      if(_derived){
        goals = Object.assign({}, goals, _derived, { cal: newCal });
      } else {
        goals.cal = newCal;
      }
      if(typeof withDerivedMacros === 'function') goals = withDerivedMacros(goals);
      ls('totry_nut_macros', goals);
      ls('totry_nut_goals', goals);
      
      // Log the adjustment
      const adjustments = ls('totry_pt_adjustments') || [];
      adjustments.unshift({
        ts: new Date().toISOString(),
        date: dayKeyOf(),
        oldCal,
        newCal,
        change: calAdjustment,
        reason,
        weeklyChange
      });
      ls('totry_pt_adjustments', adjustments.slice(0, 50));
      
      ls('totry_weight_trend', {weeklyChange, status: 'adjusted', adjustment: calAdjustment, lastCheck: new Date().toISOString()});
      
      // Notify user prominently
      setTimeout(() => {
        const m = document.createElement('div');
        m.className = 'modal-bg open';
        m.style.alignItems = 'center';
        m.innerHTML = '<div class="modal" style="max-width:90vw">' +
          '<div class="modal-handle"></div>' +
          '<div class="lbl">Coach update</div>' +
          '<div class="card-display">Your targets shifted.</div>' +
          '<div style="background:var(--bg3);border-radius:var(--rm);padding:14px;margin-bottom:14px">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
              '<div style="font-size:var(--t-sm);color:var(--tx3)">Daily calories</div>' +
              '<div style="font-family:var(--font-text);font-size:var(--t-base)"><span style="color:var(--tx3);text-decoration:line-through">' + oldCal + '</span> <span style="color:var(--go);font-weight:700;margin-left:8px">' + newCal + '</span></div>' +
            '</div>' +
            '<div class="card-sub">' + reason + '</div>' +
          '</div>' +
          '<button class="btn primary" onclick="closeModal(this);go(\'nourish\')" style="margin-bottom:6px">Got it &mdash; show me</button>' +
          '<button class="btn" onclick="closeModal(this)">Dismiss</button>' +
          '</div>';
        document.body.appendChild(m);
        haptic('success');
      }, 800);
      // If the trend asked for a target under the floor, the app has just refused to prescribe it.
      // Open the same gentle door the manual path uses rather than leaving it at a celebration.
      if(_clampedAtFloor && typeof showLowCalorieCare === 'function'){
        setTimeout(() => { try{ showLowCalorieCare(); }catch(_){} }, 1800);
      }
    }
  }
}

// WHAT THE WEEKLY READ ASKS, AROUND THE PERSON'S WEEK (v676 fix2). Its own function so the on-device
// fingerprint can hash it: where the phone can answer it is handed exactly this message beside
// brotherSys() + surfaceSysTail('weeklyCoach'), and written inline its instruction prose ("Be direct
// about struggles", "do not assume a value for those") changed under a valid stamp. npm test refuses
// generateWeeklyCoachResponse sending any other message. The words are moved, not changed: driven before
// and after the lift, the message handed api() was byte-identical over 240 check-ins.
// Its own context string, so lifeStateBrief()'s UNITS line never reached it.
// NAME ONLY WHAT THEY ANSWERED (the scores below). A slider nobody moved reads null — that is the whole
// point of the touched flag — and these six lines interpolated it regardless, so the weekly read was
// told "Nutrition adherence: null/10" and the model either invented a meaning for it or repeated it
// back. The same fix was made to the coach's check-in context at 03-person.js and not here, which is
// this codebase's most repeated shape; clearing dataset.touched on reset made it more common, not
// less. Saying which questions they left is more useful to the model than a fake number.
// `prev` is the check-in before this one (the trend), or null when there is none.
function _weeklyCoachPrompt(entry, prev, dayCount, season, identity, name){
  let context = `User: Day ${dayCount} of journey. Season: ${season}.` + (typeof _unitsNote==='function' ? _unitsNote() : '');
  if(identity) context += ` Identity: "${identity}".`;
  context += `\nThis week\'s check-in:`;
  if(entry.weight) context += `\n- Weight: ${wFmt(entry.weight)}`;
  if(entry.scores){
    const _asked = [['Training adherence', entry.scores.train], ['Nutrition adherence', entry.scores.nutrition],
                    ['Sleep', entry.scores.sleep], ['Stress', entry.scores.stress],
                    ['Energy', entry.scores.energy], ['Faith', entry.scores.faith]];
    const _blank = [];
    _asked.forEach(function(pair){
      if(pair[1] == null || pair[1] === '') { _blank.push(pair[0]); return; }
      context += `\n- ${pair[0]}: ${pair[1]}/10`;
    });
    if(_blank.length) context += `\n- They left ${_blank.join(', ')} blank — do not assume a value for those.`;
  }
  if(entry.win) context += `\n- Biggest win: ${entry.win}`;
  if(entry.struggle) context += `\n- Biggest struggle: ${entry.struggle}`;
  if(entry.focus) context += `\n- Next week focus: ${entry.focus}`;
  if(prev){
    if(prev?.scores){
      context += `\n\nLast week\'s scores for comparison: Train ${prev.scores.train}/Nutr ${prev.scores.nutrition}/Sleep ${prev.scores.sleep}/Stress ${prev.scores.stress}.`;
    }
    if(entry.weight && prev?.weight){
      const diff = (entry.weight - prev.weight).toFixed(1);
      context += `\nWeight change since last check-in: ${wDelta(diff)}.`;
    }
  }
  return `You are this person\'s personal coach. Write a warm, honest, specific response to their weekly check-in. Notice patterns. Celebrate wins. Be direct about struggles without being harsh. End with ONE specific thing for them to focus on next week. 200-300 words. Use their name (${name||'Friend'}) once. No corporate fluff.\n\n${context}`;
}
async function generateWeeklyCoachResponse(entry){
  // Read identity, season, recent data. The identity through its accessor, never the raw store.
  const identity = (typeof identityForPrompt==='function') ? identityForPrompt() : '';
  const season = ls('totry_season')||'Building';
  const dayCount = getDayCount();
  // Flagged check-ins never become AI context — same rule as safeJournal(). logBody gates the moment and
  // marks the record; this is the reader that would otherwise carry a disclosure into every later weekly
  // read, and it is invoked with the entry object directly as well as reading the store.
  const allEntries = (ls('totry_body')||[]).filter(function(e){ return e && !e.flagged; });
  const last4 = allEntries.slice(0,4);
  if(entry && entry.flagged) return;                 // never write a coach response onto a disclosure

  // The last check-in before this one, for the trend — the entry after this one in the filtered store.
  const prev = last4.length > 1 ? last4[1] : null;
  const name = ls('totry_name');
  const prompt = _weeklyCoachPrompt(entry, prev, dayCount, season, identity, name);

  try {
    // On the phone first where it can answer (v676); its own prompt and its own 1,000 tokens.
    // `meta` says whether THIS reply came from the phone, so the line under it is about this call (v676 fix).
    const _wkMeta = {};
    const response = await api(brotherSys() + surfaceSysTail('weeklyCoach'), [], prompt, 1000,
      { onDevice: _onDeviceOpt('weeklyCoach'), meta: _wkMeta });
    if(response && response.trim()){
    // THE NET, 9 Oct 2026. A census of all 12 brotherSys() call sites found FOUR surfaces that put
    // the person's own words in the prompt and showed a reply back, with no net on any of them.
    // The fields are chosen PER SURFACE, not joined generically: an adversarial pass measured that
    // joining every free-text field manufactures false positives no single field produces —
    // "i don't want to be a burden anymore" is a real motivational why and "i've picked the day."
    // is something this app ASKS for; neither nets alone and joined they do.
    // Here the three boxes ARE one message: win, struggle and focus are typed on one screen and
    // submitted together, so a reason in one and a plan in another is one person's sentence.
    let _resp = response.trim();
    try{ if(typeof _netted === 'function')
      _resp = _netted([entry.win, entry.struggle, entry.focus].filter(Boolean).join(' '), _resp, false, _wkMeta); }catch(_){ }
      // Save and show
      const syntheses = ls('totry_syntheses')||[];
      const _syn = {
        weekKey: getWeekKey(new Date()),
        date: dayKeyOf(),
        text: _resp,
        ts: new Date().toISOString(),
        type: 'weekly_checkin'
      };
      // Kept with the read so Past Sundays draws the same line under it (v676 fix): 'np' when no AI
      // provider could have been asked for it.
      if(_wkMeta.byPhone === true) _syn.ph = _wkMeta.noProvider === true ? 'np' : 'p';
      syntheses.unshift(_syn);
      ls('totry_syntheses', syntheses.slice(0,52));

      // Show modal with response. The reply is its own element now (v676 fix), so a reply the phone wrote
      // carries its line inside it, above "Got it", as text.
      const m = document.createElement('div');
      m.className = 'modal-bg open';
      m.style.alignItems = 'center';
      const box = document.createElement('div');
      box.className = 'modal';
      box.innerHTML = '<div class="modal-handle"></div>'+
        '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;text-align:center;margin-bottom:8px">Your coach response</div>'+
        '<div style="font-family:var(--font-serif);font-size:var(--t-xl);color:var(--tx);font-style:italic;text-align:center;margin-bottom:16px">For this week.</div>';
      const said = document.createElement('div');
      said.style.cssText = 'font-size:var(--t-sm);line-height:1.75;color:var(--tx2);white-space:pre-wrap;margin-bottom:18px';
      said.innerHTML = _escFew(_resp);
      if(typeof onDeviceNoteInto === 'function') onDeviceNoteInto(said, _wkMeta);
      box.appendChild(said);
      const ok = document.createElement('button');
      ok.className = 'btn primary'; ok.textContent = 'Got it';
      ok.onclick = function(){ closeModal(ok); };
      box.appendChild(ok);
      m.appendChild(box);
      document.body.appendChild(m);
      haptic('celebrate');
    } else {
      // api() returns '' when every provider fails — it does not throw — so the catch below never ran
      // and NOTHING happened. The toast forty lines up already told them "Your coach is reading your
      // week…", so silence here reads as being ignored right after being asked to be honest.
      const why = (typeof getAIErrorMessage === 'function' && getAIErrorMessage()) || 'I could not reach the coach just now.';
      // THE NET BELONGS ON THIS BRANCH TOO. The success branch above nets win+struggle+focus as one
      // message; with the coach off there is no reply, so the net never ran and a reason plus a plan
      // typed into "what did you struggle with" reached nobody. _netNoteInto needs an element, and
      // this branch only has a toast, so the line goes in the toast itself.
      let _tail = ' Your week is logged — open it again in a bit and I will read it back.';
      // "Open it again and I will read it back" is a promise only where a text feature can answer: a yes,
      // or a phone that answers for itself (v676). aiOff() is true for that phone, and would withhold it.
      if(typeof aiTextReady==='function' ? !aiTextReady() : (typeof aiOff==='function' && aiOff())) _tail = ' Your week is logged.';
      // Through _netted(), not by calling _humanNetLine() directly: the helpers are what ask
      // _needsHumanNet, including its "the reply already names a human" half, and a pre-existing
      // invariant holds that nothing reaches past them. The fields are the same three the success
      // branch nets, judged as ONE message because they are typed on one screen and submitted
      // together.
      let _netFired = false;
      try{
        if(typeof _netted === 'function'){
          const _before = _tail;
          _tail = _netted([entry.win, entry.struggle, entry.focus].filter(Boolean).join(' '), _tail);
          _netFired = _tail !== _before;
        }
      }catch(_){ }
      // A toast is gone in five seconds (seven with a tap target), which is a weaker home for a
      // helpline than the persistent bubble the chat surfaces give it. So when the net fires, the
      // toast routes to bridgeToRealHelp -- numbers this project has hit-tested, behind a tap.
      showToast('Check-in saved', why + _tail,
        _netFired && typeof bridgeToRealHelp === 'function' ? function(){ bridgeToRealHelp('heavy'); } : undefined);
    }
  } catch(e){
    console.error('Coach response failed:', e);
    showToast('Coach offline','Your check-in is saved.' + ((typeof aiTextReady==='function' ? !aiTextReady() : ((typeof aiOff==='function') && aiOff())) ? '' : ' Coach response will retry later.'));
  }
}
// Recent weight entries with delete — weight was previously un-removable (a "trapped entry").
let _weighShowAll = false;
// The Track tab's check-in history rendered EVERY entry ever. At 400 weigh-ins that is 21,230px
// of cards, and at the app's own 1,000-row storage cap it is 56,490px \u2014 with the summary the
// person actually came for pushed 1,830px below a card they have to scroll past every time.
// Same pattern as the weigh-in list above: the recent ones, and a way to see the rest.
let _bodyHistShowAll = false;
function toggleBodyHistShowAll(){ _bodyHistShowAll = !_bodyHistShowAll; try{ renderBody(); }catch(_){ } }
function toggleWeighShowAll(){ _weighShowAll = !_weighShowAll; renderWeightHistory(); }
function renderWeightHistory(){
  const wrap = document.getElementById('bod-weight-history');
  if(!wrap) return;
  const entries = (ls('totry_body')||[]).filter(e => e.weight > 0);
  if(!entries.length){ wrap.innerHTML = ''; return; }
  // EVERY WEIGH-IN HAS TO BE REACHABLE. This showed the 8 newest and nothing else, and the delete
  // control lives on the row — so the 9th weigh-in onward could never be corrected or removed,
  // however wrong it was. deleteWeightEntry() handles any key; only the render withheld it.
  const _shown = _weighShowAll ? entries : entries.slice(0,8);
  const _thisYear = new Date().getFullYear();
  // A grouped list, through the app's own row builder \u2014 it was hand-rolled rows on the bare screen
  // background with full-width hairlines, the date set at 12px in the tertiary grey beside a 17px
  // weight. iosRow gives one height, one inset separator, one escaping rule.
  wrap.innerHTML = '<div class="ios-section"><div class="ios-header">Recent weigh-ins</div><div class="ios-list">' +
    _shown.map(e => {
      // ...and dated unambiguously. "5 Sep" on two entries a year apart is the same label twice.
      const _d = e.ts ? new Date(e.ts) : null;
      const _opts = (_d && _d.getFullYear() !== _thisYear)
        ? {day:'numeric',month:'short',year:'numeric'} : {day:'numeric',month:'short'};
      const when = _d ? _d.toLocaleDateString('en-AU',_opts) : (e.date||'');
      return iosRow({ cls:'has-del', title: when, value: wFmt(e.weight),
        trailing: '<button class="fli-del" onclick="deleteWeightEntry(&quot;'+(e.ts||e.date)+'&quot;)" aria-label="Delete this weigh-in">\u00d7</button>' });
    }).join('') + '</div>' +
    // The way back to the rest of them. Without this the list simply stopped at eight with no
    // sign there were more, which is why nobody noticed the older ones were unreachable.
    (entries.length > 8
      ? '<button class="btn quiet" onclick="toggleWeighShowAll()">'
        + (_weighShowAll ? 'Show fewer' : 'Show all ' + entries.length + ' weigh-ins') + '</button>'
      : '') + '</div>';
}
async function deleteWeightEntry(key){
  // A WEIGH-IN IS NOT ONLY A WEIGHT. The weekly check-in is stored on the SAME entry — the six
  // scores, the win, the struggle, the focus, the note, the body fat, the photo. This asked
  // "Delete this weigh-in?" with no body and no undo, and took all of it, then tombstoned the
  // deletion so the cloud copy went too. Someone tidying a fat-fingered number lost the only place
  // they had written down what a hard week felt like.
  const entries = ls('totry_body') || [];
  const target = entries.find(e => (e.ts||e.date) === key);
  const attached = [];
  if(target){
    try{
      const sc = target.scores || {};
      const answered = Object.keys(sc).filter(k => sc[k] != null).length;
      if(answered) attached.push(answered + ' check-in answer' + (answered===1?'':'s'));
      if(target.win || target.struggle || target.focus) attached.push('what you wrote about the week');
      if(target.note) attached.push('your note');
      if(target.bodyFat != null && target.bodyFat !== '') attached.push('body fat');
      if(target.photo) attached.push('a progress photo');
    }catch(_){ }
  }
  const ask = attached.length
    ? ('Delete this weigh-in?\n\nThe rest of that day goes with it:\n\n\u2022 ' + attached.join('\n\u2022 '))
    : 'Delete this weigh-in?';
  if(!(await askConfirm(ask))) return;
  const filtered = entries.filter(e => (e.ts||e.date) !== key);
  tombstoneRemoved('totry_body', entries, filtered);   // or the next cloud pull unions it back
  ls('totry_body', filtered);
  if(typeof syncToCloud==='function') syncToCloud();
  renderBody();
  haptic('warning');
  // The app has an undo and uses it for a saved verse; losing a week of reflection deserves one too.
  if(typeof showUndo === 'function'){
    showUndo('Weigh-in removed', function(){
      try{
        const now = ls('totry_body') || [];
        if(target && !now.some(e => (e.ts||e.date) === key)){
          now.push(target);
          now.sort((a,b) => new Date(b.ts||b.date) - new Date(a.ts||a.date));
          // Revoke the tombstone the delete wrote, under the SAME identity tombstoneRemoved()
          // used (syncIdOf). Restoring the row in localStorage alone is not a restore: the next
          // pull reads the tombstone and deletes it again, then writes the shortened list back
          // up, so it goes on every device and stands for 180 days. v582 fixed exactly this at
          // deleteFoodEntry and nowhere else \u2014 three of the four tombstoning deletes still had it.
          ls('totry_body', now);
          if(typeof tombstoneRevoke==='function' && typeof syncIdOf==='function') tombstoneRevoke('totry_body', syncIdOf(target));
          if(typeof syncToCloud==='function') syncToCloud();
          renderBody();
        }
      }catch(_){ }
    });
  } else { showToast('Deleted','Weigh-in removed.'); }
}
// ── RECOMP READ (the Train×Nourish squeeze #5) ─────────────────────────────────────────────────
// The read no single-purpose app can give: it needs BOTH your weight trend AND your strength trend.
// The scale alone lies — "up 1kg" could be muscle or fat; "flat" could be perfect recomposition.
// Cross the two and the truth appears. Deterministic reads on your own numbers — it reflects, never
// prescribes — and stays null until there's genuinely enough of both to be honest.
// ── WHERE THIS IS GOING ──────────────────────────────────────────────────────────────────────
// Money has projected a debt-free date since v445; Track projected nothing. And totry_goal_weight was
// READ — buildCtx feeds it to the coach as "Current weight → goal" — while NOTHING in the app ever
// wrote it, so the goal was a field the person could not fill and the sentence never had a second
// half. That is a tracker wearing the face of Happy Scale: it records, and it does not tell you where
// you are going, which is the only reason anyone opens a weight app twice.
//
// Deterministic, from the person's own numbers. It refuses to speak rather than guess: weightTrendDir
// already withholds below three weeks and three weigh-ins, and a rate near zero has no honest date.
// Nothing here shames — moving away from a goal is information, not a verdict, and the copy says the
// one thing that would change it rather than what they did wrong.
// The card. Every branch says something true and actionable, and none of them says "you are behind".
function renderBodyGoalCard(){
  const box = document.getElementById('body-goal-card'); if(!box) return;
  const p = bodyGoalProjection();
  const goal = goalWeightKg();
  const wf = (kg, o) => (typeof wFmt === 'function') ? wFmt(kg, o) : (Math.round(kg*10)/10 + 'kg');

  // No goal set. Offer it once, quietly, and only to someone who has actually been weighing in —
  // asking a person with two weigh-ins to name a target is the app talking before it has listened.
  if(!goal){
    const n = (ls('totry_body') || []).filter(e => e && e.weight > 0).length;
    if(n < 3){ box.style.display = 'none'; return; }
    box.style.display = '';
    box.innerHTML = '<div class="card">' +
      '<div class="card-sub">' +
        'Want me to tell you where this is heading? Give me a weight to aim at and I will work out ' +
        'when you get there — from your own trend, not a formula.</div>' +
      '<button class="btn" onclick="openGoalWeight()">Set a goal weight</button>' +
    '</div>';
    return;
  }
  if(!p){
    // A goal, but not enough behind it yet. Say so, rather than showing an empty card or a fake date.
    box.style.display = '';
    box.innerHTML = '<div class="card">' +
      '<div class="lbl">Goal ' + _escFew(wf(goal)) + '</div>' +
      '<div class="card-sub">Three weeks of weigh-ins and I can tell you when. ' +
        'Until then a date would be a guess dressed up as a fact.</div>' +
      '<button class="btn quiet" onclick="openGoalWeight()">Change it</button>' +
    '</div>';
    return;
  }
  // wDelta signs a CHANGE, so passing it a magnitude produced "+0.3kg a week" for someone losing
  // weight toward their goal — the plus sign saying the opposite of what was happening. A rate needs
  // its size in the person's own unit and nothing else; the direction is already in the sentence.
  const rate = Math.abs(p.perWeek || 0);
  const rateTxt = (typeof wFmt === 'function') ? wFmt(rate) : (Math.round(rate*10)/10 + 'kg');
  let head, body, col = 'var(--tx)';
  if(p.kind === 'there'){
    head = 'You are there.'; col = 'var(--gr)';
    body = 'Holding at ' + wf(p.now) + '. The work now is staying, which is its own kind of work.';
  } else if(p.kind === 'passed'){
    // They set a target, reached it, and kept going. That is not drifting away from a goal.
    head = 'You went past it.'; col = 'var(--gr)';
    body = 'You set ' + wf(p.goal) + ' and you are at ' + wf(p.now) + ' \u2014 ' +
           ((typeof wFmt === 'function') ? wFmt(p.by) : (Math.round(p.by*10)/10 + 'kg')) +
           ' beyond it. If this is where you meant to end up, set the new number so the app is ' +
           'aiming where you are.';
  } else if(p.kind === 'onTrack'){
    // Carry the year whenever the target is not in THIS one. A projection is the only future date the
    // app prints, and at a slow honest pace it can land years out: "About 9 July" for 9 July 2028 reads
    // as next summer, which flatters the plan by nearly two years. Every other date here is today or
    // the past, where the year would only be noise — this is the one that needs it.
    const d = p.eta.toLocaleDateString('en-AU', (p.eta.getFullYear() === new Date().getFullYear())
      ? { day:'numeric', month:'long' }
      : { day:'numeric', month:'long', year:'numeric' });
    head = 'About ' + d; col = 'var(--gr)';
    // THE COPY HAS TO FOLLOW THE MATHS. "That is the trend, not one weigh-in, so a heavy day does not
    // move it" was true when the gap came from the smoothed average — and false from the moment the gap
    // started coming from the latest weigh-in, so the tile and this card could agree. Measured on one
    // 28-day history, varying only today's number: 81.0 gave "3 weeks", 82.5 gave "6 weeks", 79.5 gave
    // "1 week". A heavy day DOES move it now. The RATE is still a least-squares slope over the whole
    // run, which is the honest half of the old claim, so that is what it says.
    body = 'At your own pace of ' + rateTxt + ' a week — ' + p.weeks + ' week' + (p.weeks===1?'':'s') +
           ' from here. The pace is measured across every weigh-in; the distance is from today\u2019s.';
  } else if(p.kind === 'steady'){
    head = 'Holding steady.'; col = 'var(--go)';
    body = 'You are not moving toward ' + wf(p.goal) + ' or away from it. If steady is what you wanted, ' +
           'you are doing it. If it is not, the lever is fuel — the Nourish read will show you where.';
  } else if(p.kind === 'away'){
    head = 'Going the other way.'; col = 'var(--go)';
    body = rateTxt + ' a week away from ' + wf(p.goal) + '. That is information, not a verdict — ' +
           'bodies do this. One honest week of food logged is what would tell us why.';
  } else {
    head = 'Too slow to call.'; col = 'var(--tx2)';
    body = 'The trend is moving your way but slowly enough that any date I gave you would be fiction.';
  }
  box.style.display = '';
  // New York is the reading face for scripture; a headline the app says in its own voice is the
  // DISPLAY face, and it was italic on top of that. .card-display is that role, and the one colour
  // left on it is the verdict's own (green when it is going well, tint when it is only news).
  box.innerHTML = '<div class="card">' +
    '<div class="lbl">Goal ' + _escFew(wf(p.goal)) + '</div>' +
    '<div class="card-display" style="color:' + col + '">' + _escFew(head) + '</div>' +
    '<div class="card-sub">' + _escFew(body) + '</div>' +
    '<button class="btn quiet" onclick="openGoalWeight()">Change the goal</button>' +
  '</div>';
}

// Setting it. Stored in kilograms like every other weight in the app; the field speaks the person's
// own unit through dispToKg, so a lb user types 165 and means 165lb.
function openGoalWeight(){
  const cur = goalWeightKg();
  const u = (typeof wUnit === 'function') ? wUnit() : 'kg';
  const shown = cur ? ((typeof kgToDisp === 'function') ? Math.round(kgToDisp(cur)*10)/10 : cur) : '';
  const m = document.createElement('div'); m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:4px">A weight to aim at</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:14px;line-height:1.55">' +
      'Only so I can tell you when you get there. Nothing here counts down at you, and you can clear ' +
      'it any time.</p>' +
    '<input type="number" id="gw-input" inputmode="decimal" step="0.1" value="' + shown + '" ' +
      'placeholder="Goal weight (' + u + ')" style="width:100%;box-sizing:border-box;margin-bottom:12px">' +
    '<button class="btn primary" onclick="saveGoalWeight()" style="margin-bottom:8px">Save goal weight</button>' +
    (cur ? '<button class="btn quiet" onclick="clearGoalWeight()">Remove the goal</button>'
         : '<button class="btn quiet" onclick="closeModal(this)">Not now</button>') +
  '</div>';
  document.body.appendChild(m);
  setTimeout(function(){ try{ document.getElementById('gw-input').focus(); }catch(_){ } }, 80);
}

function saveGoalWeight(){
  const el = document.getElementById('gw-input');
  const v = parseFloat(el && el.value);
  if(!isFinite(v) || v <= 0){ if(typeof showToast==='function') showToast('Give me a number', 'Any weight you are aiming at.'); return; }
  const kg = (typeof dispToKg === 'function') ? dispToKg(v) : v;
  // NO SECOND ROUNDING. dispToKg already rounds to 2dp precisely so a lb entry round-trips to the
  // tenth it was typed as; re-rounding to 1dp here threw that away, and this was the only weight
  // write site in the app that did it. A pounds user typed 165 and the card, the reopened field and
  // the AI prompt all came back 164.9 - while a WEIGH-IN of the same 165 in this same file round-trips
  // exactly, through the same helpers, because it stores dispToKg(v) untouched.
  ls('totry_goal_weight', kg);
  try{ closeModal(el); }catch(_){ closeOpenSheets(); }
  renderBodyGoalCard();
  if(typeof haptic === 'function') haptic('success');
  if(typeof syncToCloud === 'function') try{ syncToCloud(); }catch(_){ }
}

function clearGoalWeight(){
  ls('totry_goal_weight', null);
  closeOpenSheets();
  renderBodyGoalCard();
}

function goalWeightKg(){ const g = Number(ls('totry_goal_weight')); return isFinite(g) && g > 0 ? g : null; }

function bodyGoalProjection(){
  try{
    const goal = goalWeightKg();
    if(!goal) return null;                                   // no goal is a fine way to live
    const t = weightTrendDir();
    if(!t) return null;                                      // not enough behind them to be honest
    // THE SAME "NOW" THE TILE SHOWS. getTrendWeight was a per-SAMPLE EMA until v679, so its lag was three WEIGH-INS:
    // three days for a daily weigher and three WEEKS for a weekly one. v570 rewrote the RATE to a
    // least-squares slope for precisely this reason and left the GAP on the EMA — so a weekly weigher
    // standing on their goal read "Now 81kg" in the tile and, 236px below it, "GOAL 81KG - About 15
    // September - 2 weeks from here", and two identical bodies still got ETAs twelve days apart on
    // weighing frequency alone. renderBody's tile takes the newest real weigh-in and so does the coach
    // prompt; this card now answers with the same number rather than a third one.
    const _weighed = (ls('totry_body') || []).filter(e => e && (parseFloat(e.weight) || 0) > 0);
    const now = _weighed.length ? parseFloat(_weighed[0].weight) : 0;
    if(!(now > 0)) return null;
    const gap = goal - now;                                  // + means they need to gain
    if(Math.abs(gap) < 0.3) return { kind:'there', now:now, goal:goal };
    const perWeek = t.perWeek;                               // smoothed, kg/week, signed
    // HAVING PASSED THE GOAL IS NOT THE SAME AS DRIFTING FROM IT. The `moving` test compares the sign
    // of the gap with the sign of the trend and nothing asks whether the goal was already CROSSED —
    // so someone who set 80kg, reached it, and kept going to 78 has a gap that flipped sign, and the
    // card flips with it to "going away from your goal". They are not going away from it; they went
    // past it, which is the thing they were trying to do. Say that instead.
    const _startW = (function(){ try{ const w=(ls('totry_body')||[]).filter(e=>e&&(parseFloat(e.weight)||0)>0);
      return w.length ? parseFloat(w[w.length-1].weight) : null; }catch(_){ return null; } })();
    const _passed = (_startW != null) && ((_startW < goal && now > goal) || (_startW > goal && now < goal));
    if(_passed) return { kind:'passed', now:now, goal:goal, by:Math.abs(gap) };
    const moving = (gap > 0 && perWeek > 0.05) || (gap < 0 && perWeek < -0.05);
    if(!moving){
      // Either holding steady or moving the other way. Both are worth saying plainly; neither is a
      // failure, and the honest thing is what would change it, not how far off they are.
      return { kind: Math.abs(perWeek) < 0.06 ? 'steady' : 'away',
               now:now, goal:goal, perWeek:perWeek, gap:gap };
    }
    const weeks = Math.abs(gap / perWeek);
    if(!isFinite(weeks) || weeks > 130) return { kind:'far', now:now, goal:goal, perWeek:perWeek, gap:gap };
    // "0 weeks from here" reads as a bug, and it became reachable the moment the gap started coming
    // from the latest weigh-in rather than the lagging average: anywhere between the 0.3kg 'there'
    // band and about half a week of progress rounds to zero. Someone that close is, in the only sense
    // that matters, there.
    if(Math.round(weeks) < 1) return { kind:'there', now:now, goal:goal };
    const eta = new Date(Date.now() + weeks * 7 * 86400000);
    return { kind:'onTrack', now:now, goal:goal, perWeek:perWeek, gap:gap,
             weeks: Math.round(weeks), eta: eta };
  }catch(_){ return null; }
}

function weightTrendDir(){
  const body=(ls('totry_body')||[]).filter(e=>e&&e.weight>0).map(e=>({w:+e.weight,t:new Date(e.ts||e.date).getTime()})).filter(x=>x.w>0&&!isNaN(x.t)).sort((a,b)=>a.t-b.t);
  if(body.length<3) return null;
  const spanDays=(body[body.length-1].t-body[0].t)/86400000;
  if(spanDays<21) return null;                         // ~3 weeks before a trend is trustworthy
  // A RATE THAT DEPENDED ON HOW OFTEN YOU STOOD ON THE SCALE. This differenced a SMOOTHED current
  // value against a RAW first reading — getTrendWeight was a per-SAMPLE EMA (alpha 0.25) seeded at the
  // oldest point, so its lag is three WEIGH-INS: three days for a daily weigher, three weeks for a
  // weekly one. Two people losing exactly 4kg over the same 21 days were told "0.5kg a week — 18 weeks
  // from here" and "1.1kg a week — 6 weeks", ETAs 88 days apart, on identical bodies. The true rate in
  // both cases is 1.33kg/week. And someone losing a textbook 0.25kg/week was told 0.1kg/week and
  // 97 weeks, while the Change tile forty pixels above said something else entirely.
  // Least-squares slope over EVERY reading in the window instead — the same technique, and the same
  // reasoning, as computeAdaptiveTDEE (14-nourish.js): "differencing two endpoints — even two smoothed
  // ones — throws away every reading between". Frequency of weighing now changes the confidence, not
  // the answer.
  const _t0 = body[0].t;
  let _n = body.length, _sx = 0, _sy = 0, _sxx = 0, _sxy = 0;
  body.forEach(function(pt){
    const x = (pt.t - _t0) / 86400000, y = pt.w;
    _sx += x; _sy += y; _sxx += x * x; _sxy += x * y;
  });
  const _denom = _n * _sxx - _sx * _sx;
  if(!_denom) return null;
  const perDay = (_n * _sxy - _sx * _sy) / _denom;
  const perWeek = perDay * 7;
  const changeKg = perDay * spanDays;
  return { dir: perWeek>0.12?'up':perWeek<-0.12?'down':'stable', perWeek:Math.round(perWeek*100)/100, changeKg:Math.round(changeKg*10)/10, days:Math.round(spanDays) };
}
function strengthTrend(){
  const sess=((typeof getUnifiedTraining==='function')?getUnifiedTraining():[]).filter(t=>t&&t.kind==='strength'&&t.ts&&(t.volume||0)>0).sort((a,b)=>new Date(a.ts)-new Date(b.ts));
  if(sess.length<4) return null;
  const half=Math.floor(sess.length/2);
  const avg=a=>a.reduce((s,t)=>s+(t.volume||0),0)/a.length;
  const oAvg=avg(sess.slice(0,half)), rAvg=avg(sess.slice(half));
  if(oAvg<=0) return null;
  const pct=(rAvg-oAvg)/oAvg;
  return { dir: pct>0.05?'up':pct<-0.05?'down':'flat', pct:Math.round(pct*100), sessions:sess.length };
}
// Smart-scale body-comp trend (fat mass / muscle mass) — the extra dimension a scale like Eufy adds,
// synced in by CSV today or Apple Health once native. Null unless there's real comp data spanning time.
function bodyCompTrend(){
  const pts=(ls('totry_body')||[]).filter(e=>e&&e.weight>0&&e.comp&&(e.comp.fatMassKg!=null||e.comp.muscleKg!=null))
    .map(e=>({t:new Date(e.ts||e.date).getTime(), fat:e.comp.fatMassKg, mus:e.comp.muscleKg})).filter(x=>!isNaN(x.t)).sort((a,b)=>a.t-b.t);
  if(pts.length<2) return null;
  const spanDays=(pts[pts.length-1].t-pts[0].t)/86400000;
  if(spanDays<14) return null;
  const f=pts[0], l=pts[pts.length-1];
  return {
    dFat:(f.fat!=null&&l.fat!=null)?Math.round((l.fat-f.fat)*10)/10:null,
    dMus:(f.mus!=null&&l.mus!=null)?Math.round((l.mus-f.mus)*10)/10:null,
    days:Math.round(spanDays)
  };
}
function recompRead(){
  const w=weightTrendDir(), s=strengthTrend();
  if(!w||!s) return null;
  const up=w.dir==='up', down=w.dir==='down', stable=w.dir==='stable';
  const sUp=s.dir==='up', sDown=s.dir==='down', sFlat=s.dir==='flat';
  const kg=Math.abs(w.changeKg);
  let tone='good', head, body;
  if(stable && sUp){ head='Recomposition — the scale is lying in your favour.'; body='Your weight held over '+w.days+' days while your training volume climbed. That’s muscle replacing fat at about the same weight — the hardest, best result there is. Don’t chase the scale down.'; }
  else if(down && (sUp||sFlat)){ head='Cutting clean.'; body='Down '+wFmt(kg)+' while your strength '+(sUp?'even rose':'held')+'. You’re losing fat, not muscle — exactly how a cut should look. Keep the protein high.'; }
  else if(up && sUp){ head='Lean gain.'; body='Up '+wFmt(kg)+' and your training’s rising with it — the weight’s going where you want it. If the scale ever climbs faster than your lifts, ease the surplus.'; }
  else if(down && sDown){ tone='warn'; head='Strength is dropping with the weight.'; body='Down '+wFmt(kg)+', but your lifts are falling too — usually the deficit’s too steep or protein’s low. Ease the cut a little and hold your protein; strength is the thing worth protecting.'; }
  else if(up && sDown){ tone='warn'; head='Gaining faster than you’re building.'; body='Up '+wFmt(kg)+' but strength isn’t following — more of this is fat than muscle. Tighten the surplus and make sure the training keeps progressing.'; }
  else return null;                                    // no honest signal strong enough to speak
  // If a smart scale is feeding fat/muscle data, corroborate the read with it — or, when the scale
  // disagrees with the lifts, say so honestly: bioimpedance muscle/fat numbers wobble, and rising
  // strength is the more reliable sign of real muscle. This is how the scale "maximises" the read.
  const bc=(typeof bodyCompTrend==='function')?bodyCompTrend():null;
  if(bc){
    const fatDown=bc.dFat!=null&&bc.dFat<-0.2, fatUp=bc.dFat!=null&&bc.dFat>0.2;
    const musUp=bc.dMus!=null&&bc.dMus>0.2, musDown=bc.dMus!=null&&bc.dMus<-0.2;
    const agrees = (tone==='good' && (fatDown||musUp)) || (tone==='warn' && (fatUp||musDown));
    if(agrees){
      // Fat and muscle are body mass — they follow the person's unit like every other weight here.
      const bits=[]; if(fatDown) bits.push('down '+wFmt(Math.abs(bc.dFat))+' fat'); if(musUp) bits.push('up '+wFmt(bc.dMus)+' muscle');
      if(fatUp) bits.push('up '+wFmt(bc.dFat)+' fat'); if(musDown) bits.push('down '+wFmt(Math.abs(bc.dMus))+' muscle');
      if(bits.length) body += ' Your scale backs it up: '+bits.join(', ')+' over '+bc.days+' days.';
    } else if(sUp && bc.dMus!=null && bc.dMus<=0){
      body += ' (Your scale doesn’t show the muscle yet — bioimpedance readings wobble day to day; your rising strength is the more reliable sign.)';
    }
  }
  return { tone, head, body, w, s, bc };
}
function renderRecompInsight(){
  const box=document.getElementById('recomp-insight'); if(!box) return;
  const r=(typeof recompRead==='function')?recompRead():null;
  if(!r){ box.style.display='none'; return; }
  // It painted a green gradient (or a tint wash) and a matching border over a .card. A card is one
  // surface; the verdict's colour belongs on the headline, which is where a person reads it.
  const col=r.tone==='warn'?'var(--go)':'var(--gr)';
  box.style.display='block';
  box.innerHTML=
    '<div class="lbl">Weight × strength</div>'+
    '<div class="card-display" style="color:'+col+'">'+r.head+'</div>'+
    '<div class="card-sub">'+r.body+'</div>';
}
// ONE ROW, ONE WRITER, ONE ANATOMY. renderBody() and updateTrackerDisplay() both painted the Weight
// row and said different things — "84.2kg logged today" here, "Logged today: 84.2kg" there — so what
// a person read depended on which render had run last. Both also buried the VALUE inside the subtitle
// and painted that subtitle status green (var(--gr)), a colour no other row subtitle in the app uses,
// beside a Sleep row in the same two-row list that put its value on the trailing edge in grey. A row's
// value goes in .ios-row-value; the subtitle says what the value is. Said once, here.
function syncWeightTodayRow(entries){
  const sub = document.getElementById('bod-current-summary');
  const val = document.getElementById('bod-current-value');
  if(!sub && !val) return;
  const list = entries || ls('totry_body') || [];
  const todayStr  = new Date().toLocaleDateString('en-AU', {day:'numeric', month:'short'});  // display only
  // IDENTITY, SO IT GOES THROUGH dayKeyOf(). Both writers of totry_body — saveQuickWeight and the
  // Sunday check-in — now ask dayKeyOf() which day a row belongs to. A reader left on the raw
  // formatter is the same half-applied shape the dismiss buttons had: it agrees on Chromium and
  // disagrees on WebKit, so the two halves have to move together or this row says "No log today"
  // over a weigh-in from an hour ago and invites a duplicate.
  const todayFull = dayKeyOf();
  // A weekly reflection saved with the weight field left blank writes an entry for today carrying no
  // weight. find() returned THAT one first and the row told a person who had weighed in an hour
  // earlier "No log" — inviting a duplicate. A reflection is not a weigh-in; only an entry that
  // actually carries a weight can answer "did I weigh in today".
  const today = list.find(e => e && (e.weight > 0) &&
    (e.ts ? dayKeyOf(e.ts) === todayFull : e.date === todayStr));
  if(sub) sub.textContent = today ? 'Logged today' : 'No log today';
  // wFmt converts: appending the unit LABEL to stored kilograms told a person on lb that their
  // 82.4kg was "82.4 lb" — the wrong reading by 2.2x, contradicted by the tiles below it.
  if(val) val.textContent = today ? wFmt(today.weight) : '';
}
function renderBody(){
  const entries=ls('totry_body')||[];
  if(typeof renderWeightHistory === 'function') renderWeightHistory();
  if(typeof renderRecompInsight === 'function') renderRecompInsight();

  syncWeightTodayRow(entries);

  // Only entries that carry a real weight can drive these tiles — see the note above.
  const weighed = entries.filter(e => e && (parseFloat(e.weight) || 0) > 0);
  if(weighed.length){
    const cur=weighed[0].weight,start=weighed[weighed.length-1].weight,diff=Math.round((cur-start)*10)/10;
    document.getElementById('bod-cur').textContent=wFmt(cur);
    document.getElementById('bod-st').textContent=wFmt(start);
    const _lo=document.getElementById('bod-lo');
    _lo.textContent=wDelta(diff, {zero:'\u2014'});
    // "GOOD" IS NOT SOMETHING MARKUP CAN KNOW. The Change tile carried a static class="good" in the
    // shell, so it was green for a GAIN as well as a loss, and green for a loss to someone who is
    // deliberately building. Semantic colour has to follow meaning: ask the goal the person actually
    // set, and when there is none \u2014 or it is maintain \u2014 say the number in label ink and judge nothing.
    // totry_body_goal is {mode,rate} from setBodyGoal(); the demo seeder writes a target WEIGHT, so a
    // bare number is read as "where I am headed" and the direction comes from which side of it we are.
    const _goal=ls('totry_body_goal'); let _want=0;
    if(_goal && typeof _goal==='object') _want = _goal.mode==='cut' ? -1 : _goal.mode==='build' ? 1 : 0;
    else { const _t=parseFloat(_goal); if(isFinite(_t) && _t>0 && Math.abs(_t-cur)>0.05) _want = _t<cur ? -1 : 1; }
    _lo.className='ios-stat-value' + ((_want && diff) ? ((diff<0) === (_want<0) ? ' good' : ' bad') : '');
    // NO HEIGHT, NO VERDICT. `||175` meant a person who never opened Settings got a BMI and a
    // categorical judgement about their body computed from a height the app invented. At 86kg it read
    // "28.1 (Overweight)"; the same 86kg at a real 168cm is 30.5 and at 190cm is 23.8 — so the label
    // was as likely to be wrong as right, and it is exactly the kind of number a person believes.
    // The app already has a place to put a real height (Settings → Height (for BMI)); this asks for it
    // instead of guessing, and the ask is tappable, because a line that only reports is not finished.
    const h = parseFloat(ls('totry_height')) || 0;
    const bmiEl = document.getElementById('bod-bmi');
    if(bmiEl){
      if(h > 0){
        const bmi = Math.round((cur/((h/100)**2))*10)/10;
        bmiEl.textContent = 'BMI ' + bmi + ' \u00b7 ' + (bmi<18.5?'Underweight':bmi<25?'Healthy':bmi<30?'Overweight':'Obese');
        bmiEl.className = 'ios-footnote';
        bmiEl.onclick = null; bmiEl.removeAttribute('role'); bmiEl.removeAttribute('tabindex');
      } else {
        bmiEl.textContent = 'Add your height for BMI';
        // A working button 13px tall. It has a role and a handler; it needed a box a thumb can find —
        // and it needed to stop being six inline style assignments. .footnote-link is that box.
        bmiEl.className = 'ios-footnote footnote-link';
        bmiEl.setAttribute('tabindex','0');
        bmiEl.onkeydown = function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); bmiEl.onclick(); } };
        bmiEl.setAttribute('role','button');
        bmiEl.onclick = function(){
          try{
            if(typeof go === 'function') go('settings');
            // The field lives inside the collapsed "Preferences" fold, so landing on Settings is not
            // the same as arriving somewhere useful: checkVisibility() on it reads false while it
            // still reports a 34px box, which is the closed-<details> phantom. Open the fold, then
            // scroll. Focus is deliberately not attempted — the tab switch takes it back every time,
            // measured at 200/420/700/1200ms, and a focus that silently loses is worse than none.
            setTimeout(function(){
              const f = document.getElementById('settings-height');
              if(!f) return;
              const fold = f.closest('details');
              if(fold) fold.open = true;
              f.scrollIntoView({ block:'center' });
            }, 420);
          }catch(_){ }
        };
      }
    }
  } else {
    // DELETING THE LAST WEIGH-IN HAS TO CLEAR WHAT IT PRODUCED. These blocks only ever wrote, never
    // cleared, so the tiles kept whatever the previous render put there. Measured: both weigh-ins
    // deleted, totry_body empty, and the screen still read a current weight, a change, and
    // "28.2 (Overweight)" — a categorical judgement about a body, computed from numbers the person
    // had just deliberately removed. The history list below already had its empty state; these did not.
    ['bod-cur','bod-st','bod-lo'].forEach(function(id){
      const el = document.getElementById(id); if(el){ el.textContent = '\u2014'; el.className = 'ios-stat-value'; }
    });
    const bmiEmpty = document.getElementById('bod-bmi'); if(bmiEmpty) bmiEmpty.textContent = '';
  }
  if(weighed.length>=2){
    const pts=weighed.slice(0,12).reverse(),weights=pts.map(e=>e.weight),mn=Math.min(...weights),mx=Math.max(...weights),range=mx-mn||1,W=340,H=90,
      // The peak's label sits 8 above the point and needs ~6 more for its own ascent, so a 12
      // pad clipped the highest weigh-in's number on every single render — the one number on
      // the chart a person looks for first.
      pad=18;
    // SPACED BY TIME, NOT BY INDEX. Every point sat an equal distance apart whatever the gap between
    // them, so three weigh-ins in one week and one three months later drew the same shape — a line
    // whose slope said nothing true about the rate of change the card underneath it reports. The
    // training chart already scales on timestamps; this is the same scale.
    const _ts = p => { try{ const t=new Date(p.ts||p.date).getTime(); return isFinite(t)?t:0; }catch(_){ return 0; } };
    const _tsv = pts.map(_ts);
    const _valid = _tsv.every(t => t > 0);
    const minTs = _valid ? Math.min(..._tsv) : 0, maxTs = _valid ? Math.max(..._tsv) : 1;
    const tsRange = (maxTs - minTs) || 1;
    const x = i => _valid
      ? pad + ((_tsv[i] - minTs) / tsRange) * (W - 2*pad)
      : pad + (i/(Math.max(1, pts.length-1)))*(W-2*pad);   // undated rows: fall back to even spacing
    const y=w=>H-pad-((w-mn)/range)*(H-2*pad);
    const pathD=pts.map((p,i)=>(i===0?'M':'L')+x(i).toFixed(1)+','+y(p.weight).toFixed(1)).join(' ');
    const svg=document.getElementById('weight-chart');
    // The point labels were fill="rgba(242,239,232,0.4)" — near-white at 40%, which is right on the
    // dark theme and completely invisible on the light one, where --bg3 is #EBE4D2. Every number on
    // the weight chart simply was not there. An SVG fill= is an attribute, not a CSS declaration, so
    // the no-hardcoded-ink check never looked at it and the whole light-theme sweep walked past.
    if(svg)svg.innerHTML='<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5BB97D" stop-opacity="0.25"/><stop offset="100%" stop-color="#5BB97D" stop-opacity="0"/></linearGradient></defs><path d="'+pathD+' L'+x(pts.length-1).toFixed(1)+','+H+' L'+x(0).toFixed(1)+','+H+' Z" fill="url(#wg)"/><path d="'+pathD+'" stroke="#5BB97D" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+pts.map((p,i)=>'<circle cx="'+x(i).toFixed(1)+'" cy="'+y(p.weight).toFixed(1)+'" r="3.5" fill="#5BB97D"/><text x="'+x(i).toFixed(1)+'" y="'+(y(p.weight)-8).toFixed(1)+'" text-anchor="middle">'+((typeof wFmt==='function')?wFmt(p.weight,{bare:true}):p.weight)+'</text>').join('');
  } else {
    // Same for the trend line, and note the threshold is >= 2: one weigh-in is not a trend, so a chart
    // left over from when there were two is a line the person's data no longer supports.
    const svgEmpty = document.getElementById('weight-chart'); if(svgEmpty) svgEmpty.innerHTML = '';
  }
  const hist=document.getElementById('body-history');
  if(hist){
    hist.innerHTML='';
    if(!entries.length){
      hist.innerHTML='<p class="card-note">No check-ins yet</p>';
      // Run the tail before bailing. Measurements, progress photos and the body-comp insight do NOT
      // depend on a weight check-in existing, and skipping them meant someone who tracked their waist
      // or took photos but never weighed themselves saw none of their own data.
      try{ renderMeasurements(); }catch(_){}
      try{ renderProgressPhotos(); }catch(_){}
      try{ renderBodyCompInsight(); }catch(_){}
      return;
    }
    // Full entry per check-in (not just weight) so progress reads as a story over time:
    // weight + change, body-fat, the scores, and the win/struggle/focus reflections.
    const _histShown = _bodyHistShowAll ? entries : entries.slice(0, 12);
    _histShown.forEach((e,i)=>{
      const prev=entries[i+1];
      // prev was simply the next row, so a weightless reflection between two weigh-ins swallowed the
      // delta and the later one rendered "81.2kg —" with nothing to compare against. Step back to the
      // last row that actually has a weight.
      const _prevW = (function(){
        for(let k = i + 1; k < entries.length; k++) if(entries[k] && entries[k].weight > 0) return entries[k];
        return null;
      })();
      const change=(_prevW&&e.weight&&_prevW.weight)?Math.round((e.weight-_prevW.weight)*10)/10:0;
      const cls=change<0?'down':change>0?'up':'same';
      const cs=wDelta(change, {zero:'\u2014'});
      const sc=e.scores||{};
      const scoreLine=[['Train',sc.train],['Food',sc.nutrition],['Sleep',sc.sleep],['Faith',sc.faith]]
        // The sliders ask 1-10 (src/shell-head.html, min="1" max="10") and this printed the answer
        // over 5, so a person's own record read "Train 9/5 · Faith 10/5" — impossible fractions on the
        // one screen that is meant to be their honest history. The stored values were always right.
        .filter(x=>x[1]>0).map(x=>x[0]+' '+x[1]+'/10').join(' \u00b7 ');
      // A card inside a card inside a card: each check-in drew its own bordered tertiary box inside
      // #body-history, which is itself a .card. One surface, entries separated by a hairline — the
      // same way a grouped list separates its rows. The label roles are named, not improvised: the
      // date is a section label, the weight a headline, the reflections body copy.
      const card=document.createElement('div');
      card.className='hist-entry';
      let html='<div class="hist-top">'+
        '<span class="lbl">'+(e.date || (e.ts ? new Date(e.ts).toLocaleDateString('en-AU',{day:'numeric',month:'short'}) : ''))+'</span>'+
        (e.weight>0?'<span class="hist-w">'+wFmt(e.weight)+' <span class="hist-d '+cls+'">'+cs+'</span></span>':'')+
        '</div>';
      if(e.bf>0) html+='<div class="hist-meta">Body fat: '+e.bf+'%</div>';
      if(scoreLine) html+='<div class="hist-meta">'+scoreLine+'</div>';
      if(e.win) html+='<div class="hist-said"><b class="good">Win:</b> '+e.win.replace(/</g,'&lt;')+'</div>';
      if(e.struggle) html+='<div class="hist-said"><b class="warm">Struggle:</b> '+e.struggle.replace(/</g,'&lt;')+'</div>';
      if(e.focus) html+='<div class="hist-said"><b class="quiet">Next:</b> '+e.focus.replace(/</g,'&lt;')+'</div>';
      if(e.note) html+='<div class="hist-said">'+e.note.replace(/</g,'&lt;')+'</div>';
      card.innerHTML=html;
      hist.appendChild(card);
    });
    if(entries.length > 12){
      const more=document.createElement('button');
      more.className='btn quiet';
      more.textContent = _bodyHistShowAll ? 'Show fewer' : ('Show all ' + entries.length + ' check-ins');
      more.onclick = toggleBodyHistShowAll;
      hist.appendChild(more);
    }
  }
  
  // Render measurements + progress photos
  renderMeasurements();
  renderProgressPhotos();
  renderBodyCompInsight();
  // THE PROJECTION IS THE PAYOFF FOR LOGGING, SO IT HAS TO REACT TO THE LOG. renderBodyGoalCard was
  // only ever called by the tab switch and by saving the goal itself — so logging a weigh-in updated
  // the Now tile beside it and left the card byte-identical, still answering from the old data.
  // Measured: saving 78.0 moved the tile to "78kg" while the card kept "About 2 September … 2.1kg a
  // week"; leaving the tab and coming back changed it to "About 1 September … 2.2kg a week". Deleting
  // every weigh-in left it projecting a date off numbers that no longer existed. saveQuickWeight,
  // logBody and deleteWeightEntry all come through here, so one call covers every door. No cycle:
  // renderBodyGoalCard does not call back into renderBody.
  try{ if(typeof renderBodyGoalCard === 'function') renderBodyGoalCard(); }catch(_){ }
}

// Items 9 + 10: surface what the scale ALONE hides. Uses the body-composition data imported
// from a smart scale (comp.fatMassKg, comp.muscleKg). Only shows when the data supports a real,
// honest observation — never invents one. This is the view that stops a man quitting because
// "the scale won't move" when he's actually recomping.
function renderBodyCompInsight(){
  const box = document.getElementById('body-comp-insight');
  if(!box) return;
  // When the recomp card is already telling the fat/muscle story (it folds scale data in when there's
  // also training history), don't stack a second card saying the same thing — defer to the richer one.
  try{ const rr=(typeof recompRead==='function')?recompRead():null; if(rr && rr.bc){ box.style.display='none'; return; } }catch(_){}
  const entries = (ls('totry_body')||[]).filter(e => e.weight > 0);
  if(entries.length < 2){ box.style.display='none'; return; }
  // entries are newest-first. Compare a recent window to an earlier one (need comp data on both).
  const withComp = entries.filter(e => e.comp && (e.comp.fatMassKg!=null || e.comp.muscleKg!=null));
  let html = '';
  if(withComp.length >= 2){
    const recent = withComp[0], earlier = withComp[withComp.length-1];
    const dWeight = Math.round((recent.weight - earlier.weight)*10)/10;
    const dFat = (recent.comp.fatMassKg!=null && earlier.comp.fatMassKg!=null) ? Math.round((recent.comp.fatMassKg - earlier.comp.fatMassKg)*10)/10 : null;
    const dMuscle = (recent.comp.muscleKg!=null && earlier.comp.muscleKg!=null) ? Math.round((recent.comp.muscleKg - earlier.comp.muscleKg)*10)/10 : null;
    // Recomp win: weight roughly flat (or up) but fat down — the scale lies, the body's improving.
    if(dFat!=null && dFat < -0.3 && Math.abs(dWeight) <= 1.5){
      html += '<div class="card-sub"><span style="color:var(--gr)">Recomposition.</span> Your weight barely moved ('+wDelta(dWeight)+'), but you\'ve lost '+wFmt(Math.abs(dFat))+' of fat'+(dMuscle!=null && dMuscle>0?' and gained '+wFmt(dMuscle)+' of muscle':'')+'. The scale hides this. Your body is changing — keep going.</div>';
    } else if(dFat!=null && dMuscle!=null && dFat < 0 && dMuscle > 0){
      html += '<div class="card-sub"><span style="color:var(--gr)">Fat down, muscle up.</span> Down '+wFmt(Math.abs(dFat))+' fat, up '+wFmt(dMuscle)+' muscle. That\'s exactly the direction that matters.</div>';
    } else if(dMuscle!=null && dMuscle > 0.3){
      html += '<div class="card-sub"><span style="color:var(--gr)">Building.</span> You\'ve added '+wFmt(dMuscle)+' of muscle. The work is showing.</div>';
    }
    // Protein ↔ muscle context (item 10): pair the muscle trend with recent protein intake.
    if(dMuscle!=null){
      const log = ls('totry_nutlog')||{}; const now=Date.now(); let pT=0,pD=0;
      Object.keys(log).forEach(k=>{const en=log[k]||[];if(!en.length)return;const ts=en[0].ts?new Date(en[0].ts).getTime():null;if(!ts||now-ts>14*86400000)return;const p=en.reduce((a,e)=>a+(e.pro||0),0);if(p>0){pT+=p;pD++;}});
      if(pD>=3){
        const avgPro=Math.round(pT/pD);
        html += '<div class="card-note">Muscle '+wDelta(dMuscle)+' · avg protein '+avgPro+'g/day over 2 weeks</div>';
      }
    }
  }
  if(html){ box.innerHTML = html; box.style.display='block'; }
  else { box.style.display='none'; }
}

// ── QUICK WEIGHT LOG ─────────────────────────────────────────
// Daily weight-only log, separate from the deeper weekly check-in.
// Lets users tap a daily weight without filling out the full weekly form.
function openQuickWeightLog(){
  const entries = ls('totry_body') || [];
  const todayStr = new Date().toLocaleDateString('en-AU', {day:'numeric', month:'short'});  // display only
  const todayFull = dayKeyOf();                                   // identity
  const todayEntry = entries.find(e => (e.ts ? dayKeyOf(e.ts) === todayFull : e.date === todayStr));
  const last = entries[0];
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:6px">Log today\'s weight</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:14px">Just the number. The deeper check-in is for Sundays.</p>' +
    '<div style="margin-bottom:14px">' +
      // The placeholder beneath this label is already converted (wFmt), and saveQuickWeight already
      // reads the field as the person's own unit (dispToKg). Only the two DISPLAY strings were left
      // hardcoded — so a lb user opened this modal to a label reading "Weight (kg)" above a pounds
      // placeholder of 189.6, and an "already logged" line quoting the raw kilograms. Three units in
      // one small box, on the screen where a person is asked to trust a number about their own body.
      '<label style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px;display:block">Weight (' + wUnit() + ')</label>' +
      '<input type="number" id="quick-weight-in" step="0.1" inputmode="decimal" placeholder="' + (last?.weight != null ? wFmt(last.weight, {bare:true}) : wFmt(75, {bare:true})) + '" style="width:100%;font-size:var(--t-title1);text-align:center;padding:14px;font-family:var(--font-text)" autofocus>' +
    '</div>' +
    (todayEntry && todayEntry.weight > 0 ? '<p style="font-size:var(--t-cap);color:var(--go);margin-bottom:10px;text-align:center">Already logged today: ' + wFmt(todayEntry.weight) + ' — this will replace it.</p>' : '') +
    '<div style="display:flex;gap:8px">' +
      '<button class="btn primary" style="flex:1" onclick="saveQuickWeight()">Save weight</button>' +
      '<button class="btn" style="flex:1" onclick="closeModal(this)">Cancel</button>' +
    '</div>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('quick-weight-in')?.focus(), 100);
}

function saveQuickWeight(){
  const w = dispToKg(parseFloat(document.getElementById('quick-weight-in')?.value || 0));   // stored in kg, always
  if(!w || w < 20 || w > 400){
    showToast('Enter a real weight', 'Between ' + wFmt(20, {round:0}) + ' and ' + wFmt(400, {round:0}) + '.');
    return;
  }
  const entries = ls('totry_body') || [];
  const todayStr = new Date().toLocaleDateString('en-AU', {day:'numeric', month:'short'});  // display only
  const todayFull = dayKeyOf();                                   // identity
  // Replace today's entry if it exists, else create a minimal one
  const existingIdx = entries.findIndex(e => (e.ts ? dayKeyOf(e.ts) === todayFull : e.date === todayStr));
  if(existingIdx >= 0){
    entries[existingIdx].weight = w;
    // Deliberately NOT touching ts — see the note above; it is this entry's sync identity.
    entries[existingIdx].editedAt = new Date().toISOString();
  } else {
    entries.unshift({
      date: todayStr,
      ts: new Date().toISOString(),
      weight: w,
      bf: 0, waist: 0, chest: 0,
      note: '',
      photo: null
    });
  }
  ls('totry_body', entries);
  closeOpenSheets();
  renderBody();
  try{ if(typeof HealthWrite!=='undefined') HealthWrite.weight(w); }catch(_){}
  // v568 made this modal unit-aware and counted two display strings; there were three. The person
  // typed 185 under a label reading WEIGHT (LB) and was told "83.91kg saved", while the tile behind
  // the toast said 185lb - two numbers and two units for the one weight, in the same second.
  showToast('Logged', wFmt(w) + ' saved.');
  haptic('success');
}

// ── BODY MEASUREMENTS ────────────────────────────────────────
function openMeasurementLogger(){
  const last = (ls('totry_measurements') || [])[0] || {};
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:90vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:6px">Log measurements</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:14px">Same tape, same time of day, every time. Decimal places ok (e.g. 87.5).</p>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">' +
      '<div><div class="eyebrow">Waist (cm)</div><input type="number" id="meas-waist" step="0.5" placeholder="' + (last.waist || '') + '"></div>' +
      '<div><div class="eyebrow">Chest (cm)</div><input type="number" id="meas-chest" step="0.5" placeholder="' + (last.chest || '') + '"></div>' +
      '<div><div class="eyebrow">Arm L (cm)</div><input type="number" id="meas-arml" step="0.5" placeholder="' + (last.armL || '') + '"></div>' +
      '<div><div class="eyebrow">Arm R (cm)</div><input type="number" id="meas-armr" step="0.5" placeholder="' + (last.armR || '') + '"></div>' +
      '<div><div class="eyebrow">Thigh L (cm)</div><input type="number" id="meas-thighl" step="0.5" placeholder="' + (last.thighL || '') + '"></div>' +
      '<div><div class="eyebrow">Thigh R (cm)</div><input type="number" id="meas-thighr" step="0.5" placeholder="' + (last.thighR || '') + '"></div>' +
      '<div><div class="eyebrow">Neck (cm)</div><input type="number" id="meas-neck" step="0.5" placeholder="' + (last.neck || '') + '"></div>' +
      '<div><div class="eyebrow">Body fat % (opt)</div><input type="number" id="meas-bf" step="0.1" placeholder="' + (last.bf || '') + '"></div>' +
    '</div>' +
    // Evolt 360 body scan section — for Revo gym users with access to the scanner
    '<details style="margin-bottom:14px">' +
      // A disclosure control is a CONTROL, not a section header: it was 12px capitals with a
      // magnifier beside it, which is the one shape a person reads as a search box.
      '<summary class="disclosure">Add Evolt 360 scan data</summary>' +
      '<div style="padding:12px 2px 0">' +
        '<p style="font-size:var(--t-cap);color:var(--tx3);margin-bottom:10px;line-height:1.5">Got a body scan at the gym (Evolt 360 / InBody)? Enter the key numbers from your printout to track composition over time.</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
          '<div><div class="eyebrow">Skeletal muscle (kg)</div><input type="number" id="meas-smm" step="0.1" placeholder="' + (last.smm || '') + '"></div>' +
          '<div><div class="eyebrow">Body fat mass (kg)</div><input type="number" id="meas-fatmass" step="0.1" placeholder="' + (last.fatMass || '') + '"></div>' +
          '<div><div class="eyebrow">Visceral fat level</div><input type="number" id="meas-visceral" step="0.5" placeholder="' + (last.visceral || '') + '"></div>' +
          '<div><div class="eyebrow">Total body water (%)</div><input type="number" id="meas-tbw" step="0.1" placeholder="' + (last.tbw || '') + '"></div>' +
          '<div><div class="eyebrow">BMR (cal)</div><input type="number" id="meas-bmr" step="1" placeholder="' + (last.bmr || '') + '"></div>' +
          '<div><div class="eyebrow">Evolt points</div><input type="number" id="meas-evoltpts" step="1" placeholder="' + (last.evoltPts || '') + '"></div>' +
        '</div>' +
      '</div>' +
    '</details>' +
    '<button class="btn primary" onclick="saveMeasurement()" style="margin-bottom:8px">Save snapshot</button>' +
    '<button class="btn" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
}
function saveMeasurement(){
  const vals = ['waist','chest','arml','armr','thighl','thighr','neck','bf','smm','fatmass','visceral','tbw','bmr','evoltpts'];
  const keys = ['waist','chest','armL','armR','thighL','thighR','neck','bf','smm','fatMass','visceral','tbw','bmr','evoltPts'];
  const entry = {date: dayKeyOf(), ts: new Date().toISOString()};
  let any = false;
  // A BAND, LIKE THE WEIGH-IN HAS. Any positive number was accepted, so a fat-fingered 400 became a
  // permanent baseline that poisoned every "since your first snapshot" line after it — and there was
  // no edit and no delete for anything but the newest row, so it could not be taken back.
  const BANDS = { waist:[30,250], chest:[40,250], armL:[10,100], armR:[10,100], thighL:[20,120],
                  thighR:[20,120], neck:[15,80], bf:[1,70], smm:[5,120], fatMass:[1,200],
                  visceral:[1,60], tbw:[5,120], bmr:[500,6000], evoltPts:[0,1000] };
  const rejected = [];
  vals.forEach((id, i) => {
    const v = parseFloat(document.getElementById('meas-' + id)?.value);
    if(!(v && v > 0)) return;
    const band = BANDS[keys[i]];
    if(band && (v < band[0] || v > band[1])){ rejected.push(keys[i] + ' (' + v + ')'); return; }
    entry[keys[i]] = v; any = true;
  });
  if(rejected.length){
    showToast('Check that number', rejected.join(', ') + ' looks like a typo, so I have not saved it. Everything else is fine.');
    if(!any) return;
  }
  if(!any){ showToast('Empty', 'Add at least one measurement.'); return; }
  const list = ls('totry_measurements') || [];
  list.unshift(entry);
  ls('totry_measurements', list.slice(0, 200));
  closeOpenSheets();
  renderMeasurements();
  showToast('Saved', 'Measurement snapshot logged.');
  haptic('success');
}
function renderMeasurements(){
  const list = ls('totry_measurements') || [];
  const summary = document.getElementById('measurements-summary');
  const history = document.getElementById('measurements-history');
  if(!summary || !history) return;
  
  if(!list.length){
    summary.textContent = 'Waist, chest, arms, thighs — tap to add a snapshot.';
    history.innerHTML = '';
    return;
  }
  
  const cur = list[0];
  const first = list[list.length - 1];
  
  // Summary line: which dimensions changed and by how much
  // EVERY FIELD THE FORM COLLECTS. "Add Evolt 360 scan data" asks for six more numbers — skeletal
  // muscle, fat mass, visceral level, body water, BMR and the Evolt score — validates each against
  // its own band, stores them, and answers "Measurement snapshot logged". None of them appeared
  // anywhere, because this map, which both the summary and the history rows iterate, stopped at the
  // eight tape-measure fields. Someone paid for a body scan, typed six numbers off the printout, and
  // the app kept them somewhere only a backup export would ever show them.
  const labels = {waist:'Waist', chest:'Chest', armL:'L arm', armR:'R arm', thighL:'L thigh', thighR:'R thigh', neck:'Neck', bf:'BF%',
                  smm:'Muscle', fatMass:'Fat mass', visceral:'Visceral', tbw:'Water', bmr:'BMR', evoltPts:'Evolt'};
  // The tape-measure fields are all cm and have never needed one; these are not, and a bare
  // "BMR 1840" beside "Waist 84" reads as another centimetre.
  const units = {smm:'kg', fatMass:'kg', tbw:'%', bmr:'kcal'};
  const changes = [];
  Object.keys(labels).forEach(k => {
    if(cur[k] !== undefined && first[k] !== undefined && list.length > 1){
      const d = Math.round((cur[k] - first[k]) * 10) / 10;
      if(d !== 0) changes.push(labels[k] + ': ' + (d > 0 ? '+' : '') + d + (units[k] || ''));
    }
  });
  
  // The row above owns the label, so this is its SUBTITLE — one line of plain text, not two spans
  // re-declaring the text face inside an element that already has it.
  summary.textContent = list.length === 1
    ? ('First snapshot logged ' + cur.date + ' — baseline set.')
    : (list.length + ' snapshots · since baseline: ' + (changes.join(' · ') || 'no change yet'));
  
  // Show last 5, as rows in their own group: the date is the row's title, the numbers its subtitle.
  // They were 13px blocks separated by full-width hairlines inside somebody else's card.
  history.innerHTML = list.slice(0, 5).map((e, i) => {
    const parts = [];
    Object.keys(labels).forEach(k => {
      if(e[k] !== undefined) parts.push(labels[k] + ' ' + e[k] + (units[k] || ''));
    });
    return iosRow({ title: e.date, sub: parts.join(' \u00b7 '),
      trailing: '<button class="fli-del" onclick="deleteMeasurement(' + i + ')" aria-label="Delete this snapshot">\u00d7</button>' });
  }).join('');
}
async function deleteMeasurement(idx){
  if(!(await askConfirm('Delete this measurement snapshot?'))) return;
  const list = ls('totry_measurements') || [];
  const _removed = list[idx];
  list.splice(idx, 1);
  // Tombstone the delete — see the note in deleteSavedVerse. This list is about to be unioned
  // across devices, and a union without a tombstone makes the deletion undoable instead.
  try{ if(typeof tombstoneRemoved==='function' && _removed) tombstoneRemoved('totry_measurements', list.concat([_removed]), list); }catch(_){ }
  ls('totry_measurements', list);
  renderMeasurements();
}

// ── PROGRESS PHOTOS ──────────────────────────────────────────
// Stored as base64 in localStorage. Stays on device. Capped at last 12 photos to manage size.
function handleProgressPhoto(event){
  const files = Array.from(event.target.files || []);
  if(!files.length) return;
  const images = files.filter(f => f.type.startsWith('image/'));
  if(!images.length){ showToast('Wrong file', 'Pick image files.'); return; }
  
  let processed = 0;
  const total = images.length;
  
  // Process each image: compress to max 720px long edge, store as JPEG
  // Every other image path in this file (the meal photo, the scale screenshot, the body photo) binds
  // reader.onerror and img.onerror. This one bound neither, so a HEIC the browser cannot decode, a
  // truncated file, or a photo picked from a cloud album that failed to download produced NOTHING: no
  // toast, no row, no error — the person tapped, waited, and concluded the app was broken. The
  // `processed === total` counter also never completed, so even the successful photos in a multi-select
  // were never rendered or reported.
  let failed = 0;
  const _photoFailed = (why) => {
    failed++;
    if(failed + processed >= total){
      if(typeof renderProgressPhotos === 'function') renderProgressPhotos();
      if(typeof showToast === 'function'){
        showToast(processed ? 'Some photos did not save' : 'Could not read that photo',
          processed ? (processed + ' of ' + total + ' saved. ' + failed + ' could not be read \u2014 try a JPEG or PNG.')
                    : 'This device could not read that image. A JPEG or PNG usually works.');
      }
    }
  };
  images.forEach((file, fileIdx) => {
    const reader = new FileReader();
    reader.onerror = () => _photoFailed('read');
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => _photoFailed('decode');
      img.onload = () => {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        
        const photos = ls('totry_progress_photos') || [];
        photos.unshift({
          // Unique id even when several are added in the same millisecond
          id: Date.now() + fileIdx,
          date: dayKeyOf(),
          ts: new Date().toISOString(),
          dataUrl: dataUrl
        });
        ls('totry_progress_photos', photos.slice(0, 30));
        processed++;
        if(processed === total){
          renderProgressPhotos();
          showToast(total === 1 ? 'Photo saved' : total + ' photos saved', 'Stored on your device only.');
          haptic('success');
          event.target.value = '';
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
function renderProgressPhotos(){
  const grid = document.getElementById('progress-photo-grid');
  if(!grid) return;
  const photos = ls('totry_progress_photos') || [];
  if(!photos.length){
    // A footnote, not a centred italic. The row above already says "Add a progress photo", so the
    // empty state's only job is to say the timeline has not started yet.
    grid.style.display = 'block';
    grid.innerHTML = '<div class="ios-footnote">No photos yet. Add one to start your timeline.</div>';
    return;
  }
  // Group photos by upload date so each date is its own labeled section
  grid.style.display = 'block';
  const byDate = {};
  photos.forEach(p => { (byDate[p.date] = byDate[p.date] || []).push(p); });
  // Sort dates newest-first using the ISO timestamp of the first photo in each group
  const dates = Object.keys(byDate).sort((a,b) => {
    const ta = new Date(byDate[a][0].ts || 0).getTime();
    const tb = new Date(byDate[b][0].ts || 0).getTime();
    return tb - ta;
  });
  grid.innerHTML = dates.map(date => {
    const tiles = byDate[date].map(p =>
      '<div onclick="openProgressPhotoViewer(' + p.id + ')" style="position:relative;aspect-ratio:1;border-radius:var(--rs);overflow:hidden;cursor:pointer;background:var(--bg3)">' +
        '<img loading="lazy" decoding="async" src="' + p.dataUrl + '" style="width:100%;height:100%;object-fit:cover" alt="' + date + '">' +
      '</div>'
    ).join('');
    // The date label was 12px tint capitals with its own letter-spacing — a fourth kind of section
    // header. It is the app's section-header role, which already knows how capitals are set.
    return '<div class="photo-group">' +
      '<div class="ios-header">' + date + ' \u00b7 ' + byDate[date].length + (byDate[date].length === 1 ? ' photo' : ' photos') + '</div>' +
      '<div class="photo-grid">' + tiles + '</div>' +
    '</div>';
  }).join('');
}
function openProgressPhotoViewer(id){
  const photos = ls('totry_progress_photos') || [];
  const p = photos.find(p => p.id === id);
  if(!p) return;
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<div class="lbl">' + p.date + '</div>' +
    '<img loading="lazy" decoding="async" src="' + p.dataUrl + '" style="width:100%;border-radius:var(--rm);background:#000;margin-bottom:12px">' +
    '<button class="btn danger" onclick="deleteProgressPhoto(' + p.id + ')" style="margin-bottom:8px">Delete this photo</button>' +
    '<button class="btn" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}
async function deleteProgressPhoto(id){
  if(!(await askConfirm('Delete this progress photo? Cannot be undone.'))) return;
  const photos = ls('totry_progress_photos') || [];
  ls('totry_progress_photos', photos.filter(p => p.id !== id));
  closeOpenSheets();
  renderProgressPhotos();
}
// Confirm the daily logs (weight + sleep). They already persist on entry; this gives a clear
// "committed" moment + feedback, and marks the day so Home can reflect it.
// The flag markDailyLogsDone writes was read by nothing at all, so "Done for today" gave a moment of
// completion and then looked exactly like it had before — tap it twice and you would not know. One
// reader, called after the write and on every Track render, so the button reflects the day it is in.
function renderDailyDoneState(){
  try{
    const btn = document.querySelector('button[onclick="markDailyLogsDone()"]');
    if(!btn) return;
    const today = dayKeyOf();
    const done = !!ls('totry_daily_logged_'+today);
    btn.textContent = done ? 'Logged for today \u2713' : 'Done for today';
    btn.classList.toggle('primary', !done);
    btn.style.opacity = done ? '0.72' : '';
  }catch(_){}
}
function markDailyLogsDone(){
  const today=dayKeyOf();
  const t=(ls('totry_trackers')||{})[today]||{sleep:0};
  const body=ls('totry_body')||[];
  const hasWeight = body.some(b=>dayKeyNorm(b.date)===today || (b.ts && dayKeyOf(b.ts)===today));
  ls('totry_daily_logged_'+today, 1);
  try{ renderDailyDoneState(); }catch(_){}
  const bits=[];
  if(hasWeight) bits.push('weight'); 
  if(t.sleep>0) bits.push(t.sleep+'h sleep');
  haptic('success');
  if(bits.length){ showToast('Logged for today', bits.join(' · ') + ' saved.'); }
  else { showToast('Nothing logged yet', 'Add your weight or sleep above first.'); }
}
function adjustTracker(type,delta){
  const today=dayKeyOf();
  const trackers=ls('totry_trackers')||{};
  if(!trackers[today])trackers[today]={water:0,sleep:0,steps:0};
  trackers[today][type]=Math.max(0,Math.round((trackers[today][type]+delta)*10)/10);
  // THIS NIGHT IS THEIRS NOW. Health.syncSleep refuses to overwrite a figure the person typed — but
  // it recognises one only by the ABSENCE of _sleepSrc, and it stamps _sleepSrc:'health' on every day
  // it writes. So the guard protects a hand-typed value exactly until the watch writes that day once,
  // and from then on it is permanent: someone who slept eight hours but whose watch logged six and a
  // half because they read in bed could tap + here three times, and by lunchtime it read 6.5 again,
  // every day, for ever. Sleep feeds readiness and the coach, so the app then argued with them about
  // a night they were actually there for. Clearing the stamp makes their correction outrank the watch
  // from that point, which is what the guard's own comment already says it intends.
  if(type==='sleep'){ try{ delete trackers[today]._sleepSrc; }catch(_){} }
  ls('totry_trackers',trackers);
  // Sleep is shared with the readiness model (via totry_checkins). Mirror precise hours into today's
  // sleep check-in so readiness uses what you logged here, and Morning/Track never disagree.
  if(type==='sleep'){ try{ const _iso=_todayLocalISO(); const _ck=ls('totry_checkins')||[]; const _i=_ck.findIndex(c=>c.ts&&_todayLocalISO(c.ts)===_iso && c.kind==='sleep'); const _hrs=trackers[today].sleep;
    // TWO DIFFERENT QUANTITIES WERE SHARING ONE FIELD. The morning stores a 1-10 RATING (3/5/7/9 for
    // Rough/Okay/Good/Great); this wrote raw HOURS into the same scores.sleep, so readiness read a
    // duration as a quality score and five hours came out as "Okay". Convert through the app's own
    // mapping, the same one the watch path uses.
    // AND IT MUST NOT OVERWRITE A SELF-REPORT. `_ck[_i]=_e` replaced whatever was there, so entering
    // last night's hours here erased the "Rough" the person had chosen in the morning. Their own
    // answer about how they slept outranks a number of hours; only fill in when they have not said.
    const _e={kind:'sleep',scores:{sleep:(typeof _sleepHoursToRating==='function')?_sleepHoursToRating(_hrs):_hrs},hours:_hrs,src:'hours',ts:new Date().toISOString()};
    if(_i>=0){ if((_ck[_i]||{}).src !== 'self'){ _ck[_i]=_e; } else { _ck[_i].hours=_hrs; } } else _ck.unshift(_e); ls('totry_checkins',_ck.slice(0,300)); }catch(_){} }
  // Steps are shared with the coach/whole-person brief (via totry_today_steps). Keep them in lockstep
  // so logging steps here isn't invisible to the coach, and vice-versa. (Was two disconnected stores.)
  if(type==='steps'){ try{ ls('totry_today_steps', trackers[today].steps); }catch(_){} }
  updateTrackerDisplay();
  haptic('tap');
}
function updateTrackerDisplay(){
  // Called on every Track render, so the button is correct when the screen opens — not only in the
  // second after it is tapped. Without this the state resets visually at midnight-crossing or reload.
  try{ renderDailyDoneState(); }catch(_){}
  const today=dayKeyOf();
  const t=(ls('totry_trackers')||{})[today]||{water:0,sleep:0,steps:0};
  // 'water-count' belongs to renderWaterTracker() in the Nourish tab, which paints "1.2 / 2.5 L" from
  // totry_water_<date>. This function read totry_trackers, where nothing has ever written water — so
  // whenever it ran it replaced a real reading with a hardcoded 0 and a person's logged water vanished
  // from the screen. Two owners for one element; the one that has the data keeps it.
  const s=document.getElementById('sleep-count');   // #steps-count is not in the shell
  if(s)s.textContent=t.sleep;
  // Honour the user's own sleep goal instead of a hardcoded "7-9 hours" — a target they set should
  // actually show, and the value goes green once they've met it.
  try{
    const _sg=parseFloat(ls('totry_sleep_goal'))||0;
    const _lbl=document.getElementById('sleep-target-lbl');
    // An en dash for a range, matching the static label this replaces — a hyphen between two
    // numerals is the keyboard's answer, not the typesetter's.
    if(_lbl) _lbl.textContent = _sg>0 ? ('Target: '+_sg+' hours') : 'Target: 7–9 hours';
    if(s){ const _met = _sg>0 ? (t.sleep>=_sg) : (t.sleep>=7); s.style.color = (t.sleep>0 && _met) ? 'var(--gr)' : ''; }
  }catch(_){}
  // Keep the weight "today" row in sync too — through the one writer, so the two renders cannot
  // disagree about what this row says.
  syncWeightTodayRow();
}

