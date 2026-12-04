// ── INIT APP ──────────────────────────────────────────────────

// ── WEB PUSH REMINDERS (the daily rhythm, even when the app is closed) ──
// iOS 16.4+ supports real Web Push for PWAs installed to the Home Screen. Consent-based:
// nothing is requested until the user taps Enable. Times are theirs to choose.
const PUSH_VAPID_PUBLIC = 'BJOHDoZ7ARQCjaOn0dKRZtZT6rZOwmCiF75YnnVHBT1v4DsAy0I26ixYAdeNpwaBK1oSVPIF1KfVVi-lhOzsA1I';
function _b64uToU8(b){const p='='.repeat((4-b.length%4)%4);const r=atob((b+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0));}
// Second copy of the same predicate, kept so existing call sites keep working — delegates now, so the
// two can never drift apart again (they already had: only one of them was ever going to get fixed).
function _isStandalone(){ return (typeof isStandalone==='function') ? isStandalone()
  : (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true); }
// THE ZONE, NOT AN OFFSET. `new Date().getTimezoneOffset()` is a snapshot of one instant; the server
// then reconstructed local time from it arithmetically, so when Melbourne moved AEST(-600) ->
// AEDT(-660) on 4 Oct 2026 every reminder for an affected subscriber began arriving an hour late —
// measured in the live table 18 days on: a 06:30 wake-up at 07:30, a 23:00 wind-down at 00:00. The
// person who reported it said the times "have to be changed manually", and that was exactly right:
// re-saving a time is the only thing that rewrote the offset.
// An IANA name carries the RULE rather than one evaluation of it, so send-push can apply that zone's
// own DST for someone who never opens the app again — which matters because the people with wrong
// reminders are largely the people who stopped opening it.
// Returns null rather than guessing if Intl cannot answer; the server keeps tz_offset_minutes as the
// fallback, so nothing breaks for a row written by an older client.
function _deviceZone(){
  try{
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return (typeof z === 'string' && z.indexOf('/') > 0) ? z : null;
  }catch(_){ return null; }
}
function _pushPrefs(){return ls('totry_push_prefs')||{enabled:false,morning:'07:30',evening:'21:00'};}

// WS-J: generate the user's personalized notification message sets and store them on their
// push_subscriptions row. ANTI-NAGGING by design: supportive/devotional lines only, tied to the
// reminder times they already chose (no new pressure), refreshed at most weekly. The edge function
// picks one at the scheduled time, falling back to fixed lines if these are absent.
// These lines land on a locked phone and a model wrote them from the person's own identity sentence, so any line that
// names a fight, a debt, someone owed or a sum is dropped; the fixed lines stand in for it.
function _publicSafe(line){
  const s = String(line || '').toLowerCase();
  if(/[$\u00a3\u20ac\u00a5\u20b9]|\d{2,}/.test(s)) return false;
  if(/\b(addict\w*|relaps\w*|sober\w*|sobriety|clean|crav\w*|urges?|quit\w*|withdraw\w*|temptation|debts?|owe[sd]?|owing|loans?|bills?|bank\w*|money)\b/.test(s)) return false;
  if(typeof classifyVice === 'function' && classifyVice(s) !== 'general') return false;
  const named = (ls('totry_v') || []).map(v => v && v.n).concat(((ls('totry_f') || {}).d || []).map(d => d && d.n));
  return !named.some(n => { n = String(n || '').trim().toLowerCase(); return n.length > 2 && s.includes(n); });
}
async function refreshAIPushMessages(opts){
  // The iPhone app's reminders are its own fixed lines: what this writes is only ever read by web push.
  if(typeof Notify !== 'undefined' && Notify.isNative && Notify.isNative()) return;
  opts = opts || {};
  try{
    if(!sb || !currentUser) return;
    const prefs = (typeof _pushPrefs==='function') ? _pushPrefs() : (ls('totry_push_prefs')||{});
    if(!prefs.enabled && !opts.force) return;
    // At most weekly, unless forced (e.g. just enabled).
    // A new key, so lines an older version stored are taken down on the first open rather than up to a week later.
    const last = ls('totry_ai_push_private_at') || 0;
    if(!last){
      const c = await sb.from('push_subscriptions').update({ ai_morning_messages: [], ai_evening_messages: [] }).eq('user_id', currentUser.id);
      if(!c || !c.error) ls('totry_ai_push_private_at', 1);
    }
    if(!opts.force && (Date.now() - last) < 7*86400000) return;
    const name = (ls('totry_name')||'').trim();
    // Through the accessor, never the raw store: this runs with no tap, and what the model writes
    // back becomes a notification body that arrives when nobody is looking at the screen.
    const identity = (typeof identityForPrompt==='function') ? identityForPrompt() : '';
    const sys = 'You write short, warm push-notification lines for a whole-life self-improvement app. Each line is ONE sentence, encouraging and grounding — never guilt-inducing, never nagging, never pressuring. Think a wise friend in their corner. '+((typeof faithVoiceNote==='function')?faithVoiceNote():'')+'Return ONLY JSON.';
    const prompt = 'Write notification lines for '+(name||'someone')+' on their journey of '+((typeof faithTradition==='function'&&faithTradition()==='secular')?'self-improvement':'faith and self-improvement')+''+(identity?(' (becoming: "'+identity+'")'):'')+'.\n\nReturn ONLY this JSON, no markdown:\n{"morning":["6 short morning lines — hopeful, inviting them gently into the day"],"evening":["6 short evening lines — calm, inviting honest reflection and rest"]}\nEach line under 90 characters. No guilt, no stre***-pressure, no "don\u2019t break your streak". They are read on a locked phone that anyone may see, so never name or hint at an addiction, a habit, health, money or debt. Warm and human.';
    const raw = await api(sys, [], prompt, 700, { quiet:true });
    const m = raw.match(/\{[\s\S]*\}/);
    if(!m) return;
    const sets = JSON.parse(m[0]);
    const morning = Array.isArray(sets.morning) ? sets.morning.filter(x=>typeof x==='string'&&x.trim()&&_publicSafe(x)).slice(0,8) : [];
    const evening = Array.isArray(sets.evening) ? sets.evening.filter(x=>typeof x==='string'&&x.trim()&&_publicSafe(x)).slice(0,8) : [];
    if(!morning.length && !evening.length) return;
    await sb.from('push_subscriptions').update({ ai_morning_messages: morning, ai_evening_messages: evening }).eq('user_id', currentUser.id);
    ls('totry_ai_push_private_at', Date.now());
  }catch(e){ /* non-fatal — fixed fallback lines still send */ }
}

// NATIVE reminders — the real "reach out first". Schedules the two daily nudges as on-device local
// notifications (Capacitor's repeating on:{hour,minute}), which fire even when the app is CLOSED,
// with no server and no account. The web-push path below can't run in the native WebView (no
// PushManager), so before this the reminders button was dead in the wrapped app.
function _scheduleNativeReminders(prefs){
  try{
    if(typeof Notify==='undefined' || !Notify.scheduleDaily) return;
    const p = prefs || _pushPrefs();
    const parse = (t, dh, dm) => { const a=String(t||'').split(':'); const h=parseInt(a[0],10), m=parseInt(a[1],10); return [isNaN(h)?dh:h, isNaN(m)?dm:m]; };
    const [mh,mm] = parse(p.morning, 7, 30);
    const [eh,em] = parse(p.evening, 21, 0);
    Notify.scheduleDaily('reminder_morning','ToTry','A quiet minute to set your intention for today.', mh, mm, { route:'morning' });
    Notify.scheduleDaily('reminder_evening','ToTry','Close the day with grace — a moment to look back honestly.', eh, em, { route:'evening' });
  }catch(_){}
}
// Re-arm native reminders on every launch (the OS can clear pending ones; times/patterns shift).
function reinitNativeReminders(){
  try{
    if(!(typeof Notify!=='undefined' && Notify.isNative && Notify.isNative())) return;
    const prefs = _pushPrefs();
    if(prefs && prefs.enabled){ _scheduleNativeReminders(prefs); if(typeof scheduleReachOut==='function') scheduleReachOut();
      if(typeof scheduleAwayNudges==='function') scheduleAwayNudges(); }
    if(prefs && prefs.enabled && typeof scheduleBillReminders==='function') scheduleBillReminders();
  }catch(_){}
}

