
// ═══════════════════════════════════════════════════
// PASS 3: HAPTIC FEEDBACK + POLISH HELPERS
// ═══════════════════════════════════════════════════
function haptic(pattern){
  // pattern can be: 'tap', 'success', 'warning', 'celebrate', 'light', 'tick', 'alert'
  //
  // AND IT CAN BE TURNED OFF. Until v600 there was no switch anywhere in the app, which was
  // survivable while every haptic was a single tap on a deliberate action. The breath now paces a
  // phase with a tick a second, and a repeating cue is exactly the kind of thing that has to be
  // refusable: this app's own rule is quiet by default and never overbearing, and some people
  // cannot have a phone buzzing against them while they are trying to settle. Settings ->
  // Preferences -> Feel. Absent means ON, so nobody has to go and switch it on to get what they
  // already had.
  try{ if(typeof ls==='function' && ls('totry_haptics')==='off') return; }catch(_){}
  //
  // EVERY HAPTIC IN THIS APP WAS DEAD ON IPHONE. The only path was navigator.vibrate — the Vibration
  // API, which WebKit has never implemented and Apple has never shipped. So `if(!navigator.vibrate)
  // return;` was an unconditional early return on every iOS device: the Feeling Door, the breath work,
  // every confirmation and every threshold moment silently had no physical feedback, on the one platform
  // whose haptics are the best in the industry. It cost nothing and it never fired.
  //
  // Native gets the real Taptic Engine. This is one of the things wrapping genuinely unlocks: a PWA on
  // iOS cannot vibrate at all, by any means.
  try{
    const H = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics) || null;
    if(H && typeof isNativeApp==='function' && isNativeApp()){
      // Mapped by MEANING, not by mimicking the old millisecond patterns: iOS haptics are designed
      // types, and a "success" tap should feel like the system's success, not like a buzz of the same
      // length. Fire-and-forget — a haptic must never block or throw into a tap handler.
      // 'alert' = the end-of-set buzz: "rest is over, go". Two firm taps, matching the
      // buzz-pause-buzz rhythm the web path has always had. Deliberately NOT notification(WARNING) --
      // on iOS that reads as "something went wrong", and a finished rest timer is a go signal.
      // 'tick' = the pacing cue, the softest thing iOS has — the picker-wheel detent, not a buzz.
      // A phase's onset gets an impact; the seconds inside it get these, so a count can be FELT
      // with your eyes shut. impact(LIGHT) was too heavy to repeat once a second.
      //
      // AND IT MUST BE PRIMED FIRST, OR IT DOES NOTHING AT ALL. The plugin's own selectionChanged
      // is guarded by "if let generator = self.selectionFeedbackGenerator" — see
      // node_modules/@capacitor/haptics/ios/Sources/HapticsPlugin/Haptics.swift, and note that the
      // braces are described rather than quoted here because test/harness.js extracts a function by
      // naive brace matching and does not skip comments; quoting that line broke every test in the
      // file with "unbalanced braces extracting: haptic".
      // selectionFeedbackGenerator is nil until selectionStart() has created it, so an unprimed
      // selectionChanged() is a silent no-op. v600 shipped exactly that: every pacing tick in the
      // breath, and the onset cue of every HOLD phase, called straight into nothing on a real
      // iPhone — the whole point of the work, dead on the only platform that has a Taptic Engine.
      // The fallback below could never save it either, because the method EXISTS; it just does not
      // fire. And the test that was supposed to guard this asserted that we CALL selectionChanged,
      // which was true the entire time. Assert the effect, not the call.
      //
      // 'tickStart'/'tickEnd' are the generator's real lifecycle. A caller that ticks repeatedly
      // (the breath) brackets its run with them, so the engine is primed and kept warm for the
      // whole phase and released afterwards rather than held for the life of the app. A one-off
      // tick from anywhere else still works: it primes lazily and leaves the generator in place.
      if(pattern==='tickStart'){ if(typeof H.selectionStart==='function'){ H.selectionStart(); haptic._sel = true; } }
      else if(pattern==='tickEnd'){ if(typeof H.selectionEnd==='function'){ H.selectionEnd(); haptic._sel = false; } }
      else if(pattern==='tick'){
        if(typeof H.selectionChanged==='function'){
          if(!haptic._sel && typeof H.selectionStart==='function'){ H.selectionStart(); haptic._sel = true; }
          H.selectionChanged();
        } else H.impact({ style:'LIGHT' });
      }
      else if(pattern==='alert'){ H.impact({ style:'HEAVY' }); setTimeout(function(){ try{ H.impact({ style:'HEAVY' }); }catch(_){ } }, 140); }
      else if(pattern==='success' || pattern==='celebrate'){ H.notification({ type:'SUCCESS' }); }
      else if(pattern==='warning'){ H.notification({ type:'WARNING' }); }
      else if(pattern==='light'){ H.impact({ style:'LIGHT' }); }
      else { H.impact({ style:'MEDIUM' }); }   // 'tap' and anything unrecognised
      return;
    }
  }catch(_){ /* fall through to the web path */ }
  if(!navigator.vibrate)return;
  const patterns={
    tap: [10],
    success: [30, 30, 60],
    warning: [60],
    celebrate: [40, 80, 40, 80, 80],
    alert: [200, 100, 200],
    light: [5],
    tick: [3],
    tickStart: [],                 // the web has no generator to prime — these are native-only
    tickEnd: []
  };
  navigator.vibrate(patterns[pattern]||[10]);
}

// Empty state helper - generates clean empty state HTML
// emptyState(icon, title, desc, ctaText, ctaAction) lived here and was called ZERO times, while 60
// empty states were hand-rolled inline across 44 different style signatures. A helper describing a
// system nobody adopted is worse than none: it reads as though empty states are systematised.
// The .empty-state CSS it built remains for an icon+title+CTA block; .empty-note is the small muted
// centred variant that 35 of those 60 were approximating, and they now share it.

// Streak freezes - mark days as "rest" so sober streak doesn\'t break
function getFreezes(){return ls('totry_freezes')||[];}
function addFreeze(reason){
  const freezes=getFreezes();
  const today=dayKeyOf();
  if(!freezes.find(f=>dayKeyNorm(f.date)===today)){
    freezes.unshift({date:today,ts:new Date().toISOString(),reason:reason||'rest'});
    ls('totry_freezes',freezes.slice(0,90));
    showToast('Freeze used','Your streak is protected today. Rest fully.');
    haptic('light');
  }
}


// ═══════════════════════════════════════════════════
// PASS 4: "I NEED TO TALK" + WEEKLY SYNTHESIS
// ═══════════════════════════════════════════════════
function openNeedTalk(){
  haptic('tap');
  go('coach');
  // Just land them in Coach cleanly — the page already greets them. No overlay toast
  // (it was rendering huge mid-screen as the keyboard animated up).
  const input=document.getElementById('coach-in');
  if(input) setTimeout(()=>input.focus(), 300);
}

