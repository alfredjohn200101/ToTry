// ═══════════════════════════════════════════════════════════════════════════════
// VERSE CARDS + READ-ALOUD  (Soul \u00b7 sharing & voice)
// Cards reuse _renderShareCanvas('scripture') — the app's real serif/gold card — and simply
// let it be pointed at ANY line, in the person's own tradition. Read-aloud uses the device's
// own voice: it reads the passage and stops. Not a feed, not a player.
// ═══════════════════════════════════════════════════════════════════════════════

// The tradition names its own word. Never flattened to "scripture".
function verseCardEyebrow(){
  const t = (typeof faithTradition === 'function') ? faithTradition() : 'secular';
  return ({
    christianity:'\u00b7 TODAY\u2019S WORD \u00b7',
    islam:'\u00b7 AN AYAH \u00b7',
    hinduism:'\u00b7 A VERSE \u00b7',
    buddhism:'\u00b7 A TEACHING \u00b7',
    secular:'\u00b7 A REFLECTION \u00b7'
  })[t] || '\u00b7 TODAY\u2019S WORD \u00b7';
}

// Shared markup for the two quiet tools under a passage. IDs only — no text in attributes.
// THE MARKS WERE TYPED CHARACTERS, NOT ICONS: U+25B6 BLACK RIGHT-POINTING TRIANGLE and U+2726 BLACK
// FOUR POINTED STAR — solid shapes set at the label's own weight and baseline, sixty pixels above two
// rows carrying real stroked svgIcons. Two icon languages in one screenful. The icon-language gate
// could not see them: it checks four EMOJI encodings, and these live in Geometric Shapes and Dingbats.
function _verseToolsHTML(textId, refId){
  return '<div class="verse-tools">' +
    '<button class="btn" data-speak="' + textId + '|' + refId + '" onclick="Speak.toggleFrom(this)" aria-pressed="false">' + svgIcon('play',16) + 'Listen</button>' +
    '<button class="btn" onclick="shareVerseFrom(\'' + textId + '\',\'' + refId + '\')">' + svgIcon('sparkle',16) + 'Make a card</button>' +
  '</div>';
}

