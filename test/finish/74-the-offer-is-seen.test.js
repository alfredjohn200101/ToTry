// Too long for the phone (v678, after the read): the buttons were added after the thread had scrolled, so they sat below
// it, and the words came back into a one-line box. The real chats run here in a thread that scrolls the way a browser's does.
module.exports = H => {
  H.section('a message too long for the phone: the offer is on screen, and the words come back in a box you can read');
  const NAMES = ['sendPT', 'sendCoach', 'addMsg', 'rmMsg', 'ar'];
  let SRC = '';
  try { SRC = NAMES.map(H.extractFn).join('\n\n'); } catch (e) { H.ok(false, 'a chat function was not found by name — ' + e.message); }
  if (!SRC) return;
  const CHATS = [['sendPT', 'pt-msgs', 'pt-in', ['Let an AI provider answer all of it']],
    ['sendCoach', 'coach-msgs', 'coach-in', ['Write it in my journal', 'Let an AI provider answer all of it']]];
  const PANEL = 360, GAP = 8;

  // One screen: the thread and the box share PANEL, so a taller box is a shorter thread, as on the coach's tab.
  const drive = async (src, [fn, logId, boxId], o) => {
    const els = {}, W = {};
    const lines = (t, per) => Math.max(1, Math.ceil(String(t).length / per));
    const box = els[boxId] = { value: o.text, style: { height: '40px' }, get scrollHeight() { return 18 + 22 * lines(this.value, 40); } };
    const tall = k => k.tag === 'button' ? 38 : 20 + 23 * lines(k.textContent, 34);
    const log = els[logId] = { kids: [], top: 0,
      get clientHeight() { return PANEL - parseFloat(box.style.height); },
      get scrollHeight() { return this.kids.reduce((h, k) => h + tall(k) + GAP, 0); },
      get scrollTop() { return Math.min(this.top, Math.max(0, this.scrollHeight - this.clientHeight)); },
      set scrollTop(v) { this.top = Math.max(0, Math.min(v, this.scrollHeight - this.clientHeight)); },
      appendChild(k) { this.top = this.scrollTop; this.kids.push(k); k.remove = () => { this.kids = this.kids.filter(x => x !== k); }; return k; } };
    const doc = { getElementById: id => els[id] || log.kids.find(k => k.id === id) || null, createElement: tag => ({ tag, className: '', textContent: '', appendChild() {} }) };
    const g = { document: doc, window: W, navigator: { onLine: true }, sb: {}, cH: [], ptH: [], detectCrisis: () => null, showCrisisResponse() {},
      persistCoachHistory() {}, persistPTHistory() {}, maybeUpdateCoachMemory() {}, aiConsent: () => 'unasked', onDeviceAllowed: () => !o.noPhone, aiTextReady: () => !o.noPhone,
      aiOffLine: x => x, aiAskSheet: () => { W.asked = (W.asked || 0) + 1; }, _netted: (t, r) => r, _histForModel: h => h, _onDeviceOpt: () => null, buildCtx: () => '', buildPTCtx: () => '',
      onDeviceCoachSys: () => '', onDevicePTSys: () => '', onDeviceNoteText: () => '',
      getAIErrorMessage: () => 'That one was too long for the phone to answer. Nothing went to an AI provider.',
      api: async () => { if (o.answer) return o.answer; if (o.typedSince) box.value = o.typedSince; W.__lastAIError = { error: o.error || 'on_device_too_long' }; return null; } };
    const K = Object.keys(g);
    await new Function(...K, src + '\nreturn ' + fn + ';')(...K.map(k => g[k]))();
    const btns = log.kids.filter(k => k.tag === 'button');
    let y = 0; const hidden = [];
    log.kids.forEach(k => { const a = y, b = y + tall(k); y = b + GAP; if (k.tag === 'button' && (a < log.scrollTop || b > log.scrollTop + log.clientHeight)) hidden.push(k.textContent); });
    return { btns: btns.map(k => k.textContent), hidden, words: box.value, height: box.style.height, asked: W.asked || 0, scrolls: log.scrollHeight > log.clientHeight };
  };
  const LONG = 'Monday bench 80kg 5x5, incline dumbbell 24kg 3x10, dips 3x12, row 70kg 4x8. '.repeat(60).trim();
  const wrong = async (src, chat) => {
    const bad = [], say = (ok, why) => { if (!ok) bad.push(why); };
    const a = await drive(src, chat, { text: LONG });
    say(a.scrolls && a.btns.join() === chat[3].join(), 'the buttons offered are ' + JSON.stringify(a.btns));
    say(!a.hidden.length, 'below the thread, where nobody sees it: ' + a.hidden.join(', '));
    say(a.words === LONG && a.height === '100px', 'the words came back in a box ' + a.height + ' tall');
    say(a.asked === 0, 'a permission sheet opened by itself');
    const b = await drive(src, chat, { text: LONG.slice(0, 220), noPhone: true });
    say(b.asked === 1 && b.words.length === 220 && b.height === '100px', 'never asked, no phone: the words came back in a box ' + b.height + ' tall');
    const c = await drive(src, chat, { text: LONG, typedSince: 'ok' });
    say(c.words === 'ok' && c.height === '40px' && !c.hidden.length, 'a new message started while waiting was touched (' + c.words.slice(0, 20) + ', ' + c.height + ')');
    const d = await drive(src, chat, { text: 'how do i add weight this week', answer: 'One clean rep more.' });
    say(!d.btns.length && d.words === '' && d.height === '40px', 'an ordinary question: ' + JSON.stringify([d.btns, d.words, d.height]));
    const e = await drive(src, chat, { text: 'how do i add weight this week', error: 'on_device_failed' });
    say(!e.btns.some(t => /AI provider/.test(t)) && !e.hidden.length && e.words === '', 'a plain failure: ' + JSON.stringify([e.btns, e.hidden, e.words.length]));
    return bad;
  };
  H.defer((async () => {
    for (const chat of CHATS) {
      const fn = chat[0], own = H.extractFn(fn);
      H.eq(await wrong(SRC, chat), [], fn + ': every button is inside the thread as it is shown, the words are back in a four-line box, and an ordinary question changes nothing');
      for (const [why, a, b, n] of [
        ['the scroll after the buttons taken out', /msgs\.scrollTop = msgs\.scrollHeight;/g, 'void 0;', 1],
        ['the box left at one line', /el\.value = t; ar\(el\);/g, 'el.value = t;', 2],
        ['the box grown only after the thread has scrolled', /msgs\.scrollTop = msgs\.scrollHeight;/g, m => "el.style.height='40px'; " + m + ' ar(el);', 1],
      ]) {
        const hits = (own.match(a) || []).length;
        let w = []; try { w = await wrong(SRC.replace(own, () => own.replace(a, b)), chat); } catch (e) { w = null; }
        H.ok(hits === n && !!w && w.length > 0, fn + ', broken on purpose — ' + why + ' — goes red (' + hits + ' place(s), ' + (w ? String(w[0]).slice(0, 80) : 'did not run') + ')');
      }
    }
  })());
};
