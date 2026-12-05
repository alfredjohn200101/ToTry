// "Search the food database" from a recipe borrows the log bar. The line under it said "Adding to Dinner", and + did add it to dinner.
module.exports = H => {
  const at = h => class extends Date { getHours(){ return h; } };
  const oats = { name:'Oats', cal:320, pro:12, carb:50, fat:6 };
  const recipe = () => ({ name:'Chilli', servings:4, ingredients:[{ name:'mince', cal:800 }] });

  H.section('picking an ingredient says so, and goes where it says');
  const line = (win, typed) => {
    const els = { 'nut-adding':{ innerHTML:'' }, 'nut-search-in':{ value:typed || '' } };
    H.load(['nutAddingRender','nutAddingTo','nutMealWord','currentMealSlot','_escFew'], { window:win, Date:at(17), nutIsToday:() => false, nutDayLabel:() => 'Yesterday',
      document:{ getElementById:id => els[id] || null } }).nutAddingRender();
    return els['nut-adding'].innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  };
  H.eq(line({ __recipeSearch:true }), 'Adding to your recipe Done', 'before a word is typed, and on no day: a recipe has none');
  H.eq(line({ __recipeSearch:true }, 'onion'), 'Adding to your recipe Done', 'and while typing');
  H.eq(line({}, 'onion'), 'Adding to Dinner , Yesterday Done', 'CALIBRATION: with no recipe it is the meal and the day');

  const drive = (fn, args, on, seeAll) => {
    const win = { __recipeSearch:on, __editingRecipe:recipe(), __editingRecipeIdx:0, __pendingMeal:{ name:'Curry and rice', items:[], total:{ cal:640, pro:30 } } };
    const db = { totry_nutlog:{}, totry_recent_foods:[oats] }, went = [], els = { 'nut-search-in':{ value:'oa' }, 'nut-search-results':{ innerHTML:'rows' } };
    if(seeAll) els['yours-body'] = { id:'yours-body' };
    const F = H.load([fn, '_recipeTake','currentMealSlot','nutAdded','nutMealWord','_quickServing','nutPick'], { window:win, Date:at(17), NUTRIENTS:['cal','pro','carb','fat'],
      ls:(k, v) => v === undefined ? (db[k] || null) : (db[k] = v), nutDayKey:() => 'D', nutGentle:() => false, haptic(){}, renderNutritionLog(){}, rememberRecentFood(){}, _pruneNutLog(){},
      autoTickHabits(){}, nutStampFor:() => 'now', showToast:a => went.push(a), closeModal:e => went.push('closed ' + e.id), document:{ getElementById:id => els[id] || null },
      editRecipe:(i, r) => went.push('recipe ' + i + ': ' + r.ingredients.map(x => x.name + ' ' + x.cal).join(', ')) });
    F[fn](...args);
    return { went, diary:(db.totry_nutlog.D || []).length, left:win.__recipeSearch, typed:els['nut-search-in'].value };
  };
  [['quickLogRecent', ['Oats'], 'Oats (1 serving) 320'], ['quickLogSearchFood', [oats], 'Oats (1 serving) 320'], ['logEstimatedMeal', [], 'Curry and rice 640']].forEach(([fn, args, ing]) => {
    const r = drive(fn, args, true);
    H.eq([r.went, r.diary, r.left, r.typed], [['Ingredient added', 'recipe 0: mince 800, ' + ing], 0, false, ''], fn + ' puts it in the recipe and takes them back there; the diary is untouched');
    const o = drive(fn, args, false);
    H.eq([o.went, o.diary], [['Added to Dinner'], 1], 'CALIBRATION: with no recipe open for it, ' + fn + ' is dinner');
  });
  H.ok(drive('quickLogRecent', ['Oats'], true, true).went.includes('closed yours-body'), 'from See all, the list closes rather than sitting under the recipe');

  const db = { totry_recent_foods:[oats], totry_saved_meals:[{ id:7, name:'Usual', items:[oats] }], totry_recipes:[recipe()] };
  const kinds = on => H.load(['_yoursItems','_quickServing','nutPick'], { window:{ __recipeSearch:on }, ls:k => db[k] || null, NUTRIENTS:['cal','pro'] })._yoursItems('dinner').map(x => x.kind).sort();
  H.eq([kinds(true), kinds(false)], [['food'], ['food','meal','recipe']], 'what is offered as an ingredient is a food, not a whole meal or another recipe');

  // The shelf's heading and an open See all are redrawn with everything else.
  const shelf = on => { const els = { 'nut-yours':{}, 'nut-yours-hd':{ style:{} }, 'yours-body':{}, 'yours-to':{ textContent:'the old line' } };
    H.load(['renderYours','_yoursKey','_yoursTo','nutAddingTo','nutMealWord','currentMealSlot'], { window:{ __recipeSearch:on }, Date:at(12), _yoursPainted:null, _yoursItems:() => [1], _yoursRow:() => '', _yoursAll:() => 'rows',
      document:{ getElementById:id => els[id] } }).renderYours(true);
    return [els['nut-yours-hd'].textContent, els['yours-body'].innerHTML, els['yours-to'].textContent.split('.')[0]]; };
  H.eq([shelf(true), shelf(false)], [['Yours','rows','Adding to your recipe'], ['Yours for lunch','rows','Adding to lunch']], 'and the shelf and See all agree with the line');

  H.section('the recipe is still there when you come back');
  const edit = (idx, prefill) => {
    const win = { __recipeSearch:true }; let html = '';
    H.load(['editRecipe','svgIcon'], { window:win, ls:() => [recipe()], nutAddingRender(){}, renderYours(){}, renderRecipeIngredients(){},
      document:{ createElement:() => ({ set innerHTML(v){ html = v; } }), body:{ appendChild(){} } } }).editRecipe(idx, prefill);
    return [win.__editingRecipe.ingredients.map(x => x.name).join(), win.__recipeSearch, /value="Nanna&quot;s"/.test(html)];
  };
  const unsaved = { name:'Nanna"s', servings:2, ingredients:[{ name:'mince' }, { name:'Oats (1 serving)' }] };
  H.eq(edit(0, unsaved), ['mince,Oats (1 serving)', false, true], 'an ingredient added to a saved recipe is in it (it used to be read back from the store, without it)');
  H.eq([edit(0)[0], edit(-1)[0]], ['mince', ''], 'CALIBRATION: opened plainly it is the saved one, or an empty new one');

  const done = on => { const went = [], win = { __recipeSearch:on, __editingRecipe:recipe(), __editingRecipeIdx:-1, __addMeal:'lunch' };
    H.load(['nutAddDone'], { window:win, _nutSearchTimer:null, clearTimeout(){}, document:{ getElementById:() => null }, nutAddingRender:() => went.push('line'), renderYours:() => went.push('yours'),
      editRecipe:(i, r) => went.push('recipe ' + i + ' ' + r.name) }).nutAddDone(); return [went, win.__recipeSearch, win.__addMeal]; };
  H.eq(done(true), [['line','yours','recipe -1 Chilli'], false, null], 'Done goes back to the recipe');
  H.eq(done(false), [['line','yours'], false, null], 'CALIBRATION: and only when there was one; an old recipe does not open on somebody logging lunch');
  const add = { __recipeSearch:true, __editingRecipe:recipe() };
  H.load(['nutAddFood'], { window:add, nutAddingRender(){}, renderYours(){}, document:{ getElementById:() => null } }).nutAddFood('breakfast');
  H.eq([add.__addMeal, add.__recipeSearch], ['breakfast', false], '"Add food" under a meal is the newer choice, and wins');

  const go = { __editingRecipe:{ name:'', servings:1, ingredients:[] } }, order = [];
  const els = { 'recipe-name':{ value:' Beef stew ' }, 'recipe-servings':{ value:'6' } };
  H.load(['_recipeFromSearch'], { window:go, showToast(){},
    document:{ getElementById:id => els[id] || null, querySelectorAll:() => [{ remove(){ delete els['recipe-name']; order.push('closed'); } }] },
    nutAddingRender:() => order.push('line ' + go.__recipeSearch), renderYours:() => order.push('yours') })._recipeFromSearch();
  H.eq([go.__editingRecipe.name, go.__editingRecipe.servings, order], ['Beef stew', 6, ['closed','line true','yours']], 'the name and servings typed before searching are kept, and the line says so at once');

  const amt = (qty, serving) => { const w = { __recipeSearch:true, __editingRecipe:recipe(), __editingRecipeIdx:0 };
    H.load(['addFoodToLog','_recipeTake','_microNum','_nutrientInServing'], { window:w, currentFood:{ name:'Salmon', servings:[serving] }, NUTRIENTS:['cal'], nutDayKey:() => 'D', nutStampFor:() => 'now', showToast(){}, haptic(){}, editRecipe(){},
      document:{ getElementById:id => ({ value:id === 'sm-qty' ? String(qty) : '0', classList:{ remove(){} } }) } }).addFoodToLog(); return w.__editingRecipe.ingredients[1].name; };
  H.eq([amt(1, { name:'1 fillet', cal:312 }), amt(2, { name:'1 fillet', cal:312 }), amt(1, { name:'Grams', __exact:true, cal:2 })], ['Salmon (1 fillet)', 'Salmon (2 \u00d7 1 fillet)', 'Salmon (1g)'],
    'the amount reads the same whichever button added it');

  H.section('the amount sheet tells the same truth');
  const open = on => { const cls = new Set();
    const el = { style:{}, value:'1', textContent:'', innerHTML:'', appendChild(){}, classList:{ add(){}, remove(){}, toggle:(c, v) => v && cls.add(c) } };
    H.load(['openServingModal'], { currentFood:null, window:{ __recipeSearch:on }, nutGentle:() => false, applyFoodOverride(){}, selectMealChip(){}, currentMealSlot:() => 'lunch',
      updateServingPreview(){}, document:{ getElementById:() => el, createElement:() => ({}) } }).openServingModal({ name:'Oats', servings:[{ name:'1 bowl', cal:300 }] });
    return cls.has('for-recipe'); };
  H.eq([open(true), open(undefined)], [true, false], 'it knows when it is for a recipe');
  const sm = H.html.slice(H.html.indexOf('id="serving-modal"')), body = sm.slice(0, sm.indexOf('closeServingModal()'));
  H.ok(/\.for-recipe \.sm-diary,#serving-modal:not\(\.for-recipe\) \.sm-recipe\{display:none !important\}/.test(H.html), 'and shows one or the other');
  H.ok(/class="lbl sm-diary">Meal</.test(body) && /class="sm-diary"[^>]*id="sm-meal-grid"/.test(body) && /<span class="sm-diary">Add to today’s log<\/span><span class="sm-recipe">Add to your recipe<\/span>/.test(body),
    'no meal to choose for an ingredient, and the button says where it goes');

  // Changing a row already in the diary is about the diary, whatever else was going on.
  const row = { id:5, name:'Oats', cal:300, qty:1, serving:'1 bowl', meal:'breakfast' }, log = { D:[row] }, wn = { __recipeSearch:true, __editingRecipe:recipe(), __editingEntry:{ date:'D', id:5 }, __currentMeal:'breakfast' };
  H.load(['addFoodToLog','_recipeTake','_microNum','_nutrientInServing'], { window:wn, currentFood:{ name:'Oats', servings:[{ name:'1 bowl', cal:300 }] }, NUTRIENTS:['cal'], nutDayKey:() => 'D', nutStampFor:() => 'now', nutGentle:() => false,
    ls:(k, v) => v === undefined ? log : v, showToast(){}, haptic(){}, renderNutritionLog(){}, editRecipe(){},
    document:{ getElementById:id => ({ value:id === 'sm-qty' ? '2' : '0', classList:{ remove(){} } }) } }).addFoodToLog();
  H.eq([log.D.map(x => x.cal), wn.__editingRecipe.ingredients.length, wn.__recipeSearch], [[600], 1, true], 'the row is changed and the recipe is not');
};