function shareVerseCard(text, ref){
  const strip = /^[\s\u201C\u201D\u2018\u2019"'\u2014\u2013-]+|[\s\u201C\u201D\u2018\u2019"']+$/g;
  text = String(text || '').replace(strip, '').trim();
  ref  = String(ref  || '').replace(strip, '').trim();
  if(!text){ showToast('Nothing to put on it','No line is showing yet \u2014 open one first.'); return; }
  window._verseCardOverride = { t:text, r:ref };
  haptic('tap');
  createShareCard('scripture');
}
// Read the line off the screen so user/API text never touches an inline attribute.
function shareVerseFrom(textId, refId){
  const te = document.getElementById(textId);
  const re = refId ? document.getElementById(refId) : null;
  shareVerseCard(te ? (te.textContent || '') : '', re ? (re.textContent || '') : '');
}

// ── READ-ALOUD ────────────────────────────────────────────────────────────────
// window.* so anything loading earlier (go(), theRelease()) can safely null-check it.
window.Speak = (function(){
  const SS = window.speechSynthesis;
  let chunks = [], i = 0, btn = null, on = false;
  const ok = () => !!(SS && typeof window.SpeechSynthesisUtterance === 'function');

  function paint(playing){
    if(!btn) return;
    const long = /chapter/i.test(btn.textContent || '');
    // This is where the play triangle came BACK: fixing the two call sites alone would have put a
    // typed U+25B6 on the button the moment anyone tapped it. The button is redrawn here on every
    // state change, so the icons belong here too.
    // 16, the size the "Make a card" button beside it has always drawn its sparkle at: an 18 here would
    // put two icons one wrong pixel apart on one row, and the button redraws itself, so the mismatch
    // would have appeared mid-tap.
    btn.innerHTML = playing ? (svgIcon('stopsquare',16) + 'Stop')
                            : (svgIcon('play',16) + (long ? 'Listen to this chapter' : 'Listen'));
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }
  function stop(){
    if(ok()){ try{ SS.cancel(); }catch(_){ } }
    paint(false);
    on = false; chunks = []; i = 0; btn = null;
  }
  // Pull readable text out of live DOM nodes: drop verse numbers and our own controls.
  function textFrom(spec){
    const out = [];
    String(spec || '').split('|').forEach(id => {
      const el = document.getElementById(id.trim());
      if(!el) return;
      String(el.innerText || el.textContent || '').split('\n').forEach(line => {
        const s = line.replace(/^\s*\d+\s+/, '').trim();
        if(!s) return;
        if(/^(\u25B6|\u25A0|Listen|Stop|Make a card|Show study notes)/i.test(s)) return;
        out.push(/[.!?;:\u201D\u2019"']$/.test(s) ? s : s + '.');
      });
    });
    return out.join(' ');
  }
  // Chrome cuts a single utterance at ~15s. Sentence chunks under ~180 chars avoid it,
  // and make Stop feel instant.
  function cut(t){
    const parts = String(t || '').replace(/\s+/g,' ').trim().match(/[^.!?;:]+[.!?;:]*\s*/g) || [String(t || '')];
    const out = []; let cur = '';
    parts.forEach(p => { if((cur + p).length > 180 && cur){ out.push(cur.trim()); cur = p; } else cur += p; });
    if(cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }
  function voice(){
    try{
      const vs = SS.getVoices() || [];
      if(!vs.length) return null;                       // engine not ready → device default
      const want = (navigator.language || 'en').slice(0,2).toLowerCase();
      const pool = vs.filter(v => (v.lang || '').slice(0,2).toLowerCase() === want);
      const use = pool.length ? pool : vs;
      return use.find(v => v.localService) || use[0] || null;
    }catch(_){ return null; }
  }
  function next(){
    if(!on || i >= chunks.length){ stop(); return; }
    const u = new SpeechSynthesisUtterance(chunks[i++]);
    const v = voice(); if(v){ u.voice = v; u.lang = v.lang; }
    u.rate = 0.92; u.pitch = 1;
    u.onend = () => { if(on) next(); };
    u.onerror = () => { stop(); };
    try{ SS.speak(u); }catch(_){ stop(); }
  }
  function toggleFrom(el){
    if(!ok()){ showToast('No voice here','This browser can\u2019t read aloud on this device.'); return; }
    if(on){ stop(); haptic('light'); return; }
    const text = textFrom(el.getAttribute('data-speak'));
    if(!text){ showToast('Nothing to read','Open a passage first.'); return; }
    // iOS only starts speech from inside the tap itself — nothing async may come first.
    try{ SS.cancel(); SS.resume(); }catch(_){ }
    chunks = cut(text); i = 0; btn = el; on = true;
    paint(true); haptic('tap');
    next();
    // Told once, plainly: it is not a recording and it is not a person.
    if(!ls('totry_listen_hint_seen')){
      ls('totry_listen_hint_seen', true);
      setTimeout(() => showToast('That\u2019s your phone\u2019s own voice','Not a recording. It reads the passage, then stops.'), 900);
    }
  }
  try{
    if(SS) SS.getVoices();                                    // warm the async voice list
    document.addEventListener('visibilitychange', () => { if(document.hidden) stop(); });
    window.addEventListener('pagehide', stop);
    if(!ok() && document.body) document.body.classList.add('no-tts');
  }catch(_){ }
  return { toggleFrom:toggleFrom, stop:stop, supported:ok };
})();
// Tap-to-pick check-in dots
function setCheckin(field, value){
  const row = document.querySelector('.ci-dot-row[data-target="'+field+'"]');
  if(!row) return;
  // Update visual
  row.querySelectorAll('.ci-dot').forEach((dot, i) => {
    const dotVal = parseInt(dot.dataset.val);
    dot.classList.toggle('selected', dotVal === value);
    dot.classList.toggle('below-selected', dotVal < value);
    try{ dot.setAttribute('aria-checked', dotVal === value ? 'true' : 'false'); }catch(_){ }
  });
  // Update label
  const val = document.getElementById('cv-' + field);
  if(val) val.textContent = value;
  // Store temporarily on row
  row.dataset.value = value;
  haptic('light');
}

// ANNOUNCED, NOT JUST DRAWN. All 508 of the app's notifications came through here as a bare div appended
// to body with no role and no aria-live, then removed after five seconds — so nothing was ever announced.
// Most are harmless confirmations, but this same channel carries the only notice of irreversible loss:
// "Storage was full — I had to remove 3 older progress photos", which are device-only by policy and in
// no backup. A person who cannot see the screen was never told.
//
// Two urgencies, deliberately. Anything reporting a failure or a loss is role=alert/assertive so it
// interrupts; ordinary confirmations are role=status/polite so a stream of "Saved" does not talk over
// whatever the person is doing. A tappable toast also gets an explicit role=button and Enter/Space, since
// it was previously a div with an onclick — invisible to the keyboard.
// Keep body.sheet-open true whenever a bottom sheet is on screen, so the toast rule above can move
// out of its way. Sheets are created ad hoc all over the app (document.createElement + .modal-bg
// open + appendChild), so there is no single open-helper to hook — watching the body is the one
// place that covers all of them, including sheets written later.
try{
  if(typeof MutationObserver === 'function'){
    const _syncSheetFlag = function(){
      try{
        // .feel-door TOO. This watched .modal-bg.open only, and the FEELING DOOR — the orb's primary
        // action and the first thing many people ever tap — is not one: it is #feel-door.open with
        // its own backdrop. So sheet-open stayed false there and the toast sat in its default corner,
        // on top of two of the ten feeling chips. Hit-tested: elementFromPoint at the centre of the
        // "Fired up" and "Actually good" chips returned the toast, not the chip.
        // Every fixed full-screen overlay in the app is one of these two shapes; both are listed, and
        // the selector is the place to add a third if one is ever written.
        // .companion-overlay TOO \u2014 the third full-screen surface this rule has had to learn about,
        // and the third time it was found by a control being unusable rather than by reading code.
        // Driven: with the companion open, four of five points on "Just let me in \u2192" returned
        // .milestone-toast, and clicking it left the companion OPEN. The way out of a takeover shown
        // to someone mid-urge did nothing. The class is "a full-screen surface"; if a fourth is ever
        // written, it belongs in this selector on the day it is written, not after someone finds it.
        const open = [...document.querySelectorAll('.modal-bg.open, .feel-door.open, .companion-overlay.open')]
          .some(function(m){ const c = getComputedStyle(m); return c.display !== 'none' && c.visibility !== 'hidden'; });
        document.body.classList.toggle('sheet-open', open);
      }catch(_){ }
    };
    new MutationObserver(_syncSheetFlag).observe(document.body,
      { childList:true, subtree:true, attributes:true, attributeFilter:['class','style'] });
    _syncSheetFlag();
  }
}catch(_){ }
function showToast(title,msg,onTap){
  try{
    const _failedAt = window.__lsLastWriteFailed || 0;
    if(_failedAt && (Date.now() - _failedAt) < 2000){
      // TITLE **AND** MESSAGE. This tested the title alone, and 269 of the app's 332 toast titles do
      // not contain one of those words — so on a full phone a person still read "Held your line" and
      // "Morning kept \u2014 Gratitude and intention saved for today" for things that went nowhere. The
      // second of those literally says "saved", in the message.
      // Broad on purpose: a real write failed within the last two seconds, so a toast fired in that
      // window is almost certainly about it. The one thing never overwritten is a message that is
      // already telling the truth about failing \u2014 replacing one honest error with another helps nobody.
      const _txt = String(title||'') + ' \u00b7 ' + String(msg||'');
      // INVERTED, after driving it. A success VOCABULARY cannot work here: "Held your line \u00b7 One more
      // day you chose yourself" contains no success word at all and is still a congratulation for a
      // win that was never written. Within two seconds of a real failed write, the truth about that
      // write outranks anything else the app wanted to say \u2014 so the default is to tell it, and only
      // two kinds of message are let through: one already honest about failing, and a network/status
      // note that was never a claim about saving in the first place.
      const _alreadyHonest = /not saved|couldn|could not|can\u2019t|cannot|failed|error|no room|out of room|storage full|went wrong/i.test(_txt);
      const _statusOnly = /offline|connecting|checking|loading|signing in|syncing|no connection|reconnect/i.test(_txt);
      const _success = !_alreadyHonest && !_statusOnly;
      if(_success){
        title = 'Not saved';
        msg = 'This device is out of room, so that did not save. Settings \u2192 Your data to free some space.';
        onTap = null;
      }
    }
  }catch(_){ }
  const ex=document.querySelector('.milestone-toast');if(ex)ex.remove();
  const t=document.createElement('div');t.className='milestone-toast';
  const _urgent = /full|fail|could ?n.t|error|removed|deleted|lost|expired|not saved|did not save|wrong|reconnect|offline|out of room/i.test(String(title)+' '+String(msg));
  t.setAttribute('role', onTap ? 'button' : (_urgent ? 'alert' : 'status'));
  t.setAttribute('aria-live', _urgent ? 'assertive' : 'polite');
  t.setAttribute('aria-atomic', 'true');
  // Both halves are escaped: this is a shared sink for 519 callers and several pass free text the
  // person typed. A routine named `<img src=x onerror=...>` used to execute here on save.
  t.innerHTML='<div style="font-family:var(--font-display);font-size:var(--t-xl);font-weight:500;margin-bottom:4px">'+_escFew(title)+'</div><div style="font-size:var(--t-base);line-height:1.5;opacity:0.85">'+_escFew(msg)+'</div>';
  const _fire=()=>{ if(typeof onTap==='function'){ try{ onTap(); }catch(_){} } t.remove(); };
  t.onclick=_fire;
  if(onTap){
    t.style.pointerEvents = 'auto';   // this one really is a control; the rest stay transparent
    // A toast you can act on must be reachable and operable without a mouse.
    t.setAttribute('tabindex','0');
    t.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); _fire(); } });
  }
  document.body.appendChild(t);
  setTimeout(()=>{if(t.parentNode)t.remove();},onTap?7000:5000);
}
// CLOSE WHAT THE SHELL OWNS; DESTROY ONLY WHAT WAS APPENDED.
// This was `if(m) m.remove()`, and the three universal dismiss gestures all route through here --
// a backdrop tap, a grab-handle tap and Escape. Three of the app's sheets exist ONLY as literal
// markup in the shell and are never recreated: #payday-modal, #journal-modal and #serving-modal.
// Measured 9 of 9 (three sheets x three gestures): the node was gone, and the next call to its
// opener threw on its own first line -- "Cannot set properties of null (setting 'value')" in
// openJournal, "(reading 'classList')" in openPayday, "(setting 'textContent')" in
// openServingModal. So one stray thumb 40px below the header killed the journal composer, the
// payday planner and ALL NINE food-logging paths for the rest of the session, and took the
// paragraph the person had just typed with it -- no "discard?", no draft key. Only killing the app
// restored them.
// THE SHEETS' OWN CANCEL BUTTONS ARE THE PROOF IT WAS UNINTENDED: each of the three closes
// non-destructively from its own button (classList.remove('open'), or closeServingModal()), so the
// same sheet survived one exit route and was destroyed by the other three. And the Escape handler's
// own comment below NAMES these three as "STATIC markup that is always present and merely hidden"
// -- and then handed them here.
// MARKED, NOT LISTED. The shell tags them `data-sheet="static"` so this is a property of the sheet
// and a fourth one added later inherits the behaviour; a hardcoded set of three ids is the shape
// that went stale for preflight's usage descriptions. A test asserts every literal .modal-bg in the
// shell carries the attribute.
function closeModal(el){
  const m = el.closest('.modal-bg'); if(!m) return;
  if(m.dataset && m.dataset.sheet === 'static'){
    // The serving sheet has real bookkeeping on the way out -- closeServingModal() also runs
    // _bcAbandonQueue(), so a barcode trolley that is dismissed rather than finished is accounted
    // for instead of silently stranded. Going through the named closer is what keeps that honest.
    if(m.id === 'serving-modal' && typeof closeServingModal === 'function'){ closeServingModal(); return; }
    m.classList.remove('open');
    return;
  }
  m.remove();
}

