// "Strength workout" used to scroll to a search box. It opens the workout now: clock running, Add exercise at
// its end, and an empty one leaves nothing behind. These run the real functions over a page made of plain objects.
module.exports = H => {
  const BENCH = { id:1, exercises:[{ name:'Bench Press', bodyPart:'chest', sets:[{ weight:'60', reps:'8', type:'warmup', done:true }, { weight:'80', reps:'8', done:true }, { weight:'90', reps:'5', done:false }] },
    { name:'Plank', tracking:'time', sets:[{ weight:'', reps:'60', done:true }] }] };
  const OLDER = { id:0, exercises:[{ name:'bench press', sets:[{ weight:'50', reps:'5', done:true }] }, { name:'Pull-up', sets:[{ weight:'', reps:'9', done:true }] }] };
  const stage = (stores, o) => {
    o = o || {};
    const els = {}, writes = [], asked = [], said = [], ticks = [];
    const mk = () => { const c = new Set(); return { style:{}, value:'', textContent:'', kids:[], _h:'', scrollTop:0,
      get innerHTML(){ return this._h + this.kids.map(k => k.innerHTML).join(''); }, set innerHTML(v){ this._h = v; this.kids = []; },
      appendChild(k){ this.kids.push(k); }, blur(){}, scrollIntoView(){ this.seen = true; }, setAttribute(){},
      classList:{ add:x => c.add(x), remove:x => c.delete(x), contains:x => c.has(x), toggle:(x, on) => { (on === undefined ? !c.has(x) : on) ? c.add(x) : c.delete(x); } } }; };
    const el = id => els[id] || (els[id] = mk());
    el('tab-train').classList.add('active');
    const db = Object.assign({}, stores);
    const F = H.load(['startStrengthWorkout','_closeEmptyWorkout','_recentExercises','_lastTimeLine','_recentExHtml','addRecentExercise','openExPicker','closeExPicker','_clearExSearch',
      '_trainView','addExerciseToSession','exSearchInput','renderWorkoutSession','_saveSessionDraft','removeExFromSession','clearWorkoutSession','initPTTab','startSessionTimer','stopSessionTimer',
      'renderTrainLinks','iosRow','iosList','svgIcon','_jsCode','_escFew'], {
      currentSession:[], _sessionPRs:[], _sessionOpen:false, _exPicking:false, __sessionStart:o.start || null, __sessionDurInt:null, _exSearchGen:0, window:{},
      document:{ getElementById:id => /^ex-card-/.test(id) ? (el('pt-session-exercises').kids.find(k => k.id === id) || null) : el(id), createElement:mk },
      ls:(k, v) => v === undefined ? (db[k] == null ? null : db[k]) : (writes.push(k), db[k] = v, true),
      setInterval:f => (ticks.push(f), ticks.length), clearInterval(){}, setTimeout(){}, clearTimeout(){}, requestAnimationFrame:f => f(),
      haptic(){}, showToast:(a, b) => said.push(a + ' | ' + b), askConfirm:async q => (asked.push(q), true), stopRestTimer(){}, requestWakeLock(){}, releaseWakeLock(){},
      renderSets(){}, loadTodaySplitCard(){}, renderSplitOverview(){}, restoreSessionDraft(){}, getLastPerformance:() => null, computeReadiness:() => null, suggestProgression:() => null,
      _jsAttr:s => s, isStravaApproved:() => !!o.approved });
    const at = () => ({ live:el('tab-train').classList.contains('tr-live'), picking:el('tab-train').classList.contains('tr-picking'), shown:el('pt-session-wrap').style.display });
    return { F, el, db, writes, asked, said, at, tick:() => ticks[ticks.length - 1](), cards:() => el('pt-session-exercises').kids.filter(k => /^ex-card-/.test(k.id || '')) };
  };

  H.section('"Strength workout" opens the workout, with the clock running');
  let s = stage({ totry_workouts:[BENCH, OLDER] });
  s.F.renderWorkoutSession();
  H.eq(s.at(), { live:false, picking:false, shown:'none' }, 'CALIBRATION: before it is tapped there is no workout on screen');
  s.F.startStrengthWorkout();
  H.eq(s.at(), { live:true, picking:false, shown:'block' }, 'one tap and the workout is the screen, not the search box');
  H.eq(s.el('session-duration').textContent, '0m 00s', 'its clock has started');
  H.eq([s.el('pt-finish').style.display, s.el('pt-discard').textContent], ['none', 'Cancel workout'], 'with nothing in it there is nothing to finish, only a way out');
  H.ok(/Bench Press/.test(s.el('pt-session-exercises').innerHTML), 'and their own recent exercises are right there');
  H.eq(stage({}).F._recentExHtml(5), '', 'somebody with no history has no such list');
  const fresh = stage({}); fresh.F.startStrengthWorkout();
  H.ok(/Your workout has started/.test(fresh.el('pt-session-exercises').innerHTML), 'and is told, in words, that it has started');

  H.section('after adding an exercise you are back in the workout, looking at it');
  s.F.openExPicker(); s.el('pt-ex-search').value = 'bench';
  H.ok(s.at().picking, 'Add exercise opens the picker');
  s.F.addExerciseToSession({ name:'Squat', bodyPart:'legs' });
  H.ok(!s.at().picking && s.at().live, 'picking one closes it');
  H.eq(s.cards().map(c => [/Squat/.test(c.innerHTML), c.seen]), [[true, true]], 'and the exercise is there, scrolled to');
  H.eq([s.el('pt-ex-search').value, s.el('pt-finish').style.display, s.el('pt-discard').textContent], ['', '', 'Discard'], 'the box is empty again, and it can be finished or discarded');
  H.ok(s.db.totry_session_draft.session.length === 1 && s.db.totry_session_draft.startedAt > 0, 'it is safe if the phone closes the app, with its start time');
  s.F.openExPicker(); s.F.addExerciseToSession({ name:'Squat' });
  H.ok(!s.at().picking && s.cards().length === 1 && /Already added/.test(s.said.join()), 'one already in it is shown, not added twice');
  s.F.removeExFromSession(0);
  H.ok(s.at().live && s.cards().length === 0, 'taking the last one out leaves the workout open');

  H.section('leaving an empty workout saves nothing and asks nothing');
  const gone = x => !x.at().live && x.at().shown === 'none' && x.asked.length === 0 && x.db.totry_session_draft == null && x.writes.indexOf('totry_workouts') < 0;
  H.defer(s.F.clearWorkoutSession().then(() => H.ok(gone(s), 'Cancel workout: closed, no question, no draft, no history')));
  const walked = stage({}); walked.F.startStrengthWorkout(); walked.tick();
  H.ok(walked.at().live, 'CALIBRATION: the clock ticking on Train does not close it');
  walked.el('tab-train').classList.remove('active'); walked.tick();
  H.ok(gone(walked), 'going to another screen closes it by itself');
  const back = stage({}); back.F.startStrengthWorkout(); back.F.initPTTab();
  H.ok(gone(back), 'and coming back to Train shows the ways in again');
  const full = stage({}); full.F.addExerciseToSession({ name:'Squat' }); full.el('tab-train').classList.remove('active'); full.tick(); full.F.initPTTab();
  H.ok(full.at().live && full.cards().length === 1, 'one with an exercise in it is never closed for them');
  H.defer(full.F.clearWorkoutSession().then(() => H.ok(full.asked.length === 1 && !full.at().live, 'and discarding that one asks first')));
  const slept = stage({}, { start:Date.now() - 5 * 3600000 }); slept.F.startStrengthWorkout(); slept.F.addExerciseToSession({ name:'Squat' });
  H.ok(Date.now() - slept.db.totry_session_draft.startedAt < 60000 || slept.db.totry_session_draft.startedAt == null, 'five hours open with nothing in it is not five hours of training');

  H.section('the picker: recents first, and the muscle chips go while you type');
  const p = stage({ totry_workouts:[BENCH, OLDER] });
  H.eq(p.F._recentExercises(9).map(e => e.name), ['Bench Press', 'Plank', 'Pull-up'], 'newest first, each once');
  H.eq(p.F._recentExercises(9).map(p.F._lastTimeLine), ['Last time 80kg × 8', '', 'Last time 9 reps'], 'what they really did last time: no warm-up, no unticked set, no reps for a hold');
  p.F.exSearchInput('be');
  H.ok(p.el('pt-pick').classList.contains('typing'), 'typing marks the picker');
  p.F.exSearchInput('');
  H.ok(!p.el('pt-pick').classList.contains('typing'), 'clearing the box brings the chips back');
  const css = H.html.replace(/\/\*[\s\S]*?\*\//g, '');
  H.ok(/#pt-pick\.typing #pt-ex-chips[^{]*\{display:none\}/.test(css), 'and that mark hides them');
  // A name is typed by a person, or comes from Hevy. Undo the attribute the way a browser does, then run it.
  const evil = "Bob's \"5&#39;);window.pwn=1;//\" <b>";
  const html = stage({ totry_workouts:[{ exercises:[{ name:evil, sets:[{ reps:'5', weight:'1' }] }] }] }).F._recentExHtml(5);
  const code = (html.match(/onclick="([^"]*)"/) || [])[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  let got = null; const win = {};
  new Function('addRecentExercise', 'window', code)(n => { got = n; }, win);
  H.ok(got === evil && !win.pwn && !/<b>/.test(html.replace(/onclick="[^"]*"/g, '')), 'a name with quotes in it adds that exercise and runs nothing');

  H.section('Train offers only what works');
  const links = (stores, approved) => { const x = stage(stores, { approved }); x.F.renderTrainLinks(); return x.el('pt-train-links').innerHTML.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').split('|').filter(Boolean).join(','); };
  H.eq(links({}, false), 'Import from Hevy', 'one quiet row, and no Strava for an account that cannot connect it');
  H.eq(links({}, true), 'Import from Hevy,Strava,Connect', 'an approved account is offered Strava');
  H.eq(links({ totry_strava_token:{ a:1 }, totry_hevy_api_key:'k' }, false), 'Hevy,Connected,Strava,Connected', 'whatever is already connected stays reachable');
  const log = H.html.slice(H.html.indexOf('id="pt-panel-log"'), H.html.indexOf('id="pt-panel-routines"'));
  H.ok(/onclick="startStrengthWorkout\(\)"[\s\S]{0,900}>Strength workout</.test(log), 'the Strength workout row starts the workout');
  H.ok(!/strong:\/\/|cal-picker|Calorie tracker|Connect a tracker/.test(log), 'the Strong and calorie-app rows are gone');
  const order = ['id="pt-session-wrap"', 'id="pt-ex-search"', 'id="pt-session-exercises"', 'id="pt-add-ex"', 'id="pt-finish"', 'id="pt-train-links"'].map(x => log.indexOf(x));
  H.ok(order.every((v, i) => v > 0 && (!i || v > order[i - 1])), 'the search lives inside the workout, and Add exercise sits under the last exercise');
};