// ── FLOATING HELP — two-tap path to SOS or Coach from anywhere ──
// openFloatingHelp() lived here — an alternative "two-tap path to SOS or Coach from anywhere".
// The live path won: the floating button (#need-talk-btn) calls orbTap() into the Feeling Door, and
// openNeedTalk() covers the talk-to-someone case. Never referenced once.


// Picks vice (or auto-skips if only one) then routes to SOS intervention

// ── WEEKLY SYNTHESIS (auto-generated Sunday) ──
async function generateWeeklySynthesis(){
  const today=new Date();
  const isSunday=today.getDay()===0;
  const lastSynthesis=ls('totry_last_synthesis');
  const thisWeekKey=getWeekKey(today);
  
  // Generate fresh each week regardless of day, but only SHOW the modal on Sunday morning
  if(lastSynthesis===thisWeekKey){
    // Already generated — maybe show again if Sunday and not seen this week
    if(isSunday){
      const shownKey = 'totry_synthesis_shown_' + thisWeekKey;
      if(!ls(shownKey)){
        const syntheses = ls('totry_syntheses') || [];
        const existing = syntheses.find(s => s.weekKey === thisWeekKey && s.type !== 'weekly_checkin');
        // Marked as shown only once it is on the screen: a read that met a busy Home waits for the next one.
        if(existing && _homeIsClear()){ showWeeklySynthesisModal(existing); ls(shownKey, true); }
      }
    }
    return;
  }
  
  if(window.__synthesisBusy) return;            // two quick visits to Home must not both ask
  window.__synthesisBusy = true;
  const t0 = Date.now();
  try{
  await onDeviceKnown();
  // Silent, because nobody asked, and placed BELOW the show-an-existing-one branch above on purpose: a
  // synthesis already written is the person's own stored data, and hiding it would be taking it away.
  if(!aiTextReady('synthesis')) return;

  // Don't retry on every tab switch if it failed: once a session, and once a day where the phone is what failed.
  const dayNow = dayKeyOf(today);
  if(window.__synthesisAttempted === thisWeekKey || ls('totry_synthesis_tried') === dayNow) return;
  
  // Gather week's data — much richer now
  const sevenDaysAgo=new Date(today.getTime()-7*86400000);
  const journal=safeJournal().filter(j=>new Date(j.ts)>=sevenDaysAgo);
  const evenings=ritualLog('totry_evenings').filter(e=>new Date(e.ts)>=sevenDaysAgo);
  const workouts=(ls('totry_workouts')||[]).filter(w=>new Date(w.ts||w.date)>=sevenDaysAgo);
  const _allCheckins=(ls('totry_checkins')||[]).filter(c=>new Date(c.ts)>=sevenDaysAgo);
  // Only the mood rows carry physical/emotional/spiritual. The morning sleep tap writes {kind:'sleep',
  // scores:{…}} into the same store, and averaging across both produced NaN.
  const checkins=_allCheckins.filter(c=>c && c.physical!=null && c.emotional!=null && c.spiritual!=null);
  const examens=(ls('totry_examens')||[]).filter(e=>new Date(e.ts)>=sevenDaysAgo);
  const prayers=(ls('totry_prayers')||[]).filter(p=>new Date(p.createdAt)>=sevenDaysAgo);
  const answeredPrayers=prayers.filter(p=>p.status==='answered');
  loadV();
  const recentWins=vices.flatMap(v=>(v.lastWin&&new Date(v.lastWin)>=sevenDaysAgo)?[v.n]:[]);
  const fightLog=(ls('totry_fight_log')||[]).filter(f=>new Date(f.ts)>=sevenDaysAgo);
  const wonFights=fightLog.filter(f=>f.won).length;
  const transactions=(ls('totry_transactions')||[]).filter(t=>new Date(t.ts)>=sevenDaysAgo);
  const spentThisWeek=transactions.filter(t=>t.type==='expense').reduce((a,t)=>a+t.amount,0);
  const earnedThisWeek=transactions.filter(t=>t.type==='income').reduce((a,t)=>a+t.amount,0);

  // A "week reflected" needs a week actually lived. Without this gate a BRAND-NEW account (every
  // array empty) generated an "empty week" lament — "a week of stillness… no workouts, journals or
  // prayers… this depletion is spiritual and mental" — and auto-popped it as the FIRST thing a
  // person sees after onboarding. A coach mourning your inactivity thirty seconds after you arrive.
  // Require the account to be about a week old AND to have a few real entries before reflecting.
  const _synthDayCount = (typeof getDayCount==='function') ? getDayCount() : 99;
  const _synthActivity = journal.length + evenings.length + workouts.length + checkins.length + examens.length + prayers.length + fightLog.length + transactions.length;
  if(_synthDayCount < 7 || _synthActivity < 3){ return; }

  // Calc avg ratings if evenings exist
  let avgRating = null;
  if(evenings.length){
    avgRating = (evenings.reduce((s,e)=>s+(e.rating||0),0)/evenings.length).toFixed(1);
  }
  
  let summary='Week summary:\n';
  // Open from the shared nervous system so the synthesis's snapshot agrees with what the coach
  // sees — one truth across the app. The 4-week trend below adds the historical depth synthesis needs.
  try{ if(typeof getLifeState==='function'){ const ls0=getLifeState(); if(ls0&&ls0.brief) summary += 'Current state (shared with coach):\n'+ls0.brief+'\n\n'; } }catch(_){}
  // Rich training picture: cardio + strength, distance, minutes, calories — not just a count.
  const wstats = (typeof getUnifiedWeekStats === 'function') ? getUnifiedWeekStats() : null;
  if(wstats && wstats.sessions){
    summary+='Training: '+wstats.sessions+' sessions ('+wstats.strengthCount+' strength, '+wstats.cardioCount+' cardio)';
    const tb=[];
    if(wstats.totalMinutes) tb.push(wstats.totalMinutes+' min');
    if(wstats.totalVolumeKg) tb.push(wstats.totalVolumeKg.toLocaleString()+'kg lifted');
    if(wstats.totalDistanceKm) tb.push(wstats.totalDistanceM != null ? dFmt(wstats.totalDistanceM) : (wstats.totalDistanceKm+'km'));
    // Gentle mode is numbers off. lifeStateBrief already gates its calorie lines this way; this
    // builder was written separately and never got the guard, so the Sunday reflection handed the
    // model a calorie total for someone who asked never to see one — and it read it back.
    if(wstats.totalCalories && !(typeof nutGentle==='function' && nutGentle())) tb.push(wstats.totalCalories+' cal burned');
    if(tb.length) summary+=' — '+tb.join(', ');
    summary+='\n';
  } else {
    summary+='Workouts: '+workouts.length+'\n';
  }
  summary+='Journal entries: '+journal.length+'\n';
  summary+='Evening reflections: '+evenings.length+'\n';
  summary+='Nightly reviews completed'+(typeof _examenNoun==='function' ? ' (their tradition calls it '+_examenNoun()+')' : '')+': '+examens.length+'\n';
  summary+='Prayers added: '+prayers.length+' (answered: '+answeredPrayers.length+')\n';
  summary+='Fight wins: '+wonFights+'/'+fightLog.length+'\n';
  if(avgRating) summary+='Avg day rating: '+avgRating+'/5\n';
  if(transactions.length) summary+='Money: '+curSym()+_moneyG(earnedThisWeek)+' in / '+curSym()+_moneyG(spentThisWeek)+' out\n';
  if(checkins.length){
    const avgPhys=checkins.reduce((s,c)=>s+c.physical,0)/checkins.length;
    const avgEmot=checkins.reduce((s,c)=>s+c.emotional,0)/checkins.length;
    const avgSpir=checkins.reduce((s,c)=>s+c.spiritual,0)/checkins.length;
    summary+='Avg state: P'+avgPhys.toFixed(1)+'/E'+avgEmot.toFixed(1)+'/S'+avgSpir.toFixed(1)+'\n';
  }
  if(journal.length){
    summary+='\nRecent journal themes:\n'+journal.slice(0,3).map(j=>'- '+String(j&&j.text||'').slice(0,100)).join('\n');
  }

  // ── 4-WEEK COMPARATIVE CONTEXT ──────────────────────────────────────────────
  // A coach doesn't react to one week in isolation — they see the trend and the
  // turn. We build the three prior weeks the same way and hand the model deltas so
  // it can say "your training held but your reflection went quiet" instead of just
  // reciting this week's totals. This is what separates diagnosis from a summary.
  const weekBucket = (startAgo, endAgo) => {
    const lo = today.getTime() - startAgo*86400000;
    const hi = today.getTime() - endAgo*86400000;
    const inWin = ts => { const t = new Date(ts).getTime(); return !isNaN(t) && t >= lo && t < hi; };
    const wo = (ls('totry_workouts')||[]).filter(w => inWin(w.ts||w.date));
    const ev = ritualLog('totry_evenings').filter(e => inWin(e.ts));
    const jo = safeJournal().filter(j => inWin(j.ts));
    const ex = (ls('totry_examens')||[]).filter(e => inWin(e.ts));
    const ci = (ls('totry_checkins')||[]).filter(c => inWin(c.ts));
    const fl = (ls('totry_fight_log')||[]).filter(f => inWin(f.ts));
    const avg = (arr,f) => arr.length ? (arr.reduce((a,x)=>a+(f(x)||0),0)/arr.length) : null;
    return {
      workouts: wo.length,
      reflections: ev.length + jo.length,
      examens: ex.length,
      fightWins: fl.filter(f=>f.won).length,
      fightTotal: fl.length,
      rating: avg(ev, e=>e.rating),
      spiritual: avg(ci, c=>c.spiritual),
      physical: avg(ci, c=>c.physical),
      emotional: avg(ci, c=>c.emotional)
    };
  };
  const w0 = weekBucket(7, 0);     // this week
  const w1 = weekBucket(14, 7);    // last week
  const w2 = weekBucket(21, 14);
  const w3 = weekBucket(28, 21);
  const fmtN = v => (v==null ? '—' : (Math.round(v*10)/10));
  let trend = '\n4-week trend (oldest → newest, this week last):\n';
  trend += 'Workouts/wk: '+[w3,w2,w1,w0].map(w=>w.workouts).join(' → ')+'\n';
  trend += 'Reflections/wk: '+[w3,w2,w1,w0].map(w=>w.reflections).join(' → ')+'\n';
  trend += 'Nightly reviews/wk: '+[w3,w2,w1,w0].map(w=>w.examens).join(' → ')+'\n';
  trend += 'Fight wins/wk: '+[w3,w2,w1,w0].map(w=>w.fightWins+'/'+w.fightTotal).join(' → ')+'\n';
  trend += 'Avg day rating: '+[w3,w2,w1,w0].map(w=>fmtN(w.rating)).join(' → ')+'\n';
  trend += 'Spiritual check-in: '+[w3,w2,w1,w0].map(w=>fmtN(w.spiritual)).join(' → ')+'\n';
  trend += 'Physical check-in: '+[w3,w2,w1,w0].map(w=>fmtN(w.physical)).join(' → ')+'\n';
  trend += 'Emotional check-in: '+[w3,w2,w1,w0].map(w=>fmtN(w.emotional)).join(' → ')+'\n';
  summary += trend;
  
    const onPhone = onDeviceAllowed();
    const prompt=_synthesisPrompt(summary, false);
    // brotherSys() carries sexNote() and faithVoiceNote(), so this read never calls a woman brother or
    // speaks Christian framing to a Muslim or secular person.
    const sys=(typeof brotherSys==='function'?brotherSys():'')+surfaceSysTail('synthesis');
    const meta={};
    let response=await onDeviceBackground(function(){
      return api(sys,[],prompt,800,{ quiet:true, onDevice: _onDeviceOpt('synthesis', null, function(){ return _synthesisPrompt(summary, true); }), meta:meta });
    });
    if(meta.waiting) return null;
    // The phone's numbers have to be the app's, or a provider writes it, or nobody does. Not where the journal
    // names a reason and a plan: that read is kept, and the net below puts a number under it.
    const said = journal.slice(0,3).map(j=>String(j&&j.text||'')).filter(Boolean).join(' ');
    const stacked = !!_netted(said, '');
    if(response && meta.byPhone && !stacked && !_phoneWordsOk(response, summary, 10))
      response = aiConsent()==='on' ? await api(sys,[],prompt,800,{ quiet:true, meta:meta }) : '';
    if(response&&response.trim()){
      // THE NET, 9 Oct 2026. Three journal rows go into this prompt verbatim and the reply is
      // persisted AND shown in a modal, with no net on it. The net reads the FULL j.text, not the
      // 100-character slice the prompt uses — an adversarial pass measured a disclosure that the
      // full text catches and the slice loses.
      let _resp = response.trim();
      try{ if(typeof _netted === 'function')
        _resp = _netted(journal.slice(0,3).map(j=>String(j&&j.text||'')).filter(Boolean).join(' '), _resp, false, meta); }catch(_){ }
      const synthesis = {
        weekKey:thisWeekKey,
        date:dayKeyOf(today),
        text:_resp,
        ts:new Date().toISOString(),
        stats: {
          workouts: workouts.length,
          journal: journal.length,
          evenings: evenings.length,
          examens: examens.length,
          prayers: prayers.length,
          answeredPrayers: answeredPrayers.length,
          wins: wonFights,
          fights: fightLog.length,
          avgRating: avgRating,
          spent: Math.round(spentThisWeek),
          earned: Math.round(earnedThisWeek)
        }
      };
      if(meta.byPhone) synthesis.ph = meta.noProvider ? 'np' : 'p';      // so its line is drawn wherever it is read
      const syntheses=ls('totry_syntheses')||[];
      syntheses.unshift(synthesis);
      ls('totry_syntheses',syntheses.slice(0,52));
      ls('totry_last_synthesis',thisWeekKey);
      
      // On a Sunday it opens, but never over something they are doing: it lands many seconds after Home.
      if(isSunday){
        const shownKey = 'totry_synthesis_shown_' + thisWeekKey;
        if(!ls(shownKey) && _homeIsClear()){
          showWeeklySynthesisModal(synthesis);
          ls(shownKey, true);
        }
      }
      window.__synthesisAttempted = thisWeekKey;
      return _resp;   // the caller gets the netted copy too, not the raw one
    }
    // Stopped because the app was away, or switched off meanwhile: not a try that failed.
    if(onDeviceWasAway(t0) || !aiTextReady('synthesis')) return null;
    window.__synthesisAttempted = thisWeekKey;
    if(onPhone) ls('totry_synthesis_tried', dayNow);
  }catch(e){
    window.__synthesisAttempted = thisWeekKey;
    console.error('Synthesis failed:',e);
  }finally{
    window.__synthesisBusy = false;
  }
  return null;
}
// The weekly read's message. A phone is asked for a shorter one: its window is small, and a read cut off
// halfway is worse than a short one.
function _synthesisPrompt(summary, phone){
  return 'You are looking at one person\'s week across their whole life — body, mind, and soul — plus how the last 4 weeks have trended. Write a warm, honest reflection under '+(phone ? '200' : '280')+' words that does what a real coach does and no tracking app can:\n\n1. Name the TURN in the trend — what changed this week versus the weeks before (a stream that rose, fell, or went quiet).\n2. Connect ACROSS domains causally. If training stalled the same week reflection or the evening check-in went quiet, say the depletion is spiritual/mental, not physical. If fight-wins rose alongside spiritual check-ins, name that their inner life (their prayer, practice, or reflection) is holding the fight. Look for these links explicitly — they are the whole point.\n3. Celebrate one specific win with its real number.\n4. End with ONE thing to focus on next week, grounded in what you diagnosed — not generic advice.\n\nSpeak as their mentor, not a dashboard. Plain, grounded, faith-aware without being preachy. Their week and trend:\n'+summary;
}
// Is the person on Home with nothing open over it? A read nobody asked for opens only then.
function _homeIsClear(){
  try{
    const tab = document.getElementById('tab-home');
    if(document.visibilityState === 'hidden' || !tab || !tab.classList.contains('active')) return false;
    if(document.querySelector('.modal-bg.open,.companion-overlay.open,.feel-door.open,.sos-overlay.open,.breath-overlay,.totry-release-ov,.tm-overlay,#rosary-overlay,' +
      '[aria-label="Urgent: real people you can contact right now"]')) return false;
    return !['auth-container', 'onboard', 'app-lock'].some(function(id){
      const el = document.getElementById(id);
      return !!el && getComputedStyle(el).display !== 'none';
    });
  }catch(_){ return false; }
}

