// ── ONE HONEST QUESTION AT A TIME ──
// SOUL-ARCHITECTURE, EVENING: "dusk skin, one honest question at a time, grace-first framing." The
// panel ran to 27 blocks in one scroll. Looking back over a hard day is not something a person does
// well while scrolling past nine more fields; the ones who most need this are the ones who close the
// tab at block four.
//
// Same machinery as the morning, same two rules. Hidden, never removed — the examen is a crisis door
// and completeEvening() reads fields from every step. And assignment is by ANCHOR, so a block added
// later inherits the step it sits in instead of vanishing. GRACE FIRST is the ordering: what you
// actually did comes before anything you are asked to admit.
// GRACE FIRST is the ordering, not a tone: what they actually did lands before anything they are
// asked to admit, and the three good things come before the examen rather than after it.
// The numbers here must follow DOM ORDER, because an anchor claims everything below it until the
// next one. Numbering "three good things" before the prayer block — which is true of the ritual but
// false of the markup — quietly put the examen and the complete button inside the gratitude step.
const _EVENING_STEPS = [
  { key:'land',       label:'Land' },
  { key:'win',        label:'One win' },
  { key:'release',    label:'Release' },
  { key:'did',        label:'What you did' },
  { key:'tomorrow',   label:'Tomorrow' },
  { key:'reflection', label:'Reflection' },
  // THE THREE GOOD THINGS AND THE EXAMEN ARE TWO QUESTIONS, SO THEY ARE TWO STEPS. They shared one:
  // 234px of gratitude, 229px of examen and the finish button came to 1,020px on a 414x896 phone, and
  // npm run panels fails a ritual step that does not fit a screen — "a step that does not fit a screen
  // is still a form", which is the whole thing this flow was built to stop being. The order is
  // unchanged and is the point: grace first, review after, the examen last.
  { key:'good',       label:'Three good things' },
  { key:'close',      label:'Close' },
];
const _EVENING_ANCHORS = {
  'evening-win':          1,   // one win from today — the evidence, before the honesty
  'evening-release':      2,
  'evening-numbers':      3,
  'evening-tomorrow-lbl': 4,
  'eve-prayer-label':     5,
  'evening-good-lbl':     6,   // grace first: the three good things get their own step…
  'examen-label':         7,   // …and the examen follows it, last, with the finish button
};
const _EVENING_OVERRIDE = {};
let _eStep = 0;
function _eveningAssignSteps(panel){
  let step = 0;
  [...panel.children].forEach(el => {
    if(el.classList.contains('mstep-nav') || el.classList.contains('mstep-foot')) return;
    // #evening-done is the END, not a step — see the note in the morning flow. Assigning it a step
    // let the evening save everything and then say nothing back.
    if(el.id === 'evening-done') return;
    if(el.id && _EVENING_ANCHORS[el.id] != null){
      step = _EVENING_ANCHORS[el.id];
      const prev = el.previousElementSibling;
      if(prev && prev.classList.contains('lbl')) prev.setAttribute('data-mstep', step);
    }
    el.setAttribute('data-mstep', (el.id && _EVENING_OVERRIDE[el.id] != null) ? _EVENING_OVERRIDE[el.id] : step);
  });
}
function eveningStep(n){
  const panel = document.getElementById('reflect-panel-evening');
  if(!panel) return;
  _eStep = Math.max(0, Math.min(_EVENING_STEPS.length - 1, n));
  panel.querySelectorAll(':scope > [data-mstep]').forEach(el => {
    el.classList.toggle('mstep-on', Number(el.getAttribute('data-mstep')) === _eStep);
  });
  const dots = panel.querySelector('.mstep-dots');
  if(dots) [...dots.children].forEach((d,i) => d.classList.toggle('on', i === _eStep));
  const lbl = panel.querySelector('.mstep-label');
  // The step's title — hidden on the first step, where the evening's own large title stands.
  if(lbl){ lbl.textContent = _EVENING_STEPS[_eStep].label; lbl.hidden = (_eStep === 0); }
  const next = panel.querySelector('.mstep-next');
  if(next) next.style.display = (_eStep === _EVENING_STEPS.length - 1) ? 'none' : '';
  const back = panel.querySelector('.mstep-back');
  if(back) back.style.display = (_eStep === 0) ? 'none' : '';
  const footEl = panel.querySelector('.mstep-foot');
  if(footEl) footEl.classList.toggle('at-first', _eStep === 0);
  try{ window.scrollTo({ top:0, behavior:'smooth' }); }catch(_){ }
  if(typeof haptic === 'function') haptic('tap');
}
// Any deep link INTO the evening has to move the flow, not just scroll. scrollIntoView on a field
// whose step is display:none is a no-op, so "Add today's Watch rings" in Nourish landed on step 0
// with nothing happening and nothing to say why. Safe when the evening is not stepped: it falls back
// to a plain scroll.
function _stepToEveningField(id){
  try{
    const el = document.getElementById(id);
    if(!el) return;
    // OPEN THE FOLD FIRST. A field inside a closed <details> has no box, so scrolling to it lands
    // on nothing and the person is left staring at the right step with the field still folded away.
    // Opening it afterwards, as this did, is too late for the scroll that already happened.
    const det = el.closest('details');
    if(det && !det.open) det.open = true;
    const panel = document.getElementById('reflect-panel-evening');
    const holder = el.closest('[data-mstep]');
    if(panel && panel.classList.contains('stepped') && holder && typeof eveningStep === 'function'){
      eveningStep(Number(holder.getAttribute('data-mstep')));
      setTimeout(function(){ try{ el.scrollIntoView({ block:'center' }); }catch(_){ } }, 220);
    } else {
      el.scrollIntoView({ block:'center' });
    }
  }catch(_){ }
}
function eveningFinished(){
  const panel = document.getElementById('reflect-panel-evening');
  if(!panel) return;
  const nav = panel.querySelector('.mstep-nav'); if(nav) nav.style.display = 'none';
  const foot = panel.querySelector('.mstep-foot'); if(foot) foot.style.display = 'none';
  panel.classList.remove('stepped');
}
// THE ENDING. The check-in is saved, so the day is closed: only the ending is on screen, with the five
// questions offered inside it to anyone who has not done them tonight. renderEveningFlow() brings the page back.
function showEveningDone(){
  const panel = document.getElementById('reflect-panel-evening');
  const done = document.getElementById('evening-done');
  if(!panel || !done) return;
  eveningFinished();
  panel.classList.add('ritual-ended');
  const extra = document.getElementById('evening-done-examen');
  if(extra) extra.style.display = _examenDoneToday() ? 'none' : '';
  done.style.display = 'block';
  const tab = document.getElementById('tab-reflect'); if(tab) tab.scrollTop = 0;
}
// What the closing words sit on top of: the evening's ending if tonight is already saved, not the form again.
function _examenSavedUnderneath(){
  const tick = document.getElementById('examen-done-today'); if(tick) tick.style.display = '';
  if(_eveningSavedToday()) showEveningDone();
}
// Tonight, by the one night rule: at half past midnight it is still the evening they saved.
function _eveningSavedToday(){ const t = nightKey(); return ritualLog('totry_evenings').some(function(e){ return e && e.ts && nightKey(e.ts) === t; }); }
function _examenDoneToday(){ const t = nightKey(); return (ls('totry_examens')||[]).some(function(e){ return e && e.ts && nightKey(e.ts) === t; }); }
function eveningShowAll(){
  const panel = document.getElementById('reflect-panel-evening');
  if(!panel) return;
  panel.classList.remove('stepped');
  const nav = panel.querySelector('.mstep-nav'); if(nav) nav.style.display = 'none';
  const foot = panel.querySelector('.mstep-foot'); if(foot) foot.style.display = 'none';
  ls('totry_evening_flow', 'all');
  renderEveningFlow();   // so the way back is on screen now, not only on the next visit
  if(typeof haptic === 'function') haptic('tap');
}
function renderEveningFlow(){
  const panel = document.getElementById('reflect-panel-evening');
  const tab = document.getElementById('tab-reflect');
  if(!panel) return;
  if(tab) tab.classList.add('dusk');
  panel.classList.remove('ritual-ended');
  const _done0 = document.getElementById('evening-done'); if(_done0) _done0.style.display = 'none';
  if(ls('totry_evening_flow') === 'all'){
    panel.classList.remove('stepped');
    if(!panel.querySelector('.mstep-restep')){
      const rb = document.createElement('button');
      rb.className = 'btn quiet mstep-restep'; rb.type = 'button';
      rb.textContent = 'Step through it instead';
      rb.onclick = function(){ ls('totry_evening_flow',''); renderEveningFlow(); if(typeof haptic==='function') haptic('tap'); };
      panel.insertBefore(rb, panel.firstChild);
    }
    return;
  }
  const _rb0 = panel.querySelector('.mstep-restep'); if(_rb0) _rb0.remove();
  _eveningAssignSteps(panel);
  // Same restore as the morning, same reason — see the note there. eveningFinished() hides the nav
  // and foot inline, and this builder only runs when they are absent, so a second visit came back
  // stepped with no way to move. What the person wrote was saved and unreachable.
  const _nav0 = panel.querySelector('.mstep-nav'); if(_nav0) _nav0.style.display = '';
  const _foot0 = panel.querySelector('.mstep-foot'); if(_foot0) _foot0.style.display = '';
  if(!panel.querySelector('.mstep-nav')){
    const nav = document.createElement('div');
    nav.className = 'mstep-nav';
    nav.innerHTML = '<div class="mstep-dots">' +
      _EVENING_STEPS.map(() => '<div class="mstep-dot"></div>').join('') +
      '</div><div class="mstep-label"></div>';
    panel.insertBefore(nav, panel.firstChild);
    const foot = document.createElement('div');
    foot.className = 'mstep-foot';
    // The same foot as the morning's \u2014 see the note there.
    foot.innerHTML = '<button class="btn primary mstep-next" type="button">Continue</button>' +
                     '<button class="btn quiet mstep-back" type="button" aria-label="Back a step">' + svgIcon('chevronleft', 20) + 'Back</button>' +
                     '<button class="btn quiet mstep-all" type="button">Show the whole evening</button>';
    panel.appendChild(foot);
    foot.querySelector('.mstep-next').onclick = () => eveningStep(_eStep + 1);
    foot.querySelector('.mstep-back').onclick = () => eveningStep(_eStep - 1);
    foot.querySelector('.mstep-all').onclick = eveningShowAll;
  }
  panel.classList.add('stepped');
  eveningStep(0);
}

// ── EVENING ───────────────────────────────────────────────────
let dayRating=3;
const CALL_PROMPTS=[
  'Tell them one genuine thing you\'re grateful for today.',
  'Share one thing you struggled with and how you handled it.',
  'Tell them one thing you\'re proud of from today.',
  'Ask how they\'re really doing \u2014 and actually listen.',
  'Share the line or verse that hit you today.',
  'Tell them one thing they do that makes this easier.',
  'Be honest about where you\'re at. No performance.',
];
const SHARED_PRAYERS=[
  'Lord, thank You for the people who love me. Keep me present with them — not half-here behind a screen. Amen.',
  'God, make me someone my people can count on: patient, honest, and actually there. Amen.',
  'Lord, when I\'m tired or distracted, remind me who I\'m really doing this for. Amen.',
  'Father, let the ones I love feel me show up today — not perfect, just present. Amen.',
];
// Adapts to the person's path (the reflect tab shows one when they've named someone they're showing up for —
// a partner, a parent, a friend, anyone). About being PRESENT for the people you love, not a romantic title.
const SHARED_PRAYERS_BY_FAITH={
  islam:[
    'O Allah, thank You for the people who love me. Keep me present with them, not lost in my phone.',
    'Ya Allah, make me someone my people can count on — patient, honest, and truly there.',
    'O Allah, when I’m tired or distracted, remind me who I’m doing this for.',
    'Ya Allah, let the ones I love feel me show up today — not perfect, just present.'
  ],
  hinduism:[
    'I give thanks for the people who love me; let me be present with them, not lost elsewhere.',
    'Let me be someone my people can count on — patient, honest, and truly there.',
    'When I am tired or distracted, let me remember who I am doing this for.',
    'Let the ones I love feel me show up today — not perfect, just present.'
  ],
  buddhism:[
    'May I be fully present with the people I love, not lost in distraction.',
    'May I be someone my people can count on — patient, honest, and kind.',
    'When I am tired or pulled away, may I remember who I am here for.',
    'May the ones I love feel me show up today — not perfect, just present.'
  ],
  secular:[
    'The people I love matter more than the screen. Let me be present with them today.',
    'Let me be someone my people can count on — patient, honest, and actually there.',
    'When I’m tired or distracted, remind me who I’m doing this for.',
    'Let the ones I love feel me show up today — not perfect, just present.'
  ]
};
function sharedPrayers(){ return SHARED_PRAYERS_BY_FAITH[faithTradition()] || SHARED_PRAYERS; }
function setDayRate(btn,rating){dayRating=rating;document.querySelectorAll('.dr-btn').forEach(b=>b.classList.remove('on'));btn.classList.add('on');}