async function enablePushReminders(){
  // NATIVE: real local notifications — no account, no server, fires app-closed.
  if(typeof Notify!=='undefined' && Notify.isNative && Notify.isNative()){
    try{
      const granted = await Notify.requestPermission();
      if(!granted){
        // "You can enable reminders anytime in Settings" was neither true nor useful: iOS asks ONCE,
        // so after a Don't Allow this permission can never be granted from inside the app again —
        // requestPermission() returns false for ever — and the Settings it names is the screen the
        // person is already standing on. So the whole reach-out feature became permanently
        // unreachable and the app blamed a screen that could not fix it. Say what is actually true,
        // and offer the one door that works.
        const _can = (typeof canOpenAppSettings==='function') && canOpenAppSettings();
        showToast('Notifications are switched off',
          'iOS only asks once, so this has to be turned back on in your phone\u2019s Settings \u2014 To Try \u2192 Notifications.' +
          (_can ? ' Tap here to go there.' : ''),
          _can ? function(){ openAppSettings(); } : undefined);
        renderPushSettings(); return;
      }
      const prefs = _pushPrefs(); prefs.enabled = true; ls('totry_push_prefs', prefs);
      _scheduleNativeReminders(prefs);
      if(typeof scheduleReachOut==='function') scheduleReachOut();
      if(typeof scheduleAwayNudges==='function') scheduleAwayNudges();
      if(typeof scheduleBillReminders==='function') scheduleBillReminders();
      if(typeof haptic==='function') haptic('success');
      if(typeof logEvent==='function') logEvent('reminders_on');
      showToast('Reminders on ✓','Morning '+prefs.morning+' · Evening '+prefs.evening+' — even when the app is closed.');
    }catch(e){ console.error('native reminders failed', e); showToast('Could not enable','Try again in a moment.'); }
    renderPushSettings();
    return;
  }
  try{
    if(!sb || !currentUser){ showToast('Sign in first','Reminders need an account so they can reach this device.'); return; }
    if(!('Notification' in window) || !('PushManager' in window)){ showToast('Not supported here','This browser cannot receive push notifications.'); renderPushSettings(); return; }
    const perm = await Notification.requestPermission();
    if(perm !== 'granted'){
      // The web copy of the same dead end: a browser asks once too, and "in Settings" meant the app's
      // Settings screen, which cannot grant it. Name the place that can.
      showToast('Notifications are blocked',
        'Your browser is blocking notifications for To Try. Turn them back on in the site settings for this page — the padlock beside the address.');
      renderPushSettings(); return;
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if(!sub){ sub = await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:_b64uToU8(PUSH_VAPID_PUBLIC) }); }
    // 'enabled' is written AFTER the server row exists, not before. Writing it first meant a failed
    // insert — offline, RLS, a dropped connection — left Settings confidently showing reminders ON with
    // no subscription behind it. The person then waits for a nudge at their hard hour that the server
    // has no way to send, and the one screen that could tell them says everything is fine.
    const prefs = _pushPrefs();
    await sb.from('push_subscriptions').delete().eq('user_id', currentUser.id);
    const { error } = await sb.from('push_subscriptions').insert({
      user_id: currentUser.id,
      subscription: sub.toJSON(),
      tz: _deviceZone(),
      tz_offset_minutes: new Date().getTimezoneOffset(),   // kept as the server's fallback
      remind_morning: prefs.morning,
      remind_evening: prefs.evening,
      last_seen: new Date().toISOString()   // explicit, not leaning on the column default
    });
    if(error) throw error;
    prefs.enabled = true; ls('totry_push_prefs', prefs);   // only now is it true
    haptic('success');
    logEvent('reminders_on');
    // Generate the user's personalized (anti-nagging) message sets now that reminders are on.
    try{ refreshAIPushMessages({ force: true }); }catch(_){ }
    showToast('Reminders on \u2713','Morning ' + prefs.morning + ' \u00b7 Evening ' + prefs.evening + '. Change times below.');
  }catch(e){
    console.error('enablePush failed', e);
    // Leave it OFF on disk, so what Settings shows and what the server knows are the same thing.
    try{ const p2 = _pushPrefs(); p2.enabled = false; ls('totry_push_prefs', p2); }catch(_){}
    const _why = String((e && (e.message || e.error_description || e.error)) || '').slice(0, 140);
    showToast('Could not enable', _why
      ? (_why + ' \u2014 this one is on my end, not yours. Nothing about your reminders changed.')
      : 'Make sure the app is installed to your Home Screen, then try again.');
  }
  renderPushSettings();
}

async function disablePushReminders(){
  // NATIVE: cancel the on-device notifications (morning, evening, and every reach-out window).
  if(typeof Notify!=='undefined' && Notify.isNative && Notify.isNative()){
    const prefs=_pushPrefs(); prefs.enabled=false; ls('totry_push_prefs',prefs);
    try{
      if(Notify.cancel){
        Notify.cancel('reminder_morning'); Notify.cancel('reminder_evening');
        _cancelReachOuts();
        // Bills and debts are reminders too, and were the only ones this never took down.
        try{ if(typeof _cancelBillReminders==='function') _cancelBillReminders(); }catch(_){}
        // AND THE AWAY NUDGES, which v650 armed and nothing could take down. The self-heal is
        // structurally unreachable from here: `reinitNativeReminders()` only calls
        // scheduleAwayNudges() inside `if(prefs && prefs.enabled)`, and the line above has just
        // falsified that — so the one gate that would have cancelled them (`if(!on) return
        // _cancelAwayNudges(), 0;`) is never reached again. Worse, `renderPushSettings()` emits the
        // whole reach-out row only when reminders are enabled, so the two switches that could still
        // have reached that function disappear from the screen with the same tap. Measured: three
        // notifications at 17:00 on +4, +11 and +18 days, from a channel the person switched off,
        // with no in-app route to stop them. The fix belongs HERE and not in the gate, because the
        // gate is a three-way OR whose `totry_notif_enabled` leg is in SYNC_KEYS — a cloud-restored
        // truthy value would re-arm them with reminders off.
        try{ if(typeof _cancelAwayNudges==='function') _cancelAwayNudges(); }catch(_){}
      }
    }catch(_){}
    showToast('Reminders off','Your mornings are your own. Re-enable anytime.');
    renderPushSettings();
    return;
  }
  try{
    const prefs=_pushPrefs(); prefs.enabled=false; ls('totry_push_prefs',prefs);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if(sub) await sub.unsubscribe();
    if(sb && currentUser) await sb.from('push_subscriptions').delete().eq('user_id', currentUser.id);
    showToast('Reminders off','Your mornings are your own. Re-enable anytime.');
  }catch(e){ console.error(e); }
  renderPushSettings();
}

async function savePushTimes(){
  // NATIVE: just reschedule the on-device notifications at the new times.
  if(typeof Notify!=='undefined' && Notify.isNative && Notify.isNative()){
    const m = document.getElementById('push-time-morning')?.value || '07:30';
    const ev = document.getElementById('push-time-evening')?.value || '21:00';
    const prefs=_pushPrefs(); prefs.morning=m; prefs.evening=ev; ls('totry_push_prefs',prefs);
    if(prefs.enabled) _scheduleNativeReminders(prefs);
    if(typeof haptic==='function') haptic('tick');
    showToast('Times saved ✓','Morning '+m+' · Evening '+ev+'.');
    return;
  }
  const m = document.getElementById('push-time-morning')?.value || '07:30';
  const ev = document.getElementById('push-time-evening')?.value || '21:00';
  const prefs=_pushPrefs(); prefs.morning=m; prefs.evening=ev; ls('totry_push_prefs',prefs);
  if(sb && currentUser){
    await sb.from('push_subscriptions').update({ remind_morning:m, remind_evening:ev, tz:_deviceZone(), tz_offset_minutes:new Date().getTimezoneOffset() }).eq('user_id', currentUser.id);
  }
  haptic('tick'); showToast('Times saved \u2713','Morning ' + m + ' \u00b7 Evening ' + ev + '.');
}

