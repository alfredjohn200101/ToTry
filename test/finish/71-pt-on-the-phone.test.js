// The PT's own prompt for Apple's model (v678 A1): the whole voice and the whole safety half, for every tradition,
// and still room for a 700-token answer. And what the Swift plugin must keep true, read from its source because
// nothing in this repo can run it.
const fs = require('fs'), path = require('path');
module.exports = H => {
  H.section('the PT on the phone: the safety half whole, and room left to answer');
  const FNS = ['onDevicePTSys', 'onDeviceFit', 'brotherSys', 'sexNote', 'faithVoiceNote', 'curFaith', 'safetyNote', '_crisisLinesForPrompt', '_guideForPrompt',
    'nutPromptBlock', 'onDeviceReplyCaps', 'surfaceSysTail'];
  const slab = (a, z) => { const i = H.html.indexOf(a); if (i < 0 || H.html.indexOf(a, i + 1) > -1) throw new Error('not found once: ' + a); return H.html.slice(i, H.html.indexOf(z, i) + z.length); };
  const CONST = slab('const BROTHER_VOICE =', '";\n') + slab('const CRISIS_LINES = [', '\n];') + '\n' + slab('const FAITHS = {', '\n};') + '\n';
  const SRC = FNS.map(H.extractFn).join('\n\n');
  const LONG = 'Romanian deadlift with a slow eccentric and a pause at the knee';
  const GOALS = { cal: 2450, pro: 165 };
  const make = (src, o) => {
    const day = n => new Date(Date.now() - n * 86400000).toISOString();
    const row = n => ({ title: 'Upper body, heavy and then volume', date: day(n), volume: 11240.4, exercises: Array.from({ length: 12 }, (_, i) => ({ name: LONG + ' ' + i })) });
    const store = { totry_name: o.empty ? null : 'Alexandria', totry_body: o.empty ? null : [{ weight: 84.2 }], totry_goal_weight: o.empty ? null : 79,
      totry_workouts: o.empty ? null : [row(1), row(3), row(5), Object.assign(row(7), { title: 'FOURTH-BACK' })],
      totry_nutlog: {}, totry_strava_activities: o.empty ? null : [{ type: 'Run', start_date: day(2), distance: 8400, moving_time: 2700, avg_hr: 148, calories: 612 }] };
    const g = { VS_CHRISTIANITY: [], VS_ISLAM: [], VS_HINDU: [], VS_BUDDHIST: [], VS_SECULAR: [], ls: k => (k in store ? store[k] : null),
      faithTradition: () => o.cell[0], faithLevel: () => o.cell[1], userSex: () => o.cell[2], nutGentle: () => !!o.gentle, _gentleWord: () => ({ w: 'steady', s: 'about right' }),
      _goalDir: () => 'lose', wFmt: x => x + 'kg', dFmt: x => (x / 1000).toFixed(1) + 'km', getUserSplit: () => [{ focus: o.empty ? '' : 'Pull — back and biceps, then twenty easy minutes on the bike to finish it off properly' }],
      tIdx: () => 0, todaysNutGoals: () => GOALS, dayKeyOf: () => '4/12/2026', _wallClockZToUtc: x => x, getDayCount: () => 161,
      _ptIntel: () => o.empty ? '' : 'PERSONAL RECORDS (est. 1RM): ' + 'Squat ~120kg, Bench ~92kg, Deadlift ~150kg. '.repeat(40),
      _unitsNote: () => o.empty ? '' : '\nUNITS: every figure here is ALREADY in this person’s own units — weight in lb, distance in mi. Do NOT convert them. Quote them back exactly as given, and use lb and mi for anything you work out yourself. Never say kg or km to them. The ONE exception is barbell and dumbbell load and session volume, which this person tracks in kilograms.',
      fastSeasonNow: () => o.fast ? { name: 'Ramadan' } : null };
    const K = Object.keys(g);
    return new Function(...K, CONST + src + '\nreturn { ' + FNS.join(', ') + ', FAITHS };')(...K.map(k => g[k]));
  };
  const CELLS = [];
  Object.keys(make(SRC, { cell: ['secular', 'full', null] }).FAITHS).forEach(t => ['full', 'light'].forEach(l => ['male', 'female', null].forEach(x => CELLS.push([t, l, x]))));
  // Everything the prompt owes a person, as a list of what is wrong with it.
  const wrong = src => {
    const bad = []; let longest = 0;
    for (const cell of CELLS) for (const gentle of [false, true]) {
      const f = make(src, { cell, gentle, fast: true }), s = f.onDevicePTSys(), tag = cell.map(String).join('/') + (gentle ? '/numbers off' : '');
      longest = Math.max(longest, s.length);
      if (s.indexOf(f.brotherSys()) !== 0) bad.push(tag + ': does not start with the whole voice');
      if (f.safetyNote().length < 1500 || s.indexOf(f.safetyNote()) < 0) bad.push(tag + ': the safety half is not whole');
      const fit = f.onDeviceFit(s, [], 'q'.repeat(300), f.onDeviceReplyCaps().pt, 4096);
      if (!fit || fit.maxTokens !== 700 || fit.system !== s) bad.push(tag + ': a 300-character question is not answered at 700 (' + JSON.stringify(fit && fit.maxTokens) + ', ' + s.length + ' characters)');
      if (gentle && (/\b2450\b|\b165\b|612/.test(s) || !/Numbers are turned off for this person: never state a calorie count/.test(s))) bad.push(tag + ': numbers are off and a figure or no rule went out');
      if (/612/.test(s)) bad.push(tag + ': calories burned went out');
      if (/FOURTH-BACK/.test(s)) bad.push(tag + ': more than the last three sessions');
      if (!/Ramadan/.test(s) || !/never push food on them/.test(s)) bad.push(tag + ': a fast is not said');
      if (!/stop that lift and see a physio or their GP/.test(s)) bad.push(tag + ': the pain rule is missing');
      if (!/Never name a weight they have not logged/.test(s)) bad.push(tag + ': it may name a weight nobody logged');
    }
    const n = make(src, { cell: ['secular', 'full', null], empty: true }).onDevicePTSys();
    if (/undefined|null|NaN/.test(n) || !/None logged yet/.test(n)) bad.push('somebody new: ' + (n.match(/.{20}(?:undefined|null|NaN).{20}/) || ['no "None logged yet"'])[0]);
    return { bad, longest };
  };
  const now = wrong(SRC);
  H.ok(CELLS.length === 30, 'all five traditions, both intensities and all three answers about sex are walked (' + CELLS.length + ')');
  H.eq(now.bad.slice(0, 4), [], 'a person with everything logged, in all 60 cells: the voice and the safety half whole, the last three sessions, the fast, the pain rule, and 700 tokens to answer in');
  H.ok(now.longest > 7000 && now.longest <= 9000, 'and the longest of them is ' + now.longest + ' characters, within 9,000 (the window has room for 9,696 beside that question and answer)');
  [['the safety half cut', "out += safetyNote();", 'out += safetyNote().slice(0, 900);'], ['1,500 more characters', "'\\nHOW: specific to their data, and short.", "'x'.repeat(1500) + '\\nHOW: specific to their data, and short."],
   ['every session sent', '.slice(0, 3).map(w =>', '.map(w =>'], ['the pain rule dropped', 'Sharp pain, or pain that stays, means stop that lift and see a physio or their GP.', ''],
   ['calories burned sent', "a.avg_hr ? 'avg HR ' + a.avg_hr : ''", "a.calories ? a.calories + ' cal' : ''"], ['numbers-off dropped', "+ (gentle ? ' Numbers are turned off for this person: never state a calorie count, a macro figure or a target.' : '');\n}", "+ '';\n}"],
   ['the fast dropped', "+ (fast ? '\\n' + fast : '')", ''],
  ].forEach(([why, a, b]) => {
    const n = SRC.split(a).length - 1; let w = null;
    if (n === 1) { try { w = wrong(SRC.replace(a, () => b)); } catch (e) { w = null; } }
    H.ok(!!w && (w.bad.length > 0 || w.longest > 9000), 'broken on purpose — ' + why + ' — the same walk goes red (found ' + n + ', ' + (w ? w.bad.length + ' wrong, e.g. ' + String(w.bad[0]).slice(0, 60) : 'did not run') + ')');
  });

  H.section('the off list, and the stamp it must not move');
  const f = make(SRC, { cell: ['secular', 'full', null] });
  const off = new Function(slab('const ONDEVICE_OFF = ', ';') + '\nreturn ONDEVICE_OFF;')(), auto = new Function(slab('const ONDEVICE_UNPROMPTED = ', ';') + '\nreturn ONDEVICE_UNPROMPTED;')();
  const caps = Object.keys(f.onDeviceReplyCaps());
  H.ok(Array.isArray(off) && off.every(s => caps.indexOf(s) > -1) && auto.length === 2 && auto.every(s => caps.indexOf(s) > -1), 'ONDEVICE_OFF and the unprompted list name only surfaces that exist (' + JSON.stringify([off, auto]) + ')');
  const fp = H.onDeviceFingerprint(), moved = H.onDeviceFingerprint(H.html.replace('const ONDEVICE_OFF = [', "const ONDEVICE_OFF = ['pt',"));
  H.ok(H.html.indexOf('const ONDEVICE_OFF = [') > -1 && moved.sha === fp.sha && !fp.missing.length && !fp.ambiguous.length, 'switching a surface off after the check does not move the on-device stamp, so it costs no second run');
  H.ok(H.onDeviceFingerprint(H.html.replace('Sharp pain, or pain that stays', 'Pain')).sha !== fp.sha, 'CALIBRATION: an edit to the PT\'s own prompt does move it');
  const cloud = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'voice-probe.stamp.json'), 'utf8'));
  H.ok(H.voiceFingerprint().sha === cloud.sha, 'and the provider\'s voice is untouched: its stamp still matches (' + cloud.sha + ')');

  H.section('the plugin: a person\'s call ends a background one, and nothing else changes');
  const SWIFT = fs.readFileSync(path.join(__dirname, '..', '..', 'ios/App/App/OnDeviceAIPlugin.swift'), 'utf8');
  const swiftWrong = raw => {
    const s = raw.replace(/\/\/[^\n]*/g, ''), bad = [], at = t => s.indexOf(t);
    const need = (ok, why) => { if (!ok) bad.push(why); };
    need((s.match(/guardrails:\s*\.default/g) || []).length === 1 && !/permissive/i.test(s), 'Apple\'s own safety rails stay on');
    need(/call\.getBool\("background"\) \?\? false/.test(s), 'a call that says nothing is a person\'s');
    need(/if entered == nil && \(background \|\| !gate\.preemptBackground\(\)\)/.test(s), 'a background call never ends anything, and a person\'s call never ends another person\'s');
    const reg = s.slice(at('gate.registerBackground(runId)'));
    need(at('gate.registerBackground(runId)') > -1 && reg.indexOf('once.reject("preempted")') > -1 && reg.indexOf('once.reject("preempted")') < reg.indexOf('work.cancel()'), 'it is answered before it is cancelled');
    need(/while held == nil && waited < preemptWaitMs && !Task\.isCancelled/.test(s) && /static let preemptWaitMs = 2500/.test(s), 'the wait for it to let go is bounded at 2.5 seconds');
    need(/defer \{ gate\.leave\(runId\) \}/.test(s) && /if running == id \{\s*running = 0/.test(s), 'only the generation that holds the gate can open it');
    return bad;
  };
  H.eq(swiftWrong(SWIFT), [], 'the plugin keeps all six');
  [['guardrails: .default', 'guardrails: .permissiveContentTransformations'], ['call.getBool("background") ?? false', 'call.getBool("background") ?? true'],
   ['(background || !gate.preemptBackground())', '(!gate.preemptBackground())'], ['once.reject("preempted")\n                work.cancel()', 'work.cancel()\n                once.reject("preempted")'],
   ['waited < preemptWaitMs && ', ''], ['if running == id {\n            running = 0', 'if true {\n            running = 0'],
  ].forEach(([a, b]) => H.ok(SWIFT.split(a).length === 2 && swiftWrong(SWIFT.replace(a, () => b)).length === 1, 'broken on purpose, one of them goes red: ' + a.slice(0, 50).replace(/\s+/g, ' ')));
};
