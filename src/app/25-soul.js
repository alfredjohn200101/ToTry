
    // saint (e.g. "Bridget of Sweden" titled, but the bio is St. Elizabeth's). A wrong saint bio quietly
    // corrodes trust in the whole faith side \u2014 so when the description's SUBJECT saint isn't the one
    // named, we keep the reliable name and drop the mismatched quote+bio rather than show something false.
    const showBio = !_liturgyCelebrationMismatch(c);
    const q = showBio ? c.quote : null;
    const desc = showBio ? c.description : null;
    // The saint as a section: the header says what it is, the name speaks in our own face, the quote
    // is in the reading face, the life under it is the lede. It was a tinted card with an 11px caps
    // label in the tint, the name in New York ITALIC, and the quote in the TINT — the colour of a link.
    html += '<div class="ios-section"><div class="ios-header">Today the Church remembers</div><div class="card">'+
      '<div class="card-title">'+_escFew(c.name||'')+'</div>'+
      (q?'<div class="passage lit-quote">“'+_escFew(q)+'”</div>':'')+
      (desc?'<div class="card-sub lit-desc">'+_escFew(desc)+'</div>':'')+
      '</div></div>';
  }
  if(d.readings){
    const r = d.readings;
    // Each reading is a row with what it is above the reference — the way Contacts sets "mobile" over
    // a number — and the two things to do are tint rows at the foot of the same list. They were a
    // hand-drawn table of 15px tertiary labels against right-aligned references that wrapped, a grey
    // 50pt button, and a centred underlined "Full readings at USCCB →".
    const row = (label, val) => val ? iosRow({ title:String(val), sub:label, cls:'label-first' }) : '';
    let list = row('First Reading', r.firstReading) + row('Psalm', r.psalm) + row('Second Reading', r.secondReading) + row('Gospel', r.gospel) +
      iosRow({ title:'Read today’s Gospel', tint:true, chevron:false, onclick:'readTodaysGospel()' });
    if(d.usccb){
      list += '<a class="ios-row tint" href="'+String(d.usccb).replace(/"/g,'&quot;')+'" target="_blank" rel="noopener"><span class="ios-row-body"><span class="ios-row-title" style="display:block">Full readings at USCCB</span></span><span class="ios-row-chevron">'+svgIcon('chevronright',14)+'</span></a>';
    }
    html += '<div class="ios-section"><div class="ios-header">Today’s Mass readings</div><div class="ios-list">'+list+'</div>'+
      '<div id="liturgy-gospel-text"></div></div>';
    window.__todayGospelRef = d.readings.gospel || null;
  }
  box.innerHTML = html;
}
// Fetch & show today's actual Gospel passage text inline, using the Bible API already wired in.
// ── THE STILL CENTRE ──
// SOUL-ARCHITECTURE, SOUL: "make Soul feel like the still center, not a tab of religious features."
// It opened as four labelled grids — Morning/Evening, Bible/stillness, shared threads, your day —
// which is a menu, and a menu is the opposite of stillness. This puts one line and one thing to do
// with it above all of that.
//
// Faith is full but never forced, so this reads differently depending on who is holding the phone:
// _faithLine() returns a line from the person's OWN tradition and returns nothing at all for someone
// secular or with scripture turned down. Stillness is offered to everyone either way, because
// breathing needs no belief — and that is stated plainly rather than implied.
// THE DAY COUNT IS A DOOR TO THE EVIDENCE. "167 days in" sits in the header on every screen and
// opened the Reflect tab, which is tonight — not the hundred and sixty-seven. The number is the
// claim; What you've built is what stands behind it, and it is built from nothing but the person's
// own honesty and input. Soul because this is the examen's own act: looking back at what was
// actually there, without flattering it and without a scoreboard of absence.
function openYourRecord(){
  try{ if(typeof go === 'function') go('soul'); }catch(_){ }
  // The heatmap sizes its cells to the card it sits in, so it can only draw once that card has a
  // width — the same reason the old <details> re-drew on toggle. One frame after the tab is shown.
  setTimeout(function(){
    try{ if(typeof renderActivityHeatmap === 'function') renderActivityHeatmap(); }catch(_){ }
    try{
      const el = document.getElementById('soul-record');
      if(el && el.scrollIntoView) el.scrollIntoView({ behavior:'smooth', block:'start' });
    }catch(_){ }
  }, 60);
}
function renderSoulStill(){
  const el = document.getElementById('soul-still');
  if(!el) return;
  let line = '', ref = '';
  try{
    const cited = (typeof _faithLineCited === 'function') ? _faithLineCited('') : null;
    if(cited){ line = cited.text || ''; ref = cited.ref || ''; }
    else if(typeof _faithLine === 'function') line = _faithLine('') || '';
  }catch(_){ }

  // activeFaith() has never existed, and F was never read even once — the whole line was a no-op
  // assigning null to an unused constant. If this card should vary by tradition, faithTradition()
  // is the function that answers that, and using it is a change worth making deliberately.
  const eyebrow = line ? 'A word for today' : 'Before anything else';
  const body = line
    ? _escFew(line)
    : 'One minute of stillness. Nothing to believe, nothing to say \u2014 just your breath, and the room.';

  // A word from a tradition is SCRIPTURE, so it is set in the reading face (.passage) with its source
  // under it at footnote size — it was the display face at weight 700, a fake bold on a family with
  // one roman weight, over an 11px tertiary citation. The secular line is the app itself speaking, so
  // it takes .card-say, the ToTry face upright. Card, eyebrow and button are the components; the
  // inline tint on the eyebrow and the border on the button were never visible under their classes.
  el.style.display = 'block';
  el.innerHTML =
    '<div class="card">' +
      '<div class="eyebrow">' + _escFew(eyebrow) + '</div>' +
      (line
        ? '<div class="passage lg">' + body + '</div>' + (ref ? '<div class="passage-ref">' + _escFew(ref) + '</div>' : '')
        : '<div class="card-say">' + body + '</div>') +
      '<button class="btn" onclick="soulBeStill()">Be still for a minute</button>' +
    '</div>';
}
function soulBeStill(){
  // NO reason. openBreath(id, {reason}) turns on the before/after distress scale — "How strong is it
  // right now? 0 is gone, 10 is overwhelming" — which belongs to the urge path, where a number before
  // and after is what proves the breathing did something. Asking it of a person who tapped "be still"
  // from the still centre reframes a contemplative minute as a craving to be survived, and answers a
  // question they did not have. Passing a reason here was a copy-paste of the crisis call site.
  if(typeof openBreath === 'function') openBreath('settle');
  else if(typeof openBreathMenu === 'function') openBreathMenu();
}

async function readTodaysGospel(){
  const box = document.getElementById('liturgy-gospel-text');
  const ref = window.__todayGospelRef;
  if(!box || !ref) return;
  box.innerHTML = '<div class="ios-footnote">Loading the Gospel…</div>';
  // A LECTIONARY READING IS OFTEN MORE THAN ONE RANGE. The old pattern captured the FIRST range and
  // stopped, so "Matthew 1:1-16, 18-23" rendered verses 1-16 and silently dropped 18-23 — the half
  // that carries the annunciation — with no note that anything was missing. Two such readings fell in
  // a single 60-day window of the live API (2026-09-08 and 2026-10-02), so this is the ordinary shape,
  // not an edge case. Parse every range; a reference that spans chapters still falls through to the
  // USCCB link rather than being half-rendered.
  // AND LECTIONARY REFERENCES ARE NOT ALWAYS PLAIN NUMBERS. Anchoring the verse part to the end of the
  // string meant two ordinary shapes stopped rendering any text at all: a verse-part suffix ("Matthew
  // 5:1-12a" — All Saints) and a long/short alternative ("Matthew 4:12-23 or 4:12-17"). Measured over
  // the live API, 5 of 122 consecutive days regressed from the full reading to "See the full Gospel at
  // the USCCB link below" — roughly fifteen days a year, including All Saints and the Presentation.
  // Where both a long and a short form are offered the long one is the reading; a verse-part letter
  // narrows a verse this reader shows whole, so dropping the letter loses nothing a person would see.
  const _refMain = String(ref).split(/\s+or\s+/i)[0].replace(/(\d)[a-z]\b/g, '$1').trim();
  const m = _refMain.match(/^([\d]?\s?[A-Za-z ]+?)\s+(\d+):([\d,\s\u2013\u2014-]+)$/);
  if(!m){ box.innerHTML = '<div class="ios-footnote">See the full Gospel at the USCCB link above.</div>'; return; }
  const bookName = m[1].trim();
  const chapter = m[2];
  const ranges = m[3].split(',').map(function(part){
    const t = part.trim();
    const span = t.match(/^(\d+)\s*[-\u2013\u2014]\s*(\d+)$/);
    if(span) return { a:+span[1], b:+span[2] };
    const one = t.match(/^(\d+)$/);
    return one ? { a:+one[1], b:+one[1] } : null;
  }).filter(Boolean);
  if(!ranges.length){ box.innerHTML = '<div class="ios-footnote">See the full Gospel at the USCCB link above.</div>'; return; }
  const inRanges = n => ranges.some(function(r){ return n >= r.a && n <= r.b; });
  const usfm = (typeof bibleBookToUSFM==='function') ? bibleBookToUSFM(bookName) : bookName.toUpperCase().slice(0,3);
  let verses = null;
  try{
    const r = await _fetchT('https://bible.helloao.org/api/BSB/'+usfm+'/'+chapter+'.json', 8000);
    if(r.ok){ const d = await r.json(); const all = (d.chapter && d.chapter.content) || []; 
      verses = all.filter(it => it.type==='verse' && inRanges(it.number))
                  .map(v => ({ num:v.number, text: (Array.isArray(v.content)?v.content.map(c=>typeof c==='string'?c:(c.text||'')).join(' '):v.content||'') })); }
  }catch(_){ }
  if(!verses || !verses.length){
    box.innerHTML = '<div class="ios-footnote">Couldn\u2019t load the passage inline right now \u2014 tap the USCCB link above for the full reading.</div>';
    return;
  }
  // The passage as its own card under the list it was opened from: the reference as the section
  // header (it was 11px caps in the tint), verses in the reading face with their numbers in the
  // secondary grey (12px in the tint), and the translation's name as the footnote (11px tertiary).
  let html = '<div class="ios-header">'+_escFew(ref)+'</div><div class="card">';
  // The lectionary SKIPS the verses between two ranges; running them together would present the
  // reading as continuous when it is not. Mark the join so the omission is visible.
  let _prevNum = null;
  verses.forEach(v => {
    if(_prevNum != null && v.num > _prevNum + 1)
      html += '<p class="gospel-gap" aria-label="verses omitted">⋯</p>';
    _prevNum = v.num;
    if(v.text) html += '<p class="passage gospel-v"><span class="verse-n">'+_escFew(v.num)+'</span>'+_escFew(v.text)+'</p>'; });
  html += '</div><div class="ios-footnote">Berean Standard Bible (public domain)</div>';
  box.innerHTML = html;
  haptic('tap');
}