// CLOSE WHATEVER IS OPEN, WITHOUT DESTROYING A SHEET THAT CANNOT BE REBUILT.
// v653 fixed `closeModal` to honour data-sheet="static" and stopped there — and 137 call sites
// never go through closeModal. They ran `closeOpenSheets()` or
// the forEach form directly, across 24 modules, which is the SAME permanent destruction v653
// repaired: #payday-modal, #journal-modal and #serving-modal exist only as literal markup in the
// shell and nothing recreates them.
// AND DOCUMENT ORDER MAKES IT SILENT. The three static sheets are children of `div.app`; every
// appended sheet is `document.body.appendChild(m)`, so the static ones always come FIRST and
// `querySelector('.modal-bg.open')` returns the STATIC one. The ubiquitous "close whatever is open,
// then open mine" one-liner therefore deleted the static sheet and left the appended one on screen
// — so the screen still looked right and the damage showed up later, as
// "Cannot set properties of null (setting 'value')" the next time openJournal() ran. Five real
// users hit that on 25 Oct 2026.
// It REUSES closeModal's predicate rather than inventing a second one, because two predicates for
// one rule is how the halves drift apart.
function closeOpenSheets(){
  document.querySelectorAll('.modal-bg.open').forEach(function(m){
    if(m && m.dataset && m.dataset.sheet === 'static'){
      if(m.id === 'serving-modal' && typeof closeServingModal === 'function'){ closeServingModal(); return; }
      m.classList.remove('open');
      return;
    }
    if(m) m.remove();
  });
}

