// Prayer times are worked out the way the person's own place does it, the person can change that, and location is
// asked for only on a tap. The shipped functions run here against a fake Aladhan; nothing goes to the network.
const fs = require('fs'), path = require('path');
module.exports = H => {
  const grab = (name, open, close) => {
    const i = H.html.indexOf('const ' + name + ' = ' + open), j = H.html.indexOf('\n' + close + ';', i);
    H.ok(i > -1 && j > i && H.html.indexOf('const ' + name + ' = ', i + 5) === -1, name + ' was found once');
    return new Function(H.html.slice(i, j + close.length + 2) + '; return ' + name + ';')();
  };
  const SALAH_METHODS = grab('SALAH_METHODS', '[', ']'), SALAH_SCHOOLS = grab('SALAH_SCHOOLS', '[', ']'), SALAH_ZONES = grab('SALAH_ZONES', '[', ']');
  const FNS = ['_salahDefaults', 'salahChoice', 'geoCoarse', '_salahPlace', '_salahUrl', '_salahDateStr', '_loadSalah', '_loadSalahByCity', '_loadSalahFrom',
    '_salahCard', '_salahPlaceRows', '_salahPick', '_salahSet', '_salahUseLocation', '_salahCityArg', '_seasonTimes', '_escFew', 'iosRow', 'iosList'];
  const TIMES = { Fajr: '04:00', Sunrise: '05:50', Dhuhr: '13:11', Asr: '17:03', Maghrib: '20:31', Isha: '22:12' };
  // One phone: its storage, its clock's zone, what it answers to a location request, and every address it asked for.
  const phone = (o = {}) => {
    const store = Object.assign({}, o.store), asked = [], toasts = [], sheets = [], geo = { calls: 0 };
    const box = { innerHTML: '' };
    const g = {
      SALAH_METHODS, SALAH_SCHOOLS, SALAH_ZONES, svgIcon: () => '', _readLoading: () => '(loading)', _readErr: m => '(' + m + ')',
      ls: (k, v) => { if (v === undefined) return store[k] === undefined ? null : store[k]; if (!o.full) store[k] = JSON.parse(JSON.stringify(v)); },
      localStorage: { removeItem: k => { delete store[k]; } },
      Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: o.zone || 'Australia/Melbourne' }) }) },
      document: { getElementById: id => id === 'salah-box' ? box : null, createElement: () => ({ className: '', innerHTML: '' }), body: { appendChild: m => sheets.push(m) } },
      navigator: { geolocation: o.noGeo ? undefined : { getCurrentPosition: (yes, no) => { geo.calls++; o.deny ? no({ code: o.deny }) : yes({ coords: { latitude: -37.81361234, longitude: 144.96305678 } }); } } },
      _fetchT: u => { asked.push(u); if (o.stall) { const e = new Error('Load failed'); return Promise.reject(e); }
        return Promise.resolve({ json: () => Promise.resolve(o.noCity ? { code: 400, data: 'no' } : { code: 200, data: { timings: TIMES, date: { hijri: { day: '24', month: { en: 'Jumādá al-ākhirah' }, year: '1448' } } } }) }); },
      showToast: (a, b) => toasts.push(a + ' / ' + b), closeModal: () => {}, syncToCloud: () => {}, renderFastSeason: () => {},
    };
    return { F: H.load(FNS, g), store, asked, toasts, sheets, geo, box };
  };
  const q = u => u ? Object.fromEntries(new URL(u).searchParams) : {};
  const wait = () => new Promise(r => setImmediate(() => setImmediate(() => setImmediate(r))));

  H.section('the calculation fits where the person is, until they choose');
  // Aladhan's own list (api.aladhan.com/v1/methods, read 4 Dec 2026): number to the authority it names.
  const ALADHAN = { 0: /Qum/, 1: /Karachi/, 2: /North America/, 3: /Muslim World League/, 4: /Makkah/, 5: /Egyptian/, 7: /Tehran/, 8: /Gulf/, 9: /Kuwait/, 10: /Qatar/,
    11: /Singapura/, 12: /France/, 13: /Diyanet/, 14: /Russia/, 15: /Moonsighting/, 16: /Dubai/, 17: /Malaysia/, 18: /Tunisia/, 19: /Algeria/, 20: /Indonesia/, 21: /Morocco/, 22: /Lisboa/, 23: /Jordan|Awqaf/ };
  H.eq(SALAH_METHODS.map(m => m.id).sort((a, b) => a - b), Object.keys(ALADHAN).map(Number), 'every method Aladhan lists is there, each once');
  const wrong = SALAH_METHODS.filter(m => !ALADHAN[m.id].test(m.t + ' · ' + (m.s || '')));
  H.ok(!wrong.length, 'and each number carries the name Aladhan gives it' + (wrong.length ? ' — ' + JSON.stringify(wrong) : ''));
  [['Australia/Melbourne', 3, 0], ['Australia/Perth', 3, 0], ['Africa/Lagos', 3, 0], ['America/Sao_Paulo', 3, 0], ['Europe/Berlin', 3, 0], ['', 3, 0],
   ['America/New_York', 2, 0], ['America/Indiana/Knox', 2, 0], ['America/Toronto', 2, 0], ['America/Vancouver', 2, 0],
   ['Europe/London', 15, 0], ['Europe/Dublin', 15, 0], ['Asia/Jakarta', 20, 0], ['Asia/Kuala_Lumpur', 17, 0], ['Asia/Singapore', 11, 0],
   ['Asia/Riyadh', 4, 0], ['Africa/Cairo', 5, 0], ['Europe/Istanbul', 13, 0], ['Asia/Dubai', 16, 0], ['Africa/Casablanca', 21, 0], ['Europe/Paris', 12, 0],
   ['Asia/Karachi', 1, 1], ['Asia/Calcutta', 1, 1], ['Asia/Kolkata', 1, 1], ['Asia/Dhaka', 1, 1]].forEach(([zone, method, school]) => {
    const p = phone({ zone });
    H.eq(p.F.salahChoice(), { method, school }, (zone || 'no zone at all') + ': ' + SALAH_METHODS.find(m => m.id === method).t + (school ? ', Hanafi Asr' : ''));
  });
  H.ok(SALAH_ZONES.every(z => SALAH_METHODS.some(m => m.id === z[0])), 'no default points at a method that is not offered');
  H.eq(phone({ zone: 'Asia/Jakarta', store: { totry_salah: { method: 0, school: 0 } } }).F.salahChoice(), { method: 0, school: 0 }, 'a choice of 0 is a choice, not an empty setting');
  H.eq(phone({ zone: 'Asia/Karachi', store: { totry_salah: { method: 3 } } }).F.salahChoice(), { method: 3, school: 1 }, 'choosing one leaves the other as it was');
  H.eq(phone({ store: { totry_salah: { method: 99, school: 'x' } } }).F.salahChoice(), { method: 3, school: 0 }, 'a setting nobody offers is ignored');

  H.section('every request and every saved time uses the choice');
  const geoStore = { totry_geo: { lat: -37.81361234, lng: 144.96305678 } };
  H.defer((async () => {
    const p = phone({ store: Object.assign({ totry_salah: { method: 5, school: 1 } }, geoStore) });
    await p.F._loadSalah();
    H.eq([q(p.asked[0]).method, q(p.asked[0]).school, q(p.asked[0]).latitude], ['5', '1', '-37.81'], 'by location: their calculation, their Asr, the rounded place');
    await p.F._loadSalahByCity("St John's");
    H.eq([q(p.asked[1]).method, q(p.asked[1]).school, q(p.asked[1]).city], ['5', '1', "St John's"], 'by city: the same two');
    H.eq([p.store.totry_city, p.store.totry_geo], ["St John's", undefined], 'and the city they typed becomes the place: an old location no longer outranks it');
    const n = p.asked.length, t = await p.F._seasonTimes();
    H.eq([q(p.asked[n]).method, q(p.asked[n]).school, t.fajr, t.maghrib], ['5', '1', '04:00', '20:31'], 'suhoor and iftar: the same two');
    await p.F._seasonTimes(); H.eq(p.asked.length, n + 1, 'and they are not fetched twice in a day');
    [['method', 3], ['school', 0]].forEach(([k, v]) => { p.store.totry_salah[k] = v; });
    await p.F._seasonTimes(); H.eq([p.asked.length, q(p.asked[n + 1]).method], [n + 2, '3'], 'after a change the saved ones are not shown: they are asked for again');
    p.store.totry_salah.school = 1; await p.F._seasonTimes(); H.eq(p.asked.length, n + 3, 'the Asr choice is part of what they are saved under');
    p.store.totry_city = 'Jakarta'; await p.F._seasonTimes(); H.eq(p.asked.length, n + 4, 'and so is the place');
  })());

  H.section('the card names the calculation and the Asr, and says once to follow the mosque');
  H.defer((async () => {
    const p = phone({ zone: 'Europe/London', store: geoStore });
    await p.F._loadSalah();
    const card = p.box.innerHTML;
    H.ok(/Calculation<[\s\S]*?Moonsighting Committee<[\s\S]*?Asr<[\s\S]*?Standard</.test(card), 'both rows are there, with what is in use');
    H.eq((card.match(/follow your mosque/g) || []).length, 1, 'said once');
    H.eq((H.html.match(/follow your mosque/g) || []).length, 1, 'and nowhere else in the app');
    H.ok(/_salahUseLocation\(this\)/.test(card) && /_promptCity\(\)/.test(card), 'the place can be changed both ways from here');
    p.F._salahPick('method');
    const sheet = p.sheets[0].innerHTML;
    H.eq((sheet.match(/_salahSet\('method',\d+,this\)/g) || []).length, SALAH_METHODS.length, 'the sheet offers every calculation');
    H.eq((sheet.match(/class="ios-row active"/g) || []).length, 1, 'with one of them ticked');
    H.ok(/aria-label="Moonsighting Committee, Moonsighting Committee Worldwide, chosen"/.test(sheet), 'and it is the one in use, said aloud too');
    p.F._salahSet('method', 2, null); await wait();
    H.eq([p.store.totry_salah, q(p.asked[p.asked.length - 1]).method], [{ method: 2 }, '2'], 'choosing one saves it and asks again with it');
    H.ok(/North America \(ISNA\)/.test(p.box.innerHTML), 'and the card names the new one');
    p.F._salahPick('school'); p.F._salahSet('school', 1, null); await wait();
    H.eq(q(p.asked[p.asked.length - 1]).school, '1', 'Hanafi Asr goes out as school=1, which Aladhan answers as HANAFI');
    const full = phone({ full: true, store: geoStore }); full.F._salahSet('method', 2, null); await wait();
    H.ok(/could not save/.test(full.toasts[0] || '') && !full.asked.length, 'a phone with no room says so instead of pretending');
  })());

  H.section('location is asked for on a tap, and only then');
  H.defer((async () => {
    const p = phone(); await p.F._loadSalah();
    H.eq([p.geo.calls, p.asked.length], [0, 0], 'opening the screen asks for nothing and sends nothing');
    H.ok(/<button class="btn primary" onclick="_salahUseLocation\(this\)">Use my location<\/button><button class="btn" onclick="_promptCity\(\)">/.test(p.box.innerHTML), 'the empty screen offers the location and the city');
    await p.F._salahUseLocation(null); await wait();
    H.eq([p.geo.calls, p.store.totry_geo], [1, { lat: -37.81, lng: 144.96 }], 'the tap asks once, and only the rounded place is kept');
    H.ok(/Next prayer/.test(p.box.innerHTML), 'and the times appear');
    const no = phone({ deny: 1, store: { totry_city: 'Melbourne' } }); await no.F._loadSalah();
    const before = no.box.innerHTML, btn = { textContent: 'Use my location', querySelector: () => null, disabled: false };
    await no.F._salahUseLocation(btn);
    H.ok(/Location is off/.test(no.toasts[0]) && /type your city/.test(no.toasts[0]), 'a no is answered with the two ways on (' + no.toasts[0] + ')');
    H.eq([no.box.innerHTML === before, btn.textContent, btn.disabled, no.store.totry_geo], [true, 'Use my location', false, undefined], 'the times they had stay, and the button works again');
    const lost = phone({ deny: 3 }); await lost.F._salahUseLocation(null);
    H.ok(/could not find where you are/.test(lost.toasts[0]) && !/is off/.test(lost.toasts[0]), 'a slow fix is not called a refusal');
    const none = phone({ noGeo: true }); await none.F._salahUseLocation(null);
    H.ok(/type your city/.test(none.toasts[0]), 'a phone without location still has the city');
    const calls = H.code(H.html).match(/geolocation\.getCurrentPosition\(/g) || [];
    H.eq(calls.length, 1, 'one place in the whole app asks the phone where it is');
  })());
  H.defer((async () => {
    const typo = phone({ noCity: true }); await typo.F._loadSalahByCity('Melborne');
    H.ok(/find that city/.test(typo.box.innerHTML) && typo.store.totry_city === undefined, 'a city that cannot be found is said so, and not kept');
    const slow = phone({ stall: true }); await slow.F._loadSalahByCity('Melbourne');
    H.ok(/the city is fine/.test(slow.box.innerHTML), 'a dropped line is not blamed on their spelling, in Safari’s words too');
    const here = phone({ stall: true, store: geoStore }); await here.F._loadSalah();
    H.ok(/Try again/.test(here.box.innerHTML) && /_promptCity/.test(here.box.innerHTML) && !/city is fine/.test(here.box.innerHTML), 'and by location there is a way on as well');
  })());

  H.section('what the phone says when it asks, and where the choice lives');
  {
    const plist = fs.readFileSync(path.join(__dirname, '../../ios/App/App/Info.plist'), 'utf8');
    const says = (plist.match(/<key>NSLocationWhenInUseUsageDescription<\/key>\s*<string>([^<]*)<\/string>/) || [])[1] || '';
    H.ok(/only when you tap .Use my location./.test(says) && /prayer times/.test(says), 'it names the button that asks, and why');
    H.ok(/about a kilometre/.test(says) && /aladhan\.com/.test(says) && /type your city/.test(says), 'what is sent, to whom, and the other way');
    const i = H.html.indexOf('const SYNC_KEYS = ['), keys = H.code(H.html.slice(i, H.html.indexOf('];', i)));
    H.ok(/'totry_salah'/.test(keys) && !/'totry_geo'/.test(keys), 'the choice follows them to a new phone; the location never leaves this one');
  }
};