// Keep the server copy fresh (subscriptions can rotate; timezone can change with travel)
async function syncPushSubscription(){
  try{
    const prefs=_pushPrefs();
    if(!prefs.enabled || !sb || !currentUser || !('PushManager' in window)) return;
    if(Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if(!sub) return;
    // AN UPDATE, NOT A DELETE + INSERT. This function exists to keep the row fresh as the timezone
    // moves, and the obvious way to make it reliable would have made it destructive: the row has
    // eleven columns and the re-insert wrote five, so every launch would have wiped
    // `ai_morning_messages` / `ai_evening_messages` — the personalised anti-nagging lines, built once
    // from the person's own name and tradition and rebuilt at most weekly — and reset
    // `last_morning_sent` / `last_evening_sent`, the per-day receipts that stop a second push. On the
    // DST changeover morning that would have sent the morning nudge twice, an hour apart, on the one
    // day the person is already confused about the timing.
    const { error } = await sb.from('push_subscriptions').update({
      subscription: sub.toJSON(),
      tz: _deviceZone(),
      tz_offset_minutes: new Date().getTimezoneOffset(),
      remind_morning: prefs.morning,
      remind_evening: prefs.evening,
      // CONSENT HAS TO CROSS THE BOUNDARY TOO. v650 gated the native away nudge on
      // `totry_reachout_off` under a comment saying "somebody who said 'stop reaching out' meant
      // it" — and that flag is localStorage, which send-push cannot read. Measured against the live
      // table: 0 of 9 candidate "off" states stopped the web nudge, and the only thing that did was
      // deleting the row, i.e. giving up the morning and evening reminders they actually asked for.
      // So the switch is mirrored into a column, and the quiet hours with it, because the native
      // half shifts an away nudge out of them via _receptiveTime() and the server could not.
      away_optout: !!ls('totry_reachout_off'),
      quiet_start: (typeof quietHours==='function' ? (quietHours().start || null) : null),
      quiet_end:   (typeof quietHours==='function' ? (quietHours().end   || null) : null),
      // THE ONLY HONEST "THEY OPENED THE APP" SIGNAL ON THE SERVER. last_morning_sent and
      // last_evening_sent advance whether or not anybody read the push, so they measure the cron
      // job's activity and not the person's — which is why the away nudge could not be built on
      // them. This function already runs 1500ms after every launch to keep the row fresh, so it is
      // exactly the right place: a write here means a human opened the app on this device.
      last_seen: new Date().toISOString()
    }).eq('user_id', currentUser.id);
    // supabase-js RETURNS {error} rather than throwing, and this swallowed it, so an RLS or network
    // refusal was indistinguishable from success — which is why nobody noticed this had never once
    // landed for either live subscriber.
    if(error) console.warn('push sync failed', error.message || error);
  }catch(e){ console.warn('push sync skipped', e); }
}

// DOES iOS ACTUALLY ALLOW IT? renderPushSettings' native branch renders purely from the saved
// preference (totry_push_prefs), with a comment saying permission "is handled when they tap Enable". So
// if the person declined the system prompt, or granted it once and later turned notifications off in iOS
// Settings, the card still said reminders were on and still promised to "reach you even when the app is
// closed" — while iOS delivered nothing, forever, silently. Nothing in the app ever asked the system.
//
// This asks, after the row has rendered, and corrects it in place. Deliberately additive and async: it
// never blocks the render, and if the plugin can't answer it says nothing rather than guessing.
async function _verifyNativeNotifPermission(){
  try{
    if(!(typeof Notify!=='undefined' && Notify.isNative && Notify.isNative())) return;
    if(!_pushPrefs().enabled) return;                    // nothing is being claimed, nothing to correct
    const P = (window.Capacitor && window.Capacitor.Plugins) || {};
    const L = P.LocalNotifications;
    if(!L || !L.checkPermissions) return;                // can't ask — don't invent an answer
    const r = await L.checkPermissions();
    if(r && r.display === 'granted') return;             // the card is telling the truth
    const box = document.getElementById('push-settings-card');
    if(!box || box.querySelector('.notif-perm-warn')) return;
    // A second footnote under the reminders list, in the tint — not a bordered tinted box of its own.
    const warn = document.createElement('div');
    warn.className = 'notif-perm-warn ios-footnote warn';
    warn.textContent = 'Reminders are switched on in here, but iOS is not allowing notifications — so nothing can actually reach you. Turn them on in iOS Settings \u2192 Notifications \u2192 ToTry.';
    (box.querySelector('.ios-section') || box).appendChild(warn);
  }catch(_){}
}

// THE REMINDERS, AS SETTINGS ROWS. They were an 11px gold caps eyebrow, a 15px paragraph, two time
// fields under 11px caps labels in a two-column grid, a tinted 'Save times' block and a grey 'Turn
// reminders off' block. Now: one switch row, the two times as rows with the value on the trailing edge,
// the explanation as the section's footnote. Every id, handler and sentence is the one it was.
//
// The master switch does NOT move on the tap. Turning reminders on asks iOS (and on the web, the
// server) first and can end in a refusal that re-renders nothing, so the switch waits: the tap puts it
// back, and this function draws it from what was actually saved once the answer is in.
function _remindersListHTML(on, prefs, footerHTML){
  const sw = '<input type="checkbox" class="ios-switch" aria-label="Daily reminders"' + (on ? ' checked' : '') +
    ' onclick="this.checked=!this.checked;' + (on ? 'disablePushReminders()' : 'enablePushReminders()') + '">';
  const rows = [iosRow({ tag:'label', icon:'bell', tone:'red', title:'Daily reminders', trailing: sw })];
  if(on){
    rows.push(iosRow({ tag:'label', title:'Morning', trailing:'<input type="time" id="push-time-morning" class="row-field" aria-label="Morning reminder time" value="'+prefs.morning+'">' }));
    rows.push(iosRow({ tag:'label', title:'Evening', trailing:'<input type="time" id="push-time-evening" class="row-field" aria-label="Evening reminder time" value="'+prefs.evening+'">' }));
    rows.push(iosRow({ title:'Save times', tint:true, onclick:'savePushTimes()', chevron:false }));
  }
  return '<div class="ios-section"><div class="ios-list">' + rows.join('') + '</div>' +
    '<div class="ios-footnote">' + footerHTML + '</div></div>';
}
function renderPushSettings(){
  const box=document.getElementById('push-settings-card'); if(!box) return;
  const prefs=_pushPrefs();
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent);
  // NATIVE: the wrapped app has no PushManager and isn't "standalone" by the web test, so the web
  // branches below would wrongly say "can't receive notifications" / "add to Home Screen" and never
  // show the switch. Render the real reminders UI here, keyed on the saved preference (native
  // permission is handled when they turn it on), and return before the web-only checks.
  if(typeof Notify!=='undefined' && Notify.isNative && Notify.isNative()){
    if(prefs.enabled){
      box.innerHTML = _remindersListHTML(true, prefs,
          'A nudge for your morning and one for your evening, and a note the day before a bill you’ve added is due. They reach you even when the app is closed, and never show an amount or who it is for.') +
        // The receptivity gate's real row — toggle AND quiet hours AND why nothing is scheduled.
        // A stripped hand-rolled copy used to live here, which meant quiet hours could never be set
        // (quietHours() was permanently the 22:00–07:00 default) and a stand-down was invisible.
        _reachOutRowHTML();
    } else {
      box.innerHTML = _remindersListHTML(false, prefs,
        'Two gentle nudges a day, morning and evening. A quiet check-in at your hardest hour, a note the day before a bill is due, and a few hellos if you go quiet. They reach you even when the app is closed, and never say what you’re fighting, who you owe or how much.');
    }
    // Then ask the SYSTEM whether any of that is actually true (see below).
    try{ _verifyNativeNotifPermission(); }catch(_){}
    return;
  }
  if(!('Notification' in window) || !('PushManager' in window)){
    box.innerHTML = '<div class="ios-section"><div class="ios-list">' + iosRow({ icon:'bell', tone:'gray', title:'Daily reminders', value:'Off' }) + '</div>' +
      '<div class="ios-footnote">This browser cannot receive notifications. On iPhone: open in Safari and add ToTry to your Home Screen first.</div></div>';
    return;
  }
  if(ios && !_isStandalone()){
    box.innerHTML = '<div class="ios-section"><div class="ios-list">' + iosRow({ icon:'bell', tone:'gray', title:'Daily reminders', value:'Off' }) + '</div>' +
      '<div class="ios-footnote"><p>To get morning and evening reminders on iPhone, ToTry needs to live on your Home Screen first:</p>' +
      '<p>1. Tap the <b>Share</b> button in Safari<br>2. Choose <b>Add to Home Screen</b><br>3. Open ToTry from your Home Screen and come back here</p></div></div>';
    return;
  }
  if(prefs.enabled && Notification.permission==='granted'){
    box.innerHTML = _remindersListHTML(true, prefs, 'A nudge for your morning ritual and your evening reflection — the rhythm of the day, kept.') +
      // Reach-out-first — the one thing a web PWA could never do; real once wrapped natively. The
      // row is shown here because quiet hours are worth setting either way (they gate the in-app
      // presence too), but it says plainly that the buzz itself waits for the installed app rather
      // than implying a background nudge the browser cannot deliver.
      _reachOutRowHTML();
  } else {
    box.innerHTML = _remindersListHTML(false, prefs, 'Two gentle nudges a day, one to begin your morning and one to close the day. You choose the times. If you go quiet for a while, a few hellos, then I stop.');
  }
}

// Turn the risk-window reach-out on/off. Anti-nagging is sacred — the person is always in control.
// Turn the risk-window reach-out on/off. Anti-nagging is sacred — the person is always in control,
// and turning it back on clears any stand-down, because a choice they make now outranks our caution.
function toggleReachOut(){
  const turningOff = !ls('totry_reachout_off');
  ls('totry_reachout_off', turningOff);
  try{
    // CANCEL ON THE TAP, not on a later launch. This did self-heal — the next open reaches
    // scheduleAwayNudges(), whose first gate honours totry_reachout_off — but a local notification
    // fires whether or not the app is ever reopened, and the away nudge's whole population is the
    // one that is not opening it. So the person who says stop is owed it immediately.
    if(turningOff){ _cancelReachOuts(); try{ if(typeof _cancelAwayNudges==='function') _cancelAwayNudges(); }catch(_){}
      _setReachState({ next:null, hold:'you turned this off' }); }
    else { _setReachState({ pausedUntil:0, hold:null }); if(typeof scheduleReachOut==='function') scheduleReachOut();
      if(typeof scheduleAwayNudges==='function') scheduleAwayNudges(); }
  }catch(_){}
  // AND TELL THE SERVER NOW, not at the next launch. The away nudge's whole population is the one
  // that is not opening the app, so a consent change that waits for a launch is a consent change
  // that never lands for the people it governs.
  try{
    if(sb && currentUser) sb.from('push_subscriptions')
      .update({ away_optout: !!ls('totry_reachout_off') }).eq('user_id', currentUser.id)
      .then(function(r){ if(r && r.error) console.warn('away_optout sync failed', r.error.message||r.error); });
  }catch(_){ }
  if(typeof haptic==='function') haptic('tap');
  if(typeof renderPushSettings==='function') renderPushSettings();
  showToast(turningOff?'Reach-out off':'Reach-out on', turningOff?'I won’t message you at your risk window.':'I’ll check in before your hardest hour — at most 3 times a week, never in your quiet hours.');
}