function showWeeklySynthesisModal(synthesis){
  if(!synthesis) return;
  const s = synthesis.stats || {};
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  
  const statRows = [];
  if(s.workouts > 0) statRows.push({label:'Trained', value: s.workouts + ' session' + (s.workouts===1?'':'s')});
  if(s.evenings > 0) statRows.push({label:'Evenings reflected', value: s.evenings + '/7'});
  if(s.examens > 0) statRows.push({label:_examenCountLabel(), value: s.examens});
  if(s.fights > 0) statRows.push({label:'Fights won', value: s.wins + '/' + s.fights});
  if(s.prayers > 0){ const pr = _prayersAddedRow(s.prayers, s.answeredPrayers); statRows.push({label:pr[0], value: pr[1]}); }
  if(s.avgRating) statRows.push({label:'Avg day rating', value: s.avgRating + '/5'});
  if(s.spent || s.earned) statRows.push({label:'Money', value: curSym() + _moneyG(s.earned) + ' in / '+curSym() + _moneyG(s.spent) + ' out'});
  
  const statsHtml = statRows.length ?
    '<div style="background:var(--bg3);border-radius:var(--rm);padding:12px;margin-bottom:14px">' +
      '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px">Your week in numbers</div>' +
      statRows.map(r => '<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--bd);font-size:var(--t-sm)"><span style="color:var(--tx3)">' + r.label + '</span><span style="font-family:var(--font-text);color:var(--tx)">' + r.value + '</span></div>').join('') +
    '</div>' : '';
  
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:4px">Sunday · Week ending ' + synthesis.date + '</div>' +
    '<h3 style="margin-bottom:4px">Your week, reflected</h3>' +
    '<p style="font-size:var(--t-cap);color:var(--tx3);margin-bottom:14px;font-style:italic">From your coach. Take a minute with this.</p>' +
    statsHtml +
    '<div style="font-family:var(--font-serif);font-size:var(--t-base);color:var(--tx);line-height:1.75;font-style:italic;background:var(--go-bg);border-left:3px solid var(--go);padding:14px;border-radius:0 10px 10px 0;margin-bottom:14px" class="synth-said">' + _escFew(String(synthesis.text || '')).replace(/\n/g, '<br>') + '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  onDeviceNoteInto(m.querySelector('.synth-said'), { byPhone: !!synthesis.ph, noProvider: synthesis.ph === 'np' });
  document.body.appendChild(m);
}

