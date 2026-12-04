// The trend counted weigh-ins, not days, so somebody weighing weekly read a "trend" two weeks behind their body.
module.exports = H => {
  H.section('the weight trend is smoothed by days');
  const DAY = 86400000, now = Date.now();
  const T = H.load(['getTrendWeight']).getTrendWeight;
  const at = pairs => pairs.map(([d, w]) => ({ ts:new Date(now - d * DAY).toISOString(), weight:w }));
  H.approx(T(at([[28, 87.9], [14, 86.1], [0, 84.2]])), 84.2, 0.1, 'a weigh-in a fortnight after the last one is nearly all the new reading');
  H.eq(T(at([[2, 80], [1, 81], [0, 79]])), 79.9, 'daily weigh-ins are smoothed exactly as before (a quarter of each new day)');
  H.ok(T(at([[1, 80], [0.02, 82]])) < 80.6, 'one heavy morning does not become the trend');
  H.eq(T(at([[0, 79], [2, 80], [1, 81]])), 79.9, 'the order they are stored in does not matter');
  H.eq(T([{ date:new Date(now).toISOString(), weight:'82.4' }, { ts:'nonsense', weight:90 }, { ts:now, weight:0 }]), 82.4, 'a dateless or empty row is left out, not read as 1970');
  H.eq(T([]), null, 'nobody weighed, no trend');

  H.section('the weight tile is the scale, and the trend is named under it');
  const draw = body => {
    const box = { style:{}, innerHTML:'' };
    const F = H.load(['renderBodySystemReport','getTrendWeight','dayKeyOf','wFmt','wDelta'], {
      document:{ getElementById:id => id === 'body-system-report-grow' ? box : null }, window:{}, nutGentle:() => false,
      wUnit:() => 'kg', kgToDisp:n => n, computeAdaptiveTDEE:() => null, svgIcon:() => '',
      getUnifiedTraining:() => [{ ts:new Date(now - DAY).toISOString(), volume:5000 }],
      ls:k => k === 'totry_body' ? body : null });
    F.renderBodySystemReport();
    return box.innerHTML.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
  };
  const weekly = draw(at([[21, 86], [14, 85.6], [7.1, 85.2], [0, 84.2]]));
  H.ok(/\|84\.2kg\|trend 84\.\d\|/.test(weekly), 'it shows 84.2, the last weigh-in, with "trend" under it: ' + (weekly.match(/\|84\.2kg\|[^|]*/) || ['missing'])[0]);
  const gap = draw(at([[29, 88], [28, 88], [0, 84]]));
  H.ok(/trend −1(\.0)?kg a week/.test(gap), 'four kilos over four weeks is said as one a week, not as this week: ' + (gap.match(/trend −[^|·]*/) || ['missing'])[0]);
};