// ── HONEST METRICS ──
// Aggregate, anonymous product signals only: opens, installs, goal mode, reminders, imports.
// NEVER logged: vices, prayers, journals, food, weights — soul and body data stay the user's.
const GOATCOUNTER_CODE = 'totry'; // traffic + referrers 2192 totry.goatcounter.com (dashboard kept private)
function _anonId(){
  let id = localStorage.getItem('totry_anon');
  if(!id){ id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); try{ localStorage.setItem('totry_anon', id); }catch(_){ } }
  return id;
}
// One switch turns BOTH counters off, everywhere. An app whose whole promise is "your confession stays
// yours" has to let a person decline being counted at all — and the privacy policy has to describe
// exactly this and nothing more.
// One-time cleanup: earlier builds synced totry_progress_photos to the server while both privacy
// policies said photos never leave the device. The key is out of SYNC_KEYS now; this clears whatever
// a previous version already uploaded, so the policy is true retroactively and not just going forward.
async function _purgeSyncedPhotos(){
  try{
    if(localStorage.getItem('totry_photos_purged')==='1') return;
    if(!(typeof sb!=='undefined' && sb) || !(typeof currentUser!=='undefined' && currentUser)) return;
    // The real schema is ONE ROW PER KEY — {user_id, data_key, data_value, updated_at} — which is what
    // flushOutbox upserts and pullFromCloud selects. This used to .select('data') and look for a single
    // blob holding every key, a shape that does not exist: the query errored, `d` was undefined, the
    // delete never ran, and the 'purged' flag was set anyway so it never retried. A permanent no-op
    // guarding a privacy-policy promise. Delete the row, and only claim success if the server confirms.
    const { error } = await sb.from('user_data').delete()
      .eq('user_id', currentUser.id)
      .eq('data_key', _cloudKey('totry_progress_photos'));
    if(error){ console.warn('[purge] photos:', error); return; }   // no flag — try again next launch
    localStorage.setItem('totry_photos_purged','1');
  }catch(_){ /* retried next launch */ }
}
function metricsOff(){ try{ return localStorage.getItem('totry_no_metrics')==='1'; }catch(_){ return false; } }
function toggleMetrics(){
  // THE SAME DEFECT AS toggleAICoach, and found there: on a full device the write throws, the catch
  // swallows it, and the toast said the person was no longer counted while metricsOff() still read
  // false. Smaller stakes than the coach switch, identical shape -- and the pair is deliberately
  // matched, so fixing one and not the other is the half-applied shape.
  const want = !metricsOff();
  try{ localStorage.setItem('totry_no_metrics', want?'1':'0'); }catch(_){}
  const off = metricsOff();
  if(off !== want){
    try{ showToast('I could not save that',
      'This phone has no room left, so the switch did not change. Counting is still '
      + (off?'off':'on') + '.'); }catch(_){}
    try{ const b=document.getElementById('metrics-toggle-btn'); if(b) b.checked = !off; }catch(_){}
    return;
  }
  // THE SWITCH IS ABOUT USAGE ANALYTICS, AND IT SAYS SO (v675). This toast said "You won't be
  // counted at all", which this switch has never been able to make true: ai-proxy counts coach
  // requests per account, and per connection for a guest, and nothing here reaches that. Both privacy
  // copies name that count and say the coach switch is what stops it. The toast names what THIS
  // switch stops: the visitor counter and the feature counts.
  try{ showToast(off?'Counting off':'Counting on', off?'Usage analytics are off: no visitor count and no feature counts. Nothing changes about how the app works for you.':'Thank you — anonymous counts only, never what you log.'); }catch(_){}
  try{ const b=document.getElementById('metrics-toggle-btn'); if(b) b.checked = !off; }catch(_){}
}
// ── THE GATE WAS STILL WRITING TO PRODUCTION, THREE DAYS AFTER THE FIX FOR THAT ────────────────
// v657 blocked Supabase at the BROWSER (test/no-production-writes.js) and wired it into the three
// named suites. Measured against the live table on 30 Oct: **666 more `boot_offline` rows arrived
// in the three days AFTER it landed** — 470 on 27 Oct, 195 on 28 Oct, 1 on 29 Oct, across 644
// distinct anon_ids. The block reached panels, personas and crisis and NOT the eight other files in
// this repo that launch a browser (craft-audit, orb-audit, density-audit, clip-audit,
// day-key-engines, ios-shot, record-reels, make-splash), and not one of the dozens of one-off
// probes a working session writes to /tmp — which is where most of a day's page loads come from.
// The half-applied sweep, inside the fix written to stop the half-applied sweep.
//
// SO THE GUARD MOVES INTO THE APP, where no harness can forget it: a probe cannot opt out of this
// by existing, and the next one nobody has written yet inherits it for free.
//
// THE DISCRIMINATOR IS THE PROTOCOL, NOT THE HOSTNAME, and getting that backwards is the
// catastrophic version of this fix — Capacitor serves the NATIVE app from capacitor://localhost, so
// a hostname check would silently switch analytics off for the entire App Store build. That is not
// hypothetical: GoatCounter's count.js makes exactly that mistake, which is the reason recorded 20
// lines below for cutting it from the native bundle. Android's androidScheme has defaulted to https
// since Capacitor 4 (8.4.1 here), so the Android shell is https://localhost — also not http:.
//   live PWA          https://alfredjohn200101.github.io/ToTry/   -> counted
//   App Store build   capacitor://localhost                       -> counted
//   Android build     https://localhost                           -> counted
//   any local harness http://localhost:<port>, http://127.0.0.1   -> SILENT
// isNativeApp() is asked as well, so a future Capacitor scheme change cannot make a shipped build
// silent: native is never a probe whatever protocol it is served over.
//
// SCOPE, DELIBERATELY: logEvent ONLY. The other thing the gate wrote to production was the
// `feedback` table (169 rows, every one a crisis test string), and that is NOT gated here on
// purpose. Those four insert sites distinguish sent / refused-by-the-server / no-answer-at-all and
// say which to the person, with an outbox that retries — the "say which actually happened" logic
// that exists because telling somebody a report was filed when it never left the phone is the
// defect this repo already fixed once. Making the insert silently skip would make the app say
// "No connection" to a developer and leave entries in their outbox, i.e. it would change a
// user-visible message to tidy up a test. The browser block in test/no-production-writes.js covers
// those doors instead, and the feedback table has had no new gate row since it landed. logEvent is
// fire-and-forget with no user-visible behaviour, which is exactly why it is safe to gate here and
// they are not. If you are tempted to "finish the sweep", this is the reason not to.
function _isLocalProbe(){
  try{
    if(typeof isNativeApp === 'function' && isNativeApp()) return false;
    if(location.protocol !== 'http:' && location.protocol !== 'file:') return false;
    const h = (location.hostname || '').toLowerCase();
    if(h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h === ''
       || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.test')) return true;
    // AND A PRIVATE LAN ADDRESS, because that is how this app gets tested on a real phone before
    // there is a native build: `python3 -m http.server` on the laptop and http://192.168.1.x:8000 on
    // the handset. Those launches are a developer checking a layout, not a population, and they are
    // the one remaining shape a loopback check cannot see. 127.x is already covered above as a name;
    // this is the RFC1918 set. A real person is never on one of these — they are on github.io over
    // https, or on capacitor://localhost, both of which returned false before reaching here.
    return /^10\.(?:\d{1,3}\.){2}\d{1,3}$/.test(h)
        || /^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)
        || /^172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(h);
  }catch(_){ return false; }   // unreadable location: count it, rather than lose a real person
}
function logEvent(name, detail){
  try{
    if(metricsOff()) return;
    // ABOVE the insert and beside metricsOff(), because a guard below the thing it guards is not a
    // guard — the one ordering rule this repo has paid for more than once.
    if(_isLocalProbe()) return;
    // EVERY EVENT CARRIES THE VERSION IT CAME FROM. It did not, and that is why pinning three real
    // crash families to a bundle took line-number archaeology across every revision of the
    // generated index.html: `jserror` reported "index.html:30139" and nothing said which build's
    // line 30139 that was. One field would have made it a five-minute answer.
    // ATTACHED, NOT RESHAPED. `detail` is jsonb and callers pass three different shapes — an
    // object (the check-in sends {improvements, note, raffle, email, day}), `{}`, or nothing. An
    // extra key cannot break the queries in ANALYTICS-QUERIES.md, because every one of them reads
    // a NAMED key (detail->>'note', detail->'improvements', detail->>'email').
    // A STRING detail is left a string: `jserror` passes one, and wrapping it would change the
    // shape of the single event type most likely to be read with detail::text. That path carries
    // the version in the string instead.
    const _v = (typeof APP_VERSION !== 'undefined') ? APP_VERSION : null;
    let _d = detail;
    if(_d === undefined || _d === null) _d = { v:_v };
    else if(typeof _d === 'object' && !Array.isArray(_d)) { try{ _d = Object.assign({}, _d, { v:_v }); }catch(_){ } }
    if(sb){ sb.from('app_events').insert({ anon_id:_anonId(), event:name, detail:_d, standalone:(typeof _isStandalone==='function'&&_isStandalone()) }).then(()=>{},()=>{}); }
    if(window.goatcounter && window.goatcounter.count){ window.goatcounter.count({ path:'/e/'+name, event:true }); }
  }catch(_){ }
}
// DEAD WEIGHT IN THE APP STORE BINARY. count.js refuses to count when the hostname is localhost, a
// private IP or 127.* — and Capacitor serves the native app from capacitor://localhost. So on iPhone
// this downloaded and executed third-party JavaScript on every launch and then counted nothing: an
// extra network request, an extra external origin, and someone else's script running inside the
// shipped binary, for no signal at all. The web PWA is where it actually works, so it stays there.
// The feature counts that matter (logEvent -> app_events) go straight to Supabase either way.
if(GOATCOUNTER_CODE && !metricsOff() && !(typeof isNativeApp==='function' && isNativeApp())){
  const g=document.createElement('script'); g.async=true; g.src='https://gc.zgo.at/count.js';
  g.setAttribute('data-goatcounter','https://'+GOATCOUNTER_CODE+'.goatcounter.com/count');
  document.head.appendChild(g);
}