// ─── EVENING HABIT TICKING ────────────────────────────────────
function renderEveningHabitTickList(){
  loadH();
  // Re-assert auto-tick from real activity (morning done, workouts, etc.) so the evening list
  // reflects everything completed today — not a stale grid. This is why "morning ritual done"
  // wasn't showing ticked even though the morning was finished.
  if(typeof autoTickHabits === 'function') autoTickHabits();
  loadH();
  const ti = tIdx();
  const list = document.getElementById('evening-habit-tick-list');
  if(!list) return;
  if(!habits.length){
    // "Add some in Settings" was a dead end — there is no habit UI in Settings, and this is the
    // same lie that was fixed on Home's habit card while this copy sat here untouched. Give the
    // person the actual door instead of the name of a room that does not hold it.
    // A card, not a stray paragraph and a second filled button on a step whose filled button is Continue.
    list.innerHTML = '<div class="card"><div class="card-body">No habits yet \u2014 pick one small thing you want to be true of you most days.</div>' +
      '<button class="btn" onclick="openAddHabit()">Add your first habit</button></div>';
    return;
  }
  list.innerHTML = '';
  // ONE LIST. Each habit was its own bordered box with a 6px gap under it, its "done" a green-filled
  // box around a 22px square holding a text check mark, and its anchor an 11px line.
  const group = document.createElement('div');
  group.className = 'ios-list';
  list.appendChild(group);
  habits.forEach((h, hi) => {
    // Don't show the "evening check-in" habit in the evening check-in itself — you're doing it
    // right now, so it's auto-ticked on save; listing it here is redundant/confusing.
    if(/evening check.?in|evening checkin|night check.?in/i.test(h.n)) return;
    const done = h.d[ti] === 1;
    // A CHECKBOX A KEYBOARD CAN REACH. This was a <div> with an onclick — the only manual way to tick
    // a habit in the whole app, and it was unfocusable, unannounced, and its state lived in the colour
    // of a nested empty div. "Tick today's habits" had nothing tickable for anyone not using a mouse
    // or a touchscreen, and nothing at all for a screen reader.
    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('role', 'checkbox');
    row.setAttribute('aria-checked', done ? 'true' : 'false');
    row.setAttribute('aria-label', h.n);
    row.className = 'ios-row';
    row.onclick = () => toggleEveningHabit(hi);
    row.innerHTML = '<span class="tick">'+svgIcon('check', 14)+'</span>'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">'+_escFew(h.n)+'</span>'+
      (habitAnchor(h)?'<span class="ios-row-sub" style="display:block">after '+_escFew(habitAnchor(h))+'</span>':'')+'</span>';
    group.appendChild(row);
  });
}

// The one hand toggle, for this list and for today's circle on Home.
function toggleEveningHabit(hi){
  loadH();
  const ti = tIdx();
  habits[hi].d[ti] = habits[hi].d[ti] === 1 ? 0 : 1;
  habits[hi].t = Date.now();                  // by hand; autoTickHabits never sets it
  if(habits[hi].d[ti]) delete habits[hi].off; else habits[hi].off = dayKeyOf();
  saveH();
  // Ticking one here IS the person making the list theirs — the same signal adding one gives. The
  // first-run checklist used to infer that from "any d[] slot is 1", which autoTickHabits satisfies on
  // its own, so the step arrived pre-ticked on a brand-new install. Set the flag from a real act.
  try{ ls('totry_habits_touched', true); }catch(_){}
  const held = document.activeElement && document.activeElement.classList.contains('hab-tick');
  renderEveningHabitTickList();
  renderHomeHabits();
  if(held) try{ document.querySelectorAll('#home-habit-list .hab-tick')[hi].focus(); }catch(_){}   // keeps VoiceOver's place
  haptic('light');
}

// ── IGNATIAN EXAMEN — 5-step nightly examination ─────────────
// Step 1: Gratitude — what am I thankful for today?
// Step 2: Petition — ask God for clarity to see the day truly
// Step 3: Review — walk through the day, hour by hour
// Step 4: Repent — where did I fall short? Where did I act in love?
// Step 5: Renewal — what is one resolution for tomorrow?
// ── THE EVENING REVIEW, PER TRADITION ────────────────────────────────────────────────────────────
// Same nightly practice, five steps, named and worded in the person's own tradition. Nothing is
// flattened: each is called what it actually is, and the theistic step becomes an honest self-
// accounting where there is no deity to petition.
// The card was labelled twice — "THE LAST STEP — YOUR EXAMEN" in capitals above it (a sentence, with a
// dash in it) and this eyebrow in 12px tint capitals inside it. The eyebrow is the section's one label now.
const _EXAMEN_FACE = {
  christianity:{ noun:'Examen', eyebrow:'Ignatian Examen · 5 steps',
    title:'Walk through your day with God.', blurb:'A 600-year-old practice. Five questions, if you have five more minutes.', cta:'Begin the Examen' },
  islam:{ noun:'Muhāsaba', eyebrow:'Muhāsaba · 5 steps',
    title:'Take account of your day before Allah.', blurb:'Muhāsaba — the nightly self-accounting the scholars urged. Five questions, if you have five more minutes.', cta:'Begin the muhāsaba' },
  hinduism:{ noun:'Reflection', eyebrow:'Evening reflection · 5 steps',
    title:'Look back over your day with honesty.', blurb:'Svādhyāya — the practice of self-study. Five questions, if you have five more minutes.', cta:'Begin the reflection' },
  buddhism:{ noun:'Reflection', eyebrow:'Evening reflection · 5 steps',
    title:'Look back over your day with clear eyes.', blurb:'The nightly reflection the Buddha taught Rāhula — look at what you did, kindly and without flinching. Five questions, if you have five more minutes.', cta:'Begin the reflection' },
  secular:{ noun:'Review', eyebrow:'Evening review · 5 steps',
    title:'Go back over the day, honestly.', blurb:'Seneca did this nightly: what did I do, where did I fall short, what will I do better. Five questions, if you have five more minutes.', cta:'Begin the review' }
};
// The noun the door used, for everything inside — see the note on _EXAMEN_FACE.
// The stored field is called 'repent' forever; only its LABEL belongs to a tradition.
function _examenLabelRepent(){
  try{
    const t = (typeof faithTradition==='function') ? faithTradition() : 'secular';
    return (t === 'christianity' || t === 'islam' || t === 'hinduism') ? 'Repent' : 'Where you fell short';
  }catch(_){ return 'Repent'; }
}
function _examenNoun(){
  try{
    const t = (typeof faithTradition==='function') ? faithTradition() : 'secular';
    const f = _EXAMEN_FACE[t] || _EXAMEN_FACE.christianity;
    return f.noun || 'Review';
  }catch(_){ return 'Review'; }
}
// The same word when it is counted or listed. "Reviews" beside "Weekly reviews", or "reflections" beside
// the reflections a person has kept, does not say which, so those two carry the evening they belong to.
function _examenCountNoun(){
  const n = _examenNoun().toLowerCase();
  return (n === 'reflection' || n === 'review') ? 'evening ' + n : n;
}
// How a list of what they have kept ends: ", examens and prayers", in their own path's words. The Buddhist
// path calls both of them reflections, so there they are named once.
function _examenPrayerListEnd(){
  const p = _prayerNoun() + 's';
  return _examenNoun().toLowerCase() + 's' === p ? ' and ' + p : ', ' + _examenCountNoun() + 's and ' + p;
}
// The label for a count of them: "Examens", "Muhāsabas", "Evening reviews".
function _examenCountLabel(){
  const n = _examenCountNoun();
  return n.charAt(0).toUpperCase() + n.slice(1) + 's';
}
// The label and the value for what was kept: "Prayers added" and "4 (1 answered)", "Reflections added" and "4 (1 settled)".
function _prayersAddedRow(added, done){
  const w = _keptWords();
  return [w.noun.charAt(0).toUpperCase() + w.noun.slice(1) + 's added', added + (done > 0 ? ' (' + done + ' ' + w.done.toLowerCase() + ')' : '')];
}
// The button label lives in static markup, so it is swapped here with every other faith-facing string
// rather than left as the one Christian noun on an otherwise translated screen.
function _syncExamenNounLabels(){
  try{
    const el = document.getElementById('examen-noun-plural');
    if(el) el.textContent = _examenNoun().toLowerCase() + 's';
    // …and the confirmation 33px below it, which is static markup this only ever toggled the DISPLAY
    // of, never the text. Renaming the button and leaving this made it worse, not better: a Muslim
    // read "View past muhāsabas (1)" directly above "✓ Examen complete for today."
    const dn = document.getElementById('examen-done-noun');
    if(dn) dn.textContent = _examenNoun();
    const sn = document.getElementById('examen-noun-search');
    if(sn) sn.textContent = _examenPrayerListEnd();
  }catch(_){ }
}
function applyFaithExamen(){
  _syncExamenNounLabels();
  const t = (typeof faithTradition==='function') ? faithTradition() : 'secular';
  const f = _EXAMEN_FACE[t] || _EXAMEN_FACE.christianity;
  const card = document.getElementById('examen-card');
  const lbl  = document.getElementById('examen-label');
  // Always visible now — every tradition gets the closing ritual.
  // The section label carries what the card's own eyebrow used to ("Muhāsaba · 5 steps"), and the card
  // is found by ROLE rather than by child position, so a change to its markup cannot write a blurb
  // into the title.
  if(lbl){ lbl.style.display=''; lbl.textContent = f.eyebrow; }
  if(card){
    card.style.display='';
    const ttl = card.querySelector('.card-title'); if(ttl) ttl.textContent = f.title;
    const blb = card.querySelector('.card-body'); if(blb) blb.textContent = f.blurb;
    // .examen-begin, not button.primary: the evening's one filled button is "Complete evening
    // check-in" beneath this card, so Begin is the card's own grey button.
    const btn = card.querySelector('button.examen-begin'); if(btn) btn.textContent = f.cta;
  }
  const doneBtn = document.querySelector('#evening-done-examen .examen-begin'); if(doneBtn) doneBtn.textContent = f.cta;
}
// Swap the divine language in a step for the person's tradition. For non-theistic paths the
// "petition" becomes a request of oneself rather than of a deity — honest, not bolted on.
function examenStepFor(step){
  // The terminator: showExamenStep ends on a falsy step. Object.assign({}, undefined) is {}, which is
  // truthy — so without this the examen could never be COMPLETED by any non-Christian tradition, the
  // default included. Pass the falsy value straight through, exactly as the christianity branch does.
  if(!step) return step;
  const t = (typeof faithTradition==='function') ? faithTradition() : 'secular';
  if(t === 'christianity') return step;
  const divine = (typeof curFaith==='function' && curFaith().divine) ? curFaith().divine : 'God';
  const theistic = (t === 'islam' || t === 'hinduism');
  const s = Object.assign({}, step);
  // The swap reached sub/body/placeholder and never the TITLE, and its word list stopped at "God" — so
  // a secular person walked a step headed "Repent" that told them to "Confess the first. Receive the
  // second." and offered "I will not check my phone before prayer." as the example resolution. The card
  // above it had already renamed itself to "Evening review"; the steps inside it had not.
  const swap = function(txt){
    if(!txt) return txt;
    return theistic
      ? txt.replace(/\bGod\b/g, divine).replace(/\bYou saw it\b/g, divine + ' saw it').replace(/\bYour\b/g, 'Your')
      : txt.replace(/\bGod, give me\b/g, 'Let me find').replace(/\bGod\b/g, 'life').replace(/\bYou saw it\b/g, 'it truly was')
           .replace(/\bConfess\b/g, 'Name').replace(/\bconfess\b/g, 'name')
           .replace(/\bbefore prayer\b/g, 'before I sit down')
           .replace(/\bRepent\b/g, 'Look honestly');
  };
  s.title = swap(s.title); s.sub = swap(s.sub); s.body = swap(s.body); s.placeholder = swap(s.placeholder);
  if(!theistic && step.field === 'petition'){
    s.title = 'Honesty';
    s.sub = 'Ask yourself for the clarity to see today truly.';
    s.body = 'A moment of plain honesty: "Let me see today as it actually was. Not the version that flatters me. Not the version that condemns me. The truth."';
    s.placeholder = '(Optional) What do you need to see clearly right now?';
  }
  return s;
}