// ── THE ROSARY ─────────────────────────────────────────────────────────────────────────────────
// The most iconic Catholic devotion, and it was missing entirely. Entirely traditional fixed prayers
// (no AI, nothing to be wrong about) — a guided, bead-by-bead walk through today's mysteries, so a
// person can pray it well without holding the structure in their head. Progress is saved, so an
// interrupted rosary resumes where it left off.
const ROSARY_PRAYERS = {
  sign: 'In the name of the Father, and of the Son, and of the Holy Spirit. Amen.',
  creed: 'I believe in God, the Father almighty, Creator of heaven and earth, and in Jesus Christ, His only Son, our Lord, who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died and was buried; He descended into hell; on the third day He rose again from the dead; He ascended into heaven, and is seated at the right hand of God the Father almighty; from there He will come to judge the living and the dead. I believe in the Holy Spirit, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.',
  our: 'Our Father, who art in heaven, hallowed be Thy name; Thy kingdom come, Thy will be done, on earth as it is in heaven. Give us this day our daily bread, and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.',
  hail: 'Hail Mary, full of grace, the Lord is with thee; blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.',
  glory: 'Glory be to the Father, and to the Son, and to the Holy Spirit; as it was in the beginning, is now, and ever shall be, world without end. Amen.',
  fatima: 'O my Jesus, forgive us our sins, save us from the fires of hell, lead all souls to heaven, especially those in most need of Thy mercy. Amen.',
  salve: 'Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious Advocate, thine eyes of mercy toward us; and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary. Pray for us, O holy Mother of God, that we may be made worthy of the promises of Christ. Amen.'
};
const ROSARY_MYSTERIES = {
  Joyful: [
    {title:'The Annunciation', ref:'Luke 1:26–38', fruit:'Humility'},
    {title:'The Visitation', ref:'Luke 1:39–56', fruit:'Love of Neighbour'},
    {title:'The Nativity', ref:'Luke 2:1–20', fruit:'Poverty of Spirit'},
    {title:'The Presentation', ref:'Luke 2:22–38', fruit:'Obedience'},
    {title:'The Finding in the Temple', ref:'Luke 2:41–52', fruit:'Joy in Finding Jesus'}
  ],
  Sorrowful: [
    {title:'The Agony in the Garden', ref:'Luke 22:39–46', fruit:'Sorrow for Sin'},
    {title:'The Scourging at the Pillar', ref:'Matthew 27:26', fruit:'Purity'},
    {title:'The Crowning with Thorns', ref:'Matthew 27:27–31', fruit:'Courage'},
    {title:'The Carrying of the Cross', ref:'Luke 23:26–32', fruit:'Patience'},
    {title:'The Crucifixion', ref:'Luke 23:33–46', fruit:'Perseverance'}
  ],
  Glorious: [
    {title:'The Resurrection', ref:'Matthew 28:1–10', fruit:'Faith'},
    {title:'The Ascension', ref:'Acts 1:6–11', fruit:'Hope'},
    {title:'The Descent of the Holy Spirit', ref:'Acts 2:1–13', fruit:'Love of God'},
    {title:'The Assumption of Mary', ref:'Revelation 12:1', fruit:'A Happy Death'},
    {title:'The Coronation of Mary', ref:'Judith 15:9–10', fruit:'Trust in Mary’s Intercession'}
  ],
  Luminous: [
    {title:'The Baptism of Jesus', ref:'Matthew 3:13–17', fruit:'Openness to the Spirit'},
    {title:'The Wedding at Cana', ref:'John 2:1–11', fruit:'To Jesus through Mary'},
    {title:'The Proclamation of the Kingdom', ref:'Mark 1:14–15', fruit:'Repentance & Trust'},
    {title:'The Transfiguration', ref:'Matthew 17:1–8', fruit:'Desire for Holiness'},
    {title:'The Institution of the Eucharist', ref:'Matthew 26:26–28', fruit:'Adoration'}
  ]
};
function todaysRosaryMysteries(){
  // Traditional weekly assignment (with the Luminous mysteries, St John Paul II, 2002).
  const map = ['Glorious','Joyful','Sorrowful','Glorious','Luminous','Sorrowful','Joyful']; // Sun..Sat
  const name = map[new Date().getDay()];
  return { name, mysteries: ROSARY_MYSTERIES[name] };
}
const _ROSARY_ORD = ['First','Second','Third','Fourth','Fifth'];
function _buildRosarySequence(){
  const set = todaysRosaryMysteries(); const P = ROSARY_PRAYERS; const steps = [];
  steps.push({sec:'Opening', name:'The Sign of the Cross', text:P.sign});
  steps.push({sec:'Opening', name:'The Apostles’ Creed', text:P.creed});
  steps.push({sec:'Opening', name:'Our Father', text:P.our});
  for(let i=0;i<3;i++) steps.push({sec:'Opening', name:'Hail Mary', text:P.hail, sub:'for faith, hope, and love · '+(i+1)+' of 3'});
  steps.push({sec:'Opening', name:'Glory Be', text:P.glory});
  set.mysteries.forEach((mys, di)=>{
    steps.push({sec:set.name+' Mysteries', name:_ROSARY_ORD[di]+' Mystery', announce:mys});
    steps.push({sec:'Decade '+(di+1), name:'Our Father', text:P.our});
    for(let b=0;b<10;b++) steps.push({sec:'Decade '+(di+1), name:'Hail Mary', text:P.hail, sub:(b+1)+' of 10', bead:di*10+b+1});
    steps.push({sec:'Decade '+(di+1), name:'Glory Be', text:P.glory});
    steps.push({sec:'Decade '+(di+1), name:'Fatima Prayer', text:P.fatima});
  });
  steps.push({sec:'Closing', name:'Hail, Holy Queen', text:P.salve});
  steps.push({sec:'Closing', name:'The Sign of the Cross', text:P.sign, last:true});
  return {set, steps};
}
let _rosary = null;
function openRosary(){
  const built = _buildRosarySequence();
  _rosary = { set:built.set, steps:built.steps, i:0 };
  _rosaryDone = false;
  // Resume if there's saved progress from today.
  try{
    const sp = ls('totry_rosary_progress');
    if(sp && dayKeyNorm(sp.date) === dayKeyOf() && sp.i>0 && sp.i<built.steps.length){ _rosary.i = sp.i; }
  }catch(_){}
  let ov = document.getElementById('rosary-overlay');
  if(!ov){ ov = document.createElement('div'); ov.id='rosary-overlay'; document.body.appendChild(ov); }
  // Named before it renders: the dialog observer (26-share.js) would otherwise take the step's
  // section caption as the name, and every step changes it.
  ov.setAttribute('aria-label','The Rosary');
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:radial-gradient(120% 90% at 50% 0%, #16121f 0%, #09090c 70%);display:flex;flex-direction:column;overflow:hidden';
  _renderRosaryStep();
  if(typeof haptic==='function') haptic('light');
}
function closeRosary(){
  // Don't re-arm a finished rosary. _finishRosary() clears the resume pointer, but the completion
  // screen's only button is this function, which then wrote the pointer straight back at the LAST step
  // index — and the resume guard (sp.i < steps.length) happily accepts it. So praying a second rosary
  // the same day dropped the person on the closing Sign of the Cross with the whole rosary skipped.
  try{
    if(_rosaryDone){ localStorage.removeItem('totry_rosary_progress'); }
    else { ls('totry_rosary_progress', { date:dayKeyOf(), i:_rosary?_rosary.i:0 }); }
  }catch(_){}
  _rosaryDone = false;
  const ov=document.getElementById('rosary-overlay'); if(ov) ov.remove();
}
function _rosaryGo(delta){
  if(!_rosary) return;
  const ni=_rosary.i+delta;
  if(ni<0) return;
  if(ni>=_rosary.steps.length){ _finishRosary(); return; }
  _rosary.i=ni; _renderRosaryStep();
  if(typeof haptic==='function') haptic(_rosary.steps[ni].bead?'tick':'tap');
}
function _renderRosaryStep(){
  const ov=document.getElementById('rosary-overlay'); if(!ov||!_rosary) return;
  const s=_rosary.steps[_rosary.i]; const total=_rosary.steps.length; const pct=Math.round(((_rosary.i+1)/total)*100);
  const esc=function(t){ return String(t||'').replace(/</g,'&lt;'); };
  // innerHTML below destroys the button that held focus, which drops it to <body> — outside the
  // dialog, so a screen reader loses its place on every bead. Noted here, restored after.
  let had=false; try{ had = ov.contains(document.activeElement); }catch(_){ }
  let bodyHtml;
  if(s.announce){
    const m=s.announce;
    bodyHtml=
      '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--go);letter-spacing:0.01em;text-transform:uppercase;margin-bottom:14px">'+esc(s.name)+'</div>'+
      '<div style="font-family:var(--font-serif);font-size:var(--t-2xl);font-style:italic;color:var(--tx);line-height:1.2;margin-bottom:12px">'+esc(m.title)+'</div>'+
      '<div style="font-family:var(--font-text);font-size:var(--t-sm);color:var(--tx3);margin-bottom:18px">'+esc(m.ref)+'</div>'+
      '<div style="font-size:var(--t-base);color:var(--go);line-height:1.6">Fruit of the mystery: <span style="color:var(--tx2)">'+esc(m.fruit)+'</span></div>'+
      '<div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.7;margin-top:16px;font-style:italic">Picture the scene. Sit with it a moment before you pray.</div>';
  } else {
    bodyHtml=
      '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--go);letter-spacing:0.01em;text-transform:uppercase;margin-bottom:4px">'+esc(s.name)+'</div>'+
      (s.sub?'<div style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3);margin-bottom:18px">'+esc(s.sub)+'</div>':'<div style="height:14px"></div>')+
      '<div style="font-family:var(--font-serif);font-size:'+(s.text&&s.text.length>240?'calc(19px * var(--ts))':'calc(23px * var(--ts))')+';color:var(--tx);line-height:1.5;font-style:italic">'+esc(s.text)+'</div>';
  }
  ov.innerHTML=
    '<div style="padding:calc(var(--st) + 16px) 20px 10px;display:flex;align-items:center;justify-content:space-between;gap:12px">'+
      '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx2);letter-spacing:0.01em;text-transform:uppercase;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(s.sec)+'</div>'+
      '<button onclick="closeRosary()" aria-label="Close" style="background:none;border:none;color:var(--tx3);font-size:var(--t-xl);cursor:pointer;line-height:1;flex:none;min-width:44px;min-height:44px;margin:-11px">×</button>'+
    '</div>'+
    '<div style="height:3px;background:rgba(255,255,255,0.06);margin:0 20px;border-radius:2px"><div style="height:100%;width:'+pct+'%;background:var(--go);border-radius:2px;transition:width .25s"></div></div>'+
    '<div class="rosary-body" tabindex="-1" onclick="_rosaryGo(1)" style="flex:1;display:flex;flex-direction:column;justify-content:center;text-align:center;padding:24px 26px;overflow-y:auto;cursor:pointer">'+
      '<div style="max-width:34ch;margin:0 auto">'+bodyHtml+'</div>'+
    '</div>'+
    '<div style="padding:14px 20px calc(var(--sb) + 20px);display:flex;align-items:center;gap:12px">'+
      (_rosary.i>0?'<button onclick="_rosaryGo(-1)" style="flex:none;width:52px;height:52px;border-radius:50%;background:none;color:var(--tx2);font-size:var(--t-xl);cursor:pointer;background:var(--fill2)">‹</button>':'')+
      '<button onclick="_rosaryGo(1)" class="btn primary" style="flex:1;margin:0;padding:16px;font-size:var(--t-base)">'+(s.last?'Finish · Amen':(s.announce?'Begin the decade':'Next'))+'</button>'+
    '</div>';
  // To the new prayer, not to the Next button: it is what a screen reader should read, and a
  // focused button would draw a ring for somebody who only ever taps.
  if(had){ try{ const b=ov.querySelector('.rosary-body'); if(b) b.focus({ preventScroll:true }); }catch(_){ } }
}
let _rosaryDone = false;      // set on completion so closeRosary() cannot re-arm the resume pointer
function _finishRosary(){
  _rosaryDone = true;
  let list=ls('totry_rosaries')||[];
  // The completion screen must ALWAYS render — never let a failed cloud sync or storage write rob a
  // person of the "you prayed it" moment. All side effects are best-effort.
  try{
    list.unshift({ ts:new Date().toISOString(), mysteries:_rosary?_rosary.set.name:null });
    ls('totry_rosaries', list.slice(0,500));
    localStorage.removeItem('totry_rosary_progress');
    if(typeof syncToCloud==='function') syncToCloud();
    if(typeof haptic==='function') haptic('celebrate');
  }catch(_){}
  const ov=document.getElementById('rosary-overlay'); if(!ov) return;
  const n=list.length;
  let had=false; try{ had = ov.contains(document.activeElement); }catch(_){ }
  ov.innerHTML='<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px">'+
    '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--go);letter-spacing:0.01em;text-transform:uppercase;margin-bottom:14px">Rosary complete</div>'+
    '<div style="font-family:var(--font-serif);font-size:var(--t-title1);font-style:italic;color:var(--tx);line-height:1.35;margin-bottom:16px;max-width:22ch">“Pray for us, O holy Mother of God.”</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.6;margin-bottom:26px;max-width:30ch">You prayed the '+(_rosary?_rosary.set.name:'')+' Mysteries. That’s '+n+' '+(n===1?'rosary':'rosaries')+' walked with Our Lady.</div>'+
    '<button onclick="closeRosary()" class="btn primary" style="width:auto;padding:14px 30px">Rest in the peace of it</button>'+
  '</div>';
  // Same as each bead: the Amen button that held focus has just been destroyed.
  if(had){ try{ ov.focus({ preventScroll:true }); }catch(_){ } }
}

// Compact morning surface — one line, taps to the full page. Silent if nothing loaded.
async function renderMorningLiturgy(){
  const box = document.getElementById('morning-liturgy');
  if(!box) return;
  if(faithTradition()!=='christianity'){ box.style.display='none'; box.innerHTML=''; return; }
  let d;
  try{ d = await fetchLiturgy(); }catch(_){ return; }
  if(!d || (!d.readings && !d.celebration)){ box.style.display='none'; return; }
  let line = '';
  if(d.celebration && d.celebration.name) line = 'Today: ' + d.celebration.name;
  else if(d.readings && d.readings.gospel) line = 'Gospel today: ' + d.readings.gospel;
  if(!line){ box.style.display='none'; return; }
  box.innerHTML = '<div onclick="go(\'liturgy\')" style="cursor:pointer;background:var(--bg3);border-radius:var(--rm);padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px">'+
    '<div><div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:3px">In the Church today</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx2)">'+line.replace(/</g,'&lt;')+'</div></div>'+
    '<span style="color:var(--tx3);font-size:var(--t-hd)">\u203a</span></div>';
  box.style.display = 'block';
}

function initWhyTab(){
  const why = (ls('totry_why') || '').trim();
  const disp = document.getElementById('why-display');
  if(disp){
    disp.textContent = why || 'You haven\u2019t written your why yet. Tap below to put it into words \u2014 it\u2019s the anchor everything else holds onto.';
    // Their own words are the hero, in our own face. The invitation to write them is not: it is a
    // sentence in the lede role, or it would read as though the app had written their why for them.
    disp.classList.toggle('is-empty', !why);
  }
  // Identity + season now live here (moved from Settings).
  const idEl = document.getElementById('settings-identity');
  if(idEl) idEl.value = _identityForEdit(ls('totry_identity'));
  if(typeof renderSeasonSettings === 'function') renderSeasonSettings();
  if(typeof renderRelationships === 'function') renderRelationships();
  if(typeof renderValuesCard === 'function') renderValuesCard();
  renderWhyAffirmations();
  renderWhyPromises();
  renderWhyLetters();
}
function toggleWhyEdit(){
  const ta = document.getElementById('why-edit');
  const disp = document.getElementById('why-display');
  const eb = document.getElementById('why-edit-btn');
  const sb = document.getElementById('why-save-btn');
  if(!ta) return;
  ta.value = (ls('totry_why') || '');
  ta.style.display = 'block'; if(disp) disp.style.display='none';
  if(eb) eb.style.display='none'; if(sb) sb.style.display='block';
  ta.focus();
}
function saveWhyEdit(){
  const ta = document.getElementById('why-edit');
  // GATED, 30 Sep 2026. An IN-APP twin of onboarding's "why it matters", which was gated on 5 Sep — and it writes the SAME store, totry_why.
  const _cc = (typeof journalCrisisOf==='function') ? (journalCrisisOf(ta ? ta.value : '')) : null;
  if(_cc){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_cc, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  if(ta){ const v = ta.value.trim(); ls('totry_why', v); }
  const disp = document.getElementById('why-display'); const eb = document.getElementById('why-edit-btn'); const sb = document.getElementById('why-save-btn');
  if(ta) ta.style.display='none'; if(disp) disp.style.display='block';
  if(eb) eb.style.display='block'; if(sb) sb.style.display='none';
  initWhyTab();
  haptic('success'); showToast('Saved', 'Your why is set.');
}
function renderWhyAffirmations(){
  const box = document.getElementById('affirmations-list'); if(!box) return;
  const list = ls('totry_affirmations') || [];
  // Rows in the card, their own words at body size and upright — they were ITALIC 17px in a grey box
  // each, with a bare 17px × beside them and no name a screen reader could read. The empty line was a
  // 15px italic in the tertiary grey.
  if(!list.length){ box.className = ''; box.innerHTML = '<p class="card-note">No affirmations yet.</p>'; return; }
  box.className = 'ios-list in-card';
  box.innerHTML = list.map((a,i) =>
    '<div class="ios-row has-del"><span class="ios-row-body"><span class="ios-row-title wrap" style="display:block">“'+_escFew(a)+'”</span></span>'+
    '<button class="ios-row-x" aria-label="Remove this affirmation" onclick="removeWhyAffirmation('+i+')">×</button></div>'
  ).join('');
}
function addWhyAffirmation(){
  const inp = document.getElementById('new-affirmation'); if(!inp) return;
  const v = inp.value.trim();
  // GATED, 12 Oct 2026. An affirmation is a sentence a person writes ABOUT THEMSELVES and then
  // reads back on the Soul tab — the same shape as the identity sentence, stored in
  // `totry_affirmations` and rendered every time they open it.
  const _c = (typeof journalCrisisOf==='function') ? journalCrisisOf(v) : null;
  if(_c){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_c, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  if(!v) return;
  const list = ls('totry_affirmations') || []; list.unshift(v); ls('totry_affirmations', list);
  inp.value = ''; renderWhyAffirmations(); haptic('success');
}
function removeWhyAffirmation(i){
  // These are sentences the person wrote about their own why. One tap deleted one with no
  // confirmation and no way back \u2014 and nobody can retype a sentence they cannot remember.
  const list = ls('totry_affirmations') || [];
  const gone = list[i];
  list.splice(i,1); ls('totry_affirmations', list); renderWhyAffirmations();
  if(gone != null && typeof showUndo === 'function'){
    showUndo('Removed', function(){
      const l2 = ls('totry_affirmations') || [];
      l2.splice(Math.min(i, l2.length), 0, gone);
      ls('totry_affirmations', l2);
      if(typeof tombstoneRevoke==='function') tombstoneRevoke('totry_affirmations', (typeof syncIdOf==='function') ? syncIdOf(gone) : gone);
      renderWhyAffirmations();
    });
  }
}
// Promises + letters reuse the existing storage + renderers, just targeting the Why page containers.
function addPromiseFromWhy(){
  const inp = document.getElementById('why-new-promise'); if(!inp) return;
  const text = inp.value.trim(); if(!text) return;
  // GATED, 9 Oct 2026. THE ONLY DIFFERENCE BETWEEN THIS DOOR AND THE GATED ONE IS THE TAG.
  // #why-new-promise and #why-letter-text sit in the SAME static card, 39 lines apart in
  // shell-head.html. saveLetterFromWhy was gated on 30 Sep; this one was not, because the census
  // that found it grepped index.html for `<textarea id="...">` and this field is an `<input>`.
  // A promise is stored with a due date and replayed when it comes round.
  const _pc = (typeof journalCrisisOf==='function') ? journalCrisisOf(text) : null;
  if(_pc){ inp.value=''; setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_pc, null, { saved: false }); }catch(_){ } }, 250); return; }
  const days = parseInt(document.getElementById('why-promise-when').value||7);
  const promises = ls('totry_promises')||[];
  const due = new Date(); due.setDate(due.getDate()+days);
  promises.unshift({ id:Date.now(), text, created:new Date().toISOString(), due:due.toISOString(), status:'open' });
  ls('totry_promises', promises);
  inp.value=''; renderWhyPromises(); if(typeof renderPromises==='function') renderPromises();
  haptic('success'); showToast('Promise logged', 'Now honour it.');
}
// The day a letter was written, for the three places that show it. Letters already sealed have no
// writtenDay — derived from the timestamp they DO have rather than left as "undefined", because the
// people most affected are the ones who wrote one months ago and are about to receive it.
function letterDay(l){
  try{
    if(l && l.writtenDay != null) return l.writtenDay;
    if(l && l.written && typeof getDayCountForDate === 'function') return getDayCountForDate(new Date(l.written));
  }catch(_){}
  return null;
}
function saveLetterFromWhy(){
  const text = document.getElementById('why-letter-text')?.value.trim();
  const days = parseInt(document.getElementById('why-letter-when')?.value||30);
  if(!text){ showToast('Empty','Write something to your future self first.'); return; }
  // GATED, 30 Sep 2026, and this was the worst of the four. The letter is SEALED and delivered back
  // up to 730 days later by deliverLetter() (24-review.js) with haptic('celebrate') — so nobody is
  // on screen when a disclosure typed here comes back, and the app celebrates its arrival.
  const _cc = (typeof journalCrisisOf==='function') ? journalCrisisOf(text) : null;
  if(_cc){
    setTimeout(function(){ try{ if(typeof journalMeetCrisis==='function') journalMeetCrisis(_cc, null, { saved: false }); }catch(_){ } }, 250);
    return;
  }
  const deliverAt = new Date(); deliverAt.setDate(deliverAt.getDate()+days);
  const letters = ls('totry_letters')||[];
  // writtenDay, because THREE places print it — the sealed list, the read list, and the moment it
  // arrives — and nothing has ever set it. This is the only function that creates a letter, so every
  // letter anyone has ever written says "Letter from Day undefined", including on the day it is
  // delivered, which is the whole emotional payload of the feature.
  letters.push({ id:Date.now(), text, written:new Date().toISOString(), writtenDay:(typeof getDayCount==='function'?getDayCount():null), deliverAt:deliverAt.toISOString(), delivered:false });
  ls('totry_letters', letters);
  const ta = document.getElementById('why-letter-text'); if(ta) ta.value='';
  renderWhyLetters(); if(typeof renderLetters==='function') renderLetters();
  haptic('success'); showToast('Letter sealed', 'It\u2019ll find you in ' + days + ' days.');
}
function renderWhyPromises(){
  const due = document.getElementById('why-promises-due');
  const list = document.getElementById('why-promises-list');
  const promises = ls('totry_promises') || [];
  const now = Date.now();
  if(due){
    // A promise that has come due asks something of the person today, so it leads the card: the
    // promise at body size, and the two honest answers side by side at full height. They were 15px
    // labels in two 30px buttons inside a grey box inside the card.
    const dueNow = promises.filter(p => p.status==='open' && new Date(p.due).getTime() <= now);
    due.innerHTML = dueNow.map(p =>
      '<div class="promise-due">'+
      '<div class="promise-text">'+_escFew(p.text)+'</div>'+
      '<div class="btn-row"><button class="btn success" onclick="resolveWhyPromise('+p.id+',true)">Kept it</button>'+
      '<button class="btn" onclick="resolveWhyPromise('+p.id+',false)">Didn’t</button></div></div>'
    ).join('');
  }
  if(list){
    const open = promises.filter(p => p.status==='open' && new Date(p.due).getTime() > now);
    const done = promises.filter(p => p.status!=='open');
    // Running promises carry the time left as the row's value, in words — it was "5d" at 12px in the
    // tertiary grey. Finished ones are secondary rows: kept is a green check, not kept is struck through
    // with a dash, where both used to be a row at 60% opacity (a fourth grey by another name).
    const rows =
      open.map(p => iosRow({ title:String(p.text||''), value:plural(Math.ceil((new Date(p.due).getTime()-now)/86400000), 'day'), cls:'top' })
        .replace('class="ios-row-title"', 'class="ios-row-title wrap"')).join('')+
      done.slice(0,10).map(p => iosRow({ title:String(p.text||''), cls:'top is-done'+(p.status==='kept'?'':' is-broken'),
          trailing: p.status==='kept' ? '<span class="ios-row-mark" role="img" aria-label="Kept">'+svgIcon('check',18)+'</span>' : '<span class="ios-row-value" role="img" aria-label="Not kept">—</span>' })
        .replace('class="ios-row-title"', 'class="ios-row-title wrap"')).join('');
    list.className = rows ? 'ios-list in-card' : '';
    list.innerHTML = rows;
  }
}
function resolveWhyPromise(id, kept){
  const promises = ls('totry_promises')||[];
  const p = promises.find(x=>x.id===id); if(p){ p.status = kept?'kept':'broken'; ls('totry_promises', promises); }
  renderWhyPromises(); if(typeof renderPromises==='function') renderPromises();
  haptic(kept?'success':'tap');
}
function renderWhyLetters(){
  const dueBox = document.getElementById('why-letters-due');
  const listBox = document.getElementById('why-letters-list');
  const letters = ls('totry_letters') || [];
  const now = Date.now();
  if(dueBox){
    // The moment the feature exists for. It sat under the form in a tinted box, announced by an 11px
    // caps sentence in the tint that wrapped, with the letter in 17px italic. It leads the card now:
    // the announcement as a headline, the letter in our own face — past you, speaking.
    const ready = letters.filter(l => !l.delivered && new Date(l.deliverAt).getTime() <= now);
    dueBox.innerHTML = ready.map(l =>
      '<div class="letter-arrived">'+
      '<div class="card-hd">A letter from your past self has arrived</div>'+
      '<div class="card-say">'+_escFew(l.text)+'</div>'+
      '<button class="btn" onclick="markWhyLetterRead('+l.id+')">I’ve read it</button></div>'
    ).join('');
  }
  if(listBox){
    const pending = letters.filter(l => !l.delivered && new Date(l.deliverAt).getTime() > now);
    listBox.innerHTML = pending.length ? '<p class="card-note">'+pending.length+' letter'+(pending.length>1?'s':'')+' sealed, waiting for delivery.</p>' : '';
  }
}
function markWhyLetterRead(id){
  const letters = ls('totry_letters')||[];
  const l = letters.find(x=>x.id===id); if(l){ l.delivered = true; ls('totry_letters', letters); }
  renderWhyLetters(); if(typeof renderLetters==='function') renderLetters();
}

