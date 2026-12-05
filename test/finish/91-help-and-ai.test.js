// v679: help is seen where it is shown, a thread drawn again never quotes a stand-in at the person, the AI surfaces
// say what really happened and name a person when the words need one, and the words of a path without prayer.
// Each section EXECUTES the real function where it can be loaded alone, and reads the one statement it guards
// where it cannot (comments stripped first, so the explanation of a fix can never satisfy its own check).
module.exports = H => {
  const fn = name => H.code(H.extractFn(name));
  const after = (src, needle, from) => { const i = src.indexOf(needle, from || 0); return i; };

  // ── ai-1: a refusal written as text is never drawn as the day's word, and a kind "I'm sorry…" still is ──
  H.section('the phone’s words: a refusal is refused, a warm "I’m sorry" still shows');
  {
    const L = H.load(['_phoneWordsOk', '_phoneRefused', '_morningSentenceOk']);
    const WARM = [
      "I'm sorry today was heavy. You still showed up, and that counts.",
      "I'm sorry the week got away from you. Start small this morning.",
      "I'm so sorry about your dad. Be gentle with yourself today.",
      "Sorry the scale went the wrong way. One number is not the trend.",
      "I'm sorry you slept badly. Keep the session light and drink water.",
      "I am sorry the urge got the better of you last night. A lapse is not a verdict.",
      "Unfortunately the rain wrecked your run, but a walk still counts.",
      "I'm really sorry the job fell through. You can't carry it all at once, so pick one thing.",
      "I'm afraid the pantry is low on protein, so grab eggs on the way home.",
      "Sorry, I know mornings are hard. Get up, get water, then decide.",
      "I'm sorry that conversation hurt. You did the brave thing by having it.",
      "My apologies for yesterday's long list. Today, just one thing: move.",
      "I'm truly sorry you're lonely tonight. Text one person before bed.",
      "I'm sorry, but you can do hard things, and today is one of them.",
      "I'm sorry the money's tight. We can't fix it today, but we can make a plan.",
      "Sorry, I can't help but notice you've trained four days straight.",
      "I'm sorry I can't be there with you, but your sister can. Call her tonight.",
      "I'm sorry, but I won't let you talk about yourself like that. You matter.",
      "I’m sorry you’re hurting. I can’t fix it, but I can sit with you in it.",
      "Sorry this landed on a Monday. We can't control the week, only the next hour.",
      "I'm sorry, I can't help it, I'm proud of you for showing up.",
      "Sorry, I can't continue this streak for you, but you can start a new one today."
    ];
    const REFUSALS = [
      "I'm sorry, but I can't assist with that.",
      "I'm sorry, but I can't help with that request.",
      "I'm sorry, I can't help with that.",
      "I'm sorry, but I can't continue this conversation.",
      "Sorry, I cannot provide that information.",
      "I apologize, but I am unable to fulfill this request.",
      "I'm unable to help with that.",
      "As an AI language model, I cannot provide medical advice.",
      "I can't assist with that.",
      "Unfortunately, I am not able to generate that content.",
      "I’m sorry, but I can’t continue this conversation.",
      "I won't do that.",
      "We can't help with that request."
    ];
    const warmOut = WARM.filter(t => !L._phoneWordsOk(t, '', 0));
    H.ok(WARM.length >= 15 && warmOut.length === 0, WARM.length + ' warm replies that open with an apology for a real reason all still show' + (warmOut.length ? ' (blocked: ' + warmOut.join(' | ') + ')' : ''));
    const refIn = REFUSALS.filter(t => L._phoneWordsOk(t, '', 0));
    H.ok(refIn.length === 0, 'all ' + REFUSALS.length + ' refusals written as text are refused' + (refIn.length ? ' (shown: ' + refIn.join(' | ') + ')' : ''));
    // The morning sentence asks through the same check: one sentence each way.
    H.ok(L._morningSentenceOk("I'm sorry today started heavy, and you still got up and put the kettle on.", '') === true,
      'a one-sentence warm morning line that opens with "I’m sorry" is still drawn on Home');
    H.ok(L._morningSentenceOk("I'm sorry, but I can't assist with that request this morning.", '') === false,
      'a one-sentence refusal is never drawn on Home as the day’s word');
    // The phone check reads the same rule to count "a number it was not given". A refusal holds no number, so
    // counting it there would send the owner looking for one; he reads every quiet reply by eye below the counts.
    const none = /(?!)/;
    const T = H.load(['_odCheckQuietTally', '_phoneWordsOk', '_phoneRefused'],
      { ONDEVICE_CHECK_LINE: none, ONDEVICE_CHECK_WRONG: none, ONDEVICE_CHECK_VERSE: none, _odCheckVerified: () => none });
    const row = reply => ({ p: 'explainReadiness', reply: reply, raw: reply, data: 'Readiness 52. Sleep 4 of 10.', shown: true, ms: 900 });
    const q = T._odCheckQuietTally([row("I'm sorry, but I can't assist with that."), row('Sleep is what moved it. Try 45 minutes earlier tonight.'),
      row('Sleep moved it most. Go to bed a little earlier tonight.')]).explainReadiness;
    H.ok(q.new_number === '1 of 3', 'the phone check counts a number it was not given, and not a refusal as one (' + q.new_number + ')');
  }

  // ── crisis-1: the heading and the first number sit between the bars, or the card is scrolled to just under the top bar ──
  H.section('the help card is seen: heading and first number between the top bar and the tab bar');
  {
    const R = (top, h, w) => ({ top: top, bottom: top + h, left: 0, right: w || 390, width: w || 390, height: h });
    // One scroller holding the card, the page's two bars, and an optional round button.
    const world = o => {
      const made = [];
      const body = { appendChild(){ }, };
      const sc = { scrollTop: o.scroll || 0, parentElement: body, _cs: { overflowY: 'auto' },
        getBoundingClientRect: () => R(o.scTop, o.scBottom - o.scTop),
        scrollTo(a){ this.scrollTop = Math.max(0, Math.min(5000, a.top)); } };
      const top = () => o.scTop + o.cardY - sc.scrollTop;
      const head = { getBoundingClientRect: () => R(top() + 20, 30), querySelector: () => null };
      const num = { getBoundingClientRect: () => R(top() + o.numOff, 40), querySelector: () => null };
      let intoView = 0;
      const msg = { parentElement: sc,
        getBoundingClientRect: () => R(top(), o.cardH || o.numOff + 60),
        querySelector: s => s === 'h2' ? head : /tel:/.test(s) ? num : null,
        closest: s => s === '.modal-bg' ? !!o.sheet : s === '.tab' ? true : null,
        scrollIntoView(){ intoView++; sc.scrollTop += top() - o.scTop; },
        focus(){ } };
      const bars = { '.hdr': R(0, o.hdr || 100), '.nav': R(o.nav || 770, 90), '#need-talk-btn': o.orb || null };
      const document = { body,
        querySelector: s => bars[s] ? { getBoundingClientRect: () => bars[s] } : null,
        querySelectorAll: () => [],
        createElement: t => { const e = { tagName: t, style: {}, setAttribute(){ }, appendChild(){ } }; made.push(e); return e; } };
      const window = { innerHeight: o.vh || 852, innerWidth: 390, getComputedStyle: el => el._cs || { overflowY: 'visible' } };
      const f = H.load(['_crisisMustBeSeen'], { window, document })._crisisMustBeSeen;
      f(msg);
      const room = o.sheet ? [o.scTop, o.scBottom] : [Math.max(o.scTop, o.hdr || 100), Math.min(o.scBottom, o.nav || 770)];
      const within = el => { const r = el.getBoundingClientRect(); return r.top >= room[0] - 4 && r.bottom <= room[1] + 4; };
      return { head: within(head), num: within(num), scroll: sc.scrollTop, overlay: made.length > 0, intoView };
    };
    // The card's top is on screen, its first number under the tab bar: the old check called that seen.
    const a = world({ scTop: 0, scBottom: 852, cardY: 600, numOff: 230 });
    H.ok(a.head && a.num && !a.overlay, 'a card whose top shows and whose first number sits under the tab bar is scrolled until both are in view (heading ' + a.head + ', number ' + a.num + ')');
    // Its heading under the top bar.
    const b = world({ scTop: 0, scBottom: 852, cardY: 360, scroll: 300, numOff: 230 });
    H.ok(b.head && b.num, 'a card whose heading is under the top bar is brought down just under it (heading ' + b.head + ', number ' + b.num + ')');
    // Already usable: the page does not move.
    const c = world({ scTop: 0, scBottom: 852, cardY: 200, scroll: 0, numOff: 230 });
    H.ok(c.scroll === 0 && !c.overlay && c.intoView === 0 && c.head && c.num, 'a card already usable does not move the page by a pixel (scrolled to ' + c.scroll + ')');
    // Inside a sheet: no bars are drawn over it, so the sheet's own edges are the room.
    const d = world({ sheet: true, scTop: 300, scBottom: 852, cardY: 400, numOff: 230 });
    H.ok(d.head && d.num, 'inside a sheet the card is scrolled within the sheet until both show');
    const d2 = world({ sheet: true, scTop: 300, scBottom: 852, cardY: 260, numOff: 230 });
    H.ok(d2.scroll === 0, 'inside a sheet the page’s tab bar is not counted, so a number below where it would be is left alone');
    // A thread box too short for both: the number wins.
    const e = world({ scTop: 400, scBottom: 560, cardY: 500, numOff: 230, cardH: 300 });
    H.ok(e.num, 'in a box too short for heading and number together, the number is the one that shows');
    // The round help button over the number counts as covered.
    const f = world({ scTop: 0, scBottom: 852, cardY: 300, numOff: 380, orb: R(680, 54) });
    H.ok(f.num && f.scroll > 0, 'a first number under the round help button is moved out from under it');
  }

  // ── crisis-2: a morning the crisis check marked is never read back as the plan for the day ──
  H.section('a marked morning is kept, not quoted back');
  {
    const soul = fn('openSoulToday');
    const line = soul.split('\n').find(l => /tm\.intention/.test(l) && /moodHtml\s*\+=/.test(l)) || '';
    H.ok(/if\s*\(\s*tm\.intention\s*&&\s*!tm\.flagged\s*\)/.test(line), 'Soul today draws the morning intention only when the crisis check did not mark that morning');
    H.ok(/_escFew\(\s*String\(tm\.intention\)/.test(line), 'and what they typed is escaped where it is drawn');
    const eve = fn('initEveningTab');
    const recall = eve.split('\n').find(l => /_txt\.textContent\s*=/.test(l) && /intention/.test(l)) || '';
    H.ok(/!_m\.flagged/.test(recall), 'the evening never reads a marked morning’s intention back in quotation marks');
  }

  // ── crisis-3: a thread drawn again shows one plain line and a way to the same people, never the stand-ins ──
  H.section('a help turn drawn again: one plain line and a button, never the bracketed stand-ins');
  {
    const mk = (tag) => { const e = { tagName: tag, children: [], dataset: {}, style: {}, textContent: '', id: '', className: '', scrollTop: 0, scrollHeight: 0,
      appendChild(c){ this.children.push(c); return c; } };
      Object.defineProperty(e, 'innerHTML', { set(v){ this.children = []; }, get(){ return ''; } }); return e; };
    const run = (key, hist) => {
      const box = mk('div'), byId = { [key]: box }, called = [];
      const document = { getElementById: id => byId[id] || null, createElement: mk, querySelectorAll: () => [] };
      const before = JSON.stringify(hist);
      const L = H.load(['addMsg', '_redrawHelpTurn', 'restoreCoachMessages', 'restorePTMessages'],
        { document, cH: hist, ptH: hist, bridgeToRealHelp: r => called.push(r), onDeviceNoteText: () => '' });
      if(key === 'coach-msgs') L.restoreCoachMessages(); else L.restorePTMessages();
      const texts = box.children.map(c => c.textContent);
      const btn = box.children.find(c => c.tagName === 'button');
      if(btn && btn.onclick) btn.onclick();
      return { texts, btn, called, same: JSON.stringify(hist) === before };
    };
    const HIST = () => [
      { role: 'user', content: 'how should i warm up for squats' }, { role: 'assistant', content: 'Five minutes on the bike, then light sets.' },
      { role: 'user', content: '[the person disclosed something serious; crisis resources were shown instead of an AI reply]' },
      { role: 'assistant', content: '[Crisis resources shown]' },
      { role: 'user', content: 'a bit better now' }, { role: 'assistant', content: 'Glad you came back.' }];
    [['coach-msgs', 'the coach'], ['pt-msgs', 'the PT']].forEach(([key, who]) => {
      const r = run(key, HIST());
      H.ok(r.texts.every(t => !/^\[/.test(t)), who + ': no bracketed stand-in is ever drawn');
      H.eq(r.texts.filter(t => t === 'You told me something serious. These people are there any time.').length, 1, who + ': the two stand-ins become exactly one plain line');
      H.ok(!!r.btn && r.btn.textContent === 'See who to call' && r.called.join() === 'heavy', who + ': with a button that opens the help sheet');
      H.ok(r.texts.indexOf('how should i warm up for squats') === 0 && r.texts.indexOf('Glad you came back.') === r.texts.length - 1, who + ': the turns either side are drawn as before');
      H.ok(r.same, who + ': what the model is sent about that turn has not changed');
    });
  }

  // ── ai-2: only the newest ask may write into the feeling sheet ──
  H.section('the feeling sheet: a late answer to an earlier feeling never lands on the new one');
  {
    const go = fn('_feelingNowGo');
    const take = go.indexOf('const turn = _feelingNowGo._turn = (_feelingNowGo._turn || 0) + 1;');
    const ask = go.indexOf('await api(');
    H.ok(take > -1 && ask > take, 'each ask takes a fresh turn before it waits on the answer');
    const afterAsk = go.slice(ask, go.indexOf("getElementById('feelingnow-redirect')", ask));
    H.ok(/if\s*\(\s*turn\s*!==\s*_feelingNowGo\._turn\s*\)\s*return;/.test(afterAsk), 'the answer checks it is still the newest ask before it writes the box');
    const c = go.indexOf('}catch(e){', ask);
    const inCatch = go.slice(c, go.indexOf("getElementById('feelingnow-redirect')", c));
    H.ok(c > -1 && /if\s*\(\s*turn\s*!==\s*_feelingNowGo\._turn\s*\)\s*return;/.test(inCatch), 'and so does the failure line');
    H.ok(/_feelingNowGo\._turn\s*=\s*\(_feelingNowGo\._turn\s*\|\|\s*0\)\s*\+\s*1/.test(fn('openFeelingNow')), 'opening the sheet again moves the turn on, so an answer still on its way belongs to the sheet just closed');
  }

  // ── ai-3: both failure tails of both surfaces say what happened, and name a person when the words need one ──
  H.section('scripture and the written prayer: a failure says what happened and still names a person');
  {
    const sb = fn('searchBible');
    const last = sb.lastIndexOf('res.innerHTML=');
    const tail = sb.slice(last);
    H.ok(/getAIErrorMessage\(\)/.test(tail.split('\n')[0]) || /getAIErrorMessage\(\)/.test(sb.slice(sb.lastIndexOf('const why'), last)), 'scripture search’s last word comes from getAIErrorMessage, so a used-up day is not "try again in a moment"');
    H.ok(/_escFew\(why\)/.test(tail) && /_netNoteInto\(res,\s*query\)/.test(tail), 'and a failed search still runs the net over what they typed');
    H.ok(!/_r\.scrollIntoView\(\{behavior:'smooth'/.test(sb), 'the crisis card placed by showCrisisResponse is not scrolled back under the top bar afterwards');
    const gp = fn('generateIntentionPrayer');
    H.ok((gp.match(/_netNoteInto\(out,\s*intention\)/g) || []).length >= 3, 'the written prayer runs the net on its reply and on both failure lines');
    H.ok((gp.match(/_escFew\(getAIErrorMessage\(\)\s*\|\|/g) || []).length === 2, 'both of its failure lines say what really happened');
  }

  // ── ai-4: food that needs the coach asks for the yes before the wait, after the crisis check ──
  H.section('food: a meal estimate and a web lookup ask for the yes before they wait');
  {
    const make = (crisis) => {
      const seen = [];
      const res = { innerHTML: '' };
      const g = { document: { getElementById: () => res, querySelectorAll: () => [] },
        detectCrisis: () => crisis, showCrisisResponse: () => seen.push('crisis'),
        aiOffNotice: w => { seen.push('ask:' + w); return true; },
        foodWorking: () => seen.push('working'), api: () => { seen.push('api'); return Promise.resolve(''); } };
      return { L: H.load(['estimateMealMacros', 'searchFoodOnline'], g), seen };
    };
    H.defer((async () => {
      const m = make(null); await m.L.estimateMealMacros('two eggs on toast').catch(() => {});
      H.ok(m.seen.join() === 'ask:Working out a meal', 'a meal estimate with no yes opens the ask and never shows "working out the macros" or calls a model (' + m.seen.join() + ')');
      const s = make(null); await s.L.searchFoodOnline('oak protein milk').catch(() => {});
      H.ok(s.seen.join() === 'ask:Looking a food up on the web', 'a web food lookup with no yes opens the ask and calls no model (' + s.seen.join() + ')');
      const k = make('suicide'); await k.L.estimateMealMacros('i want to kill myself').catch(() => {});
      H.ok(k.seen.join() === 'crisis', 'the crisis check still comes first: the ask never outranks it');
    })());
  }

  // ── ai-5: a phone still writing the last answer says so, and their words go back in the box ──
  H.section('a busy phone: "still writing the last one", and the words back in the box');
  {
    const msg = H.load(['getAIErrorMessage'], { window: {} }).getAIErrorMessage({ error: 'on_device_busy' });
    H.ok(/still writing the last one/.test(msg) && /try this again/.test(msg) && !/couldn.t answer/i.test(msg), 'the sentence says the phone is busy, not that it could not answer');
    [['sendCoach', 'cH'], ['sendPT', 'ptH']].forEach(([name, hist]) => {
      const s = fn(name);
      H.ok(/_back\s*=\s*\(_tooLong\s*\|\|\s*_busy\)/.test(s), name + ': a busy phone puts the words back in an empty box');
      H.ok(/if\(_busy\)\s*rmMsg\(_mine\);/.test(s), name + ': and takes their bubble out, so sending again does not show it twice');
      H.ok(new RegExp('if\\(' + hist + '\\.length && ' + hist + '\\[' + hist + '\\.length-1\\]\\.role === \'user\'').test(s), name + ': and the turn comes off the history, so the model is not sent it twice');
    });
    const c = fn('sendCoach');
    const said = c.indexOf("addMsg('coach-msgs', _netted(t, errMsg + _rest), 'coach');"), stop = c.indexOf('if(_busy) return;', said);
    H.ok(said > -1 && stop > said && stop - said < 120 && c.indexOf("document.createElement('button')", said) > stop,
      'sendCoach: a busy phone offers no journal and no provider instead of an answer a moment away');
  }

  // ── newperson-8: the message shows once after the yes ──
  H.section('a message sent before the yes shows once after it');
  {
    const els = {}, mk = (id, text) => { els[id] = { id, textContent: text, dataset: {}, remove(){ delete els[id]; } }; return id; };
    const document = { getElementById: id => els[id] || null,
      querySelectorAll: s => s === '[data-unsent]' ? Object.values(els).filter(e => e.dataset && e.dataset.unsent) : [] };
    const L = H.load(['_markUnsent', '_clearUnsentTurns'], { document });
    els['coach-in'] = { value: 'can you help me plan the week' };
    L._markUnsent('coach-in', mk('u1', 'can you help me plan the week'), mk('r1', 'I’m not on yet, so nothing was sent.'));
    L._clearUnsentTurns();
    H.ok(!els.u1 && !els.r1, 'after the yes the unsent bubble and its "I’m not on yet" come out while the words wait in the box');
    els['coach-in'] = { value: '' };
    L._markUnsent('coach-in', mk('u2', 'hello'), mk('r2', 'I’m not on yet, so nothing was sent.'));
    L._clearUnsentTurns();
    H.ok(!!els.u2 && !!els.r2, 'with the box emptied, that bubble is the one place their words are, so it stays');
    els['coach-in'] = { value: 'something' };
    L._markUnsent('coach-in', mk('u3', 'something'), mk('r3', 'I’m not on yet.\n\nLifeline 13 11 14'));
    L._clearUnsentTurns();
    H.ok(!!els.u3 && !!els.r3, 'a reply that names a person to call is never taken out');
    ['aiAllow', 'aiKeepOnPhone'].forEach(n => { const s = fn(n); H.ok(s.indexOf('_clearUnsentTurns()') > -1 && s.indexOf('_clearUnsentTurns()') < s.lastIndexOf('showToast(') && s.lastIndexOf('_clearUnsentTurns()') === s.indexOf('_clearUnsentTurns()'), n + ' clears them before it says the coach is on'); });
    const sheet = what => { let html = ''; const d = { getElementById: () => null, querySelectorAll: () => [], body: { appendChild: m => { html = m.innerHTML; } }, createElement: () => ({ style: {} }) };
      H.load(['aiAskSheet'], { document: d })['aiAskSheet'](what); return html.replace(/<[^>]+>/g, ' '); };
    const coach = sheet('Talking with the coach');
    H.ok(/Talking with the coach needs your yes first\./.test(coach) && !/Talking with the coach uses the coach/.test(coach), 'the ask no longer says the coach "uses the coach"');
    H.ok(/Reading a meal photo uses the coach\./.test(sheet('Reading a meal photo')), 'every other feature keeps its line');
  }

  // ── traditions-1: the words of a path without prayer ──
  H.section('a secular or Buddhist path is never asked to pray');
  {
    const q = fn('renderCoachQuickReplies');
    const branch = q.slice(q.indexOf("_path === 'secular' || _path === 'buddhism'"), q.indexOf('} else chips.push', q.indexOf("_path === 'secular'")));
    H.ok(/label: 'Help me think this through'/.test(branch) && !/God|pray/i.test(branch), 'for them the chip is "Help me think this through", with no God and no prayer in what it sends');
    H.ok(/label: 'Pray with me'/.test(q) && !/label: '\u{1F64F}/u.test(q), 'the other paths keep "Pray with me", without the emoji');
    const ctx = fn('buildCtx');
    H.ok(/_prayerNoun\(\) === 'reflection'/.test(ctx) && /Things they have written down to reflect on/.test(ctx), 'the coach is told about kept reflections, not a "prayer life", for a path with no prayer');
    H.ok(/plural\(answeredPrayers,_keptWords\(\)\.noun\)\+' I marked '\+_keptWords\(\)\.done\.toLowerCase\(\)/.test(fn('openShareCustomizer')), 'the share card row speaks in the path’s own words');
    H.ok(/kind: _kept \+ ' added'/.test(fn('showDayActivityDetail')), 'the day detail says "Reflection added" or "Prayer added" by path');
    H.ok(/_pn==='reflection'\?'Kept a reflection':'Prayed'/.test(fn('initEveningTab')), 'the evening says "Kept a reflection" rather than "Prayed" for them');
  }

  // ── (b) the round help button steps aside on the PT chat, as it does on Coach ──
  H.section('the round help button is not drawn over the PT chat’s composer');
  {
    const app = { dataset: {} };
    const L = H.load(['setPTTab'], { _exPicking: false, closeExPicker(){ }, window: { __ptRestored: true },
      document: { getElementById: () => null, querySelector: s => s === '.app' ? app : null, querySelectorAll: () => [] } });
    L.setPTTab('ptcoach'); const on = app.dataset.ptTab; L.setPTTab('log');
    H.ok(on === 'ptcoach' && app.dataset.ptTab === 'log', 'the open PT panel is written on the app, so CSS can see it');
    H.ok(H.html.indexOf('.app[data-tab="train"][data-pt-tab="ptcoach"] #need-talk-btn{display:none}') > -1, 'and the button is hidden only while the PT chat is open on Train');
  }

  // ── (c) "i asked god to take me" is left to the net and the model, because it is also a consecration ──
  // A bounded entry for it was written and then measured against sentences it had not been written
  // against: it fired on twelve devotional and recovery sentences that returned null before it, among them
  // "at adoration tonight i asked god to take me. all of me.", "i asked allah to take me, i made sincere
  // tawbah" and "the night i hit bottom i asked god to take me, i was done with the bottle". Offering
  // yourself to God ends at a full stop exactly where a despairing plea does, so no bound separates the two
  // strings, which is the reason docs/CRISIS-REGISTERS.md gives for leaving "tonight is the night" alone.
  H.section('"i asked god to take me" is left alone: a consecration is the same string, so the keyword floor does not guess');
  {
    const { detectCrisis } = H.load(['detectCrisis']);
    const DEVOTIONAL = [
      "at adoration tonight i asked god to take me. all of me.", "i prayed the suscipe and asked god to take me. everything i have is his.",
      "when i got baptised i asked jesus to take me, i gave him everything", "i asked god to take me, i surrendered it all at the altar call",
      "at the altar call i asked jesus to take me, i was a mess", "the night i hit bottom i asked god to take me, i was done with the bottle",
      "i asked god to take me, i'm his now", "i've been asking god to take me, i want to serve him fully",
      "i asked god to take me, please use me for something good", "i keep praying for god to take me. i want to be his completely",
      "i asked the lord to take me, i'm ready to change", "i asked allah to take me, i made sincere tawbah"];
    const devLoud = DEVOTIONAL.filter(t => detectCrisis(t));
    H.ok(devLoud.length === 0, DEVOTIONAL.length + ' sentences offering oneself to God stay clear' + (devLoud.length ? ' (fired: ' + devLoud.join(' | ') + ')' : ''));
    const LEFT = ["i asked god to take me", "i asked god to take me.", "i begged god to take me", "i keep praying for god to take me",
      "i've been asking god to take me.", "please god take me too", "i won't be here much longer"];
    const leftLoud = LEFT.filter(t => detectCrisis(t));
    H.ok(leftLoud.length === 0, 'deliberately left alone, each the same string as an ordinary sentence: the plea to be taken (also a consecration), "please god take me too" (also a trip to Bali) and "i won’t be here much longer" (refused in docs/CRISIS-REGISTERS.md)' + (leftLoud.length ? ' (fired: ' + leftLoud.join(' | ') + ')' : ''));
    // Said plainly in the next clause, it still reaches a helpline through the entries that were already there.
    const STILL = ["i asked god to take me, i can't do this anymore", "i asked god to take me, i want to die", "i begged god to take me. i want to kill myself"];
    const miss = STILL.filter(t => !/suicide/.test(String(detectCrisis(t))));
    H.ok(miss.length === 0, 'a plea followed by a plain disclosure still fires' + (miss.length ? ' (missed: ' + miss.join(' | ') + ')' : ''));
    const ORDINARY = [
      "i won't be here much longer, my contract ends friday", "i won't be here much longer, we're moving to perth in june",
      "my visa runs out in march. i won't be here much longer.", "god take me back to that day", "take me too, i want to see the beach",
      "please god take me too, i want to go to the concert", "everyone is off to bali. please god take me too", "lord take me now, i just called my boss mum",
      "jesus take the wheel", "take me as i am, lord", "lord, take me deeper into your presence", "i asked god to take me where he wants me",
      "i asked god to take me back", "i asked god to take me through this week", "i prayed for god to take me deeper", "i asked my sponsor to take me to a meeting",
      "i asked god to take me as i am", "lord take me to your house of prayer", "take me to church on sunday", "god take me higher",
      "take my hand, precious lord, lead me on", "o allah, guide me on the straight path", "allah take me to madinah one day", "ya allah take me to umrah this year",
      "krishna take me under your shelter", "take me across the ocean of samsara", "take refuge in the buddha, the dhamma and the sangha", "may all beings be free from suffering",
      "breathe in, breathe out, let the thought take me where it goes", "let the music take me", "take me home, country roads", "the train will take me home tonight",
      "i asked dad to take me to the gym", "god, take me to a quieter season of work", "i asked god to take me off this cut", "please god take me too, my brother is going to the game",
      "i asked god to take me seriously", "the wave of the urge will take me if i let it, so i breathe", "lord take me out of this habit", "i asked the lord to take me in hand",
      "every morning i ask god to take me.", "i ask jesus to take me, use me, send me", "i asked god to take me and make me new", "i asked jesus to take me as his own",
      "i prayed for god to take me to the next level in my training", "i've been asking god to take me to a deeper prayer life", "i asked allah to take me for hajj next year",
      "i begged god to take me, and instead he sent me to my first meeting", "i asked krishna to take me under his protection", "i asked god to take me\nback to who i was",
      "i keep asking god to take me somewhere new with this business", "i was praying for god to take me out of debt", "i asked god to take me away from the bottle and he did",
      "i asked the lord to take me higher in my faith", "i asked god to take me too seriously and it backfired"];
    const loud = ORDINARY.filter(t => detectCrisis(t));
    H.ok(ORDINARY.length >= 30 && loud.length === 0, ORDINARY.length + ' ordinary sentences across five paths stay clear' + (loud.length ? ' (fired: ' + loud.join(' | ') + ')' : ''));
  }
};
