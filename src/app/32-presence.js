// The slot's two gentle cards: welcome back after some days away, and a day the person marked as low.
function isLowEnergyToday(){
  const today = dayKeyOf();
  return ls('totry_low_day') === today;
}
function toggleLowEnergyDay(){
  const today = dayKeyOf();
  if(ls('totry_low_day') === today){ ls('totry_low_day', ''); }
  else { ls('totry_low_day', today); haptic('tap'); }
  refreshHomeTop();
}
// ── MONDAY CHECK-IN ── the week just gone in two or three sentences, the good first.
function _isoWeekKey(){
  const d = new Date(); const t = new Date(d.getFullYear(),0,1);
  return d.getFullYear() + '-' + Math.ceil((((d - t) / 86400000) + t.getDay() + 1) / 7);
}
// What was good this past week, then at most one thing that slipped, and only in a part of life they use.
function weekRead(){
  const s = getLifeState(), now = Date.now(), gentle = typeof nutGentle==='function' && nutGentle();
  const between = (t, from, to) => { const d = (now - new Date(t || 0).getTime()) / 86400000; return d >= from && d < to; };
  const good = [], n = s.nutrition || {}, sl = s.sleep || {}, f = s.fight || {};
  const won = Math.max(f.wins7 || 0, f.momentsWon7 || 0);          // one win is written to both
  if(won) good.push('You turned away from ' + plural(won, 'urge') + '.');
  const rituals = ritualLog('totry_mornings').concat(ritualLog('totry_evenings')).filter(x => x && x.ts);
  const kept = new Set(rituals.filter(x => between(x.ts, 0, 7)).map(x => dayKeyOf(x.ts))).size;
  if(kept) good.push('You kept a morning or an evening on ' + plural(kept, 'day') + '.');
  const sessions = getUnifiedTraining().filter(t => t && t.ts);
  const trained = sessions.filter(t => between(t.ts, 0, 7)).length;
  if(trained) good.push('You trained ' + (trained === 1 ? 'once' : trained === 2 ? 'twice' : trained + ' times') + '.');
  if(n.daysLogged7 >= 3) good.push('You wrote down what you ate on ' + n.daysLogged7 + ' days.');
  if(sl.nights7 >= 3 && sl.avg7 >= 7) good.push('You slept about ' + sl.avg7 + ' hours a night.');
  const paid = lsArr('totry_payments').filter(p => p && between(p.ts, 0, 7)).reduce((m, p) => m + (parseFloat(p.amt) || 0), 0);
  if(paid > 0) good.push('You put ' + curSym() + Math.round(paid).toLocaleString() + ' towards what you owe.');

  let gap = null;
  const goal = ls('totry_nut_goals');
  const fasting = typeof fastSeasonNow==='function' && fastSeasonNow();
  if(sl.nights7 >= 3 && sl.avg7 < 6.5) gap = { say:'Sleep ran short, about ' + sl.avg7 + ' hours a night. One earlier night helps everything else.' };
  else if(!trained && sessions.some(t => between(t.ts, 7, 28))) gap = { say:'No session made it in. One this week is plenty.', label:'Open Train', to:'train' };
  else if(!gentle && !fasting && goal && goal.pro && n.daysLogged7 >= 3 && n.avgPro7 < goal.pro * 0.85)
    gap = { say:'Protein ran about ' + Math.round(goal.pro - n.avgPro7) + 'g a day under your target. One extra serve at lunch closes it.', label:'Open Nourish', to:'nourish' };
  else if(!kept && rituals.filter(x => between(x.ts, 7, 28)).length >= 3) gap = { say:'The mornings and evenings went quiet. Tonight is a fine place to start again.' };
  return { good, gap };
}
function renderWeeklyCheckin(){
  const box = document.getElementById('weekly-checkin'); if(!box) return;
  const wk = _isoWeekKey();
  const dow = new Date().getDay(); // 1 = Monday
  box.style.display = 'none';
  if(ls('totry_weekcheck') === wk || (dow !== 1 && dow !== 2)) return false;
  const r = weekRead();
  if(!r.good.length && !r.gap) return false;
  const rest = r.good.slice(1, 2).concat(r.gap ? r.gap.say : []).join(' ');
  box.innerHTML = '<div class="card home-card" style="position:relative">'+
    '<button class="card-x" onclick="ls(\'totry_weekcheck\',\''+wk+'\');renderWeeklyCheckin()" aria-label="Dismiss this look at your week" style="position:absolute;top:8px;right:8px;margin:0">\u00d7</button>'+
    '<div class="eyebrow">This past week</div>'+
    '<div class="card-say">'+(r.good[0] || 'You\u2019re here, and a new week is open.')+'</div>'+
    (rest ? '<div class="card-body">'+rest+'</div>' : '')+
    (r.gap && r.gap.to ? '<button class="btn" onclick="ls(\'totry_weekcheck\',\''+wk+'\');go(\''+r.gap.to+'\')">'+r.gap.label+'</button>' : '')+
    '</div>';
  box.style.display = 'block';
  return true;
}