const EXAMEN_STEPS = [
  {
    n: 1,
    title: 'Gratitude',
    sub: 'What gifts did God give you today?',
    body: 'Big or small. A meal. A laugh. A breath of fresh air. A moment you didn\u2019t fall when you could have. Take a minute. Notice them.',
    field: 'gratitude',
    placeholder: 'List three things you are grateful for from today...',
    minHeight: 100
  },
  {
    n: 2,
    title: 'Petition',
    sub: 'Ask for the grace to see today truly.',
    body: 'A short prayer: “God, give me the eyes to see today as You saw it. Not what I want to see. Not the version that makes me feel good. The truth.”',
    field: 'petition',
    placeholder: '(Optional) Write your own prayer asking for clarity...',
    minHeight: 80
  },
  {
    n: 3,
    title: 'Review',
    sub: 'Walk through your day.',
    body: 'From the moment you woke up to right now. Don’t edit yet. Just remember. The conversations. The choices. The thoughts you returned to. Where did you feel close to God? Where did you feel far?',
    field: 'review',
    placeholder: 'Walk through what actually happened today...',
    minHeight: 140
  },
  {
    n: 4,
    title: 'Repent',
    sub: 'Where did you fall short? Where did you act in love?',
    body: 'Be specific. Not “I was a bad person” — but “I snapped at her when she asked about dinner.” And on the other side: “I called my mum even though I didn’t feel like it.” Confess the first. Receive the second.',
    field: 'repent',
    placeholder: 'Be specific. Both the falls and the wins...',
    minHeight: 120
  },
  {
    n: 5,
    title: 'Renewal',
    sub: 'One resolution for tomorrow.',
    body: 'Not ten. One. Specific. Doable. “I will not check my phone before prayer.” “I will text her first.” “I will go to bed by 10:30.” This is the seed. Plant it now.',
    field: 'renewal',
    placeholder: 'One specific thing I will do tomorrow...',
    minHeight: 80
  }
];

let _examenAnswers = {};

function startExamen(){
  _examenAnswers = {};
  showExamenStep(0);
}

function showExamenStep(idx){
  const step = examenStepFor(EXAMEN_STEPS[idx]);
  if(!step){ saveExamen(); return; }
  
  closeOpenSheets();
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  
  const isLast = idx === EXAMEN_STEPS.length - 1;
  // The same grammar as the evening it opens from: a progress bar of five, the step as a small label
  // (it was 11px tint capitals), the step's name as the sheet title, its question as the subheadline
  // (it was an italic serif), the guidance as a supporting sentence in the secondary grey (it was the
  // tertiary grey), and Back / Continue as one row. The step copy is the app's own, never a person's.
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<div class="sheet-steps">' +
      EXAMEN_STEPS.map((_, i) => '<span' + (i <= idx ? ' class="on"' : '') + '></span>').join('') +
    '</div>' +
    '<div class="eyebrow">Step ' + step.n + ' of 5</div>' +
    '<h3>' + step.title + '</h3>' +
    '<p class="modal-sub examen-q">' + step.sub + '</p>' +
    '<p class="card-body">' + step.body + '</p>' +
    '<textarea id="examen-input" class="examen-field" placeholder="' + step.placeholder + '" style="min-height:' + step.minHeight + 'px">' + _escFew(_examenAnswers[step.field] || '') + '</textarea>' +
    '<div class="btn-row">' +
      (idx > 0 ? '<button class="btn quiet" onclick="examenBack(' + idx + ')">Back</button>' : '') +
      '<button class="btn primary" onclick="examenNext(' + idx + ')">' + (isLast ? ('Complete ' + _examenNoun()) : 'Continue') + '</button>' +
    '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)" style="margin-top:8px">Exit (progress lost)</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('examen-input')?.focus(), 100);
}

function examenBack(idx){
  const step = examenStepFor(EXAMEN_STEPS[idx]);
  _examenAnswers[step.field] = document.getElementById('examen-input')?.value || '';
  showExamenStep(idx - 1);
}

function examenNext(idx){
  const step = examenStepFor(EXAMEN_STEPS[idx]);
  _examenAnswers[step.field] = document.getElementById('examen-input')?.value || '';
  showExamenStep(idx + 1);
}

function saveExamen(){
  // SAFETY GATE — the examen's fourth step asks where they fell short and tells them to be specific,
  // at the end of a day, in the one place the app actively pushes them to. It was the only free-text
  // soul surface with no gate: a disclosure here was met with a celebration haptic and "Rest in peace
  // tonight". Flag it on the record too, so safeJournal-style readers never hand it to a model.
  // EACH ANSWER ON ITS OWN, NEVER THE FIVE JOINED. Joining puts ordinary words where the sentence ended, and
  // the clause-bounded patterns need that end: "i cant go on" beside four ordinary answers read as nothing.
  const _exAnswers = Object.values(_examenAnswers || {}).filter(function(v){ return typeof v === 'string'; });
  const _exCrisis = (typeof crisisInAny === 'function') ? crisisInAny(_exAnswers) : null;
  const log = ls('totry_examens') || [];
  log.unshift({
    flagged: !!_exCrisis,
    date: dayKeyOf(),
    ts: new Date().toISOString(),
    day: getDayCount(),
    ..._examenAnswers
  });
  if(typeof logEvent==='function') logEvent('examen_done');
  ls('totry_examens', log.slice(0, 1200)); // the examen is a reflection too — keep years of it
  // Saved first — their words are never lost — then meet them, instead of celebrating.
  if(typeof journalMeetCrisis === 'function' && journalMeetCrisis(_exCrisis)) return;
  if(typeof updateExamenCount === 'function') updateExamenCount();
  closeOpenSheets();
  if(typeof _examenSavedUnderneath === 'function') _examenSavedUnderneath();
  
  // Show closing prayer
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  // A sheet's one-line confirmation, centred: the noun as a label, the closing words in the app's own
  // face (they were an italic serif at 22 over a 12px attribution in the faintest grey), then the prayer.
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<div style="text-align:center;padding:8px 0 0">' +
      '<div class="eyebrow">'+_examenNoun()+' complete</div>' +
      '<div class="examen-quote">“'+_examenClose().q+'”</div>' +
      '<div class="examen-attr">'+_escFew(_examenClose().r)+'</div>' +
    '</div>' +
    '<div class="prayer-box" style="margin-bottom:14px"><div class="prayer-text">'+_escFew(((typeof _EVE_PRAYERS!=='undefined' && _EVE_PRAYERS[(typeof faithTradition==='function'?faithTradition():'secular')]) || _EVE_PRAYERS.secular).text)+'</div></div>' +
    '<button class="btn primary" onclick="closeModal(this)">Sleep well</button>' +
  '</div>';
  document.body.appendChild(m);
  haptic('celebrate');
  // The FIRST thing said after the practice, and it was the one Christian noun in an otherwise
  // translated flow — _examenClose() below it is already tradition-aware.
  showToast(_examenNoun() + ' logged', _examenClose().toast);
}

