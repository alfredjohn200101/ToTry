// The sheet behind the red button opens on help. It was 165 to 193 words of consequences with "I'm good" as the filled
// button, so the thing a person could use was under the fold. The real functions draw the sheet here.
module.exports = H => {
  const S = require('./lane-c-sheet.js')(H);
  const NAMES = ['openMomentStakes', 'openGambleMoment', '_momentHelpHTML', '_planCardHTML', '_reframeHTML', 'iosRow', 'iosList', 'svgIcon', '_escFew', 'plural',
    '_viceStakeKind', 'viceMode', 'viceIsAbstinence', 'viceCleanDays', 'viceStreakAnchor', '_calDaysSince', 'viceSpendPicture', '_moneyLineHTML', '_esc'];
  const ago = d => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString(); };
  const plan = { why: 'My kids get the calm version of me', move: 'Walk to the corner and back' };
  const open = (v, edit) => {
    const s = S.stage(NAMES, { vices: [v], _wholeLifeReframe: () => [], viceSpendFromBank: () => null,
      _moneyLineFor: () => ({ name: 'Gambling Helpline', contact: '1800 858 858', detail: 'free, 24 hours', region: 'Australia' }) }, edit);
    s.fns.openMomentStakes(0);
    return s.drawn[0] || S.read('');
  };
  const KINDS = {
    'a behaviour, quitting': { n: 'Porn', mode: 'quit', startDate: ago(40) },
    'a substance, quitting': { n: 'Weed', mode: 'quit', startDate: ago(40), costAmount: 30, costPer: 'week' },
    'a substance, keeping in check': { n: 'Vape', mode: 'moderate', costAmount: 30, costPer: 'purchase', lastsDays: 30, lastPurchase: ago(12) },
    'just watching': { n: 'Scrolling', mode: 'watch' },
  };
  const judge = (d, name, say) => {
    const filled = d.buttons.filter(b => b.filled), last = d.buttons[d.buttons.length - 1] || {}, at = t => d.text.indexOf(t);
    say(filled.length === 1 && /^Breathe with me/.test(filled[0].text) && /openBreath\(/.test(filled[0].act), name + ': the one filled button is help — "' + filled.map(b => b.text).join(', ') + '"');
    say(d.buttons[0] && d.buttons[0].filled, name + ': and it is the first thing to press');
    say(at('Stay with me') > at('Breathe with me') && at('Hungry, angry') > at('Stay with me') && at('talk') > at('Hungry, angry'), name + ': then stay with me, the four questions, and someone to talk to');
    say(d.buttons.filter(b => b.row).length === 3, name + ': three rows, no more');
    say(last.quiet && last.text === 'The wave’s passing — I’m good' && last.act === '_momentWin(0)', name + ': "I’m good" is the last quiet line and still records the win');
    say(!/\bclean\b|streak|keeps it|ends it|restarts|reclaimed|\bfall(ing)?\b/i.test(d.text), name + ': nothing counts, warns or argues');
  };

  H.section('the red button opens on help, not on a list of consequences (v678)');
  Object.keys(KINDS).forEach(k => {
    const bare = open(KINDS[k]), own = open(Object.assign({ plan }, KINDS[k]));
    judge(bare, k, H.ok);
    H.ok(bare.words <= 75, k + ': ' + bare.words + ' words on the sheet (it was 165)');
    H.ok(own.text.indexOf(plan.why) > 0 && own.text.indexOf(plan.why) < own.text.indexOf('Breathe with me'), k + ': their own plan comes first, in their words');
    H.ok(own.words <= 95, k + ': ' + own.words + ' words with a plan (it was 193)');
  });
  H.ok(/don’t need to buy for another 18 days/.test(open(KINDS['a substance, keeping in check']).text), 'somebody keeping it in check still hears the one fact about their own cupboard');
  H.ok(!/need to buy/.test(open(KINDS['a substance, quitting']).text), 'and somebody quitting is not told when they next need to buy');
  const nasty = open({ n: 'Porn', mode: 'quit', plan: { why: '<img src=x onerror=boom()>', move: '"><b>' } });
  H.ok(!/<img|"><b>/.test(nasty.html) && /&lt;img/.test(nasty.html), 'a plan is their words, never markup');

  H.section('the gambling sheet has the same shape and keeps its helpline (v678)');
  const g = open({ n: 'Pokies', mode: 'quit', startDate: ago(9), plan });
  const gf = g.buttons.filter(b => b.filled);
  H.ok(/Before you put it on/.test(g.text) && gf.length === 1 && /^Breathe with me/.test(gf[0].text), 'one filled button, and it is a breath');
  H.ok(g.text.indexOf('1800 858 858') > 0 && /href="tel:1800858858"/.test(g.html), 'the helpline is there and dials');
  H.ok(g.text.indexOf('1800 858 858') < g.text.indexOf('how much have you actually got'), 'and it comes before the question about the cash');
  H.ok(/_momentWin\(0\)/.test(g.html) && /_gambleStakes\(0\)/.test(g.html), 'the win and the truth about the money are both still there');
  H.ok(!/\.focus\(\)/.test(H.extractFn('openGambleMoment')), 'and no keyboard opens by itself over the help');

  H.section('the lines that threatened people are gone everywhere');
  const all = H.code(H.html);
  ['that keeps it, or ends it', 'restarts the meter', 'is the whole streak'].forEach(t => H.ok(all.indexOf(t) < 0, '"' + t + '" is nowhere in the app'));

  // Fault injection: the old shape, one piece at a time, must fail the same judge.
  const broke = (edit, why) => { let bad = 0; const d = open(KINDS['a behaviour, quitting'], edit); judge(d, 'x', ok => { if (!ok) bad++; }); H.ok(bad > 0, 'CALIBRATION: ' + why + ' is caught (' + bad + ' checks fail)'); };
  broke(s => s.replace('class="btn quiet" onclick="_momentWin(', 'class="btn primary" onclick="_momentWin('), '"I’m good" drawn as the filled button');
  broke(s => s.replace('You only have to outlast this one.', 'This exact moment is the whole streak.'), 'a line about the streak');
  broke(s => s.replace("_momentHelpHTML(i,'I need to talk to someone')+", ''), 'the help taken out');
};