// (Removed a duplicate focusin auto-scroll handler that double-fired with the keyboard-centering
// logic above, causing janky double-scroll when a field was focused. The handler near setVH/
// centerFocused is the single source of truth for centering focused fields.)
// ── PHASE 0: SCHEMA MIGRATIONS ─────────────────────────────────
// Runs on every load. Idempotent, versioned migrations so a future release can change a data
// shape without ever corrupting the data already on a user's device. Bump CURRENT_SCHEMA and add
// a numbered step. Each step must be safe to run on data that's already been migrated.
const CURRENT_SCHEMA = 3;
// Throttled, anonymous error logging (Phase 0). Lets the dev see if a release is breaking for real
// users, via the existing app_events pipeline. NEVER logs personal data — only the error message,
// source file/line, and a count. Max a few per session so one looping error can't spam the table.
(function(){
  let _errCount = 0;
  window.addEventListener('error', function(e){
    try{
      if(_errCount >= 5) return; _errCount++;
      const msg = (e && e.message ? String(e.message) : 'unknown').slice(0,200);
      const where = (e && e.filename ? String(e.filename).split('/').pop() : '') + ':' + (e && e.lineno ? e.lineno : '');
      // THE VERSION GOES IN THE STRING HERE. jserror's detail is a string by design (it is read
      // with detail::text), so logEvent cannot attach a key to it — and this is the one event where
      // not knowing the build cost real hours. Prefixed, so it survives the 300-char slice.
      const _vv = (typeof APP_VERSION !== 'undefined') ? APP_VERSION : '?';
      if(typeof logEvent === 'function') logEvent('jserror', (_vv + ' | ' + msg + ' @ ' + where).slice(0,300));
    }catch(_){ }
  });
})();
function runSchemaMigrations(){
  let v = parseInt(ls('totry_schema') || '0', 10);
  if(isNaN(v)) v = 0;
  if(v >= CURRENT_SCHEMA){ return; }
  try{
    // v0 → v1: establish the baseline. Self-heal nutrition goals missing carbs/fat (the Nourish
    // fix) so older goals get correct macros even if the user never re-saves.
    if(v < 1){
      try{
        const g = ls('totry_nut_goals');
        if(g && g.cal && (g.carb==null || g.fat==null) && typeof withDerivedMacros==='function'){
          ls('totry_nut_goals', withDerivedMacros(g));
        }
      }catch(_){ }
    }
    // v1 → v2: repair the identity sentence somebody is ALREADY being greeted with.
    // Four independent writers prefixed "I am becoming a person who " onto whatever they were
    // handed, so a first-person answer became "...a person who I am disciplined", the app's own
    // "...keeps their promises" placeholder became a mid-sentence ellipsis, and a typed capital
    // stayed mid-sentence. Fixing the writers only helps the NEXT time somebody types; this is the
    // line on their Home screen today. _identitySentence is idempotent and repairs in place, so a
    // correct sentence is written back unchanged and this runs at most once.
    if(v < 2){
      try{
        const cur = ls('totry_identity');
        // REPAIR, NEVER REFRAME — see _identityNeedsRepair in 00-boot.js. The first cut of this ran
        // the composer over ANY stored identity and rewrote "A man who is present, steady, and keeps
        // his word." into "a person who a man who is present...". A person's own words are not a
        // migration's to restate.
        if(cur && typeof _identityNeedsRepair === 'function' && typeof _identitySentence === 'function'
           && _identityNeedsRepair(cur)){
          const fixed = _identitySentence(cur);
          if(fixed && fixed !== cur) ls('totry_identity', fixed);
        }
      }catch(_){ }
    }
    // v2 → v3: the same repair for the frames v677 and earlier put round "someone who...", "a man who...",
    // "I want to be..." and an iPhone's curly "I’m".
    if(v === 2){
      try{
        const cur = ls('totry_identity');
        if(cur && _identityNeedsRepair(cur)){ const fixed = _identitySentence(cur); if(fixed && fixed !== cur) ls('totry_identity', fixed); }
      }catch(_){ }
    }
    // (future steps: if(v < 4){ ... } etc.)
    ls('totry_schema', CURRENT_SCHEMA);
  }catch(e){ /* never let a migration break boot */ console.warn('migration skipped', e); }
}

