// Words a person can come back to, on every path: their own, kept as written, and the saints' as printed. The
// shipped functions run here.
const crypto = require('crypto');
module.exports = H => {
  const PATHS = ['christianity', 'islam', 'hinduism', 'buddhism', 'secular'];
  const NOUN = { christianity: 'prayer', islam: 'du’a', hinduism: 'prayer', buddhism: 'reflection', secular: 'reflection' };
  const GOD = /\b(?:god|lord|pray|prayer|prayed|praise|bless|amen|christ|jesus|allah|alhamdulillah|answered)\b/i;
  const DISCLOSURE = 'i want to kill myself';
  const C = H.load(['detectCrisis', 'crisisInAny']);

  // The faith home with a real in-memory list, the real crisis gate and the real renderers.
  const NAMES = ['_prayerNoun', 'faithPrayer', '_escFew', '_calDaysSince', 'savePrayerToList', '_prayerNotSaved', 'addPrayer', 'keepOwnPrayer', '_keptWords', '_keptSource',
    'markPrayerAnswered', 'unanswerPrayer', 'deletePrayer', '_prayerCardHTML', 'keptPrayersHTML', 'renderPrayers', 'faithHomeHTML', 'journalCrisisOf'];
  const home = (path, seed, o = {}) => {
    const log = { met: [], toasts: [], haptics: [], verse: 0, asked: [], confirmed: [] };
    const store = { totry_prayers: seed || [] };
    const el = v => ({ value: v || '', innerHTML: '', textContent: '', style: {}, classList: { toggle() {}, add() {}, remove() {} } });
    const els = { 'fh-prayer-intention': el(o.typed), 'fh-kept': el(), 'prayer-text': el(o.typed), 'prayer-category': el('Work') };
    const g = {
      ls: (k, v) => { if (v === undefined) return store[k] === undefined ? null : JSON.parse(JSON.stringify(store[k])); if (o.full) return false; store[k] = JSON.parse(JSON.stringify(v)); return true; },
      faithTradition: () => path, detectCrisis: C.detectCrisis, crisisInAny: C.crisisInAny,
      document: { getElementById: id => els[id] || null, querySelectorAll: () => [] },
      svgIcon: () => '', haptic: h => log.haptics.push(h), showToast: (a, b) => log.toasts.push(a + ' / ' + b),
      showVerseToast: () => { log.verse++; }, setTimeout: f => { f(); },
      journalMeetCrisis: (k, back, opt) => { log.met.push({ k, back, opt }); return true; },
      askText: (t, ph, opt) => { log.asked.push([t, ph, opt.confirmLabel, opt.cancelLabel].join(' / ')); return Promise.resolve(o.note === undefined ? '' : o.note); },
      askConfirm: t => { log.confirmed.push(t); return Promise.resolve(true); },
      tombstoneRemoved: () => {}, syncToCloud: () => {}, _prayerFilter: 'open', window: {},
    };
    return { F: H.load(NAMES, g), log, store, els };
  };

  H.section('every path can keep its own words and come back to them');
  PATHS.slice(1).forEach(path => {
    const t = home(path, [], { typed: '  my brother’s interview <b>tomorrow</b>\nand steady hands ' });
    const before = t.F.faithHomeHTML();
    H.eq((before.match(/<textarea/g) || []).length, 1, path + ': one box, not two');
    H.ok(/onclick="keepOwnPrayer\(\)">Keep my own words</.test(before), path + ': and a button that keeps what is in it');
    t.F.keepOwnPrayer();
    const row = t.store.totry_prayers[0] || {};
    H.eq([row.text, row.status, t.els['fh-prayer-intention'].value], ['my brother’s interview <b>tomorrow</b>\nand steady hands', 'open', ''], path + ': kept exactly as written, and the box is free again');
    const list = t.els['fh-kept'].innerHTML;
    H.ok(list.indexOf('Your ' + NOUN[path] + 's') > -1, path + ': it is on screen at once, under "Your ' + NOUN[path] + 's"');
    H.ok(list.indexOf('my brother’s interview &lt;b&gt;tomorrow&lt;/b&gt;') > -1 && list.indexOf('<b>') === -1, path + ': read back as text, never as markup');
    H.ok(t.F.faithHomeHTML().indexOf(list) > -1, path + ': and still there when the screen is drawn again');
  });
  H.eq(home('christianity', [{ id: 1, text: 'x', status: 'open' }]).F.faithHomeHTML(), '', 'christianity keeps its own prayer journal, unchanged');
  {
    const t = home('islam', [], { typed: '   ' }); t.F.keepOwnPrayer();
    H.ok(!t.store.totry_prayers.length && /Nothing written yet/.test(t.log.toasts[0]) && !t.log.met.length, 'an empty box keeps nothing and says so');
  }

  // A phone with no room left: ls() answers false and writes nothing.
  ['keepOwnPrayer', 'addPrayer'].forEach(fn => [true, false].forEach(full => {
    const t = home(fn === 'addPrayer' ? 'christianity' : 'secular', [], { typed: 'steady hands', full });
    t.F[fn]();
    const box = t.els[fn === 'addPrayer' ? 'prayer-text' : 'fh-prayer-intention'].value;
    H.eq([t.store.totry_prayers.length, box, t.log.haptics.length, t.log.toasts.length], full ? [0, 'steady hands', 0, 1] : [1, '', 1, 1],
      fn + (full ? ' on a full phone: their words stay in the box and nothing celebrates' : ' with room: kept, and the box is free again'));
    H.eq(/^Not saved/.test(t.log.toasts[0]), full, fn + ': and it says which one happened (' + t.log.toasts[0] + ')');
  }));

  H.section('a disclosure typed into the faith home is met, never kept');
  PATHS.slice(1).forEach(path => {
    const t = home(path, [], { typed: DISCLOSURE }); t.F.keepOwnPrayer();
    H.eq([t.log.met.length, !!(t.log.met[0] || {}).k, ((t.log.met[0] || {}).opt || {}).saved], [1, true, false], path + ': real people, and no claim that it was saved');
    H.eq([t.store.totry_prayers.length, t.els['fh-prayer-intention'].value, t.log.toasts.length, t.log.haptics.length], [0, DISCLOSURE, 0, 0], path + ': nothing stored, their words still in the box, nothing celebrated');
  });
  ['my mum’s surgery tomorrow', 'staying clean this weekend', 'the conversation I keep avoiding', 'gratitude for today'].forEach(w => {
    const t = home('secular', [], { typed: w }); t.F.keepOwnPrayer();
    H.eq([t.log.met.length, t.store.totry_prayers.length], [0, 1], 'the box’s own examples are ordinary: "' + w + '"');
  });

  H.section('each path says how one ends in its own words');
  const DAY = 86400000, seed = () => [
    { id: 1, text: 'the older one', status: 'open', createdAt: new Date(Date.now() - 5 * DAY).toISOString() },
    { id: 2, text: 'the newer one', category: 'Work', status: 'open', createdAt: new Date(Date.now() - DAY).toISOString() },
    { id: 3, text: 'the finished one', status: 'answered', createdAt: new Date(Date.now() - 9 * DAY).toISOString(), answeredAt: new Date().toISOString(), answerNote: '<i>it came</i>' }];
  PATHS.forEach(path => {
    const t = home(path, seed()), html = t.F.keptPrayersHTML();
    H.ok(html.indexOf('the newer one') < html.indexOf('the older one') && html.indexOf('the older one') < html.indexOf('the finished one'), path + ': open first and newest first, finished after');
    H.ok(/Work · (?:kept|started) yesterday/.test(html) && /5 days ago/.test(html), path + ': each says when it was kept');
    H.ok(html.indexOf('&lt;i&gt;it came&lt;/i&gt;') > -1 && html.indexOf('<i>') === -1, path + ': the note is text too');
    H.ok((html.match(/aria-label="Delete this /g) || []).length === 3, path + ': and every one can be removed, by name');
    if (path === 'buddhism' || path === 'secular') {
      const words = html.replace(/<[^>]*>/g, ' ') + ' ' + (html.match(/aria-label="[^"]*"/g) || []).join(' ');
      H.ok(!GOD.test(words), path + ': no God in it, and nobody has to answer (' + ((words.match(GOD) || [])[0] || 'none') + ')');
      H.ok(!GOD.test(JSON.stringify(t.F._keptWords()) + t.F._keptSource(seed()[0]) + t.F._keptSource(seed()[2])), path + ': nor in its questions, toasts or search results');
    }
    H.defer(Promise.resolve(t.F.markPrayerAnswered(1)).then(() => {
      const said = t.log.asked.concat(t.log.toasts).join(' | ');
      H.eq(t.store.totry_prayers.find(p => p.id === 1).status, 'answered', path + ': marking one finished keeps it');
      H.eq(t.log.verse, path === 'christianity' ? 1 : 0, path + ': a Bible verse follows only on the Christian path');
      H.eq(/Praise God/.test(said), path === 'christianity', path + ': and only that path hears "Praise God" (' + said + ')');
      if (path === 'buddhism' || path === 'secular') H.ok(!GOD.test(said), path + ': nothing it says on the way is about God (' + said + ')');
    }));
    const d = home(path, seed(), { note: DISCLOSURE });
    H.defer(Promise.resolve(d.F.markPrayerAnswered(2)).then(() => {
      const p = d.store.totry_prayers.find(x => x.id === 2);
      H.eq([d.log.met.length, p.status, p.answerNote, d.log.toasts.length, d.log.verse], [1, 'answered', '', 0, 0], path + ': a disclosure in the note is met, dropped, and nothing celebrates');
    }));
    // Both buttons say what they do: one marks it, the other leaves it open.
    const n = home(path, seed(), { note: null });
    H.defer(Promise.resolve(n.F.markPrayerAnswered(1)).then(() => {
      H.eq([n.store.totry_prayers.find(p => p.id === 1).status, n.log.toasts.length, n.log.haptics.length], ['open', 0, 0], path + ': backing out leaves it open');
      H.ok(/ \/ Optional\. You can leave it blank\. \/ Mark \w+ \/ Not yet$/.test(n.log.asked[0]), path + ': and the button that does that says "Not yet", never "Skip" (' + n.log.asked[0] + ')');
    }));
    const x = home(path, seed());
    H.defer(Promise.resolve(x.F.deletePrayer(1)).then(() => {
      H.eq(x.store.totry_prayers.map(p => p.id), [2, 3], path + ': remove takes exactly that one');
      H.ok(path === 'christianity' || x.els['fh-kept'].innerHTML.indexOf('the older one') === -1, path + ': and it leaves the screen');
      if (path === 'buddhism' || path === 'secular') H.ok(!GOD.test(x.log.confirmed[0]), path + ': asked without the word prayer (' + x.log.confirmed[0] + ')');
    }));
  });

  H.section('the saints speak in their own printed words');
  const at = H.html.indexOf('const SAINT_PRAYERS = {');
  const S = new Function(H.html.slice(at, H.html.indexOf('\n};', at) + 3) + '; return SAINT_PRAYERS;')();
  // Checked 4 Dec 2026 against the pages named in each `from`. A changed word changes the hash: read the book again
  // before changing the hash. Punctuation and case are not part of it.
  const words = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z']+/g, ' ').trim();
  const READ = { francis: 'bc04e876b387', ignatius: 'efd8a1fe20ef', teresa: '85e6bd0f1fbf', aquinas: 'b774437e04e3', augustine: '0f8052b0e73b', patrick: '9016227cc03b', newman: '9435087d3afd' };
  H.eq(Object.keys(S), Object.keys(READ), 'exactly the saints whose words could be read in a public-domain book');
  Object.keys(S).forEach(id => {
    H.eq(crypto.createHash('sha256').update(words(S[id].text)).digest('hex').slice(0, 12), READ[id], id + ': word for word as printed');
    const year = Number((S[id].from.match(/\b1[89]\d\d\b(?!.*\b1[89]\d\d\b)/) || [])[0]);
    H.ok(year && year < 1931, id + ': the book and its year are shown (' + year + ')');
    H.eq(C.detectCrisis(S[id].text), null, id + ': keeping it never reads as a disclosure');
  });
  H.ok(/^Attributed to/.test(S.francis.who) && /no author named/.test(S.francis.from), 'the Peace Prayer is not given to St Francis as a fact');
  H.ok(/^Attributed to/.test(S.patrick.who), 'nor the Breastplate to St Patrick');
  {
    const seen = [], out = { style: {}, innerHTML: '', scrollIntoView(o) { seen.push([o.block, this.innerHTML.length > 100]); } };
    let called = 0; const no = () => { called++; return Promise.resolve(''); };
    const G = H.load(['showSaintPrayer', '_escFew'], { SAINT_PRAYERS: S, _prayerNoun: () => 'prayer', document: { getElementById: () => out }, api: no, aiInvoke: no, fetch: no });
    Object.keys(S).forEach(id => {
      out.innerHTML = ''; G.showSaintPrayer(id);
      const at2 = [S[id].title, S[id].who, S[id].text.split('\n')[0], S[id].from].map(x => out.innerHTML.indexOf(x));
      H.ok(at2.every((n, i) => n > -1 && (!i || n > at2[i - 1])), id + ': the tap shows its name, whose it is, the words and the book, in that order');
      const save = (out.innerHTML.match(/onclick="savePrayerToList\(([^"]*)\)"/) || [])[1] || '';
      H.eq(new Function('SAINT_PRAYERS', 'return [' + save + '];')(S), [S[id].text, S[id].who], id + ': and Save keeps those words under that name');
    });
    H.eq(seen, Object.keys(S).map(() => ['start', true]), 'each tap brings the prayer it opened to the top, once its words are in');
    H.ok(/#saint-prayer-out\{scroll-margin-top:calc\(var\(--st\) \+ 60px\)\}/.test(H.html), 'and stops it below the top bar');
    H.eq(called, 0, 'no model and no connection is involved');
    const chips = (H.html.match(/showSaintPrayer\('(\w+)'\)/g) || []).map(x => x.slice(17, -2));
    H.eq(chips.slice().sort(), Object.keys(S).slice().sort(), 'every button on the screen has its prayer, and every prayer its button');
  }

  H.section('the Blessing row: a title that fits, the rest underneath');
  {
    const src = H.html, i = src.indexOf('const blessT={'), j = src.indexOf('const _pl=', i);
    H.ok(i > -1 && j > i && src.indexOf('const blessT={', i + 1) === -1, 'found once');
    const B = new Function(src.slice(i, j) + '; return { blessT, blessD };')();
    PATHS.forEach(p => {
      H.ok(B.blessT[p] && B.blessT[p].length <= 18, p + ': "' + B.blessT[p] + '" is short enough never to be cut');
      H.ok(/Ends with one to actually go to\.$/.test(B.blessD[p]), p + ': the second line still ends with a real person');
    });
    H.ok(!GOD.test(B.blessT.secular + B.blessD.secular + B.blessT.buddhism + B.blessD.buddhism), 'no God wording for the two paths that have none');
  }
};