// ── ASK, IN THE APP'S OWN VOICE ───────────────────────────────────────────────────────────────
// Forty-seven decisions went through the browser's native confirm(). In a WKWebView that renders a
// system dialog titled with the page ORIGIN — so the most consequential moments in the whole app
// ("Remove this vice? Your fight history for it will be lost", "This device has been wiped") were
// the only ones that did not look like the app, and the destructive choice got LESS visual weight
// than an ordinary in-app button. Thirty-seven of the forty-seven are destructive.
//
// This is the same sheet everything else uses: the app's typography, a red destructive action, a
// focus trap, Escape to cancel, focus restored to whatever opened it. Returns a Promise<boolean>, so
// a call site becomes `if(!(await askConfirm(...))) return;` and its function becomes async — safe
// everywhere here, because no caller of those functions reads a return value.
function askConfirm(title, body, opts){
  opts = opts || {};
  return new Promise(function(resolve){
    let done = false;
    const prev = document.activeElement;
    const finish = function(v){
      if(done) return; done = true;
      try{ document.removeEventListener('keydown', onKey, true); }catch(_){ }
      try{ m.remove(); }catch(_){ }
      try{ if(prev && prev.focus) prev.focus({ preventScroll:true }); }catch(_){ }
      resolve(v);
    };
    const m = document.createElement('div');
    m.className = 'modal-bg open modal-locked';   // locked: a decision needs an explicit answer
    m.style.alignItems = 'center';
    m.setAttribute('role', 'alertdialog');
    m.setAttribute('aria-modal', 'true');
    const danger = opts.danger !== false;         // destructive unless told otherwise
    m.innerHTML =
      '<div class="modal" style="text-align:left;max-width:340px">'+
        '<div id="_ac-title" style="font-family:var(--font-display);font-weight:700;font-size:var(--t-xl);color:var(--tx);line-height:1.3;white-space:pre-wrap;margin-bottom:'+(body?'8px':'16px')+'">'+_escFew(title)+'</div>'+
        (body ? '<div id="_ac-body" style="font-size:var(--t-sm);color:var(--tx2);line-height:1.65;margin-bottom:16px;white-space:pre-wrap">'+_escFew(body)+'</div>' : '')+
        '<button class="btn" id="_ac-yes" style="margin-bottom:8px;'+(danger
          ? 'background:var(--re-bg);color:var(--re)'
          : 'background:var(--go);border:none;color:var(--on-tint)')+'">'+_escFew(opts.confirmLabel || 'Yes, do it')+'</button>'+
        (opts.cancelLabel === null ? '' :
          '<button class="btn outline" id="_ac-no">'+_escFew(opts.cancelLabel || 'Cancel')+'</button>')+
      '</div>';
    m.setAttribute('aria-labelledby', '_ac-title');
    if(body) m.setAttribute('aria-describedby', '_ac-body');
    document.body.appendChild(m);
    const yes = m.querySelector('#_ac-yes'), no = m.querySelector('#_ac-no');
    // A destructive yes must not feel like an ordinary tap. `danger` is already computed above and
    // decides the button's colour; the hand should get the same signal the eye does. One line here
    // covers every confirm in the app — removing a vice, deleting a journal entry, a prayer, a
    // sacrament — rather than each caller remembering.
    yes.onclick = function(){ try{ if(typeof haptic==='function') haptic(danger ? 'warning' : 'tap'); }catch(_){ } finish(true); };
    if(no) no.onclick = function(){ finish(false); };
    // A notice (no cancel button) must still be dismissible by the backdrop — but it resolves true,
    // because there was never a choice to decline.
    m.addEventListener('click', function(e){ if(e.target === m) finish(!no); });
    // Escape cancels, and Tab cycles inside — otherwise the person is operating the page underneath.
    function onKey(e){
      if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); finish(false); return; }
      if(e.key !== 'Tab') return;
      e.preventDefault();
      if(no) (document.activeElement === yes ? no : yes).focus(); else yes.focus();
    }
    document.addEventListener('keydown', onKey, true);
    // Cancel takes focus, not the destructive button — the safe default should be one keystroke away.
    setTimeout(function(){ try{ (no || yes).focus({ preventScroll:true }); }catch(_){ } }, 40);
  });
}
// The same for a typed answer. Ten prompt() calls asked for a meal name, a weight, a city — and, at
// the two most consequential moments in the app, for the word DELETE. All of them rendered a system
// dialog with a bare OS text field, in the middle of a screen that had otherwise been carefully made.
// Returns Promise<string|null>: null means cancelled, exactly like prompt().
function askText(title, body, opts){
  opts = opts || {};
  return new Promise(function(resolve){
    let done = false;
    const prev = document.activeElement;
    const finish = function(v){
      if(done) return; done = true;
      try{ document.removeEventListener('keydown', onKey, true); }catch(_){ }
      try{ m.remove(); }catch(_){ }
      try{ if(prev && prev.focus) prev.focus({ preventScroll:true }); }catch(_){ }
      resolve(v);
    };
    const m = document.createElement('div');
    m.className = 'modal-bg open modal-locked';
    m.style.alignItems = 'center';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    const numeric = opts.type === 'number';
    m.innerHTML =
      '<div class="modal" style="text-align:left;max-width:340px">'+
        '<label for="_at-in" id="_at-title" style="display:block;font-family:var(--font-display);font-weight:700;font-size:var(--t-xl);color:var(--tx);line-height:1.3;margin-bottom:'+(body?'6px':'14px')+'">'+_escFew(title)+'</label>'+
        (body ? '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6;margin-bottom:14px;white-space:pre-wrap">'+_escFew(body)+'</div>' : '')+
        '<input id="_at-in" type="'+(numeric?'text':'text')+'"'+(numeric?' inputmode="decimal"':'')+
          ' value="'+String(opts.value == null ? '' : opts.value).replace(/"/g,'&quot;')+'"'+
          ' placeholder="'+String(opts.placeholder || '').replace(/"/g,'&quot;')+'"'+
          ' style="width:100%;font-size:var(--t-base);padding:12px;margin-bottom:14px">'+
        '<button class="btn primary" id="_at-ok" style="margin-bottom:8px">'+_escFew(opts.confirmLabel || 'Save')+'</button>'+
        '<button class="btn outline" id="_at-no">'+_escFew(opts.cancelLabel || 'Cancel')+'</button>'+
      '</div>';
    m.setAttribute('aria-labelledby', '_at-title');
    document.body.appendChild(m);
    const input = m.querySelector('#_at-in'), ok = m.querySelector('#_at-ok'), no = m.querySelector('#_at-no');
    ok.onclick = function(){ finish(input.value); };
    no.onclick = function(){ finish(null); };
    m.addEventListener('click', function(e){ if(e.target === m) finish(null); });
    function onKey(e){
      if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); finish(null); return; }
      if(e.key === 'Enter' && document.activeElement === input){ e.preventDefault(); finish(input.value); return; }
      if(e.key !== 'Tab') return;
      e.preventDefault();
      const order = [input, ok, no];
      const i = order.indexOf(document.activeElement);
      order[(i + (e.shiftKey ? order.length - 1 : 1)) % order.length].focus();
    }
    document.addEventListener('keydown', onKey, true);
    setTimeout(function(){ try{ input.focus({ preventScroll:true }); input.select(); }catch(_){ } }, 60);
  });
}