function getWeekKey(date){
  const d=new Date(date);
  d.setHours(0,0,0,0);
  d.setDate(d.getDate()-d.getDay()); // Sunday start
  // OPAQUE KEY, NOT A DATE. Only ever compared with another getWeekKey() result — never parsed back
  // and never displayed — so the UTC shift here is consistent with itself. Deliberately NOT switched
  // to _todayLocalISO with the other sites: that would orphan every week key already stored.
  return d.toISOString().split('T')[0];
}

// ── YEAR IN REVIEW ────────────────────────────────────────────
// Computes a full year retrospective. Manual trigger from Settings
// + auto-prompts in last 5 days of December if not yet seen for the year.
function computeYearInReview(year){
  year = year || new Date().getFullYear();
  const yearStart = new Date(year, 0, 1).getTime();
  const yearEnd = new Date(year + 1, 0, 1).getTime();
  
  const inYear = ts => {
    if(!ts) return false;
    const t = typeof ts === 'string' ? new Date(ts).getTime() : ts;
    return t >= yearStart && t < yearEnd;
  };
  
  // Days "tried" = days with any activity (journal/evening/workout/morning logged)
  const allActivityDates = new Set();
  (ls('totry_journal')||[]).forEach(j => { if(inYear(j.ts)) allActivityDates.add(dayKeyOf(j.ts)); });
  ritualLog('totry_evenings').forEach(e => { if(inYear(e.ts)) allActivityDates.add(dayKeyOf(e.ts)); });
  ritualLog('totry_mornings').forEach(m => { if(inYear(m.ts || m.createdAt)) allActivityDates.add(dayKeyOf(m.ts || m.createdAt)); });
  (ls('totry_workouts')||[]).forEach(w => { if(inYear(w.ts)) allActivityDates.add(dayKeyOf(w.ts)); });
  (ls('totry_examens')||[]).forEach(e => { if(inYear(e.ts)) allActivityDates.add(dayKeyOf(e.ts)); });
  
  // Fight wins
  loadV();
  const fightLog = (ls('totry_fight_log')||[]).filter(f => inYear(f.ts));
  const totalWins = fightLog.filter(f => f.won).length;
  const totalFights = fightLog.length;
  
  // Workouts
  const workouts = (ls('totry_workouts')||[]).filter(w => inYear(w.ts));
  const totalVolume = workouts.reduce((s, w) => s + (w.volume || 0), 0);
  
  // Money: vice savings + transactions
  // One source for "money saved from vices" — the same one the Money tab uses. See totalReclaimed().
  const viceSavings = (typeof totalReclaimed === 'function')
    ? totalReclaimed()
    : (ls('totry_vice_savings_log')||[]).filter(e => inYear(e.ts)).reduce((s, e) => s + (e.amount || 0), 0);
  const transactions = (ls('totry_transactions')||[]).filter(t => inYear(t.ts));
  const yearIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const yearExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  
  // Prayers
  const prayers = (ls('totry_prayers')||[]).filter(p => inYear(p.createdAt));
  const answered = prayers.filter(p => p.status === 'answered').length;
  
  // Saved verses
  const savedVerses = (ls('totry_sv')||[]).length; // Not date-filterable (no ts on legacy)
  
  // Longest streak across all vices
  let longestStreak = 0;
  vices.forEach(v => {
    const cur = viceCleanDays(v);
    if(cur > longestStreak) longestStreak = cur;
    // Check relapse history for longest past streak
    if(v.relapseHistory){
      v.relapseHistory.forEach(r => {
        if(r.streakLength > longestStreak) longestStreak = r.streakLength;
      });
    }
  });
  
  // Weight change
  const bodyEntries = (ls('totry_body')||[]).filter(b => inYear(b.ts || b.date));
  let weightChange = null;
  if(bodyEntries.length >= 2){
    weightChange = Math.round((bodyEntries[0].weight - bodyEntries[bodyEntries.length-1].weight) * 10) / 10;
  }
  
  // PRs set this year (we can't tell exactly, but count distinct exercises)
  const prs = ls('totry_prs') || {};
  const prCount = Object.keys(prs).filter(n => !(prs[n] && prs[n].first)).length;   // a first figure is not a record yet
  
  // Reviews + examens
  const reviews = (ls('totry_reviews')||[]).filter(r => inYear(r.ts)).length;
  const examens = (ls('totry_examens')||[]).filter(e => inYear(e.ts)).length;
  
  return {
    year,
    daysTried: allActivityDates.size,
    totalWins,
    totalFights,
    workouts: workouts.length,
    totalVolume: Math.round(totalVolume),
    viceSavings: Math.round(viceSavings),
    yearIncome: Math.round(yearIncome),
    yearExpenses: Math.round(yearExpenses),
    netMoney: Math.round(yearIncome - yearExpenses),
    prayers: prayers.length,
    answered,
    savedVerses,
    longestStreak,
    weightChange,
    prCount,
    reviews,
    examens
  };
}