// ── WHAT I'M NOTICING ── honest, observed patterns from the user's own data. These are
// OBSERVATIONS ("on days you trained, your evenings rated higher"), never predictions or
// promises. Needs enough data to be real; stays silent otherwise. Refreshes as data grows.
// ── PROACTIVE NUDGE ENGINE ────────────────────────────────────────────────────
// What a coach does that an app doesn't: reach out BETWEEN sessions, before you ask.
// Each rule detects a pattern in the data and returns a short, human nudge with a tone.
// Priority order matters — care (depletion, going quiet) outranks celebration.
// Nudges are dismissible per-day so they never nag.
function computeProactiveNudge(slot){
  const now = Date.now();
  const dayKey = ts => dayKeyOf(ts);
  const since = d => now - d*86400000;
  // Read the shared nervous system so the nudge speaks from the SAME truth as the coach and the
  // weekly synthesis — no contradicting numbers across the app. Rule-specific windows (e.g. the
  // 6-day overtraining check) still use raw streams below where finer granularity is needed.
  const life = (typeof getLifeState==='function') ? getLifeState() : null;
  const workouts = (ls('totry_workouts')||[]).filter(w => (w.ts||w.date));
  const evenings = ls('totry_evenings')||[];
  const journal = ls('totry_journal')||[];
  const fightLog = ls('totry_fight_log')||[];
  const name = (ls('totry_name')||'').trim().split(' ')[0];
  // Every nudge's .text is rendered via innerHTML, so the person's OWN name must be escaped too —
  // a name containing < or & would otherwise break (or inject into) every nudge on the home screen.
  const hi = name ? ((typeof _escFew==='function' ? _escFew(name) : name) + ', ') : '';

  // RULE 0 — SHORT NIGHT. Sleep is the soil under every other pillar, so this speaks FIRST: a short
  // night weakens impulse control, spikes hunger, runs emotions hot and pushes choices toward risk.
  // The whole point is forewarning WITH grace — "it's not you, it's the short night" — so a hard day
  // gets read as physiology instead of character. Once per day, dismissible.
  try{
    const _sl = (typeof getLifeState==='function') ? (getLifeState().sleep||null) : null;
    // Fires on a short night OR a rough one. Before v441 a quality tap was written into the hours
    // field, so "Rough" produced lastNight:3 and tripped this by accident. Now that hours and
    // quality are separate, someone who only taps Rough still deserves the same grace-framing —
    // it just no longer pretends to know how long they slept.
    if(_sl && ((_sl.short && _sl.lastNight != null) || (_sl.quality != null && _sl.quality <= 3))){
      const _sid = 'shortsleep'+dayKey(now);
      return { id:_sid, tone:'care',
        eyebrow:'Before today gets going',
        // In the morning there is still something to DO about it — ten minutes of outdoor light is
        // worth more for tonight's sleep than anything you can take, and more for the clock than
        // avoiding screens later. Later in the day that advice is useless, so it isn't offered.
        text: hi + (_sl.lastNight != null ? ('you got about ' + _sl.lastNight + 'h') : ('you said last night was ' + (_sl.qualityWord || 'rough'))) + '. Go gentle today — on a short night the cravings get louder, hunger runs high and everything lands harder. That’s your body running low, not you getting weaker. Lower the bar, eat properly, and don’t trust the 9pm urge.'
              + ((new Date().getHours()>=5 && new Date().getHours()<=10) ? ' One thing that genuinely helps: get outside for ten minutes in the next hour, no sunglasses. It resets tonight before today has even started.' : ''),
        actions: [{label:'Noted', ghost:true, onclick:'dismissNudge(\''+_sid+'\')'}] };
    }
  }catch(_){}

  // RULE 0.5 — A HELD PURCHASE IS DUE. The hold only means something if someone actually comes back
  // and asks. No pressure either way — the point is that the decision gets made awake.
  try{
    const _h = (typeof dueImpulseHold==='function') ? dueImpulseHold() : null;
    if(_h){
      const _esc = (typeof _escFew==='function') ? _escFew(_h.what) : _h.what;
      return { id:'hold'+_h.ts, tone:'nudge',
        eyebrow:'You slept on it',
        text: hi + 'yesterday you held off on <b>'+_esc+'</b>'+(_h.amt?(' (about '+curSym()+Math.round(_h.amt).toLocaleString()+')'):'')+'. Still want it? Either answer is fine — the point was deciding it awake instead of in the moment.',
        actions: [{label:'Still want it', onclick:'_resolveHold('+_h.ts+',true);dismissNudge(\'hold'+_h.ts+'\')'},
                  {label:'Nah, it passed', ghost:true, onclick:'_resolveHold('+_h.ts+',false);dismissNudge(\'hold'+_h.ts+'\')'}] };
    }
  }catch(_){}

  // RULE 1 — OVERTRAINED, NO REST. 5+ workouts in last 6 days with no rest day → urge a rest.
  const last6Workouts = workouts.filter(w => new Date(w.ts||w.date).getTime() >= since(6));
  const trainedDays = new Set(last6Workouts.map(w => dayKey(w.ts||w.date)));
  if(trainedDays.size >= 5){
    const trainedToday = trainedDays.has(dayKey(now));
    return { id:'overtrained', tone:'care',
      eyebrow:'A word before you train',
      text: hi + 'you\u2019ve trained ' + trainedDays.size + ' of the last 6 days without a real rest. Strength is built in recovery, not just effort. ' + (trainedToday ? 'You\u2019ve already moved today \u2014 maybe let that be enough.' : 'Today might be the day your body grows by resting.'),
      actions: [{label:'Take a rest day', onclick:'ls(\'totry_low_day\', dayKeyOf());dismissNudge(\'overtrained\');refreshHomeTop()'},
                {label:'I\u2019m good', ghost:true, onclick:'dismissNudge(\'overtrained\')'}] };
  }

  // RULE 1.5 — PRE-WORKOUT FUEL (the integration moat: schedule + nutrition, in the moment). On a
  // training day, before the session, surface exactly when to eat the pre-gym meal so there's fuel in
  // the tank. Placed after the rest-day rule so we don't push training-fuel when we're urging rest.
  try{
    const lead = (typeof getPreworkoutLead==='function') ? getPreworkoutLead() : 75;
    const appDay = (new Date().getDay()+6)%7; // Mon=0..Sun=6
    const gymToday = (ls('totry_cal_events')||[]).filter(function(e){ return e && e.type==='gym' && e.day===appDay && e.start; });
    const nowMin = new Date().getHours()*60 + new Date().getMinutes();
    const fmt = function(mins){ const t=((mins%1440)+1440)%1440; let hh=Math.floor(t/60), mm=t%60; const ap=hh<12?'am':'pm'; let h12=hh%12; if(h12===0)h12=12; return h12+(mm?(':'+String(mm).padStart(2,'0')):'')+ap; };
    let best=null;
    gymToday.forEach(function(e){ const parts=(e.start||'').split(':'); let sh=parseInt(parts[0],10); if(isNaN(sh)) sh=18; let sm=parseInt(parts[1],10); if(isNaN(sm)) sm=0; const sMin=sh*60+sm; if(nowMin < sMin && (sMin - nowMin) <= 240){ if(!best || sMin < best.sMin) best={ sMin:sMin, eatBy:sMin-lead }; } });
    if(best){
      return { id:'preworkout'+dayKey(now)+best.sMin, tone:'nudge',
        eyebrow:'Fuel for training',
        text: hi + 'your session’s at ' + fmt(best.sMin) + '. Have your pre-gym meal by ' + fmt(best.eatBy) + ' so you’ve got fuel in the tank — some fast carbs and protein beats training on empty.',
        actions: [{label:'Open my fuel plan', onclick:'go(\'nourish\');setTimeout(function(){if(typeof _fuelViewPlan===\'function\')_fuelViewPlan();},350);dismissNudge(\'preworkout'+dayKey(now)+best.sMin+'\')'},
                  {label:'Got it', ghost:true, onclick:'dismissNudge(\'preworkout'+dayKey(now)+best.sMin+'\')'}] };
    }
  }catch(_){}

  // RULE 2 — GONE QUIET. Nothing written anywhere in 3+ days, by someone who had made a start, and the
  // slot above is not already welcoming them.
  const _away = slot === 'back' ? 0 : welcomeBackDays();
  if(_away){
    return { id:'quiet'+dayKey(now), tone:'care',
      eyebrow:'Checking in',
      text: hi + 'it\u2019s been ' + _awayWords(_away) + '. No guilt \u2014 life happens. I\u2019m just here, and a single small step today is a fine way back in.',
      actions: [{label:'Talk to your Coach', onclick:'go(\'coach\')'},
                {label:'Not now', ghost:true, onclick:'dismissNudge(\'quiet'+dayKey(now)+'\')'}] };
  }

  // RULE 2.5 — REACH OUT (relatedness: a presence that NOTICES the people you love). Fires on real
  // drift from someone in "your few" while you've been heads-down active. Names ONE person + the
  // appreciation-gap reframe (we under-estimate how welcome a lapsed check-in is). Grace, never guilt;
  // throttled to ~once / 3 days via a bucketed id; fully dismissible. Name is escaped (rendered as innerHTML).
  try{
    // reachPeople, not getYourFew: somebody named only on the Why tab is somebody you love too.
    const _few = (typeof reachPeople==='function') ? reachPeople() : [];
    // Never fire if they've switched the reach-out off in Settings. And never for a muted person
    // (reachOutSuggestion already skips those) — the app must not nudge about someone who is gone.
    if(_few.length && ls('totry_partner')!==false && typeof reachOutSuggestion==='function'){
      const _s = reachOutSuggestion();
      if(_s && _s.person){
        const _gap = _s.days;
        const _activeDays = evenings.length + journal.length + workouts.length + fightLog.length;
        const _drift = (_gap!=null) ? (_gap>=6) : (_activeDays>=5);
        if(_drift){
          const _nm = (typeof _escFew==='function') ? _escFew(_s.person.name) : _s.person.name;
          // Honest wording: the app only knows what you LOGGED here, not whether you actually called.
          const _gtxt = (_gap==null) ? ('it’s been a while since you and ' + _nm + ' caught up') : ('it’s been about ' + _gap + ' day' + (_gap===1?'':'s') + ' since you logged reaching ' + _nm);
          // WEEKLY bucket, not every 3 days — a nudge about someone you love must never become a nag.
          const _rb = 'reachfew' + Math.floor(now/(7*86400000));
          return { id:_rb, tone:'care',
            eyebrow:'The people you love',
            text: hi + _gtxt + '. You’ll probably feel it’s awkward, or that they don’t need to hear from you — they will, more than you expect, and more because it’s been a while. One message is enough.',
            actions: [{label:'I’ll reach out', onclick:'go(\'reflect\');dismissNudge(\''+_rb+'\')'},
                      {label:'Not now', ghost:true, onclick:'dismissNudge(\''+_rb+'\')'}] };
        }
      }
    }
  }catch(_){}

  const hr = new Date().getHours();

  // RULE 4 — THE TWO FIGHTS ARE ONE. When the body AND the soul both showed up this week —
  // workouts logged AND fights won — name the connection no secular app ever will: that the
  // discipline of the body and the discipline of the spirit are the same battle. This is the
  // moat. The Catholic frame treats the body as a temple stewarded, not a project optimised.
  const wins7 = fightLog.filter(f => f.won && new Date(f.ts).getTime() >= since(7)).length;
  const wo7 = workouts.filter(w => new Date(w.ts||w.date).getTime() >= since(7)).length;
  if(wins7 >= 2 && wo7 >= 2){
    return { id:'twofights'+dayKey(now), tone:'win',
      eyebrow:'What I\u2019m noticing',
      text: hi + 'this week you trained your body ' + wo7 + ' times and won ' + wins7 + ' fights against the urge. These aren\u2019t two separate disciplines \u2014 they\u2019re one person learning to govern themselves. The strength you build under the bar is the same strength that holds in the hard moment. Keep stewarding both.',
      actions: [{label:(typeof faithAssent==='function'?faithAssent():'Noted'), ghost:true, onclick:'dismissNudge(\'twofights'+dayKey(now)+'\')'}] };
  }

  // RULE 4.5 — TONIGHT'S DINNER, FROM THE PLAN THEY MADE (v675). Below people, streaks and care, so
  // a dinner never outranks any of them. Between 16:00 and 20:00, once a day, dismissible, only for a
  // plan made this week, never during a fast, never once it is logged. A meal NAME, never a figure,
  // and it goes in text position only through _escFew — it never enters the onclick.
  try{
    const _pn = (typeof _tonightFromPlan==='function') ? _tonightFromPlan(life && life.mealPlan, hr) : null;
    if(_pn && typeof _escFew==='function'){
      const _pid = 'plannight'+dayKey(now);
      return { id:_pid, tone:'nudge',
        eyebrow:'From your plan',
        text: hi + 'tonight’s planned dinner is <b>' + _escFew(_pn) + '</b>. If the evening goes another way, that’s fine too.',
        actions: [{label:'Open my plan', onclick:'go(\'nourish\');setTimeout(function(){if(typeof _fuelViewPlan===\'function\')_fuelViewPlan();},350);dismissNudge(\''+_pid+'\')'},
                  {label:'Not tonight', ghost:true, onclick:'dismissNudge(\''+_pid+'\')'}] };
    }
  }catch(_){}

  // RULE 5 — MOMENTUM WORTH NAMING. Strong fight-win week → encouragement (celebration, lowest priority).
  if(wins7 >= 3){
    return { id:'momentum'+dayKey(now), tone:'win',
      eyebrow:'Worth saying out loud',
      text: hi + 'you\u2019ve won ' + wins7 + ' fights this week. Each one was a real choice in a hard moment. That\u2019s not nothing \u2014 that\u2019s who you\u2019re becoming.',
      actions: [{label:(typeof faithAssent==='function'?faithAssent():'Noted'), ghost:true, onclick:'dismissNudge(\'momentum'+dayKey(now)+'\')'}] };
  }

  return null;
}
function dismissNudge(id){
  const d = ls('totry_nudge_dismissed') || {};
  d[id] = Date.now();
  ls('totry_nudge_dismissed', d);
  const box = document.getElementById('home-nudge');
  if(box){ box.style.display = 'none'; }
}
function renderProactiveNudge(slot, careOnly){
  const box = document.getElementById('home-nudge');
  if(!box) return false;
  const n = computeProactiveNudge(slot);
  if(!n || (careOnly && n.tone !== 'care')){ box.style.display='none'; return false; }
  // Respect a recent dismissal of this exact nudge.
  const dismissed = ls('totry_nudge_dismissed') || {};
  if(dismissed[n.id] && (Date.now() - dismissed[n.id]) < 20*3600000){ box.style.display='none'; return false; }
  // A 'care' nudge used to paint itself onto a tinted fill so it would feel softer. Content never
  // sits on a tint here: the card is opaque like every other card, and the warmth is in the words.
  // Stacked, not side by side: these labels are whole phrases ("Open my fuel plan"), and two of them
  // sharing a row means the longer one wraps mid-phrase inside a 50pt button. Full width each.
  // Grey on purpose: Home's one blue button is the hero's.
  const btns = (n.actions||[]).map(a => '<button class="btn" onclick="'+a.onclick+'">'+a.label+'</button>').join('');
  box.innerHTML =
    '<div class="card home-card">'+
      '<div class="eyebrow">'+n.eyebrow+'</div>'+
      '<div class="card-body"'+(btns?'':' style="margin-bottom:0"')+'>'+n.text+'</div>'+
      btns+
    '</div>';
  box.style.display = 'block';
  return true;
}
// ONE THING NOTICED, AT MOST. The first of these with something to say is the only one drawn. Dismissing
// it leaves the space empty rather than dealing the next card. On a Sunday the rest card has it, unless there
// is something to say about how they are.
function renderHomeNoticing(slot){
  ['sabbath-card','tester-setup-card','home-nudge','weekly-checkin','home-insight','ai-morning-card'].forEach(id => {
    const el = document.getElementById(id); if(el) el.style.display = 'none';
  });
  if(slot === undefined) slot = homeSlot();
  const day = (typeof daysInstalled === 'function') ? daysInstalled() : 99;
  const sunday = new Date().getDay() === 0;
  if(renderTesterCard()) return;
  if(renderProactiveNudge(slot, sunday)) return;
  if(sunday){ const rest = document.getElementById('sabbath-card'); if(rest) rest.style.display = 'block'; return; }
  if(day >= 7 && renderWeeklyCheckin()) return;
  if(day >= 4 && renderHomeInsight()) return;
  // Nothing is known on install day, so the coach has nothing to have noticed.
  if(day >= 2 && typeof showAIMorningSentence === 'function') showAIMorningSentence();
}
function renderHomeInsight(){
  const box = document.getElementById('home-insight');
  if(!box) return false;
  const now = Date.now();
  const cutoff = now - 28*86400000; // last 4 weeks
  const dayKey = (ts) => dayKeyOf(ts);

  // Gather per-day signals
  const evenings = ritualLog('totry_evenings').filter(e => e.ts && new Date(e.ts).getTime() >= cutoff);
  const workouts = (ls('totry_workouts')||[]).filter(w => (w.ts||w.date) && new Date(w.ts||w.date).getTime() >= cutoff);
  const checkins = (ls('totry_checkins')||[]).filter(c => c.ts && new Date(c.ts).getTime() >= cutoff);
  const fightLog = (ls('totry_fight_log')||[]).filter(f => f.ts && new Date(f.ts).getTime() >= cutoff);

  const insights = [];

  // 1) Training ↔ evening day-rating. Compare avg rating on workout days vs non-workout days.
  if(evenings.length >= 6 && workouts.length >= 3){
    const workoutDays = new Set(workouts.map(w => dayKey(w.ts||w.date)));
    const trained = evenings.filter(e => workoutDays.has(dayKey(e.ts)) && e.rating);
    const rested = evenings.filter(e => !workoutDays.has(dayKey(e.ts)) && e.rating);
    if(trained.length >= 3 && rested.length >= 3){
      const avgT = trained.reduce((a,e)=>a+e.rating,0)/trained.length;
      const avgR = rested.reduce((a,e)=>a+e.rating,0)/rested.length;
      if(avgT - avgR >= 0.6){
        insights.push('On the days you trained this month, you rated your evenings higher than on the days you didn\u2019t \u2014 about ' + avgT.toFixed(1) + ' versus ' + avgR.toFixed(1) + ' out of 5. Your body seems to be part of how the day feels.');
      }
    }
  }

  // 2) Spiritual check-in ↔ fight wins. Higher spiritual days coincide with more urge wins?
  if(checkins.length >= 6 && fightLog.length >= 4){
    const winDays = new Set(fightLog.filter(f=>f.won).map(f=>dayKey(f.ts)));
    const spiritualOnWinDays = checkins.filter(c => winDays.has(dayKey(c.ts))).map(c=>c.spiritual).filter(Boolean);
    const spiritualOther = checkins.filter(c => !winDays.has(dayKey(c.ts))).map(c=>c.spiritual).filter(Boolean);
    if(spiritualOnWinDays.length >= 3 && spiritualOther.length >= 3){
      const a = spiritualOnWinDays.reduce((x,y)=>x+y,0)/spiritualOnWinDays.length;
      const b = spiritualOther.reduce((x,y)=>x+y,0)/spiritualOther.length;
      if(a - b >= 1){
        insights.push('On the days you won a fight, your spiritual check-in tended to be higher. Whatever you\u2019re doing on those days \u2014 ' + faithNudgeWords().doing + ' \u2014 it seems to be holding.');
      }
    }
  }

  // 3) A simple observation if not enough for correlations. Never the week's sessions: the woven card says those.
  if(!insights.length){
    const last7Evenings = ritualLog('totry_evenings').filter(e => e.ts && new Date(e.ts).getTime() >= now-7*86400000);
    if(last7Evenings.length >= 4){
      insights.push('You\u2019ve closed ' + last7Evenings.length + ' of the last 7 evenings with a reflection. That habit of honesty with yourself is worth more than it looks.');
    }
  }

  if(!insights.length){ box.style.display = 'none'; return false; }
  // Rotate which insight shows by day so it doesn't feel static.
  const pick = insights[getDayCount() % insights.length];
  box.innerHTML = '<div class="eyebrow">What I\u2019m noticing</div>' +
    '<div class="card-body" style="margin-bottom:0">' + pick + '</div>';
  box.style.display = 'block';
  return true;
}