// And for something that must simply be READ. Six alert() calls carried the app's most serious
// messages — "the snapshot is missing, NOT clearing anything", "this device has been wiped but the
// server refused to delete" — as bare system dialogs. Those are the moments a person most needs to
// believe the app knows what it is doing.
function tellUser(title, body, opts){
  opts = opts || {};
  return askConfirm(title, body, {
    confirmLabel: opts.confirmLabel || 'Got it',
    cancelLabel: null,
    danger: opts.danger === true,
  }).then(function(){ return true; });
}

// ── UNIVERSAL SHEET DISMISS ──────────────────────────────────────────────────────────────────────
// Every bottom-sheet is dismissible three ways: tap the backdrop, tap the grab-handle, or press Esc.
// Without this, sheets built as .modal-bg (e.g. the Feeling Door's "which one's pulling?") had NO
// visible way out on a pointer device — a real trap. This is the iOS-native behaviour a thumb expects.
// Sheets that must NOT be dismissed this way can add class "modal-locked" (none currently need to).
(function(){
  document.addEventListener('click', function(e){
    const t = e.target; if(!t || !t.classList) return;
    // a direct backdrop tap (outside the sheet) OR a tap on the grab-handle
    const bg = t.classList.contains('modal-bg') ? t
             : (t.classList.contains('modal-handle') ? t.closest('.modal-bg') : null);
    if(bg && !bg.classList.contains('modal-locked')){
      if(typeof closeModal==='function') closeModal(bg); else bg.remove();
    }
  }, false);
  document.addEventListener('keydown', function(e){
    if(e.key!=='Escape' && e.key!=='Esc') return;
    // close the topmost open sheet first…
    // ONLY SHEETS THAT ARE ACTUALLY OPEN. This matched every .modal-bg in the document, and three of
    // them — #payday-modal, #journal-modal, #serving-modal — are STATIC markup that is always
    // present and merely hidden. So sheets.length was never 0, this branch always ran, and the two
    // lines below it were unreachable: pressing Escape could never close the Feeling Door or the
    // companion, the two things a person is most likely to want out of quickly. It also meant Escape
    // "closed" a modal that was already closed, so nothing happened and the key felt broken.
    const sheets = document.querySelectorAll('.modal-bg.open:not(.modal-locked)');
    if(sheets.length){ const top = sheets[sheets.length-1]; if(typeof closeModal==='function') closeModal(top); else top.remove(); return; }
    // …otherwise the Feeling Door, then the companion sheet.
    const fd = document.getElementById('feel-door');
    if(fd && fd.classList.contains('open')){ if(typeof closeFeelingDoor==='function') closeFeelingDoor(); return; }
    const co = document.getElementById('companion-overlay');
    if(co && co.classList.contains('open') && typeof dismissCompanion==='function') dismissCompanion();
  }, false);
})();


