// Three lists of the same idea (recents, saved meals, chips) became one, ranked for the meal, and search looks in it first.
module.exports = H => {
  H.section('Yours: one list, the likeliest for this meal first');
  const DAY = 86400000, now = Date.now();
  const food = (name, hits, o) => Object.assign({ name, cal:300, pro:10, count:Object.values(hits).reduce((a,b) => a+b, 0), lastAt:now - DAY, mealHits:hits }, o);
  const db = {
    totry_recent_foods:[ food('Oats and milk', { breakfast:60 }), food('Mums lamb curry', { dinner:9 }), food('Gyros plate', { dinner:3 }),
      food('Greek yoghurt', { breakfast:20, snack:5 }, { fav:true }), food('Banana', { snack:12 }), food('Chilli', { dinner:4 }) ],
    totry_saved_meals:[{ id:71, name:'Usual breakfast', items:[{ name:'Eggs', cal:140 }, { name:'Toast', cal:180 }], count:15, lastAt:now - DAY, mealHits:{ breakfast:15 } }],
    totry_recipes:[{ name:'Chilli', servings:4, ingredients:[{ name:'mince', cal:800, pro:80 }] }],
    totry_nutlog:{ 'a':[{ name:'Chilli', meal:'dinner', ts:new Date(now - 2 * DAY).toISOString() }] },
  };
  const names = ['_yoursItems','_yoursRow','_yoursMatches','_quickServing','nutPick','iosRow','_jsCode','_escFew','svgIcon'];
  const load = (slot, gentle, store) => H.load(names, { ls:k => (store || db)[k] || null, NUTRIENTS:['cal','pro','carb','fat'],
    nutGentle:() => !!gentle, currentMealSlot:() => slot });
  const top = slot => load(slot)._yoursItems(slot).slice(0, 3).map(x => x.name);
  H.ok(['Oats and milk','Usual breakfast','Greek yoghurt'].every(n => top('breakfast').includes(n)),
    'breakfast offers breakfasts: ' + top('breakfast').join(', '));
  H.ok(top('dinner')[0] === 'Mums lamb curry' && !top('dinner').includes('Oats and milk'),
    'sixty breakfasts of oats do not lead dinner: ' + top('dinner').join(', '));
  const all = load('dinner')._yoursItems('dinner');
  H.eq(all.filter(x => x.name === 'Chilli').map(x => x.kind), ['recipe'], 'a recipe and the recent row it left behind are one row, the recipe');
  H.eq(all.find(x => x.kind === 'recipe').cal, 200, 'a recipe shows one serving, not the pot');
  H.eq(load('dinner', false, {})._yoursItems('dinner'), [], 'somebody new has no Yours, and nothing stands in for it');

  H.section('search looks in what you already eat');
  const find = q => load('dinner')._yoursMatches(q).map(x => x.kind + ':' + x.name);
  H.eq(find('curry'), ['food:Mums lamb curry'], 'a food logged before is found by any word in it');
  H.eq(find("mum's curry"), ['food:Mums lamb curry'], 'with or without the apostrophe');
  H.eq(find('toast'), ['meal:Usual breakfast'], 'a saved meal is found by what is in it');
  H.eq(find('chilli'), ['recipe:Chilli'], 'a recipe is found by name');
  H.eq(find('salmon'), [], 'CALIBRATION: something never eaten matches nothing');
  const sf = H.code(H.extractFn('searchFood')), ta = H.code(H.extractFn('nutSearchTypeahead'));
  H.ok((sf.match(/_paintYoursMatches\(/g) || []).length === 2 && sf.lastIndexOf('_paintYoursMatches(') < sf.indexOf('Search the web for'),
    'the full search paints them twice: at once, and again above whatever the databases say');
  H.ok(ta.indexOf('_paintYoursMatches(') > 0 && ta.indexOf('_paintYoursMatches(') < ta.indexOf('_makeFoodResultRow(f)'), 'and they lead as you type');
  H.ok(/if\(window\.__nutSeq !== _seq\) return;/.test(sf) && /__nutSeq/.test(ta), 'a search that is no longer wanted does not repaint');

  H.section('hide numbers holds on every Yours row');
  const row = gentle => load('dinner', gentle)._yoursItems('dinner').map(x => load('dinner', gentle)._yoursRow(x, true)).join('');
  const figure = /\b\d+ cal\b|\bP \d/;
  H.ok(figure.test(row(false)), 'CALIBRATION: with numbers on, the rows carry figures');
  H.ok(!figure.test(row(true)) && /Mums lamb curry/.test(row(true)), 'with numbers off, the food is still named and no figure is');

  const els = {};
  const recipeSheet = gentle => { let out = '';
    const mk = () => ({ style:{}, innerHTML:'', appendChild(c){ this.innerHTML += c.innerHTML; } });
    els['recipe-ingredients'] = mk(); els['recipe-totals'] = mk(); els['recipe-servings'] = { value:'2' };
    const L = H.load(['openRecipeBuilder','renderRecipeIngredients','_escFew','plural','svgIcon'], { ls:k => db[k] || null, nutGentle:() => gentle,
      document:{ createElement:mk, getElementById:id => els[id], body:{ appendChild(m){ out = m.innerHTML; } } },
      window:{ __editingRecipe:db.totry_recipes[0] } });
    L.openRecipeBuilder(); L.renderRecipeIngredients();
    return out + els['recipe-ingredients'].innerHTML + els['recipe-totals'].innerHTML; };
  const rFig = /\d+ ?k?cal\b|\d+g protein|\bP ?\d/;
  H.ok(rFig.test(recipeSheet(false)), 'CALIBRATION: the recipe list and its ingredients carry figures with numbers on');
  H.ok(!rFig.test(recipeSheet(true)) && /Chilli/.test(recipeSheet(true)), 'and none with numbers off');

  // Tapping the name opens the amount sheet, which printed the calories the row had just held back.
  const amount = gentle => {
    const made = {}, on = new Set();
    const el = id => made[id] = made[id] || { style:{}, value:'1', textContent:'', innerHTML:'', appendChild(){},
      classList:{ add:c => on.add(id + '.' + c), toggle:(c, v) => v && on.add(id + '.' + c), remove(){} } };
    H.load(['openServingModal'], { currentFood:null, window:{}, nutGentle:() => gentle, applyFoodOverride(){}, selectMealChip(){}, currentMealSlot:() => 'lunch',
      updateServingPreview(){}, document:{ getElementById:el, createElement:() => ({}) } }).openServingModal({ name:'Oats', brand:'', servings:[{ name:'1 bowl', cal:300 }] });
    return [on.has('serving-modal.open'), on.has('serving-modal.no-nums')];
  };
  H.eq([amount(true), amount(false)], [[true, true], [true, false]], 'the amount sheet opens with no figures only when numbers are off');
  const hide = (H.html.match(/^\.no-nums [^{]*\{display:none !important\}/m) || [''])[0];
  const sm = H.html.slice(H.html.indexOf('id="serving-modal"')), smEnd = sm.slice(0, sm.indexOf('addFoodToLog()'));
  H.ok(['.macro-grid','#sm-micros-preview','#sm-fix-open'].every(x => hide.includes(x)) && /class="macro-grid"[^]*id="sm-cal"[^]*id="sm-fat"/.test(smEnd),
    'and that hides every figure on it: calories, the macros, the micros, and the way in to correct them');

  H.section('the diary is right after the log bar');
  const shell = H.html.slice(H.html.indexOf('id="tab-nourish"'));
  const pos = id => shell.indexOf('id="' + id + '"');
  H.ok(pos('nut-search-in') < pos('nut-adding') && pos('nut-adding') < pos('nut-search-results') && pos('nut-search-results') < pos('nut-yours') && pos('nut-yours') < pos('nut-log-list'),
    'search, where it goes, results, Yours, then the day');
  H.ok(['nut-recent-foods','nut-saved-meals','nut-quick-foods'].every(id => !H.html.includes(id)), 'and the three old lists are gone, with nothing still reaching for them');
  H.ok(/all\.slice\(0,3\)/.test(H.extractFn('renderYours')), 'three rows at most, the rest behind See all');
};