function showYearInReview(year){
  year = year || new Date().getFullYear();
  const stats = computeYearInReview(year);
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  
  // Build the headline stats — only show ones that have data
  const heroStats = [];
  if(stats.daysTried > 0) heroStats.push({big: stats.daysTried, label: 'day' + (stats.daysTried===1?'':'s') + ' you tried'});
  if(stats.totalWins > 0) heroStats.push({big: stats.totalWins, label: 'urge' + (stats.totalWins===1?'':'s') + ' fought and won'});
  if(stats.workouts > 0) heroStats.push({big: stats.workouts, label: 'session' + (stats.workouts===1?'':'s') + ' trained'});
  if(stats.longestStreak > 0) heroStats.push({big: stats.longestStreak, label: 'longest clean streak (days)'});
  
  // Stat tiles, the app's own: the figure in SF Rounded, the words that follow it underneath as a
  // footnote. They were centred Georgia numerals in the tint over 11px caps labels, one of which
  // ("LONGEST CLEAN STREAK (DAYS)") wrapped onto a second line of capitals.
  const heroHtml = heroStats.length ?
    '<div class="ios-stats year-stats">' +
      heroStats.map(h =>
        '<div class="ios-stat">' +
          '<div class="ios-stat-value tint">' + h.big + '</div>' +
          '<div class="ios-stat-note">' + h.label + '</div>' +
        '</div>'
      ).join('') +
    '</div>' : '';
  
  // Detail rows
  const details = [];
  if(stats.examens > 0) details.push([_examenCountLabel(), stats.examens]);
  if(stats.reviews > 0) details.push(['Weekly reviews', stats.reviews]);
  if(stats.prayers > 0) details.push(_prayersAddedRow(stats.prayers, stats.answered));
  if(stats.savedVerses > 0) details.push(['Verses saved', stats.savedVerses]);
  if(stats.prCount > 0) details.push(['Exercises with PRs', stats.prCount]);
  if(stats.totalVolume > 0) details.push(['Total volume moved', stats.totalVolume.toLocaleString() + ' kg']);
  if(stats.weightChange !== null) // Body weight follows the person's unit; the line above it is LIFTED volume, which stays kg on
  // purpose (see CLAUDE.md) — the two sit next to each other and are deliberately different.
  details.push(['Weight change', (typeof wDelta === 'function') ? wDelta(stats.weightChange)
    : (typeof wDelta==='function' ? wDelta(stats.weightChange) : ((stats.weightChange>0?'+':'')+stats.weightChange+' kg'))]);
  if(stats.viceSavings > 0) details.push(['Money saved from vices', curSym() + stats.viceSavings.toLocaleString()]);
  if(stats.yearIncome > 0 || stats.yearExpenses > 0) details.push(['Money flow', curSym() + stats.yearIncome.toLocaleString() + ' in / '+curSym() + stats.yearExpenses.toLocaleString() + ' out']);
  
  // The rest as an inset list with the value on the trailing edge. Values are the app's own numbers and
  // labels, so they go through iosRow's escaping like every other row.
  const detailHtml = details.length ?
    '<div class="ios-section sheet-section"><div class="ios-header">' + year + ' · the full year</div><div class="ios-list">' +
      details.map(([k,v]) => iosRow({ title: k, value: String(v) })).join('') +
    '</div></div>' : '';
  
  // Empty fallback
  if(!heroStats.length && !details.length){
    m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
      '<h3>' + year + ' in review</h3>' +
      '<div class="ios-empty"><div class="ios-empty-body">No data logged in ' + year + ' yet. Come back at year-end.</div></div>' +
      '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
    '</div>';
    document.body.appendChild(m);
    return;
  }
  
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>' + year + ' in review</h3>' +
    '<p class="modal-sub">A year of trying</p>' +
    heroHtml +
    detailHtml +
    // The motto is the app speaking, so it is said in the app's own face — upright, not a centred
    // italic in the scripture face, which is reserved for scripture.
    '<div class="card year-motto"><div class="card-say">“The least we can do everyday, is to try.”</div><p class="card-body">You did. ' + stats.daysTried + ' time' + (stats.daysTried===1?'':'s') + ' this year.</p></div>' +
    '<button class="btn quiet sheet-alt" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
  haptic('celebrate');
}

