// ── UNIFIED SEND COACH PROMPT ─────────────────────────────────
function sendCoachPrompt(text){
  document.getElementById('coach-in').value=text;
  sendCoach();
}

// getDebtStr defined above

// ── ADAPTIVE COACH QUICK-REPLIES ─────────────────────────────
// Renders chips based on what's actually happening right now in the user's data.
// Called every time the Coach tab opens. Limits to 6-8 most relevant chips.
function renderCoachQuickReplies(){
  const box = document.getElementById('coach-quick-replies');
  if(!box) return;
  
  const chips = []; // {label, prompt, priority}
  
  loadV(); loadH(); loadF();
  const ti = tIdx();
  const split = getUserSplit();
  const todayFocus = split[ti]?.focus;
  
  const todayKey = dayKeyOf();
  const nutLog = ls('totry_nutlog') || {};
  const todayEntries = nutLog[todayKey] || [];
  const todayCals = todayEntries.reduce((a,e)=>a+(e.cal||0),0);
  const nutGoals = ls('totry_nut_goals') || {cal:2100,pro:170};
  
  const habitsToday = habits.filter(h => h.d[ti] === 1).length;
  const habitsTotal = habits.length;
  
  const fast = ls('totry_fasting') || {};
  const isFasting = !!fast.startTs;
  const fastHours = isFasting ? (Date.now() - fast.startTs) / 3600000 : 0;
  
  const recentRelapse = vices.some(v => {
    if(!v.startDate || !v.relapseCount) return false;
    const hrs = (Date.now() - new Date(v.startDate).getTime()) / 3600000;
    return hrs < 36;
  });
  const longestStreak = vices.length ? Math.max(...vices.map(v => viceCleanDays(v))) : 0;
  
  const debtRemaining = debts.reduce((s,d)=>s+(d.t-d.p),0);
  
  const bills = (ls('totry_bills') || []).filter(b => !b.paid);
  const dueSoon = bills.filter(b => {
    const days = (new Date(b.due).getTime() - Date.now()) / 86400000;
    return days < 7;
  });
  
  const prayers = (ls('totry_prayers') || []).filter(p => p.status === 'open');
  
  const hour = new Date().getHours();
  const isMorning = hour < 11;
  const isEvening = hour >= 19;
  const isNight = hour >= 22 || hour < 6;
  
  // PRIORITY 1 — urgent state
  if(recentRelapse){
    chips.push({p: 9, ic:'heartbreak', label: 'Help me reset', prompt: 'I just slipped up. Help me reset without shame and without losing what I had built.'});
  }
  if(isNight){
    chips.push({p: 8, ic:'moon', label: 'Get me to bed clean', prompt: 'It is late at night and I feel my willpower is gone. What do I do for the next 20 minutes to get to sleep without falling?'});
  }
  if(dueSoon.length > 0){
    // 'stop' is an octagon with an X through it — iOS's mark for stop, error or remove. On the first
    // chip above the composer it read "cancel" rather than a question about money. 'wallet' is the
    // icon Money already uses for exactly this subject.
    chips.push({p: 7, ic:'wallet', label: 'What bill first?', prompt: 'I have ' + dueSoon.length + ' bill' + (dueSoon.length===1?'':'s') + ' due in the next week. ' + getDebtStr() + '. What do I pay first?'});
  }
  
  // PRIORITY 2 — time of day
  if(isMorning){
    chips.push({p: 6, ic:'sunrise', label: 'What\'s my focus today?', prompt: 'I just woke up. Day ' + getDayCount() + '. What should be my one focus for today based on what you know about me?'});
  }
  if(isEvening){
    chips.push({p: 6, ic:'sunset', label: 'Walk me through today', prompt: 'Walk me through my day. What did I do well? What do I need to address before bed?'});
  }
  
  // PRIORITY 3 — opportunities/state
  if(isFasting && fastHours >= 12){
    chips.push({p: 5, ic:'clock', label: 'Push me to finish the fast', prompt: 'I am ' + Math.floor(fastHours) + 'h into my fast. Help me push through to the end with the right mindset.'});
  }
  if(todayFocus && todayFocus !== 'Rest'){
    chips.push({p: 5, ic:'dumbbell', label: 'Plan ' + (todayFocus.length > 12 ? todayFocus.slice(0,12)+'…' : todayFocus), prompt: 'Today is ' + todayFocus + ' day in my split. Give me exact sets/reps and meals to crush it.'});
  }
  if(longestStreak >= 7){
    chips.push({p: 4, ic:'flame', label: 'Keep me sharp at day ' + longestStreak, prompt: 'I am on a ' + longestStreak + '-day clean streak. How do I keep building without getting complacent?'});
  }
  // NOT ON DAY ONE, AND NOT THE WORD "ONLY". This fired for a brand-new person against habits the
  // app had suggested for them, putting "I have only hit 0/6 habits today" in their own mouth as the
  // coach's FIRST offered question \u2014 a self-criticism about work they had never agreed to. It needs
  // a few days of their own record before the question means anything, and it never needs "only".
  if(habitsTotal > 0 && habitsToday < habitsTotal / 2 && habitsToday > 0
     && (typeof daysInstalled !== 'function' || daysInstalled() >= 4)){
    chips.push({p: 4, ic:'file', label: 'What habits matter most?', prompt: 'I hit ' + habitsToday + ' of ' + habitsTotal + ' habits today. Which ones matter most, and which could I let go?'});
  }
  if(prayers.length > 0){
    // Two of the five paths have nobody to pray to, and this put "Help me bring them to God" in their own mouth.
    const _path = (typeof faithTradition==='function') ? faithTradition() : 'christianity';
    const _open = prayers.filter(p => p && p.status === 'open').length;
    if(_path === 'secular' || _path === 'buddhism'){
      if(_open) chips.push({p: 3, ic:'compass', label: 'Help me think this through', prompt: (_open===1 ? 'There is one thing I wrote down' : 'There are ' + _open + ' things I wrote down') + ' and have not settled yet. Help me think ' + (_open===1 ? 'it' : 'them') + ' through.' + (_path==='secular' ? ' No religious language.' : '')});
    } else chips.push({p: 3, ic:'flame', label: 'Pray with me', prompt: 'I have ' + prayers.length + ' prayer' + (prayers.length===1?'':'s') + ' I am still praying about. Help me bring them to God right now.'});
  }
  // Cronometer "Oracle"-style: if protein is tracking low today, offer food fixes via Coach.
  try{
    const _today = dayKeyOf();
    const _ents = (ls('totry_nutlog')||{})[_today] || [];
    if(_ents.length >= 2){
      const _pro = _ents.reduce((a,e)=>a+(e.pro||0),0);
      const _proGoal = (ls('totry_nut_goals')||{}).pro || 0;
      const _hr = new Date().getHours();
      if(_proGoal > 0 && _hr >= 14 && _pro < _proGoal * 0.5){
        chips.push({p: 4, ic:'utensils', label: 'I\'m low on protein today', prompt: 'I\'ve only had about ' + Math.round(_pro) + 'g of protein today and my goal is ' + _proGoal + 'g. Suggest a few realistic high-protein foods or meals to help me close the gap before bed.'});
      }
    }
  }catch(_){}
  // Sacraments — gently surface if confession has been a while (the user wants to grow closer to God)
  const _confList = ls('totry_confessions') || [];
  if(_confList.length){
    const cdays = Math.floor((Date.now() - new Date((latestByDate(_confList)||{}).date).getTime()) / 86400000);
    if(cdays >= 35){
      chips.push({p: 4, label: 'It\u2019s been a while since confession', prompt: 'It has been about ' + cdays + ' days since my last confession. Help me prepare my heart and examine my conscience honestly.'});
    }
  }
  if(debtRemaining > 0){
    chips.push({p: 3, ic:'wallet', label: 'How do I clear debt faster?', prompt: 'How do I get out of '+curSym() + Math.round(debtRemaining).toLocaleString() + ' debt faster based on my actual income and spending?'});
  }
  
  // PRIORITY 4 — always-on fallbacks
  // The one AI surface with no faith gate on it. "Verse for what I'm feeling" was an always-on chip,
  // so a person who chose Secular / None was offered Christian scripture every time they opened the
  // Coach — and the prompt asked the model for a verse regardless of the voice rule the registry sets.
  {
    const _tr = (typeof faithTradition==='function') ? faithTradition() : 'christianity';
    const _wp = (typeof faithWordPhrase==='function') ? faithWordPhrase() : 'a word';
    if(_tr === 'secular'){
      chips.push({p: 2, ic:'compass', label: 'Something to steady me', prompt: 'Give me something grounded and practical to steady me for what I am going through right now. No religious language.'});
    } else {
      const _cap = _wp.charAt(0).toUpperCase() + _wp.slice(1);
      chips.push({p: 2, ic:'book', label: _cap + ' for what I\'m feeling', prompt: 'I need ' + _wp + ' for what I am going through right now.'});
    }
  }
  chips.push({p: 2, ic:'target', label: 'Full check-in', prompt: 'Give me a full check-in. What should I prioritise this week across everything you know about me?'});
  chips.push({p: 1, ic:'user', label: 'Who am I becoming?', prompt: 'I want to talk about who I am becoming and why I keep falling into old patterns.'});
  
  // Sort by priority descending, take top 7
  chips.sort((a,b) => b.p - a.p);
  const top = chips.slice(0, 7);
  
  box.innerHTML = top.map(c => {
    // An inline handler is parsed TWICE — entities first, then compiled as JavaScript. Escaping the
    // apostrophes to &apos; and then backslashing them meant the parser handed the JS engine a bare
    // quote in the middle of a string literal, so any chip whose prompt contains an apostrophe threw
    // a SyntaxError on tap and did nothing at all. _jsCode + JSON.stringify is the house pattern for
    // exactly this (see 14-nourish.js:517); the label is escaped as text, which it is.
    return '<button class="qb" onclick="' + _jsCode('sendCoachPrompt(' + JSON.stringify(c.prompt) + ')') + '">' + (c.ic ? svgIcon(c.ic,14) + ' ' : '') + _escFew(c.label) + '</button>';
  }).join('');
}


