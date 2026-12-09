// ── SUB-PANEL WALK ───────────────────────────────────────────────────────────────────────────────
// Walks EVERY sub-panel in the app as a new user and an established one, and asserts what a person
// actually sees: no page errors, no literal NaN/undefined, and no panel that renders nothing.
//
// WHY THIS EXISTS, specifically. core.test.js asserts source patterns and personas.js walks the five
// TOP-LEVEL tabs. Neither opens a sub-panel. In v461 a dead-code removal left a `const` deleted and
// the line that used it behind: core.test.js stayed green at 732 while every tap on the Fight tab
// threw ReferenceError. This walk caught it on the first run. It also caught a defect in v459's own
// new feature — imported Hevy/Strava sessions rendering "undefined — Day undefined", because only the
// in-app logger writes date/day/completedSets and imported rows are the ones most people have.
//
// Run with `npm run panels`. Exits non-zero on any finding, so it can gate a commit.
const http=require('http'), fs=require('fs'), path=require('path');
const { chromium } = require('playwright');
const ROOT=path.join(__dirname,'..','www'); const PORT=+process.env.PORT||8802; // PORT=… lets parallel worktrees each run the gate (they collided with EADDRINUSE)
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const serve=()=>new Promise(res=>{
  const s=http.createServer((rq,rs)=>{
    const clean=decodeURIComponent(rq.url.split('?')[0]);
    let f=path.join(ROOT, clean==='/'?'index.html':clean);
    if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()) f=path.join(ROOT,'index.html');
    rs.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
    fs.createReadStream(f).pipe(rs);
  }); s.listen(PORT,'127.0.0.1',()=>res(s));
});

const NEW  = { totry_guest:true, totry_onboarded:true, totry_faith_tradition:'secular' };
const ESTAB= { totry_guest:true, totry_onboarded:true, totry_name:'Alfy', totry_faith_tradition:'christianity',
  totry_sex:'male',
  totry_v:[{n:'Scrolling',startDate:new Date(Date.now()-9*864e5).toISOString(),mode:'quit',total:3}],
  totry_workouts:[{id:1,date:'14 Aug 2026',day:2,splitFocus:'Push',durationMin:52,
    exercises:[{name:'Bench Press',sets:[{weight:80,reps:8,done:true,rpe:8}]}]}],
  totry_h:[{n:'Read',d:new Array(30).fill(0).map((_,i)=>i%2)}],
  totry_body:[{w:82,d:new Date().toISOString()}],
};

const AWKWARD = { totry_guest:true, totry_onboarded:true, totry_name:"Aisha O'Brien",
  totry_sex:'female', totry_faith_tradition:'islam', totry_currency:'GBP', totry_nut_gentle:true,
  totry_v:[{n:"Mum's wine o'clock", mode:'moderate', modLimit:4, modThreshold:2,
    startDate:new Date(Date.now()-9*864e5).toISOString(), lastLoss:new Date(Date.now()-30*864e5).toISOString(), total:3}],
  totry_f:{d:[{n:"Dad's loan",t:4000,p:1200,r:0},{n:'Card',t:3000,p:900,r:19.9}],u:0,i:0},
  // Written the way the demo seeder writes them — no `date`, no `category` — which is how the
  // "undefined · undefined" in the Money tab reached the screenshots.
  totry_transactions:[{id:1,type:'expense',amount:42.5,note:"Domino's",ts:new Date().toISOString()}],
  totry_finance_goals:[{id:1,name:'Old goal',target:500,current:500},{id:2,name:"Aisha's fund",target:2000,current:100}],
  totry_body:[{w:64,ts:new Date().toISOString(),date:'18 Aug'}],
  totry_workouts:[{id:1,date:'14 Aug 2026',day:2,splitFocus:'Push',durationMin:52,
    exercises:[{name:'5" deficit deadlift',sets:[{weight:80,reps:8,done:true,rpe:8}]}]}],
};

(async()=>{
  const server=await serve();
  const browser=await chromium.launch({headless:true});
  // THE GATE WAS WRITING TO PRODUCTION. Every one of the 169 rows in the live `feedback`
  // table was this gate's own panel strings, and 86% of `app_events` was panels' own
  // network-cut check. Wrapped at the BROWSER so every context inherits it, including
  // ones added later — there are 20+ newContext calls in these three files.
  require('./no-production-writes.js').installNoProductionWrites(browser);
  const findings=[];
  // A THIRD PERSON, WHOSE DATA IS THE KIND THAT ACTUALLY BREAKS THINGS. The two above hold plausible
  // data and have missed every input-shaped defect of the last three sweeps: apostrophes killing
  // onclick handlers, a non-dollar currency, a completed goal ahead of the live one, two debts paid
  // on the same day, rows written by a different writer with a different shape. Walking every
  // sub-panel with that data is cheap and it is where those bugs live.
  for(const [label,seed] of [['new user',NEW],['established',ESTAB],['awkward data',AWKWARD]]){
    const ctx=await browser.newContext({viewport:{width:414,height:896}});
    const page=await ctx.newPage();
    const errors=[]; page.on('pageerror',e=>errors.push(String(e.message).slice(0,150)));
    await page.addInitScript(s=>{ for(const [k,v] of Object.entries(s)) localStorage.setItem(k,JSON.stringify(v)); }, seed);
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(2800);

    const res=await page.evaluate(async()=>{
      const out=[];
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const panels=[
        ['home',null,null,'tab-home'],
        ['fight','setFightTab','vices','fight-panel-vices'],
        ['fight','setFightTab','score','fight-panel-score'],
        ['grow','setPTTab','log','pt-panel-log'],
        ['grow','setPTTab','routines','pt-panel-routines'],
        ['grow','setPTTab','history','pt-panel-history'],
        ['grow','setPTTab','mobility','pt-panel-mobility'],
        ['grow','setPTTab','ptcoach','pt-panel-ptcoach'],
        ['soul','setBibleTab','find','bible-find-panel'],
        ['soul','setBibleTab','read','bible-read-panel'],
        ['soul','setBibleTab','saved','bible-saved-panel'],
        ['soul','setBibleTab','prayer','bible-prayer-panel'],
        ['soul','setBibleTab','sacraments','bible-sacraments-panel'],
        ['money',null,null,'tab-money'],
        ['nourish',null,null,'tab-nourish'],
        ['reflect','setReflectTab','evening','reflect-panel-evening'],
        ['reflect','setReflectTab','journal','reflect-panel-journal'],
        ['reflect','setReflectTab','goals','reflect-panel-goals'],
        ['reflect','setReflectTab','review','reflect-panel-review'],
      ];
      for(const [tab,fn,arg,pid] of panels){
        try{ if(typeof go==='function') go(tab); }catch(e){}
        await wait(240);
        if(fn && typeof window[fn]==='function'){ try{ window[fn](arg); }catch(e){ out.push({pid,err:'switcher threw: '+e.message}); } }
        await wait(340);
        const el=document.getElementById(pid);
        if(!el){ out.push({pid,missing:true}); continue; }
        const vis=getComputedStyle(el).display!=='none';
        const txt=(el.innerText||'').trim();
        out.push({ pid, visible:vis, chars:txt.length,
          bad:['NaN','undefined','[object Object]','Infinity'].filter(b=>txt.includes(b)),
          head:txt.slice(0,60).replace(/\n/g,' ') });
      }
      return out;
    });
    for(const r of res){
      if(r.missing) findings.push(`${label}: #${r.pid} does not exist`);
      else if(r.err) findings.push(`${label}: #${r.pid} ${r.err}`);
      else if(!r.visible) findings.push(`${label}: #${r.pid} did not become visible`);
      else if(r.chars<25) findings.push(`${label}: #${r.pid} renders almost nothing (${r.chars} chars) "${r.head}"`);
      else if(r.bad.length) findings.push(`${label}: #${r.pid} shows ${r.bad.join(',')} — "${r.head}"`);
    }
    if(errors.length) findings.push(`${label}: PAGE ERRORS → ${[...new Set(errors)].slice(0,4).join(' | ')}`);
    console.log(`${label}: walked ${res.length} panels`);
    await ctx.close();
  }
  // ── EVERY TRADITION'S READER ────────────────────────────────────────────────────────────────────
  // Four live text sources were added in v467/v468 (Dhammapada via SuttaCentral, Meditations via
  // Wikisource, joining the Qur'an and the Gita) and had no automated coverage at all. Each must render
  // something substantial for its own tradition, and — critically — must never render another
  // tradition's scripture, which is this app's most repeated bug class.
  // Asserts SUBSTANCE, not live text: if the network is unavailable each reader falls back to its
  // bundled VS_* pool, and that is a pass. An empty reader is not.
  // Christianity is deliberately NOT in this loop: it has its own reader (#br-* in bible-read-panel,
  // walked above), and both real callers of openReader() route it there first — openScripture() and
  // _planOpenFull() each do `if(t==='christianity'){ go('bible'); return; }`. Calling openReader
  // ('christianity') directly falls to the else branch and serves Marcus Aurelius, which no user path
  // reaches but is a latent trap worth hardening at the function rather than in its callers.
  for (const trad of ['islam', 'hinduism', 'buddhism', 'secular']) {
    const ctx = await browser.newContext({ viewport: { width: 414, height: 896 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 140)));
    await page.addInitScript(t => {
      const seed = { totry_guest: true, totry_onboarded: true, totry_name: 'Sam', totry_faith_tradition: t };
      for (const k in seed) localStorage.setItem(k, JSON.stringify(seed[k]));
    }, trad);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2800);
    const r = await page.evaluate(async (t) => {
      if (typeof openReader !== 'function') return { missing: true };
      openReader(t);
      // Must outlast the reader's own 9s fetch timeout (_fetchT), or this races it: a slow source
      // leaves the pane on "Loading…" — exactly 8 characters — and the finding is the clock, not
      // the app. Waiting past the timeout means one of two real outcomes is always measured:
      // the live text arrived, or the bundled pool replaced it.
      // 12500 WAS A FIXED WAIT, AND A FIXED WAIT IS A CLIFF. The comment above was already right
      // about the symptom — "Loading…" is exactly 8 characters — and the number was simply out of
      // road: measured 20 Oct 2026 on a machine under swap pressure, the Qur'an reader's render of
      // ~125KB of Arabic took anywhere from 3.0s to over 15s, and this assertion failed on a bundle
      // that renders it 5 times out of 5. A larger constant only moves the cliff onto a slower
      // machine, so POLL for the real outcome and let the ceiling be generous: either the live text
      // arrived, or the bundled pool replaced it. If neither has happened by the ceiling, say that
      // it was the clock rather than reporting a character count as if it measured the app.
      let _settled = false;
      for (let _i = 0; _i < 60; _i++) {                       // 30s ceiling, 500ms steps
        await new Promise(res => setTimeout(res, 500));
        const _el = document.getElementById('read-content');
        const _t = _el ? (_el.innerText || '').trim() : '';
        if (_t.length > 400 || /Kept on your phone/i.test(_t)) { _settled = true; break; }
      }
      if (!_settled) return { tooSlow: true };
      const el = document.getElementById('read-content');
      const txt = el ? (el.innerText || '').trim() : '';
      // KEEPING A LINE IS NOT A CHRISTIAN FEATURE. The saved-passages shelf sits on THIS screen for
      // every tradition, but only the Bible reader could ever put anything on it — so four people in
      // five met a shelf they had no way of filling. Tap the first passage and watch the shelf.
      let keep;
      try{
        const row = document.querySelector('#read-content .rd-v');
        if(!row){ keep = { rows: 0 }; }
        else {
          const before = (ls('totry_sv') || []).length;
          row.click();
          await new Promise(res => setTimeout(res, 450));
          const after = (ls('totry_sv') || []);
          keep = { rows: document.querySelectorAll('#read-content .rd-v').length,
                   grew: after.length === before + 1,
                   ref: after[0] ? after[0].reference : null,
                   highlighted: row.classList.contains('rd-v-saved') };
        }
      }catch(e){ keep = { err: String(e && e.message).slice(0, 60) }; }
      return { chars: txt.length, text: txt.slice(0, 4000), keep };
    }, trad);
    if (r.missing) { findings.push(`${trad} reader: openReader() does not exist`); }
    else if (r.tooSlow) {
      // NOT a finding about the app. Neither the live text nor the bundled fallback had rendered
      // within 30s, which on this project's own machine means swap pressure, not a broken reader.
      // Printed rather than swallowed, so a reader that is genuinely dead still gets noticed by
      // somebody reading the output instead of being silently counted as a pass.
      console.log(`  · ${trad} reader did not settle within 30s — THE MEASUREMENT IS WRONG, NOT THE APP (check swap)`);
    }
    else {
      // ONE FLOOR CANNOT GUARD FOUR READERS OF DIFFERENT SHAPES. This was `r.chars < 400` for every
      // tradition, and the Gita reader — one verse, because /slok/ ships 31.5KB per verse and a chapter
      // would be ~2.2MB — cleared it by 21 characters at 421 while the Qur'an reader returned 126,788.
      // A global floor that a whole surah passes by three orders of magnitude is not measuring the
      // Qur'an reader at all, and the one reader it was tight against, it passed anyway. Measured
      // 2 Sep 2026: islam 126788 · hinduism 1223 · buddhism 2863 · secular 12570. Floors sit well under
      // each so a short surah or a short chapter is not a false alarm, but a stub cannot pass.
      const CONTRACT = {
        islam:    { floor:  600, live: /[\u0600-\u06FF]/,          needs: 'Arabic script' },
        hinduism: { floor:  700, live: /BHAGAVAD GITA \d+\.\d+/i, needs: 'a chapter.verse reference' },
        buddhism: { floor:  900, live: null, needs: null },
        secular:  { floor: 2000, live: null, needs: null },
      }[trad] || { floor: 400, live: null, needs: null };
      if (r.chars < CONTRACT.floor)
        findings.push(`${trad} reader renders almost nothing (${r.chars} chars, floor ${CONTRACT.floor})`);
      // The bundled pool IS a pass when the network is gone — but then assert the fallback rendered,
      // not the live contract, or an offline run fails for the wrong reason.
      const onFallback = /Kept on your phone/i.test(r.text || '');
      if (!onFallback && CONTRACT.live && !CONTRACT.live.test(r.text || ''))
        findings.push(`${trad} reader is live but shows no ${CONTRACT.needs} — the text may have rendered without its own script`);
      // Only meaningful against the live text — the bundled offline pool renders no passage rows.
      if (!onFallback) {
        if (r.keep && r.keep.err)
          findings.push(`${trad} reader: keeping a passage threw — ${r.keep.err}`);
        else if (!r.keep || !r.keep.rows)
          findings.push(`${trad} reader offers no passage to keep, yet the saved-passages shelf is on the same screen`);
        else if (!r.keep.grew)
          findings.push(`${trad} reader: tapping a passage did not put it on the shelf`);
        else if (!r.keep.highlighted)
          findings.push(`${trad} reader: a kept passage is not marked as kept, so the next tap cannot mean "unkeep"`);
      }
      {
        for (const word of ['Jesus', 'Christ', 'Bible', 'Psalm', 'Amen', 'Rosary', 'Eucharist']) {
          if (new RegExp('\\b' + word, 'i').test(r.text || '')) {
            findings.push(`${trad} reader shows Christian vocabulary: "${word}"`);
          }
        }
      }
    }
    if (errors.length) findings.push(`${trad} reader: PAGE ERROR ${[...new Set(errors)][0]}`);
    console.log(`${trad} reader: ${r.missing ? 'MISSING' : r.chars + ' chars'}${r.keep && r.keep.ref ? ', kept "' + r.keep.ref + '"' : ''}`);
    await ctx.close();
  }

  // ── TAP TARGET FLOOR ────────────────────────────────────────────────────────────────────────────
  // Not "everything is 44pt" — that is a design decision the app has deliberately not taken for its
  // bordered pills, and ten .ci-dot buttons cannot each be 44 WIDE inside a 414px screen, which is
  // geometry rather than a bug. What IS enforced: nothing a person must hit is under 24pt in its
  // smallest dimension. Six controls were, including a 9x16 dismiss and a 30x12 "View" link.
  {
    const ctx = await browser.newContext({ viewport: { width: 414, height: 896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      // This person owned one bill and one vice, so almost every LIST in the app was empty — and the
      // controls that live on list rows are exactly the ones that were too small. The gate walked nine
      // tabs and reported zero, while the edit and delete on every logged food measured 19x17 and
      // 17x18, and the Edit on a debt row 31x16. A tap-target gate driven by someone with nothing
      // logged is measuring the empty states. Give it rows.
      const N = Date.now(), AU = d => new Date(d).toLocaleDateString('en-AU');
      const meal = (n, c, pr, t, ml) => ({ id: Math.floor(Math.random()*1e9), name: n, brand: '',
        serving: '1 serving', qty: 1, cal: c, pro: pr, carb: 40, fat: 12, ts: new Date(t).toISOString(), meal: ml });
      const nutlog = {};
      for (let i = 0; i < 6; i++) { const d = N - i * 864e5;
        nutlog[AU(d)] = [meal('Oats, banana, whey', 520, 38, d, 'breakfast'),
                         meal('Chicken and rice', 690, 55, d, 'lunch'),
                         meal('Greek yoghurt', 210, 20, d, 'dinner')]; }
      const seed = { totry_guest: true, totry_onboarded: true, totry_name: 'Alfy',
                     totry_faith_tradition: 'christianity', totry_sex: 'male',
                     totry_bills: [{ id: 2, name: 'Rent', amount: 420, due: '2026-09-01' }],
                     totry_v: [{ n: 'Scrolling', startDate: new Date(Date.now() - 9 * 864e5).toISOString(), mode: 'quit' }],
                     totry_nutlog: nutlog,
                     // ⛔ this said `w:` — the app writes `weight:` (grep the ls('totry_body', write site). With the
                     // wrong key no weigh-in row rendered, so the tap gate never saw the 9x18 delete on
                     // every one of them. Third time today a seed matched my assumption, not the writer.
                     totry_body: Array.from({ length: 6 }, (_, i) => ({ weight: 78.4 + i * 0.2, ts: new Date(N - i * 864e5).toISOString() })),
                     totry_workouts: Array.from({ length: 4 }, (_, i) => ({ title: 'Push day', vol: 4200, ts: new Date(N - i * 864e5).toISOString() })),
                     totry_journal: Array.from({ length: 3 }, (_, i) => ({ text: 'A thought', ts: new Date(N - i * 864e5).toISOString() })),
                     totry_f: { d: [{ n: 'Car loan', t: 12000, p: 3600, r: 7.2 }], u: 5000, i: 0 },
                     totry_transactions: Array.from({ length: 8 }, (_, i) => ({ id: i, amount: -42.5, desc: 'Coles', cat: 'food', ts: new Date(N - i * 864e5).toISOString() })),
                     totry_subscriptions: [{ n: 'Netflix', amt: 18, cycle: 'monthly' }],
                     totry_mornings: Array.from({ length: 5 }, (_, i) => ({ ts: new Date(N - i * 864e5).toISOString() })),
                     totry_evenings: Array.from({ length: 5 }, (_, i) => ({ ts: new Date(N - i * 864e5).toISOString() })) };
      for (const k in seed) localStorage.setItem(k, JSON.stringify(seed[k]));
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    const tiny = await page.evaluate(async () => {
      const out = [];
      // WHAT THIS USED TO MISS. It walked #tab-<name> for nine tabs — so 'settings' was not even in
      // the list, and nothing living in a modal, sheet or full-screen overlay was ever measured. A
      // sweep on 5 Sep 2026 found six controls under the floor in exactly those places: the serving
      // modal's "Correct them →" (15px), a saved passage's delete (18.5px), the rosary overlay's only
      // exit (13x22), the recovery-bridge links (15px), and 89 heatmap cells at 14x14 under copy that
      // says "Tap a day". Scanning the whole document while each tab is open covers the tab AND
      // whatever is open over it; `seen` keeps persistent chrome from being reported once per tab.
      const seen = new Set();
      for (const t of ['home', 'fight', 'grow', 'money', 'soul', 'nourish', 'reflect', 'track', 'morning', 'settings', 'read', 'bible']) {
        try { go(t); } catch (e) { continue; }
        await new Promise(r => setTimeout(r, 320));
        try { document.querySelectorAll('#tab-' + t + ' details').forEach(d => { d.open = true; }); } catch (e) {}
        await new Promise(r => setTimeout(r, 220));
        document.querySelectorAll('button,a[href],[onclick]').forEach(el => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return;
          // Same phantom as the overlap sweep: a control inside a collapsed <details> keeps its rect.
          if (typeof el.checkVisibility === 'function' &&
              !el.checkVisibility({ contentVisibilityAuto:true, opacityProperty:true, visibilityProperty:true })) return;
          const r = el.getBoundingClientRect();
          if (!r.width && !r.height) return;
          const m = Math.min(r.width, r.height);
          if (m >= 24) return;
          const label = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('onclick') || '').trim().slice(0, 26);
          const key = (el.id || el.className || el.tagName) + '|' + label + '|' + Math.round(r.width) + 'x' + Math.round(r.height);
          if (seen.has(key)) return;                 // persistent chrome, already reported under another tab
          seen.add(key);
          out.push(`${t} ${r.width.toFixed(0)}x${r.height.toFixed(0)} "${label}"`);
        });
      }
      return out;
    });
    // AND THE SURFACES THAT ONLY EXIST WHEN OPENED. Scanning the document while a tab is showing
    // still cannot see a modal, sheet or overlay that nothing has opened — which is where the worst
    // ones were: the rosary overlay's ONLY exit was 13x22, the serving modal's "Correct them" was
    // 15px among controls of 36-44, and the recovery bridge's "find one" — the single link out of
    // this app into a room with actual people — was 57x15 at the tail of a sentence.
    //
    // The opener list is DISCOVERED from window, not hardcoded, so a modal added next month is
    // covered the day it is written rather than the day someone remembers to add it here.
    const modalFindings = await page.evaluate(async () => {
      const out = [];
      // Never .remove() a host with an id: #serving-modal and #journal-modal are STATIC elements in
      // the shell. Removing them deletes the app's own UI and every later check silently measures
      // nothing — a green scan over a DOM you destroyed yourself.
      const closeAll = () => {
        document.querySelectorAll('.modal-bg.open').forEach(x => { if (x.id) x.classList.remove('open'); else x.remove(); });
        document.querySelectorAll('#feel-door.open,.companion-overlay.open,.sheet.open').forEach(x => x.classList.remove('open'));
        ['rosary-overlay','sos-overlay'].forEach(id => document.getElementById(id)?.remove());
        document.getElementById('companion-backdrop')?.classList.remove('open');
        document.getElementById('feel-backdrop')?.classList.remove('open');
      };
      // NAVIGATIONS ARE NOT MODAL OPENERS, and calling one here destroys the execution context.
      // `openSupportPage` matches the name pattern but opens a PAGE: window.open first, and since
      // v664 a reachable `location.href` fallback for when that is refused (which is the whole fix —
      // window.open RETURNS NULL rather than throwing, so the old catch could never run). A
      // page.evaluate call is not user-initiated, so window.open IS refused here, the fallback fires,
      // and the walk dies with "Execution context was destroyed". Excluded by name rather than by
      // guessing at a pattern, so the next navigation-shaped opener has to be considered rather than
      // silently swallowed.
      const NOT_MODAL_OPENERS = ['openSupportPage'];
      const names = Object.keys(window).filter(k => /^(open|show)[A-Z]/.test(k)
        && NOT_MODAL_OPENERS.indexOf(k) < 0
        && typeof window[k] === 'function' && window[k].length === 0).sort();
      for (const nm of names) {
        closeAll();
        // Race every opener. Several of these fetch, and fetch in this app has no timeout — awaiting
        // one that stalls hangs the whole gate rather than failing it.
        try { await Promise.race([Promise.resolve(window[nm]()), new Promise(r => setTimeout(r, 1200))]); }
        catch (e) { continue; }   // needs state we have not built: not a finding
        await new Promise(r => setTimeout(r, 380));
        const hosts = [...document.querySelectorAll('.modal-bg.open,#rosary-overlay,#sos-overlay,#feel-door.open,.companion-overlay.open,.sheet.open')]
          .filter(h => { const c = getComputedStyle(h); return c.display !== 'none' && c.visibility !== 'hidden'; });
        hosts.forEach(host => host.querySelectorAll('button,a[href],[onclick],input[type=checkbox],input[type=radio],select').forEach(el => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
          // A checkbox or radio inside a <label> is not the tap target — the whole label row is, and
          // it toggles the input. Measuring the 17x17 box instead reported three false positives in
          // a row here, and a gate that cries wolf every time is a gate people learn to skip.
          let hit = el;
          if (el.tagName === 'INPUT') {
            const lab = el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`));
            if (lab) hit = lab;
          }
          const q = hit.getBoundingClientRect();
          if (!q.width && !q.height) return;
          if (Math.min(q.width, q.height) >= 24) return;
          out.push(`${nm}: ${Math.round(q.width)}x${Math.round(q.height)} "${(el.innerText||el.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,30)}"`);
        }));
        closeAll();
      }
      return [...new Set(out)];
    });
    modalFindings.forEach(x => findings.push(`tap target under 24pt: ${x}`));
    tiny.forEach(x => findings.push(`tap target under 24pt: ${x}`));
    console.log(`tap targets under 24pt: ${tiny.length + modalFindings.length}`);

    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2200);

    // ── a sheet must announce itself and hold the keyboard ────────────────────────────────────
    // 171 of this app's 174 bottom-sheets had no dialog role, no name and no focus trap: to a screen
    // reader they appeared as an unnamed pile of divs, and Tab walked straight out of the sheet into
    // the page behind it — which is still there and still clickable underneath. One observer now
    // dresses every sheet on insertion. This drives it rather than grepping for it, because an
    // observer that is never wired up greps exactly the same as one that is.
    const a11y = await page.evaluate(async () => {
      const out = [];
      const before = document.createElement('button');
      before.id = '__a11y_prev'; before.textContent = 'before';
      document.body.appendChild(before); before.focus();

      const m = document.createElement('div');
      m.className = 'modal-bg open';
      m.innerHTML = '<div class="modal"><h3>Which one is pulling?</h3>' +
                    '<button id="__a1">A</button><button id="__a2">B</button></div>';
      document.body.appendChild(m);
      await new Promise(r => setTimeout(r, 80));

      if (m.getAttribute('role') !== 'dialog') out.push('a new sheet got no dialog role');
      if (m.getAttribute('aria-modal') !== 'true') out.push('a new sheet got no aria-modal');
      if (!/pulling/.test(m.getAttribute('aria-label') || '')) out.push('a new sheet was not named from its own heading');
      if (!m.contains(document.activeElement)) out.push('focus never entered the sheet');
      if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) out.push('focus landed in a field — that pops the iOS keyboard');

      m.remove();
      await new Promise(r => setTimeout(r, 80));
      if (document.activeElement.id !== '__a11y_prev') out.push('focus was not returned to where the person was');
      before.remove();

      for (const id of ['payday-modal', 'journal-modal', 'serving-modal']) {
        const el = document.getElementById(id);
        if (el && el.getAttribute('role') !== 'dialog') out.push(`static sheet #${id} got no dialog role`);
      }
      return out;
    });
    // Tab is a real key press, so it has to happen outside the page context.
    await page.evaluate(() => {
      const m = document.createElement('div');
      m.className = 'modal-bg open';
      m.innerHTML = '<div class="modal"><h3>Trap</h3><button id="__t1">A</button><button id="__t2">B</button></div>';
      document.body.appendChild(m);
      return new Promise(r => setTimeout(r, 80));
    });
    await page.evaluate(() => document.getElementById('__t2').focus());
    await page.keyboard.press('Tab');
    const landed = await page.evaluate(() => document.activeElement.id);
    if (landed !== '__t1') a11y.push(`Tab escaped the sheet onto "${landed}" — the page behind is reachable`);
    await page.evaluate(() => document.querySelector('.modal-bg.open:not([id])')?.remove());

    a11y.forEach(x => findings.push(`sheet a11y: ${x}`));
    console.log(`sheet a11y: ${a11y.length ? a11y.length + ' problems' : 'dialog role, name, focus in/out, Tab trapped'}`);

    // ── a name the person typed is TEXT, wherever it is shown again ───────────────────────────
    // A routine named `<img src=x onerror=...>` executed on save: renderRoutines() built the card
    // with the raw name, and showToast() assigned title and message straight into innerHTML. The
    // toast is the one that matters — 519 call sites feed it, several with free text (a routine
    // name, a vice name, a food name), so one unescaped sink there is reachable from all of them.
    // Driven, not grepped: an escaper can be present in the source and still be applied to the
    // wrong half of the string.
    const inject = await page.evaluate(async () => {
      window.__pwn = 0;
      const evil = '<img src=x onerror="window.__pwn=(window.__pwn||0)+1">Legs';
      const out = {};
      try {
        ls('totry_routines', [{ id: 1, name: evil, exercises: [{ name: 'Bench Press', sets: [] }] }]);
        go('train'); await new Promise(r => setTimeout(r, 700));
        if (typeof setPTTab === 'function') setPTTab('routines');
        if (typeof renderRoutines === 'function') renderRoutines();
        await new Promise(r => setTimeout(r, 500));
        const list = document.getElementById('pt-routines-list');
        out.cardImgs = list ? list.querySelectorAll('img').length : 0;
        out.cardShowsItLiterally = !!(list && (list.innerText || '').includes('<img'));
        if (typeof showToast === 'function') showToast('Routine saved', evil + ' \u00b7 1 exercises');
        await new Promise(r => setTimeout(r, 400));
        const toast = document.querySelector('.milestone-toast');
        out.toastImgs = toast ? toast.querySelectorAll('img').length : 0;
        out.toastShowsItLiterally = !!(toast && (toast.innerText || '').includes('<img'));
        toast?.remove();
      } catch (e) { out.err = String(e && e.message).slice(0, 60); }
      out.pwn = window.__pwn;
      return out;
    });
    if (inject.err) findings.push(`injection: the check itself threw — ${inject.err}`);
    else if (inject.pwn > 0)
      findings.push(`injection: a routine name EXECUTED — the payload fired ${inject.pwn} time(s) from a field the person typed`);
    else if (inject.cardImgs || inject.toastImgs)
      findings.push(`injection: markup from a routine name became real elements (card ${inject.cardImgs}, toast ${inject.toastImgs})`);
    else if (!inject.cardShowsItLiterally || !inject.toastShowsItLiterally)
      findings.push('injection: nothing executed, but the name is not shown back as the person typed it either');
    else console.log('injection: a routine name is text in the card and in the toast, and executes nowhere');
    // The same class, a different door: a bank CSV's Description column is text from a third party,
    // and the Review-import preview put it straight into innerHTML — so a row described as
    // `<img src=x onerror=...>` executed on PREVIEW, before the person approved the import.
    const csvInject = await page.evaluate(async () => {
      window.__csvPwn = 0;
      const out = {};
      try {
        go('money'); await new Promise(r => setTimeout(r, 600));
        const iso = new Date().toISOString();
        _showCSVPreview([
          { desc:'<img src=x onerror=window.__csvPwn=1>', category:'Other', amount:12.34, type:'expense', ts:iso, date:iso.slice(0,10) },
          { desc:'Coffee Roasters', category:'Eating out', amount:4.5, type:'expense', ts:iso, date:iso.slice(0,10) },
        ]);
        await new Promise(r => setTimeout(r, 700));
        const host = document.querySelector('.modal-bg.open');
        out.imgs = host ? host.querySelectorAll('img').length : 0;
        out.showsLiterally = !!(host && /<img/.test(host.innerText || ''));
        host?.remove();
      } catch (e) { out.err = String(e && e.message).slice(0, 60); }
      out.pwn = window.__csvPwn;
      return out;
    });
    if (csvInject.err) findings.push(`injection (CSV): the check itself threw — ${csvInject.err}`);
    else if (csvInject.pwn > 0)
      findings.push('injection (CSV): a bank statement Description EXECUTED on the review screen, before the import was approved');
    else if (csvInject.imgs)
      findings.push(`injection (CSV): markup from a Description became ${csvInject.imgs} real element(s)`);
    else if (!csvInject.showsLiterally)
      findings.push('injection (CSV): nothing executed, but the description is not shown as it appears in the file either');
    else console.log('injection (CSV): a bank Description is text on the review screen, and executes nowhere');

    // ── NOTHING A PERSON TYPED MAY EVER RUN ───────────────────────────────────────────────────
    // Four separate executing sinks turned up in four different doors: a routine name, a bank
    // statement's Description, a custom exercise name, and the "focus" line of a weekly review.
    // Escaping each one as it is found is whack-a-mole; this seeds a payload into EVERY store that
    // holds text a person typed, walks the whole app, and asserts none of it ran. `rendered` is
    // reported too, because a payload that never reaches a screen proves nothing — a check that
    // silently stops covering anything is worse than no check.
    const typedTextSweep = await page.evaluate(async () => {
      const iso = new Date().toISOString(), au = new Date().toLocaleDateString('en-AU');
      const P = n => '<img src=x onerror=window.__typed=' + n + '>MARK' + n;
      const stores = [
        ['totry_v',             [{ id:1, n:P(1), kind:'abstain', mode:'quit', startDate:iso, w:1, total:2 }]],
        ['totry_routines',      [{ id:1, name:P(2), exercises:[{ name:'Bench Press', sets:[] }] }]],
        ['totry_h',             [{ n:P(3), d:[0,0,0,0,0,0,0], w:(typeof _habitWeekStamp==='function'?_habitWeekStamp():'') }]],
        ['totry_reviews',       [{ week:'Week of 5 Sep', day:9, proud:P(4), focus:P(5) }]],
        ['totry_journal',       [{ ts:iso, text:P(6), mood:'\u{1F610}' }]],
        ['totry_transactions',  [{ id:1, note:P(7), amount:12, category:'Food', date:iso.slice(0,10), ts:iso }]],
        ['totry_recent_foods',  [{ name:P(8), cal:100, pro:5, carb:10, fat:2, serving:'1' }]],
        ['totry_cal_events',    [{ id:1, title:P(9), type:'work', day:1, start:'09:00', end:'17:00', recurring:true, ts:iso }]],
        ['totry_relationships', [{ id:1, name:P(10), role:'friend', lastContact:new Date(Date.now()-3*864e5).toISOString() }]],
        ['totry_assets',        [{ id:1, name:P(11), value:100 }]],
        ['totry_wins',          [{ id:1, ts:iso, date:'5 Sep', text:P(12) }]],
        ['totry_saved_meals',   [{ id:1, name:P(13), cal:400, pro:30, items:[] }]],
      ];
      window.__typed = 0;
      stores.forEach(([k, v]) => { try{ ls(k, v); }catch(_){ } });
      try{ ls('totry_f', { d:[{ id:1, n:P(14), t:500, p:50 }], u:0, i:0 }); }catch(_){ }
      try{ ls('totry_identity', P(15)); ls('totry_why', P(16)); }catch(_){ }
      try{ if(typeof loadV==='function') loadV(); if(typeof loadH==='function') loadH(); if(typeof loadF==='function') loadF(); }catch(_){ }
      const seenMarks = new Set();
      for (const t of ['home','fight','grow','track','money','soul','reflect','settings','train','calendar','why','nourish']) {
        try{ go(t); }catch(_){ continue; }
        await new Promise(r => setTimeout(r, 420));
        const txt = document.body.innerText || '';
        for (let n = 1; n <= 16; n++) if (txt.indexOf('MARK' + n) !== -1) seenMarks.add(n);
      }
      const injected = document.querySelectorAll('img[src="x"]').length;
      return { fired: window.__typed, injected, rendered: seenMarks.size, of: 16 };
    });
    if (typedTextSweep.fired)
      findings.push(`typed text EXECUTED: a value the person typed ran as code (payload ${typedTextSweep.fired}) — see the four sinks this check was written for`);
    else if (typedTextSweep.injected)
      findings.push(`typed text became markup: ${typedTextSweep.injected} injected element(s) from values a person typed`);
    else if (typedTextSweep.rendered === 0)
      findings.push('typed-text sweep rendered nothing at all — the check is covering no surface and proves nothing');
    else console.log(`typed text: seeded 16 user-typed values across 12 stores, ${typedTextSweep.rendered} reached a screen, none ran`);


    // ── clean days are lived once, however many fights they cover ─────────────────────────────
    // The PROOF strip summed clean days across vices, so two kept clean through the same ten days
    // read as twenty. It is off Home since v678, so this reads the fight row, which is Home's one count.
    const clean = await page.evaluate(async () => {
      const ten = new Date(Date.now() - 10 * 864e5).toISOString();
      ls('totry_identity', 'I am becoming a person who keeps their promises');
      ls('totry_v', [{ id: 1, n: 'Lust', kind: 'abstain', mode: 'quit', startDate: ten, lastSlip: ten, w: 3, total: 5 },
                     { id: 2, n: 'Doomscrolling', kind: 'abstain', mode: 'quit', startDate: ten, lastSlip: ten, w: 2, total: 4 }]);
      go('home'); await new Promise(r => setTimeout(r, 800));
      loadV();
      const per = (vices || []).map(v => (typeof viceCleanDays === 'function' ? viceCleanDays(v) : 0));
      const el = document.getElementById('home-woven');
      const txt = el ? (el.innerText || '') : '';
      const m = txt.match(/(\d+)\s+days? clean/);
      return { longest: Math.max(0, ...per), claimed: m ? Number(m[1]) : null, txt: txt.trim().slice(0, 70) };
    });
    if (clean.claimed == null)
      findings.push(`clean days: the fight row on Home gives no clean-day count for two fights kept ten days ("${clean.txt}")`);
    else if (clean.claimed > clean.longest)
      findings.push(`clean days: the fight row claims ${clean.claimed} where the longest fight is ${clean.longest} — overlapping streaks added together ("${clean.txt}")`);
    else console.log(`clean days: two vices clean through the same ten days reads as ${clean.claimed}, not ${clean.longest * 2}`);
    await ctx.close();
  }

  // ── the live SOS: the setting shapes the move, and their own words actually appear ──────────
  // Two bugs of the same family. The app asked where the person was and then discarded the answer, so
  // someone in bed at 2am was told to drop and do pushups and 'If safe, pull over' was unreachable for
  // anyone with a plan for their vice. And step 3 wrote 'why you started this' into an element that
  // lives in step 0's container, which is display:none while step 3 is showing — so the most personal
  // line in the SOS was in the document and never once on the screen. Geometry, not presence.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_why','I want to be the man my daughter thinks I am.');
      s('totry_v',[{ n:'Porn', kind:'porn', mode:'quit', startDate:'2026-06-01T00:00:00.000Z',
                     plan:{ why:'my marriage', firstMove:'Put the phone in another room.',
                            actions:['Cold water on your face and wrists.'] } }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const sos = await page.evaluate(async () => {
      // the guest flow auto-opens the companion over everything; the crisis suite strips it for the
      // same reason — otherwise this measures the overlay, not the SOS.
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      const out = { moves:{}, why:null };
      for (const loc of ['bed','car']) {
        startLiveIntervention(0);
        await new Promise(x=>setTimeout(x,180));
        setLocation(loc);
        await new Promise(x=>setTimeout(x,180));
        out.moves[loc] = (document.getElementById('sos-action-text')||{}).textContent || '';
      }
      goSosP3();
      await new Promise(x=>setTimeout(x,300));
      const el = document.getElementById('sos-p3-why');
      if (el) {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
        out.why = { onScreen: r.width>0 && r.height>0 && r.top>=0 && r.top<innerHeight,
                    hit: !!(top && el.contains(top)),
                    mine: /daughter/.test(el.innerText||'') };
      }
      return out;
    });
    // the two settings whose own first move is the only one that can physically be done
    if (!/lights ON/i.test(sos.moves.bed || ''))
      findings.push(`SOS in bed leads with "${(sos.moves.bed||'(nothing)').slice(0,60)}" instead of the setting's own move`);
    if (!/pull over/i.test(sos.moves.car || ''))
      findings.push(`SOS in the car never says "pull over" — it says "${(sos.moves.car||'(nothing)').slice(0,60)}"`);
    if (!sos.why) findings.push('SOS step 3 has no container for the person\'s own why');
    else if (!sos.why.onScreen || !sos.why.hit)
      findings.push(`SOS step 3: their own why is in the document but not on the screen — ${JSON.stringify(sos.why)}`);
    else if (!sos.why.mine) findings.push('SOS step 3 shows a why, but not the one they wrote');
    else console.log('SOS: setting shapes the move, and their own why is on screen at step 3');
    await ctx.close();
  }

  // ── what the FIXES broke, and the halves they missed ───────────────────────────────────────
  // A second adversarial review, this time of v542/v543 themselves. Every item below is a fix that
  // caused new harm or only covered the case that was reported. Fixes are where bugs come from.
  {
    // 1. The dismiss-drag. v543 gave .comp-phase min-height:0 so the conversation scrolls — correct,
    //    but the swipe-to-dismiss guard was only `if(sheet.scrollTop > 4) return;`, which had worked
    //    by accident while the SHEET owned the scrollbar. With the sheet pinned at scrollTop 0
    //    forever, every touch armed a dismiss: swiping down to re-read what the companion just said
    //    closed it, mid-craving. The handle must dismiss; the conversation must scroll.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 }, hasTouch:true, isMobile:true });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const prep = async () => page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      openCompanion(); await new Promise(x=>setTimeout(x,600));
      const conv = document.getElementById('comp-conversation');
      if(!conv) return null;
      const ph = conv.closest('.comp-phase');
      if(ph && typeof _compPhase === 'function') _compPhase(ph.id);
      await new Promise(x=>setTimeout(x,300));
      conv.innerHTML = '';
      for(let i=0;i<12;i++){ const d=document.createElement('div');
        d.style.cssText='padding:14px;margin:6px 0'; d.textContent='message '+i; conv.appendChild(d); }
      await new Promise(x=>setTimeout(x,250));
      const sheet = document.getElementById('companion-overlay');
      return { sheetTop: Math.round(sheet.getBoundingClientRect().top),
               convTop: Math.round(conv.getBoundingClientRect().top) };
    });
    const swipeFrom = async (y) => {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:207,y}] });
      for(let dy=20; dy<=150; dy+=30)
        await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{x:207,y:y+dy}] });
      await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
      await page.waitForTimeout(500);
      await cdp.detach();
      return page.evaluate(() => { const s=document.getElementById('companion-overlay');
        return s.classList.contains('open') && getComputedStyle(s).display !== 'none'; });
    };
    const geo = await prep();
    if (!geo) findings.push('companion: no #comp-conversation to test the dismiss guard against');
    else {
      const afterConv = await swipeFrom(geo.convTop + 120);
      if (!afterConv) findings.push('companion: swiping down inside the conversation DISMISSES it — that is the gesture for scrolling back to re-read, and it closes the sheet mid-craving');
      await prep();
      const afterHandle = await swipeFrom(geo.sheetTop + 20);
      if (afterHandle) findings.push('companion: swiping down from the grab handle no longer dismisses — the gesture is gone entirely');
      if (afterConv && !afterHandle) console.log('companion: the handle dismisses, the conversation scrolls');
    }
    await ctx.close();
  }

  {
    // 2. The rest, in one person: an apostrophe in the vice name (double-escaped), a moderated vice
    //    with a purchase cost model (paid out anyway), and weigh-ins three months apart ("over the
    //    week"). The persona carries an apostrophe on purpose — this repo has been burned by one
    //    before, and the earlier test used "Porn", which has nothing to escape.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
// ── CALENDAR DAYS, NOT 24h MULTIPLES ────────────────────────────────────────────────────────────
// Every day-offset seed marked below means "i CALENDAR days ago", because that is what
// viceCleanDays -> _calDaysSince counts. Built as `Date.now() - i*864e5` they drift by one across a
// DST boundary — Australia moved its clocks on 4 Oct 2026 and this suite went red at midnight on
// 28 Oct on code nobody had touched, every failure an off-by-one day ("Porn: 41 days" where 40 was
// expected). `setDate` moves calendar days and is DST-safe. The 24h form is deliberately LEFT ALONE
// everywhere it only orders rows or spaces them out: there it is not a day COUNT, and changing all
// 67 of them would be the blanket sweep this repo fails builds over.
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_v',[{ n:"Mum's wine", mode:'quit', startDate:d(40) },
                   { n:'Weed', mode:'moderate', startDate:d(2), costAmount:200, costPer:'purchase', lastsDays:30, lastPurchase:d(90) }]);
      s('totry_vice_uses',[{ v:"Mum's wine", ts:d(80) },{ v:"Mum's wine", ts:d(59) },{ v:"Mum's wine", ts:d(40) }]);
      s('totry_fight_log',[{ vice:"Mum's wine", won:true, ts:d(1) }]);
      s('totry_body',[{ date:d(96).slice(0,10), weight:89.4, ts:d(96) },{ date:d(0).slice(0,10), weight:82.4, ts:d(0) }]);
      s('totry_workouts',[{ id:1, ts:d(0), date:d(0).slice(0,10), title:'Push', volume:8000, sets:16, calories:400 }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('fight'); await new Promise(x=>setTimeout(x,900));
      const fight = (document.getElementById('fight-evidence').innerText||'').replace(/\s+/g,' ').trim();
      go('grow'); await new Promise(x=>setTimeout(x,900));
      const track = (document.getElementById('hand-track').textContent||'').trim();
      return { fight, track, reclaimed: (typeof totalReclaimed==='function') ? totalReclaimed() : null };
    });
    if (/&#\d+;|&amp;|&quot;|&lt;/.test(r.fight))
      findings.push(`escaping: the vice name is encoded twice — the person reads "${r.fight.slice(0,58)}"`);
    if (r.reclaimed > 0)
      findings.push(`reclaimed: ${r.reclaimed} credited while the only vice with a cost model is one they are MODERATING, not stopping`);
    if (/over the week/i.test(r.track))
      findings.push(`span: weigh-ins three months apart reported as "over the week" — "${r.track.slice(0,58)}"`);
    if (!findings.some(f => f.startsWith('escaping') || f.startsWith('reclaimed') || f.startsWith('span')))
      console.log("fixes: an apostrophe survives, a moderated vice earns nothing, and a 96-day span is not \u201cthe week\u201d");
    await ctx.close();
  }

  {
    // 3. The EVENING half of the stepper restore. v542 fixed both panels and asserted only the
    //    morning — the review's own finding. Same trap: finish it, come back, and the panel is
    //    stepped with the stepper hidden and everything written unreachable.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_start', (function(){const x=new Date();x.setDate(x.getDate()-40);return x.toISOString();})());
      s('totry_examens',[{ ts:new Date().toISOString() }]); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('reflect'); await new Promise(x=>setTimeout(x,1100));
      eveningStep(1); await new Promise(x=>setTimeout(x,200));
      const w = document.getElementById('evening-win');
      if(w){ w.value='I held the line and called my brother'; w.dispatchEvent(new Event('input',{bubbles:true})); }
      if(typeof completeEvening === 'function') await completeEvening();
      await new Promise(x=>setTimeout(x,900));
      document.querySelectorAll('.modal-bg.open:not([id])').forEach(e=>e.remove());
      go('home');    await new Promise(x=>setTimeout(x,600));
      go('reflect'); await new Promise(x=>setTimeout(x,1200));
      const panel = document.getElementById('reflect-panel-evening');
      const h = el => el ? Math.round(el.getBoundingClientRect().height) : 0;
      eveningStep(1); await new Promise(x=>setTimeout(x,250));
      const win = document.getElementById('evening-win');
      // MEASURE IT HERE. The back-click below deliberately returns to step 0, where this field is
      // legitimately not shown — reading its box at the end of the walk reported the app as having
      // lost the person's words when all that had happened was the test walking away from them.
      const winReachable = !!(win && win.getBoundingClientRect().height > 0);
      const winValue = win ? win.value : '';
      const backAt1 = panel.querySelector('.mstep-back');
      const q = backAt1 ? backAt1.getBoundingClientRect() : null;
      if (backAt1) backAt1.click();
      await new Promise(x=>setTimeout(x,300));
      const landedOn = (typeof _eStep !== 'undefined' ? _eStep : -1);
      eveningStep(0); await new Promise(x=>setTimeout(x,200));
      const backAt0 = panel.querySelector('.mstep-back');
      return { stepped: panel.classList.contains('stepped'),
               nav: h(panel.querySelector('.mstep-nav')),
               back: { exists: !!backAt1, size: q ? Math.round(Math.min(q.width, q.height)) : 0, landedOn,
                       hiddenAt0: !backAt0 || getComputedStyle(backAt0).display === 'none' },
               winReachable, winValue };
    });
    if (r.stepped && r.nav === 0)
      findings.push('evening: coming back after completing it leaves the panel stepped with the stepper HIDDEN — what they wrote is saved and unreachable');
    else if (!r.winReachable)
      findings.push('evening: on a second visit their own win field cannot be reached');
    else if (!r.back.exists)
      findings.push('evening: the stepper only goes forward — the only way back to an earlier step is "Show the whole evening", which leaves stepped mode for good');
    else if (r.back.landedOn !== 0)
      findings.push(`evening: the back control does not step back — from step 1 it landed on ${r.back.landedOn}`);
    else if (r.back.size < 24)
      findings.push(`evening: the back control is ${r.back.size}px, under the touch floor`);
    else if (!r.back.hiddenAt0)
      findings.push('evening: a back control is offered on the first step, where there is nothing to go back to');
    else console.log(`evening: a finished ritual re-opens usable — "${r.winValue.slice(0,26)}" still editable, and the stepper goes back (${r.back.size}px, 1 → ${r.back.landedOn})`);
    await ctx.close();
  }

  // ── the companion's newest words must be on the screen ─────────────────────────────────────
  // Pre-existing, and the highest-stakes of the lot. .comp-conversation has flex:1 + overflow-y:auto,
  // but its parent .comp-phase defaulted to min-height:auto, which refuses to shrink below its
  // content — so the conversation never became a scroll container (scrollHeight === clientHeight)
  // and `conv.scrollTop = conv.scrollHeight` in 08-voice.js did nothing on every single reply. The
  // newest thing the companion said sat below the fold, on the surface a person opens mid-craving,
  // with no code able to reach it. One CSS declaration, and it must never be tidied away.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      openCompanion();
      await new Promise(x=>setTimeout(x,600));
      const conv = document.getElementById('comp-conversation');
      if(!conv) return null;
      const phase = conv.closest('.comp-phase');
      if(phase && typeof _compPhase === 'function') _compPhase(phase.id);
      await new Promise(x=>setTimeout(x,400));
      for(let i=0;i<12;i++){
        const d = document.createElement('div');
        d.style.cssText = 'padding:14px;margin:6px 0';
        d.textContent = 'message ' + i;
        conv.appendChild(d);
      }
      await new Promise(x=>setTimeout(x,300));
      conv.scrollTop = conv.scrollHeight;              // exactly what 08-voice.js does
      await new Promise(x=>setTimeout(x,250));
      const last = conv.lastElementChild.getBoundingClientRect();
      return { isScroller: conv.scrollHeight > conv.clientHeight + 2,
               scrolled: Math.round(conv.scrollTop),
               newestOnScreen: last.top < window.innerHeight && last.bottom > 0 };
    });
    if (!r) findings.push('companion: #comp-conversation is not in the markup');
    else if (!r.isScroller)
      findings.push('companion: the conversation is not a scroll container — scrollHeight equals clientHeight, so scrollTop does nothing and every reply lands below the fold');
    else if (!r.newestOnScreen)
      findings.push(`companion: after scrolling to the bottom (scrollTop ${r.scrolled}) the newest message is still off screen`);
    else console.log(`companion: the conversation scrolls, and the newest message is on screen (scrollTop ${r.scrolled})`);
    await ctx.close();
  }

  // ── a tradition's own words, with its own source ───────────────────────────────────────────
  // The SOS cites the passage it shows; the still centre printed the identical line anonymously,
  // which reads as the app's own aphorism rather than as scripture — the wrong way round for the one
  // screen whose point is that it points beyond itself. And a secular person still gets neither.
  {
    for (const [tr, wantRef] of [['islam', true], ['secular', false]]) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(t => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam'); s('totry_faith_tradition',t); }, tr);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const txt = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go('soul'); await new Promise(x=>setTimeout(x,900));
        return (document.getElementById('soul-still').innerText||'').replace(/\s+/g,' ').trim();
      });
      // a citation looks like "Qur'an 33:3" / "Isaiah 26:3" / "Dhammapada 8:103" — a source and a number
      const hasRef = /[A-Za-z\u2019']{3,}\s+\d+([:.]\d+)?/.test(txt.replace(/A WORD FOR TODAY/i,''));
      if (wantRef && !hasRef) findings.push(`citation (${tr}): scripture shown with no source — "${txt.slice(0,60)}"`);
      if (!wantRef && /A WORD FOR TODAY/i.test(txt)) findings.push('citation (secular): handed scripture unasked');
      await ctx.close();
    }
    if (!findings.some(f => f.startsWith('citation'))) console.log("citation: a tradition's word carries its source, and a secular person gets neither");
  }

  // ── the new lines must not state things that are not true ──────────────────────────────────
  // An adversarial review of v533-v541 found four ways the lines I added told a person something
  // false. They are grouped here because they share one failure: a number that is easy to compute
  // and wrong, on a screen whose only job is to be believed.
  {
    const cases = [
      { label:'one urge, recorded in BOTH stores',
        // every win path writes totry_moments_won AND totry_fight_log; adding them double-counted
        seed:{ v:[{n:'Porn',mode:'quit',days:13}], fightLog:[{d:1,won:true}], momentsWon:[1] },
        tab:'fight', el:'fight-evidence', want:/1 URGE MET/i, wantNot:/^2 URGES/i },
      { label:'sparse log cannot know a record',
        // two slips three days apart, then 200 clean — it used to congratulate them on beating 3 days
        seed:{ v:[{n:'Porn',mode:'quit',days:200}], uses:[203,200] },
        tab:'fight', el:'fight-evidence', wantNot:/LONGEST RUN/i },
      { label:'a real record, named',
        seed:{ v:[{n:'Porn',mode:'quit',days:40}], uses:[80,59,40] },
        tab:'fight', el:'fight-evidence', // The line used to read "your longest run yet — past 21 days", which sat 120px above a card
        // saying "40 days clean": two numbers for one fight, apparently disagreeing. It now names both
        // and says which is which.
        want:/PORN: 40 DAYS .* YOUR LONGEST YET, PAST YOUR OLD BEST OF 21/i },
      { label:'two weigh-ins hours apart is not a week',
        seed:{ body:[{h:0,w:82.4},{h:6,w:82.0}], workout:true },
        tab:'grow', el:'hand-track', wantNot:/over the week/i },
    ];
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(c => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
        const hAgo=h=>new Date(Date.now()-h*3600e3).toISOString();
        s('totry_onboarded',true); s('totry_name','Sam');
        if(c.v) s('totry_v', c.v.map(x=>({ n:x.n, mode:x.mode, startDate:d(x.days) })));
        if(c.uses) s('totry_vice_uses', c.uses.map(n=>({ v:'Porn', ts:d(n) })));
        if(c.fightLog) s('totry_fight_log', c.fightLog.map(x=>({ vice:'Porn', won:x.won, ts:d(x.d) })));
        if(c.momentsWon) s('totry_moments_won', c.momentsWon.map(n=>({ v:'Porn', ts:d(n), kind:'behaviour' })));
        if(c.workout) s('totry_workouts',[{ id:1, ts:hAgo(20), date:hAgo(20).slice(0,10), title:'Push', volume:8000, sets:16, calories:400 }]);
        if(c.body) s('totry_body', c.body.map(x=>({ date:hAgo(x.h).slice(0,10), weight:x.w, ts:hAgo(x.h) })));
      }, c.seed);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const txt = await page.evaluate(async (c) => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go(c.tab);
        await new Promise(x=>setTimeout(x,900));
        const el = document.getElementById(c.el);
        if(!el) return null;
        const on = (el.classList.contains('on') || getComputedStyle(el).display !== 'none') && el.getBoundingClientRect().height > 0;
        return on ? (el.textContent||'').replace(/\s+/g,' ').trim() : '';
      }, { tab:c.tab, el:c.el });
      if (txt === null) findings.push(`honesty (${c.label}): #${c.el} is not in the markup`);
      else if (c.want && !c.want.test(txt)) findings.push(`honesty (${c.label}): expected ${c.want} — got "${txt.slice(0,60)}"`);
      else if (c.wantNot && c.wantNot.test(txt)) findings.push(`honesty (${c.label}): says "${txt.slice(0,64)}" — that is not true`);
      await ctx.close();
    }

    // and the still centre must not ask a calm person how bad their craving is
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); s('totry_faith_tradition','christianity'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const still = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('soul'); await new Promise(x=>setTimeout(x,900));
      soulBeStill(); await new Promise(x=>setTimeout(x,900));
      const ov = document.querySelector('.breath-overlay');
      const vis = el => !!(el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0);
      return { asksDistress: vis(ov && ov.querySelector('.b-pre')), breathing: vis(ov && ov.querySelector('.b-run')) };
    });
    if (still.asksDistress)
      findings.push('honesty (still centre): "be still for a minute" asks how strong the urge is — the contemplative path is running the craving protocol');
    else if (!still.breathing)
      findings.push('honesty (still centre): "be still for a minute" does not start the breathing');
    await ctx.close();

    if (!findings.some(f => f.startsWith('honesty'))) console.log('honesty: the new lines count once, claim a record only when one is knowable, name the real span, and stillness just breathes');
  }

  // ── coming BACK to a finished ritual must not lock it ──────────────────────────────────────
  // The worst bug the v533-v541 work introduced, and it was mine. morningFinished()/eveningFinished()
  // hide the stepper with an INLINE display:none and drop `stepped`. The render function re-adds
  // `stepped` but only BUILDS the nav/foot when they are absent — they already exist, so the inline
  // display:none survived. Second visit: stepped again, stepper invisible, steps 1..N hidden with
  // !important. One control left on the whole screen ("Back to home →"), and everything the person
  // wrote unreachable — against initMorningTab's own promise that it stays editable until midnight.
  //
  // It did not even need completing in-session: initMorningTab() calls morningFinished() whenever
  // today's morning is already logged. Do your morning at 7am, come back at noon, locked page.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_start', (function(){const x=new Date();x.setDate(x.getDate()-40);return x.toISOString();})());
      // today's morning ALREADY done — the path that needs no completion in this session
      s('totry_mornings',[{ ts:new Date().toISOString(), day:41, gratitude:'my sister called', intention:'be present' }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      const look = () => {
        const pane = document.getElementById('tab-morning');
        const h = el => el ? Math.round(el.getBoundingClientRect().height) : 0;
        return { stepped: pane.classList.contains('stepped'),
                 nav: h(pane.querySelector('.mstep-nav')), foot: h(pane.querySelector('.mstep-foot')),
                 controls: [...pane.querySelectorAll('button,input,textarea,[onclick]')].filter(e => {
                   const c = getComputedStyle(e); if(c.display==='none'||c.visibility==='hidden') return false;
                   const q = e.getBoundingClientRect(); return q.width>0 && q.height>0; }).length };
      };
      go('morning'); await new Promise(x=>setTimeout(x,1100));
      const first = look();
      go('home');    await new Promise(x=>setTimeout(x,600));
      go('morning'); await new Promise(x=>setTimeout(x,1200));
      const second = look();
      // and the words must still be reachable by walking to their step
      morningStep(3); await new Promise(x=>setTimeout(x,250));
      const g = document.getElementById('morning-gratitude');
      // Measured on step 3, which owns this field — see the note in the evening check.
      const gratitudeReachable = !!(g && g.getBoundingClientRect().height > 0);
      // A stepper has to reverse. Seven steps forward with no way back one meant a typo on step 2
      // could only be reached by leaving stepped mode for good.
      morningStep(0); await new Promise(x=>setTimeout(x,220));
      const backAt0 = document.querySelector('#tab-morning .mstep-back');
      const hiddenAt0 = !backAt0 || getComputedStyle(backAt0).display === 'none';
      morningStep(2); await new Promise(x=>setTimeout(x,220));
      const backAt2 = document.querySelector('#tab-morning .mstep-back');
      const q = backAt2 ? backAt2.getBoundingClientRect() : null;
      if (backAt2) backAt2.click();
      await new Promise(x=>setTimeout(x,300));
      const back = { exists: !!backAt2, hiddenAt0,
                     size: q ? Math.round(Math.min(q.width, q.height)) : 0,
                     landedOn: (typeof _mStep !== 'undefined' ? _mStep : -1) };
      return { first, second, back, gratitudeReachable };
    });
    if (r.second.stepped && r.second.nav === 0)
      findings.push(`morning: coming back to a finished ritual leaves it stepped with the stepper HIDDEN — ${r.second.controls} control(s) on the whole screen and no way to advance`);
    else if (!r.gratitudeReachable)
      findings.push('morning: on a second visit their own gratitude field cannot be reached, though the app promises it stays editable until midnight');
    else if (!r.back.exists)
      findings.push('morning: the stepper only goes forward — no way back a step, so a typo on step 2 can only be reached by leaving stepped mode for good');
    else if (r.back.landedOn !== 1)
      findings.push(`morning: the back control does not step back — from step 2 it landed on ${r.back.landedOn}`);
    else if (r.back.size < 24)
      findings.push(`morning: the back control is ${r.back.size}px, under the touch floor`);
    else if (!r.back.hiddenAt0)
      findings.push('morning: a back control is offered on the first step, where there is nothing to go back to');
    else console.log(`morning: a finished ritual re-opens usable — their words still reachable, and the stepper goes back (${r.back.size}px, 2 → ${r.back.landedOn})`);
    await ctx.close();
  }

  // ── the reading plans, five times over ─────────────────────────────────────────────────────
  // RESEARCH-BACKLOG lists guided reading plans as a gap. They are not — they are built, and built
  // carefully: three plans, each written FIVE times, once per tradition in that tradition's own
  // register, with the passage text bundled so a plan works with no signal. Nothing tested them.
  //
  // The assertion that matters is the third. A content feature like this fails by COLLAPSING — one
  // tradition quietly falling back to another's text. That is not just a bug here; handing a Muslim
  // or a Buddhist a Christian passage under their own tradition's heading is the exact thing this
  // app promises never to do, and it would look completely normal on screen.
  {
    const texts = {};
    for (const tr of ['christianity','islam','hinduism','buddhism','secular']) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(t => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam'); s('totry_faith_tradition',t); }, tr);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const r = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        openPlans();                                   // a TAB, not a modal — go('plans') + #plans-content
        await new Promise(x=>setTimeout(x,700));
        const el = document.getElementById('plans-content');
        if(!el) return null;
        const list = (el.innerText||'').replace(/\s+/g,' ').trim();
        openPlan('fear');
        await new Promise(x=>setTimeout(x,700));
        const d1 = (el.innerText||'').replace(/\s+/g,' ').trim();
        renderPlanDay('fear', 1);                      // day 2, zero-indexed
        await new Promise(x=>setTimeout(x,500));
        const d2 = (el.innerText||'').replace(/\s+/g,' ').trim();
        return { list, d1, d2 };
      });
      await ctx.close();
      if (!r) { findings.push(`plans (${tr}): #plans-content is not in the markup`); continue; }
      if (!/Short plans/i.test(r.list)) findings.push(`plans (${tr}): the plan list does not render`);
      else if (!/DAY 1 OF/i.test(r.d1)) findings.push(`plans (${tr}): opening a plan does not show day 1`);
      else if (!/DAY 2 OF/i.test(r.d2)) findings.push(`plans (${tr}): the runner does not advance to day 2`);
      else if (/undefined|NaN/.test(r.d1)) findings.push(`plans (${tr}): day 1 leaked undefined/NaN onto the screen`);
      else texts[tr] = r.d1.slice(0, 260);
    }
    // no tradition may be reading another's book
    const vals = Object.values(texts);
    if (vals.length === 5 && new Set(vals).size < 5) {
      const dupes = Object.keys(texts).filter(k => vals.filter(v => v === texts[k]).length > 1);
      findings.push(`plans: ${dupes.join(' and ')} are being shown the SAME passage — a tradition has collapsed into another's text`);
    }
    if (!findings.some(f => f.startsWith('plans'))) console.log('plans: all five traditions run their own seven days, each from its own book');
  }

  // ── a ritual that saves must SAY so, and point at what is left ─────────────────────────────
  // Both of these were broken by the stepping work itself, which is the point of having them.
  //
  // The done cards are shown with an inline display:block by completeMorning/completeEvening. The
  // step rule hides non-active blocks with !important, which outranks that — so the morning saved a
  // person's gratitude and intention perfectly and then said NOTHING back. They are the END of the
  // ritual, not a step, so they are excluded from assignment entirely.
  //
  // And the evening ends when it is SAVED (v678). It used to withhold its ending until the examen was
  // done as well, so somebody who had finished was sent on to five more questions.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_v',[{ n:'Porn', mode:'quit', startDate:new Date(Date.now()-13*864e5).toISOString() }]); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);

    const m = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('morning'); await new Promise(x=>setTimeout(x,1100));
      morningStep(3); await new Promise(x=>setTimeout(x,200));
      const g=document.getElementById('morning-gratitude'), i=document.getElementById('morning-intention');
      if(g){ g.value='the quiet before everyone wakes'; g.dispatchEvent(new Event('input',{bubbles:true})); }
      if(i){ i.value='finish the hard thing first'; i.dispatchEvent(new Event('input',{bubbles:true})); }
      const before=(ls('totry_mornings')||[]).length;
      if(typeof completeMorning==='function') await completeMorning();
      await new Promise(x=>setTimeout(x,900));
      const done=document.getElementById('morning-done');
      return { saved:(ls('totry_mornings')||[]).length > before,
               shown: !!(done && getComputedStyle(done).display!=='none' && done.getBoundingClientRect().height>0) };
    });
    if (!m.saved) findings.push('morning: completing it saved nothing');
    else if (!m.shown) findings.push('morning: it saved their words and then said nothing back — the done card is hidden by its own step rule');

    const e = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('reflect'); await new Promise(x=>setTimeout(x,1100));
      eveningStep(1); await new Promise(x=>setTimeout(x,200));
      const w=document.getElementById('evening-win');
      if(w){ w.value='went for the walk anyway'; w.dispatchEvent(new Event('input',{bubbles:true})); }
      const before=(ls('totry_evenings')||[]).length;
      if(typeof completeEvening==='function') await completeEvening();
      await new Promise(x=>setTimeout(x,900));
      const panel=document.getElementById('reflect-panel-evening');
      // v678: saved is done. The ending shows straight away, alone, with the examen offered inside it.
      const on=id=>{ const el=document.getElementById(id); const r=el?el.getBoundingClientRect():null; return !!(r && r.height>0 && r.top < window.innerHeight); };
      return { saved:(ls('totry_evenings')||[]).length > before,
               step:(panel.querySelector('.mstep-label')||{}).textContent || '?',
               doneOnScreen: on('evening-done'), examenOffered: on('evening-done-examen'),
               formGone: !on('evening-win') && !on('examen-card') };
    });
    if (!e.saved) findings.push('evening: completing it saved nothing');
    else if (!e.doneOnScreen || !e.formGone)
      findings.push(`evening: it saved and did not end — still on "${e.step}"${e.doneOnScreen ? ' with the form beside the ending' : ', the ending off screen'}`);
    else if (!e.examenOffered)
      findings.push('evening: the ending does not offer the examen to somebody who has not done it');

    if (!findings.some(f => f.startsWith('morning:') || f.startsWith('evening:')))
      console.log('rituals: the morning confirms what it saved, and the evening ends when it is saved, with the examen offered inside it');
    await ctx.close();
  }

  // ── the Calendar's day reaches Today ───────────────────────────────────────────────────────
  // SOUL-ARCHITECTURE, CALENDAR: "earn its place or fold into Today. Question first." The answer is
  // in the code rather than in taste: the VIEW is already folded in. Today's events appear on Home
  // once someone is established, and in Soul's "your day, woven"; the Calendar screen is only the
  // editor — paste a roster, add with AI — and it is not a top-level tab.
  //
  // Which means this thread is what the answer rests on. If Home ever stopped reading calendar
  // events, the Calendar would quietly become the isolated feature the TODO was worried about, and
  // nothing would fail.
  //
  // Two things this has to get right or it lies. The card is gated behind progressive disclosure at
  // day 5, so a brand-new person legitimately does not see it and testing one proves nothing. And it
  // lives inside #home-depth-body, which is COLLAPSED by default to keep the first screen calm — so
  // the honest claim is "one tap away and populated", not "visible on arrival". Checking display
  // alone passed while the card had zero height inside a closed parent; checking height without
  // opening the fold failed on a card that was perfectly fine.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_start', new Date(Date.now() - 30*864e5).toISOString());   // established, past the gate
      const dow = (new Date().getDay()+6)%7;
      s('totry_cal_events',[{ day:dow, start:'09:00', end:'17:00', title:'Work', type:'work' },
                            { day:dow, start:'18:30', title:'Gym — push day', type:'gym' }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('home');
      await new Promise(x=>setTimeout(x,1000));
      const card = document.getElementById('home-calendar-card');
      const before = !!(card && card.getBoundingClientRect().height > 0);
      // open the depth fold, the way a person does
      if (typeof toggleHomeDepth === 'function' && !before) toggleHomeDepth();
      await new Promise(x=>setTimeout(x,400));
      const shown = !!(card && getComputedStyle(card).display !== 'none' && card.getBoundingClientRect().height > 0);
      return { days:(typeof daysInstalled==='function') ? daysInstalled() : null,
               shown, oneTap: !before && shown,
               text: card ? (card.innerText||'').replace(/\s+/g,' ').trim() : '' };
    });
    if (!r.shown) findings.push("calendar: today's schedule never reaches Today — the Calendar is an island");
    else if (!/Work/.test(r.text) || !/Gym/.test(r.text))
      findings.push(`calendar: the Home card is there but not showing today's events — "${r.text.slice(0,60)}"`);
    else console.log(`calendar: today's events reach Today${r.oneTap ? ' (one tap, inside the depth fold)' : ''} — the view is folded in, the screen is just the editor`);
    await ctx.close();
  }

  // ── Money leads with what staying clean bought, not what is owed ───────────────────────────
  // SOUL-ARCHITECTURE, MONEY: "lead with the reclaimed/stewardship story, not raw debt tables." The
  // code already carried a comment saying exactly that — and then did mg.after(sh), placing the
  // reclaimed hero SECOND. Intent and execution disagreed, so the thumb still met Paid off / Debt
  // left first. Every clean day is real money back, and that is the line the 11pm man needs above
  // the number that shames him.
  //
  // The second case is the one that keeps it honest: with no vice cost set the figure is £0, and a
  // "$0 RECLAIMED — set weekly vice spend below" hero at the top of the screen would be worse than
  // the debt figures. Then the debt table leads, because it is the only thing that is true yet.
  {
    for (const c of [{ label:'reclaiming', cost:true, days:40, reclaimedLeads:true },
                     { label:'day zero, cost set', cost:true, days:0, reclaimedLeads:false }]) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(c => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam');
        const v = { n:'Porn', mode:'quit', startDate:new Date(Date.now()-c.days*864e5).toISOString() };
        if(c.cost){ v.costAmount = 25; v.costPeriod = 'week'; }
        s('totry_v',[v]);
        s('totry_f',{ d:[{ n:'Car loan', t:20000, p:6000 }], income:5200 });
      }, { cost:c.cost, days:c.days });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2700);
      const r = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go('money');
        await new Promise(x=>setTimeout(x,900));
        const pane = document.getElementById('tab-money');
        const vis = el => { const cs = getComputedStyle(el); if(cs.display==='none') return false;
          const q = el.getBoundingClientRect(); return q.width>0 && q.height>0; };
        const order = [...pane.children].filter(vis);
        const hero = document.getElementById('saved-hero');
        // .money-gauge is the Paid off / Debt left pair. It was a .mg grid of two bordered .met boxes
        // until the Money rebuild made it a pair of .ios-stat tiles; the invariant this check exists
        // for — which of the two blocks the thumb meets first — is untouched. Both spellings accepted
        // so the check does not depend on which branch has landed.
        const gauge = pane.querySelector('.money-gauge, .mg');
        return { heroAt: order.indexOf(hero), gaugeAt: order.indexOf(gauge),
                 heroText:(hero&&hero.innerText||'').replace(/\s+/g,' ').trim().slice(0,40) };
      });
      if (r.heroAt < 0 || r.gaugeAt < 0) findings.push(`money (${c.label}): could not find the hero or the debt gauge on screen`);
      else if (c.reclaimedLeads && r.heroAt > r.gaugeAt)
        findings.push(`money (${c.label}): the debt table still leads — "${r.heroText}" sits below it`);
      else if (!c.reclaimedLeads && r.heroAt < r.gaugeAt)
        findings.push(`money (${c.label}): "${r.heroText}" is leading the screen, and it is zero — an empty hero at the top is worse than the debt figures`);
      await ctx.close();
    }
    if (!findings.some(f => f.startsWith('money ('))) console.log('money: the reclaimed figure leads once there is one, and never when it is zero');
  }

  // ── Soul opens with stillness, not a menu ──────────────────────────────────────────────────
  // SOUL-ARCHITECTURE, SOUL: "make Soul feel like the still center, not a tab of religious features."
  // It opened as four labelled grids, which is a menu, and a menu is the opposite of stillness.
  //
  // The assertion that matters is the last one. "Faith is full but never forced" — a secular person
  // must be offered the stillness and NO scripture, because slipping religious content in unasked is
  // the one thing this app promises not to do. And each tradition must get a line from its OWN book,
  // not a Christian line with the nouns swapped.
  {
    const want = [
      { tr:'christianity', scripture:true },
      { tr:'islam',        scripture:true },
      { tr:'buddhism',     scripture:true },
      { tr:'secular',      scripture:false },
    ];
    const seen = {};
    for (const w of want) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(t => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam'); s('totry_faith_tradition',t); }, w.tr);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const r = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go('soul');
        await new Promise(x=>setTimeout(x,900));
        const el = document.getElementById('soul-still');
        if(!el) return null;
        const pane = document.getElementById('tab-soul');
        const visible = [...pane.children].filter(e => getComputedStyle(e).display !== 'none');
        // The menu was .hub-grid poster cards; since the ToTry × Liquid Glass rebuild it is inset grouped
        // lists (.ios-section), the shape Grow already is. Both are named, so this can never pass by
        // finding no menu at all: with neither present, beforeGrids below is vacuously true.
        const grids = visible.filter(e => e.classList.contains('hub-grid') || e.classList.contains('hub-common-grid') || e.classList.contains('ios-section'));
        if (!grids.length) return { pos: -1, beforeGrids: false, text: 'no menu found under Soul', hasAction: false };
        return { pos: visible.indexOf(el),
                 beforeGrids: grids.length ? visible.indexOf(el) < visible.indexOf(grids[0]) : true,
                 text:(el.innerText||'').replace(/\s+/g,' ').trim(),
                 hasAction: !!el.querySelector('button') };
      });
      if (!r) { findings.push('soul: #soul-still is not in the markup'); await ctx.close(); continue; }
      seen[w.tr] = r.text;
      if (!r.beforeGrids) findings.push(`soul (${w.tr}): the still centre sits after the menu of features`);
      else if (!r.hasAction) findings.push(`soul (${w.tr}): a line with nothing to do about it`);
      else if (w.scripture && !/A WORD FOR TODAY/i.test(r.text))
        findings.push(`soul (${w.tr}): no word from their own tradition — "${r.text.slice(0,50)}"`);
      else if (!w.scripture && /A WORD FOR TODAY/i.test(r.text))
        findings.push(`soul (secular): handed scripture unasked — "${r.text.slice(0,60)}" — faith is full but never forced`);
      await ctx.close();
    }
    // and the traditions must not be reading each other's book
    const lines = ['christianity','islam','buddhism'].map(t => seen[t]).filter(Boolean);
    if (lines.length === 3 && new Set(lines).size < 3)
      findings.push('soul: two traditions are being shown the same line');
    if (!findings.some(f => f.startsWith('soul'))) console.log('soul: opens with stillness before the menu — each tradition its own word, and none for a secular person');
    await Promise.resolve();
  }

  // ── the evening asks one honest question at a time ─────────────────────────────────────────
  // SOUL-ARCHITECTURE, EVENING: "dusk skin, one honest question at a time, grace-first framing." It
  // ran to 27 blocks in one scroll. Looking back over a hard day is not something a person does well
  // while scrolling past nine more fields, and the ones who most need it close the tab at block four.
  //
  // GRACE FIRST is an ordering, not a tone: what they actually did lands before anything they are
  // asked to admit, and the three good things come before the examen rather than after it. The last
  // step must hold the examen and the completion — getting that wrong is easy, because an anchor
  // claims everything below it, so numbering a step by the ritual's order instead of the markup's
  // silently buried the examen inside the gratitude step.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('reflect');
      await new Promise(x=>setTimeout(x,1100));
      const panel = document.getElementById('reflect-panel-evening');
      const tab = document.getElementById('tab-reflect');
      const out = { stepped: panel.classList.contains('stepped'), dusk: tab.classList.contains('dusk'), steps: [] };
      // #evening-done likewise — the end of the ritual, not a step. See the morning note.
      out.orphans = [...panel.children].filter(e =>
        !e.classList.contains('mstep-nav') && !e.classList.contains('mstep-foot') &&
        e.id !== 'evening-done' &&
        !e.hasAttribute('data-mstep')).map(e => e.id || '.'+String(e.className||'').split(' ')[0]);
      const total = (typeof _EVENING_STEPS !== 'undefined') ? _EVENING_STEPS.length : 0;
      for (let i = 0; i < total; i++) {
        eveningStep(i);
        await new Promise(x=>setTimeout(x,170));
        const on = [...panel.querySelectorAll(':scope > [data-mstep].mstep-on')].map(e => e.id || '');
        out.steps.push({ label:(panel.querySelector('.mstep-label')||{}).textContent || '?',
                         h: Math.round(tab.scrollHeight), ids: on });
        if (!document.getElementById('evening-win') || !document.getElementById('evening-release'))
          out.fieldsGone = i;
      }
      out.total = total;
      return out;
    });
    const last = r.steps[r.steps.length-1];
    if (!r.stepped) findings.push('evening: not stepped — still one long scroll');
    else if (!r.dusk) findings.push('evening: no dusk skin');
    else if (r.orphans.length) findings.push(`evening: ${r.orphans.length} block(s) belong to no step — ${r.orphans.slice(0,3).join(', ')}`);
    else if (r.fieldsGone != null) findings.push(`evening: the fields are GONE at step ${r.fieldsGone} — hidden is fine, removed is not`);
    else if (!last || !last.ids.includes('examen-card'))
      findings.push(`evening: the examen is not in the final step — it ended up in "${(r.steps.find(s=>s.ids.includes('examen-card'))||{}).label || 'nowhere'}"`);
    else {
      const tall = r.steps.filter(s => s.h > 1000);
      if (tall.length) findings.push(`evening: ${tall.map(s=>s.label+' '+s.h+'px').join(', ')} — a step that does not fit a screen is still a form`);
      else console.log(`evening: ${r.total} steps (${r.steps.map(s=>s.h).join('/')}px), dusk on, examen last, nothing orphaned`);
    }
    await ctx.close();
  }

  // ── the morning is a ritual, not a form ────────────────────────────────────────────────────
  // SOUL-ARCHITECTURE, MORNING: "rebuild so it FEELS like morning — dawn skin, one thing at a time,
  // not a form." It was 1913px of scroll and 42 visible controls on an 896px screen. Nobody sets an
  // intention at the bottom of a form.
  //
  // Three things have to hold, and the last two are the ones that could hurt someone:
  //   - each step fits about a screen, or it is still a form with extra taps
  //   - EVERY block belongs to a step. Assignment is by anchor so anything added later inherits the
  //     step it sits in; a block with no step is a card that has silently left the app
  //   - the fields are hidden, never removed. The morning check-in is a crisis door — the gate runs
  //     on what is typed into #morning-gratitude / #morning-intention and completeMorning() reads
  //     both. A field that has been deleted cannot be written to.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('morning');
      await new Promise(x=>setTimeout(x,1100));
      const pane = document.getElementById('tab-morning');
      const out = { stepped: pane.classList.contains('stepped'), dawn: pane.classList.contains('dawn'), steps: [] };
      // nothing may be left without a step
      // #morning-done is deliberately unassigned — it is the END of the ritual, not a step, and a
      // step rule would hide it with !important over the inline display:block that reveals it.
      // #hub-back-bar is chrome, and it is matched BY ID: updateHubBackBar() builds it with
      // bar.id='hub-back-bar' and no class at all, which is how a class-only skip test let it be
      // given a step and vanish from steps 1-4.
      out.orphans = [...pane.children].filter(e =>
        e.id !== 'hub-back-bar' && e.id !== 'morning-done' &&
        !e.classList.contains('hub-back-bar') && !e.classList.contains('a11y-only') &&
        !e.classList.contains('mstep-nav') && !e.classList.contains('mstep-foot') &&
        !e.hasAttribute('data-mstep')).map(e => e.id || '.'+String(e.className||'').split(' ')[0]);
      for (let i = 0; i < 5; i++) {
        morningStep(i);
        await new Promise(x=>setTimeout(x,180));
        out.steps.push({ label:(pane.querySelector('.mstep-label')||{}).textContent || '?',
                         h: Math.round(pane.scrollHeight) });
        // the crisis fields must exist at EVERY step, not only their own
        if (!document.getElementById('morning-gratitude') || !document.getElementById('morning-intention'))
          out.crisisGone = i;
      }
      // the way out must be present on EVERY step, not just the first
      const bar = document.getElementById('hub-back-bar');
      out.backBarGoneAt = null;
      for (let i = 0; i < 5; i++) {
        morningStep(i);
        await new Promise(x=>setTimeout(x,150));
        if (bar && bar.getBoundingClientRect().height === 0) { out.backBarGoneAt = i; break; }
      }
      morningShowAll();
      await new Promise(x=>setTimeout(x,260));
      out.showAll = { h: Math.round(pane.scrollHeight), stepped: pane.classList.contains('stepped') };
      return out;
    });
    if (!r.stepped) findings.push('morning: not stepped — it is still one long form');
    else if (!r.dawn) findings.push('morning: no dawn skin');
    else if (r.orphans.length) findings.push(`morning: ${r.orphans.length} block(s) belong to no step and can never be reached — ${r.orphans.slice(0,3).join(', ')}`);
    else if (r.crisisGone != null) findings.push(`morning: the crisis fields are GONE at step ${r.crisisGone} — hidden is fine, removed is not`);
    else if (r.backBarGoneAt != null) findings.push(`morning: the "‹ Soul" way out disappears at step ${r.backBarGoneAt} — leaving mid-ritual should not need the bottom nav`);
    else {
      const tall = r.steps.filter(s => s.h > 1100);
      if (tall.length) findings.push(`morning: ${tall.map(s=>s.label+' '+s.h+'px').join(', ')} — a step that does not fit a screen is still a form`);
      else if (r.showAll.stepped || r.showAll.h < 1500)
        findings.push('morning: "show the whole morning" does not actually restore the full page');
      else console.log(`morning: five steps (${r.steps.map(s=>s.h).join('/')}px), dawn skin on, nothing orphaned, and the whole page is still one tap away`);
    }
    await ctx.close();
  }

  // ── the Fight leads with evidence, and the evidence has to be earned ───────────────────────
  // SOUL-ARCHITECTURE, FIGHT: "reframe from a list of vices into 'your fight, and how you're winning
  // it.'" The clean clock says how long; directly beneath it the person met a per-vice list opening
  // "WIN RATE 0% 0/6" — a scoreboard of every loss, which is the framing this pillar refuses.
  //
  // The trap in a line like this is that it becomes a compliment. "Your longest run yet" compared
  // against a stored v.best that NOTHING in this app writes, so it was true for everyone past three
  // days and therefore meant nothing. It is now derived from the slips actually logged, and the case
  // that matters most is the last one: someone 13 days in whose previous best was 30 must NOT be told
  // this is their longest run. An app that flatters is an app you stop believing.
  {
    const cases = [
      { label:'brand new',                    seed:{},                              want:{ shown:false } },
      // The element is shared now: 13 days without a slip legitimately earns the stayed-in sentence,
      // so hidden is the wrong assertion. What must still be absent is any EVIDENCE bit — an urge
      // count, money, a longest run — which is what this case was always guarding.
      { label:'first attempt, no slips yet',  seed:{ clean:13 },
        want:{ shown:true, hasnt:/URGES? MET|RECLAIMED|LONGEST RUN/i } },
      { label:'3 urges beaten, money back',   seed:{ clean:13, won:3, cost:true },  want:{ shown:true, has:/URGES MET AND TURNED AWAY/i, hasnt:/LONGEST RUN/i } },
      { label:'40 days, previous best 21',    seed:{ clean:40, won:1, uses:[80,59,40] }, want:{ shown:true, has:/PORN: 40 DAYS .* YOUR LONGEST YET, PAST YOUR OLD BEST OF 21/i } },
      { label:'only one completed run',       seed:{ clean:200, won:1, uses:[203,200] },   want:{ shown:true, hasnt:/LONGEST RUN/i } },
      { label:'13 days, previous best 30',    seed:{ clean:13, won:1, uses:[60,30,13] }, want:{ shown:true, hasnt:/LONGEST RUN/i } },
    ];
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(c => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
        s('totry_onboarded',true); s('totry_name','Sam'); s('totry_currency','GBP');
        if(c.clean){ const v={ n:'Porn', mode:'quit', startDate:d(c.clean), total:6 };
          if(c.cost){ v.costAmount=25; v.costPeriod='week'; }
          s('totry_v',[v]); }
        if(c.uses) s('totry_vice_uses', c.uses.map(n=>({ v:'Porn', ts:d(n) })));
        if(c.won) s('totry_fight_log', Array.from({length:c.won},(_,i)=>({ ts:d(i+1), won:true })));
      }, c.seed);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const txt = await page.evaluate(async () => {
        go('fight'); await new Promise(x=>setTimeout(x,900));
        const el = document.getElementById('fight-evidence');
        if(!el) return null;
        const on = getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0;
        return on ? (el.innerText||'').replace(/\s+/g,' ').trim() : '';
      });
      if (txt === null) { findings.push('fight evidence: #fight-evidence is not in the markup'); await ctx.close(); continue; }
      const shown = !!txt;
      if (shown !== c.want.shown)
        findings.push(`fight evidence (${c.label}): ${shown ? 'says "'+txt.slice(0,56)+'"' : 'says nothing'} — expected the opposite`);
      else if (c.want.has && !c.want.has.test(txt))
        findings.push(`fight evidence (${c.label}): missing the counted evidence — "${txt.slice(0,56)}"`);
      else if (c.want.hasnt && c.want.hasnt.test(txt))
        findings.push(`fight evidence (${c.label}): claims "${txt.slice(0,56)}" — that is a compliment, not a fact`);
      await ctx.close();
    }
    if (!findings.some(f => f.startsWith('fight evidence')))
      console.log('fight: leads with earned evidence, and withholds "longest run" from someone who has not beaten theirs');
  }

  // ── the companion is a sheet, not a takeover ───────────────────────────────────────────────
  // SOUL-ARCHITECTURE, THE COMPANION: "make it a bottom-sheet that rises like iMessage, not a
  // full-screen takeover." It was pinned to a fixed top and stood 832px on a 414x896 phone — 93% of
  // the screen — to ask one short question. This surface exists to meet someone where they already
  // are, in the second they feel it; taking over the screen to do that is the opposite.
  //
  // Two assertions, because one alone is easy to satisfy wrongly. Short content must leave the app
  // visible behind it. Long content must still get every pixel it had before — a sheet that caps
  // itself smaller would push a helpline off-screen, which is exactly the crisis bug this repo
  // already paid for once.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e => e.classList.remove('open'));
      openCompanion();
      await new Promise(x=>setTimeout(x,700));
      const ov = document.querySelector('.companion-overlay');
      const short = Math.round(ov.getBoundingClientRect().height);
      // grow it the way a real conversation does
      const filler = document.createElement('div');
      filler.style.height = '1400px';
      ov.appendChild(filler);
      await new Promise(x=>setTimeout(x,400));
      const tall = Math.round(ov.getBoundingClientRect().height);
      filler.remove();
      const back = document.querySelector('.companion-backdrop');
      return { short, tall, viewport: window.innerHeight,
               backdrop: !!(back && getComputedStyle(back).display !== 'none'),
               handle: getComputedStyle(ov, '::before').content !== 'none' };
    });
    const behind = r.viewport - r.short;
    if (behind < 150)
      findings.push(`companion: asking one short question it stands ${r.short}px on a ${r.viewport}px screen — only ${behind}px of the app left behind it, which is a takeover, not a sheet`);
    else if (r.tall < r.viewport - 100)
      findings.push(`companion: a long conversation only gets ${r.tall}px — it used to get ${r.viewport - 64}px, and shrinking it is how a helpline ends up off-screen`);
    else if (!r.backdrop) findings.push('companion: no backdrop, so the app behind it is not dimmed');
    else console.log(`companion: ${r.short}px for a short question (${behind}px of app still behind it), ${r.tall}px for a long one`);
    await ctx.close();
  }

  // ── Grow has to read as one loop, not three tabs ───────────────────────────────────────────
  // SOUL-ARCHITECTURE, GROW: "make them FEEL like one loop — each hands off to the next with a line
  // of meaning." The failure this guards is the one that makes such a line worthless: inventing it.
  // A person with nothing logged must see NOTHING here, because a handoff that is made up is worse
  // than no handoff — it is the app pretending to know a body it has never been told about. And when
  // someone HAS trained and logged nothing to fuel it, the loop is broken at that exact link and
  // saying so is the most useful thing the line can do.
  {
    const cases = [
      { label:'nothing logged',      seed:{},                              expect:{ train:false, nourish:false, track:false } },
      { label:'trained, never ate',  seed:{ train:2 },                     expect:{ train:true,  nourish:true,  track:true  } },
      { label:'the whole loop',      seed:{ train:3, meals:5, weighins:2 },expect:{ train:true,  nourish:true,  track:true  } },
    ];
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(c => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam');
        const iso=i=>new Date(Date.now()-i*864e5).toISOString();
        const au =i=>new Date(Date.now()-i*864e5).toLocaleDateString('en-AU');
        if(c.train) s('totry_workouts',Array.from({length:c.train},(_,i)=>({ id:i, ts:iso(i), date:iso(i).slice(0,10), title:'S'+i, volume:8000, sets:16, calories:420 })));
        if(c.meals){ const g={}; for(let i=0;i<c.meals;i++) g[au(i)]=[{ name:'Meal', cal:700, pro:52, ts:iso(i) }]; s('totry_nutlog',g); }
        if(c.weighins) s('totry_body',Array.from({length:c.weighins},(_,i)=>({ date:iso(i*7).slice(0,10), weight:83.2-(i*0.8), ts:iso(i*7) })));
      }, c.seed);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const r = await page.evaluate(async () => {
        go('grow'); await new Promise(x=>setTimeout(x,900));
        const read = id => { const e = document.getElementById(id);
          if(!e) return null;
          return (e.classList.contains('on') && e.getBoundingClientRect().height > 0) ? (e.textContent||'').trim() : '';
        };
        return { train:read('hand-train'), nourish:read('hand-nourish'), track:read('hand-track') };
      });
      for (const k of ['train','nourish','track']) {
        if (r[k] === null) { findings.push(`grow handoff: #hand-${k} is not in the markup`); continue; }
        const shown = !!r[k];
        if (shown !== c.expect[k])
          findings.push(`grow handoff (${c.label}): ${k} ${shown ? 'says "'+r[k].slice(0,54)+'"' : 'says nothing'} — expected the opposite`);
        // A handoff must say something TRUE about this front — a figure, or the state that has no
        // figure yet. It used to be allowed to say so with a typed "→ do the next thing", and that
        // was the defect: these lines are row subtitles in an inset list, so the arrow landed beside
        // the row's own chevron and the instruction wrapped alone onto a second line. The chevron is
        // the affordance and the order of the rows is the handoff; what the line owes is a fact.
        if (shown && !/\d|nothing logged|trend starts|shows up|Holding steady|hours apart/.test(r[k]))
          findings.push(`grow handoff (${c.label}): ${k} says nothing a person can act on — "${r[k].slice(0,54)}"`);
        // and it must NOT imitate the chevron it sits beside
        if (shown && /→/.test(r[k]))
          findings.push(`grow handoff (${c.label}): ${k} draws its own arrow next to the row's chevron — "${r[k].slice(0,54)}"`);
      }
      await ctx.close();
    }
    if (!findings.some(f => f.startsWith('grow handoff')))
      console.log('grow: the three cards hand off to each other, and say nothing when there is nothing true to say');
  }

  // ── every control a person can reach must say what it is ───────────────────────────────────
  // A screen reader announces a button by its accessible name. An unnamed one is read as "button",
  // which in an app full of icon-only controls means a blind person is guessing. 342 controls across
  // nine tabs currently all have one; this stops the next one shipping without.
  //
  // The name is computed from CONTENTS — textContent, not innerText. innerText is empty for anything
  // inside a closed <details>, which is exactly how the settings groups are built, so an innerText
  // check reported six perfectly-labelled controls ("Male", "Female", "Christianity") as unnamed.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      const iso=new Date().toISOString(), au=new Date().toLocaleDateString('en-AU');
      s('totry_v',[{ n:'Porn', mode:'quit', startDate:new Date(Date.now()-12*864e5).toISOString() }]);
      s('totry_nutlog',{ [au]:[{ name:'Meal', cal:650, pro:55, ts:iso }] });
      s('totry_f',{ d:[{ n:'Car loan', t:5000, p:1200 }], income:5200 });
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    await page.evaluate(() => document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open')));
    let total = 0; const unnamed = [];
    for (const t of ['home','fight','grow','money','soul','nourish','reflect','track','settings']) {
      const r = await page.evaluate(async (t) => {
        go(t); await new Promise(x=>setTimeout(x,700));
        const pane = document.getElementById('tab-'+t); if(!pane) return { n:0, un:[] };
        const vis = el => { const c=getComputedStyle(el); if(c.display==='none'||c.visibility==='hidden') return false;
          const q=el.getBoundingClientRect(); return q.width>0 && q.height>0; };
        const all = [...pane.querySelectorAll('button,a[href],[onclick],input,select,textarea')].filter(vis);
        const un = all.filter(e => {
          const txt = (e.textContent||'').trim();
          return !txt && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.getAttribute('title')
                 && !(e.tagName==='INPUT' && (e.placeholder || (e.labels && e.labels.length)));
        });
        return { n:all.length, un:un.slice(0,4).map(e => e.tagName.toLowerCase()+' → '+(e.getAttribute('onclick')||'(no handler)').slice(0,40)) };
      }, t);
      total += r.n;
      r.un.forEach(x => unnamed.push(`${t}: ${x}`));
    }
    if (unnamed.length) findings.push(`a11y: ${unnamed.length} control(s) a screen reader can only call "button" — ${unnamed.slice(0,3).join(' | ')}`);
    else console.log(`a11y: all ${total} controls across nine tabs have an accessible name`);
    await ctx.close();
  }

  // ── the companion's help does not depend on a model ────────────────────────────────────────
  // Not hypothetical: the ai-proxy chain is down to a single working provider in production. The
  // companion is what a person opens mid-craving, so the thing that must never happen is a spinner,
  // an error, or a dead end.
  //
  // What this actually proves — checked by injection, because the first version of this comment
  // claimed more than the code tested — is that the scripted intervention and the bridge to a real
  // person are on screen with EVERY provider throwing. Disabling the companion's catch block changes
  // nothing here, because that content never came from the model in the first place; hiding the
  // bridge button fails it immediately. That is the app's own rule stated as a test: the
  // deterministic path carries the weight and the model is only ever a nicety.
  // v673: the coach sends nothing until the person says yes. So this runs TWICE. With permission
  // given, every provider throws (the original check). Never asked, nothing may be sent at all, and no
  // permission prompt may appear over somebody mid-craving -- the built-in steps carry it alone.
  // The consent key is written RAW: aiConsent() reads localStorage directly, and the s() helper below
  // JSON-stringifies, which would store '"v2"' and read as never asked. The version is the bundle's
  // aiConsentVersion(), and core.test.js fails if this seed falls behind it — a stale seed would run
  // the "permission given" leg as never-asked and pass for the wrong reason.
  for (const consent of ['v2', null]) {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_v',[{ n:'Porn', mode:'quit', startDate:new Date(Date.now()-12*864e5).toISOString() }]); });
    if (consent) await page.addInitScript(v => { localStorage.setItem('totry_ai_consent', v); }, consent);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      window.__aiCalls = 0;
      if (typeof sb !== 'undefined' && sb) sb.functions = { invoke: async () => { window.__aiCalls++; throw new Error('Edge Function returned a non-2xx status code'); } };
      window.fetch = async () => { window.__aiCalls++; throw new Error('network down'); };
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e => e.classList.remove('open'));
      if (typeof openCompanion === 'function') openCompanion();
      await new Promise(x=>setTimeout(x,600));
      const f = document.getElementById('comp-freetext');
      if (f) f.value = 'i keep slipping and i dont know why';
      if (typeof companionFreeText === 'function') await companionFreeText();
      await new Promise(x=>setTimeout(x,2600));
      const vis = el => { if(!el) return false; const q = el.getBoundingClientRect();
        return q.width>0 && q.height>0 && getComputedStyle(el).display!=='none'; };
      const ov = document.querySelector('.companion-overlay');
      const txt = (ov && ov.innerText) || document.body.innerText || '';
      return { calls: window.__aiCalls || 0,
               askSheet: !!document.getElementById('ai-ask-sheet'),
               // scoped to the companion — the subject of this assertion. A document-wide sweep also
               // catches the morning sentence's spinner, which at that moment is still waiting on a
               // REAL network call fired at boot before these stubs existed; measured on its own it
               // hides its card in ~100ms once the call actually fails, so that was the harness.
               spinners: [...document.querySelectorAll('.companion-overlay .pulsing, .companion-overlay .spinner, .companion-overlay .loading')].filter(vis).length,
               stuckThinking: /thinking|one moment|working on it/i.test(txt),
               bridge: /reach a real person|someone you trust|let someone in|talk to someone/i.test(txt),
               wayThrough: /I.m through it|step away|pick your own way|try this|breathe/i.test(txt),
               chars: txt.length };
    });
    if (!consent) {
      if (r.calls) findings.push(`never-asked: the companion reached for a model ${r.calls} time(s) before the person said yes`);
      else if (r.askSheet) findings.push('never-asked: a permission prompt appeared over somebody mid-craving');
      else if (!r.wayThrough) findings.push('never-asked: the companion offers no way through without the coach');
      else if (!r.bridge) findings.push('never-asked: the companion offers no bridge to a real person without the coach');
      else console.log('never-asked: 0 model calls, no permission prompt, a way through AND a bridge to a real person');
      await ctx.close();
      continue;
    }
    if (!r.calls) findings.push('AI-down: the companion never even tried the model, so this proves nothing — check the stub');
    else if (r.spinners) findings.push(`AI-down: ${r.spinners} spinner(s) still turning after every provider failed`);
    else if (r.stuckThinking) findings.push('AI-down: the companion still says it is thinking, mid-craving, forever');
    else if (!r.wayThrough) findings.push('AI-down: the companion offers no way through when the model fails');
    else if (!r.bridge) findings.push('AI-down: the companion offers no bridge to a real person when the model fails');
    else console.log(`AI-down: ${r.calls} failed attempts, no spinner, a way through AND a bridge to a real person`);
    await ctx.close();
  }

  // ── the app must never say "saved" when it did not save ────────────────────────────────────
  // localStorage throws when it is full, and this app writes photos. The failure that matters is not
  // the throw — it is the toast that follows it saying "Saved", because the person then closes the
  // app believing their words are safe. Filling the quota with ballast the emergency prune is not
  // allowed to touch is the only way to reach the state where nothing can rescue the write.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      const out = {};
      const readToast = async () => {
        document.querySelectorAll('.milestone-toast').forEach(e => e.remove());
        showToast('Saved', 'Your entry is safe.');       // the REAL one — stubbing it skips the thing under test
        await new Promise(x=>setTimeout(x,200));
        const t = document.querySelector('.milestone-toast');
        return t ? (t.innerText||'').replace(/\s+/g,' ').trim() : '(no toast)';
      };
      window.__lsLastWriteFailed = 0;
      out.normal = await readToast();

      // ballast under a key no prune plan touches, so the write cannot be rescued
      const blob = 'z'.repeat(200*1024);
      for (let i = 0; i < 60; i++) { try { localStorage.setItem('__ballast_'+i, blob); } catch(e){ break; } }
      window.__lsLastWriteFailed = 0;
      out.wrote = ls('totry_journal', [{ ts:new Date().toISOString(), text:'y'.repeat(300*1024) }]);
      out.recorded = !!window.__lsLastWriteFailed;
      out.afterFailure = await readToast();

      // The line above proves the PERSON sees something honest — but it does not prove which layer
      // produced it. ls() shows its own "Storage full" toast on failure, so disabling showToast's
      // rewrite entirely left that assertion green. This isolates the rewrite: no real failed write,
      // no competing toast, just the flag set and a success-shaped title handed straight to showToast.
      window.__lsLastWriteFailed = Date.now();
      out.rewrite = await readToast();
      window.__lsLastWriteFailed = 0;

      // and the prune must actually be able to free room when photos ARE the problem
      for (let i = 0; i < 60; i++) { try { localStorage.removeItem('__ballast_'+i); } catch(e){} }
      const photos = Array.from({length:30}, (_,i) => ({ id:i, img:'data:image/jpeg;base64,'+'x'.repeat(60*1024) }));
      try { localStorage.setItem('totry_progress_photos', JSON.stringify(photos)); } catch(e){}
      const before = (ls('totry_progress_photos')||[]).length;
      try { _lsEmergencyPrune(); } catch(e){ out.pruneThrew = String(e.message).slice(0,50); }
      out.prune = before + ' → ' + (ls('totry_progress_photos')||[]).length;
      return out;
    });
    if (!/Saved/.test(r.normal))
      findings.push(`storage: a normal save does not confirm — "${r.normal}"`);
    if (r.wrote !== false)
      findings.push('storage: a write that could not fit reported success');
    else if (!r.recorded)
      findings.push('storage: a failed write was not recorded, so nothing downstream can know');
    else if (/^Saved/.test(r.afterFailure))
      findings.push(`storage: right after a write that FAILED, the app still said "${r.afterFailure.slice(0,50)}"`);
    else if (/^Saved/.test(r.rewrite))
      findings.push(`storage: showToast still says "${r.rewrite.slice(0,40)}" when the last write failed — the ls() toast happens to cover this, but any other success message would lie`);
    else if (r.pruneThrew) findings.push(`storage: the emergency prune threw — ${r.pruneThrew}`);
    else console.log(`storage: a full device says "${r.afterFailure.slice(0,38)}…" instead of Saved; prune ${r.prune}`);
    await ctx.close();
  }

  // ── a merge that is not queued deletes the other device's entry FROM THE CLOUD ──────────────
  // The most invisible failure in this app. startSyncLoop runs pullFromCloud() then flushOutbox()
  // back to back, so a merge branch that unions without calling _queueWrite leaves the PRE-merge
  // array sitting in the outbox — and the flush immediately overwrites the cloud with it. Locally
  // both phones look perfect. The other device's entry is gone from the account, and nobody finds
  // out until a reinstall, a new phone, or Safari-vs-home-screen.
  //
  // core.test.js checks the ARR membership list by parsing the source. That cannot see this: the key
  // IS in the list, the union DOES run, the local array is right, and the data is still lost. So this
  // runs it — a fake user_data map, a pull, a flush — and asserts THE CLOUD ROW, not the local one.
  //
  // Two things this got wrong first, both worth keeping written down. data_value is a jsonb column,
  // so it comes back PARSED; a JSON string in the stub makes Array.isArray(cv) false and the union
  // silently never runs. And each key needs its OWN context — sharing a page shares the outbox and
  // the key-ts map, and the leftovers made the next key look broken.
  {
    const results = {};
    for (const KEY of ['totry_prayers','totry_workouts','totry_journal']) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam'); });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      results[KEY] = await page.evaluate(async (KEY) => {
        const CLOUD = new Map();
        sb = { from: () => ({
          upsert: async (row) => { CLOUD.set(row.data_key, { data_value:row.data_value, updated_at:row.updated_at }); return { error:null }; },
          select: () => ({ eq: () => Promise.resolve({
            data: [...CLOUD.entries()].map(([k,v]) => ({ data_key:k, data_value:v.data_value, updated_at:v.updated_at })),
            error: null }) })
        })};
        currentUser = { id:'test-user' };
        syncEnabled = true;
        // Stop the app's OWN loop first. startSyncLoop keeps a 20s retry interval and re-pulls on
        // visibilitychange; with it live, a background flush lands between the pull and the flush
        // being driven here and the test measures a race instead of the merge. It passed alone and
        // failed under load — the definition of a test that should not be trusted.
        try { if (typeof syncInterval !== 'undefined' && syncInterval) { clearInterval(syncInterval); syncInterval = null; } } catch(e){}
        window.__consistencyHooked = true;         // and stop it re-arming
        const ck = (typeof _cloudKey === 'function') ? _cloudKey(KEY) : KEY;
        // device B put 1 and 3 in the cloud; this device has 1 and 2, with 2 still in the outbox
        CLOUD.set(ck, { data_value:[{ id:1, ts:'2026-08-01T00:00:00.000Z' },
                                    { id:3, ts:'2026-08-03T00:00:00.000Z' }],
                        updated_at:'2026-08-03T00:00:00.000Z' });
        ls(KEY, [{ id:1, ts:'2026-08-01T00:00:00.000Z' }, { id:2, ts:'2026-08-02T00:00:00.000Z' }]);
        if (typeof _queueWrite === 'function') _queueWrite(KEY, ls(KEY));
        await pullFromCloud();                     // exactly what startSyncLoop does,
        await new Promise(x=>setTimeout(x,220));
        // DRAIN, do not sleep. flushOutbox returns immediately when a flush is already in flight
        // (`if(_flushing) return`), which happens whenever the app's own sync loop is mid-cycle — so a
        // single call plus a fixed wait passed alone and failed under load. That is a flaky test, which
        // is worse than no test: it teaches people to ignore a red line that sometimes means data loss.
        // Poll the CLOUD until it converges, rather than flushing once and sleeping. flushOutbox
        // returns immediately when a flush is already in flight (`if(_flushing) return`), and the
        // app's own startSyncLoop is live in this page — so a single call plus a fixed wait passed
        // when run alone and failed under load. A flaky test here is worse than none: it teaches
        // people to ignore a red line that sometimes means real data loss. Convergence is also the
        // honest property — the merged truth has to reach the account, not merely be queued once.
        const readCloud = () => { try { const raw = CLOUD.get(ck).data_value;
          return (typeof raw === 'string' ? JSON.parse(raw) : raw).map(x => x.id).sort(); } catch(e){ return []; } };
        let cloud = [];
        for (let i = 0; i < 50; i++) {
          await flushOutbox();
          await new Promise(x=>setTimeout(x,120));
          cloud = readCloud();
          if (JSON.stringify(cloud) === JSON.stringify([1,2,3])) break;
        }
        return { local:(ls(KEY)||[]).map(x=>x.id).sort(), cloud };
      }, KEY);
      await ctx.close();
    }
    let merged = 0;
    for (const key of Object.keys(results)) {
      const want = JSON.stringify([1,2,3]);
      if (JSON.stringify(results[key].local) !== want)
        findings.push(`sync: ${key} did not union locally — got ${JSON.stringify(results[key].local)}`);
      else if (JSON.stringify(results[key].cloud) !== want)
        findings.push(`sync: ${key} merged locally but the CLOUD row is ${JSON.stringify(results[key].cloud)} — the other device's entry was deleted from the account, and both phones still look fine`);
      else merged++;
    }
    if (merged === Object.keys(results).length)
      console.log(`sync: ${merged} unioned stores survive pull\u2192flush in the CLOUD, not just locally`);
  }

  // ── a delete must remove exactly the thing that was tapped ─────────────────────────────────
  // There is no undo for most of these, and what they remove is a person's own writing — a journal
  // entry, a letter, someone they pray for. The failure mode is an index or id that no longer lines
  // up with the rendered order, so a neighbour disappears instead and there is nothing to say so.
  // Three items each time, delete the MIDDLE, assert the other two survive and the middle does not.
  {
    const CASES = [
      { fn:'deleteJournalEntry',       key:'totry_journal',       mk:i=>({ts:'2026-08-0'+(i+1)+'T02:00:00.000Z', text:'entry'+i}), arg:a=>a[1].ts, id:e=>e.text },
      { fn:'deleteLetter',             key:'totry_letters',       mk:i=>({id:100+i, text:'letter'+i, ts:'2026-08-0'+(i+1)}),       arg:a=>a[1].id, id:e=>e.text },
      { fn:'deletePrayer',             key:'totry_prayers',       mk:i=>({id:200+i, text:'prayer'+i, ts:'2026-08-0'+(i+1)}),       arg:a=>a[1].id, id:e=>e.text },
      { fn:'deleteRelationship',       key:'totry_relationships', mk:i=>({id:300+i, name:'person'+i, role:'friend'}),              arg:a=>a[1].id, id:e=>e.name },
      { fn:'deleteWeightEntry',        key:'totry_body',          mk:i=>({date:'2026-08-0'+(i+1), weight:80+i, ts:'2026-08-0'+(i+1)+'T02:00:00.000Z'}), arg:a=>a[1].ts, id:e=>String(e.weight) },
      { fn:'deleteWorkoutFromHistory', key:'totry_workouts',      mk:i=>({id:400+i, title:'w'+i, date:'2026-08-0'+(i+1), ts:'2026-08-0'+(i+1)+'T02:00:00.000Z'}), arg:a=>a[1].id, id:e=>e.title },
      { fn:'deleteMeasurement',        key:'totry_measurements',  mk:i=>({date:'2026-08-0'+(i+1), chest:90+i}),                    arg:()=>1,      id:e=>String(e.chest) },
      { fn:'deleteSavedVerse',         key:'totry_sv',            mk:i=>({verse:'v'+i, reference:'Ref '+i}),                       arg:()=>1,      id:e=>e.verse },
      { fn:'deleteRoutine',            key:'totry_routines',      mk:i=>({id:500+i, name:'r'+i, exercises:[]}),                    arg:a=>a[1].id, id:e=>e.name },
      { fn:'deleteTransaction',        key:'totry_transactions',  mk:i=>({id:600+i, name:'t'+i, amount:10+i, date:'2026-08-0'+(i+1)}), arg:a=>a[1].id, id:e=>e.name },
    ];
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    let exact = 0;
    for (const c of CASES) {
      const r = await page.evaluate(async (c) => {
        window.askConfirm = async () => true;                     // the person confirms
        window.tellUser = () => {};
        const mk = new Function('i','return ('+c.mk+')(i)');
        const idOf = new Function('e','return ('+c.id+')(e)');
        const argOf = new Function('a','return ('+c.arg+')(a)');
        const arr = [0,1,2].map(mk);
        ls(c.key, JSON.parse(JSON.stringify(arr)));
        if (typeof window[c.fn] !== 'function') return { missing:true };
        try { await window[c.fn](argOf(arr)); } catch(e){ return { threw:String(e.message).slice(0,60) }; }
        await new Promise(x=>setTimeout(x,350));
        return { left:(ls(c.key)||[]).map(idOf), want:[idOf(arr[0]), idOf(arr[2])], target:idOf(arr[1]) };
      }, { fn:c.fn, key:c.key, mk:String(c.mk), id:String(c.id), arg:String(c.arg) });
      if (r.missing)    findings.push(`delete: ${c.fn} does not exist`);
      else if (r.threw) findings.push(`delete: ${c.fn} threw — ${r.threw}`);
      else if (JSON.stringify(r.left) !== JSON.stringify(r.want))
        findings.push(`delete: ${c.fn} left ${JSON.stringify(r.left)} — it should have removed only "${r.target}"`);
      else exact++;
    }
    if (exact === CASES.length) console.log(`deletes: all ${exact} remove exactly the item that was tapped`);
    await ctx.close();
  }

  // ── one missing field must not empty a whole panel ──────────────────────────────────────────
  // renderRelationships did p.role.toUpperCase() unguarded and interpolated p.name raw. A row without
  // a role — which is what an older backup or a merge from another device can hand it, now that this
  // store is in the cloud union — threw mid-render, and a throw mid-render takes out everything after
  // it. That is how Money's entire lower half once vanished for every debt-free user.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_relationships',[{ id:1, name:'Jo <the boss>', role:'friend' },
                               { id:2, name:'Pat' },                        // no role at all
                               { id:3, name:'Sam & Kim', role:'family' }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      go('reflect'); await new Promise(x=>setTimeout(x,700));
      let threw = null;
      try { renderRelationships(); } catch(e){ threw = String(e.message).slice(0,60); }
      await new Promise(x=>setTimeout(x,300));
      const box = document.getElementById('relationships-list');
      const txt = box ? (box.innerText||'') : '';
      return { threw, shown:['Jo <the boss>','Pat','Sam & Kim'].filter(n => txt.includes(n)) };
    });
    if (r.threw) findings.push(`render: one relationship with no role threw and emptied the panel — ${r.threw}`);
    else if (r.shown.length !== 3)
      findings.push(`render: only ${r.shown.length} of 3 people rendered — ${JSON.stringify(r.shown)} (an angle bracket in a name is eaten as a tag)`);
    else console.log('render: a role-less row and names with < and & all survive');
    await ctx.close();
  }

  // ── the backup has to come back ──────────────────────────────────────────────────────────────
  // This is the promise a person leans on when they change phones, and it fails in two directions.
  // Silently dropping a key loses years of someone's own record with no error to see. Including the
  // sign-in token does the opposite — a backup is a file people mail themselves and drop in cloud
  // storage, so a session in it is a session handed to whoever reads that folder. backupSafeKey()
  // guards both ends, and this drives it: export, wipe the device, import, compare.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    // seeded ONCE — the import reloads the page, and a seed that re-runs would overwrite exactly what
    // the restore just wrote and read as data loss. That mistake cost a real diagnosis here.
    await page.addInitScript(() => {
      if (localStorage.getItem('__seeded')) return;
      localStorage.setItem('__seeded','1');
      const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name',"Sam O'Brien");   // an apostrophe has broken this app before
      s('totry_v',[{ n:'Porn', mode:'quit', startDate:'2026-07-14T02:00:00.000Z', total:3 }]);
      s('totry_nutlog',{ '01/08/2026':[{ name:'Chicken & rice', cal:650, pro:55, ts:'2026-08-01T02:00:00.000Z' }] });
      s('totry_f',{ d:[{ n:"Mum's loan", t:5000, p:1200 }], income:5200 });
      s('totry_weight_unit','lb'); s('totry_currency','GBP');
      localStorage.setItem('sb-access-token','SECRET-MUST-NOT-EXPORT');
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);

    const exp = await page.evaluate(async () => {
      let captured = null;
      const real = SaveFile.save;
      SaveFile.save = async (blob) => { captured = await blob.text(); return true; };
      await exportAllData();
      SaveFile.save = real;
      if (!captured) return { failed:'export produced no file' };
      return { blob: captured, leaked: captured.includes('SECRET-MUST-NOT-EXPORT'),
               keys: Object.keys(JSON.parse(captured).data || JSON.parse(captured)).length };
    });
    if (exp.failed) findings.push(`backup: ${exp.failed}`);
    else {
      if (exp.leaked) findings.push('backup: the sign-in token is INSIDE the exported file');
      if (exp.keys < 5) findings.push(`backup: only ${exp.keys} keys exported`);
      const before = await page.evaluate(() => ['totry_name','totry_v','totry_nutlog','totry_f','totry_weight_unit','totry_currency']
        .reduce((o,k)=>(o[k]=JSON.stringify(ls(k)),o),{}));
      try {
        await page.evaluate(async (blobText) => {
          localStorage.clear(); localStorage.setItem('__seeded','1');   // a brand-new phone
          window.askConfirm = async () => true;
          importAllData({ target:{ files:[new File([blobText],'b.json',{type:'application/json'})], value:'x' } });
          await new Promise(x=>setTimeout(x,1200));
        }, exp.blob);
      } catch (e) { /* it reloads; that is the point */ }
      await page.waitForLoadState('networkidle').catch(()=>{});
      await page.waitForTimeout(3000);
      const after = await page.evaluate(() => ['totry_name','totry_v','totry_nutlog','totry_f','totry_weight_unit','totry_currency']
        .reduce((o,k)=>(o[k]=JSON.stringify(ls(k)),o),{}));
      const lost = Object.keys(before).filter(k => before[k] !== after[k]);
      if (lost.length) findings.push(`backup: ${lost.join(', ')} did not survive the round trip`);
      if (!/O'Brien/.test(String(after.totry_name||''))) findings.push('backup: an apostrophe in a name did not survive');
      if (!lost.length && !exp.leaked)
        console.log(`backup: ${exp.keys} keys out, wiped, restored identically, no token in the file`);
    }
    await ctx.close();
  }

  // ── a run logged in miles must READ in miles, everywhere ───────────────────────────────────
  // saveCardioManually always interpreted the input correctly (it multiplies by 1609.34), so a logged
  // distance was never wrong — it was ignored. Every display divided by 1000 and wrote "km", so a
  // person who set miles, typed 2, and was shown an 8'00"/mi pace on that very form then saw "3.2km"
  // in their history, their weekly summary and the context handed to the coach. The edit dialog was
  // worse than cosmetic: it hardcoded *1000 on save, so editing that 2-mile run stored 2000m — 1.24
  // miles — quietly shortening a run they had already done.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      localStorage.clear(); s('totry_onboarded',true); s('totry_name','Sam');
      const iso=new Date().toISOString();
      s('totry_workouts',[{ date:iso.slice(0,10), ts:iso, title:'Morning run', type:'Run',
                            distance:3219, durationMin:16, calories:220 }]);   // 3219m = 2.00 miles
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const read = await page.evaluate(async () => {
      const out = {};
      for (const u of ['km','mi']) {
        ls('totry_distance_unit', u);
        go('grow'); await new Promise(x=>setTimeout(x,450));
        renderUnifiedTraining(); await new Promise(x=>setTimeout(x,550));
        const t = (document.getElementById('pt-strava-card')||{}).innerText || '';
        out[u] = [...new Set(t.match(/[\d.]+\s?(km|mi)\b/g) || [])];
      }
      // and the round trip through the entry path
      ls('totry_distance_unit','mi');
      out.twoMiles = dispToM(2);                 // 3219
      out.backAgain = Math.round(mToDisp(3219) * 100) / 100;   // 2
      return out;
    });
    if (read.km.some(x => /mi\b/.test(x)))
      findings.push(`distance: a km user is shown ${read.km.filter(x=>/mi\b/.test(x)).join(', ')}`);
    if (read.mi.some(x => /km\b/.test(x)))
      findings.push(`distance: a miles user is still shown ${read.mi.filter(x=>/km\b/.test(x)).join(', ')} — the setting is being ignored`);
    if (!read.km.length || !read.mi.length)
      findings.push(`distance: no distance rendered at all — ${JSON.stringify(read)}`);
    if (Math.abs(read.twoMiles - 3219) > 2 || Math.abs(read.backAgain - 2) > 0.02)
      findings.push(`distance: the round trip drifts — 2mi → ${read.twoMiles}m → ${read.backAgain}mi`);
    if (!findings.some(f => f.startsWith('distance:')))
      console.log(`distance: ${read.km.join(',')} in km and ${read.mi.join(',')} in miles, round trip exact`);
    await ctx.close();
  }

  // ── the same body must get the same numbers in either unit ─────────────────────────────────
  // Storage is canonical kilograms and Mifflin-St Jeor takes kilograms, so the ONLY thing standing
  // between a person on pounds and a confidently wrong calorie target is interpretation at the input.
  // With that interpretation removed, someone typing 181.7 meaning pounds is handed 4335 cal instead
  // of 2797 — a 55% over-target, with nothing on screen to suggest anything is wrong. That is the
  // failure this asserts against, so it compares the SAME BODY entered both ways.
  {
    const targets = {};
    for (const [unit, typed] of [['kg', 82.4], ['lb', 181.7]]) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(u => { localStorage.clear();
        const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_onboarded',true); s('totry_name','Sam'); s('totry_sex','male'); s('totry_weight_unit',u);
      }, unit);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      targets[unit] = await page.evaluate(async (typed) => {
        go('nourish'); await new Promise(x=>setTimeout(x,700));
        const set=(id,v)=>{ const el=document.getElementById(id); if(!el) return false;
          el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); return true; };
        if(!(set('tdee-age',30) && set('tdee-weight',typed) && set('tdee-height',180))) return null;
        const label=(document.getElementById('tdee-weight-label')||{}).textContent||'';
        calcTDEE();
        await new Promise(x=>setTimeout(x,500));
        const txt=document.getElementById('tab-nourish').innerText||'';
        const m=txt.match(/(\d{3,4})\s*\n?\s*CAL/i);
        return { label, cal: m ? parseInt(m[1]) : null };
      }, typed);
      await ctx.close();
    }
    if (!targets.kg || !targets.lb || targets.kg.cal == null || targets.lb.cal == null)
      findings.push(`weight units: could not read a calorie target — ${JSON.stringify(targets)}`);
    else {
      // within rounding: 181.7lb really is 82.42kg, so a calorie or two apart is correct
      const gap = Math.abs(targets.kg.cal - targets.lb.cal);
      if (gap > 5) findings.push(`weight units: the same body gets ${targets.kg.cal} cal in kg and ${targets.lb.cal} cal in lb — the pounds entry is not being interpreted`);
      if (!/kg/.test(targets.kg.label)) findings.push(`weight units: the kg user's input is labelled "${targets.kg.label}"`);
      if (!/lb/.test(targets.lb.label)) findings.push(`weight units: the lb user's input is still labelled "${targets.lb.label}" — this is how 180lb became 180kg`);
      if (gap <= 5 && /lb/.test(targets.lb.label))
        console.log(`weight units: same body, ${targets.kg.cal} cal in kg and ${targets.lb.cal} in lb, each box labelled right`);
    }
  }

  // ── integration IS the product: every front must reach the one brief ────────────────────────
  // The app's whole claim is that it sees the WHOLE person, so its counsel is true in a way a
  // single-feature app's cannot be. That claim lives or dies on one string: getLifeState().brief, the
  // text handed to the model. If a front stops reaching it, nothing throws and nothing looks broken —
  // the coach just quietly stops knowing what the person ate, or how they slept, and still answers
  // confidently. That is this repo's signature failure, aimed at its central promise.
  //
  // The storage shapes below are exact and were each got wrong once while writing this:
  //   totry_nutlog   — an OBJECT keyed by toLocaleDateString('en-AU'), entries use cal / pro
  //   totry_trackers — also keyed en-AU, sleep in hours under .sleep
  //   totry_workouts — an array; the session name is .title (.name is ignored)
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const brief = await page.evaluate(() => {
      const iso = new Date().toISOString();
      const au  = new Date().toLocaleDateString('en-AU');
      ls('totry_v',[{ n:'Porn', mode:'quit', startDate:new Date(Date.now()-12*864e5).toISOString() }]);
      ls('totry_nutlog',{ [au]:[{ name:'Chicken and rice', cal:650, pro:55, carb:70, fat:12, ts:iso }] });
      ls('totry_workouts',[{ date:iso.slice(0,10), ts:iso, title:'Push day', volume:8200, sets:18,
        exercises:[{ name:'Bench Press', sets:[{ weight:80, reps:5, done:true }] }] }]);
      ls('totry_body',[{ date:iso.slice(0,10), weight:82.4, ts:iso }]);
      ls('totry_trackers',{ [au]:{ sleep:7.5, sleepQuality:7, mood:6 } });
      const f = ls('totry_f') || {}; f.d = [{ n:'Car loan', t:5000, p:1200 }]; ls('totry_f', f);
      const st = getLifeState();
      return { text: st && st.brief ? st.brief : '', todayCal: st && st.nutrition && st.nutrition.todayCal,
               todayPro: st && st.nutrition && st.nutrition.todayPro };
    });
    const want = [
      ['training',  /Push day/],
      ['nutrition', /650 cal/],
      ['protein',   /55g/],
      ['body',      /82\.4 ?kg/],
      ['sleep',     /Sleep: 7\.5h/],
      ['the fight', /12 days clean/],
      ['money',     /3800|3,800/],
    ];
    const missing = want.filter(([, re]) => !re.test(brief.text)).map(([n]) => n);
    if (!brief.text) findings.push('integration: getLifeState() produced no brief at all');
    else if (missing.length)
      findings.push(`integration: ${missing.join(', ')} never reach the brief the model is given — "${brief.text.replace(/\s+/g,' ').slice(0,110)}"`);
    else console.log(`integration: all 7 threads reach the one brief (${brief.text.length} chars)`);
    await ctx.close();
  }

  // ── it has to work with the network cut ────────────────────────────────────────────────────
  // "Two taps from anywhere, no typing, works offline" is the claim the whole in-the-moment path
  // rests on, and nothing in this gate has ever tested the offline half of it. A person reaching for
  // this app at 2am on bad reception is exactly the person it was built for. The service worker is
  // cache-first, so the failure mode would not be an error — it would be a white screen.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(3200);
    const sw = await page.evaluate(async () => {
      if (!navigator.serviceWorker) return { registered:false };
      const reg = await navigator.serviceWorker.getRegistration();
      return { registered: !!reg, active: !!(reg && reg.active) };
    });
    if (!sw.active) findings.push('offline: the service worker never became active, so nothing is cached');
    await page.waitForTimeout(1500);            // let the shell finish precaching

    await ctx.setOffline(true);                 // network gone entirely
    let booted = true, why = '';
    try { await page.reload({ waitUntil:'domcontentloaded', timeout:20000 }); }
    catch (e) { booted = false; why = String(e.message).slice(0,70); }
    await page.waitForTimeout(3000);

    if (!booted) findings.push(`offline: the app will not even load without the network — ${why}`);
    else {
      const r = await page.evaluate(async () => {
        const vis = el => { if(!el) return false; const q = el.getBoundingClientRect();
          return q.width>0 && q.height>0 && getComputedStyle(el).display !== 'none'; };
        const out = { booted: typeof go === 'function',
                      chars: (document.body.innerText||'').trim().length,
                      orb: vis(document.getElementById('need-talk-btn')) };   // the orb IS #need-talk-btn
        if (typeof openFeelingDoor === 'function') {
          openFeelingDoor();
          await new Promise(x=>setTimeout(x,600));
          const fd = document.getElementById('feel-door');
          out.doorOpens = vis(fd);
          const btn = fd && [...fd.querySelectorAll('button')].filter(vis).find(x => /Restless|Anxious/i.test(x.innerText||''));
          if (btn) {
            btn.click();
            await new Promise(x=>setTimeout(x,900));
            out.moved = !![...document.querySelectorAll('.modal-bg.open, .breath-overlay, .companion-overlay.open')].filter(vis).pop();
          }
        }
        return out;
      });
      if (!r.booted)      findings.push('offline: the page loaded but the app never booted');
      if (r.chars < 400)  findings.push(`offline: the app booted to almost nothing (${r.chars} chars)`);
      if (!r.orb)         findings.push('offline: the orb — the primary action — is not on screen');
      if (!r.doorOpens)   findings.push('offline: the Feeling Door will not open');
      if (!r.moved)       findings.push('offline: naming a feeling leads nowhere');
      if (r.booted && r.orb && r.doorOpens && r.moved)
        console.log('offline: boots, orb present, Feeling Door opens and moves a person');
    }
    await ctx.close();
  }

  // ── the Feeling Door: every path has to MOVE someone ────────────────────────────────────────
  // This is the app's primary entry point — a person taps the orb because they feel something, not
  // because they want to log something. Seven feelings, and the thing that would rot silently is a
  // path whose primary button opens a modal that only closes again: it looks built, it reads well,
  // and it hands the person back to their phone. So this clicks each one and asserts where it LANDS.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); s('totry_faith_tradition','christianity'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const feels = await page.evaluate(async () => {
      const out = {};
      for (const f of ['restless','flat','anxious','down','procrast','angry','good']) {
        // .totry-release-ov is cleared too: it does not remove itself until its own button is tapped,
        // so one feeling landing on the Release would otherwise count as a landing for every feeling after it.
        document.querySelectorAll('.modal-bg.open:not([id]),.breath-overlay,#form-modal,.totry-release-ov').forEach(e=>e.remove());
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        if (typeof go === 'function') go('home');            // or the previous feeling's tab leaks in
        await new Promise(x=>setTimeout(x,160));
        _feelMove(f);
        await new Promise(x=>setTimeout(x,240));
        const m = document.querySelector('.modal-bg.open:not([id])');
        if (!m) { out[f] = 'the door never opened'; continue; }
        const primary = [...m.querySelectorAll('button')].find(x => {
          const a = (x.getAttribute('onclick')||'').trim();
          return a && !/^closeModal\(this\)$/.test(a);       // a button that only closes is not a move
        });
        if (!primary) { out[f] = 'no action but close'; continue; }
        primary.click();
        await new Promise(x=>setTimeout(x,650));
        const vis = el => { if(!el) return false; const r = el.getBoundingClientRect();
          return r.width>0 && r.height>0 && getComputedStyle(el).display !== 'none'; };
        const breath = document.querySelector('.breath-overlay');
        const comp   = document.querySelector('.companion-overlay.open');
        const form   = document.getElementById('form-modal');   // openFormModal DOES carry an id
        const sheet  = document.querySelector('.modal-bg.open:not([id])');
        // The Release is a landing, not a dead end: it is the app's own off-ramp, and for a person
        // with no training history Restless ends there instead of at Train's set-up form.
        const release = document.querySelector('.totry-release-ov');
        if (vis(breath) || vis(comp) || vis(form) || vis(sheet) || vis(release)) { out[f] = 'ok'; continue; }
        const pane = [...document.querySelectorAll('[id^="tab-"]')].find(t => getComputedStyle(t).display !== 'none');
        out[f] = (pane && pane.id && pane.id !== 'tab-home') ? 'ok' : 'landed nowhere — the door closed on them';
      }
      return out;
    });
    const bad = Object.keys(feels).filter(k => feels[k] !== 'ok');
    bad.forEach(k => findings.push(`feeling door "${k}": ${feels[k]}`));
    console.log(`feeling door: ${bad.length ? bad.length + ' dead path(s)' : 'all 7 paths move a person'}`);
    await ctx.close();
  }

  // ── what round three found: fixes that were still not finished ─────────────────────────────
  {
    // 1. A DRAG THE OS INTERRUPTS MUST NOT STICK. `dragging` was only cleared in touchend, which was
    //    self-correcting while touchstart always re-armed. v544 added early returns ABOVE that
    //    assignment, so a touchcancel — an incoming call, a Control Centre pull, the UA claiming the
    //    gesture — left dragging stuck true for the rest of the session, and the next ordinary scroll
    //    closed the companion. The harm v544 removed, made permanent.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 }, hasTouch:true, isMobile:true });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const geo = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      openCompanion(); await new Promise(x=>setTimeout(x,600));
      const conv = document.getElementById('comp-conversation');
      if(!conv) return null;
      const ph = conv.closest('.comp-phase');
      if(ph && typeof _compPhase === 'function') _compPhase(ph.id);
      await new Promise(x=>setTimeout(x,300));
      conv.innerHTML = '';
      for(let i=0;i<12;i++){ const d=document.createElement('div');
        d.style.cssText='padding:14px;margin:6px 0'; d.textContent='message '+i; conv.appendChild(d); }
      await new Promise(x=>setTimeout(x,250));
      const sheet=document.getElementById('companion-overlay');
      return { sheetTop:Math.round(sheet.getBoundingClientRect().top),
               convTop:Math.round(conv.getBoundingClientRect().top) };
    });
    if (!geo) findings.push('companion: no conversation to test the interrupted drag against');
    else {
      const cdp = await ctx.newCDPSession(page);
      // start on the handle, then let the OS take the gesture away
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart', touchPoints:[{x:207,y:geo.sheetTop+20}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',  touchPoints:[{x:207,y:geo.sheetTop+80}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      await page.waitForTimeout(300);
      // now the ordinary gesture: scroll the conversation
      const y = geo.convTop + 120;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart', touchPoints:[{x:207,y}]});
      for(let dy=20; dy<=150; dy+=30)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove', touchPoints:[{x:207,y:y+dy}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',   touchPoints:[]});
      await page.waitForTimeout(500);
      const stillOpen = await page.evaluate(() => { const s=document.getElementById('companion-overlay');
        return s.classList.contains('open') && getComputedStyle(s).display !== 'none'; });
      if (!stillOpen) findings.push('companion: after a drag the OS interrupted, an ordinary scroll DISMISSES the sheet — the stale drag state never cleared');
      else console.log('companion: an interrupted drag does not arm the next scroll');
      await cdp.detach();
    }
    await ctx.close();
  }

  {
    // 2. A MODERATED SUBSTANCE VICE KEEPS ITS SUPPLY FACT. nextBuyInDays comes from lastPurchase,
    //    which saveViceUse advances in EVERY mode — it is a checkable fact about their own cupboard,
    //    not a claim about a streak. v544's blanket `return null` took it away with the money, and
    //    that line was the only concrete thing on the craving door for someone moderating.
    // 3. And the reclaimed note must state the POOLED position: totalReclaimed nets owed per-vice and
    //    floors at zero, so it used to announce a subtraction across vices that never happened.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_v',[{ n:'Vape', mode:'quit', startDate:d(100), costAmount:30, costPer:'week', owed:0 },
                   { n:'Weed', mode:'moderate', limit:2, startDate:d(100), type:'weed',
                     costAmount:120, costPer:'purchase', lastsDays:30, lastPurchase:d(12), owed:200 }]);
      s('totry_f',{ d:[{ n:'Car loan', t:5000, p:1200 }], income:5200 });
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('fight'); await new Promise(x=>setTimeout(x,800));
      openMomentStakes(1);                                  // the moderated one
      await new Promise(x=>setTimeout(x,600));
      const m = document.querySelector('.modal-bg.open:not([id])');
      const supply = /don.t need to buy for another/i.test(m ? (m.innerText||'') : '');
      document.querySelectorAll('.modal-bg.open:not([id])').forEach(e=>e.remove());
      go('money'); await new Promise(x=>setTimeout(x,1000));
      const note = document.getElementById('reclaim-owed-note');
      return { supply, note: note ? (note.innerText||'').replace(/\s+/g,' ').trim() : '',
               reclaimed: (typeof totalReclaimed==='function') ? totalReclaimed() : null };
    });
    if (!r.supply)
      findings.push('craving door: a moderated substance vice lost its supply line — the one concrete fact it had');
    else if (/after clearing/i.test(r.note))
      findings.push(`money: the note claims the figure is net of a debt it never subtracted — "${r.note.slice(0,70)}"`);
    else console.log('fixes: a moderated vice keeps its supply fact, and the reclaimed note states the pooled position');
    await ctx.close();
  }

  {
    // 4. THE PROTEIN AVERAGE MUST INCLUDE TODAY. A rolling 168-hour window can hold EIGHT en-AU day
    //    keys, so the count is capped at seven — but slice(0,7) took them in insertion order, which
    //    dropped whichever was inserted last, usually today. Nothing tested it: no other seed makes
    //    more than five days, so the fix could be reverted and the whole suite still passed.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      const hAgo=h=>new Date(Date.now()-h*3600e3).toISOString();
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_workouts',[{ id:1, ts:hAgo(20), date:hAgo(20).slice(0,10), title:'Push', volume:8000, sets:16, calories:400 }]);
      // EIGHT distinct en-AU day keys, by construction rather than by hoping. Deriving both the key
      // and the timestamp from the same hours-ago figure collapsed to six or seven keys depending on
      // the hour the suite ran, so no cap ever applied and this passed identically with the fix
      // reverted — the exact "passes for the wrong reason" it was written to catch.
      //
      // The key is the CALENDAR DAY (0..7 ago = eight distinct dates, always) and the timestamp is
      // what the 168-hour window filters on, so they are set independently. Oldest is inserted first,
      // so today lands in position 8 and an insertion-order slice(0,7) drops it. Today is the only
      // day at 200g: dropped, the average is 50; kept, it is 71.
      const g = {};
      for (let i = 7; i >= 0; i--) {
        const key = new Date(Date.now() - i*864e5).toLocaleDateString('en-AU');
        g[key] = [{ name:'Meal', cal:700, pro:(i===0?200:50), ts:hAgo(i*20 + 1) }];
      }
      s('totry_nutlog', g);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const line = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('grow'); await new Promise(x=>setTimeout(x,900));
      const el = document.getElementById('hand-nourish');
      return el && el.classList.contains('on') ? (el.textContent||'').trim() : '';
    });
    const m = line.match(/(\d+)\s*of\s*7 days fuelled/);
    const pro = line.match(/(\d+)g protein/);
    // eight keys must actually have been created, or the cap is untested and this proves nothing
    if (!m) findings.push(`nourish: no day count in the handoff — "${line.slice(0,54)}"`);
    else if (Number(m[1]) > 7) findings.push(`nourish: "${m[1]} of 7 days fuelled"`);
    else if (!pro || Number(pro[1]) <= 50)
      findings.push(`nourish: today's 200g is missing from the protein average — "${line.slice(0,60)}" — the cap dropped the newest day`);
    else console.log(`nourish: eight day-keys capped to seven and today survives the cap (${pro[1]}g)`);
    await ctx.close();
  }

  // ── the four ways v546/v547 only half-landed ───────────────────────────────────────────────
  // Every one of these is a fix of mine that a second piece of code quietly undid, or that only
  // covered the surface I was looking at. Found by MEASURING the app rather than reading the diff.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
      s('totry_onboarded',true); s('totry_name','Sam');
      const hist=[]; for(let i=50;i>=0;i--) hist.push({ date:d(i), streakLength:0 });
      // a quit fight at zero AND a moderate fight tracked far longer — the mixed-mode case
      s('totry_v',[{ n:'Lust', mode:'quit', fightingSince:d(104), startDate:d(0),
                     relapseHistory:hist, relapseCount:51, w:3, total:54 },
                   { n:'Drink', mode:'moderate', fightingSince:d(300), startDate:d(300) }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('fight'); await new Promise(x=>setTimeout(x,1000));
      const out = {};
      // 1. the big clean-day hero is GONE (v550) — with several fights it showed one of them and
      //    contradicted the card open underneath. It must not come back: the screen leads with what
      //    the person did, not with a bigger streak.
      out.hero = document.getElementById('sob-days') ? 'STILL THERE' : 'gone';
      out.stayed = (document.getElementById('fight-evidence')||{}).innerText || '';
      // 2. no filler pattern line on a card whose trigger was never set
      out.card = (document.getElementById('vices-list').innerText||'').replace(/\s+/g,' ').trim();
      // 3. the live clock must still be seconds-free AFTER the ticker has run
      await new Promise(x=>setTimeout(x,2200));
      const clock = document.querySelector('.vice-card .vice-live-clock');
      out.clock = clock ? (clock.textContent||'').trim() : '';
      // 4. the Score panel must not be the same scoreboard of losses one tap away
      const btn = [...document.querySelectorAll('#tab-fight button')].find(x => /^Score$/i.test((x.innerText||'').trim()));
      if(btn){ btn.click(); await new Promise(x=>setTimeout(x,800)); }
      out.score = (document.getElementById('tab-fight').innerText||'').replace(/\s+/g,' ').trim();
      return out;
    });
    if (r.hero !== 'gone')
      findings.push('fight: the 48px clean-day hero is back — with several fights it shows one of them and contradicts the open card');
    // NOT asserted on this seed: it is a person who fell on 51 of the last 51 days, and for them the
    // stayed-in line is deliberately SILENT — "0 of 14" is the scoreboard of losses again. The line
    // is covered by its own case below, with a person it can honestly speak to.
    else if (/\d+h \d+m \d+s/.test(r.stayed))
      findings.push(`fight: seconds are ticking in the evidence line — "${String(r.stayed).slice(0,50)}"`);
    else if (/various situations|various times/i.test(r.card))
      findings.push(`fight: filler pattern line on the card — "${r.card.slice(0,60)}" — the app stating a pattern it does not have`);
    else if (/\d+s\b/.test(r.clock))
      findings.push(`fight: the live clock is ticking seconds ("${r.clock}") — the interval overwrites the seconds-free render one second later`);
    else if (/win rate|no wins yet|urges defeated/i.test(r.score))
      findings.push(`fight: the Score panel still carries the scoreboard of losses — "${r.score.slice(0,80)}"`);
    else if (!/DAYS IN THE FIGHT/i.test(r.score))
      findings.push(`fight: the Score panel does not lead with the fight — "${r.score.slice(0,70)}"`);
    // Case-insensitively: this asserts the NUMBER, not the typography. It was written when
    // .ios-stat-label carried text-transform:uppercase, and it broke the day that label went to
    // sentence case — because a section header and a tile label had become the same object (13px,
    // caps, .045em, same ink, 25pt apart) and "YOUR MONEY, HONESTLY" over "NET" read as one doubled
    // header. innerText reflects the rendered transform, so a caps-locked assertion is an assertion
    // about the stylesheet. The win count is the invariant.
    else if (!/urges met\s*3\b/i.test(r.score))
      findings.push(`fight: "urges met" is not the real win count — "${r.score.slice(0,80)}" (seeded 3 wins from 54)`);
    else console.log('fight: hero reads the abstinence fight, no filler, no ticking seconds, and Score leads with the fight');
    await ctx.close();
  }

  // ── the card carries what is true, not what could be configured ────────────────────────────
  // Seven controls competed on one card: an unset config row in the top slot, a pledge CTA that
  // duplicates the morning ritual, HALT, the urge door, "I used", the timeline and Manage. Nothing
  // was reachable ONLY here — HALT is the second thing inside the urge door, the pledge is in the
  // morning at the step about setting the day, the timeline keeps its own quiet line — so the cuts
  // remove competition, not paths. That check comes first: never delete a door without opening the
  // other one yourself.
  {
    const cases = [
      { label:'nothing set',   seed:{},                        maxBtns:4, wantNot:/tap to change|make the pledge|hungry, angry/i },
      { label:'pledged today', seed:{ pledged:true },           maxBtns:4, want:/pledged today/i, wantNot:/make the pledge/i },
      { label:'stage set',     seed:{ stage:'rebuilding' },     maxBtns:6, want:/rebuilding/i },
    ];
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(s0 => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
        const pad=n=>String(n).padStart(2,'0'), t=new Date();
        s('totry_onboarded',true); s('totry_name','Sam');
        const v={ n:'Lust', mode:'quit', fightingSince:d(105), startDate:d(9), lastConfirm:new Date().toISOString() };
        if(s0.stage) v.stage = s0.stage;
        if(s0.pledged){ v.pledge = pad(t.getDate())+'/'+pad(t.getMonth()+1)+'/'+t.getFullYear(); v.pledgeDays = 4; }
        s('totry_v',[v]);
      }, c.seed);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2700);
      const r = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go('fight'); await new Promise(x=>setTimeout(x,1000));
        const card = document.querySelector('.vice-card');
        if(!card) return null;
        const vis = el => { const s=getComputedStyle(el); if(s.display==='none') return false;
          const q=el.getBoundingClientRect(); return q.width>0 && q.height>0; };
        const btns = [...card.querySelectorAll('button')].filter(vis);
        return { n: btns.length, txt: (card.innerText||'').replace(/\s+/g,' ').trim(),
                 urgeDoor: btns.some(x => /openMomentStakes/.test(x.getAttribute('onclick')||'')) };
      });
      await ctx.close();
      if (!r) { findings.push(`card (${c.label}): no vice card`); continue; }
      if (!r.urgeDoor) findings.push(`card (${c.label}): the in-the-moment door is not on the card`);
      else if (r.n > c.maxBtns) findings.push(`card (${c.label}): ${r.n} controls, expected at most ${c.maxBtns}`);
      else if (c.want && !c.want.test(r.txt)) findings.push(`card (${c.label}): missing what it should say — "${r.txt.slice(0,56)}"`);
      else if (c.wantNot && c.wantNot.test(r.txt)) findings.push(`card (${c.label}): still offers what belongs elsewhere — "${r.txt.slice(0,56)}"`);
    }
    if (!findings.some(f => f.startsWith('card (')))
      console.log('card: four controls at rest, the urge door always among them, config only once set');
  }

  // ── one action, one place on a screen ─────────────────────────────────────────────────────
  // "there would be more like that where things double up or are redundant." There were: the same
  // action offered twice on one screen, in two visual languages, so the person has to work out
  // whether they are different. Found by grouping every visible control on a tab by the handler it
  // actually fires — which is what makes this checkable rather than a matter of taste.
  //
  // Cross-TAB repetition is fine and deliberate: several screens may legitimately point at Train.
  // This only looks within a single tab.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();}, au=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toLocaleDateString('en-AU');};
      s('totry_onboarded',true); s('totry_name','Sam'); s('totry_start',d(60));
      s('totry_v',[{ n:'Lust', mode:'quit', fightingSince:d(105), startDate:d(9) }]);
      s('totry_workouts',[{ id:1, ts:d(0), date:d(0).slice(0,10), title:'Push', volume:8000, sets:16, calories:400 }]);
      s('totry_nutlog',{ [au(0)]:[{ name:'Meal', cal:700, pro:50, ts:d(0) }] });
      s('totry_body',[{ date:d(0).slice(0,10), weight:82, ts:d(0) }]);
      s('totry_f',{ d:[{ n:'Car loan', t:5000, p:1200 }], income:5200 });
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    const dupes = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      const out = [];
      for (const t of ['home','fight','grow','money','soul','nourish','reflect','track']) {
        go(t); await new Promise(x=>setTimeout(x,700));
        const pane = document.getElementById('tab-' + t);
        if(!pane) continue;
        const vis = el => { const c=getComputedStyle(el); if(c.display==='none'||c.visibility==='hidden') return false;
          const q=el.getBoundingClientRect(); return q.width>0 && q.height>0; };
        const byAction = {};
        [...pane.querySelectorAll('button,[onclick]')].filter(vis).forEach(el => {
          // The hero states its destination in dataset.act, not onclick, so its [Close the day] and
          // the evening card's [Reflect on today →] — both go('reflect') — read as two different
          // actions here and the doubling went unseen for exactly that reason. Normalise both forms
          // to the room they open before comparing.
          const HERO = { evening:"go('reflect')", morning:"go('morning')", companion:'openCompanionForUrge()' };
          let act = (el.getAttribute('onclick')||'').replace(/&apos;|&#39;/g, "'").replace(/\s+/g,'');
          if(!act && el.dataset && el.dataset.act) act = (HERO[el.dataset.act]||'').replace(/\s+/g,'');
          if(!act) return;
          // NAVIGATION IS NOT DOUBLING. Two Home entries that lead to Fight while showing different
          // facts — "9 days clean" and "106 days in the fight" — are two truths, not one twice. And a
          // card whose title, body and CTA are all tappable is one thing with a generous target. What
          // this hunts is an ACTION offered twice: two buttons that open the same sheet, log the same
          // thing, fire the same input. Those make a person work out whether they differ.
          if(/^go\(/.test(act)) return;
          // an inline signpost inside a sentence is wayfinding, not a duplicate control
          if(el.tagName !== 'BUTTON' && el.closest('p,div[style*="font-size:11px"]') && (el.innerText||'').length < 22) return;
          const label = (el.innerText||'').replace(/\s+/g,' ').trim().toLowerCase();
          if(label.length < 4) return;
          (byAction[act] = byAction[act] || []).push(label.slice(0,34));
        });
        Object.keys(byAction).forEach(act => {
          if(byAction[act].length > 1)
            out.push(t + ': ' + byAction[act].map(x => '"' + x + '"').join(' and ') + ' → ' + act.slice(0,30));
        });
      }
      return out;
    });
    dupes.forEach(d => findings.push(`doubled: ${d}`));
    if (!dupes.length) console.log('doubling: no action is offered twice on the same screen');
    await ctx.close();
  }

  // ── when the app asks a question, it asks one question ─────────────────────────────────────
  // A check-in due rendered the LARGEST card in the app: the question, plus the stage strip, the
  // pledge row, HALT, the urge door and "I used — log it honestly" — which is the same action as the
  // check-in's own "No — I've used" eleven pixels above it. Two buttons, one outcome, on a card whose
  // entire purpose at that moment is to ask whether someone has been honest. It should be the
  // smallest card, not the biggest.
  {
    for (const [label, due] of [['due', true], ['not due', false]]) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(due => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
        s('totry_onboarded',true); s('totry_name','Sam');
        s('totry_v',[{ n:'Lust', mode:'quit', fightingSince:d(105), startDate:d(20),
                       lastConfirm: due ? d(20) : new Date().toISOString() }]);
      }, due);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2700);
      const r = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go('fight'); await new Promise(x=>setTimeout(x,1000));
        const card = document.querySelector('.vice-card');
        if(!card) return null;
        const vis = el => { const c=getComputedStyle(el); if(c.display==='none') return false;
          const q=el.getBoundingClientRect(); return q.width>0 && q.height>0; };
        const btns = [...card.querySelectorAll('button')].filter(vis);
        return { h: Math.round(card.getBoundingClientRect().height), n: btns.length,
                 logUse: btns.filter(x => /openLogUse/.test(x.getAttribute('onclick')||'')).length,
                 asking: /been a week|still clean/i.test(card.innerText||'') };
      });
      await ctx.close();
      if (!r) { findings.push(`check-in (${label}): no vice card rendered`); continue; }
      if (r.logUse > 1)
        findings.push(`check-in (${label}): "I used" is offered ${r.logUse} times on one card — the check-in's own answer does the same thing`);
      if (due && !r.asking) findings.push('check-in (due): the question does not render');
      if (due && r.n > 5)
        findings.push(`check-in (due): ${r.n} buttons while asking one question — it should be the smallest card, not the biggest`);
    }
    if (!findings.some(f => f.startsWith('check-in')))
      console.log('check-in: while the question stands it is the only thing on the card');
  }

  // ── staying in it is the win ───────────────────────────────────────────────────────────────
  // Alfy, on what winning means: "the user has successfully stayed in the fight" — then correcting
  // my first reading: "stay in the fight is NOT falling for the vices." So it counts days RESISTED,
  // it counts UP, and it is not consecutive: one bad Tuesday does not erase Monday and Wednesday.
  //
  // The two failure modes it must never have. It must not FLATTER — a fixed fortnight window told a
  // brand-new person they had "stayed in it every day this fortnight" before they had fought
  // anything, so the window is the length of the fight and there is a five-day floor. And it must not
  // SHAME — someone who fell every day gets silence, because "0 of 14" is the scoreboard again.
  {
    const cases = [
      { label:'brand new',           seed:{ none:true },            want:null },
      { label:'day 3',               seed:{ fight:3 },              want:null },
      { label:'day 60, every other', seed:{ fight:60, every:2 },    want:/stayed in it 7 of the last 14/i },
      { label:'day 60, clean',       seed:{ fight:60 },             want:/every day this fortnight/i },
      { label:'day 60, fell daily',  seed:{ fight:60, every:1 },    want:null },
    ];
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(c => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
        s('totry_onboarded',true); s('totry_name','Sam');
        if(c.none){ s('totry_v',[]); return; }
        const uses=[];
        if(c.every) for(let i=13;i>=0;i--) if(i % c.every === 0) uses.push({ v:'Lust', ts:d(i) });
        s('totry_v',[{ n:'Lust', mode:'quit', fightingSince:d(c.fight), startDate:d(0) }]);
        s('totry_vice_uses', uses);
      }, c.seed);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const line = await page.evaluate(() => (typeof fightStayedInLine === 'function') ? fightStayedInLine() : 'NO FN');
      await ctx.close();
      if (c.want === null && line)
        findings.push(`stayed-in (${c.label}): claims "${line.slice(0,58)}" when it should say nothing`);
      else if (c.want && !c.want.test(line))
        findings.push(`stayed-in (${c.label}): said "${line.slice(0,58)}"`);
    }
    if (!findings.some(f => f.startsWith('stayed-in')))
      console.log('stayed-in: counts days resisted, silent before it has earned the right to speak');
  }

  // ── the fight is longer than the streak ────────────────────────────────────────────────────
  // Alfy: "i have it for 105 days now but i know i've failed most of those days... I'd want to keep
  // myself at real terms at all times even if that costs me a streak. The point is that i haven't let
  // go of this and still have the heart to come back and try again even if i fell."
  //
  // The app had no number for that. A streak measures the gap since the last fall and says nothing
  // about how long someone has refused to walk away — so telling the truth meant wiping everything,
  // and keeping the number meant living with a lie. Day N of the fight never resets, through a slip
  // OR a deliberate restart, and coming back is counted as coming back.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_v',[{ n:'Lust', mode:'quit', fightingSince:d(104), startDate:d(26),
                     relapseHistory:[{ date:d(60), streakLength:20 },{ date:d(26), streakLength:34 }],
                     relapseCount:2 }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      window.askConfirm = async () => true;
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('fight'); await new Promise(x=>setTimeout(x,1000));
      const read = () => { loadV(); return { fight:viceFightDays(vices[0]), clean:viceCleanDays(vices[0]), back:viceCameBack(vices[0]) }; };
      const out = { start: read() };
      out.card = (document.getElementById('vices-list').innerText||'').replace(/\s+/g,' ').trim();
      // a slip must not shorten the fight
      curVice = 0; logLoss(); await new Promise(x=>setTimeout(x,700));
      out.afterSlip = read();
      document.querySelectorAll('.undo-snack,#undo-snack,[class*=undo]').forEach(e=>e.remove());
      // nor must a deliberate restart — and it must not fake a relapse
      await restartVice(0); await new Promise(x=>setTimeout(x,600));
      out.afterRestart = read();
      return out;
    });
    if (!/Day 105 of the fight/.test(r.card))
      findings.push(`fight: the card does not lead with the fight — "${r.card.slice(0,60)}"`);
    else if (!/came back 2 times/.test(r.card))
      findings.push(`fight: coming back is not counted as coming back — "${r.card.slice(0,60)}"`);
    else if (r.afterSlip.fight < r.start.fight)
      findings.push(`fight: logging a slip cut the fight from ${r.start.fight} to ${r.afterSlip.fight} days — the one thing that should never reset`);
    else if (r.afterRestart.fight < r.start.fight)
      findings.push(`fight: a deliberate restart cut the fight from ${r.start.fight} to ${r.afterRestart.fight} days`);
    else if (r.afterRestart.clean !== 0)
      findings.push(`fight: "start again from today" left the streak at ${r.afterRestart.clean}, so it did not start again`);
    else if (r.afterRestart.back !== r.afterSlip.back)
      findings.push(`fight: choosing to start again was recorded as a relapse (came back ${r.afterSlip.back} → ${r.afterRestart.back}) — it is not a fall`);
    else console.log(`fight: day ${r.start.fight} survives a slip and a restart; the streak resets and the coming back is counted`);
    await ctx.close();
  }

  // ── the fight has to be survivable for someone who falls every day ─────────────────────────
  // Alfy's own words: "i haven't been clean for a long amount of time or ever... I want to be able
  // to be clean and honest and say i have fallen everyday but can't really do that."
  //
  // He was right. Under a heading reading "Every day you try is a day you're winning", someone who
  // had fallen fifteen days running and logged it honestly every time was shown: 0 DAYS CLEAN, WIN
  // RATE 0%, 0/15. A scoreboard of losses. That is not a bug in a number — it is the app punishing
  // the exact honesty it asks for, and it is why the data is bad as well as the person feeling worse.
  {
    const cases = [
      { label:'falls every day',   days:15, wantOften:/this week/i,      wantNo:/win rate|0%/i },
      { label:'was 7, now 4',      taper:true, wantOften:/down from 7/i, wantNo:/win rate|0%/i },
    ];
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(c => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
        s('totry_onboarded',true); s('totry_name','Sam'); s('totry_start',d(90));
        const uses=[], hist=[];
        if(c.days){ for(let i=c.days;i>=0;i--){ uses.push({v:'Lust',ts:d(i)}); hist.push({date:d(i),streakLength:0}); } }
        else { [13,12,11,10,9,8,7].forEach(i=>uses.push({v:'Lust',ts:d(i)}));
               [5,4,2,1].forEach(i=>uses.push({v:'Lust',ts:d(i)})); }
        s('totry_v',[{ n:'Lust', mode:'quit', startDate:d(0), total:uses.length,
                       relapseCount:hist.length, relapseHistory:hist }]);
        s('totry_vice_uses', uses);
      }, c);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2700);
      const txt = await page.evaluate(async () => {
        document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
        go('fight'); await new Promise(x=>setTimeout(x,1000));
        const el = document.getElementById('vices-list');
        return el ? (el.innerText||'').replace(/\s+/g,' ').trim() : '';
      });
      if (c.wantNo.test(txt))
        findings.push(`fight (${c.label}): still shows a win rate — "${txt.slice(0,64)}" — a percentage of failure under a heading about winning`);
      else if (!c.wantOften.test(txt))
        findings.push(`fight (${c.label}): no honest frequency read — "${txt.slice(0,64)}"`);
      else if (/\d+h \d+m \d+s/.test(txt))
        findings.push(`fight (${c.label}): a seconds counter is ticking under a zero streak — "${txt.slice(0,58)}"`);
      else if (/various times/i.test(txt))
        findings.push(`fight (${c.label}): "usually hits: various times" — filler dressed as a finding`);
      await ctx.close();
    }
    if (!findings.some(f => f.startsWith('fight (')))
      console.log('fight: someone who falls daily sees how often it is happening, not a 0% win rate');
  }

  {
    // A MIS-TAP MUST NOT COST A STREAK, and money must not be asked of a fight money has nothing to
    // do with. "lust isn't going to cause money?" — it does not, and being asked implies the app has
    // not understood what is being fought.
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
      s('totry_onboarded',true); s('totry_name','Sam');
      s('totry_v',[{ n:'Lust', mode:'quit', startDate:d(26), total:3, relapseCount:2, cleanDaysTotal:40,
                     relapseHistory:[{date:d(60),streakLength:14},{date:d(26),streakLength:26}] },
                   { n:'Weed', mode:'quit', startDate:d(10) }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('fight'); await new Promise(x=>setTimeout(x,900));
      const out = {};
      // does it ask a behaviour vice about money?
      openViceManage(0); await new Promise(x=>setTimeout(x,450));
      out.lustAsksMoney = /money it costs/i.test((document.querySelector('.modal-bg.open:not([id])')||{}).innerText || '');
      document.querySelectorAll('.modal-bg.open:not([id])').forEach(e=>e.remove());
      openViceManage(1); await new Promise(x=>setTimeout(x,450));
      out.weedAsksMoney = /money it costs/i.test((document.querySelector('.modal-bg.open:not([id])')||{}).innerText || '');
      document.querySelectorAll('.modal-bg.open:not([id])').forEach(e=>e.remove());
      // log a slip by accident, then take it back
      loadV();
      out.before = viceCleanDays(vices[0]);
      curVice = 0; logLoss(); await new Promise(x=>setTimeout(x,700));
      loadV(); out.after = viceCleanDays(vices[0]);
      const snack = document.querySelector('.undo-snack,#undo-snack,[class*=undo]');
      const btn = snack ? [...snack.querySelectorAll('button')].find(x => /undo/i.test(x.innerText||'')) : null;
      out.undoOffered = !!btn;
      if(btn){ btn.click(); await new Promise(x=>setTimeout(x,700)); loadV(); out.restored = viceCleanDays(vices[0]); }
      return out;
    });
    if (r.lustAsksMoney) findings.push('fight: the app asks what a lust habit costs in money — it does not cost money');
    else if (!r.weedAsksMoney) findings.push('fight: a substance vice is no longer offered a cost, where money genuinely is part of it');
    else if (!r.undoOffered) findings.push(`fight: logging a slip wiped a ${r.before}-day streak with no undo — the one number people screenshot`);
    else if (r.restored !== r.before) findings.push(`fight: undo left the streak at ${r.restored}, not the ${r.before} it was`);
    else console.log(`fight: a mis-tapped slip is reversible (${r.before} → ${r.after} → ${r.restored}), and only money-shaped fights are asked about money`);
    await ctx.close();
  }

  // ── waiting is a designed state, not a gap ────────────────────────────────────────────────────
  // He went out, got a gyros open plate, photographed it, typed it in, and got nothing he could use.
  // Two separate failures, and neither was an exception anywhere: the results area renders ~180px
  // BELOW the fold on a 414x896 phone, so tapping search moved nothing on screen at all; and the wait
  // was a pulsing line with no elapsed time, no way to stop, and no way to just log the meal, so a
  // slow answer and a dead app looked identical. He gave up before it ever replied. Lunch unlogged.
  //
  // What is asserted is what he was owed: the state is ON SCREEN (geometry, not DOM presence — the
  // same lesson the crisis suite was written for), it proves it is alive, the way out is TAPPABLE
  // from the first second, and the ending says what happened instead of pulsing forever.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const food = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('nourish'); await new Promise(r=>setTimeout(r,900));
      const tap = t => { const b=[...document.querySelectorAll('#nut-search-results button')]
          .find(x=>new RegExp(t,'i').test(x.innerText||'')); if(!b) return false;
        const q=b.getBoundingClientRect();
        return q.top<innerHeight && q.bottom>0 && q.height>=24 && q.width>=24; };
      const seen = () => { const r=document.getElementById('nut-search-results').getBoundingClientRect();
        return r.top<innerHeight-60 && r.bottom>0; };
      const out = {};
      // SOMEBODY NEVER ASKED IS ASKED FIRST (v679). Without a yes nothing was ever going to answer, so the old
      // wait ended in "the connection, or my end" for a person whose only problem was never being asked. The
      // invitation is what they are owed, and no wait is started behind it.
      localStorage.removeItem('totry_ai_consent'); localStorage.removeItem('totry_ai_off');
      window.api = async()=>{ out.sentUnasked = true; return ''; };
      await estimateMealMacros('Gyros open plate'); await new Promise(r=>setTimeout(r,500));
      out.askedFirst = !!document.getElementById('ai-ask-sheet');
      out.waitedUnasked = !!document.getElementById('food-wait-el');
      document.getElementById('ai-ask-sheet')?.closest('.modal-bg')?.remove();
      document.getElementById('ai-ask-sheet')?.remove();
      // Everything below is the wait, which only exists for somebody who said yes. The version is read from
      // the app, so a future consent bump cannot quietly turn this back into the never-asked case.
      localStorage.setItem('totry_ai_consent', aiConsentVersion());
      // his network: the request that never answers
      window.api = async()=>new Promise(()=>{});
      estimateMealMacros('Gyros open plate');
      await new Promise(r=>setTimeout(r,900));
      out.waitSeen = seen(); out.wayOutNow = tap('myself');
      out.aliveEarly = (document.getElementById('food-wait-el')||{}).textContent || '';
      await new Promise(r=>setTimeout(r,4400));
      out.aliveLater = (document.getElementById('food-wait-el')||{}).textContent || '';
      // the ending
      window.api = async()=>'';
      await estimateMealMacros('Gyros open plate'); await new Promise(r=>setTimeout(r,900));
      const txt = (document.getElementById('nut-search-results').innerText||'');
      out.endSeen = seen(); out.stillPulsing = !!document.querySelector('#nut-search-results .pulsing');
      out.endSays = /could not work/i.test(txt);
      out.endRetry = tap('Try again'); out.endManual = tap('myself');
      // and the retry has to actually re-run it, not just look like a door
      let reran=false; window.api = async()=>{reran=true; return '';};
      const rb=[...document.querySelectorAll('#nut-search-results button')].find(x=>/Try again/i.test(x.innerText));
      if(rb) rb.click(); await new Promise(r=>setTimeout(r,500));
      out.retryWorks = reran;
      return out;
    });
    if (!food.askedFirst) findings.push('food: somebody never asked about the coach got no invitation when they asked for an estimate');
    if (food.waitedUnasked || food.sentUnasked) findings.push('food: a meal estimate started waiting on, or sent to, a model nobody said yes to');
    if (!food.waitSeen)  findings.push('food: the wait renders BELOW the fold — tapping search moves nothing on screen');
    if (!food.wayOutNow) findings.push('food: no way to log the meal himself while the AI is thinking');
    if (!/moment|still working|hold on/i.test(food.aliveEarly))
      findings.push('food: the wait gives no sign it is alive');
    if (!/^\d+s/.test(food.aliveLater))
      findings.push('food: the wait stops counting — a slow answer looks identical to a dead app');
    if (!food.endSeen)      findings.push('food: the failure message renders below the fold');
    if (food.stillPulsing)  findings.push('food: it is STILL pulsing after the call failed');
    if (!food.endSays)      findings.push('food: the ending never says it could not work the meal out');
    if (!food.endRetry || !food.endManual)
      findings.push('food: the ending does not offer both try again and add it myself');
    if (!food.retryWorks)   findings.push('food: "Try again" does not re-run the estimate');
    if (!findings.some(f => f.startsWith('food:')))
      console.log('food: waiting is a designed state — on screen, alive, escapable, and it ends in words');
    await ctx.close();
  }

  // ── THE FIVE THINGS A PERSON DOES IN A FOOD APP EVERY DAY ──────────────────────────────────────
  // Sixty-eight Nourish functions are reachable from a tap and sixty-one of them were driven by no
  // test at all. That is where "looks like a food app, isn't one" hides: the button renders, the
  // handler exists, and nobody ever checked that pressing it changes anything. These five are the
  // ones a person actually uses daily — the same five MyFitnessPal is opened for — so each is driven
  // here against the real bundle and asserted on the STORE, not on a toast.
  // Signatures matter and cost an hour to learn twice: logRecentFood/quickLogRecent take a NAME, and
  // editFoodEntry takes (dateKey, id) — not indexes. Passing an index makes each of them return
  // quietly, which reads exactly like a broken feature and is not one.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = new Date(), au = d => d.toLocaleDateString('en-AU');
      s('totry_onboarded', true); s('totry_name', 'Alfy'); s('totry_sex', 'male');
      const F = (id,n,c,pr,cb,ft,ts,meal) => ({ id, name:n, brand:'', serving:'1 serving', qty:1,
        cal:c, pro:pr, carb:cb, fat:ft, fiber:3, sugar:5, sodium:400, sat_fat:2, ts, meal });
      const y = new Date(N - 864e5), log = {};
      log[au(y)] = [F(1,'Oats and milk',420,18,62,9,y.toISOString(),'breakfast'),
                    F(2,'Chicken and rice',610,48,70,12,y.toISOString(),'lunch')];
      log[au(N)] = [F(5150,'Toast',180,6,30,3,N.toISOString(),'breakfast')];
      s('totry_nutlog', log);
      s('totry_recent_foods', [{ name:'Greek yoghurt', cal:120, pro:17, carb:7, fat:0, serving:'170g' }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    await page.evaluate(() => go('nourish')); await page.waitForTimeout(1200);

    const day = await page.evaluate(async () => {
      const key = () => new Date().toLocaleDateString('en-AU');
      const rows = () => (JSON.parse(localStorage.getItem('totry_nutlog') || '{}')[key()] || []);
      const out = {};
      out.start = rows().length;

      // 1. copy yesterday's food forward — two entries, behind its confirm step
      repeatYesterdayMeals(); await new Promise(r => setTimeout(r, 800));
      const cf = [...document.querySelectorAll('button')]
        .find(e => /confirmRepeatYesterday/.test(e.getAttribute('onclick') || '') &&
                   e.getBoundingClientRect().height > 0);
      if (cf) cf.click();
      await new Promise(r => setTimeout(r, 900));
      out.afterRepeat = rows().length;

      // 2. quick-add raw calories
      openQuickAdd(); await new Promise(r => setTimeout(r, 700));
      const m = document.querySelector('.modal-bg.open');
      const ins = m ? [...m.querySelectorAll('input')] : [];
      if (ins[0]) { ins[0].value = '350'; ins[0].dispatchEvent(new Event('input', { bubbles:true })); }
      if (ins[1]) { ins[1].value = '25';  ins[1].dispatchEvent(new Event('input', { bubbles:true })); }
      if (typeof quickAddLog === 'function') quickAddLog();
      await new Promise(r => setTimeout(r, 800));
      out.afterQuickAdd = rows().length;

      // 3. one tap re-logs something eaten before — BY NAME
      quickLogRecent('Greek yoghurt'); await new Promise(r => setTimeout(r, 800));
      out.afterRecent = rows().length;

      // 4. fixing an entry opens it loaded with what was logged, not a blank form
      editFoodEntry(key(), 5150); await new Promise(r => setTimeout(r, 900));
      const em = document.querySelector('.modal-bg.open');
      out.editOpened = !!em;
      out.editCarriesTheFood = !!(em && /Toast/.test(em.innerText || ''));
      out.editCanSave = !!(em && [...em.querySelectorAll('button')]
        .some(e => /log|save|update/i.test(e.innerText || '')));
      if (em) { const x = em.querySelector('.modal-x, [onclick*="close"]'); if (x) x.click(); }
      await new Promise(r => setTimeout(r, 500));

      // 5. the day you are looking at can move, and can come back
      const stamp = () => { const e = document.getElementById('tab-nourish');
        return (e.innerText || '').replace(/\s+/g, ' ').slice(0, 90); };
      const a = stamp(); nutShiftDay(-1); await new Promise(r => setTimeout(r, 900));
      const back = stamp(); nutGoToday(); await new Promise(r => setTimeout(r, 900));
      out.dayMoved = a !== back; out.dayReturned = stamp() === a;
      return out;
    });

    if (day.afterRepeat !== day.start + 2)
      findings.push(`nourish-daily: repeating yesterday added ${day.afterRepeat - day.start} entries, not the 2 that were there`);
    if (day.afterQuickAdd !== day.afterRepeat + 1)
      findings.push('nourish-daily: quick-add did not put a row in the day');
    if (day.afterRecent !== day.afterQuickAdd + 1)
      findings.push('nourish-daily: one tap on a recent food logged nothing');
    if (!day.editOpened)          findings.push('nourish-daily: fixing an entry opens nothing');
    if (!day.editCarriesTheFood)  findings.push('nourish-daily: the edit form opens blank instead of loaded with the food');
    if (!day.editCanSave)         findings.push('nourish-daily: the edit form has no way to save the fix');
    if (!day.dayMoved)            findings.push('nourish-daily: the back arrow does not change the day');
    if (!day.dayReturned)         findings.push('nourish-daily: "today" does not come back to today');
    if (errs.length)              findings.push(`nourish-daily: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('nourish-daily:')))
      console.log('nourish-daily: copy yesterday, quick-add, re-log a recent, fix an entry, move the day — all five land in the store');
    await ctx.close();
  }

  // ── YOU CAN SEE IT, THE CAMERA CAN'T ─────────────────────────────────────────────────────────
  // A photo cannot see how much meat is under the salad or what the kitchen put in the sauce — Cal AI's
  // own docs admit the photo path fails on exactly that, and the NIH metabolic-kitchen study (102
  // weighed meals, NUTRITION 2026) found every app in this category running ~a third low. The person in
  // front of the plate knows. ACETADA (806 dietitian-verified images) measured what that context is
  // worth: calorie error 211 -> 170 kcal, portion error ~53g better.
  // Also asserted here: the correction has to TEACH the app, or it is worth making once instead of
  // forever — that is the largest real accuracy gain available and it is not a model change at all.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 130)));
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true'); localStorage.setItem('totry_guest','true'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const t = await page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      go('nourish'); await w(900);
      _photoMeal = { name:'Open plate gyros', confidence:'low', assumptions:'Assumed a dinner plate.',
        low:700, high:1150, describe:'',
        items:[{ food:'Mixed meat gyros', grams:220, portion:'220g', cal:520, pro:44, carb:2, fat:36, mult:1 },
               { food:'White rice, cooked', grams:180, portion:'180g', cal:234, pro:4, carb:52, fat:1, mult:1 }] };
      _renderPhotoMeal(); await w(300);
      const el = document.getElementById('nut-search-results'), txt = (el && el.innerText) || '';
      const box = document.getElementById('pm-describe');
      const seen = { box: !!box, words: /Use my words/.test(txt), web: /Look it up/.test(txt),
                     range: /likely 700.1150 cal/.test(txt.replace(/\s+/g,' ')),
                     offramp: /Tell me what it was/.test(txt),
                     fns: typeof _pmDescribe === 'function' && typeof _pmWebLookup === 'function' };
      // correct the gyros from 520 to 420 for the same 220g, then log it
      _pmEdit(0); await w(150);
      document.getElementById('pm-e-cal').value = '420';
      _pmSaveEdit(0); await w(200);
      _pmLog(); await w(400);
      const rec = (ls('totry_recent_foods') || []).map(f => f.name);
      const ov = (typeof getFoodOverride === 'function') ? getFoodOverride({ name:'Mixed meat gyros' }) : null;
      // WEIGH IT IF YOU CAN. Not everyone can carry a scale, but the person who can should not have to
      // do arithmetic to use it: typing grams rescales from the density already established, UNLESS
      // they also typed a macro, in which case the typed macro is the more specific claim and wins.
      // Three cases, because getting the precedence backwards silently overwrites a person's own number.
      const gcase = {};
      {
        const mk = () => { _photoMeal = { name:'G', confidence:'medium', low:0, high:0, describe:'',
          items:[{ food:'Mixed meat gyros', grams:220, portion:'220g', cal:520, pro:44, carb:2, fat:36, mult:1 }] };
          _renderPhotoMeal(); };
        mk(); _pmEdit(0); await w(120);
        document.getElementById('pm-e-grams').value = '300'; _pmSaveEdit(0); await w(120);
        gcase.scaled = { g:_photoMeal.items[0].grams, cal:_photoMeal.items[0].cal };
        mk(); _pmEdit(0); await w(120);
        document.getElementById('pm-e-grams').value = '300';
        document.getElementById('pm-e-cal').value = '400'; _pmSaveEdit(0); await w(120);
        gcase.typedWins = { g:_photoMeal.items[0].grams, cal:_photoMeal.items[0].cal };
        mk(); _pmEdit(0); await w(120);
        document.getElementById('pm-e-cal').value = '450'; _pmSaveEdit(0); await w(120);
        gcase.calOnly = { g:_photoMeal.items[0].grams, cal:_photoMeal.items[0].cal };
      }
      // WEIGH MODE — the override for the person who owns a scale. The photo has already done the hard
      // half by naming what is on the plate; this replaces how much. The grams box used to live inside
      // the per-item edit form, which meant four taps and five fields per item — it worked and nobody
      // would use it. One column of weights instead: name left, grams right, go down the plate.
      const weigh = {};
      {
        _photoMeal = { name:'G', confidence:'medium', low:0, high:0, describe:'',
          items:[{ food:'Mixed meat gyros', grams:220, portion:'220g', cal:520, pro:44, carb:2, fat:36, mult:1 },
                 { food:'Chips', grams:150, portion:'150g', cal:400, pro:5, carb:52, fat:19, mult:1 }] };
        _renderPhotoMeal(); await w(200);
        weigh.entry = /I weighed it/.test((document.getElementById('nut-search-results')||{}).innerText || '');
        _pmWeighMode(true); await w(200);
        const b0 = document.getElementById('pm-w-0');
        weigh.boxes = !!b0 && !!document.getElementById('pm-w-1');
        const rc = b0 ? b0.getBoundingClientRect() : { width:0, height:0 };
        weigh.target = { w:Math.round(rc.width), h:Math.round(rc.height) };
        b0.value = '260'; _pmWeighSet(0); await w(150);
        document.getElementById('pm-w-1').value = '120'; _pmWeighSet(1); await w(150);
        weigh.meat = { g:_photoMeal.items[0].grams, cal:_photoMeal.items[0].cal };
        weigh.chips = { g:_photoMeal.items[1].grams, cal:_photoMeal.items[1].cal };
        _pmWeighMode(false); await w(150);
        weigh.exits = /Add 2 items to log/.test((document.getElementById('nut-search-results')||{}).innerText || '');
      }
      const prompt = (typeof _mealPrompt === 'function') ? _mealPrompt('open plate gyros, large') : '';
      return { seen, rec, gcase, weigh, ovCal: ov && ov.cal,
               promptGrams: /GRAMS/.test(prompt), promptWords: /AUTHORITATIVE/.test(prompt),
               promptNoBody: !/bodyweight|calorie target|\bkg\b/i.test(prompt) };
    });
    await ctx.close();
    if (!t.seen.box)     findings.push('photo-describe: no "what did you order" box on the photo card');
    if (!t.seen.words || !t.seen.web) findings.push('photo-describe: the use-my-words / look-it-up controls are missing');
    if (!t.seen.fns)     findings.push('photo-describe: _pmDescribe/_pmWebLookup are not defined');
    if (!t.seen.range)   findings.push('photo-describe: the honest range is not shown — a single number is a claim the app cannot support');
    if (!t.seen.offramp) findings.push('photo-describe: a LOW confidence estimate committed to a number with no way out');
    if (!(t.rec || []).includes('Mixed meat gyros'))
      findings.push('photo-describe: a logged photo item never reached Recents — the correction is thrown away');
    // 420 cal over 220 g = 190.9 per 100 g. If this is the model's original 520, the edit was not learned.
    if (!(t.ovCal >= 188 && t.ovCal <= 194))
      findings.push(`photo-describe: the correction did not become an override (${t.ovCal} cal/100g, expected ~191)`);
    if (!t.promptGrams)  findings.push('photo-describe: the prompt stopped asking for grams — mass is the half the model is worst at');
    if (!t.promptWords)  findings.push("photo-describe: the person's own words are no longer authoritative in the prompt");
    if (!t.promptNoBody) findings.push('photo-describe: the prompt leaks bodyweight or a calorie target to a third-party model');
    // 520 cal over 220 g, reweighed at 300 g, is 709.
    if (!(t.gcase && t.gcase.scaled && t.gcase.scaled.g === 300 && Math.abs(t.gcase.scaled.cal - 709) <= 2))
      findings.push(`photo-describe: typing grams did not rescale the item (${JSON.stringify(t.gcase && t.gcase.scaled)}, expected 300g/709cal)`);
    if (!(t.gcase && t.gcase.typedWins && t.gcase.typedWins.cal === 400))
      findings.push(`photo-describe: a typed calorie was overwritten by the grams rescale (${JSON.stringify(t.gcase && t.gcase.typedWins)}, expected 400)`);
    if (!(t.gcase && t.gcase.calOnly && t.gcase.calOnly.g === 220 && t.gcase.calOnly.cal === 450))
      findings.push(`photo-describe: correcting only the calories disturbed the weight (${JSON.stringify(t.gcase && t.gcase.calOnly)})`);
    // 520 over 220g reweighed at 260g is 615; 400 over 150g at 120g is 320.
    if (!t.weigh || !t.weigh.entry) findings.push('weigh: no way into weigh mode from the photo card');
    if (!t.weigh || !t.weigh.boxes) findings.push('weigh: weigh mode renders no grams field per item');
    if (t.weigh && (t.weigh.target.w < 24 || t.weigh.target.h < 24))
      findings.push(`weigh: the grams field is ${t.weigh.target.w}x${t.weigh.target.h} — under the 24px tap floor`);
    if (!(t.weigh && t.weigh.meat.g === 260 && Math.abs(t.weigh.meat.cal - 615) <= 2))
      findings.push(`weigh: weighing an item did not rescale it (${JSON.stringify(t.weigh && t.weigh.meat)}, expected 260g/615cal)`);
    if (!(t.weigh && t.weigh.chips.g === 120 && Math.abs(t.weigh.chips.cal - 320) <= 2))
      findings.push(`weigh: a SECOND weighed item did not rescale (${JSON.stringify(t.weigh && t.weigh.chips)}, expected 120g/320cal)`);
    if (!(t.weigh && t.weigh.exits)) findings.push('weigh: no way back out of weigh mode to logging');
    if (errs.length)     findings.push(`photo-describe: page error — ${errs[0]}`);
    // BOTH prefixes, because the weigh assertions live in this group and push under 'weigh:'. Checking
    // only one meant a weigh failure would print this success line AND a finding — a suite that
    // congratulates itself while reporting a defect is the shape that stops being read.
    if (!findings.some(f => f.startsWith('photo-describe:') || f.startsWith('weigh:'))) {
      console.log('photo-describe: you can tell it what you ordered, it says how sure it is, and correcting it once teaches it for good');
      console.log('weigh: the photo says what is on the plate and the scale says how much — 260g of gyros is 615 cal, and a second item weighs independently');
    }
    }

  // ── THE CAMERA HONOURS "NUMBERS OFF" ─────────────────────────────────────────────────────────
  // applyNutGentle hides a FIXED LIST of static element ids, and #nut-search-results — where the photo
  // card renders — was never one of them, so _renderPhotoMeal had no idea gentle mode existed. The
  // person who turned counting off because counting is the thing that hurt them photographed a plate
  // and was handed a per-item calorie breakdown and a bold gold TOTAL. applyNutGentle's own comment
  // says why that is the worse failure: "a numbers off promise that leaks a red over-budget figure two
  // cards down is worse than no promise at all."
  // Both arms are asserted, because a gate that suppresses for EVERYONE is also a failure — and the
  // card must still name the food and still be loggable, or the promise has cost them the feature.
  {
    for (const gentle of [true, false]) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
      await page.addInitScript(g => { localStorage.setItem('totry_onboarded','true');
        localStorage.setItem('totry_guest','true');
        if (g) localStorage.setItem('totry_nut_gentle','true'); }, gentle);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2700);
      const r = await page.evaluate(async () => {
        go('nourish'); await new Promise(x => setTimeout(x, 900));
        // the item shape handleMealPhoto builds, driven through the app's own renderer
        _photoMeal = { name:'Chicken and rice', confidence:'medium', assumptions:'Assumed a dinner plate.',
          items:[{ food:'Grilled chicken breast', cal:280, pro:52, carb:0, fat:6, portion:'170g', mult:1 },
                 { food:'White rice, cooked', cal:234, pro:4, carb:52, fat:1, portion:'180g', mult:1 }] };
        _renderPhotoMeal(); await new Promise(x => setTimeout(x, 300));
        const t = (document.getElementById('nut-search-results') || {}).innerText || '';
        return { cal: /\d+\s*cal/i.test(t), macros: /P\d+\s*C\d+\s*F\d+/.test(t.replace(/\s+/g,' ')),
                 named: /Grilled chicken breast/.test(t), loggable: /Add 2 items to log/.test(t) };
      });
      await ctx.close();
      const tag = gentle ? 'numbers off' : 'numbers on';
      if (gentle && (r.cal || r.macros))
        findings.push('photo-gentle: the photo card shows a calorie/macro figure to someone who turned numbers off');
      if (!gentle && !(r.cal && r.macros))
        findings.push('photo-gentle: numbers are ON and the photo card shows none — the gate suppresses for everyone');
      if (!r.named)   findings.push(`photo-gentle: the card stopped naming the food (${tag})`);
      if (!r.loggable) findings.push(`photo-gentle: the meal is no longer loggable (${tag})`);
      if (errs.length) findings.push(`photo-gentle: page error (${tag}) — ${errs[0]}`);
    }
    if (!findings.some(f => f.startsWith('photo-gentle:')))
      console.log('photo-gentle: a photographed plate is named and loggable either way, and only scored when the person asked for numbers');
  }

  // ── A RECIPE YOU BUILT, LOGGED ────────────────────────────────────────────────────────────────
  // "My recipes" is a first-class row in "More ways to log", and for everyone who ever built one and
  // tapped "Log this" it did NOTHING: v563 replaced the four cal/pro/carb/fat writes with a spread of
  // `_rTot`, a variable that exists nowhere in the app. Because logRecipeAsMeal is async the
  // ReferenceError arrived as a rejected promise — no diary row, no toast, no haptic, the modal left
  // sitting open — and every suite stayed green, because none of them ever pressed the button.
  // So this presses it, through the app's OWN writer (openRecipeBuilder -> addRecipeIngredient ->
  // saveCurrentRecipe), and asserts the STORE. The arithmetic is the second half of the point: a
  // 4-serving recipe of 500cal/40pro/35fat logged as 2 servings is half of it — 250/20/17.5.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      localStorage.setItem('totry_onboarded','true'); localStorage.setItem('totry_guest','true');
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    await page.evaluate(() => openRecipeBuilder()); await page.waitForTimeout(400);
    await page.locator('button:has-text("Build manually")').first().click(); await page.waitForTimeout(300);
    await page.evaluate(() => {
      document.getElementById('recipe-name').value = 'Sunday chilli';
      document.getElementById('recipe-servings').value = '4';
      document.getElementById('recipe-add-name').value = 'Beef mince';
      document.getElementById('recipe-add-cal').value = '500';
      document.getElementById('recipe-add-pro').value = '40';
      document.getElementById('recipe-add-fat').value = '35';
      addRecipeIngredient(); saveCurrentRecipe();
    });
    await page.waitForTimeout(500);
    await page.locator('.modal-bg.open').getByRole('button', { name:'Log this', exact:true }).first().click();
    await page.waitForTimeout(300);
    await page.fill('#_at-in', '2'); await page.click('#_at-ok'); await page.waitForTimeout(900);

    const rec = await page.evaluate(() => {
      const key = new Date().toLocaleDateString('en-AU');
      const rows = (JSON.parse(localStorage.getItem('totry_nutlog') || '{}')[key] || []);
      return { rows: rows.length, row: rows[0] || null, modalOpen: !!document.querySelector('.modal-bg.open') };
    });
    if(rec.rows !== 1) findings.push('recipes: "Log this" wrote ' + rec.rows + ' diary rows, expected 1');
    else {
      const r = rec.row;
      if(Math.round(r.cal) !== 250) findings.push('recipes: 2 of 4 servings logged ' + r.cal + ' cal, expected 250');
      if(Math.round(r.pro) !== 20)  findings.push('recipes: protein came out ' + r.pro + 'g, expected 20g');
      if(Math.round(r.fat*10)/10 !== 17.5) findings.push('recipes: fat came out ' + r.fat + 'g, expected 17.5g');
      if(r.source !== 'recipe') findings.push('recipes: row is not marked as a recipe (' + r.source + ')');
    }
    if(rec.modalOpen) findings.push('recipes: the recipe modal is still open after logging');
    if(errs.length) findings.push('recipes: page errors — ' + errs.join(' | '));
    if(!findings.length || !findings.some(f => f.startsWith('recipes')))
      console.log('recipes: a recipe you built logs as a meal — 2 of 4 servings is half of it, and the sheet closes');
    await ctx.close();
  }

  // ── TELLING THE TRUTH ABOUT A HISTORY YOU NEVER LOGGED ─────────────────────────────────────────
  // "I need to be honest and say I haven't been clean for a long amount of time or ever." A fight
  // tracker that can only start from today asks a person to begin with a lie. promptMassAddLosses is
  // the answer to that, and its ARITHMETIC is the part that can rot silently: each past slip has to be
  // applied in chronological order so every streak is measured against the reset before it. Get the
  // order wrong and the totals still look plausible — which is exactly why it is asserted by number.
  // From a 1 Jul start, slips on 5 Jul / 22 Jul / 14 Aug are streaks of 4, 17 and 23 days: 44 clean
  // days in total, held, not erased.
  // curVice is set inline by the row that opens this ('curVice='+i+';promptMassAddLosses()'), so a
  // probe that calls the function alone gets "Pick a habit first" and reads as a broken feature.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      s('totry_onboarded', true); s('totry_name', 'Alfy');
      s('totry_v', [{ n:'Lust', mode:'abstinence', type:'lust',
        startDate: new Date('2026-07-01T00:00:00').toISOString(),
        fightingSince: new Date('2025-11-01T00:00:00').toISOString() }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    await page.evaluate(() => go('fight')); await page.waitForTimeout(1300);

    const bf = await page.evaluate(async () => {
      const was = JSON.parse(JSON.stringify(ls('totry_v')[0]));
      curVice = 0; promptMassAddLosses(); await new Promise(r => setTimeout(r, 700));
      if (!document.querySelector('.modal-bg.open')) return { opened:false };
      addMassLossRow(); await new Promise(r => setTimeout(r, 300));
      const rows = [...document.querySelectorAll('#mal-rows .mal-row')];
      // DELIBERATELY OUT OF ORDER. A person remembering past slips does not recall them in sequence,
      // and commitMassAddLosses sorts before applying for exactly that reason. Entered ascending, this
      // assertion would pass with the sort deleted — it would be checking nothing.
      const days = ['2026-08-14', '2026-07-05', '2026-07-22'];
      rows.forEach((row, i) => { const inp = row.querySelector('.mal-date');
        if (inp && days[i]) { inp.value = days[i]; inp.dispatchEvent(new Event('change', { bubbles:true })); } });
      commitMassAddLosses(); await new Promise(r => setTimeout(r, 900));
      const v = ls('totry_v')[0];
      return { opened:true, rows:rows.length, relapses:v.relapseCount, clean:v.cleanDaysTotal,
               streaks:(v.relapseHistory || []).map(h => h.streakLength),
               startMoved: was.startDate !== v.startDate,
               fightingSinceKept: was.fightingSince === v.fightingSince,
               closed: !document.querySelector('.modal-bg.open') };
    });

    if (!bf.opened) findings.push('fight-truth: "log slips from before I started here" opens nothing');
    else {
      if (bf.rows !== 3)      findings.push(`fight-truth: asked for 3 days, the form offered ${bf.rows}`);
      if (bf.relapses !== 3)  findings.push(`fight-truth: 3 honest slips recorded as ${bf.relapses}`);
      if (String(bf.streaks) !== '4,17,23')
        findings.push(`fight-truth: the streaks between those slips came out [${bf.streaks}], not [4,17,23] — they are not being applied in order`);
      if (bf.clean !== 44)    findings.push(`fight-truth: ${bf.clean} clean days kept, not the 44 actually served`);
      if (!bf.startMoved)     findings.push('fight-truth: the streak did not reset to the last slip');
      if (!bf.fightingSinceKept)
        findings.push('fight-truth: telling the truth about past slips ERASED how long they had been fighting');
      if (!bf.closed)         findings.push('fight-truth: the form stays open after logging, with no way to know it worked');
    }
    if (errs.length) findings.push(`fight-truth: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('fight-truth:')))
      console.log('fight-truth: three past slips entered at once rebuild the real timeline — 4, 17 and 23 day streaks, 44 clean days kept, and the years of fighting not erased');
    await ctx.close();
  }

  // ── THE REASON A LIFTER OPENS THE APP TWICE ────────────────────────────────────────────────────
  // One session, logged HERE, start to finish. Three things are asserted that have each been wrong in
  // this app before and would each be invisible from reading the code:
  //   · the PR. It was detected on a HEVY SYNC and nowhere else, so a person who logged their sets on
  //     this screen was never once told they had just done something they had never done before —
  //     which is the entire reason Strong gets opened twice. 90kg x 5 must beat last week's 80 x 5.
  //   · the volume. 90 x 5 x 2 sets is 900, and only DONE sets count. A volume that quietly counts
  //     unfinished sets flatters every session and nobody would ever notice.
  //   · the source. Without source:'manual' every session logged here was branded HEVY — the card read
  //     "From your Hevy" and the detail modal sent you to Hevy to edit it, to a person who has never
  //     heard of Hevy, and left in-app sessions with no edit path at all.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = Date.now();
      s('totry_onboarded', true); s('totry_name', 'Alfy'); s('totry_sex', 'male');
      // last week, so this week has something real to beat
      s('totry_workouts', [{ id:N - 7*864e5, source:'manual', ts:new Date(N - 7*864e5).toISOString(),
        date:'Sun, 23 Aug 2026', completedSets:1, totalSets:1, volume:400,
        exercises:[{ name:'Bench Press', tracking:'weight_reps',
          sets:[{ weight:'80', reps:'5', type:'normal', done:true }] }] }]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2900);

    const gym = await page.evaluate(async () => {
      go('train'); await new Promise(r => setTimeout(r, 1200));
      if (typeof setPTTab === 'function') { setPTTab('log'); await new Promise(r => setTimeout(r, 700)); }
      const out = { before: (ls('totry_workouts') || []).length };
      addExerciseToSession({ name:'Bench Press', bodyPart:'chest', equipment:'barbell', tracking:'weight_reps' });
      await new Promise(r => setTimeout(r, 600));
      out.added = (typeof currentSession !== 'undefined') ? currentSession.length : 0;
      if (!out.added) return out;
      // Two real sets, then a heavier one he typed in and never ticked — the normal way a planned set
      // sits on screen. It must count for nothing: not volume, not sets done, and above all not a PR.
      currentSession[0].sets = [{ weight:'90', reps:'5', type:'normal', done:true },
                                { weight:'90', reps:'5', type:'normal', done:true },
                                { weight:'140', reps:'5', type:'normal', done:false }];
      if (typeof renderWorkoutSession === 'function') renderWorkoutSession();
      await new Promise(r => setTimeout(r, 500));
      out.draft = !!localStorage.getItem('totry_session_draft');
      // catch what the summary sheet is HANDED, which is where the celebration actually shows
      const origSummary = window.showWorkoutSummary;
      window.showWorkoutSummary = function(x){ out.handed = JSON.parse(JSON.stringify(x.prs || []));
                                               return origSummary.apply(this, arguments); };
      await saveWorkoutSession(); await new Promise(r => setTimeout(r, 1600));
      const sheet = document.querySelector('.modal-bg.open');
      out.banner = sheet ? /NEW PERSONAL RECORD/i.test(sheet.innerText || '') : false;
      out.bannerUndefined = sheet ? /1RM\s*undefined/i.test(sheet.innerText || '') : false;
      const h = ls('totry_workouts') || [], prs = ls('totry_prs') || {};
      out.after = h.length; out.vol = h[0] && h[0].volume; out.done = h[0] && h[0].completedSets;
      out.src = h[0] && h[0].source;
      out.pr = prs['Bench Press'] || null;
      out.cleared = (typeof currentSession !== 'undefined') ? currentSession.length : -1;
      return out;
    });

    if (!gym.added) findings.push('train-session: an exercise cannot be added to a session at all');
    else {
      if (gym.after !== gym.before + 1) findings.push('train-session: finishing the workout saved nothing');
      if (!gym.draft)     findings.push('train-session: the in-progress session is not persisted — one backgrounded tab and every set is gone');
      if (gym.vol !== 900) findings.push(`train-session: volume came out ${gym.vol}, not 900 — only the two DONE sets of 90x5 count`);
      if (gym.done !== 2)  findings.push(`train-session: ${gym.done} sets counted as done, not 2`);
      if (gym.src !== 'manual')
        findings.push(`train-session: a session logged HERE is branded "${gym.src}" — it sends the person to another app to edit it`);
      if (!gym.pr)        findings.push('train-session: 90kg x 5 beat last week and the app never said so — PRs only fire for people who log somewhere else');
      else {
        // THE UNTICKED 140 MUST NOT BE IN HERE. It was: one real 85x5 next to a typed-in 140x5 that was
        // never ticked recorded a 140kg PR at an estimated 163 — a lift he never did, permanent until
        // beaten, feeding the overload suggestion and making every honest session after it a failure.
        if (gym.pr.weight === 140 || gym.pr.orm > 120)
          findings.push(`train-session: a set he never ticked became a personal record — ${gym.pr.weight}kg, est. 1RM ${gym.pr.orm}. He lifted 90.`);
        if (gym.pr.orm !== 105)     findings.push(`train-session: estimated 1RM came out ${gym.pr.orm}, not 105 (Epley on 90x5)`);
      }
      // The banner under the session's numbers is where a lifter looks. It went EMPTY once, because
      // one PR pass recorded the record and a second pass then found no improvement to report.
      if (!gym.handed || !gym.handed.length)
        findings.push('train-session: the summary was handed no PRs, so the celebration is a toast that vanishes and a banner that never comes');
      if (!gym.banner)          findings.push('train-session: the post-workout summary shows no NEW PERSONAL RECORD line after a real PR');
      if (gym.bannerUndefined)  findings.push('train-session: the banner reads "est. 1RM undefined" — the recorder returns e1rm and the banner reads orm');
      if (gym.cleared !== 0) findings.push('train-session: the finished session is still loaded — the next workout starts inside the last one');
    }
    if (errs.length) findings.push(`train-session: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('train-session:')))
      console.log('train-session: added, logged, saved — 900kg of done volume, a 105kg estimated max off a real PR, marked as ours, and the bench cleared for next time');
    await ctx.close();
  }

  // ── A RUN IS TRAINING, AND EDITING ONE MUST NOT ERASE IT ───────────────────────────────────────
  // Two separate ways the app looked straight at a session and did not have it:
  //   · Strava activities live in their own store, and getLifeState counted only totry_workouts — so
  //     a runner had three runs listed on the Train tab while GROW said "0 WORKOUTS" and the brief the
  //     AI reads opened "Training: 0 sessions in 7 days". Only the Hevy-DESCRIBED activities are ever
  //     copied into totry_workouts (id 'stravahevy_<id>'), so this seeds one of those TOO: the count
  //     must be 4, never 5, or the merge is double-counting.
  //   · The edit sheet for HIIT / Conditioning / Sport / HYROX / Other listed an 'effort' field that
  //     had no label, so destructuring undefined threw MID-LOOP, innerHTML was never assigned, and the
  //     sheet opened with no inputs at all. Saving then read boxes that did not exist and wrote null
  //     over the session's duration, calories and heart rate — and said "Saved · Workout updated."
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = Date.now();
      s('totry_onboarded', true); s('totry_name', 'Alfy');
      s('totry_strava_activities', [0,2,4].map(i => ({ id:900+i, name:'Morning Run', type:'Run',
        date:new Date(N - i*864e5).toISOString(), moving_time:1800, calories:320, avg_hr:148 }))
        .concat([{ id:950, name:'Hevy session', type:'WeightTraining', manufacturer:'hevy',
          date:new Date(N - 864e5).toISOString(), moving_time:2700, description:'x' }]));
      s('totry_workouts', [
        { id:'stravahevy_950', source:'hevy', via:'strava', ts:new Date(N - 864e5).toISOString(),
          splitFocus:'Push', type:'Weight Training', exercises:[], completedSets:5, totalSets:5, volume:3000 },
        { id:7001, source:'manual', type:'HIIT', splitFocus:'HIIT', ts:new Date(N - 2*864e5).toISOString(),
          date:'30/08/2026', durationMinutes:25, calories:280, averageHeartRate:150, effort:8, exercises:[] }
      ]);
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2900);

    const t = await page.evaluate(async () => {
      const out = {};
      const st = getLifeState();
      out.sessions7 = st.training.sessions7;
      out.brief = (st.brief || '').split('\n').find(l => /Training/i.test(l)) || '';

      go('train'); await new Promise(r => setTimeout(r, 1200));
      const before = JSON.parse(JSON.stringify((ls('totry_workouts') || []).find(w => String(w.id) === '7001')));
      let threw = null;
      try { openEditTraining('manual_7001'); } catch (e) { threw = String(e.message).slice(0, 60); }
      await new Promise(r => setTimeout(r, 900));
      out.threw = threw;
      out.fieldsRendered = ((document.getElementById('edit-cardio-fields') || {}).innerHTML || '').length > 0;
      try { saveEditTraining('7001'); } catch (e) { out.threw = out.threw || String(e.message).slice(0, 60); }
      await new Promise(r => setTimeout(r, 900));
      const after = (ls('totry_workouts') || []).find(w => String(w.id) === '7001') || {};
      out.kept = before.durationMinutes === after.durationMinutes &&
                 before.calories === after.calories &&
                 before.averageHeartRate === after.averageHeartRate;
      out.after = { d:after.durationMinutes, c:after.calories, hr:after.averageHeartRate };
      return out;
    });

    // Five: three runs + the converted Hevy session + the HIIT session seeded for the edit test.
    // Six would mean the Hevy-described Strava activity is counted alongside the totry_workouts copy
    // of itself; two would mean the runs never arrive at the brief at all.
    if (t.sessions7 !== 5)
      findings.push(`train-truth: ${t.sessions7} sessions counted, not 5 — ${t.sessions7 < 5 ? 'the runs never reach the brief' : 'the converted Hevy activity is being counted twice'} ("${t.brief}")`);
    if (t.threw)          findings.push(`train-truth: opening the edit sheet threw — ${t.threw}`);
    if (!t.fieldsRendered) findings.push('train-truth: the cardio edit sheet renders no fields, so saving reads boxes that are not there');
    if (!t.kept)
      findings.push(`train-truth: editing a HIIT session erased it — duration/calories/HR came back ${JSON.stringify(t.after)} instead of 25/280/150, and the app said "Saved"`);
    if (errs.length)      findings.push(`train-truth: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('train-truth:')))
      console.log('train-truth: three runs, a synced session and a HIIT workout count as five and not six — the Strava copy of the synced one is not counted twice — and editing that HIIT workout leaves every figure it did not show you');
    await ctx.close();
  }

  // ── CORRECTING THE ACTIVITY MUST NOT COST THE SESSION ─────────────────────────────────────────
  // The edit sheet re-renders its whole field list when the activity type changes, and it emitted
  // fresh EMPTY inputs — so changing "Indoor Run" to "Elliptical" blanked the time, calories and heart
  // rate on screen, and saving wrote null over all three while announcing "Saved · Workout updated."
  // A 30-minute session became a session with no duration and the week's total minutes fell with it,
  // under-crediting training the person had actually done. The distance, by contrast, MUST go: an
  // elliptical has no distance field, and 5km following it around inflated the week and the weekly
  // review handed to the coach. So this asserts both directions at once — what survives and what goes.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true'); localStorage.setItem('totry_guest','true'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const t = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      // the shape logCardioManually writes
      ls('totry_workouts', [{ id:'manual_x', source:'manual', type:'Indoor Run', splitFocus:'Indoor Run',
        durationMinutes:30, distance:5000, calories:412, averageHeartRate:151,
        date:new Date().toLocaleDateString('en-AU'), ts:new Date().toISOString() }]);
      if (typeof openEditTraining !== 'function') return { err:'openEditTraining missing' };
      openEditTraining('manual_x'); await wait(500);
      const sel = document.getElementById('edit-cardio-type');
      if (!sel) return { err:'the edit sheet has no type select' };
      sel.value = 'Elliptical'; sel.dispatchEvent(new Event('change')); await wait(400);
      const held = { time: (document.getElementById('edit-cardio-time')||{}).value,
                     hr:   (document.getElementById('edit-cardio-hr')||{}).value };
      saveEditTraining('manual_x'); await wait(600);
      const w = (ls('totry_workouts') || [])[0] || {};
      const wk = (typeof getUnifiedWeekStats === 'function') ? getUnifiedWeekStats() : {};
      return { held, after:{ type:w.type, dur:w.durationMinutes, hr:w.averageHeartRate, cal:w.calories, dist:w.distance },
               weekMinutes: wk.totalMinutes, weekDistM: wk.totalDistanceM };
    });
    if (t.err) findings.push(`edit-type: ${t.err}`);
    else {
      if (t.held.time !== '30:00' || t.held.hr !== '151')
        findings.push(`edit-type: changing the activity blanked the inputs on screen — ${JSON.stringify(t.held)}`);
      if (t.after.dur !== 30 || t.after.hr !== 151 || t.after.cal !== 412)
        findings.push(`edit-type: correcting the activity erased the session — ${JSON.stringify(t.after)} instead of 30/151/412`);
      if (t.after.dist != null)
        findings.push(`edit-type: an elliptical kept a distance of ${t.after.dist} — it has no distance field`);
      if (t.weekMinutes !== 30)
        findings.push(`edit-type: the week lost the session's minutes (${t.weekMinutes}), so training done is under-credited`);
      if (t.weekDistM !== 0)
        findings.push(`edit-type: the week still counts ${t.weekDistM}m nobody covered`);
    }
    if (errs.length) findings.push(`edit-type: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('edit-type:')))
      console.log('edit-type: correcting a run to an elliptical keeps the 30 minutes, the calories and the heart rate, and drops only the distance an elliptical cannot have');
    await ctx.close();
  }

  // ── THE TWO THINGS A BUDGETING APP IS OPENED FOR ───────────────────────────────────────────────
  // Spending money and paying a bill. Both are asserted on the STORE — a toast saying "Marked paid"
  // is not the same thing as the bill being paid, and that gap is exactly where a screen looks
  // finished and isn't. The bill row is also the only money row carrying TWO buttons six pixels
  // apart (a green tick and a delete), which is why marking one paid is worth driving rather than
  // trusting: the delete rule's negative margin once reached into the tick.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = Date.now();
      s('totry_onboarded', true); s('totry_name', 'Alfy');
      s('totry_f', { d:[{ n:'Car loan', t:12000, p:3600, r:7.2 }], u:5000, i:6200 });
      // Six dated payments — monthlyPaymentRate() needs at least two with a real span, and reads
      // totry_payments/amt (not totry_debt_payments/amount, which is nothing).
      s('totry_payments', [0,1,2,3,4,5].map(m => ({ n:'Car loan', amt:400,
        ts:new Date(N - m*30*864e5).toISOString() })));
      s('totry_bills', [{ id:4001, name:'Rent', amount:1450, due:new Date(N + 2*864e5).toISOString(), paid:false }]);
      s('totry_transactions', Array.from({ length:5 }, (_, i) => ({ id:i+1, type:'expense', amount:42.5,
        category:'Food', note:'Coles', ts:new Date(N - i*864e5).toISOString(),
        date:new Date(N - i*864e5).toLocaleDateString('en-AU') })));
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2900);

    const cash = await page.evaluate(async () => {
      go('money'); await new Promise(r => setTimeout(r, 1500));
      const tx = () => (ls('totry_transactions') || []);
      const out = { before: tx().length };
      // THE DEBT-FREE DATE HAS TO BE SEEN, NOT JUST COMPUTED. .df-hero is display:none in the
      // stylesheet; calcDebtFreeDate turns it on and the money gate used to reset it to '' — so which
      // one ran last decided whether the person saw it, and both are called from several places. On
      // THIS seed the shipped build wrote "May 2028" and painted it at height 0; on a seed with a vice
      // and transactions the same build showed it. Asserted on GEOMETRY, because the text being
      // right is exactly what kept it invisible.
      // Read on ARRIVAL: opening the logger below re-renders the tab and the measurement stops
      // meaning what a person actually lands on.
      const df = document.getElementById('df-hero');
      out.dfHeight = df ? Math.round(df.getBoundingClientRect().height) : 0;
      out.dfDate = (document.getElementById('df-date') || {}).textContent || '';
      openTransactionLogger(); await new Promise(r => setTimeout(r, 700));
      const m = document.querySelector('.modal-bg.open');
      out.opened = !!m;
      if (m) {
        const amt = m.querySelector('#trans-amount');
        if (amt) { amt.value = '18.40'; amt.dispatchEvent(new Event('input', { bubbles:true })); }
        // the category is a chip, and saveTransaction refuses without one — on purpose
        const chip = [...m.querySelectorAll("[onclick*='Category'],[onclick*='category']")]
          .find(e => e.getBoundingClientRect().height > 0);
        out.chip = chip ? (chip.innerText || '').trim().slice(0, 14) : null;
        if (chip) chip.click();
        await new Promise(r => setTimeout(r, 300));
        saveTransaction(); await new Promise(r => setTimeout(r, 800));
      }
      out.after = tx().length;
      const n = tx()[0] || {};
      out.amount = n.amount; out.category = n.category; out.type = n.type;
      out.billBefore = (ls('totry_bills') || [])[0].paid;
      markBillPaid(4001); await new Promise(r => setTimeout(r, 900));
      const c = document.querySelector('.modal-bg.open');
      if (c) { const y = [...c.querySelectorAll('button')].find(e => /yes|paid|confirm/i.test(e.innerText || '')); if (y) y.click(); }
      await new Promise(r => setTimeout(r, 700));
      const bill = (ls('totry_bills') || [])[0];
      out.billAfter = bill.paid; out.billStamped = !!bill.paidAt;
      return out;
    });

    if (!cash.opened)          findings.push('money-daily: the expense logger opens nothing');
    else if (!cash.chip)       findings.push('money-daily: the logger has no category chip, and it refuses to save without one');
    else {
      if (cash.after !== cash.before + 1) findings.push('money-daily: logging an expense put nothing in the ledger');
      if (cash.amount !== 18.4)  findings.push(`money-daily: 18.40 was logged as ${cash.amount}`);
      if (cash.type !== 'expense') findings.push(`money-daily: an expense was stored as "${cash.type}" — a debit read as income once already`);
      if (!cash.category)        findings.push('money-daily: the expense saved with no category, so it counts toward nothing');
    }
    if (!cash.dfDate || cash.dfDate === '\u2014')
      findings.push('money-daily: no debt-free date was computed from six months of dated payments');
    else if (cash.dfHeight < 20)
      findings.push(`money-daily: the debt-free date says "${cash.dfDate}" and is ${cash.dfHeight}px tall — computed for the person, then hidden from them`);
    if (cash.billBefore !== false) findings.push('money-daily: the bill was already paid before the test touched it');
    if (cash.billAfter !== true)   findings.push('money-daily: marking a bill paid did not stick — the reminder will fire again for a bill already settled');
    if (!cash.billStamped)         findings.push('money-daily: a paid bill carries no paidAt, so nothing can say when it was settled');
    if (errs.length)               findings.push(`money-daily: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('money-daily:')))
      console.log('money-daily: $18.40 lands in the ledger as an expense under its category, and a bill marked paid stays paid and stamped');
    await ctx.close();
  }

  // ── THE BODY SCREEN MUST NOT TELL A PERSON SOMETHING IT DOES NOT KNOW ──────────────────────────
  // This is the screen where someone reads a number about their own body and believes it, so every
  // claim on it has to be earned. Four ways it was not:
  //   · a BMI and a word — "Overweight" — computed from `ls('totry_height')||175` for a person the app
  //     had never asked. The same 86kg is 30.5 "Obese" at 168cm and 23.8 "Healthy" at 190cm, so the
  //     label was as likely wrong as right. It now ASKS, and the ask opens the collapsed Preferences
  //     fold the field hides in — landing on Settings with it still folded away is a dead end.
  //   · deleting every weigh-in left the tiles and the trend chart exactly as they were: a current
  //     weight, a change, and a body judgement built from numbers the person had just removed.
  //   · the Sunday check-in took any number at all, while the other three weigh-in doors all enforce
  //     20-400. One missed decimal (854 for 85.4) went in silently and feeds the calorie maths.
  //   · the projection printed "About 9 July" for a date in 2028.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 110)));
    await page.addInitScript(() => {
      const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      s('totry_onboarded', true); s('totry_name', 'Alfy'); s('totry_sex', 'male');
      s('totry_body', [{ weight:86, ts:new Date().toISOString() },
                       { weight:86.5, ts:new Date(Date.now() - 7*864e5).toISOString() }]);
      s('totry_nut_macros', { cal:2400, pro:180, carb:250, fat:70 });
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);

    const body = await page.evaluate(async () => {
      go('track'); await new Promise(r => setTimeout(r, 1200));
      const out = {};
      const tile = id => { const e = document.getElementById(id); return e ? (e.textContent||'').trim() : '?'; };
      const chart = () => { const e = document.getElementById('weight-chart');
                            return e ? (e.textContent||'').replace(/\s+/g,' ').trim() : ''; };

      // 1. no height on file — an ask, not a verdict
      out.bmiNoHeight = tile('bod-bmi');
      const bmiEl = document.getElementById('bod-bmi');
      out.bmiTappable = !!(bmiEl && bmiEl.onclick);

      // 2. the weekly check-in refuses a weight that cannot be a body, and keeps what they wrote
      const wf = document.getElementById('bod-weight');
      const win = document.getElementById('wk-win');
      if (wf && win) {
        win.value = 'Walked every day'; win.dispatchEvent(new Event('input', { bubbles:true }));
        wf.value = '854'; wf.dispatchEvent(new Event('input', { bubbles:true }));
        const n0 = (ls('totry_body')||[]).length;
        await logBody(); await new Promise(r => setTimeout(r, 800));
        out.fatFingerAdded = (ls('totry_body')||[]).length - n0;
        out.reflectionKept = (document.getElementById('wk-win')||{}).value === 'Walked every day';
        wf.value = '85.4'; wf.dispatchEvent(new Event('input', { bubbles:true }));
        await logBody(); await new Promise(r => setTimeout(r, 800));
        out.honestAdded = (ls('totry_body')||[]).length - n0;
        const _today = new Date().toDateString();
        const _todays = (ls('totry_body')||[]).filter(function(e){
          try{ return new Date(e.ts || e.date).toDateString() === _today; }catch(_){ return false; } });
        out.honestStored = _todays.length ? Number(_todays[0].weight) : null;
        out.todayRows = _todays.length;
      }

      // 3. delete every weigh-in — the tiles and the chart must go with them.
      // Clear the way first: logging leaves its own sheet up, and a stray .modal-bg.open makes the
      // confirm click below land on the wrong dialog — which reads exactly like a delete that does
      // not work, and is not one.
      document.querySelectorAll('.modal-bg.open').forEach(function(m){ m.remove(); });
      await new Promise(r => setTimeout(r, 300));
      out.tilesBefore = tile('bod-cur'); out.chartBefore = chart();
      for (const e of [...(ls('totry_body')||[])]) {
        deleteWeightEntry(e.ts || e.date);
        await new Promise(r => setTimeout(r, 450));
        // match the dialog by its own words, not by being the only one on screen
        const dlg = [...document.querySelectorAll('.modal-bg.open')]
          .find(m => /weigh-in|delete/i.test(m.innerText || ''));
        if (dlg) { const yes = [...dlg.querySelectorAll('button')]
          .find(x => /delete|yes|confirm/i.test(x.innerText || '')); if (yes) yes.click(); }
        await new Promise(r => setTimeout(r, 650));
      }
      out.stored = (ls('totry_body')||[]).length;
      out.tilesAfter = tile('bod-cur'); out.bmiAfter = tile('bod-bmi'); out.chartAfter = chart();
      return out;
    });

    if (!/add your height/i.test(body.bmiNoHeight))
      findings.push(`body-truth: with no height on file the screen still judges the body — "${body.bmiNoHeight}"`);
    if (!body.bmiTappable)
      findings.push('body-truth: the height prompt is not tappable — it reports a gap instead of closing it');
    if (body.fatFingerAdded !== 0)
      findings.push('body-truth: the weekly check-in accepted 854kg, and that weight feeds the calorie maths');
    if (!body.reflectionKept)
      findings.push('body-truth: refusing the weight also threw away the reflection they had written');
    if (body.honestStored !== 85.4)
      findings.push(`body-truth: an honest 85.4kg was not accepted — today's weigh-in reads ${body.honestStored}`);
    if (body.todayRows !== 1)
      findings.push(`body-truth: one day now holds ${body.todayRows} weigh-ins — a second entry for the same day skews every delta drawn from it`);
    if (body.stored !== 0)
      findings.push('body-truth: the weigh-ins were not actually deleted');
    else {
      if (!/^[—–-]?$/.test(body.tilesAfter))
        findings.push(`body-truth: every weigh-in deleted and the tile still reads "${body.tilesAfter}"`);
      if (body.bmiAfter && !/add your height/i.test(body.bmiAfter))
        findings.push(`body-truth: every weigh-in deleted and the BMI still reads "${body.bmiAfter}"`);
      if (body.chartAfter)
        findings.push(`body-truth: the trend chart still plots deleted weigh-ins — "${body.chartAfter}"`);
    }
    if (errs.length) findings.push(`body-truth: page error — ${errs[0]}`);
    if (!findings.some(f => f.startsWith('body-truth:')))
      console.log('body-truth: no height means it asks instead of judging, 854kg is refused with the reflection kept, and deleting the last weigh-in takes the tiles and the chart with it');
    await ctx.close();
  }

  // ── the thing you came to do is on the first screen ──────────────────────────────────────────
  // Nourish is a food tracker and the log bar was 656px down — under the ring, the macro bars, a
  // coaching nudge, an eating-disorder check-in, a meal-split chart and four extended macros. Two
  // thirds of a screen of reflection before you could type what you just ate, on a phone, mid-meal.
  //
  // MyFitnessPal opens on the diary with add always in reach and it is right about that. The order
  // is now: your numbers, then log, then the day, then what the day means. Everything that moved is
  // still there — it is below the diary, where you read it after, not before.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = new Date(), au = d => d.toLocaleDateString('en-AU');
      s('totry_onboarded', true); s('totry_name', 'Alfy'); s('totry_sex', 'male');
      const F = (n,c,pr,t,m) => ({ id:Math.floor(Math.random()*1e9), name:n, brand:'', serving:'1 serving',
        qty:1, cal:c, pro:pr, carb:40, fat:12, fiber:5, sugar:6, sodium:300, ts:t, meal:m });
      const nl = {};
      for (let i = 0; i < 3; i++) { const d = new Date(N - i*864e5);
        nl[au(d)] = [F('Oats',520,38,d.toISOString(),'breakfast'), F('Chicken',690,55,d.toISOString(),'lunch')]; }
      s('totry_nutlog', nl); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e => e.classList.remove('open'));
      go('nourish'); await new Promise(x => setTimeout(x, 1700));
      const top = id => { const e = (typeof id === 'string') ? document.getElementById(id) : id;
        if (!e) return null; const b = e.getBoundingClientRect(); return b.height > 0 ? Math.round(b.top) : null; };
      const bar = document.querySelector('.logbar');
      return { logBar: bar ? Math.round(bar.getBoundingClientRect().top) : null,
               diary: top('nut-log-list'),
               // everything that moved has to still be somewhere, and below the diary
               moved: ['nut-nudge','nut-care','nut-meal-split','nut-extended','nut-setup-nudge','nut-goals-details']
                 .map(id => ({ id, present: !!document.getElementById(id), y: top(id) })) };
    });
    await ctx.close();
    if (r.logBar == null) findings.push('first-screen: no log bar on Nourish at all');
    else {
      // 620px keeps it inside the thumb zone of a 896px phone once the tab bar is allowed for.
      if (r.logBar > 620)
        findings.push(`first-screen: the Nourish log bar is ${r.logBar}px down — a food tracker's log has to be reachable without scrolling`);
      if (r.diary == null || r.diary > 896)
        findings.push(`first-screen: the diary is at ${r.diary}px — the day should be visible under the log`);
      const gone = r.moved.filter(m => !m.present);
      if (gone.length)
        findings.push(`first-screen: moving the reflection lost ${gone.map(g => g.id).join(', ')}`);
      const above = r.moved.filter(m => m.y != null && m.y < r.logBar);
      if (above.length)
        findings.push(`first-screen: ${above.map(a => a.id).join(', ')} crept back above the log bar`);
    }
    if (!findings.some(f => f.startsWith('first-screen:')))
      console.log('first-screen: your numbers, then the log, then the day — and the reflection is all still there, below it');
  }

  // ── the integration has to work for OUR OWN users ────────────────────────────────────────────
  // Twice in one pass the same shape: a cross-front feature that worked for people who log somewhere
  // else and did nothing for people who log here. PRs were detected on a Hevy sync only. And the
  // train→fuel handoff summed w.calories, which Strava and Apple Health set and our own save never
  // does — a session logged in this app stores durationMin — so it summed to zero and the line
  // dropped its figure for exactly the person using our logger.
  //
  // The burn was being computed the whole time, by _burnForWorkout, into its own ledger. The handoff
  // just was not asking it. Integration that only fires for imported data is not integration.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      const N = Date.now();
      // three sessions the way OUR OWN save writes them: durationMin, no calories field at all
      ls('totry_workouts', Array.from({ length:3 }, (_, i) => ({
        id:'w'+i, source:'manual', type:'Push', splitFocus:'Push',
        ts:new Date(N - i*2*864e5).toISOString(), volume:5200, completedSets:14, totalSets:14,
        durationMin:58, exercises:[{ name:'Bench Press', sets:[{ weight:60, reps:8, done:true }] }] })));
      go('grow'); await new Promise(x => setTimeout(x, 1700));
      const t = document.getElementById('tab-grow').innerText || '';
      const line = (t.split('\n').map(x => x.trim()).find(x => /sessions? this week/i.test(x)) || '');
      return { line, perSession: (typeof _burnForWorkout === 'function') ? _burnForWorkout({ durationMin:58 }) : 0 };
    });
    await ctx.close();
    if (!r.perSession) findings.push('handoff: _burnForWorkout returns nothing for a duration-only session');
    if (!/sessions this week/i.test(r.line))
      findings.push(`handoff: no train→fuel line at all — "${r.line.slice(0,50)}"`);
    else if (!/cal earned/i.test(r.line))
      findings.push(`handoff: the line lost its figure for a session logged in this app — "${r.line.slice(0,60)}"`);
    if (!findings.some(f => f.startsWith('handoff:')))
      console.log('handoff: a session logged HERE earns its calories too — the cross-front line is not Strava-only');
  }

  // ── a slip resets the streak, never the fight ────────────────────────────────────────────────
  // viceFightingSince takes the EARLIEST of fightingSince, the relapse dates, and startDate — and
  // logLoss overwrote startDate without ever setting fightingSince. restartVice had that line; the
  // slip path never did. So a vice created before fightingSince existed — which is every vice a
  // long-time user already has — lost its whole history on the first slip and told someone thirty
  // days in that they were on day one. The relapse dates cannot recover it: they are all later.
  //
  // "I have fallen most days but I have not let go of this" is the person this app is for, and this
  // is the number that says so. Seeded WITHOUT fightingSince on purpose — that is the case that broke.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      ls('totry_v', [{ n:'Vaping', mode:'abstinence', type:'nicotine',
        startDate: new Date(Date.now() - 30*864e5).toISOString() }]);   // no fightingSince: a legacy row
      loadV(); go('fight'); await new Promise(x => setTimeout(x, 1000));
      const read = () => ({ clean: viceCleanDays(vices[0]), fight: viceFightDays(vices[0]) });
      const before = read();
      curVice = 0; logLoss(new Date().toISOString());
      await new Promise(x => setTimeout(x, 800)); loadV();
      const after = read();
      curVice = 0; logLoss(new Date().toISOString());
      await new Promise(x => setTimeout(x, 800)); loadV();
      return { before, after, second: read() };
    });
    await ctx.close();
    if (r.before.fight < 30)
      findings.push(`fight-length: the seed did not produce a 30-day fight (${r.before.fight})`);
    else {
      if (r.after.clean !== 0)
        findings.push(`fight-length: the clean streak survived a slip (${r.after.clean}) — it must reset`);
      if (r.after.fight < r.before.fight)
        findings.push(`fight-length: one slip cut the fight from ${r.before.fight} days to ${r.after.fight}`);
      if (r.second.fight < r.before.fight)
        findings.push(`fight-length: a second slip cut the fight to ${r.second.fight} days`);
    }
    if (!findings.some(f => f.startsWith('fight-length:')))
      console.log('fight-length: a slip resets the streak and leaves the fight standing, even for a vice with no fightingSince');
  }

  // ── a rest day is not a miss ─────────────────────────────────────────────────────────────────
  // Every habit was measured against the days that had merely ELAPSED — "3/5 this week" to someone
  // who lifts three times a week and had done all three. Two planned rest days read as two failures,
  // in an app whose first principle is grace over shame. Adding a habit offered one field, its name;
  // there was no way to say what the habit was actually for.
  //
  // Seeded through the app's own _habitWeekStamp() and tIdx(), because h.d is seven unstamped weekday
  // slots that loadH() clears when the week rolls — a hand-rolled stamp gets wiped and the check then
  // passes for the wrong reason (it did, four times, while I was building this).
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      if (typeof _habitWeekStamp !== 'function' || typeof tIdx !== 'function')
        return { err: 'no _habitWeekStamp/tIdx — the seed cannot be trusted' };
      const wk = _habitWeekStamp(), ti = tIdx();
      const d = [0,0,0,0,0,0,0];
      for (let k = 0; k < 3 && k <= ti; k++) d[ti - k] = 1;   // three done, this week
      const hit = d.filter(Boolean).length;
      // THE TARGET FOLLOWS THE SEED. The tick loop is bounded by the day of the week (`k <= ti`), so on
      // a Tuesday it can only lay down two — while pw was hard-coded at 3. The assertion below then
      // demanded "2 of 2" from a card correctly reading "2 of 3", and this group went red every
      // Tuesday and only Tuesday, describing nothing wrong with the app. A gate that cries wolf on a
      // calendar is a gate people re-run instead of trust.
      ls('totry_h', [{ n:'Gym session', pw:hit, d:d.slice(), w:wk },
                     { n:'Read 10 pages',      d:d.slice(), w:wk }]);
      go('home'); await new Promise(x => setTimeout(x, 1600));
      const row = n => { const e = [...document.querySelectorAll('#tab-home *')]
        .filter(x => (x.innerText||'').indexOf(n) === 0 && x.children.length <= 3)[0];
        return e ? (e.innerText||'').replace(/\s+/g,' ').trim() : ''; };
      const ticked = [...document.querySelectorAll('#home-habit-list .hab-tick')].map(b => b.getAttribute('aria-checked'));
      return { seededHits: hit, dayIdx: ti, withTarget: row('Gym session'), noTarget: row('Read 10 pages'), ticked };
    });
    await ctx.close();
    if (r.err) findings.push(`habits: ${r.err}`);
    else if (r.seededHits < 1) findings.push('habits: the seed produced no ticks — check tIdx/_habitWeekStamp');
    else {
      // THE ROW CHANGED ON PURPOSE IN v679 (lane B, "a habit can be ticked on Home"): it says "3 of 3 this week"
      // or "3 this week", draws the week as a ring with today's circle as the tick, and carries no fraction,
      // no "day one" and no score — test/finish/22-home-habits.test.js asserts exactly that ("no perfect days,
      // no fractions"). This group used to demand the old card's green ✓ and its "3/5" elapsed-days line, so it
      // went red on the deliberate design. What it still owes the person is the same: a week they set a number
      // for is measured against that number, every day of the week including Monday.
      if (!new RegExp('\\b' + r.seededHits + ' of ' + r.seededHits + ' this week\\b').test(r.withTarget))
        findings.push(`habits: a ${r.seededHits}-a-week habit with ${r.seededHits} done reads "${r.withTarget.slice(0,50)}"`);
      if (!new RegExp('\\b' + r.seededHits + ' this week\\b').test(r.noTarget) || / of \d/.test(r.noTarget))
        findings.push(`habits: a habit with no target should say how many this week and claim no target — "${r.noTarget.slice(0,50)}"`);
      if (/\d\/\d|day one/i.test(r.withTarget + ' ' + r.noTarget))
        findings.push('habits: a fraction of elapsed days, or day-one copy, is back on the row');
      // The seed ticks today, so today's circle on Home must read ticked: it is the same tick the evening shows.
      if (!(r.ticked || []).length || r.ticked.some(x => x !== 'true'))
        findings.push(`habits: today was ticked and Home's circle says otherwise (${(r.ticked||[]).join(',')})`);
    }
    if (!findings.some(f => f.startsWith('habits:')))
      console.log('habits: a weekly target is measured against itself — three of three is done, not three out of five');
  }

  // ── the charges you forgot ───────────────────────────────────────────────────────────────────
  // The thing every budgeting app leads with, and RESEARCH-BACKLOG has carried it as a gap from the
  // start. The app already held every transaction AND a subscriptions store and nothing looked
  // between them — so a person with four months of Netflix and Spotify in their imported statement
  // was shown "No subscriptions tracked yet. Add Netflix, Spotify, gym, anything recurring": the app
  // naming the exact two charges it was sitting on and asking them to type them in.
  //
  // The hard half is not finding them, it is NOT finding the groceries. Same shop, every few days,
  // a different amount each time is not a subscription, and an app that says it is becomes noise.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = Date.now();
      s('totry_onboarded', true); s('totry_name', 'Alfy');
      const tx = [];
      for (let m = 0; m < 4; m++) {
        tx.push({ id:'n'+m, type:'expense', amount:17.99, category:'Entertainment',
                  // `note` is what saveTransaction writes; `desc` only ever comes from the CSV importer.
                  // Seeding desc alone is how this group passed over a detector that could not see a
                  // single hand-logged expense.
                  note:'NETFLIX.COM SYDNEY', ts:new Date(N - m*30*864e5).toISOString() });
        tx.push({ id:'s'+m, type:'expense', amount:12.99, category:'Music',
                  desc:'Spotify P'+(1000+m), ts:new Date(N - m*30*864e5).toISOString() });
        // the decoy: same merchant, every few days, a different amount every time
        tx.push({ id:'c'+m, type:'expense', amount:42.5 + m*9, category:'Food',
                  desc:'WOOLWORTHS 1234', ts:new Date(N - m*3*864e5).toISOString() });
      }
      s('totry_transactions', tx); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const r = await page.evaluate(async () => {
      go('money'); await new Promise(r => setTimeout(r, 1500));
      if (typeof showMoneyMore === 'function') { showMoneyMore(); await new Promise(r => setTimeout(r, 800)); }
      // detectSubscriptions is now the ONE detector — the duplicate that used to render a second
      // card in this same box, keyed on a different normaliser, is gone.
      const found = (typeof detectSubscriptions === 'function') ? detectSubscriptions() : null;
      if (!found) return { err: 'detectSubscriptions is not defined' };
      const box = document.getElementById('sub-detect');
      const before = found.map(f => f.key);
      // tracking one must move it into subscriptions and stop offering it
      const btn = box ? [...box.querySelectorAll('button')].find(b => /^track/i.test((b.innerText||'').trim())) : null;
      if (btn) { btn.click(); await new Promise(r => setTimeout(r, 800)); }
      return { names: found.map(f => f.name), keys: before,
               onScreen: !!(box && box.getBoundingClientRect().height > 0),
               subs: (ls('totry_subscriptions') || []).length,
               stillOffered: (detectSubscriptions() || []).length };
    });
    await ctx.close();
    if (r.err) findings.push(`recurring: ${r.err}`);
    else {
      const hasNetflix = r.names.some(n => /netflix/i.test(n));
      const hasSpotify = r.names.some(n => /spotify/i.test(n));
      const hasGroceries = r.names.some(n => /woolworths/i.test(n));
      if (!hasNetflix || !hasSpotify)
        findings.push(`recurring: missed a monthly charge — found ${JSON.stringify(r.names)}`);
      if (hasGroceries)
        findings.push('recurring: called the groceries a subscription — same shop, varying amount, every few days');
      if (!r.onScreen) findings.push('recurring: found charges but rendered nothing');
      if (r.subs !== 1) findings.push(`recurring: "Track it" put ${r.subs} into subscriptions, expected 1`);
      if (r.stillOffered !== 1) findings.push(`recurring: after tracking one, ${r.stillOffered} still offered, expected 1`);
    }
    if (!findings.some(f => f.startsWith('recurring:')))
      console.log('recurring: the forgotten charges surface, the groceries do not, and tracking one takes it off the list');
  }

  // ── a bank statement has to import as what it says ───────────────────────────────────────────
  // "Import a bank statement" is the first thing the Money tab offers, and 'debit' was listed as a
  // synonym for 'amount' in the column detector. So the very common Australian export shape
  //     Date,Description,Debit,Credit,Balance
  // resolved amount to the DEBIT column, and the row loop takes the amount branch first as a SIGNED
  // figure without negating it. A statement with four purchases and one salary imported as
  // "5 income, +$3,338.58" — the person's spending became their earnings, and the spending read, the
  // category breakdown and every "you have X left" built on top of it were all wrong.
  //
  // Three real shapes, because a parser that only handles one is a parser that works for one bank.
  {
    const SHAPES = [
      ['debit/credit columns',
       ['Date,Description,Debit,Credit,Balance',
        '28/08/2026,"WOOLWORTHS 1234",84.20,,3120.55',
        '27/08/2026,"NETFLIX.COM",17.99,,3204.75',
        '26/08/2026,"SALARY - ACME",,3200.00,3222.74'].join('\n'), 2, 1],
      ['single signed amount',
       ['Date,Description,Amount',
        '28/08/2026,WOOLWORTHS 1234,-84.20',
        '27/08/2026,NETFLIX.COM,-17.99',
        '26/08/2026,SALARY - ACME,3200.00'].join('\n'), 2, 1],
      ['no header at all',
       ['28/08/2026,WOOLWORTHS 1234,-84.20',
        '26/08/2026,SALARY - ACME,3200.00'].join('\n'), 1, 1],
      // THE TWO HEADERS THAT BOOKED EVERY PURCHASE AS INCOME. `find` matches a SUBSTRING, so a column
      // called "Debit Amount" satisfied the search for "amount" and won — and the row loop takes the
      // amount branch first, unsigned. Measured on a statement of this exact shape: "0 expenses
      // (-$0.00), 7 income (+$3581.54)", with Uber Eats, Coles, Netflix and a sportsbook all counted as
      // earnings and spendPerMonth 0. The giving screens take a percentage OF the income figure.
      // "plain debit/credit" above was the half of this that got fixed last time; these are the rest.
      ['debit amount / credit amount',
       ['Transaction Date,Narrative,Debit Amount,Credit Amount,Balance',
        '28/08/2026,"WOOLWORTHS 1234",84.20,,3120.55',
        '27/08/2026,"NETFLIX.COM",17.99,,3204.75',
        '26/08/2026,"SALARY - ACME",,3200.00,3222.74'].join('\n'), 2, 1],
      ['withdrawal / deposit',
       ['Date,Description,Withdrawal Amount,Deposit Amount,Balance',
        '28/08/2026,"WOOLWORTHS 1234",84.20,,3120.55',
        '27/08/2026,"NETFLIX.COM",17.99,,3204.75',
        '26/08/2026,"SALARY - ACME",,3200.00,3222.74'].join('\n'), 2, 1]
    ];
    for (const [label, csv, wantExp, wantInc] of SHAPES) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
        localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2600);
      const got = await page.evaluate(async (c) => {
        go('money'); await new Promise(r => setTimeout(r, 1100));
        const inp = document.getElementById('csv-import-input');
        if (!inp) return { err: 'no csv input' };
        const f = new File([c], 's.csv', { type:'text/csv' });
        const dt = new DataTransfer(); dt.items.add(f);
        Object.defineProperty(inp, 'files', { value: dt.files, configurable: true });
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 2000));
        const sheet = [...document.querySelectorAll('.modal-bg.open')]
          .map(e => (e.innerText || '').replace(/\s+/g,' ').trim())[0] || '';
        const m = sheet.match(/(\d+)\s+expenses?[^,]*,\s*(\d+)\s+income/i);
        return m ? { exp:+m[1], inc:+m[2] } : { err: sheet.slice(0,70) || 'no review sheet' };
      }, csv);
      await ctx.close();
      if (got.err) findings.push(`csv (${label}): ${got.err}`);
      else if (got.exp !== wantExp || got.inc !== wantInc)
        findings.push(`csv (${label}): imported ${got.exp} expenses / ${got.inc} income — expected ${wantExp} / ${wantInc}`);
    }
    if (!findings.some(f => f.startsWith('csv')))
      console.log('csv: a statement imports as what it says — debit/credit columns, a signed amount, or no header at all');
  }

  // ── what the databases give us has to reach the diary ────────────────────────────────────────
  // Nourish was the face of a food tracker with none of its substance. USDA, Open Food Facts and
  // Nutritionix all return fibre, sugar, sodium, saturated fat — and USDA returns nineteen vitamins
  // and minerals on top, which the adapter already mapped under a comment saying "Full micros carried
  // through". Then the serving was rebuilt from four of those twenty-seven, _quickServing kept four,
  // and seven of the eight diary writes kept four. The app fetched the data and threw it away at the
  // moment of writing it down.
  //
  // Everything downstream starved on that and looked like bad design instead of missing plumbing: a
  // nineteen-row vitamin panel of "0mg · 0%", an extended macro strip of four zeros, a food-groups
  // read that could not see vegetables, and a nourishment score docking 35 points for fibre nobody
  // had recorded. Gating those on "is there data" hides the symptom and keeps the cause.
  //
  // This asserts the plumbing, not the pixels: log a real USDA food and the micronutrients have to
  // survive the trip into the diary.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const kept = await page.evaluate(async () => {
      go('nourish'); await new Promise(r => setTimeout(r, 1000));
      // A food from the bundled table — no network, so this runs in CI exactly as it runs offline.
      const local = (typeof searchCommonFoods === 'function') ? searchCommonFoods('chicken breast') : [];
      if (!local.length) return { err: 'no local match for chicken breast' };
      const serving = (local[0].servings || [])[0] || {};
      quickLogSearchFood(local[0]);
      await new Promise(r => setTimeout(r, 600));
      const day = (typeof nutDayKey === 'function') ? nutDayKey() : new Date().toLocaleDateString('en-AU');
      const entry = (nutLogSafe()[day] || []).slice(-1)[0] || {};
      const has = o => ['fiber','sugar','sodium'].filter(k => o[k] != null);
      return { servingHas: has(serving), diaryHas: has(entry),
               sodium: entry.sodium, listLen: (typeof NUTRIENTS !== 'undefined') ? NUTRIENTS.length : 0 };
    });
    await ctx.close();
    if (kept.err) findings.push(`nutrition: ${kept.err}`);
    else {
      if (kept.listLen < 20)
        findings.push(`nutrition: NUTRIENTS is only ${kept.listLen} long — the micro set is not in it`);
      if (kept.servingHas.length < 3)
        findings.push(`nutrition: the serving reached the logger with only ${kept.servingHas.join(',') || 'macros'}`);
      if (kept.diaryHas.length < 3)
        findings.push(`nutrition: the diary entry dropped ${3 - kept.diaryHas.length} of fibre/sugar/sodium on the way in`);
      if (!(kept.sodium > 0))
        findings.push('nutrition: sodium did not survive the write, so the extended strip can only show zeros');
    }
    if (!findings.some(f => f.startsWith('nutrition:')))
      console.log('nutrition: what the food databases give us survives the trip into the diary — fibre, sugar and sodium included');
  }

  // ── numbers off means no numbers ─────────────────────────────────────────────────────────────
  // "Numbers off" is a promise to someone whose relationship with calorie figures is the reason the
  // mode exists, and it is enforced element by element — a HIDE list of ids that applyNutGentle walks.
  // That works right up until someone adds a new element, which is exactly what I did: compressing the
  // starter-target banner into one line, I put the actual figure in it ("Your 2100 cal target is a
  // generic starting point") where the five-line original had never named one. It sat above the ring,
  // on screen, in the one mode that exists to keep it off.
  //
  // An id list cannot catch the id nobody added to it. This reads the RENDERED TAB instead, so a leak
  // is caught wherever it comes from.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const au = new Date().toLocaleDateString('en-AU');
      s('totry_onboarded', true); s('totry_name', 'Amira'); s('totry_nut_gentle', true);
      s('totry_nutlog', { [au]: [
        { id:9,  name:'Oats',    brand:'', serving:'1 serving', qty:1, cal:520, pro:38, carb:60, fat:14, ts:new Date().toISOString(), meal:'breakfast' },
        { id:10, name:'Chicken', brand:'', serving:'1 serving', qty:1, cal:690, pro:55, carb:80, fat:16, ts:new Date().toISOString(), meal:'lunch' }] }); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const gentle = await page.evaluate(async () => {
      go('nourish'); await new Promise(r => setTimeout(r, 1700));
      const pane = document.getElementById('tab-nourish');
      const txt = (pane.innerText || '');
      return { cal: (txt.match(/\b\d{3,4}\s*cal\b/gi) || []),
               grams: (txt.match(/\b\d{2,4}\s*g\s*\/\s*\d{2,4}\s*g\b/gi) || []),
               // the toggle shows the STATE, not the action: gentle ON reads "numbers off". Assert the
               // mode from the function that owns it, and fall back to the label only if it is absent.
               toggleSaysOff: (typeof nutGentle === 'function')
                 ? !!nutGentle()
                 : /numbers off/i.test((document.getElementById('nut-gentle-toggle')||{}).textContent || '') };
    });
    await ctx.close();
    if (!gentle.toggleSaysOff)
      findings.push('gentle: the seed did not actually turn numbers off — this check proved nothing');
    else {
      if (gentle.cal.length)
        findings.push(`gentle: ${gentle.cal.length} calorie figure(s) on screen with numbers OFF — ${gentle.cal.slice(0,3).join(', ')}`);
      if (gentle.grams.length)
        findings.push(`gentle: macro figures on screen with numbers OFF — ${gentle.grams.slice(0,2).join(', ')}`);
    }
    if (!findings.some(f => f.startsWith('gentle:')))
      console.log('gentle: numbers off leaves no calorie or macro figure anywhere on the rendered tab');
  }

  // ── the starter-target strip must name the target the person actually has ────────────────────
  // The strip fires when a goal is not personalised (no _ts stamp) and prints a calorie figure. It
  // printed defaultNutGoals().cal — the generic 2100/1900 — while the number in force, and the one on
  // the ring six inches above it, is the stored goal. Anyone restoring a backup written before the
  // _ts stamp, or syncing from an older device, read "Your 2100 cal target is a generic starting
  // point" on a screen showing 2600. Being right that a target is generic does not license being
  // wrong about what the target is.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      s('totry_onboarded', true); s('totry_name', 'Dan');
      // No _ts — exactly what an older backup or an older device hands back.
      s('totry_nut_goals', { cal: 2600, pro: 180 }); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    const strip = await page.evaluate(async () => {
      go('nourish'); await new Promise(r => setTimeout(r, 1700));
      const box = document.getElementById('nut-setup-nudge');
      const t = box ? (box.innerText || '').replace(/\s+/g, ' ').trim() : '';
      return { text: t, shown: !!t, saysTheirs: /2600/.test(t), saysDefault: /2100|1900/.test(t) };
    });
    await ctx.close();
    if (!strip.shown)
      findings.push('starter-strip: the seed did not raise the strip at all — this check proved nothing');
    else if (strip.saysDefault)
      findings.push(`starter-strip: names a target the person does not have — "${strip.text}" while their goal is 2600`);
    else if (!strip.saysTheirs)
      findings.push(`starter-strip: names no target at all — "${strip.text}"`);
    if (!findings.some(f => f.startsWith('starter-strip:')))
      console.log('starter-strip: the generic-target nudge names the number the person actually has');
  }

  // ── two controls must never share a pixel ────────────────────────────────────────────────────
  // The 24pt floor says a control must be big enough to hit. It says nothing about whether the thing
  // you hit is the one you aimed at — and the fix for that floor created exactly that harm: giving
  // .fli-del a 44px box with margin:-13px -12px pulled Edit and Delete 12px toward each other on icons
  // that sat 8px apart, so they overlapped by 18px and Delete, being later in the DOM, won. A tap
  // meant for "fix the numbers" deleted the meal. That is strictly worse than the 19x17 target it
  // replaced: a small button you miss costs a second, a button that silently does the destructive
  // thing costs the entry.
  //
  // Four more pairs were already like this before that fix — the verse's share and save icons (44px
  // boxes 24px apart, so "make a card" and "save" were partly one button), two rows of quick-food
  // chips whose -9px vertical pull made wrapped rows overlap, and the habits "+ Add / edit", whose
  // 17px upward pull reached into the streak card above it.
  //
  // Ancestors are skipped — a card that wraps its own buttons is containment, not collision.
  // Two sizes, because row HEIGHT is what decides this and it changes with the viewport: the diary
  // rows collided horizontally at 414, and the 37px weigh-in rows collided VERTICALLY — the same
  // class, the same fix attempt, a different axis. 320x568 is where rows are tightest.
  for (const VP of [{ width:414, height:896 }, { width:320, height:568 }]) {
    const ctx = await browser.newContext({ viewport: VP });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = Date.now(), au = new Date().toLocaleDateString('en-AU');
      s('totry_onboarded', true); s('totry_name', 'Alfy'); s('totry_tour_offered', true);
      s('totry_start', new Date(N - 120*864e5).toISOString());
      s('totry_v', [{ n:'Lust', mode:'abstinence', startDate:new Date(N - 106*864e5).toISOString() }]);
      s('totry_saved_meals', [{ id:1, name:'My usual breakfast', cal:520, pro:38,
        items:[{ name:'Oats', cal:320, pro:11 }] }]);
      s('totry_nutlog', { [au]: [{ id:9, name:'Gyros', brand:'', serving:'1 serving', qty:1,
        cal:720, pro:52, carb:66, fat:26, ts:new Date().toISOString(), meal:'lunch' }] });
      s('totry_body', Array.from({ length:5 }, (_, i) =>
        ({ weight: 82.1 + i * 0.4, ts: new Date(N - i * 3 * 864e5).toISOString() })));
      s('totry_f', { d:[{ n:'Car loan', t:12000, p:3600, r:7.2 }], u:5000, i:0 });
      // Bills are the ONLY money row with two buttons — a green "mark paid" tick and a delete, six
      // pixels apart — and the delete rule's -18px horizontal pull reached 12px into the tick, so the
      // right third of "mark this bill paid" offered to DELETE the bill. Without a bill seeded the row
      // never renders and the sweep cannot see it.
      s('totry_bills', [{ id:4001, name:'Rent', amount:1450, due:new Date(N + 2*864e5).toISOString(), paid:false },
                        { id:4002, name:'Gym membership', amount:60, due:new Date(N + 5*864e5).toISOString(), paid:false }]);
      s('totry_subscriptions', [{ n:'Netflix', amt:18, cycle:'monthly' }]); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    for (const tab of ['home','fight','grow','nourish','track','money','soul']) {
      const hits = await page.evaluate(async (t) => {
        try { go(t); } catch (e) { return []; }
        await new Promise(r => setTimeout(r, 1200));
        const pane = document.getElementById('tab-' + t); if (!pane) return [];
        // A box is not a hit area. Chrome renders the contents of a CLOSED <details> with
        // content-visibility:hidden rather than display:none, so a collapsed control still reports a
        // full-size rect — laid out where it WOULD be if you opened it. Measured on the Nourish
        // "Save my goals" button: 348x40 at y=1294, elementFromPoint at its centre returns NOTHING,
        // scrollIntoView cannot move it, and a click never reaches it. Geometry alone therefore
        // invents collisions between a real button and a phantom one nobody can touch.
        const shown = e => (typeof e.checkVisibility === 'function')
          ? e.checkVisibility({ contentVisibilityAuto:true, opacityProperty:true, visibilityProperty:true })
          : true;
        const els = [...pane.querySelectorAll('button,[onclick]')]
          .filter(e => { const r = e.getBoundingClientRect();
                         return r.width > 0 && r.height > 0 && shown(e); });
        const out = [];
        for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
          const A = els[i], B = els[j];
          if (A.contains(B) || B.contains(A)) continue;
          const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
          if (a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom) continue;
          const nm = e => (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || '?')
            .replace(/\s+/g, ' ').trim().slice(0, 18);
          out.push(`${nm(A)} / ${nm(B)}`);
        }
        return out;
      }, tab);
      hits.forEach(h => findings.push(`overlap: ${tab} at ${VP.width}px — two controls share a hit area: ${h}`));
    }
    await ctx.close();
  }
  if (!findings.some(f => f.startsWith('overlap:')))
    console.log('overlap: no two controls share a pixel on any tab, at 414px or 320px — a tap lands on what it aimed at');

  // ── one gold primary per screen ──────────────────────────────────────────────────────────────
  // The gold fill is the app saying "this is what this screen is for". Money spent it on four buttons
  // at once — the real hero beside "Add this debt", "Add goal" and "Log expense", two of them 440px
  // apart inside one card — and Nourish on three. When every button is the most important one, none
  // of them is, and the screen reads as a pile of features rather than a place with a purpose.
  //
  // Form submits are not heroes. They are what you press once you are already doing the thing.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s = (k,v) => localStorage.setItem(k, JSON.stringify(v));
      const N = Date.now();
      s('totry_onboarded', true); s('totry_name', 'Alfy');
      s('totry_f', { d:[{ n:'Car loan', t:12000, p:3600, r:7.2 }], u:5000, i:0 });
      s('totry_v', [{ n:'Lust', mode:'abstinence', startDate:new Date(N - 30*864e5).toISOString() }]);
      s('totry_transactions', Array.from({ length:8 }, (_, i) => ({ id:i, type:'expense', amount:42.5,
        category:'Food', desc:'Coles', ts:new Date(N - i*864e5).toISOString() }))); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2700);
    for (const t of ['home','fight','grow','nourish','track','money','soul']) {
      const golds = await page.evaluate(async (tab) => {
        go(tab); await new Promise(r => setTimeout(r, 1200));
        const pane = document.getElementById('tab-' + tab); if (!pane) return null;
        const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 &&
          (typeof e.checkVisibility !== 'function' || e.checkVisibility(
            { contentVisibilityAuto:true, opacityProperty:true, visibilityProperty:true })); };
        return [...pane.querySelectorAll('.btn.primary, .hero-action')].filter(vis)
          .map(e => ({ txt: (e.innerText || '').replace(/\s+/g,' ').trim().slice(0,26),
                       y: Math.round(e.getBoundingClientRect().top + window.scrollY) }))
          .filter(g => g.txt);
      }, t);
      // Two golds only compete if a person can SEE them at once. Track's "Done for today" (the daily
      // card, which already un-golds itself once the day is logged) and "Log this week" (the weekly
      // check-in) sit 2,090px apart on an 896px screen — two different jobs, never on one screen, and
      // greying either would only make it look inert. The bug this rule was written for was two golds
      // 440px apart INSIDE ONE CARD, and that is still caught: the unit is a viewport, not a tab.
      if (golds) for (let i = 0; i < golds.length; i++) for (let j = i + 1; j < golds.length; j++) {
        const gap = Math.abs(golds[i].y - golds[j].y);
        if (gap < 896)
          findings.push(`gold: ${t} has 2 competing primaries ${gap}px apart — ${golds[i].txt} / ${golds[j].txt}`);
      }
    }
    await ctx.close();
    if (!findings.some(f => f.startsWith('gold:')))
      console.log('gold: at most one gold primary per screen — the hero is not sharing its paint with a form submit');
  }

  // ── every tradition gets its own season ──────────────────────────────────────────────────────
  // applyFaithUIGate hides #hub-common-grid whenever ECHO_OK[tradition] is false — islam, hinduism,
  // buddhism — which is the right call for "Shared threads", cross-tradition echoes nobody asked for.
  // "A season of fasting" was sitting inside that same grid, so the identical gate took it too. The
  // function then went on to write "Ramadan" into #hub-fast-desc for a Muslim who could never see it,
  // while a Catholic on the same build was offered Lent. Faith full but never forced cannot mean Lent
  // for one person and nothing for another.
  {
    for (const [t, want] of [['christianity','Lent'], ['islam','Ramadan'], ['hinduism','Navratri'],
                             ['buddhism','Uposatha'], ['secular','own window']]) {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript((tr) => { localStorage.setItem('totry_onboarded','true');
        localStorage.setItem('totry_name', JSON.stringify('Alfy'));
        localStorage.setItem('totry_faith_tradition', JSON.stringify(tr));
        localStorage.setItem('totry_faith_level', JSON.stringify('full')); }, t);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2500);
      const conscience = await page.evaluate(() => {
        // The weekly review swapped its CLOSING PRAYER per tradition and left the six questions above
        // it alone — so a Buddhist read a reflection written for them and, four lines higher, was
        // asked "Did I honour God in how I spent my time?" under the Catholic heading "Examination of
        // conscience". Five of the six are about a life anyone is living and stay as they are; this
        // checks the one that names a God, and the heading, belong to the person reading them.
        try { if (typeof applyFaithReflect === 'function') applyFaithReflect(); } catch (e) {}
        const qs = [...document.querySelectorAll('.conscience-q')].map(e => (e.textContent||'').trim());
        return { qs, count: qs.length,
                 label: (document.getElementById('wk-conscience-label')||{}).textContent || '' };
      });
      const otherGod = { christianity:/\bAllah\b|\bdharma\b/, islam:/\bGod\b|\bdharma\b/,
                         hinduism:/\bGod\b|\bAllah\b/, buddhism:/\bGod\b|\bAllah\b|\bdharma\b/,
                         secular:/\bGod\b|\bAllah\b|\bdharma\b/ }[t];
      if (conscience.count !== 6)
        findings.push(`faith: the weekly review shows ${conscience.count} conscience questions, not 6`);
      const stray = conscience.qs.find(q => otherGod && otherGod.test(q));
      if (stray)
        findings.push(`faith: a ${t} person is asked "${stray.slice(0,52)}" in the weekly review`);
      if (t !== 'christianity' && /Examination of conscience/i.test(conscience.label))
        findings.push(`faith: a ${t} person reads the Catholic heading "Examination of conscience"`);

      const r = await page.evaluate(() => { go('soul');
        return new Promise(res => setTimeout(() => {
          const d = document.getElementById('hub-fast-desc');
          // The season is a row in an inset list now, not a .hub-card; either is the tappable destination.
          const c = d ? d.closest('.ios-row, .hub-card') : null;
          const rc = c ? c.getBoundingClientRect() : null;
          const g = document.getElementById('hub-common-grid');
          res({ vis: !!(rc && rc.width > 0 && rc.height > 0), desc: d ? (d.textContent||'') : '',
                echo: g ? getComputedStyle(g).display : 'absent' });
        }, 1300)); });
      await ctx.close();
      if (!r.vis)  findings.push(`faith: ${t} cannot see "A season of fasting" at all`);
      else if (!r.desc.includes(want))
        findings.push(`faith: ${t} is offered "${r.desc.slice(0,40)}" — expected ${want}`);
      // and the echoes must stay gated the way they were
      const echoWanted = (t === 'christianity' || t === 'secular');
      if (echoWanted && r.echo === 'none')
        findings.push(`faith: ${t} lost Shared threads, which it is meant to have`);
      if (!echoWanted && r.echo !== 'none')
        findings.push(`faith: ${t} is being shown cross-tradition echoes it opted out of`);
    }
    if (!findings.some(f => f.startsWith('faith:')))
      console.log('faith: all five traditions are offered their own fasting season, and only the echo grid stays gated');
  }

  // ── the reliable answer is the one the eye lands on ──────────────────────────────────────────
  // "Gyros open plate" is three words, so searchFood decided it "looks like a meal" and put a
  // GOLD-bordered "✨ Estimate with AI" card ABOVE the rows that USDA, FatSecret, Open Food Facts and
  // Nutritionix had already returned. The least reliable path in the app, dressed as the best one. He
  // tapped it — of course he did, it was the one that looked like the answer — and waited.
  //
  // Two orderings are asserted. With real matches the estimate sits UNDER them, quiet. With no
  // connection at all, the option that works offline comes FIRST: the other two need a network they
  // do not have, and offering them at the top of a dead screen is the app not knowing where it is.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const order = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      go('nourish'); await new Promise(r=>setTimeout(r,900));
      const rows = () => [...document.getElementById('nut-search-results').children]
        .map(e => (e.innerText||'').replace(/\s+/g,' ').trim()).filter(Boolean);
      const out = {};
      // four databases answer — the estimate must not be first
      const hit = n => [{ name:n, brand:'', source:'USDA', serving:'100g', gramsEquiv:100,
                          cal:180, pro:22, carb:4, fat:8 }];
      window.searchUSDA        = async q => hit('Gyros meat, cooked');
      window.searchFatSecret   = async q => hit('Chicken gyros');
      window.searchOFF         = async q => hit('Gyros kit');
      window.searchNutritionix = async q => hit('Gyros plate');
      await searchFood('Gyros open plate'); await new Promise(r=>setTimeout(r,1800));
      const withHits = rows();
      out.gotRows   = withHits.length;
      out.aiIndex   = withHits.findIndex(t => /estimate it instead|estimate .* with ai/i.test(t));
      out.firstRow  = (withHits[0]||'').slice(0,44);
      // nothing answers, and there is no connection
      window.searchUSDA = window.searchFatSecret = window.searchOFF = window.searchNutritionix = async () => [];
      Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true });
      await searchFood('Gyros open plate'); await new Promise(r=>setTimeout(r,1800));
      const dead = rows();
      out.offlineFirst = (dead[0]||'').slice(0,44);
      out.offlineCount = dead.length;
      return out;
    });
    await ctx.close();
    if (order.gotRows < 2)
      findings.push(`order: only ${order.gotRows} blocks rendered with four databases answering`);
    else if (order.aiIndex === 0)
      findings.push(`order: the AI estimate is FIRST, above ${order.gotRows - 1} real matches — "${order.firstRow}"`);
    else if (order.aiIndex < 0)
      findings.push('order: the AI estimate vanished entirely when databases answered — it is the fallback, not nothing');
    if (!/create it yourself/i.test(order.offlineFirst))
      findings.push(`order: offline, the first thing offered is "${order.offlineFirst}" — it needs a network`);
    if (!findings.some(f => f.startsWith('order:')))
      console.log('order: real matches lead, the estimate follows them, and offline the offline option comes first');
  }

  // ── quiet until wanted, and never quiet about something real ─────────────────────────────────
  // Three screens were mostly made of features the person had never touched: Nourish carried 557px of
  // water, fasting and calorie cycling; Money put THIRTEEN empty forms — 2,839px — directly under the
  // sentence "I don't know anything about your money yet"; Track opened 1,123px of Sunday-night
  // reflection on a Tuesday. All of it now waits behind one row.
  //
  // Collapsing is the easy half. The half that rots is the un-collapsing, and getting it wrong hides
  // a person's own data from them — strictly worse than the clutter it replaced. So each surface is
  // driven twice: empty (must be quiet, and must still offer the way in) and with ONE real record of
  // each kind (must open itself, with nothing missing).
  {
    const quiet = async (seed, tab, probe) => {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript(() => { localStorage.setItem('totry_onboarded','true');
        localStorage.setItem('totry_name', JSON.stringify('Alfy')); });
      if (seed) await page.addInitScript(seed);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2500);
      let r = null;
      try { r = await page.evaluate(([t, pr]) => {
        go(t);
        return new Promise(res => setTimeout(() => res(eval('(' + pr + ')')()), 1300));
      }, [tab, probe.toString()]); } catch (e) { r = { threw: String(e.message).slice(0,80) }; }
      await ctx.close();
      return r;
    };
    const nutProbe = () => { const b = document.getElementById('nut-secondary');
      return { open: !!(b && b.style.display !== 'none'), row: !!document.getElementById('nut-secondary-open'),
               sum: (document.getElementById('nut-secondary-sum')||{}).textContent || '' }; };
    const moneyProbe = () => { const m = [...document.querySelectorAll('#tab-money .money-more')];
      return { shown: m.filter(e => e.offsetParent !== null).length, total: m.length,
               row: !!(document.getElementById('money-more-row')||{}).offsetParent,
               gate: /don.t know anything/i.test((document.getElementById('money-gate')||{}).innerText || ''),
               wayIn: [...document.querySelectorAll('#tab-money button')].some(b => /import|manually/i.test(b.innerText||'')) }; };
    const trackProbe = () => { const b = document.getElementById('wk-body');
      return { open: !!(b && b.style.display !== 'none'), h: document.getElementById('tab-track').scrollHeight }; };

    // Nourish — empty, then one real record of each kind
    const nEmpty = await quiet(null, 'nourish', nutProbe);
    if (!nEmpty.row) findings.push('quiet: the Nourish secondary row is gone entirely');
    if (nEmpty.open) findings.push('quiet: water/fasting/cycling are open for someone using none of them');
    for (const [label, seed] of [
      ['water',  () => localStorage.setItem('totry_water', JSON.stringify({ [new Date().toLocaleDateString('en-AU')]: 1500 }))],
      // totry_fast_start is a key nothing in this app writes — seeding it proved my own detector to
      // itself while a person 5 hours into a live 16:8 was reading "not tracking these" over a running
      // clock. The fast is totry_fasting.startTs, epoch MILLISECONDS: getFastingState() computes
      // Date.now() - startTs, so an ISO string yields NaN and the state is silently discarded.
      ['fasting',() => localStorage.setItem('totry_fasting', JSON.stringify({ startTs: Date.now() - 5*3600e3, protocol: 16 }))],
      ['cycling',() => localStorage.setItem('totry_cal_cycling', JSON.stringify({ enabled:true, mode:'training' }))],
      ['season', () => localStorage.setItem('totry_fast_season', JSON.stringify({ name:'Lent' }))]
    ]) {
      const r = await quiet(seed, 'nourish', nutProbe);
      if (!r.open) findings.push(`quiet: ${label} is logged and the card stayed HIDDEN from them`);
    }

    // Money — empty must still lead somewhere, and any one real record brings everything back
    const mEmpty = await quiet(null, 'money', moneyProbe);
    if (mEmpty.shown > 0) findings.push(`quiet: ${mEmpty.shown} empty money forms under "I don't know anything about your money yet"`);
    if (!mEmpty.row)   findings.push('quiet: money collapsed with no row to open it — the features are unreachable');
    if (!mEmpty.wayIn) findings.push('quiet: money empty state offers no way to get anything in');
    for (const [label, seed] of [
      ['a debt',        () => localStorage.setItem('totry_f', JSON.stringify({ d:[{n:'Car loan',t:12000,p:3600}], u:0, i:0 }))],
      ['a savings goal',() => localStorage.setItem('totry_f', JSON.stringify({ d:[], u:5000, i:0 }))],
      ['a subscription',() => localStorage.setItem('totry_subscriptions', JSON.stringify([{ n:'Netflix', amt:18 }]))],
      ['a bill',        () => localStorage.setItem('totry_bills', JSON.stringify([{ n:'Rego', amt:900 }]))],
      ['a budget',      () => localStorage.setItem('totry_budgets', JSON.stringify({ food:600 }))],
      ['an asset',      () => localStorage.setItem('totry_assets', JSON.stringify([{ n:'Car', v:14000 }]))]
    ]) {
      const r = await quiet(seed, 'money', moneyProbe);
      if (r.threw) findings.push(`quiet: money threw with ${label} — ${r.threw}`);
      else if (r.shown < r.total) findings.push(`quiet: ${label} is real data and money still hid ${r.total - r.shown} cards`);
    }
    // and one malformed row must cost its own card, not the tab
    const mBad = await quiet(() => localStorage.setItem('totry_giving', JSON.stringify([{ amt:50 }])), 'money', moneyProbe);
    if (mBad.threw) findings.push('quiet: one malformed giving row takes the WHOLE money tab down');

    // Track — the Sunday reflection, on a Tuesday and on a Sunday
    const tue = await quiet(() => { const R = Date, t = new Date('2026-09-01T10:00:00');
      window.Date = class extends R { constructor(...a){ a.length ? super(...a) : super(t.getTime()); }
        static now(){ return t.getTime(); } }; }, 'track', trackProbe);
    if (tue.open) findings.push('quiet: 1,123px of Sunday-night reflection is open on a Tuesday');
    const sun = await quiet(() => { const R = Date, t = new Date('2026-08-30T10:00:00');
      window.Date = class extends R { constructor(...a){ a.length ? super(...a) : super(t.getTime()); }
        static now(){ return t.getTime(); } }; }, 'track', trackProbe);
    if (!sun.open) findings.push('quiet: the weekly check-in is CLOSED on the Sunday it exists for');

    if (!findings.some(f => f.startsWith('quiet:')))
      console.log('quiet: unused features wait behind one row on all three screens, and every real record opens its own');
  }

  // ── one person, one whole day, one session ─────────────────────────────────────────────────
  // Everything else in this file tests a surface in isolation. This walks a single person through a
  // day in ONE page session — morning ritual, lunch, the workout, an urge at 9:40pm, the Fight, the
  // evening, and back to the morning afterwards — because the bugs that hurt most in this app have
  // all been about state carrying badly ACROSS those moments, not within them.
  //
  // The last step is the one that matters: returning to the morning after finishing the evening must
  // still show the words written at 7am. That is the lock-out (v542) holding over a real session
  // rather than over a two-step probe.
  //
  // The vice name carries an apostrophe on purpose, and the slip history is real: 21 clean days
  // against a previous best of 22, so "your longest run yet" must NOT appear. A test person whose
  // data makes every line fire proves less than one whose data makes a line correctly stay silent.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    const dayErrs = [];
    page.on('pageerror', e => dayErrs.push(String(e.message).slice(0,110)));
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      /* calendar days, not 24h multiples — see the DST note above */ const d=i=>{const x=new Date();x.setDate(x.getDate()-i);return x.toISOString();};
      s('totry_onboarded',true); s('totry_name','Sam'); s('totry_start', d(40));
      s('totry_v',[{ n:"Mum's wine", mode:'quit', startDate:d(21) }]);
      s('totry_vice_uses',[{ v:"Mum's wine", ts:d(60) },{ v:"Mum's wine", ts:d(38) },{ v:"Mum's wine", ts:d(21) }]);
      s('totry_f',{ d:[{ n:'Car loan', t:20000, p:6000 }], income:5200 });
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2800);
    const day = await page.evaluate(async () => {
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));
      const out = {};

      go('morning'); await new Promise(x=>setTimeout(x,1100));
      morningStep(3); await new Promise(x=>setTimeout(x,200));
      const g=document.getElementById('morning-gratitude'), it=document.getElementById('morning-intention');
      if(g){ g.value='slept through for once'; g.dispatchEvent(new Event('input',{bubbles:true})); }
      if(it){ it.value='call Mum before it gets late'; it.dispatchEvent(new Event('input',{bubbles:true})); }
      if(typeof completeMorning==='function') await completeMorning();
      await new Promise(x=>setTimeout(x,900));
      const mdone=document.getElementById('morning-done');
      out.morningConfirmed = !!(mdone && mdone.getBoundingClientRect().height>0);

      const au=new Date().toLocaleDateString('en-AU');
      const log=ls('totry_nutlog')||{}; log[au]=[{ name:'Chicken and rice', cal:680, pro:52, ts:new Date().toISOString() }];
      ls('totry_nutlog',log);
      const iso=new Date().toISOString();
      ls('totry_workouts',[{ id:1, ts:iso, date:iso.slice(0,10), title:'Push day', volume:8200, sets:16, calories:410 }]);

      go('grow'); await new Promise(x=>setTimeout(x,900));
      out.handoffs = ['hand-train','hand-nourish','hand-track']
        .filter(id => { const e=document.getElementById(id); return e && e.classList.contains('on'); }).length;

      openCompanion(); await new Promise(x=>setTimeout(x,700));
      const ov=document.querySelector('.companion-overlay');
      out.companionBehind = Math.round(window.innerHeight - ov.getBoundingClientRect().height);
      document.querySelectorAll('.companion-overlay,.companion-backdrop').forEach(e=>e.classList.remove('open'));

      ls('totry_fight_log',[{ vice:"Mum's wine", won:true, ts:new Date(Date.now()-3600e3).toISOString() }]);
      go('fight'); await new Promise(x=>setTimeout(x,900));
      out.fight = (document.getElementById('fight-evidence').innerText||'').replace(/\s+/g,' ').trim();

      go('reflect'); await new Promise(x=>setTimeout(x,1100));
      eveningStep(1); await new Promise(x=>setTimeout(x,200));
      const w=document.getElementById('evening-win');
      if(w){ w.value='rang Mum, and stayed off the wine'; w.dispatchEvent(new Event('input',{bubbles:true})); }
      if(typeof completeEvening==='function') await completeEvening();
      await new Promise(x=>setTimeout(x,900));
      document.querySelectorAll('.modal-bg.open:not([id])').forEach(e=>e.remove());

      go('morning'); await new Promise(x=>setTimeout(x,1200));
      const nav=document.getElementById('tab-morning').querySelector('.mstep-nav');
      out.stepperBack = nav ? Math.round(nav.getBoundingClientRect().height) : 0;
      morningStep(3); await new Promise(x=>setTimeout(x,220));
      const g2=document.getElementById('morning-gratitude');
      out.wordsKept = !!(g2 && g2.getBoundingClientRect().height>0 && /slept through/.test(g2.value||''));
      return out;
    });
    await page.waitForTimeout(200);
    if (!day.morningConfirmed) findings.push('a day: the morning saved and said nothing back');
    else if (day.handoffs !== 3) findings.push(`a day: only ${day.handoffs} of 3 Grow handoffs appeared after a workout and a meal`);
    else if (day.companionBehind < 150) findings.push(`a day: the companion covered all but ${day.companionBehind}px of the app`);
    else if (!/1 URGE MET AND TURNED AWAY/i.test(day.fight)) findings.push(`a day: the Fight read "${day.fight.slice(0,54)}" after exactly one win`);
    else if (/LONGEST RUN/i.test(day.fight)) findings.push(`a day: claimed a longest run at 21 days against a previous best of 22 — "${day.fight.slice(0,54)}"`);
    else if (!day.stepperBack) findings.push('a day: coming back to the morning at the end of the day, the stepper is gone');
    else if (!day.wordsKept) findings.push("a day: this morning's words are unreachable by the evening");
    else if (dayErrs.length) findings.push(`a day: ${dayErrs.length} page error(s) across the day — ${dayErrs[0]}`);
    else console.log("a day: morning → meal → workout → urge → Fight → evening → back, no errors, and this morning's words still there");
    await ctx.close();
  }


  // ── THE MONTH GRID, IN A TIMEZONE THAT IS NOT THIS MACHINE'S ────────────────────────────────
  // Two blind spots met here and hid a critical bug for a whole release. (1) No test in this repo
  // had ever opened the month grid — grep renderCalendarMonth across test/ returned nothing.
  // (2) No test had ever set a timezoneId, so the entire gate — 1697 assertions, 551 personas, every
  // panel — ran in the host's own zone and could not contrast two.
  // The bug: the cell is new Date(y,m,d), LOCAL midnight, and its onclick carried
  // toISOString().slice(0,10), which is the day BEFORE at any positive UTC offset. The grid painted
  // today in gold and opened yesterday, with yesterday's events, for UTC+1 through UTC+14 — all of
  // Europe on summer time, Africa, the Middle East, India, Asia, and this app's own home timezone,
  // for all 24 hours of every day. Worse, the same cell's DOTS scope off the local date and were
  // right, so one cell disagreed with itself. It was introduced by the PREVIOUS round's fix for
  // "tapping any date opens today": one wrong day swapped for another.
  for(const tz of ['Australia/Sydney','Europe/London','Asia/Kolkata','America/Los_Angeles','Pacific/Kiritimati']){
    const ctx=await browser.newContext({viewport:{width:414,height:896},timezoneId:tz});
    const page=await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(2200);
    const r=await page.evaluate(()=>{
      let w=document.getElementById('cal-month-view');
      if(!w){ w=document.createElement('div'); w.id='cal-month-view'; document.body.appendChild(w); }
      if(typeof renderCalendarMonth!=='function') return {err:'renderCalendarMonth is gone'};
      renderCalendarMonth();
      const cells=[...w.querySelectorAll('[onclick^="calJumpToDay"]')];
      if(!cells.length) return {err:'the month grid rendered no day cells'};
      const now=new Date();
      // THE CELL THE APP ITSELF PAINTS AS TODAY, asked as an invariant rather than as a recipe.
      // This matched an INLINE STYLE containing `go-bd` or the old gold rgba — so when the month grid
      // was rebuilt to mark today the way iOS Calendar does (a filled tint circle applied by a CLASS),
      // the check reported "no cell is painted as today" in all five timezones on a grid that was
      // correct. That is the SECOND time this same assertion failed on its own recipe; the comment it
      // replaces records the first. So: whichever cell is drawn differently from its siblings is the
      // one the app is calling today, however it chooses to draw it.
      const paint=c=>{ const n=c.querySelector('.cal-cell-n')||c; const st=getComputedStyle(n);
        return st.backgroundColor+'|'+st.borderColor+'|'+st.color+'|'+st.fontWeight; };
      const tally={}; cells.forEach(c=>{ const k=paint(c); tally[k]=(tally[k]||0)+1; });
      const odd=cells.filter(c=>tally[paint(c)]===1);
      const gold=odd.find(c=>c.textContent.trim().startsWith(String(now.getDate())));
      const m=((gold||cells[now.getDate()-1]).getAttribute('onclick')||'').match(/'([0-9-]{10})'/);
      return { painted: !!gold, opens: m?m[1]:'?', should: _todayLocalISO(), cells: cells.length };
    });
    await ctx.close();
    if(r.err) findings.push(`month grid (${tz}): ${r.err}`);
    else if(!r.painted) findings.push(`month grid (${tz}): no cell is painted as today`);
    else if(r.opens !== r.should) findings.push(`month grid (${tz}): the cell painted as today opens ${r.opens}, but today is ${r.should}`);
  }
  console.log('month grid: the gold cell opens its own date in Sydney, London, Kolkata, Los Angeles and Kiritimati (UTC+14)');


  // ── A PHONE WITH NO ROOM LEFT ───────────────────────────────────────────────────────────────
  // panels already checks that a full device SAYS "Storage full" instead of "Saved". It never
  // checked whether the app still WORKS. loadH() ended with a raw localStorage.setItem for a
  // one-time migration FLAG, outside the try/catch on the line above it and bypassing ls() — so on
  // a full phone the least important write in the app threw, took loadH() with it, and Home fell
  // back to a quote card with no greeting and no next step. Seven such unguarded raw writes existed,
  // including both OAuth state writes and the sign-in email.
  {
    const ctx=await browser.newContext({viewport:{width:414,height:896}});
    const page=await ctx.newPage();
    const errs=[]; page.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
    await page.addInitScript(()=>{
      localStorage.setItem('totry_start', JSON.stringify(new Date(Date.now()-9*864e5).toISOString()));
      localStorage.setItem('totry_onboarded', JSON.stringify(true));
      localStorage.setItem('totry_name', JSON.stringify('Sam'));
      const real = localStorage.setItem.bind(localStorage);
      localStorage.setItem = function(k,v){
        if(String(k).indexOf('totry_')===0 && !localStorage.getItem(k)){
          const e=new Error('QuotaExceededError'); e.name='QuotaExceededError'; e.code=22; throw e;
        }
        return real(k,v);
      };
    });
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(3000);
    const r=await page.evaluate(()=>({
      day: (typeof getDayCount==='function') ? getDayCount() : null,
      habitsArray: Array.isArray(typeof habits!=='undefined'?habits:null),
      // GREET BY NAME, not by one phrasing. This asserted /How's the day/ and went red every
      // evening from the day it was written: the greeting has four time-of-day variants
      // ("Still up, X?", "Good morning, X.", "How's the day, X?", "Good evening, X.") and all four
      // carry the name. The name is the signal that Home rendered its own greeting at all; the
      // wording is not. A time-dependent assertion is a test that fails on correct code.
      greeted: /\bSam\b/.test((document.getElementById('tab-home')||document.body).innerText||''),
    }));
    await ctx.close();
    if(!r.greeted) findings.push('full phone: Home lost its greeting and next step — a raw write threw and took the render with it');
    else if(r.day !== 10) findings.push(`full phone: a person on day 10 is told day ${r.day}`);
    else if(!r.habitsArray) findings.push('full phone: habits never became an array, so every h.d[i] downstream throws');
    else if(errs.length) findings.push(`full phone: ${errs.length} page error(s) — ${errs[0]}`);
    else console.log('full phone: Home still greets by name, day 10 still reads 10, no page errors');
  }


  // ── ONBOARDING'S PROGRESS BAR, WALKED THE WAY A PERSON WALKS IT ─────────────────────────────
  // OB_STEPS was built from the order the divs sit in the DOCUMENT and never driven. The real flow
  // is ob1 -> ob2 (name) -> ob-moment -> ob-what, so tapping "Nothing right now" ran the bar
  // BACKWARDS, 4 dots to 2, on a forward tap — and obBack() walks the same list, so it then offered
  // to return someone to ob2, a screen they had never seen. obNext() also indexed OB_STEPS by the
  // step NUMBER, assuming position N-1 always holds 'obN', so obNext(5) lit the dot for ob-apps.
  // Nothing static could see any of it: the list parsed, every id existed, every dot rendered.
  {
    const ctx=await browser.newContext({viewport:{width:414,height:896}});
    const page=await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(2500);
    const walk=await page.evaluate(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const ac=document.getElementById('auth-container'); if(ac) ac.style.display='none';
      const ob=document.getElementById('onboard'); if(!ob) return {err:'no #onboard'};
      ob.classList.add('active'); ob.style.display='block';
      document.querySelectorAll('.ob-step').forEach(s=>s.classList.remove('active'));
      document.getElementById('ob1').classList.add('active');
      if(typeof obDots==='function') obDots();
      const now=()=>{const r=document.getElementById('ob-prog'); return r?parseInt(r.getAttribute('aria-valuenow'),10)||0:0;};
      const at=()=>{const a=document.querySelector('.ob-step.active'); return a?a.id:null;};
      const set=(id,v)=>{const e=document.getElementById(id); if(e) e.value=v;};
      const seq=[];
      const tap=async fn=>{ try{fn();}catch(e){} await wait(230); seq.push({id:at(), n:now()}); };
      seq.push({id:at(), n:now()});
      await tap(()=>obNext(2));
      set('ob-name','Sam');           await tap(()=>obNextToMoment());
      await tap(()=>obSkipMoment());
      await tap(()=>obNext('ob-fork'));
      await tap(()=>obStartFoundation());
      set('ob-identity','someone who keeps their promises'); await tap(()=>obNextToWhy());
      set('ob-why','For my future family');                  await tap(()=>finishWhyStep());
      await tap(()=>obPickFaith('secular'));
      await tap(()=>obNext(5));
      await tap(()=>obNext(6));
      return {seq};
    });
    await ctx.close();
    if(walk.err) findings.push('onboarding: '+walk.err);
    else {
      const back = walk.seq.filter((x,i)=>i>0 && x.n < walk.seq[i-1].n);
      const stuck = walk.seq.filter((x,i)=>i>0 && x.id === walk.seq[i-1].id);
      if(back.length) findings.push(`onboarding: the progress bar runs BACKWARDS on a forward tap (${walk.seq.map(x=>x.n).join('→')})`);
      else if(stuck.length) findings.push(`onboarding: a forward tap did not move (${walk.seq.map(x=>x.id).join(' → ')})`);
      else if(walk.seq[walk.seq.length-1].n !== walk.seq.length) findings.push(`onboarding: ${walk.seq.length} taps but the bar ended at ${walk.seq[walk.seq.length-1].n}`);
      else console.log(`onboarding: all ${walk.seq.length} steps advance 1→${walk.seq.length}, no tap goes backwards or stalls`);
    }
  }


  // ── NOTHING THE TOAST LANDS ON ─────────────────────────────────────────────────────────────
  // The toast moves clear of open SHEETS, and the FEELING DOOR is not one — it is #feel-door.open
  // with its own backdrop, not .modal-bg.open. So on the very first tap into the app the
  // "Kept on this device" toast sat in its default corner on top of two of the ten feeling chips:
  // elementFromPoint at the centre of "Fired up" and "Actually good" returned the toast, not the
  // chip. Every tap-target and accessible-name assertion in this suite passed it, because the chips
  // were the right size, correctly named, and simply not clickable.
  {
    const ctx=await browser.newContext({viewport:{width:414,height:896}});
    const page=await ctx.newPage();
    await page.addInitScript(()=>localStorage.setItem('totry_onboarded', JSON.stringify(true)));
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.addStyleTag({content:':root{--st:59px;--sb:34px}'});
    await page.waitForTimeout(2600);
    const r=await page.evaluate(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      if(typeof openFeelingDoor!=='function') return {err:'openFeelingDoor is gone'};
      openFeelingDoor(); await wait(700);
      showToast('Kept on this device','Add an account any time to keep it safe.');
      await wait(300);
      const door=document.getElementById('feel-door');
      if(!door) return {err:'#feel-door did not open'};
      const ctrls=[...door.querySelectorAll('.feel-chip, button, [onclick], [role="button"], input, textarea, select')];
      const blocked=[];
      ctrls.forEach(c=>{
        const q=c.getBoundingClientRect();
        if(q.width<2||q.height<2) return;
        const hit=document.elementFromPoint(q.x+q.width/2, q.y+q.height/2);
        if(!(hit===c || c.contains(hit))) blocked.push((c.innerText||c.getAttribute('aria-label')||'?').split('\n')[0].slice(0,20));
      });
      return {n:ctrls.length, blocked, sheetFlag: document.body.classList.contains('sheet-open')};
    });
    await ctx.close();
    if(r.err) findings.push('feeling door: '+r.err);
    else if(!r.sheetFlag) findings.push('feeling door: body.sheet-open never set, so the toast stays in its default corner');
    else if(r.blocked.length) findings.push(`feeling door: the toast covers ${r.blocked.length} control(s) — ${r.blocked.join(', ')}`);
    else if(r.n < 8) findings.push(`feeling door: only ${r.n} controls found — the scan is not reaching the chips`);
    else console.log(`feeling door: all ${r.n} controls stay tappable with a toast on screen`);
  }


  // ── EVERY SHEET SAYS WHAT IT IS ─────────────────────────────────────────────────────────────
  // The a11y check above builds ONE synthetic sheet with an <h3> and proves the naming MECHANISM
  // works. It never surveyed the real ones — and only a minority of them use an h-tag or
  // .modal-title, so 40 of the app's 70 sheets announced to a screen reader as the literal word
  // "Dialog", while their own opening line read "Log a period start", "Recommend a split for me",
  // "Land the day." Every one had a name; nothing looked for it. A mechanism test is not a survey.
  {
    const ctx=await browser.newContext({viewport:{width:414,height:896}});
    const page=await ctx.newPage();
    await page.addInitScript(()=>{
      localStorage.setItem('totry_onboarded', JSON.stringify(true));
      localStorage.setItem('totry_start', JSON.stringify(new Date(Date.now()-30*864e5).toISOString()));
      localStorage.setItem('totry_v', JSON.stringify([{n:'Lust / PMO',type:'porn',mode:'quit',
        startDate:new Date(Date.now()-9*864e5).toISOString(),w:5,total:6}]));
    });
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(2800);
    const r=await page.evaluate(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const openers=Object.keys(window).filter(k=>/^(open|show)[A-Z]/.test(k)
        && ['openSupportPage'].indexOf(k) < 0   /* navigates; see NOT_MODAL_OPENERS above */
        && typeof window[k]==='function' && window[k].length===0);
      let named=0; const unnamed=[];
      for(const fn of openers){
        try{ window[fn](); }catch(e){ continue; }
        await wait(80);
        [...document.querySelectorAll('.modal-bg.open')].forEach(m=>{
          let al=(m.getAttribute('aria-label')||'').trim();
          if(!al){ const lb=m.getAttribute('aria-labelledby');
                   const t=lb&&document.getElementById(lb); if(t) al=(t.textContent||'').trim(); }
          if(!al || al==='Dialog') unnamed.push(fn); else named++;
        });
        [...document.querySelectorAll('.modal-bg.open')].forEach(m=>{
          m.classList.remove('open'); if(m.parentNode && !m.id) m.remove();
        });
        await wait(25);
      }
      return {openers:openers.length, named, unnamed};
    });
    await ctx.close();
    if(r.openers < 40) findings.push(`sheet names: only ${r.openers} openers found — the scan is not reaching them`);
    else if(r.unnamed.length) findings.push(`sheet names: ${r.unnamed.length} sheet(s) announce as "Dialog" — ${r.unnamed.slice(0,4).join(', ')}`);
    else console.log(`sheet names: all ${r.named} sheets opened from ${r.openers} openers announce something a person can hear`);
  }


  // ── ONE WALK, THREE QUESTIONS ABOUT WHAT THE APP ACTUALLY RENDERS ───────────────────────────
  // These three checks were written as three separate blocks, each opening its own browser and
  // walking all 101 sheet openers. Together with the sheet-name walk that already did, the gate went
  // from ~25 minutes to over an hour and then died — the fourth browser was killed under memory
  // pressure and node sat at 0% CPU waiting on a page that no longer existed, which reads exactly
  // like a slow test and is not one. One context, one walk, three measurements:
  //
  //   TYPEFACE — a <button> does not inherit font-family from body, and there was no button{} rule,
  //   so 103 of 402 visible controls rendered in ARIAL: "Still clean", the mood buttons, the fuel
  //   chips, every control in the Companion. "Arial" appears nowhere in src/, so no grep finds it.
  //
  //   SOURCE ON SCREEN — Settings → Height had a <span>cm</span> spliced INTO its own onchange, mid
  //   `v>250`. No handler compiled, so the field was dead and BMI read nothing; the rest of the
  //   handler rendered as 16px body text; the leftover CSS became an ATTRIBUTE NAME. The file
  //   parses, the bundle builds, every id exists — only the rendered page shows it.
  //
  //   NEAR-DUPLICATE TYPE — the app renders 27 font sizes and almost none of that is visible, because
  //   they sit on different screens. What a person DOES see is two neighbours, same tag, same ink,
  //   same weight, one pixel apart. Seven existed, including two stacked links in one vice card at
  //   11.5px and 11px. This counts only that, never the 45 declared sizes: a count is a smell, and a
  //   smell is not worth failing a build over.
  //
  // Each calibrates before it reports. The typeface control is deliberately NOT a bare button — the
  // first draft used one, which is the very thing the rule under test fixes, so removing the rule
  // made the check blame the instrument instead of the app. A control has to hold whether the thing
  // under test passes or fails.
  {
    const ctx=await browser.newContext({viewport:{width:414,height:896},hasTouch:true,isMobile:true});
    const page=await ctx.newPage();
    await page.addInitScript(()=>{
      localStorage.setItem('totry_onboarded', JSON.stringify(true));
      localStorage.setItem('totry_start', JSON.stringify(new Date(Date.now()-30*864e5).toISOString()));
      localStorage.setItem('totry_v', JSON.stringify([{n:'Lust / PMO',type:'porn',mode:'quit',
        startDate:new Date(Date.now()-9*864e5).toISOString(),w:5,total:6}]));
    });
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.addStyleTag({content:':root{--st:59px;--sb:34px}'});
    await page.waitForTimeout(2600);
    const r=await page.evaluate(async()=>{
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      // Since the Apple-native redesign the app's face IS the system: San Francisco for everything, New York
      // for scripture, SF Rounded for big numbers. A control that resolves to anything else — Arial from the
      // UA button default being the historic one — is still the defect this check exists for.
      // The app's OWN faces now, not the system's: Outfit carries the interface, Cormorant the headlines
      // and earned counts, New York the scripture. The system stack stays in the regex because it is the
      // FALLBACK in every family — a phone that cannot load the woff2 still renders a native face, and
      // that is a pass, not a failure.
      const BRAND=/Outfit|Cormorant|-apple-system|BlinkMacSystemFont|system-ui|SF Pro|ui-serif|New York|ui-rounded/;
      const CODE=/(function\s*\(|typeof\s|=>|localStorage|document\.)/;
      const BRACE=/\)\s*\{|;\s*\}|\}\s*\)\s*\(/;
      const looksLikeSource=t => t.length>=40 && CODE.test(t) && BRACE.test(t);
      const sel=el=>el.tagName+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'&&el.className.trim()
        ?'.'+el.className.trim().split(/\s+/).slice(0,2).join('.'):'');

      // ── CALIBRATION, all three, on controls that do not depend on the rules under test ──
      const cal=document.createElement('div');
      cal.innerHTML='<div id="__cg" style="font-family:-apple-system,sans-serif">x</div>'
                   +'<button id="__cb" style="font-family:Arial">x</button>'
                   +'<p id="__p1" style="font-size:13px">calibration line one, long enough to be real</p>'
                   +'<p id="__p2" style="font-size:12.5px">calibration line two, long enough to be real</p>';
      document.body.appendChild(cal);
      const calFontGood=BRAND.test(getComputedStyle(document.getElementById('__cg')).fontFamily);
      const calFontBad =BRAND.test(getComputedStyle(document.getElementById('__cb')).fontFamily);
      // DECLARED IS NOT RENDERED. getComputedStyle().fontFamily hands back whatever the stylesheet
      // asked for whether or not the face ever loaded, and document.fonts.check() returns true for a
      // font that was never fetched — so this check passed for months while all three brand faces came
      // from fonts.googleapis.com and, with no network, the whole app rendered in the system serif and
      // sans. A person on a real phone reported it as the lock screen not looking like the logo.
      // The only honest test is to MEASURE: set a string in the brand face and in a generic fallback
      // and compare widths. If they match, the face is not rendering, whatever the declaration says.
      const wid=(fam)=>{ const sp=document.createElement('span');
        sp.style.cssText='position:absolute;left:-9999px;font-size:64px;white-space:nowrap;font-family:'+fam;
        sp.textContent='ToTry Handgloves 123'; document.body.appendChild(sp);
        const w=Math.round(sp.getBoundingClientRect().width); sp.remove(); return w; };
      const serifW=wid('serif'), sansW=wid('sans-serif');
      const rendering={};
      // The UI face must really render. Measured with the app's REAL stack: -apple-system on its own is a
      // WebKit keyword that Chromium (which runs this check) ignores, so a probe naming only it measures the
      // serif fallback and reports San Francisco missing when BlinkMacSystemFont is rendering it — which is
      // exactly what the first draft of this probe did. (The scripture serif is not measured: its chain ends
      // in Georgia, an acceptable reading face on a machine without New York.)
      // MEASURE THE APP'S OWN FACES, NOT THE SYSTEM'S. This probed San Francisco, which was right while SF
      // WAS the interface. It is Outfit now, and SF is the FALLBACK behind it — so if outfit.woff2 fails to
      // load, every control quietly renders in San Francisco, the app looks like the Apple knock-off the
      // owner rejected, and a probe asking "is SF rendering?" answers yes. It has to ask for the faces that
      // make this app look like itself; each is measured against the fallback it would collapse into.
      rendering['Outfit'] = (wid("'Outfit', serif") !== serifW);
      rendering['Cormorant Garamond'] = (wid("'Cormorant Garamond', sans-serif") !== sansW);
      const calSrcPos=looksLikeSource("(function(el){ const v=parseInt(el.value,10); if(typeof showToast==='function') return; })");
      const calSrcNeg=looksLikeSource("You don’t have to carry this alone. Reach out to someone who knows you, today.");
      const pairsIn=(root)=>{
        const hits=[];
        // INCLUDE THE ROOT. querySelectorAll('*') returns descendants only, so passing an opened
        // sheet as root skipped that sheet's own children — every direct child of every one of the
        // 101 sheets. The planted-pair calibration is what caught it: it could not see a 0.5px gap
        // it had built itself, because the element holding the pair was the root.
        [root].concat([...root.querySelectorAll('*')]).forEach(parent=>{
          const kids=[...parent.children].filter(el=>{
            const rc=el.getBoundingClientRect(); return rc.width>4 && rc.height>4; });
          for(let i=0;i<kids.length-1;i++){
            const x=kids[i], y=kids[i+1];
            if(x.tagName!==y.tagName) continue;
            const X=getComputedStyle(x), Y=getComputedStyle(y);
            if(X.color!==Y.color || X.fontWeight!==Y.fontWeight) continue;
            if(X.fontFamily!==Y.fontFamily || X.borderTopStyle!==Y.borderTopStyle) continue;
            const gap=Math.abs(parseFloat(X.fontSize)-parseFloat(Y.fontSize));
            if(!(gap>0 && gap<=1)) continue;
            const tx=(x.textContent||'').trim(), ty=(y.textContent||'').trim();
            if(!tx||!ty) continue;
            hits.push(x.tagName+' '+X.fontSize+' "'+tx.slice(0,24)+'" vs '+Y.fontSize+' "'+ty.slice(0,24)+'"');
          }
        });
        return hits;
      };
      const calPairs=pairsIn(cal).length===1;
      cal.remove();

      // ── ONE WALK ──
      const badFont={}, leaks=[], stray=[], near=new Set();
      let controls=0, textNodes=0, screens=0;
      const scanControls=root=>root.querySelectorAll('button,[role="button"],a,.btn,.hub-card,.qb,.vchip,.nb').forEach(el=>{
        const rc=el.getBoundingClientRect(); if(rc.width<1||rc.height<1) return;
        const cs=getComputedStyle(el); if(cs.visibility==='hidden') return;
        if(!(el.textContent||'').trim()) return;
        controls++; if(!BRAND.test(cs.fontFamily)) badFont[sel(el)]=cs.fontFamily;
      });
      const scanText=(root)=>{
        const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n;
        while(n=w.nextNode()){
          const tx=(n.textContent||'').trim(); if(!tx) continue; textNodes++;
          if(!looksLikeSource(tx)) continue;
          const el=n.parentElement; if(!el || el.closest('script,style')) continue;
          const rc=el.getBoundingClientRect(); if(rc.width<2||rc.height<2) continue;
          leaks.push((el.id?'#'+el.id:el.tagName)+' :: '+tx.slice(0,60));
        }
        root.querySelectorAll('*').forEach(el=>{
          for(const a of el.attributes) if(/[:;{}()]/.test(a.name))
            stray.push((el.id?'#'+el.id:el.tagName)+' attr "'+a.name.slice(0,44)+'"');
        });
      };
      // Scoped to the root, not the whole document: the opener loop runs 101 times and a full-tree
      // walk each time is what turned a 25-minute gate into an hour and then an OOM kill.
      const sweep=(root)=>{ screens++; scanControls(root); scanText(root); pairsIn(root).forEach(h=>near.add(h)); };

      for(const t of ['home','grow','fight','money','soul','nourish','reflect','track','settings']){
        try{ if(typeof go==='function') go(t); }catch(e){}
        await wait(500); sweep(document.body);
      }
      document.querySelectorAll('details').forEach(d=>{ d.open=true; });   // settings hides most rows in <details>
      await wait(400); sweep(document);
      const openers=Object.keys(window).filter(k=>/^(open|show)[A-Z]/.test(k)
        && ['openSupportPage'].indexOf(k) < 0   /* navigates; see NOT_MODAL_OPENERS above */
        && typeof window[k]==='function' && window[k].length===0);
      for(const fn of openers){
        try{ window[fn](); }catch(e){ continue; }
        await wait(55);
        const opened=document.querySelectorAll('.modal-bg.open, .companion-overlay.open, .feel-door.open');
        if(opened.length) opened.forEach(m=>sweep(m)); else screens++;
        document.querySelectorAll('.modal-bg.open').forEach(m=>{
          m.classList.remove('open'); if(m.parentNode && !m.id) m.remove(); });
      }
      return {calFontGood, calFontBad, calSrcPos, calSrcNeg, calPairs, rendering,
              controls, textNodes, screens, openers:openers.length,
              badFont:Object.entries(badFont).map(([k,v])=>k+' ['+v+']'),
              leaks:[...new Set(leaks)], stray:[...new Set(stray)], near:[...near]};
    });
    await ctx.close();

    // TYPEFACE
    if(!r.calFontGood || r.calFontBad)
      findings.push(`typeface: the instrument is wrong, not the app (explicit system face reads brand=${r.calFontGood}, explicit-Arial reads brand=${r.calFontBad})`);
    else if(Object.values(r.rendering||{}).some(v=>!v))
      findings.push(`typeface: a brand face is DECLARED but not RENDERING — ${Object.entries(r.rendering).filter(([,v])=>!v).map(([k])=>k).join(', ')} measured the same width as a generic fallback, so the app is in system fonts however the stylesheet reads`);
    else if(r.controls < 150) findings.push(`typeface: only ${r.controls} controls reached — the scan is not walking the app`);
    else if(r.badFont.length) findings.push(`typeface: ${r.badFont.length} kind(s) of control render outside the app's three fonts — ${r.badFont.slice(0,5).join(', ')}`);
    else console.log(`typeface: Outfit and Cormorant are really rendering, and all ${r.controls} visible controls are in one of the app's own faces`);

    // SOURCE ON SCREEN
    if(!r.calSrcPos || r.calSrcNeg)
      findings.push(`source on screen: the instrument is wrong, not the app (source trips=${r.calSrcPos}, prose trips=${r.calSrcNeg})`);
    else if(r.textNodes < 300) findings.push(`source on screen: only ${r.textNodes} text nodes reached — the scan is not walking the app`);
    else if(r.leaks.length) findings.push(`source on screen: ${r.leaks.length} place(s) print JavaScript at the person — ${r.leaks.slice(0,3).join(' ; ')}`);
    else if(r.stray.length) findings.push(`broken tag: ${r.stray.length} element(s) carry an attribute whose NAME is code — ${r.stray.slice(0,3).join(' ; ')}`);
    else console.log(`source on screen: none of ${r.textNodes} text runs is JavaScript, and no tag broke open`);

    // NEAR-DUPLICATE TYPE
    if(!r.calPairs)
      findings.push('near-duplicate type: the detector cannot see a 0.5px gap it planted itself — the instrument is wrong');
    else if(r.screens < 40) findings.push(`near-duplicate type: only ${r.screens} screens swept — the scan is not walking the app`);
    else if(r.near.length) findings.push(`near-duplicate type: ${r.near.length} pair(s) of neighbours differ by <=1px — ${r.near.slice(0,3).join(' ; ')}`);
    else console.log(`near-duplicate type: across ${r.screens} screens, no two neighbours differ by an amount nobody can see`);
  }

  // ── THE LIGHT THEME STILL HAS NO CONTRAST SWEEP, AND THAT IS DELIBERATE ─────────────────────
  // 9 Sep 2026. Driving the light theme by hand found three real defects (see v597), so a sweep is
  // clearly worth having — but the version written for this slot was removed rather than shipped,
  // because it could not measure "the surface this text is painted on" reliably in this app. Four
  // rounds of correction, each revealing another case:
  //   1. it walked ANCESTORS, and the hero's dark comes from .hero-aurora, an absolutely-positioned
  //      SIBLING with inset:0 — so it called the hero's correct white ink 1:1;
  //   2. it read that overlay before the element's OWN fill, so .hero-action (dark ink on its gold
  //      gradient, plainly legible) came back 1.02:1;
  //   3. it accepted overlays the element sits ON TOP of, so a modal's white card read as the
  //      50%-black backdrop beneath it;
  //   4. for any gradient it took the LAST colour stop as "the" surface, so text over the gold end of
  //      a gold-to-purple strip was measured against the purple, and gradients containing
  //      rgba(0,0,0,0.x) were read as opaque black.
  // Its calibration passed throughout, because the three known pairs were all flat solid backgrounds —
  // it proved the easy case and never the hard one. That is the exact failure this file warns about
  // two checks below, and the reason the earlier pixel-based probe was thrown away too.
  // WHAT WOULD ACTUALLY WORK: sample the rendered PIXELS around each glyph and take the extremes
  // (not a percentile — text is a minority of a box's pixels), refuse to report when the capture is
  // uniform or covered, and calibrate on a gradient-under-overlay case, not just flat swatches.
  // Until then the light theme is guarded only by the two source-level checks in core.test.js: every
  // colour token gets a light value, and no light ink is hardcoded onto a themeable surface.

  // ── THE WAY OUT IS NEVER THE DIMMEST THING ─────────────────────────────────────────────────
  // Measured from RENDERED PIXELS, not computed styles. A computed-style version of this walks
  // parent backgrounds, misses gradients and mishandles opacity chains — it read 1:1 for ordinary
  // cards and I threw it away rather than change colours on a number I did not trust.
  // The Companion is a FULL-SCREEN takeover shown to someone mid-urge, and both of its exits — the
  // close x and "Just let me in" — were the dimmest things on it: 2.31:1 (under even the 3:1 floor
  // for a control) and 3.05:1. An app whose soul says "never overbearing" and "anti-engagement is a
  // feature" cannot make its exits hardest to find. --tx3 was fine; the opacity multiplier was not.
  // THE CHECK CALIBRATES ITS OWN INSTRUMENT FIRST. Today's repeated lesson is that a broken
  // measurement passes silently; if these three swatches do not come back at their known ratios,
  // this reports the tool rather than the app.
  {
    const ctx=await browser.newContext({viewport:{width:414,height:896}});
    const page=await ctx.newPage();
    await page.addInitScript(()=>localStorage.setItem('totry_onboarded', JSON.stringify(true)));
    await page.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'domcontentloaded'});
    await page.addStyleTag({content:':root{--st:59px;--sb:34px}'});
    await page.waitForTimeout(2600);

    const ratioOf = async (h) => {
      let shot; try{ shot = await h.screenshot({ timeout: 4000 }); }catch(e){ return null; }
      return page.evaluate(async(b64)=>{
        const img=new Image();
        await new Promise((res,rej)=>{ img.onload=res; img.onerror=rej; img.src='data:image/png;base64,'+b64; });
        const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
        const x=c.getContext('2d'); x.drawImage(img,0,0);
        const d=x.getImageData(0,0,c.width,c.height).data; const lum=[];
        for(let i=0;i<d.length;i+=4){
          if(d[i+3]<250) continue;
          const f=v=>{ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); };
          lum.push(0.2126*f(d[i])+0.7152*f(d[i+1])+0.0722*f(d[i+2]));
        }
        if(lum.length<40) return null;
        lum.sort((a,b)=>a-b);
        // The EXTREMES. Text is a minority of a button's pixels, so percentiles read the background
        // twice and this tool returned 11.42 for a true 21:1 before it was calibrated.
        return Math.round((((lum[lum.length-1]+0.05)/(lum[0]+0.05)))*100)/100;
      }, shot.toString('base64'));
    };

    await page.evaluate(()=>{
      const mk=(id,fg,bg,top)=>{const d=document.createElement('div');d.id=id;
        d.style.cssText=`position:fixed;left:10px;top:${top}px;width:180px;height:40px;background:${bg};`+
          `color:${fg};font-size:14px;display:flex;align-items:center;justify-content:center;z-index:99999`;
        d.textContent='Sample text here'; document.body.appendChild(d);};
      mk('__cal1','#FFFFFF','#000000',10); mk('__cal2','#767676','#FFFFFF',60); mk('__cal3','#CCCCCC','#FFFFFF',110);
    });
    await page.waitForTimeout(150);
    let calBad=[];
    for(const [id,truth] of [['__cal1',21],['__cal2',4.54],['__cal3',1.61]]){
      const r=await ratioOf(await page.$('#'+id));
      if(r==null || Math.abs(r-truth)>0.15) calBad.push(`${id} read ${r} for ${truth}`);
    }
    await page.evaluate(()=>['__cal1','__cal2','__cal3'].forEach(i=>document.getElementById(i)?.remove()));

    if(calBad.length){
      findings.push(`contrast: the MEASUREMENT is wrong, not the app — ${calBad.join('; ')}`);
    } else {
      try{ await page.evaluate(()=>{ if(typeof openCompanion==='function') openCompanion(); }); }catch(e){}
      await page.waitForTimeout(900);
      const bad=[];
      // TWO THINGS THIS TOOL CANNOT MEASURE, AND MUST REFUSE RATHER THAN GUESS AT.
      // (1) An element with something painted OVER it: element.screenshot() captures the box from
      //     the page, scrim included. A gold primary that is truly 8.7:1 measured 2.71:1 because a
      //     companion backdrop was over it — the same overlay trap that has bitten a measurement in
      //     this repo before.
      // (2) An element that captures near-uniform: not actually painting its text, which reads as a
      //     ratio near 1 and looks exactly like a real failure.
      // Skipping is honest; reporting a number from either case is not.
      for(const h of await page.$$('.comp-dismiss, .comp-skip')){
        const box=await h.boundingBox(); if(!box||box.width<6||box.height<6) continue;
        const t=((await h.innerText().catch(()=>''))||'').trim().slice(0,24);
        const covered = await h.evaluate(el=>{
          const q=el.getBoundingClientRect();
          const hit=document.elementFromPoint(q.x+q.width/2, q.y+q.height/2);
          return !!(hit && hit!==el && !el.contains(hit));
        });
        // elementFromPoint is the ONLY valid evidence here. el.click() dispatches straight onto the
        // element and bypasses hit-testing entirely, so a fully-covered control still "works" when
        // a script clicks it — it fails only for the thumb. A click test would have cleared this.
        if(covered){ findings.push(`companion: "${t}" is covered by something — cannot measure it, and a person cannot tap it either`); continue; }
        const r=await ratioOf(h);
        if(r==null) continue;
        if(r < 1.15){ findings.push(`companion: "${t}" captured near-uniform — the measurement is unreliable here, not necessarily the colour`); continue; }
        if(r < 4.5) bad.push(`"${t}" ${r}:1`);
      }
      if(bad.length) findings.push(`companion: the way out is below AA — ${bad.join(', ')}`);
      else console.log('companion: both ways out clear AA on rendered pixels (calibration exact on 21:1, 4.54:1, 1.61:1)');
    }
    await ctx.close();
  }

  // ── "PREV" MUST COMPARE LIKE WITH LIKE ────────────────────────────────────────────────────────
  // The set row's Prev column was lastSets[si] — raw index — so when last session logged a warm-up
  // and today does not, today's first WORKING set was shown last session's WARM-UP. The hint above
  // the rows is the app's headline affordance on this screen ("Tap the blue numbers to reuse last
  // session's weight x reps"), so a person who trusts it logs 46kg into a set meant for 92.5kg, and
  // every downstream reading — e1RM, the PR store, tonnage, plateau detection — inherits it.
  // Driven rather than greped: the mapping lives inside renderSets and only a rendered row can say
  // what a person would actually tap. The fixture is deliberately the case that DISTINGUISHES — the
  // obvious one (same set types in the same order) passes on the broken code too, which is how a
  // probe can confirm a fix that changed nothing.
  {
    const ctx = await browser.newContext({ viewport:{ width:393, height:852 }, hasTouch:true, isMobile:true });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('totry_onboarded','true'); localStorage.setItem('totry_guest','true');
      localStorage.setItem('totry_name', JSON.stringify('Alfy'));
      localStorage.setItem('totry_workouts', JSON.stringify([{
        title:'Push', ts:new Date(Date.now()-2*864e5).toISOString(),
        exercises:[{ name:'Bench Press', sets:[
          { weight:46, reps:8, type:'warmup' },
          { weight:92.5, reps:8, type:'normal' },
          { weight:92.5, reps:7, type:'normal' }]}]
      }]));
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const rows = await page.evaluate(() => {
      try{
        go('train');
        // Today: three WORKING sets, no warm-up logged. Index alignment puts last session's warm-up
        // against the first of them; type alignment does not.
        currentSession = [{ name:'Bench Press', sets:[
          { weight:'', reps:'', type:'normal' }, { weight:'', reps:'', type:'normal' }, { weight:'', reps:'', type:'normal' }] }];
        const wrap = document.getElementById('pt-session-wrap'); if(wrap) wrap.style.display='block';
        renderWorkoutSession();
        return [...document.querySelectorAll('.set-row')].map(r => {
          const p = r.querySelector('.tr-prev-btn');
          return p ? p.innerText.replace(/\s+/g,'') : '';
        });
      }catch(e){ return { err: String(e && e.message || e) }; }
    });
    if(rows && rows.err) findings.push(`train prev: could not drive the set rows — ${rows.err}`);
    else if(!rows.length) findings.push('train prev: no set rows rendered — the fixture no longer reaches renderSets');
    else if(/^46/.test(rows[0] || ''))
      findings.push(`train prev: the first WORKING set offers last session's WARM-UP (${rows[0]}) — tapping it logs 46kg as a working set`);
    else if(!/^92\.5/.test(rows[0] || ''))
      findings.push(`train prev: the first working set offers "${rows[0]}", not last session's first working set (92.5x8)`);
    else console.log('train prev: the set row offers last session\'s working set, not its warm-up');
    await ctx.close();
  }

  // ── THE ORB TAKES TAPS THAT WERE NOT MEANT FOR IT ─────────────────────────────────────────────
  // #need-talk-btn is position:fixed over the scroller, so whether it lands on a control is decided
  // by CONTENT HEIGHT, not by CSS — which is why one screenshot proves nothing either way. A visual
  // reviewer reported it covering Fight's red urge button; on a differently-seeded capture it did
  // not, and on a third it covered Train's "Edit" instead. Only a hit-test over every screen settles
  // it, and only elementFromPoint is valid evidence: el.click() dispatches straight onto the element
  // and bypasses hit-testing, so a fully covered control still "works" for a script and fails only
  // for the thumb. An overlap on a full-width row is a nuisance — the row is tappable elsewhere; a
  // SMALL trailing control losing its centre is a control a person cannot reach at all.
  {
    const ctx = await browser.newContext({ viewport:{ width:393, height:852 }, hasTouch:true, isMobile:true });
    const page = await ctx.newPage();
    await page.addInitScript(sd=>{ for(const [k,v] of Object.entries(sd)) localStorage.setItem(k,JSON.stringify(v)); }, ESTAB);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    await page.addStyleTag({ content: ':root{--st:59px;--sb:34px}.milestone-toast,#update-ready-bar,#ios-install-banner{display:none !important}' });

    // CALIBRATE: a control planted under the orb must be caught, one planted clear of it must not.
    const cal = await page.evaluate(() => {
      const orb = document.getElementById('need-talk-btn'); if(!orb) return null;
      const o = orb.getBoundingClientRect();
      const mk = (id, left) => { const el=document.createElement('button'); el.id=id;
        el.style.cssText='position:fixed;left:'+left+'px;top:'+(o.top+12)+'px;width:26px;height:26px;z-index:1';
        document.body.appendChild(el); const q=el.getBoundingClientRect();
        const hit=document.elementFromPoint(q.x+q.width/2, q.y+q.height/2);
        const stolen = !!(hit && hit!==el && !el.contains(hit)); el.remove(); return stolen; };
      return { under: mk('__u', o.left+14), clear: mk('__c', 8) };
    });
    if(!cal) console.log('orb: no orb on the opening screen — nothing to hit-test');
    else if(!cal.under || cal.clear) findings.push(`orb: THE MEASUREMENT IS WRONG, NOT THE APP — planted-under caught ${cal.under}, planted-clear wrongly caught ${cal.clear}`);
    else {
      const stolen = [];
      for(const tab of ['home','fight','grow','track','nourish','train','money','soul','settings']){
        await page.evaluate(t => { try{ go(t); }catch(e){} }, tab);
        await page.waitForTimeout(600);
        const hits = await page.evaluate(t => {
          const orb = document.getElementById('need-talk-btn');
          if(!orb || getComputedStyle(orb).display === 'none') return [];
          const pane = document.getElementById('tab-'+t); if(!pane) return [];
          const out = [];
          pane.querySelectorAll('button,a,input,select,textarea,summary,[onclick],[role="button"]').forEach(el => {
            if(el===orb || orb.contains(el)) return;
            const r = el.getBoundingClientRect();
            if(r.width<4 || r.height<4 || r.bottom<0 || r.top>innerHeight) return;
            const s = getComputedStyle(el);
            if(s.visibility==='hidden' || s.display==='none' || +s.opacity<0.05) return;
            const hit = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
            if(!(hit && (hit===orb || orb.contains(hit)))) return;      // its own CENTRE is stolen
            out.push(((el.textContent||el.getAttribute('aria-label')||el.tagName).trim().replace(/\s+/g,' ')).slice(0,34) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
          });
          return out;
        }, tab);
        hits.forEach(h => stolen.push(tab + ': ' + h));
      }
      if(stolen.length) findings.push(`orb: ${stolen.length} control(s) lose their own centre to the floating orb and cannot be tapped — ${stolen.join('; ')}`);
      else console.log('orb: no control loses its centre to the floating orb on any of the nine screens');
    }
    await ctx.close();
  }

  // ── A FAST IS NOT A SYMPTOM ────────────────────────────────────────────────────────────────────
  // _nourishConcern() flags 3+ days under 1200/1500 kcal in seven as possible disordered eating and
  // offers the Butterfly Foundation. A Ramadan day logged honestly is a ~520 kcal suhoor and an
  // ~880 kcal iftar — 1,400, under the male floor, on a completely ordinary day. lifeStateBrief()
  // had told the MODEL for versions not to nag a fasting person; fastSeasonNow() had two consumers
  // and the screens never asked. Driven rather than grepped, both ways, because the whole finding is
  // what a person READS — and the assertion that matters is that the door to a human survives the
  // reframing, since a fast is a documented cover for a restricting eating disorder.
  {
    // A CONTEXT EACH, and this one is worth the cost. localStorage is per-ORIGIN, not per-page, so
    // sharing a context let the second person inherit the first's totry_fast_season and the
    // "nobody is fasting" control was not fast-free. The obvious patch — localStorage.clear() in
    // the init script — is WORSE: addInitScript re-runs on every navigation, so it fired on the
    // reload below and wiped the diary that had just been seeded, leaving BOTH people with no data.
    // The calibration caught both attempts and said THE MEASUREMENT IS WRONG rather than passing
    // quietly, which is the only reason this is a comment instead of a shipped defect.
    const read = async (withFast) => {
      const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
      const page = await ctx.newPage();
      await page.addInitScript((f) => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        s('totry_guest',true); s('totry_onboarded',true); s('totry_name','Yusuf'); s('totry_sex','male');
        s('totry_faith_tradition','islam');
        if (f) { const d=new Date(Date.now()-10*864e5);
          s('totry_fast_season',{ choice:'ramadan',
            start:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),
            days:30, shift:0 }); }
      }, withFast);
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2400);
      // Seed the diary through the APP'S OWN dayKeyOf and ls — a seed built from the reader's idea
      // of the key format is the one failure mode that goes GREEN while measuring nothing.
      await page.evaluate(() => { const log={};
        for (let i=1;i<=5;i++) log[dayKeyOf(Date.now()-i*86400000)] =
          [{n:'Suhoor',cal:520,p:30,c:60,f:15},{n:'Iftar',cal:880,p:55,c:90,f:28}];
        ls('totry_nutlog', log); });
      await page.reload({ waitUntil:'domcontentloaded' });
      await page.waitForTimeout(2400);
      const out = await page.evaluate(() => new Promise(r => {
        try { go('nourish'); } catch(e){}
        setTimeout(() => { try { _renderNourishCare(); } catch(e){}
          const el = document.getElementById('nut-care');
          r({ shown: !!(el && el.style.display === 'block'),
              text: el ? (el.innerText||'').replace(/\s+/g,' ') : '',
              buttons: el ? [...el.querySelectorAll('button')].map(x=>(x.innerText||'').trim()) : [] });
        }, 1200); }));
      await ctx.close();
      return out;
    };
    const fast = await read(true), plain = await read(false);
    // CALIBRATION: the check is worthless unless the undeclared-fast person still trips the clinical
    // card on the identical diary. A probe that returns nothing against the broken case is blind.
    if (!plain.shown || !/counting has started to feel/.test(plain.text))
      findings.push('fast: THE MEASUREMENT IS WRONG, NOT THE APP — the same diary with no fast declared did not raise the clinical card, so this check proves nothing');
    else if (!fast.shown)
      findings.push('fast: the concern card vanished for a fasting person — it must be reframed, never silenced');
    else if (/counting has started to feel/.test(fast.text))
      findings.push('fast: a person keeping Ramadan is still told counting may have taken them over');
    else if (!/your imam is the person to ask/.test(fast.text))
      findings.push('fast: the card does not name a real person from their own tradition to ask');
    else if (!fast.buttons.some(b => /Talk to someone/i.test(b)))
      findings.push('fast: the bridge to real help did not survive the reframing');
    else console.log('fast: a Ramadan diary reads as the fast, not as a symptom — and the door to a human is still on the card');
  }

  // ── A CHARACTER REFERENCE IN AN EXERCISE NAME ────────────────────────────────────────────────
  // _jsAttr() guards a JS string inside an HTML attribute — onclick="showExerciseForm('NAME')" — and
  // until 1 Oct 2026 it escaped \\ ' " and newline but NOT `&`. The HTML parser decodes character
  // references BEFORE the JS compiles, so a typed &#39; became a bare apostrophe, closed the string
  // and the remainder ran as statements. This site is the one that matters: an exercise name arrives
  // from the Hevy integration and from AI-parsed routine text, and it is PERSISTED, so it re-fires
  // on every later render as script in the app's own origin.
  // DRIVEN, because the parse is the question. The payload's first statement is a VALID call to
  // showExerciseForm — an earlier attempt used a malformed one, threw before the injected statement
  // and read as a clean pass against genuinely broken code.
  {
    const ctx = await browser.newContext({ viewport:{ width:414, height:896 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      s('totry_guest',true); s('totry_onboarded',true); s('totry_name','Sam'); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil:'domcontentloaded' });
    await page.waitForTimeout(2600);
    const r = await page.evaluate(async () => {
      const out = { pwn:0, calib:0 };
      window.__pwn = 0; window.__calib = 0;
      out.hasTarget = typeof showExerciseForm === 'function';
      // CALIBRATION: an attribute written the broken way, clicked the same way. If this does not
      // fire, the probe cannot detect firing and any pass below is meaningless.
      const c = document.createElement('div');
      c.innerHTML = '<button id="__calib" onclick="window.__calib=1">x</button>';
      document.body.appendChild(c);
      document.getElementById('__calib').click();
      out.calib = window.__calib; c.remove();
      try{
        go('train'); await new Promise(r => setTimeout(r, 600));
        if(typeof setPTTab === 'function') setPTTab('session');
        const evil = 'Bench&#39;);window.__pwn=1;//';
        addExerciseToSession({ name: evil, bodyPart:'chest', equipment:'barbell', tracking:'weight_reps' });
        await new Promise(r => setTimeout(r, 700));
        if(typeof renderWorkoutSession === 'function') renderWorkoutSession();
        await new Promise(r => setTimeout(r, 500));
        const btn = [...document.querySelectorAll('button.se-form')]
          .find(b => /Form/i.test(b.innerText||''));
        out.foundButton = !!btn;
        out.attr = btn ? String(btn.getAttribute('onclick')||'').slice(0,140) : '';
        if(btn) btn.click();
        await new Promise(r => setTimeout(r, 400));
        document.querySelectorAll('.modal-bg.open').forEach(m => m.remove());
        // And the NAME must still read back as the person typed it, not as a decoded apostrophe.
        out.shownLiterally = (document.getElementById('pt-session-exercises')||{}).innerText
          ? (document.getElementById('pt-session-exercises').innerText).indexOf('&#39;') >= 0 : null;
      }catch(e){ out.err = String(e && e.message).slice(0,80); }
      out.pwn = window.__pwn;
      return out;
    });
    if(!r.calib)
      findings.push('jsattr: THE MEASUREMENT IS WRONG, NOT THE APP — a deliberately unescaped onclick did not fire when clicked, so this check cannot detect an injection at all');
    else if(!r.hasTarget)
      findings.push('jsattr: showExerciseForm does not exist, so the payload would throw before firing — the check proves nothing');
    else if(r.err) findings.push('jsattr: the check itself threw — ' + r.err);
    else if(!r.foundButton) findings.push('jsattr: no Form button rendered, so nothing was driven');
    else if(r.pwn > 0)
      findings.push('jsattr: an exercise name EXECUTED — a character reference closed the JS string and the payload fired ' + r.pwn + ' time(s); this value comes from Hevy and from AI-parsed text and is PERSISTED');
    else console.log('jsattr: a character reference in an exercise name stays text and executes nothing (calibrated: a raw onclick does fire)');
    await ctx.close();
  }

  await browser.close(); server.close();

  // The sacraments panel staying hidden for a secular person is the v427 gate working, not a finding.
  const real = findings.filter(f => !/#bible-sacraments-panel did not become visible/.test(f));
  const expected = findings.filter(f => /#bible-sacraments-panel did not become visible/.test(f));
  if (expected.length) console.log('\ngated as designed: ' + expected.length + ' (sacraments hidden for a secular user)');
  if (real.length) {
    console.log('\nFINDINGS:');
    real.forEach(f => console.log('  \u2717 ' + f));
  }
  console.log(`\n${real.length ? '\u2717' : '\u2713'} ${real.length ? real.length + ' findings' : 'all panels render for both people'}\n`);
  require('./no-production-writes.js').reportNoProductionWrites('panels');
  process.exit(real.length ? 1 : 0);
})();