function renderLetters(){
  const dueList=document.getElementById('letters-due');
  const list=document.getElementById('letters-list');
  if(!list)return;
  const letters=ls('totry_letters')||[];
  const now=Date.now();
  const dueNow=letters.filter(l=>!l.delivered&&new Date(l.deliverAt).getTime()<=now);
  const pending=letters.filter(l=>!l.delivered&&new Date(l.deliverAt).getTime()>now);
  const delivered=letters.filter(l=>l.delivered);
  
  if(dueList){
    if(dueNow.length){
      dueList.innerHTML='<div style="background:var(--go-bg);border-radius:var(--rs);padding:10px 12px;margin-bottom:8px"><div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:4px">'+dueNow.length+' letter'+(dueNow.length>1?'s':'')+' ready to open</div>'+dueNow.map(l=>'<button class="btn primary" style="margin-top:6px" onclick="deliverLetter('+l.id+')">Open letter from '+new Date(l.written).toLocaleDateString('en-AU',{day:'numeric',month:'short'})+'</button>').join('')+'</div>';
    }else{
      dueList.innerHTML='';
    }
  }
  
  let html='';
  if(pending.length){
    html+='<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px;margin-top:8px">Sealed letters</div>';
    pending.forEach(l=>{
      const deliverDate=new Date(l.deliverAt).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});
      html+='<div style="background:var(--bg3);border-radius:var(--rs);padding:10px 12px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">'+
        '<div><div style="font-size:var(--t-sm);color:var(--tx)">'+(letterDay(l)!=null?('Letter from Day '+letterDay(l)):'A letter you sealed')+'</div><div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);margin-top:2px">Opens '+deliverDate+'</div></div>'+
        '<button class="btn" style="width:auto;padding:4px 8px;font-size:var(--t-mini);background:none;border:none;color:var(--tx3)" onclick="deleteLetter('+l.id+')" aria-label="Delete this letter">&#215;</button>'+
      '</div>';
    });
  }
  if(delivered.length){
    html+='<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px;margin-top:10px">Opened</div>';
    delivered.slice(0,5).forEach(l=>{
      html+='<div style="background:var(--bg3);border-radius:var(--rs);padding:10px 12px;margin-bottom:6px;cursor:pointer" onclick="deliverLetter('+l.id+')">'+
        '<div style="font-size:var(--t-sm);color:var(--tx)">'+(letterDay(l)!=null?('Letter from Day '+letterDay(l)):'A letter you sealed')+' · read</div>'+
        '<div style="font-size:var(--t-cap);color:var(--tx3);margin-top:2px;font-style:italic">'+_escFew(String(l&&l.text||'').slice(0,100))+'...</div>'+
      '</div>';
    });
  }
  list.innerHTML=html;
}