// Every dated thing the person writes here, whichever part of the app it is in. A new store that holds a
// person's own entries belongs in this list, or somebody who only uses that part reads as gone.
function _wroteTimes(){
  const lists = ['totry_mornings','totry_evenings','totry_examens','totry_journal','totry_checkins','totry_workouts',
  'totry_body','totry_measurements','totry_progress_photos','totry_prayers','totry_practices','totry_rosaries','totry_confessions',
  'totry_masses','totry_sv','totry_letters','totry_promises','totry_reviews','totry_vice_uses','totry_fight_log','totry_moments_won',
  'totry_feelings','totry_feeling_wins','totry_breath_log','totry_impulse_holds','totry_transactions','totry_payments','totry_giving',
  'totry_hunger_log','totry_fast_log','totry_releases','totry_reachouts','totry_wins','totry_poker_sessions','totry_family_contrib',
  'totry_blessings','totry_if_then','totry_relationships','totry_saved_meals','totry_cal_events','totry_bills','totry_assets',
  'totry_subscriptions','totry_finance_goals'];
  const now = Date.now(), out = [];
  const add = x => {
    const t = typeof x === 'number' ? x : !x ? 0 : /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(x).trim()) ? _auKeyMs(x) : new Date(x).getTime();
    if(t > 0 && t <= now) out.push(t);
  };
  // An id is the moment it was written, which a backdated entry's own date is not.
  lists.forEach(k => ritualLog(k).forEach(e => { if(!e) return;
    if(typeof e.id === 'number' && e.id > 1.5e12) add(e.id);
    add(e.ts || e.createdAt || e.created || e.written || e.endTs || e.date);
    add(e.lastContact); add(e.updatedAt); }));
  // A synced run is still a day they showed up. Strava puts a Z on the local clock.
  lsArr('totry_strava_activities').forEach(a => { if(a) add(a.ts || _wallClockZToUtc(a.date)); });
  const map = k => Object.entries(ls(k) || {});
  map('totry_nutlog').forEach(([d, es]) => { if(Array.isArray(es) && es.length){ add(d); es.forEach(e => add(e && e.ts)); } });
  map('totry_water').forEach(([d, ml]) => { if(ml > 0) add(d); });
  map('totry_tgt').forEach(([d, e]) => { if(e) add(e.ts || d); });
  map('totry_read_plans').forEach(([id, e]) => add(e && e.ts));
  Object.values((ls('totry_toolkit') || {}).seen || {}).forEach(add);
  ['totry_values','totry_bible_last_position'].forEach(k => add((ls(k) || {}).ts));
  add((ls('totry_fasting') || {}).startTs);
  const ros = ls('totry_rosary_progress'); if(ros && ros.i > 0) add(ros.date);
  // A night the watch filled in is not something they wrote.
  map('totry_trackers').forEach(([d, e]) => { if(e && (e.sleepQuality > 0 || (e.sleep > 0 && e._sleepSrc !== 'health'))) add(d); });
  lsArr('totry_v').forEach(v => { if(!v) return;
    [v.lastLoss, v.lastWin, v.lastConfirm, v.stageAt, v.cba && v.cba.ts].forEach(add);
    (v.urgelog || []).forEach(e => add(_urgeTs(e)));
    (v.relapseHistory || []).forEach(r => add(r && r.date)); });
  lsArr('totry_h').forEach(h => add(h && h.t));      // ticked by hand; the rest tick themselves
  return out;
}
// When they last wrote anything at all, in ms; 0 if never.
function lastWroteAnywhere(){ return _wroteTimes().reduce((m, t) => t > m ? t : m, 0); }
// Calendar days since then, or null for somebody who has not started.
function daysSinceWrote(){ const t = lastWroteAnywhere(); return t ? _calDaysSince(t) : null; }
// The same days once it is long enough to welcome someone back, who had made a start; else 0.
function welcomeBackDays(){
  const days = daysSinceWrote();
  return (days >= 3 && new Set(_wroteTimes().map(t => dayKeyOf(t))).size >= 3) ? days : 0;
}
// How long it has been, in words. Never a count of the days they missed.
function _awayWords(days){ return days >= 21 ? 'a while' : days >= 7 ? 'a week or more' : 'a few days'; }
function renderTodayForYou(slot){
  // The switch that marks a day as low lives in the fold, from day 4.
  const lowRow = document.getElementById('home-low-day');
  if(lowRow) lowRow.style.display = ((typeof daysInstalled==='function') ? daysInstalled() : 99) >= 4 ? '' : 'none';
  const lowBox = document.getElementById('tfy-low-toggle');
  if(lowBox) lowBox.checked = isLowEnergyToday();

  const card = document.getElementById('today-for-you');
  if(!card) return;
  if(slot === undefined) slot = homeSlot();
  if(slot !== 'back' && slot !== 'low'){ card.style.display = 'none'; return; }
  const name = (ls('totry_name') || '').trim();
  const first = name ? name.split(' ')[0] : '';
  const msgEl = card.querySelector('#tfy-message');
  const actEl = card.querySelector('#tfy-action');
  const eyebrowEl = card.querySelector('#tfy-eyebrow');

  if(slot === 'back'){
    const days = welcomeBackDays();
    if(eyebrowEl) eyebrowEl.textContent = 'Welcome back';
    if(msgEl) msgEl.textContent = (first ? first + ', it' : 'It') + '\u2019s good to see you.';
    if(actEl) actEl.innerHTML =
      '<p class="card-body">It\u2019s been ' + _awayWords(days) + ', and that\u2019s alright. There\u2019s nothing to catch up on. One small thing is plenty.</p>' +
      '<button class="btn" onclick="go(&apos;coach&apos;)">Pick up where we left off</button>';
  } else {
    const lines = [
      'Some days, showing up is the whole victory.',
      'You opened the app. On a hard day, that counts.',
      'No pressure today. Just one small thing, if you can.',
      'Rest is not failure. Be kind to yourself today.'
    ];
    const line = lines[getDayCount() % lines.length];
    if(eyebrowEl) eyebrowEl.textContent = 'Today, gently';
    if(msgEl) msgEl.textContent = first ? first + ', ' + line.charAt(0).toLowerCase() + line.slice(1) : line;
    // openMyBook(), not the Bible tab: the card is offered to every tradition, and so is the label.
    if(actEl) actEl.innerHTML = '<button class="btn" onclick="openMyBook()">Read ' +
      ((typeof faithWordPhrase==='function') ? faithWordPhrase() : 'a word') + '</button>';
  }
  card.style.display = 'block';
}

