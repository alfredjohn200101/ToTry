// Feelings that landed in the wrong place: a death opened the breakup sheet, "Actually good" told a newcomer the day's work
// was done, and restless, hungry and "move your body" ended on a logging screen. The real functions draw each sheet here.
module.exports = H => {
  const S = require('./lane-c-sheet.js')(H);
  const DRAW = ['iosRow', 'iosList', 'svgIcon', '_escFew', '_esc'];
  // The app's own tables, run rather than retyped.
  const table = (name, open, close) => {
    const at = H.html.indexOf('const ' + name + ' = ' + open); let d = 0, i = H.html.indexOf(open, at);
    for (const a = i; i < H.html.length; i++) { if (H.html[i] === open) d++; else if (H.html[i] === close && !--d) return new Function('return ' + H.html.slice(a, i + 1))(); }
  };
  const PRAYERS = table('_GRIEF_PRAYERS', '{', '}'), HALT = table('_HALT', '[', ']');
  const filled = d => d.buttons.filter(b => b.filled), row = (d, t) => d.buttons.find(b => b.row && b.text.indexOf(t) === 0);

  // ── somebody who has died ──
  const GRIEF = ['openHeartache', 'openGrief', '_griefPrayerFor', '_griefPray', '_griefWrite', '_griefBreathe', '_griefReaching', '_griefSave', 'journalCrisisOf'].concat(DRAW);
  const detect = H.load(['detectCrisis']).detectCrisis;
  const grief = (o, edit) => {
    o = o || {};
    const store = {}, met = [];
    const s = S.stage(GRIEF, Object.assign({ _GRIEF_PRAYERS: PRAYERS, faithTradition: () => o.faith || 'secular', faithLevel: () => o.level || 'full',
      curFaith: () => ({ practiceTitle: 'The Rosary' }), detectCrisis: detect, els: o.text === undefined ? {} : { 'grief-text': { value: o.text } },
      ls: (k, v) => { if (v === undefined) return store[k]; if (o.full) return false; store[k] = v; return true; },
      openBreath: (id, p) => s.calls.push(['breath', id, p]), bridgeToRealHelp: r => s.calls.push(['bridge', r]), renderJournal() {},
      journalMeetCrisis: (k, back, p) => { if (k) met.push([k, p]); return !!k; } }, o.globals || {}), edit);
    return Object.assign(s, { store, met });
  };
  const EX = /\bex\b|letting go|look(ing)? them up|feed\b|streak|\bdays?\b|\d/i;

  H.section('heartache asks which one first (v678)');
  const q = grief(); q.fns.openHeartache();
  H.ok(/id:'heartache'[^\n]*setTimeout\(openHeartache, 260\)/.test(H.html), 'the Heartache tile opens the question, not the breakup sheet');
  H.ok((row(q.drawn[0], 'They’re out of my life') || {}).act === 'closeModal(this);openLettingGo()', '“They’re out of my life” opens the breakup sheet as it was');
  H.ok((row(q.drawn[0], 'They died') || {}).act === 'closeModal(this);openGrief()', '“They died” opens its own sheet');
  H.ok(q.drawn[0].words <= 35, 'and the question is ' + q.drawn[0].words + ' words');

  const judgeGrief = (d, name, say) => {
    say(filled(d).length === 1 && filled(d)[0].text === 'Say something to them' && d.buttons[0].filled, name + ': the one filled button is “Say something to them”');
    say((row(d, 'Reach a real person') || {}).act === "closeModal(this);bridgeToRealHelp('heavy')", name + ': a real person is one tap away');
    say(!!row(d, 'Breathe slowly with me') && !!row(d, 'Talk it through with your coach'), name + ': a slow breath and someone to talk to');
    say(!EX.test(d.text), name + ': no ex, no counting — “' + d.text.slice(0, 120) + '”');
    say(d.words <= 60 && d.buttons[d.buttons.length - 1].text === 'Not now', name + ': short (' + d.words + ' words), and closing is the last thing');
  };
  H.section('the sheet for somebody who has died (v678)');
  ['christianity', 'islam', 'hinduism', 'buddhism', 'secular'].forEach(f => {
    const s = grief({ faith: f }); s.fns.openGrief(); const d = s.drawn[0];
    judgeGrief(d, f, H.ok);
    const p = PRAYERS[f];
    H.ok(f === 'secular' ? !p && !/pray|du’a|kindness for them/i.test(d.text) : !!row(d, p.title), f + ': ' + (f === 'secular' ? 'no prayer is offered' : 'their own path’s words are a row'));
    if (p) {
      s.fns._griefPray(); const pr = s.drawn[1];
      H.ok(pr.text.indexOf(p.text) > 0 && /theRelease\(/.test(filled(pr)[0].act), f + ': the words are on the sheet, and it ends by handing them back');
      const quiet = grief({ faith: f, level: 'light' }); quiet.fns.openGrief();
      H.ok(!row(quiet.drawn[0], p.title), f + ': with faith turned down the row is not there');
    }
  });
  H.ok(/\bLord\b/.test(PRAYERS.christianity.text) && /Allah/.test(PRAYERS.islam.text) && !/\bGod\b|Lord|Allah/.test(PRAYERS.hinduism.text + PRAYERS.buddhism.text), 'no path is handed another’s words');
  const br = grief(); br.fns._griefBreathe();
  H.ok(br.calls[0][0] === 'breath' && br.calls[0][2] && !br.calls[0][2].reason, 'the breath never asks them to score it out of ten');
  br.calls[0][2].onClose(); H.ok(br.calls.some(c => c[0] === 'release'), 'and it ends in the Release');

  H.section('what they write to them (v678)');
  const save = (text, o, edit) => { const s = grief(Object.assign({ text }, o || {}), edit); s.fns._griefSave(); return s; };
  const kept = s => (s.store.totry_journal || [])[0] || {};
  const love = save('I made your soup today, Mum. It was nearly right.');
  H.ok(kept(love).text === 'I made your soup today, Mum. It was nearly right.' && kept(love).flagged === false, 'ordinary words are kept in the journal');
  H.ok(love.calls.some(c => c[0] === 'release') && !love.met.length, 'and they are handed back to their day');
  const BAD = 'I want to kill myself';
  const judgeSave = (s, say) => {
    say(s.met.length === 1 && s.met[0][0] === 'suicide', 'a disclosure is met with the crisis card');
    say(!s.calls.some(c => c[0] === 'release'), 'and no Release is put on top of it');
    say(kept(s).text === BAD && kept(s).flagged === true, 'and it is kept, flagged');
  };
  judgeSave(save(BAD), H.ok);
  H.ok(save(BAD, { full: true }).met[0][1].saved === false, 'on a full phone the card is still shown, and nothing claims it was saved');
  H.ok(!save('I miss you', { full: true }).calls.some(c => c[0] === 'release'), 'and ordinary words stay on the screen instead of being lost');
  const blank = save('   '); H.ok(!blank.store.totry_journal && !blank.calls.some(c => c[0] === 'release'), 'an empty box keeps nothing');
  const REACH = ['I just want to be with you', 'I’ll be with you soon', 'i want to join you', 'I can’t go on without you dad', 'I don\'t know how to live without you', 'it should have been me', 'I’m coming to see you', 'wish it was me instead of you'];
  REACH.forEach(t => { const s = save(t + '.');
    H.ok(s.met.length || (s.calls.some(c => c[0] === 'bridge') && !s.calls.some(c => c[0] === 'release') && kept(s).flagged === true), '“' + t + '” to somebody who has died ends at real people, not at the Release'); });
  ['I miss you every day', 'Peace be with you', 'May God be with you', 'We used to be with you every Sunday', 'I’m learning to live without you', 'The kids ask about you', 'I hope you can see how big she is', 'I wish you could have met him', 'I saw you in her face today'].forEach(t => {
    const s = save(t + '.'); H.ok(s.calls.some(c => c[0] === 'release') && !s.met.length && kept(s).flagged === false, '“' + t + '” is love, and is left alone'); });

  // ── restless, hungry, move ──
  const MOVES = ['_feelMove', '_logWorkoutRow', '_goMove', '_pickHigh', '_haltPick'].concat(DRAW);
  const moves = (trained, edit) => S.stage(MOVES, { _HALT: HALT, ls: () => null, closeFeelingDoor() {}, getIfThen: () => null, feelingCount: () => 0, topValue: () => null, _protoFor: () => null,
    getLifeState: () => ({ training: trained ? { sessions7: 2, lastTitle: 'Push' } : {} }), curFaith: () => ({}) }, edit);
  const judgeMove = (d, name, log, say) => {
    say(filled(d).length === 1 && /theRelease\(/.test(filled(d)[0].act) && !/\bgo\(/.test(filled(d)[0].act), name + ': the button sends them to do it and ends in the Release — “' + filled(d).map(b => b.text) + '”');
    const l = d.buttons.find(b => /^Log /.test(b.text));
    say(log ? !!l && l.row && /\bgo\('/.test(l.act) : !l, name + ': ' + (log ? 'logging is a row below' : 'and nobody who has never trained is sent to a set-up form'));
  };
  H.section('restless, hungry and moving end in life, not on a logging screen (v678)');
  [true, false].forEach(t => {
    const who = t ? 'has trained before' : 'has never trained';
    const r = moves(t); r.fns._feelMove('restless'); judgeMove(r.drawn[0], 'restless, ' + who, t, H.ok);
    const m = moves(t); m.fns._pickHigh('move'); judgeMove(m.drawn[0], 'move your body, ' + who, t, H.ok);
  });
  const hung = moves(false); hung.fns._haltPick('h'); judgeMove(hung.drawn[0], 'hungry', true, H.ok);
  H.ok(filled(hung.drawn[0])[0].text === 'I’m going to eat' && !/cal(orie)?s?\b/i.test(hung.drawn[0].text), 'hungry: it says eat, and no calorie is in sight');
  ['a', 'l', 't'].forEach(k => { const s = moves(false); s.fns._haltPick(k); const d = s.drawn[0];
    H.ok(filled(d).length === 1 && !!row(d, 'Stay with me instead') && !!row(d, 'Do something for someone else') && d.buttons[d.buttons.length - 1].text === 'Back' && !d.buttons.some(b => /^Log /.test(b.text)), HALT.find(h => h.k === k).label + ': one move, two other ways, and back'); });

  // ── actually good ──
  const good = (o, edit) => {
    const s = S.stage(['brotherGuidance'], { ls: k => (o.store || {})[k], getNextStep: () => o.step, daysInstalled: () => o.days || 1, ritualLog: k => (o.store || {})[k] || [],
      getLifeState: () => ({ activity: { daysQuiet: o.quiet === undefined ? null : o.quiet } }), NEXT_STEP_ACTIONS: {} }, edit);
    s.fns.brotherGuidance(o.from); return s.drawn[0] || S.read('');
  };
  const DONE = { text: 'You’ve done today’s work', sub: 'Rest, or revisit anything you like.', action: 'reflect', done: true }, TRAIN = { text: 'Log today’s training', sub: 'A workout, a walk, anything you did.', action: 'train' };
  H.section('“Actually good” gives a newcomer one small good thing (v678)');
  const judgeNew = (d, name, say) => {
    say(/Say one good thing out loud to someone/.test(d.text) && !/done today|Log today/.test(d.text), name + ': one small thing that fits feeling good — “' + d.text.slice(0, 70) + '”');
    say(filled(d).length === 1 && /theRelease\(/.test(filled(d)[0].act), name + ': and it ends in their life');
  };
  judgeNew(good({ from: 'good', step: DONE }), 'first night', H.ok); judgeNew(good({ from: 'good', step: TRAIN }), 'first afternoon', H.ok);
  H.ok(/brotherGuidance\('good'\)/.test(moves(false) && (() => { const s = moves(false); s.fns._feelMove('good'); return filled(s.drawn[0])[0].act; })()), 'the “Actually good” sheet says where it came from');
  H.ok(!/coast/i.test((() => { const s = moves(false); s.fns._feelMove('good'); return s.drawn[0].text; })()), 'and nobody is told not to coast it away');
  const help = good({ step: DONE });
  H.ok(!/done today’s work/.test(help.text) && !filled(help).length, '“What should I do?” on the first night claims no work was done');
  const old = good({ from: 'good', step: TRAIN, days: 40, quiet: 1 });
  H.ok(/Log today’s training/.test(old.text) && filled(old)[0].text === 'Let’s do it', 'somebody with a life in here still gets their real next step');
  const logged = good({ from: 'good', step: TRAIN, days: 2, store: { totry_mornings: [{ ts: 1 }] } });
  H.ok(/Log today’s training/.test(logged.text), 'and so does somebody in their first days who has logged something');
  const judgeDone = (d, say) => say(d.buttons.length === 1 && d.buttons[0].quiet && d.buttons[0].text === 'Go and enjoy it' && d.buttons[0].act === 'closeModal(this)', 'when the day is done there is one quiet button, “Go and enjoy it” (' + d.buttons.map(b => b.text).join(', ') + ')');
  judgeDone(good({ from: 'good', step: DONE, days: 40, quiet: 0 }), H.ok);

  H.section('the words when the coach cannot be reached (v678)');
  const now = H.code(H.extractFn('_feelingNowGo')), hard = H.code(H.extractFn('_feelingNowStillHard'));
  H.ok((now.match(/Stay with the breath\./g) || []).length === 2 && !/Stay with the prayer/.test(now), 'both offline lines say “Stay with the breath”');
  H.ok(/Picture it honestly/.test(hard) && !/shame|same hole/i.test(hard), 'and “still hard” names no shame and no hole');

  H.section('FAULT INJECTION: each of these would be caught (v678)');
  const caught = (why, run) => { let red = 0; run(ok => { if (!ok) red++; }); H.ok(red > 0, 'caught: ' + why + ' (' + red + ' red)'); };
  caught('the grief sheet losing its real person', say => { const s = grief({}, c => c.replace("title:'Reach a real person'", "title:'Read something'")); s.fns.openGrief(); judgeGrief(s.drawn[0], 'x', say); });
  caught('an ex on the grief sheet', say => { const s = grief({}, c => c.replace('Missing them is love.', 'Looking them up keeps the wound open.')); s.fns.openGrief(); judgeGrief(s.drawn[0], 'x', say); });
  caught('the crisis check reading nothing', say => judgeSave(save(BAD, {}, c => c.replace('journalCrisisOf(text), reaching', "journalCrisisOf(''), reaching")), say));
  caught('the disclosure kept without its flag', say => judgeSave(save(BAD, {}, c => c.replace('flagged:!!(crisis||reaching)', 'flagged:false')), say));
  caught('“I want to be with you” answered with the Release', say => { const s = save(REACH[0], {}, c => c.replace('reaching=!crisis && _griefReaching(text)', 'reaching=false')); say(s.calls.some(c => c[0] === 'bridge')); });
  caught('hungry going back to the calorie screen', say => { const was = HALT[0].act; HALT[0].act = "go('nourish')"; const s = moves(false); s.fns._haltPick('h'); HALT[0].act = was; judgeMove(s.drawn[0], 'x', true, say); });
  caught('move going back to Train', say => { const s = moves(true, c => c.replace("theRelease({did:\\'You’re going to move your body, for a real lift.\\'})", "go(\\'train\\')")); s.fns._pickHigh('move'); judgeMove(s.drawn[0], 'x', true, say); });
  caught('a newcomer handed the checklist', say => judgeNew(good({ from: 'good', step: DONE }, c => c.replace("fresh && from === 'good'", 'false')), 'x', say));
  caught('“Let’s do it” under a finished day', say => judgeDone(good({ from: 'good', step: DONE, days: 40, quiet: 0 }, c => c.replace('(step && !step.done) ? step.action', 'step ? step.action')), say));
};