// Auto-prompt year in review in the last 5 days of December
function checkYearInReviewPrompt(){
  const now = new Date();
  // 27 December to 7 January (v679.3). The window used to close at midnight on the 31st, so a review that
  // waited for a calm Home (v679.2) and did not get one by then was never offered at all. In January it is
  // last year's review.
  const dec = now.getMonth() === 11 && now.getDate() >= 27;
  const jan = now.getMonth() === 0 && now.getDate() <= 7;
  if(dec || jan){
    const year = dec ? now.getFullYear() : now.getFullYear() - 1;
    const seenKey = 'totry_year_review_shown_' + year;
    // Install on 28 December and the very first thing the app did was hand you a review of a year you
    // had not been here for: "No data logged in 2026 yet. Come back at year-end." It is year-end. A
    // retrospective needs something to look back on, so wait until there is.
    if(typeof daysInstalled === 'function' && daysInstalled() < 30){ ls(seenKey, true); return; }
    // NEVER OVER HELP (v679.2). This opened 1.5s after Home with no look at what was on screen, so the
    // companion's sheet, the SOS, the Feeling Door, a crisis card or the breath could be covered by a
    // review of the year nobody asked for — and launch opens Home, so it raced the companion's own
    // unbidden sheet. It asks _homeIsClear() when the timer fires, the same question the weekly read
    // asks. Not clear: the seen flag stays unset, so a later calm visit to Home shows it instead. One
    // timer at a time, and the flag is checked again when it fires.
    if(!ls(seenKey) && !checkYearInReviewPrompt._pending){
      checkYearInReviewPrompt._pending = true;
      setTimeout(() => {
        checkYearInReviewPrompt._pending = false;
        if(ls(seenKey)) return;
        if(typeof _homeIsClear === 'function' && !_homeIsClear()) return;
        ls(seenKey, true);
        showYearInReview(year);
      }, 1500);
    }
  }
}