// Check for letters ready to be delivered (call on home open)
function checkLettersDue(){
  const letters=ls('totry_letters')||[];
  const now=Date.now();
  const dueNow=letters.filter(l=>!l.delivered&&new Date(l.deliverAt).getTime()<=now);
  if(dueNow.length){
    // Show a notification toast
    const today=dayKeyOf();
    const lastNotice=ls('totry_letter_notice');
    if(lastNotice!==today){
      ls('totry_letter_notice',today);
      setTimeout(()=>{
        showToast('Letter from past you ready','You have '+dueNow.length+' letter'+(dueNow.length>1?'s':'')+' to open. Find it in Settings.');
      },1500);
    }
  }
}


// ═══════════════════════════════════════════════════
// PASS 4: CONTEXTUAL SCRIPTURE MOMENTS
// ═══════════════════════════════════════════════════

// The message a model is asked for the morning sentence with: one wording, provider or phone.
function _morningPrompt(context){
  return 'Write ONE personal sentence (15-25 words) for this person\'s morning. Direct. Warm. Like a close friend who knows them. Reference their state. No fluff. NO opening like "Today" or "Remember". Start with a verb or noun. Their state: '+context;
}
// IS THE PHONE'S SENTENCE FIT TO GREET SOMEBODY WITH? Pure. One sentence, a sensible length, no verse
// reference, and no number the app did not give it: a small model's invented day count is worse than silence.
function _morningSentenceOk(text, context){
  const t = String(text || '').trim();
  const words = t.split(/\s+/).filter(Boolean).length;
  if(words < 6 || words > 35 || /[\n\r]/.test(t)) return false;
  if(/[.!?]["'\u201d\u2019)\]]*\s+["'\u201c\u2018(]*[A-Z]/.test(t)) return false;
  return _phoneWordsOk(t, context, 0);
}
// Words the phone wrote unasked: no verse reference, and every number from `least` up is one the app gave it. Pure.
function _phoneWordsOk(text, context, least){
  if(/\d\s*:\s*\d/.test(String(text || ''))) return false;
  const nums = function(s){ return (String(s || '').match(/\d[\d,]*(?:\.\d+)?/g) || []).map(function(x){ return Number(x.replace(/,/g, '')); }); };
  const known = nums(context);
  return nums(text).every(function(n){ return n < least || known.indexOf(n) > -1; });
}
// `ph` is 'np' or 'p' when the phone wrote it (with or without a provider possible), as a coach turn stores it.
function _paintMorningSentence(card, textEl, sentence, ph){
  card.style.display='block';
  textEl.classList.remove('pulsing');
  textEl.textContent=sentence;
  card.querySelectorAll('.od-note').forEach(function(n){ n.remove(); });
  const note=onDeviceNoteInto(card, { byPhone: !!ph, noProvider: ph==='np' });
  if(note){ note.classList.add('od-note'); card.insertBefore(note, textEl.nextSibling); }
}

// `tapped` is the person asking for another one. Unprompted, it writes at most once a day and says nothing
// when it cannot.
async function showAIMorningSentence(tapped){
  const card=document.getElementById('ai-morning-card');
  const textEl=document.getElementById('ai-morning-text');
  if(!card||!textEl)return;
  
  // Check if we have today's sentence cached
  const today=dayKeyOf();
  const cached=ls('totry_ai_morning_'+today);
  
  if(cached && tapped!==true){
    _paintMorningSentence(card, textEl, cached, ls('totry_ai_morning_ph_'+today));
    return;
  }
  // Two quick visits to Home must not both ask, so this is set before the first wait.
  if(window.__aiMorningBusy) return;
  window.__aiMorningBusy=true;
  const t0=Date.now();
  // What stays when no new sentence comes: the one they already had, or nothing.
  const keep=function(){ textEl.classList.remove('pulsing'); if(!cached) card.style.display='none'; };
  try{
    if(tapped!==true) await onDeviceKnown();
    // ABOVE THE LATCH, NOT ONLY INSIDE api(): a refusal written down as "tried" would keep the card hidden for
    // the rest of the day after the coach was switched back on. Unprompted it says nothing; a tap gets a reason.
    if(!aiTextReady('morning')){ keep(); if(tapped===true) aiOffNotice('Another sentence'); return; }
    // Once a day, even when it fails, so going back to Home does not ask again.
    if(tapped!==true && (window.__aiMorningAttempted===today || ls('totry_ai_morning_tried_'+today))){ keep(); return; }
  
    // Gather context. The identity and the why go through their prompt accessors (v675), never the raw
    // stores: this is an UNPROMPTED send on launch, and both are judged whole and per line there.
    const identity=(typeof identityForPrompt==='function') ? identityForPrompt() : '';
    const season=ls('totry_season')||'Building';
    // Only the mood rows carry physical/emotional/spiritual — the morning sleep tap writes
    // {kind:'sleep', scores:{…}} into the same store, and taking [0] blindly made that the
    // person's "most recent state".
    const checkins=(ls('totry_checkins')||[]).filter(c => c && c.physical!=null);
    const recent=checkins[0];
    const dayCount=getDayCount();
    loadV();
    const wins=vices.reduce((s,v)=>s+(v.w||0),0);
    const total=vices.reduce((s,v)=>s+(v.total||0),0);
    const journal=safeJournal()[0];                       // never a flagged entry — see safeJournal()
    
    const why=(typeof whyForPrompt==='function') ? whyForPrompt() : '';
    let context='Day '+dayCount+'. Season: '+season+'.';
    if(identity)context+=' Becoming: '+identity+'.';
    if(why)context+=' Their why: "'+why+'".';
    // Per-vice clean streaks
    if(vices.length){
      const streaks=vices.map(v=>v.kind==='letgo'?(v.n+' — day '+viceCleanDays(v)+' of letting go'):(v.n+' '+viceCleanDays(v)+'d clean')).join(', ');
      context+=' Streaks: '+streaks+'.';
    }
    if(wins>0||total>0)context+=' Vice wins: '+wins+', losses: '+(total-wins)+'.';
    if(recent)context+=' Yesterday felt: P'+recent.physical+'/E'+recent.emotional+'/S'+recent.spiritual+'.';
    if(journal&&journal.text)context+=' Last journal: "'+String(journal.text).slice(0,150)+'..."';

    // Nothing known, nothing said: a sentence about nobody is worse than none, and tomorrow may be different.
    if(!identity && !why && !vices.length && !(journal&&journal.text) && !recent){ keep(); return; }

    // A card that says it is writing belongs to somebody waiting for it, or to the provider path as it was.
    if(cached) textEl.classList.add('pulsing');
    else if(tapped===true || !onDeviceAllowed()){
      card.style.display='block';
      textEl.innerHTML='<span class="pulsing">Reading your data, writing your sentence...</span>';
    }
    const prompt=_morningPrompt(context);
    const sys=(typeof brotherSys==='function'?brotherSys():'')+surfaceSysTail('morning');
    const meta={};
    const ask=function(){ return api(sys,[],prompt,700,{ quiet: tapped!==true, onDevice: _onDeviceOpt('morning', null, null, tapped===true), meta: meta }); };
    let response=await (tapped===true ? ask() : onDeviceBackground(ask));
    if(meta.waiting){ keep(); return; }
    // Never dropped for its shape when the journal names a reason and a plan: the net below puts a number under it.
    const stacked=!!_netted(String((journal&&journal.text)||''),'');
    if(response && meta.byPhone && !stacked && !_morningSentenceOk(response, context))
      response = aiConsent()==='on' ? await api(sys,[],prompt,700,{ quiet: tapped!==true, meta: meta }) : '';
    if(response&&response.trim()){
      // THE NET, 9 Oct 2026. This prompt carries the person's why, their identity sentence AND
      // their latest journal entry, and the reply is cached for the day on the Today card — with
      // no net on it. The net reads the JOURNAL ONLY, deliberately: `totry_why` and
      // `totry_identity` are long-lived profile stores whose benign reading this project refuses by
      // name ("i don't want to be a burden on my kids when i'm older" is the commonest why in all of
      // health and fitness), and a profile field is not a message somebody just typed.
      let _nr = response.trim();
      try{ if(typeof _netted === 'function' && journal && journal.text)
        _nr = _netted(String(journal.text), _nr, false, meta); }catch(_){ }
      const sentence=_nr.replace(/^["\'\u201c\u201d]+|["\'\u201c\u201d]+$/g,'');
      const ph=meta.byPhone ? (meta.noProvider ? 'np' : 'p') : '';
      _paintMorningSentence(card, textEl, sentence, ph);
      ls('totry_ai_morning_'+today,sentence);
      if(ph) ls('totry_ai_morning_ph_'+today,ph); else localStorage.removeItem('totry_ai_morning_ph_'+today);
      window.__aiMorningAttempted=today;
      localStorage.removeItem('totry_ai_morning_tried_'+today);
      return;
    }
    keep();
    // Stopped because the app was away, or switched off meanwhile: not a try that failed.
    if(onDeviceWasAway(t0) || !aiTextReady('morning')) return;
    window.__aiMorningAttempted=today;
    ls('totry_ai_morning_tried_'+today,'1');
    if(tapped===true && cached) showToast('Kept this one', 'I couldn\u2019t write another just now.');
  }catch(e){
    keep();
    window.__aiMorningAttempted=today;
  }finally{
    window.__aiMorningBusy=false;
  }
}

// A tap asks for another sentence. Today's stays where it is until a new one exists.
function refreshAIMorning(){ return showAIMorningSentence(true); }

// ═══════════════════════════════════════════════════
// PASS 4: SHAREABLE DAY-X ARTIFACTS (social media)
// ═══════════════════════════════════════════════════
function generateShareCard(){
  // The share flow is now a single checkbox customizer — you pick exactly what to include and
  // get ONE card built to your choices (instead of a few near-identical presets).
  haptic('tap');
  openShareCustomizer();
}

// ── SHARE CARD CUSTOMIZER — pick exactly which fields go public ─────
function openShareCustomizer(){
  closeOpenSheets();
  
  // Clean days and urges name a fight, so they start off; a choice already saved is kept as it was.
  const prefs = ls('totry_share_prefs') || {
    showDay: true,
    showIdentity: typeof _publicSafe !== 'function' || _publicSafe(ls('totry_identity')),
    showStreak: false,
    showWins: false,
    showWorkout: true,
    showJournalCount: false,
    showHabits: false,
    showFinance: false,
    showPrayers: false,
    showAffirmation: true,
    showCatchphrase: true,
  };
  
  loadV();
  const dayCount = getDayCount();
  const longestStreak = vices.length ? Math.max(...vices.map(v => viceCleanDays(v))) : 0;
  const totalWins = vices.reduce((s,v)=>s+(v.w||0),0);
  const today = dayKeyOf();
  const todayWorkout = (ls('totry_workouts')||[]).find(w => dayKeyNorm(w.date) === today || dayKeyOf(w.ts||'') === today);
  const journalCount = (ls('totry_journal')||[]).length;
  const habitsToday = (function(){loadH();const ti=tIdx();return habits.filter(h=>h.d[ti]===1).length;})();
  const habitsTotal = habits.length;
  loadF();
  const debtPaid = debts.reduce((s,d)=>s+d.p, 0);
  const openPrayers = (ls('totry_prayers')||[]).filter(p=>p.status==='open').length;
  const answeredPrayers = (ls('totry_prayers')||[]).filter(p=>p.status==='answered').length;
  const identity = ls('totry_identity')||'';
  
  // Build the field list — only show fields with real data
  const fields = [
    {key:'showDay', icon:'calendar', label:'Day '+dayCount, desc:'Days into your journey'},
    {key:'showCatchphrase', icon:'sparkle', label:'"The least we can do everyday, is to try."', desc:'The catchphrase'},
    longestStreak > 0 ? {key:'showStreak', icon:'flame', label:longestStreak+' day clean streak', desc:'Your longest current vice streak'} : null,
    totalWins > 0 ? {key:'showWins', icon:'shield', label:totalWins+' urges fought', desc:'Total wins to date'} : null,
    identity ? {key:'showIdentity', icon:'user', label:'Identity statement', desc:'Who you\'re becoming'} : null,
    todayWorkout ? {key:'showWorkout', icon:'dumbbell', label:'Today\'s workout', desc:(todayWorkout.splitFocus || todayWorkout.type || 'Trained today')} : null,
    habitsTotal > 0 ? {key:'showHabits', icon:'check', label:'Habits: '+habitsToday+'/'+habitsTotal+' today', desc:'How you showed up today'} : null,
    journalCount > 0 ? {key:'showJournalCount', icon:'edit', label:journalCount+' journal entries', desc:'Times you reflected in writing'} : null,
    debtPaid > 0 ? {key:'showFinance', icon:'wallet', label:curSym()+Math.round(debtPaid).toLocaleString()+' debt paid', desc:'Money fight progress'} : null,
    (openPrayers + answeredPrayers) > 0 ? {key:'showPrayers', icon:'flame', label:answeredPrayers+' prayers I marked answered', desc:'Out of '+openPrayers+' active · only YOU log these'} : null,
    {key:'showAffirmation', icon:'message', label:'A motivational close', desc:'A short affirming line'},
  ].filter(Boolean);
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.style.alignItems = 'center';
  
  m.innerHTML = '<div class="modal" style="max-height:92vh"><div class="modal-handle"></div>' +
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:4px">Customize · what goes public</div>' +
    '<h3 style="margin-bottom:6px">Pick what to share</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);line-height:1.6;margin-bottom:14px">Tap to toggle. Only what\'s ticked appears on the share card. Your private data stays private.</p>' +
    '<div id="share-customizer-fields" style="margin-bottom:14px">' +
      fields.map((f, i) => 
        '<label class="share-field-row" data-key="' + f.key + '" style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--bg3);border-radius:var(--rs);margin-bottom:6px;cursor:pointer;' + (prefs[f.key] ? 'border-color:var(--go);background:linear-gradient(135deg,var(--go-bg),transparent)' : '') + '">' +
          '<input type="checkbox" data-field="' + f.key + '" ' + (prefs[f.key] ? 'checked' : '') + ' style="width:18px;height:18px;cursor:pointer">' +
          '<div style="line-height:1;color:var(--go)">' + svgIcon(f.icon,19) + '</div>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-size:var(--t-base);color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + f.label + '</div>' +
            '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);margin-top:2px">' + f.desc + '</div>' +
          '</div>' +
        '</label>'
      ).join('') +
    '</div>' +
    '<button class="btn primary" onclick="createCustomShareCard()" style="margin-bottom:8px">Generate share card</button>' +
    '<button class="btn quiet" onclick="closeModal(this)">Back</button>' +
  '</div>';
  document.body.appendChild(m);
  
  // Wire up live border-color toggle on checkbox change
  setTimeout(() => {
    document.querySelectorAll('.share-field-row input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const row = e.target.closest('.share-field-row');
        if(e.target.checked){
          row.style.borderColor = 'var(--go)';
          row.style.background = 'linear-gradient(135deg,var(--go-bg),transparent)';
        } else {
          row.style.borderColor = 'var(--bd)';
          row.style.background = 'var(--bg3)';
        }
      });
    });
  }, 50);
}

function createCustomShareCard(){
  // Read selections + save as defaults
  const prefs = {};
  document.querySelectorAll('.share-field-row input[type="checkbox"]').forEach(cb => {
    prefs[cb.dataset.field] = cb.checked;
  });
  ls('totry_share_prefs', prefs);
  
  // Close customizer
  closeOpenSheets();
  
  // Build the custom share card — load the app's fonts first so it matches the app's look.
  //
  // THAT COMMENT WAS TRUE OF THE HEADLINE AND FALSE OF EVERYTHING ELSE UNTIL 19 Oct 2026. The small
  // type was drawn in "DM Mono", a face this app stopped shipping — there is no @font-face for it
  // anywhere in the bundle and no FontFace registration, so all 14 ctx.font sites across the two
  // card renderers fell to the system `monospace`. The card is the one artefact a person POSTS, and
  // its whole job is to carry the app's look, so the labels and the numbers on it were the system
  // mono on somebody else's timeline.
  //
  // It was silent, twice over. document.fonts.load() RESOLVES for an unknown family — with an empty
  // list of faces, not a rejection — so the await succeeded and the draw proceeded believing the
  // font was ready. And canvas text is PIXELS, not elements: craft-audit asks the browser for the
  // computed family of every visible text run and reported "DM Mono 38 → 0", which was true of the
  // DOM and could never have been true of a <canvas>.
  //
  // THE AWAIT HAS TO MOVE WITH THE FAMILY. Canvas does not trigger a font load by itself, which is
  // the entire reason this block exists; switching ctx.font to Outfit without switching the load
  // would have drawn a cold card in the system SANS instead — intermittently, because a card drawn
  // after the DOM had already pulled Outfit would look right. Outfit's @font-face is a variable file
  // declared 300–700, so the 500 asked for here is a real weight and not a synthesised one.
  const draw = () => renderCustomShareCard(prefs);
  if(document.fonts && document.fonts.load){
    Promise.all([
      document.fonts.load('300 200px "Cormorant Garamond"'),
      document.fonts.load('italic 400 56px "Cormorant Garamond"'),
      document.fonts.load('500 14px "Outfit"'),
    ]).then(draw).catch(draw);
  } else { draw(); }
}

// THE LINK HALF WAS DONE AND THE IMAGE HALF WAS NOT. v660 put the live URL on every HTML surface
// and on the share sheet's own `url:` — and left both 1080x1080 canvases stopping at the byline.
// The image is the artefact that actually gets posted, screenshotted, saved and sent on, and once
// it is separated from the share sheet there is no route back to the app. ONE pair of constants,
// because two footers that say the same thing in two places is how they drift.
// A canvas cannot read a design token (ctx.fillStyle='var(--go)' is silently ignored), so the
// colours below stay literal and match each canvas's own byline.
const SHARE_URL      = 'https://alfredjohn200101.github.io/ToTry/';
const SHARE_URL_SHOWN = 'alfredjohn200101.github.io/ToTry';

function renderCustomShareCard(prefs){
  // THIS FUNCTION DREW NOTHING AT ALL UNTIL 19 Oct 2026, AND NOTHING SAID SO.
  // It painted with CSS custom properties — ctx.fillStyle = 'var(--go)' and friends, 15 sites. A
  // canvas has no element and no cascade, so it cannot resolve one: fillStyle silently IGNORES an
  // unparseable value and keeps whatever was there, and addColorStop THROWS. So the very first
  // thing this did, the gold glow four lines below, raised
  //   SyntaxError: Failed to execute 'addColorStop' on 'CanvasGradient'
  // and the whole card died there. createCustomShareCard() calls this inside a
  // .then(draw).catch(draw), so the throw became an unhandled rejection: the customizer sheet
  // closed, no image appeared, no error was shown. "Generate share card" did nothing, silently.
  // The signature failure this repo keeps recording — it parses, every id resolves, every handler
  // exists, 4355 assertions were green, and the feature was dead.
  //
  // The literals below are the dark palette's own gold (#D9C18C) at the alphas _shareThemeColors
  // chose for goldSoft and glowGold. Deliberately NOT converted to call _shareThemeColors(theme):
  // every other ink in this function is a hardcoded dark literal (#E8D4A0, #F5EBD2,
  // rgba(255,255,255,...)), so this card has never had a light theme at all. Giving it one is a
  // visible design change, not a bug fix, and it belongs in its own pass — the defect here was that
  // the card produced NO IMAGE. That gap is real and is left named rather than half-done: somebody
  // who picks the light background still gets a dark custom card.
  const dayCount = getDayCount();
  const identity = ls('totry_identity') || '';
  loadV();
  const longestStreak = vices.length ? Math.max(...vices.map(v => viceCleanDays(v))) : 0;
  const totalWins = vices.reduce((s,v)=>s+(v.w||0),0);
  const today = dayKeyOf();
  const todayWorkout = (ls('totry_workouts')||[]).find(w => dayKeyNorm(w.date) === today || dayKeyOf(w.ts||'') === today);
  const journalCount = (ls('totry_journal')||[]).length;
  loadH();
  const ti = tIdx();
  const habitsToday = habits.filter(h => h.d[ti] === 1).length;
  const habitsTotal = habits.length;
  loadF();
  const debtPaid = debts.reduce((s,d)=>s+d.p, 0);
  const answeredPrayers = (ls('totry_prayers')||[]).filter(p=>p.status==='answered').length;
  
  // 1080x1080 magazine-style canvas
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  
  // Background layers — same as createShareCard for visual consistency
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 1080);
  bgGrad.addColorStop(0, '#0E0E11'); bgGrad.addColorStop(0.5, '#16161B'); bgGrad.addColorStop(1, '#0A0A0D');
  ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, 1080, 1080);
  
  const goldGlow = ctx.createRadialGradient(820, 220, 60, 820, 220, 700);
  // Three IDENTICAL stops is a flat wash, not a glow — createShareCard's own g1 fades its
  // glowGold out to rgba(0,0,0,0), and the comment above claims consistency with it.
  goldGlow.addColorStop(0, 'rgba(217,193,140,0.10)'); goldGlow.addColorStop(0.4, 'rgba(217,193,140,0.04)'); goldGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = goldGlow; ctx.fillRect(0, 0, 1080, 1080);
  
  const purpleGlow = ctx.createRadialGradient(220, 880, 60, 220, 880, 600);
  purpleGlow.addColorStop(0, 'rgba(140,107,182,0.12)'); purpleGlow.addColorStop(1, 'rgba(140,107,182,0)');
  ctx.fillStyle = purpleGlow; ctx.fillRect(0, 0, 1080, 1080);
  
  // Film grain
  for(let i = 0; i < 2400; i++){
    ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.02) + ')';
    ctx.fillRect(Math.random() * 1080, Math.random() * 1080, 1, 1);
  }
  
  // Border + corners
  ctx.strokeStyle = 'rgba(217,193,140,0.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, 984, 984);
  if(false){
  ctx.strokeStyle = 'rgba(217,193,140,0.5)'; ctx.lineWidth = 2;
  const cornerSize = 20;
  [[60,60],[1020,60],[60,1020],[1020,1020]].forEach(([x,y]) => {
    ctx.beginPath();
    if(x < 540 && y < 540){ ctx.moveTo(x+cornerSize, y); ctx.lineTo(x, y); ctx.lineTo(x, y+cornerSize); }
    else if(x > 540 && y < 540){ ctx.moveTo(x-cornerSize, y); ctx.lineTo(x, y); ctx.lineTo(x, y+cornerSize); }
    else if(x < 540 && y > 540){ ctx.moveTo(x+cornerSize, y); ctx.lineTo(x, y); ctx.lineTo(x, y-cornerSize); }
    else { ctx.moveTo(x-cornerSize, y); ctx.lineTo(x, y); ctx.lineTo(x, y-cornerSize); }
    ctx.stroke();
  });
  }
  
  // Wordmark
  ctx.textAlign = 'center'; ctx.fillStyle = '#D9C18C';
  ctx.font = '300 56px "Cormorant Garamond", Georgia, serif';
  const toW = ctx.measureText('To').width;
  ctx.font = 'italic 300 56px "Cormorant Garamond", Georgia, serif';
  const tryW = ctx.measureText('Try').width;
  const wordmarkGap = 14;
  const totalW = toW + wordmarkGap + tryW;
  ctx.font = '300 56px "Cormorant Garamond", Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('To', 540 - totalW/2, 130);
  ctx.font = 'italic 300 56px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Try', 540 - totalW/2 + toW + wordmarkGap, 130);
  
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(217,193,140,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(380, 180); ctx.lineTo(440, 180);
  ctx.moveTo(640, 180); ctx.lineTo(700, 180); ctx.stroke();
  
  ctx.fillStyle = '#D9C18C';
  ctx.font = '500 14px "Outfit", sans-serif';
  const dateStr = new Date().toLocaleDateString('en-AU',{weekday:'long', day:'numeric', month:'long', year:'numeric'}).toUpperCase();
  ctx.fillText(dateStr, 540, 185);
  
  // ── BODY — render only selected fields ──
  // We'll layer them top-to-bottom starting at y=260
  let y = 280;
  const drawSection = (callback) => { y = callback(y); };
  
  // Hero day count (always considered if showDay)
  if(prefs.showDay){
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '500 13px "Outfit", sans-serif';
    ctx.fillText('· DAY OF TRYING ·', 540, y);
    y += 30;
    
    ctx.shadowColor = 'rgba(217,193,140,0.5)'; ctx.shadowBlur = 50;
    ctx.fillStyle = '#E8D4A0';
    ctx.font = '200 220px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(dayCount.toString(), 540, y + 160);
    ctx.shadowBlur = 0;
    y += 200;
  }
  
  // Stats row (mid-card data)
  const statChips = [];
  if(prefs.showStreak && longestStreak > 0) statChips.push({big: longestStreak + 'd', label: 'CLEAN'});
  if(prefs.showWins && totalWins > 0) statChips.push({big: totalWins, label: 'WINS'});
  if(prefs.showHabits && habitsTotal > 0) statChips.push({big: habitsToday + '/' + habitsTotal, label: 'HABITS'});
  if(prefs.showJournalCount && journalCount > 0) statChips.push({big: journalCount, label: 'JOURNAL'});
  if(prefs.showFinance && debtPaid > 0) statChips.push({big: curSym() + (debtPaid >= 1000 ? Math.round(debtPaid/1000) + 'k' : Math.round(debtPaid)), label: 'PAID OFF'});
  if(prefs.showPrayers && answeredPrayers > 0) statChips.push({big: answeredPrayers, label: 'ANSWERED'});
  
  if(statChips.length > 0){
    y += 30;
    const chipW = Math.min(180, (920 - (statChips.length - 1) * 20) / statChips.length);
    const startX = 540 - (statChips.length * chipW + (statChips.length - 1) * 20) / 2 + chipW/2;
    statChips.forEach((s, i) => {
      const x = startX + i * (chipW + 20);
      // Pill background
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = 'rgba(217,193,140,0.5)'; ctx.lineWidth = 1;
      const pillY = y - 10;
      ctx.beginPath();
      const r = 14;
      ctx.moveTo(x - chipW/2 + r, pillY);
      ctx.lineTo(x + chipW/2 - r, pillY);
      ctx.arcTo(x + chipW/2, pillY, x + chipW/2, pillY + r, r);
      ctx.lineTo(x + chipW/2, pillY + 80 - r);
      ctx.arcTo(x + chipW/2, pillY + 80, x + chipW/2 - r, pillY + 80, r);
      ctx.lineTo(x - chipW/2 + r, pillY + 80);
      ctx.arcTo(x - chipW/2, pillY + 80, x - chipW/2, pillY + 80 - r, r);
      ctx.lineTo(x - chipW/2, pillY + r);
      ctx.arcTo(x - chipW/2, pillY, x - chipW/2 + r, pillY, r);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Big number
      ctx.fillStyle = '#E8D4A0';
      ctx.font = '400 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(s.big, x, pillY + 36);
      // Label
      ctx.fillStyle = '#D9C18C';
      ctx.font = '500 10px "Outfit", sans-serif';
      ctx.fillText(s.label, x, pillY + 60);
    });
    y += 100;
  }
  
  // Identity / workout / quote area
  if(prefs.showIdentity && identity){
    y += 16;
    ctx.fillStyle = '#D9C18C';
    ctx.font = '500 11px "Outfit", sans-serif';
    const _idp = _identityParts(identity);
    ctx.fillText(_idp.lead ? 'I AM BECOMING' : 'IN MY OWN WORDS', 540, y);
    y += 28;
    ctx.fillStyle = '#F5EBD2';
    ctx.font = 'italic 400 26px "Cormorant Garamond", Georgia, serif';
    const cleaned = _idp.lead.replace(/^I am becoming /i, '...') + _idp.words;
    // wrap to ~50 chars per line
    const words = cleaned.split(' ');
    const lines = [];
    let line = '';
    words.forEach(w => {
      const test = line + w + ' ';
      if(ctx.measureText(test).width > 800 && line){ lines.push(line.trim()); line = w + ' '; }
      else line = test;
    });
    if(line) lines.push(line.trim());
    lines.slice(0, 3).forEach(l => { ctx.fillText(l, 540, y); y += 36; });
    y += 8;
  }
  
  if(prefs.showWorkout && todayWorkout){
    y += 12;
    ctx.fillStyle = '#D9C18C';
    ctx.font = '500 11px "Outfit", sans-serif';
    ctx.fillText('TRAINED TODAY', 540, y);
    y += 24;
    ctx.fillStyle = '#F5EBD2';
    ctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
    const wtxt = todayWorkout.splitFocus || todayWorkout.type || 'A training session';
    ctx.fillText(wtxt.length > 36 ? wtxt.slice(0,36)+'…' : wtxt, 540, y);
    y += 32;
  }
  
  // Affirmation line
  if(prefs.showAffirmation){
    const affirms = (typeof getAffirmations === 'function' ? getAffirmations() : (ls('totry_affirms') || []));
    const affirm = affirms.length ? affirms[Math.floor(Math.random() * affirms.length)] : 'I showed up today.';
    y += 14;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'italic 300 24px "Cormorant Garamond", Georgia, serif';
    const aWords = affirm.split(' ');
    const aLines = [];
    let aLine = '';
    aWords.forEach(w => {
      const test = aLine + w + ' ';
      if(ctx.measureText(test).width > 880 && aLine){ aLines.push(aLine.trim()); aLine = w + ' '; }
      else aLine = test;
    });
    if(aLine) aLines.push(aLine.trim());
    aLines.slice(0, 2).forEach(l => { ctx.fillText(l, 540, y); y += 32; });
  }
  
  // ── BOTTOM CATCHPHRASE (always or per pref) ──
  if(prefs.showCatchphrase){
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    ctx.fillRect(120, 880, 840, 130);
    ctx.strokeStyle = 'rgba(217,193,140,0.10)'; ctx.lineWidth = 0.8;
    ctx.strokeRect(120, 880, 840, 130);
    
    ctx.fillStyle = 'rgba(217,193,140,0.10)';
    ctx.font = '400 80px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'left'; ctx.fillText('"', 145, 935);
    ctx.textAlign = 'right'; ctx.fillText('"', 945, 980);
    ctx.textAlign = 'center';
    
    ctx.fillStyle = '#F5EBD2';
    ctx.font = 'italic 300 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('The least we can do everyday,', 540, 932);
    ctx.fillStyle = '#D9C18C';
    ctx.font = 'italic 400 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('is to try.', 540, 978);
  }
  
  // Signature
  ctx.fillStyle = 'rgba(217,193,140,0.5)';
  ctx.font = '500 10px "Outfit", sans-serif';
  ctx.fillText('TO · TRY · BY · ALFRED · JOHN', 540, 1035);
  ctx.fillText(SHARE_URL_SHOWN, 540, 1058);
  
  // Output
  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const m = document.createElement('div');
    m.className = 'modal-bg open';
    m.style.alignItems = 'center';
    m.innerHTML = '<div class="modal" style="max-width:90vw;padding:16px"><div class="modal-handle"></div>' +
      '<div style="text-align:center;margin-bottom:14px"><img loading="lazy" decoding="async" src="' + url + '" style="max-width:100%;max-height:60vh;border-radius:var(--rs);box-shadow:0 8px 32px rgba(0,0,0,0.5)"></div>' +
      // `window.URL`, NOT `URL` — AN INLINE HANDLER'S SCOPE CHAIN RUNS THROUGH `document`.
      // The HTML spec compiles an event handler content attribute with a scope of element -> form
      // owner -> document -> window, and `document.URL` is a STRING. So inside an onclick the bare
      // identifier `URL` resolves to that string and `.revokeObjectURL` is undefined. Driven in both
      // engines: at global scope `typeof URL` is 'function' with revoke present; inside an inline
      // handler it is 'string' with NO revoke, and WebKit's message is byte-identical to the one six
      // real users reported — "TypeError: URL.revokeObjectURL is not a function. (In
      // 'URL.revokeObjectURL('blob:capacitor://localhost/...')'". Every reported occurrence is at
      // `:1`, which is an inline attribute, and no `const URL` has ever existed in src or in
      // index.html's history — so the source shadow this was assumed to be was never the cause.
      // IT IS NOT JUST A LEAKED BLOB. The throw kills the rest of the handler, so the theme switch
      // below (`...;setShareTheme(...);createShareCard(...)`) closed the sheet and then did NOTHING.
      '<div style="display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn primary" onclick="downloadShareCard(\'' + url + '\')">Download</button>' +
        (navigator.share ? '<button class="btn" onclick="shareCardNative(\'' + url + '\')">Share to apps</button>' : '') +
        '<button class="btn quiet" onclick="closeModal(this);window.URL.revokeObjectURL(\'' + url + '\')">Close</button>' +
      '</div></div>';
    document.body.appendChild(m);
    haptic('celebrate');
  }, 'image/png', 0.95);
}