// ── SHEETS ARE DIALOGS ───────────────────────────────────
// 174 bottom-sheets in this app, and until now 3 of them carried a dialog role. To a screen reader
// the other 171 were an anonymous pile of divs that appeared out of nowhere: no announcement, no
// name, and Tab walked straight out of the sheet into the page behind it — which is still sitting
// there, fully interactive, underneath. A person navigating by keyboard could put focus on a button
// they cannot see and press it.
//
// This is one observer rather than 174 edits, so every sheet added from here on is covered for free.
// It deliberately does NOT focus the first input: on iOS that yanks the keyboard up, and most of
// these sheets are a set of choices, not a form. It focuses the sheet itself, which announces the
// dialog and its name, and leaves the keyboard down. Sheets that DO want the caret — askText, the
// companion — already focus their own field, and the check below yields to them.
(function(){
  function label(el){
    const h = el.querySelector('.modal-title, h1, h2, h3, h4, .sheet-title');
    const t = (h && h.textContent || '').trim().replace(/\s+/g,' ').slice(0,120);
    if(t) return t;
    // FALL BACK TO WHAT THE SHEET ACTUALLY SAYS FIRST. Only a minority of these sheets use an
    // h-tag or .modal-title, so 40 of the app's 70 announced to a screen reader as the literal
    // word "Dialog" — while their own opening line read "Log a period start", "Recommend a split
    // for me", "Land the day." Every one of them had a name; nothing was looking for it.
    // Requires a letter, so a sheet that opens on a bare emoji ("\u{1F9F9}", "\u{1F494}") keeps
    // looking rather than announcing as a picture nobody can hear.
    try{
      const inner = el.querySelector('.modal') || el;
      const kids = inner.children ? [].slice.call(inner.children) : [];
      // SKIP THE CONTROLS. Taking the first child with letters named five sheets after a BUTTON
      // inside them, so a screen reader announced the dialog as "Save recipe" — an action, read as a
      // title. A control is what the sheet offers, never what it is. Two passes: prose first, and a
      // control only if the sheet genuinely has nothing else to say.
      const isControl = (n) => {
        if(!n) return false;
        if(/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/.test(n.tagName)) return true;
        if(n.getAttribute && (n.getAttribute('role') === 'button' || n.hasAttribute('onclick'))) return true;
        // a wrapper whose entire content is controls is still a control row
        const kidsOf = n.children ? [].slice.call(n.children) : [];
        return kidsOf.length > 0 && kidsOf.every(c => /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(c.tagName));
      };
      const lineOf = (n) => (n.innerText || n.textContent || '').trim().split('\n')[0].trim().replace(/\s+/g,' ');
      for(let pass = 0; pass < 2; pass++){
        for(let i = 0; i < kids.length; i++){
          if(pass === 0 && isControl(kids[i])) continue;
          const line = lineOf(kids[i]);
          if(line.length > 1 && line.length < 90 && /[A-Za-z\u00C0-\u024F]/.test(line)) return line.slice(0,120);
        }
      }
    }catch(_){ }
    return 'Dialog';
  }
  // THE FOUR FULL-SCREEN OVERLAYS ARE DIALOGS TOO. SOS, the Release, the two-minute timer and the
  // rosary each cover the whole screen and are not .modal-bg, so this observer never saw them: no role,
  // no name, no focus move, and the page behind stayed in the screen reader's reach. A VoiceOver user
  // reaching for SOS landed on nothing. Breathing and the Feeling Door already dress themselves.
  // ONE list, read by dress, scan, the attribute branch AND the Tab trap — four copies of it is how
  // one of them would quietly be left behind.
  const OVERLAYS = '#sos-overlay,.totry-release-ov,.tm-overlay,#rosary-overlay';
  function isOverlay(el){ try{ return !!(el && el.nodeType === 1 && el.matches(OVERLAYS)); }catch(_){ return false; } }
  // SOS is static and toggles .open; the other three exist only while they are showing.
  function overlayOpen(el){ return el.id === 'sos-overlay' ? el.classList.contains('open') : true; }
  function dress(el){
    // Before the role check, so an overlay that declares its own role still gets something to focus.
    if(isOverlay(el) && !el.hasAttribute('tabindex')) el.setAttribute('tabindex','-1');
    if(!el || el.getAttribute('role')) return;
    // alertdialog is for the ones that interrupt to ask something — a screen reader treats it more
    // urgently. askConfirm's sheets are exactly that; everything else is a plain dialog.
    el.setAttribute('role', el.classList.contains('modal-ask') ? 'alertdialog' : 'dialog');
    el.setAttribute('aria-modal', 'true');
    if(!el.getAttribute('aria-label')) el.setAttribute('aria-label', label(el));
    const inner = el.querySelector('.modal');
    if(inner && !inner.hasAttribute('tabindex')) inner.setAttribute('tabindex','-1');
  }
  function enter(el){
    if(el.__a11yIn) return; el.__a11yIn = 1;
    el.__a11yPrev = document.activeElement;
    // one tick, so a sheet that focuses its own field wins over us
    setTimeout(function(){
      if(!el.isConnected) return;
      if(el.contains(document.activeElement)) return;
      // An overlay IS the surface; there is no inner .modal to hand focus to.
      const inner = isOverlay(el) ? el : (el.querySelector('.modal') || el);
      try{ inner.focus({ preventScroll:true }); }catch(_){ }
    }, 0);
  }
  function leave(el){
    const p = el.__a11yPrev; el.__a11yIn = 0; el.__a11yPrev = null;
    if(p && p.isConnected && typeof p.focus === 'function'){ try{ p.focus({ preventScroll:true }); }catch(_){ } }
  }
  function scan(root){
    if(!root || root.nodeType !== 1) return;
    if(root.classList && root.classList.contains('modal-bg')){ dress(root); if(root.classList.contains('open')) enter(root); }
    if(isOverlay(root)){ dress(root); if(overlayOpen(root)) enter(root); }
    // :not([id]) is load-bearing, for the same reason it is at every other sweep in this file: a bare
    // .modal-bg selector also matches the three STATIC sheets the shell owns. Nothing here removes a
    // node, but the ban is on the pattern rather than the site — four fixes and a miss is how that
    // rule was earned — so the static three are dressed by name at start() instead.
    const q = root.querySelectorAll ? root.querySelectorAll('.modal-bg:not([id])') : [];
    for(let i=0;i<q.length;i++){ dress(q[i]); if(q[i].classList.contains('open')) enter(q[i]); }
  }
  const obs = new MutationObserver(function(muts){
    for(let i=0;i<muts.length;i++){
      const m = muts[i];
      if(m.type === 'attributes'){
        const t = m.target;
        const sheet = !!(t.classList && t.classList.contains('modal-bg'));
        if(sheet || isOverlay(t)){
          dress(t);
          const isOpen = sheet ? t.classList.contains('open') : overlayOpen(t);
          if(isOpen) enter(t); else if(t.__a11yIn) leave(t);
        }
        continue;
      }
      for(let j=0;j<m.addedNodes.length;j++) scan(m.addedNodes[j]);
      for(let j=0;j<m.removedNodes.length;j++){
        const n = m.removedNodes[j];
        if(n.nodeType === 1 && n.__a11yIn) leave(n);
      }
    }
  });
  const STATIC_SHEETS = ['payday-modal','journal-modal','serving-modal'];
  function start(){
    scan(document.body);
    STATIC_SHEETS.forEach(function(id){ const el = document.getElementById(id); if(el) dress(el); });
    obs.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class'] });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // Tab must not walk out of the sheet into the page behind it.
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Tab') return;
    // askConfirm and askText cycle their own three controls, from a CAPTURE-phase listener that
    // preventDefaults. This one bubbles, so it runs after they have already moved the caret — and
    // would move it a second time, landing the person somewhere neither handler intended. If someone
    // else has handled the key, it is not ours.
    if(e.defaultPrevented) return;
    // A closed SOS is still in the document, so the overlay list is filtered by overlayOpen().
    const open = Array.prototype.filter.call(document.querySelectorAll('.modal-bg.open,' + OVERLAYS), function(el){
      return el.classList.contains('modal-bg') || overlayOpen(el);
    });
    if(!open.length) return;
    const sheet = open[open.length-1];
    if(!sheet.contains(document.activeElement)){ return; }
    const items = Array.prototype.filter.call(sheet.querySelectorAll(FOCUSABLE), function(el){
      return el.offsetWidth || el.offsetHeight || el.getClientRects().length;
    });
    if(!items.length) return;
    const first = items[0], last = items[items.length-1];
    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  }, false);
})();