async function initApp(){
  // BEFORE ANYTHING READS A DAY. Every boot, not once: a cloud pull can reintroduce the other
  // engine's spelling of a day key at any time, and this device's own history may carry both
  // (see dayKeyOf() in 00-boot.js). It normalises AND MERGES — never overwrites — and it is
  // idempotent, so a boot with nothing to move costs one JSON.parse per store.
  try{ if(typeof migrateDayKeys === 'function') migrateDayKeys(); }catch(_){ }
  try{ if(typeof runSchemaMigrations === 'function') runSchemaMigrations(); }catch(_){ }
  try{ if(typeof _purgeSyncedPhotos==='function') _purgeSyncedPhotos(); }catch(_){ }
  try{ if(typeof _watchA11y==='function') _watchA11y(); }catch(_){ }
  // EARLY, because every --t-* token reads it and a late set repaints the whole app one frame in.
  // It declines to a no-op wherever the -apple-system-body shorthand does not resolve.
  try{ if(typeof applyTextScale==='function') applyTextScale(); }catch(_){ }
  try{ if(typeof _initHealthAutoSync==='function') _initHealthAutoSync(); }catch(_){ }
  // Can this phone write a reply itself (v676)? Asked now and on every return; a no-op off iOS.
  try{ if(typeof onDeviceWatch==='function') onDeviceWatch(); }catch(_){ }
  // Demo mode has to survive a reload, or the first restart silently turns syncing back on and starts
  // pushing a persona named Alex into a real account. Re-assert both facts, and show the banner.
  try{
    if(typeof inDemoMode==='function' && inDemoMode()){
      syncEnabled = false;
      if(typeof _demoBanner==='function') _demoBanner();
    }
  }catch(_){ }
  // One-time: clear a reach-out log poisoned by the web phantom-send bug. Until now every entry was
  // written whether or not a notification was actually scheduled, and web can't background-fire —
  // so the log in the wild is all phantoms, already marked unanswered, and may have stood the
  // channel down for two weeks over nudges nobody ever received. Drop the unsent ones and lift a
  // stand-down that only phantoms caused, so the gate starts honest.
  try{
    if(!ls('totry_reach_phantom_purged')){
      const a=_reachLog().filter(function(e){ return e && e.sent===true; });
      _saveReachLog(a);
      if(_reachUnansweredRun() < 3) _setReachState({ pausedUntil:0 });
      ls('totry_reach_phantom_purged', 1);
    }
  }catch(_){ }
  // Receptivity bookkeeping, first thing: mark that they're here (so nothing buzzes them while they
  // are), then judge whether the reach-outs we already sent actually landed.
  try{ if(typeof _touchActive==='function') _touchActive(); }catch(_){}
  try{ if(typeof _resolveReachOuts==='function') _resolveReachOuts(); }catch(_){}
  // Swipe-down-to-dismiss on the companion sheet — the iOS convention thumbs expect. Drag the sheet
  // down and it follows your finger; release past a threshold and it closes like a native sheet.
  try{
    const sheet = document.getElementById('companion-overlay');
    if(sheet && !sheet._swipeWired){
      sheet._swipeWired = true;
      let startY=0, curY=0, dragging=false;
      // The handle zone, and any scroller under the finger — BOTH, which is what the comment here
      // always claimed and the code never did. The only guard was `sheet.scrollTop > 4`, which worked
      // by accident while the sheet itself was the scroll container: once a person had scrolled at
      // all, the dismiss-drag disarmed. v543 gave .comp-phase min-height:0 so the CONVERSATION scrolls
      // instead — correct in itself, but it pinned the sheet's own scrollTop at 0 forever, so every
      // touch anywhere in the sheet armed a dismiss. Swiping down to scroll back and re-read what the
      // companion just said closed it instead, mid-craving. Two conditions now, neither relying on
      // which element happens to own the scrollbar.
      const HANDLE_ZONE = 64;                       // the grab handle and the space around it
      // EVERY touch starts from a clean slate. `dragging` used to be cleared only in touchend, which
      // was self-correcting while touchstart always re-armed — the next touch overwrote it. v544 added
      // early returns ABOVE that assignment, so a drag interrupted by touchcancel (an incoming call,
      // a Control Centre pull, the UA claiming the gesture) left dragging stuck true for the rest of
      // the page session. The next ordinary scroll in the conversation then closed the companion —
      // the exact harm v544 removed, made permanent. Reset first, decide second.
      const _cancelDrag = ()=>{
        dragging = false;
        sheet.style.transition = '';
        sheet.style.transform = '';
      };
      sheet.addEventListener('touchcancel', _cancelDrag, {passive:true});
      sheet.addEventListener('touchstart', (e)=>{
        _cancelDrag();
        const t = e.touches[0];
        const top = sheet.getBoundingClientRect().top;
        if((t.clientY - top) > HANDLE_ZONE) return;   // started below the handle — that is a scroll
        // and if anything under the finger can scroll and is not at its top, this is a scroll too
        let n = e.target;
        while(n && n !== sheet){
          if(n.scrollHeight > n.clientHeight + 2 && n.scrollTop > 4) return;
          n = n.parentElement;
        }
        if(sheet.scrollTop > 4) return;
        startY = t.clientY; curY = startY; dragging = true;
        sheet.style.transition = 'none';
      }, {passive:true});
      sheet.addEventListener('touchmove', (e)=>{
        if(!dragging) return;
        curY = e.touches[0].clientY;
        const dy = curY - startY;
        if(dy > 0){ sheet.style.transform = 'translateY('+dy+'px)'; }
      }, {passive:true});
      sheet.addEventListener('touchend', ()=>{
        if(!dragging) return;
        dragging = false;
        sheet.style.transition = '';
        const dy = curY - startY;
        if(dy > 110){ // past threshold → dismiss
          if(typeof dismissCompanion==='function') dismissCompanion();
          setTimeout(()=>{ sheet.style.transform=''; }, 300);
        } else {
          sheet.style.transform = ''; // snap back
        }
      });
    }
  }catch(_){}
  // Set the app-wide daypart ambience immediately and refresh it every 10 min, so the WHOLE app
  // breathes with the day no matter which screen you're on (not just the home hero).
  try{
    const _setDaypart=()=>{ const h=new Date().getHours(); const dp = (h>=21||h<5)?'night':(h<12?'dawn':(h<17?'day':'dusk')); document.body.setAttribute('data-daypart',dp); };
    _setDaypart(); setInterval(_setDaypart, 600000);
  }catch(_){}
  try{
    const _go = new URLSearchParams(location.search).get('go');
    if(_go){ setTimeout(()=>{ try{ go(_go); }catch(_){} }, 350); history.replaceState({}, '', location.pathname); }
  }catch(_){ }
  if('clearAppBadge' in navigator){ try{ navigator.clearAppBadge(); }catch(_){ } }
  if(typeof syncPushSubscription === 'function') setTimeout(syncPushSubscription, 1500);
  if(typeof flushFeedbackOutbox === 'function') setTimeout(flushFeedbackOutbox, 4000);
  if(typeof repairJourneyStart === 'function') repairJourneyStart();
  // Apply saved theme immediately to avoid FOUC
  if(typeof applyTheme === 'function') applyTheme(ls('totry_theme') || 'system');
  userName=ls('totry_name')||'Friend';
  // Somebody with a journey start and no install date on file is not new tonight.
  if(!ls('totry_start'))ls('totry_start',ls('totry_journey_start')||new Date().toISOString());
  // Set the day
  vi = pickAdaptiveVerseIndex();
  if(typeof pickDailyContextualVerse==='function'){ vi = pickDailyContextualVerse(); } showV(activeVerses()[vi]);
  try{ if(typeof applyFaithGlobal==='function') applyFaithGlobal(); }catch(_){}
  try{ if(typeof applyFaithLabels==='function') applyFaithLabels(); }catch(_){}
  // The static shell paints '$' before any JS runs; this corrects it to the person's own symbol.
  // It sits with the other applyX() passes because it is the same kind of thing: markup that declared
  // what it wants, and one function that gives it.
  try{ if(typeof applyCurrencySymbols==='function') applyCurrencySymbols(); }catch(_){}
  // Re-assert the app-lock flag into UserDefaults each launch: a device that had the lock on before
  // this shipped has nothing in the native mirror, so its very first backgrounding would be uncovered.
  try{ if(typeof Lock==='object' && Lock._mirrorToNative) Lock._mirrorToNative(Lock.enabled()); }catch(_){}
  // Background: refresh currency rates if user has set a preference different from base
  // NOT fetchCurrencyRates(). It called api.frankfurter.dev on EVERY launch and cached rates that
  // nothing in this app has ever read — the currency setting changes the SYMBOL only, and the code
  // says so in as many words: "stored amounts are never multiplied by an exchange rate, because a
  // person's debt is not a number we get to reinterpret." So it was a third-party request on every
  // cold start, telling that host how often this person opens the app, for a result with no reader.
  // Personalise coach
  const cw=document.getElementById('coach-welcome');
  if(cw)cw.textContent='Hey '+userName+'. Day '+getDayCount()+'. Your coach is here \u2014 vices, faith, habits, finances, training. What do you need right now?';
  // Core renders
  initHabits();renderHabits();
  loadF();renderFinance();
  loadV();renderVices();renderScoreboard();
  renderJournal();
  renderBody();updateTrackerDisplay();
  renderDayCounter();
  renderSavedVerses();
  // Debt strategy
  const strat=ls('totry_debt_strategy')||'snowball';setDebtStrategy(strat);
  // Milestones
  checkMilestones();
  // PWA checks
  checkIOSInstall();requestPersistentStorage();
  // Welcome back if installed PWA
  if(isStandalone()){
    const today=dayKeyOf();
    if(ls('totry_last_open')!==today){
      ls('totry_last_open',today);
      setTimeout(()=>showToast('Day '+getDayCount()+', '+userName,'Good to see you back. Let\'s make today count.'),1000);
    }
  }
  // Install button
  const installBtn=document.getElementById('pwa-install-btn');
  if(installBtn){installBtn.addEventListener('click',async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;const b=document.getElementById('pwa-banner');if(b)b.style.display='none';});}
  renderHomeHabits();
  updatePartnerBtn();
  // Show "what's new" once per version (skips brand-new users), after a beat so it doesn't clash with welcome toast
  if(typeof checkChangelog === 'function') setTimeout(checkChangelog, 1600);
  // Meet him in his hard hour if he's opened the app inside it — the proactive "before it takes
  // over". After the welcome/changelog beats so it never stacks on top of them.
  if(typeof _maybeRiskWindowGreeting === 'function') setTimeout(_maybeRiskWindowGreeting, 2600);
  // Restore height
  const h=ls('totry_height');const hEl=document.getElementById('settings-height');if(hEl&&h)hEl.value=h;
  // AND the three daily targets beside it, which were NOT restored. saveAllTargets() reads each field
  // with a `|| default` fallback, so an empty box is indistinguishable from a deliberate 8000. Someone
  // who had set 12,000 steps, came back to change only their water goal, and tapped "Save targets" had
  // their step goal silently reset to 8000 and their sleep goal to 8 — on a settings screen, with a
  // toast confirming success. An input that feeds a defaulted save MUST show its current value.
  try{
    const restore = (id, key) => {
      const el = document.getElementById(id); if(!el) return;
      const v = ls(key); if(v !== null && v !== undefined && v !== '') el.value = v;
    };
    restore('settings-steps-goal', 'totry_step_goal');
    restore('settings-sleep-goal', 'totry_sleep_goal');
    restore('settings-water-goal', 'totry_water_goal');
  }catch(_){ }
  // Service worker — a PWA/WEB feature only. Inside the native Capacitor shell it intercepts the
  // local capacitor:// requests and, after a CACHE bump, can serve a stale/broken shell → blank
  // screen. Native already loads the bundled files directly, so there we UNREGISTER any existing SW
  // and clear its caches, and never register one. (This is standard Capacitor guidance.)
  const _isNativeShell = !!(window.Capacitor && (
    (typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
    (window.Capacitor.getPlatform && window.Capacitor.getPlatform() !== 'web')
  ));
  if(_isNativeShell){
    try{
      if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
        navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>{try{r.unregister();}catch(_){}})).catch(()=>{});
      }
      if(window.caches && caches.keys){ caches.keys().then(ks=>ks.forEach(k=>{try{caches.delete(k);}catch(_){}})).catch(()=>{}); }
    }catch(_){}
  } else if('serviceWorker' in navigator){
    let refreshing=false;
    // Was the page already controlled when it loaded? If yes, a later controllerchange means
    // a genuine UPDATE took over → reload to it. If NO (first-ever install), clients.claim
    // fires controllerchange too, but we must NOT reload — that would flash a new user's first open.
    const hadControllerAtLoad = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(hadControllerAtLoad && !refreshing){ refreshing=true; window.location.reload(); }
    });
    function activateWaiting(reg){
      if(reg && reg.waiting){ reg.waiting.postMessage('SKIP_WAITING'); }
    }
    // Show a small, non-blocking "update ready" banner instead of reloading from under the user
    // (a surprise reload can wipe an in-progress journal entry). They tap when ready; the new
    // worker then takes over → controllerchange → reload. Never nags: one banner per update.
    let _updateBannerShown=false;
    function showUpdateReady(reg){
      if(_updateBannerShown) return; _updateBannerShown=true;
      let bar=document.getElementById('update-ready-bar');
      if(!bar){
        bar=document.createElement('div');
        bar.id='update-ready-bar';
        bar.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(var(--sb,0px) + 150px);z-index:200;background:var(--bg2);border:1px solid var(--go-bd);border-radius:var(--rm);padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,0.5);display:flex;align-items:center;gap:10px';
        bar.innerHTML='<div style="flex:1;font-size:var(--t-base);color:var(--tx);line-height:1.4">A new version is ready.</div>'+
          '<button class="btn primary" style="width:auto;padding:8px 14px;font-size:var(--t-sm);margin:0" onclick="(function(){var b=document.getElementById(\'update-ready-bar\');if(b)b.remove();window.__doUpdate&&window.__doUpdate();})()">Refresh</button>'+
          '<button class="btn" style="width:auto;padding:8px 10px;font-size:var(--t-sm);margin:0;background:none;border:none;color:var(--tx3)" onclick="(function(){var b=document.getElementById(\'update-ready-bar\');if(b)b.remove();})()">Later</button>';
        document.body.appendChild(bar);
      }
      window.__doUpdate=function(){ activateWaiting(reg); };
    }
    navigator.serviceWorker.register('./sw.js').then(reg=>{
      // If one is already waiting from a previous visit, offer the update now.
      if(reg && reg.waiting && navigator.serviceWorker.controller){ showUpdateReady(reg); }
      reg.addEventListener('updatefound',()=>{
        const nw=reg.installing;
        if(!nw) return;
        nw.addEventListener('statechange',()=>{
          // New worker installed AND an old one controls the page = an update is ready → offer it.
          if(nw.state==='installed' && navigator.serviceWorker.controller){
            showUpdateReady(reg);
          }
        });
      });
      // Suspended Home-Screen apps rarely close, so re-check for updates on focus/visibility/online.
      const recheck=()=>{ try{ reg.update(); }catch(_){ } if(reg.waiting && navigator.serviceWorker.controller) showUpdateReady(reg); };
      document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') recheck(); });
      window.addEventListener('focus', recheck);
      window.addEventListener('online', recheck);
      setTimeout(recheck, 3000);
    }).catch(()=>{});
  }
  // App is interactive — fade out the instant boot splash.
  if(typeof _clearBootSplash==='function') _clearBootSplash();
  // THE FRONT DOOR, and it is a THRESHOLD now, not a timer. Three unbidden surfaces could reach a
  // person at launch and each one decided for itself, on its own setTimeout, whether to open — so
  // in the hard hour two of them did. The order of precedence is explicit here instead:
  //   • been away 3+ days  → the gone-quiet welcome, a TOAST, which is the gentler surface and the
  //                         only one the research says cures abandonment. It wins outright.
  //   • otherwise          → maybeShowCompanion(), which now opens ONLY if companionThreshold()
  //                         names a reason (an unresolved urge, a slip nobody sat with) and
  //                         returns null when the hard hour means _maybeRiskWindowGreeting — the
  //                         more specific sheet, armed on 2600ms above — is the right one.
  // So at most one sheet arrives, and on an ordinary open NOTHING does. That is the point: the orb
  // is on every screen, so silence costs the person nothing and buys back the one thing an
  // unbidden sheet spends, which is their willingness to read it when it does appear.
  try{
    const life = (typeof getLifeState==='function') ? getLifeState() : null;
    const quiet = life && life.activity && life.activity.daysQuiet != null && life.activity.daysQuiet >= 3;
    if(quiet){ setTimeout(()=>{ if(typeof checkGoneQuietWelcome==='function') checkGoneQuietWelcome(); }, 1200); }
    else { setTimeout(()=>{ if(typeof maybeShowCompanion==='function') maybeShowCompanion(); }, 1200); }
  }catch(_){ }

  // LAND ON A HOME THAT IS ACTUALLY RENDERED. renderHomeGreeting, renderLifeWoven, renderNextStep and
  // checkPreviewBanner have exactly ONE call site between them — the `name==='home'` branch of go() —
  // and no launch path called it. Only finishOnboard() did, which is why the person who had just
  // onboarded saw a complete Home and everybody else did not: measured in a browser, a returning guest
  // on day 3 got 416 characters of Home on launch (a quote, the streak tiles, a habit grid) and 1274
  // after one tap of the Today nav, gaining "Good evening, Sam.", the single one-action CTA, the whole
  // "your life, woven" spine and the first-run foundation card that had been sitting at display:none.
  // Home is already the visible tab at this point, so this renders it rather than switching to it — no
  // flash. A ?go= deep link is handled on a 350ms timer above and still wins.
  if(typeof go === 'function') go(window.__currentTab || 'home');
}

