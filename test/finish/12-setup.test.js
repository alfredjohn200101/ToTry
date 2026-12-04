// Setup: the picture draws, each chip is the kind of fight it really is, and "I'll do this later" puts off one
// step without losing what was typed or skipping the check on it. The real functions run over a small page.
module.exports = H => {
  const steps = ['ob1', 'ob2', 'ob-moment', 'ob-what', 'ob-fork', 'ob3', 'ob-why', 'ob-faith', 'ob4', 'ob5', 'ob6'];
  const detect = t => /i want to kill myself/i.test(String(t)) ? 'suicide' : null;   // stand-in; npm run crisis drives the real one
  const NAMES = ['obSkipMoment', 'obLater', 'obNextToWhy', 'finishWhyStep', 'obNext', 'obPersistVices', '_identitySentence', '_identityLead', '_identityGap', '_identityNamed', '_identityUnframe'];
  const build = corrupt => {
    const srcs = NAMES.map(n => H.extractFn(n)).join('\n');
    const src = corrupt ? corrupt(srcs) : srcs;
    if (corrupt && src === srcs) throw new Error('the injection changed nothing');
    return (at, typed, vices) => {
      const store = {}, met = [], drawn = [], left = [], els = {};
      const mk = id => { const c = new Set(); return { id, value: (typed && typed[id]) || '', textContent: '', style: {}, dataset: {}, c,
        classList: { add: x => c.add(x), remove: x => c.delete(x), contains: x => c.has(x) } }; };
      const el = id => els[id] || (els[id] = mk(id));
      steps.forEach(el); el(at).c.add('active');
      const season = { dataset: { season: 'Fighting' } };
      const document = { getElementById: el,
        querySelectorAll: s => s === '.ob-step' ? steps.map(el) : [],
        querySelector: s => s === '.ob-step.active' ? steps.map(el).find(e => e.c.has('active')) : s === '.season-chip.on' ? season : null };
      const ls = (k, v) => { if (v === undefined) return store[k] === undefined ? null : store[k]; store[k] = v; };
      const fns = new Function('document', 'window', 'ls', 'journalCrisisOf', 'crisisInAny', 'journalMeetCrisis', 'classifyVice', 'renderLifeWoven', 'obDots',
        'logEvent', 'finishOnboard', 'obVices', 'partnerAnswered', 'hasPartner', 'userName', src + '; return {' + NAMES.join(',') + '};')(
        document, { scrollTo() {} }, ls, detect, ps => ps.map(detect).find(Boolean) || null, k => { if (!k) return false; met.push(k); return true; }, n => 'type:' + n, id => drawn.push(id), () => {},
        () => {}, () => left.push('home'), vices || [], false, false, 'Sam');
      return { fns, store, met, drawn, left, now: () => steps.filter(s => els[s].c.has('active')).join() };
    };
  };
  const page = build();

  H.section('setup: skipping the first question still draws the picture');
  const sk = page('ob-moment'); sk.fns.obSkipMoment();
  H.ok(sk.now() === 'ob-what' && sk.drawn.join() === 'ob-woven', '"Nothing right now, show me around" lands on the picture with it drawn (' + sk.now() + ', drew ' + sk.drawn + ')');

  H.section('setup: each chip is the kind of fight it really is');
  const i = H.html.indexOf('id="vchip-wrap"'), wrap = H.html.slice(i, H.html.indexOf('id="ob-custom"', i));
  const chips = [...wrap.matchAll(/toggleChip\(this,'([^']+)'\)">([^<]+)</g)];
  H.ok(chips.length === 12 && chips.every(m => m[1] === m[2]), 'twelve chips were read from the page, each labelled with what it stores (' + chips.length + ')');
  const names = chips.map(m => m[1]);
  H.ok(!names.some(n => /PMO|Social media/.test(n)), 'no chip needs a forum to explain it, and none calls every app a vice');
  const want = { 'Food binging': 'watch', Anger: 'watch', Overthinking: 'watch', Laziness: 'watch', Overspending: 'watch', Loneliness: 'watch', Doomscrolling: 'moderate',
    'Lust / porn': 'quit', Weed: 'quit', Vaping: 'quit', Gambling: 'quit', Alcohol: 'quit' };
  H.eq(names.slice().sort(), Object.keys(want).sort(), 'and the twelve are the ones this test knows');
  const kinds = run => { const r = run('ob5', {}, names.concat('biting my nails')); r.fns.obNext(6); return r; };
  const k = kinds(page), got = {}; (k.store.totry_v || []).forEach(v => { got[v.n] = v.mode; });
  H.eq(Object.keys(want).filter(n => got[n] !== want[n]).join() || 'none', 'none', 'nobody is told to quit anger or loneliness, and the phone is cut down rather than given up');
  H.ok(got['biting my nails'] === 'quit', 'something they typed themselves is still a quit');
  H.ok((k.store.totry_v || []).length === 13 && k.store.totry_v.every(v => v.t === '' && v.fightingSince && v.startDate), 'no card is given a trigger nobody named');
  const badK = kinds(build(s => s.replace("'Anger':'watch'", "'Anger':'quit'")));
  H.ok(badK.store.totry_v.find(v => v.n === 'Anger').mode === 'quit', 'CALIBRATION: with one kind corrupted, the stored fight changes');
  const type = H.load(['classifyVice'], {}).classifyVice;
  H.ok(type('Lust / porn') === 'porn' && type('Doomscrolling') === 'scrolling', 'both renamed chips still reach their own playbook (' + type('Lust / porn') + ', ' + type('Doomscrolling') + ')');

  H.section('setup: a disclosure typed beside the chips keeps the chips and drops only the sentence');
  const dis = page('ob5', { 'ob-custom': 'i want to kill myself' }, ['Weed', 'Anger']); dis.fns.obNext(6);
  H.ok(dis.met.join() === 'suicide' && (dis.store.totry_v || []).map(v => v.n).join() === 'Weed,Anger', 'met once, two chips kept, the sentence is not a fight (' + (dis.store.totry_v || []).map(v => v.n) + ')');

  H.section('setup: "I’ll do this later" puts off one step, keeps what was typed, and checks it');
  const obStart = H.html.indexOf('<div class="ob" id="onboard">'), obHtml = H.html.slice(obStart, H.html.indexOf('finishOnboard()">', obStart));
  H.ok((obHtml.match(/onclick="obLater\(\)">I’ll do this later/g) || []).length === 4 && (obHtml.match(/obQuickFinish\(\)/g) || []).length === 1, 'all four say it and do it; only "Take me in" leaves setup');
  const cases = [['ob3', 'ob-identity', 'totry_identity', 'ob-why'], ['ob-why', 'ob-why-text', 'totry_why', 'ob-faith']];
  const later = (run, c, t) => { const r = run(c[0], { [c[1]]: t }); r.fns.obLater(); return r; };
  cases.forEach(c => {
    const ok = later(page, c, 'keeps their word'), bad = later(page, c, 'i want to kill myself'), none = later(page, c, '');
    H.ok(/keeps their word/.test(ok.store[c[2]] || '') && ok.now() === c[3] && !ok.left.length, c[0] + ': what was typed is kept and the next step opens');
    H.ok(bad.met.join() === 'suicide' && !bad.store[c[2]] && bad.now() === c[3], c[0] + ': a disclosure is met, not stored, and they are not held on the screen');
    H.ok(!none.store[c[2]] && none.now() === c[3], c[0] + ': an empty box stores nothing');
    const cont = page(c[0], { [c[1]]: 'i want to kill myself' }); cont.fns[c[0] === 'ob3' ? 'obNextToWhy' : 'finishWhyStep']();
    H.ok(cont.met.join() === 'suicide' && !cont.store[c[2]] && cont.now() === c[0], c[0] + ': Continue still meets them and stays');
  });
  const noGate = build(s => s.replace('identity && !_obMet', 'identity').replace('why && !_whyMet', 'why'));
  H.ok(cases.every(c => !!later(noGate, c, 'i want to kill myself').store[c[2]]), 'CALIBRATION: with the two guards corrupted, the disclosure is stored and those checks would fail');
  const s4 = page('ob4'); s4.fns.obLater();
  H.ok(s4.now() === 'ob5' && s4.store.totry_season === undefined, 'the season list opens with one ticked; "later" does not record it as their answer');
  const s5 = page('ob5', {}, ['Weed']); s5.fns.obLater();
  H.ok(s5.now() === 'ob6' && (s5.store.totry_v || []).length === 1 && !s5.left.length, 'what they ticked is kept on the last step too');

  H.section('a fight with no streak is never shown one, on the short rows or on Home');
  const rv = H.extractFn('renderVices');
  const rows = (src, list) => { const out = [];
    new Function('vices', 'loadV', 'document', 'iosRow', 'iosList', 'viceFrequencyRead', 'viceFightDays', 'viceCleanDays', 'viceMode', 'viceIsAbstinence', 'window', 'viceNeedsCheckIn', src + '; try{ renderVices(); }catch(_){ }')(
      list, () => {}, { getElementById: () => ({ innerHTML: '', appendChild() {} }), createElement: () => ({ style: {}, classList: { add() {} } }) },
      o => { out.push([o.title, o.sub, o.value].join('|')); return ''; }, () => '', () => null, () => 6, v => v.mode === 'quit' ? 5 : 0, v => v.mode, v => v.mode === 'quit', { __fightOpen: list.length - 1 }, () => false);
    return out; };
  const three = [{ n: 'Loneliness', mode: 'watch' }, { n: 'Doomscrolling', mode: 'moderate' }, { n: 'Weed', mode: 'quit' }, { n: 'open', mode: 'quit' }];
  H.eq(rows(rv, three), ['Loneliness|Just watching|', 'Doomscrolling|Keeping in check|', 'Weed|5 days clean|Day 6'], 'loneliness has no clean days and no day count; a quit still has both');
  H.ok(/0 days clean/.test(rows(rv.replace('if(!viceIsAbstinence(v)) return', 'if(false) return'), three)[0]), 'CALIBRATION: without that line the row says "0 days clean"');
  const woven = H.code(H.extractFn('renderLifeWoven'));
  const line2 = t => /mode\s*===\s*'moderate'\)?\s*\?\s*'[Hh]olding your line'\s*:\s*'[Jj]ust watching'/.test(t);
  H.ok(line2(woven), 'Home says "holding your line" only for a limit; somebody who is only watching has no line to hold');
  H.ok(!line2(woven.replace(/vs\.some\([^?]*\?|lead\.mode[^?]*\?/, 'true ?')), 'CALIBRATION: said to everybody, the same check fails');

  H.section('the add form shows a phone example when the phone is named, and no card claims a trigger nobody gave');
  const hint = name => { const box = { placeholder: '' };
    new Function('document', 'classifyVice', H.extractFn('viceLimitHint') + '; viceLimitHint();')({ getElementById: id => id === 'v-limit' ? box : { value: name } }, type); return box.placeholder; };
  H.ok(/minutes|phone/.test(hint('Doomscrolling')) && /drinks/.test(hint('drinking')) && /drinks/.test(hint('')), 'doomscrolling gets a phone example; drinking keeps its own');
  const line = (H.extractFn('renderVices').match(/const hits = [^\n]*/) || [''])[0];
  const hits = t => new Function('v', line + ' return hits;')({ t });
  H.ok(line && hits('') === '' && hits('Various situations') === '' && hits('late at night') === 'late at night', 'the old filler and an empty trigger both read as nothing; a real one is said');
  H.ok(!/\(v\.t\s*(?:\?|\|\|)/.test(H.code(H.extractFn('renderVices'))), 'and every card asks that line, not the raw field');
};