// ── EXAMEN HISTORY VIEWER ──────────────────────────────────────
function showExamenHistory(){
  const log = ls('totry_examens') || [];
  closeOpenSheets();
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  
  if(!log.length){
    m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
      '<h3 style="margin-bottom:8px">Past ' + _examenNoun().toLowerCase() + 's</h3>' +
      // The rename reached the two <h3>s and nothing else, so a secular person read "Past reviews"
      // directly above "No examens logged yet", and a Muslim "Past muhāsabas" above "3 examens walked".
      '<p class="empty-note">No ' + _examenNoun().toLowerCase() + 's logged yet. Begin one tonight — it builds the practice.</p>' +
      '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
    '</div>';
    document.body.appendChild(m);
    return;
  }
  
  // One list, as Journal draws past entries: the date as the row's title, the first thing written as
  // its subtitle. Each was a separate box with its date in 12px tint capitals and a "›" character.
  // iosRow escapes the preview, which is the person's own text.
  const itemsHtml = log.slice(0, 60).map((e, i) => {
    // Build a 1-line preview from any filled answer
    const previewSrc = e.gratitude || e.review || e.repent || e.renewal || e.petition || '';
    const preview = previewSrc.slice(0, 80) + (previewSrc.length > 80 ? '…' : '');
    return iosRow({ title: (e.date || (e.ts ? new Date(e.ts).toLocaleDateString('en-AU') : 'Earlier')) + ' · Day ' + (e.day || '?'),
                    sub: preview || 'No notes — just walked the steps', onclick: 'showExamenDetail(' + i + ')', cls: 'examen-past' });
  }).join('');

  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>Past ' + _examenNoun().toLowerCase() + 's</h3>' +
    '<p class="modal-sub">' + log.length + ' ' + _examenNoun().toLowerCase() + (log.length === 1 ? '' : 's') + ' walked</p>' +
    '<div class="ios-list" style="max-height:60vh;overflow-y:auto;margin-bottom:14px">' + itemsHtml + '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

function showExamenDetail(idx){
  const log = ls('totry_examens') || [];
  const e = log[idx];
  if(!e) return;
  closeOpenSheets();
  
  const labels = {
    gratitude: 'Gratitude',
    petition: 'Petition',
    review: 'Review',
    repent: _examenLabelRepent(),
    renewal: 'Renewal'
  };
  
  let body = '';
  Object.keys(labels).forEach(k => {
    const val = (e[k] || '').trim();
    if(val){
      body += '<div class="examen-entry">' +
        '<div class="eyebrow">' + labels[k] + '</div>' +
        // .selectable: their own words, which they may want to copy — the inline pre-wrap this had was
        // also what made it selectable (see the user-select exemption in the shell).
        '<div class="selectable">' + val.replace(/</g, '&lt;') + '</div>' +
      '</div>';
    }
  });
  // "with God" to someone who told the app they do not believe in one.
  if(!body) body = '<p class="empty-note">No written notes — just walked the steps'
    + ((typeof faithTradition==='function' && faithTradition()==='christianity') ? ' with God' : '') + '.</p>';
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>' + _examenNoun() + '</h3>' +
    '<p class="modal-sub">' + (e.date || (e.ts ? new Date(e.ts).toLocaleDateString('en-AU') : 'Earlier')) + ' · Day ' + (e.day || '?') + '</p>' +
    '<div class="card" style="max-height:60vh;overflow-y:auto">' + body + '</div>' +
    '<button class="btn" onclick="showExamenHistory()">Back to list</button>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

function updateExamenCount(){
  const el = document.getElementById('examen-count');
  if(el) el.textContent = (ls('totry_examens') || []).length;
}

// ── ACTIVITY HEATMAP ────────────────────────────────────────
// Last 12 weeks grid. Each cell = a day. Lit by activity level.
// Activity = journal entry + workout + evening reflection + examen + prayer + win
function computeDayActivity(){
  // Returns Map: 'DD/MM/YYYY' (au) → activity score
  const map = {};
  const addDate = (ts) => {
    if(!ts) return;
    const d = new Date(ts);
    if(isNaN(d.getTime())) return;
    const key = dayKeyOf(d);
    map[key] = (map[key] || 0) + 1;
  };
  (ls('totry_journal') || []).forEach(j => addDate(j.ts));
  (ls('totry_evenings') || []).forEach(e => addDate(e.ts));
  (ls('totry_mornings') || []).forEach(m => addDate(m.ts || m.createdAt));
  (ls('totry_workouts') || []).forEach(w => addDate(w.ts));
  (ls('totry_examens') || []).forEach(e => addDate(e.ts));
  (ls('totry_wins') || []).forEach(w => addDate(w.ts));
  (ls('totry_fight_log') || []).forEach(f => addDate(f.ts));
  (ls('totry_prayers') || []).forEach(p => addDate(p.createdAt));
  // THREE GOOD THINGS COUNTS AS SHOWING UP. It is stored per day, synced and backed up, and until
  // now nothing anywhere read it back — so a day someone wrote three good things on scored zero
  // here, and tapping that cell said "A quiet day · Nothing logged this day". The keys are already
  // DD/MM/YYYY, so they go straight in rather than through addDate.
  try{
    const _tgt = ls('totry_tgt') || {};
    Object.keys(_tgt).forEach(function(k){
      const e = _tgt[k];
      if(e && (e.a || e.b || e.c)) map[k] = (map[k] || 0) + 1;
    });
  }catch(_){ }
  // AND THE SOUL. This grid read nine stores and not one of them was a faith practice — no breath,
  // no blessing, no rosary, no reading-plan day. So a person who sat and breathed for ten minutes,
  // prayed a decade and finished a plan day opened the heatmap and read "A quiet day · Nothing
  // logged this day." That is the app's own hook — a whole life in one place — failing in the realm
  // it says everything else grows from, and it is worse than silence: the Soul tab proudly renders
  // a ledger of OTHER apps' stillness ("N min of stillness this week · across all your apps") while
  // contributing nothing of its own to the one screen that shows a life.
  // Each store is read defensively and keyed through the same addDate, so a malformed row costs its
  // own entry and not the grid — this file already records a tab dying from one bad row.
  try{ (ls('totry_breath_log') || []).forEach(function(b){ if(b) addDate(b.ts); }); }catch(_){ }
  try{ (ls('totry_blessings') || []).forEach(function(b){ if(b) addDate(b.ts); }); }catch(_){ }
  // The rosary stores only the CURRENT day's position rather than a log, so it can credit one day:
  // its own. `date` is already a day key, so it goes straight in rather than through addDate.
  try{
    const _ros = ls('totry_rosary_progress');
    if(_ros && _ros.date && (_ros.i > 0)) map[_ros.date] = (map[_ros.date] || 0) + 1;
  }catch(_){ }
  // Reading plans keep the last advance per plan, not a per-day history, so each plan credits the
  // day it was last moved forward. One mark per plan is honest; inventing the days between is not.
  try{
    const _pl = ls('totry_read_plans') || {};
    Object.keys(_pl).forEach(function(k){ const e = _pl[k]; if(e && e.ts) addDate(e.ts); });
  }catch(_){ }
  return map;
}

function renderActivityHeatmap(){
  const container = document.getElementById('activity-heatmap');
  if(!container) return;
  
  const activity = computeDayActivity();
  const weeks = 12;   // a clean three months, and it divides the width into cells you can actually hit
  
  // Find start: 12 weeks ago, aligned to Monday
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  const dow = start.getDay() === 0 ? 7 : start.getDay(); // make Sun=7
  start.setDate(start.getDate() - (dow - 1)); // back to Monday of this week
  start.setDate(start.getDate() - (weeks - 1) * 7); // back N weeks
  
  // Build SVG
  // gap 2, not 3: at the 24px cell floor, 16 + 12x(24+3) = 340px against a 329px card, so the last week
  // sat behind a horizontal scroll. 16 + 12x26 = 328 fits the card on a 393pt phone.
  const gap = 2;
  const labelWidth = 16;
  const avail = container.clientWidth || 340;
  const cellSize = Math.max(24, Math.min(34, Math.floor((avail - labelWidth) / weeks) - gap));
  const monthLabelHeight = 16;
  const svgWidth = labelWidth + weeks * (cellSize + gap);
  const svgHeight = monthLabelHeight + 7 * (cellSize + gap) + 4;
  
  let svg = '<svg aria-hidden="true" viewBox="0 0 ' + svgWidth + ' ' + svgHeight + '" style="width:' + svgWidth + 'px;display:block">';
  
  // Day labels (M W F)
  ['M', 'W', 'F'].forEach((lbl, i) => {
    const dayIdx = [0, 2, 4][i]; // Mon=0, Wed=2, Fri=4
    const y = monthLabelHeight + dayIdx * (cellSize + gap) + cellSize - 3;
    // Face, size and ink come from the stylesheet (#activity-heatmap svg text). The attributes named
    // DM Mono, a face this app no longer ships, so the chart's letters fell back to a browser default.
    svg += '<text x="0" y="' + y + '">' + lbl + '</text>';
  });
  
  // Month labels (along top, show start of each month)
  let lastMonth = -1, lastLabelX = -99;
  for(let w = 0; w < weeks; w++){
    const cellDate = new Date(start);
    cellDate.setDate(cellDate.getDate() + w * 7);
    const month = cellDate.getMonth();
    if(month !== lastMonth){
      const monthName = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][month];
      const lx = labelWidth + w * (cellSize + gap);
      // A month that starts one column after the window does would print on top of the one before it
      // ("JunJul"); give each label the room of its own word.
      if(lx - lastLabelX >= 34){ svg += '<text x="' + lx + '" y="' + (monthLabelHeight - 3) + '">' + monthName + '</text>'; lastLabelX = lx; }
      lastMonth = month;
    }
  }
  
  // Cells
  for(let w = 0; w < weeks; w++){
    for(let d = 0; d < 7; d++){
      const cellDate = new Date(start);
      cellDate.setDate(cellDate.getDate() + w * 7 + d);
      
      const x = labelWidth + w * (cellSize + gap);
      const y = monthLabelHeight + d * (cellSize + gap);
      
      // Don't render cells in the future — the week simply stops at today.
      if(cellDate > today) continue;
      
      const key = dayKeyOf(cellDate);
      const score = activity[key] || 0;
      
      // Color buckets — green-gold scale
      let color;
      // An empty day is the grey fill, not white at 4% — which was invisible on a white card in light
      // appearance, so a person saw three months as a blank box with one blue square in it.
      if(score === 0) color = 'var(--fill)';
      else if(score === 1) color = 'var(--go-bd)';
      else if(score === 2) color = 'var(--go-bd)';
      else if(score === 3) color = 'var(--go)';
      else color = 'var(--go)';
      
      const tooltip = cellDate.toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'}) + ' · ' + (score === 0 ? 'no activity' : score + ' log' + (score===1?'':'s'));
      svg += '<rect x="' + x + '" y="' + y + '" width="' + cellSize + '" height="' + cellSize + '" rx="5" fill="' + color + '" style="cursor:pointer" onclick="showDayActivityDetail(\'' + key + '\')"><title>' + tooltip + '</title></rect>';
    }
  }
  
  svg += '</svg>';
  container.innerHTML = svg;
  
  // Legend
  const totalDays = Object.keys(activity).filter(k => {
    const [d,m,y] = k.split('/').map(n=>parseInt(n));
    const dt = new Date(y,m-1,d);
    return dt >= start && dt <= today;
  }).length;
  const totalCells = Math.min(weeks * 7, Math.ceil((today - start) / 86400000) + 1);
  const showupRate = totalCells > 0 ? Math.round((totalDays / totalCells) * 100) : 0;
  
  const legend = document.getElementById('activity-heatmap-legend');
  if(legend){
    // A footnote under the chart (.heatmap-legend), in sentence case: it was 11px caps in the faintest grey.
    // COUNT WHAT WAS DONE, NOT WHAT WAS MISSED. This read "12 of 78 days \u00b7 15% show-up", which is a
    // scoreboard of absence: the denominator is fixed at twelve weeks, so the percentage is low by
    // construction for months and a person three weeks in was told "1% show-up" about a record they
    // had only just started. The app does not do that anywhere else — the Fight counts urges WON and
    // says "came back 6 times", never the losses. The grid already shows the gaps; the words do not
    // have to score them. totalCells and showupRate stay computed: the grid uses the span, and a
    // future surface may want the rate honestly framed.
    legend.innerHTML = '<span>' + (typeof plural === 'function' ? plural(totalDays, 'day') : totalDays + ' days') + ' you showed up</span>' +
      '<span class="heatmap-scale">Less ' +
        ['var(--fill)','var(--go-bd)','var(--go)']
          .map(c => '<i style="background:' + c + '"></i>').join('') +
        ' More</span>';
  }
}

function showDayActivityDetail(dateKey){
  // dateKey is 'DD/MM/YYYY' au format
  // Collect every entry with this date
  const items = [];
  const matchDate = (ts) => ts && dayKeyOf(ts) === dateKey;
  
  (ls('totry_journal') || []).forEach(j => { if(matchDate(j.ts)) items.push({kind: 'Journal', text: j.text?.slice(0, 80), mood: j.mood}); });
  (ls('totry_evenings') || []).forEach(e => { if(matchDate(e.ts)) items.push({kind: 'Evening reflection', text: e.win || e.release || e.see || ''}); });
  (ls('totry_mornings') || []).forEach(m => { if(matchDate(m.ts || m.createdAt)) items.push({kind: 'Morning ritual', text: m.intention || m.gratitude || ''}); });
  // Unified: lifts AND cardio both count toward the week's training picture.
  (typeof getUnifiedTraining === 'function' ? getUnifiedTraining() : (ls('totry_workouts')||[])).forEach(t => {
    if(!matchDate(t.ts)) return;
    if(t.kind === 'cardio'){
      const d = t.distance ? (dFmt(t.distance) + ' ') : '';
      items.push({kind:'Cardio', text: (t.title||'Activity') + ' · ' + d + (t.durationMin? t.durationMin+'min':'')});
    } else {
      items.push({kind:'Workout', text: (t.title||'Workout') + ' · ' + (t.exercises||0) + ' exercises'});
    }
  });
  (ls('totry_examens') || []).forEach(e => { if(matchDate(e.ts)) items.push({kind: (typeof _examenNoun==='function' ? _examenNoun() : 'Review'), text: '5-step walked'}); });
  (ls('totry_wins') || []).forEach(w => { if(matchDate(w.ts)) items.push({kind: 'Win', text: w.text?.slice(0, 80)}); });
  (ls('totry_fight_log') || []).forEach(f => { if(matchDate(f.ts)) items.push({kind: f.won ? 'Fight won' : 'Fight lost', text: f.vice + (f.trigger ? ' · ' + f.trigger : '')}); });
  const _kept = (w => w.charAt(0).toUpperCase() + w.slice(1))(typeof _prayerNoun==='function' ? _prayerNoun() : 'prayer');
  (ls('totry_prayers') || []).forEach(p => { if(matchDate(p.createdAt)) items.push({kind: _kept + ' added', text: p.text?.slice(0, 80)}); });
  // ...and it is readable back. getTGT() has always taken a date parameter that nothing passed.
  try{
    const _t = (typeof getTGT === 'function') ? getTGT(dateKey) : null;
    if(_t && (_t.a || _t.b || _t.c))
      items.push({ kind: 'Three good things', text: [_t.a, _t.b, _t.c].filter(Boolean).join(' \u00b7 ') });
  }catch(_){ }
  // Nutrition logged that day
  const nutLog = (ls('totry_nutlog') || {})[dateKey];
  if(nutLog && nutLog.length){
    const cals = nutLog.reduce((s,e)=>s+(e.cal||0),0);
    const _n = nutLog.length + ' item' + (nutLog.length===1?'':'s');
    // Tapping a day in the heatmap is a back door to the same number gentle mode exists to hide.
    items.push({kind: 'Nutrition', text: (typeof nutGentle==='function' && nutGentle())
      ? (_n + ' logged') : (_n + ' \u00b7 ' + Math.round(cals) + ' cal')});
  }
  // Body / weight check-ins
  (ls('totry_body') || []).forEach(b => { if(matchDate(b.ts)) items.push({kind: 'Body check-in', text: (b.weight ? ((typeof wFmt==='function') ? wFmt(b.weight) : (b.weight + 'kg')) : '') + (b.win ? ' · ' + b.win.slice(0,50) : '')}); });
  // Measurements
  (ls('totry_measurements') || []).forEach(ms => { if(matchDate(ms.ts)) items.push({kind: 'Measurements', text: 'Snapshot logged'}); });
  // Daily trackers (sleep/steps/water)
  const trackers = (ls('totry_trackers') || {})[dateKey];
  if(trackers && (trackers.sleep || trackers.steps || trackers.water)){
    const parts = [];
    if(trackers.sleep) parts.push(trackers.sleep + 'h sleep');
    if(trackers.steps) parts.push((trackers.steps).toLocaleString() + ' steps');
    if(trackers.water) parts.push(trackers.water + ' water');
    items.push({kind: 'Trackers', text: parts.join(' · ')});
  }
  
  closeOpenSheets();
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  
  if(!items.length){
    m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
      '<div class="eyebrow">' + dateKey + '</div>' +
      '<h3 style="margin-bottom:8px">A quiet day</h3>' +
      '<p class="empty-note">Nothing logged this day. That\'s okay — rest is part of the rhythm.</p>' +
      '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
    '</div>';
    document.body.appendChild(m);
    return;
  }
  
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:4px">' + dateKey + '</div>' +
    '<h3 style="margin-bottom:12px">' + items.length + ' thing' + (items.length===1?'':'s') + ' logged</h3>' +
    '<div style="max-height:55vh;overflow-y:auto;padding-right:4px;margin-bottom:14px">' +
      items.map(it => '<div style="background:var(--bg3);border-radius:var(--rs);padding:10px;margin-bottom:6px">' +
        '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:4px">' + it.kind + '</div>' +
        (it.text ? '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.5">' + (it.mood ? it.mood + ' ' : '') + it.text.replace(/</g, '&lt;') + '</div>' : '') +
      '</div>').join('') +
    '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

// ── THREE GOOD THINGS ────────────────────────────────────────────────────────────────────────
// The validated PPI core (Seligman), with one deliberate change the evidence supports: the strongest
// form of gratitude is RELATIONAL. A private list moves the needle a little; telling a real person
// moves it more — and we chronically under-estimate how much it lands. So the third slot points at a
// person, and offers to carry it. No streak, no daily obligation, no scoring — three lines on the
// days you feel like it, and nothing at all on the days you don't.
function _tgtKey(){ return nightKey(); }   // a step of the evening, so the same night
function getTGT(d){
  try{
    const all=ls('totry_tgt')||{}; const e=all[d||_tgtKey()]||null;
    if(!e || typeof crisisInAny!=='function') return e;
    // GATING THE WRITE DOES NOT REACH WHAT WAS ALREADY WRITTEN. Anything typed here by a version
    // predating the gate above is still in the store, still rendered by the heatmap's day detail,
    // and still what `_tgtTellThem` composes into a message for a named person. Scrubbed at the
    // READER, the same fix as the stored meal prefs and the feedback outbox. Per FIELD, so the two
    // ordinary good things survive alongside.
    const out=Object.assign({}, e); let moved=false;
    ['a','b','c'].forEach(function(k){
      if(out[k] && crisisInAny([out[k]])){ out[k]=''; moved=true; }
    });
    return moved ? out : e;
  }catch(_){ return null; }
}
function saveTGT(patch){
  try{
    const all=ls('totry_tgt')||{}; const k=_tgtKey();
    all[k]=Object.assign({ts:new Date().toISOString()}, all[k]||{}, patch);
    // keep it light — a season of entries, not a lifetime archive
    // EVICT THE OLDEST DAY, NOT THE ALPHABETICALLY FIRST. A plain .sort() on 'DD/MM/YYYY' is
    // LEXICOGRAPHIC — '01/12/2025' sorts before '02/01/2026' — so the eviction threw away a day from
    // this month to keep one from last year. _pruneNutLog() already sorts through _auKeyMs for
    // exactly this reason; the canonical key made the two spellings agree but not the ordering.
    const keys=Object.keys(all);
    if(keys.length>120){ keys.sort(function(a,b){ return _auKeyMs(a)-_auKeyMs(b); }); delete all[keys[0]]; }
    ls('totry_tgt', all);
  }catch(_){}
}
function _tgtSaveField(which, val){
  const v=String(val||'').trim().slice(0,160);
  // GATED, 12 Oct 2026 — THE TWELFTH UNGATED DOOR, AND THE SIXTH DISTINCT WAY ONE HAS HIDDEN.
  // These three fields are addressed by NEITHER id nor selector on the path: the typed value
  // reaches code only as an ARGUMENT, `onblur="_tgtSaveField('a',this.value)"`. So the id census,
  // the class census and the `<textarea>` census were all structurally blind to it, and so was the
  // sink census, because the sink is a plain `ls()` three functions away in another store.
  // IT IS THE WORST OF THE TWELVE, on three separate routes:
  //  1. OFF THE DEVICE, UNATTENDED. `totry_tgt` is in SYNC_KEYS, and `enableSyncMonitoring`
  //     overrides `localStorage.setItem`, so the blur that ends the sentence upserts it into
  //     Supabase `user_data` in the same tick. It is in the plaintext backup export too.
  //  2. THE APP COMPOSES IT INTO A MESSAGE AND TELLS THEM TO SEND IT. `_tgtTellThem` reads `t.c`
  //     and builds "<name> — just so you know: <their sentence>. Thought you should hear it.",
  //     pre-fills it, and `_tgtCopyAndDone` puts it on the clipboard under "Now go send it."
  //     I looked at `_tgtCopyAndDone` EARLIER TODAY and recorded it as deliberately not a door,
  //     reasoning that somebody writing a message to a real person is already doing the thing this
  //     app exists for. That was wrong: the message is not theirs, it is COMPOSED BY THE APP from
  //     this field, so a disclosure becomes a cheerful gratitude note addressed to their mother.
  //  3. SILENCE AT THE MOMENT. The placeholder is "Something that went right…" under copy reading
  //     "so the day isn't only remembered by what went wrong" — it invites a true thing at the end
  //     of a bad day, and answered with nothing.
  // Gating per FIELD is what keeps their work: a and b are saved by their own blur and are
  // untouched, so only the field carrying the sentence is refused.
  const _tc = (typeof crisisInAny==='function') ? crisisInAny([v]) : null;
  if(_tc){
    if(typeof journalMeetCrisis==='function') journalMeetCrisis(_tc, null, { saved: false });
    return;
  }
  const cur=getTGT()||{};
  if(cur[which]===v) return;
  const patch={}; patch[which]=v; saveTGT(patch);
  // Do NOT re-render on every keystroke-or-blur. renderTGT() rebuilds the whole block via innerHTML,
  // which replaces all three inputs — so tabbing from the first field to the second destroyed the
  // field you were moving to and dropped focus. Writing three short lines meant tapping six times.
  // The only structural change is the "Tell them" button appearing once the person field has text,
  // so re-render only when that condition actually flips.
  try{
    const wasTellable = !!(cur.c && String(cur.c).trim());
    const nowTellable = !!((which==='c' ? v : cur.c) && String(which==='c' ? v : cur.c).trim());
    if(wasTellable !== nowTellable) renderTGT();
  }catch(_){}
}
function renderTGT(){
  const el=document.getElementById('tgt-body'); if(!el) return;
  const t=getTGT()||{};
  const few=(typeof getYourFew==='function')?getYourFew().filter(function(p){return p&&!yourFewMuted(p);}):[];
  const person=(t.person||'').trim();
  // Each field is a row of a grouped list — the three were separate grey-bordered boxes with a 15px
  // paragraph in the faintest grey above them and an 11px tint capital label between the second and
  // third. The paragraph is the list's footnote; the label is the header of the one row it names.
  const field=function(id,ph,val){
    return '<label class="ios-row"><input type="text" id="'+id+'" class="list-field" maxlength="160" placeholder="'+ph+'" value="'+_escFew(val||'')+'" '+
      /* onblur alone — onchange also fires on blur for a text input, so both meant a double save. */
      'onblur="_tgtSaveField(\''+id.replace('tgt-','')+'\',this.value)"></label>';
  };
  const told = !!t.told;
  el.innerHTML =
    '<div class="ios-list">'+
      field('tgt-a','Something that went right…', t.a)+
      field('tgt-b','Something else…', t.b)+
    '</div>'+
    '<div class="ios-footnote">Not a gratitude exercise to perform — three true things, however small.</div>'+
    '<div class="ios-header tgt-header">And one that was a person</div>'+
    '<div class="ios-list">'+
      field('tgt-c','Someone who made today better…', t.c)+
    '</div>'+
    // The people you carry, as the capsules every other pick-one in the app uses.
    (few.length
      ? '<div class="tgt-people">'+
          few.slice(0,5).map(function(p){ const on=(person===p.name);
            return '<button class="qb'+(on?' on':'')+'" onclick="_tgtPickPerson(\''+_jsAttr(p.name)+'\')">'+_escFew(p.name)+'</button>'; }).join('')+
        '</div>'
      : '')+
    ((t.c && t.c.trim())
      ? (told
          ? '<div class="vice-pledge">'+svgIcon('check', 17)+'<span>You told them. That’s the part that actually lands.</span></div>'
          : '<button class="btn" onclick="_tgtTellThem()">Tell them</button>'+
            '<div class="ios-footnote">Saying it out loud is worth more than writing it down.</div>')
      : '');
}
function _tgtPickPerson(name){ saveTGT({person:String(name||'').slice(0,40)}); try{ renderTGT(); }catch(_){} }
// Hands them the words and gets out of the way. Counts as a real reach-out, because it is one.
function _tgtTellThem(){
  const t=getTGT()||{};
  const who=(t.person||'').trim();
  const what=(t.c||'').trim();
  if(!what) return;
  const msg = who
    ? (who+' — just so you know: '+what.charAt(0).toLowerCase()+what.slice(1)+'. Thought you should hear it.')
    : ('Just so you know: '+what.charAt(0).toLowerCase()+what.slice(1)+'. Thought you should hear it.');
  closeOpenSheets();
  const m=document.createElement('div'); m.className='modal-bg open'; m.style.alignItems='center';
  // The sheet title role, left like every sheet — it was a centred 22px display headline at weight
  // 700, a fake bold, over a paragraph in the tertiary grey.
  m.innerHTML='<div class="modal"><div class="modal-handle"></div>'+
    '<h3>Send it as it is.</h3>'+
    '<p class="modal-sub">Edit it if you want — but plain and unpolished lands better than clever. Copy it, then send it in whatever you normally use.</p>'+
    '<textarea id="tgt-msg" style="min-height:92px;line-height:1.45;margin-bottom:12px">'+_escFew(msg)+'</textarea>'+
    '<button class="btn primary" style="margin-bottom:8px" onclick="_tgtCopyAndDone()">Copy &amp; mark as told</button>'+
    '<button class="btn quiet" onclick="closeModal(this)">Not yet</button>'+
  '</div>';
  document.body.appendChild(m);
  setTimeout(function(){ const a=document.getElementById('tgt-msg'); if(a) a.focus(); },60);
}
function _tgtCopyAndDone(){
  const a=document.getElementById('tgt-msg');
  const txt=a?a.value:'';
  try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt); }catch(_){}
  saveTGT({told:true});
  const who=((getTGT()||{}).person||'').trim();
  if(who && typeof logReachOut==='function'){ try{ logReachOut(who); }catch(_){} }
  closeOpenSheets();
  try{ if(typeof haptic==='function') haptic('celebrate'); }catch(_){}
  try{ showToast('Copied','Now go send it. That one message is worth more than the whole list.'); }catch(_){}
  try{ renderTGT(); }catch(_){}
}

