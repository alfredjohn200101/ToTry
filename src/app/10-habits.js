// ── SCOREBOARD ────────────────────────────────────────────────
// Days the person actually TURNED UP — logged something real, fought something, showed their face.
// Not days elapsed. A badge must never be a reward for installing an app and leaving it there; the
// time-based ones now require that half those days were genuinely lived in here.
function _daysShowedUp(){
  try{
    const days = new Set();
    const add = function(ts){ if(!ts) return; const d=new Date(ts); if(!isNaN(d)) days.add(dayKeyOf(d)); };
    ritualLog('totry_mornings').forEach(function(x){ add(x&&x.ts); });
    ritualLog('totry_evenings').forEach(function(x){ add(x&&x.ts); });
    (ls('totry_journal')||[]).forEach(function(x){ add(x&&x.ts); });
    (ls('totry_workouts')||[]).forEach(function(x){ add(x&&(x.ts||x.date)); });
    (ls('totry_examens')||[]).forEach(function(x){ add(x&&x.ts); });
    (ls('totry_fight_log')||[]).forEach(function(x){ add(x&&x.ts); });
    (ls('totry_moments_won')||[]).forEach(function(x){ add(x&&x.ts); });
    // NORMALISE IT LIKE EVERY OTHER SOURCE. Every other line here goes through dayKeyOf(); this one
    // added the raw string. saveCheckin writes dayKeyOf() now, but totry_checkins is a synced ARRAY,
    // so migrateDayKeys never touches it — and any check-in written before v607 on WebKit still holds
    // the unpadded spelling. Both spellings of one day then landed as two Set members, so a day that
    // also had a morning or a workout counted twice.
    (ls('totry_checkins')||[]).forEach(function(x){
      if(x && x.date){ days.add((typeof dayKeyNorm === 'function' ? dayKeyNorm(x.date) : '') || x.date); }
      else add(x && x.ts);
    });
    return days.size;
  }catch(_){ return 0; }
}
const ACHS=[
  {icon:'target',title:'First Battle',desc:'Fought your first urge',check:(v)=>v.some(x=>x.total>=1)},
  {icon:'trophy',title:'First Victory',desc:'Won your first battle',check:(v,tw)=>tw>=1},
  {icon:'flame',title:'On Fire',desc:'10 total wins',check:(v,tw)=>tw>=10},
  {icon:'award',title:'Century',desc:'100 urges defeated',check:(v,tw)=>tw>=100},
  // RETIRED FROM AWARDING: a win rate falls every time a slip is logged honestly and rises when one is hidden. Kept so anyone who earned it keeps it; id is the title it was stored under.
  {id:'Unstoppable',icon:'zap',title:'Held the line',desc:'Won most of your battles, five or more in',check:()=>false},
  // In its place, the behaviour the rate punished: telling the truth about a slip and staying in it.
  {icon:'repeat',title:'Came back',desc:'Told the truth about a slip, and kept going',check:(v)=>v.some(x=>(typeof viceCameBack==='function'?viceCameBack(x):0)>=1)},
  {icon:'shield',title:'Warrior',desc:'50 total wins',check:(v,tw)=>tw>=50},
  {icon:'sunrise',title:'New Day',desc:'30 days in — and you showed up for them',check:(v,tw,day)=>day>=30&&_daysShowedUp()>=15},
  // Renamed from "Faithful": abstinence is not faithfulness (a slip would read as unfaithful), and a
  // secular person's trophy case was handed a faith word under a book. Same criterion; id keeps it earned.
  {id:'Faithful',icon:'leaf',title:'Seven clean days',desc:'Seven days in a row without it',check:(v,tw,day,str)=>str>=7},   // str is cleanStreak (see renderScoreboard), never getStreak()
  {icon:'wallet',title:'Debt Fighter',desc:'Made first debt payment',check:()=>(ls('totry_payments')||[]).length>=1},
  {icon:'sun',title:'Morning Person',desc:'7 morning rituals',check:()=>ritualLog('totry_mornings').length>=7},
  {icon:'edit',title:'Honest',desc:'10 journal entries',check:()=>(ls('totry_journal')||[]).length>=10},
  {icon:'dumbbell',title:'Committed',desc:'100 days in — half of them you actually turned up',check:(v,tw,day)=>day>=100&&_daysShowedUp()>=50},
];
function renderScoreboard(){
  loadV();
  const tw=vices.reduce((a,v)=>a+(v.w||0),0),tf=vices.reduce((a,v)=>a+(v.total||0),0);
  // STREAK on the Fight tab = longest CURRENT clean streak across all vices (days clean),
  // not the habit-completion streak. This is what users expect to see here.
  // A STREAK TILE FOR SOMEBODY PROMISED NO STREAK. The filter asked `kind !== 'letgo'`, which keeps
  // WATCH-ONLY and MODERATE vices in — and the person who chose "Just watching" was told, in the
  // app's own words, "No goal, no streak, no line. Nothing to keep or break", with the card
  // repeating it ("I am just holding the mirror"). One tap right, on the same tab, they were shown
  // a tile labelled Streak reading 0 from day two onward. The day-one hide was a coincidence
  // (str === _fightMax), never a guard. A clean-day streak only means something for a vice whose
  // goal IS abstinence, which is exactly what viceIsAbstinence() answers.
  const _streakVices = vices.filter(v => (typeof viceIsAbstinence === 'function') ? viceIsAbstinence(v) : v.kind !== 'letgo');
  const cleanStreak = _streakVices.length ? Math.max(0, ..._streakVices.map(v => viceCleanDays(v))) : 0;
  const rate=tf>0?Math.round((tw/tf)*100):0,day=getDayCount(),str=cleanStreak;
  const e=id=>document.getElementById(id);
  // The hero is how long they have been in this, not how many urges they beat — see the note in the
  // markup. Someone with a long fight and no clean day has still been fighting for that long.
  //
  // IT IS THE ORDINAL, and the "elapsed here, ordinal on the card / an age and a birthday" rule that
  // used to sit here is withdrawn. That rule only holds while the two numbers wear DIFFERENT labels,
  // and they do not: 40-identity-seasons.js:304 renames the .streak-card.sober tile to the exact words
  // this hero uses, "Days in the fight", explicitly so "the two surfaces agree about what is being
  // counted" — and that rename never reached here. Measured on v594, day one: the tile printed 1 and
  // this hero printed 0 under the identical label. One quantity, one label, two answers.
  // What a person met on the day they decided was an 80px green ZERO — the largest glyph in the tab,
  // in the app's success colour — directly above "Every number here is a moment you chose who you're
  // becoming." 31-nextstep.js:222 already records this app judging that exact shape a defect ("'0 days
  // clean', sixty seconds after naming your first fight"). Day one is where everybody starts and where
  // anybody who slips returns; it may not read zero.
  // _fightMax stays ELAPSED because line 66 needs it: that comparison asks "has this person never
  // slipped", a question about their history, not about which glyph is on screen.
  const _fightMax = (vices||[]).reduce((a,v) => {
    const since = (typeof viceFightingSince === 'function') ? viceFightingSince(v) : null;
    const elapsed = (since && typeof _calDaysSince === 'function') ? _calDaysSince(since) : 0;
    return Math.max(a, elapsed);
  }, 0);
  const _cameBack = (vices||[]).reduce((a,v) =>
    a + (typeof viceCameBack === 'function' ? viceCameBack(v) : 0), 0);
  // No vices named at all means there is no fight to be on day one of — 0 is the honest answer there.
  const _fightDay = (vices||[]).length ? _fightMax + 1 : 0;
  if(e('sc-total'))e('sc-total').textContent=_fightDay;
  if(e('sc-total-lbl'))e('sc-total-lbl').textContent = _fightDay === 1 ? 'Day in the fight' : 'Days in the fight';
  if(e('sc-rate'))e('sc-rate').textContent=_cameBack;      // came back, not a win rate
  if(e('sc-fought'))e('sc-fought').textContent=tw;         // urges actually met and turned away
  // For someone who has never slipped, the clean streak IS the length of the fight, so this tile
  // printed the same number the 64px hero prints 15px above it — the screen's two biggest figures
  // reading 106 and 106. A repeated number does not reinforce; it teaches the eye that nothing on the
  // panel is worth reading closely. When it has nothing of its own to add, it says so instead.
  const _streakTile = e('sc-streak') ? e('sc-streak').closest('.ios-stat') : null;
  if(e('sc-streak')) e('sc-streak').textContent = str;
  // NO ABSTINENCE VICE AT ALL MEANS NO TILE. Without this the tile just reads 0 forever, which is
  // the zero-under-a-label this file argues against a few lines down.
  if(_streakTile) _streakTile.style.display = (!_streakVices.length || str === _fightMax) ? 'none' : '';
  // A typographic apostrophe, like the rest of the app's prose. It was the straight one, set in
  // italics and centred under the hero; the italics are gone too.
  const sub=e('sc-sub');if(sub&&tw>0)sub.textContent=tw+' moments you chose who you\u2019re becoming over who you used to be.';
  const bv=e('score-by-vice');
  const _bvRows = [];
  if(bv){bv.innerHTML='';vices.forEach(v=>{
    // Same dial as the tile above: a watch-only or moderate vice has no clean-day streak to read,
    // and its row said "0d clean" until it had uses logged.
    if((typeof viceIsAbstinence === 'function') ? !viceIsAbstinence(v) : v.kind==='letgo') return;
    // THE SAME SHAME, ONE TAP AWAY. v546 took "WIN RATE 0% · 0/15" off the vice card and left the
    // Score panel entirely built on it — so a man 105 days into the fight, who had logged 51 slips
    // honestly, read "0 TOTAL URGES DEFEATED · WIN RATE 0% · 0/51 won · No wins yet" underneath a
    // line telling him every number here is a moment he chose who he is becoming. Moving a bug is
    // not fixing it. This row now says the two things that are true — how often it is happening
    // against last week, and how many times he came back — exactly as the card does.
    const fr = (typeof viceFrequencyRead === 'function') ? viceFrequencyRead(v) : null;
    const back = (typeof viceCameBack === 'function') ? viceCameBack(v) : 0;
    const fightDays = (typeof viceFightDays === 'function') ? viceFightDays(v) : 0;
    const head = fr && fr.direction ? fr.thisWeek + ' this week'
               : fr ? fr.daysLogged + ' logged'
               : (viceCleanDays(v) + 'd clean');
    const meta = [
      fightDays ? ('Day ' + fightDays + ' of the fight') : '',
      back ? ('came back ' + back + (back === 1 ? ' time' : ' times')) : '',
      fr && fr.direction === 'down' ? ('down from ' + fr.lastWeek)
        : fr && fr.direction === 'up' ? ('was ' + fr.lastWeek)
        : fr && fr.direction === 'level' ? 'same as last week' : ''
    ].filter(Boolean).join(' \u00b7 ');
    // A BORDERED BOX PER VICE, with an 11px meta row split hard left and hard right, is a row — and
    // the app has one. iosRow escapes its own text, which is what makes the vice name safe here; the
    // colour that used to encode the direction is gone because the sub already says 'down from 8' in
    // words, and a value in three different greens and golds down one column is noise, not meaning.
    _bvRows.push(iosRow({
      title: v.n,
      sub: [meta, (v.lastWin ? 'last win ' + new Date(v.lastWin).toLocaleDateString('en-AU',{day:'numeric',month:'short'}) : '')]
             .filter(Boolean).join(' \u00b7 '),
      value: head
    }));
  });
    bv.innerHTML = _bvRows.length ? iosList(_bvRows, { header:'By vice' }) : '';
    bv.style.display = _bvRows.length ? '' : 'none';
  }
  // ONCE EARNED, EARNED. Every achievement was recomputed live from CURRENT state, so "Faithful"
  // (check: str >= 7, the LIVE clean streak) vanished from the trophy case the moment a person
  // honestly logged a slip — and so could "Unstoppable", whose win rate can fall back under 70%.
  // This app's first rule is that a lapse is feedback, not failure, and honesty is the single
  // behaviour it most wants to reinforce. Taking a trophy away for being honest does the opposite,
  // silently, on the day it costs most. A trophy records that something HAPPENED; nothing that
  // happens later can make it not have happened.
  const _achKey = 'totry_achievements_earned';
  let _achSeen = [];
  try{ _achSeen = ls(_achKey) || []; if(!Array.isArray(_achSeen)) _achSeen = []; }catch(_){ _achSeen = []; }
  // KEYED BY id || title. Earned trophies are stored by the string they were earned under, and that
  // store syncs and unions across devices — so renaming a title without an id would silently take a
  // trophy away from everybody who had it. "Unstoppable" and "Faithful" carry their old title as id.
  const _achNow = ACHS.filter(a => { try{ return a.check(vices, tw, day, str); }catch(_){ return false; } }).map(a => a.id || a.title);
  const _achAll = _achSeen.slice();
  _achNow.forEach(t => { if(_achAll.indexOf(t) === -1) _achAll.push(t); });
  if(_achAll.length !== _achSeen.length){ try{ ls(_achKey, _achAll); }catch(_){ } }
  const _achHas = function(a){ return _achAll.indexOf(a.id || a.title) !== -1; };

  // TWELVE TINT-FILLED, TINT-BORDERED BOXES STACKED read as a wall of blue, and the thing each one
  // actually is — an icon, a name and a line about it — is a row in a grouped list with a coloured
  // tile, exactly as Settings draws one. The icons were already svgIcon(); only the box around them
  // was invented.
  const ael=e('achievements');
  if(ael){
    const rows = ACHS.filter(a => _achHas(a)).map(a => iosRow({ icon:a.icon, tone:'yellow', title:a.title, sub:a.desc }));
    ael.innerHTML = rows.length
      ? iosList(rows, { header:'Achievements' })
      : '<div class="ios-empty">' + svgIcon('trophy', 44) +
        '<div class="ios-empty-title">Nothing here yet</div>' +
        '<div class="ios-empty-body">Fight your first urge to unlock achievements.</div></div>';
  }
}