// ── START ─────────────────────────────────────────────────────
// Initialize Supabase, then check auth status before showing app
// CRITICAL: start tracking localStorage writes IMMEDIATELY at boot — before auth completes.
// Previously enableSyncMonitoring() only ran after sign-in (inside startSyncLoop), so anything a
// user logged during the open→auth window (a vice win, a debt, a morning routine) was written with
// NO timestamp and NO outbox entry. The next pullFromCloud then saw lts=0 and let cloud clobber the
// local edit — silent data loss. Activating here means every write is timestamped + durably queued
// from the very first moment; the outbox survives offline and flushes once signed in.
try{ if(typeof enableSyncMonitoring === 'function') enableSyncMonitoring(); }catch(_){}
// One-time migration to the single-source burn ledger: if this device already has workouts, rebuild
// the aggregate from them so any previously double-counted "Burned" figure is corrected on load.
try{ if(typeof recomputeWorkoutBurns === 'function' && (ls('totry_workouts')||[]).length) recomputeWorkoutBurns(); }catch(_){}
// Apple Health: if already connected, pull today's steps + active energy on open (native only).
try{ if(typeof Health!=='undefined' && Health.connected() && Health.isNative()) Health.syncToday(); }catch(_){}
// The lock, last: the DOM exists by now, so the overlay covers a fully built screen rather than racing it.
try{ if(typeof maybeLockApp==='function') maybeLockApp(); }catch(_){}
initSupabase();
// Handle OAuth callbacks if returning from Strava or Google
if(window.location.search.includes('code=')){
  setTimeout(()=>{
    if(typeof handleStravaCallback==='function')handleStravaCallback();
    if(typeof handleGoogleHealthCallback==='function')handleGoogleHealthCallback();
  },500);
}
// Wait briefly for Supabase to init, then check auth
setTimeout(() => {
  checkAuthAndStart();
}, 300);
// Initialize notifications + return nudge after app settles
setTimeout(() => {
  if(typeof initNotifications === 'function') initNotifications();
  if(typeof checkReturnNudge === 'function') checkReturnNudge();
}, 4000);


async function deleteJournalEntry(ts){
  if(!(await askConfirm('Delete this journal entry?'))) return;
  const _before=ls('totry_journal')||[];
  const entries=_before.filter(e=>e.ts!==ts);
  tombstoneRemoved('totry_journal', _before, entries);   // or the next cloud pull unions it back
  ls('totry_journal',entries);renderJournal();
}