function createShareCard(style){
  closeOpenSheets();
  // Theme: respect the user's last choice; default dark.
  const theme = (ls('totry_share_theme')) || 'dark';
  // Ensure the app's real fonts are loaded before drawing, so the card matches the app
  // (this is what stops it looking generic / "vibe coded").
  const drawWith = () => _renderShareCanvas(style, theme);
  if(document.fonts && document.fonts.load){
    Promise.all([
      document.fonts.load('300 200px "Cormorant Garamond"'),
      document.fonts.load('italic 400 60px "Cormorant Garamond"'),
      document.fonts.load('500 14px "Outfit"'),
      document.fonts.load('400 24px "Cormorant Garamond"'),
    ]).then(drawWith).catch(drawWith);
  } else { drawWith(); }
}

function _shareThemeColors(theme){
  if(theme === 'light'){
    return {
      bgTop:'#F4EFE6', bgMid:'#EFE8DB', bgBot:'#E8DFCE',
      glowGold:'rgba(176,141,87,0.10)', glowPurple:'rgba(120,90,150,0.05)',
      ink:'#2A2620', ink2:'rgba(42,38,32,0.7)', ink3:'rgba(42,38,32,0.45)',
      gold:'#9A7B43', goldSoft:'rgba(154,123,67,0.5)', line:'rgba(42,38,32,0.18)',
    };
  }
  // EVERY VALUE HERE IS A LITERAL, AND THAT IS THE WHOLE POINT OF THIS FUNCTION.
  // A canvas has no element and no cascade, so it cannot resolve a CSS custom property: fillStyle
  // silently IGNORES an unparseable value and keeps the previous one, and addColorStop THROWS. The
  // light branch below was already all literals, which is what said somebody knew — and this branch
  // leaked two, glowGold:'var(--go-bg)' and goldSoft:'var(--go-bd)'. Measured 19 Oct 2026: the theme
  // defaults to dark when nobody has chosen, and _renderShareCanvas threw a SyntaxError on
  // addColorStop for ALL THREE styles — milestone, scripture and identity — while every light-theme
  // style completed. So on a fresh install every share card in the app silently produced nothing.
  // They were also the WRONG HUE: --go-bg is rgba(64,156,255,0.16) and --go-bd is
  // rgba(64,156,255,0.42) — the iOS blue tint. Keys named glowGold and goldSoft pointed at blue, so
  // even a canvas that could read them would have drawn a blue glow on a gold card. The replacements
  // mirror this branch's OWN gold (#D9C18C) at the alphas the light branch chose, 0.10 and 0.5.
  return {
    bgTop:'#0E0E11', bgMid:'#16161B', bgBot:'#0A0A0D',
    glowGold:'rgba(217,193,140,0.10)', glowPurple:'rgba(140,107,182,0.10)',
    ink:'#F2EEE6', ink2:'rgba(255,255,255,0.72)', ink3:'rgba(255,255,255,0.42)',
    gold:'#D9C18C', goldSoft:'rgba(217,193,140,0.5)', line:'rgba(255,255,255,0.16)',
  };
}