// ── IN-APP FEEDBACK ───────────────────────────────────────────
// The QA channel. Users report bugs/ideas; saved to Supabase (feedback table) so Alfred
// sees everything, with an email fallback so nothing is ever lost if the network is down.
// Opens the support page that has existed, deployed and UNLINKED since July — its only inbound link
// in the whole project was privacy.html's footer, while the App Store Support URL pointed at the PWA
// root, which boots to the email-code sign-in screen. Somebody who tapped Support because they could
// not get in landed on the thing they could not get into.
// RELATIVE, so it resolves at the GitHub Pages SUBPATH (/ToTry/) and inside the Capacitor shell
// alike; a root-absolute "/support.html" 404s live and works in every local test, which is the one
// defect class no check here can see. `_blank` + noopener hands off to the system browser in the
// native shell rather than replacing the app's own webview, which has no way back.
function openSupportPage(){
  // `window.open` RETURNS NULL when it is refused; it does not throw. So the catch below never fired
  // and the fallback was unreachable — and under capacitor:// a relative _blank target is exactly the
  // case that gets refused, which made Settings -> Help & FAQ do nothing at all in the App Store
  // build. 35-strava.js:135 already had the correct shape; this was the one site that did not.
  let w = null;
  try{ w = window.open('support.html', '_blank', 'noopener'); }catch(_){ }
  if(!w){ try{ location.href = 'support.html'; }catch(__){ } }
}
function openFeedback(){
  closeOpenSheets();
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:90vh"><div class="modal-handle"></div>' +
    '<h3>Help improve ToTry</h3>' +
    '<p class="modal-sub">Honest and specific helps most. What happened, what you expected, what you\'d want instead.</p>' +
    // The type is a pick-one, so it is the segmented control. The label above it was 11px caps with no
    // tracking; the checkbox under the field was a 15px line in the third grey with a browser tick box.
    '<div class="lbl">Type</div>' +
    '<div class="fb-types">' +
      '<button class="meal-chip selected" id="fb-type-bug" onclick="setFeedbackType(\'bug\')">'+svgIcon("tool")+' Bug</button>' +
      '<button class="meal-chip" id="fb-type-idea" onclick="setFeedbackType(\'idea\')">'+svgIcon("bulb")+' Idea</button>' +
      '<button class="meal-chip" id="fb-type-other" onclick="setFeedbackType(\'other\')">'+svgIcon("message")+' Other</button>' +
    '</div>' +
    '<textarea id="fb-text" class="fb-text" placeholder="Tell me what\'s on your mind..."></textarea>' +
    '<div class="ios-list sheet-list"><label class="ios-row"><span class="ios-row-body"><span class="ios-row-title" style="display:block">Include basic app info</span><span class="ios-row-sub" style="display:block">Helps me debug</span></span>' +
      '<input type="checkbox" class="ios-switch" id="fb-include-state" aria-label="Include basic app info" checked></label></div>' +
    '<button class="btn primary" onclick="submitFeedback()">Send</button>' +
    '<button class="btn sheet-alt" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('fb-text')?.focus(), 80);
}
// ── REPORTING SHARED CONTENT (App Store Guideline 1.2) ───────────────────────────────────────
// This app surfaces other people's words in exactly one place: `pullSharedLibrary` merges
// community exercise and food NAMES into the search lists. That is already pre-moderated —
// nothing reaches another person unless `approved` is true AND `flagged` is false — which covers
// 1.2's "filter objectionable material" limb. What was missing is the other limb: a way for the
// person who SEES something wrong to say so. A pre-approval queue is only as good as the day it
// was reviewed, and the one thing a reviewer cannot do is notice a name that becomes offensive in
// context months later.
//
// It rides the `feedback` table rather than adding one, because that queue is already read and
// adding a table means a migration nobody would run before launch. `type: 'content_report'` is
// what separates it in the queue.
function openReportContent(){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:6px">Report something you saw</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);line-height:1.5;margin-bottom:14px">' +
      'Food and exercise names in search can come from other people. If one of them is offensive, ' +
      'wrong, or shouldn\u2019t be there, tell me which one and I\u2019ll take it down.</p>' +
    '<div class="lbl">What was it called?</div>' +
    '<input type="text" id="rc-name" class="inp" placeholder="The name exactly as it appeared" ' +
      'autocapitalize="none" autocomplete="off">' +
    '<div class="lbl" style="margin-top:12px">What\u2019s wrong with it?</div>' +
    '<textarea id="rc-why" class="fb-text" placeholder="A line is enough."></textarea>' +
    '<button class="btn primary" onclick="submitContentReport()">Send the report</button>' +
    '<button class="btn sheet-alt" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(() => document.getElementById('rc-name')?.focus(), 80);
}

async function submitContentReport(){
  const nameEl = document.getElementById('rc-name');
  const whyEl  = document.getElementById('rc-why');
  const name = (nameEl?.value || '').trim();
  const why  = (whyEl?.value || '').trim();
  // A DOOR, BY THIS PROJECT'S OWN CRITERION. "What's wrong with it?" invites a SENTENCE, not a
  // label, and the text is inserted into a Supabase table nobody is sitting in front of — the
  // sealed-letter shape. So it is gated like every other door, and the fields are judged
  // SEPARATELY: joining them destroys the clause end every bounded pattern in the detector needs,
  // which is how "i cant go on" plus an ordinary second field returned null at five gates.
  const _rcC = (typeof crisisInAny === 'function') ? crisisInAny([name, why])
             : ((typeof journalCrisisOf === 'function') ? journalCrisisOf(why) : null);
  if(_rcC){
    // `saved: false` IS LOAD-BEARING. journalMeetCrisis defaults to toasting
    // "Saved · I read what you wrote", and this branch RETURNS before the insert — nothing is
    // stored and nothing is sent. Telling somebody their disclosure was kept when it was not is
    // the defect this repo already fixed at the search door, and I rebuilt it here the same day
    // I wrote the test asserting the branch does not store.
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_rcC, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  if(!name && !why){ showToast('Empty', 'Tell me which one, or what was wrong.'); return; }
  const entry = {
    type: 'content_report',
    message: 'REPORTED: ' + (name || '(name not given)') + '\n\n' + (why || '(no reason given)'),
    email: (typeof currentUser !== 'undefined' && currentUser?.email) || null,
    app_info: { version: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : null) },
    ts: new Date().toISOString(),
  };
  let sent = false, refused = false;
  if(typeof sb !== 'undefined' && sb){
    try{
      const { error } = await Promise.race([
        sb.from('feedback').insert([{ type: entry.type, message: entry.message,
                                      email: entry.email, app_info: entry.app_info,
                                      created_at: entry.ts }]),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000)),
      ]);
      if(!error) sent = true;
      else refused = true;   // the server ANSWERED and said no — not the same as being offline
    }catch(_){ /* no answer at all: offline, or the 8s race expired */ }
  }
  try{ closeModal(document.querySelector('.modal-bg.open')); }catch(_){ }
  // SAY WHICH ACTUALLY HAPPENED. Telling somebody a report was filed when it never left the phone
  // is the "Saved · I read what you wrote" defect this repo already fixed on a surface that stores
  // nothing — so the offline branch names the address instead of claiming a send.
  // THREE OUTCOMES, NOT TWO. The first version collapsed "the server refused it" into "No
  // connection", which tells somebody to check their signal when their signal was fine — and they
  // would retry on the same path and fail again. Say which one it was.
  if(sent) showToast('Reported', 'Thank you \u2014 I\u2019ll look at it and take it down if it should go.');
  else if(refused) showToast('Didn\u2019t go through', 'Something went wrong my end. Email totrybyaj@gmail.com and I\u2019ll take it down.');
  else showToast('Not sent', 'No connection. Email totrybyaj@gmail.com and I\u2019ll take it down.');
}

