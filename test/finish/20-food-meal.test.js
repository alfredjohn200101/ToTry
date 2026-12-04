// "Add food" under Breakfast used to log to whatever meal the clock said. The meal tapped is now remembered
// (window.__addMeal) and currentMealSlot() returns it, so every way of logging has to ask that one function.
module.exports = H => {
  H.section('the meal you tapped is the meal it goes to');
  const at = h => class extends Date { getHours(){ return h; } };
  const slot = (win, h) => H.load(['currentMealSlot'], { window:win, Date:at(h) }).currentMealSlot();
  H.eq([slot({}, 8), slot({}, 12), slot({}, 17), slot({}, 23)], ['breakfast','lunch','dinner','snack'], 'with no meal tapped, the clock decides');
  H.eq(slot({ __addMeal:'breakfast' }, 17), 'breakfast', '"Add food" under Breakfast at 5pm is Breakfast');

  // Every function that files food under a meal, run or read: none of them may keep a clock of its own.
  const loggers = ['openServingModal','quickAddLog','openQuickAdd','_pmLog','logEstimatedMeal','logSavedMeal','quickLogSearchFood','quickLogRecent','logRecipeAsMeal'];
  const clocked = src => /getHours\(\)/.test(src);
  loggers.forEach(n => {
    const src = H.code(H.extractFn(n));
    H.ok(!clocked(src), n + ' does not read the clock for itself');
    if(n !== 'quickAddLog') H.ok(/currentMealSlot\(\)/.test(src), n + ' asks currentMealSlot()');
  });
  H.ok(clocked("const meal = new Date().getHours() < 11 ? 'breakfast' : 'lunch'"), 'CALIBRATION: a private clock would be seen');

  // Every path that logs without a sheet of its own, run: one tap at 5pm, with Breakfast chosen.
  const drive = (fn, args, stores, picked) => {
    const db = Object.assign({ totry_nutlog:{} }, stores), said = [];
    const F = H.load([fn, 'currentMealSlot','nutAdded','nutMealWord','_quickServing','nutPick'], {
      window:{ __addMeal:picked, __pendingMeal:{ name:'Curry and rice', items:[], total:{ cal:640 } } }, Date:at(17),
      _photoMeal:{ items:[{ food:'Rice', cal:200, mult:1 }] }, closeOpenSheets(){}, NUTRIENTS:['cal','pro','carb','fat'],
      ls:(k, v) => v === undefined ? (db[k] || null) : (db[k] = v), nutDayKey:() => 'D', nutGentle:() => false,
      haptic(){}, renderNutritionLog(){}, rememberRecentFood(){}, _pruneNutLog(){}, autoTickHabits(){}, nutStampFor:() => 'now',
      document:{ getElementById:() => null, querySelectorAll:() => [] }, askText:async () => '1',
      showToast:(a, b) => said.push(a + ' | ' + b) });
    return Promise.resolve(F[fn](...args)).then(() => ({ rows:db.totry_nutlog.D || [], said, db }));
  };
  const oats = { name:'Oats', cal:320, pro:12, carb:50, fat:6 };
  const cases = [
    ['quickLogRecent', ['Oats'], { totry_recent_foods:[oats] }],
    ['quickLogSearchFood', [oats], {}],
    ['logSavedMeal', [7], { totry_saved_meals:[{ id:7, name:'Usual', items:[oats, oats] }] }],
    ['logRecipeAsMeal', [0, 1], { totry_recipes:[{ name:'Chilli', servings:4, ingredients:[{ name:'mince', cal:400, pro:40 }] }] }],
    ['logEstimatedMeal', [], {}],
    ['_pmLog', [], {}],
  ];
  cases.forEach(([fn, args, stores]) => {
    H.defer(drive(fn, args, JSON.parse(JSON.stringify(stores)), 'breakfast').then(r => {
      H.ok(r.rows.length > 0 && r.rows.every(x => x.meal === 'breakfast'), fn + ' files it under the meal tapped (' + r.rows.map(x => x.meal).join(',') + ')');
      H.ok(/^Added to Breakfast \| /.test(r.said[0] || ''), fn + ' says where it went: ' + r.said[0]);
    }));
    H.defer(drive(fn, args, JSON.parse(JSON.stringify(stores)), null).then(r =>
      H.ok(r.rows.length > 0 && r.rows.every(x => x.meal === 'dinner'), 'CALIBRATION: with nothing tapped, ' + fn + ' at 5pm is dinner')));
  });
  H.defer(drive('logRecipeAsMeal', [0, 1], { totry_recipes:[{ name:'Chilli', servings:4, ingredients:[{ name:'mince', cal:400, pro:40 }] }] }, null)
    .then(r => H.eq([r.rows[0].cal, r.rows[0].pro], [100, 10], 'one tap on a recipe is one serving of it')));

  H.section('the line under the search bar says where food will go, and lets go of it');
  const line = (win, typed) => {
    const els = { 'nut-adding':{ innerHTML:'' }, 'nut-search-in':{ value:typed || '' } };
    H.load(['nutAddingRender','nutMealWord','currentMealSlot','_escFew'], { window:win, Date:at(17), nutIsToday:() => true, nutDayLabel:() => '',
      document:{ getElementById:id => els[id] || null } }).nutAddingRender();
    return els['nut-adding'].innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  };
  H.eq(line({ __addMeal:'breakfast', __addMealAt:Date.now() }), 'Adding to Breakfast Done', 'a chosen meal is named, with a way to be done');
  H.eq(line({}), '', 'nothing chosen and nothing typed: no line');
  H.eq(line({}, 'curry'), 'Adding to Dinner Done', 'typing with no meal chosen still says which meal it is for');
  const old = { __addMeal:'breakfast', __addMealAt:Date.now() - 11 * 60000 };
  H.eq([line(old), old.__addMeal], ['', null], 'ten quiet minutes later the choice and the words are both gone');
  H.ok(/onclick: "nutAddFood\('" \+ meal \+ "'\)"/.test(H.code(H.extractFn('renderNutritionLog'))), '"Add food" in each meal of the diary calls it');
  H.ok(['nutShiftDay','nutGoToday','nutPickDay'].every(n => /__addMeal = null/.test(H.extractFn(n))), 'and looking at another day lets go of it too');
};
