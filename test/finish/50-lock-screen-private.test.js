// A phone lies on a table and anyone can read it. Nothing this app puts on a lock screen may name a fight, a debt, who is
// owed or how much, and that includes a reminder an older version already queued. The real functions run here.
module.exports = H => {
  const DAY = 864e5;
  const iso = n => { const d = new Date(Date.now() + n * DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  H.section('the hard-hour message never names the fight');
  const reach = (short, shifted) => {
    const sent = [];
    const R = H.load(['scheduleReachOut', '_reachBody'], {
      ls: k => ({ totry_notif_enabled: true, totry_name: 'Sam Lee' }[k] || null),
      _pushPrefs: () => ({ enabled: true }), _reachHold: () => 'held', _reachPaused: () => false, _reachCount7: () => 0,
      REACHOUT_MAX_PER_WEEK: 3, loadV: () => {}, vices: [{ n: 'Sportsbet' }],
      analyzeUrgePatterns: () => ({ riskWindow: 'late night', total: 9 }), _REACH_WIN_START: { 'late night': 0 },
      _receptiveTime: () => ({ min: 1300, shifted }), _reachLog: () => [], _usedRecently: () => false, _wonMomentToday: () => false,
      _cancelReachOuts: () => {}, _saveReachLog: () => {}, _setReachState: () => {}, _reachConfirm: { then(f) { f(); return this; } },
      getLifeState: () => ({ sleep: { short } }),
      Notify: { isNative: () => true, schedule: (id, title, body, at, extra) => { sent.push(JSON.stringify([title, body, extra]) + '|' + body); return Promise.resolve(true); } },
    });
    R.scheduleReachOut();
    return sent;
  };
  [[false, 0], [true, 0], [false, 1], [true, 1], [false, -1], [true, -1]].forEach(([short, shifted]) => {
    const sent = reach(short, shifted);
    const tag = '(shift ' + shifted + (short ? ', short night' : '') + ')';
    H.ok(sent.length > 0, 'a check-in is scheduled ' + tag);
    H.ok(sent.length > 0 && !sent.some(s => /sportsbet|bet|gambl|craving|urge|addict/i.test(s)), 'and nothing in it names or hints at the fight ' + tag + ': ' + (sent[0] || '').split('|')[1]);
  });
  H.ok(/this is usually when it gets hardest\./.test((reach(false, 0)[0] || '')), 'the kind line is kept, without the name');

  H.section('a bill or a debt says only that a bill is due');
  const bills = store => {
    const sent = [];
    const L = H.load(['scheduleBillReminders', '_dueNudge', '_billNotifId', '_debtNotifId', '_cancelBillReminders'], {
      ls: k => store[k] || null, _pushPrefs: () => ({ enabled: true }), curSym: () => '$',
      Notify: { isNative: () => true, cancel() {}, schedule: (id, title, body, at) => { sent.push({ title, body, at }); } },
    });
    L.scheduleBillReminders();
    return sent;
  };
  const far = bills({ totry_bills: [{ id: 1, name: 'Rent to Dave', amount: 1850, due: iso(5) }],
    totry_f: { d: [{ n: 'Loan from Mum', t: 4000, p: 100, due: iso(6) }] } });
  H.eq(far.map(s => s.body), ['A bill is due tomorrow. Tap to see it.', 'A bill is due tomorrow. Tap to see it.'], 'the bill and the debt use the same neutral words');
  H.ok(far.every(s => !/dave|rent|mum|loan|debt|\d|\$/i.test(s.title + s.body)), 'no name, no amount and never the word debt');
  H.ok(far.length === 2 && far[0].at.getHours() === 9 && Math.round((new Date(iso(5) + 'T09:00:00') - far[0].at) / DAY) === 1, 'it lands at nine the morning before');
  const dueToday = H.load(['_dueNudge'])._dueNudge(iso(0).split('-').map(Number));
  H.ok(/due today/.test(dueToday.body) && dueToday.at.getDate() === new Date().getDate(), 'when the morning before has gone, it says today and lands today');

  H.section('every place that can put words on a lock screen is known');
  const code = H.code(H.html);
  H.eq((code.match(/Notify\.schedule\(/g) || []).length, 5, 'five one-off reminders: away, hard hour, bill, debt and rest timer. A sixth has to be read for what it shows');
  H.eq((code.match(/Notify\.scheduleDaily\(/g) || []).length, 2, 'and two daily ones');
  H.eq((code.match(/Notify\.now\(/g) || []).length, 0, 'nothing fires one immediately');

  H.section('reminders queued by an older version are taken down on the first open');
  const old = [{ id: 11, body: 'Sam, this is usually when it gets hardest with Gambling.' }, { id: 12, body: 'Rent is due today, $1,850.' }, { id: 13, body: 'Dave is due today, $400 left.' }];
  const phone = opt => {
    const S = opt.flag ? { totry_notif_private: 1 } : {}, log = [];
    let pending = old.slice();
    const local = {
      getPending: async () => { if (opt.fail) throw new Error('no'); return { notifications: pending.slice() }; },
      cancel: async a => { log.push('cancel ' + a.notifications.map(n => n.id).join(',')); pending = pending.filter(p => !a.notifications.some(n => n.id === p.id)); },
      removeAllDeliveredNotifications: async () => { log.push('delivered'); },
    };
    const N = H.load(['initNotifications', '_clearOldReminders'], {
      ls: (k, v) => { if (v === undefined) return S[k] || null; S[k] = v; },
      Notify: { isNative: () => true, _local: () => local }, setTimeout,
      _cancelReachOuts: () => log.push('reach'), _cancelAwayNudges: () => log.push('away'), _cancelBillReminders: () => log.push('bills'),
      reinitNativeReminders: () => log.push('rearm'), _initNotificationTaps: () => {},
    });
    return { run: async () => { N.initNotifications(); await new Promise(r => setTimeout(r, 30)); return { log, pending, S }; } };
  };
  H.defer((async () => {
    const a = await phone({}).run();
    H.eq(a.pending, [], 'all of them, including one whose id no longer matches anything this version can name');
    H.ok(a.log.indexOf('delivered') > -1, 'and the ones already sitting on the lock screen');
    H.ok(a.log.indexOf('rearm') === a.log.length - 1, 'the new ones are armed after the sweep, never before it: ' + a.log.join(' > '));
    H.eq(a.S.totry_notif_private, 1, 'once per phone');
    const b = await phone({ flag: true }).run();
    H.eq(b.log, ['rearm'], 'the next open only re-arms');
    const c = await phone({ fail: true }).run();
    H.ok(!c.S.totry_notif_private && ['reach', 'away', 'bills', 'rearm'].every(x => c.log.indexOf(x) > -1), 'if the phone will not list them, the ones it can name come down and it tries again next time');
  })());

  H.section('a line the model wrote for a lock screen is checked before it is stored');
  const P = H.load(['_publicSafe', 'classifyVice'], { ls: k => ({ totry_v: [{ n: 'Late night chips' }], totry_f: { d: [{ n: 'Dave' }] } }[k] || null) });
  ['Another day free of porn.', 'Day 12 sober, keep going.', 'You are beating gambling.', 'Skip the late night chips tonight.', 'Dave will see you keep your word.',
   'That debt is shrinking.', 'You saved $40.', 'One urge at a time.', 'Staying clean suits you.'].forEach(t => H.ok(!P._publicSafe(t), 'dropped: ' + t));
  ['A new morning, and it is yours.', 'Rest well. Tomorrow is a fresh page.', 'Someone is glad you are here today.', 'Close the day honestly, then let it go.'].forEach(t => H.ok(P._publicSafe(t), 'kept: ' + t));

  H.section('Settings says what is really sent');
  const card = on => {
    const box = { innerHTML: '' };
    const R = H.load(['renderPushSettings', '_remindersListHTML'], {
      document: { getElementById: () => box }, navigator: { userAgent: 'iPhone' }, _pushPrefs: () => ({ enabled: on, morning: '07:30', evening: '21:00' }),
      Notify: { isNative: () => true }, iosRow: () => '', _reachOutRowHTML: () => '', _verifyNativeNotifPermission: () => {},
    });
    R.renderPushSettings();
    return box.innerHTML;
  };
  H.ok(/hardest hour/.test(card(false)) && /bill is due/.test(card(false)) && /go quiet/.test(card(false)), 'before it is on: the two nudges, the hard hour, bills, and the hellos');
  H.ok(/bill/.test(card(true)) && /never show an amount/.test(card(true)), 'once it is on: bills are named as part of it');
  H.ok(!/Nothing else, ever/.test(H.html), 'and no promise that nothing else will come');
  H.ok(/scheduleBillReminders\(\)/.test(H.code(H.extractFn('enablePushReminders'))), 'turning reminders on arms the bill notes it just promised');

  H.section('clean days and urges are off the share card until somebody ticks them');
  const share = prefs => {
    let made = null;
    const S = H.load(['openShareCustomizer', '_publicSafe', 'classifyVice', 'plural', 'iosRow', 'iosList'], {
      ls: k => (k === 'totry_share_prefs' ? prefs : k === 'totry_identity' ? 'I am becoming a person who is free of porn' : null),
      loadV: () => {}, vices: [{ n: 'Porn', w: 7 }], viceCleanDays: () => 12, getDayCount: () => 20, loadH: () => {}, tIdx: () => 0, habits: [],
      loadF: () => {}, debts: [], curSym: () => '$', svgIcon: () => '', setTimeout: () => {},
      document: { createElement: () => (made = { style: {}, innerHTML: '' }), body: { appendChild() {} }, querySelectorAll: () => [] },
    });
    S.openShareCustomizer();
    return k => { const m = made.innerHTML.match(new RegExp('data-field="' + k + '" (checked)?')); return m ? !!m[1] : 'missing'; };
  };
  const fresh = share(null);
  H.eq([fresh('showStreak'), fresh('showWins')], [false, false], 'both rows are offered and neither is ticked');
  H.eq(fresh('showIdentity'), false, 'an identity sentence that names the fight starts unticked too');
  H.eq(fresh('showDay'), true, 'calibration: an ordinary row is still ticked');
  H.eq([share({ showStreak: true, showWins: true })('showStreak'), share({ showStreak: true, showWins: true })('showWins')], [true, true], 'somebody who already chose to share them keeps that choice');
  H.ok(!/Share this (week|year)</.test(H.html), 'the week and year reviews no longer offer a button that only made today\'s card');
};
