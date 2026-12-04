// HOME ASKS FOR ONE THING. The order under the greeting is fixed, one slot holds one card, and one button is blue.
// The real functions run with a fixed clock; stubs only for what they do not own.
module.exports = H => {
  const at = (hour, min) => new Date(2026, 10, 18, hour, min || 0, 0).getTime();       // a Wednesday
  const clock = t => class extends Date { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } };
  const mkEl = () => ({ style: { display: 'none' }, innerHTML: '', textContent: '', dataset: {}, checked: false, setAttribute() {} });
  const HOUR = 3600000;

  // One person, one moment: what the hero, the slot and the row show.
  const home = (o, patch) => {
    const els = {}, store = Object.assign({}, o.store);
    const get = id => els[id] || (els[id] = mkEl());
    const D = clock(o.t);
    const document = { getElementById: get, querySelector: () => null, querySelectorAll: () => [], body: { setAttribute() {} } };
    const ls = (k, v) => (v === undefined ? (k in store ? store[k] : null) : (store[k] = v));
    const names = ['homeSlot', 'renderHomeGreeting', 'renderNextStep', 'getNextStep', '_hardHourStep', '_nextEventStep', '_doneStep',
      '_firstNight', 'dayClosedToday', 'nightKey', 'ritualLog', 'recentSlip', 'firstRunOpen', 'getFirstRunSteps', 'isLowEnergyToday', '_nextStepCloseSub'];
    const G = Object.assign({
      Date: D, document, ls, vices: o.vices || [], loadV() {}, habits: [], loadH() {}, tIdx: () => 2,
      daysInstalled: () => (o.inst == null ? 60 : o.inst), getDayCount: () => 60, faithLevel: () => 'full',
      welcomeBackDays: () => o.away || 0, _calEvents: () => o.events || [], computeReadiness: () => null,
      getUnifiedTraining: () => o.trained || [], analyzeUrgePatterns: () => null, _viceBlockLabel: () => 'x', goalsForBrain: () => null,
    }, patch || {});
    const L = H.load(names, G);
    const slot = L.homeSlot();
    L.renderHomeGreeting(slot); L.renderNextStep(slot);
    const act = get('home-greeting-action');
    return { slot, act: act.style.display === 'none' ? '' : act.dataset.act, label: act.textContent, sub: get('home-greeting-sub').textContent,
      next: get('next-step-anchor').style.display === 'flex' ? get('next-step-text').textContent : '', step: L.getNextStep() };
  };
  const slip = { n: 'weed', lastLoss: new Date(at(12) - 48 * HOUR).toISOString() };
  const event = [{ day: 2, start: '15:00', title: 'Physio' }];
  const closed = { totry_evenings: [{ ts: new Date(at(18)).toISOString() }], totry_firstrun_dismissed: true };
  const settled = { totry_firstrun_dismissed: true };

  H.section('Home: a first night is only a first night');
  {
    // The line initApp runs on every launch, then the counter the first-night rule asks.
    const stamp = (H.code(H.extractFn('initApp')).match(/if\(!ls\('totry_start'\)\)[^;]*;/) || [''])[0];
    H.ok(!!stamp, 'calibration: the launch stamp was found');
    const days = store => {
      const ls = (k, v) => (v === undefined ? (k in store ? store[k] : null) : (store[k] = v));
      new Function('ls', stamp)(ls);
      return H.load(['daysInstalled'], { ls }).daysInstalled();
    };
    const ago = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.toISOString(); };
    H.eq(days({ totry_journey_start: ago(160) }), 161, 'a journey start with no install date on file is day 161, not tonight');
    H.eq(days({ totry_start: ago(0), totry_journey_start: ago(400) }), 1, 'calibration: installed today and anchored to the day they quit is still install day');
    H.eq(days({}), 1, 'and nothing on file is install day');
  }

  H.section('Home: the slot shows the first thing that applies, and grace leads');
  {
    const everything = { t: at(14), vices: [slip], inst: 5, away: 5, events: event, store: { totry_low_day: H.load(['dayKeyOf'], {}).dayKeyOf(new Date(at(14))) } };
    H.eq(home(everything).slot, 'grace', 'two days after a slip, grace comes before everything else that also applies');
    const acked = Object.assign({}, everything, { vices: [{ n: 'weed' }], t: at(23) });
    H.eq(home(acked).slot, 'hard', 'then the hard hour');
    const noFight = Object.assign({}, everything, { vices: [] });
    H.eq(home(noFight).slot, 'back', 'then welcome back');
    H.eq(home(Object.assign({}, noFight, { away: 0 })).slot, 'low', 'then a day they marked as low');
    H.eq(home(Object.assign({}, noFight, { away: 0, store: {} })).slot, 'first', 'then the first steps, in the first ten days');
    H.eq(home(Object.assign({}, noFight, { away: 0, store: {}, inst: 11 })).slot, 'event', 'then the next event');
    H.eq(home({ t: at(14), inst: 60, store: settled }).slot, '', 'and an ordinary afternoon shows no card there at all');
    H.eq(home({ t: at(14), vices: [Object.assign({}, slip, { lastLoss: new Date(at(14) - 80 * HOUR).toISOString() })], store: settled }).slot, '', 'calibration: past 72 hours the grace card steps back');
  }

  H.section('Home: one blue button, and after a slip it is the grace card’s');
  {
    const g = home({ t: at(14), vices: [slip], store: settled });
    H.ok(g.slot === 'grace' && g.act === '' && g.next === '', 'two days after a slip the hero has no button and NEXT is away, so the grace card holds the only one (act ' + JSON.stringify(g.act) + ')');
    const e = home({ t: at(14), events: event, store: settled });
    H.ok(e.act === 'companion' && e.next === 'Physio', 'the next event is a plain row under the one blue button');
    H.eq(home({ t: at(14), store: settled }).next, '', 'the row never repeats what the button already asks');
    const tab = H.html.slice(H.html.indexOf('<div id="tab-home"'), H.html.indexOf('<div id="tab-morning"')).replace(/<!--[\s\S]*?-->/g, '');
    H.ok(tab.length > 4000, 'the Home markup was found (' + tab.length + ')');
    H.eq((tab.match(/class="btn primary/g) || []).length, 2, 'two blue buttons are written into Home: the hero’s and the grace card’s, and they never show together');
    ['renderHomeHabits', 'renderTodayForYou', 'renderWeeklyCheckin', 'renderProactiveNudge', 'renderHomeInsight', 'renderLifeWoven', 'renderFirstRun', 'renderReadinessCard', 'renderWeeklyReflectionCard', 'renderHomeQuickWins']
      .forEach(n => H.ok(!/btn primary/.test(H.code(H.extractFn(n))), n + ' draws no second blue button'));
  }

  H.section('Home: the first night asks how they are');
  {
    [19, 23, 2].forEach(h => {
      const p = home({ t: at(h), inst: 1, store: {} });
      H.ok(p.act === 'feeling' && p.label === 'How are you right now?' && p.step.action === 'feeling', h + ':00 on install day: the button and the step open the Feeling Door (' + p.label + ' / ' + p.step.action + ')');
      H.ok(!/ritual|close|look back/i.test(p.sub + p.step.text), h + ':00 on install day offers no ritual');
    });
    H.eq(home({ t: at(19), inst: 2, store: {} }).act, 'evening', 'calibration: the second night offers to close the day');
    H.eq(home({ t: at(9), inst: 1, store: {} }).act, 'morning', 'calibration: the first morning offers the morning');
  }

  H.section('Home: a closed day is asked for nothing more');
  {
    const c = home({ t: at(19), store: closed, events: [{ day: 2, start: '20:00', title: 'Dinner' }] });
    H.ok(c.act === '' && c.slot === '' && c.next === '' && c.step.done === true, 'the evening saved and no examen: no button, no NEXT (act ' + JSON.stringify(c.act) + ', slot ' + JSON.stringify(c.slot) + ')');
    H.ok(/closed the day/.test(c.sub), 'and the sentence says it is closed');
    H.eq(home({ t: at(19), store: settled }).act, 'evening', 'calibration: unsaved, the button offers to close it');
    const late = home({ t: at(23), store: closed, vices: [{ n: 'weed' }] });
    H.ok(late.slot === 'hard' && /hard hour/i.test(late.next) && late.act === '', 'the hard-hour offer stays on a closed day (' + late.next + ')');
    // Saved at 00:40, it closed the night before: the new day is not silent because of it.
    const past = { totry_evenings: [{ ts: new Date(at(0, 40)).toISOString() }], totry_firstrun_dismissed: true };
    H.eq(home({ t: at(19), store: past }).act, 'evening', 'an evening saved at 00:40 does not close the day that follows it');
    H.eq(home({ t: at(1), store: past }).step.done, true, 'calibration: at 01:00 that same evening reads closed');
  }

  H.section('Home: from 17:00 closing the day comes before asking about training');
  {
    H.eq(home({ t: at(16), store: Object.assign({ totry_mornings: [{ ts: new Date(at(7)).toISOString(), intention: 'x' }] }, settled) }).step.action, 'train', '16:00, untrained: training');
    H.eq(home({ t: at(17), store: settled }).step.action, 'reflect', '17:00, untrained: the day');
  }

  H.section('Home: what came off it, and the order of what is left');
  {
    const shell = H.html.replace(/<!--[\s\S]*?-->/g, '');
    const tab = shell.slice(shell.indexOf('<div id="tab-home"'), shell.indexOf('<div id="tab-morning"'));
    const order = ['home-greeting-hi', 'home-greeting-sub', 'hero-identity', 'home-greeting-action', 'postrelapse-card', 'next-step-section', 'today-for-you',
      'firstrun-card', 'home-woven', 'home-habit-list', 'home-priorities', 'home-verse-section', 'sabbath-card', 'home-nudge', 'weekly-checkin', 'home-insight', 'ai-morning-card', 'home-depth-toggle', 'home-depth-body'];
    const pos = order.map(id => tab.indexOf('id="' + id + '"'));
    H.eq(order.filter((id, i) => pos[i] < 0), [], 'every part of Home is still there');
    H.eq(order.filter((id, i) => i && pos[i] < pos[i - 1]), [], 'greeting, sentence, identity, button, slot, woven, habits, word, noticing, fold');
    H.ok(!/home-tour-prompt|sober-streak-num|resilience-streak-num|urges-survived|Share my Day/i.test(tab) && !/Make this week/.test(tab),
      'the Proof strip, the two tiles, the tour card, Share my Day and the content button are off Home');
    const dev = shell.slice(shell.indexOf('id="demo-mode-card"'), shell.indexOf('id="moderation-card"'));
    H.ok(/generateWeeklyContent\(\)/.test(dev) && /id="weekly-content-out"/.test(dev), 'the content button is in the developer card only');
    H.eq((H.code(shell).match(/onclick="generateWeeklyContent\(\)"/g) || []).length, 1, 'and nowhere else');
  }

  H.section('Home: one noticing card at most, and no grid of seven empty days');
  {
    const show = (on, when) => {
      const els = {}, ran = [];
      const get = id => els[id] || (els[id] = mkEl());
      const card = (n, id) => () => { ran.push(n); const y = !!on[n]; get(id).style.display = y ? 'block' : 'none'; return y; };
      const L = H.load(['renderHomeNoticing'], {
        Date: clock(when || at(14)), document: { getElementById: get }, daysInstalled: () => (on.day || 60), homeSlot: () => '',
        renderTesterCard: card('tester', 'tester-setup-card'),
        renderProactiveNudge: (slot, careOnly) => (careOnly && on.nudge !== 'care' ? false : card('nudge', 'home-nudge')()),
        renderWeeklyCheckin: card('weekly', 'weekly-checkin'), renderHomeInsight: card('insight', 'home-insight'),
        showAIMorningSentence: () => { ran.push('ai'); get('ai-morning-card').style.display = 'block'; },
      });
      L.renderHomeNoticing('');
      return ['sabbath-card', 'tester-setup-card', 'home-nudge', 'weekly-checkin', 'home-insight', 'ai-morning-card'].filter(id => get(id).style.display === 'block');
    };
    H.eq(show({ tester: 1, nudge: 1, weekly: 1, insight: 1 }), ['tester-setup-card'], 'with everything to say, one card speaks');
    H.eq(show({ nudge: 1, weekly: 1, insight: 1 }), ['home-nudge'], 'the next one only when the first has nothing');
    H.eq(show({ insight: 1 }), ['home-insight'], 'and so on down');
    H.eq(show({}), ['ai-morning-card'], 'the coach’s sentence last');
    H.eq(show({ weekly: 1, insight: 1, day: 1 }), [], 'and a new person is told nothing about a pattern that is not there yet');
    const sun = new Date(2026, 10, 22, 9, 0, 0).getTime();
    H.eq(show({ nudge: 1, insight: 1 }, sun), ['sabbath-card'], 'on a Sunday the rest card is the one that speaks, on Home itself and not in the fold');
    H.eq(show({ day: 1 }, sun), ['sabbath-card'], 'for a new person too');
    H.eq(show({ nudge: 'care' }, sun), ['home-nudge'], 'unless there is something to say about how they are');
    H.eq(show({ nudge: 1 }, sun + 86400000), ['home-nudge'], 'calibration: the day after, the other cards are back');
    const noticed = store => {
      const box = mkEl();
      H.load(['renderHomeInsight', 'ritualLog'], { ls: k => store[k] || null, document: { getElementById: () => box }, getDayCount: () => 0, faithNudgeWords: () => ({}) }).renderHomeInsight();
      return box.style.display === 'block' ? box.innerHTML : '';
    };
    const days = n => Array.from({ length: n }, (_, i) => ({ ts: new Date(Date.now() - (i + 1) * 86400000).toISOString() }));
    H.eq(noticed({ totry_workouts: days(4) }), '', 'the week’s sessions are the woven card’s sentence, never said twice on one screen');
    H.ok(/closed 5 of the last 7/.test(noticed({ totry_workouts: days(4), totry_evenings: days(5) })), 'calibration: what the woven card does not say is still noticed');

    const woven = week => {
      const box = mkEl();
      const L = H.load(['renderLifeWoven', 'wovenDays'], {
        document: { getElementById: id => (id === 'home-woven' ? box : mkEl()) }, ls: () => null, wovenWeek: () => week, ritualLog: () => [],
        getLifeState: () => ({ fight: { vices: [] }, training: {}, nutrition: {}, money: {} }), dayClosedToday: () => false, _heroHasButton: () => true,
        homeSlot: () => '', iosRow: o => '<row>' + o.title + '</row>', iosList: a => a.join(''), plural: (n, w) => n + ' ' + w, _esc: s => s, nutGentle: () => false,
        viceIsAbstinence: () => true, curSym: () => '$', svgIcon: () => '', releaseCount: () => 0, leadFightIdx: () => 0, vices: [],
      });
      L.renderLifeWoven('home-woven', '');
      return box.innerHTML;
    };
    const blank = [0, 1, 2, 3, 4, 5, 6].map(i => ({ key: 'k' + i, today: i === 6, n: 0 }));
    const empty = woven(blank);
    H.ok(!/<svg/.test(empty) && (empty.match(/<row>/g) || []).length === 4, 'a new person sees the four rows and no empty grid');
    H.ok(/<svg/.test(woven(blank.map((d, i) => (i === 6 ? Object.assign({}, d, { body: true, n: 1 }) : d)))), 'calibration: one mark draws the week');
  }
};