// Word-wrap helper for canvas text.
function _wrapText(ctx, text, maxWidth){
  const words = (text||'').split(/\s+/);
  const lines = []; let cur = '';
  words.forEach(w => {
    const test = cur ? cur+' '+w : w;
    if(ctx.measureText(test).width > maxWidth && cur){ lines.push(cur); cur = w; }
    else cur = test;
  });
  if(cur) lines.push(cur);
  return lines;
}

function _renderShareCanvas(style, theme){
  const C = _shareThemeColors(theme);
  const dayCount=getDayCount();
  const identity=ls('totry_identity')||'';
  loadV();
  const wins=vices.reduce((s,v)=>s+(v.w||0),0);
  const today=dayKeyOf();
  const todayJournal=(ls('totry_journal')||[]).find(j=>dayKeyOf(j.ts)===today);
  const todayEvening=ritualLog('totry_evenings').find(e=>dayKeyOf(e.ts)===today);
  const todayWorkout=(ls('totry_workouts')||[]).find(w=>dayKeyNorm(w.date)===today||dayKeyOf(w.ts||'')===today);
  // Counted from totry_fight_log, NOT totry_vice_savings_log. The savings log is only appended when
  // savedNow > 0, and savedNow comes from a hardcoded seven-entry regex table (weed, vape,
  // cigarettes, alcohol, gambling, spending, junk food). Lust, porn, doomscrolling and gaming match
  // none of it — so the people this app was built for saw "0 urges fought and won" on their share
  // card no matter how many they had actually won. A win is a win whether or not it saved money.
  const todayWins=(ls('totry_fight_log')||[]).filter(f=>f&&f.won&&f.ts&&dayKeyOf(f.ts)===today).length;
  const longestStreak = vices.length ? Math.max(...vices.map(v => viceCleanDays(v))) : 0;
  // shareVerseFrom() stashes the exact verse the person tapped in window._verseCardOverride, and the
  // card used to ignore it — so "Make a card" on a mid-craving verse produced a card of whatever
  // verse happened to be in the header. Honour the override first.
  const _ov = (typeof window!=='undefined' && window._verseCardOverride) ? window._verseCardOverride : null;
  const verse = (_ov && _ov.t) || ls('totry_hdr_verse_text') || ls('totry_last_verse') || '';
  const verseRef = (_ov && _ov.r) || ls('totry_hdr_verse_ref') || ls('totry_last_verse_ref') || '';
  try{ if(_ov) window._verseCardOverride = null; }catch(_){}   // one card per tap; never leak into the next

  const canvas=document.createElement('canvas');
  canvas.width=1080; canvas.height=1080;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.textAlign = 'center';

  // ── Background: layered, quiet ──
  const bg = ctx.createLinearGradient(0,0,0,1080);
  bg.addColorStop(0,C.bgTop); bg.addColorStop(0.5,C.bgMid); bg.addColorStop(1,C.bgBot);
  ctx.fillStyle = bg; ctx.fillRect(0,0,1080,1080);
  const g1 = ctx.createRadialGradient(830,230,40,830,230,720);
  g1.addColorStop(0,C.glowGold); g1.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g1; ctx.fillRect(0,0,1080,1080);
  const g2 = ctx.createRadialGradient(220,900,40,220,900,640);
  g2.addColorStop(0,C.glowPurple); g2.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g2; ctx.fillRect(0,0,1080,1080);

  // Thin inner frame — editorial restraint.
  ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
  ctx.strokeRect(60,60,960,960);

  // ── Wordmark (ToTry) in the app's serif ──
  const wmY = 150;
  ctx.font = '300 46px "Cormorant Garamond", Georgia, serif';
  const toW = ctx.measureText('To ').width;
  ctx.font = 'italic 400 46px "Cormorant Garamond", Georgia, serif';
  const tryW = ctx.measureText('Try').width;
  const totalW = toW + tryW;
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'left';
  ctx.font = '300 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('To ', 540 - totalW/2, wmY);
  ctx.fillStyle = C.gold;
  ctx.font = 'italic 400 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Try', 540 - totalW/2 + toW, wmY);
  ctx.textAlign = 'center';

  // Eyebrow date
  ctx.fillStyle = C.ink3;
  ctx.font = '500 13px "Outfit", sans-serif';
  const dateStr = new Date().toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'}).toUpperCase();
  ctx.fillText(dateStr.split('').join('\u200a'), 540, 192);

  // ── STYLE BODY ──
  const eyebrow = (txt, y) => { ctx.fillStyle=C.gold; ctx.font='500 13px "Outfit", sans-serif'; ctx.fillText(txt, 540, y); };
  const tick = (y) => { ctx.strokeStyle=C.goldSoft; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(500,y); ctx.lineTo(580,y); ctx.stroke(); };

  if(style === 'identity' && identity){
    eyebrow('\u00b7 WHO I\u2019M BECOMING \u00b7', 360);
    ctx.fillStyle = C.ink;
    ctx.font = 'italic 300 52px "Cormorant Garamond", Georgia, serif';
    const lines = _wrapText(ctx, '\u201c'+identity+'\u201d', 820);
    let y = 470 - (lines.length-1)*32;
    lines.slice(0,5).forEach(l => { ctx.fillText(l, 540, y); y += 64; });
    tick(y + 6);
    ctx.fillStyle = C.ink3; ctx.font='500 13px "Outfit", sans-serif';
    ctx.fillText('DAY \u00b7 '+dayCount, 540, y + 50);
  }
  else if(style === 'evening' && (todayEvening || todayJournal)){
    eyebrow('\u00b7 WHAT I TRIED TODAY \u00b7', 330);
    // A FLAGGED ROW NEVER REACHES A SHARE CARD. This branch draws today's own words onto something
    // the app invites the person to post; a row the crisis gate flagged still counts as a day lived
    // (the card renders) but its sentence is not what goes on it.
    const _evOk = todayEvening && !todayEvening.flagged, _jOk = todayJournal && !todayJournal.flagged;
    const text = (_evOk && (todayEvening.win || todayEvening.release)) || (_jOk && todayJournal.text) || 'Showed up. Tried. That counts.';
    ctx.fillStyle = C.ink;
    ctx.font = '300 40px "Cormorant Garamond", Georgia, serif';
    const lines = _wrapText(ctx, '\u201c'+text+'\u201d', 840);
    let y = 470 - (lines.length-1)*30;
    lines.slice(0,7).forEach(l => { ctx.fillText(l, 540, y); y += 56; });
    tick(y + 10);
    ctx.fillStyle = C.ink3; ctx.font='500 13px "Outfit", sans-serif';
    ctx.fillText('DAY \u00b7 '+dayCount, 540, y + 54);
  }
  else if(style === 'scripture' && verse){
    // The shared card is the most public thing this app produces. Hardcoding "TODAY'S WORD" undid the
    // whole multi-faith backbone on that one artifact \u2014 a Muslim sharing an ayah got a Christian label.
    eyebrow((typeof verseCardEyebrow==='function') ? verseCardEyebrow() : '\u00b7 TODAY\u2019S WORD \u00b7', 340);
    ctx.fillStyle = C.ink;
    ctx.font = 'italic 300 44px "Cormorant Garamond", Georgia, serif';
    const lines = _wrapText(ctx, '\u201c'+verse+'\u201d', 840);
    let y = 480 - (lines.length-1)*32;
    lines.slice(0,8).forEach(l => { ctx.fillText(l, 540, y); y += 60; });
    tick(y + 8);
    if(verseRef){ ctx.fillStyle=C.gold; ctx.font='500 14px "Outfit", sans-serif'; ctx.fillText(verseRef.toUpperCase(), 540, y + 50); }
  }
  else if(style === 'wins' && wins > 0){
    eyebrow('\u00b7 BATTLES WON \u00b7', 300);
    ctx.fillStyle = C.gold;
    ctx.font = '200 240px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(wins.toString(), 540, 520);
    ctx.fillStyle = C.ink2;
    ctx.font = '300 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('urge'+(wins===1?'':'s')+' faced and overcome', 540, 600);
    if(longestStreak > 0){
      tick(660);
      ctx.fillStyle = C.ink3; ctx.font='500 13px "Outfit", sans-serif';
      ctx.fillText(longestStreak+' DAY'+(longestStreak===1?'':'S')+' \u00b7 CLEAN \u00b7 STRONGEST CURRENT', 540, 700);
    }
  }
  else { // 'milestone' — the day count, refined
    eyebrow('\u00b7 STILL TRYING \u00b7', 320);
    ctx.fillStyle = C.gold;
    ctx.font = '200 300px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(dayCount.toString(), 540, 560);
    tick(620);
    ctx.fillStyle = C.ink2;
    ctx.font = '500 14px "Outfit", sans-serif';
    ctx.fillText('DAYS \u00b7 OF \u00b7 THE \u00b7 JOURNEY', 540, 668);
    // Quiet bullet list of today's substance
    const reflections = [];
    if(todayWins > 0) reflections.push(todayWins + ' urge' + (todayWins===1?'':'s') + ' fought and won');
    if(todayWorkout) reflections.push('Trained \u2014 ' + (todayWorkout.splitFocus || todayWorkout.type || 'session'));
    if(todayJournal) reflections.push('Wrote honestly to myself');
    if(todayEvening) reflections.push('Reflected before sleep');
    if(reflections.length){
      let lineY = 770;
      ctx.font = '300 25px "Cormorant Garamond", Georgia, serif';
      reflections.slice(0,4).forEach(r => {
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.arc(330, lineY - 8, 3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = C.ink2; ctx.textAlign='left';
        ctx.fillText(r, 355, lineY); ctx.textAlign='center';
        lineY += 44;
      });
    } else {
      ctx.fillStyle = C.ink3;
      ctx.font = 'italic 300 27px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Still here. Still trying.', 540, 790);
    }
  }

  // ── Footer wordmark ──
  ctx.fillStyle = C.ink3;
  ctx.font = '500 11px "Outfit", sans-serif';
  ctx.fillText('TO \u00b7 TRY \u00b7 BY \u00b7 ALFRED \u00b7 JOHN', 540, 1000);
  ctx.fillText(SHARE_URL_SHOWN, 540, 1026);

  // Deliver — preview with theme toggle + download/share.
  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const m = document.createElement('div');
    m.className = 'modal-bg open'; m.style.alignItems = 'center';
    const otherTheme = theme === 'dark' ? 'light' : 'dark';
    m.innerHTML = '<div class="modal" style="max-width:90vw;padding:16px"><div class="modal-handle"></div>' +
      '<div style="text-align:center;margin-bottom:14px"><img loading="lazy" decoding="async" src="' + url + '" style="max-width:100%;max-height:56vh;border-radius:var(--rm);box-shadow:0 8px 32px rgba(0,0,0,0.5)"></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn primary" onclick="downloadShareCard(\'' + url + '\')">Download</button>' +
        (navigator.share ? '<button class="btn" onclick="shareCardNative(\'' + url + '\')">Share to apps</button>' : '') +
        '<button class="btn subtle" onclick="closeModal(this);window.URL.revokeObjectURL(\'' + url + '\');setShareTheme(\'' + otherTheme + '\');createShareCard(\'' + style + '\')">Switch to ' + otherTheme + ' background</button>' +
        '<button class="btn quiet" onclick="closeModal(this);window.URL.revokeObjectURL(\'' + url + '\')">Close</button>' +
      '</div></div>';
    document.body.appendChild(m);
    haptic('celebrate');
  }, 'image/png', 0.95);
}
function setShareTheme(t){ ls('totry_share_theme', t); }