// ── HABITS ────────────────────────────────────────────────────
const DN=['M','T','W','T','F','S','S'];
let habits=[];
function loadH(){
  // One-time migration: remove the redundant "Gratitude logged" habit (now covered by the
  // Morning ritual and Evening check-in). Runs once so it won't undo a user's own re-add.
  // "Gratitude logged" is permanently deprecated (covered by Morning + Evening). Strip it on EVERY
  // load so it can't return via a stale cloud sync, not just once. Migration flag kept for clarity.
  try{
    const raw = localStorage.getItem('totry_h');
    if(raw){
      const arr = JSON.parse(raw);
      if(Array.isArray(arr)){
        const filtered = arr.filter(h => !/^gratitude logged$/i.test((h.n||'').trim()));
        if(filtered.length !== arr.length){ localStorage.setItem('totry_h', JSON.stringify(filtered)); }
      }
    }
  }catch(_){ }
  // OUTSIDE the try above, and a raw write that bypasses ls(). On a full phone this threw and
  // took loadH() with it, so `habits` never got assigned: Home half-rendered, the greeting and
  // the next step vanished, and the day counter fell back to "1 day in" for someone on day 10.
  // A one-time migration FLAG is the least important write in the app; it must never be the one
  // that decides whether Home renders.
  try{ localStorage.setItem('totry_grat_habit_migrated','1'); }catch(_){ }
  const _hRaw=ls('totry_h');
  habits=Array.isArray(_hRaw)?_hRaw:lsArr('totry_h');
  // Guarantee every habit has a valid 7-day array — AND that habits is a list at all. Dozens of core
  // render paths (the day counter, the home grid, the morning tab) do h.d[i] unguarded, and every one
  // of them is downstream of this array existing: a totry_h that came back as an object made the very
  // next .forEach throw and took renderDayCounter with it. Normalise the container and its contents
  // once, here, so no downstream read can crash.
  let _hFixed=(_hRaw!=null && !Array.isArray(_hRaw));
  habits.forEach(h=>{ if(!h) return; if(!Array.isArray(h.d) || h.d.length!==7){ h.d=[0,0,0,0,0,0,0]; _hFixed=true; } if(h.n==null){ h.n='Habit'; _hFixed=true; } });
  // STAMP THE WEEK. h.d is seven weekday slots with no date on them, and nothing ever cleared it: the
  // only writes of 0 were corruption repair and the sober habit on a relapse day, while autoTickHabits
  // deliberately only ever sets 1. Any habit with no auto-tick rule — i.e. every habit a person adds
  // themselves — kept its ticks forever, so the home page's "last 7 days" grid stopped being a record
  // and became a loop of whatever they once ticked on that weekday. Someone who used the app for two
  // weeks and stopped came back to a fully-ticked week. That is the app flattering exactly the person
  // who most needs the truth — the failure this file names elsewhere as SILENCE IS NOT A STREAK.
  // Zeroing here, on the shared read path, means a multi-week gap resets rather than rolls.
  try{
    const _wk = _habitWeekStamp();
    if(_wk){
      habits.forEach(h=>{ if(!h) return; if(h.w !== _wk){ h.d=[0,0,0,0,0,0,0]; h.w=_wk; _hFixed=true; } });
    }
  }catch(_){ }
  if(_hFixed){ try{ ls('totry_h', habits); }catch(_){ } }
}
function saveH(){ls('totry_h',habits);}
function tIdx(){const d=new Date().getDay();return d===0?6:d-1;}
// The habit ring runs Monday(0) → Sunday(6), per tIdx. Its week stamp MUST roll on the same boundary:
// the existing _currentWeekStamp() is a Sunday-start week number, so using it here would have zeroed
// the ring every Sunday morning and thrown away Monday–Saturday — worse than the staleness it fixes.
// Identifying the week by its Monday's date is unambiguous and survives year boundaries.
function _habitWeekStamp(d){
  try{
    const dt = d ? new Date(d) : new Date();
    dt.setHours(0,0,0,0);
    const dow = dt.getDay();                 // 0=Sun
    dt.setDate(dt.getDate() - (dow===0 ? 6 : dow-1));   // back to Monday
    return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');
  }catch(_){ return null; }
}
// What this actually measures: consecutive completed days WITHIN the current week. The store is seven
// weekday slots (see loadH), so it cannot see past Monday and cannot exceed 7 — the "never miss twice"
// allowance below is genuinely unreachable across a week boundary. Callers must not present it as an
// all-time streak; they say "this week" instead. A real multi-week streak needs a date-keyed history.
function getStreak(){
  loadH();const ti=tIdx();let s=0;let _g=false;
  // [].every(...) is true, so a person who deleted every habit scored a full phantom week.
  if(!habits.length) return 0;
  for(let i=ti;i>=0;i--){
    // NEVER MISS TWICE: one off day is forgiven; two in a row ends the stretch. The allowance
    // resets on each completed day so every isolated gap is forgiven, not only the first.
    // A HABIT WITH A WEEKLY TARGET CANNOT BREAK A DAILY STREAK. This has never heard of h.pw, and it is
    // rendered under "Habits this week" in Reflect -> Weekly Review — so a 2x/week lifter who had hit
    // 2 of 2 read "2 of 2 this week ✓" in green on the home card and "0 · HABITS THIS WEEK" one screen
    // over, at the same moment. That is the exact contradiction the home-card fix was written to end,
    // surviving in the third place that measures the same week. A day a target habit is not due is not
    // a day it was missed; only genuinely daily habits can break a daily streak.
    const _dueDaily = habits.filter(h => !(h && h.pw >= 1 && h.pw <= 6)).slice(0,3);
    if(_dueDaily.length && _dueDaily.every(h=>h.d[i]===1)){ s++; _g=false; }
    else if(i===ti) continue;                // today still in progress — don't break on it
    else if(!_g){ _g=true; continue; }        // one missed day: forgiven
    else break;                               // two in a row: the stretch ends
  }
  return s;
}
// The spiritual habit, named in the person's own tradition. "Prayer / scripture" was seeded for
// EVERYONE, including the secular default — the sixth instance of this app's most persistent bug class
// (a Christian surface on a default path), and the first one to reach a person's own habit list rather
// than a screen they could walk away from. Written out explicitly rather than assembled from the
// registry's generic fields because these are the names people actually recognise; the same reason
// _sabbathLine() and _nextStepCloseSub() are explicit.
// Does this habit name mean the spiritual practice, in ANY tradition?
//
// autoTickHabits matches habits by NAME through a chain of substring regexes, and renaming the seeded
// habit per tradition (v465) silently walked out of that chain: 'Salah / Qur'an', 'Puja / Gita' and
// 'Meditation / sutta' matched NO branch at all and could never tick, while 'Stillness / reflection'
// matched the EVENING branch and ticked whenever an evening reflection was logged — the wrong rule.
// And getStreak scores habits.slice(0,3), with the spiritual habit at index 2, so for a Muslim, a Hindu
// or a Buddhist the streak could not advance at all. Renaming a thing that is matched by its name is
// exactly the kind of change that looks safe and is not.
function isFaithHabitName(name){
  const n = String(name || '').toLowerCase();
  return /\b(prayer|pray|scripture|salah|qur|puja|gita|sutta|dhikr|japa|meditation|stillness|reflection)\b/.test(n);
}
function faithHabitName(){
  const f = (typeof faithTradition === 'function') ? faithTradition() : 'secular';
  if(f === 'christianity') return 'Prayer / scripture';
  if(f === 'islam')        return 'Salah / Qur\u2019an';
  if(f === 'hinduism')     return 'Puja / Gita';
  if(f === 'buddhism')     return 'Meditation / sutta';
  return 'Stillness / reflection';
}
// HABITS START EMPTY. This used to write six habits whenever the list was empty — morning ritual,
// no vice, the faith habit, gym, nutrition, evening check-in — on EVERY launch, guests included. So a
// newcomer's first Home was six chores they never chose, and because `!habits.length` cannot tell
// "never had any" from "deleted them all", somebody who deleted all six got all six back on the next
// launch: the app overrode a choice the person had made. The "No habits yet" state on Home and in the
// evening, and the first-run card's "Add your first habits", could never be true. Nothing is written
// for anybody now. A list that already exists is kept exactly as it is — a seeded one included — and
// still gets the repair below.
function initHabits(){
  loadH();
  if(habits.length){
    // Repair a list that was already seeded before this fix, but ONLY when it is plainly untouched
    // default: the exact seeded name, never ticked once, and a tradition that does not use it. Someone
    // who kept the habit, renamed it, or ticked it kept their own list exactly as it is.
    try{
      // ANY mismatch, in either direction. The first version only looked for the literal
      // 'Prayer / scripture' and only for a non-Christian — which inverted the original bug for the two
      // FAST doors ("Take me in" / the guest entry), because they skip the faith step entirely:
      // initHabits runs from initApp with no tradition chosen, seeds the SECULAR name, and then a person
      // who later picks Christianity keeps "Stillness / reflection" forever, since the repair was looking
      // for a name they never had. Compare against what the habit SHOULD be called now, not against one
      // specific wrong value — and only when it is plainly untouched default: a seeded faith name, never
      // ticked once. Anyone who renamed it or ticked it keeps their list exactly as it is.
      const want = faithHabitName();
      const SEEDED = ['Prayer / scripture','Salah / Qur\u2019an','Puja / Gita','Meditation / sutta','Stillness / reflection'];
      const i = habits.findIndex(h => h && SEEDED.indexOf((h.n||'').trim()) >= 0
                                  && (h.n||'').trim() !== want
                                  && Array.isArray(h.d) && h.d.every(x => !x));
      if(i >= 0){ habits[i].n = want; saveH(); }
    }catch(_){ }
  }
}