let _feedbackType = 'bug';
function setFeedbackType(t){
  _feedbackType = t;
  ['bug','idea','other'].forEach(x => {
    const btn = document.getElementById('fb-type-' + x);
    if(btn) btn.classList.toggle('selected', x === t);
  });
}
// Retry any feedback that never reached the server (e.g. cloud was down when submitted).
// Runs quietly on app open so nothing a user took the time to write is ever lost.
async function flushFeedbackOutbox(){
  try{
    if(!sb || !navigator.onLine) return;
    let outbox = ls('totry_feedback_outbox') || [];
    if(!outbox.length) return;
    const remaining = [];
    for(const entry of outbox){
      if(entry.__sent){ continue; } // already confirmed — submitFeedback marks it on a successful insert
      // GATING THE WRITE DOES NOT REACH WHAT WAS ALREADY WRITTEN (12 Oct 2026). `submitFeedback` and
      // the progress check-in are gated now, but this outbox PERSISTS, and a boot timer flushes it
      // four seconds after launch — so any disclosure written by a version that predates those
      // gates would still be inserted into Supabase on the next open, where nothing answers it.
      // The same shape as the stored meal prefs, fixed the same way: at the READER.
      // It is DROPPED, not deferred: nobody is on screen four seconds into a boot, so raising a
      // card here would be a days-old sentence arriving as an emergency with no context — and
      // sending it achieves nothing for the person while putting their most private line on a
      // server. If they are still carrying it, every live surface in the app will meet them.
      try{
        if(typeof crisisInAny === 'function' && crisisInAny([entry && entry.message])) continue;
      }catch(_){ }
      try{
        const { error } = await Promise.race([
          sb.from('feedback').insert([{ type:entry.type, message:entry.message, email:entry.email, app_info:entry.app_info, created_at:entry.ts }]),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
        ]);
        if(error){ remaining.push(entry); } // keep for next try
      }catch(_){ remaining.push(entry); }
    }
    ls('totry_feedback_outbox', remaining.slice(0,50));
  }catch(_){ }
}

async function submitFeedback(){
  const text = (document.getElementById('fb-text')?.value || '').trim();
  if(!text){ showToast('Empty', 'Write something first.'); return; }
  // GATED, 12 Oct 2026. Found by censusing every free-text field in the app rather than every
  // field of one SHAPE — the mistake both earlier censuses made. This box's own copy is
  // "Tell me what's improving and what's missing — I READ EVERY NOTE", which is an invitation to
  // say something true, and the text is INSERTED INTO A SUPABASE TABLE. So a disclosure here was
  // stored on a server and answered by nothing, reaching a person only whenever a developer next
  // reads a queue — the sealed-letter shape this repo already fixed once, where the harm is that
  // nobody is on screen. Meet them now instead; the message is not sent, exactly as every other
  // door declines to persist what it just gated.
  const _fbC = (typeof journalCrisisOf==='function') ? journalCrisisOf(text) : null;
  if(_fbC){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_fbC, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  const includeState = document.getElementById('fb-include-state')?.checked;
  
  // Basic, non-sensitive app info to help debugging (only if user opted in)
  let appInfo = {};
  if(includeState){
    appInfo = {
      day: getDayCount(),
      version: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v36'),
      ua: navigator.userAgent,
      screen: window.innerWidth + 'x' + window.innerHeight,
      lastAIProvider: window.__lastAIProvider || null,
      lastAIError: window.__lastAIError ? JSON.stringify(window.__lastAIError).slice(0,200) : null
    };
  }
  
  const entry = {
    type: _feedbackType,
    message: text,
    email: currentUser?.email || 'anonymous',
    app_info: appInfo,
    ts: new Date().toISOString()
  };
  
  // Save locally first (never lose it), then try cloud
  const localFb = ls('totry_feedback_outbox') || [];
  localFb.unshift(entry);
  ls('totry_feedback_outbox', localFb.slice(0, 50));
  
  let sent = false;
  if(sb){
    try{
      const { error } = await Promise.race([
        sb.from('feedback').insert([{
          type: entry.type,
          message: entry.message,
          email: entry.email,
          app_info: entry.app_info,
          created_at: entry.ts
        }]),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
      ]);
      if(!error){
        sent = true;
        try{
          const _ob = ls('totry_feedback_outbox') || [];
          const _i = _ob.findIndex(x => x && x.ts === entry.ts);
          if(_i > -1){ _ob[_i].__sent = true; ls('totry_feedback_outbox', _ob); }
        }catch(_){ }
      }
    }catch(e){ /* fall through to email */ }
  }
  
  closeOpenSheets();
  
  if(sent){
    showToast('Thank you', 'Your feedback came through. It genuinely helps.');
    haptic('success');
  } else {
    // Cloud failed — offer email fallback so it's never lost
    const subject = encodeURIComponent('ToTry feedback: ' + _feedbackType);
    const bodyText = encodeURIComponent(text + '\n\n---\n' + (includeState ? JSON.stringify(appInfo, null, 2) : 'No app info included'));
    const mailto = 'mailto:totrybyaj@gmail.com?subject=' + subject + '&body=' + bodyText;
    const m = document.createElement('div');
    m.className = 'modal-bg open';
    m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
      '<h3 style="margin-bottom:6px">Send via email instead?</h3>' +
      '<p style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6;margin-bottom:14px">Couldn\'t reach the server right now, but your feedback is saved. Tap below to send it by email so it reaches me directly.</p>' +
      '<a href="' + mailto + '" class="btn primary" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" onclick="closeModal(this)">Open email</a>' +
      '<button class="btn" onclick="closeModal(this)" style="background:transparent;background:var(--fill2)">Not now</button>' +
    '</div>';
    document.body.appendChild(m);
  }
}

