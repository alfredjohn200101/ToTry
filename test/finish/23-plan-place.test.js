// With a plan made, the app still showed the sales paragraph and three setup buttons, and recipes lived elsewhere.
module.exports = H => {
  const DAY = 86400000, TODAY = H.load(['dayKeyOf']).dayKeyOf();
  const plan = over => Object.assign({ generatedAt:Date.now(), meals:[
    { name:'Overnight oats (520 kcal)', cal:520 }, { name:'Chicken rice bowl', cal:620 }, { name:'Yoghurt', cal:340 }, { name:'Salmon and greens', cal:610 } ],
    shopping:[{ item:'Oats', price:2.5 }, { item:'Salmon', got:true, price:20 }, { item:'Cumin', fromRecipe:'Chilli', price:0 }] }, over);
  const names = ['renderFuelPlanCard','_fuelNextHtml','_fuelNextMeal','_fuelMealSlot','_fuelSetupLine','_fuelRecipeRow','_planMealName','dayKeyOf',
    'nutMealWord','iosRow','iosList','plural','svgIcon'];
  const card = (o = {}) => {
    const els = { 'fuel-plan-next':{ innerHTML:'' }, 'fuel-plan-card':{ innerHTML:'' } };
    const at = class extends Date { getHours(){ return o.hr == null ? 13 : o.hr; } };
    const L = H.load(names, { Date:at, document:{ getElementById:id => els[id] }, nutIsToday:() => !o.past, nutGentle:() => !!o.gentle,
      fastSeasonNow:() => o.fast || null, getMealPrefs:() => o.prefs || {}, curSym:() => '$', _moneyG:String, loadV:() => o.vices || [],
      classifyVice:n => /scroll/i.test(n) ? 'scrolling' : 'general',
      ls:k => ({ totry_meal_plan:o.plan, totry_recipes:o.recipes, totry_nutlog:o.log })[k] || null });
    L.renderFuelPlanCard();
    const t = x => x.innerHTML.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
    return { top:t(els['fuel-plan-next']), low:t(els['fuel-plan-card']), html:els['fuel-plan-next'].innerHTML + els['fuel-plan-card'].innerHTML };
  };

  H.section('a plan you have made is the next meal, the list and your recipes');
  const c = card({ plan:plan(), recipes:[{ name:'Chilli' }] });
  H.ok(/\|Chicken rice bowl\|Lunch from your plan · 620 cal\|I ate this\|/.test(c.top), 'at one o\'clock it is lunch, with the button to say so: ' + c.top);
  H.ok(/onclick="event\.stopPropagation\(\);_fuelAteMeal\(1\)"/.test(c.html), 'and the button logs that meal, not the first one');
  H.ok(/\|Shopping list\|2 left\|/.test(c.top), 'then the list, with what is left on it');
  H.ok(/\|My recipes\|Add one from a link, a reel or a screenshot\|1\|/.test(c.top), 'then their recipes');
  H.eq(c.low, '', 'and nothing is still selling them a plan they have');
  H.ok(!/Build my fuel plan|Change my setup|Rebuild/.test(c.top), 'setup and rebuild are not on the page any more');
  const sheet = p => { let out = '';
    H.load(['_fuelRenderPlan','_fuelPricesLive','_fuelTotals','_fuelSetupLine','_esc','iosRow','iosList','svgIcon','plural','dayKeyOf'], {
      getMealPrefs:() => ({ mealsPerDay:4, budget:120, chain:'Aldi' }), curSym:() => '$', _moneyG:String, nutGentle:() => false, _fuelToday:() => ({ cal:0, pro:0 }),
      getPreworkoutLead:() => 75, document:{ createElement:() => ({ style:{}, set innerHTML(v){ out = v; } }), body:{ appendChild(){} } } })._fuelRenderPlan(p);
    return out.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'); };
  const open = sheet(plan());
  H.ok(/\|Change my setup\|4 meals a day · \$120 a week · Aldi\|Rebuild my plan\|/.test(open) && !/Regenerate/.test(open), 'they are inside the plan');
  H.ok(/\|A day to repeat this week\|Overnight oats/.test(open), 'which says it is a day to repeat this week');
  H.ok(!card({ plan:plan(), gentle:true }).top.includes('cal') && /Lunch from your plan/.test(card({ plan:plan(), gentle:true }).top), 'hide numbers: the meal, and no figure');

  H.section('"next" is by the clock and by what they ate');
  const next = o => (card(Object.assign({ plan:plan() }, o)).top.match(/^\|([^|]*)\|/) || [])[1];
  H.eq([8, 13, 17, 19].map(hr => next({ hr })), ['Overnight oats','Chicken rice bowl','Yoghurt','Salmon and greens'], 'breakfast, lunch, snack, dinner, as the day goes');
  const ate = i => { const p = plan(); p.meals[i].ateOn = TODAY; return p; };
  H.eq(next({ hr:8, plan:ate(0) }), 'Chicken rice bowl', 'a meal already eaten is not offered twice');
  H.eq(next({ hr:19, log:{ [TODAY]:[{ name:'Pizza', meal:'dinner' }] } }), 'Your fuel plan', 'nor dinner to somebody who had a different one');
  H.eq(next({ hr:19, log:{ [TODAY]:[{ name:'Apple', meal:'snack' }] } }), 'Salmon and greens', 'CALIBRATION: an apple is not dinner');
  const all = plan(); all.meals.forEach(m => m.ateOn = TODAY);
  H.ok(/Everything in it is logged today/.test(card({ plan:all }).top), 'all of it eaten is said plainly');
  H.eq(next({ fast:{ name:'Ramadan' } }), 'Your fuel plan', 'nobody keeping a fast is offered lunch');
  H.ok(/Made 20 days ago/.test(card({ plan:plan({ generatedAt:Date.now() - 20 * DAY }) }).top), 'a plan from weeks ago nobody eats from says so');
  H.eq(card({ plan:plan(), past:true }).top, '', 'and it is not on another day, where "I ate this" would write to today');

  H.section('recipes come in from the plan, and you come back to it');
  H.ok(/Cook from your recipes\|Add one from a link, a reel or a screenshot/.test(card({ plan:plan() }).top), 'with none saved, the row says how to bring one in');
  H.ok(/\|Build my fuel plan\|.*\|Cook from your recipes\|/.test(card().low), 'and it is there before there is a plan');
  H.ok(/4 meals a day · \$120 a week · Aldi/.test(card({ prefs:{ mealsPerDay:4, budget:120, chain:'Aldi' } }).low), 'a setup already given is read back, not asked again');
  H.ok(/Add one from a link or a screenshot/.test(card({ vices:[{ n:'Doomscrolling' }] }).low), 'somebody fighting the scroll is not sent back to a reel');
  H.ok(/_fuelRecipeRow\('setup'\)/.test(H.extractFn('_fuelElicit')), 'the setup has the row too');

  const back = (from, saved, p) => { const went = [];
    const win = { __recipeFrom:from };
    const r = H.load(['_recipeBack'], { window:win, ls:() => p || null, showToast:(a, b) => went.push(a + ' | ' + b), _fuelElicit:() => went.push('setup'),
      _fuelViewPlan:() => went.push('plan'), renderFuelPlanCard:() => went.push('card') })._recipeBack(saved);
    return [r, went, win.__recipeFrom]; };
  H.eq(back('setup', 'Chilli'), [true, ['Recipe saved | Chilli','setup'], null], 'saved from setup: back in setup');
  H.eq(back('setup'), [true, ['setup'], null], 'backed out from setup: back in setup');
  H.eq(back('plan', 'Chilli', plan()), [true, ['Chilli saved | Rebuild your plan to cook from it.','plan'], null], 'saved from the plan: back at the plan');
  H.eq(back('plan', null, plan()), [false, [], null], 'backed out from the card: nothing opens over it');
  H.eq(back(null, 'Chilli', plan()), [false, [], null], 'CALIBRATION: from More ways to log it goes to the recipe list, as before');
  const save = H.code(H.extractFn('saveCurrentRecipe'));
  H.ok(/if\(idx < 0 && _recipeBack\(r\.name\)\) return;/.test(save), 'saving a new recipe asks where it came from');

  // The half-filled setup survives the trip, and only in memory.
  const chip = (k, v) => ({ getAttribute:a => a === k ? v : null });
  const win = {}, stored = [];
  let opened = '';
  const doc = { getElementById:id => ({ 'fuel-budget':{ value:'90' }, 'fuel-diet-free':{ value:'no nuts' }, 'fuel-supp-toggle':chip('data-on', '0') })[id] || null,
    querySelectorAll:s => /meals/.test(s) ? [chip('data-n', '5')] : /dislike/.test(s) ? [chip('data-dislike', 'Tofu')] : [chip('data-diet', 'Halal')] };
  H.load(['_fuelSetupRecipe'], { window:win, document:doc, ls:(k, v) => { if(v !== undefined) stored.push(k); }, openPasteRecipe:f => { opened = f; } })._fuelSetupRecipe();
  H.eq([win._fuelSetupKeep, opened, stored], [{ budget:90, mealsPerDay:5, diet:['Halal'], dislikes:['Tofu'], restrictions:'no nuts', includeSupps:false }, 'setup', []],
    'what was chosen is kept while they fetch a recipe, and nothing typed is stored on the way');
  let html = '';
  H.load(['_fuelElicit','_esc','iosRow','iosList','svgIcon'], { window:win, _fuelCtx:() => ({ goalLabel:'x', cal:2000, pro:150 }), getMealPrefs:() => ({ budget:120, mealsPerDay:3 }),
    nutGentle:() => false, curSym:() => '$', _fuelRecipeRow:() => '', document:{ createElement:() => ({ style:{}, set innerHTML(v){ html = v; } }), body:{ appendChild(){} } } })._fuelElicit();
  H.ok(/id="fuel-budget"[^>]*value="90"/.test(html) && /fuel-chip on" data-n="5"/.test(html) && /value="no nuts"/.test(html) && win._fuelSetupKeep === null, 'and it is all still there when they come back, once');

  H.section('no price that nobody knows');
  H.ok(/\|Oats\|\$2\.50\|/.test(open) && /\|Cumin\|Chilli\|/.test(open) && !/\$0\.00/.test(sheet(plan({ shopping:[{ item:'Oats', price:2.5 }, { item:'Cumin', price:0 }, { item:'Salt', shop:'Coles' }] }))),
    'an item with no price shows none, never $0.00');
  let copied = '';
  const copy = p => { H.load(['_fuelCopyShopList','_fuelTotals','_fuelPricesLive'], { ls:() => p, curSym:() => '$', _moneyG:String, showToast(){},
    navigator:{ clipboard:{ writeText:t => { copied = t; return { then(){} }; } } } })._fuelCopyShopList(); return copied.split('\n').pop(); };
  H.eq(copy(plan()), 'Total: at least $22.5 (estimated prices)', 'the copied list says what its total is');
  H.eq(copy(plan({ shopping:[{ item:'Oats', price:3, looked:1 }] })), 'Total: $3', 'CALIBRATION: every price looked up, and it is just the total');
};