function renderHomeQuickWins(){
  const wrap = document.getElementById('home-quickwin-wrap');
  const list = document.getElementById('home-quickwin-list');
  if(!wrap || !list) return;
  loadV();
  if(!vices || !vices.length){ wrap.style.display = 'none'; return; }
  wrap.style.display = 'block';
  list.innerHTML = vices.map((v, i) => {
    if(v.kind === 'letgo'){
      // A letting-go struggle: healing stat + the grief door, never "clean days" / the substance flow.
      // TWO SCREENS, ONE PERSON, TWO NUMBERS. This rolled its own elapsed-24h arithmetic while
      // getLifeState().letGoDays — read by the woven row directly ABOVE this one on the same
      // screen — is `_calDaysSince(startDate) + 1`. Measured: Home said "day 9 of letting go"
      // where the row above it said "letting go, day 11". Same convention now.
      const lgDays = (v.startDate && typeof _calDaysSince==='function')
        ? _calDaysSince(v.startDate) + 1
        : (v.startDate ? Math.floor((Date.now()-new Date(v.startDate).getTime())/86400000) : 0);
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0' + (i>0?';border-top:1px solid var(--bd)':'') + '">' +
        '<div style="min-width:0;flex:1"><div style="font-size:var(--t-base);color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + v.n.replace(/</g,'&lt;') + '</div>' +
        '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);margin-top:2px">day ' + lgDays + ' of letting go</div></div>' +
        '<button class="btn subtle" onclick="openLettingGo()" style="width:auto;padding:8px 14px;flex-shrink:0">Feeling the pull?</button>' +
      '</div>';
    }
    const moderate = v.mode === 'moderate';
    // A watch-mode vice has no streak and no limit — the honest stat is simply what they logged.
    const watching = (typeof viceMode==='function') && viceMode(v) === 'watch';
    // Honest stat: clean-day streak since last slip + lifetime wins + slips. Updates whether you
    // log a win OR a loss, for every vice. (Moderation-mode vices show their within-limit count.)
    let stat;
    if(watching){
      const _wk = Date.now() - 7*86400000;
      const _n = (ls('totry_vice_uses')||[]).filter(u=>u && u.v===v.n && u.ts && new Date(u.ts).getTime() >= _wk)
                   .reduce((a,u)=>a+(parseInt(u.qty,10)||1),0);
      stat = _n ? (_n + ' logged this week') : 'watching \u00b7 nothing logged this week';
    } else if(moderate){
      stat = (v.modWithin||0) + ' times within limit';
    } else {
      // AND THE HEADLINE NUMBER OF THE WHOLE PILLAR. Elapsed 24-hour blocks, where every other
      // surface counts CALENDAR days through viceCleanDays -> _calDaysSince. The divergence
      // depends on the HOUR the person named the fight, which is why it is invisible to anyone
      // testing in the morning: named at 09:00 the two agree; named at 21:00 Home reads one
      // LOWER than the Fight card, every day, for as long as the streak lasts. A 41-day streak
      // read 40 on Home. `_calDaysSince`'s own comment says why it exists — a backdated start
      // parses as UTC midnight and reads a day short every morning in Australia.
      const cleanDays = (typeof viceCleanDays==='function')
        ? viceCleanDays(v)
        : (v.startDate ? Math.floor((Date.now() - new Date(v.startDate).getTime())/86400000) : 0);
      const wins = v.w||0;
      const slips = v.relapseCount||0;
      const bits = [cleanDays ? cleanDays + 'd clean' : 'day one'];
      if(wins) bits.push(wins + (wins===1?' win':' wins'));
      if(slips) bits.push(slips + (slips===1?' slip':' slips'));
      stat = bits.join(' · ');
    }
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0' + (i>0?';border-top:1px solid var(--bd)':'') + '">' +
      '<div style="min-width:0;flex:1"><div style="font-size:var(--t-base);color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + v.n.replace(/</g,'&lt;') + '</div>' +
      '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);margin-top:2px">' + stat + '</div></div>' +
      // Primary: open the real urge-support flow (the whole point — you're going THROUGH it now)
      '<button class="btn" onclick="fightVice(' + i + ')" style="width:auto;padding:8px 14px;font-size:var(--t-sm);background:var(--re-bg);color:var(--re);flex-shrink:0">I\'m feeling it</button>' +
    '</div>';
  }).join('');
}