// AUTO-TICK habits based on actual app activity
function autoTickHabits(){
  loadH();
  const ti=tIdx();
  let anyTicked=false;
  // Backfill EACH of the last 7 days from real activity data — not just today. This is why
  // yesterday's synced workout / completed reflection now correctly shows ticked.
  // Bounded to THIS WEEK (off <= ti). h.d is seven slots for the current Monday->Sunday week, and
  // since the weekly zeroing landed that is literally true. Backfilling a rolling 7 CALENDAR days into
  // it wrapped: on a Tuesday (ti=1), three days ago is last Saturday, and ((1-3)%7+7)%7 = 5 = THIS
  // Saturday — a day that has not happened yet. So last week's workout ticked a future day, the home
  // grid drew it as done, and getStreak counted it. Only days from this Monday to today can be backfilled.
  const dayList = [];
  for(let off=0; off<=ti; off++){
    const d = new Date(Date.now() - off*86400000);
    // dayStart is carried so a branch can ask WHEN a day was, not only what it is called — the clean
    // -day tick below has to refuse days that precede the fight itself.
    const _ds = new Date(d); _ds.setHours(0,0,0,0);
    dayList.push({ dateStr: dayKeyOf(d), idx: ((ti - off) % 7 + 7) % 7, dayStart: _ds.getTime() });
  }
  // Determine the nutrition-goal direction once (lose = stay under, gain = hit/over, else hit).
  // Was reading totry_goal_intent, which nothing writes — so neither branch below could ever match and
  // the "hit nutrition goal" habit auto-ticked on the wrong rule for anyone cutting or gaining.
  const nutGoalIntent = (typeof _goalDir==='function') ? _goalDir() : (ls('totry_calorie_goal_type')||'').toLowerCase();
  loadV();
  const allMornings = ls('totry_mornings')||[];
  const allEvenings = ls('totry_evenings')||[];
  const allWorkouts = ls('totry_workouts')||[];
  const allStrava = ls('totry_strava_activities')||[];
  const allJournal = ls('totry_journal')||[];
  const allSaved = ls('totry_sv')||[];
  const nutLog = ls('totry_nutlog')||{};
  const nutGoals = ls('totry_nut_goals')||{};

  habits.forEach((h,hi)=>{
    const name=h.n.toLowerCase();
    dayList.forEach(({dateStr, idx, dayStart})=>{
      let shouldTick=false;
      if(/gratitude/.test(name)){
        // Gratitude habit: ticks when the morning's gratitude field was actually filled that day.
        shouldTick = allMornings.some(m=>m.ts && dayKeyOf(m.ts)===dateStr && (m.gratitude||'').trim());
      // PRAYING COUNTS AS PRAYING. The faith habit was folded in with morning/intention and ticked
      // off the MORNING RITUAL — so filling in the morning ticked "Prayer / scripture" for someone
      // who had not prayed, and actually praying, finishing a rosary or keeping a passage ticked
      // nothing at all. The records exist: totry_practices (japa, dhikr, tasbih, stillness),
      // totry_rosaries, and totry_sv for a passage kept. The morning still counts, because for a
      // person of faith it contains a prayer \u2014 it just is not the only thing that does.
      } else if(isFaithHabitName(name) && !/\b(evening|night)\b/.test(name)){
        const _on = (arr, f) => (arr||[]).some(x => x && x[f] && dayKeyOf(x[f])===dateStr);
        shouldTick = allMornings.some(m=>m.ts && dayKeyOf(m.ts)===dateStr)
                  || _on(ls('totry_practices'), 'ts')
                  || _on(ls('totry_rosaries'), 'ts')
                  || _on(ls('totry_sv'), 'ts') || _on(ls('totry_sv'), 'date');
      } else if(/\b(morning|intention)\b/.test(name)){
        shouldTick = allMornings.some(m=>m.ts && dayKeyOf(m.ts)===dateStr);
      // WORD BOUNDARIES, AND THE ABSTINENCE SENSE OF "CLEAN". These matched SUBSTRINGS of the habit
      // name, so nine of fourteen ordinary habits auto-ticked as something else: "Clean the kitchen"
      // counted as staying clean, "Great posture" and "Create something" as hitting a nutrition
      // target, "Wonder at the sky" as an urge resisted, "Stretch at night" as an evening ritual.
      // Auto-tick writes into the person's own record of themselves, so a wrong guess marks days
      // they did not do the thing \u2014 which is worse than not guessing, because they cannot tell.
      } else if(/\b(workout|gym|train|training|lift|lifting|exercise|run|running)\b/.test(name)){
        shouldTick = allWorkouts.some(w=>dayKeyNorm(w.date)===dateStr || (w.ts && dayKeyOf(w.ts)===dateStr))
                  || allStrava.some(a=>a.date && dayKeyOf(_wallClockZToUtc(a.date))===dateStr);
      } else if(/\b(evening|wind down|winddown|examen)\b|\bnight(ly)? (routine|ritual|prayer|reflection)\b|\breflect\b/.test(name)){
        shouldTick = allEvenings.some(e=>e.ts && dayKeyOf(e.ts)===dateStr);
      } else if(/\b(journal|journalling|journaling|diary)\b|\bwrite\b(?!\s+to\b)/.test(name)){
        shouldTick = allJournal.some(j=>j.ts && dayKeyOf(j.ts)===dateStr);
      } else if(/\b(nutrition|macros?|protein|calories?|eat|eating|under target|hit target)\b/.test(name)){
        // Direction-aware: lose → stayed UNDER calorie target; gain → hit protein/over; else → logged + hit protein.
        const entries = nutLog[dateStr] || [];
        if(entries.length && nutGoals.cal){
          const cals = entries.reduce((a,e)=>a+(e.cal||0),0);
          const pro = entries.reduce((a,e)=>a+(e.pro||0),0);
          if(nutGoalIntent==='lose'){ shouldTick = cals>0 && cals <= nutGoals.cal; }
          else if(nutGoalIntent==='gain'||nutGoalIntent==='build'){ shouldTick = pro >= (nutGoals.pro||0)*0.9; }
          else { shouldTick = cals>0 && pro >= (nutGoals.pro||0)*0.9; }
        }
      } else if(/\b(sober|abstain|abstinence|no urge|no vice)\b|\b(stay(ing)? clean|clean day|days clean|clean streak)\b|\bfight\b/.test(name)){
        // Check ALL relapse history (not just lastLoss) for a loss on this day.
        const lossThatDay = vices.some(v=>{
          if(v.lastLoss && dayKeyOf(v.lastLoss)===dateStr) return true;
          return (v.relapseHistory||[]).some(r=>r.date && dayKeyOf(r.date)===dateStr);
        });
        // Every day without a logged loss is a clean win. But if a loss WAS logged this day,
        // actively UN-tick it (this is the one habit that can flip true→false on the same day).
        if(lossThatDay){ if(h.d[idx]===1){ h.d[idx]=0; anyTicked=true; } return; }
        // A CLEAN DAY YOU WERE NOT HERE FOR IS NOT A CLEAN DAY. `vices.length>0` ticked every day the
        // backfill walked, with no lower bound — so a person who signed up on a Sunday and named one
        // thing to fight opened the app to a full week of ✓✓✓✓✓✓✓ and "6/6 this week" for days that
        // happened before they had an account, while the Fight tab beside it correctly read "0 days
        // clean". It also satisfied the first-run checklist's "any d[] slot is 1" test, so "Add your
        // first habits" arrived pre-ticked. The app's first act was to hand someone a week they had
        // not lived. Every other branch here requires evidence ON that day; this one now requires at
        // least that the day was theirs — on or after the journey start, and on or after the fight
        // they are being credited for.
        const _startTs = (function(){
          try{ const st = ls('totry_start'); const t = st ? new Date(st).getTime() : NaN;
               return isNaN(t) ? null : t; }catch(_){ return null; }
        })();
        const _liveVice = vices.some(function(v){
          if(!v) return false;
          const vs = v.fightingSince || v.startDate;
          const t = vs ? new Date(vs).getTime() : NaN;
          return isNaN(t) ? true : (dayStart >= new Date(new Date(t).setHours(0,0,0,0)).getTime());
        });
        const _afterStart = (_startTs == null) || (dayStart >= new Date(new Date(_startTs).setHours(0,0,0,0)).getTime());
        shouldTick = vices.length>0 && _liveVice && _afterStart;
      } else if(/bible|scripture|verse|word|read/.test(name)){
        shouldTick = allSaved.some(v=>dayKeyNorm(v.date)===dateStr || (v.ts && dayKeyOf(v.ts)===dateStr));
      } else if(/water|hydrate/.test(name)){
        const water=(typeof waterMlOn==='function')?waterMlOn(dateStr):0;
        const goal=(typeof waterBaseGoal==='function')?waterBaseGoal():2500;   // both in ml now
        shouldTick = water>0 && water>=goal;
      }
      // Re-assert directly from live data every time (idempotent). This prevents the
      // "habits disappear after sync" desync — auto-tick ADDS based on real activity and
      // never depends on a stale log. Manual ticks (set elsewhere) are preserved because
      // we only ever set to 1 here, never back to 0.
      // Unticked by hand today, their word stands.
      if(shouldTick && h.d[idx]!==1 && h.off!==dateStr){
        h.d[idx]=1; anyTicked=true;
      }
    });
  });
  if(anyTicked) saveH();
  return;
  // ─── legacy single-day logic below (unreachable) ───
  
  habits.forEach((h,hi)=>{
    const name=h.n.toLowerCase();
    let shouldTick=false;
    
    // Check various habit patterns
    // Mutually exclusive (else-if): the FIRST matching category wins, so a habit named
    // "evening reflection" matches evening only — it won't also trip the journal rule.
    // THE SECOND COPY OF THE SAME CASCADE. The patterns above were tightened and this twin was
    // left on substrings — caught only because the guard was written over the CLASS rather than
    // the site. Two cascades, one rule; if a third is ever written it has to come here too.
    if(isFaithHabitName(name) && !/\b(evening|night)\b/.test(name)){
      // Same rule as the backfill above — praying is what ticks the prayer habit.
      const _on = (arr, f) => (arr||[]).some(x => x && x[f] && new Date(x[f]).toLocaleDateString('en-AU')===today);
      shouldTick = (ls('totry_mornings')||[]).some(m=>m.ts && new Date(m.ts).toLocaleDateString('en-AU')===today)
                || _on(ls('totry_practices'), 'ts')
                || _on(ls('totry_rosaries'), 'ts')
                || _on(ls('totry_sv'), 'ts') || _on(ls('totry_sv'), 'date');
    }
    else if(/\b(morning|gratitude|intention)\b/.test(name)){
      const mornings=ls('totry_mornings')||[];
      shouldTick=mornings.some(m=>new Date(m.ts).toLocaleDateString('en-AU')===today);
    }
    else if(/\b(workout|gym|train|training|lift|lifting|exercise|run|running)\b/.test(name)){
      const workouts=ls('totry_workouts')||[];
      shouldTick=workouts.some(w=>w.date===today || (w.ts && new Date(w.ts).toLocaleDateString('en-AU')===today));
    }
    else if(/\b(evening|wind down|winddown|examen)\b|\bnight(ly)? (routine|ritual|prayer|reflection)\b|\breflect\b/.test(name)){
      const evenings=ls('totry_evenings')||[];
      shouldTick=evenings.some(e=>new Date(e.ts).toLocaleDateString('en-AU')===today);
    }
    else if(/\b(journal|journalling|journaling|diary)\b|\bwrite\b(?!\s+to\b)/.test(name)){
      const journals=ls('totry_journal')||[];
      shouldTick=journals.some(j=>new Date(j.ts).toLocaleDateString('en-AU')===today);
    }
    else if(/\b(sober|abstain|abstinence|no urge|no vice)\b|\b(stay(ing)? clean|clean day|days clean|clean streak)\b|\bfight\b/.test(name)){
      // Check vices for losses today
      loadV();
      const losses=vices.filter(v=>v.lastLoss && new Date(v.lastLoss).toLocaleDateString('en-AU')===today);
      shouldTick=losses.length===0 && (vices.some(v=>(v.w||0)>0) || vices.length>0);
    }
    else if(/bible|scripture|verse|word|read/.test(name)){
      const saved=ls('totry_sv')||[];
      shouldTick=saved.some(v=>v.date===today || (v.ts && new Date(v.ts).toLocaleDateString('en-AU')===today));
    }
    else if(/water|hydrate/.test(name)){
      const water=(typeof waterMlOn==='function')?waterMlOn(today):0;
      const goal=(typeof waterBaseGoal==='function')?waterBaseGoal():2500;     // both in ml now
      shouldTick=water>0 && water>=goal;
    }
    else if(/check.?in|mood|energy/.test(name)){
      shouldTick=ls('totry_checkin_last')===today;
    }
    
    // Only auto-tick ONCE per habit per day. After that the user owns the box —
    // if they deliberately untick it, we don't fight them by re-ticking on next render.
    const stamp = today + '#' + hi;
    const autoLog = ls('totry_autotick_log') || {};
    if(shouldTick && h.d[ti]!==1 && !autoLog[stamp]){
      h.d[ti]=1;
      autoLog[stamp]=1;
      ls('totry_autotick_log', autoLog);
      anyTicked=true;
    } else if(shouldTick && !autoLog[stamp]){
      // first time seeing it already done by the user — record so we never re-touch
      autoLog[stamp]=1;
      ls('totry_autotick_log', autoLog);
    }
  });
  
  if(anyTicked){
    saveH();
  }
}

