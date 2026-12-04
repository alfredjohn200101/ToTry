// What only shows once the separate pieces of v679 are in one app: two of them changed the same line, or one made a
// rule the other had to follow. Each check runs the real functions from the joined bundle.
module.exports = H => {
  const at = iso => { const t = new Date(iso).getTime(); const D = class extends Date { constructor(...a) { a.length ? super(...a) : super(t); } static now() { return t; } }; return D; };

  H.section('half past midnight is still the evening they saved');
  const night = (src, now, rows) => new Function('Date', 'ls', 'ritualLog', src + '; return [_eveningSavedToday(), _examenDoneToday()];')(
    at(now), () => rows, () => rows);
  const srcs = ['dayKeyOf', 'dayKeyNorm', 'nightKey', '_eveningSavedToday', '_examenDoneToday'].map(n => H.extractFn(n)).join('\n');
  const thu = [{ ts: new Date('2026-12-03T21:10:00').toISOString() }];
  H.eq(night(srcs, '2026-12-04T00:40:00', thu), [true, true], 'at 00:40 the ending shows, not the form again, and the examen is not offered twice');
  H.eq(night(srcs, '2026-12-04T19:00:00', thu), [false, false], 'and by the next evening both are open again');
  const old = srcs.replace(/nightKey\(\)/g, 'dayKeyOf()').replace(/nightKey\(e\.ts\)/g, 'dayKeyOf(e.ts)');
  H.ok(old !== srcs && night(old, '2026-12-04T00:40:00', thu)[0] === false, 'CALIBRATION: by the calendar day, the form comes back over a saved evening');

  H.section('Home names one fight, and never tells a watcher they hold a line');
  const woven = H.code(H.extractFn('renderLifeWoven'));
  const i = woven.indexOf("let fightTxt='Yours to name'"), j = woven.indexOf('\n  }', i);
  H.ok(i > 0 && j > i, 'the fight line was found');
  const line = (src, vice, view) => new Function('s', 'loadV', 'vices', 'leadFightIdx', 'viceIsAbstinence', 'plural', 'const vs=s.fight.vices; ' + src + '\n  } return fightTxt;')(
    { fight: { vices: [view] } }, () => {}, [vice], () => 0, v => v.mode === 'quit', (n, w) => n + ' ' + w + (n === 1 ? '' : 's'));
  const block = woven.slice(i, j);
  const say = (src, o) => line(src, { n: 'x' }, Object.assign({ name: 'x' }, o));
  H.eq([say(block, { mode: 'watch' }), say(block, { mode: 'moderate' }), say(block, { mode: 'quit', cleanDays: 0 }), say(block, { mode: 'quit', cleanDays: 3 }), say(block, { mode: 'letgo', kind: 'letgo', letGoDays: 4 })],
    ['Just watching', 'Holding your line', 'Day one', '3 days clean', 'Letting go, day 4'], 'each kind of fight gets its own true words');
  H.ok(say(block.replace("lead.mode==='moderate' ? 'Holding your line' : 'Just watching'", "'Holding your line'"), { mode: 'watch' }) === 'Holding your line', 'CALIBRATION: with one branch dropped in the join, the watcher is told they hold a line');
};