async function downloadShareCard(url){
  // Comes in as a data: URL from the canvas. Convert to a blob so the one save path handles it, since
  // a synthetic <a download> click is a no-op inside a WKWebView.
  try{
    const blob = await (await fetch(url)).blob();
    const ok = await SaveFile.save(blob, 'totry-day-'+getDayCount()+'.png', 'Day '+getDayCount());
    if(ok === null) return;   // they dismissed the share sheet — nothing to announce
    showToast(ok ? 'Ready' : 'Could not save', ok ? 'Save it or share it — your call.' : 'Try again in a moment.');
  }catch(_){ showToast('Could not save','Try again in a moment.'); }
}

async function shareCardNative(url){
  try{
    const blob=await(await fetch(url)).blob();
    const file=new File([blob],'totry-day-'+getDayCount()+'.png',{type:'image/png'});
    // AND IT CARRIES A WAY BACK. This passed title/text/files and NO `url`, so somebody who shared
    // their card gave the person receiving it a picture and no route to the app — and both share
    // canvases end on a byline rather than a link, so the image carries none either. The live URL
    // appeared exactly ONCE in all of src/ before this: the Strava OAuth redirect.
    await navigator.share({
      title:'Day '+getDayCount()+' on ToTry',
      text:'Still trying. ToTry.',
      url:SHARE_URL,
      files:[file]
    });
  }catch(e){
    downloadShareCard(url);
  }
}