// Orphan renderer kept as a safe delegate — old callers route to the unified home renderer
function renderHabits(){
  if(typeof renderHomeHabits === 'function') renderHomeHabits();
  // The "header counts that still exist" did not: #h-streak, #h-habits and #h-score are nowhere in
  // the shell, so this counted the day's habits and the streak and dropped both on the floor.
}
// ── HABIT ANCHORING ("after I ___, I will ___") ───────────────────────────────────────────────
// The SAME mechanic as the Feeling Door's if-then plans (getIfThen/saveIfThen, line ~10445 —
// Gollwitzer/Sheeran, 94 studies, d≈0.65), pointed at habits instead of feelings. Habits here were
// named as OUTCOMES ("Gym session") with no cue, so they wait on motivation. Stored as h.a on the
// existing habit object (totry_h) — optional, guarded everywhere, no migration.
const _ANCHOR_IDEAS=['I make my coffee','I brush my teeth','I get out of bed','I log dinner','I get home','I finish work','I put my phone on charge'];
function habitAnchor(h){ return (h && typeof h.a==='string' && h.a.trim()) ? h.a.trim() : ''; }
function openHabitAnchor(hi){
  loadH(); const h=habits[hi]; if(!h) return;
  const cur=habitAnchor(h);
  const chips=_ANCHOR_IDEAS.map(function(a){
    return '<button type="button" class="qb" style="margin:0 6px 6px 0" onclick="var e=document.getElementById(\'hab-anchor\');if(e)e.value=this.textContent">'+a+'</button>';
  }).join('');
  const m=document.createElement('div'); m.className='modal-bg open'; m.style.alignItems='center';
  m.innerHTML='<div class="modal" style="text-align:center"><div class="modal-handle"></div>'+
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px">Anchor it to something you already do</div>'+
    '<div style="font-family:var(--font-display);font-size:var(--t-xl);font-weight:700;color:var(--tx);line-height:1.3;margin-bottom:6px">After I\u2026 I will '+_escFew(h.n).toLowerCase()+'.</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.55;margin-bottom:14px">A habit with no cue waits on motivation, and motivation doesn\u2019t show up daily. Tied to something already in your day, it just happens. Same move as the plans you lock in at the Feeling Door \u2014 decide it now, while you\u2019re clear.</div>'+
    '<input type="text" id="hab-anchor" maxlength="70" placeholder="e.g. I make my coffee" value="'+_escFew(cur)+'" style="font-size:var(--t-base);padding:12px;margin-bottom:10px">'+
    // The target was write-once at creation. Someone who typed it wrong, or left it blank and then
    // found their week being measured against days that merely passed, had no way back to it short of
    // deleting the habit and its ticks. This row is the habit's own editor, opened from the very line
    // that reads "3 of 3 this week", so it is where the target belongs.
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px">Days a week you are aiming for</div>'+
    '<input type="number" id="hab-pw" min="1" max="7" placeholder="blank for most days" value="'+((h.pw>=1&&h.pw<=7)?h.pw:'')+'" style="font-size:var(--t-base);padding:12px;margin-bottom:14px">'+
    '<div style="display:flex;flex-wrap:wrap;justify-content:center;margin-bottom:14px">'+chips+'</div>'+
    '<button class="btn primary" style="margin-bottom:8px" onclick="saveHabitAnchor('+hi+')">Lock in my anchor</button>'+
    (cur?'<button class="btn quiet" onclick="clearHabitAnchor('+hi+')" style="margin-bottom:4px">Remove the anchor</button>':'')+
    '<button class="btn quiet" onclick="closeModal(this)">Not now</button>'+
  '</div>';
  document.body.appendChild(m);
  setTimeout(function(){ const t=document.getElementById('hab-anchor'); if(t) t.focus(); },60);
  if(typeof haptic==='function') haptic('tap');
}
function _anchorRefresh(){
  try{ if(typeof renderHomeHabits==='function') renderHomeHabits(); }catch(_){}
  try{ if(typeof renderEveningHabitTickList==='function') renderEveningHabitTickList(); }catch(_){}
  try{ if(typeof syncToCloud==='function') syncToCloud(); }catch(_){}
}
function saveHabitAnchor(hi){
  const el=document.getElementById('hab-anchor');
  const val=((el&&el.value)||'').trim().slice(0,70);
  if(!val){ if(typeof showToast==='function') showToast('Empty','Name one thing you already do every day.'); return; }
  // GATED, 12 Oct 2026, same census. It is persisted on the habit and shown back beside it.
  const _haC = (typeof journalCrisisOf==='function') ? journalCrisisOf(val) : null;
  if(_haC){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_haC, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  // The target rides with the anchor — one sheet, one save. Blank clears it back to "most days".
  const _pwEl=document.getElementById('hab-pw');
  const _pwRaw=((_pwEl&&_pwEl.value)||'').trim();
  if(_pwRaw && !(Number(_pwRaw)>=1 && Number(_pwRaw)<=7)){
    if(typeof showToast==='function') showToast('Days a week','A number from 1 to 7, or leave it blank for most days.');
    return;
  }
  loadH(); if(!habits[hi]) return;
  habits[hi].a=val;
  if(_pwRaw) habits[hi].pw=Math.round(Number(_pwRaw)); else delete habits[hi].pw;
  saveH();
  closeOpenSheets();
  _anchorRefresh();
  try{ if(typeof logEvent==='function') logEvent('habit_anchor',{}); }catch(_){}
  if(typeof haptic==='function') haptic('success');
  if(typeof showToast==='function') showToast('Anchored','After you '+val+' \u2014 that\u2019s the cue. I\u2019ll show it with the habit.');
}
function clearHabitAnchor(hi){
  loadH(); if(!habits[hi]) return;
  delete habits[hi].a; saveH();
  closeOpenSheets();
  _anchorRefresh();
  if(typeof haptic==='function') haptic('light');
}
// Habits were uncreatable. addHabit() was never called from anywhere (refcount 1) and its first line
// read #new-habit — an id that has never existed in this file — so even a wired-up button would have
// thrown a TypeError. No rename, no delete, no other path. A new user landed on "Today's habits", saw
// "No habits yet. Add them in Settings", went to Settings, and found nothing. The daily action the whole
// home page is built around could not be started.
// pw = how many days a week this one is FOR. Without it every habit was measured against the days
// that had simply elapsed — "3/5 this week" to someone who lifts three times a week and had done all
// three. A planned rest day read as a miss, which is the shame-by-default this app exists not to do.
// Absent means "most days", which is what the copy has always promised, so nothing existing changes.
function addHabit(name, perWeek){
  const n = String(name==null ? '' : name).trim().slice(0,60);
  if(!n) return false;
  loadH();
  if(habits.some(function(h){ return h && String(h.n).toLowerCase()===n.toLowerCase(); })) return 'dupe';
  const pw = Math.round(Number(perWeek));
  habits.push(Object.assign({n:n, d:[0,0,0,0,0,0,0], c:new Date().toISOString()}, (pw >= 1 && pw <= 7) ? {pw:pw} : {}));
  saveH();
  try{ if(typeof syncToCloud==='function') syncToCloud('totry_h', habits); }catch(_){}
  renderHabits();
  return true;
}
function openAddHabit(){
  if(typeof openFormModal!=='function') return;
  openFormModal('Add a habit',
    'One small thing you want to be true of you most days. Keep it small enough that a bad day can still hold it.',
    [{id:'habit', label:'The habit', placeholder:'e.g. Read 10 pages · Walk after dinner · Pray before bed'},
     {id:'perweek', label:'Days a week you are aiming for', type:'number',
      placeholder:'leave blank for most days'}],
    'Add it',
    function(vals){
      // "3-4", "every day" and "10" all parsed to something outside 1-7 and were thrown away without a
      // word — the modal closed, "Added" appeared, and the habit was quietly measured against elapsed
      // days instead of the target the person had just typed. Blank still means "most days", which is
      // what the placeholder promises; a number that cannot be a week is worth one sentence.
      const _pwRaw = String(vals.perweek == null ? '' : vals.perweek).trim();
      if(_pwRaw && !(Number(_pwRaw) >= 1 && Number(_pwRaw) <= 7))
        return 'Days a week needs to be a number from 1 to 7 \u2014 or leave it blank for most days.';
      const r = addHabit(vals.habit, vals.perweek);
      if(r === 'dupe') return 'That one is already on your list.';
      if(!r) return 'Give it a name first.';
      // The first-run checklist asked "have you added your first habits?" by testing whether the
      // habits array was non-empty — and the app seeds six of them before the person arrives, so the
      // step was ticked on a brand-new install. A checklist that congratulates you for work you have
      // not done teaches you to ignore it. This flag means THEY did something.
      try{ ls('totry_habits_touched', true); }catch(_){}
      try{ if(typeof haptic==='function') haptic('success'); }catch(_){}
      try{ showToast('Added','It shows up on your home from today.'); }catch(_){}
      return true;
    });
}
async function deleteHabit(i){
  loadH();
  const h = habits[i]; if(!h) return;
  if(!(await askConfirm('Remove "'+String(h.n)+'"?\n\nYour ticks for it are removed too. This only takes it off your list \u2014 it is not a failure.'))) return;
  habits.splice(i,1);
  saveH();
  try{ if(typeof syncToCloud==='function') syncToCloud('totry_h', habits); }catch(_){}
  try{ if(typeof haptic==='function') haptic('tap'); }catch(_){}
  try{ showToast('Removed','One less thing to carry.'); }catch(_){}
  renderHabits();
}
function openManageHabits(){
  loadH();
  const m=document.createElement('div'); m.className='modal-bg open';
  const rows = habits.length
    ? habits.map(function(h,i){
        return '<div style="display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--bd)">'+
          '<div style="flex:1;font-size:var(--t-base);color:var(--tx)">'+_escFew(h.n)+'</div>'+
          '<button onclick="closeModal(this);deleteHabit('+i+')" style="background:none;border:none;color:var(--tx3);font-size:var(--t-sm);cursor:pointer;padding:6px 8px">Remove</button>'+
        '</div>';
      }).join('')
    : '<div class="empty-note">Nothing on your list yet.</div>';
  m.innerHTML='<div class="modal"><div class="modal-handle"></div>'+
    '<h3 style="margin-bottom:4px">Your habits</h3>'+
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:12px;line-height:1.55">Small and few beats long and forgotten. Removing one is a choice, not a failure.</p>'+
    rows+
    '<button class="btn primary" style="margin-top:14px;margin-bottom:8px" onclick="closeModal(this);openAddHabit()">+ Add a habit</button>'+
    '<button class="btn" onclick="closeModal(this)">Done</button></div>';
  document.body.appendChild(m);
}