// Bigger than a calculator. Same shape as bridgeToRealHelp and showLowCalorieCare: no lecture, no
// silently-corrected number, just an honest reason and a real person to take it to.
function showUnderageFuelNote(){
  try{
    closeOpenSheets();
    const m = document.createElement('div');
    m.className = 'modal-bg open'; m.style.alignItems = 'center';
    m.innerHTML = '<div class="modal" style="text-align:center">'+
      '<div style="font-size:var(--t-2xl);margin-bottom:8px">'+svgIcon("users",26)+'</div>'+
      '<div style="font-family:var(--font-display);font-size:var(--t-xl);font-weight:700;color:var(--tx);line-height:1.3;margin-bottom:12px">This one is not mine to set.</div>'+
      '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.7;margin-bottom:16px">The equation behind this calculator was built on adults, and a body that is still growing needs more than it does \u2014 not less. A weight-loss target at your age belongs with your GP or a dietitian, who can look at the whole picture. That is not me brushing you off; it is the one honest answer I have.</div>'+
      '<div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.65;margin-bottom:18px">Everything else here still works. Log your food, train, sleep, and let the rest look after itself for now \u2014 that is what actually builds a body at your age anyway.</div>'+
      '<button class="btn primary" onclick="closeModal(this)">Understood</button>'+
    '</div>';
    document.body.appendChild(m);
    if(typeof haptic === 'function') haptic('tap');
  }catch(_){ }
}
function calcTDEE(){
  const age=parseInt(document.getElementById('tdee-age')?.value||25);
  // Mifflin-St Jeor takes kilograms. A person on lb types pounds into this box, so it is
  // interpreted here — before any of the maths below sees it.
  const weight=dispToKg(parseFloat(document.getElementById('tdee-weight')?.value||70));
  const height=parseFloat(document.getElementById('tdee-height')?.value||175);
  // A SEX ALREADY STATED WINS over this dropdown, always. prefillNutGoals() makes the control show the
  // truth, but this is the belt as well as the braces: if prefill has not run for any reason, the maths
  // still uses what the person actually told us, and the calculator cannot overwrite it. Settings ->
  // About you is where that changes. Persisted here only when nothing is known yet.
  const _storedSex = (typeof userSex==='function') ? userSex() : null;
  const sex = (_storedSex === 'male' || _storedSex === 'female')
    ? _storedSex
    : (document.getElementById('tdee-sex')?.value || '');
  // NO SEX IS GUESSED. The fallback was `|| 'male'` and the dropdown had no blank option, so an
  // untouched form read "male" — and the persist line sat ABOVE every bound below, so even a
  // calculation this function then REFUSED (age 7) stored totry_sex = "male". From then on every AI
  // surface called a woman who never answered "his big BROTHER" and her cycle offer never appeared.
  // The equation genuinely differs, so ask rather than guess; the manual targets are one card up.
  if(sex !== 'male' && sex !== 'female'){ showToast('Choose Male or Female', 'The equation is different for each, and I would rather ask than guess. Or enter your own targets above.'); return; }
  // SANITY FLOOR. These three feed a calorie target the person is asked to eat to, and there was no
  // bound on any of them: a mistyped weight of 7 (or 700) produced a confidently-wrong number with no
  // sign anything was off. Refuse rather than guess — a nonsense target is worse than no target, and this
  // is the same principle as the ED-safe floor two screens away.
  if(!(age >= 13 && age <= 100)){ showToast('Check your age', 'Enter an age between 13 and 100.'); return; }
  if(age < 18){
    const _g = document.getElementById('tdee-goal')?.value || 'maintain';
    if(_g === 'lose'){
      if(typeof showUnderageFuelNote === 'function') showUnderageFuelNote();
      else if(typeof showToast === 'function') showToast('Not one I can set for you', 'A weight-loss target for someone still growing belongs with your GP or a dietitian.');
      return;
    }
  }
  // The maths is right — weight is dispToKg(input) — but the refusal was not: a pounds user who typed
  // 60 under a box labelled (lb) was told "Enter a weight between 30 and 300 kg", a range in a unit the
  // app had just stopped showing them. Same numbers, said in the unit they are standing in.
  if(!(weight >= 30 && weight <= 300)){
    showToast('Check your weight', 'Enter a weight between ' + wFmt(30, {round:0}) + ' and ' + wFmt(300, {round:0}) + '.');
    return; }
  if(!(height >= 120 && height <= 230)){ showToast('Check your height', 'Enter a height between 120 and 230 cm.'); return; }
  // Persisted only now, after every bound has passed — a refused calculation stores nothing. It has to
  // stay ABOVE _calFloor() below, which reads userSex(), so a first-time woman gets her own floor.
  if(!_storedSex){ try{ ls('totry_sex', sex); }catch(_){} }
  const activity=parseFloat(document.getElementById('tdee-activity')?.value||1.55);
  const goal=document.getElementById('tdee-goal')?.value||'maintain';
// Mifflin-St Jeor equation
  let bmr;
  if(sex==='male') bmr=10*weight+6.25*height-5*age+5;
  else bmr=10*weight+6.25*height-5*age-161;
  const tdee=Math.round(bmr*activity);
  const targets={
    lose: {cal:tdee-500, pro:Math.round(weight*2.2), label:'Fat loss (-500 cal deficit)'},
    maintain: {cal:tdee, pro:Math.round(weight*1.8), label:'Maintenance'},
    gain: {cal:tdee+300, pro:Math.round(weight*2.4), label:'Muscle gain (+300 cal surplus)'},
  };
  const t=targets[goal];
  // Apply the SAME floor the adaptive path applies. Without this, calcTDEE persisted a sub-floor deficit
  // to totry_nut_goals and totry_nut_macros and nothing ever corrected it.
  try{
    const _fl=_calFloor();
    if(t && t.cal > 0 && t.cal < _fl){ t.cal = _fl; t.label = (t.label||'') + ' \u2014 held at a safe floor'; }
  }catch(_){}
  
  // Save TDEE inputs so PT layer can adjust later
  ls('totry_tdee_data', {age, weight, height, sex, activity, goal, tdee, ts: new Date().toISOString()});
  ls('totry_calorie_goal_type', goal);
  
  // Carbs & fat targets — derived so all four macros SUM to the calorie goal (fat ≈30% of the
  // calories left after protein, carbs take the rest). Shared with the manual-goal path via
  // withDerivedMacros so the two never disagree. (Was a 0.45/0.35 split summing to only 80% of
  // calories — the macros silently undershot the target by ~14%.)
  const _dm = withDerivedMacros({cal: t.cal, pro: t.pro});
  const carbsG = _dm.carb;
  const fatG = _dm.fat;
  // Save the targets immediately — ALL four macros so the top display reflects them
  ls('totry_nut_goals', {cal: t.cal, pro: t.pro, carb: carbsG, fat: fatG, _ts: Date.now()});
  ls('totry_nut_macros', {cal: t.cal, pro: t.pro, carb: carbsG, fat: fatG, _ts: Date.now()});
  // Refresh the progress display at the top so the new goals show right away
  if(typeof renderNutritionLog === 'function') renderNutritionLog();
  if(typeof prefillNutGoals === 'function') prefillNutGoals();
  const res=document.getElementById('tdee-result');
  if(res){
    res.style.display='block';
    // NUMBERS OFF REACHES HERE TOO — and the app ROUTES them here: with no targets set, the setup
    // nudge offers "Set a real one", which opens this calculator. It then printed her calorie target,
    // her protein, carbs and fat, and a paragraph naming the size of her deficit. The targets are
    // still calculated and still saved above (that is what makes the rest of the app work); she just
    // does not have to look at them, which is the whole promise.
    if(typeof nutGentle === 'function' && nutGentle()){
      res.innerHTML =
        '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px">Your targets are set</div>' +
        '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.7">Worked out from what you told me and saved. You have numbers turned off, so I will keep them to myself \u2014 the app will use them quietly to tell you whether a day was light, steady or full.</div>' +
        '<div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.6;margin-top:10px;font-style:italic">You can see them any time in Settings if you ever want to.</div>';
      return;
    }
    res.innerHTML='<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px">'+t.label+'</div>'+
      '<div class="macro-grid" style="margin-bottom:10px">'+
      '<div class="macro-met"><div class="mm-l">Calories</div><div class="mm-v cal">'+t.cal+'</div></div>'+
      '<div class="macro-met"><div class="mm-l">Protein</div><div class="mm-v pro">'+t.pro+'g</div></div>'+
      '<div class="macro-met"><div class="mm-l">Carbs</div><div class="mm-v carb">'+carbsG+'g</div></div>'+
      '<div class="macro-met"><div class="mm-l">Fat</div><div class="mm-v fat">'+fatG+'g</div></div>'+
      '</div>'+
      (function(){
        if(goal === 'maintain') return '';
        const verb = goal === 'lose' ? 'fat loss' : 'building muscle';
        const dir = goal === 'lose' ? 'deficit' : 'surplus';
        const amt = goal === 'lose' ? '500' : '300';
        let h = '<div style="background:var(--bg3);border-radius:var(--rm);padding:14px;margin-bottom:8px;text-align:left">';
        h += '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px">What ' + verb + ' actually asks of you</div>';
        h += '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.65">Your target sits at a <b>' + amt + '-calorie ' + dir + '</b> each day. In real terms: ';
        if(goal === 'lose'){ h += 'hitting your protein (' + t.pro + 'g) keeps muscle while the fat comes off, and the deficit is small on purpose \u2014 sustainable beats fast. Progress shows over weeks, not days, and the scale will bounce around from water and food. What matters is the <b>direction over a month</b>, not any single morning.'; }
        else { h += 'the surplus is deliberately small so most of what you gain is muscle, not fat. You\u2019ll need to <b>train hard and progress the weights</b> for it to go where you want, and hit your protein (' + t.pro + 'g) consistently. Gaining is slow \u2014 a little each month \u2014 and the scale moving up is part of the deal.'; }
        h += '</div><div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.6;margin-top:10px;font-style:italic">This is the work, not a promise. Life happens \u2014 weeks you fall short aren\u2019t failure, they\u2019re part of it. Keep coming back. The least you can do is try.</div></div>';
        return h;
      })()+
      "<div style=\"background:var(--gr-bg);border-radius:var(--rs);padding:10px;font-size:var(--t-sm);color:var(--gr);text-align:center;margin-bottom:8px\">&#10003; Saved as your daily targets</div>" + 
      (function(){
        // Apple Watch goal helper. Their Watch "Move" ring tracks ACTIVE calories (on top of the
        // calories the body burns at rest). We derive a sensible active-calorie target from the
        // gap between their full TDEE and their resting burn (BMR), nudged by their goal, plus a
        // standard Exercise-minutes target. These are starting points, not medical targets.
        try{
          const restBurn = Math.round(bmr);
          let activeTarget = Math.max(250, Math.round(tdee - restBurn)); // the "moving" portion of the day
          if(goal === 'lose') activeTarget = Math.round(activeTarget * 1.15); // a touch higher to support the deficit
          if(goal === 'gain') activeTarget = Math.round(activeTarget * 0.9);  // a touch lower so the surplus isn't eaten by cardio
          activeTarget = Math.round(activeTarget/10)*10;
          const exerciseMin = goal === 'lose' ? 45 : 30;
          return "<div style=\"background:var(--bg3);border-radius:var(--rs);padding:12px;margin-bottom:8px\">"+
            "<div style=\"font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px\">"+svgIcon('clock',13)+" Apple Watch goals to set</div>"+
            "<div style=\"display:flex;justify-content:space-between;font-size:var(--t-base);color:var(--tx);margin-bottom:5px\"><span>Move (active calories)</span><b>"+activeTarget+" cal</b></div>"+
            "<div style=\"display:flex;justify-content:space-between;font-size:var(--t-base);color:var(--tx);margin-bottom:5px\"><span>Exercise</span><b>"+exerciseMin+" min</b></div>"+
            "<div style=\"display:flex;justify-content:space-between;font-size:var(--t-base);color:var(--tx);margin-bottom:10px\"><span>Stand</span><b>12 hrs</b></div>"+
            "<div style=\"font-size:var(--t-cap);color:var(--tx3);line-height:1.55\">On your iPhone: <b>Fitness app &rarr; your profile &rarr; Change Goals</b>. \u201CMove\u201D is the active calories you burn above resting \u2014 it does <i>not</i> include the ~"+restBurn+" cal your body uses at rest. So a full day \u2248 "+restBurn+" resting + "+activeTarget+" active &asymp; "+(restBurn+activeTarget)+" total burned, which lines up with your "+tdee+"-cal maintenance.</div>"+
          "</div>";
        }catch(e){ return ''; }
      })() +
"<button class=\"btn\" onclick=\"document.getElementById(&apos;tdee-result&apos;).style.display=&apos;none&apos;\">Got it</button>";
  }
  ls('totry_height',height);
  renderNutritionLog();
  haptic('success');
  // Same duty-of-care check as the manual goal path
  if(t.cal > 0 && t.cal <= _calFloor()){   // was a hardcoded 1200 — a man below his own 1500 floor got no warning at all
    setTimeout(() => { if(typeof showLowCalorieCare==='function') showLowCalorieCare(); }, 600);
  }
}
// Ensures a goals object has sensible carb/fat targets derived from cal + protein when missing,
// so the macro legend never shows 0g for a real calorie goal. Pure; returns a new object.
function withDerivedMacros(g){
  if(!g || !g.cal) return g || {};
  const out = Object.assign({}, g);
  const pro = out.pro || 0;
  if(out.carb==null || out.fat==null || (out.carb===0 && out.fat===0)){
    const remain = Math.max(0, out.cal - pro*4);
    if(out.fat==null || out.fat===0) out.fat = Math.round((remain*0.30)/9);
    const fatCal = (out.fat||0)*9;
    if(out.carb==null || out.carb===0) out.carb = Math.round(Math.max(0, remain - fatCal)/4);
  }
  return out;
}