// An app left open until the next evening still has last night's words in the form. The form remembers
// which saved entry it is showing, and on a new night it lets go of exactly those values. Anything typed
// and never saved stays.
function _eveningFields(e){
  const r=e.rings||{}, t=e.tasks||[];
  return {'evening-win':e.win,'evening-release':e.release,'evening-see':e.see,'evening-steps':e.steps,'evening-move':r.move,
    'evening-exercise':r.exercise,'evening-stand':r.stand,'evening-total-burn':r.total,'eve-task1':t[0],'eve-task2':t[1],'eve-task3':t[2]};
}
function _eveningHolds(e){ window.__eveningHeld={night:nightKey(), fields:_eveningFields(e)}; }
function _eveningLetGo(){
  const held=window.__eveningHeld;
  if(!held || held.night===nightKey()) return;
  Object.keys(held.fields).forEach(function(id){ const n=document.getElementById(id), v=held.fields[id];
    if(n && v!=null && n.value.trim()===String(v)) n.value=''; });
  dayRating=3;
  document.querySelectorAll('.dr-btn').forEach(function(b){ b.classList.remove('on'); });
  const done=document.getElementById('evening-done'); if(done) done.style.display='none';
  window.__eveningHeld=null;
}
function completeEvening(){
  const win=document.getElementById('evening-win')?.value.trim()||'';
  const release=document.getElementById('evening-release')?.value.trim()||'';
  // The heaviest question ("if the people you love watched today, what would they see?"). It used
  // to be saved to an orphan store nothing ever read. Now it lives on the evening record — synced,
  // shown back in the journal, and given to the brother's context so the answer actually serves him.
  const see=document.getElementById('evening-see')?.value.trim()||'';
  // Same gate as the journal. "If the people you love watched today, what would they see?" is the
  // heaviest question the app asks, and it was ungated — the answer went straight into the coach's
  // context (see honestCtx in buildCtx) and was narrated back to a model afterwards.
  let _evCrisis = null;
  // EACH FIELD, NEVER THE JOIN — see crisisInAny. The evening ritual's three boxes, same shape.
  try{ if(typeof crisisInAny === 'function') _evCrisis = crisisInAny([win, release, see]); }catch(_){ }
  const t1=document.getElementById('eve-task1')?.value.trim()||'';
  const t2=document.getElementById('eve-task2')?.value.trim()||'';
  const t3=document.getElementById('eve-task3')?.value.trim()||'';
  const tasks=[t1,t2,t3].filter(Boolean);
  if(tasks.length)ls('totry_tomorrow_tasks',{tasks,date:dayKeyOf(),ts:new Date().toISOString()});
  // Steps entered at night (from the user's watch) — store where the rest of the app reads them.
  const stepsVal=parseInt(document.getElementById('evening-steps')?.value||'0');
  // The day this evening belongs to, not the day it is saved: closed at half past midnight, last night's steps
  // and burn went onto a morning that had not happened yet.
  if(stepsVal>0){ if(nightKey()===dayKeyOf()) ls('totry_today_steps', stepsVal); try{ const _tr=ls('totry_trackers')||{}; const _dk=nightKey(); if(!_tr[_dk])_tr[_dk]={water:0,sleep:0,steps:0}; _tr[_dk].steps=stepsVal; ls('totry_trackers',_tr); }catch(_){} }
  // Apple Watch rings, entered at a glance. Move = active calories → feed the burn ledger so it
  // affects the nutrition net (idempotent via its own per-day key, like Strava/strength).
  const moveCal=parseInt(document.getElementById('evening-move')?.value||'0')||0;
  const exMin=parseInt(document.getElementById('evening-exercise')?.value||'0')||0;
  const standHrs=parseInt(document.getElementById('evening-stand')?.value||'0')||0;
  const totalBurn=parseInt(document.getElementById('evening-total-burn')?.value||'0')||0;
  const rings = (moveCal||exMin||standHrs||totalBurn) ? {move:moveCal||null, exercise:exMin||null, stand:standHrs||null, total:totalBurn||null} : null;
  try{
    if(moveCal>0){
      // Watch "Move" is whole-day active energy that ALREADY includes any logged/synced workout.
      // Write it only to the watch sub-ledger; reconcileBurns() makes it SUPERSEDE the per-session
      // estimates for the day (max), instead of stacking on top (which double-counted the workout).
      const prevWatch = ls('totry_watch_burns_byday')||{};
      prevWatch[nightKey()] = moveCal;
      ls('totry_watch_burns_byday', prevWatch);
      reconcileBurns();
    }
  }catch(_){ }
  const goalsHit=window.__goalsHit||null;
  const log=ls('totry_evenings')||[];
  const _night=nightKey();
  const entry={date:new Date().toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'}),day:getDayCount(),rating:dayRating,win,release,see,flagged:!!_evCrisis,tasks,steps:stepsVal||null,rings,goalsHit,ts:new Date().toISOString()};
  // The same night is edited in place. It keeps its own stamp, or a touch-up at half past midnight would
  // move Thursday's evening onto Friday, and another device would keep both copies.
  const _exIdx=log.findIndex(e=>e && e.ts && nightKey(e.ts)===_night);
  if(_exIdx>=0) log[_exIdx]=Object.assign(entry,{ts:log[_exIdx].ts,date:log[_exIdx].date,day:log[_exIdx].day}); else log.unshift(entry);
  _eveningHolds(entry);
  if(typeof logEvent==='function') logEvent('evening_done');
  ls('totry_evenings',log.slice(0,1200)); // keep years of reflections, not ~3 months — his honest evenings shouldn't silently vanish
  // Evening check-in is now done → re-run auto-tick so the evening habit (hidden from the tick
  // list because you're doing it right now) lands ticked, plus anything else logged today.
  if(typeof autoTickHabits === 'function') autoTickHabits();
  if(typeof renderHomeHabits === 'function') renderHomeHabits();

  // THE CRISIS RESPONSE FIRES FIRST, AND UNCONDITIONALLY.
  // It used to live inside an examen-not-done branch that ended in `return;` — so whether a
  // person disclosing something serious got the crisis card depended on whether they had already ticked
  // an unrelated evening ritual. Examen done: no card at all, a success haptic, and a "Want to share
  // today?" prompt two seconds later. That is the app celebrating on top of a disclosure.
  // Nothing about someone's state should be conditional on their streak bookkeeping.
  if(_evCrisis){
    try{
      document.querySelectorAll('.modal-bg:not([id])').forEach(function(m){ m.remove(); });
      const _m = document.createElement('div');
      _m.className = 'modal-bg open';
      _m.style.alignItems = 'center';
      _m.innerHTML = '<div class="modal" style="max-width:92vw"><div class="modal-handle"></div>' +
        '<div id="evening-crisis-slot"></div>' +
        '<button class="btn quiet" onclick="closeModal(this)">Close</button></div>';
      document.body.appendChild(_m);
      if(typeof showCrisisResponse === 'function') showCrisisResponse('evening-crisis-slot', _evCrisis);
    }catch(_){ }
    if(typeof haptic==='function') haptic('warning');
    if(typeof showToast==='function') showToast('Reflection saved','I read what you wrote. Please look at this.');
    return;                       // no examen nudge, no completion, no share prompt on top of this
  }

  // Saved is done. The examen is an extra inside the ending, never a condition of it, and nothing pops up after.
  showEveningDone();
  haptic('success');
}
function initEveningTab(){
  // The Ignatian Examen is Catholic; other paths keep the universal journal + wins + rating.
  // THE EVENING REVIEW IS UNIVERSAL — it was being HIDDEN for 4 of 5 traditions with nothing in its
  // place, which quietly removed the closing ritual of the day from most users. Every tradition has
  // this same nightly move; only the name and the words change. Ignatian examen ↔ Islamic muhasaba
  // ↔ Hindu/Buddhist evening reflection ↔ Seneca's Stoic review. Same 5 steps, attributed honestly.
  try{ applyFaithExamen(); }catch(_){}
  try{ if(typeof applyFaithReflect==='function') applyFaithReflect(); }catch(_){}
  const h=new Date().getHours();const el=document.getElementById('evening-eyebrow');
  if(el)el.textContent=(userName?userName+', ':'')+'the day winds down';
  // Close the arc: if a morning intention was set today, reflect it back here.
  try{
    const _t=dayKeyOf();
    const _m=ritualLog('totry_mornings').find(x=>x.ts&&dayKeyOf(x.ts)===_t);
    const _recall=document.getElementById('evening-intention-recall');
    const _txt=document.getElementById('evening-intention-text');
    // Never one the crisis check marked: the words are kept, but not read back to them in quotation marks tonight.
    if(_m&&!_m.flagged&&_m.intention&&_m.intention.trim()&&_recall&&_txt){ _txt.textContent='\u201c'+_m.intention.trim()+'\u201d'; _recall.style.display='block'; }
    else if(_recall){ _recall.style.display='none'; }
  }catch(_){}
  // The winning man sees his evidence: reflect the day he ACTUALLY lived, from the whole-life data,
  // so looking back is grounded in what he really did \u2014 not a blank recall. Grace over shame.
  try{
    const _au=dayKeyOf();
    const _isToday=(ts)=> ts && dayKeyOf(ts)===_au;
    const ev=[];
    // One icon language: the evidence chips draw svgIcon(), gold so they read as icons on the
    // neutral chip, not as dim text.
    const _evIc=(n)=>svgIcon(n,15);
    if(ritualLog('totry_mornings').some(m=>_isToday(m.ts))) ev.push(_evIc('sunrise')+'Set your intention');
    if((ls('totry_workouts')||[]).some(w=>_isToday(w.ts))) ev.push(_evIc('dumbbell')+'Trained');
    const _meals=((ls('totry_nutlog')||{})[_au]||[]).length; if(_meals) ev.push(_evIc('utensils')+'Logged '+_meals+' meal'+(_meals>1?'s':''));
    const _wins=(ls('totry_feeling_wins')||[]).filter(w=>_isToday(w.ts)).length; if(_wins) ev.push(_evIc('shield')+'Outlasted '+_wins+' urge'+(_wins>1?'s':''));
    if((ls('totry_prayers')||[]).some(p=>_isToday(p.createdAt || p.ts))) { const _pn=_prayerNoun(); ev.push(_evIc('flame')+(_pn==='reflection'?'Kept a reflection':'Prayed')); }
    const _tr=(ls('totry_trackers')||{})[_au]||{}; if(_tr.steps>=1000) ev.push(_evIc('shoe')+Number(_tr.steps).toLocaleString()+' steps');
    const _box=document.getElementById('evening-day-evidence');
    const _list=document.getElementById('evening-day-evidence-list');
    if(_box&&_list){
      if(ev.length){ _list.innerHTML=ev.map(e=>'<span class="evidence-chip">'+e+'</span>').join(''); _box.style.display='block'; }
      else { _box.style.display='none'; }
    }
  }catch(_){}
  // Editable all night: if tonight's evening reflection is already saved, prefill the fields so
  // the user can adjust it as the day finishes (e.g. steps added later) rather than starting blank
  // or creating a duplicate. completeEvening() updates tonight's entry in place.
  try{
    _eveningLetGo();
    const tonight=nightKey();
    const todays=ritualLog('totry_evenings').find(e=>e && e.ts && nightKey(e.ts)===tonight);
    if(todays){
      const setv=(id,v)=>{const n=document.getElementById(id); if(n&&v!=null&&n.value==='') n.value=v;};
      // THE IDS WERE WRONG, AND THAT ERASED PEOPLE'S EVENINGS. completeEvening() reads #evening-win,
      // #evening-release, #evening-see and #eve-task1..3 — but this prefill wrote to #review-proud
      // (which is the WEEKLY review textarea, a different surface entirely) and to #review-release and
      // #tomorrow-1..3, none of which exist in the document at all. So "editable right up until
      // midnight" reopened blank, and completing again overwrote the saved entry with those blanks:
      // the win, the thing released and the hardest answer of the day, gone, silently.
      setv('evening-win', todays.win);
      setv('evening-release', todays.release);
      setv('evening-see', todays.see);
      // AND THE RATING, which is a page-load global. `let dayRating=3` is assigned only by
      // setDayRate() and read only by completeEvening(), so a reload put it back to the hardcoded 3.
      // Every other field on this form was restored here — the block's own comment is about exactly
      // this failure — but the rating was not, so completing the evening a second time wrote 3 over
      // whatever the person had actually chosen, silently, along with the on-screen buttons showing
      // nothing selected. Restore the value AND the pressed state, so the form says what is stored.
      if(todays.rating != null){
        dayRating = todays.rating;
        try{
          document.querySelectorAll('.dr-btn').forEach(function(b, i){
            b.classList.toggle('on', (i + 1) === todays.rating);
          });
        }catch(_){ }
      }
      setv('evening-steps', todays.steps);
      if(todays.rings){ setv('evening-move', todays.rings.move); setv('evening-exercise', todays.rings.exercise); setv('evening-stand', todays.rings.stand); setv('evening-total-burn', todays.rings.total); }
      if(todays.tasks){ setv('eve-task1', todays.tasks[0]); setv('eve-task2', todays.tasks[1]); setv('eve-task3', todays.tasks[2]); }
      _eveningHolds(todays);
    }
  }catch(_){ }
  const ps=document.getElementById('partner-section');
  // Respect an EXPLICIT off (Settings → Someone you love). Having people in your few must never
  // silently override a choice the person deliberately made.
  const _pref = ls('totry_partner');
  const _fewOn = (_pref === false) ? false : (_pref || (typeof reachPeople==='function' && reachPeople().length>0));
  if(_fewOn && ps){
    ps.style.display='block';const day=getDayCount();
    if(typeof renderReachOutCard==='function'){ renderReachOutCard(); }
    else { const cp=document.getElementById('call-prompt'); if(cp) cp.textContent=CALL_PROMPTS[day%CALL_PROMPTS.length]; }
    const sp=document.getElementById('shared-prayer');if(sp){const _sps=sharedPrayers();sp.textContent=_sps[day%_sps.length];}
  }
  try{ renderOnThisDay(); }catch(_){}
  try{ renderTGT(); }catch(_){}
  if(typeof updateExamenCount === 'function') updateExamenCount();
  try{ renderTGT(); }catch(_){}
  if(typeof updateExamenCount === 'function') updateExamenCount();
  // Reflect today's examen state — if done, show the green confirmation in the card.
  const examenToday=(ls('totry_examens')||[]).some(e=>e && e.ts && nightKey(e.ts)===nightKey());
  const edt=document.getElementById('examen-done-today');
  // '' rather than 'block': the confirmation is a flex row (a check beside its line), and an inline
  // display:block would stack the icon above the words.
  if(edt) edt.style.display = examenToday ? '' : 'none';
}

// ── YOUR FEW — the people you carry, and the noticing reach-out ───────────────
// Real relatedness is the single biggest lever the research found for lasting change: a presence that
// NOTICES whether you showed up — for the people you love. "Your few" holds the names (any title);
// the card names ONE real person, carries the appreciation-gap reframe (we chronically UNDER-estimate
// how welcome a lapsed check-in is — the gap is largest exactly when it's been a while), adapts to sex
// (shoulder-to-shoulder activity framing for men), and lets you log the reach-out as the win it is.
function _escFew(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function getYourFew(){ try{ const a=ls('totry_your_few'); return Array.isArray(a)?a:[]; }catch(_){ return []; } }
// THE WHY TAB'S PEOPLE NEVER REACHED ANYTHING THAT NUDGES. "The people I'm doing this for" on the Why
// tab writes totry_relationships and promises "The app gently nudges you to reach out when too long
// passes" — and its only reader was its own list. Every nudge read Your Few alone, so somebody who had
// named Mum there got no evening card, no presence nudge, and on the lonely Feeling Door path was told
// to "Add the people I carry". And the two logs never met: "Connected" on the Why row did not count on
// the card, and "I reached out" on the card left the Why row red and saying "Never".
// So the lists are joined when they are READ, deduped by name, and nothing is written back — no sync or
// merge rule moves. Neither list reaches getLifeState() or the brief: these are other people's names.
function _personKey(n){ return String(n==null?'':n).trim().toLowerCase().slice(0,40); }
function _relPeople(){ try{ const r=ls('totry_relationships'); return Array.isArray(r)?r:[]; }catch(_){ return []; } }
// Your Few FIRST, so its note and its mute win: someone held quietly must never come back through the
// other list. A null-prototype map, because a plain {} already "has" a name like "constructor".
// A NAME ON THE WHY TAB IS NOT YET SOMEBODY TO CALL. "The people I'm doing this for" can name a father
// who has died or a child not born yet, and that list has no quiet setting — so a never-contacted name
// there scored as the biggest gap of all, beat everybody in Your Few, and a bereaved person mid-urge
// was told on the Release to "go message Dad". A Why-only person joins once "Connected" has been
// tapped on their row at least once, which is the person telling us they are somebody reachable.
// Checked BEFORE the name is marked seen, so a second row for the same person can still qualify.
function _whyReachable(r){
  if(!r || !r.lastContact) return false;
  return isFinite(new Date(r.lastContact).getTime());
}
function reachPeople(){
  const out=[], seen=Object.create(null);
  getYourFew().forEach(function(p){ const k=p?_personKey(p.name):''; if(!k||seen[k]) return; seen[k]=1; out.push(p); });
  _relPeople().forEach(function(r){ const k=r?_personKey(r.name):''; if(!k||seen[k]) return; if(!_whyReachable(r)) return; seen[k]=1;
    out.push({ name:String(r.name).trim().slice(0,40), note:'', fromWhy:true }); });
  return out;
}
function saveYourFew(a){
  try{
    ls('totry_your_few', (a||[]).slice(0,12));
    // Turn the evening reach-out on for a FIRST-time user — but NEVER override an explicit choice.
    // If they've deliberately switched it off in Settings, adding a person must not silently re-arm it.
    const pref = ls('totry_partner');
    if((a||[]).length && (pref===null || pref===undefined)) ls('totry_partner', true);
  }catch(_){}
}
// Some people in your few can't be reached — someone who died, someone you're estranged from, someone
// it isn't safe to contact. They still belong here: they can be the WHY you're doing this. So a person
// can be carried without ever being nudged about. Nothing in this app should cheerfully tell a grieving
// person to text someone who is gone.
function yourFewMuted(p){ return !!(p && p.mute); }
function toggleFewMute(idx){
  const few=getYourFew(); if(!few[idx]) return;
  few[idx].mute = !few[idx].mute;
  saveYourFew(few);
  const m=document.getElementById('yourfew-modal'); if(m) m.remove();
  openYourFew();
  try{ showToast(few[idx].mute?'Held quietly':'Reminders on', few[idx].mute?'They stay part of your why — I just won’t nudge you to reach out.':'I’ll gently remind you again.'); }catch(_){}
}
function muteCurrentReachOut(){
  const s=(typeof reachOutSuggestion==='function')?reachOutSuggestion():null; if(!s||!s.person) return;
  const k=_personKey(s.person.name);
  const few=getYourFew(); const i=few.findIndex(function(p){ return p&&_personKey(p.name)===k; });
  if(i>=0){ few[i].mute=true; saveYourFew(few); }
  else {
    // Somebody from the Why tab. That list has no quiet setting, so they are held here, where the bell
    // can undo it — without this the toast said "Held quietly" and the same name came straight back.
    if(few.length>=12){ try{ showToast('Your few is full','Make room in Your few and I’ll hold them quietly there.'); }catch(_){} return; }
    few.push({ name:String(s.person.name).trim().slice(0,40), note:'', mute:true }); saveYourFew(few);
  }
  try{ showToast('Held quietly','They stay part of your why — I won’t nudge you about them.'); }catch(_){}
  try{ renderReachOutCard(); }catch(_){}
}
function _reachOutLog(){ try{ const a=ls('totry_reachouts'); return Array.isArray(a)?a:[]; }catch(_){ return []; } }
// "I reached out" on the card and "Connected" on the Why row are the same act, so either one counts,
// on both surfaces, and the later of the two wins. Matched by name the way reachPeople() dedupes.
function daysSinceReachOut(name){
  const k=_personKey(name); if(!k) return null;
  const ts=[];
  _reachOutLog().forEach(function(r){ if(r && r.ts && _personKey(r.name)===k) ts.push(new Date(r.ts).getTime()); });
  _relPeople().forEach(function(r){ if(r && r.lastContact && _personKey(r.name)===k) ts.push(new Date(r.lastContact).getTime()); });
  const ok=ts.filter(function(t){ return isFinite(t); });
  if(!ok.length) return null;
  const last=Math.max.apply(null, ok);
  return Math.floor((Date.now()-last)/86400000);
}
function logReachOut(name){
  try{ const rs=_reachOutLog(); rs.unshift({name:name, ts:new Date().toISOString()}); ls('totry_reachouts', rs.slice(0,300)); }catch(_){}
  try{ if(typeof haptic==='function') haptic('celebrate'); }catch(_){}
  try{ showToast('That mattered', 'Showing up for the people you love is the whole point — well done.'); }catch(_){}
  try{ renderReachOutCard(); }catch(_){}
}
function logReachOutCurrent(){ const s=reachOutSuggestion(); if(s&&s.person) logReachOut(s.person.name); }
function pickReachOutPerson(){
  const all=reachPeople().filter(function(p){ return p && !yourFewMuted(p); });
  if(!all.length) return null;
  // YOUR FEW ALWAYS COMES FIRST. That is the list somebody built to be reminded about; the Why tab's
  // people are asked about only when nobody in Your Few is left to suggest.
  const own=all.filter(function(p){ return !p.fromWhy; });
  const few=own.length ? own : all;
  // Longest since you reached out wins; never-contacted ranks first (the biggest gap). Ties break by
  // the person added LONGEST ago rather than always naming whoever happens to sit first in the list.
  let best=null, bestScore=-1;
  few.forEach(function(p){
    const d=daysSinceReachOut(p.name);
    const score=(d==null)?1e9:d;
    if(score>bestScore){ bestScore=score; best=p; }
  });
  return best;
}
// Two ways in: shoulder-to-shoulder (do something together) and face-to-face (say something).
// Research finds men more often reconnect through a shared ACTIVITY — but that's a tendency, not a
// rule, and how someone loves people isn't decided by a field we collected for calorie maths. So
// everyone gets both kinds, rotating; sex only nudges which one comes up first.
const _REACH_ACTIVITY=[
  'see if {name} is free this week — a walk, a coffee, a session. Doing something side by side beats a big talk.',
  'ask {name} to do the thing you both used to do. No agenda, just time.',
  'send {name} something that made you think of them — a clip, a track, a memory.',
];
function reachOutSuggestion(){
  const p=pickReachOutPerson(); if(!p) return null;
  const d=daysSinceReachOut(p.name);
  const day=(typeof getDayCount==='function')?getDayCount():0;
  // Alternate between doing-something-together and saying-something. Everyone gets both; a man just
  // starts on the activity side, and anyone can be met either way on any given day.
  const leansActivity = (typeof userSex==='function' && userSex()==='male') ? (day%2===0) : (day%3===0);
  const prompt = leansActivity ? _REACH_ACTIVITY[day%_REACH_ACTIVITY.length] : CALL_PROMPTS[day%CALL_PROMPTS.length];
  // the appreciation-gap reframe — only when it's been a while (or never), where the gap is largest
  const stale=(d==null || d>=5);
  const reframe = stale ? 'You’ll probably feel it’s awkward, or that they don’t need to hear from you. They will — far more than you expect, and more <em>because</em> it’s been a while. Reaching out is almost never regretted.' : '';
  return { person:p, days:d, prompt:prompt, reframe:reframe };
}
// {name} IS A TOKEN AND EVERY CONSUMER MUST FILL IT. renderReachOutCard did; _reachOneNow did not —
// it wrote _escFew(s.prompt) straight into the markup, and _escFew escapes only &<>"' so the braces
// survived. So the sheet somebody reaches from the LONELY path mid-urge printed a literal
// "send {name} something that made you think of them" — on HALF of all days for a male user
// (leansActivity = day%2===0) and a third of days for everyone else. The one surface whose whole job
// is to hand somebody the sentence to send a real person was showing them the template instead.
//
// DECLARED AT TOP LEVEL ON PURPOSE. The first version of this fix sat inside renderReachOutCard's
// body — a src/app module may begin mid-function, so an insert is nested unless its brace depth is
// checked — which made it function-scoped, and _reachOneNow then threw ReferenceError instead of
// leaking: worse than the defect. Only driving it found that.
function reachFillName(prompt, nameHtml){
  return _escFew(String(prompt == null ? '' : prompt)).replace(/\{name\}/g, nameHtml);
}
function renderReachOutCard(){
  const cp=document.getElementById('call-prompt'); if(!cp) return;
  const few=reachPeople();
  // The card's own roles: its sentence at body size, the reframe as the supporting line (it was italic
  // in the faintest grey), the days as a footnote (it was 12px), and two rows of two buttons instead of
  // four hand-sized ones wrapping wherever they happened to.
  if(!few.length){
    cp.innerHTML='<div class="card-body">Who are you doing this for? Add the people you carry — and the app will help you stay close to them.</div>'+
      '<div class="btn-row"><button class="btn" onclick="openYourFew()">Add someone</button></div>';
    return;
  }
  const s=reachOutSuggestion(); if(!s){ cp.textContent=''; return; }
  const nm=_escFew(s.person.name);
  let line;
  if(s.prompt.indexOf('{name}')>=0){ line=reachFillName(s.prompt,'<b>'+nm+'</b>'); }
  else { line='<b>'+nm+'</b> — '+reachFillName(s.prompt, nm); }
  const dtxt = (s.days==null)?'':(s.days===0?'you reached out today':(s.days===1?'1 day since you last reached out':s.days+' days since you last reached out'));
  // The remembered detail comes FIRST — it's the difference between "reach out" and knowing someone.
  const noteLine = (s.person.note && s.person.note.trim())
    ? '<div class="reach-note">You wanted to remember: '+_escFew(s.person.note.trim())+'</div>'
    : '';
  cp.innerHTML =
    noteLine+
    '<div class="card-text">'+line+'</div>'+
    (s.reframe?'<div class="card-body">'+s.reframe+'</div>':'')+
    (dtxt?'<div class="card-foot">'+dtxt+'</div>':'')+
    '<div class="btn-row">'+
      '<button class="btn" onclick="logReachOutCurrent()">'+svgIcon('check', 16)+' I reached out</button>'+
      '<button class="btn" onclick="openBlessing()">'+(((typeof faithTradition==='function')&&(faithTradition()==='buddhism'||faithTradition()==='secular'))?'Wish them well':'Pray for them')+'</button>'+
    '</div>'+
    '<div class="btn-row">'+
      '<button class="btn quiet" onclick="openYourFew()">Your few</button>'+
      // For someone who has died, or who it isn't safe or possible to contact — carried, never nudged.
      '<button class="btn quiet" onclick="muteCurrentReachOut()">Not this one</button>'+
    '</div>';
}
function openYourFew(){
  const few=getYourFew();
  // THE LIST WAS ALWAYS EMPTY. This read `few.map(function(p,i)`, an opening brace and a bare `return`, with the row's markup starting
  // on the NEXT line — and a newline after `return` is a complete statement, so every row returned
  // undefined and join('') turned the lot into an empty string. The sheet that exists to hold the
  // people you carry showed their names nowhere: no note could be written, nobody could be held
  // quietly or removed, and the "No one yet" line could not show either, because the array was not
  // empty. Found by looking at the sheet with two people in it. The expression now opens on the
  // return's own line.
  // Each person is a row: their name, the one thing to remember as a field on the row, how long it
  // has been as its subtitle, and the two actions on its trailing edge. The quiet toggle was an emoji
  // bell; it is the app's own bell now, struck through when they are held without reminders.
  const rows = few.length ? few.map(function(p,i){
    const muted = yourFewMuted(p);
    const d = muted ? null : daysSinceReachOut(p.name);
    const status = muted ? 'held quietly · no reminders' : (d==null ? '' : (d===0 ? 'reached out today' : d+'d since you logged one'));
    return '<div class="ios-row few-row">'+
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">'+_escFew(p.name)+'</span>'+
        // The note is the whole point: "she mentioned the surgery — ask how it went". Remembering the
        // specific thing is what turns a generic nudge into actually knowing someone.
        '<input type="text" class="list-field few-note" value="'+_escFew(p.note||'')+'" maxlength="90" placeholder="what to remember — e.g. ask about her surgery" '+
          'onchange="_yfNote('+i+',this.value)" onblur="_yfNote('+i+',this.value)">'+
        (status ? '<span class="ios-row-sub" style="display:block">'+status+'</span>' : '')+
      '</span>'+
      '<button class="few-mute'+(muted?' on':'')+'" title="Carry them without reminders" aria-label="'+(muted?'Turn reminders back on for ':'Carry without reminders: ')+_escFew(p.name)+'" aria-pressed="'+(muted?'true':'false')+'" onclick="toggleFewMute('+i+')">'+svgIcon(muted?'belloff':'bell',20)+'</button>'+
      '<button class="btn row-btn" onclick="_yfRemove('+i+')">Remove</button>'+
    '</div>'; }).join('') : '';
  // The card links here, so the sheet must not say "No one yet" straight after the card named somebody
  // from the Why tab. Those people are named, not listed as rows: their list has no note and no bell.
  const _why = reachPeople().filter(function(p){ return p && p.fromWhy; });
  const whyLine = _why.length
    ? '<div class="ios-row"><span class="ios-row-body"><span class="ios-row-sub" style="display:block">From your Why tab: '+
        _why.map(function(p){ return _escFew(p.name); }).join(', ')+'. I keep them in mind too.</span></span></div>'
    : '';
  const emptyLine = (!rows && !whyLine) ? '<div class="ios-row"><span class="ios-row-body"><span class="ios-row-sub" style="display:block">No one yet. Add the people you carry.</span></span></div>' : '';
  const m=document.createElement('div'); m.className='modal-bg open'; m.id='yourfew-modal';
  m.innerHTML='<div class="modal"><div class="modal-handle"></div>'+
    '<h3>Your few</h3>'+
    '<p class="modal-sub">The people you carry — a partner, a parent, a friend, anyone. Private to you. The app helps you stay close to them; it never nags, never scores. Tap '+svgIcon('bell',15)+' for someone you want to carry <em>without</em> reminders — someone you’ve lost, or who it isn’t right to contact. They stay part of your why.</p>'+
    '<div id="yf-list" class="ios-list">'+rows+whyLine+emptyLine+'</div>'+
    '<div class="ios-list few-add">'+
      '<div class="ios-row"><input type="text" id="yf-name" class="list-field" placeholder="Name" maxlength="40"><button class="btn row-btn" onclick="_yfAdd()">Add</button></div>'+
    '</div>'+
    '<button class="btn quiet" style="margin-top:8px" onclick="closeYourFew()">Done</button>'+
  '</div>';
  m.addEventListener('click', function(e){ if(e.target===m) closeYourFew(); });
  // Every close path must go through closeYourFew, or the card behind it goes stale (still saying
  // "Add someone" after you just added three people). Backdrop, grab-handle and Esc all route here.
  try{ const h=m.querySelector('.modal-handle'); if(h){ h.style.cursor='pointer'; h.addEventListener('click', closeYourFew); } }catch(_){}
  m._yfEsc = function(e){ if(e.key==='Escape') closeYourFew(); };
  document.addEventListener('keydown', m._yfEsc);
  document.body.appendChild(m);
  setTimeout(function(){ const i=document.getElementById('yf-name'); if(i) i.focus(); }, 80);
}
function _yfAdd(){
  const i=document.getElementById('yf-name'); const name=i?i.value.trim():''; if(!name) return;
  const few=getYourFew();
  if(few.length>=12){ try{ showToast('That’s a full few','This is meant to be the handful you carry closest — remove someone first.'); }catch(_){} return; }
  if(few.some(function(p){ return p && p.name.toLowerCase()===name.toLowerCase(); })){ try{ showToast('Already here', name+' is already one of your few.'); }catch(_){} if(i) i.value=''; return; }
  few.push({name:name.slice(0,40), note:''}); saveYourFew(few);
  const m=document.getElementById('yourfew-modal'); if(m) m.remove(); openYourFew();
}
function _yfRemove(idx){ const few=getYourFew(); few.splice(idx,1); saveYourFew(few); const m=document.getElementById('yourfew-modal'); if(m) m.remove(); openYourFew(); }
// Saved quietly in place — no Save button, no modal rebuild, so typing a note never costs you your spot.
function _yfNote(idx, val){
  const few=getYourFew(); if(!few[idx]) return;
  const v=String(val||'').trim().slice(0,90);
  // GATED, 12 Oct 2026. Argument-shaped, so invisible to every census. This is a note about one of
  // the people a person has named as theirs to reach out to, and `renderReachOutCard()` shows it
  // back. Unlike the impulse hold there is no separate choice to keep here — the note IS the data —
  // so nothing is written and they are met.
  const _yfC = (typeof crisisInAny==='function') ? crisisInAny([v]) : null;
  if(_yfC){
    if(typeof journalMeetCrisis==='function') journalMeetCrisis(_yfC, null, { saved: false });
    return;
  }
  if(few[idx].note===v) return;
  few[idx].note=v; saveYourFew(few);
  try{ renderReachOutCard(); }catch(_){}
}
function closeYourFew(){
  const m=document.getElementById('yourfew-modal');
  if(m){ try{ if(m._yfEsc) document.removeEventListener('keydown', m._yfEsc); }catch(_){} m.remove(); }
  try{ renderReachOutCard(); }catch(_){}
  try{ const ps=document.getElementById('partner-section'); const pref=ls('totry_partner'); if(ps && pref!==false && (pref||reachPeople().length)) ps.style.display='block'; }catch(_){}
}

// ── WEEKLY REVIEW ─────────────────────────────────────────────
function initReviewTab(){
  try{ if(typeof applyFaithReflect==='function') applyFaithReflect(); }catch(_){}
  // v.w IS THE LIFETIME WIN COUNT. Printed under a card headed "This week", it told someone with
  // 200 wins over eight months that they had won 200 of them this week. checkMilestones below
  // wants the lifetime figure and keeps it; a weekly card gets the dated count.
  loadV();
  const _weekAgo = Date.now() - 7*86400000;
  // The won rows of the fight log, which is what Fight and Score count. totry_wins is the list of wins a
  // person types by hand, so this said 0 to somebody who had turned away five times.
  const tw = (ls('totry_fight_log')||[]).filter(function(w){
    try{ return w && w.won && w.ts && new Date(w.ts).getTime() >= _weekAgo; }catch(_){ return false; }
  }).length;
  const ws=document.getElementById('week-stats');
  // Stat tiles, label over figure. The third label was "Habits this week" under a header that already
  // says this week, and in a third of a phone's width it wrapped onto two lines of capitals.
  if(ws){ws.innerHTML='';[{num:getDayCount(),lbl:'Day'},{num:tw,lbl:'Urges met'},{num:getStreak(),lbl:'Habits'}].forEach(s=>{const m=document.createElement('div');m.className='ios-stat';m.innerHTML='<div class="ios-stat-label">'+s.lbl+'</div><div class="ios-stat-value">'+s.num+'</div>';ws.appendChild(m);});}
  renderReviewHistory();
}
function saveWeeklyReview(){
  const proud=document.getElementById('review-proud')?.value.trim()||'';
  const focus=document.getElementById('review-focus')?.value.trim()||'';
  // GATED, 30 Sep 2026. Both boxes. The weekly review is stored for 52 weeks and replayed in renderReviewHistory().
  const _cc = (typeof journalCrisisOf==='function') ? (journalCrisisOf(proud) || journalCrisisOf(focus)) : null;
  if(_cc){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_cc, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  const reviews=ls('totry_reviews')||[];
  reviews.unshift({week:'Week of '+new Date().toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}),day:getDayCount(),proud,focus,ts:new Date().toISOString()});
  ls('totry_reviews',reviews.slice(0,52));
  const rp=document.getElementById('review-proud');if(rp)rp.value='';
  const rf=document.getElementById('review-focus');if(rf)rf.value='';
  renderReviewHistory();
  // #tab-review is not the id of this pane — it is #reflect-panel-review — so this lookup returned
  // null and the confirmation it drives never appeared. Saving the weekly review cleared both boxes
  // and said nothing, which reads exactly like losing what you just wrote.
  const btn=document.querySelector('#reflect-panel-review .btn.primary');
  if(btn){btn.textContent='Week logged \u2713';setTimeout(()=>{btn.textContent='Complete this week\'s review';},2000);}
}
function renderReviewHistory(){
  const reviews=ls('totry_reviews')||[];const hist=document.getElementById('review-history');if(!hist)return;
  hist.innerHTML='';if(!reviews.length)return;
  // A list: the week as the row's footnote-sized label was 11px tint; each review is a row whose title
  // is what they were proud of, and whose subtitle holds the week and the focus.
  hist.innerHTML='<div class="lbl">Past reviews</div><div class="ios-list review-list"></div>';
  const group=hist.querySelector('.review-list');
  reviews.slice(0,8).forEach(r=>{const item=document.createElement('div');item.className='ios-row review-item';item.innerHTML='<span class="ios-row-body"><span class="ios-row-title" style="display:block">'+(_escFew(r.proud)||'\u2014')+'</span><span class="ios-row-sub" style="display:block">'+_escFew(r.week)+' \u2014 Day '+_escFew(r.day)+'</span>'+(r.focus?'<span class="ios-row-sub" style="display:block">Focus: '+_escFew(r.focus)+'</span>':'')+'</span>';group.appendChild(item);});
}

// ── MILESTONES + TOAST ────────────────────────────────────────
function checkMilestones(){
  const day=getDayCount();const achieved=ls('totry_ms')||[];
  // WHAT THIS COUNTS IS DAYS SINCE THEY STARTED, NOTHING ELSE. getDayCount() is midnight-to-midnight
  // from the journey start and knows nothing about what the person did, so these lines fired word for
  // word for somebody who logged a slip every day of the month: "Most people never make it here" (a
  // comparison with other people) and "This rewires the brain" (a mechanism for elapsed time, which
  // this app never asserts; its own research note puts habit formation at a median of 66 days with a
  // range of 18 to 254). Each line now says only what is true on that day for anybody who reaches it,
  // and the year closes on the share card's own words, since that is the card the tap opens.
  const dayMsgs={7:'7 days since you started. However the week went, you are still here.',14:'Two weeks in. The hard days count as much as the good ones.',30:'A month since you started. Not a finish line, just a place to look back from.',60:'60 days. Worth a look at what has shifted, and what has not yet.',90:'90 days in, and you are still showing up for it.',180:'Half a year. Long enough to see your own pattern, and to be kind about it.',365:'A full year since you started. Still here. Still trying.'};
  // Fire a day-milestone ONLY on the exact day it's reached (day === milestone). Any milestone
  // already passed is marked seen silently so it never pops late (fixes "30 days" showing on day 32).
  Object.entries(dayMsgs).forEach(([m,msg])=>{
    const mDay=parseInt(m);
    if(day>=mDay && !achieved.includes('d'+m)){
      achieved.push('d'+m); ls('totry_ms',achieved);
      if(day === mDay){ showToast(m+' Days', msg + ' \u00b7 Tap to make a share card.', ()=>{ try{ if(typeof createShareCard==='function'){ if(typeof setShareTheme==='function') setShareTheme(ls('totry_share_theme')||'dark'); createShareCard('milestone'); } }catch(_){} }); }
    }
  });
  loadV();const tw=vices.reduce((a,v)=>a+(v.w||0),0);
  const winMsgs={1:'First win. You proved you can.',10:'10 urges defeated. You fight back.',25:'25 wins. This is becoming who you are.',50:'50 victories.',100:'100 wins. 100 moments you chose differently.'};
  Object.entries(winMsgs).forEach(([m,msg])=>{if(tw>=parseInt(m)&&!achieved.includes('w'+m)){achieved.push('w'+m);ls('totry_ms',achieved);showToast(m+' Wins',msg);}});
}




