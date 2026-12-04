// The morning and the evening speak with grace, and the evening ends when it is saved. The shipped functions run
// here; nothing below reads a wording out of the source except where it says so.
module.exports = H => {
  const IDS = ['_identitySentence', '_identityLead', '_identityGap', '_identityNamed', '_identityUnframe'];
  const ID = H.load([...IDS, '_identityParts', '_identityForEdit', '_identityNeedsRepair']);

  H.section('who they are becoming reads as one sentence, however they wrote it');
  [
    ['a person who keeps their word', 'I am becoming a person who keeps their word'],
    ['someone who shows up', 'I am becoming someone who shows up'],
    ['I want to be someone who shows up', 'I am becoming someone who shows up'],
    ['I want to be a man who is present', 'I am becoming a man who is present'],
    ['a woman who rests without guilt', 'I am becoming a woman who rests without guilt'],
    ['man who keeps his promises', 'I am becoming a man who keeps his promises'],
    ['I want to be patient', 'I am becoming a person who is patient'],
    ['I’m someone who prays', 'I am becoming someone who prays'],
    ['show up for my kids', 'I am becoming a person who shows up for my kids'],
    ['sober', 'I am becoming a person who is sober'],
    ['I want to stop drinking', 'I want to stop drinking'],
    // The four examples onboarding shows in the box itself.
    ['...keeps their promises', 'I am becoming a person who keeps their promises'],
    ['...isn’t ruled by what tempts them', 'I am becoming a person who isn’t ruled by what tempts them'],
    ['...loves without needing to be loved back', 'I am becoming a person who loves without needing to be loved back'],
    ['...shows up even when it’s hard', 'I am becoming a person who shows up even when it’s hard'],
    ["wasn't beaten by it", "I am becoming a person who wasn't beaten by it"],
    ['hasnt given up', 'I am becoming a person who hasnt given up'],
    ['haven’t given up', 'I am becoming a person who hasn’t given up'],
    ["aren't ruled by fear", "I am becoming a person who isn't ruled by fear"],
    // "I am a ..." names the person, the way "I am someone ..." does.
    ['I am a woman who rests', 'I am becoming a woman who rests'],
    ['I’m a man who prays', 'I am becoming a man who prays'],
    ['im a person who keeps their word', 'I am becoming a person who keeps their word'],
    ['I am the man my kids look up to', 'I am becoming the man my kids look up to'],
    // A clause that leaves the person out already finishes "a person who ...", so it keeps the frame and every word.
    ['I would be proud of', 'I am becoming a person who I would be proud of'],
    ['i’d be proud of', 'I am becoming a person who I’d be proud of'],
    ['I want to be around', 'I am becoming a person who I want to be around'],
    ['my kids can be proud of', 'I am becoming a person who my kids can be proud of'],
    ['people trust', 'I am becoming a person who people trust'],
    ['God can use', 'I am becoming a person who God can use'],
    // Finishing the printed frame by hand.
    ['is someone who rests', 'I am becoming someone who rests'],
    ['is sober', 'I am becoming a person who is sober'],
    // And these only look like one.
    ['I will be around', 'I will be around'],
    ['I want to be relied on', 'I am becoming a person who is relied on'],
    ['I want to be easy to be around', 'I am becoming a person who is easy to be around'],
    ['I can do hard things', 'I can do hard things'],
    ['I will never give in', 'I will never give in'],
  ].forEach(([typed, want]) => {
    const got = ID._identitySentence(typed);
    H.eq(got, want, 'typed "' + typed + '"');
    H.eq(ID._identitySentence(got), got, 'and saving it again changes nothing ("' + typed + '")');
    const p = ID._identityParts(typed);
    H.eq(p.lead + p.words, want, 'the two pieces shown side by side make the same sentence, nothing cut ("' + typed + '")');
    H.eq(ID._identitySentence(ID._identityForEdit(got)), want, 'and the words in the edit box save back to the same sentence ("' + typed + '")');
    H.ok(!/who\s+(?:is\s+)?(?:who|someone|a man|a woman|a person)\b|becoming (?:i |becoming)/i.test(got) && !/who (?:is )?i\b|who is isn/.test(got), 'no doubled frame ("' + typed + '")');
  });
  // The sentence already stored on a phone by the version that doubled it.
  const FRAME = 'I am becoming a person who ';
  // What the next open of the app leaves on a phone that has v677's sentence: the real migration, run twice.
  const opened = stored => {
    const st = { totry_schema: 2, totry_identity: stored }, wrote = [];
    const M = H.load([...IDS, '_identityNeedsRepair', 'runSchemaMigrations'], { CURRENT_SCHEMA: 3,
      ls: (k, v) => { if (v === undefined) return st[k] === undefined ? null : st[k]; st[k] = v; if (k === 'totry_identity') wrote.push(v); } });
    M.runSchemaMigrations(); st.totry_schema = 2; M.runSchemaMigrations();
    return { text: st.totry_identity, wrote: wrote.length };
  };
  H.ok(/const CURRENT_SCHEMA = 3;/.test(H.html), 'the app runs the same step this test does');
  [
    ['someone who shows up', 'I am becoming someone who shows up'],
    ['a man who is present', 'I am becoming a man who is present'],
    ['I want to be patient', FRAME + 'is patient'],
    ['is i would be proud of', FRAME + 'I would be proud of'],
    ['is i want to be around', FRAME + 'I want to be around'],
    ['is my kids can be proud of', FRAME + 'my kids can be proud of'],
    ['is God can use', FRAME + 'God can use'],
    ['is isn’t ruled by what tempts them', FRAME + 'isn’t ruled by what tempts them'],
    ["is hasn't given up", FRAME + "hasn't given up"],
    ['is a woman who rests', 'I am becoming a woman who rests'],
    ['is a man who prays', 'I am becoming a man who prays'],
    ['is a person who keeps their word', FRAME + 'keeps their word'],
  ].forEach(([rest, want]) => {
    H.ok(ID._identityNeedsRepair(FRAME + rest), 'stored "who ' + rest + '" is recognised as ours');
    H.eq(opened(FRAME + rest), { text: want, wrote: 1 }, 'and repaired once, without losing their words');
  });
  // Good English already. Nothing may be cut from it, and nothing is written.
  ['keeps their word', 'I would be proud of', 'I want to be around', 'I’d be proud to know', 'I want to see in the mirror', 'I am proud of',
    'I needed when I was younger', 'my kids can be proud of', 'the people I love can lean on', 'the world needs', 'people trust', 'is a good father',
    'is a man of God', 'is the one my kids count on', 'is an example to his kids', 'isn’t ruled by what tempts them'].forEach(rest => {
    H.eq(ID._identityNeedsRepair(FRAME + rest), false, 'stored "who ' + rest + '" is left alone');
    H.eq(opened(FRAME + rest), { text: FRAME + rest, wrote: 0 }, 'and the app opens on the same words');
    H.eq(ID._identitySentence(FRAME + rest), FRAME + rest, 'and saving it again keeps them');
  });

  H.section('what they type about who they are becoming is judged as they typed it');
  const onboarding = (src, typed) => {
    const C = H.load(['detectCrisis', 'crisisInAny', 'journalCrisisOf']), log = { met: 0, kept: null, next: false };
    const g = { ...ID, ...C, window: { scrollTo() {} }, journalMeetCrisis: (k, back, o) => { if (k && o.saved === false) log.met++; return true; },
      ls: (k, v) => { if (k === 'totry_identity' && v !== undefined) log.kept = v; return null; },
      document: { querySelectorAll: () => [], getElementById: id => id === 'ob-identity' ? { value: typed } : { classList: { add() { log.next = true; } } } } };
    new Function(...Object.keys(g), src + '; obNextToWhy();')(...Object.values(g));
    return log;
  };
  const osrc = H.extractFn('obNextToWhy');
  const disclosed = ['I want to kill myself', 'I want to be dead', 'take my own life', 'I am a burden to my family', 'I’m done with living', 'give up on life'];
  disclosed.forEach(t => H.eq(onboarding(osrc, t), { met: 1, kept: null, next: false }, 'onboarding meets "' + t + '", and never stores it as who they are'));
  ['...isn’t ruled by what tempts them', 'I would be proud of', 'sober', 'someone my kids can count on', 'I am dead to sin', 'takes my life back'].forEach(t => {
    const r = onboarding(osrc, t);
    H.ok(!r.met && r.kept === ID._identitySentence(t) && r.next, 'and lets "' + t + '" through');
  });
  H.eq(onboarding(osrc, '').met, 0, 'an empty box is not a disclosure');
  const was = osrc.replace('crisisInAny([_identityRaw, identity])', 'crisisInAny([identity])');
  H.ok(was !== osrc && disclosed.some(t => !onboarding(was, t).met), 'CALIBRATION: judging only the rewritten sentence misses some of these');

  // The strip on Home, through the same two pieces, and as text: they typed this. If the strip leaves Home, there is nothing to check.
  if (/\bid="identity-text"/.test(H.html)) {
    const strip = stored => {
      const el = { innerHTML: '' };
      const g = { ls: k => k === 'totry_identity' ? stored : null, loadV() {}, vices: [], viceIsAbstinence: () => false, getDayCount: () => 1,
        document: { getElementById: id => id === 'identity-text' ? el : null, querySelector: () => null } };
      H.load(['renderIdentity', ...IDS, '_identityParts', '_escFew'], g).renderIdentity();
      return el.innerHTML;
    };
    H.eq(strip('I am becoming a person who keeps their word'), 'I am becoming a person who <em>keeps their word</em>', 'the strip on Home: the frame, then their words');
    H.eq(strip('I am becoming someone who shows up'), 'I am becoming <em>someone who shows up</em>', 'and the same for "someone who"');
    H.ok(strip('I am becoming a person who is <img src=x onerror=alert(1)> calm').indexOf('<img') === -1, 'and a tag typed into it is read back as text');
  }

  H.section('the morning never counts what was not done');
  const DAY = 86400000;
  const morning = (src, o) => {
    const el = () => ({ textContent: '', style: {} });
    const els = { 'morning-adaptive-card': el(), 'morning-adaptive-tag': el(), 'morning-adaptive-headline': el(), 'morning-adaptive-body': el() };
    const keyOf = new Function(H.extractFn('dayKeyOf') + '; return dayKeyOf;')();
    const g = {
      document: { getElementById: id => els[id] || null },
      ls: k => k === 'totry_evenings' ? (o.evening ? [Object.assign({ ts: Date.now() - DAY }, o.evening)] : []) : null,
      dayKeyOf: keyOf, dayKeyNorm: s => s, loadH() {}, loadV() {}, vices: o.vices || [], tIdx: () => 3, daysInstalled: () => 30,
      habits: Array.from({ length: 3 }, (_, i) => ({ d: [0, 0, i < o.done ? 1 : 0, 0, 0, 0, 0] })),
      activeVerses: () => [{ t: 'A verse', r: 'Ref' }], _dailyIndex: () => 0, curFaith: () => ({ divine: null }),
      faithNudgeWords: () => ({ fresh: 'Each morning is new.', act: 'a quiet minute' }),
    };
    new Function(...Object.keys(g), src + '; renderAdaptiveMorning();')(...Object.values(g));
    return ['tag', 'headline', 'body'].map(k => els['morning-adaptive-' + k].textContent).join(' | ');
  };
  const msrc = H.extractFn('renderAdaptiveMorning');
  const SCORES = /\bmiss(?:ed)?\b|\bskip|\bpartial\b|notice it|\bcoast\b|\bharder\b|only \d|didn.t (?:reflect|do)|[0-2]\/3/i;
  const states = [];
  [0, 1, 2, 3].forEach(done => [null, 1, 2, 3, 4, 5].forEach(rating => states.push({ done, evening: rating ? { rating, release: '' } : null })));
  const said = states.map(s => morning(msrc, s));
  H.ok(said.every(t => t.length > 20), 'every one of the ' + states.length + ' yesterdays gets a real card');
  const bad = said.filter(t => SCORES.test(t));
  H.ok(!bad.length, 'and none of them scores the day or pushes for more' + (bad.length ? ' — "' + bad[0].slice(0, 120) + '"' : ''));
  H.ok(said.some(t => /strong day/.test(t)), 'CALIBRATION: the strong-day card was among them');
  const pushed = morning(msrc.replace('Nothing to prove today.', 'Don\\\'t coast.'), { done: 3, evening: { rating: 5 } });
  H.ok(SCORES.test(pushed), 'CALIBRATION: with the old push put back, this check sees it');
  H.ok(/You wrote: "the argument"/.test(morning(msrc, { done: 0, evening: { rating: 1, release: 'the argument' } })), 'a hard night is met with their own words');
  H.ok(!/cant go on/.test(morning(msrc, { done: 0, evening: { rating: 1, release: 'i cant go on', flagged: true } })), 'unless those words raised the safety check: they are never quoted back at breakfast');

  H.section('the evening ends when it is saved');
  const evening = (src, o) => {
    const log = [], saved = {};
    const g = {
      dayKeyOf: () => '4/12/2026', nightKey: () => '4/12/2026', _eveningHolds() {}, getDayCount: () => 9, dayRating: 3, reconcileBurns() {}, logEvent() {}, autoTickHabits() {}, renderHomeHabits() {},
      ls: (k, v) => { if (v === undefined) return saved[k] || null; saved[k] = v; if (k === 'totry_evenings') log.push('saved'); },
      window: {}, crisisInAny: f => f.some(x => /cant go on/.test(x)) ? 'suicide' : null,
      document: { getElementById: id => id === 'evening-release' ? { value: o.release || '' } : null, querySelectorAll: () => [],
        createElement: () => ({ style: {} }), body: { appendChild() { log.push('sheet'); } } },
      showCrisisResponse: (_, k) => log.push('met:' + k), showEveningDone: () => log.push('ending'), haptic: h => log.push('haptic:' + h), showToast() {},
      askConfirm: () => log.push('popup'), generateShareCard: () => log.push('share'), setTimeout: f => { log.push('timer'); f(); },
    };
    new Function(...Object.keys(g), src + '; completeEvening();')(...Object.values(g));
    return { log, row: (saved.totry_evenings || [])[0] };
  };
  const esrc = H.extractFn('completeEvening');
  const calm = evening(esrc, { release: 'the argument at work' });
  H.eq(calm.log, ['saved', 'ending', 'haptic:success'], 'saved, then the ending, and nothing timed or popped up after it');
  const hard = evening(esrc, { release: 'i cant go on' });
  H.ok(hard.row && hard.row.release === 'i cant go on' && hard.row.flagged === true, 'a disclosure is kept, and flagged');
  H.ok(hard.log.indexOf('met:suicide') > 0 && hard.log.indexOf('ending') < 0 && hard.log.indexOf('haptic:success') < 0, 'they are met with help, and no ending or celebration lands on top of it');
  const moved = evening(esrc.replace('if(_evCrisis){', 'showEveningDone(); if(_evCrisis){'), { release: 'i cant go on' });
  H.ok(moved.log.indexOf('ending') >= 0, 'CALIBRATION: an ending moved above the crisis branch is seen');

  // The ending itself, over a small stand-in page: alone on screen, and the examen offered only to somebody who has not done it.
  const ending = examens => {
    const cls = new Set(['stepped']);
    const el = () => ({ style: {} });
    const els = { 'evening-done': el(), 'evening-done-examen': el(), 'tab-reflect': { scrollTop: 400 },
      'reflect-panel-evening': { classList: { add: c => cls.add(c), remove: c => cls.delete(c) }, querySelector: () => null } };
    const L = H.load(['showEveningDone', 'eveningFinished', '_examenDoneToday', 'nightKey'], { document: { getElementById: id => els[id] || null }, ls: () => examens });
    L.showEveningDone();
    return { cls, els };
  };
  const a = ending([]), b = ending([{ ts: Date.now() }]);
  H.ok(a.els['evening-done'].style.display === 'block' && a.cls.has('ritual-ended') && !a.cls.has('stepped') && a.els['tab-reflect'].scrollTop === 0, 'the ending is shown, alone, from the top');
  H.ok(a.els['evening-done-examen'].style.display === '' && b.els['evening-done-examen'].style.display === 'none', 'the five questions are offered once, to somebody who has not done them tonight');
  H.ok(/\.ritual-ended > \*:not\(#evening-done\)\{display:none !important\}/.test(H.html), 'and the form behind it is off the screen');
  H.ok(!/Rest in peace/i.test(H.code(H.extractFn('saveExamen'))) && /Sleep well/.test(H.extractFn('saveExamen')), 'the last button of the night says "Sleep well"');

  H.section('back from the evening goes where they came from');
  const back = (name, prev) => {
    let made = null;
    const went = [];
    const g = { document: { getElementById: id => id === 'ios-nav-lead' ? { appendChild: b => { made = b; } } : null, createElement: () => ({ setAttribute() {} }) },
      window: { __prevTab: prev }, TAB_PARENT: { reflect: 'soul', morning: 'soul' }, HUB_LABELS: { soul: 'Soul', home: 'Today' }, svgIcon: () => '', go: t => went.push(t) };
    new Function(...Object.keys(g), H.extractFn('updateHubBackBar') + '; updateHubBackBar(' + JSON.stringify(name) + ');')(...Object.values(g));
    made.onclick();
    return made.innerHTML.replace(/<[^>]+>/g, '') + ' -> ' + went[0];
  };
  H.eq(back('reflect', 'home'), 'Today -> home', 'the evening opened from Today');
  H.eq(back('morning', 'home'), 'Today -> home', 'and the morning opened from Today');
  H.eq(back('reflect', 'soul'), 'Soul -> soul', 'opened from Soul it still goes back to Soul');
};