function showSynthesisHistory(){
  const syntheses=ls('totry_syntheses')||[];
  closeOpenSheets();
  const m=document.createElement('div');
  m.className='modal-bg open';
  
  if(!syntheses.length){
    m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
      '<h3>Past Sundays</h3>' +
      '<div class="ios-empty"><div class="ios-empty-body">No weekly syntheses yet. One generates each Sunday automatically — based on your week\'s data.</div></div>' +
      '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
    '</div>';
    document.body.appendChild(m);
    return;
  }
  
  const itemsHtml = syntheses.map((s, i) => {
    const stats = s.stats || {};
    const summary = [];
    if(stats.workouts > 0) summary.push(stats.workouts + ' workout' + (stats.workouts===1?'':'s'));
    if(stats.examens > 0) summary.push(plural(stats.examens, _examenCountNoun()));
    if(stats.wins > 0) summary.push(stats.wins + ' fight' + (stats.wins===1?'':'s') + ' won');
    if(stats.prayers > 0) summary.push(plural(stats.prayers, _prayerNoun()));
    const summaryLine = summary.length ? '<span class="synth-stats">' + summary.join(' · ') + '</span>' : '';
    const previewText = (s.text || '').slice(0, 130) + ((s.text || '').length > 130 ? '…' : '');
    
    // A row per week: the week as its title, the opening of what was written under it, the counts
    // last, and the app's own chevron. It was a card each, with a 12px caps tint label, a '›' typed as
    // text, the coach's words in italic scripture serif and an 11px counts line in the third grey.
    return '<button type="button" class="ios-row synth-row" onclick="viewSingleSynthesis(' + i + ')">' +
      '<span class="ios-row-body"><span class="ios-row-title" style="display:block">Week of ' + s.date + '</span>' +
      '<span class="ios-row-sub" style="display:block">' + previewText.replace(/</g, '&lt;') + summaryLine + '</span></span>' +
      '<span class="ios-row-chevron">' + svgIcon('chevronright', 14) + '</span>' +
    '</button>';
  }).join('');
  
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<h3>Past Sundays</h3>' +
    '<p class="modal-sub">' + syntheses.length + ' week' + (syntheses.length === 1 ? '' : 's') + ' reflected</p>' +
    '<div class="ios-list sheet-list">' + itemsHtml + '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

function viewSingleSynthesis(idx){
  closeOpenSheets();
  const syntheses=ls('totry_syntheses')||[];
  const s=syntheses[idx];
  if(!s)return;
  
  // Use the rich modal if stats present
  if(s.stats && typeof showWeeklySynthesisModal === 'function'){
    showWeeklySynthesisModal(s);
    return;
  }
  
  const m=document.createElement('div');
  m.className='modal-bg open';
  m.innerHTML='<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>'+
    '<h3>Reflection</h3>'+
    '<p class="modal-sub">Week of '+s.date+'</p>'+
    // The coach's words on an opaque card at reading size, upright. They were italic scripture serif on
    // a tinted panel with a tint bar down its left edge.
    // Escaped: this is a model's words, and a model's reply printed as markup is an injection door (the
    // list above already escaped its preview of the same text; this line did not).
    '<div class="card synth-text">'+String(s.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')+'</div>'+
    '<button class="btn" onclick="showSynthesisHistory()">Back to list</button>'+
    '<button class="btn quiet sheet-alt" onclick="closeModal(this)">Close</button>'+
  '</div>';
  document.body.appendChild(m);
  // A weekly read the phone wrote says so under it here too (v676 fix), from the tag the check-in stored.
  try{
    if(s.ph && typeof onDeviceNoteInto === 'function' && typeof m.querySelector === 'function')
      onDeviceNoteInto(m.querySelector('.synth-text'), { byPhone: true, noProvider: s.ph === 'np' });
  }catch(_){ }
}

function updateSynthesisCount(){
  const el = document.getElementById('synthesis-count');
  if(el) el.textContent = (ls('totry_syntheses') || []).length;
}
// The year picker and the Sundays count live on Soul now; they used to be filled only when Settings opened, so
// Soul showed an empty picker and a 0 to somebody with Sundays to read. One filler, both callers. With one year
// there is nothing to pick, so the row stays away.
function renderRecordControls(){
  updateSynthesisCount();
  const sel = document.getElementById('year-review-select');
  if(!sel) return;
  const now = new Date().getFullYear();
  const t = new Date(ls('totry_start') || Date.now()).getFullYear();
  const first = (t > 2000 && t <= now) ? t : now;
  const keep = parseInt(sel.value, 10);
  let h = '';
  for(let y = now; y >= first; y--) h += '<option value="' + y + '">' + y + '</option>';
  sel.innerHTML = h;
  // In January the year worth looking back on is the one that just ended (v679.3): defaulting to the
  // current year opened "2027 in review" on 1 January, empty, with the all-time rows under the new year.
  const def = (new Date().getMonth() === 0 && now - 1 >= first) ? now - 1 : now;
  sel.value = String((keep >= first && keep <= now) ? keep : def);
  const row = sel.closest('.ios-row');
  if(row) row.style.display = first === now ? 'none' : '';
}


// ═══════════════════════════════════════════════════
// PASS 4: RELATIONSHIPS LAYER
// ═══════════════════════════════════════════════════
function addRelationship(){
  // Bounded at 40 like Your Few's own name field: this name is now said back on the evening card, the
  // Release and the lonely Feeling Door path, so it is a label, never a paragraph.
  const name=(document.getElementById('rel-name')?.value.trim()||'').slice(0,40).trim();
  const role=document.getElementById('rel-role')?.value;
  if(!name)return;
  const people=ls('totry_relationships')||[];
  // Same person, whatever the capitals: the reach-out engine already reads "mum" and "Mum" as one.
  if(people.find(p=>p && _personKey(p.name)===_personKey(name))){
    showToast('Already added',name+' is in your list.');
    return;
  }
  people.push({
    id:Date.now(),
    name,
    role,
    lastContact:null,
    addedAt:new Date().toISOString()
  });
  ls('totry_relationships',people);
  document.getElementById('rel-name').value='';
  renderRelationships();
  showToast('Added',name+' is now on your list. Stay in touch.');
}

function logContact(id){
  const people=ls('totry_relationships')||[];
  const p=people.find(p=>p.id===id);
  if(!p)return;
  p.lastContact=new Date().toISOString();
  ls('totry_relationships',people);
  renderRelationships();
  showToast('Logged','Connected with '+p.name+' today.');
  haptic('success');
}

async function deleteRelationship(id){
  // A one-tap destructive action on a glyph a few pixels wide, with no undo anywhere in the app.
  if(!(await askConfirm('Remove this person? Everything you have logged about them goes too.'))) return;
  const people=ls('totry_relationships')||[];
  const removed=people.find(p=>p.id===id);
  const newPeople=people.filter(p=>p.id!==id);
  // totry_relationships joined the ARR union this release — merged instead of overwritten — so from
  // now on a removal must be recorded or the cloud copy restores the person on the next pull.
  try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_relationships', people, newPeople); }catch(_){}
  ls('totry_relationships',newPeople);
  renderRelationships();
  if(removed){
    showUndo('Removed '+removed.name,()=>{
      const cur=ls('totry_relationships')||[];
      cur.push(removed);
      ls('totry_relationships',cur);
      // See the note at 13-body.js: without this the next pull deletes them again, everywhere.
      if(typeof tombstoneRevoke==='function' && typeof syncIdOf==='function') tombstoneRevoke('totry_relationships', syncIdOf(removed));
      renderRelationships();
    });
  }
}

function renderRelationships(){
  const list=document.getElementById('relationships-list');
  if(!list)return;
  const people=ls('totry_relationships')||[];
  if(!people.length){
    list.className='';
    list.innerHTML='<p class="card-note">No one added yet.</p>';
    return;
  }
  // The last contact is the reach-out engine's own answer, so "I reached out" on the evening card counts
  // here too — the row used to read only its own Connected tap, and stayed red saying "Never" for a call
  // the person had already logged. The longest since first; never contacted at all leads.
  const _days=p=>{ try{ return daysSinceReachOut(p && p.name); }catch(_){ return null; } };
  const sorted=people.map(p=>({p, d:_days(p)}))
    .sort((a,b)=>(b.d==null?1e9:b.d)-(a.d==null?1e9:a.d));
  list.innerHTML='';
  list.className='ios-list in-card';
  sorted.forEach(({p, d:days})=>{
    let timeAgo='Never';
    let nudge='';
    if(days!=null){
      if(days<=0)timeAgo='Today';
      else if(days===1)timeAgo='Yesterday';
      else if(days<7)timeAgo=days+' days ago';
      else if(days<30)timeAgo=Math.floor(days/7)+' weeks ago';
      else timeAgo=Math.floor(days/30)+' months ago';
      // Nudge color based on time
      if(days>14)nudge='var(--re)';
      else if(days>7)nudge='var(--go)';
      else nudge='var(--gr)';
    }else{
      nudge='var(--re)';
    }
    // A row: the name, then who they are and when you last connected, the WHEN in red once it has been
    // too long and green when it is recent. That line was 11px CAPITALS ("FRIEND · NEVER") with the
    // whole thing coloured, in a bordered grey box per person; "Connected" was a 13px button and the
    // remove control a 13px grey ×. The two controls are the row's trailing capsule and its delete.
    const row=document.createElement('div');
    row.className='ios-row has-del';
    const _role=String(p.role||'someone');
    const _when=nudge==='var(--re)'?'due-late':nudge==='var(--gr)'?'due-ok':'';
    row.innerHTML='<span class="ios-row-body"><span class="ios-row-title" style="display:block">'+_escFew(p.name)+'</span>'+
      '<span class="ios-row-sub" style="display:block">'+_escFew(_role.charAt(0).toUpperCase()+_role.slice(1))+' · <span class="'+_when+'">'+timeAgo+'</span></span></span>'+
    '<button class="btn row-btn" onclick="logContact('+p.id+')">Connected</button>'+
    '<button class="ios-row-x" onclick="deleteRelationship('+p.id+')" aria-label="Remove this person">&#215;</button>';
    list.appendChild(row);
  });
}

// ═══════════════════════════════════════════════════
// PASS 4: LETTERS TO SELF
// ═══════════════════════════════════════════════════

function deliverLetter(id){
  const letters=ls('totry_letters')||[];
  const letter=letters.find(l=>l.id===id);
  if(!letter)return;
  letter.delivered=true;
  letter.openedAt=new Date().toISOString();
  ls('totry_letters',letters);
  
  // Show the letter beautifully
  const writtenDate=new Date(letter.written).toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'});
  const m=document.createElement('div');
  m.className='modal-bg open';
  m.style.alignItems='center';
  m.innerHTML='<div class="modal" style="max-width:90vw">'+
    '<div class="modal-handle"></div>'+
    '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;text-align:center;margin-bottom:6px">Letter from '+writtenDate+' · Day '+((typeof letterDay==='function'?letterDay(letter):letter.writtenDay) ?? '?')+'</div>'+
    '<h3>A message from past you.</h3>'+
    '<div style="background:var(--bg3);border-radius:var(--rs);padding:16px;font-family:var(--font-display);font-weight:700;font-size:var(--t-base);color:var(--tx);line-height:1.7;white-space:pre-wrap;margin-bottom:14px">'+_escFew(letter.text)+'</div>'+
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>'+
  '</div>';
  document.body.appendChild(m);
  haptic('celebrate');
  renderLetters();
}

async function deleteLetter(id){
  // A one-tap destructive action on a glyph a few pixels wide, with no undo anywhere in the app.
  if(!(await askConfirm('Delete this letter? You wrote it to yourself — it cannot be recovered.'))) return;
  const letters=ls('totry_letters')||[];
  const removed=letters.find(l=>l.id===id);
  const kept=letters.filter(l=>l.id!==id);
  // Same as above: totry_letters is unioned now. "It cannot be recovered" is what the confirm promises,
  // and a letter that reappears after they chose to destroy it breaks that promise the other way.
  try{ if(typeof tombstoneRemoved === 'function') tombstoneRemoved('totry_letters', letters, kept); }catch(_){}
  ls('totry_letters',kept);
  renderLetters();
  if(removed){
    showUndo('Letter deleted',()=>{
      const cur=ls('totry_letters')||[];
      cur.push(removed);
      ls('totry_letters',cur);
      // Same as above — a letter someone wrote is not a row to lose quietly.
      if(typeof tombstoneRevoke==='function' && typeof syncIdOf==='function') tombstoneRevoke('totry_letters', syncIdOf(removed));
      renderLetters();
    });
  }
}

// ── "YOUR WHY" PAGE ── the reason + affirmations + promises + letters, all in one home.
// ── TODAY IN THE CHURCH ── free Catholic readings API (cpbjr.github.io, no key, no rate limit).
// Cached per-day in localStorage so it loads instantly and survives the API being down.
async function fetchLiturgy(){
  const now = new Date();
  const y = now.getFullYear();
  const mmdd = String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  const cacheKey = 'totry_liturgy_' + y + '-' + mmdd;
  const cached = ls(cacheKey);
  if(cached) return cached;
  const base = 'https://cpbjr.github.io/catholic-readings-api';
  const out = { readings:null, celebration:null, season:null };
  try{
    const r = await _fetchT(base + '/readings/' + y + '/' + mmdd + '.json', 8000);
    if(r.ok){ const d = await r.json(); out.readings = d.readings || null; out.season = d.season || null; out.usccb = d.usccbLink || null; }
  }catch(_){ }
  try{
    const c = await _fetchT(base + '/liturgical-calendar/' + y + '/' + mmdd + '.json', 8000);
    if(c.ok){ const d = await c.json(); out.celebration = d.celebration || null; if(!out.season) out.season = d.season || null; }
  }catch(_){ }
  if(out.readings || out.celebration){ ls(cacheKey, out); }
  return out;
}
// True when the celebration's description is clearly ABOUT a different saint than the one named — the
// free API's occasional name/bio mismatch. We look for the description's subject ("St. X was/founded/
// devoted…") and flag it when that saint's name doesn't appear in the feast name. Conservative: only
// suppresses on a clear subject mismatch, so a real bio that merely mentions another saint is kept.
function _liturgyCelebrationMismatch(c){
  try{
    if(!c || !c.name || !c.description) return false;
    const m = String(c.description).match(/(?:St\.?|Saint|Bl\.?|Blessed)\s+([A-Z][a-z]+)\s+(?:was|is|were|became|devoted|founded|lived|died|entered|joined|gave|served|preached)/);
    if(!m) return false;
    const subject = m[1].toLowerCase();
    return String(c.name).toLowerCase().indexOf(subject) === -1;
  }catch(_){ return false; }
}
async function renderLiturgy(){
  const box = document.getElementById('liturgy-content');
  const dateEl = document.getElementById('liturgy-date');
  if(!box) return;
  if(typeof faithTradition==='function' && faithTradition()!=='christianity'){
    // The empty-state component leads with a title in the label ink; this branch printed a paragraph
    // of secondary grey with nothing for the eye to land on. Its title is its own \u2014 this is not an
    // error, it is a page that belongs to another tradition.
    box.innerHTML = '<div class="ios-empty">'+svgIcon('calendar',44)+'<div class="ios-empty-title">A Catholic calendar</div><div class="ios-empty-body">Your tradition is set differently \u2014 Settings \u2192 Faith if that is not right.</div></div>';
    if(dateEl) dateEl.textContent = '';
    return;
  }
  const _dateLine = new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'});
  if(dateEl) dateEl.textContent = _dateLine;
  let d;
  try{ d = await fetchLiturgy(); }catch(_){ d = {readings:null,celebration:null}; }
  if(!d || (!d.readings && !d.celebration)){
    // THE LINE POINTED AT NOTHING. This branch replaces the whole of #liturgy-content, so "your verse
    // and prayer above" named two things that cannot exist here \u2014 above it there is only the title and
    // the date, and no state of this screen has ever carried a verse or a prayer. One state, one
    // sentence, one action, nothing referring off-screen; and the title the component asks for, so the
    // first thing under the date is in the label ink rather than a paragraph of grey. "Try again" is
    // the only control on the screen, which is what .btn.primary is for.
    box.innerHTML = '<div class="ios-empty">'+svgIcon('cloud',44)+'<div class="ios-empty-title">Readings unavailable</div><div class="ios-empty-body">Couldn\u2019t reach them just now.</div></div><button class="btn primary" onclick="renderLiturgy()">Try again</button>';
    return;
  }
  let html = '';
  // The season joins the date under the title. It was a 12px caps line in the tint, between that
  // sentence and the first card, labelling nothing.
  if(d.season && dateEl){ dateEl.textContent = _dateLine + ' \u00b7 ' + String(d.season); }
  if(d.celebration){
    const c = d.celebration;
    // The free calendar API sometimes pairs a correct feast NAME with a quote/bio for a DIFFERENT
