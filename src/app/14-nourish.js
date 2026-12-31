// A MICRO SHOWN AND THEN DROPPED. `searchFoodWeb` mapped the model's reply with `cal`/`pro`/`carb`/
// `fat` through Math.round and wrote `fiber`/`sugar`/`sodium` RAW beside them — and a model commonly
// quotes its numbers ("fiber":"10"). The serving sheet's `currentFood.fiber > 0` coerces, so the
// person was SHOWN "Fibre 10g"; `addFood`'s `typeof currentFood[k] === 'number'` guard does not, so
// the diary row was written without it. Measured: shown 10g, counted 0, day total 8.5 against a
// true 18.5 — and `nourishmentScore` then told them fibre was where the day was light, about the
// fibre it had displayed one tap earlier. Nothing was broken on screen, which is why no check saw it.
// Returns a finite, non-negative number or 0, so "N/A" and null cannot become NaN in a total.
function _microNum(v){
  const n = Number(v);
  return (Number.isFinite(n) && n > 0) ? Math.round(n * 10) / 10 : 0;
}
// ── NUTRITION ─────────────────────────────────────────────────
// ── THIRD-PARTY CREDENTIALS LIVE ON THE SERVER, NOT HERE ─────────────────────────────────────────
// index.html is one public file on GitHub Pages, so anything in it is readable by anyone who views
// source. Three credentials used to sit in it, and the worst was FS_SECRET — a FatSecret OAuth CLIENT
// SECRET, base64'd into a client-credentials exchange performed in the browser. A client secret is the
// app's own identity, not a read-only key: publishing it lets anyone act as this app. ESV_API_KEY and
// USDA_DEFAULT_KEY were the same mistake with smaller blast radii (revocation, and quota theft).
//
// All three now come from the `key-proxy` edge function (supabase/functions/key-proxy), which holds
// them as Supabase secrets. Each caller degrades gracefully when the function is not deployed, so
// nothing here breaks while it is being set up — see the note at each call site.
async function keyProxy(payload, ms){
  try{
    if(!sb || !sb.functions) return null;
    // AND IT HAD NO TIMEOUT OF ITS OWN. sb.functions.invoke() is a fetch the app does not own, so on a
    // stalled connection it never settles — and esvPassage awaits THIS before it reaches the _fetchT
    // v567 added, so the Bible reader still hung forever on "Loading" for every Christian (ESV is the
    // picker's `selected` default) while the three keyless mirrors below it, which would have answered
    // instantly, were never tried: the chain never got past step one. The invoke cannot be aborted from
    // here, but the app can stop waiting on it, which is what the fallbacks need.
    const { data, error } = await Promise.race([
      sb.functions.invoke('key-proxy', { body: payload }),
      new Promise(function(res){ setTimeout(function(){ res({ data:null, error:'timeout' }); }, ms || 8000); })
    ]);
    if(error || !data || data.error) return null;
    return data;
  }catch(_){ return null; }
}
// FatSecret is searched THROUGH key-proxy, never from here.
// Their REST API sends no Access-Control-Allow-Origin header, and the Authorization header this call
// needs forces a preflight, so a browser request to it is blocked 100% of the time — measured against
// the live API on 2 Sep 2026. This used to run in the browser: every debounced keystroke-search paid
// for a key-proxy token exchange and then a request that could not succeed, and sw.js turned the
// failure into a `503 {"error":"offline"}` in the console. It never once returned a food.
// The token no longer comes to the client at all — the search runs inside the function that holds it.
// If key-proxy has not yet been redeployed with the fatsecret_search provider it answers "unknown
// provider", keyProxy() returns null, and this returns [] exactly as it always did on failure:
// searchFood() carries on with USDA, OpenFoodFacts and Nutritionix, which is a quieter result list,
// not a broken search.
// WHY THE FOOD PROVIDERS GET 6s AND A SCRIPTURE READER GETS 9s.
// These four are not one request with three spares — they are fallbacks for each other, tried in
// turn until one answers. So cutting a slow provider off early does not cost the person their
// result; it hands them to the next provider, which is often faster than finishing the wait. A
// reader has no such alternative (its fallback is a smaller bundled text), which is why it waits
// longer. And common foods are answered from the local table before any of this runs at all.
async function searchFatSecret(query){
  const d=await keyProxy({provider:'fatsecret_search', q:query, max_results:8}, 6000);
  const foods=d&&d.foods&&d.foods.food;
  if(!foods)return[];
  return(Array.isArray(foods)?foods:[foods]).map(f=>({
    id:f.food_id,name:f.food_name,brand:f.brand_name||'',
    cal:parseFloat(f.food_description?.match(/Calories:\s*([\d.]+)/)?.[1]||0),
    pro:parseFloat(f.food_description?.match(/Protein:\s*([\d.]+)/)?.[1]||0),
    carb:parseFloat(f.food_description?.match(/Carbs:\s*([\d.]+)/)?.[1]||0),
    fat:parseFloat(f.food_description?.match(/Fat:\s*([\d.]+)/)?.[1]||0),
    source:'FatSecret',
    servings:[{name:'Per serving',cal:parseFloat(f.food_description?.match(/Calories:\s*([\d.]+)/)?.[1]||0),pro:parseFloat(f.food_description?.match(/Protein:\s*([\d.]+)/)?.[1]||0),carb:parseFloat(f.food_description?.match(/Carbs:\s*([\d.]+)/)?.[1]||0),fat:parseFloat(f.food_description?.match(/Fat:\s*([\d.]+)/)?.[1]||0)}]
  }));
}
async function searchOFF(query){
  try{
    // Use the Australian Open Food Facts endpoint so AU products (Woolworths/Coles/local brands)
    // rank first — closer to how Aussie nutrition apps behave. Also pull countries_tags so we can
    // flag AU items for ranking in the merge step.
    const r=await _fetchT('https://au.openfoodfacts.org/cgi/search.pl?search_terms='+encodeURIComponent(query)+'&action=process&json=1&page_size=8&fields=code,product_name,brands,nutriments,serving_size,countries_tags',6000,{headers:{'User-Agent':'ToTry-App/1.0 (AU)'}});
    if(r.ok){const d=await r.json();
      return(d.products||[]).filter(p=>p.product_name&&p.nutriments).map(p=>{
        const n = p.nutriments;
        // Grams per serving from the product (e.g. "80g"). Needed to scale honestly.
        const servingG = parseFloat(n.serving_quantity || p.serving_quantity || (p.serving_size ? (p.serving_size.match(/([\d.]+)\s*(g|ml)/i)||[])[1] : 0)) || 0;
        // ALWAYS compute a clean per-100g base: prefer _100g; if only _serving exists, derive it
        // from the serving grams. This stops the per-serving/per-100 mixing that gave wrong macros.
        const per100 = (base) => {
          const v100 = n[base+'_100g'];
          if(v100 != null && v100 !== '' && !isNaN(v100) && Number(v100) !== 0) return Number(v100);
          const vServ = n[base+'_serving'];
          if(vServ != null && vServ !== '' && !isNaN(vServ) && servingG > 0) return Number(vServ) * 100 / servingG;
          return Number(v100) || 0;
        };
        let cal100 = per100('energy-kcal');
        if(!cal100){ const ej = per100('energy'); if(ej) cal100 = ej/4.184; }
        cal100 = Math.round(cal100);
        const pro100 = Math.round(per100('proteins')*10)/10;
        const carb100 = Math.round(per100('carbohydrates')*10)/10;
        const fat100 = Math.round(per100('fat')*10)/10;
        // Open Food Facts reports these on most packaged products and the app was reading none of
        // them, so a barcode scan produced a food with four macros while the label in your hand
        // listed fibre, sugars and salt. Sodium comes in GRAMS per 100g in OFF's schema and the rest
        // of this app counts milligrams — the ×1000 is the whole difference between 0.6mg and 600mg.
        const _off100 = {
          fiber:   Math.round(per100('fiber') * 10) / 10,
          sugar:   Math.round(per100('sugars') * 10) / 10,
          sat_fat: Math.round(per100('saturated-fat') * 10) / 10,
          sodium:  Math.round((per100('sodium') || (per100('salt') / 2.5)) * 1000)
        };
        const isAU = Array.isArray(p.countries_tags) && p.countries_tags.some(t=>/australia/i.test(t));
        // Build servings: the product's real serving FIRST (correctly scaled), then 100g. Every
        // serving carries its own correctly-scaled macros so the modal never mis-scales.
        const scaleTo = (g) => Object.assign(
          { cal: Math.round(cal100*g/100), pro: Math.round(pro100*g/100*10)/10,
            carb: Math.round(carb100*g/100*10)/10, fat: Math.round(fat100*g/100*10)/10 },
          nutPick(_off100, g/100));
        const servings = [];
        // scaleTo already carries all eight nutrients; naming four of them here threw the other four
        // away one line after they were computed, so a scanned packet still reached the diary with
        // four macros and the label in the person's hand listed fibre, sugars and salt.
        if(servingG > 0){ servings.push(Object.assign({ name: p.serving_size || (servingG+'g'), gramsEquiv:servingG }, scaleTo(servingG))); }
        servings.push(Object.assign({ name:'100g', gramsEquiv:100, cal:cal100, pro:pro100, carb:carb100, fat:fat100 }, nutPick(_off100)));
        return {
          id: 'off_'+p.code,
          name: p.product_name,
          brand: p.brands||'',
          per100: true,
          cal: cal100, pro: pro100, carb: carb100, fat: fat100,
          _au: isAU,
          fiber: Math.round(per100('fiber')*10)/10,
          sugar: Math.round(per100('sugars')*10)/10,
          sodium: Math.round(per100('sodium')*1000),
          sat_fat: Math.round(per100('saturated-fat')*10)/10,
          calcium: Math.round(per100('calcium')*1000),
          iron: Math.round(per100('iron')*1000*10)/10,
          potassium: Math.round(per100('potassium')*1000),
          vit_c: Math.round(per100('vitamin-c')*1000*10)/10,
          source: 'Open Food Facts',
          servings
        };
      });
    }
  }catch(e){}return[];
}

// USDA FoodData Central — 380,000 government-verified whole foods + branded products.
// 1000 requests/hour with this key. Users can override via Settings.
// No default key any more — it shipped in this public file, where a FoodData Central key can be lifted
// and its 1,000-requests-an-hour quota spent by anyone. Order of preference: the key-proxy edge
// function, then a key the person entered themselves in Settings. If neither is available searchUSDA
// returns nothing and searchFood() carries on with its other three sources. A FoodData Central key is
// free and issued instantly at api.data.gov, which is the two-minute workaround.
function getUSDAKey(){ return ls('totry_usda_key') || null; }
async function searchUSDA(query){
  try{
    const key = getUSDAKey();
    // USDA FoodData Central holds ~1.9 MILLION branded products against only ~8k generic
    // Foundation/SR-Legacy whole foods. Asking for them together (dataType=Foundation,SR Legacy,
    // Branded) let branded drown everything — searching "chicken breast" returned nothing but
    // supermarket packets from Tyson and Giant Eagle, and the real food never even reached the
    // ranker. Ask SEPARATELY so the actual whole food always gets a seat at the table.
    const call = async (dataType, pageSize) => {
      // Through the proxy when it is available, so no key is needed on the device at all. dataType and
      // pageSize are passed through because the two separate calls below are deliberate.
      // call() must return an ARRAY — the direct path below returns d.foods||[] and both results are
      // .map()'d straight after. Returning the raw proxy object (or null) here would throw on the very
      // next line, which is the kind of thing that parses cleanly and dies only when someone searches.
      const _p = await keyProxy({ provider:'usda', query, dataType, pageSize });
      if(_p) return Array.isArray(_p.foods) ? _p.foods : [];
      if(!key) return [];
      const r = await _fetchT('https://api.nal.usda.gov/fdc/v1/foods/search?api_key=' + key +
        '&query=' + encodeURIComponent(query) +
        '&dataType=' + encodeURIComponent(dataType) +
        '&pageSize=' + pageSize, 6000);
      if(!r.ok){
        if(r.status === 429){ console.warn('[usda] rate-limited (DEMO_KEY)'); }
        return [];
      }
      const d = await r.json();
      return d.foods || [];
    };
    const [genericFoods, brandedFoods] = await Promise.all([
      call('Foundation,SR Legacy', 6).catch(()=>[]),
      call('Branded', 4).catch(()=>[])
    ]);
    // Tag the real foods so ranking can let them compete with same-named branded packets.
    const foods = [...genericFoods.map(f => Object.assign(f, {__generic:true})), ...brandedFoods];
    // .filter(Boolean) because the mapper returns null for a record with no calorie figure — see
    // the note at that return. Without it a null reaches the ranker and every consumer of a result.
    return foods.map(f => {
      // USDA gives nutrients as an array we need to parse
      const n = {cal: 0, pro: 0, carb: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0,
                 // Vitamins
                 vit_a: 0, vit_c: 0, vit_d: 0, vit_e: 0, vit_k: 0,
                 b1: 0, b2: 0, b3: 0, b6: 0, b9: 0, b12: 0,
                 // Minerals
                 calcium: 0, iron: 0, magnesium: 0, phosphorus: 0,
                 potassium: 0, zinc: 0, selenium: 0, copper: 0,
                 // Fat breakdown
                 sat_fat: 0, cholesterol: 0};
      // `n` is pre-zeroed above, so a VALUE of 0 cannot tell "USDA said zero" from "USDA said
      // nothing" — which is why the calorie guard below needs a flag rather than a comparison.
      // (The same pre-zeroing means every unreported micro leaves here as a confident 0 rather than
      // absent, which is the opposite of the rule nutPick keeps. Wider than this fix; not changed
      // blind, because every consumer of a USDA result currently reads those zeros.)
      let _sawKcal = false, _kj = 0;
      (f.foodNutrients || []).forEach(fn => {
        const name = (fn.nutrientName || '').toLowerCase();
        const val = fn.value || 0;
        const unit = (fn.unitName || '').toLowerCase();
        
        if(name.includes('energy') && (unit === 'kcal' || name.includes('kcal'))){ n.cal = Math.round(val); _sawKcal = true; }
        // KILOJOULES ARE STILL CALORIES. Remembered rather than used, so a record carrying BOTH
        // always takes the kcal figure; this only rescues one that carries kJ alone, which would
        // otherwise be dropped by the guard below as having no calorie figure at all. The same
        // conversion the Open Food Facts path already does one screen up — one source's unit choice
        // should not decide whether a food is searchable.
        else if(name.includes('energy') && unit === 'kj'){ _kj = val; }
        else if(name === 'protein') n.pro = Math.round(val * 10) / 10;
        else if(name.includes('carbohydrate, by difference')) n.carb = Math.round(val * 10) / 10;
        else if(name.includes('total lipid') || name === 'fat') n.fat = Math.round(val * 10) / 10;
        // Macros expansion
        else if(name.includes('fiber, total dietary')) n.fiber = Math.round(val * 10) / 10;
        else if(name.includes('sugars, total') || name === 'total sugars') n.sugar = Math.round(val * 10) / 10;
        else if(name === 'sodium, na') n.sodium = Math.round(val);
        else if(name.includes('fatty acids, total saturated')) n.sat_fat = Math.round(val * 10) / 10;
        else if(name === 'cholesterol') n.cholesterol = Math.round(val);
        // Vitamins (USDA returns these in mcg or mg — we store in standard unit; display layer formats)
        else if(name.includes('vitamin a, rae')) n.vit_a = Math.round(val);
        else if(name.includes('vitamin c')) n.vit_c = Math.round(val * 10) / 10;
        else if(name.includes('vitamin d (d2 + d3)')) n.vit_d = Math.round(val * 10) / 10;
        else if(name.includes('vitamin e (alpha-tocopherol)')) n.vit_e = Math.round(val * 10) / 10;
        else if(name.includes('vitamin k (phylloquinone)')) n.vit_k = Math.round(val * 10) / 10;
        else if(name === 'thiamin') n.b1 = Math.round(val * 100) / 100;
        else if(name === 'riboflavin') n.b2 = Math.round(val * 100) / 100;
        else if(name === 'niacin') n.b3 = Math.round(val * 10) / 10;
        else if(name === 'vitamin b-6') n.b6 = Math.round(val * 100) / 100;
        else if(name === 'folate, total' || name === 'folate, dfe') n.b9 = Math.round(val);
        else if(name === 'vitamin b-12') n.b12 = Math.round(val * 100) / 100;
        // Minerals
        else if(name === 'calcium, ca') n.calcium = Math.round(val);
        else if(name === 'iron, fe') n.iron = Math.round(val * 10) / 10;
        else if(name === 'magnesium, mg') n.magnesium = Math.round(val);
        else if(name === 'phosphorus, p') n.phosphorus = Math.round(val);
        else if(name === 'potassium, k') n.potassium = Math.round(val);
        else if(name === 'zinc, zn') n.zinc = Math.round(val * 10) / 10;
        else if(name === 'selenium, se') n.selenium = Math.round(val * 10) / 10;
        else if(name === 'copper, cu') n.copper = Math.round(val * 100) / 100;
      });
      // USDA values are per 100g for Foundation/SR, varying for Branded
      const isBranded = f.dataType === 'Branded';
      // ALWAYS "100g". FDC's search endpoint returns foodNutrients per 100g for Branded foods exactly as
      // it does for Foundation/SR — the identical n.cal/n.pro/n.carb/n.fat values were simply LABELLED
      // with the product's own servingSize, so a 30g bar showed 100g of calories, roughly 2-3x over. The
      // raw unit code came through too, so real labels read "50 GRM" and "46 MG". One set of numbers
      // cannot be both per 100g and per serving; the numbers were right and the label was wrong.
      // The serving size is kept as a separate, correctly-scaled option below rather than thrown away.
      const servingLabel = '100g';
      const _brandServing = (isBranded && f.servingSize > 0 && /^(g|grm|gram|grams)$/i.test(String(f.servingSizeUnit||'g')))
        ? { name: Math.round(f.servingSize) + 'g serving',
            cal: Math.round(n.cal * f.servingSize / 100),
            pro: +(n.pro * f.servingSize / 100).toFixed(1),
            carb: +(n.carb * f.servingSize / 100).toFixed(1),
            fat: +(n.fat * f.servingSize / 100).toFixed(1) }
        : null;
      const name = f.description || f.lowercaseDescription || 'USDA food';
      const brand = f.brandOwner || f.brandName || '';
      // A FOOD WITH NO CALORIE FIGURE IS NOT A FOOD THIS APP CAN LOG.
      // _sawKcal is set ONLY when USDA supplied an energy nutrient in kcal, so false here means the
      // record has none at all — not that the food is calorie-free. Measured through the
      // app's own key-proxy on 30 Sep 2026: Foundation's top match for "chicken breast" is
      // "Lunchmeat, chicken breast, sliced", whose foodNutrients contain NO energy nutrient of any
      // kind. It reached the list as an ordinary result and one tap put 0 calories into the diary
      // against a name a person would absolutely believe — and the day's target, deficit and every
      // aggregate downstream went quietly wrong with it. (An auditor reported this shape earlier and
      // could not verify it, because DEMO_KEY was answering 429. Through the proxy it reproduces.)
      //
      // A genuinely calorie-free food is NOT caught by this: water and black coffee carry an energy
      // nutrient whose value IS 0, so the flag is set and the record stands.
      if(!_sawKcal && _kj > 0){ n.cal = Math.round(_kj / 4.184); _sawKcal = true; }
      if(!_sawKcal) return null;
      return {
        id: 'usda_' + f.fdcId,
        name: name.length > 80 ? name.slice(0, 80) + '...' : name,
        brand: brand,
        cal: n.cal,
        pro: n.pro,
        carb: n.carb,
        fat: n.fat,
        // Full micros carried through
        fiber: n.fiber, sugar: n.sugar, sodium: n.sodium,
        sat_fat: n.sat_fat, cholesterol: n.cholesterol,
        vit_a: n.vit_a, vit_c: n.vit_c, vit_d: n.vit_d, vit_e: n.vit_e, vit_k: n.vit_k,
        b1: n.b1, b2: n.b2, b3: n.b3, b6: n.b6, b9: n.b9, b12: n.b12,
        calcium: n.calcium, iron: n.iron, magnesium: n.magnesium, phosphorus: n.phosphorus,
        potassium: n.potassium, zinc: n.zinc, selenium: n.selenium, copper: n.copper,
        source: 'USDA',
        __generic: !!f.__generic,   // a real whole food, not a branded packet — ranking uses this
        per100: true,   // these figures are per 100g — openServingModal's micro maths depends on knowing
        // n holds all twenty-seven nutrients — the adapter's own comment says "Full micros carried
        // through" — and this rebuilt the serving from four of them, so everything downstream that
        // reads servings[0] (which is every log path) got macros and nothing else.
        servings: [Object.assign({name: servingLabel}, nutPick(n))]
                    .concat(_brandServing ? [_brandServing] : [])
      };
    }).filter(Boolean);
  }catch(e){ console.warn('[usda] search failed:', e); return []; }
}
// Nutritionix — strong for branded + restaurant items USDA/OFF miss. Uses the public
// instant-search endpoint. Keys are optional (works app-wide via the proxy if set);
// without keys this simply returns [] and the other three sources cover it.
async function searchNutritionix(query){
  try{
    const appId = ls('totry_nutritionix_id'); const appKey = ls('totry_nutritionix_key');
    if(!appId || !appKey) return []; // optional source; silent if not configured
    const r = await _fetchT('https://trackapi.nutritionix.com/v2/search/instant?query=' + encodeURIComponent(query), 6000, {
      headers: { 'x-app-id': appId, 'x-app-key': appKey }
    });
    if(!r.ok) return [];
    const d = await r.json();
    const branded = (d.branded || []).slice(0, 6).map(b => ({
      name: b.food_name,
      brand: b.brand_name || 'Nutritionix',
      cal: Math.round(b.nf_calories || 0),
      pro: 0, carb: 0, fat: 0, // instant endpoint is calorie-only; serving modal lets them refine
      servings: [{ name: (b.serving_qty || 1) + ' ' + (b.serving_unit || 'serving'), cal: Math.round(b.nf_calories || 0), pro: 0, carb: 0, fat: 0 }],
      source: 'Nutritionix'
    }));
    return branded;
  }catch(_){ return []; }
}

// ── VOICE LOG ── say the meal, the app searches it. Falls back to keyboard dictation.
function startVoiceLog(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const input = document.getElementById('nut-search-in');
  // iOS exposes webkitSpeechRecognition but it does NOT actually work in a installed PWA / standalone
  // Safari (it appears to listen, then fails or does nothing — confusing). So on iOS we always route
  // to keyboard dictation, which is the reliable path. Only use in-app SR off iOS (e.g. Android Chrome).
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if(!SR || isIOS){
    if(input){ input.focus(); input.setAttribute('enterkeyhint','search'); }
    showToast('Use your keyboard\u2019s mic', 'Tap the \ud83c\udfa4 on your iPhone keyboard to speak your meal \u2014 it types straight into the box. (In-app voice isn\u2019t supported on iPhone.)');
    return;
  }
  try{
    const rec = new SR();
    rec.lang = 'en-AU'; rec.interimResults = false; rec.maxAlternatives = 1;
    showToast('Listening\u2026', 'Say what you ate \u2014 e.g. \u201ctwo eggs and a banana\u201d');
    haptic('tap');
    rec.onresult = ev => {
      const t = ev.results[0][0].transcript;
      if(input) input.value = t;
      searchFood(t);
      if(typeof logEvent === 'function') logEvent('voice_log');
    };
    rec.onerror = () => { if(input) input.focus(); showToast('Didn\u2019t catch that', 'Try again, or tap the mic on your keyboard.'); };
    rec.start();
  }catch(_){ if(input) input.focus(); }
}

// ── WAITING, HONESTLY ──────────────────────────────────────────────────────────────────────────
// Alfy stood in a shop with a gyros open plate, photographed it, typed it in, and watched a pulsing
// line for a minute and a half on 17% battery and two bars. Nothing was broken that a console would
// show: the call had a ceiling and would have ended. But a silent pulse with no elapsed time, no way
// to stop, and no way to just log the meal is indistinguishable from a dead app — so he gave up
// before it ever answered, and his lunch went unlogged.
//
// Three things a person is owed while they wait, and every food path uses these two helpers to give
// them: proof it is still alive (a ticking count), a way out that logs the meal anyway (manual entry
// is one tap, not a fallback after failure), and an ending that says what happened in plain words.
// Nothing here is any use where he cannot see it. The results area sits ~180px BELOW the fold on a
// 414x896 phone, so tapping search moved nothing on screen: the spinner, the answer and the failure
// all rendered off the bottom. That is what "didn't do shit" looked like from his side of the glass.
function _foodReveal(res){
  try{
    if(!res) return;
    const r = res.getBoundingClientRect();
    if(r.top > innerHeight - 120 || r.bottom < 80)
      res.scrollIntoView({block:'center', behavior:'smooth'});
  }catch(_){ }
}

let _foodWaitTimer = null;
function _foodWaitStop(){ if(_foodWaitTimer){ clearInterval(_foodWaitTimer); _foodWaitTimer=null; } }

function foodWorking(res, line){
  if(!res) return;
  _foodWaitStop();
  res.innerHTML =
    '<div style="padding:16px;background:var(--bg3);border-radius:var(--r)">' +
      '<div class="pulsing" style="font-family:var(--font-serif);font-size:var(--t-base);font-style:italic;' +
        'color:var(--tx);line-height:1.45;margin-bottom:10px">' + _escFew(line) + '</div>' +
      '<div id="food-wait-el" style="font-size:var(--t-cap);color:var(--tx3);letter-spacing:.04em;margin-bottom:14px;' +
        'font-variant-numeric:tabular-nums">just a moment</div>' +
      '<button class="btn" onclick="_foodWaitStop();openQuickAdd()" style="width:100%;background:var(--bg2);' +
        'border:1px solid var(--bd);font-size:var(--t-base)">Add it myself instead</button>' +
    '</div>';
  const t0 = Date.now();
  _foodWaitTimer = setInterval(function(){
    const el = document.getElementById('food-wait-el');
    if(!el){ _foodWaitStop(); return; }
    const sec = Math.round((Date.now()-t0)/1000);
    el.textContent = sec < 4  ? 'just a moment'
                   : sec < 10 ? sec + 's · still working'
                   :            sec + 's · slow connection, hold on';
  }, 1000);
  _foodReveal(res);
}

// The ending. Says what happened, offers the same try again, and keeps the manual path — because the
// meal still has to get logged whether or not the model ever cooperates.
function foodTypeItInstead(){
  _foodWaitStop();
  const el = document.getElementById('nut-search-in');
  if(!el) { openQuickAdd(); return; }
  try{ el.scrollIntoView({block:'center', behavior:'smooth'}); }catch(_){ }
  setTimeout(function(){ try{ el.focus(); }catch(_){ } }, 320);
}

// primaryJs/primaryLbl override the default "Add it myself". After a photo fails, the next thing he
// wants is to say what the meal WAS — not to key in calories he does not know. Quick add is the right
// ending for a failed text estimate (he already typed the words); it is the wrong one for a photo.
function foodFailed(res, headline, sub, retryJs, primaryJs, primaryLbl){
  _foodWaitStop();
  if(!res) return;
  res.innerHTML =
    '<div style="padding:16px;background:var(--bg3);border-radius:var(--r)">' +
      '<div style="font-size:var(--t-base);color:var(--tx);line-height:1.5;margin-bottom:5px">' + _escFew(headline) + '</div>' +
      '<div style="font-size:var(--t-sm);color:var(--tx3);line-height:1.55;margin-bottom:14px">' + _escFew(sub) + '</div>' +
      (retryJs ? '<button class="btn" onclick="' + _jsCode(retryJs) + '" style="width:100%;margin-bottom:8px;' +
        'background:var(--bg2);font-size:var(--t-base)">Try again</button>' : '') +
      '<button class="btn primary" onclick="' + _jsCode(primaryJs || 'openQuickAdd()') + '" ' +
        'style="width:100%;font-size:var(--t-base)">' + _escFew(primaryLbl || 'Add it myself') + '</button>' +
    '</div>';
  _foodReveal(res);
}

// ── QUICK ADD ── log calories (+ optional macros) with no food search — MFP's fastest path.
// The rest of the ways in. They were six equal buttons in a row on the main screen, which made every
// one of them look as routine as the two he uses daily. Behind one door they are findable without
// setting the weight of the screen — and the hunger check, which is the thing no calorie app does,
// finally sits with the other ways to answer "I'm about to eat" instead of as a dashed afterthought.
// Open only when they are wanted — and open on their own for anyone who IS using them, so nothing a
// person relies on ever gets hidden behind a tap they do not know to make. The summary line carries
// today's real numbers, so the row is worth reading even while it is closed.
function toggleNutSecondary(){
  const box = document.getElementById('nut-secondary');
  const btn = document.getElementById('nut-secondary-open');
  if(!box || !btn) return;
  const open = box.style.display === 'none';
  box.style.display = open ? '' : 'none';
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if(open) try{ ls('totry_nut_sec_open', true); }catch(_){ }
  else     try{ ls('totry_nut_sec_open', false); }catch(_){ }
}

function syncNutSecondary(){
  const box = document.getElementById('nut-secondary');
  const btn = document.getElementById('nut-secondary-open');
  const sum = document.getElementById('nut-secondary-sum');
  if(!box || !btn || !sum) return;
  const bits = [];
  let inUse = false;
  try{
    // The real getter, not a second reading of the same key: it resolves the day the tab is SHOWING
    // and converts the old cups-based rows. Re-deriving it here is how the two would drift apart.
    const w = (typeof getWaterCount === 'function') ? getWaterCount() : 0;
    if(w > 0){ inUse = true; bits.push((Math.round(w/100)/10) + ' L water'); }
  }catch(_){ }
  try{
    // totry_fast_start is a key NOTHING in this app has ever written. My own check passed because I
    // seeded the key my code reads instead of the one the timer writes — a test proving my assumption
    // to itself. A person 5 hours into a live 16:8 landed on Nourish and read "not tracking these"
    // over a running clock. The real state is totry_fasting.startTs; read it through the app's getter.
    const fs = (typeof getFastingState === 'function') ? getFastingState() : (ls('totry_fasting') || {});
    if(fs && fs.startTs){
      inUse = true;
      const mins = Math.max(0, Math.round((Date.now() - new Date(fs.startTs).getTime()) / 60000));
      bits.push(mins >= 60 ? ('fasting ' + Math.floor(mins/60) + 'h ' + (mins%60) + 'm') : 'fasting');
    }
  }catch(_){ }
  try{
    const cyc = ls('totry_cal_cycling');
    if(cyc && cyc.enabled){ inUse = true; bits.push('cycling on'); }
  }catch(_){ }
  try{
    if(ls('totry_fast_season')){ inUse = true; bits.push('fasting season'); }
  }catch(_){ }
  sum.textContent = bits.length ? bits.join(' · ') : 'not tracking these';
  const remembered = ls('totry_nut_sec_open');
  const open = remembered === true || (remembered !== false && inUse);
  box.style.display = open ? '' : 'none';
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

// The nineteen micronutrient keys. This lived as a `const` inside nourishmentScore(), so any other
// caller that needed to ask "does this day have micro data at all" could not see it — and a guard
// written against it silently evaluated to false. A function declaration hoists; a const does not.
function nutMicroKeys(){
  return ['vit_a','vit_c','vit_d','vit_e','vit_k','b1','b2','b3','b6','b9','b12','calcium','iron',
          'magnesium','phosphorus','potassium','zinc','selenium','copper'];
}

function openMoreWaysToLog(){
  // Eight destinations, so: iosList/iosRow, the same inset grouped cells and Settings.app glyph
  // tiles the rest of the app uses for a menu. The hand-rolled .mw-* rows drew their subtitle at
  // 13px in the TERTIARY grey (a subtitle is 15px secondary) and ran every separator to the sheet's
  // left edge instead of insetting it past the icon, which is the one detail that makes a grouped
  // list read as a list rather than as eight stacked divs.
  const ways = [
    // "Opens the camera" is only true where a camera can be opened. On the web and in the PWA
    // snapMeal() takes the chooser, by design, so the subtitle promised something the tap cannot do.
    ['camera','red','Snap a meal',((typeof CameraAccess!=='undefined' && CameraAccess.stateSync()==='ok') ? 'Opens the camera' : 'Take one, or choose one'),'snapMeal()'],
    ['image','purple','Photo from your library','A plate you already shot','chooseMealPhoto()'],
    ['barcode','blue','Scan a barcode','Packaged food, straight off the label','scanBarcode()'],
    ['mic','orange','Say it','Speak the meal — fastest one-handed','startVoiceLog()'],
    ['book','brown','My recipes','Something you make often','openRecipeBuilder()'],
    ['repeat','green','Repeat a day','Copy everything from another day','openRepeatDay()'],
    ['bulb','yellow','Am I actually hungry?','Six seconds, before you eat','openHungerCheck()'],
    ['file','gray','Import a CSV','Bring a log over from another app','document.getElementById(\'food-csv-input\').click()']
  ];
  const m = document.createElement('div'); m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:4px">More ways to log</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx2);margin-bottom:18px;line-height:1.4;letter-spacing:-0.004em">' +
      'Whatever gets the meal down. None of them is better than the others.</p>' +
    iosList(ways.map(w => iosRow({ icon: w[0], tone: w[1], title: w[2], sub: w[3],
      onclick: 'closeModal(this);setTimeout(function(){' + _jsCode(w[4]) + '},220)' })), {}) +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

function openQuickAdd(){
  const meal = (typeof currentMealSlot==='function') ? currentMealSlot() : 'snack';
  const meals=[['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['snack','Snack']];
  window.__qaMeal=meal;
  const m=document.createElement('div'); m.className='modal-bg open';
  m.innerHTML='<div class="modal"><div class="modal-handle"></div>'+
    '<h3 style="margin-bottom:4px">Quick add</h3>'+
    '<p style="font-size:var(--t-sm);color:var(--tx2);margin-bottom:18px;line-height:1.4;letter-spacing:-0.004em">Just the numbers — when you know roughly what you ate but don’t want to search. Calories required; macros optional.</p>'+
    // FOUR GLYPHS AND NO WORDS. The meal picker was four capsules carrying only an icon — a sunrise,
    // a sun, a moon and an apple — with the name hidden in aria-label, so a sighted person had to
    // decode a pictogram to answer "which meal?", and the selected one was a hand-painted border and
    // tinted fill rather than any state this app has a name for. It is the segmented control now:
    // words, the system's own selected treatment, same four values, same _qaMeal().
    '<div class="lbl" style="margin-bottom:6px">Which meal</div>'+
    '<div id="qa-meals" class="seg">'+meals.map(x=>'<button class="fst qa-meal'+(x[0]===meal?' active':'')+'" type="button" data-meal="'+x[0]+'" onclick="_qaMeal(\''+x[0]+'\')">'+x[1]+'</button>').join('')+'</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px">'+
      '<div><div class="lbl" style="margin-bottom:4px">Calories</div><input type="number" id="qa-cal" inputmode="numeric" placeholder="e.g. 350" style="width:100%"></div>'+
      '<div><div class="lbl" style="margin-bottom:4px">Protein (g)</div><input type="number" id="qa-pro" inputmode="numeric" placeholder="Optional" style="width:100%"></div>'+
      '<div><div class="lbl" style="margin-bottom:4px">Carbs (g)</div><input type="number" id="qa-carb" inputmode="numeric" placeholder="Optional" style="width:100%"></div>'+
      '<div><div class="lbl" style="margin-bottom:4px">Fat (g)</div><input type="number" id="qa-fat" inputmode="numeric" placeholder="Optional" style="width:100%"></div>'+
    '</div>'+
    '<button class="btn primary" onclick="quickAddLog()" style="margin-bottom:8px">Add to diary</button>'+
    '<button class="btn quiet" onclick="closeModal(this)">Cancel</button>'+
  '</div>';
  document.body.appendChild(m);
  setTimeout(()=>document.getElementById('qa-cal')?.focus(),80);
}
// The selected meal is a CLASS now, not two inline colours painted on by hand at four call sites.
function _qaMeal(m){ window.__qaMeal=m; document.querySelectorAll('#qa-meals .qa-meal').forEach(b=>{ b.classList.toggle('active', b.dataset.meal===m); }); }
function quickAddLog(){
  const cal=parseFloat(document.getElementById('qa-cal')?.value)||0;
  if(cal<=0){ if(typeof showToast==='function') showToast('Add calories','Enter at least the calories.'); return; }
  const pro=parseFloat(document.getElementById('qa-pro')?.value)||0;
  const carb=parseFloat(document.getElementById('qa-carb')?.value)||0;
  const fat=parseFloat(document.getElementById('qa-fat')?.value)||0;
  const meal=window.__qaMeal||'snack';
  const today=nutDayKey();
  const log=ls('totry_nutlog')||{}; if(!log[today]) log[today]=[];
  log[today].push({ id:Date.now()+Math.floor(Math.random()*1000), name:'Quick add', brand:'', serving:'', qty:1, cal:Math.round(cal), pro:Math.round(pro), carb:Math.round(carb), fat:Math.round(fat), meal:meal, source:'quick add', ts:(typeof nutStampFor==='function'?nutStampFor():new Date().toISOString()) });
  ls('totry_nutlog', log);
  closeOpenSheets();
  if(typeof renderNutritionLog==='function') renderNutritionLog();
  if(typeof autoTickHabits==='function') autoTickHabits();
  if(typeof haptic==='function') haptic('success');
  // Numbers off → confirm the log without stating the calories.
  nutAdded(meal, 'Quick add', Math.round(cal)+' cal');
  if(typeof logEvent==='function') logEvent('quick_add');
}

// ── CURATED COMMON-FOODS DATABASE ────────────────────────────────────────────
// The ~100 foods people actually log every day, with accurate per-100g macros and real portions.
// Matched and rendered INSTANTLY, before any network call — so logging a staple is as fast as MFP
// (searching the 4 online sources takes ~2s). The online DBs still fill the long tail below. This is
// the reliability principle again: the common case is deterministic, offline, and instant; AI/network
// is only for the fuzzy long tail. Row = [name, [cal,pro,carb,fat,fiber,sugar,sodium] per 100g,
// [[portion label, grams], ...] (first = default), aliases?]. Values are per 100 g, cooked where
// that's how it's eaten.
const COMMON_FOODS_RAW = [
  // Proteins
  ['Chicken breast, cooked',   [165,31,0,3.6,0,0,74],   [['1 breast (170g)',170]], 'poultry'],
  ['Chicken thigh, cooked',    [209,26,0,10.9,0,0,88],  [['1 thigh (90g)',90]], 'poultry'],
  ['Beef mince, lean, cooked', [217,26,0,12,0,0,72],    [['100 g',100]], 'ground beef hamburger'],
  ['Beef steak, cooked',       [250,27,0,15,0,0,58],    [['1 steak (200g)',200]], ''],
  ['Pork chop, cooked',        [231,26,0,13,0,0,62],    [['1 chop (120g)',120]], ''],
  ['Salmon, cooked',           [208,20,0,13,0,0,59],    [['1 fillet (150g)',150]], 'fish'],
  ['White fish (cod), cooked', [105,23,0,0.9,0,0,78],   [['1 fillet (150g)',150]], 'fish'],
  ['Tuna, canned in springwater', [116,26,0,1,0,0,247], [['1 can (95g)',95]], 'fish'],
  ['Prawns, cooked',           [99,24,0.2,0.3,0,0,111], [['100 g',100]], 'shrimp seafood'],
  ['Egg, whole',               [143,13,1.1,9.5,0,1.1,142],[['1 large egg (50g)',50]], 'eggs'],
  ['Egg white',                [52,11,0.7,0.2,0,0.7,166],[['1 white (33g)',33]], ''],
  ['Greek yogurt, plain',      [59,10,3.6,0.4,0,3.2,36],[['1 tub (170g)',170],['100 g',100]], ''],
  ['Cottage cheese',           [98,11,3.4,4.3,0,2.7,364],[['1/2 cup (110g)',110],['100 g',100]], ''],
  ['Whey protein powder',      [400,80,8,6,0,5,300],    [['1 scoop (30g)',30]], 'protein shake'],
  ['Tofu, firm',               [144,17,3,9,2,0.6,14],   [['100 g',100]], ''],
  ['Ham, sliced',              [145,18,1.5,7,0,1,1200], [['2 slices (46g)',46],['100 g',100]], 'deli'],
  ['Bacon, cooked',            [541,37,1.4,42,0,0,1717],[['2 rashers (40g)',40],['100 g',100]], ''],
  ['Turkey mince, cooked',     [176,27,0,7,0,0,70],     [['100 g',100]], 'ground turkey'],
  ['Sausage, cooked',          [300,18,3,24,0,1,700],   [['1 sausage (60g)',60]], 'snag'],
  // Legumes
  ['Lentils, cooked',          [116,9,20,0.4,7.9,1.8,2],[['1 cup (200g)',200],['100 g',100]], ''],
  ['Chickpeas, cooked',        [164,9,27,2.6,7.6,4.8,7],[['1 cup (160g)',160],['100 g',100]], 'garbanzo'],
  ['Black beans, cooked',      [132,9,24,0.5,8.7,0.3,1],[['1 cup (170g)',170],['100 g',100]], ''],
  ['Baked beans',              [94,5,15,0.5,4.1,5,422], [['1 cup (220g)',220],['100 g',100]], ''],
  ['Kidney beans, cooked',     [127,9,23,0.5,6.4,0.3,1],[['1 cup (170g)',170],['100 g',100]], ''],
  // Grains & carbs
  ['White rice, cooked',       [130,2.7,28,0.3,0.4,0.1,1],[['1 cup (180g)',180],['100 g',100]], ''],
  ['Brown rice, cooked',       [123,2.7,26,1,1.6,0.4,4],[['1 cup (180g)',180],['100 g',100]], ''],
  ['Pasta, cooked',            [158,6,31,0.9,1.8,0.6,1],[['1 cup (140g)',140],['100 g',100]], 'spaghetti'],
  ['Oats, dry',                [379,13,68,7,10,1,6],    [['1/2 cup (40g)',40]], 'oatmeal porridge'],
  ['White bread',              [265,9,49,3.2,2.7,5,491],[['1 slice (36g)',36]], 'toast'],
  ['Wholemeal bread',          [247,13,41,3.4,7,6,400], [['1 slice (40g)',40]], 'wholewheat toast'],
  ['Potato, boiled',           [87,1.9,20,0.1,1.8,0.9,4],[['1 medium (170g)',170],['100 g',100]], ''],
  ['Sweet potato, baked',      [90,2,21,0.1,3.3,6.5,36],[['1 medium (150g)',150],['100 g',100]], 'kumara'],
  ['Quinoa, cooked',           [120,4.4,21,1.9,2.8,0.9,7],[['1 cup (185g)',185],['100 g',100]], ''],
  ['Couscous, cooked',         [112,3.8,23,0.2,1.4,0,5],[['1 cup (155g)',155],['100 g',100]], ''],
  ['Tortilla wrap',            [310,8,52,7,3,2,600],    [['1 wrap (60g)',60]], 'burrito'],
  ['Bagel',                    [250,10,48,1.5,2,5,430], [['1 bagel (95g)',95]], ''],
  ['Weet-Bix',                 [340,12,67,1.6,11,3,270],[['2 biscuits (30g)',30]], 'cereal breakfast'],
  ['Rice cakes',               [387,8,82,3,4,0.6,30],   [['1 cake (9g)',9]], ''],
  ['Muesli',                   [360,10,66,6,7,20,90],   [['1/2 cup (45g)',45]], 'cereal granola'],
  // Fruit
  ['Banana',                   [89,1.1,23,0.3,2.6,12,1],[['1 medium (118g)',118]], ''],
  ['Apple',                    [52,0.3,14,0.2,2.4,10,1],[['1 medium (180g)',180]], ''],
  ['Orange',                   [47,0.9,12,0.1,2.4,9,0], [['1 medium (130g)',130]], ''],
  ['Strawberries',             [32,0.7,7.7,0.3,2,4.9,1],[['1 cup (150g)',150],['100 g',100]], 'berries'],
  ['Blueberries',              [57,0.7,14,0.3,2.4,10,1],[['1 cup (148g)',148],['100 g',100]], 'berries'],
  ['Grapes',                   [69,0.7,18,0.2,0.9,15,2],[['1 cup (150g)',150],['100 g',100]], ''],
  ['Mango',                    [60,0.8,15,0.4,1.6,14,1],[['1 cup (165g)',165],['100 g',100]], ''],
  ['Avocado',                  [160,2,9,15,7,0.7,7],    [['1/2 avocado (100g)',100]], ''],
  ['Dates',                    [277,1.8,75,0.2,6.7,66,1],[['2 dates (48g)',48],['100 g',100]], ''],
  // Vegetables
  ['Broccoli, cooked',         [35,2.4,7,0.4,3.3,1.4,41],[['1 cup (156g)',156],['100 g',100]], ''],
  ['Spinach',                  [23,2.9,3.6,0.4,2.2,0.4,79],[['1 cup (30g)',30],['100 g',100]], 'greens'],
  ['Carrot',                   [41,0.9,10,0.2,2.8,4.7,69],[['1 medium (60g)',60]], ''],
  ['Tomato',                   [18,0.9,3.9,0.2,1.2,2.6,5],[['1 medium (120g)',120]], ''],
  ['Cucumber',                 [15,0.7,3.6,0.1,0.5,1.7,2],[['100 g',100]], ''],
  ['Capsicum',                 [31,1,6,0.3,2.1,4.2,4],  [['1 medium (120g)',120],['100 g',100]], 'bell pepper'],
  ['Mushroom',                 [22,3.1,3.3,0.3,1,2,5],  [['100 g',100]], ''],
  ['Mixed veg, cooked',        [60,3,12,0.4,4,4,50],    [['1 cup (160g)',160],['100 g',100]], ''],
  ['Sweet corn',               [86,3.2,19,1.2,2.7,3.2,15],[['1 cob (90g)',90],['100 g',100]], ''],
  ['Peas, cooked',             [84,5.4,16,0.4,5.5,6,3], [['1 cup (160g)',160],['100 g',100]], ''],
  ['Green beans, cooked',      [35,1.9,8,0.3,3.4,3.3,1],[['1 cup (125g)',125],['100 g',100]], ''],
  // Dairy & fats
  ['Whole milk',               [61,3.2,4.8,3.3,0,5,43], [['1 cup (250ml)',250],['100 ml',100]], ''],
  ['Skim milk',                [34,3.4,5,0.1,0,5,42],   [['1 cup (250ml)',250],['100 ml',100]], 'nonfat milk'],
  ['Cheddar cheese',           [402,25,1.3,33,0,0.5,621],[['1 slice (20g)',20],['100 g',100]], ''],
  ['Butter',                   [717,0.9,0.1,81,0,0.1,11],[['1 tbsp (14g)',14]], ''],
  ['Olive oil',                [884,0,0,100,0,0,2],     [['1 tbsp (14g)',14]], ''],
  ['Peanut butter',            [588,25,20,50,6,9,17],   [['1 tbsp (16g)',16]], 'nut butter'],
  ['Almonds',                  [579,21,22,50,12,4,1],   [['handful (28g)',28]], 'nuts'],
  ['Cashews',                  [553,18,30,44,3.3,6,12], [['handful (28g)',28]], 'nuts'],
  ['Walnuts',                  [654,15,14,65,7,2.6,2],  [['handful (28g)',28]], 'nuts'],
  ['Mixed nuts',               [607,20,21,54,7,4,300],  [['handful (30g)',30]], 'nuts'],
  // Common / snacks
  ['Protein bar',              [350,30,40,10,5,20,200], [['1 bar (60g)',60]], ''],
  ['Honey',                    [304,0.3,82,0,0.2,82,4], [['1 tbsp (21g)',21]], ''],
  ['Sugar',                    [387,0,100,0,0,100,1],   [['1 tsp (4g)',4]], ''],
  ['Hummus',                   [166,8,14,10,6,0.4,379], [['2 tbsp (30g)',30],['100 g',100]], ''],
  ['Dark chocolate',           [546,5,61,31,7,48,24],   [['2 squares (20g)',20],['100 g',100]], ''],
  ['Milk chocolate',           [535,7.6,59,30,3.4,52,79],[['1 row (25g)',25],['100 g',100]], ''],
  ['Vegemite',                 [174,26,19,0,0,2,3400],  [['1 tsp (5g)',5]], 'spread'],
  ['Milo powder',              [400,8,79,4,3,44,180],   [['3 tsp (20g)',20]], ''],
];
function _buildCommonFood(row){
  const [name, m, portions, aliases] = row;
  const [cal,pro,carb,fat,fiber,sugar,sodium] = m;
  const per = g => ({
    cal: Math.round(cal*g/100),
    pro: Math.round(pro*g/100*10)/10,
    carb: Math.round(carb*g/100*10)/10,
    fat: Math.round(fat*g/100*10)/10,
    fiber: Math.round((fiber||0)*g/100*10)/10,
    sugar: Math.round((sugar||0)*g/100*10)/10,
    sodium: Math.round((sodium||0)*g/100)
  });
  let ports = portions.slice();
  if(!ports.some(p=>p[1]===100)) ports.push(['100 g',100]);
  const servings = ports.map(([label,g])=>Object.assign({name:label, gramsEquiv:g}, per(g)));
  return Object.assign({ name, brand:'', source:'Common', __generic:true, __local:true,
    __aliases:(aliases||''), servings }, per(portions[0][1]));
}
const COMMON_FOODS = COMMON_FOODS_RAW.map(_buildCommonFood);
// Instant, offline match. Returns up to `limit` foods, best first. No network.
function searchCommonFoods(query, limit){
  const ql = (query||'').toLowerCase().trim();
  if(!ql || ql.length<2) return [];
  const toks = ql.split(/\s+/).filter(Boolean);
  const scored = [];
  COMMON_FOODS.forEach(f=>{
    const nm = f.name.toLowerCase();
    const hay = nm + ' ' + (f.__aliases||'');
    const firstWord = nm.split(/[ ,]/)[0];
    let s = 0;
    // IN ENGLISH THE HEAD NOUN IS THE LAST WORD. "rice cakes" is a cake; "white rice, cooked" is
    // rice. Prefix-matching ranked above that, so the app's own "Rice" chip returned Rice cakes
    // first — a snack one tap from being logged as the staple the person meant.
    const headWord = nm.replace(/[,(].*$/, '').trim().split(/\s+/).pop();
    if(nm === ql) s += 1000;
    else if(headWord === ql) s += 800;
    else if(nm.startsWith(ql)) s += 700;
    else if(firstWord === ql) s += 500;
    else if(hay.includes(ql)) s += 350;
    if(toks.length>1 && toks.every(t=>hay.includes(t))) s += 300;
    if(s>0) scored.push({f,s});
  });
  return scored.sort((a,b)=>b.s-a.s).slice(0, limit||6).map(x=>x.f);
}
// One food-result row (tap to adjust portion, + to log instantly). Shared by the instant local pass
// and the full network render so they look and behave identically.
// Data-trust signal — the #1 long-term trust-killer across trackers is not knowing which numbers are
// real vs junk. A verified food DB gets a green ✓; an AI estimate gets a ≈ (with an invite to correct);
// community/other stays neutral. At-a-glance trust, consistently — MFP's green check but not flaky.
function _foodVerified(src){ return /USDA|Open Food Facts|FatSecret|Nutritionix|Common/i.test(src||''); }
function _foodSrcBadge(src){
  if(!src) return '';
  const s=String(src).replace(/</g,'&lt;');
  if(_foodVerified(src)) return '<span style="color:var(--gr)" title="From a verified food database">✓ '+s+'</span>';
  if(/\bAI\b/i.test(src)) return '<span style="color:var(--go)" title="AI estimate — tap to check or correct">≈ '+s+'</span>';
  return '<span style="color:var(--tx3)">'+s+'</span>';
}
function _makeFoodResultRow(food){
  const el=document.createElement('div'); el.className='food-result';
  el.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
  const tap=document.createElement('div');
  tap.style.cssText='flex:1;cursor:pointer;min-width:0';
  // Show the SAME serving the (+) logs and name it. The row used to print the bare per-100g figure
  // with no unit, so a 25g bar read "535 cal" and the person had no way to know what that number was of.
  const _rs = _quickServing(food); const _frG = (typeof nutGentle==='function') && nutGentle();
  tap.innerHTML='<div class="fr-name">'+_escFew(food.name)+'</div>'+(food.brand?'<div class="fr-brand">'+_escFew(food.brand)+'</div>':'')+
    '<div class="fr-macros">'+(_frG?'':'<span class="fr-cal">'+_rs.cal+' cal</span><span>P: '+_rs.pro+'g</span><span>C: '+_rs.carb+'g</span><span>F: '+_rs.fat+'g</span>')+
    '<span style="color:var(--tx3)">'+_escFew(String(_rs.label))+'</span>'+_foodSrcBadge(food.source)+'</div>';
  tap.onclick=()=>openServingModal(food);
  el.appendChild(tap);
  // The floating help orb is fixed at right:14px, 54px wide, so it owns the column from 14px to 68px
  // in from the right edge on every screen. This button's right edge sat 35px in — inside that band —
  // so whichever result row happened to scroll under the orb had its "+" swallowed: tapping to log
  // lunch opened the Feeling Door instead, silently, with the food not added. Every row can be
  // scrolled clear, so it was never a permanently dead control, but a person does not know the orb is
  // there and has no reason to suspect the tap went somewhere else.
  //
  // 40px of right margin puts the "+" at 75px in, clear of the orb at any scroll position, and the
  // gutter reads as deliberate spacing rather than as a gap.
  // A 700-weight text "+" in a 34px gold square was the app painting its own button. It is the
  // app's own plus icon on a tinted round control now, which is what iOS uses for "add this".
  const plus=document.createElement('button');
  plus.title='Log instantly';
  plus.setAttribute('aria-label','Log '+String(food.name||'this food'));
  plus.className='fr-add';
  plus.innerHTML=svgIcon('plus',18);
  plus.onclick=(ev)=>{ ev.stopPropagation(); quickLogSearchFood(food); };
  el.appendChild(plus);
  return el;
}

// Type-ahead: MFP-style search-as-you-type. Instant local (common-food) matches on every keystroke —
// zero network, zero wait — then a debounced full search fills in the online long-tail. This is the
// difference between "type, hit Search, wait" and a logger that just feels alive under your fingers.
let _nutSearchTimer=null, _nutLastQuery='';
function nutSearchTypeahead(q){
  q=(q||'').trim();
  const res=document.getElementById('nut-search-results');
  if(_nutSearchTimer){ clearTimeout(_nutSearchTimer); _nutSearchTimer=null; }
  window.__nutSeq = (window.__nutSeq || 0) + 1;   // whatever the last keystroke was still fetching is stale
  currentMealSlot();   // an old choice lapses before typing can renew it
  if(window.__addMeal) window.__addMealAt = Date.now();
  nutAddingRender();
  if(q.length<2){ if(res) res.innerHTML=''; _nutLastQuery=''; return; }
  // Instant local matches right now (0ms) so the staple you want is tappable before you finish typing.
  if(res && typeof searchCommonFoods==='function' && typeof _makeFoodResultRow==='function'){
    try{
      const frag=document.createElement('div');
      const mine=_paintYoursMatches(frag, q);
      const local=searchCommonFoods(q).filter(f=>!mine.has(f.name.toLowerCase().trim()));
      if(local.length || mine.size){
        res.innerHTML='';
        while(frag.firstChild) res.appendChild(frag.firstChild);
        local.forEach(f=>res.appendChild(_makeFoodResultRow(f)));
        const m=document.createElement('div'); m.className='pulsing';
        m.style.cssText='font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3);text-align:center;padding:8px';
        m.textContent='finding more…';
        res.appendChild(m);
      }
    }catch(_){}
  }
  // Barcodes go through the scan button or Enter — don't fire a lookup mid-type.
  if(/^\d+$/.test(q.replace(/\s+/g,''))) return;
  // Debounce the networked full search so we don't hit the food APIs on every keystroke.
  _nutSearchTimer=setTimeout(()=>{ _nutLastQuery=q; try{ searchFood(q); }catch(_){} }, 400);
}

async function searchFood(query){
  if(!query.trim())return;
  
  // If it's all digits 6-14 chars, treat as a barcode
  const trimmed = query.trim().replace(/\s+/g, '');
  if(/^\d{6,14}$/.test(trimmed)){
    lookupBarcode(trimmed);
    return;
  }
  
  const res=document.getElementById('nut-search-results');
  // The search path had the same bare pulsing line as the estimate did — no elapsed time, no way out —
  // and this is the one he hits FIRST. Four databases are queried at once; on two bars all four can be
  // slow together, and a person watching a motionless italic line concludes the app is broken. Same
  // designed wait everywhere: it is on screen, it counts, and logging the meal himself is one tap.
  foodWorking(res, 'Looking for \u201c' + String(query||'').slice(0,32) + '\u201d\u2026');
  // INSTANT: curated common foods match with zero network, so the staple you want appears immediately
  // — tap it now, or wait a beat for the online long-tail to fill in below.
  const _seq = (window.__nutSeq = (window.__nutSeq || 0) + 1);
  const mineFrag = document.createElement('div');
  const mineNames = _paintYoursMatches(mineFrag, query);
  const localMatches = searchCommonFoods(query).filter(f => !mineNames.has(f.name.toLowerCase().trim()));
  if(localMatches.length || mineNames.size){
    res.innerHTML='';
    while(mineFrag.firstChild) res.appendChild(mineFrag.firstChild);
    localMatches.forEach(f=>res.appendChild(_makeFoodResultRow(f)));
    const more=document.createElement('div');
    more.className='pulsing';
    more.style.cssText='font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3);text-align:center;padding:10px';
    more.textContent='finding more options…';
    res.appendChild(more);
  }
  const ql = query.toLowerCase().trim();
  // SEARCH BROAD, RANK SPECIFIC. Sending "chicken breast skin off seasoned oven" verbatim makes the
  // databases return narrow oddities ("chicken breast roll") and miss the generic family entirely —
  // the entry someone actually wants ("breast, meat only, roasted") never even reaches the ranker.
  // So strip the prep/negation words for the LOOKUP to get the whole family back, then rank with
  // every word they typed (scoreFood below still uses the full query).
  const PREP_WORDS = /\b(skin\s*off|skinless|no\s+skin|without\s+skin|seasoned|unseasoned|oven|roasted|roast|baked|bake|grilled|grill|bbq|barbecue|chargrilled|boiled|boil|poached|steamed|fried|raw|cooked|fresh|homemade|plain|hot|cold)\b/g;
  const coreQuery = ql.replace(PREP_WORDS, ' ').replace(/\s+/g, ' ').trim() || ql;
  // allSettled, not all: if ONE food source is down/slow, we still show results from the others
  // instead of the whole search failing. Each rejected source just contributes nothing.
  // Cap each source so no single slow/cold/hanging DB stalls the whole search — this is what turned a
  // cold-start first search into a 12-second wait. A timed-out source contributes nothing instead of
  // blocking; the instant local matches are already on screen, so worst case is snappy, not broken.
  const _srcTimeout = (p, ms) => Promise.race([ Promise.resolve(p).catch(()=>[]), new Promise(r=>setTimeout(()=>r([]), ms)) ]);
  const _settled = await Promise.allSettled([searchUSDA(coreQuery), searchFatSecret(coreQuery), searchOFF(coreQuery), searchNutritionix(coreQuery)].map(p=>_srcTimeout(p, 3500)));
  if(window.__nutSeq !== _seq) return;   // they typed on, or tapped Done, while this was fetching
  const [usdaR, fsR, offR, nxR] = _settled.map(s => (s.status==='fulfilled' && Array.isArray(s.value)) ? s.value : []);
  // Personal custom foods match first — the user made these, they're most relevant
  // Give a person's own foods the same servings[] the community branch builds, or the row label,
  // the "+" instant-log and what lands in Recents all lose the serving they typed and fall back to
  // "1 serving" — for a food they created precisely because they knew its portion.
  const customMatches = (ls('totry_custom_foods')||[]).filter(f => f.name.toLowerCase().includes(ql))
    .map(f => ({ ...f, per100:false,
      servings: (Array.isArray(f.servings) && f.servings.length) ? f.servings
                : [{ name: f.serving || '1 serving', cal:f.cal||0, pro:f.pro||0, carb:f.carb||0, fat:f.fat||0 }] }));
  // Community foods contributed by other users. Verified (real online data) rank above estimates.
  // We only surface community items the live databases DIDN'T already return — no point showing a
  // community protein bar when USDA/OFF already has the real one (online verified beats community).
  const dbNorms = new Set();
  const sharedMatches = ((typeof getSharedFoods==='function') ? getSharedFoods() : [])
    .filter(f => (f.name||'').toLowerCase().includes(ql))
    .sort((a,b) => (b.verified?1:0) - (a.verified?1:0))
    .map(f => ({
      ...f, source:'Community',
      // Community foods store flat macros + a serving label. Give them a servings array so the
      // serving modal has something to select (otherwise the dropdown would be empty).
      servings: f.servings || [{ name: f.serving || '1 serving', cal: f.cal||0, pro: f.pro||0, carb: f.carb||0, fat: f.fat||0 }],
      per100: false
    }));
  // Pool every source, then RANK by relevance rather than just source order. The old approach
  // (USDA-first, no ranking) buried exact branded matches — e.g. searching "Nutella" surfaced
  // recipes containing Nutella before the jar itself. Australia-first: branded/international DBs
  // (OFF, FatSecret) are weighted up vs the US-centric USDA for branded queries.
  const pool = [...usdaR, ...fsR, ...offR, ...nxR];
  const scoreFood = (f) => {
    const name = (f.name||'').toLowerCase();
    const brand = (f.brand||'').toLowerCase();
    let s = 0;
    if(name === ql) s += 1000;                                   // exact name match
    else if(name.startsWith(ql)) s += 600;                       // starts with the query
    else if(new RegExp('\\b'+ql.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(name)) s += 400; // whole word
    else if(name.includes(ql)) s += 150;                         // contains
    if(brand.includes(ql)) s += 120;                             // brand matches (e.g. "Nutella" as brand)
    // MULTI-WORD queries matched NONE of the rules above — nothing is literally named "chicken breast
    // skin off seasoned oven" — so every result scored 0 on relevance and the list ranked by SOURCE
    // instead, burying the right whole food under random branded products. Score the individual
    // TERMS, and translate what people type into what the databases actually call it (someone says
    // "skin off" and "oven"; USDA says "meat only" and "roasted").
    const CONCEPTS = [
      { words:['skinless','skin','skinoff'], dbWords:['skinless','meat only','without skin','no skin'] },
      { words:['oven','roasted','roast','baked','bake'], dbWords:['roasted','baked','oven'] },
      { words:['grilled','grill','bbq','barbecue','chargrilled'], dbWords:['grilled','broiled'] },
      { words:['boiled','boil','poached','steamed'], dbWords:['boiled','poached','simmered','steamed'] },
      { words:['fried','pan'], dbWords:['fried'] },
      { words:['raw','fresh','uncooked'], dbWords:['raw'] },
      { words:['cooked'], dbWords:['cooked','roasted','grilled','boiled','baked'] }
    ];
    // "skin off" is a NEGATION — the word "skin" appears in the very thing being excluded, so naive
    // term matching scores "meat AND skin" exactly as high as "meat only". Handle the intent instead.
    const wantsSkinless = /\bskin\s*off\b|\bskinless\b|\bno skin\b|\bwithout skin\b/.test(ql);
    if(wantsSkinless){
      if(/meat only|skinless|without skin|no skin/.test(name)) s += 400;
      else if(/meat and skin|with skin/.test(name)) s -= 400;
    }
    let terms = ql.split(/\s+/).filter(t => t.length > 2);
    if(wantsSkinless) terms = terms.filter(t => t !== 'skin' && t !== 'off'); // handled above, don't double-count
    const nameHas = (t) => {
      if(name.includes(t) || brand.includes(t)) return true;
      const c = CONCEPTS.find(c => c.words.includes(t));
      return !!(c && c.dbWords.some(w => name.includes(w)));
    };
    if(terms.length > 1){
      let hit = 0;
      terms.forEach(t => { if(nameHas(t)) hit++; });
      s += hit * 120;                                            // every term they typed that lands
      if(hit === terms.length) s += 250;                         // all of it matched — almost certainly it
      else if(hit === 0) s -= 200;                               // nothing matched — get it out of the way
    }
    // Real whole foods are named descriptively — "Chicken, broilers or fryers, breast, meat only,
    // cooked, roasted" — so the phrase someone actually types ("chicken breast") NEVER appears in
    // them. They can't earn the exact/starts-with bonuses above, while a branded packet literally
    // named "CHICKEN BREAST" wins every time and buries the real food. When every word they typed
    // genuinely IS in the entry, let the actual food compete.
    if(f.__generic && terms.length && terms.every(nameHas)) s += 700;
    // Penalise recipe/multi-ingredient-looking results when the query is a single product word.
    const singleWord = !/\s/.test(ql);
    if(singleWord){
      if(/,|with |and | recipe| in /.test(name)) s -= 120;       // looks like a recipe/dish
      const wordCount = name.split(/\s+/).length;
      if(wordCount <= 3) s += 60;                                // short, clean product names
      if(wordCount >= 7) s -= 80;                                // long descriptive entries
    }
    // Australia-first nudge: prefer OFF/FatSecret (better AU + international branded coverage).
    if(f.source === 'Open Food Facts' || f.source === 'FatSecret') s += 25;
    if(f._au) s += 90;                                            // prefer Australian products (local brands, AU labels)
    return s;
  };
  pool.sort((a,b) => scoreFood(b) - scoreFood(a));
  // Searching "chicken breast" returned FIVE rows all literally named "CHICKEN BREAST" — the same
  // product from different sources/brands, which just wastes the whole list. Sorted best-first, so
  // keep the first of each name+brand and drop the rest.
  const _seenPool = new Set();
  const _nameCount = {};
  const pooled = pool.filter(f => {
    // Dedupe by normalized name + calorie bucket, NOT name+brand — supermarket "SALMON" entries from
    // different brands but identical macros are the same food to the user; showing them all reads as
    // broken. Same name + same calories collapses; genuinely different macros survive.
    const nm = (f.name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    const k = nm + '|' + Math.round((Number(f.cal)||0)/10);
    if(_seenPool.has(k)) return false;
    _seenPool.add(k);
    // And cap any one generic name (e.g. four "SALMON") at 2 rows — beyond that is just clutter.
    // Pool is sorted best-first, so the kept two are the most relevant.
    _nameCount[nm] = (_nameCount[nm]||0) + 1;
    if(_nameCount[nm] > 2) return false;
    return true;
  });
  pool.length = 0; pool.push(...pooled);
  // Online/database results are authoritative — collect their normalized names so we can drop any
  // community entry that duplicates one (no double-ups; verified online data wins over community).
  pool.forEach(f => { try{ dbNorms.add(_normLibName(f.name)); }catch(_){} });
  // Curated common foods (instant, at the top) already cover these staples — drop any DB/community/
  // custom duplicate so nothing shows twice. Order: your custom foods → common foods → community → online.
  const _norm = s => { try{ return _normLibName(s); }catch(_){ return (s||'').toLowerCase().trim(); } };
  const customNorms = new Set(customMatches.map(f=>_norm(f.name)));
  const localMatchesF = localMatches.filter(f=>!customNorms.has(_norm(f.name)));
  const localNorms = new Set(localMatchesF.map(f=>_norm(f.name)));
  const poolFiltered = pool.filter(f=>!localNorms.has(_norm(f.name)));
  const sharedFiltered = sharedMatches.filter(f => { const n=_norm(f.name); return !dbNorms.has(n) && !localNorms.has(n); });
  const all = [...customMatches, ...localMatchesF, ...sharedFiltered, ...poolFiltered]
    .filter(f => !mineNames.has(String(f.name||'').toLowerCase().trim())).slice(0, 22);
  res.innerHTML='';
  _paintYoursMatches(res, query);

  // If NO database results came back, the web lookup is the best path — it finds real branded
  // products (incl. multi-word names like "Woolworths Pain Au Chocolate") that our DBs miss. Show
  // it FIRST and always, then AI-estimate as a secondary option. (Previously this was wrongly gated
  // behind !looksLikeMeal, so multi-word product searches showed nothing useful.)
  if(!all.length){
    const webCard=document.createElement('div');
    webCard.className='food-result';
    webCard.style.cssText='border:1px solid var(--go-bd);background:var(--go-bg)';
    webCard.innerHTML='<div class="fr-name" style="color:var(--go)">'+svgIcon("search")+' Search the web for "'+_escFew(query)+'"</div><div class="fr-brand">Find the real product nutrition online (best for branded items).</div>';
    webCard.onclick=()=>searchFoodOnline(query);
    res.appendChild(webCard);
    const aiCard=document.createElement('div');
    aiCard.className='food-result';
    aiCard.style.cssText='margin-top:8px';
    aiCard.innerHTML='<div class="fr-name">'+svgIcon("sparkle")+' Or estimate with AI</div><div class="fr-brand">Quick estimate from the description.</div>';
    aiCard.onclick=()=>estimateMealMacros(query);
    res.appendChild(aiCard);
    // BOTH OF THOSE NEED A CONNECTION. Offline they are two buttons that cannot work, on a dead end.
    // Making a custom food is entirely local, so it belongs here — first, when there is no signal.
    const ownCard=document.createElement('div');
    ownCard.className='food-result';
    ownCard.style.cssText='margin-top:8px';
    const _off = (typeof navigator!=='undefined' && navigator.onLine === false);
    ownCard.innerHTML='<div class="fr-name">'+svgIcon("edit")+' Create it yourself</div><div class="fr-brand">' +
      (_off ? 'You are offline \u2014 the web and AI options need a connection. This one does not.' : 'Type the numbers off the packet. Saved for next time.') + '</div>';
    ownCard.onclick=()=>{ if(typeof openCustomFoodCreator==='function') openCustomFoodCreator(query); };
    if(_off) res.insertBefore(ownCard, webCard); else res.appendChild(ownCard);
    return;
  }

  // "Gyros open plate" is three words, so this fired, and a GOLD-bordered "Estimate with AI" card was
  // placed ABOVE the real database rows — the least reliable path in the app, dressed as the best one.
  // He tapped it, because it looked like the answer, and waited. USDA, FatSecret, Open Food Facts and
  // Nutritionix had already answered underneath it, instantly and without a model.
  //
  // The AI estimate is genuinely the right tool for a described plate no database holds. It is not the
  // right tool when four databases just returned the food. So it goes where it belongs: first and
  // prominent when nothing was found (the branch above), last and quiet when something was.
  const looksLikeMeal=/\b(and|with|plus|,)\b/.test(query.toLowerCase()) || query.trim().split(/\s+/).length>=3;
  let _aiCard = null;
  if(looksLikeMeal){
    _aiCard = document.createElement('div');
    _aiCard.className='food-result';
    _aiCard.style.cssText='margin-top:10px;border:1px dashed var(--bd);background:transparent';
    _aiCard.innerHTML='<div class="fr-name" style="color:var(--tx2)">'+svgIcon("sparkle")+' None of these? Estimate it instead</div>' +
      '<div class="fr-brand">I will work out "' + _escFew(query.length>34?query.slice(0,33)+'\u2026':query) + '" from the description.</div>';
    _aiCard.onclick=()=>estimateMealMacros(query);
  }

  
  // MFP's signature: tap the row to adjust portion, (+) to log instantly at the default serving.
  all.forEach((food)=>{ res.appendChild(_makeFoodResultRow(food)); });
  
  // After the real rows, before making one from scratch: a real match should be what the eye lands
  // on first, and estimating a described plate is the likelier next want than typing a label out.
  if(_aiCard) res.appendChild(_aiCard);

  // Always offer custom food creation at the end — for foods in no database (homemade, regional, supplements)
  const customBtn=document.createElement('button');
  customBtn.className='btn';
  customBtn.style.cssText='margin-top:8px;background:transparent;border:1px dashed var(--bd2);color:var(--tx2);font-size:var(--t-sm)';
  customBtn.textContent='+ Create a custom food';
  customBtn.onclick=()=>openCustomFoodCreator(query);
  res.appendChild(customBtn);

}

// ── CUSTOM FOOD CREATION ──────────────────────────────────────
// For foods in no database — homemade meals, regional dishes, specific supplements.
// Saved to a personal library (totry_custom_foods) so they're reusable.
function openCustomFoodCreator(prefillName){
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:90vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:6px">Create a custom food</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:14px;line-height:1.5">Enter the nutrition per serving. It saves to your foods so you can log it again anytime.</p>' +
    '<div class="eyebrow">Name</div>' +
    '<input type="text" id="cf-name" placeholder="e.g. Mum\'s chicken curry" value="' + (prefillName ? prefillName.replace(/"/g,'&quot;') : '') + '" style="margin-bottom:12px">' +
    '<div class="eyebrow">Serving description</div>' +
    '<input type="text" id="cf-serving" placeholder="e.g. 1 bowl, 1 scoop, 100g" style="margin-bottom:12px">' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">' +
      '<div><div class="eyebrow">Calories</div><input type="number" id="cf-cal" inputmode="numeric" placeholder="0"></div>' +
      '<div><div class="eyebrow">Protein (g)</div><input type="number" id="cf-pro" inputmode="decimal" placeholder="0"></div>' +
      '<div><div class="eyebrow">Carbs (g)</div><input type="number" id="cf-carb" inputmode="decimal" placeholder="0"></div>' +
      '<div><div class="eyebrow">Fat (g)</div><input type="number" id="cf-fat" inputmode="decimal" placeholder="0"></div>' +
    '</div>' +
    '<label style="display:flex;align-items:center;gap:8px;margin-bottom:10px;min-height:32px;font-size:var(--t-sm);color:var(--tx3);cursor:pointer">' +
      '<input type="checkbox" id="cf-save-library" checked style="width:auto;margin:0"> Save to my foods for next time' +
    '</label>' +
    '<button class="btn primary" onclick="saveCustomFood()" style="margin-bottom:8px">Add to today</button>' +
    '<button class="btn quiet" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  setTimeout(()=>document.getElementById(prefillName?'cf-serving':'cf-name')?.focus(),80);
}
function saveCustomFood(){
  const name=(document.getElementById('cf-name')?.value||'').trim();
  const cal=parseInt(document.getElementById('cf-cal')?.value||0);
  if(!name){ showToast('Name it','Give your food a name.'); return; }
  if(cal<=0){ showToast('Add calories','At least enter the calories.'); return; }
  const food={
    name: name,
    brand: 'My foods',
    serving: (document.getElementById('cf-serving')?.value||'1 serving').trim(),
    cal: cal,
    pro: parseFloat(document.getElementById('cf-pro')?.value||0),
    carb: parseFloat(document.getElementById('cf-carb')?.value||0),
    fat: parseFloat(document.getElementById('cf-fat')?.value||0),
    source: 'Custom'
  };
  // Save to personal library if requested
  if(document.getElementById('cf-save-library')?.checked){
    const lib=ls('totry_custom_foods')||[];
    if(!lib.find(f=>f.name.toLowerCase()===food.name.toLowerCase())){
      lib.unshift(food);
      ls('totry_custom_foods',lib.slice(0,200));
    }
  }
  // ATTACH THE BARCODE THEY CAME IN WITH, so the next scan of this product finds it. Consumed here
  // whether or not they ticked "save to my foods" — the memory is what the SCANNER reads, and a
  // person who just typed a label in by hand has earned not doing it twice.
  try{
    const _pending = (typeof window !== 'undefined') ? window.__bcPending : '';
    if(_pending && typeof barcodeRemember === 'function') barcodeRemember(_pending, food);
    if(typeof window !== 'undefined') window.__bcPending = '';
  }catch(_){ }
  closeOpenSheets();
  // Log it straight to today via the serving modal (so quantity can be adjusted)
  if(typeof openServingModal==='function'){
    openServingModal({...food, servings:[{name:food.serving,cal:food.cal,pro:food.pro,carb:food.carb,fat:food.fat}]});
  }
}

// AI estimates macros for a described meal, the way a nutrition coach would
// Downscale a photo on-device before sending to AI: full-size phone photos (3–12MB, often
// HEIC) blow past request limits and time out. ≤1280px JPEG is plenty for food/barcode reading,
// uploads in a second, and normalises HEIC → JPEG so every provider accepts it.
function downscaleImage(file, maxDim, quality){
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try{
        let w = img.naturalWidth, h = img.naturalHeight;
        const scale = Math.min(1, (maxDim||1280) / Math.max(w, h));
        w = Math.round(w*scale); h = Math.round(h*scale);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality||0.8));
      }catch(e){ URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}

// ── AI MEAL PHOTO (beats Cal AI — our Coach IS Claude) ──
// Snap a photo of your plate; Claude identifies the foods and estimates macros for the whole meal.
async function handleMealPhoto(event){
  const file = event.target.files?.[0];
  // WHICH DOOR THIS CAME THROUGH. Every "Try again" below used to reopen the library input by id;
  // routing them all through snapMeal() fixed the camera and broke the other half — a photo chosen
  // from the library failed, and "Try again" put a viewfinder in front of someone who was trying to
  // re-send a picture they already had. Retry the door they used.
  const _from = (event.target && event.target.id === 'meal-camera-input') ? 'camera' : 'library';
  try{ window.__mealPhotoFrom = _from; }catch(_){}
  event.target.value = '';
  // Refused before anything is READ, downscaled or put on screen, and the person is not told "the
  // connection dropped it" about a switch they themselves turned off -- but AFTER the line above,
  // because a file input that keeps its value never fires `change` again, so refusing any earlier
  // made re-picking the same photo do nothing once the coach was switched back on.
  if(typeof aiOffNotice==='function' && aiOffNotice('Reading a meal photo')) return;
  if(!file) return;
  if(!file.type.startsWith('image/')){ showToast('Wrong file','Please choose a photo of your meal.'); return; }
  const res = document.getElementById('nut-search-results');
      foodWorking(res, 'Looking at your plate\u2026');
  let dataUrl;
  try{
    dataUrl = await downscaleImage(file, 1280, 0.8);
  }catch(e){
          foodFailed(res, 'The photo did not get through.',
        'The connection dropped it. Try again, or add the meal yourself \u2014 it still counts.',
        'retryMealPhoto()',
        'foodTypeItInstead()', 'Type what it was');
    return;
  }
  const base64 = dataUrl.split(',')[1];
  const mime = 'image/jpeg';
  try{
      const prompt = _mealPrompt(_pmPendingDescribe);
      const {data, error} = await Promise.race([
        // 500. This call bypasses api(), so it never saw the floor raised there — and its prompt asks for a
        // NAME plus an ITEMS ARRAY with a portion, calories and macros for each thing on the plate.
        // Measured today: the text version of that shape needs 4000 against the live chain, because
        // Gemini 2.5 Flash spends the budget thinking before it writes. At 500 it cannot get past the
        // first item. This is the call he pointed at the gyros.
        aiInvoke({ action:'vision', prompt, image_base64:base64, image_mime:mime, max_tokens:4000 }),
        // Measured against the live chain: a 4000-token generation of this shape takes 9.3-11.5s
        // before any upload. 18s left almost no headroom on a slow connection, and 15s on the text
        // path was under the median. A longer ceiling is only cruel when the wait is a blank pulse —
        // this one counts the seconds and offers "add it myself" from the first one.
        new Promise((_, rej) => setTimeout(() => rej(new Error('Timed out')), 25000))
      ]).catch(e => ({ error:e }));
      if(error || !data?.text){
        // The server refused it (today's allowance, or too big), so the connection did not drop it
        // and trying again will not help: say the server's own sentence, and leave the way to type it.
        const _why = (typeof aiRefusalLine === 'function') ? aiRefusalLine(error) : null;
        if(_why){
          foodFailed(res, 'The coach did not look at this one.', _why, null,
            'foodTypeItInstead()', 'Type what it was');
          return;
        }
              foodFailed(res, 'The photo did not get through.',
        'The connection dropped it. Try again, or add the meal yourself \u2014 it still counts.',
        'retryMealPhoto()',
        'foodTypeItInstead()', 'Type what it was');
        return;
      }
      const mm = data.text.match(/\{[\s\S]*\}/);
      const parsed = mm ? JSON.parse(mm[0]) : null;
      if(!parsed || parsed.error){
      foodFailed(res, 'That did not look like food to me.',
        'Try again with the plate filling more of the frame, or add it yourself.',
        'retryMealPhoto()',
        'foodTypeItInstead()', 'Type what it was');
        return;
      }
      // Per-item beats Cal AI's single blob: each detected food is separately adjustable and removable,
      // so a wrong rice estimate doesn't force you to redo the whole plate. Handle both the new items[]
      // shape and the old single-macro shape (graceful if the model returns the older format).
      let _items = Array.isArray(parsed.items) ? parsed.items : null;
      if(!_items && parsed.cal!=null){ _items = [{ food: parsed.name||'Meal', portion:'as served', cal:parsed.cal, pro:parsed.pro, carb:parsed.carb, fat:parsed.fat }]; }
      _items = (_items||[]).filter(it=>it && (it.food||it.name)).map(it=>({
        food:String(it.food||it.name||'Item'),
        // grams first: it is the number the model is worst at and the only one a person can correct by
        // looking at the plate. The portion string is kept for display, defaulting to the grams.
        grams:Number(it.grams)||0,
        portion:String(it.portion || (Number(it.grams)>0 ? Math.round(Number(it.grams))+'g' : '')),
        cal:Number(it.cal)||0, pro:Number(it.pro)||0, carb:Number(it.carb)||0, fat:Number(it.fat)||0, mult:1 }))
        .map(_groundItemInTable);
            if(!_items.length){ foodFailed(res, 'I could not make out the food in that photo.',
        'A clearer, closer shot usually does it \u2014 or add the meal yourself.',
        'retryMealPhoto()',
        'foodTypeItInstead()', 'Type what it was'); return; }
      _photoMeal = { name: parsed.meal||parsed.name||'Your meal', items:_items, assumptions:parsed.assumptions||'',
        confidence:parsed.confidence||'', meal:(typeof currentMealSlot==='function'?currentMealSlot():null),
        low:Number(parsed.cal_low)||0, high:Number(parsed.cal_high)||0,
        describe:_pmPendingDescribe||'',
        // The image is held IN MEMORY ONLY so "tell it what this is" can re-ask without making the
        // person photograph their dinner twice. Deliberately never written to storage — a 1280px
        // base64 frame is ~300KB and totry_ keys are already close enough to the quota that the app
        // has a "Storage full" path.
        __img:{ b64:base64, mime:mime } };
      _pmPendingDescribe = '';
      _renderPhotoMeal();
    }catch(err){
      console.error('meal photo failed', err);
            foodFailed(res, 'The photo did not get through.',
        'The connection dropped it. Try again, or add the meal yourself \u2014 it still counts.',
        'retryMealPhoto()',
        'foodTypeItInstead()', 'Type what it was');
    }
}

// The words a person types about their own plate, held until the next estimate asks for them.
let _pmPendingDescribe = '';
// TELL IT WHAT YOU ORDERED. A photo cannot see what is under the meat, how much of it there is, or
// what a restaurant put in the sauce — Cal AI's own docs admit the photo path fails on exactly this,
// and the NIH study found every app in this category running a third low. The person sitting in front
// of the plate knows. This is the cheapest accuracy in the whole feature: their words are treated as
// authoritative and the photo is demoted to judging quantity.
async function _pmDescribe(){
  // HALF OF THIS FUNCTION WAS A DOOR. With no photo in memory these words go to estimateMealMacros,
  // which gates them; with a photo they went straight to the model, so the same sentence typed into
  // the same box was met or not depending on whether the frame was still held. Asked here, first,
  // above the coach switch too, because a privacy choice may never outrank a disclosure. Nothing is
  // kept: the words are never written to _photoMeal, and the photo stays where it was, theirs.
  const _el = document.getElementById('pm-describe');
  const _w = ((_el && _el.value) || '').trim();
  try{
    const _c = (_w && typeof detectCrisis === 'function') ? detectCrisis(_w) : null;
    if(_c){
      const _r = document.getElementById('nut-search-results'); if(_r) _r.innerHTML = '';
      if(typeof showCrisisResponse === 'function') showCrisisResponse('nut-search-results', _c);
      return null;
    }
  }catch(_){ }
  if(typeof aiOffNotice==='function' && aiOffNotice('Re-reading the photo with your words')) return;
  const el = document.getElementById('pm-describe');
  const words = ((el && el.value) || '').trim();
  if(!words){ if(typeof showToast==='function') showToast('Tell me what it is', 'e.g. "open plate gyros, large, mixed meat".'); return; }
  if(!_photoMeal || !_photoMeal.__img){
    // No frame in memory (a reload, or they came from search) — the words alone are still worth more
    // than nothing, so hand them to the text estimator rather than refusing.
    if(typeof estimateMealMacros === 'function') return estimateMealMacros(words);
    return;
  }
  const img = _photoMeal.__img;
  _pmPendingDescribe = words;
  const res = document.getElementById('nut-search-results');
  if(res && typeof foodWorking === 'function') foodWorking(res, 'Looking again, with your words');
  try{
    // BOUNDED, like the first photo call above it. sb.functions.invoke is a fetch this app does not
    // own: on a stalled connection it never settles, so the catch never runs and the waiting state
    // spins for good. Re-asking with words is the same size of job as the first look, so the same 25s.
    const { data, error } = await Promise.race([
      aiInvoke({
        action:'vision', prompt:_mealPrompt(words), image_base64:img.b64, image_mime:img.mime, max_tokens:4000 }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Timed out')), 25000)),
    ]).catch(e => ({ error:e }));
    if(error || !data?.text){
      // A refusal is not "could not read that back": nothing was read. Carry the server's sentence.
      const _why = (typeof aiRefusalLine === 'function') ? aiRefusalLine(error) : null;
      throw (_why ? Object.assign(new Error('refused'), { why:_why }) : new Error('no answer'));
    }
    const mm = data.text.match(/\{[\s\S]*\}/);
    const parsed = mm ? JSON.parse(mm[0]) : null;
    if(!parsed || parsed.error || !Array.isArray(parsed.items) || !parsed.items.length) throw new Error('unparsed');
    _photoMeal.items = parsed.items.filter(it=>it && (it.food||it.name)).map(it=>({
      food:String(it.food||it.name||'Item'), grams:Number(it.grams)||0,
      portion:String(it.portion || (Number(it.grams)>0 ? Math.round(Number(it.grams))+'g' : '')),
      cal:Number(it.cal)||0, pro:Number(it.pro)||0, carb:Number(it.carb)||0, fat:Number(it.fat)||0, mult:1 }))
      .map(_groundItemInTable);
    _photoMeal.name = parsed.meal || _photoMeal.name;
    _photoMeal.assumptions = parsed.assumptions || '';
    _photoMeal.confidence = parsed.confidence || _photoMeal.confidence;
    _photoMeal.low = Number(parsed.cal_low)||0; _photoMeal.high = Number(parsed.cal_high)||0;
    _photoMeal.describe = words;
    if(typeof haptic==='function') haptic('success');
  }catch(_e){
    if(typeof showToast==='function'){
      if(_e && _e.why) showToast('The coach did not look again', _e.why + ' Your words are kept.');
      else showToast('Could not read that back', 'Your words are kept — fix any item by hand and it still logs.');
    }
    _photoMeal.describe = words;
  }
  _pmPendingDescribe = '';
  _renderPhotoMeal();
}
// WHAT THE CAMERA ALREADY SAW IS THE TRUTH ABOUT WHAT IS ON THE PLATE. The web knows what a dish
// USUALLY contains, and "usually" is exactly how 200g of chips arrived on a gyros that had none — this
// used to replace the item list wholesale with a typical serving. It refines now: the photo decides
// WHICH components exist, the web decides how much each weighs and what is really in it. Measured
// against the live chain on the same dish: unconstrained it returned 7 components and ~1,939 cal
// including pita and tzatziki that were never there; constrained to "meat; chips" it returned exactly
// those two, kept their grams, and raised the meat from 520 to 800 cal — which is the absorbed cooking
// fat the camera cannot see. Only with nothing detected at all does it get to propose components.
function _pmWebPrompt(words, items){
  const seen = (items || [])
    .filter(it => it && it.food)
    .map(it => it.food + (Number(it.grams) > 0 ? ' (~' + Math.round(it.grams) + 'g)' : ''));
  return 'Find the real nutrition for this dish as it is actually served: "' + String(words).slice(0,300) + '". ' +
    'Search for the restaurant\'s own published figures if it names one, otherwise a representative recipe for that dish at that size. ' +
    (seen.length
      ? 'A photo of THIS person\'s actual plate shows exactly these components and nothing else: ' + seen.join('; ') + '. ' +
        'Return THESE components and ONLY these — do not add anything the photo did not show, however typical it is of the dish. If the plate has no sauce, there is no sauce. Your job is to correct the GRAMS and the nutrition of the components that are there, using what the dish is actually made of. '
      : 'Break it into its components with the weight in GRAMS of each as served. ') +
    'Account for cooking oil and dressing absorbed into those components, which published figures include and photos never show. ' +
    'Return ONLY this JSON, no markdown: {"meal":"short name","items":[{"food":"component","grams":number,"portion":"e.g. 1 cup","cal":number,"pro":number,"carb":number,"fat":number}],"cal_low":number,"cal_high":number,"assumptions":"1 sentence incl. the source you used","confidence":"high|medium|low"}.';
}
// AND LOOK IT UP. For a named dish from a real place — the going-out case — the web knows more than any
// photo does. This uses the free web-grounded text path that already exists in ai-proxy (Gemini
// grounding, OpenRouter :online), so it costs nothing and needs no new provider.
async function _pmWebLookup(){
  // THE BOX'S OTHER BUTTON. "Use my words" (_pmDescribe) gates #pm-describe; "Look it up" reads the same box and sent
  // it to the web-search model, kept it as the meal's description and printed it back, with nothing checking it, and
  // with the coach off the switch was the only answer. Asked first, above the switch, of both places the words can come
  // from (what the meal kept and what the box holds now), each judged on its own.
  try{
    const _d = String((_photoMeal && _photoMeal.describe) || '').trim(), _bx = String((document.getElementById('pm-describe')||{}).value || '').trim();
    const _c = (typeof detectCrisis === 'function') ? ((_bx && detectCrisis(_bx)) || (_d && detectCrisis(_d)) || null) : null;
    if(_c){
      const _r = document.getElementById('nut-search-results'); if(_r) _r.innerHTML = '';
      if(typeof showCrisisResponse === 'function') showCrisisResponse('nut-search-results', _c);
      return null;
    }
  }catch(_){ }
  if(typeof aiOffNotice==='function' && aiOffNotice('Looking the dish up')) return;
  const words = ((_photoMeal && _photoMeal.describe) || (document.getElementById('pm-describe')||{}).value || '').trim();
  if(!words){ if(typeof showToast==='function') showToast('Name the dish first', 'Tell me what you ordered and I will look it up.'); return; }
  const res = document.getElementById('nut-search-results');
  if(res && typeof foodWorking === 'function') foodWorking(res, 'Looking it up');
  try{
    const prompt = _pmWebPrompt(words, (_photoMeal && _photoMeal.items) || []);
    // 35s, not 25: measured against the live chain, a grounded lookup for "open plate gyros, large,
    // mixed meat" took 16.8s end to end — a web search plus a 4000-token generation is genuinely slower
    // than reading a photo, and cutting it off at 25 would fail the case it exists for. Bounded all the
    // same, because unbounded is how a spinner becomes permanent.
    const { data, error } = await Promise.race([
      aiInvoke({
        messages:[{ role:'user', content:prompt }], max_tokens:4000, web_search:true }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Timed out')), 35000)),
    ]).catch(e => ({ error:e }));
    if(error || !data?.text){
      // Refused by the server: nothing was looked up, so "the web did not have it" would be untrue.
      const _why = (typeof aiRefusalLine === 'function') ? aiRefusalLine(error) : null;
      throw (_why ? Object.assign(new Error('refused'), { why:_why }) : new Error('no answer'));
    }
    const mm = data.text.match(/\{[\s\S]*\}/);
    const parsed = mm ? JSON.parse(mm[0]) : null;
    if(!parsed || !Array.isArray(parsed.items) || !parsed.items.length) throw new Error('unparsed');
    _photoMeal = _photoMeal || { meal:(typeof currentMealSlot==='function'?currentMealSlot():null) };
    _photoMeal.items = parsed.items.filter(it=>it && (it.food||it.name)).map(it=>({
      food:String(it.food||it.name||'Item'), grams:Number(it.grams)||0,
      portion:String(it.portion || (Number(it.grams)>0 ? Math.round(Number(it.grams))+'g' : '')),
      cal:Number(it.cal)||0, pro:Number(it.pro)||0, carb:Number(it.carb)||0, fat:Number(it.fat)||0, mult:1 }))
      .map(_groundItemInTable);
    _photoMeal.name = parsed.meal || words.slice(0,40);
    _photoMeal.assumptions = parsed.assumptions || '';
    _photoMeal.confidence = parsed.confidence || 'medium';
    _photoMeal.low = Number(parsed.cal_low)||0; _photoMeal.high = Number(parsed.cal_high)||0;
    // ONLY IF IT WAS ACTUALLY LOOKED UP. A web-search request now falls through the whole free chain,
    // and the providers past the first two answer from training data rather than searching — a fine
    // answer, but "from the web" printed under a number is a claim about where that number came from.
    // ai-proxy reports which it was.
    _photoMeal.describe = words; _photoMeal.__web = !!data.grounded;
    if(typeof haptic==='function') haptic('success');
  }catch(_e){
    if(typeof showToast==='function'){
      if(_e && _e.why) showToast('Nothing was looked up', _e.why + ' Your words are kept — adjust by hand.');
      else showToast('Nothing solid came back', 'The web did not have it. Your words are kept — adjust by hand.');
    }
  }
  _renderPhotoMeal();
}

// ── WHAT THE MODEL IS TOLD, IN ONE PLACE ───────────────────────────────────────────────────────
// The photo, the words the person typed, and a web lookup all end up asking the same question, so they
// share one prompt. Two findings shaped it:
//  · Nutrition5k (Thames et al., CVPR 2021) measures the halves separately: getting nutrient DENSITY
//    from an image is ~9.5% error, getting MASS is ~29.5%, and asking for both at once is the paper's
//    WORST configuration at 26.1%. So grams are asked for explicitly and resolved against the 77-food
//    table already in this bundle wherever it matches — the model is left the job it is good at.
//  · ACETADA (arXiv 2507.07048, 806 dietitian-verified images) measured CONTEXT against the same
//    photos: Gemini's calorie error fell 211 -> 170 kcal and portion error by ~53g. Every best result
//    included a timestamp or a location. So the meal slot, the hour and this person's own last portion
//    of a food by that name go in — and nothing else about them does.
// WHAT IS DELIBERATELY NOT SENT: bodyweight, sex, calorie target. The photo already leaves the device;
// the body behind it does not need to. nutPromptBlock() keeps the same rule for the text chain.
function _mealPromptCtx(){
  const bits = [];
  try{
    const slot = (typeof currentMealSlot==='function') ? currentMealSlot() : null;
    if(slot) bits.push('This is their ' + slot + '.');
    bits.push('Local time is ' + new Date().toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'}) + '.');
    // Their OWN last portion of a food by this name is the single most useful prior available, and it
    // costs nothing — rememberRecentFood already stores it.
    const rec = (ls('totry_recent_foods') || []).filter(f => f && f.name).slice(0, 8);
    if(rec.length) bits.push('Foods this person logs often, with the portion they usually record: ' +
      rec.map(f => f.name + (f.servings && f.servings[0] && f.servings[0].gramsEquiv ? ' (~' + f.servings[0].gramsEquiv + 'g)' : '')).join('; ') + '.');
  }catch(_){ }
  return bits.join(' ');
}
function _mealPrompt(describe){
  const ctx = _mealPromptCtx();
  return (describe
      ? 'A person photographed a meal AND told you exactly what it is. THEIR WORDS ARE AUTHORITATIVE — they can see the plate and you cannot. Use the photo only to judge how much of it there is. What they said: "' + String(describe).slice(0,300) + '". '
      : 'This is a photo of a meal. ') +
    'Identify EACH distinct food/component SEPARATELY — an open plate with meat and chips on it is TWO items with their own weights, never one combined figure. For each, give the weight in GRAMS of the portion actually shown, reasoning from visual cues (plate size, utensils, a hand). Grams are the number that matters; get those right and the rest follows. ' +
    // ONLY WHAT IS ON THE PLATE. This is the difference between the two ways an estimate goes wrong,
    // and they pull in opposite directions: a component that is not there must never be invented,
    // while fat absorbed INTO a food that IS there is invisible and must be counted. A photo-guessed
    // "typical serving" that adds sauce nobody was given is not an estimate, it is a different meal.
    'ONLY list components you can actually SEE. If there is no sauce on this plate, there is no sauce — do not add a component because the dish usually comes with one. ' +
    'IMPORTANT, and separate from that: for the foods that ARE there, account for realistic cooking fats — the oil they were fried or tossed in, butter, dressing already through them — even though it is not visible as its own thing. That absorbed fat is the #1 reason photo calorie estimates run ~30% too low, so do NOT underestimate fat or portion size (lean toward realistic-to-generous, not optimistic). ' +
    (ctx ? 'Context: ' + ctx + ' ' : '') +
    'Return ONLY this JSON, no markdown: {"meal":"short overall name for the meal","items":[{"food":"one item\'s name","grams":number,"portion":"how you describe that portion, e.g. 1 cup","cal":number,"pro":number,"carb":number,"fat":number}],"cal_low":number,"cal_high":number,"assumptions":"1 short sentence on what you assumed, incl. any hidden fat you added","confidence":"high|medium|low"}. ' +
    'cal_low and cal_high are an honest range for the WHOLE meal — published per-dish error for this task is around 40%, so do not pretend to more precision than that. List 1 to 8 items. If this is not food, return {"error":"no food"}.';
}
// GRAMS FROM THE MODEL, NUTRITION FROM THE TABLE. COMMON_FOODS_RAW is 77 foods, per-100g, already in
// the bundle and already fuzzy-matched offline — it is the "standard portion prior" Cal AI's founders
// describe as how they solved portion size, and it has been sitting here unused by the camera.
// A miss is silent and leaves the model's own numbers exactly as before, because most plates will miss.
function _groundItemInTable(it){
  try{
    if(!it || !(Number(it.grams) > 0)) return it;
    if(typeof searchCommonFoods !== 'function') return it;
    const hit = (searchCommonFoods(it.food, 1) || [])[0];
    if(!hit || !hit.per100 && !(hit.cal > 0)) return it;
    const base = (typeof applyFoodOverride === 'function') ? applyFoodOverride(Object.assign({}, hit)) : hit;
    const g = Number(it.grams);
    const per = k => (Number(base[k]) || 0) * g / 100;
    // Only when the table genuinely has calories for it, or we would zero a real item.
    if(!(per('cal') > 0)) return it;
    return Object.assign({}, it, {
      cal: Math.round(per('cal')), pro: Math.round(per('pro')*10)/10,
      carb: Math.round(per('carb')*10)/10, fat: Math.round(per('fat')*10)/10,
      __grounded: hit.name,
    });
  }catch(_){ return it; }
}

// ── PHOTO MEAL — per-item, editable (beats Cal AI's single-blob) ──────────────────────────────────
// The AI returns each food on the plate separately. Every item is adjustable (− / + scales just that
// item) and removable, with a live total, a meal slot, and honest confidence — then logs as real,
// separate diary items. Cal AI guesses a blob and charges you; this is per-item, correctable, and free.
let _photoMeal = null;
function _pmTotals(){ return (_photoMeal?_photoMeal.items:[]).reduce((a,it)=>{ const m=it.mult||1; a.cal+=it.cal*m; a.pro+=it.pro*m; a.carb+=it.carb*m; a.fat+=it.fat*m; return a; },{cal:0,pro:0,carb:0,fat:0}); }
function _renderPhotoMeal(){
  // NUMBERS OFF REACHES THE CAMERA TOO. applyNutGentle hides a fixed list of static element IDs and
  // #nut-search-results — where the photo card renders — is not one of them, so this function has never
  // consulted nutGentle() at all. The result: the person who turned counting off because counting is
  // the thing that hurt them photographs a plate and is handed a per-item calorie breakdown and a bold
  // gold TOTAL. applyNutGentle's own comment says why that is worse than making no promise: "a numbers
  // off promise that leaks a red over-budget figure two cards down is worse than no promise at all."
  // The card still does its real job — naming what is on the plate, letting them fix it, logging it —
  // it just stops scoring the meal.
  const _pmG = (typeof nutGentle === 'function') && nutGentle();
  const res=document.getElementById('nut-search-results'); if(!res||!_photoMeal) return;
  const pm=_photoMeal, R=n=>Math.round(n), esc=s=>String(s).replace(/</g,'&lt;');
  const tot=_pmTotals();
  const confCol = pm.confidence==='high'?'var(--gr)':pm.confidence==='low'?'var(--re)':'var(--go)';
  const sel = pm.meal || (typeof currentMealSlot==='function'?currentMealSlot():'dinner');
  const rows = pm.items.map((it,i)=>{
    const m=it.mult||1;
    if(pm._weighing){
      // One field per item and nothing else. inputmode decimal so the number pad opens; enter moves on
      // rather than submitting, because a plate is usually more than one weight.
      return ''+
      '<div style="display:flex;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--bd)">'+
        '<div style="flex:1;min-width:0">'+
          '<div style="font-size:var(--t-base);color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(it.food||'Item')+'</div>'+
          (_pmG ? '' : '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:'+(it.__weighed?'var(--gr)':'var(--tx3)')+'">'+R(it.cal*m)+' cal'+(it.__weighed?' · weighed':'')+'</div>')+
        '</div>'+
        '<input id="pm-w-'+i+'" type="number" inputmode="decimal" value="'+(it.grams>0?R(it.grams*m):'')+'" placeholder="g" '+
          'onchange="_pmWeighSet('+i+')" onkeydown="if(event.key===\'Enter\'){event.preventDefault();this.blur();}" '+
          'aria-label="Weight in grams of '+_escFew(it.food||'item')+'" '+
          'style="width:86px;flex-shrink:0;padding:9px;font-size:var(--t-base);text-align:right">'+
        '<div style="font-size:var(--t-sm);color:var(--tx3);flex-shrink:0">g</div>'+
      '</div>';
    }
    if(pm._editing===i){
      // Edit mode — the thing Cal AI won't let you do: correct WHAT it is AND the numbers.
      return ''+
      '<div style="padding:10px 0;border-top:1px solid var(--bd)">'+
        // esc() here only replaces < — fine for the text nodes it also feeds, wrong inside a double-quoted
        // attribute. A 6" Subway steak sub came back from the vision call, saved once, and on the NEXT
        // edit the field read just 6: the quote closed the attribute and the browser parsed the rest of
        // the name as stray attributes. Silent, no undo, and only the name is destroyed. Raising the
        // vision budget to 4000 makes fuller item names — with inches and quotes in them — more likely.
        // _escFew is what every other value="…" in the app uses.
        '<input id="pm-e-name" value="'+_escFew(it.food)+'" placeholder="What is it?" autocomplete="off" style="width:100%;box-sizing:border-box;margin-bottom:6px;font-size:var(--t-base);padding:9px">'+
        // A SCALE BEATS EVERY MODEL, so the person who has one should be able to just say so. Typing
        // grams rescales that item from the density already established for it — by the food table, by
        // their own saved correction, or by the estimate itself — which is one honest number instead of
        // four guessed ones. Nobody has to weigh anything; the box is simply there for whoever can.
        '<div style="display:flex;gap:6px;margin-bottom:6px;align-items:center">'+
          '<input id="pm-e-grams" type="number" inputmode="decimal" value="'+(it.grams>0?R(it.grams*m):'')+'" placeholder="grams" style="flex:1;min-width:0;padding:9px;font-size:var(--t-base)">'+
          '<div style="font-size:var(--t-cap);color:var(--tx3);line-height:1.35;flex:1.6">weighed it? type the grams and I\'ll do the rest</div>'+
        '</div>'+
        '<div style="display:flex;gap:6px;margin-bottom:6px">'+
          '<input id="pm-e-cal" type="number" inputmode="numeric" value="'+R(it.cal*m)+'" placeholder="cal" style="flex:1.3;min-width:0;padding:9px;font-size:var(--t-base)">'+
          '<input id="pm-e-pro" type="number" inputmode="numeric" value="'+R(it.pro*m)+'" placeholder="P" style="flex:1;min-width:0;padding:9px;font-size:var(--t-base)">'+
          '<input id="pm-e-carb" type="number" inputmode="numeric" value="'+R(it.carb*m)+'" placeholder="C" style="flex:1;min-width:0;padding:9px;font-size:var(--t-base)">'+
          '<input id="pm-e-fat" type="number" inputmode="numeric" value="'+R(it.fat*m)+'" placeholder="F" style="flex:1;min-width:0;padding:9px;font-size:var(--t-base)">'+
        '</div>'+
        '<div style="display:flex;gap:6px">'+
          '<button onclick="_pmSaveEdit('+i+')" class="btn primary" style="flex:1;padding:9px;font-size:var(--t-sm);margin:0">Save item</button>'+
          '<button onclick="_pmCancelEdit()" class="btn subtle" style="flex:1;padding:9px;margin:0">Cancel</button>'+
        '</div>'+
      '</div>';
    }
    return ''+
    '<div style="display:flex;align-items:center;gap:5px;padding:9px 0;border-top:1px solid var(--bd)">'+
      '<div style="flex:1;min-width:0;cursor:pointer" onclick="_pmEdit('+i+')">'+
        '<div style="font-size:var(--t-base);color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(it.food||'Tap to name')+'</div>'+
        '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3)">'+
          (_pmG ? (it.portion ? esc(it.portion) : 'logged') + (m!==1?' ×'+m:'')
                : R(it.cal*m)+' cal · P'+R(it.pro*m)+' C'+R(it.carb*m)+' F'+R(it.fat*m)+(it.portion?' · '+esc(it.portion):'')+(m!==1?' ×'+m:''))+
        '</div>'+
      '</div>'+
      '<button onclick="_pmEdit('+i+')" aria-label="edit" title="Fix what it is / the numbers" style="width:30px;height:30px;border-radius:var(--rs);background:var(--bg3);color:var(--tx2);font-size:var(--t-sm);cursor:pointer;flex-shrink:0">'+svgIcon("edit")+'</button>'+
      '<button onclick="_pmAdj('+i+',-0.25)" aria-label="less" style="width:30px;height:30px;border-radius:var(--rs);background:var(--bg3);color:var(--tx2);font-size:var(--t-base);cursor:pointer;flex-shrink:0">−</button>'+
      '<button onclick="_pmAdj('+i+',0.25)" aria-label="more" style="width:30px;height:30px;border-radius:var(--rs);background:var(--bg3);color:var(--tx2);font-size:var(--t-base);cursor:pointer;flex-shrink:0">+</button>'+
      '<button onclick="_pmRemove('+i+')" aria-label="remove" style="width:28px;height:30px;border-radius:var(--rs);background:none;border:none;color:var(--tx3);font-size:var(--t-base);cursor:pointer;flex-shrink:0">×</button>'+
    '</div>'; }).join('');
  const meals=[['breakfast','sunrise','Breakfast'],['lunch','sun','Lunch'],['dinner','moon','Dinner'],['snack','apple','Snack']];
  _foodWaitStop();
  res.innerHTML =
    '<div style="border-radius:var(--r);padding:14px;background:var(--bg2)">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:2px">'+
        '<div style="font-family:var(--font-display);font-weight:700;font-size:var(--t-hd);color:var(--tx);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+svgIcon("camera")+' '+esc(pm.name)+'</div>'+
        (pm.confidence?'<div style="font-family:var(--font-text);font-size:var(--t-micro);color:'+confCol+';text-transform:uppercase;letter-spacing:0.01em;flex-shrink:0">'+esc(pm.confidence)+' confidence</div>':'')+
      '</div>'+
      (pm.assumptions?'<div style="font-size:var(--t-cap);color:var(--tx3);line-height:1.5;margin-bottom:6px">'+esc(pm.assumptions)+'</div>':'')+
      rows+
      // Add a missed item + the hidden-fat one-tap. Photo AI runs ~30% low mainly because cooking oil,
      // butter and dressings are invisible in a 2D image — one tap puts that back. Nobody else does this.
      // TELL IT WHAT YOU ORDERED. The going-out case: a photo cannot see how much meat is under the
      // salad or what the kitchen put in the sauce, and the person sitting in front of it can. Their
      // words are treated as authoritative and the photo is demoted to judging quantity — which is the
      // half a model is actually good at. "Look it up" then reaches the free web-grounded text path for
      // a named dish from a real place.
      '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">'+
        '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px">You can see it — I can\'t</div>'+
        '<input id="pm-describe" value="'+_escFew(pm.describe||'')+'" placeholder="e.g. open plate gyros, large, mixed meat" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:var(--t-base);padding:9px;margin-bottom:6px">'+
        '<div style="display:flex;gap:6px">'+
          '<button onclick="_pmDescribe()" style="flex:1;padding:8px;border-radius:var(--rs);background:var(--go-bg);color:var(--go);font-size:var(--t-cap);cursor:pointer">Use my words</button>'+
          '<button onclick="_pmWebLookup()" title="Search the web for this dish as it is actually served" style="flex:1;padding:8px;border-radius:var(--rs);background:var(--bg3);color:var(--tx2);font-size:var(--t-cap);cursor:pointer">'+svgIcon("search")+' Look it up</button>'+
        '</div>'+
      '</div>'+
      // A SCALE IS THE MOST ACCURATE READING THERE IS, and the photo has already done the hard half by
      // naming what is on the plate. This is the override: keep what it saw, replace how much.
      (pm._weighing
        ? '<button onclick="_pmWeighMode(false)" class="btn primary" style="margin-top:10px">Done weighing</button>'
        : '<button onclick="_pmWeighMode(true)" style="width:100%;margin-top:8px;padding:9px;border-radius:var(--rs);background:var(--bg3);border:1px dashed var(--bd);color:var(--tx2);font-size:var(--t-cap);cursor:pointer">'+svgIcon("scale")+' I weighed it \u00b7 set the grams</button>')+
      '<div style="display:flex;gap:6px;margin-top:8px">'+
        '<button onclick="_pmAddItem()" style="flex:1;padding:8px;border-radius:var(--rs);background:var(--bg3);border:1px dashed var(--bd);color:var(--tx2);font-size:var(--t-cap);cursor:pointer">＋ Add an item</button>'+
        '<button onclick="_pmAddFat()" title="Cooking oil, butter and dressings don\'t show in a photo — this is why AI apps read low" style="flex:1;padding:8px;border-radius:var(--rs);background:var(--bg3);border:1px dashed var(--bd);color:var(--tx2);font-size:var(--t-cap);cursor:pointer">＋ Hidden fat</button>'+
      '</div>'+
      '<div style="display:flex;justify-content:space-between;align-items:center;border-top:2px solid var(--bd);margin-top:10px;padding-top:10px">'+
        '<div style="font-size:var(--t-base);color:var(--tx);font-weight:600">'+(_pmG?'On the plate':'Total')+'</div>'+
        '<div style="font-family:var(--font-text);font-size:var(--t-base);color:var(--go)">'+
          (_pmG ? (pm.items||[]).length + ' item' + ((pm.items||[]).length===1?'':'s')
                : R(tot.cal)+' cal · P'+R(tot.pro)+' C'+R(tot.carb)+' F'+R(tot.fat))+
        '</div>'+
      '</div>'+
      ((!_pmG && (pm.low>0 || pm.high>0) && pm.high>pm.low)
        ? '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-align:right;margin-top:4px">likely '+R(pm.low)+'\u2013'+R(pm.high)+' cal'+(pm.__web?' \u00b7 from the web':'')+'</div>'
        : '')+
      // A LOW-CONFIDENCE ESTIMATE SHOULD SAY SO AND OFFER THE WAY OUT, not commit to a number quietly.
      // This is v570's rule — the app stops saying what it cannot know — applied to the one screen that
      // guesses hardest.
      ((pm.confidence==='low')
        ? '<div style="margin-top:10px;padding:10px;border-radius:var(--rm);background:var(--bg3)">'+
            '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.5;margin-bottom:8px">I am not confident about this one. If you know what it was, telling me beats me guessing.</div>'+
            '<button onclick="document.getElementById(\'pm-describe\')&&document.getElementById(\'pm-describe\').focus()" style="width:100%;padding:9px;border-radius:var(--rs);background:var(--go-bg);color:var(--go);font-size:var(--t-sm);cursor:pointer">Tell me what it was</button>'+
          '</div>'
        : '')+
      '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin:12px 0 6px">Add to</div>'+
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">'+
        meals.map(mm=>'<button type="button" class="qb'+(sel===mm[0]?' on':'')+'" aria-pressed="'+(sel===mm[0])+'" onclick="_pmMeal(\''+mm[0]+'\')">'+mm[2]+'</button>').join('')+
      '</div>'+
      '<button class="btn primary" onclick="_pmLog()">Add '+pm.items.length+' item'+(pm.items.length===1?'':'s')+' to log</button>'+
      // Save the CORRECTED meal so re-logging is identical forever — the consistency Cal AI can\'t give
      // you (it re-scans to a different number every time). Fix it once; it sticks.
      '<button class="btn subtle" onclick="_pmSave()" style="margin-top:6px">'+svgIcon("save")+' Save this meal · re-log it identically</button>'+
      '<div style="font-size:var(--t-cap);color:var(--tx3);text-align:center;padding:8px 0 0;line-height:1.5">Tap any item to fix <b style="color:var(--tx2)">what it is</b> or its numbers. Heads up — photo estimates tend to read <b style="color:var(--tx2)">low</b> on hidden fats, so round up if in doubt.</div>'+
    '</div>';
}
function _pmAdj(i,d){ if(!_photoMeal||!_photoMeal.items[i])return; const it=_photoMeal.items[i]; it.mult=Math.max(0.25, Math.round(((it.mult||1)+d)*4)/4); _renderPhotoMeal(); }
function _pmRemove(i){ if(!_photoMeal)return; if(_photoMeal._editing===i) _photoMeal._editing=null; else if(_photoMeal._editing>i) _photoMeal._editing--; _photoMeal.items.splice(i,1); if(!_photoMeal.items.length){ _photoMeal=null; const res=document.getElementById('nut-search-results'); if(res) res.innerHTML='<p class="empty-note">No items left — snap again or search.</p>'; return; } _renderPhotoMeal(); }
function _pmMeal(m){ if(!_photoMeal)return; _photoMeal.meal=m; _renderPhotoMeal(); }
// Correct WHAT the item is + its macros — the fix Cal AI locks you out of (it hands you one guess).
function _pmEdit(i){ if(!_photoMeal||!_photoMeal.items[i])return; _photoMeal._editing=i; _renderPhotoMeal(); setTimeout(()=>{ const el=document.getElementById('pm-e-name'); if(el){ try{ el.focus(); if(el.value) el.select(); }catch(_){} } }, 40); }
// A SCALE BEATS EVERY MODEL THERE IS. Rescale one item to a weighed number, keeping the density that
// was already established for it — by the food table, by the person's own saved correction, or by the
// estimate itself. Extracted so the edit form and weigh mode cannot drift into two answers for the
// same question. Returns false when there is nothing to scale from, so the caller can leave it alone
// rather than invent a figure.
function _pmRescaleTo(it, grams){
  if(!it || !(grams > 0)) return false;
  const m = it.mult || 1;
  const gOld = Number(it.grams) * m;
  let per = null;
  if(gOld > 0 && it.cal * m > 0){
    per = { cal:it.cal*m/gOld, pro:it.pro*m/gOld, carb:it.carb*m/gOld, fat:it.fat*m/gOld };
  } else {
    // Nothing to scale from — the offline food table is per-100g and needs no network.
    const g = _groundItemInTable({ food:it.food, grams:grams, cal:0, pro:0, carb:0, fat:0 });
    if(g && g.cal > 0) per = { cal:g.cal/grams, pro:g.pro/grams, carb:g.carb/grams, fat:g.fat/grams };
  }
  if(!per || !(per.cal > 0)){ it.grams = grams; it.portion = Math.round(grams)+'g'; return false; }
  it.cal = Math.round(per.cal*grams);
  it.pro = Math.round(per.pro*grams*10)/10;
  it.carb= Math.round(per.carb*grams*10)/10;
  it.fat = Math.round(per.fat*grams*10)/10;
  it.grams = grams; it.mult = 1; it.portion = Math.round(grams)+'g';
  it.__weighed = true; it.__edited = true;
  return true;
}
// WEIGH MODE. The photo says WHAT is on the plate; a scale says how much. Putting the grams box inside
// the per-item edit form meant four taps and five fields per item to use a scale — so it worked and
// nobody would. This turns the whole list into one column of weights: name on the left, grams on the
// right, go down the plate. Nobody has to own a scale, and the person who does should not have to fight
// the app to use it.
function _pmWeighMode(on){
  if(!_photoMeal) return;
  _photoMeal._weighing = !!on;
  _photoMeal._editing = null;
  if(typeof haptic==='function') haptic('tap');
  _renderPhotoMeal();
}
function _pmWeighSet(i){
  if(!_photoMeal || !_photoMeal.items[i]) return;
  const el = document.getElementById('pm-w-'+i);
  const g = parseFloat(el && el.value);
  if(!(g > 0)) return;
  const ok = _pmRescaleTo(_photoMeal.items[i], g);
  if(!ok && typeof showToast==='function')
    showToast('Weight saved', 'I had nothing to scale that one from, so its numbers are unchanged — set them in the item if you know them.');
  _renderPhotoMeal();
}
function _pmSaveEdit(i){
  if(!_photoMeal||!_photoMeal.items[i])return;
  const num=id=>{ const el=document.getElementById(id); const v=parseFloat(el&&el.value); return (isNaN(v)||v<0)?0:v; };
  const name=((document.getElementById('pm-e-name')||{}).value||'').trim();
  const it=_photoMeal.items[i];
  const _wasName = it.food;
  const _m0 = it.mult||1;
  // What the four macro boxes were SHOWING when the form opened — captured before anything is
  // overwritten, because "did they touch the macros?" is the whole question below and comparing a
  // value to itself after the fact always answers yes.
  const R0 = n => Math.round(n);
  const _shown = { cal:R0(it.cal*_m0), pro:R0(it.pro*_m0), carb:R0(it.carb*_m0), fat:R0(it.fat*_m0) };
  const _gOld = Number(it.grams)*_m0, _gNew = num('pm-e-grams');
  const _f = { cal:num('pm-e-cal'), pro:num('pm-e-pro'), carb:num('pm-e-carb'), fat:num('pm-e-fat') };
  const _macrosUntouched = R0(_f.cal)===_shown.cal && R0(_f.pro)===_shown.pro &&
                           R0(_f.carb)===_shown.carb && R0(_f.fat)===_shown.fat;

  it.food = name || it.food || 'Item';
  it.cal=_f.cal; it.pro=_f.pro; it.carb=_f.carb; it.fat=_f.fat;

  // WEIGHED IT. A scale beats every model there is, so if the grams changed and the macro boxes were
  // left alone, the person is telling us the SIZE and not the numbers — rescale from the density
  // already established for this food rather than making them do the arithmetic. If they edited the
  // macros as well, those win: a typed macro is the more specific claim and must not be overwritten.
  if(_gNew > 0 && Math.abs(_gNew - _gOld) > 0.5){
    // The same rescaler weigh mode uses — but only when the macro boxes were left alone. A typed macro
    // is the more specific claim and must never be overwritten by a size change.
    if(_macrosUntouched){
      const _keep = { cal:_shown.cal, pro:_shown.pro, carb:_shown.carb, fat:_shown.fat, grams:_gOld, mult:1 };
      _pmRescaleTo(Object.assign(it, { cal:_keep.cal, pro:_keep.pro, carb:_keep.carb, fat:_keep.fat, grams:_gOld, mult:1 }), _gNew);
    } else {
      it.grams = _gNew; it.portion = Math.round(_gNew)+'g'; it.__weighed = true;
    }
  } else if(_gNew > 0){
    it.grams = _gNew; it.portion = Math.round(_gNew)+'g';
  }

  it.mult=1;
  it.portion = it.portion || 'as entered';
  it.__edited=true;
  // A renamed item is no longer the table row it was matched to.
  if(name && name !== _wasName) it.__grounded = null;
  _photoMeal._editing=null;
  if(typeof haptic==='function') haptic('tap');
  _renderPhotoMeal();
}
function _pmCancelEdit(){
  if(!_photoMeal)return;
  const idx=_photoMeal._editing; _photoMeal._editing=null;
  // A freshly-added blank item that was cancelled shouldn't linger.
  if(idx!=null && _photoMeal.items[idx] && !String(_photoMeal.items[idx].food).trim() && !_photoMeal.items[idx].cal){ _photoMeal.items.splice(idx,1); }
  if(!_photoMeal.items.length){ _photoMeal=null; const res=document.getElementById('nut-search-results'); if(res) res.innerHTML=''; return; }
  _renderPhotoMeal();
}
function _pmAddItem(){ if(!_photoMeal)return; _photoMeal.items.push({food:'',portion:'',cal:0,pro:0,carb:0,fat:0,mult:1}); _pmEdit(_photoMeal.items.length-1); }
function _pmAddFat(){ if(!_photoMeal)return; _photoMeal.items.push({food:'Cooking oil / hidden fat',portion:'~1 tbsp',cal:120,pro:0,carb:0,fat:14,mult:1}); if(typeof haptic==='function') haptic('tap'); _renderPhotoMeal(); }
// Save the corrected photo meal into My Meals (same schema as saveMealGroup) so it re-logs identically
// forever — Cal AI re-scans to a different number each time; a saved meal is one truth, one tap.
async function _pmSave(){
  if(!_photoMeal||!_photoMeal.items.length) return;
  const items=_photoMeal.items.filter(it=>it && (String(it.food).trim() || it.cal));
  if(!items.length){ if(typeof showToast==='function') showToast('Nothing to save','Name or add an item first.'); return; }
  const R=n=>Math.round(n);
  const name=await askText('Save this meal', 'Give it a name and you can re-log it identically any time.', {value:_photoMeal.name||'My meal', confirmLabel:'Save meal'});
  if(!name || !name.trim()) return;
  const saved=ls('totry_saved_meals')||[];
  saved.unshift({ id:Date.now(), name:name.trim(), meal:_photoMeal.meal||currentMealSlot(),
    items: items.map(it=>{ const m=it.mult||1; return { name:it.food||'Item', brand:'', serving:(it.portion||'1 serving')+(m!==1?' ×'+m:''), qty:1, cal:R(it.cal*m), pro:R(it.pro*m), carb:R(it.carb*m), fat:R(it.fat*m), source:'AI photo' }; }) });
  ls('totry_saved_meals', saved.slice(0,30));
  if(typeof haptic==='function') haptic('success');
  if(typeof showToast==='function') showToast('Meal saved ✓', name.trim()+' — one tap to re-log it, same numbers, forever.');
  if(typeof renderYours==='function') renderYours();
}
function _pmLog(){
  if(!_photoMeal||!_photoMeal.items.length) return;
  const items=_photoMeal.items.filter(it=>it && (String(it.food).trim() || it.cal));
  if(!items.length){ if(typeof showToast==='function') showToast('Nothing to log','Name or add an item first.'); return; }
  const today=nutDayKey();
  const log=ls('totry_nutlog')||{}; if(!log[today]) log[today]=[];
  const meal=_photoMeal.meal||(typeof currentMealSlot==='function'?currentMealSlot():'dinner');
  const R=n=>Math.round(n);
  items.forEach(it=>{ const m=it.mult||1; log[today].push({ id:Date.now()+Math.floor(Math.random()*100000), name:it.food||'Item', brand:'', serving:(it.portion||'1 serving')+(m!==1?' ×'+m:''), qty:1, ...nutPick(it, m), meal:meal, source:'AI photo', ts:(typeof nutStampFor==='function'?nutStampFor():new Date().toISOString()) }); });
  ls('totry_nutlog', log);
  // REMEMBER WHAT WAS ON THE PLATE. _pmLog wrote straight into the diary and never told the rest of the
  // app, so a person could photograph their usual chicken and rice, correct the rice from 300 to 200,
  // and the next day the app had learned nothing — not the food, not the correction, not the portion.
  // They photograph it again and spend another vision call on a worse answer than the one they already
  // fixed. rememberRecentFood puts it in Recents (one tap, no AI, works offline); a CORRECTED item also
  // writes a per-100g override, which _quickServing already consults everywhere else in this file.
  items.forEach(it=>{
    try{
      const m = it.mult||1, g = Number(it.grams)*m;
      const food = { name:it.food||'Item', brand:'', source:'AI photo',
                     per100:false, cal:it.cal*m, pro:it.pro*m, carb:it.carb*m, fat:it.fat*m,
                     servings: g>0 ? [Object.assign({ name:(it.portion||Math.round(g)+'g'), gramsEquiv:Math.round(g) },
                                     nutPick(it, m))] : null };
      if(typeof rememberRecentFood==='function') rememberRecentFood(food, meal);
      // Their correction becomes the truth for this food, everywhere — but only with grams to hang it
      // on, or a per-100 figure would be invented from a portion nobody measured.
      if(it.__edited && g > 0 && typeof saveFoodOverride==='function'){
        const per100 = k => Math.round(((Number(it[k])||0) * m) / g * 100 * 10) / 10;
        saveFoodOverride(food, { cal:Math.round(per100('cal')), pro:per100('pro'), carb:per100('carb'), fat:per100('fat') });
      }
    }catch(_){ }
  });
  const n=items.length; _photoMeal=null;
  if(typeof haptic==='function') haptic('success');
  if(typeof nutAdded==='function') nutAdded(meal, n+' item'+(n===1?'':'s'));
  const res=document.getElementById('nut-search-results'); if(res) res.innerHTML='';
  const si=document.getElementById('nut-search-in'); if(si) si.value='';
  if(typeof renderNutritionLog==='function') renderNutritionLog();
}

// ── WHY AM I EATING? — the root cause no mainstream calorie app touches ──────────────────────────
// Research (UCL 2025 + emotional-eating literature): every big tracker counts food but NEVER asks why
// you're eating, and their streaks/targets actively harm mental health. Emotional eating — stress,
// boredom, tiredness, not hunger — is the common root they all ignore. We already have the emotional
// engine (Feeling Door, breath, the Fight), so a calorie log can meet the FEELING, with grace, never
// shame, and never block the eating. Opt-in, never nags. Tags the pattern into self-knowledge.
const _HUNGER_REASONS = [
  { id:'hungry',   emoji:'😋', label:'Actually hungry' },
  { id:'stressed', emoji:'😤', label:'Stressed' },
  { id:'bored',    emoji:'😑', label:'Bored' },
  { id:'tired',    emoji:'😴', label:'Tired' },
  { id:'craving',  emoji:'🌊', label:'A craving' },
  { id:'sad',      emoji:'🌧️', label:'Low / down' },
  { id:'social',   emoji:'🥂', label:'Social / joy' },
  { id:'habit',    emoji:'💭', label:'Just habit' }
];
// PROACTIVE — meet the pattern BEFORE the snack, not only when they tap. Late-evening window (when
// emotional snacking peaks), only for people who've actually shown the pattern (2+ non-hunger checks),
// once per day, dismissible. This is the emotional-eating moat made present — never a nag.
function _emotionalEatCount(){ try{ return (ls('totry_hunger_log')||[]).filter(e=>e && e.id && e.id!=='hungry' && e.id!=='social').length; }catch(_){ return 0; } }
function _hungerCheckedToday(){ try{ const t=dayKeyOf(); return (ls('totry_hunger_log')||[]).some(e=>e && e.ts && dayKeyOf(e.ts)===t); }catch(_){ return false; } }
function _hungerNudgeGo(){ try{ ls('totry_hunger_nudge_day', dayKeyOf()); }catch(_){} openHungerCheck(); }
function _hungerNudgeDismiss(){ try{ ls('totry_hunger_nudge_day', dayKeyOf()); }catch(_){} const el=document.getElementById('nut-hunger-nudge'); if(el){ el.style.display='none'; el.innerHTML=''; } }
function renderHungerNudge(){
  const el=document.getElementById('nut-hunger-nudge'); if(!el) return;
  el.style.display='none'; el.innerHTML='';
  const h=new Date().getHours(); const today=dayKeyOf();
  if(h<20) return;                                  // late-snack window only
  if(_emotionalEatCount()<2) return;                // only once the pattern is real
  if(_hungerCheckedToday()) return;                 // already checked in today
  if(ls('totry_hunger_nudge_day')===today) return;  // once per day, and remembers a dismiss
  el.style.display='block';
  el.innerHTML='<div style="display:flex;align-items:center;gap:10px;background:var(--bg3);border-radius:var(--rm);padding:11px 13px;margin-bottom:12px">'+
    '<div style="font-size:var(--t-xl);flex-shrink:0">'+svgIcon("moon",18)+'</div>'+
    '<div style="flex:1;font-size:var(--t-sm);color:var(--tx2);line-height:1.5">Late-snack hour. Before you reach for it — hungry, or something else?</div>'+
    '<button onclick="_hungerNudgeGo()" style="flex-shrink:0;background:var(--go);border:none;color:var(--on-tint);border-radius:var(--rs);padding:7px 11px;font-size:var(--t-sm);font-weight:600;cursor:pointer">Check in</button>'+
    '<button onclick="_hungerNudgeDismiss()" aria-label="dismiss" style="flex-shrink:0;background:none;border:none;color:var(--tx3);font-size:var(--t-base);cursor:pointer;padding:2px;line-height:1">×</button>'+
  '</div>';
}
function openHungerCheck(){
  closeOpenSheets();
  const m=document.createElement('div'); m.className='modal-bg open'; m.style.alignItems='center';
  m.innerHTML='<div class="modal">'+
    '<div class="modal-handle"></div>'+
    '<h3>Hungry — or something else?</h3>'+
    '<div class="modal-sub">No wrong answer, no judgement. One honest second before you eat — the thing a calorie count can never tell you.</div>'+
    '<div class="moment-list moment-picks">'+iosList(_HUNGER_REASONS.map(r=>iosRow({ title:r.emoji+'\u2002'+r.label, onclick:'_hungerPick(\''+r.id+'\')' })))+'</div>'+
    '<button class="btn quiet" onclick="closeModal(this)">Skip</button>'+
  '</div>';
  document.body.appendChild(m); if(typeof haptic==='function') haptic('tap');
}
function _hungerCount7(id){ try{ const wk=Date.now()-7*86400000; return (ls('totry_hunger_log')||[]).filter(e=>e && e.id===id && e.ts>=wk).length; }catch(_){ return 0; } }
function _hungerPick(id){
  try{ const log=ls('totry_hunger_log')||[]; log.unshift({id, ts:Date.now()}); ls('totry_hunger_log', log.slice(0,300)); if(typeof logEvent==='function') logEvent('hunger_check'); }catch(_){}
  closeOpenSheets();
  if(id==='hungry'){ if(typeof showToast==='function') showToast('Good','Real hunger — fuel up well.'); return; }
  if(id==='social'){ if(typeof showToast==='function') showToast('Enjoy it','Eating for joy, together, is part of a good life — be present.'); return; }
  const R={
    stressed:{t:'Stress, not hunger.', b:'Food quiets it for a minute — then the stress is still there. You’re allowed to eat. But a slow breath might be what you actually need.', move:'breath'},
    bored:{t:'Boredom, not hunger.', b:'The mouth just wants something to do. Water or a 2-minute move often scratches the same itch — no shame if you eat anyway.', move:'act'},
    tired:{t:'That’s tiredness.', b:'Low energy reads as hunger, and tired brains grab quick sugar. Rest or water first if you can — be gentle, you’re running low.', move:null},
    craving:{t:'A craving — a wave.', b:'It crests and passes whether you feed it or not. Want to ride it out first? Either way, no shame.', move:'feel'},
    sad:{t:'Eating the feeling.', b:'Comfort food is real comfort — for a moment. You’re allowed it. But if it’s heavy, a person helps more than a plate.', move:'feel'},
    habit:{t:'Habit, not hunger.', b:'Same time, same reach, not really hungry. Just naming it loosens its grip. Eat if you want — you’re awake to it now.', move:null}
  };
  const r=R[id]||R.habit;
  const n=_hungerCount7(id);
  const patternLine = n>=3 ? '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--go);letter-spacing:0.01em;margin-top:14px;line-height:1.5">That’s '+(n+1)+' times this week you’ve eaten for this, not hunger. Worth knowing — gently.</div>' : '';
  let moveBtn='';
  if(r.move==='feel') moveBtn='<button class="btn primary" onclick="closeModal(this);openFeelingDoor()" style="margin-bottom:8px">Sit with it first</button>';
  else if(r.move==='breath') moveBtn='<button class="btn primary" onclick="closeModal(this);openBreath(\'settle\',{reason:\'eating\'})" style="margin-bottom:8px">One slow breath first</button>';
  else if(r.move==='act') moveBtn='<button class="btn primary" onclick="closeModal(this)" style="margin-bottom:8px">Water / a 2-min move first</button>';
  const mm=document.createElement('div'); mm.className='modal-bg open'; mm.style.alignItems='center';
  mm.innerHTML='<div class="modal">'+
    '<div class="modal-handle"></div>'+
    '<h3>'+r.t+'</h3>'+
    '<div class="modal-sub">'+r.b+'</div>'+
    moveBtn+
    '<button class="btn subtle" onclick="closeModal(this)">Eat anyway — no shame</button>'+
    patternLine+
  '</div>';
  document.body.appendChild(mm); if(typeof haptic==='function') haptic('tap');
}

// ── WS-F: MEAL-PREP + GROCERY LIST ─────────────────────────────────
// AI builds a few days of meals around the user's cal/protein targets + budget/preferences,
// plus a consolidated shopping list. Saveable.
// openMealPlan() lived here — superseded by openFuelPlan(), which is what the Nourish tab's
// "Build my plan" button actually calls. Never referenced once.

// generateMealPlan() lived here — the AI half of the superseded openMealPlan. Its inputs
// (#mealplan-input/-btn/-out) only ever existed inside that modal. Unreferenced; openFuelPlan() is the
// live meal-planning path.


async function estimateMealMacros(description){
  const res=document.getElementById('nut-search-results');
  // Before the model sees it — see the note above. The gate every other free-text door already has.
  try{
    const _c = (typeof detectCrisis === 'function') ? detectCrisis(description) : null;
    if(_c){
      if(res) res.innerHTML = '';
      if(typeof showCrisisResponse === 'function') showCrisisResponse('nut-search-results', _c);
      return null;
    }
  }catch(_){ }
  // Asked before the wait, as the meal photo does it: without a yes nothing was ever going to answer, and this
  // ended in "the connection, or my end" for somebody who had only never been asked.
  if(typeof aiOffNotice==='function' && aiOffNotice('Working out a meal')) return;
  foodWorking(res, 'Working out the macros for "'+String(description||'').slice(0,40)+'"\u2026');
  // Adaptive prompt: honor any quantities the user SPECIFIED (g, ml, count, cups, tbsp) exactly;
  // estimate standard portions ONLY for items left vague. Reason per-item for accuracy, then sum
  // into ONE clean meal entry. Flag which items were estimated vs taken as given.
  const prompt='A person is logging this — it may be a described meal OR a specific branded product (e.g. a protein powder, a snack bar, a supplement) that wasn\'t in the food database:\n\n"'+description+'"\n\n'+
    'If it names a SPECIFIC BRANDED PRODUCT, use your knowledge of that exact product\'s label (per its standard serving — e.g. one scoop for protein powder, one bar, one bottle). If you don\'t know the exact product, estimate from the closest typical product in that category and say so. '+
    'If it\'s a described MEAL, break it into component foods: for ANY item with a stated quantity use it EXACTLY; for vague items assume a normal serving. Then SUM into one entry.\n\n'+
    'Return ONLY this JSON, no markdown:\n'+
    '{"name":"short name","items":[{"food":"item name","amount":"e.g. 1 scoop / 200g","cal":number,"pro":number,"carb":number,"fat":number,"estimated":true_or_false}],'+
    '"total":{"cal":number,"pro":number,"carb":number,"fat":number,"fiber":number,"sugar":number,"sodium":number,"sat_fat":number},'+
    '"vague":true_or_false,'+
    '"note":"1 short sentence: exact product label used, or what you estimated from"}\n'+
    'estimated=false when the amount/product is known precisely, true when assumed. Set vague=true ONLY if too unspecific to estimate at all. Numbers only. sodium in mg. For a protein powder, anchor protein realistically (typically 20-27g per scoop).';
  try{
    const raw=await api('You are a precise nutrition coach. You convert real-world meal descriptions into accurate per-item macros, always respecting any amounts the user specified.',[],prompt,4000,{timeout:22000});
    // api() does NOT throw when every provider fails — it returns '' (03-person.js, "All providers
    // down - return empty string"). So the try block exits normally, the catch never runs, and the
    // v559 `return` that was supposed to keep the connection copy reachable guarded only the
    // JSON.parse path. On a dead connection the person was still told to word their meal differently.
    // An empty reply means nobody answered; it is never a phrasing problem.
    if(!String(raw || '').trim()){
      foodFailed(res, 'I could not work that one out.',
        'That is on me, not on you \u2014 the connection, or my end. Your lunch still counts.',
        'estimateMealMacros('+JSON.stringify(String(description||''))+')');
      return;
    }
    const m=raw.match(/\{[\s\S]*\}/);
    if(m){
      const meal=JSON.parse(m[0]);
      const t=meal.total||{};
      // Stash for the confirm/log step.
      window.__pendingMeal=meal;
      _foodWaitStop();
      setTimeout(function(){_foodReveal(res);},30);
      res.innerHTML='';
      const card=document.createElement('div');
      card.className='food-result';
      card.style.cssText='border:1px solid var(--go-bd);cursor:default';
      const itemsHtml=(meal.items||[]).map(it=>
        '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:var(--t-sm);border-bottom:1px solid var(--bd)">'+
          '<span style="color:var(--tx2)">'+_escFew(it.food||'item')+' <span style="color:var(--tx3)">'+_escFew(it.amount||'')+'</span>'+(it.estimated?' <span style="color:var(--go);font-size:var(--t-micro)">~est</span>':'')+'</span>'+
          ((typeof nutGentle==='function' && nutGentle()) ? '' : '<span style="color:var(--tx3);font-family:var(--font-text);font-size:var(--t-mini);white-space:nowrap">'+Math.round(it.cal||0)+' cal</span>')+
        '</div>').join('');
      // _escFew on BOTH: meal.name is a MODEL'S REPLY, and `description` is what the person typed —
      // which is also what was put in the prompt. CLAUDE.md names this exact pair as one class.
      card.innerHTML='<div class="fr-name" style="margin-bottom:6px">'+_escFew(meal.name||description)+'</div>'+
        (itemsHtml?'<div style="margin:8px 0">'+itemsHtml+'</div>':'')+
        // Same promise, same shape — see the note on the saved-meals shelf.
        (( typeof nutGentle==='function' && nutGentle() ) ? '' :
          '<div class="fr-macros" style="margin-top:8px"><span class="fr-cal">'+Math.round(t.cal||0)+' cal</span><span>P: '+Math.round(t.pro||0)+'g</span><span>C: '+Math.round(t.carb||0)+'g</span><span>F: '+Math.round(t.fat||0)+'g</span></div>') +
        (meal.note?'<div class="fr-brand" style="margin-top:8px">'+_escFew(meal.note)+'</div>':'');
      res.appendChild(card);
      // If the AI judged the description too vague to be confident, be honest about it: we've given
      // the best estimate we can, but accuracy is capped by what they told us. Offer to refine OR log as-is.
      const itemsAllEstimated = (meal.items||[]).length>0 && meal.items.every(i=>i.estimated);
      const isVague = meal.vague === true || itemsAllEstimated;
      if(isVague){
        const vagueNote=document.createElement('div');
        vagueNote.style.cssText='margin-top:10px;padding:10px 12px;background:var(--go-bg);border:1px solid var(--go-bd);border-radius:var(--rs);font-size:var(--t-sm);color:var(--tx2);line-height:1.5';
        vagueNote.innerHTML='<span style="color:var(--go)">'+svgIcon("sparkle",14)+'</span> This was a little vague, so these are estimates. For a more accurate entry, add amounts \u2014 e.g. <span style="color:var(--tx)">\u201c200g chicken, 1 cup rice\u201d</span> \u2014 and search again. Or log the estimate as-is.';
        res.appendChild(vagueNote);
        const refineBtn=document.createElement('button');
        refineBtn.className='btn';
        refineBtn.style.cssText='margin-top:8px;background:var(--bg3);border:1px solid var(--bd)';
        refineBtn.textContent='Refine my description';
        refineBtn.onclick=()=>{ const sIn=document.getElementById('nut-search-in'); if(sIn){ sIn.value=description; sIn.focus(); } res.innerHTML=''; };
        res.appendChild(refineBtn);
      }
      const logBtn=document.createElement('button');
      logBtn.className='btn primary';
      logBtn.style.cssText='margin-top:10px';
      logBtn.textContent='Log this meal'+((typeof nutGentle==='function' && nutGentle()) ? '' : ' · '+Math.round(t.cal||0)+' cal');
      logBtn.onclick=()=>logEstimatedMeal();
      res.appendChild(logBtn);
      const note=document.createElement('p');
      note.style.cssText='font-size:var(--t-cap);color:var(--tx3);text-align:center;padding:10px;line-height:1.5';
      note.textContent='Logs as one combined entry. Items you gave amounts for are used as-is; vague items use normal servings.';
      res.appendChild(note);
      return;
    }
  }catch(e){
    // THIS WROTE TO THE CONSOLE AND LEFT "Working out the macros…" ON SCREEN FOREVER. Alfy stood in a
    // shop with a gyros open plate, typed it in, and watched a pulsing line for a minute and a half
    // before giving up — on 17% battery, Low Power Mode, two bars. api() has a 30s ceiling, so it had
    // already failed; nothing told him, and nothing gave him a way to log his lunch anyway.
    //
    // A failure a person can see and act on is worth more than a perfect estimate they never get. It
    // says what happened, offers the retry, and offers the manual path so the meal still gets logged.
    console.error('Meal estimate failed:', e);
    foodFailed(document.getElementById('nut-search-results'),
      'I could not work that one out.',
      'That is on me, not on you \u2014 the connection, or my end. Your lunch still counts.',
      'estimateMealMacros('+JSON.stringify(String(description||''))+')');
    // Without this return, execution fell through to the phrasing message below and overwrote the
    // connection one — so a dropped signal told the person to word their meal differently, and the
    // sentence written for exactly their situation was unreachable dead code the moment I wrote it.
    return;
  }
  foodFailed(res, 'I could not work that one out.',
      'Try naming it more plainly \u2014 "chicken gyros plate, rice, salad" \u2014 or add it yourself.',
      'estimateMealMacros('+JSON.stringify(String(description||''))+')');
}
// Web-search food lookup: for products not in our databases (branded protein powders, local items).
// Uses the proxy's search-capable path (web_search flag) so it finds the REAL product nutrition
// online rather than guessing from memory. Falls back to a plain estimate if search returns nothing.
async function searchFoodOnline(query){
  // Same gate as estimateMealMacros — this reaches a model too.
  try{
    const _c = (typeof detectCrisis === 'function') ? detectCrisis(query) : null;
    if(_c){
      const _r = document.getElementById('nut-search-results');
      if(_r) _r.innerHTML = '';
      if(typeof showCrisisResponse === 'function') showCrisisResponse('nut-search-results', _c);
      return null;
    }
  }catch(_){ }
  if(typeof aiOffNotice==='function' && aiOffNotice('Looking a food up on the web')) return;
  const res=document.getElementById('nut-search-results');
  // THE MODULE'S OWN CONTRACT, WHICH THIS PATH ALONE IGNORED. foodWorking() exists (line 345) and
  // gives the three things this module decided every food path owes a person while it waits: a
  // ticking count, a way out that still lets them log the meal, and an ending in plain words. This
  // one printed a bare pulsing line instead — 40 seconds of it, with no elapsed time and no exit,
  // and then restarted the clock at "just a moment" for another 24. The contract was written after
  // watching exactly that happen on 17% battery.
  if(res){
    if(typeof foodWorking === 'function') foodWorking(res, 'Looking up ' + query + ' on the web\u2026');
    else res.innerHTML = '<p class="pulsing" style="font-family:var(--font-serif);font-size:var(--t-base);font-style:italic;color:var(--tx3);text-align:center;padding:14px">Searching the web\u2026</p>';
  }
  const prompt='Find the real nutrition facts for this specific food/product by searching the web: "'+query+'".\n'+
    'Prioritise AUSTRALIAN sources and products first (the user base is in Australia): the brand\u2019s AU site, Woolworths/Coles, FSANZ/AUSNUT, then broaden to other regions only if needed.\n'+
    'Use the actual product label. Give values for ONE standard serving (state what the serving is). '+
    'If you genuinely cannot find this exact product, use the closest real match and say so in note.\n\n'+
    'Return ONLY this JSON, no markdown:\n'+
    '{"name":"product name","brand":"brand if known","serving":"e.g. 1 scoop (30g) / 250ml","cal":number,"pro":number,"carb":number,"fat":number,"fiber":number,"sugar":number,"sodium":number,"found":true_or_false,"note":"where this came from"}\n'+
    'Numbers only, sodium in mg. found=false if you had to guess.';
  try{
    // web_search:true asks the proxy to enable its search-capable provider path for this call.
    const raw = await api('You are a nutrition lookup that searches the web for real product data and returns precise label values.', [], prompt, 700, { web_search:true, timeout:40000 });
    const m = raw && raw.match(/\{[\s\S]*\}/);
    if(m){
      const p = JSON.parse(m[0]);
      if(p && (p.cal || p.pro)){
        const food = {
          name: p.name || query,
          brand: (p.brand ? p.brand+' · ' : '') + 'web' + (p.found===false?' (closest match)':''),
          cal: Math.round(p.cal||0), pro: Math.round((p.pro||0)*10)/10,
          carb: Math.round((p.carb||0)*10)/10, fat: Math.round((p.fat||0)*10)/10,
          fiber: _microNum(p.fiber), sugar: _microNum(p.sugar), sodium: _microNum(p.sodium),
          source: 'Web',
          servings: [{ name: p.serving || '1 serving', cal: Math.round(p.cal||0), pro: p.pro||0, carb: p.carb||0, fat: p.fat||0 }]
        };
        // Stash the verified web data so the serving modal can offer an opt-in "share" toggle.
        // Web-sourced = verified (real online label); we mark it so community trusts it over guesses.
        window.__lastWebFood = (p.found!==false) ? {
          name: (p.name||query), brand: p.brand||'', serving: p.serving||'1 serving',
          cal: Math.round(p.cal||0), pro: p.pro||0, carb: p.carb||0, fat: p.fat||0,
          fiber: _microNum(p.fiber), sugar: _microNum(p.sugar), sodium: _microNum(p.sodium), per100: false, verified: true
        } : null;
        openServingModal(food);
        return;
      }
    }
  }catch(e){ console.warn('web food search failed', e); }
  // Fallback: plain estimate
  estimateMealMacros(query);
}
// Logs the pending estimated meal as ONE clean combined entry (with micros).
function logEstimatedMeal(){
  const meal=window.__pendingMeal;
  if(!meal){ showToast('Nothing to log','Describe a meal first.'); return; }
  const t=meal.total||{};
  if(window.__recipeSearch && _recipeTake(meal.name || 'Meal', '', nutPick(t))){ window.__pendingMeal = null; return; }
  const today=nutDayKey();
  const log=ls('totry_nutlog')||{};
  if(!log[today]) log[today]=[];
  log[today].push({
    id: Date.now(),
    ts: (typeof nutStampFor==='function' ? nutStampFor() : new Date().toISOString()),
    date: today,
    name: meal.name || 'Meal',
    meal: currentMealSlot(),
    serving: (meal.items||[]).map(i=>i.amount?(i.amount+' '+i.food):i.food).join(', ').slice(0,120) || '1 serving',
    qty: 1,
    cal: Math.round(t.cal||0),
    pro: Math.round((t.pro||0)*10)/10,
    carb: Math.round((t.carb||0)*10)/10,
    fat: Math.round((t.fat||0)*10)/10,
    fiber: Math.round((t.fiber||0)*10)/10,
    sugar: Math.round((t.sugar||0)*10)/10,
    sodium: Math.round(t.sodium||0),
    sat_fat: Math.round((t.sat_fat||0)*10)/10,
    source: 'AI estimate'
  });
  _pruneNutLog(log);
  ls('totry_nutlog', log);
  if(typeof syncToCloud==='function') syncToCloud();
  window.__pendingMeal=null;
  const sIn=document.getElementById('nut-search-in'); if(sIn) sIn.value='';
  const res=document.getElementById('nut-search-results'); if(res) res.innerHTML='';
  if(typeof renderNutritionLog==='function') renderNutritionLog();
  if(typeof autoTickHabits==='function') autoTickHabits();
  haptic('success'); nutAdded(currentMealSlot(), meal.name||'Meal', Math.round(t.cal||0) + ' cal');
}

// ── BARCODE SCANNER ──────────────────────────────────────────
// THREE PATHS, best first: a real live camera scan in the native app; a photo read by AI vision
// anywhere; and typing the digits, which always works.
//
// The photo path is still the only one the web can offer. Its "fast path" tried BarcodeDetector with a
// comment claiming iOS Safari 17+ supported it — WebKit has never shipped the Shape Detection API, so on
// every iPhone that check was false and EVERY scan went to the AI: a network round trip, a paid call per
// scan, nothing at all offline, and worse accuracy than the decoder Apple has shipped in AVFoundation for
// a decade. That is why BarcodeScannerPlugin exists (AVCaptureMetadataOutput, on-device, no CocoaPods).
// Barcode scanning is the interaction people judge a food tracker by, so it should feel instant.
const LiveScan = {
  _p(){ try{ const P=(window.Capacitor&&window.Capacitor.Plugins)||{}; return P.BarcodeScanner || P.BarcodeScannerPlugin || null; }catch(_){ return null; } },
  // available() used to live here. It asked the plugin and reduced the reply to a boolean, which is
  // what hid the scanner for ever from anyone who had refused the camera once: "refused" and "this
  // device has no camera" both came back false, and only the second deserves silence. CameraAccess
  // .state() keeps them apart and is now the only thing that asks. When that change landed this was
  // rewritten to delegate rather than deleted, with a comment claiming that stopped it being dead
  // code — it did not. Delegating to the thing that replaced you is not a caller, and it left a
  // second public answer to "can the camera be used" that nothing consulted and nothing would have
  // kept in step. One answer, in one place.
  // Digits on a successful read; null if they cancelled or it cannot run (the caller stays put).
  async scan(){
    const p=this._p(); if(!p) return null;
    try{
      const r = await p.scan();
      if(r && r.code) return String(r.code).replace(/\D/g,'');
      if(r && r.available === false && r.reason && typeof showToast==='function'){
        showToast('Camera unavailable', r.reason);
      }
      return null;                       // cancelled: say nothing, they chose
    }catch(e){ console.warn('[LiveScan] scan failed', e); return null; }
  }
};

// ── THE CAMERA, HONESTLY ─────────────────────────────────────────────────────────────────────────
// iOS asks for the camera ONCE. Say "Don't Allow" at any prompt — including the one a meal photo
// raises — and from then on every camera surface in this app is dead, with nothing on screen saying
// why or what to do: the live-scan button was simply hidden, and a `capture=` file input does
// literally nothing when it fires. Hiding is the right default for "this device has no camera"; it
// is a trap for "you said no once, months ago". Reported from a real phone as the camera not working
// like MyFitnessPal and Cal AI do, and this is the likeliest reason it stopped working at all.
//
// Failing CLOSED is correct. Failing SILENTLY is not. One place answers "can the camera be used",
// and one place offers the only way back.
const CameraAccess = {
  // THE ANSWER IS CACHED, AND THAT IS NOT AN OPTIMISATION. Opening a file input has to happen in the
  // same turn as the tap that asked for it — a WKWebView will not raise a picker for a click that
  // arrives after an await, and asking the plugin is a round trip across the native bridge. So
  // snapMeal() reads stateSync() and clicks immediately; warm() is what fills it in, off the tap path.
  // A cold cache is not a failure, it just means the first tap gets the chooser instead of the
  // viewfinder, which is exactly what the app did before any of this existed.
  _state: null,
  stateSync(){ return this._state; },
  warm(){ try{ const r = this.state(); if(r && r.catch) r.catch(function(){}); }catch(_){} },
  // AND IT HAS TO GO STALE. The cache is what lets snapMeal() click in the same turn as the tap, but
  // the whole point of offering Settings is that the person goes and CHANGES the answer — and coming
  // back to an app that still believes the old one is the dead end again with extra steps. The only
  // moment it can change is while we are in the background, so that is exactly when to forget it.
  forget(){ this._state = null; },
  // 'ok' — a camera exists and is not refused (prompt or granted; the OS asks when we actually open it)
  // 'denied' — refused or restricted; nothing will happen until they change it in Settings
  // 'none' — no camera on this device (the Simulator)
  // 'web' — not the native shell, so we cannot know; the file input handles it
  async state(){
    try{
      const p = _bcPlugin();
      if(!p || typeof isNativeApp!=='function' || !isNativeApp()){ this._state = 'web'; return 'web'; }
      const r = await p.isAvailable();
      let v = 'ok';
      if(!r || !r.available) v = 'none';
      else if(r.permission === 'denied' || r.permission === 'restricted') v = 'denied';
      this._state = v;
      return v;
    }catch(_){ this._state = 'web'; return 'web'; }
  },
  canOpenSettings(){
    try{
      const p = _bcPlugin();
      return !!(p && typeof p.openSettings === 'function' && typeof isNativeApp==='function' && isNativeApp());
    }catch(_){ return false; }
  },
  async openSettings(){
    try{
      const p = _bcPlugin();
      if(p && typeof p.openSettings==='function'){ await p.openSettings(); return true; }
    }catch(_){}
    return false;
  },
  // The one sentence a person needs when the camera is refused, plus the way back. Never a dead end:
  // typing the meal and choosing an existing photo both still work, and both are named.
  //
  // OFFERED, NOT FORCED. This used to call openSettings() unconditionally on the same line, so
  // tapping "Snap a meal" with the camera off did not explain anything — it CLOSED THE APP and
  // dropped the person in iOS Settings, mid-meal, without being asked. That is a worse outcome than
  // the dead button it was written to fix. showToast's third argument is a tap handler, so the way
  // back is one tap away and nobody is taken anywhere they did not choose to go.
  explainDenied(alsoOffer){
    const body = 'Camera access is off for To Try. ' + (alsoOffer || 'You can still choose a photo you already took, or type it.');
    const can = this.canOpenSettings();
    if(typeof showToast==='function'){
      showToast('Camera is switched off', body + (can ? ' Tap here to open Settings.' : ''),
        can ? (function(self){ return function(){ self.openSettings(); }; })(this) : undefined);
    }
  }
};

// ONE TAP TO A VIEWFINDER. This is the thing Cal AI and MyFitnessPal do that this did not: they open
// a camera, this opened a MENU. The library is not lost — it moved to chooseMealPhoto(), which is
// offered in "More ways to log" and again whenever the camera cannot be used.
// NOT async, deliberately. The first version awaited CameraAccess.state() — a round trip across the
// native bridge — and only then clicked the file input. A WKWebView will not open a picker for a
// click that arrives after the tap's turn has ended, so on the device this could have opened nothing
// at all: the exact interaction the change existed to fix. Chromium happened to allow it, which is
// why it looked fine in the browser; WebKit is stricter about file inputs and this is the headline
// tap in the food log. Read the cached answer and click in the same turn.
function snapMeal(){
  const st = CameraAccess.stateSync();
  if(st === 'denied'){ _mealCameraOff(); return; }
  // 'ok' goes straight to the viewfinder. 'web', 'none' and a cold cache all take the chooser, which
  // is what the app did before any of this and always works.
  const id = (st === 'ok') ? 'meal-camera-input' : 'meal-photo-input';
  const el = document.getElementById(id) || document.getElementById('meal-photo-input');
  if(el) el.click();
  if(st === null) CameraAccess.warm();   // cold: answer it now so the next tap opens the camera
}
// Re-open whichever door the failed photo came through, so a retry is a retry and not a different
// interaction. Defaults to the camera only when we never recorded a source.
function retryMealPhoto(){
  let from = 'camera';
  try{ from = window.__mealPhotoFrom || 'camera'; }catch(_){}
  return (from === 'library') ? chooseMealPhoto() : snapMeal();
}
// THE EXPLANATION HAS TO BE READABLE. The first version of this opened the photo library and then
// fired a toast — behind the iOS picker it had just raised, so the only sentence telling the person
// why the camera did not open was on a screen nobody was looking at, and gone by the time they came
// back. A sheet instead, with the two things they might actually want. askConfirm resolves in a
// MICROTASK, which is the same task as the button tap, so the file input below still has its user
// gesture; that is the difference between this and awaiting the native bridge.
async function _mealCameraOff(){
  const can = (typeof CameraAccess !== 'undefined') && CameraAccess.canOpenSettings();
  let go = false;
  try{
    go = await askConfirm('Camera access is off',
      'To Try can\u2019t open the camera until you turn it back on' + (can ? ' in Settings' : '') +
      '. Choosing a photo you already took, and typing the meal, both still work.',
      { confirmLabel: can ? 'Open Settings' : 'Choose a photo', cancelLabel: can ? 'Choose a photo instead' : 'Not now', danger: false });
  }catch(_){ go = false; }
  if(go){
    // confirm means Settings where that is possible, and the library where it is not.
    if(can){ CameraAccess.openSettings(); return; }
    chooseMealPhoto(); return;
  }
  // AND CANCEL MEANS WHAT IT SAYS. When Settings cannot be opened the cancel button reads "Not now",
  // and it opened the photo picker anyway — a button that does the thing it offers to skip.
  if(can) chooseMealPhoto();
}
// A plate you already photographed — the reason the plain input exists at all.
function chooseMealPhoto(){
  const el = document.getElementById('meal-photo-input');
  if(el) el.click();
}

// THE CAMERA STAYS UP. Shopping is not one item, and the old shape — scan, dismiss, land back in the
// diary, reopen for the next thing — is the single biggest difference between this and the apps it is
// compared to. In continuous mode the native screen announces each read, this resolves it, and the
// answer is painted OVER the viewfinder. The person scans a trolley without ever leaving the camera.
//
// Everything degrades: no listener support falls back to one-shot, one-shot falls back to the photo
// path, and the photo path falls back to typing the digits. Each of those already worked; this only
// adds the best case on top.
// THE BUTTON IS THE FEATURE. The whole live scanner was built and then the Nourish row still called
// `openBarcodeScanner()` — the PHOTO sheet — with `startLiveBarcodeScan` reachable only from a
// button INSIDE that sheet, starting at `display:none` and revealed after a permission probe. So on
// a phone a person tapped "Scan a barcode" and got a file picker, and the viewfinder sat two taps
// deep behind a sheet they should never see. Built, compiled, shipped, and unreachable: the
// half-applied shape this project records over and over, and I verified the binary instead of the
// experience and reported it working.
// On a phone this goes straight to the camera. The photo sheet is what the WEB gets, because a
// browser cannot do this — it is a fallback, not a front door.
// BOTH NAMES, BECAUSE CAPACITOR CAN REGISTER UNDER EITHER. The Swift sets
// `identifier = "BarcodeScannerPlugin"` and `jsName = "BarcodeScanner"`, and which one appears on
// `window.Capacitor.Plugins` is not something this side gets to assume. Every lookup in the bundle
// asked for `.BarcodeScanner` ONLY — so when it registered under the identifier the plugin was
// invisible, `scanBarcode` fell through to the photo sheet, and the owner saw "the basic camera
// looking thing that it does on pwa" three builds running while I kept reporting the live scanner
// fixed.
// `HealthWrite._p()` four files away already reads `P.HealthWrite || P.HealthWritePlugin`. Somebody
// hit this exact wall on that plugin and solved it; the lesson never crossed to this one. That is
// the half-applied shape this project records more than any other, and it cost three rounds.
function _bcPlugin(){
  try{
    const P = (window.Capacitor && window.Capacitor.Plugins) || {};
    return P.BarcodeScanner || P.BarcodeScannerPlugin || null;
  }catch(_){ return null; }
}
function scanBarcode(){
  let why = '';
  try{
    const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    const P = native && _bcPlugin();
    if(P && typeof startLiveBarcodeScan === 'function'){ startLiveBarcodeScan(); return; }
    why = !native ? 'web' : (!P ? 'plugin' : 'fn');
  }catch(e){ why = 'threw'; }
  // A SILENT FALLBACK IS WHY THIS TOOK FOUR ROUNDS. On a phone this used to drop to the photo sheet
  // without a word, so "there is no camera UI" and "the camera is working but unreachable" looked
  // identical from the outside — to the owner AND to me. On the web the photo path IS the feature
  // and needs no apology; on a phone, dropping to it means something is wrong and the app should
  // say which thing, out loud, rather than quietly handing over a file picker.
  try{
    const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if(native && why && typeof showToast === 'function'){
      showToast('Camera unavailable',
        why === 'plugin' ? 'The scanner isn\u2019t registered in this build \u2014 using a photo instead.'
      : why === 'fn'     ? 'The scanner didn\u2019t load \u2014 using a photo instead.'
      :                    'Couldn\u2019t start the camera \u2014 using a photo instead.');
    }
  }catch(_){ }
  if(typeof openBarcodeScanner === 'function') openBarcodeScanner();
}

async function startLiveBarcodeScan(){
  // ONE SESSION AT A TIME. A double tap on "Scan with camera" registered a SECOND `barcodeScanned`
  // listener for the rest of the session, and every read was then queued twice — a trolley of
  // duplicates with nothing on screen to explain it.
  if(startLiveBarcodeScan._busy) return;
  startLiveBarcodeScan._busy = true;
  try{ await _startLiveBarcodeScan(); }
  finally{ startLiveBarcodeScan._busy = false; }
}
async function _startLiveBarcodeScan(){
  // A new session starts empty. Without this, items stranded by a cancelled sheet last week are
  // still in the array and would be drained into this shop.
  _bcQueue = []; _bcDraining = false; _bcAfterDrain = null;
  // `_bcSeq` IS DELIBERATELY NOT RESET. It is only ever compared for equality, so leaving it
  // monotonic makes every read from a previous session fail `turn === _bcSeq` for free. Resetting it
  // to 0 here defeated the guard at exactly the session boundary, which is the worst place for it:
  // a lookup still in flight when the last session ended came back holding turn 1, matched the new
  // session's first read, and painted a product this camera was never pointed at — and queued it
  // into THIS trolley.
  _bcLookups = []; _bcMisses = []; _bcSessionEnded = false;
  if(typeof _bcPushQueue === 'function') _bcPushQueue();   // an empty trolley at the start of a session, so nothing carries over visually
  // RECIPE MODE IS NOT OURS TO HANDLE. `__recipeScan` says "this scan is for the recipe builder", and
  // `lookupBarcode` consumes it and routes the item into the recipe. A continuous trolley scan has no
  // meaning there — and bypassing lookupBarcode would both log the ingredient to today's diary and
  // leave the flag SET, so the next ordinary scan went into a recipe nobody was building. Hand the
  // whole interaction back to the one-shot path, which already does this correctly.
  try{
    if(typeof window !== 'undefined' && window.__recipeScan){
      const one = await LiveScan.scan();
      if(one === '__manual__'){ _bcManualEntry(); return; }
      if(one) lookupBarcode(one);
      return;
    }
  }catch(_){ }
  const P = _bcPlugin();
  const canStream = !!(P && typeof P.addListener === 'function' && typeof P.showScanResult === 'function');

  if(canStream){
    let handle = null;
    try{
      // TRACK THE PROMISE. `P.scan()` resolves the instant the person taps Done, and a lookup still
      // awaiting the network then pushed its food into `_bcQueue` AFTER the flush had already run —
      // scanned, acknowledged on screen, and silently gone. The handler is a named async function so
      // the promise it returns can be waited on.
      handle = await P.addListener('barcodeScanned', (ev) => {
        const p = _bcOnRead(ev, P);
        try{ _bcLookups.push(p); }catch(_){ }
        return p;
      });
    }catch(_){ handle = null; }

    let r = null;
    try{ r = await P.scan({ continuous: true }); }catch(_){ r = null; }
    try{ if(handle && typeof handle.remove === 'function') await handle.remove(); }catch(_){ }

    // DONE DOES NOT CANCEL WHAT IS IN FLIGHT. Removing the listener stops new reads; it does not
    // abort a lookup already awaiting the network, which `_fetchT` bounds at ~14s across its two
    // bases. Give the quick ones a moment so they drain in the order they were scanned.
    if(_bcLookups.length){
      try{ await Promise.race([ Promise.allSettled(_bcLookups.slice()),
                                new Promise((res) => setTimeout(res, 2500)) ]); }catch(_){ }
    }

    // CLOSE THE SHEET THE SCAN CAME FROM, FIRST. `#barcode-scanner-modal` is appended to body and so
    // sits ABOVE the static `#serving-modal` at the same z-index — so the serving sheet opened
    // UNDERNEATH it and "Add to today's log" could not be tapped. The continuous path cannot log
    // anything without this. The one-shot path never had the bug because `lookupBarcode()` closes
    // the sheet itself, and bypassing lookupBarcode is exactly what lost it.
    try{ if(typeof closeBarcodeScanner === 'function') closeBarcodeScanner(); }catch(_){ }

    // ONLY NOW. `_bcSessionEnded` lets a lookup that lands after the drain re-flush itself instead
    // of being stranded — and it is armed AFTER the camera sheet is removed, because a serving sheet
    // opened while `#barcode-scanner-modal` is still on screen sits UNDERNEATH it and cannot be
    // tapped. That is the bug that made the whole continuous path unable to log anything.
    _bcSessionEnded = true;

    // DRAIN FIRST, THEN THE KEYPAD. Returning past the flush here would silently drop everything
    // they had already scanned before reaching for "Type it instead".
    // SAY WHY, AND OFFER THE WAY BACK. The plugin distinguishes "no camera" from "you declined" and
    // returns the exact sentence to show — and this threw it away, so declining the prompt made the
    // button do NOTHING, visibly or otherwise. That is the reported "the camera doesn't work like
    // MyFitnessPal does" in one line of missing handling, and iOS asks exactly once: Settings is the
    // only way back.
    if(r && r.available === false){
      _bcCameraUnavailable(r);
      _bcFlushQueue();
      return;
    }
    if(r && r.manual) _bcAfterDrain = _bcManualEntry;
    else if(_bcMisses.length) _bcAfterDrain = _bcMissesOffer;
    _bcFlushQueue();
    return;
  }

  // One-shot: the path that existed before, unchanged.
  const res = await LiveScan.scan();
  if(res === '__manual__'){ _bcManualEntry(); return; }
  if(!res) return;                       // cancelled or unavailable — the photo path is still on screen
  const st = document.getElementById('barcode-photo-status');
  if(st) st.innerHTML = '<span style="color:var(--gr)">Found ' + _escFew(res) + ' \u2014 looking it up\u2026</span>';
  if(typeof haptic==='function') haptic('success');
  lookupBarcode(res);
}

// ONE READ, START TO FINISH. Extracted from the listener so its promise can be tracked.
async function _bcOnRead(ev, P){
  const code = String((ev && ev.code) || '').replace(/\D/g, '');
  if(!code) return;
  // WHICH SCAN IS THE PERSON LOOKING AT? Two different barcodes read a second apart are two
  // concurrent lookups, and Open Food Facts does not answer them in the order they were asked — a
  // slow first product painted its card OVER the second one's, so the viewfinder named a product
  // the camera was no longer pointed at. Only the CARD is suppressed when a newer read has
  // overtaken this one; the food is queued either way, because a card is a statement about the
  // thing in your hand and the queue is a record of what you scanned.
  const turn = ++_bcSeq;
  try{
    const known = (typeof barcodeRecall === 'function') ? barcodeRecall(code) : null;
    const food = known || await _bcFetchForScanner(code);
    const latest = (turn === _bcSeq);
    // A FOOD WITH NO CALORIE FIGURE IS NOT LOGGABLE, and must not be cached either. Open Food
    // Facts is a public wiki: plenty of products carry a name and nothing else, and queueing one
    // put 0 cal in the diary under a name the person would believe — then the memory cached that
    // zero and every later scan of it returned 0 for good. This project already fixed exactly this
    // for USDA; the flag has to be the ABSENCE of a figure, not a value of 0, because a genuinely
    // calorie-free food (water) legitimately reports 0.
    if(food && !(food.cal > 0) && !food.__zeroOk){
      _bcMissAdd(code);
      if(latest) await P.showScanResult({ title: food.name || 'No nutrition data',
        sub: 'No calories on record \u2014 tap Done to add it yourself', ok: false });
    } else if(food){
      if(!known && typeof barcodeRemember === 'function') barcodeRemember(code, food);
      _bcQueueAdd(food, code);
      if(latest) await P.showScanResult({ title: food.name || 'Added',
        // NOT "added to today" — nothing is in the diary until they confirm the serving. The card
        // said it was, which made a cancelled sheet silent data loss.
        sub: (food.cal != null ? food.cal + ' cal/100g \u00b7 ' : '') + 'scanned \u00b7 confirm when done',
        ok: true });
    } else {
      // A MISS NEEDS A ROUTE, NOT A VERDICT. "Not in the database" inside the viewfinder is the end
      // of the road: by the time the camera closes the number is gone, and copying thirteen digits
      // off a tin by hand is the exact job the camera was opened for. Keep it and offer it after
      // the real items are logged.
      _bcMissAdd(code);
      if(latest) await P.showScanResult({ title: 'Not in the database',
        sub: code + ' \u00b7 tap Done to add it yourself', ok: false });
    }
  }catch(_){
    try{ if(turn === _bcSeq) await P.showScanResult({ title: 'Could not look that up',
                                                     sub: 'Check your connection', ok: false }); }catch(__){}
  }
}

// The camera could not open, and the person is owed the reason plus the one way back. iOS asks for
// the camera ONCE: after "Don't Allow" every camera surface in this app is dead, and hiding the
// button is right for "this device has no camera" and a trap for "you said no once in March".
function _bcCameraUnavailable(r){
  const denied = (r && (r.permission === 'denied' || /declined|off for/i.test(r.reason || '')));
  const why = (r && r.reason) || 'The camera could not be opened.';
  const st = document.getElementById('barcode-photo-status');
  if(st){
    st.innerHTML = '<span style="color:var(--tx2)">' + _escFew(why) + '</span>' +
      (denied ? ' <button class="btn quiet" style="width:auto;padding:4px 10px;margin-top:6px" onclick="_bcOpenSettings()">Open Settings</button>' : '');
  } else if(typeof showToast === 'function'){
    showToast(denied ? 'Camera is off' : 'No camera', why);
  }
}
function _bcOpenSettings(){
  try{
    const P = _bcPlugin();
    if(P && P.openSettings) P.openSettings();
  }catch(_){ }
}

// Scanned items are held until the camera closes, then logged in one go — so a trolley of six things
// is six taps of the scanner and ONE write, rather than six sheets fighting the viewfinder.
let _bcQueue = [];
// A DRAIN IS A STATE, NOT A SIDE EFFECT. The first cut hooked `_bcNext()` unconditionally onto the
// end of addFoodToLog — which is the app's UNIVERSAL food logger, used by search, recents, favourites
// and custom foods, not just the scanner. With no reset on _bcQueue and a serving sheet whose Cancel
// button calls nothing, cancelling one sheet stranded the rest in memory; then ANY later food log, in
// any tab, on any day, advanced the queue and opened a serving sheet for a tin from a shop days ago —
// and confirming it dated that tin TODAY. Food in the diary on a day they did not eat it.
// Declared HERE rather than beside addFoodToLog on purpose: one shared top-level scope, and a `let`
// below the hook would be in its temporal dead zone, where the hook's own catch(_) would swallow the
// ReferenceError exactly as the `const ic` calendar crash did.
let _bcDraining = false;
let _bcAfterDrain = null;
// Reads in flight, so the Done tap can wait for them; the sequence number of the newest read, so a
// slow one cannot paint its card over a newer one; and whether the session has ended, which is what
// lets a straggler drain itself instead of sitting in the array until the next scan clears it.
let _bcLookups = [];
let _bcSeq = 0;
let _bcSessionEnded = false;
// Pushes the whole queue to the viewfinder. ALWAYS the full array — the JS owns this state, so
// last-write-wins is correct and there is no incremental form to get out of step.
function _bcPushQueue(){
  try{
    const P = _bcPlugin();
    if(P && typeof P.setScanQueue === 'function'){
      P.setScanQueue({ items: _bcQueue.map(function(it){
        return { name: (it.food && it.food.name) || 'Unknown',
                 cal: (it.food && typeof it.food.cal === 'number') ? it.food.cal : null,
                 img: (it.food && it.food.img) || '', n: it.n || 1 };
      }) });
    }
  }catch(_){ }
}
function _bcQueueAdd(food, code){
  try{
    // A TROLLEY HOLDS THREE IDENTICAL YOGHURTS. The native debounce latches on the SINGLE previous
    // code and clears the moment a different one is seen, so A→B→A reads twice — correctly, because
    // that is a person deliberately scanning a second tub. This used to push a second row; it counts
    // instead, so the strip reads "Weet-Bix ×2" and the drain opens ONE serving sheet at quantity 2
    // rather than two sheets. The 0.4s re-aim debounce is untouched: it stops the ACCIDENTAL repeat
    // from holding the phone still, which is a different thing and already solved.
    const same = _bcQueue.find(function(it){ return it.code === code; });
    if(same){ same.n = (same.n || 1) + 1; if(typeof _bcPushQueue === 'function') _bcPushQueue(); return; }
    _bcQueue.push({ food: food, code: code, n: 1 });
    // A LATE ARRIVAL MUST NOT BE STRANDED. If the drain already finished (or never started, because
    // the queue was empty when Done was tapped) nothing will come back for this item — the next
    // session resets the array and the food the person scanned and watched being acknowledged is
    // gone. Mid-drain needs nothing: `addFoodToLog` calls `_bcNext()` and will reach it.
    //
    // BUT NOT OVER A SHEET THAT IS ALREADY OPEN, and this is the first version of this line MOVING
    // the bug rather than fixing it. `_bcNext` clears `_bcDraining` when the LAST queued item opens
    // its sheet (`else _bcDraining = _bcQueue.length > 0`), so "the drain is finished" is also true
    // while the person is entering a quantity — and `openServingModal` rewrites that one static
    // sheet, swapping the product under their finger. `askConfirm` is the same hazard from the other
    // side: it appends a `modal-locked` dialog AFTER the static sheet in DOM order, at the same
    // z-index, so a sheet opened beneath it cannot be seen or tapped. Confirming or closing whatever
    // is open calls `_bcNext`/`_bcSettle` and reaches this item, so deferring costs nothing.
    if(typeof _bcPushQueue === 'function') _bcPushQueue();
    if(_bcSessionEnded && !_bcDraining && !_bcSheetUp()) _bcFlushQueue();
  }catch(_){ }
}
// Barcodes the database could not answer for. Capped and de-duplicated: a trolley scan can sweep the
// same unknown tin twice, and offering it twice is worse than not offering it.
let _bcMisses = [];
// Is anything already on screen that a serving sheet would land under, or replace? `#serving-modal`
// is the single STATIC sheet every food goes through, and any `.modal-bg.open` appended to body sits
// above it at the same z-index.
function _bcSheetUp(){
  try{
    const sv = document.getElementById('serving-modal');
    if(sv && sv.classList.contains('open')) return true;
    return !!document.querySelector('.modal-bg.open');
  }catch(_){ return false; }
}
// Called when a sheet closes, so anything parked by the guard above gets its turn. Safe to call
// when there is nothing waiting.
function _bcSettle(){
  try{
    if(!_bcSessionEnded || _bcDraining || _bcSheetUp()) return;
    if(_bcQueue.length){ _bcFlushQueue(); return; }
    // A MISS THAT LANDED LATE HAD NOTHING TO OFFER IT. `_bcAfterDrain` is chosen once, before the
    // flush — so an unknown tin whose lookup had not answered by the Done tap was added to
    // `_bcMisses` after that decision and sat there until the next session wiped it. The person
    // scanned it, watched the camera close, and nothing happened: exactly the dead end this whole
    // feature exists to remove.
    if(_bcMisses.length) _bcMissesOffer();
  }catch(_){ }
}
function _bcMissAdd(code){
  try{
    if(code && _bcMisses.indexOf(code) < 0 && _bcMisses.length < 20) _bcMisses.push(code);
    if(_bcSessionEnded && !_bcDraining && !_bcSheetUp()) _bcMissesOffer();
  }catch(_){ }
}
// Offered once the real items are logged, never instead of them — this runs from `_bcAfterDrain`.
// It ASKS. Opening the custom-food creator unbidden for a tin somebody scanned by accident is a
// takeover, and this app does not do those.
function _bcMissesOffer(){
  const codes = _bcMisses.slice();
  _bcMisses = [];
  if(!codes.length) return;
  const n = codes.length;
  if(typeof askConfirm !== 'function'){ _bcCreateFor(codes[0]); return; }
  Promise.resolve(askConfirm(
      n === 1 ? 'One barcode wasn\u2019t in the database' : n + ' barcodes weren\u2019t in the database',
      // SAY WHAT ACTUALLY HAPPENS. The first version promised "we\u2019ll start with the first",
      // which reads as a queue, and then offered `codes[0]` and dropped the rest — the person was
      // back to copying twelve digits off a tin, which is the job the camera was opened for. One is
      // offered; the others are named as not kept, so nobody waits for a prompt that is not coming.
      n === 1 ? 'Add it once and every later scan of it is instant.'
              : 'You can add one now. The others aren\u2019t saved \u2014 scan them again when you have a moment.',
      { confirmLabel: 'Add it now', cancelLabel: 'Not now', danger: false }))
    .then(function(yes){ if(yes) _bcCreateFor(codes[0]); })
    .catch(function(){});
}

// DRIVE THE EXISTING SHEET, DO NOT REIMPLEMENT IT. The first cut of this built log entries itself and
// called `addFoodToLog(food, 100)` — which takes NO arguments, reads `sm-qty` and `sm-serving-select`
// out of the serving modal's own DOM, and carries the micronutrient scaling where this project's
// 100x-sodium bug lived twice. Writing a second copy of that was the actual risk, not the saved taps.
// So each scanned item is handed to the sheet that already knows how, one after another, and the win
// stands: the camera stayed up for the whole trolley instead of once per item.
function _bcFlushQueue(){
  if(!_bcQueue.length){ _bcDraining = false; _bcRunAfterDrain(); return; }
  _bcDraining = true;
  _bcNext();
}
function _bcRunAfterDrain(){
  const fn = _bcAfterDrain; _bcAfterDrain = null;
  if(typeof fn === 'function'){ try{ fn(); }catch(_){ } }
}
// NOTHING IS IN THE DIARY UNTIL THEY CONFIRM, so leaving the queue has to SAY what it dropped. The
// scanner card used to read "added to today" while the item sat only in this array — so a silent
// drop here would be data loss the person had already been told did not happen.
function _bcAbandonQueue(){
  const left = _bcQueue.length;
  _bcQueue = [];
  _bcDraining = false;
  if(left && typeof showToast === 'function')
    showToast('Not logged', left + ' scanned item' + (left === 1 ? '' : 's') + ' discarded — scan again when you are ready.');
  _bcRunAfterDrain();
}
// One place that closes the sheet, so the Cancel button and the queue cannot drift apart. The button
// used to inline `classList.remove('open')` in the shell, where no check in the gate could see it.
function closeServingModal(){
  try{ document.getElementById('serving-modal')?.classList.remove('open'); }catch(_){ }
  _bcAbandonQueue();
}
function _bcNext(){
  const it = _bcQueue.shift();
  if(typeof _bcPushQueue === 'function') _bcPushQueue();
  // THE FLAG IS CLEARED ON EVERY EXIT, the catch included. Leaving it latched on a throw would mean
  // the next ordinary food log advances the queue again — the same bug through another door.
  if(!it){ _bcDraining = false; _bcRunAfterDrain(); return; }
  const left = _bcQueue.length;
  try{
    if(typeof openServingModal === 'function'){
      // THE PRODUCT'S OWN SERVING FIRST. Hardcoding a single "100g" meant a 330ml can opened at
      // 100ml and a 45g bar at 100g — the person confirms what the sheet offers, so the default IS
      // the number that lands in the diary.
      const f = it.food, servings = [];
      const sq = parseFloat(f.serving_quantity || 0) || 0;
      if(sq > 0){
        const k = sq / 100;
        servings.push({ name: (f.serving_size || (sq + 'g')), gramsEquiv: sq, cal: Math.round((f.cal || 0) * k),
                        pro: Math.round((f.pro || 0) * k * 10) / 10,
                        carb: Math.round((f.carb || 0) * k * 10) / 10,
                        fat: Math.round((f.fat || 0) * k * 10) / 10 });
      }
      servings.push({ name: '100g', cal: f.cal, pro: f.pro, carb: f.carb, fat: f.fat });
      openServingModal(Object.assign({}, f, { servings: servings }));
      if(left && typeof showToast === 'function')
        showToast('Scanned', left + ' more waiting — set this one and the next opens.');
      else _bcDraining = _bcQueue.length > 0;
    }
  }catch(_){ _bcDraining = false; _bcRunAfterDrain(); }
}

// The scanner's own lookup: the memory first, then Open Food Facts. Deliberately NOT lookupBarcode(),
// which renders a card into the food-search results — there is no such list on screen while the
// camera is up, and calling it would paint into a sheet nobody can see.
async function _bcFetchForScanner(code){
  for(const base of ['https://world.openfoodfacts.org', 'https://us.openfoodfacts.org']){
    try{
      const r = await _fetchT(base + '/api/v2/product/' + encodeURIComponent(code) + '.json', 7000);
      if(!r.ok) continue;
      const j = await r.json();
      if(j.status !== 1 || !j.product) continue;
      const p = j.product, n = p.nutriments || {};
      const servingG = parseFloat(n.serving_quantity || p.serving_quantity || 0) || 0;
      const per100 = (b) => {
        const v = n[b + '_100g'];
        if(v != null && v !== '' && !isNaN(v) && Number(v) !== 0) return Number(v);
        const s = n[b + '_serving'];
        if(s != null && s !== '' && !isNaN(s) && servingG > 0) return Number(s) * 100 / servingG;
        return Number(v) || 0;
      };
      let cal = per100('energy-kcal');
      if(!cal){ const ej = per100('energy'); if(ej) cal = ej / 4.184; }
      // CARRY WHAT THE TYPED PATH CARRIES. `barcode` is the key saved label corrections are stored
      // under, so omitting it meant a correction the person had already made stopped applying; and a
      // food with no micronutrient panel, once written into the barcode memory, is what every later
      // scan of that product returns. A thin cache entry is permanent.
      const mg = (b, f) => { const v = per100(b); return v ? Math.round(v * (f || 1) * 10) / 10 : 0; };
      return { per100: true, barcode: code,
               name: p.product_name || p.generic_name || 'Unknown product',
               // THE PICTURE WAS ALWAYS ON THE WIRE. Open Food Facts returns image_front_small_url
               // on every record with a photo and nothing in this bundle has ever read it. A
               // reused barcode or a regional pack variant is the most common way this lookup is
               // wrong, and the thumbnail is the only thing that lets somebody catch it while the
               // tin is still in their hand rather than after it is in the diary.
               img: p.image_front_small_url || p.image_small_url || '',
               brand: p.brands || '', cal: Math.round(cal || 0),
               pro: Math.round(per100('proteins') * 10) / 10,
               carb: Math.round(per100('carbohydrates') * 10) / 10,
               fat: Math.round(per100('fat') * 10) / 10,
               fiber: mg('fiber'), sugar: mg('sugars'), sat_fat: mg('saturated-fat'),
               sodium: mg('sodium', 1000), calcium: mg('calcium', 1000), iron: mg('iron', 1000),
               potassium: mg('potassium', 1000), vit_c: mg('vitamin-c', 1000),
               serving_size: p.serving_size || '', serving_quantity: servingG || 0,
               source: 'Open Food Facts' };
    }catch(_){ /* try the mirror */ }
  }
  return null;
}

// "Type it instead", from inside the camera. A scuffed or curved barcode is ordinary, and the answer
// is the keypad — not being dropped back in the diary to go and find it.
function _bcManualEntry(){
  if(typeof askText !== 'function'){ if(typeof openBarcodeScanner === 'function') openBarcodeScanner(); return; }
  Promise.resolve(askText('Type the barcode', 'The digits printed under the stripes.',
                          { type: 'number', confirmLabel: 'Look it up' }))
    .then(function(v){
      const code = String(v || '').replace(/\D/g, '');
      if(code) lookupBarcode(code);
    }).catch(function(){});
}
async function openBarcodeScanner(){
  const m = document.createElement('div');
  m.id = 'barcode-scanner-modal';   // so closeBarcodeScanner removes THIS sheet and not the caller's
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:8px">Scan a barcode</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:14px;line-height:1.5">The barcode itself \u2014 the striped lines and digits, not the meal. Take a photo or pick one from your library, and we\'ll read the number and look it up.</p>' +
    // NO capture= HERE, DELIBERATELY. capture="environment" does not "hint" the rear camera on iOS — it
    // FORCES it, removing Photo Library from the picker entirely, while the sheet copy promised a
    // library option that could never appear. Without it iOS offers Photo Library / Take Photo /
    // Choose File, which is what a person wants when the barcode is in a photo they already took.
    // Revealed only when a live scan can really happen (native + camera + permission not denied), so it
    // is never a button that does nothing. Fails closed.
    '<button class="btn primary" id="barcode-live-btn" style="display:none;margin-bottom:8px" onclick="startLiveBarcodeScan()">'+svgIcon("barcode")+' Scan with camera</button>' +
    '<input type="file" id="barcode-photo-input" accept="image/*" style="display:none" onchange="readBarcodePhoto(event)">' +
    '<button class="btn primary" id="barcode-photo-btn" onclick="document.getElementById(\'barcode-photo-input\').click()" style="margin-bottom:8px">'+svgIcon("camera")+' Barcode photo \u2014 take or choose</button>' +
    '<div id="barcode-photo-status" style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3);text-align:center;margin:6px 0;min-height:16px"></div>' +
    '<div style="display:flex;align-items:center;gap:8px;margin:10px 0"><div style="flex:1;height:1px;background:var(--bd)"></div><span style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em">or type it</span><div style="flex:1;height:1px;background:var(--bd)"></div></div>' +
    '<input type="text" id="barcode-manual" placeholder="e.g. 5060337504331" inputmode="numeric" style="font-family:var(--font-text);margin-bottom:10px">' +
    '<button class="btn" onclick="lookupBarcode(document.getElementById(\'barcode-manual\').value)" style="margin-bottom:8px;background:var(--bg3)">Look up number</button>' +
    '<button class="btn quiet" onclick="closeBarcodeScanner()">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  // Async, after the modal exists: reveal the live scanner and step the photo button down to secondary,
  // since photo-plus-AI is the fallback once a real scanner is available.
  try{
    CameraAccess.state().then(function(st){
      const b = document.getElementById('barcode-live-btn');
      const ph = document.getElementById('barcode-photo-btn');
      if(st === 'ok'){
        if(b) b.style.display='';
        if(ph){ ph.className='btn'; ph.style.background='var(--bg3)'; ph.style.border='1px solid var(--bd)'; }
        return;
      }
      // DENIED IS NOT THE SAME AS ABSENT, and it used to be treated as absent. A person who tapped
      // "Don't Allow" once got a sheet with no scanner in it and no way to learn why — the feature
      // did not look broken, it looked like it had never existed. The button stays, says what is
      // actually wrong, and goes to the one place that can fix it.
      if(st === 'denied' && b){
        b.style.display='';
        b.className='btn';
        b.style.background='var(--bg3)'; b.style.border='1px solid var(--bd)'; b.style.color='var(--tx2)';
        b.textContent='Camera is off \u2014 turn it on';
        b.setAttribute('aria-label','Camera access is off for To Try. Opens Settings.');
        b.onclick=function(){ CameraAccess.explainDenied('The photo and the number below both still work.'); };
      }
      // 'none' (no camera) and 'web' (cannot know) keep the old behaviour: stay hidden rather than
      // offer a button that genuinely cannot do anything.
    });
  }catch(_){}
}

// Reads the barcode digits out of a photo using the AI vision model, then looks them up.
async function readBarcodePhoto(event){
  const file = event.target.files?.[0];
  if(!file) return;
  if(!file.type.startsWith('image/')){ showToast('Wrong file', 'Please choose an image.'); return; }
  const statusEl = document.getElementById('barcode-photo-status');
  if(statusEl){ statusEl.innerHTML = '<span class="pulsing">Reading barcode...</span>'; }

  // Normalise ANY image (HEIC, webp, huge photos) to a canvas bitmap first. This guarantees the
  // BarcodeDetector and the AI fallback both get a format they can read, instead of failing on
  // iPhone HEIC or odd formats. We downscale very large photos for speed too.
  async function toBitmap(f){
    try{ return await createImageBitmap(f); }
    catch(_){
      // Fallback: load via an <img> (handles HEIC that the browser can decode for display) → canvas
      return await new Promise((resolve,reject)=>{
        const url=URL.createObjectURL(f);
        const img=new Image();
        img.onload=()=>{ URL.revokeObjectURL(url); resolve(img); };
        img.onerror=()=>{ URL.revokeObjectURL(url); reject(new Error('decode failed')); };
        img.src=url;
      });
    }
  }
  function bitmapToCanvas(bmp){
    const w=bmp.width||bmp.naturalWidth, h=bmp.height||bmp.naturalHeight;
    const scale=Math.min(1, 1600/Math.max(w,h)); // cap longest side at 1600px
    const cw=Math.round(w*scale), ch=Math.round(h*scale);
    const cv=document.createElement('canvas'); cv.width=cw; cv.height=ch;
    cv.getContext('2d').drawImage(bmp, 0,0, cw,ch);
    return cv;
  }

  // FAST PATH: native BarcodeDetector (iOS Safari 17+, Chrome Android). Instant, accurate, offline.
  try{
    if('BarcodeDetector' in window){
      const det = new BarcodeDetector({ formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf'] });
      const bmp = await toBitmap(file);
      const canvas = bitmapToCanvas(bmp);
      try{ bmp.close && bmp.close(); }catch(_){}
      const codes = await det.detect(canvas);
      if(codes && codes.length){
        const digits = String(codes[0].rawValue||'').replace(/\D/g,'');
        if(digits.length >= 6){
          if(statusEl) statusEl.innerHTML = '<span style="color:var(--gr)">Found '+digits+' — looking it up...</span>';
          lookupBarcode(digits);
          return;
        }
      }
    }
  }catch(e){ console.warn('BarcodeDetector failed, falling back to AI vision', e); }

  // AI VISION FALLBACK — convert to a clean JPEG data URL so the model always gets a readable image.
  let base64='', mime='image/jpeg';
  try{
    const bmp = await toBitmap(file);
    const canvas = bitmapToCanvas(bmp);
    try{ bmp.close && bmp.close(); }catch(_){}
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    base64 = dataUrl.split(',')[1];
  }catch(convErr){
    // Last resort: read the raw file as-is
    try{
      const buf = await file.arrayBuffer();
      base64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      mime = file.type || 'image/jpeg';
    }catch(_){
      if(statusEl) statusEl.innerHTML = '<span style="color:var(--re)">Couldn\'t read that image. Try another photo or type the number below.</span>';
      return;
    }
  }
  await _barcodeVisionLookup(base64, mime, statusEl);
}
// AI vision barcode read, split out so the photo handler stays clean.
async function _barcodeVisionLookup(base64, mime, statusEl){
    // Its own guard rather than one in the caller: the barcode photo path reaches this directly, and
    // the status line two lines down would otherwise blame the image for a choice the person made.
    if(typeof aiOffNotice==='function' && aiOffNotice('Reading a barcode from a photo')){
      if(statusEl) statusEl.innerHTML = '<span style="color:var(--tx3)">The coach is off \u2014 type the number below instead.</span>';
      return;
    }
    try{
      const prompt = 'This image contains a product barcode (EAN-13, EAN-8, UPC-A, or UPC-E). Read the digits printed beneath or beside the barcode lines. Return ONLY valid JSON, no markdown: {"barcode":"the digits as a string, no spaces","confidence":"high|medium|low"}. If you cannot read any barcode digits, return {"error":"no barcode"}.';
      const {data, error} = await Promise.race([
        aiInvoke({ action:'vision', prompt, image_base64: base64, image_mime: mime, max_tokens: 200 }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Timed out')), 30000))
      ]).catch(e => ({ error: e }));
      
      if(error || !data?.text){
        // Refused by the server, so a clearer photo would not help: say why, quietly, not in red.
        const _why = (typeof aiRefusalLine === 'function') ? aiRefusalLine(error) : null;
        if(_why){
          if(statusEl) statusEl.innerHTML = '<span style="color:var(--tx3)">' + _escFew(_why) + ' You can type the number below.</span>';
          return;
        }
        if(statusEl) statusEl.innerHTML = '<span style="color:var(--re)">Couldn\'t read it. Try a clearer, closer photo — or type the number below.</span>';
        return;
      }
      const mm = data.text.match(/\{[\s\S]*\}/);
      const parsed = mm ? JSON.parse(mm[0]) : null;
      if(!parsed || parsed.error || !parsed.barcode){
        if(statusEl) statusEl.innerHTML = '<span style="color:var(--re)">No barcode found in that photo. Get the lines and digits in frame, or type the number below.</span>';
        return;
      }
      const digits = String(parsed.barcode).replace(/\D/g, '');
      if(digits.length < 6){
        if(statusEl) statusEl.innerHTML = '<span style="color:var(--re)">Barcode unclear. Try again or type it below.</span>';
        return;
      }
      if(statusEl) statusEl.innerHTML = '<span style="color:var(--gr)">Found ' + digits + ' — looking up...</span>';
      lookupBarcode(digits);
    }catch(err){
      console.error('barcode photo read failed', err);
      if(statusEl) statusEl.innerHTML = '<span style="color:var(--re)">Something went wrong. Type the number below instead.</span>';
    }
}

function closeBarcodeScanner(){
  // Remove THIS sheet, not "the first .modal-bg.open in the document". Six sheets share that class,
  // and the recipe builder opens its own before launching the scanner from inside it — so scanning an
  // ingredient closed the recipe editor and left the camera running over the top, losing everything
  // typed into the recipe so far.
  const m = document.getElementById('barcode-scanner-modal');
  if(m){ m.remove(); return; }
  closeOpenSheets();
}

// ONE CARD, BOTH PATHS. The remembered hit and the fresh lookup must look identical — a person
// should not be able to tell that one of them never touched the network, except that it was
// instant. `fromMemory` only changes the toast, so the difference is visible if you look for it
// and invisible if you do not.
function _barcodeResultCard(food, res, barcode, fromMemory){
  const el = document.createElement('div');
  el.className = 'food-result';
  el.style.cssText = 'border:1px solid var(--go-bd)';
  el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
      '<div style="flex:1;cursor:pointer" id="barcode-result-tap">' +
        '<div class="fr-name">' + _escFew(food.name) + '</div>' +
        (food.brand ? '<div class="fr-brand">' + _escFew(food.brand) + '</div>' : '') +
        '<div class="fr-macros">' + ((typeof nutGentle==='function' && nutGentle()) ? '' : '<span class="fr-cal">' + food.cal + ' cal/100g</span><span>P: ' + food.pro + 'g</span><span>C: ' + food.carb + 'g</span><span>F: ' + food.fat + 'g</span>') + '<span style="color:var(--go)">Barcode</span></div>' +
        '<div style="font-size:var(--t-cap);color:var(--go);margin-top:4px">Tap to choose serving &amp; add →</div>' +
      '</div>' +
      '<button onclick="document.getElementById(&apos;nut-search-results&apos;).innerHTML=&apos;&apos;" title="Wrong product? Clear it" style="background:none;border:none;color:var(--tx3);font-size:var(--t-hd);cursor:pointer;flex-shrink:0;line-height:1">&times;</button>' +
    '</div>';
  const tapZone = el.querySelector('#barcode-result-tap');
  if(tapZone) tapZone.onclick = () => openServingModal(food);
  if(res) res.appendChild(el);
  showToast(fromMemory ? 'Found \u00b7 remembered' : 'Found', food.name);
}

// Opens the custom-food creator for a barcode the database does not know, and parks the digits so
// `saveCustomFood` can attach them. One scan of effort, once, and the product is theirs for good.
function _bcCreateFor(code){
  try{ window.__bcPending = String(code || '').replace(/\D/g, ''); }catch(_){ }
  if(typeof openCustomFoodCreator === 'function') openCustomFoodCreator('');
}

// ── BARCODE MEMORY ───────────────────────────────────────────────────────────────────────────────
// A scanner that forgets is not a scanner. Before this, every scan was a network round trip to Open
// Food Facts — the same Powerade cost one on Monday and another on Tuesday, and OFFLINE a scan did
// nothing at all. Worse, the not-found path told the person to "create a custom food" and then did
// not attach the barcode to it, so the product they had just entered by hand was STILL unknown the
// next time they scanned it. Forever. That is the one thing that makes a food tracker feel broken,
// and it is nothing to do with the camera.
// Keyed by the digits, holding the same food shape openServingModal already takes. Capped, and
// newest-first so the cap evicts what nobody scans.
const BARCODE_MEMORY_MAX = 300;
function _bcMemAll(){ try{ const m = ls('totry_barcode_memory'); return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {}; }catch(_){ return {}; } }
function barcodeRemember(code, food){
  try{
    const k = String(code || '').replace(/\D/g, '');
    if(!k || !food || !food.name) return;
    const all = _bcMemAll();
    all[k] = Object.assign({}, food, { _at: Date.now() });
    // READ THE CAP DEFENSIVELY. This referenced the module-level const directly, and the whole
    // body sits in a try/catch — so anywhere that const was not in scope, the ReferenceError was
    // SWALLOWED and the function silently remembered nothing. It works in the shipped bundle,
    // which is what makes that shape dangerous: it fails invisibly rather than loudly, and a
    // test extracting this function alone measured a scanner that never learned.
    const _max = (typeof BARCODE_MEMORY_MAX === 'number') ? BARCODE_MEMORY_MAX : 300;
    const keys = Object.keys(all);
    if(keys.length > _max){
      keys.sort(function(a,b){ return (all[a]._at||0) - (all[b]._at||0); });
      for(let i = 0; i < keys.length - _max; i++) delete all[keys[i]];
    }
    ls('totry_barcode_memory', all);
  }catch(_){ }
}
function barcodeRecall(code){
  try{
    const k = String(code || '').replace(/\D/g, '');
    if(!k) return null;
    const hit = _bcMemAll()[k];
    if(!hit || !hit.name) return null;
    const out = Object.assign({}, hit); delete out._at;
    return out;
  }catch(_){ return null; }
}

async function lookupBarcode(barcode){
  // CONSUME THE MODE FLAG UP FRONT. __recipeScan says "this scan is for the recipe builder", and it
  // was only cleared on the SUCCESS path far below — so an unreadable code, a product not in the
  // database, or a dropped connection left it set, and the person's NEXT scan from the food diary
  // silently added the item to a recipe they were not building. Taken here, before any early return,
  // so a failed scan cannot change what the following one means.
  const _recipeMode = !!(typeof window !== 'undefined' && window.__recipeScan);
  try{ if(typeof window !== 'undefined') window.__recipeScan = false; }catch(_){ }
  barcode = (barcode || '').trim();
  if(!barcode || !/^\d{6,14}$/.test(barcode)){
    // The scanner STAYS OPEN here — this is a misread, and the person simply tries again. So put the
    // mode back: clearing it up front protects against a failed lookup leaking into a LATER scan, but
    // this path is the same scan continuing, and stripping it would drop their next attempt into the
    // food diary instead of the recipe they are still building.
    try{ if(typeof window !== 'undefined') window.__recipeScan = _recipeMode; }catch(_){ }
    showToast('Invalid barcode', 'Barcode should be 6-14 digits.');
    return;
  }
  closeBarcodeScanner();
  
  const res = document.getElementById('nut-search-results');
  // REMEMBERED FIRST. Instant, free, and the only thing that works with no connection — which is
  // exactly when somebody is standing in a supermarket aisle.
  const _known = (typeof barcodeRecall === 'function') ? barcodeRecall(barcode) : null;
  if(_known){
    _barcodeResultCard(_known, res, barcode, true);
    return;
  }
  if(res) res.innerHTML = '<p class="pulsing" style="text-align:center;padding:16px;color:var(--tx3);font-style:italic">Looking up ' + barcode + '...</p>';
  
  try{
    // Try the main OFF endpoint, then the US mirror, to widen coverage
    let d = null;
    for(const base of ['https://world.openfoodfacts.org', 'https://us.openfoodfacts.org']){
      try{
        // 7s per mirror: two of them, so a dead connection gives up at 14s with a useful answer
        // rather than hanging on "Looking up..." — see _fetchT.
        const r = await _fetchT(base + '/api/v2/product/' + encodeURIComponent(barcode) + '.json', 7000);
        if(r.ok){ const j = await r.json(); if(j.status === 1 && j.product){ d = j; break; } }
      }catch(_){ /* try next */ }
    }
    
    if(!d || d.status !== 1 || !d.product){
      // A ROUTE, NOT AN INSTRUCTION. This used to be a sentence telling the person to go and tap
      // "+ Create a custom food" themselves — and because the barcode was not carried across, the
      // product they then typed in by hand was STILL unknown the next time they scanned it. Forever.
      // Now the button carries the digits, and saving attaches them, so the second scan finds it.
      if(res) res.innerHTML =
        '<div style="padding:14px;background:var(--bg3);border-radius:var(--rm);font-size:var(--t-sm);color:var(--tx2);line-height:1.5">' +
          '<div style="margin-bottom:10px">Barcode ' + _escFew(barcode) + ' is not in the food database yet.</div>' +
          '<button class="btn primary" style="margin-bottom:6px" onclick="_bcCreateFor(&apos;' + _escFew(barcode) + '&apos;)">Add it yourself \u2014 once</button>' +
          '<div style="font-size:var(--t-cap);color:var(--tx3)">Scan it again any time and it will be here.</div>' +
        '</div>';
      return;
    }
    
    const p = d.product;
    const n = p.nutriments || {};
    // Open Food Facts stores nutriments per 100g in *_100g, but MANY products only carry per-serving
    // values (*_serving) — reading only _100g then gives all ZEROS (the YoPRO bug). So: prefer _100g,
    // but if a field's _100g is missing/zero while a _serving value exists, derive per-100 from the
    // serving size. serving_quantity is grams per serving when present.
    const servingG = parseFloat(n.serving_quantity || p.serving_quantity || (p.serving_size ? (p.serving_size.match(/([\d.]+)\s*(g|ml)/i)||[])[1] : 0)) || 0;
    const per100Of = (base) => {
      const v100 = n[base+'_100g'];
      if(v100 != null && v100 !== '' && !isNaN(v100) && Number(v100) !== 0) return Number(v100);
      const vServ = n[base+'_serving'];
      if(vServ != null && vServ !== '' && !isNaN(vServ) && servingG > 0) return Number(vServ) * 100 / servingG;
      return Number(v100) || 0; // last resort (may be 0)
    };
    const kcal100 = (() => {
      let v = per100Of('energy-kcal');
      if(!v){ const ej = per100Of('energy'); if(ej) v = ej/4.184; }
      return Math.round(v || 0);
    })();
    const food = { per100:true,
      name: p.product_name || p.generic_name || 'Unknown product',
      brand: p.brands || '',
      cal: kcal100,
      pro: Math.round(per100Of('proteins') * 10) / 10,
      carb: Math.round(per100Of('carbohydrates') * 10) / 10,
      fat: Math.round(per100Of('fat') * 10) / 10,
      // Micros from OFF per 100g — sodium/calcium/iron/potassium/vit-c need g→mg conversion
      fiber: Math.round(per100Of('fiber') * 10) / 10,
      sugar: Math.round(per100Of('sugars') * 10) / 10,
      sodium: Math.round(per100Of('sodium') * 1000),
      sat_fat: Math.round(per100Of('saturated-fat') * 10) / 10,
      calcium: Math.round(per100Of('calcium') * 1000),
      iron: Math.round(per100Of('iron') * 1000 * 10) / 10,
      potassium: Math.round(per100Of('potassium') * 1000),
      vit_c: Math.round(per100Of('vitamin-c') * 1000 * 10) / 10,
      // 'Open Food Facts', spaced — _foodVerified(:476) and the ranking bonus (:655) both test the
      // spaced string, so the unspaced one meant a scanned barcode was the ONE food path that never
      // earned the verified badge and never got its ranking bonus. Scanning is the most trustworthy
      // source there is; it was being presented as the least.
      source: 'Open Food Facts',
      barcode: barcode,
      // If OFF gave a real serving size, offer it as the FIRST option with correct per-serving macros.
      servings: (servingG > 0 ? [{
        name: (p.serving_size || (servingG+'g')), gramsEquiv: servingG,
        cal: Math.round(kcal100*servingG/100), pro: Math.round(per100Of('proteins')*servingG/100*10)/10,
        carb: Math.round(per100Of('carbohydrates')*servingG/100*10)/10, fat: Math.round(per100Of('fat')*servingG/100*10)/10
      }] : []).concat([{name: '100g', gramsEquiv:100, cal: kcal100, pro: Math.round(per100Of('proteins')*10)/10, carb: Math.round(per100Of('carbohydrates')*10)/10, fat: Math.round(per100Of('fat')*10)/10}])
    };
    
    // NOTE: the product's real serving is ALREADY built above (from servingG, correctly scaled off the
    // per-100g base). A previous block re-added it here as food.servings[0].cal * sq/100 — but
    // servings[0].cal was ALREADY the per-serving value, so that DOUBLE-scaled the macros (a 320g meal
    // read 1290 cal instead of 404). Removed. Micros were unaffected (scaled elsewhere), which is why
    // sodium looked right while calories were 3.2x too high. Do not re-add a serving here.

    // Recipe-scan mode: route this scan into the open recipe instead of the day log.
    if(_recipeMode){   // captured and cleared at the top, so a failed scan cannot leak into the next
      try{ if(typeof closeBarcodeScanner === 'function') closeBarcodeScanner(); }catch(_){}
      const g = parseFloat(await askText('How much ' + food.name + '?', 'Grams that go into this recipe.', {value:'100', type:'number', confirmLabel:'Add it'})) || 100;
      if(_recipeAddFromFood(food, g)){
        showToast('Ingredient added', food.name + ' \u00b7 ' + g + 'g');
      }
      return;
    }
    if(res) res.innerHTML = '';
    // REMEMBER IT. The next scan of this product is instant, costs nothing, and works with no
    // connection — which is the state somebody is actually in, standing in an aisle.
    try{ if(typeof barcodeRemember === 'function') barcodeRemember(barcode, food); }catch(_){ }
    _barcodeResultCard(food, res, barcode, false);
  }catch(e){
    console.error('[barcode] lookup error:', e);
    if(res) res.innerHTML = '<div style="padding:14px;background:var(--re-bg);border-radius:var(--rm);font-size:var(--t-base);color:var(--re)">Lookup failed. Check your connection and try again.</div>';
  }
}

// ── RECIPE BUILDER ───────────────────────────────────────────
// Build a custom recipe from ingredients. Save it. Log it as a single meal forever.
// `from` is where a recipe is being added from ('setup' or 'plan'), so saving it lands back there.
function openRecipeBuilder(from){
  window.__recipeFrom = from || null;
  const recipes = ls('totry_recipes') || [];
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  
  let listHtml = '';
  if(recipes.length){
    listHtml = '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px;margin-top:14px">Your saved recipes</div>';
    recipes.forEach((r, i) => {
      const totalCal = r.ingredients.reduce((a, ing) => a + (ing.cal || 0), 0);
      const totalPro = r.ingredients.reduce((a, ing) => a + (ing.pro || 0), 0);
      const perServing = r.servings && r.servings > 1 ? ' · ' + Math.round(totalCal/r.servings) + ' cal/serving' : '';
      listHtml += '<div style="background:var(--bg3);border-radius:var(--rm);padding:12px;margin-bottom:8px;cursor:pointer" onclick="logRecipeAsMeal(' + i + ')">' +
        '<div style="font-size:var(--t-base);color:var(--tx);margin-bottom:3px">' + _escFew(r.name) + '</div>' +
        '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3)">' + (nutGentle() ? '' : Math.round(totalCal) + ' cal total · ' + Math.round(totalPro) + 'g protein · ') + plural(r.ingredients.length, 'ingredient') + (nutGentle() ? '' : perServing) + '</div>' +
        '<div style="display:flex;gap:6px;margin-top:8px">' +
          '<button class="btn" style="flex:1;padding:6px 8px;font-size:var(--t-cap)" onclick="event.stopPropagation();logRecipeAsMeal(' + i + ')">Log this</button>' +
          '<button class="btn" style="flex:1;padding:6px 8px;font-size:var(--t-cap)" onclick="event.stopPropagation();editRecipe(' + i + ')">Edit</button>' +
          '<button class="btn danger" style="width:auto;padding:6px 8px;font-size:var(--t-cap)" onclick="event.stopPropagation();deleteRecipe(' + i + ')">×</button>' +
        '</div>' +
      '</div>';
    });
  } else {
    listHtml = '<p class="empty-note">No recipes yet. Build one below.</p>';
  }
  
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:8px">My recipes</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:6px">Build meals once, log them in one tap.</p>' +
    listHtml +
    '<div style="display:flex;gap:8px;margin-top:10px;margin-bottom:8px">' +
      '<button class="btn primary" onclick="openPasteRecipe(' + (from === 'plan' ? "'plan'" : '') + ')" style="flex:1">'+svgIcon("file")+' Paste a recipe</button>' +
      '<button class="btn" onclick="newRecipe()" style="flex:1;background:var(--bg3)">+ Build manually</button>' +
    '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Done</button>' +
  '</div>';
  document.body.appendChild(m);
}

function newRecipe(){
  closeOpenSheets();
  editRecipe(-1);
}

// Paste a recipe from anywhere (a site, a note, a message) and let the AI turn the ingredient list
// into a full recipe with macros — the tedious part done in one step. We parse pasted TEXT, not a
// URL: text parsing is what the model is reliably good at, and it can't fail on a paywalled or
// unreachable page. The result is always an EDITABLE draft, so a wrong number is a tweak, not a trap.
function openPasteRecipe(from){
  window.__recipeFrom = from || null;
  closeOpenSheets();
  const m=document.createElement('div'); m.className='modal-bg open';
  m.innerHTML='<div class="modal"><div class="modal-handle"></div>'+
    '<div id="paste-recipe-crisis"></div>'+
    '<h3 style="margin-bottom:6px">Paste a recipe or a link</h3>'+
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:10px;line-height:1.5">Paste the ingredients from anywhere — a note, a message, a photo’s caption — or just drop a link and I’ll read the page. I’ll turn it into a recipe you can edit before you save.</p>'+
    '<textarea id="paste-recipe-text" placeholder="https://… a link to the recipe\n\nor the lines themselves:\n500g chicken breast\n2 cups basmati rice\n1 tbsp olive oil\n1 onion\n\nMakes 4 servings" style="min-height:150px;font-size:var(--t-base);line-height:1.5;margin-bottom:12px"></textarea>'+
    '<button class="btn primary" onclick="parsePastedRecipe()" style="margin-bottom:8px">Build the recipe</button>'+
    '<button class="btn" style="margin-bottom:8px;background:var(--bg3);font-size:var(--t-sm)" onclick="document.getElementById(\'recipe-shot-input\').click()">'+svgIcon("camera")+' Use a screenshot instead</button>'+
    '<button class="btn quiet" onclick="closeModal(this);_recipeBack()">Cancel</button>'+
  '</div>';
  document.body.appendChild(m);
  setTimeout(function(){ var t=document.getElementById('paste-recipe-text'); if(t) t.focus(); }, 200);
}
// Back to where a recipe was being added from, once. True when it went somewhere.
function _recipeBack(saved){
  const from = window.__recipeFrom, plan = ls('totry_meal_plan'); window.__recipeFrom = null;
  if(from === 'setup'){ if(saved) showToast('Recipe saved', saved); _fuelElicit(); return true; }
  if(from !== 'plan' || !saved) return false;
  const has = !!(plan && plan.meals);
  showToast(saved + ' saved', has ? 'Rebuild your plan to cook from it.' : 'Your plan can cook from it when you build one.');
  if(has) _fuelViewPlan(); else if(typeof renderFuelPlanCard === 'function') renderFuelPlanCard();
  return true;
}
// ONE DRAFT PATH FOR EVERY INTAKE. Typed lines, a link and a screenshot all end in the same place:
// an EDITABLE draft, never a saved fact, which is what makes a wrong guess survivable. Written once
// so a third door cannot quietly normalise its numbers differently from the first two.
function _recipeFromParsed(parsed){
  if(parsed && parsed.error === 'unreadable') throw new Error('unreadable');
  const recipe = { name: parsed && parsed.name || 'New recipe',
    servings: Math.max(1, parseInt(parsed && parsed.servings) || 1),
      ingredients:((parsed && parsed.ingredients)||[]).map(function(i){ return { name:String(i.name||'ingredient'), cal:Math.round(i.cal||0), pro:Math.round((i.pro||0)*10)/10, carb:Math.round((i.carb||0)*10)/10, fat:Math.round((i.fat||0)*10)/10 }; }) };
  if(!recipe.ingredients.length) throw new Error('no ingredients');
  return recipe;
}

// AND EVERY INTAKE IS A CRISIS DOOR — this one could not be gated on the way IN. A screenshot carries
// no typed words for detectCrisis to read, so the check moves to what comes BACK: if the model read
// something in that image that this app must never file as a recipe name or an ingredient, it is met
// the way every other door meets it. CLAUDE.md's rule is that a new free-text surface gets its door
// the same day; an image surface gets it on the only text it ever produces.
function _recipeDraftGuard(recipe, crisisElId){
  try{
    if(typeof detectCrisis !== 'function') return false;
    const words = [recipe && recipe.name].concat(((recipe && recipe.ingredients) || []).map(function(i){ return i && i.name; }))
      .filter(Boolean).join('. ');
    const c = detectCrisis(words);
    if(!c) return false;
    if(typeof showCrisisResponse === 'function') showCrisisResponse(crisisElId || 'paste-recipe-crisis', c);
    return true;
  }catch(_){ return false; }
}

function _recipeDraft(recipe){
  closeOpenSheets();
  editRecipe(-1, recipe);
  if(typeof haptic === 'function') haptic('success');
  if(typeof showToast === 'function') showToast('Recipe drafted', recipe.ingredients.length + ' ingredients \u2014 review, tweak anything, then save.');
}

// A RECIPE FROM A SCREENSHOT — the reel-to-real door that touches no platform.
// This is how a recipe someone saw in a feed gets in without the app going near the feed: they
// screenshot it themselves, the way they already do. docs/REELS-TO-PLAN.md §1 is why it is framed as
// "a screenshot" and not as any platform's name.
// Built on the vision call that already reads a workout summary and a plate of food, and it lands in
// the SAME editable draft as the other two doors.
async function handleRecipeScreenshot(event){
  const file = event && event.target && event.target.files && event.target.files[0];
  if(event && event.target) event.target.value = '';
  if(typeof aiOffNotice==='function' && aiOffNotice('Reading a recipe screenshot')) return;
  if(!file) return;
  if(!String(file.type||'').startsWith('image/')){
    if(typeof showToast==='function') showToast('Wrong file', 'Pick an image of the recipe.');
    return;
  }
  const btn = document.querySelector('.modal-bg.open .btn.primary');
  if(btn){ btn.textContent = 'Reading that screenshot\u2026'; btn.disabled = true; }
  let dataUrl;
  try{ dataUrl = await downscaleImage(file, 1280, 0.85); }
  catch(_){
    if(btn){ btn.textContent='Build the recipe'; btn.disabled=false; }
    if(typeof showToast==='function') showToast('That image did not get through', 'Try again, or paste the lines instead.');
    return;
  }
  try{
    const prompt = 'This image is a recipe \u2014 a screenshot, a photo of a page, or a card. Read its '
      + 'ingredient list and serving count from the IMAGE; do not substitute a similar recipe you know. '
      + 'If there is no recipe in this image, return exactly {"error":"unreadable"} and nothing else.\n\n'
      + 'For each ingredient, respect the stated quantity EXACTLY and estimate accurate nutrition for it. '
      + 'Macros are for the WHOLE recipe (every ingredient), not per serving.\nReturn ONLY JSON:\n'
      + '{"name":"short recipe name","servings":number,"ingredients":[{"name":"e.g. 500g chicken breast","cal":number,"pro":number,"carb":number,"fat":number}]}\n'
      + 'servings = how many meals the whole recipe makes (estimate from the amounts if not stated; default 1). Numbers only.';
    const { data, error } = await Promise.race([
      aiInvoke({ action:'vision', prompt,
        image_base64: dataUrl.split(',')[1], image_mime:'image/jpeg', max_tokens:4000 }),
      new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('Timed out')); }, 30000); })
    ]).catch(function(e){ return { error:e }; });
    if(error || !data || !data.text){
      // Refused by the server: the image was never read, so "no recipe in that image" would be a
      // verdict about a picture nobody looked at. Pasting goes to the same coach, so it is not offered.
      const _why = (typeof aiRefusalLine === 'function') ? aiRefusalLine(error) : null;
      throw (_why ? Object.assign(new Error('refused'), { why:_why }) : new Error('no answer'));
    }
    const mm = String(data.text).match(/\{[\s\S]*\}/);
    if(!mm) throw new Error('no json');
    const recipe = _recipeFromParsed(JSON.parse(mm[0]));
    if(_recipeDraftGuard(recipe)) return;
    _recipeDraft(recipe);
  }catch(e){
    if(btn){ btn.textContent='Build the recipe'; btn.disabled=false; }
    if(typeof showToast==='function'){
      if(e && e.why) showToast('The coach did not read it', e.why);
      else showToast('No recipe in that image', 'I could not find an ingredient list. Paste the lines instead and I will take it from there.');
    }
  }
}

async function parsePastedRecipe(){
  const text=(document.getElementById('paste-recipe-text')?.value||'').trim();
  if(!text){ showToast('Paste something first','Add the ingredients and I’ll build it.'); return; }
  // BEFORE THE MODEL SEES IT. This is the third free-text box in Nourish that reaches the AI, and it
  // was the only one that was not a crisis door: the meal describer and the food search both gate,
  // this did not. The rule in CLAUDE.md is that a free-text surface gets its door the same day, and
  // the reason is on the record — onboarding's first three fields took a suicide disclosure, stored
  // it verbatim and printed it back as a vice card, while detectCrisis() answered correctly for the
  // same sentence one function away. The door simply never asked. A recipe box is not where anyone
  // expects this, which is exactly why it has to ask too.
  try{
    const _c = (typeof detectCrisis === 'function') ? detectCrisis(text) : null;
    if(_c){
      if(typeof showCrisisResponse === 'function') showCrisisResponse('paste-recipe-crisis', _c);
      const _ta = document.getElementById('paste-recipe-text'); if(_ta) _ta.value = '';
      return;
    }
  }catch(_){ }
  const btn=document.querySelector('.modal-bg.open .btn.primary');
  // A LINK IS A RECIPE FROM ANYWHERE TOO — and the word "anywhere" is doing deliberate work.
  // docs/REELS-TO-PLAN.md §1: instagram, tiktok and youtube are literal strings in this app's OWN
  // vice classifier, mapping to the `scrolling` fight whose science line calls the scroll "boredom
  // or avoidance in disguise". A feature whose copy said "paste a reel" would have the app that
  // counts someone's clean days telling them that opening Instagram is productive meal planning.
  // So this path never names a platform and never offers to open one: it takes a link, from
  // wherever the person already had it.
  if(typeof aiOffNotice==='function' && aiOffNotice('Building a recipe from what you pasted')) return;
  const _url = (text.match(/https?:\/\/[^\s<>"']+/) || [])[0] || '';
  if(btn){ btn.textContent = _url ? 'Reading that page…' : 'Working out the macros…'; btn.disabled=true; }
  // web_search:true is Gemini's google_search grounding — the same capability the live-price pass and
  // the recovery timeline already use. The model READS the page rather than the app fetching it,
  // which is what makes this work at all: a device fetch is blocked by CORS on almost every recipe
  // site, and proxying arbitrary URLs through our own backend is an SSRF surface we are not opening
  // for a convenience feature.
  // ONE SCHEMA, BOTH DOORS. `a ? b : c + d` binds as `a ? b : (c + d)`, so building this as a
  // ternary in front of the shared tail silently gave the link branch a prompt that ended at
  // "Return ONLY JSON:" with no schema after it. Named and appended to both instead.
  const _schemaTail = 'For each ingredient, respect the stated quantity EXACTLY and estimate accurate nutrition for it. '
    + 'Macros are for the WHOLE recipe (every ingredient), not per serving.\nReturn ONLY JSON:\n'
    + '{"name":"short recipe name","servings":number,"ingredients":[{"name":"e.g. 500g chicken breast","cal":number,"pro":number,"carb":number,"fat":number}]}\n'+
    'servings = how many meals the whole recipe makes (estimate from the amounts if not stated; default 1). Numbers only. sodium not needed.';
  const _lead = _url
    ? ('Read this page and extract its recipe: ' + _url + '\n\n'
       + 'Use the page\u2019s OWN ingredient list and serving count \u2014 do not substitute a similar recipe you know. '
       + 'If you cannot actually read that page, return exactly {"error":"unreadable"} and nothing else; '
       + 'do NOT guess a recipe from the URL alone.\n\n')
    : ('Parse this into a structured recipe with macros:\n\n"' + text + '"\n\n');
  const prompt = _lead + _schemaTail;
  try{
    // A link needs the search tool AND room to answer: grounding returns a longer reply, and this
    // repo's own floor is 2000 because a thinking model spends the budget before it writes anything.
    const raw=await api('You are a precise nutrition coach who converts recipe ingredient lists into accurate per-ingredient macros.',[],prompt,
      _url ? 2400 : 900, _url ? { web_search:true, timeout:45000 } : undefined);
    const mm=raw.match(/\{[\s\S]*\}/); if(!mm) throw new Error('no json');
    const recipe = _recipeFromParsed(JSON.parse(mm[0]));
    if(_recipeDraftGuard(recipe)) return;
    _recipeDraft(recipe);
  }catch(e){
    if(btn){ btn.textContent='Build the recipe'; btn.disabled=false; }
    // Name the actual obstacle. "Try pasting the ingredient lines" is useless advice to someone who
    // pasted a link that is behind a login or a paywall — and it reads as if they did it wrong.
    if(_url) showToast('That page would not open', 'Some sites do not let anything read them. Copy the ingredient lines across and paste those instead.');
    else showToast('Couldn\u2019t read that','Try pasting just the ingredient lines \u2014 or add them manually.');
  }
}

// AN INGREDIENT MAY CARRY EVERY NUTRIENT ITS SOURCE KNEW, NOT FOUR OF THEM.
// logRecipeAsMeal() already sums ingredients across the whole NUTRIENTS list (28 keys: 9 macro and
// extended, plus the 19 the vitamin panel asks for) and needs no change — "the moment an ingredient
// object carries micros, they land in the diary and the panel". But every writer of an ingredient
// built {name, cal, pro, carb, fat} by hand, so no recipe has ever carried one. The barcode path is
// the sharpest case: the Open Food Facts parse forty lines above it works out fiber, sodium,
// calcium, iron and vitamin C per 100g, and the push threw all of them away.
//
// nutPick(src, mult) is the existing copier and it already does exactly the right thing — every
// NUTRIENTS key scaled, and an absent nutrient left ABSENT rather than becoming a confident zero,
// which is the rule the whole nutrition side keeps. `food` here is per-100g by construction, so the
// multiplier is grams/100.
// THE OTHER HALF: THE FOOD SEARCH, WHICH IS WHERE THE MICROS ACTUALLY ARE.
// The barcode path reaches Open Food Facts, which carries a handful of micros. The search reaches
// USDA, whose adapter already maps the full 28-key set — and the recipe builder could not use it at
// all: every ingredient was four numbers typed by hand.
//
// Routed rather than re-plumbed. `nut-search-results` is hardcoded in twenty places in this file and
// rebuilding the app's most-used surface to render into a second container would be the risky way to
// do this. So the person uses the search they already know, and the flag says where the result goes
// — exactly the shape __recipeScan already uses for the barcode.
function _recipeFromSearch(){
  try{
    if(typeof window === 'undefined' || !window.__editingRecipe){
      if(typeof showToast === 'function') showToast('Open a recipe first', 'Build or edit one, then search.');
      return;
    }
    const r = window.__editingRecipe, nm = document.getElementById('recipe-name'), sv = document.getElementById('recipe-servings');
    if(nm) r.name = nm.value.trim();   // the sheet is about to close, and they come back to it
    if(sv) r.servings = parseInt(sv.value) || 1;
    window.__recipeSearch = true;
    closeOpenSheets();
    const res = document.getElementById('nut-search-results'); if(res) res.innerHTML = '';
    const el = document.getElementById('nut-search-in'); if(el) el.value = '';
    nutAddingRender(); renderYours();
    if(el){ try{ el.focus(); el.scrollIntoView({ block:'center' }); }catch(_){ } }
    if(typeof showToast === 'function') showToast('Pick an ingredient', 'The next food you add goes into your recipe, not today\u2019s log.');
  }catch(_){ }
}

// Picking an ingredient? Then this food goes into the open recipe, not the diary, whichever button chose
// it, and they are back in the recipe. The flag is spent either way, so it cannot reach the next meal.
function _recipeTake(name, amount, src){
  if(typeof window === 'undefined' || !window.__recipeSearch) return false;
  window.__recipeSearch = false;
  if(!window.__editingRecipe) return false;
  const ing = { name: name + (amount ? ' (' + amount + ')' : '') };
  NUTRIENTS.forEach(function(k){ if(typeof src[k] === 'number' && isFinite(src[k])) ing[k] = src[k]; });
  window.__editingRecipe.ingredients.push(ing);
  document.getElementById('serving-modal')?.classList.remove('open');
  const inp = document.getElementById('nut-search-in'); if(inp) inp.value = '';
  const res = document.getElementById('nut-search-results'); if(res) res.innerHTML = '';
  showToast('Ingredient added', ing.name);
  haptic('tick');
  // editRecipe clones what it is given, so handing it the unsaved edit is safe.
  try{ editRecipe(window.__editingRecipeIdx, window.__editingRecipe); }catch(_){ }
  return true;
}

function _recipeAddFromFood(food, grams){
  try{
    if(!food || typeof window === 'undefined' || !window.__editingRecipe) return false;
    const g = Math.max(0, parseFloat(grams) || 0);
    if(!g) return false;
    const n = (typeof nutPick === 'function') ? nutPick(food, g / 100) : {};
    // The amount belongs in the NAME, because that is the only place the recipe list shows it and it
    // is the shape the hand-typed path already uses ("Ingredient (e.g. 100g chicken)").
    const ing = Object.assign({ name: String(food.name || 'Ingredient') + ' (' + g + 'g)' }, n);
    window.__editingRecipe.ingredients.push(ing);
    if(typeof renderRecipeIngredients === 'function') renderRecipeIngredients();
    return true;
  }catch(_){ return false; }
}

function editRecipe(idx, prefill){
  const recipes = ls('totry_recipes') || [];
  // The edit handed back comes first: read from the store, an ingredient just added to it was lost.
  const recipe = prefill || (idx >= 0 ? recipes[idx] : {name: '', ingredients: [], servings: 1});
  if(!recipe) return;
  window.__recipeSearch = false;
  nutAddingRender(); renderYours();
  
  window.__editingRecipe = JSON.parse(JSON.stringify(recipe));
  window.__editingRecipeIdx = idx;
  
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal" style="max-height:90vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:8px">' + (idx >= 0 ? 'Edit recipe' : 'New recipe') + '</h3>' +
    '<div class="eyebrow">Recipe name</div>' +
    '<input type="text" id="recipe-name" value="' + (recipe.name || '').replace(/"/g, '&quot;') + '" placeholder="e.g. Chicken & rice bowl" style="margin-bottom:10px">' +
    '<div class="eyebrow">Servings (how many meals does this make?)</div>' +
    '<input type="number" id="recipe-servings" value="' + (recipe.servings || 1) + '" min="1" style="margin-bottom:14px">' +
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:6px">Ingredients</div>' +
    '<button class="btn" style="margin-bottom:10px;background:var(--bg3);font-size:var(--t-sm)" onclick="window.__recipeScan=true;openBarcodeScanner()">'+svgIcon("camera")+' Scan an ingredient</button>' +
    '<button class="btn" style="margin-bottom:10px;background:var(--bg3);font-size:var(--t-sm)" onclick="_recipeFromSearch()">'+svgIcon("search")+' Search the food database</button>' +
    '<button class="btn" id="recipe-lookup-btn" style="margin-bottom:10px;background:var(--bg3);font-size:var(--t-sm)" onclick="lookupRecipeNutrition()">'+svgIcon("check")+' Look up the real nutrition</button>' +
    '<div id="recipe-ingredients" style="margin-bottom:10px"></div>' +
    '<div style="display:flex;gap:6px;margin-bottom:14px">' +
      '<input type="text" id="recipe-add-name" placeholder="Ingredient (e.g. 100g chicken)" style="flex:2">' +
      '<input type="number" id="recipe-add-cal" placeholder="kcal" style="flex:1">' +
    '</div>' +
    '<div style="display:flex;gap:6px;margin-bottom:14px">' +
      '<input type="number" id="recipe-add-pro" placeholder="P (g)" style="flex:1">' +
      '<input type="number" id="recipe-add-carb" placeholder="C (g)" style="flex:1">' +
      '<input type="number" id="recipe-add-fat" placeholder="F (g)" style="flex:1">' +
      '<button class="btn primary" style="width:auto;padding:8px 12px" onclick="addRecipeIngredient()">+</button>' +
    '</div>' +
    '<div id="recipe-totals" style="background:var(--bg3);border-radius:var(--rs);padding:10px;margin-bottom:14px;font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx2);text-align:center"></div>' +
    '<button class="btn primary" onclick="saveCurrentRecipe()" style="margin-bottom:8px">Save recipe</button>' +
    '<button class="btn quiet" onclick="closeModal(this);_recipeBack()">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
  renderRecipeIngredients();
}

// REAL NUMBERS FOR THE LINES THAT STATE A REAL WEIGHT.
// A recipe that arrives by paste, link or screenshot carries four numbers the MODEL estimated and no
// micronutrients at all, while the same recipe built through the food search carries USDA's whole
// 28-key set. This closes that gap for the half of it that can be closed HONESTLY.
//
// The research's own warning is the design constraint: "the hard part is the parse, not the lookup —
// '1 tbsp olive oil' to a food id AND a gram weight. A wrong match is worse than no match." So this
// resolves ONLY the lines that state a weight this app can read without guessing. "500g chicken
// breast" is resolvable; "1 tbsp olive oil" and "1 onion" are not, and are left exactly as they are
// rather than being converted by an assumed density or an average onion.
function _recipeGrams(name){
  const m = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/i.exec(String(name || ''));
  if(!m) return 0;
  const n = parseFloat(m[1]); if(!isFinite(n) || n <= 0) return 0;
  const u = m[2].toLowerCase();
  // ml is treated as grams, which is true for water and close enough for stock, milk and juice —
  // and this only ever runs on a line the person can see and correct.
  const g = u === 'kg' ? n * 1000 : u === 'l' ? n * 1000 : n;
  // A sanity band, because "2015 beef stew" would otherwise read as two kilograms of something.
  return (g >= 1 && g <= 5000) ? g : 0;
}

async function lookupRecipeNutrition(){
  const r = (typeof window !== 'undefined') ? window.__editingRecipe : null;
  if(!r || !Array.isArray(r.ingredients) || !r.ingredients.length){
    if(typeof showToast === 'function') showToast('Nothing to look up', 'Add an ingredient first.');
    return;
  }
  const targets = [];
  r.ingredients.forEach(function(ing, i){
    if(ing && ing.__usda) return;                     // already real; do not spend a call on it
    const g = _recipeGrams(ing && ing.name);
    if(g) targets.push({ i: i, g: g, name: String(ing.name) });
  });
  if(!targets.length){
    if(typeof showToast === 'function') showToast('Nothing I can measure', 'I can only look up lines that state a weight, like "500g chicken breast". The rest stay as they are.');
    return;
  }
  const btn = document.getElementById('recipe-lookup-btn');
  if(btn){ btn.textContent = 'Looking up ' + targets.length + '\u2026'; btn.disabled = true; }
  let done = 0;
  await Promise.all(targets.map(async function(t){
    try{
      const hits = (typeof searchUSDA === 'function') ? await searchUSDA(t.name) : [];
      // The whole food, not a branded packet — __generic is the flag searchUSDA already sets, and
      // the ranker's own reason for existing.
      const pick = (hits || []).filter(function(h){ return h && h.__generic; })[0] || (hits || [])[0];
      if(!pick) return;
      const n = (typeof nutPick === 'function') ? nutPick(pick, t.g / 100) : null;
      if(!n || !isFinite(n.cal) || n.cal <= 0) return;
      const ing = r.ingredients[t.i];
      if(typeof NUTRIENTS !== 'undefined') NUTRIENTS.forEach(function(k){ if(typeof n[k] === 'number' && isFinite(n[k])) ing[k] = n[k]; });
      ing.__usda = pick.name;                         // what it matched, so the row can say so
      done++;
    }catch(_){ }
  }));
  if(btn){ btn.textContent = 'Look up the real nutrition'; btn.disabled = false; }
  if(typeof renderRecipeIngredients === 'function') renderRecipeIngredients();
  const left = targets.length - done;
  if(typeof showToast === 'function'){
    showToast(done ? ('Looked up ' + plural(done, 'ingredient')) : 'No matches',
      done ? ('Real figures, micronutrients and all. ' + (left ? plural(left, 'line') + ' had no match and kept the estimate.' : 'Tap any row to check it.'))
           : 'Nothing matched well enough to use. The estimates stand.');
  }
}

function renderRecipeIngredients(){
  const r = window.__editingRecipe;
  const box = document.getElementById('recipe-ingredients');
  const totalsBox = document.getElementById('recipe-totals');
  if(!box || !r) return;
  
  if(!r.ingredients.length){
    box.innerHTML = '<p class="empty-note">No ingredients yet</p>';
  } else {
    box.innerHTML = '';
    r.ingredients.forEach((ing, i) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px;border-bottom:1px solid var(--bd);font-size:var(--t-sm)';
      // addRecipeIngredient() reads a free-text <input> and pushes it straight in, so this is the
      // person's own typing going out as live HTML. The static scan that found the other injection
      // doors missed this one because the value never passes through a shared sink.
      // WHERE THE NUMBERS CAME FROM, on the row itself. An estimate and a USDA figure look identical
      // once they are both just a number, and only one of them is worth trusting to the gram.
      row.innerHTML = '<div style="flex:1;color:var(--tx)">' + _escFew(ing.name) +
          (ing.__usda ? '<span style="display:block;font-size:var(--t-mini);color:var(--go)">' + _escFew(ing.__usda) + '</span>' : '') + '</div>' +
        '<div style="font-family:var(--font-text);color:var(--tx3);font-size:var(--t-mini)">' + (nutGentle() ? '' : Math.round(ing.cal||0) + 'kcal · P' + Math.round(ing.pro||0) + ' C' + Math.round(ing.carb||0) + ' F' + Math.round(ing.fat||0)) + '</div>' +
        '<button onclick="removeRecipeIngredient(' + i + ')" style="background:none;border:none;color:var(--tx3);font-size:var(--t-base);cursor:pointer;padding:0 4px">×</button>';
      box.appendChild(row);
    });
  }
  
  const tc = r.ingredients.reduce((a, ing) => a + (ing.cal||0), 0);
  const tp = r.ingredients.reduce((a, ing) => a + (ing.pro||0), 0);
  const tcb = r.ingredients.reduce((a, ing) => a + (ing.carb||0), 0);
  const tf = r.ingredients.reduce((a, ing) => a + (ing.fat||0), 0);
  if(totalsBox) totalsBox.style.display = nutGentle() ? 'none' : '';
  if(totalsBox && !nutGentle()){
    const servings = parseInt(document.getElementById('recipe-servings')?.value || 1);
    const perCal = Math.round(tc / Math.max(1, servings));
    totalsBox.innerHTML = 'Total: ' + Math.round(tc) + ' cal · P ' + Math.round(tp) + 'g · C ' + Math.round(tcb) + 'g · F ' + Math.round(tf) + 'g' +
      (servings > 1 ? '<br>Per serving: ' + perCal + ' cal' : '');
  }
}

function addRecipeIngredient(){
  const name = document.getElementById('recipe-add-name')?.value.trim();
  if(!name){ showToast('Need a name','What is this ingredient?'); return; }
  const cal = parseFloat(document.getElementById('recipe-add-cal')?.value || 0);
  const pro = parseFloat(document.getElementById('recipe-add-pro')?.value || 0);
  const carb = parseFloat(document.getElementById('recipe-add-carb')?.value || 0);
  const fat = parseFloat(document.getElementById('recipe-add-fat')?.value || 0);
  window.__editingRecipe.ingredients.push({name, cal, pro, carb, fat});
  ['recipe-add-name','recipe-add-cal','recipe-add-pro','recipe-add-carb','recipe-add-fat'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  renderRecipeIngredients();
  document.getElementById('recipe-add-name')?.focus();
}

function removeRecipeIngredient(i){
  window.__editingRecipe.ingredients.splice(i, 1);
  renderRecipeIngredients();
}

function saveCurrentRecipe(){
  const r = window.__editingRecipe;
  const idx = window.__editingRecipeIdx;
  r.name = document.getElementById('recipe-name')?.value.trim();
  r.servings = parseInt(document.getElementById('recipe-servings')?.value || 1);
  if(!r.name){ showToast('Name required','Give your recipe a name.'); return; }
  if(!r.ingredients.length){ showToast('No ingredients','Add at least one ingredient.'); return; }
  
  const recipes = ls('totry_recipes') || [];
  if(idx >= 0) recipes[idx] = r;
  else recipes.unshift(r);
  ls('totry_recipes', recipes);
  
  closeOpenSheets();
  haptic('success');
  if(idx < 0 && _recipeBack(r.name)) return;
  showToast('Recipe saved', r.name);
  openRecipeBuilder(window.__recipeFrom);
}

async function deleteRecipe(i){
  if(!(await askConfirm('Delete this recipe?'))) return;
  const recipes = ls('totry_recipes') || [];
  recipes.splice(i, 1);
  ls('totry_recipes', recipes);
  closeOpenSheets();
  openRecipeBuilder(window.__recipeFrom);
}

async function logRecipeAsMeal(i, oneTap){
  const recipes = ls('totry_recipes') || [];
  const r = recipes[i];
  if(!r) return;
  
  const servings = r.servings || 1;
  // Ask: how many servings?
  const qty = oneTap || parseFloat(await askText('How many servings?', r.name, {value:'1', type:'number', confirmLabel:'Log it'}));
  if(!qty || qty <= 0) return;
  
  const portion = qty / servings;
  // v563 replaced the four cal/pro/carb/fat writes below with a spread of `_rTot` — a variable that
  // was never created anywhere in the app. logRecipeAsMeal is async, so the ReferenceError surfaced
  // as an unhandled rejection rather than a crash: the modal stayed open, nothing was written to the
  // diary, no toast, no haptic. Silently, every time, for everyone who ever built a recipe and tapped
  // "Log this". Summed here across the ingredients so the row carries the WHOLE nutrient set the food
  // databases gave us, which is what that patch was for — and a nutrient no ingredient carries stays
  // ABSENT rather than becoming a confident zero, the same rule nutPick itself keeps.
  const _rTot = {};
  r.ingredients.forEach(function(ing){
    NUTRIENTS.forEach(function(k){
      const val = Number(ing && ing[k]);
      if(isFinite(val)) _rTot[k] = (_rTot[k] || 0) + val;
    });
  });
  const _rRow = nutPick(_rTot, portion);   // one source of truth for the row AND the toast
  
  const today = nutDayKey();
  const log = ls('totry_nutlog') || {};
  if(!log[today]) log[today] = [];
  log[today].push({
    id: Date.now(),
    ts: (typeof nutStampFor==='function' ? nutStampFor() : new Date().toISOString()),
    date: today,
    name: r.name,
    serving: qty + (qty === 1 ? ' serving' : ' servings'),
    qty: 1,
    // EVERY OTHER LOGGER WRITES THIS. Without it the entry carries no meal, and the meal split files
    // it under Snacks — so a recipe cooked for dinner appeared as a snack, and the "your usual for
    // dinner" card never learned it.
    meal: (typeof currentMealSlot === 'function' ? currentMealSlot() : null),
    ..._rRow,
    source: 'recipe'
  });
  ls('totry_nutlog', log);
  
  if(!oneTap) closeOpenSheets();   // a + in See all leaves the list up, like every other + in it
  if(typeof renderNutritionLog === 'function') renderNutritionLog();
  if(typeof nutAdded === 'function') nutAdded(currentMealSlot(), r.name, Math.round(_rRow.cal||0) + ' cal');
  haptic('success');
}

// ── REPEAT A DAY ─────────────────────────────────
// One button instead of two near-identical ones. Both paths (yesterday, same weekday last week)
// are here, each showing whether there's actually anything to copy — so a dead tap never happens.
function openRepeatDay(){
  const log = ls('totry_nutlog') || {};
  // Relative to the day being VIEWED, like repeatMealsFrom — these counts and the enabled/disabled
  // state describe the days the copy will actually read from. Computed from Date.now(), they described
  // days around today while the person was filling in a past one.
  const _rk = (n) => nutRelKey(n);
  const _rd = (n) => { const d = (typeof nutViewDate==='function') ? nutViewDate() : new Date();
              d.setDate(d.getDate()-n); return d; };
  const yKey = _rk(1);
  const yCount = (log[yKey]&&log[yKey].length) ? log[yKey].length : 0;
  const lwKey = _rk(7);
  const lwCount = (log[lwKey]&&log[lwKey].length) ? log[lwKey].length : 0;
  const lwDow = _rd(7).toLocaleDateString('en-AU',{weekday:'long'});
  const row=(label, count, act)=>{
    // Nothing to copy: the row is a plain line, not a button that does nothing.
    return iosRow({ title:label, value:(count?plural(count,'item'):'Nothing logged'), cls:(count?'':'is-dim'), onclick:(count?'closeModal(this);'+act:'') });
  };
  const m=document.createElement('div'); m.className='modal-bg open'; m.style.alignItems='center';
  m.innerHTML='<div class="modal"><div class="modal-handle"></div>'+
    '<h3>Repeat a day</h3>'+
    '<div class="modal-sub">Copy a previous day&rsquo;s meals into today</div>'+
    '<div class="moment-list">'+iosList([row('Yesterday', yCount, 'repeatYesterdayMeals()'), row('Last '+lwDow, lwCount, 'repeatLastWeekday()')])+'</div>'+
    '<button class="btn quiet" onclick="closeModal(this)" style="margin-top:4px">Cancel</button>'+
    '</div>';
  document.body.appendChild(m);
  if(typeof haptic==='function') haptic('tap');
}
// ── REPEAT YESTERDAY'S MEALS ─────────────────────────────────
function repeatYesterdayMeals(){ repeatMealsFrom(1, (typeof nutIsToday==='function' && !nutIsToday()) ? 'the day before' : 'yesterday'); }
// Same-as-last-[weekday]: people eat on a weekly rhythm (gym days, work days, Sunday roast),
// so "last Tuesday" is often a truer template than "yesterday". Looks back up to 7 days to the
// same weekday that actually has a log.
function repeatLastWeekday(){
  const log = ls('totry_nutlog') || {};
  // COUNTS ONE DAY, COPIES ANOTHER. openRepeatDay measures this button against the day being VIEWED
  // (nutRelKey(7)) and repeatMealsFrom copies from the viewed day too — but this guard was computed
  // from Date.now(). Fill in last Saturday and the row reads "This Saturday, last week — 4 items to
  // copy"; tap it and, if today-7 happens to be empty, you get "Nothing last week" instead. When
  // today-7 was NOT empty it went through, but named the wrong weekday in the confirmation. The loop
  // ran exactly once (back=7 to 7) and todayDow was never read, so neither did what they looked like.
  const d = (typeof nutViewDate==='function') ? nutViewDate() : new Date();
  d.setDate(d.getDate() - 7);
  const key = nutRelKey(7);
  const dow = d.toLocaleDateString('en-AU',{weekday:'long'});
  if(log[key] && log[key].length){ repeatMealsFrom(7, 'last ' + dow); return; }
  showToast('Nothing that ' + dow, 'No food logged on that day last week.');
}
function repeatMealsFrom(daysAgo, label){
  const log = ls('totry_nutlog') || {};
  // Relative to the day being VIEWED, not to today. The copy lands on the viewed day, so sourcing
  // from today-1 meant that while looking at Saturday you were offered "yesterday" — which was
  // actually a day AFTER the one you were filling in.
  const _base = (typeof nutViewDate==='function') ? nutViewDate() : new Date();
  const src = dayKeyOf(new Date(_base.getTime() - daysAgo*86400000));
  // Stash the RESOLVED key. confirmRepeatYesterday used to recompute it from Date.now(), so on any
  // day you had navigated to it listed one day's meals and then logged a different day's — indexing
  // the checkbox positions into an array they were never built against. Items past the end were
  // silently skipped; the rest were the wrong food, written with no indication.
  window.__repeatSrcKey = src;
  const srcMeals = log[src] || [];
  if(!srcMeals.length){
    showToast('Nothing to copy', 'No food logged ' + (label||('on '+src)) + '.');
    return;
  }
  window.__repeatSrcDays = daysAgo;
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  let itemsHtml = '';
  srcMeals.forEach((e, i) => {
    itemsHtml += '<label style="display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid var(--bd);cursor:pointer">' +
      '<input type="checkbox" data-idx="' + i + '" checked style="width:auto">' +
      '<div style="flex:1"><div style="font-size:var(--t-base);color:var(--tx)">' + _escFew(e.name) + '</div>' +
      '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3)">' + e.serving + ' · ' + e.cal + ' cal</div></div>' +
    '</label>';
  });
  m.innerHTML = '<div class="modal" style="max-height:88vh"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:8px">Repeat ' + (label||('the day before ' + ((typeof nutDayWord==='function')?nutDayWord():'today'))) + '</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx3);margin-bottom:10px">Pick which meals to log '+((typeof nutIsToday==='function' && !nutIsToday() && typeof nutDayLabel==='function') ? ('on '+nutDayLabel()) : 'today')+'.</p>' +
    '<div id="repeat-yesterday-list">' + itemsHtml + '</div>' +
    '<button class="btn primary" onclick="confirmRepeatYesterday()" style="margin-top:10px;margin-bottom:8px">Log selected</button>' +
    '<button class="btn quiet" onclick="closeModal(this)">Cancel</button>' +
  '</div>';
  document.body.appendChild(m);
}

function confirmRepeatYesterday(){
  const log = ls('totry_nutlog') || {};
  const daysAgo = window.__repeatSrcDays || 1;
  // Same key the preview listed (see repeatMealsFrom); fall back to the day-nav-relative helper.
  const src = window.__repeatSrcKey || nutRelKey(daysAgo);
  const today = nutDayKey();
  const srcMeals = log[src] || [];
  const checks = document.querySelectorAll('#repeat-yesterday-list input[type="checkbox"]');
  
  if(!log[today]) log[today] = [];
  let added = 0;
  checks.forEach(c => {
    if(!c.checked) return;
    const idx = parseInt(c.dataset.idx);
    const e = srcMeals[idx];
    if(!e) return;
    log[today].push({...e, id: Date.now() + idx, ts: (typeof nutStampFor==='function'?nutStampFor():new Date().toISOString())});
    added++;
  });
  ls('totry_nutlog', log);
  if(typeof syncToCloud==='function') syncToCloud();
  closeOpenSheets();
  if(typeof renderNutritionLog === 'function') renderNutritionLog();
  // "today" was a lie whenever the diary was day-navigated — the copy lands on the VIEWED day.
  const _dayWord = (typeof nutDayLabel==='function') ? nutDayLabel() : 'today';
  showToast('Added', added + ' meal' + (added > 1 ? 's' : '') + ' copied to ' + String(_dayWord).toLowerCase() + '.');
  haptic('success');
}
let currentFood=null;
// ── FOOD CORRECTIONS — your label beats a stranger's database entry ────────────────────────────
// Food databases are crowd-sourced, so a barcode can return a completely different product's macros
// (a 250ml coconut water reading 225 cal when the label says 88). Wrong numbers are the one thing a
// tracker can't survive. The big trackers make you scroll duplicate community entries hoping one is
// right; here you fix it ONCE against the label in your hand — stored per barcode, applied to every
// future scan, and synced across your devices. The library gets more accurate the more you use it,
// and the numbers become yours.
const _FIX_KEYS = ['cal','pro','carb','fat','fiber','sugar','sodium','potassium'];
function _foodKey(food){
  if(!food) return '';
  if(food.barcode) return 'bc_' + String(food.barcode);
  if(food.id) return 'id_' + String(food.id);
  return 'nm_' + String(food.name||'').toLowerCase().replace(/\s+/g,' ').trim().slice(0,60);
}
function getFoodOverride(food){
  try{ const all = ls('totry_food_overrides') || {}; return all[_foodKey(food)] || null; }catch(_){ return null; }
}
function saveFoodOverride(food, per100){
  try{
    const all = ls('totry_food_overrides') || {};
    all[_foodKey(food)] = Object.assign({}, per100, { _name: food.name||'', _at: new Date().toISOString() });
    ls('totry_food_overrides', all);
  }catch(_){ }
}
// Apply a saved correction BEFORE servings are used, and rescale any existing servings from the
// corrected per-100 base (so the product's own serving option survives instead of being discarded).
function applyFoodOverride(food){
  try{
    const ov = getFoodOverride(food);
    if(!ov || !food) return food;
    _FIX_KEYS.forEach(k => { if(typeof ov[k] === 'number' && !isNaN(ov[k])) food[k] = ov[k]; });
    food.per100 = true;
    food.__corrected = true;
    if(Array.isArray(food.servings) && food.servings.length){
      food.servings = food.servings.map(s => {
        if(!s || !s.gramsEquiv) return s;
        const m = s.gramsEquiv / 100;
        const out = Object.assign({}, s, {
          cal:(food.cal||0)*m, pro:(food.pro||0)*m, carb:(food.carb||0)*m, fat:(food.fat||0)*m
        });
        // A serving that carries its own sodium is believed (_nutrientInServing), so correct that one too.
        _FIX_KEYS.forEach(k => { if(typeof ov[k] === 'number' && !isNaN(ov[k])) out[k] = ov[k] * m; });
        return out;
      });
    }
  }catch(_){ }
  return food;
}
// HOW MUCH OF ONE NUTRIENT IS IN ONE OF THIS SERVING. The sheet, the save, the label correction and the
// + all ask here, so none of them can disagree. They used to multiply the food's own figure by the
// weight, which is only right when that figure is per 100g. For the everyday foods it is the usual
// portion, so 80g of oats showed 3.2g of fibre instead of 8, and 170g of chicken 214mg of sodium, not 126.
function _nutrientInServing(food, s, k){
  const num = v => { const n = Number(v); return (isFinite(n) && n > 0) ? n : 0; };
  const has = x => !!(x && x[k] != null && x[k] !== '');
  const weigh = x => (x && Number(x.gramsEquiv) > 0) ? Number(x.gramsEquiv)
    : num((String((x && x.name) || '').match(/([\d.]+)\s*(g|ml)\b/i) || [])[1]);
  if(has(s)) return num(s[k]);                 // the serving says so itself
  if(!food) return 0;
  const g = weigh(s);
  if(food.per100) return g ? num(food[k]) * g / 100 : num(food[k]);
  // A food in portions, weighed: scale from one of its servings that has both the weight and the figure.
  const rest = (food.servings || []).filter(x => x && x !== s && !x.__exact && weigh(x));
  const full = rest.filter(has), from = full.find(x => weigh(x) === 100) || full[0];
  if(g && from) return num(from[k]) * g / weigh(from);
  // Only the food itself carries it, for one portion: the portion the weighing was worked out from.
  if(s && s.__gram){
    const base = rest.find(x => /100\s*g/i.test(x.name || '')) || rest[0];
    return num(food[k]) * g / (base ? weigh(base) : 100);
  }
  return num(food[k]);
}
// Prefill the fix panel with what we currently show for the SELECTED serving, so a person only has
// to change what's actually wrong — and reads straight off the label's "per serve" column.
function openFoodFix(){
  const panel = document.getElementById('sm-fix-panel');
  if(!panel || !currentFood) return;
  const si = parseInt(document.getElementById('sm-serving-select').value || 0);
  const s = (currentFood.servings||[])[si] || {};
  const ge = s.gramsEquiv || 100;
  const lbl = document.getElementById('sm-fix-serving');
  if(lbl) lbl.textContent = s.name || (ge + (currentFood.__unit||'g'));
  // THE MACROS COME FROM THE SERVING, not from a per-100 base times ge/100. That multiplication is
  // only valid when currentFood.cal IS a per-100 figure — true for a barcode food, false for the
  // curated COMMON_FOODS rows, where _buildCommonFood sets the top-level macros from the DEFAULT
  // PORTION and never sets per100. So this scaled already-per-portion numbers a second time and
  // prefilled them ~1.7x too high for chicken breast, 1.18x for a banana, 1.8x for rice — including
  // on the "100 g" option. Tapping "Correct them" and saving with nothing edited inflated every
  // macro; correcting only the one number you knew was wrong silently saved the other seven at 1.7x.
  // And the result was then badged "your numbers ✓", marking the now-wrong figures as MORE
  // trustworthy than the database they replaced, in the search row, the modal and every logged meal.
  // The panel now prefills exactly what the modal shows above it — s.cal at qty 1 — which is what
  // this function's own comment always said it did.
  const set = (id, v) => { const el = document.getElementById(id); if(el) el.value = (v && !isNaN(v)) ? Math.round(v*10)/10 : ''; };
  const _hasServingMacros = s && s.cal != null;
  const m = _hasServingMacros ? 1 : (ge / 100);
  const _base = _hasServingMacros ? s : currentFood;
  set('fix-cal', (_base.cal||0)*m);
  set('fix-pro', (_base.pro||0)*m);
  set('fix-carb', (_base.carb||0)*m);
  set('fix-fat', (_base.fat||0)*m);
  ['fiber','sugar','sodium','potassium'].forEach(k => set('fix-' + k, _nutrientInServing(currentFood, s, k)));
  panel.style.display = 'block';
  try{ panel.scrollIntoView({behavior:'smooth', block:'center'}); }catch(_){ }
}
function saveFoodFix(){
  if(!currentFood) return;
  const si = parseInt(document.getElementById('sm-serving-select').value || 0);
  const s = (currentFood.servings||[])[si] || {};
  const ge = s.gramsEquiv || 100;
  const num = id => { const el = document.getElementById(id); const v = parseFloat(el && el.value); return (isNaN(v) || v < 0) ? null : v; };
  if(num('fix-cal') == null){
    if(typeof showToast==='function') showToast('Calories needed', 'Type at least the calories from the label.');
    return;
  }
  // The label's numbers are for THIS serving — convert back to a per-100 base so every serving scales.
  const per100 = {};
  _FIX_KEYS.forEach(k => {
    const v = num('fix-' + k);
    if(v != null) per100[k] = Math.round((v * 100 / ge) * 100) / 100;
  });
  saveFoodOverride(currentFood, per100);
  const p = document.getElementById('sm-fix-panel'); if(p) p.style.display = 'none';
  openServingModal(currentFood);   // re-apply + rescale so the corrected numbers show instantly
  if(typeof showToast==='function') showToast('Saved your numbers', 'Every future scan of this uses your label — not the database.');
  if(typeof haptic==='function') haptic('success');
}

// Portion by hand — the visual reference that fixes the universal weakest link (portion accuracy).
// No scale needed; your hand travels with you. Standard dietitian references. Rough beats not logging.
function openPortionGuide(){
  const rows=[
    ['✋','Palm','≈ 1 serving of protein — ~100–120g of meat/fish, ~25–30g protein'],
    ['✊','Fist','≈ 1 cup — a serving of veg, or of cooked carbs (rice, pasta, potato)'],
    ['🤲','Cupped hand','≈ ½ cup — a serving of nuts, or dry oats/cereal'],
    ['👍','Thumb','≈ 1 tbsp — a serving of fats (oil, butter, nut butter, cheese)']
  ];
  const m=document.createElement('div'); m.className='modal-bg open'; m.style.alignItems='center';
  m.innerHTML='<div class="modal" style="max-height:88vh;overflow-y:auto"><div class="modal-handle"></div>'+
    '<h3>Estimate by hand</h3>'+
    '<div class="modal-sub">No scale? Your hand is always with you. A rough log beats no log.</div>'+
    '<div class="moment-list">'+iosList(rows.map(r=>iosRow({ title:r[0]+'\u2002'+r[1], sub:r[2] })))+'</div>'+
    '<button class="btn quiet" onclick="closeModal(this)">Got it</button>'+
  '</div>';
  document.body.appendChild(m); if(typeof haptic==='function') haptic('tap');
}
function openServingModal(food){
  currentFood=food;
  // Close any correction panel left open from the last food — see the note above. It is prefilled
  // with THAT food's numbers, and one tap would save them against this one.
  try{ const _fp=document.getElementById('sm-fix-panel'); if(_fp) _fp.style.display='none'; }catch(_){ }
  try{ applyFoodOverride(food); }catch(_){ }
  window.__editingEntry = null;
  document.getElementById('sm-food-name').textContent=food.name;
  document.getElementById('sm-food-brand').innerHTML=(food.brand?String(food.brand).replace(/</g,'&lt;'):(food.source&&typeof _foodSrcBadge==='function'?_foodSrcBadge(food.source):''))+(food.__corrected?' <span style="color:var(--gr)">· your numbers ✓</span>':'');
  // Per-100 foods (barcodes): values are per 100g/ml. Build sensible servings WITHOUT discarding
  // a real serving_size the product database already provided. We synthesize gram/ml options and
  // tag each with gramsEquiv so micros scale correctly. Default is one serving — never qty=100.
  // EXCEPTION: if servings were already built with proper gramsEquiv + macros (e.g. the barcode path
  // now provides a real serving first), trust them and don't rebuild — rebuilding caused mismatches.
  const _preBuilt = food.per100 && Array.isArray(food.servings) && food.servings.length && food.servings.every(s => s && s.gramsEquiv && (s.cal!=null));
  // Liquid detection drives g vs ml. Word-boundaried whole words, excluding solids that merely
  // CONTAIN a liquid word (ice cream, milk chocolate, watermelon, cream cheese). This runs for EVERY
  // per-100 food — including barcode scans that arrive pre-built — so the exact-amount option below
  // always names the right unit.
  if(food.per100){
    const nm = ((food.name||'')+' '+(food.brand||'')).toLowerCase();
    const solidTrap = /\b(ice cream|cream cheese|sour cream|milk chocolate|chocolate milk powder|watermelon|milk powder|coconut water gumm|creamed|biscuit|bar|powder|cereal|yog(h)?urt)\b/.test(nm);
    const liquidWord = /\b(milk|juice|drink|beverage|smoothie|soda|cola|lemonade|cordial|kombucha|water)\b/.test(nm) || /\b\d+\s*ml\b/.test(nm);
    food.__unit = (liquidWord && !solidTrap) ? 'ml' : 'g';
  }
  if(food.per100 && !_preBuilt){
    const unit = food.__unit;
    const isLiquid = unit === 'ml';
    const per1 = k => (food[k]||0)/100;
    const mk = (label, grams, extra) => Object.assign({ name: label, gramsEquiv: grams,
      cal: per1('cal')*grams, pro: per1('pro')*grams, carb: per1('carb')*grams, fat: per1('fat')*grams }, extra||{});
    // Preserve any real product serving the DB gave us (it has a name not equal to "100g").
    const realServing = (food.servings||[]).find(s => s && s.name && !/^100\s*g$/i.test(s.name));
    const built = [ mk('1 serving (100'+unit+')', 100), mk('250'+unit+(isLiquid?' (≈1 cup)':''), 250) ];
    if(realServing){
      // Put the product's own serving first, tagged with its gram-equivalent if we can infer it.
      const sq = parseFloat((realServing.name.match(/([\d.]+)\s*(g|ml)/i)||[])[1]);
      realServing.gramsEquiv = realServing.gramsEquiv || ((sq && sq>0) ? sq : 100);
      food.servings = [realServing, ...built];
    } else {
      food.servings = built;
    }
  }
  // EVERY per-100 food must offer "type the exact amount". Barcode scans arrive with their servings
  // pre-built (the product's serving + 100g only) and so skipped the block above entirely — which is
  // why weighing 91g of something meant selecting 100g and typing 0.91. It sits right after the
  // product's own serving, and the quantity field relabels to "grams" so it reads "91 grams".
  if(food.per100 && Array.isArray(food.servings) && food.servings.length && !food.servings.some(s => s && s.__exact)){
    const u = (food.__unit === 'ml') ? 'Millilitres' : 'Grams';
    food.servings.splice(1, 0, { name: u + ' — type the exact amount', gramsEquiv: 1, __exact: true,
      cal:(food.cal||0)/100, pro:(food.pro||0)/100, carb:(food.carb||0)/100, fat:(food.fat||0)/100 });
  }
  if(!food.per100 && food.servings && !food.servings.some(x => x && x.__gram)){
    // A FOOD WITH NO "100 g" SERVING COULD NOT BE WEIGHED AT ALL. This was guarded on finding a
    // serving literally named "100 g", and did nothing, silently, when there wasn't one. The
    // reachable producer is saveCustomFood(), whose serving is a FREE-TEXT box — so a person's own
    // food was gram-loggable only if they happened to type "100g" into it. The curated table is
    // immune (_buildCommonFood appends a 100 g row) and USDA/barcode foods are immune (per100), so
    // the one food shape this hit was the one the person made themselves.
    // Any serving that NAMES a weight carries the same information, so derive from that instead:
    // "1 scoop (30g)" gives per-gram macros just as well as a 100 g row does.
    const hg = food.servings.find(x => x && /100\s*g/i.test(x.name || ''));
    let base = hg, per = 100, unit = 'Grams';
    if(!base){
      for(let i = 0; i < food.servings.length; i++){
        const sv = food.servings[i];
        const m = (sv && sv.name || '').match(/([\d.]+)\s*(g|ml)\b/i);
        const n = m ? parseFloat(m[1]) : 0;
        if(n > 0){ base = sv; per = n; unit = (m[2] || 'g').toLowerCase() === 'ml' ? 'Millilitres' : 'Grams'; break; }
      }
    }
    // Still nothing? Then the food carries no weight anywhere and a gram option would be a guess.
    // Same as the per-100 path: weighing it should mean typing the real number, not a fraction —
    // so this sits right after the product's own serving instead of last, and says what it does.
    if(base && per > 0){
      food.servings.splice(1, 0, {__gram:true, __exact:true, gramsEquiv:1,
        name: unit + ' — type the exact amount',
        cal:(base.cal||0)/per, pro:(base.pro||0)/per, carb:(base.carb||0)/per, fat:(base.fat||0)/per});
    }
  }
  // SAFETY NET: guarantee every serving carries macros. Web/AI/community foods sometimes arrive
  // with flat top-level macros but servings missing cal/pro/carb/fat — which showed as all-ZEROS
  // (the YoPRO bug). If a serving is missing values, fall back to the food's top-level numbers.
  if(Array.isArray(food.servings) && food.servings.length){
    food.servings = food.servings.map(s => {
      if(!s) return s;
      const hasMacros = (s.cal||0)||(s.pro||0)||(s.carb||0)||(s.fat||0);
      if(hasMacros) return s;
      return Object.assign({}, s, { cal: food.cal||0, pro: food.pro||0, carb: food.carb||0, fat: food.fat||0 });
    });
  } else if(!food.servings || !food.servings.length){
    // No servings at all → make one from the food's own macros so it's always loggable.
    food.servings = [{ name: food.serving || '1 serving', cal: food.cal||0, pro: food.pro||0, carb: food.carb||0, fat: food.fat||0 }];
  }
  const sel=document.getElementById('sm-serving-select');sel.innerHTML='';
  (food.servings||[]).forEach((s,i)=>{const o=document.createElement('option');o.value=i;o.textContent=s.name;sel.appendChild(o);});
  document.getElementById('sm-qty').value = '1';
  selectMealChip(currentMealSlot());
  updateServingPreview();
  const sheet = document.getElementById('serving-modal');
  sheet.classList.toggle('no-nums', nutGentle());
  sheet.classList.toggle('for-recipe', !!window.__recipeSearch);
  sheet.classList.add('open');
}
function selectMealChip(meal){
  window.__currentMeal = meal;
  document.querySelectorAll('#sm-meal-grid .meal-chip').forEach(c => {
    c.classList.toggle('selected', c.dataset.meal === meal);
  });
}
function updateServingPreview(){
  if(!currentFood)return;
  const qty=parseFloat(document.getElementById('sm-qty').value||1);
  const si=parseInt(document.getElementById('sm-serving-select').value||0);
  const s=(currentFood.servings||[])[si]||{cal:currentFood.cal,pro:currentFood.pro,carb:currentFood.carb,fat:currentFood.fat};
  // When they've chosen to weigh it, the number IS grams/ml — say so, so it reads "91 grams".
  const unitEl = document.getElementById('sm-qty-unit');
  if(unitEl) unitEl.textContent = s.__exact ? (currentFood.__unit === 'ml' ? 'ml' : 'grams') : 'servings';
  document.getElementById('sm-cal').textContent=Math.round((s.cal||0)*qty);
  document.getElementById('sm-pro').textContent=Math.round((s.pro||0)*qty*10)/10+'g';
  document.getElementById('sm-carb').textContent=Math.round((s.carb||0)*qty*10)/10+'g';
  document.getElementById('sm-fat').textContent=Math.round((s.fat||0)*qty*10)/10+'g';
  
  // Micros preview, by the same rule addFoodToLog saves with.
  const microPreview = document.getElementById('sm-micros-preview');
  if(microPreview){
    const micros = [], of = k => _nutrientInServing(currentFood, s, k) * qty;
    if(of('fiber') > 0) micros.push('Fibre ' + (Math.round(of('fiber') * 10) / 10) + 'g');
    if(of('sugar') > 0) micros.push('Sugar ' + (Math.round(of('sugar') * 10) / 10) + 'g');
    if(of('sodium') > 0) micros.push('Sodium ' + Math.round(of('sodium')) + 'mg');
    if(of('iron') > 0) micros.push('Iron ' + (Math.round(of('iron') * 10) / 10) + 'mg');
    if(of('calcium') > 0) micros.push('Ca ' + Math.round(of('calcium')) + 'mg');
    if(of('vit_c') > 0) micros.push('Vit C ' + (Math.round(of('vit_c') * 10) / 10) + 'mg');
    
    if(micros.length){
      microPreview.innerHTML = '<div style="color:var(--go);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:4px;font-size:var(--t-micro)">Micros (selected)</div>' + micros.join(' · ');
      microPreview.style.display = 'block';
    } else {
      microPreview.style.display = 'none';
    }
  }
}
function addFoodToLog(){
  if(!currentFood)return;
  const qty=parseFloat(document.getElementById('sm-qty').value||1);
  const si=parseInt(document.getElementById('sm-serving-select').value||0);
  const s=(currentFood.servings||[])[si]||{cal:currentFood.cal,pro:currentFood.pro,carb:currentFood.carb,fat:currentFood.fat};
  const meal = window.__currentMeal || 'snack';
  
  // Build entry with macros + micros (micros come from currentFood if USDA)
  const entry={
    id:Date.now(),
    name:currentFood.name,
    cal:Math.round((s.cal||0)*qty),
    pro:Math.round((s.pro||0)*qty*10)/10,
    carb:Math.round((s.carb||0)*qty*10)/10,
    fat:Math.round((s.fat||0)*qty*10)/10,
    serving: (s.__exact ? ((currentFood.__unit === 'ml') ? 'ml' : 'g') : s.name),
    qty,
    meal: meal,
    ts:(typeof nutStampFor==='function'?nutStampFor():new Date().toISOString()),
    date:nutDayKey()
  };
  
  // Carry-through full micronutrient panel if source supplied them. How much is in one of the chosen
  // serving is _nutrientInServing's answer, the same one the preview above showed.
  const MICRO_KEYS = ['fiber','sugar','sodium','sat_fat','cholesterol',
                      'vit_a','vit_c','vit_d','vit_e','vit_k',
                      'b1','b2','b3','b6','b9','b12',
                      'calcium','iron','magnesium','phosphorus','potassium','zinc','selenium','copper'];
  MICRO_KEYS.forEach(k => {
    // COERCE, DO NOT DROP. This read `typeof currentFood[k] === 'number'`, so a micro that arrived
    // as a string — which the model path did for fiber/sugar/sodium — was silently left out of the
    // diary row AFTER the serving sheet had already shown it. Fixing only the producer would leave
    // the next producer free to do it again, so the sink coerces too, and rejects NaN, so "N/A" still
    // cannot poison a day total.
    const _mv = _nutrientInServing(currentFood, s, k) * qty;
    if(_mv > 0) entry[k] = Math.round(_mv * 100) / 100;
  });
  
  // INTO THE RECIPE INSTEAD OF THE DIARY, if that is where this search came from. Placed HERE, after
  // the entry is complete, so the recipe inherits every bit of the scaling above — including the
  // rule that fixed the 100x-sodium bug. Re-deriving it would be a second implementation
  // of the one thing in this function that has already been got wrong twice.
  //
  // "150g", not "150 \u00d7 g": entry.serving is the UNIT for a weighed food (__exact) and the serving's
  // own name otherwise. One of them is just its name.
  const _u = String(entry.serving || ''), _n = entry.qty || 1;
  const _amt = (_u === 'g' || _u === 'ml') ? _n + _u : (_n === 1 && _u) ? _u : _n + ' \u00d7 ' + (_u || 'serving');
  if(!window.__editingEntry && _recipeTake(entry.name, _amt, entry)) return;

  const today=nutDayKey();
  // Edit mode: replace the original entry in place (keep its id + historical timestamp)
  if(window.__editingEntry){
    const ed = window.__editingEntry; window.__editingEntry = null;
    const log2 = ls('totry_nutlog') || {};
    const arr = log2[ed.date] || [];
    const idx = arr.findIndex(e => e.id === ed.id);
    if(idx > -1){
      entry.id = ed.id;
      entry.ts = arr[idx].ts || entry.ts;
      entry.date = arr[idx].date || ed.date;
      entry.meal = window.__currentMeal || arr[idx].meal || entry.meal;
      arr[idx] = entry;
      log2[ed.date] = arr;
      ls('totry_nutlog', log2);
      document.getElementById('serving-modal')?.classList.remove('open');
      showToast('Updated \u2713', entry.name + ((typeof nutGentle==='function'&&nutGentle()) ? '' : ' \u00b7 ' + entry.cal + ' cal'));
      haptic('tick');
      renderNutritionLog();
      return;
    }
  }
  const log=ls('totry_nutlog')||{};if(!log[today])log[today]=[];
  log[today].push(entry);
  // en-AU keys are d/m/yyyy, so a plain .sort() is LEXICOGRAPHIC — '10/08/2026' sorts before
  // '9/12/2026', which means keys[0] can be TODAY and this used to delete the current diary outright.
  // Sort by real date, and keep 120 days to match what day-navigation promises.
  try{ _pruneNutLog(log); }catch(_){}   // one implementation, shared by every write path
  ls('totry_nutlog',log);
  // Remember this food for one-tap re-logging (recent foods list, most-recent first, deduped)
  rememberRecentFood(currentFood, meal);
  document.getElementById('serving-modal').classList.remove('open');
  document.getElementById('nut-search-in').value='';
  document.getElementById('nut-search-results').innerHTML='';
  // THE ONE FOOD-LOG PATH THAT DID NOT CONFIRM. Eight other commits of the same entry fire
  // haptic('success') — quickAddLog, _pmLog, logEstimatedMeal, logRecipeAsMeal, confirmRepeatYesterday,
  // logSavedMeal, quickLogSearchFood, quickLogRecent — and this, the one a person actually uses most,
  // was silent. The only haptic in the function sat in the edit branch, which returns before here.
  renderNutritionLog();haptic('success');if(typeof nutAdded==='function') nutAdded(meal, entry.name, entry.cal+' cal');
  // The brother notices if this entry pushed you over today's calorie line — and speaks once, gently,
  // knowing your week (he'll cut you slack if you've trained hard). Only when crossing, never nagging.
  try{
    const _g = ls('totry_nut_goals')||{}; const _gc = _g.cal||0;
    if(_gc > 0){
      const _today = nutDayKey();
      const _log = ls('totry_nutlog')||{}; const _dayArr = _log[_today]||[];
      const _sum = _dayArr.reduce((a,e)=>a+(e.cal||0),0);
      const _prev = _sum - (entry.cal||0);
      if(_sum > _gc && _prev <= _gc){ // this entry is the one that crossed it
        // Never announce going 'over' when the person has asked not to see the numbers — that is
        // the exact over-goal shame moment gentle mode exists to remove.
        if(!(typeof nutGentle==='function'&&nutGentle())) setTimeout(()=>{ if(typeof brotherSpeaks==='function') brotherSpeaks({ kind:'calorieOver', detail:{ over: Math.round(_sum-_gc) } }); }, 600);
      }
    }
  }catch(_){}
  // If this was a verified web-found product, offer to share it with the community (opt-in, private
  // otherwise). Verified online data is exactly what's worth sharing — others skip the web lookup.
  try{
    const wf = window.__lastWebFood;
    if(wf && _normLibName(wf.name) === _normLibName(currentFood.name) && sb && currentUser){
      window.__lastWebFood = null; // one-shot
      setTimeout(() => {
        document.querySelector('.undo-snack')?.remove();
        const snack = document.createElement('div');
        snack.className = 'undo-snack';
        snack.innerHTML = '<span class="undo-msg">Share "'+wf.name.replace(/</g,'&lt;').slice(0,28)+'" with the community?</span>'+
          '<button class="undo-btn" id="_share-btn">Share</button>'+
          '<button class="undo-close" id="_share-close" aria-label="Close">&#215;</button>';
        document.body.appendChild(snack);
        document.getElementById('_share-btn').onclick = () => {
          try{ contributeToSharedLibrary('food', wf.name, wf); showToast('Shared \u2713','Others can now find this.'); }catch(_){}
          snack.remove();
        };
        document.getElementById('_share-close').onclick = () => snack.remove();
        setTimeout(() => snack.remove(), 6000);
      }, 900);
    }
  }catch(_){}
  // THE SCANNER'S QUEUE ADVANCES HERE, and nowhere else. A continuous scan holds each product
  // until the camera closes, then hands them to this sheet one at a time; confirming one opens
  // the next. The hook lives at the end of the real logging path so a queued item cannot be
  // counted as logged unless it actually was.
  // ADVANCES A DRAIN, DOES NOT START ONE. Unconditional, this replayed a week-old trolley into
  // whatever the person happened to log next — see _bcDraining.
  try{
    if(_bcDraining && typeof _bcNext === 'function') _bcNext();
    // AND RELEASE ANYTHING PARKED. `_bcNext` clears `_bcDraining` when the last queued item opens
    // its sheet, so a straggler that arrived while that sheet was up was deliberately held back by
    // `_bcQueueAdd`'s sheet guard — and nothing here would have reached it, which would have made
    // that guard the stranding bug it was written to avoid.
    else if(typeof _bcSettle === 'function') _bcSettle();
  }catch(_){ }
}

// ── RECENT & FAVOURITE FOODS ──────────────────────────────────
// MFP's most-used convenience: re-log frequent foods in one tap. We store the food object
// (with servings/macros) keyed by name, tracking how often + how recently it's eaten.
// Single source of truth for "what meal is it right now" — used by time-aware logging,
// quick-log slotting, and the serving modal default. Was duplicated in 4 places.
// "Add food" under a meal sets window.__addMeal, and that beats the clock for every way of logging,
// until ten minutes after the last thing added. The lapse is here so that no way of logging can miss it.
function currentMealSlot(){
  const w = (typeof window !== 'undefined') ? window : {};
  if(w.__addMeal && w.__addMealAt && Date.now() - w.__addMealAt > 600000) w.__addMeal = null;
  if(w.__addMeal) return w.__addMeal;
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack';
}
function nutMealWord(slot){ return ({breakfast:'Breakfast', lunch:'Lunch', dinner:'Dinner'})[slot] || 'Snacks'; }
// Where the next food goes, in words: a recipe while an ingredient is being picked, else the meal.
function nutAddingTo(){ return window.__recipeSearch ? 'your recipe' : nutMealWord(currentMealSlot()); }
function nutAddFood(meal){
  window.__addMeal = meal; window.__addMealAt = Date.now();
  window.__recipeSearch = false;
  nutAddingRender();
  renderYours();
  const inp = document.getElementById('nut-search-in');
  if(!inp) return;
  inp.focus({ preventScroll:true });   // inside the tap, or iOS keeps the keyboard down
  (inp.closest('.logbar') || inp).scrollIntoView({ behavior:'smooth', block:'start' });
}
function nutAddDone(){
  const recipe = window.__recipeSearch && window.__editingRecipe;
  window.__addMeal = null;
  window.__recipeSearch = false;
  window.__nutSeq = (window.__nutSeq || 0) + 1;   // a search still in flight must not repaint
  if(_nutSearchTimer){ clearTimeout(_nutSearchTimer); _nutSearchTimer = null; }
  const inp = document.getElementById('nut-search-in'); if(inp){ inp.value = ''; inp.blur(); }
  const res = document.getElementById('nut-search-results'); if(res) res.innerHTML = '';
  nutAddingRender();
  renderYours();
  if(recipe) editRecipe(window.__editingRecipeIdx, recipe);   // back to the recipe, unsaved edit and all
}
// Says where the next food will go, while a meal or a recipe is chosen or something is being typed.
function nutAddingRender(){
  const el = document.getElementById('nut-adding');
  if(!el) return;
  const to = nutAddingTo(), recipe = window.__recipeSearch;
  const typed = ((document.getElementById('nut-search-in') || {}).value || '').trim().length >= 2;
  if(!window.__addMeal && !recipe && !typed){ el.innerHTML = ''; return; }
  el.innerHTML = '<span>Adding to <b>' + to + '</b>' +
      ((recipe || nutIsToday()) ? '' : ', ' + _escFew(nutDayLabel())) + '</span>' +
    '<button type="button" onclick="nutAddDone()">Done</button>';
}
// One confirmation for every way of logging: it always says which meal the food went to.
function nutAdded(meal, name, detail){
  if(window.__addMeal) currentMealSlot();   // lapses it first: a sheet confirmed hours later must not renew it
  if(window.__addMeal) window.__addMealAt = Date.now();
  showToast('Added to ' + nutMealWord(meal), name + ((detail && !nutGentle()) ? ' \u2014 ' + detail : ''));
}
function rememberRecentFood(food, meal){
  if(!food || !food.name) return;
  // Track which meal-slot this food is usually eaten at, so the list can be time-aware:
  // at 8am we surface foods you normally have at breakfast. mealHits accumulates per slot.
  const slot = meal || ((typeof currentMealSlot==='function') ? currentMealSlot() : null);
  const recents = ls('totry_recent_foods') || [];
  const key = food.name.toLowerCase().trim();
  const existingIdx = recents.findIndex(f => f.name.toLowerCase().trim() === key);
  if(existingIdx > -1){
    // Bump count + recency, keep the stored macros
    recents[existingIdx].count = (recents[existingIdx].count || 1) + 1;
    recents[existingIdx].lastAt = Date.now();
    if(slot){ recents[existingIdx].mealHits = recents[existingIdx].mealHits || {}; recents[existingIdx].mealHits[slot] = (recents[existingIdx].mealHits[slot]||0)+1; }
    const item = recents.splice(existingIdx, 1)[0];
    recents.unshift(item);
  } else {
    recents.unshift({
      name: food.name,
      brand: food.brand || '',
      // FOUR MACROS WAS THE WHOLE ROW. Log broccoli through the serving modal and the diary keeps
      // twenty nutrients; tap the same food in Recents the next day and it has four, because this
      // is what Recents stored. nutPick keeps whatever the database actually gave us and leaves
      // absent nutrients absent, which is the same rule every other diary writer now follows.
      // Unrounded, so logging it again is the same sum as the first time.
      ...nutPick(food, 1, true),
      servings: food.servings || null,
      per100: !!food.per100,   // so _quickServing can label a serving-less entry '100g', not '1 serving'
      source: food.source || '',
      count: 1,
      lastAt: Date.now(),
      mealHits: slot ? {[slot]:1} : {},
      fav: false
    });
  }
  ls('totry_recent_foods', recents.slice(0, 60));
}
function toggleFavFood(name){
  const recents = ls('totry_recent_foods') || [];
  const f = recents.find(x => x.name.toLowerCase().trim() === name.toLowerCase().trim());
  if(f){ f.fav = !f.fav; ls('totry_recent_foods', recents); renderYours(true); haptic('tap'); }
}
function logRecentFood(name){
  const recents = ls('totry_recent_foods') || [];
  const f = recents.find(x => x.name.toLowerCase().trim() === name.toLowerCase().trim());
  if(!f){ showToast('Not found', 'Search for it instead.'); return; }
  // Open the serving modal pre-loaded so they can confirm quantity/meal. The whole row, not a list of
  // its parts: naming four macros here lost the fibre, sugar and sodium the row was already holding.
  currentFood = Object.assign({}, f, {
    servings: f.servings || [{name:'1 serving', cal:f.cal, pro:f.pro, carb:f.carb, fat:f.fat}]
  });
  if(typeof openServingModal === 'function') openServingModal(currentFood);
}
// MFP-style one-tap (+): logs the food instantly at default serving into the current meal slot,
// with a quick confirmation. No modal. This is what makes repeat logging "take seconds".
// MFP-style saved meals: group foods you eat together ("my usual breakfast") and log them in one tap.
async function saveMealGroup(meal){
  const today = nutDayKey();
  const entries = ((ls('totry_nutlog')||{})[today]||[]).filter(e => (e.meal||'snack') === meal);
  if(!entries.length){ showToast('Nothing to save', 'Log some foods in this meal first.'); return; }
  const name = await askText('Name this meal', 'For example: my usual breakfast.', {confirmLabel:'Save meal', value: meal.charAt(0).toUpperCase()+meal.slice(1)});
  if(!name) return;
  const saved = ls('totry_saved_meals')||[];
  saved.unshift({
    id: Date.now(), name: name.trim(), meal: meal,
    items: entries.map(e=>({name:e.name, brand:e.brand||'', serving:e.serving||'1 serving', qty:e.qty||1, ...nutPick(e), source:e.source||''}))
  });
  ls('totry_saved_meals', saved.slice(0,30));
  haptic('success');
  showToast('Meal saved ✓', name + ' — log it any time from Yours.');
  renderYours();
}
function logSavedMeal(id, slot){
  const saved = ls('totry_saved_meals')||[];
  const m = saved.find(x=>x.id===id);
  if(!m){ return; }
  const today = nutDayKey();
  const log = ls('totry_nutlog')||{};
  if(!log[today]) log[today]=[];
  const meal = slot || currentMealSlot();   // the one the button named, if a button named one
  m.items.forEach(it => {
    log[today].push({ id: Date.now()+Math.floor(Math.random()*100000), name:it.name, brand:it.brand||'', serving:it.serving||'1 serving', qty:it.qty||1, ...nutPick(it), meal:meal, source:it.source||'', ts:(typeof nutStampFor==='function'?nutStampFor():new Date().toISOString()) });
  });
  ls('totry_nutlog', log);
  m.count = (m.count || 0) + 1; m.lastAt = Date.now();
  m.mealHits = m.mealHits || {}; m.mealHits[meal] = (m.mealHits[meal] || 0) + 1;
  ls('totry_saved_meals', saved);
  haptic('success');
  const totCal = m.items.reduce((a,i)=>a+(i.cal||0),0);
  nutAdded(meal, m.name, Math.round(totCal) + ' cal');
  renderNutritionLog();
}
async function deleteSavedMeal(id){
  // A one-tap destructive action on a glyph a few pixels wide, with no undo anywhere in the app.
  if(!(await askConfirm('Delete this saved meal? You will have to build it again.'))) return;
  const _before = ls('totry_saved_meals')||[];
  const saved = _before.filter(x=>x.id!==id);
  tombstoneRemoved('totry_saved_meals', _before, saved);
  ls('totry_saved_meals', saved);
  renderYours(true);
}
// What is in a saved meal, before it is logged; and the one place to delete it.
function openSavedMeal(id){
  const sm = (ls('totry_saved_meals')||[]).find(x => x.id === id);
  if(!sm) return;
  const g = (typeof nutGentle==='function' && nutGentle()), slot = currentMealSlot();
  const m = document.createElement('div'); m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:14px">' + _escFew(sm.name) + '</h3>' +
    iosList((sm.items||[]).map(i => iosRow({ title:i.name,
      sub:(i.serving || '1 serving') + ((i.qty && Number(i.qty) !== 1) ? ' \u00d7 ' + i.qty : ''),
      value: g ? '' : Math.round(i.cal||0) + ' cal' })), {}) +
    '<button class="btn primary" onclick="closeModal(this);logSavedMeal(' + _jsCode(JSON.stringify(id) + ',' + JSON.stringify(slot)) + ')" style="margin-bottom:8px">Add to ' + nutMealWord(slot) + '</button>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
    '<button class="btn quiet" style="color:var(--re)" onclick="closeModal(this);deleteSavedMeal(' + _jsCode(JSON.stringify(id)) + ')">Delete this meal</button>' +
  '</div>';
  document.body.appendChild(m);
}

// MFP-style one-tap log from a search result: logs at default serving into the time-based
// meal slot, remembers it for next time. Tapping the row instead opens the portion editor.
// What ONE tap of (+) should actually log.
//
// Open Food Facts results carry per-100g/ml macros at the top level (per100:true) and the product's
// REAL serving, correctly scaled, in servings[0]. The quick-log paths read the top level and labelled
// it "1 serving", so tapping (+) on a 25g chocolate bar logged ~535 cal while tapping the ROW — which
// opens the serving modal and honours servings[0] — logged ~134. Two buttons on the same row, wildly
// different numbers, and the diary line said "1 serving" so nothing on screen revealed which you got.
// Wrong numbers flow straight into the day total, the rings, the weekly average and adaptive TDEE.
// ── WHAT A FOOD ACTUALLY IS ──────────────────────────────────────────────────────────────────
// USDA, Open Food Facts and Nutritionix all return fibre, sugar, sodium and saturated fat, the local
// table computes them per gram, and the AI estimate asks for them by name. Then _quickServing kept
// four macros and seven of the eight diary writes kept four macros — so the app fetched the data and
// threw it away at the moment of writing it down.
//
// Everything downstream starved on that: the nineteen-row vitamin panel, the extended macro strip,
// the food-groups read, and the fibre component of the nourishment score. They were not badly built;
// they were never fed. (And gating them on "is there data" — which is what I did first — hides the
// symptom and keeps the cause.)
//
// One list, used by the resolver and by every write, so a nutrient added here reaches the diary
// without eight separate edits.
const NUTRIENTS = ['cal','pro','carb','fat','fiber','sugar','sodium','sat_fat','cholesterol']
  .concat(nutMicroKeys());   // the nineteen the vitamin panel asks for, which USDA already returns

// Copy the full nutrient set off any source object, keeping only what is actually a number — an
// absent nutrient must stay ABSENT, never become 0, or "unknown" silently turns into "none".
// Rounded the way the serving sheet rounds (whole calories, macros to 0.1, the rest to 0.01), so the +
// and the sheet write the same row. `exact` copies the figures as they are.
function nutPick(src, mult, exact){
  const m = (mult == null) ? 1 : mult;
  const out = {};
  if(!src) return out;
  NUTRIENTS.forEach(function(k){
    const v = Number(src[k]) * m;
    const to = (k === 'cal') ? 1 : (k === 'pro' || k === 'carb' || k === 'fat') ? 10 : 100;
    if(isFinite(v)) out[k] = exact ? v : Math.round(v * to) / to;
  });
  return out;
}

function _quickServing(food){
  try{
    if(food && typeof getFoodOverride==='function' && getFoodOverride(food) && typeof applyFoodOverride==='function'){
      // shallow copy: the caller's object (a search result, a recents row) must not be rewritten
      food = applyFoodOverride(Object.assign({}, food, {servings: (food.servings||[]).map(x=>Object.assign({}, x))}));
    }
  }catch(_){ }
  const s = (food && Array.isArray(food.servings) && food.servings.length) ? food.servings[0] : null;
  if(s && s.cal != null){
    // was: cal/pro/carb/fat only, discarding the fibre, sugar, sodium and saturated fat the serving
    // already carried from whichever database answered. A scanned product keeps those on the food and
    // not on the serving, so what the serving does not say is worked out the way the sheet does it.
    const one = Object.assign({}, s);
    NUTRIENTS.forEach(k => {
      if(one[k] != null || k === 'cal' || k === 'pro' || k === 'carb' || k === 'fat') return;
      const v = _nutrientInServing(food, s, k); if(v > 0) one[k] = v;
    });
    return Object.assign({ label: s.name || (s.gramsEquiv ? s.gramsEquiv+'g' : '1 serving') }, nutPick(one));
  }
  // No serving info: say plainly that this is the per-100 figure rather than calling it "1 serving".
  return Object.assign({ label: food && food.per100 ? (food._ml ? '100ml' : '100g') : '1 serving' }, nutPick(food));
}
function quickLogSearchFood(food){
  const _qs = _quickServing(food);
  if(window.__recipeSearch && _recipeTake(food.name, _qs.label, nutPick(_qs))) return;
  const today = nutDayKey();
  const log = ls('totry_nutlog') || {};
  if(!log[today]) log[today] = [];
  const meal = currentMealSlot();
  log[today].push({
    id: Date.now() + Math.floor(Math.random()*100000),
    name: food.name, brand: food.brand || '',
    serving: _qs.label, qty: 1,
    ...nutPick(_qs),          // the whole nutrient set the database gave us, not just four macros
    meal: meal, source: food.source || '', ts: (typeof nutStampFor==='function'?nutStampFor():new Date().toISOString())
  });
  ls('totry_nutlog', log);
  if(typeof rememberRecentFood === 'function') rememberRecentFood(food);
  haptic('success');
  nutAdded(meal, food.name, _qs.cal + ' cal \u00b7 ' + _qs.label);
  renderNutritionLog();
}
function quickLogRecent(name){
  const recents = ls('totry_recent_foods') || [];
  const f = recents.find(x => x.name.toLowerCase().trim() === name.toLowerCase().trim());
  if(!f){ showToast('Not found', 'Search for it instead.'); return; }
  const _qs = _quickServing(f);
  if(window.__recipeSearch && _recipeTake(f.name, _qs.label, nutPick(_qs))){
    const all = document.getElementById('yours-body'); if(all) closeModal(all);
    return;
  }
  const today = nutDayKey();
  const log = ls('totry_nutlog') || {};
  if(!log[today]) log[today] = [];
  const meal = currentMealSlot();
  log[today].push({
    id: Date.now() + Math.floor(Math.random()*100000),
    name: f.name, brand: f.brand || '',
    serving: _qs.label, qty: 1,
    ...nutPick(_qs),          // the whole nutrient set the database gave us, not just four macros
    meal: meal, source: f.source || '', ts: (typeof nutStampFor==='function'?nutStampFor():new Date().toISOString())
  });
  ls('totry_nutlog', log);
  rememberRecentFood(f); // bump its recency/count
  haptic('success');
  nutAdded(meal, f.name, _qs.cal + ' cal \u00b7 ' + _qs.label);
  renderNutritionLog();
}
// ── YOURS ─────────────────────────────────────────────────────────────────────────────────────────
// One ranked list of what this person already eats: foods they log, meals they saved, their recipes.
// How often they have it at THIS meal counts most, so breakfast offers breakfasts.
function _yoursItems(slot){
  const now = Date.now();
  const rank = (o) => {
    const hits = o.mealHits || {}, here = hits[slot] || 0;
    const all = Object.keys(hits).reduce((a,k) => a + (hits[k] || 0), 0);
    const days = o.lastAt ? (now - o.lastAt) / 86400000 : 30;
    return Math.min(o.count || 1, 20) * 0.5 + Math.max(0, 14 - days) +
           (all ? here / all * 20 : 0) + Math.min(here, 20) * 3 + (o.fav ? 12 : 0);
  };
  const call = (fn, arg) => fn + '(' + JSON.stringify(arg) + ')';
  const forRecipe = typeof window !== 'undefined' && window.__recipeSearch;   // an ingredient is a food, not a dish
  const recipes = (!forRecipe && ls('totry_recipes')) || [];
  const eaten = {}, key = (n) => String(n || '').toLowerCase().trim();
  if(recipes.length){
    const mine = new Set(recipes.map(r => key(r.name)));
    const log = (typeof nutLogSafe === 'function') ? nutLogSafe() : (ls('totry_nutlog') || {});
    Object.keys(log).forEach(d => (log[d] || []).forEach(en => {
      const k = key(en && en.name); if(!mine.has(k)) return;
      const h = eaten[k] = eaten[k] || { count:0, lastAt:0, mealHits:{} };
      h.count++; h.lastAt = Math.max(h.lastAt, Date.parse(en.ts) || 0);
      if(en.meal) h.mealHits[en.meal] = (h.mealHits[en.meal] || 0) + 1;
    }));
  }
  const out = recipes.map((r, i) => {
    const n = Math.max(1, Number(r.servings) || 1);
    const sum = (k) => (r.ingredients || []).reduce((a, g) => a + (Number(g && g[k]) || 0), 0) / n;
    return { kind:'recipe', name:r.name, label:'Recipe, 1 serving', cal:Math.round(sum('cal')), pro:Math.round(sum('pro')),
             score:rank(eaten[key(r.name)] || {}), plus:'logRecipeAsMeal(' + i + ',1)', open:'logRecipeAsMeal(' + i + ')' };
  });
  ((!forRecipe && ls('totry_saved_meals')) || []).forEach(m => {
    const items = m.items || [];
    const guess = (m.meal === slot || new RegExp('\\b' + slot, 'i').test(m.name || '')) ? { [slot]:2 } : {};
    out.push({ kind:'meal', name:m.name, label:'Saved meal, ' + items.length + ' item' + (items.length === 1 ? '' : 's'),
      has:items.map(i => i.name).join(' '),
      cal:Math.round(items.reduce((a,i) => a + (i.cal || 0), 0)), pro:Math.round(items.reduce((a,i) => a + (i.pro || 0), 0)),
      score:rank({ count:m.count, lastAt:m.lastAt || m.id, mealHits:m.mealHits || guess }),
      plus:call('logSavedMeal', m.id), open:call('openSavedMeal', m.id) });
  });
  const taken = new Set(out.map(o => key(o.name)));
  (ls('totry_recent_foods') || []).forEach(f => {
    if(!f || !f.name || taken.has(key(f.name))) return;
    const q = _quickServing(f);   // the serving the + will log, so the number shown is the number logged
    out.push({ kind:'food', name:f.name, label:String(q.label || ''), cal:q.cal, pro:q.pro, fav:!!f.fav,
      score:rank(f), plus:call('quickLogRecent', f.name), open:call('logRecentFood', f.name) });
  });
  return out.sort((a,b) => b.score - a.score);
}
// `sheet`: the row sits in the See all sheet, so a tap has to close that before another sheet opens.
function _yoursRow(it, sheet){
  const g = (typeof nutGentle === 'function' && nutGentle());
  const figures = (g || !isFinite(it.cal)) ? '' : it.cal + ' cal' + (it.pro ? ' · P ' + it.pro : '');
  const star = (sheet && it.kind === 'food')
    ? '<button type="button" class="fr-fav" style="color:' + (it.fav ? 'var(--go)' : 'var(--tx3)') + '" onclick="event.stopPropagation();' +
        _jsCode('toggleFavFood(' + JSON.stringify(it.name) + ')') + '" aria-label="' + (it.fav ? 'Remove ' : 'Add ') + _escFew(it.name) +
        (it.fav ? ' from favourites' : ' to favourites') + '">' + (it.fav ? '★' : '☆') + '</button>'
    : '';
  return iosRow({ tag:'div', cls:'yr', title:it.name, sub:[figures, it.label].filter(Boolean).join(' · '), chevron:false,
    onclick:(sheet ? 'closeModal(this);' : '') + _jsCode(it.open),
    trailing: star + '<button type="button" class="fr-add" onclick="event.stopPropagation();' + _jsCode(it.plus) +
      '" aria-label="Log ' + _escFew(it.name) + '">' + svgIcon('plus',18) + '</button>' });
}
// The three likeliest for this meal, above the diary. `refresh` redraws an open See all sheet too.
let _yoursPainted = null;   // which meal the shelf was drawn for, and whether it was chosen
function _yoursKey(){ return currentMealSlot() + (window.__addMeal ? ' chosen' : ''); }
// Left open, the meal moves on by itself: a choice lapses, lunch becomes dinner. Redraw only then, and
// the plan's next meal whenever they come back to it.
function _nutCheckMeal(back){
  try{
    const pane = document.getElementById('tab-nourish');
    if(document.hidden || !_yoursPainted || !pane || getComputedStyle(pane).display === 'none') return;
    const moved = _yoursKey() !== _yoursPainted;
    if(moved){ nutAddingRender(); renderYours(true); }
    if(moved || back === true) renderFuelPlanCard();
  }catch(_){ }
}
function renderYours(refresh){
  const box = document.getElementById('nut-yours'), hd = document.getElementById('nut-yours-hd');
  if(!box) return;
  const slot = currentMealSlot(), all = _yoursItems(slot);
  _yoursPainted = _yoursKey();
  box.innerHTML = all.slice(0,3).map(it => _yoursRow(it)).join('') +
    (all.length > 3 ? iosRow({ title:'See all', tint:true, chevron:false, onclick:'openYours()' }) : '');
  if(hd){
    hd.textContent = window.__recipeSearch ? 'Yours' : 'Yours for ' + ({ breakfast:'breakfast', lunch:'lunch', dinner:'dinner' }[slot] || 'a snack');
    hd.style.display = all.length ? '' : 'none';
  }
  const sheet = refresh && document.getElementById('yours-body');
  if(sheet){ sheet.innerHTML = _yoursAll(); document.getElementById('yours-to').textContent = _yoursTo(); }
}
function _yoursTo(){ return 'Adding to ' + nutAddingTo().toLowerCase() + '. Tap + to add it, or the name to change how much.'; }
function _yoursAll(){
  const all = _yoursItems(currentMealSlot());
  const part = (kind, header) => {
    const rows = all.filter(x => x.kind === kind).sort((a,b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
    return rows.length ? iosList(rows.map(x => _yoursRow(x, true)), { header:header }) : '';
  };
  return part('meal', 'Saved meals') + part('recipe', 'Recipes') + part('food', 'Foods');
}
function openYours(){
  const m = document.createElement('div'); m.className = 'modal-bg open';
  m.innerHTML = '<div class="modal"><div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:4px">Yours</h3>' +
    '<p id="yours-to" style="font-size:var(--t-sm);color:var(--tx2);margin-bottom:18px;line-height:1.4">' + _yoursTo() + '</p>' +
    '<div id="yours-body">' + _yoursAll() + '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Done</button>' +
  '</div>';
  document.body.appendChild(m);
}
// Every word typed has to be in the name, or in what a saved meal holds.
function _yoursMatches(q){
  const plain = (t) => String(t || '').toLowerCase().replace(/['’]/g, '');
  const words = plain(q).split(/\s+/).filter(Boolean);
  if(!words.length) return [];
  const inIt = (t) => { const p = plain(t); return words.every(w => p.includes(w)); };
  return _yoursItems(currentMealSlot()).filter(it => inIt(it.name) || (it.has && inIt(it.has)))
    .sort((a,b) => (inIt(b.name) ? 1 : 0) - (inIt(a.name) ? 1 : 0)).slice(0,5);
}
// First in the results, always: what they have eaten before. Returns the names shown, so the lists
// underneath do not repeat them.
function _paintYoursMatches(res, q){
  const hits = _yoursMatches(q);
  if(hits.length){
    const el = document.createElement('div');
    el.innerHTML = iosList(hits.map(it => _yoursRow(it)), { header:'Yours' });
    res.appendChild(el.firstChild);
  }
  return new Set(hits.map(it => String(it.name || '').toLowerCase().trim()));
}
// ── NUTRITION STREAK (LoseIt/MFP retention rip) ──
function computeNutStreak(){
  const log = ls('totry_nutlog') || {};
  let streak = 0; const today = new Date();
  const has = d => { const k = dayKeyOf(d); return (log[k]||[]).length > 0; };
  const cur = new Date(today);
  if(!has(cur)) cur.setDate(cur.getDate() - 1); // today not logged yet — streak still alive from yesterday
  while(has(cur)){ streak++; cur.setDate(cur.getDate() - 1); }
  return { n: streak, todayLogged: has(today) };
}
function celebrateNutMilestone(n){
  const MS = [3,7,14,30,60,100,365];
  if(!MS.includes(n)) return;
  const done = ls('totry_nutms') || [];
  if(done.includes(n)) return;
  done.push(n); ls('totry_nutms', done);
  haptic('success');
  // The same two claims the day milestones made, on the food side: "a habit now" asserts a mechanism
  // for a count of days, and "most people never get here" ranks the person against others. What a
  // logging run actually is, is their own record — evidence they can learn from, not a score.
  showToast(n + '-day logging streak', n >= 30 ? 'That is a real record of how you eat now, and it is yours to learn from.' : 'Every day you log gives you more to go on.');
}

// ── WEEKLY FOOD GROUP INSIGHTS (MFP 2025 winter-release rip) ──
function classifyFoodGroup(name){
  const n = (name||'').toLowerCase();
  const hit = ws => ws.some(w => n.includes(w));
  if(hit(['chicken','beef','steak','egg','fish','tuna','salmon','pork','lamb','turkey','mince','tofu','whey','protein','prawn','shrimp','kebab'])) return 'Protein';
  if(hit(['broccoli','spinach','salad','carrot','vege','veggie','beans','peas','capsicum','tomato','cucumber','lettuce','cauliflower','pumpkin','zucchini','onion','mushroom'])) return 'Veg';
  if(hit(['apple','banana','berr','orange','mango','grape','melon','pear','peach','kiwi','pineapple','fruit'])) return 'Fruit';
  if(hit(['rice','bread','oat','pasta','wrap','cereal','noodle','potato','quinoa','toast','bagel','roti','naan','tortilla'])) return 'Grains';
  if(hit(['milk','yogurt','yoghurt','cheese','dairy'])) return 'Dairy';
  if(hit(['chocolate','cake','biscuit','chip','ice cream','icecream','lolly','candy','cookie','donut','soft drink','soda','coke','pastry','dessert'])) return 'Treats';
  return null;
}
// One malformed day used to take the WHOLE tab down. Sixty-eight places read totry_nutlog and ten of
// them guard with `|| []`, which covers a day that is MISSING and not one that is the wrong shape —
// so a single old-format or half-merged day threw inside renderFoodGroups, go('nourish') never
// finished, and Nourish rendered nothing at all. A person cannot repair that; they just see a dead
// tab. Repairing once at the read keeps every other caller honest without touching sixty-eight sites.
function nutLogSafe(){
  const log = ls('totry_nutlog') || {};
  let bad = 0;
  for(const k in log) if(!Array.isArray(log[k])){ delete log[k]; bad++; }
  if(bad) try{ ls('totry_nutlog', log); }catch(_){ }
  return log;
}

function renderFoodGroups(){
  const box = document.getElementById('nut-foodgroups'); if(!box) return;
  const log = nutLogSafe();
  const counts = { Protein:0, Veg:0, Fruit:0, Grains:0, Dairy:0, Treats:0 };
  let total = 0, unknown = 0;
  for(let i = 0; i < 7; i++){
    const d = new Date(); d.setDate(d.getDate() - i);
    (log[dayKeyOf(d)]||[]).forEach(e => {
      // Only classified foods were counted, and nothing tracked how many were NOT — so a week whose
    // pizza, curry and burrito the classifier does not know still produced "A genuinely balanced week.
    // Keep this shape." from whatever it happened to recognise. A verdict on a fifth of the evidence.
    const g = classifyFoodGroup(e.name); if(g){ counts[g]++; total++; } else { unknown++; }
    });
  }
  if(total < 5){ box.innerHTML = ''; return; } // not enough data to say anything honest
  let nudge = '';
  if(counts.Veg < 4) nudge = 'Vegetables are the quiet gap this week.';
  else if(counts.Fruit < 3) nudge = 'Fruit barely featured this week.';
  else if(counts.Protein < 7) nudge = 'Protein sources were thin this week.';
  else if(counts.Treats > counts.Veg) nudge = 'Treats outnumbered vegetables this week \u2014 worth noticing.';
  else nudge = 'A genuinely balanced week. Keep this shape.';
  // If it could not place a third of what was eaten, it has not seen the week and must not grade it.
  const _seen = total + unknown;
  if(_seen > 0 && unknown / _seen > 0.33)
    nudge = 'I could only place ' + Math.round((total/_seen)*100) + '% of what you logged, so this is a partial picture.';
  const order = ['Protein','Veg','Fruit','Grains','Dairy','Treats'];
  // The headline was "Food groups \u00b7 last 7 days" \u2014 a dot-strip title. The window it covers is a
  // caption, so it is the card's footnote, where the honesty note about the classifier already is.
  // The chips were 12px with a 20px radius and an OPACITY MULTIPLIER on the caption, which is how a
  // fourth grey gets into an app that has decided on three.
  box.innerHTML = '<div class="card"><div class="card-hd" style="margin-bottom:8px">Food groups</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">'+
    order.map(g => '<span style="font-family:var(--font-text);font-size:var(--t-cap);letter-spacing:-.006em;padding:5px 11px;border-radius:var(--rp);background:var(--fill2);color:'+(counts[g]>0?'var(--tx)':'var(--tx3)')+'">'+g+' '+counts[g]+'</span>').join('')+
    '</div><div style="font-size:var(--t-sm);letter-spacing:-0.004em;color:var(--tx2);line-height:1.4">'+nudge+'</div>'+
    '<div style="font-size:var(--t-cap);letter-spacing:-.006em;color:var(--tx2);line-height:1.38;margin-top:5px">Last 7 days \u2014 a rough read from food names.</div></div>';
}

// ── NOURISHMENT SCORE ──────────────────────────────────────────────────────────────────────────
// The word is "Nourish", not "Count calories". This answers what the macro ring can't: was today
// actually NOURISHING? Deterministic, from reliable always-present signals — protein (satiety +
// muscle), fibre (the whole-food marker), and sugar restraint — so it never hangs on spotty
// micronutrient data. Micros are an informational footnote, never a penalty (a whole-food meal
// logged by text often carries no micro data and shouldn't be punished for it). Shows only once
// enough of the day is logged to judge it fairly.
function nourishmentScore(totals, goals){
  if(!totals) return null;
  const cal = totals.cal||0;
  const goalCal = (goals && goals.cal) || 2100;
  if(cal < Math.max(500, goalCal*0.35)) return null;         // too little logged to be fair
  const goalPro = (goals && goals.pro) || 150;
  const pPro = Math.min(40, 40 * (totals.pro||0) / Math.max(1, goalPro));   // protein — the king
  const fibreTarget = Math.max(25, cal/1000 * 14);                          // ~14g / 1000 kcal
  const pFib = Math.min(35, 35 * (totals.fiber||0) / fibreTarget);
  const sugarShare = cal>0 ? ((totals.sugar||0)*4)/cal : 0;                 // lenient — total sugar includes fruit
  let pSug; if(sugarShare<=0.10) pSug=25; else if(sugarShare>=0.30) pSug=0; else pSug=25*(1-(sugarShare-0.10)/0.20);
  // A day of oats, banana, broccoli and chicken scored 65 and was told "fibre is where today is
  // light". It was not light — it was UNKNOWN. Most entries in this app carry calories and protein and
  // nothing else, so totals.fiber is 0 for a person who ate plenty of it, and 35 points of the 100
  // were being deducted for a number nobody ever recorded. Zero is not the same as unknown, and a
  // score that punishes you for the app's own blind spot is worse than no score.
  //
  // A component the day has no data for drops OUT of the total and the remaining weights are rescaled,
  // so the number means "of what I can actually see". If nothing is knowable, there is no score.
  const _known = [];
  if((totals.pro||0) > 0)   _known.push({p:pPro, w:40});
  if((totals.fiber||0) > 0) _known.push({p:pFib, w:35});
  if((totals.sugar||0) > 0 || (totals.carb||0) > 0) _known.push({p:pSug, w:25});
  if(!_known.length) return null;
  const _wSum = _known.reduce((a,x)=>a+x.w, 0);
  const _pSum = _known.reduce((a,x)=>a+x.p, 0);
  const score = Math.max(0, Math.min(100, Math.round(_pSum * (100/_wSum))));
  const dims = [
    {pct:pPro/40, tip:'A protein source at the next meal would lift this most.'},
    {pct:(totals.fiber||0) > 0 ? pFib/35 : 1, tip:'More veg, fruit, beans or whole grains — fibre is where today is light.'},
    {pct:((totals.sugar||0) > 0 || (totals.carb||0) > 0) ? pSug/25 : 1, tip:'Sugar’s running high as a share of today — worth easing back.'}
  ].sort((a,b)=>a.pct-b.pct);
  // A strong day earns an affirmation, not a "you're light on X" nudge.
  // This line names fibre explicitly, so it cannot be said on a day whose entries carry no fibre at
  // all — that is the same overclaim as scoring the unknown zero, just pointed the other way. Name
  // only what was actually read.
  const _fibKnown = (totals.fiber||0) > 0;
  const tip = dims[0].pct > 0.85
    ? (_fibKnown ? 'Protein, fibre and whole foods all here — this is what nourished looks like.'
                 : 'Protein is well covered today — that is the part that carries the most.')
    : dims[0].tip;
  const MICROS = nutMicroKeys();
  const microsHit=MICROS.filter(k=>(totals[k]||0)>0).length;
  let tier, col;
  if(score>=85){ tier='Deeply nourishing'; col='var(--gr)'; }
  else if(score>=70){ tier='Nourishing'; col='var(--gr)'; }
  else if(score>=50){ tier='Getting there'; col='var(--go)'; }
  else { tier='Light on nourishment'; col='var(--go)'; }
  // What the score was actually able to see. Rescaling for unknowns fixed the number and left the
  // copy claiming "Protein, fibre and whole foods all here" on a day where fibre was never recorded —
  // the same lie in the other direction. The card says which parts it read, so a 100 based on protein
  // alone cannot be mistaken for a 100 based on everything.
  const basis = _known.length === 3 ? null
    : ('Scored on ' + _known.map(function(x){ return x.w===40?'protein':x.w===35?'fibre':'sugar'; }).join(' and ') +
       ' \u2014 the rest was not in what you logged.');
  return { score, tier, col, tip, basis, microsHit, microsTotal:MICROS.length };
}
// The diary that COACHES, not just counts — a single actionable, time-of-day-aware, grace-first line.
// Protein-first (it's what this audience is chasing); over-cal is met with grace; under-cal warns
// against undereating (anti-ED); a hit target is affirmed. No mainstream tracker turns the log into
// counsel like this. Returns {tone,text} or '' (nothing logged yet / nothing worth saying).
function _nutrientNudge(totals, goals, entries){
  try{
    if(!goals || !goals.cal || !totals || !(totals.cal>0)) return '';
    const h=new Date().getHours();
    const calLeft=Math.round((goals.cal||0)-(totals.cal||0));
    const proLeft=Math.round((goals.pro||0)-(totals.pro||0));
    const proPct=goals.pro?(totals.pro/goals.pro):1;
    // NAME MEALS THAT ARE STILL AHEAD, not meals the clock says are ahead. This read the hour alone,
    // so someone who had already logged lunch and dinner at 2pm was told they had "lunch and dinner"
    // to get their protein in — coaching them to eat food they had eaten. Intersect the clock window
    // with the slots that are actually empty; when nothing is left, say so instead of inventing one.
    const _has = s2 => (entries||[]).some(e => ((e && e.meal) || 'snack') === s2);
    const _ahead = ['lunch','dinner'].filter(m2 => !_has(m2) &&
      (m2 === 'lunch' ? h < 15 : h < 22));
    const dayLeft = (entries && entries.length)
      ? (_ahead.length === 2 ? 'lunch and dinner'
         : _ahead.length === 1 ? _ahead[0]
         : (h < 22 && !_has('snack')) ? 'a snack' : 'what is left of today')
      : (h<11?'most of the day':h<15?'lunch and dinner':h<19?'dinner':h<22?'a snack':'the day almost done');
    // Over on calories — grace, never shame.
    if(totals.cal > goals.cal*1.1){ return {tone:'over', text:'About '+Math.abs(calLeft)+' cal over today — no drama, tomorrow resets. Still hungry? Lean protein and veg.'}; }
    // Protein short with eating time left — the highest-value nudge, with a concrete fix.
    if(proLeft>=25 && h<22){
      const fix = proLeft>=45?'a chicken breast or a shake':proLeft>=30?'Greek yogurt or a shake':'a couple of eggs';
      return {tone:'protein', text:proLeft+'g short on protein with '+dayLeft+' to go — '+fix+' gets you there.'};
    }
    // Comfortably under with the day nearly done — warn against undereating.
    if(calLeft>350 && h>=19){ return {tone:'under', text:calLeft+' cal still to go — room for a proper dinner. Don’t undereat; fuel the work.'}; }
    // Protein handled — affirm it (the day is working).
    if(proPct>=0.95 && h>=15){ return {tone:'good', text:'Protein’s handled ('+Math.round(totals.pro)+'g). That’s the day working.'}; }
    return '';
  }catch(_){ return ''; }
}
function renderNourishmentScore(totals, goals){
  const box=document.getElementById('nourishment-score'); if(!box) return;
  const r=(typeof nourishmentScore==='function')?nourishmentScore(totals, goals):null;
  if(!r){ box.innerHTML=''; return; }
  const C=2*Math.PI*22;
  box.innerHTML=
    // Four type sizes and an OPACITY MULTIPLIER on the third grey, which is how a fourth grey gets
    // into an app: 11px caps eyebrow, 17px tier, 13px tip, 12px basis at .75 alpha. The eyebrow was
    // also "NOURISHMENT · TODAY" — a dot-strip in caps. .eyebrow, headline, subhead, footnote.
    '<div class="card">'+
      '<div style="display:flex;align-items:center;gap:14px">'+
        '<div style="position:relative;width:54px;height:54px;flex:none">'+
          '<svg viewBox="0 0 54 54" style="width:54px;height:54px;transform:rotate(-90deg)">'+
            '<circle cx="27" cy="27" r="22" fill="none" stroke="var(--bg4)" stroke-width="5"/>'+
            '<circle cx="27" cy="27" r="22" fill="none" stroke="'+r.col+'" stroke-width="5" stroke-linecap="round" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-r.score/100)).toFixed(1)+'"/>'+
          '</svg>'+
          '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-rounded);font-weight:600;font-size:var(--t-base);color:var(--tx);font-variant-numeric:tabular-nums">'+r.score+'</div>'+
        '</div>'+
        '<div style="flex:1;min-width:0">'+
          '<div class="eyebrow" style="margin-bottom:1px">Nourishment</div>'+
          '<div class="card-hd" style="color:'+r.col+';margin-bottom:2px">'+r.tier+'</div>'+
          '<div style="font-size:var(--t-sm);letter-spacing:-0.004em;color:var(--tx2);line-height:1.34">'+r.tip+'</div>'+
      (r.basis ? '<div style="font-size:var(--t-cap);letter-spacing:-.006em;color:var(--tx2);line-height:1.38;margin-top:5px">'+
        _escFew(r.basis)+'</div>' : '')+
        '</div>'+
      '</div>'+
      (r.microsHit>0?'<div style="font-family:var(--font-text);font-size:var(--t-cap);letter-spacing:-.006em;color:var(--tx2);margin-top:10px;padding-top:10px;border-top:.5px solid var(--bd)">'+r.microsHit+' of '+r.microsTotal+' vitamins &amp; minerals covered today</div>':'')+
    '</div>';
}
// ── GENTLE MODE — numbers off, nourishment still counted ─────────────────────────────────────────
// The evidence here is blunt: calorie-tracking UIs elicit perfectionist, all-or-nothing thinking —
// a known eating-disorder risk factor — and a large share of people in ED treatment say a tracking
// app contributed to theirs. So ToTry ships the antidote no mainstream tracker will: keep the
// LOGGING (the whole-life counsel still works — energy, training, recovery) but let a person turn
// the NUMBERS OFF. Food as fuel for a life, not a maths test to win. Never a red "over budget".
// ONE gentle-aware nutrition block for EVERY prompt builder.
//
// "Numbers off" is a promise that this person does not see calorie or macro figures — usually because
// counting them is the thing that hurt them. lifeStateBrief() honoured it. buildCtx() (the live Coach
// prompt) did not: it handed the model the raw figures under a "TODAY (live data, right now)" header
// and then instructed it to "Reference their actual numbers when it matters." buildPTCtx() did not
// either, and it embeds the brief — so that single prompt carried the raw calories AND an instruction
// never to state a calorie count, in the same breath.
//
// So the diary hid the number and the coach said it out loud. Three builders, one rule, one place.
function nutPromptBlock(eaten, protein, goalCal, goalPro, meals){
  const _n = (v) => (v == null || (typeof v === 'number' && !isFinite(v))) ? 0 : v;
  eaten=_n(eaten); protein=_n(protein); meals=_n(meals);
  if(typeof nutGentle==='function' && nutGentle()){
    const _gw=(typeof _gentleWord==='function')?_gentleWord(eaten, goalCal):null;
    const _where=_gw ? (_gw.w+' ('+_gw.s+')') : 'logged';
    return '- Nutrition: this person has NUMBERS TURNED OFF \u2014 they log food without ever seeing calories '+
      'or macros. Today reads as: '+_where+' across '+meals+' meal'+(meals===1?'':'s')+'. '+
      'CRITICAL: never state a calorie count, a macro gram figure, a deficit, a surplus or a target number, '+
      'even if asked directly. Speak in food, portions, energy and how they feel. If they ask for a number, '+
      'tell them kindly that you are holding the maths for them.';
  }
  const calPct = goalCal ? Math.round((eaten/goalCal)*100) : 0;
  const proPct = goalPro ? Math.round((protein/goalPro)*100) : 0;
  return '- Nutrition so far: '+eaten+' cal ('+calPct+'% of '+goalCal+'), '+protein+'g protein ('+proPct+'% of '+goalPro+'g) across '+meals+' meal'+(meals===1?'':'s');
}
function nutGentle(){ try{ return !!ls('totry_nut_gentle'); }catch(_){ return false; } }
function toggleNutGentle(){
  const on = !nutGentle();
  try{ ls('totry_nut_gentle', on); }catch(_){}
  try{ if(typeof haptic==='function') haptic('tap'); }catch(_){}
  try{ showToast(on?'Numbers off':'Numbers back on',
    on?'Keep logging — I’ll hold the maths. You’ll still get counsel, just no numbers to fight with.'
      :'Full detail is back. You can turn it off again any time.'); }catch(_){}
  try{ renderNutritionLog(); }catch(_){}
}
function _gentleWord(eaten, goal){
  // The second field is printed into .ch-lbl, which is the 13px caps header role — so this read
  // "NOTHING LOGGED YET" inside the ring: a sentence set in capitals, which is the shape
  // docs/DESIGN.md names. Every other value here is already one or two words; this one is now too.
  if(!(eaten>0)) return { w:'—', s:'nothing yet' };
  if(!(goal>0))  return { w:'Fed', s:'today' };
  const p = eaten/goal;
  if(p<0.35) return { w:'Started', s:'early yet' };
  if(p<0.70) return { w:'On your way', s:'today' };
  if(p<1.10) return { w:'Nourished', s:'today' };
  return { w:'Fed well', s:'today' };
}
function _gentleCounsel(eaten, goal){
  const _past = (typeof nutIsToday==='function') && !nutIsToday();
  if(_past) return (eaten>0) ? 'Logged for that day. Filling a gap honestly is worth more than a tidy record.' : 'Nothing logged that day. A gap isn’t a failure — put in what you remember.';
  if(!(eaten>0)) return 'Nothing logged yet. When you eat, put it here — no numbers, no verdict.';
  if(!(goal>0))  return 'Logged. That’s all this needs to be.';
  const p = eaten/goal;
  const hr = new Date().getHours();
  // BOTH LINES BELOW TELL A FASTING PERSON TO EAT. Uposatha is no solid food after midday and
  // Navratri is nine light days, so at 17:00 and 20:00 this app was arguing with an observance the
  // person had told it they were keeping — while the AI, three modules away, had been explicitly
  // instructed not to. Same half-applied shape as the units: the voice knew and the screen did not.
  let _fsn = null; try{ _fsn = (typeof fastSeasonNow==='function') ? fastSeasonNow() : null; }catch(_){ }
  if(_fsn && p<0.7 && hr>=17) return 'A fasting day reads light, and that is the point — I am not going to nudge you to eat. What matters is that it lands when the fast opens: protein and water first.';
  if(p<0.5 && hr>=17) return 'That’s a light day so far. Not a rule to obey — just worth asking whether your body’s actually been fed.';
  if(p<0.7 && hr>=20) return 'Lighter day. If you’re hungry, eat — under-fuelling costs you tomorrow more than it saves you today.';
  if(p>=1.10) return 'You’ve eaten well today. That’s a body being fed, not a budget being broken. Nothing to make up for.';
  return 'You’re fed and on track. Nothing to fix — carry on with your day.';
}
// A quiet, caring check for a pattern that looks clinical rather than casual — sustained severe
// under-eating. It NEVER diagnoses and never shames: it offers the numbers-off mode and a real human.
function _nourishConcern(){
  try{
    // When sex is unset, use the LOWER floor. Guessing the higher one would flag a smaller person
    // eating perfectly well — and a false "you're not eating enough" is exactly the intrusive,
    // body-policing message this whole mode exists to avoid.
    const sx = (typeof userSex==='function') ? userSex() : null;
    const floor = (sx === 'male') ? 1500 : 1200;
    const log = ls('totry_nutlog') || {};
    let low=0, counted=0, fasted=0, season=null;
    for(let i=1;i<=7;i++){
      const ts = Date.now()-i*86400000;
      const k = dayKeyOf(ts);
      const items = log[k];
      // A day only counts if they actually TRACKED it. One lonely entry is almost always someone who
      // started logging and stopped — reading that as under-eating would be the app inventing a
      // problem out of an incomplete diary.
      if(!items || items.length < 2) continue;
      counted++;
      const cal = items.reduce(function(a,x){ return a + (parseFloat(x.cal)||0); }, 0);
      if(cal>0 && cal<floor){
        low++;
        // ASK OF THE DAY THE FOOD WAS LOGGED, NOT OF TODAY. Navratri is nine days of fruit, milk and
        // nuts; Uposatha is no solid food after midday; Ramadan logged honestly is suhoor and iftar.
        // Each of those produces exactly the pattern this function looks for, so a person keeping
        // their own tradition's fast — logging honestly, which is the behaviour we want — was being
        // told that counting may have become something they cannot put down. Asking "is a season
        // live NOW" would not fix it either: the seven-day window outlives the season, so Ramadan's
        // own low days would trip the clinical card the morning after Eid.
        const fs = (typeof fastSeasonNow==='function') ? fastSeasonNow(ts) : null;
        if(fs){ fasted++; if(!season) season = fs; }
      }
    }
    if(!(counted>=3 && low>=3)) return null;
    // THE CHECK IS NEVER SILENCED, ONLY REFRAMED. A fast is a documented cover for a restricting
    // eating disorder, so suppressing the card during one would weaken the exact path rule 6 says
    // may never be weakened. What a fast does change is what the evidence MEANS: when most of the
    // low days were days the person's own tradition asked them to fast, the clinical reading is
    // confounded, and saying it anyway is the app arguing with a sacred discipline. So the card
    // still appears and still carries the bridge to real help — it just speaks in the tradition's
    // own voice about who that tradition has never bound.
    // `live` is the tense. The low days can sit INSIDE a season that has since ended — which is the
    // exact case the past-day lookup above exists for — and "you're keeping Ramadan" is wrong the
    // morning after Eid.
    let live = false; try{ live = !!((typeof fastSeasonNow==='function') && fastSeasonNow()); }catch(_){ }
    return { low:low, floor:floor, fasting:(season && fasted*2 >= low) ? season : null, fastedLow:fasted, live:live };
  }catch(_){ return null; }
}
function _renderNourishCare(){
  const el = document.getElementById('nut-care'); if(!el) return;
  const c = _nourishConcern();
  const weekKey = 'w'+Math.floor(Date.now()/(7*86400000));
  let shown=null; try{ shown = ls('totry_nourish_care_shown'); }catch(_){}
  if(!c || shown===weekKey){ el.style.display='none'; el.innerHTML=''; return; }
  el.style.display='block';
  // The season's NAME is typed by the person — pickSeason() stores whatever they call their own
  // fast — so it is escaped on the way back out. mercy and ask are the app's own constants.
  const _fs = c.fasting;
  const eyebrow = _fs ? 'About the fast' : 'Just checking in';
  const body = _fs
    ? ('A few days this week came in low. '+(c.live ? 'You’re keeping ' : 'You were keeping ')+_escFew(_fs.name||'a fast')+', so that is most of the explanation — and I am not going to read it as anything else. '+
       'Worth saying once, though, because a fast can quietly cost more than it is meant to. '+_fs.mercy+
       (_fs.ask ? (' If it is taking more out of you than it is giving, '+_fs.ask+' is the person to ask — that is what they are for.') : ''))
    : 'A few days this week came in low on what you logged. That might just be an unfinished diary — I can’t see what I don’t get told. But if counting has started to feel like something you can’t put down, that’s worth being honest about. You can keep logging with the numbers hidden, and talking to a real person about it is strength, not weakness.';
  el.innerHTML =
    '<div style="background:var(--bg3);border-radius:var(--rm);padding:13px 15px;text-align:left">'+
      '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go);letter-spacing:0.01em;text-transform:uppercase;margin-bottom:6px">'+eyebrow+'</div>'+
      '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.65;margin-bottom:10px">'+body+'</div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
        '<button class="btn" style="width:auto;padding:7px 12px;font-size:var(--t-sm);background:var(--go-bg);color:var(--go)" onclick="if(!nutGentle())toggleNutGentle();_dismissNourishCare()">Turn the numbers off</button>'+
        // Route to the FOOD-specific support that already exists (Butterfly Foundation, GP, Lifeline)
        // — the generic bridge names a priest and a mentor and never mentions eating at all.
        '<button class="btn" style="width:auto;padding:7px 12px;font-size:var(--t-sm)" onclick="_dismissNourishCare();if(typeof showEDSupport===\'function\')showEDSupport();else if(typeof bridgeToRealHelp===\'function\')bridgeToRealHelp(\'heavy\')">Talk to someone</button>'+
        '<button class="btn quiet" style="width:auto;padding:7px 10px" onclick="_dismissNourishCare()">I’m okay</button>'+
      '</div>'+
    '</div>';
}
function _dismissNourishCare(){
  try{ ls('totry_nourish_care_shown', 'w'+Math.floor(Date.now()/(7*86400000))); }catch(_){}
  const el=document.getElementById('nut-care'); if(el){ el.style.display='none'; el.innerHTML=''; }
}
// Applied at the END of the numeric render, so it wins over whatever the counters just painted.
function applyNutGentle(eaten, goalCal){
  const on = nutGentle();
  const g = function(id){ return document.getElementById(id); };
  const tb = g('nut-gentle-toggle');
  // Sentence case, and the two greys the app has. It was lowercase text set in CSS caps at 11px in
  // the TERTIARY grey — the size and weight of a disabled placeholder, for the control that turns
  // the calorie numbers off for someone in recovery from disordered eating.
  // The WORD already says which state it is in, so the colour does not have to: it is a control, and
  // a control is the tint. Off-state used to be the tertiary grey — placeholder colour, at 11px, in
  // caps, for the switch that turns the calorie numbers off for someone in recovery.
  // A TINT WORD IN A CARD'S CORNER IS A BUTTON, AND A BUTTON'S TITLE NAMES ITS ACTION. This said
  // "Numbers on" — the state it was already in — while every macro figure under it was visible, so
  // nothing told a person what the tap would do. It says the verb now, and the title says the rest.
  // (.cal-gentle already paints it the tint; the inline colour was the call site re-painting a class.)
  if(tb){
    tb.textContent = on ? 'Show numbers' : 'Hide numbers';
    tb.title = on ? 'Show the calorie and macro figures again'
                  : 'Turn the numbers off — log food without seeing calories';
  }
  // Every numeric surface in Nourish, not just the hero — a "numbers off" promise that leaks a red
  // over-budget figure two cards down is worse than no promise at all.
  // 'micro-panel-toggle' and 'micro-panel' are SIBLINGS of nut-extended in the markup
  // (shell-head.html), not children, so hiding nut-extended never reached them: "numbers off" left
  // the vitamin panel's nineteen rows and its four red over-budget bars — sugar, sodium, saturated
  // fat, cholesterol — one tap away, for the person _renderNourishCare routes to the Butterfly
  // Foundation two cards above. It has been dormant only because _microKnown is false until a
  // logged row actually carries a micronutrient, which almost never happens today; resolving recipe
  // ingredients against USDA would make it true for everyone and light the leak up at once. Neither
  // id goes in RESTORE: _microKnown owns them, exactly as nut-extended's owner keeps it.
  const HIDE = ['nut-equation','eq-burn','nut-extended','nut-meal-split','nut-macro-glance','nut-nudge',
                'nut-net-card','nut-weekly-digest','nut-trend-card','adaptive-tdee-card',
                'micro-panel-toggle','micro-panel'];
  // 'nut-extended' was in here, so turning gentle mode OFF forced the four extended macros back to
  // display:grid — including for a day whose entries carry no fibre, sugar, sodium or saturated fat,
  // which is exactly the case renderNutritionLog had just decided to hide. Two renderers disagreeing,
  // the later one winning, and four zeros telling a person who ate all day that he ate no fibre.
  // The equation is genuinely always-on; the extended row is conditional, so its owner keeps it.
  const RESTORE = { 'nut-equation':'flex' };
  const line = g('nut-gentle-line');
  if(on){
    HIDE.forEach(function(id){ const el=g(id); if(el) el.style.display='none'; });
    const num=g('nut-cal'), lbl=g('nut-cal-hero-lbl');
    const w=_gentleWord(eaten, goalCal);
    // ONE size, not a ladder keyed off the word's length. The ladder gave "Nourished" 12px — the
    // same size as the 13px caps caption directly beneath it, so in numbers-off mode the subject of
    // the whole screen and its own label were indistinguishable, inside a 128px ring. 22px over a
    // 13px caption is a hierarchy; 98px of width and normal wrapping fits every word the function
    // can return, including "On your way", without asking the size to guess.
    if(num){ num.textContent=w.w; num.style.color='var(--go)'; num.style.fontSize='18px'; num.style.lineHeight='1.15'; num.style.maxWidth='96px'; num.style.textAlign='center'; num.style.whiteSpace='normal'; }
    if(lbl) lbl.textContent=w.s;
    ['nut-pro-goal-lbl','nut-carb-goal-lbl','nut-fat-goal-lbl'].forEach(function(id){ const el=g(id); if(el) el.textContent=''; });
    if(line){ line.style.display='block'; line.innerHTML='<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.55;padding:9px 12px;background:var(--bg3);border-radius:var(--rm)">'+_escFew(_gentleCounsel(eaten, goalCal))+'</div>'; }
  } else {
    Object.keys(RESTORE).forEach(function(id){ const el=g(id); if(el && el.style.display==='none') el.style.display=RESTORE[id]; });
    // CLEAR the inline size rather than writing one. This wrote font-size:var(--t-title1) — 28px —
    // on every render, which is how the one number this whole screen exists for came to be painted
    // at 28px while .cal-hero .ch-num declared 52 and .cal-ring-mid .ch-num declared 38: three
    // declarations, and the winner was an inline restore in a function about gentle mode. The class
    // owns the size (38px SF Rounded); gentle mode only has to put back what it took.
    const num=g('nut-cal'); if(num){ num.style.fontSize=''; num.style.maxWidth=''; num.style.lineHeight=''; num.style.whiteSpace=''; num.style.textAlign=''; }
    if(line){ line.style.display='none'; line.innerHTML=''; }
  }
  try{ _renderNourishCare(); }catch(_){}
}

// ── NOURISH DAY NAVIGATION ──────────────────────────────────────────────────────────────────
// The offset lives in memory ONLY — never a storage key. Two reasons: nobody should reopen the app
// and find themselves silently stranded three days in the past, and 0 always means "today, right
// now", so midnight rollover needs no code at all.
let _nutDayOff = 0;              // 0 = today. Negative = days back. NEVER positive.
// ...but the SCREEN does. The note above is right that the key needs no rollover code — nutDayKey()
// recomputes from Date every call. What it misses is that nothing recomputes it while the app sits
// open: leave Nourish on screen across midnight and the diary keeps showing yesterday's food, and
// keeps taking today's under yesterday's key. This records the calendar day the log was actually
// painted for and repaints when the real day moves on. Guarded so it costs nothing when the tab is
// not on screen — the app just deleted a 1Hz timer that painted elements which did not exist.
let _nutPaintedDay = null;
function _nutCheckRollover(){
  try{
    if(_nutDayOff !== 0 || !_nutPaintedDay) return;
    if(document.hidden) return;
    const pane = document.getElementById('tab-nourish');
    if(!pane || getComputedStyle(pane).display === 'none') return;
    if(dayKeyOf() === _nutPaintedDay) return;
    if(typeof renderNutritionLog === 'function') renderNutritionLog();
  }catch(_){ }
}
try{
  document.addEventListener('visibilitychange', function(){ if(!document.hidden){ _nutCheckRollover(); _nutCheckMeal(true); } });
  setInterval(function(){ _nutCheckRollover(); _nutCheckMeal(); }, 60000);
}catch(_){ }
const NUT_DAY_MIN = -120;
function nutViewDate(){ const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+_nutDayOff); return d; }
// THE DIARY'S DAY KEY. Through dayKeyOf(), never a formatter: toLocaleDateString('en-AU') is padded
// by Chromium and unpadded by WebKit, and this string is the KEY of the totry_nutlog map that syncs
// to the cloud. See the long note above dayKeyOf() in 00-boot.js.
//
// AND THE SECOND KEY PRODUCER IS GONE. Twenty-two call sites wrote
// `(typeof nutDayKey==='function') ? nutDayKey() : new Date().toLocaleDateString('en-AU')`.
// nutDayKey is a hoisted function declaration in the same single <script>, so that guard has never
// been able to be false — the fallback was unreachable code that nonetheless had to be kept correct
// in two places, and was not. The ternary is deleted rather than fixed on both sides, so there is one
// producer and it cannot drift from itself.
function nutDayKey(){ return dayKeyOf(nutViewDate()); }
function nutIsToday(){ return _nutDayOff === 0; }
// Key of N days BEFORE the day being viewed — so "yesterday" means the day before the one you're on.
function nutRelKey(daysAgo){ const d=nutViewDate(); d.setDate(d.getDate()-(daysAgo||0)); return dayKeyOf(d); }
// A timestamp INSIDE the day being written to. Every ts-based reader (weekly digest, adaptive TDEE,
// the coach brief) buckets by ts — a backfilled entry stamped "now" would land on the wrong day.
function nutStampFor(){ if(nutIsToday()) return new Date().toISOString(); const d=nutViewDate(); d.setHours(12,0,0,0); return d.toISOString(); }
// The word the copy uses, so nothing ever says "today" about a day that isn't.
function nutDayWord(){ return nutIsToday() ? 'today' : 'that day'; }
function nutDayLabel(){
  if(_nutDayOff===0) return 'Today';
  if(_nutDayOff===-1) return 'Yesterday';
  return nutViewDate().toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'});
}
function nutShiftDay(delta){
  const next = Math.max(NUT_DAY_MIN, Math.min(0, _nutDayOff + delta));
  if(next === _nutDayOff){
    if(delta > 0) showToast('That day hasn’t happened yet','You can log today and any day behind it — never ahead.');
    return;
  }
  _nutDayOff = next;
  window.__addMeal = null;
  if(typeof haptic==='function') haptic('tap');
  renderNutritionLog();
}
function nutGoToday(){
  if(nutIsToday()) return;
  _nutDayOff = 0;
  window.__addMeal = null;
  if(typeof haptic==='function') haptic('light');
  renderNutritionLog();
  showToast('Back to today','Diary’s caught up. Log the rest as it happens.');
}
function nutPickDay(){
  const d0 = nutViewDate();
  const iso = d0.getFullYear()+'-'+String(d0.getMonth()+1).padStart(2,'0')+'-'+String(d0.getDate()).padStart(2,'0');
  openFormModal('Jump to a day','Any day up to today. Whatever you log lands on the day you pick.',
    [{id:'d', label:'Date', type:'date', value:iso}], 'Go to that day',
    function(v){
      if(!v.d) return 'Pick a date first.';
      const p = String(v.d).split('-').map(Number);
      if(p.length<3 || !p[0]) return 'That date didn’t read right.';
      const picked = new Date(p[0], p[1]-1, p[2], 12,0,0,0);
      const t = new Date(); t.setHours(12,0,0,0);
      const off = Math.round((picked - t)/86400000);
      if(off > 0) return 'That day hasn’t happened yet.';
      if(off < NUT_DAY_MIN) return 'The diary keeps about '+Math.abs(NUT_DAY_MIN)+' days.';
      _nutDayOff = off;
      window.__addMeal = null;
      if(typeof haptic==='function') haptic('tap');
      renderNutritionLog();
      return true;
    });
}
function renderNutDayNav(){
  const lbl=document.getElementById('nut-day-nav-lbl');
  const prev=document.getElementById('nut-day-prev');
  const next=document.getElementById('nut-day-next');
  // #nut-day-title is gone. It sat inside the hero card at 17px and printed the same word the
  // navigator prints eight pixels above it, so the screen said "Today" twice in two type sizes.
  // The id-sweep in npm test catches exactly this: an element updated that can never exist.
  const ban=document.getElementById('nut-day-banner');
  const name=nutDayLabel();
  if(lbl) lbl.textContent=name;
  if(prev){ const cap=_nutDayOff<=NUT_DAY_MIN; prev.disabled=cap; prev.style.opacity=cap?'0.28':'1'; }
  if(next){ const t=nutIsToday(); next.disabled=t; next.style.opacity=t?'0.28':'1'; }
  if(!ban) return;
  if(nutIsToday()){ ban.style.display='none'; ban.innerHTML=''; return; }
  const n=((ls('totry_nutlog')||{})[nutDayKey()]||[]).length;
  const ago=Math.abs(_nutDayOff);
  ban.style.display='block';
  ban.innerHTML='<div style="display:flex;align-items:center;gap:10px;background:var(--go-bg);border-radius:var(--rm);padding:10px 12px;margin-bottom:12px">'+
    '<div style="font-size:var(--t-base);flex-shrink:0">'+svgIcon("calendar")+'</div>'+
    '<div style="flex:1;min-width:0;font-size:var(--t-sm);color:var(--tx2);line-height:1.55">You’re on <span style="color:var(--go)">'+_escFew(name)+'</span> · '+ago+' day'+(ago===1?'':'s')+' back. Anything you log lands on that day.'+
      (n?'':' Nothing logged then — a gap isn’t a failure, it’s just a gap. Fill it in if you remember.')+'</div>'+
    '<button onclick="nutGoToday()" style="flex-shrink:0;background:var(--go);border:none;color:var(--on-tint);border-radius:var(--rs);padding:7px 11px;font-size:var(--t-sm);font-weight:600;cursor:pointer">Today</button>'+
  '</div>';
}

function renderNutritionLog(){
  // CLEARED ON EVERY PAINT, SET ONLY BY THE BRANCH THAT DRAWS THE CARD. The first version set this
  // true and never cleared it, so the moment somebody logged their first food the card stopped
  // rendering while the flag stayed latched — and the setup nudge it suppresses would have been
  // gone for good, on every later day, for a person who never dismissed it. That is the
  // latching-tracker shape this repo already records: a flag that only ever turns on is a flag that
  // is wrong from the second paint onward.
  _nutFirstRunCard = false;
  // The real calendar day this paint belongs to — NOT nutDayKey(), which is the day being VIEWED.
  try{ _nutPaintedDay = dayKeyOf(); }catch(_){ }
  if(typeof renderAdaptiveNutrition==='function') renderAdaptiveNutrition();
  // Before any of the empty-plate early returns below — the brand-new user with nothing logged is
  // exactly who needs the "set a real target" nudge, so it must run up here, not after.
  if(typeof renderNutSetupNudge==='function') renderNutSetupNudge();
  try{ renderNutDayNav(); }catch(_){}
  const today=nutDayKey();
  const dateEl=document.getElementById('nut-date');
  if(dateEl){
    const st = computeNutStreak();
    // nutDayKey() is a STORAGE key \u2014 an en-AU "18/09/2026" \u2014 and it was printed straight onto the
    // screen, one line under a navigator already saying "Today". No iOS screen shows a date in that
    // form. Same day, written the way a phone writes it; the key stays the key.
    const dayShown = (function(){
      try{ return nutViewDate().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}); }
      catch(_){ return today; }
    })();
    dateEl.textContent = dayShown;
    // AND GENTLE MODE DOES NOT GET A STREAK. The streak and the flame are kept on purpose — the
    // owner's call, 26 Oct 2026 — but `nutGentle()` is the mode somebody turns ON because counting
    // was the thing that hurt them, and it already hides the numbers everywhere else on this screen.
    // Showing them a flame and "keep it" is the one place the streak becomes the pressure they
    // asked to be free of, and `celebrateNutMilestone` fires a haptic on top of it. Keeping the
    // streak globally and suppressing it here is not a contradiction: it is the same mechanic
    // honouring a setting the person chose.
    if(st.n >= 2 && !(typeof nutGentle === 'function' && nutGentle())){
    // THIS CHIP LIVES INSIDE .cal-date, WHICH IS nowrap + overflow:hidden + text-overflow:ellipsis.
    // "N-day streak · log today to keep it" did not fit and never had: measured, a person on a
    // 2-day streak read "2-day streak · l" — a dangling ellipsis exactly where the nudge to keep
    // the streak alive should be. Raising this run from --t-mini to the 13px floor the day before
    // hid ~15px more of it, so the fix is the TEXT, not the size: the nudge is the half worth
    // keeping and the long form was never the half being read.
      dateEl.innerHTML = dayShown + ' <span style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--go);margin-left:6px">'+svgIcon("flame")+' ' + st.n + '-day streak' + (st.todayLogged ? '' : ' \u00b7 keep it') + '</span>';
      if(st.todayLogged) celebrateNutMilestone(st.n);
    }
  }
  if(typeof renderFoodGroups === 'function') renderFoodGroups();
  // A person who has logged nothing was still offered "Show vitamins & minerals" (a list of zeros)
  // and "Export my food log" (an empty file). Neither is wrong once there is a day behind it; both
  // are the app offering to show you your own data before you have any.
  try{
    const _anyFood = Object.keys(nutLogSafe()).some(function(k){ return (nutLogSafe()[k]||[]).length; });
    // _anyFood asks "is there any food row anywhere" — the right question for the EXPORT button, which
    // writes the whole log, and the wrong one for this panel, which totals the DISPLAYED day. So a
    // person with 655 cal and 67g protein logged today opened it onto nineteen rows of "0mg · 0%" —
    // the app telling them they ate no iron, no folate, no vitamin C. They ate all three; the entries
    // just do not carry micros, which is the same "zero is not unknown" case the four extended macros
    // eleven lines below already handle correctly. Gate this one on its own data too.
    const _microKnown = (function(){
      try{
        const day = nutDayKey();
        const rows = nutLogSafe()[day] || [];
        return nutMicroKeys().some(function(k){
          return rows.some(function(r){ return (r && Number(r[k])) > 0; });
        });
      }catch(_){ return false; }
    })();
    const _mt = document.getElementById('micro-panel-toggle');
    if(_mt) _mt.style.display = _microKnown ? '' : 'none';
    const _ex = document.getElementById('nut-export-btn');
    if(_ex) _ex.style.display = _anyFood ? '' : 'none';
  }catch(_){ }
  if(typeof syncNutSecondary === 'function') syncNutSecondary();
  const log=ls('totry_nutlog')||{};const entries=log[today]||[];
  let goals=(typeof withDerivedMacros==='function')?withDerivedMacros(ls('totry_nut_goals')||defaultNutGoals()):(ls('totry_nut_goals')||defaultNutGoals());
  // Calorie/carb cycling: if it's on, TODAY's displayed target is the cycled one (training vs rest),
  // while the stored goal stays the flat weekly base. A transform, never a rewrite.
  let _cyc = null;
  try{ if(typeof cycledTarget==='function'){ const c=cycledTarget(goals); if(c){ _cyc=c; goals=c; } } }catch(_){}
  try{ if(typeof renderCycleBadge==='function') renderCycleBadge(_cyc); }catch(_){}
  try{ if(typeof renderCyclingSetup==='function') renderCyclingSetup(); }catch(_){}

  // Aggregate macros + micros across the day
  const MICRO_KEYS = ['fiber','sugar','sodium','sat_fat','cholesterol',
                      'vit_a','vit_c','vit_d','vit_e','vit_k',
                      'b1','b2','b3','b6','b9','b12',
                      'calcium','iron','magnesium','phosphorus','potassium','zinc','selenium','copper'];
  const totals = entries.reduce((a,e) => {
    a.cal += (e.cal||0);
    a.pro += (e.pro||0);
    a.carb += (e.carb||0);
    a.fat += (e.fat||0);
    MICRO_KEYS.forEach(k => { a[k] = (a[k] || 0) + (e[k] || 0); });
    return a;
  }, {cal:0, pro:0, carb:0, fat:0});
  try{ if(typeof renderNourishmentScore==='function') renderNourishmentScore(totals, goals); }catch(_){}
  try{ if(typeof renderHungerNudge==='function') renderHungerNudge(); }catch(_){}
  try{ const _nEl=document.getElementById('nut-nudge'); if(_nEl){ const _nd=(typeof _nutrientNudge==='function')?_nutrientNudge(totals,goals,entries):''; if(_nd&&_nd.text){ const _c=_nd.tone==='over'?'var(--re)':_nd.tone==='good'?'var(--gr)':'var(--go)'; _nEl.style.display='block'; _nEl.innerHTML='<div style="font-size:var(--t-sm);color:'+_c+';line-height:1.55;padding:9px 12px;background:var(--bg3);border-radius:var(--rm);margin-top:10px">'+_nd.text+'</div>'; } else { _nEl.style.display='none'; _nEl.innerHTML=''; } } }catch(_){}
  
  // Net calories: consumed − burned (from workouts, screenshots, Strava)
  const burns = ls('totry_calorie_burns') || {};
  const burned = Math.round(burns[today] || 0);
  const net = Math.round(totals.cal) - burned;
  // With nothing burned, net IS what he ate — the same 1130 the ring and the equation already showed,
  // presented as a third fact. A card that repeats a number teaches the person to stop reading cards.
  // It earns its place the moment training has moved it.
  const netCard = document.getElementById('nut-net-card');
  if(netCard && !nutGentle()) netCard.style.display = burned > 0 ? '' : 'none';
  const netEl = document.getElementById('nut-net-calories');
  const netDetail = document.getElementById('nut-net-detail');
  if(netEl){
    netEl.textContent = net + ' cal';
    netEl.style.color = (net > goals.cal * 1.1) ? 'var(--re)' : (net < goals.cal * 0.5 && totals.cal > 0) ? 'var(--go)' : 'var(--tx)';
  }
  if(netDetail){
    netDetail.textContent = 'In: ' + Math.round(totals.cal) + ' · Burned: ' + burned;
    // Eat-back, but goal-aware. For someone CUTTING, burned calories are deficit *progress* —
    // telling them to eat it back works against their goal. For bulk/maintain, it's fuel earned.
    const fuelEl = document.getElementById('nut-fuel-earned');
    if(fuelEl){
      // Resolve goal direction the same way the rest of the app does.
      const tdeeData = ls('totry_tdee_data');
      let goalDir = 'maintain';
      const gi = ls('totry_goal_intent'); // 'cut' / 'maintain' / 'build'
      if(tdeeData && tdeeData.goal){ goalDir = tdeeData.goal === 'lose' ? 'cut' : tdeeData.goal === 'gain' ? 'build' : 'maintain'; }
      else if(gi){ goalDir = gi; }
      else { const pref = _goalDirRaw(); if(pref==='lose') goalDir='cut'; else if(pref==='gain') goalDir='build'; }
      // Prefer TOTAL calories burned (active + BMR) for a true deficit; fall back to the burn number.
      const ev = ritualLog('totry_evenings').find(x => x.ts && dayKeyOf(x.ts) === today);
      const totalBurned = (ev && ev.rings && ev.rings.total) ? ev.rings.total : null;
      if(burned >= 150 || (goalDir==='cut' && totalBurned)){
        if(goalDir === 'cut'){
          // Deficit framing: show how much of a deficit they've created today.
          if(totalBurned && totals.cal > 0){
            const deficit = Math.round(totalBurned - totals.cal);
            if(deficit > 0){
              fuelEl.innerHTML = '<span style="color:var(--gr)">'+svgIcon("chartdown")+' Deficit today: ~'+deficit.toLocaleString()+' cal.</span> You\'ve eaten '+Math.round(totals.cal).toLocaleString()+' against ~'+totalBurned.toLocaleString()+' burned. That gap is the work of a cut — steady wins it.';
            } else {
              fuelEl.innerHTML = '<span style="color:var(--go)">You\'re about '+Math.abs(deficit).toLocaleString()+' cal over your burn today.</span> One day won\'t undo a cut — the weekly average is what moves the needle.';
            }
          } else {
            fuelEl.innerHTML = '<span style="color:var(--gr)">'+svgIcon("flame")+' You burned about '+burned+' cal training today</span> — that\'s deeper into your deficit. Hold the line; you don\'t need to eat it back on a cut.';
          }
        } else {
          // Bulk / maintain: fuel earned.
          fuelEl.innerHTML = '<span style="color:var(--go)">'+svgIcon("flame")+' You trained today</span> — that\'s about '+burned+' extra cal earned. Fuel the work; you don\'t have to eat it all back, but the room is there if you\'re hungry.';
        }
        fuelEl.style.display = 'block';
      } else {
        fuelEl.style.display = 'none';
      }
    }
  }

  // Today's Apple Watch rings, entered in the evening reflection — shown here at a glance so the
  // user sees where their day's at without leaving the life-system app.
  const ringsEl = document.getElementById('nut-rings-today');
  if(ringsEl){
    const ev = ritualLog('totry_evenings').find(e => e.ts && dayKeyOf(e.ts) === today);
    const r = ev && ev.rings;
    if(r && (r.move||r.exercise||r.stand)){
      const cell = (label,val,unit) => '<div style="flex:1;text-align:center"><div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:2px">'+label+'</div><div style="font-size:var(--t-base);color:var(--tx);font-weight:500">'+(val!=null?val:'\u2014')+(val!=null?'<span style=\"font-size:var(--t-mini);color:var(--tx3)\"> '+unit+'</span>':'')+'</div></div>';
      ringsEl.innerHTML = '<div style="display:flex;gap:8px;padding:10px;background:var(--bg3);border-radius:var(--rs)">'+
        '<div style="display:flex;align-items:center;font-size:var(--t-cap);color:var(--go);padding-right:6px">'+svgIcon("clock")+' Rings</div>'+
        cell('Move', r.move, 'cal') + cell('Exercise', r.exercise, 'min') + cell('Stand', r.stand, 'hr') + '</div>';
      ringsEl.style.display = 'block';
    } else {
      ringsEl.innerHTML = '<button onclick="go(&apos;reflect&apos;);setTimeout(function(){_stepToEveningField(&apos;evening-move&apos;)},320)" style="width:100%;background:none;border:none;color:var(--tx3);font-size:var(--t-sm);cursor:pointer;text-align:left;padding:14px 0;margin:-10px 0">'+svgIcon("clock")+' <span style="color:var(--go)">Add today\u2019s Watch rings</span> \u00b7 Move, Exercise, Stand</button>';
      ringsEl.style.display = 'block';
    }
  }

  // Today's training summary, right where food is tracked — closes the loop visibly.
  const trainEl = document.getElementById('nut-training-today');
  if(trainEl){
    const allTrain = (typeof getUnifiedTraining === 'function') ? getUnifiedTraining() : [];
    const todays = allTrain.filter(t => t.ts && dayKeyOf(t.ts) === today);
    if(todays.length){
      const names = todays.map(t => (t.title || 'Workout')).join(', ');
      trainEl.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'+
        '<div style="font-size:var(--t-sm);color:var(--tx2);min-width:0;flex:1"><span style="color:var(--go)">'+svgIcon("dumbbell")+' Trained today:</span> '+names.replace(/</g,'&lt;')+'</div>'+
        '<button onclick="go(&apos;train&apos;)" style="background:none;border:none;color:var(--tx3);font-size:var(--t-cap);cursor:pointer;flex-shrink:0;padding:16px 8px;margin:-16px -8px">View ›</button></div>';
      trainEl.style.display = 'block';
    } else {
      trainEl.innerHTML = '<button onclick="logCardioManually()" style="width:100%;background:none;border:none;color:var(--tx3);font-size:var(--t-sm);cursor:pointer;text-align:left;padding:14px 0;margin:-10px 0">'+svgIcon("dumbbell")+' No training logged today \u00b7 <span style="color:var(--go)">log a workout</span></button>';
      trainEl.style.display = 'block';
    }
  }
  
  // Render water + fasting alongside
  renderWaterTracker();
  renderFastingTimer();
  
  const e=id=>document.getElementById(id);
  // Show REMAINING toward goal (counts down as you log), with consumed in the label
  const goalCal=goals.cal||2100, goalPro=goals.pro||170;
  const goalCarb=goals.carb||0, goalFat=goals.fat||0;
  const remCal=Math.round(goalCal-totals.cal), remPro=Math.round(goalPro-totals.pro);
  const remCarb=Math.round(goalCarb-totals.carb), remFat=Math.round(goalFat-totals.fat);
  // Big numbers show what's LEFT (or "over" if exceeded)
  if(e('nut-cal'))e('nut-cal').textContent = remCal>=0 ? remCal : '+'+Math.abs(remCal);
  if(e('nut-pro'))e('nut-pro').textContent = (remPro>=0 ? remPro : '+'+Math.abs(remPro))+'g';
  // Carbs/fat: show remaining toward goal (consistent with protein). If no goal set, show consumed.
  if(e('nut-carb'))e('nut-carb').textContent = goalCarb ? ((remCarb>=0?remCarb:'+'+Math.abs(remCarb))+'g') : (Math.round(totals.carb)+'g');
  if(e('nut-fat'))e('nut-fat').textContent = goalFat ? ((remFat>=0?remFat:'+'+Math.abs(remFat))+'g') : (Math.round(totals.fat)+'g');
  // Relabel the hero calorie figure to make "remaining" explicit (macros now in legend, no .macro-met)
  const calLblEl=document.getElementById('nut-cal-hero-lbl');
  if(calLblEl) calLblEl.textContent = remCal>=0 ? 'cal left' : 'cal over';
  // Macro donut ring: the eaten share of the day's target, split between the macros (P×4, C×4, F×9)
  const pCal = (totals.pro||0)*4, cCal = (totals.carb||0)*4, fCal = (totals.fat||0)*9;
  const macroTotal = pCal + cCal + fCal;
  // Read the radius off the element instead of hardcoding it. This was 251.2 for r=40, and the ring
  // is now r=54 (C=339.3) — every macro arc would have drawn at 74% of its true length, with nothing
  // to show for it but three slightly short bands nobody could check by eye.
  const _rEl = e('ring-pro');
  const _r = _rEl ? (parseFloat(_rEl.getAttribute('r')) || 40) : 40;
  const C = 2 * Math.PI * _r;
  const setArc = (id, fraction, offset) => {
    const el = e(id); if(!el) return;
    const len = Math.max(0, fraction * C);
    // A ZERO-LENGTH DASH WITH A ROUND CAP IS A DOT, NOT NOTHING. `ring-pro` carries
    // stroke-linecap="round", so a arc of length 0 still paints both caps on top of each other —
    // a filled circle the size of the stroke. On a day with nothing logged the hero ring rendered
    // as a bare grey track with coloured DOTS sitting on it, which reads as broken rather than as
    // empty. Hidden outright below half a point of arc: an empty ring should be an empty ring.
    el.style.visibility = len < 0.5 ? 'hidden' : '';
    el.setAttribute('stroke-dasharray', len.toFixed(1) + ' ' + (C - len).toFixed(1));
    el.setAttribute('stroke-dashoffset', (-offset * C).toFixed(1));
  };
  if(macroTotal > 0){
    // A RING IS PROGRESS TOWARD A GOAL. Each arc was that macro's SHARE of what had been eaten, so the
    // three always summed to 360° — swept off the render they measured 108° + 170° + 81° = 359°, with
    // no grey track anywhere, while the middle of the same ring read "625 CAL LEFT". On an iPhone a
    // closed ring is the Activity-ring vocabulary for a goal met, so the hero graphic told a person
    // with 625 left that they were finished, and it closed at 100 calories exactly as it did at 2,100.
    // The three arcs now fill only the eaten share of the target, split by macro; the gap that is left
    // IS the calories left, which is the track the SVG has always drawn and nobody ever saw. Over the
    // target the ring closes, and the red "cal over" state carries what happens after that.
    const eaten = goalCal > 0 ? Math.min(1, Math.max(0, (totals.cal||0)/goalCal)) : 1;
    const pf = pCal/macroTotal*eaten, cf = cCal/macroTotal*eaten, ff = fCal/macroTotal*eaten;
    setArc('ring-pro', pf, 0);
    setArc('ring-carb', cf, pf);
    setArc('ring-fat', ff, pf+cf);
  } else {
    // AND THE EMPTY STATE HARDCODED THE WRONG CIRCUMFERENCE. These circles are r=54, so C is
    // ~339 — '0 251' was a literal from a ring of a different size, and it would have drawn a
    // 88-point arc the moment anything made the dash length non-zero. Go through setArc so the
    // empty state and the filled state can never disagree about the geometry.
    ['ring-pro','ring-carb','ring-fat'].forEach(id=>setArc(id, 0, 0));
  }
  // Tint the hero number subtly when over budget (the one place red carries real meaning)
  const calHeroNum=document.getElementById('nut-cal');
  if(calHeroNum) calHeroNum.style.color = remCal>=0 ? 'var(--go)' : 'var(--re)';
  // Extended macros
  // Four zeros is not the same as four unknowns. Most food entries carry calories and protein and
  // nothing else, so fibre/sugar/sodium/sat-fat read 0g for a person who has eaten all day — which
  // says he ate no fibre, and that is simply false. Shown when there is something real to show.
  const _micro = (totals.fiber||0) + (totals.sugar||0) + (totals.sodium||0) + (totals.satfat||totals.sat_fat||0);
  const _ext = e('nut-extended');
  if(_ext && !nutGentle()) _ext.style.display = _micro > 0 ? 'grid' : 'none';
  if(e('nut-fiber')) e('nut-fiber').textContent = Math.round(totals.fiber || 0) + 'g';
  if(e('nut-sugar')) e('nut-sugar').textContent = Math.round(totals.sugar || 0) + 'g';
  if(e('nut-sodium')) e('nut-sodium').textContent = Math.round(totals.sodium || 0) + 'mg';
  if(e('nut-satfat')) e('nut-satfat').textContent = Math.round((totals.sat_fat || 0) * 10) / 10 + 'g';
  
  // ── Calorie equation transparency (MFP-familiar): Base goal − Food = Remaining (the ring's math) ──
  if(e('eq-goal')) e('eq-goal').textContent = goalCal;
  if(e('eq-food')) e('eq-food').textContent = Math.round(totals.cal);
  if(e('eq-rem')){ e('eq-rem').textContent = remCal>=0 ? remCal : ('+'+Math.abs(remCal)); e('eq-rem').style.color = remCal>=0 ? 'var(--go)' : 'var(--re)'; }
  // AND THE WORD, which said "left" whichever side of the target they were on. Over by 600 the row
  // read "= +600 left" — a plus sign and a word that both mean the opposite of what happened. The
  // number keeps its sign for the eye; the word now says which side of the line it is.
  if(e('eq-rem-lbl')) e('eq-rem-lbl').textContent = remCal >= 0 ? 'left' : 'over';
  // Exercise surfaced honestly — NOT eaten back (it's already inside your adaptive target). Accurate, not MFP's double-count.
  // NUMBERS OFF MEANS NO NUMBERS. This sits OUTSIDE #nut-equation, so applyNutGentle's HIDE list
  // never reached it — and it re-showed itself on every render anyway, printing a raw calorie
  // count directly under a ring deliberately blanked to "On your way". Numbers off is a promise
  // to someone whose relationship with those figures is the reason the mode exists.
  if(e('eq-burn')){ const _g=(typeof nutGentle==='function'&&nutGentle()); const b=(typeof burned!=='undefined'&&burned)?Math.round(burned):0; if(b>0&&!_g){ e('eq-burn').innerHTML='<span style="color:var(--go)">'+svgIcon("flame",13)+'</span> '+b+' burned · already in your target'; e('eq-burn').style.display=''; } else { e('eq-burn').style.display='none'; } }
  // ── Three macro bars (Protein / Carbs / Fat), colored, eaten / target ──
  const _mb=(barId,lblId,eaten,goal)=>{ const bar=e(barId); if(bar){ const pct=goal>0?Math.min(100,Math.round((eaten/goal)*100)):0; bar.style.width=pct+'%'; } const lbl=e(lblId); if(lbl) lbl.textContent=Math.round(eaten||0)+'g / '+(Math.round(goal)||0)+'g'; };
  _mb('nut-pro-bar','nut-pro-goal-lbl',totals.pro,goalPro);
  _mb('nut-carb-bar','nut-carb-goal-lbl',totals.carb,goalCarb);
  _mb('nut-fat-bar','nut-fat-goal-lbl',totals.fat,goalFat);
  // Item 11 — gentle macro glance. A quiet, ignorable line that surfaces only later in the day
  // when there's still meaningful protein to get, offering portable options because they might not
  // be somewhere they can cook. Never a push; dismissible for the day with one tap.
  const glanceEl = e('nut-macro-glance');
  if(glanceEl){
    const hr = new Date().getHours();
    const proLeft = Math.round(goalPro - totals.pro);
    const dismissedDay = ls('totry_glance_dismissed');
    const todayKey = dayKeyOf();
    // The hero's nudge already says "90g short on protein with dinner to go". Saying it again 800px
    // lower does not reinforce it; it just makes the screen longer and the app look like it is not
    // listening to itself. If the nudge has the protein point, the glance stays quiet.
    let _nudgeHasIt = false;
    try{ const _n = document.getElementById('nut-nudge');
      _nudgeHasIt = !!(_n && _n.offsetParent !== null && /protein/i.test(_n.textContent || '')); }catch(_){ }
    const show = !_nudgeHasIt && (typeof nutIsToday!=='function' || nutIsToday()) && hr >= 15 && proLeft >= 30 && totals.cal > 0 && dismissedDay !== todayKey;
    if(show){
      glanceEl.innerHTML =
        '<div style="display:flex;align-items:flex-start;gap:8px">'+
          '<div style="flex:1;font-size:var(--t-sm);color:var(--tx2);line-height:1.6">You\'ve got about <span style="color:var(--gr)">'+proLeft+'g protein</span> still to get today. If you\'re home: eggs, Greek yoghurt, chicken, or a quick shake. Out and about: a tin of tuna, jerky, a protein bar, or milk all travel well.</div>'+
          '<button onclick="ls(&apos;totry_glance_dismissed&apos;,dayKeyOf());document.getElementById(&apos;nut-macro-glance&apos;).style.display=&apos;none&apos;" class="fli-del" style="flex-shrink:0" aria-label="Dismiss this note">×</button>'+
        '</div>';
      glanceEl.style.display = 'block';
    } else {
      glanceEl.style.display = 'none';
    }
  }
  
  // GENTLE MODE last — it overrides whatever the counters above just painted (numbers off).
  try{ applyNutGentle(totals.cal, goalCal); }catch(_){}

  // Render micro panel content (always populated, hidden until toggled)
  renderMicroPanel(totals);
  
  const list=e('nut-log-list');
  const _gentleOn = (typeof nutGentle==='function' && nutGentle());
  nutAddingRender();
  renderYours();
  if(typeof renderFuelPlanCard==='function') renderFuelPlanCard();
  if(list){
    if(!entries.length){
      const log=ls('totry_nutlog')||{};
      const yKey=nutRelKey(1);
      const hadYesterday = log[yKey] && log[yKey].length;
      const everLogged = Object.keys(log).some(k => (log[k]||[]).length) || (ls('totry_recent_foods')||[]).length;
      const hasGoals = !!(ls('totry_nut_goals')||{}).cal;
      if(!everLogged && !hasGoals){
        // TRUE first-run only: no targets AND nothing ever logged.
        // THE GUARD IS NOT ENOUGH, AND THE ORIGINAL NOTE BELOW SHOWS SOMEONE ALREADY SENSED IT.
        // `!hasGoals` means "no SAVED goals" — it does not mean "no numbers on screen". The hero above
        // paints a generic 2100 cal ring and three goal bars for exactly this person, and the nudge at
        // :5419 then calls that target "a generic starting point". Measured on v594 at 414x896: the ring
        // (y186-521) and this card are on ONE screen together, so "no targets to figure out yet" denied
        // something 344px above it. The copy now agrees with the ring instead of contradicting it.
        // Original note, still true as far as it goes: if targets already exist (even with nothing
        // logged yet) we must NOT say "no targets to figure out" — the dashboard above shows them.
        // First-ever use: don't confront them with a setup wall or a feature list. One warm,
        // low-pressure step. Goals can derive from real intake later — just log one thing.
        // .ios-empty is the component for this — a 44px glyph, a 20px title, a 15px body and one
        // button. It was a 24px icon over a 17px line over a 15px line in the TERTIARY grey, each
        // with its own margin: the first thing a brand-new person sees on this tab, improvised.
        list.innerHTML='<div class="ios-empty">'+svgIcon("utensils",44)+
          '<div class="ios-empty-title">Let’s start simple</div>'+
          '<div class="ios-empty-body">Nothing to set up — the target above is only a starting point. Log one thing you ate today and we’ll learn your rhythm from there.</div>'+
          '<button class="btn" style="margin-top:16px" onclick="document.getElementById(&apos;nut-search-in&apos;)?.focus()">Log one thing</button>'+
          '</div>';
        // ONE MESSAGE, NOT TWO. `renderNutSetupNudge` prints "Your 2100 cal target is a generic
        // starting point" on the SAME screen as this card's "the target above is only a starting
        // point" — the identical thought, 344px apart, in two different components with two
        // different dismiss affordances. The comment above already noticed the tension between the
        // card and the nudge and resolved it by rewording the card; it never asked whether both
        // should be speaking. On a person's first ever visit to this tab they should be told one
        // thing once.
        _nutFirstRunCard = true;
        _nutTailRenders(totals, goalCal);
        return;
      }
      list.innerHTML='<div class="ios-empty">'+svgIcon("utensils",44)+
        '<div class="ios-empty-title">'+((typeof nutIsToday==='function'&&!nutIsToday())?(_escFew(nutDayLabel())+'’s plate is empty'):'Today’s plate is empty')+'</div>'+
        '<div class="ios-empty-body">Search a food, scan a barcode, or describe a whole meal — the AI will estimate macros.</div>' +
        (hadYesterday ? '<button class="btn" style="margin-top:16px" onclick="repeatYesterdayMeals()">Copy ' + ((typeof nutIsToday==='function'&&!nutIsToday()) ? 'the day before' : 'yesterday’s') + ' ' + log[yKey].length + ' items</button>' : '') +
        '</div>';
      _nutTailRenders(totals, goalCal);
      return;
    }
    
    // THE DIARY IS A LIST, so it is inset grouped lists — one section per meal: header, rows,
    // footnote. What it was: a hand-drawn header row at 12px caps with 0.01em tracking, carrying an
    // 11px lowercase "save meal" ONE PIXEL smaller in the same line (the exact shape npm run panels
    // fails a build for), over rows that stacked an 11px serving and an 11px "P 38g · C 62g · F 11g"
    // — both in the TERTIARY grey — under a 17px name. Four type sizes and the third grey doing the
    // second grey's job, on the surface a person opens a food diary to read.
    // Now: a 17px title that truncates on one line, one 15px subhead, a 17px tabular value, and the
    // meal's total in the section's own 13px footnote, which is where iOS puts a total.
    const mealOrder = ['breakfast', 'lunch', 'dinner', 'snack'];
    const mealLabels = {breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks'};
    const mealIcons = {breakfast: 'sunrise', lunch: 'sun', dinner: 'moon', snack: 'apple'};
    const grouped = {breakfast: [], lunch: [], dinner: [], snack: []};
    entries.forEach(en => {
      const meal = en.meal || 'snack';
      (grouped[meal] || grouped.snack).push(en);
    });

    let html = '';
    mealOrder.forEach(meal => {
      const mealEntries = grouped[meal];
      const has = mealEntries.length > 0;
      const mealCals = Math.round(mealEntries.reduce((a,en)=>a+(en.cal||0),0));
      const mealPro = Math.round(mealEntries.reduce((a,en)=>a+(en.pro||0),0));
      const rows = mealEntries.map(en => {
        const R = n => Math.round((n||0)*10)/10;
        // ONE subhead line, ONE line deep, and it is the SERVING: the portion is what a person
        // checks when a calorie figure looks wrong, and it is what makes the row correctable.
        // The three macros used to stack under it on a second 11px line in the tertiary grey. Folded
        // onto the same line they simply wrapped — and because the value is flex:none, the wrapped
        // half ran UNDERNEATH "520 cal", which is the shape docs/DESIGN.md names outright. Per-item
        // grams are the third thing anybody reads on this row: the meal's own total carries protein
        // in the section footnote directly below, and the day's P/C/F is three bars up the screen.
        // A row with no serving — Quick add writes one — still shows them, or it would say nothing.
        // "\u00d7 1" is noise on every row that has it: a quantity of one is the absence of a quantity.
        const qty = (en.qty && Number(en.qty) !== 1) ? (' \u00d7 ' + en.qty) : '';
        let sub = en.serving ? (String(en.serving) + qty) : '';
        // NUMBERS OFF — the meal still lists what you ate, never what it "cost". The old row built
        // the figures and then deleted the nodes afterwards by matching an inline style STRING;
        // a promise that serious is kept by not writing the number in the first place.
        if(!sub && !_gentleOn) sub = 'P ' + R(en.pro) + ' \u00b7 C ' + R(en.carb) + ' \u00b7 F ' + R(en.fat);
        // Edit and delete stay two separate buttons with their own accessible names and their own
        // 40x34 hit boxes — three earlier attempts at this pair are documented in shell-head.html.
        const acts = '<span class="ios-row-acts">' +
          '<button class="fli-del" onclick="editFoodEntry(\'' + today + '\',' + _jsCode(JSON.stringify(en.id)) + ')" aria-label="Edit ' + _escFew(en.name) + '">' + svgIcon('edit') + '</button>' +
          '<button class="fli-del" onclick="deleteFoodEntry(\'' + today + '\',' + _jsCode(JSON.stringify(en.id)) + ')" aria-label="Delete ' + _escFew(en.name) + '">&#215;</button></span>';
        return iosRow({ title: en.name, sub: sub,
                        value: _gentleOn ? '' : (Math.round(en.cal||0) + ' cal'),
                        trailing: acts });
      });
      // "Add food" under every meal — MFP's core interaction, one tap from each meal to the search.
      rows.push(iosRow({ title: 'Add food', tint: true, chevron: false,
                         onclick: "nutAddFood('" + meal + "')" }));
      // "save meal" was 11px lowercase tint text wedged into a 12px caps header. It is an action on
      // the meal, so it is the last row of the meal — where iOS puts an action on a section.
      if(has) rows.push(iosRow({ title: 'Save these as a meal', tint: true, chevron: false,
                                 onclick: "saveMealGroup('" + meal + "')" }));
      html += iosList(rows, { header: mealLabels[meal],
        footer: (has && !_gentleOn) ? (mealCals + ' cal \u00b7 ' + mealPro + 'g protein') : '' });
    });
    list.innerHTML = html;
    // The meal's own glyph leads its header, the way Health leads a section. iosList escapes header
    // text (it must — headers elsewhere carry user data), so the icon goes in afterwards.
    list.querySelectorAll('.ios-header').forEach((h, i) => {
      const meal = mealOrder[i]; if(!meal) return;
      h.classList.add('nut-meal-hd');
      h.insertAdjacentHTML('afterbegin', svgIcon(mealIcons[meal], 13));
    });
  }
  _nutTailRenders(totals, goalCal);
}

// The tail of renderNutritionLog, extracted so the two empty-plate early returns can still run it.
// They used to `return` outright, which skipped all six renderers below — the same shape as the
// renderFinance()/no-debt return that hid Money's entire lower half. The cruellest casualty was
// renderMigrateCard(): its own gate only shows the "switching from another app — import your CSV"
// card when the person has fewer than 10 entries, yet it could only be REACHED once today's plate was
// non-empty. So the import offer was invisible to precisely the person it exists for — someone
// arriving from MyFitnessPal, who had just been told in onboarding that it lives in Nourish. It became
// available only after they hand-logged a meal, i.e. after doing the work the import would have saved.
function _nutTailRenders(totals, goalCal){
  if(typeof renderNutTrend==='function') renderNutTrend();
  if(typeof renderAdaptiveTDEE==='function') renderAdaptiveTDEE();
  if(typeof renderMealSplit==='function') renderMealSplit();
  if(typeof renderNutWeeklyDigest==='function') renderNutWeeklyDigest();
  if(typeof renderMigrateCard==='function') renderMigrateCard();
  // FINAL gentle pass — several cards above (trend, digest, adaptive TDEE, meal split) render AFTER
  // the first call, so re-apply last. Order can then never re-leak a number.
  try{ if(typeof applyNutGentle==='function') applyNutGentle(totals&&totals.cal, goalCal); }catch(_){}
  // Only show the "Trends & reports" header once one of its cards is actually visible — no bare header.
  // This used to run two lines BEFORE the gentle pass, so it read the cards' display while they were
  // still shown and then applyNutGentle hid all four — leaving in "numbers off" mode precisely the
  // bare header this guard exists to prevent. It has to be the last word, after the thing that
  // decides. And in gentle mode the answer is known without looking: there is nothing under it.
  try{
    const lbl=document.getElementById('nut-reports-lbl');
    if(lbl){
      const any = (typeof nutGentle==='function' && nutGentle()) ? false :
        ['adaptive-tdee-card','nut-macro-glance','nut-weekly-digest','nut-trend-card']
          .some(id=>{ const el=document.getElementById(id); return el && el.style.display!=='none'; });
      lbl.style.display = any ? '' : 'none';
    }
  }catch(_){}
}

// Shows the "switching from another app" card until the user imports history or dismisses it,
// or once they already have a decent log of their own (so it never nags established users).
function renderMigrateCard(){
  const card = document.getElementById('nut-migrate-card');
  if(!card) return;
  if(ls('totry_migrate_dismissed') || ls('totry_food_imported')){ card.style.display='none'; return; }
  // Count total logged food entries across all days
  const log = ls('totry_nutlog') || {};
  let totalEntries = 0;
  Object.values(log).forEach(arr => totalEntries += (arr||[]).length);
  // Only surface to newish users (few entries) — established loggers don't need it
  card.style.display = totalEntries < 10 ? 'block' : 'none';
}
function dismissMigrateCard(){
  ls('totry_migrate_dismissed', true);
  const card = document.getElementById('nut-migrate-card');
  if(card) card.style.display='none';
}

// 14-day calorie trend vs goal — the nutrition equivalent of the strength curve
// Weekly nutrition digest (MyFitnessPal/MacroFactor weekly report): the past 7 days at a glance —
// average calories vs goal, days logged, and your most-logged foods.
function renderNutWeeklyDigest(){
  const box = document.getElementById('nut-weekly-digest');
  if(!box) return;
  const log = ls('totry_nutlog')||{};
  const now = Date.now();
  let calTotal = 0, daysLogged = 0, proTotal = 0;
  const foodCounts = {};
  // Walk the last 7 days using each entry's timestamp
  const seenDays = new Set();
  Object.keys(log).forEach(dateKey => {
    const entries = log[dateKey]||[];
    if(!entries.length) return;
    const dayTs = entries[0].ts ? new Date(entries[0].ts).getTime() : null;
    if(!dayTs || now - dayTs > 7*86400000) return;
    const dayCal = entries.reduce((a,e)=>a+(e.cal||0),0);
    if(dayCal>0){ calTotal += dayCal; proTotal += entries.reduce((a,e)=>a+(e.pro||0),0); daysLogged++; seenDays.add(dateKey); }
    entries.forEach(e => { const n=(e.name||'').trim(); if(n) foodCounts[n]=(foodCounts[n]||0)+1; });
  });
  if(daysLogged < 2){ box.style.display='none'; return; }
  box.style.display='block';
  const goals = ls('totry_nut_goals') || defaultNutGoals();
  const goalCal = goals.cal || 2100;
  const avgCal = Math.round(calTotal/daysLogged);
  const avgPro = Math.round(proTotal/daysLogged);
  const diff = avgCal - goalCal;
  const topFoods = Object.entries(foodCounts).sort((a,b)=>b[1]-a[1]).slice(0,3);
  // Trend band: compare this 7 days to the previous 7. The moving average is the truth — a single
  // high or low day barely moves it, which is the whole anti-guilt point. We surface the direction
  // of the trend, not a daily pass/fail.
  let prevCalTotal = 0, prevDays = 0;
  Object.keys(log).forEach(dateKey => {
    const entries = log[dateKey]||[];
    if(!entries.length) return;
    const dayTs = entries[0].ts ? new Date(entries[0].ts).getTime() : null;
    if(!dayTs) return;
    const age = now - dayTs;
    if(age > 7*86400000 && age <= 14*86400000){
      const dayCal = entries.reduce((a,e)=>a+(e.cal||0),0);
      if(dayCal>0){ prevCalTotal += dayCal; prevDays++; }
    }
  });
  const prevAvg = prevDays ? Math.round(prevCalTotal/prevDays) : null;
  const trendDelta = prevAvg!=null ? avgCal - prevAvg : null;
  let trendLine = '';
  if(trendDelta != null && prevDays >= 2){
    const dir = Math.abs(trendDelta) < 75 ? 'steady' : (trendDelta > 0 ? 'up' : 'down');
    const dirColor = dir==='steady' ? 'var(--gr)' : 'var(--go)';
    const dirWord = dir==='steady' ? 'holding steady' : (dir==='up' ? 'trending up '+Math.abs(trendDelta)+' cal' : 'trending down '+Math.abs(trendDelta)+' cal');
    trendLine = '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--bd);font-size:var(--t-sm);color:var(--tx2);line-height:1.6">Your 7-day average is <span style="color:'+dirColor+'">'+dirWord+'</span> vs the week before. The average is what matters — one big day or one light day barely moves it.</div>';
  }
  box.innerHTML =
    '<div class="card-hd" style="margin-bottom:8px">'+svgIcon("calendar")+' This week</div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px">' +
      '<div style="background:var(--bg3);border-radius:var(--rs);padding:10px;text-align:center"><div style="font-family:var(--font-text);font-size:var(--t-hd);color:var(--tx)">'+avgCal.toLocaleString()+'</div><div style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3);text-transform:uppercase;letter-spacing:.045em">cal/day</div></div>' +
      '<div style="background:var(--bg3);border-radius:var(--rs);padding:10px;text-align:center"><div style="font-family:var(--font-text);font-size:var(--t-hd);color:var(--gr)">'+avgPro+'g</div><div style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3);text-transform:uppercase;letter-spacing:.045em">protein</div></div>' +
      '<div style="background:var(--bg3);border-radius:var(--rs);padding:10px;text-align:center"><div style="font-family:var(--font-text);font-size:var(--t-hd);color:var(--go)">'+daysLogged+'</div><div style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3);text-transform:uppercase;letter-spacing:.045em">days</div></div>' +
    '</div>' +
    '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6">You averaged <span style="color:'+(Math.abs(diff)<=150?'var(--gr)':'var(--go)')+'">'+avgCal.toLocaleString()+' cal</span> — '+(Math.abs(diff)<=150?'right around your '+goalCal.toLocaleString()+' goal.':(diff>0?Math.abs(diff)+' over your goal on average.':Math.abs(diff)+' under your goal on average.'))+'</div>' +
    trendLine +
    (topFoods.length ? '<div style="margin-top:8px;font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3)">Most logged: '+topFoods.map(f=>f[0].replace(/</g,'&lt;')+' ×'+f[1]).join(' · ')+'</div>' : '');
}

// Calorie-by-meal split bar (MFP's glanceable nutrition insight).
function renderMealSplit(){
  // The heading said "today's" whatever day you were looking at, so it was rebuilt from nutDayLabel()
  // to name the right day — and ended up as "WHERE THE MON 8 SEP'S CALORIES CAME FROM", a sentence
  // set in caps and used as a section header, which is one of the shapes docs/DESIGN.md names as the
  // loudest "generated" tell in the app. A section header is a LABEL of one to three words. Two words
  // that say nothing about which day also cannot be wrong about which day — the day navigator at the
  // top of the screen is what scopes everything under it, including this.
  try{ const _hd=document.getElementById('meal-split-hd');
    if(_hd) _hd.textContent = 'By meal';
  }catch(_){ }
  const wrap = document.getElementById('nut-meal-split');
  const bar = document.getElementById('nut-meal-split-bar');
  const legend = document.getElementById('nut-meal-split-legend');
  if(!wrap || !bar || !legend) return;
  // GENTLE MODE guard at the SOURCE — this runs after applyNutGentle, so hiding it there isn't enough.
  // A "numbers off" promise that leaks calorie counts here would be a broken promise to the exact
  // person the mode exists to protect.
  if(typeof nutGentle==='function' && nutGentle()){ wrap.style.display='none'; return; }
  const today = nutDayKey();
  const entries = (ls('totry_nutlog')||{})[today] || [];
  if(!entries.length){ wrap.style.display='none'; return; }
  const meals = {breakfast:0, lunch:0, dinner:0, snack:0};
  entries.forEach(e => { const m = e.meal || 'snack'; meals[m] = (meals[m]||0) + (e.cal||0); });
  const order = ['breakfast','lunch','dinner','snack'];
  const total = Object.values(meals).reduce((a,b)=>a+b,0);
  if(total <= 0){ wrap.style.display='none'; return; }
  // A split needs something to split. With one meal logged this was a full-width bar labelled
  // "Snacks 1130" under the heading "WHERE TODAY'S CALORIES CAME FROM" — a chart of one fact, taking
  // the room of a real one. It arrives when there are actually two meals to compare.
  if(order.filter(m => meals[m] > 0).length < 2){ wrap.style.display='none'; return; }
  wrap.style.display='block';
  const colors = {breakfast:'#E0A458', lunch:'var(--go)', dinner:'var(--pu)', snack:'#6B97D6'};
  const labels = {breakfast:'Breakfast', lunch:'Lunch', dinner:'Dinner', snack:'Snacks'};
  bar.innerHTML = order.filter(m=>meals[m]>0).map(m =>
    '<div style="width:' + ((meals[m]/total)*100).toFixed(1) + '%;background:' + colors[m] + '"></div>'
  ).join('');
  legend.innerHTML = order.filter(m=>meals[m]>0).map(m =>
    '<span style="display:flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:2px;background:' + colors[m] + ';display:inline-block"></span>' + labels[m] + ' ' + Math.round(meals[m]) + '</span>'
  ).join('');
}

// ── ADAPTIVE TDEE (MacroFactor's crown jewel) ──
// Instead of a static formula, reverse-calculate ACTUAL expenditure from real data:
// over a trailing window, TDEE ≈ avg daily intake − (weight change in kg × 7700 / days).
// Uses trend weight (smoothed) to ignore daily water-weight noise. Needs ~10 days of data.
function getTrendWeight(entries){
  // entries: [{ts, weight}] in any order. Smoothed by the DAYS between weigh-ins, not by how many there
  // are: a day-old reading keeps three quarters of its weight, a fortnight-old one almost none. Counting
  // readings instead left a weekly weigher's "trend" two weeks behind the body standing on the scale.
  const pts = (entries||[]).filter(e=>e&&e.weight>0).map(e=>({t:new Date(e.ts||e.date).getTime(), w:Number(e.weight)}))
    .filter(p=>!isNaN(p.t)).sort((a,b)=>a.t-b.t);
  if(!pts.length) return null;
  let trend = pts[0].w;
  for(let i=1;i<pts.length;i++){
    const keep = Math.pow(0.75, (pts[i].t - pts[i-1].t) / 86400000);
    trend = keep*trend + (1-keep)*pts[i].w;
  }
  return Math.round(trend*10)/10;
}
function computeAdaptiveTDEE(){
  const body = (ls('totry_body')||[]).filter(e=>e.weight>0).map(e=>({ts:new Date(e.ts).getTime(), w:e.weight})).sort((a,b)=>a.ts-b.ts);
  const nutLog = ls('totry_nutlog')||{};
  if(body.length < 2) return null;
  // Window: last 14 days of weight, matched with intake on those days
  const windowMs = 21*86400000;
  const now = Date.now();
  const recentBody = body.filter(e => now - e.ts <= windowMs);
  if(recentBody.length < 2) return null;
  const first = recentBody[0], last = recentBody[recentBody.length-1];
  const days = Math.max(1, (last.ts - first.ts)/86400000);
  if(days < 7) return null; // need at least a week of spread
  // Average daily intake across the window (only days that were logged).
  // Robust day-matching: parse the en-AU date key (d/m/yyyy) directly, fall back to any
  // entry's timestamp. Previously this only read entries[0].ts, so CSV-imported or older
  // days with no ts were silently dropped — corrupting avgIntake and the whole TDEE.
  const dayTsFromKey = (key, entries) => {
    // en-AU locale: "d/m/yyyy" (e.g. 5/6/2026). Build a local-midnight timestamp.
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((key||'').trim());
    if(m){ const d = new Date(+m[3], +m[2]-1, +m[1]); if(!isNaN(d)) return d.getTime(); }
    // Fallback: first entry on the day that carries a usable timestamp.
    for(const e of (entries||[])){ if(e && e.ts){ const t = new Date(e.ts).getTime(); if(!isNaN(t)) return t; } }
    return null;
  };
  let calSum = 0, calDays = 0;
  Object.keys(nutLog).forEach(dateKey => {
    const entries = nutLog[dateKey] || [];
    if(!entries.length) return;
    const dayTs = dayTsFromKey(dateKey, entries);
    if(dayTs != null && now - dayTs <= windowMs){
      const dayCal = entries.reduce((a,e)=>a+(e.cal||0),0);
      if(dayCal > 0){ calSum += dayCal; calDays++; }
    }
  });
  // Five logged days was the ONLY bar, against a window of up to 21. Ran it with weight flat for 21 days
  // and food logged on 5 of them at 1800 (real intake 2600): it returned a TDEE of 1800 and offered to
  // set the eating target from it. Partial logging does not mean a small appetite — it means missing
  // data — and the resulting number is lower than the truth by however much went unlogged, which is
  // precisely the wrong direction for someone trying to eat enough. Require the window to be mostly
  // covered, not merely sampled.
  if(calDays < 5) return null;                       // too few days to say anything at all
  if(calDays < Math.ceil(days * 0.6)) return null;   // and too patchy to call it their intake
  const avgIntake = calSum / calDays;
  // Use the SMOOTHED trend at each end of the window, not the two raw weigh-ins. A single reading carries
  // water, salt, glycogen and time-of-day noise easily worth 0.5-1kg — and this difference is multiplied
  // by 7700 kcal/kg and divided by the window, so a 0.6kg water swing on either endpoint moved the
  // estimated TDEE by hundreds of calories a day. The card already SAYS 'weight trend' and already
  // displays getTrendWeight(); the maths just wasn't using it.
  // Least-squares slope over EVERY reading in the window. Differencing two endpoints — even two smoothed
  // ones — is dominated by whatever noise sits at the ends; a regression uses all the data, so one
  // dehydrated morning cannot swing the answer. (A half-window smoothed difference was tried first and
  // was WORSE: scaling a half-window delta back up doubles its error. Measured, not assumed.)
  const weightChangeKg = (function(){
    const n = recentBody.length;
    if(n < 3) return last.w - first.w;                 // too few points to regress honestly
    const t0 = recentBody[0].ts;
    let sx=0, sy=0, sxx=0, sxy=0;
    recentBody.forEach(function(e){
      const x = (e.ts - t0)/86400000;                   // days from the window start
      sx+=x; sy+=e.w; sxx+=x*x; sxy+=x*e.w;
    });
    const denom = n*sxx - sx*sx;
    if(!denom) return last.w - first.w;
    const slopePerDay = (n*sxy - sx*sy) / denom;        // kg per day
    return slopePerDay * days;                          // across the window
  })();
  const dailyEnergyBalance = (weightChangeKg * 7700) / days; // +surplus / −deficit per day
  const tdee = Math.round(avgIntake - dailyEnergyBalance);
  // Guard-rails: ignore absurd outputs from sparse/noisy data
  if(tdee < 1200 || tdee > 5500) return null;
  return { tdee, avgIntake: Math.round(avgIntake), weightChangeKg: Math.round(weightChangeKg*10)/10, days: Math.round(days), calDays, trendWeight: getTrendWeight(ls('totry_body')||[]) };
}
function renderAdaptiveTDEE(){
  const box = document.getElementById('adaptive-tdee-card');
  if(!box) return;
  const r = computeAdaptiveTDEE();
  if(!r){
    // Not enough data YET to compute a real burn. But if they've set a target, make the app's LIVING
    // nature visible — it isn't one-time setup; it's learning and will adjust. Sets the expectation.
    const g = ls('totry_nut_goals');
    if(g && g._ts && !ls('totry_nut_setup_dismissed')){
      box.style.display='block';
      box.innerHTML =
        '<div class="card" style="background:var(--bg2)">'+
          '<div style="display:flex;align-items:flex-start;gap:11px">'+
            '<span style="font-size:var(--t-base);flex-shrink:0">'+svgIcon("chart")+'</span>'+
            '<div style="flex:1"><div style="font-size:var(--t-base);color:var(--tx);font-weight:600">Your target adapts as you go</div>'+
            '<div style="font-size:var(--t-cap);color:var(--tx3);line-height:1.5;margin-top:2px">This isn’t a one-time number. Keep logging your food and weight — I learn your real burn from how your weight actually moves, and adjust your target on its own so it never goes stale.</div></div>'+
          '</div>'+
        '</div>';
    } else { box.style.display='none'; }
    return;
  }
  box.style.display='block';
  const dir = r.weightChangeKg > 0.1 ? 'gaining' : (r.weightChangeKg < -0.1 ? 'losing' : 'maintaining');
  const dirColor = dir==='losing' ? 'var(--gr)' : dir==='gaining' ? 'var(--go)' : 'var(--tx2)';
  // MacroFactor-style 4-week forecast from the current trend (honest: only a projection)
  let forecastLine = '';
  if(dir !== 'maintaining' && r.trendWeight){
    const perDay = r.weightChangeKg / r.days;
    const in4w = Math.round((r.trendWeight + perDay*28)*10)/10;
    // wFmt, NOT wDelta. in4w is an absolute projected WEIGHT, and wDelta formats a CHANGE — it signs
    // positives, so a woman losing weight read "If this trend holds: ~+76.8kg in 4 weeks", which
    // says she will gain 76.8kg. An earlier round's unit sweep converted this line and reached for
    // the wrong one of the two formatters; converting a number correctly is only half the job.
    forecastLine = '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3);margin-top:4px">If this trend holds: ~' + wFmt(in4w) + ' in 4 weeks.</div>';
  }
  // THE LOOP CLOSER: if real burn differs meaningfully from the set goal, offer (never force)
  // a one-tap goal update. Consent-based, like everything in this app.
  const goals = ls('totry_nut_goals') || defaultNutGoals();
  // Compare the CURRENT target to the goal-adjusted target from real maintenance — not to raw
  // maintenance (which for a cutter is always ~500 above target and would nag falsely).
  const adjTarget = goalAdjustedTarget(r.tdee);
  const goalDiff = adjTarget.cal - (goals.cal || 2100);
  const reflectLine = adjTarget.isAdjusted
    ? 'Your real maintenance is ~<span style="color:var(--tx)">' + r.tdee.toLocaleString() + '</span>, so for ' + adjTarget.verb + ' your target should be ~<span style="color:var(--go)">' + adjTarget.cal.toLocaleString() + '</span> — but it\'s set to <span style="color:var(--tx)">' + (goals.cal||2100).toLocaleString() + '</span>.'
    : 'Your goal is set to <span style="color:var(--tx)">' + (goals.cal||2100).toLocaleString() + '</span> but your real maintenance is ~<span style="color:var(--go)">' + r.tdee.toLocaleString() + '</span>.';
  const goalSuggest = Math.abs(goalDiff) >= 150
    ? '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">'+
      '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6">' + reflectLine + ' Want your goal to reflect reality?</div>'+
      '<button class="btn" onclick="setCalGoalFromTDEE(' + r.tdee + ')" style="margin-top:8px;background:var(--go-bg);color:var(--go);font-size:var(--t-sm)">Set my target to ' + adjTarget.cal.toLocaleString() + ' cal</button>'+
      '</div>'
    : '';
  box.innerHTML =
    '<div class="eyebrow" style="color:var(--go);margin-bottom:6px">Your real burn · adaptive</div>' +
    '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:6px">' +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:var(--t-2xl);color:var(--go);line-height:1">' + r.tdee.toLocaleString() + '</div>' +
      '<div style="font-size:var(--t-sm);color:var(--tx3)">cal/day maintenance</div>' +
    '</div>' +
    '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.6">Calculated from your real intake and weight trend over ' + r.days + ' days — not a formula. ' +
      'You\'re <span style="color:' + dirColor + '">' + dir + '</span>' + (dir!=='maintaining' ? ' (' + wDelta(r.weightChangeKg) + ')' : '') + ' on about ' + r.avgIntake.toLocaleString() + ' cal/day.</div>' +
    (r.trendWeight ? '<div style="font-family:var(--font-text);font-size:var(--t-mini);color:var(--tx3);margin-top:6px;padding-top:6px;border-top:1px solid var(--bd)">Trend weight: ' + wFmt(r.trendWeight) + ' (smoothed, ignores daily water swings)</div>' : '') +
    forecastLine +
    goalSuggest;
}
// One-tap, user-initiated goal update from the adaptive TDEE. Protein goal stays untouched.
// MacroFactor's macro discipline: protein is a floor anchored to bodyweight (never sacrificed
// when calories move), fat has a minimum for hormones, and carbs flex to absorb the rest.
// Given a calorie target, return a coherent {cal,pro,carb,fat} that protects the protein floor.
// Honours a user's existing protein goal if they've set one HIGHER than the floor.
function macrosForCalories(cal, opts){
  opts = opts || {};
  const bw = (typeof getBodyweight==='function') ? getBodyweight() : null;
  const existing = ls('totry_nut_goals') || {};
  // Protein floor: g/kg bodyweight. Default 1.8 (mid of the 1.6–2.2 hypertrophy range); a cut wants
  // more to spare muscle, a bulk a touch more for growth — the caller passes proPerKg for the goal.
  // If we don't know bodyweight, keep whatever protein was already set, else a sane default.
  const perKg = opts.proPerKg || 1.8;
  let pro = bw ? Math.round(bw * perKg) : (existing.pro || Math.round(cal * 0.30 / 4));
  // Never drop below a protein the user has deliberately set higher than the floor.
  if(existing.pro && existing.pro > pro) pro = existing.pro;
  // Fat floor: 0.8g/kg (hormonal health), capped so it can't eat the whole budget.
  let fat = bw ? Math.round(bw * 0.8) : Math.round(cal * 0.27 / 9);
  // Carbs absorb the remainder after the protein floor + fat floor are paid.
  const proCal = pro * 4, fatCal = fat * 9;
  let carbCal = cal - proCal - fatCal;
  // If calories are too low to cover both floors, trim fat first (protein is sacred), then accept low carb.
  if(carbCal < 0){
    fat = Math.max(bw ? Math.round(bw*0.5) : Math.round(cal*0.20/9), Math.round((cal - proCal) / 9 * 0.5));
    carbCal = cal - proCal - fat*9;
  }
  // THE FLOORS CAN BE UNPAYABLE. For a heavy person at the ED-safe calorie floor, protein at 2.2g/kg plus
  // fat at 0.5g/kg already exceeds the entire budget — from about 113kg at the 1500 male floor. The rescue
  // above trims fat but cannot touch protein, so carbCal stayed negative, carb clamped to 0, and the four
  // numbers returned summed to MORE than the cal returned beside them (115kg/1500 gave pro 253, carb 0,
  // fat 58 — 1534 kcal of macros against a 1500 target). renderNutritionLog draws the ring straight from
  // these fields, so the ring and the goal contradicted each other on screen. A bodyweight sweep found 24
  // of 46 rows wrong. v432 made this reachable from the automatic weight-trend adjustment and verified
  // only an 80kg/55kg pair — exactly where it does not bite.
  // Protein is still protected first; it is simply capped at what the budget can actually contain.
  if(carbCal < 0){
    const fatCalNow = fat * 9;
    pro = Math.max(0, Math.floor((cal - fatCalNow) / 4));
    carbCal = cal - pro * 4 - fatCalNow;
  }
  const carb = Math.max(0, Math.round(carbCal / 4));
  return { cal: Math.round(cal), pro, carb, fat };
}
// The adaptive number is MAINTENANCE — what the body actually burns. A person's daily TARGET is
// maintenance adjusted for their goal: a cut eats below it, a build above it. Applying maintenance
// as the target directly (what this used to do) silently erased a cutter's deficit — the flagship
// number quietly stopped their fat loss. This closes the loop the way MacroFactor does: learn real
// maintenance from data, THEN apply the goal to get the target the person actually eats to.
// totry_calorie_goal_type holds a DIRECTION: 'lose' | 'gain' | 'maintain'. saveNutGoals() used to
// stamp it 'manual' to record that the person had typed their own number — but 'manual' is not a
// direction, and not one of the four readers understands it, so every one of them fell through to
// maintain. Somebody cutting who adjusted their own calorie target by hand had their deficit
// silently erased, and the adaptive-TDEE card then offered to ADD around 500 cal/day and called it
// reality. That is the precise harm the comment directly above this function was written about, and
// it came back through a different door. This normaliser also un-breaks devices that already have
// 'manual' on disk. The fact that they typed it themselves is not recorded anywhere — see saveNutGoals().
// THE PROMPT FOR "TODAY'S MEALS" — built from the person's real targets, and silent about numbers
// when they have them turned off. The button used to carry a literal "2000-2200 cal target" in its
// onclick, which was wrong twice over: it ignored whatever this person's target actually is (the
// whole point of the TDEE work), and it instructed the model to talk in calories to someone who had
// switched calories OFF — the one promise the Nourish tab makes and keeps everywhere else.
// TODAY'S TARGET, WHEREVER IT IS ASKED FOR. cycledTarget() had exactly ONE caller — the Nourish
// diary — so switching calorie cycling on moved the diary's number and nothing else: Home's next
// step, the fuel plan and the whole-person brief all kept quoting the flat base, up to a few hundred
// calories away on any given day. Three screens and the coach disagreeing about one number, because
// the feature was wired at the surface that introduced it and nowhere else. One accessor, so a
// reader cannot forget to ask.
function todaysNutGoals(){
  let base;
  try{ base = ls('totry_nut_goals') || (typeof defaultNutGoals==='function' ? defaultNutGoals() : {cal:2100, pro:170}); }
  catch(_){ base = {cal:2100, pro:170}; }
  try{ const c = (typeof cycledTarget==='function') ? cycledTarget(base) : null; return c || base; }
  catch(_){ return base; }
}
function todaysMealsPrompt(){
  let cal = 0, pro = 0;
  // todaysNutGoals(), which is defined THREE LINES ABOVE THIS, and was written in this same round
  // with the comment "one accessor, so a reader cannot forget to ask". This function read the raw key
  // anyway, so the coach was handed the flat base while the diary quoted the cycled target — the very
  // disagreement the accessor exists to prevent, reintroduced in the function next to it.
  try{ const g = (typeof todaysNutGoals==='function') ? todaysNutGoals() : (ls('totry_nut_goals') || {});
       cal = Math.round(g.cal || 0); pro = Math.round(g.pro || 0); }catch(_){}
  const gentle = (typeof nutGentle === 'function') && nutGentle();
  const target = cal > 0
    ? ('Their target is about ' + cal + ' cal' + (pro > 0 ? ' and ' + pro + 'g protein' : '') + ' today.')
    : 'They have not set a calorie target, so size it sensibly for them rather than guessing a number at them.';
  const rule = gentle
    ? ' IMPORTANT: this person has numbers turned OFF and must never read one. Size the day to the target above, but do NOT write any calorie or macro figure in ANY text you return — describe portions in food terms (a palm of chicken, a fist of rice).'
    : '';
  return 'Full day of meals — exact food' + (gentle ? '' : ', calories, protein') + '. ' + target + rule;
}
function _goalDirRaw(){
  try{
    const v = String(ls('totry_calorie_goal_type') || '').toLowerCase();
    return (v && v !== 'manual') ? v : '';
  }catch(_){ return ''; }
}
function _goalDir(){
  return String(_goalDirRaw() || (ls('totry_tdee_data')||{}).goal || ls('totry_goal_intent') || 'maintain').toLowerCase();
}
// THE ED-SAFE FLOOR, in one place. It existed only inside goalAdjustedTarget(), and calcTDEE() — the
// primary, most-discoverable path, the "Calculate my targets" button — rolled its own targets table with
// no floor at all and SAVED the result. A 22-year-old woman at 48kg/158cm, sedentary, choosing "lose fat"
// got a persisted target of 936 cal/day (BMR 1196, TDEE 1436, minus 500), while the adaptive path would
// have clamped the same person to 1200. Two derivations of the same number, and the unsafe one was the
// one people actually reach. On an app for people rebuilding their relationship with food, that is not a
// rounding error — it is the app prescribing a deficit it explicitly promises never to prescribe.
function _calFloor(){
  try{ return (typeof userSex==='function' && userSex()==='female') ? 1200 : 1500; }catch(_){ return 1200; }
}
function goalAdjustedTarget(maintenance){
  const gi = _goalDir();
  let cal = maintenance, proPerKg = 1.8, label = 'maintenance', verb = 'holding steady';
  if(/lose|cut|lean|deficit|fat/.test(gi)){ cal = maintenance - 500; proPerKg = 2.2; label = 'fat-loss target'; verb = 'leaning down'; }
  else if(/gain|build|bulk|surplus|muscle/.test(gi)){ cal = maintenance + 300; proPerKg = 2.4; label = 'muscle-gain target'; verb = 'building'; }
  // ED-safe floor — never prescribe a reckless deficit. (see _calFloor)
  cal = Math.max(cal, _calFloor());
  return { cal: Math.round(cal), proPerKg, label, verb, isAdjusted: cal !== Math.round(maintenance) };
}
// ── CALORIE / CARB CYCLING (the Train×Nourish squeeze #1) ───────────────────────────────────────
// The one thing a logger-plus-tracker can do that neither alone can: keep the WEEKLY average exactly
// where the goal needs it, but move calories to where the body uses them — more carbs on training
// days, fewer on rest days. Protein stays flat (muscle is protected every day); only carbs (and thus
// calories) swing. It's pure, transparent arithmetic — no AI, nothing to be "wrong" about — and it's
// OPT-IN, because plenty of people (fasted trainers included) don't want it. Off → everything uses
// the flat base target, exactly as before.
function _dayFocus(dow){ try{ const s=(typeof getUserSplit==='function')?getUserSplit():[]; const d=s&&s[dow]; return d&&d.focus?String(d.focus).trim():''; }catch(_){ return ''; } }
function _isTrainingDay(dow){
  const f=_dayFocus(dow);
  if(f && !/^rest$/i.test(f)) return true;                       // the split says train
  try{ if((ls('totry_cal_events')||[]).some(e=>e&&e.type==='gym'&&e.day===dow)) return true; }catch(_){}  // a gym event
  return false;
}
function _isTrainingToday(){
  const dow=(new Date().getDay()+6)%7;
  if(_isTrainingDay(dow)) return true;
  // Already trained today counts, even if it wasn't planned.
  try{ const today=dayKeyOf(); if((typeof getUnifiedTraining==='function'?getUnifiedTraining():[]).some(t=>t.kind==='strength'&&t.ts&&dayKeyOf(t.ts)===today)) return true; }catch(_){}
  return false;
}
function _trainingDaysPerWeek(){
  let n=0; for(let d=0; d<7; d++){ if(_isTrainingDay(d)) n++; }
  if(n>0) return n;
  // No split/calendar signal — count distinct gym-event weekdays as a fallback.
  try{ const days=new Set(); (ls('totry_cal_events')||[]).forEach(e=>{ if(e&&e.type==='gym'&&e.day!=null) days.add(e.day); }); if(days.size) return days.size; }catch(_){}
  return 0; // unknown → caller disables cycling
}
// Transform a base daily target into today's cycled target. Returns null when cycling can't/shouldn't
// apply (disabled, or we can't tell training from rest days), so callers fall back to the base.
function cycledTarget(base){
  try{
    const cfg = ls('totry_cal_cycling') || {};
    if(!cfg.enabled || !base || !base.cal) return null;
    const T = _trainingDaysPerWeek();
    const R = 7 - T;
    if(T <= 0 || R <= 0) return null;                              // need both kinds of day to move calories between them
    const baseCarb = base.carb || 0;
    if(baseCarb < 40) return null;                                 // too little carb to meaningfully cycle (e.g. keto)
    const swingPct = cfg.mode === 'aggressive' ? 0.35 : 0.20;     // share of base carbs shifted onto training days
    const addG = Math.round(baseCarb * swingPct);                 // extra carbs on a training day
    const training = _isTrainingToday();
    const out = Object.assign({}, base);
    if(training){
      out.carb = baseCarb + addG;
      out.cal = (base.cal||0) + addG*4;
      out.cycleDay = 'training'; out.cycleDelta = addG;
    } else {
      const cutG = Math.round(addG * T / R);                       // pulled from each rest day to keep the weekly total
      // The clamp and the calorie subtraction have to agree. out.carb was floored at 30g while out.cal
      // still had the FULL cut taken off it, so the macro ring and the calorie goal described different
      // days: the carbs shown could not add up to the calories shown. Subtract what was actually removed.
      out.carb = Math.max(30, baseCarb - cutG);
      const _actualCut = baseCarb - out.carb;
      out.cal = (base.cal||0) - _actualCut*4;
      out.cycleDay = 'rest'; out.cycleDelta = -_actualCut;
    }
    // ED-safe floor — a rest day can never dip below a sane minimum.
    const floor = (typeof userSex==='function' && userSex()==='female') ? 1200 : 1500;
    if(out.cal < floor){ out.cal = floor; }
    out.cycled = true; out.trainingDaysPerWeek = T; out.baseCal = base.cal;
    return out;
  }catch(_){ return null; }
}
function setCalCycling(enabled, mode){
  const cfg = ls('totry_cal_cycling') || {};
  cfg.enabled = !!enabled; if(mode) cfg.mode = mode;
  ls('totry_cal_cycling', cfg);
  if(typeof syncToCloud==='function') syncToCloud();
  if(typeof renderNutritionLog==='function') renderNutritionLog();
  if(typeof haptic==='function') haptic('tap');
  if(enabled && typeof showToast==='function'){
    const T=_trainingDaysPerWeek();
    showToast(mode==='aggressive'?'Cycling on · bigger swing':'Cycling on', T>0?('Carbs shift onto your '+T+' training day'+(T===1?'':'s')+'. Same weekly total.'):'Set your weekly split so I know your training days.');
  }
}
// The opt-in control. Explains the idea plainly, shows the T/R split it will use, and only offers to
// turn on once it can actually tell training from rest days (so it never silently does nothing).
function renderCyclingSetup(){
  const box=document.getElementById('cal-cycling-setup'); if(!box) return;
  const cfg=ls('totry_cal_cycling')||{};
  const on=!!cfg.enabled;
  const mode=cfg.mode||'moderate';
  const T=_trainingDaysPerWeek(); const R=7-T;
  const canCycle = T>0 && R>0;
  let body;
  if(!canCycle && !on){
    body='<div style="font-size:var(--t-cap);color:var(--tx3);line-height:1.5;margin-top:8px">Set your <span class="tlink" onclick="go(\'train\')">weekly training split</span> and I can shift carbs onto your training days automatically.</div>';
  } else {
    const modeBtn=(m,lbl,sub)=>'<button onclick="setCalCycling(true,\''+m+'\')" style="flex:1;text-align:left;padding:9px 11px;border-radius:var(--rs);border:1px solid '+((on&&mode===m)?'var(--go-bd)':'var(--bd)')+';background:'+((on&&mode===m)?'var(--go-bg)':'transparent')+';color:'+((on&&mode===m)?'var(--go)':'var(--tx2)')+';cursor:pointer;font-family:var(--font-text)"><div style="font-size:var(--t-sm);font-weight:600">'+lbl+'</div><div style="font-size:var(--t-mini);color:var(--tx3);margin-top:1px">'+sub+'</div></button>';
    body='<div style="font-size:var(--t-cap);color:var(--tx3);line-height:1.5;margin:8px 0 10px">'+(canCycle?('Using your split: <b style="color:var(--tx2)">'+T+' training</b> · <b style="color:var(--tx2)">'+R+' rest</b> days. Same weekly total, redistributed.'):'Set a training split so I know your days.')+'</div>'+
      (canCycle?('<div style="display:flex;gap:8px;margin-bottom:8px">'+modeBtn('moderate','Moderate','±20% carbs')+modeBtn('aggressive','Aggressive','±35% carbs')+'</div>'):'')+
      (on?'<button onclick="setCalCycling(false)" style="width:100%;background:none;color:var(--tx3);border-radius:var(--rs);padding:8px;font-size:var(--t-cap);cursor:pointer;background:var(--fill2)">Turn cycling off</button>':'');
  }
  box.innerHTML=
    '<div class="card" style="background:var(--bg2)">'+
      '<div style="display:flex;justify-content:space-between;align-items:center">'+
        '<div><div class="card-hd" style="margin-bottom:2px">'+svgIcon("repeat",14)+' Calorie cycling'+(on?' <span style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--go)">ON</span>':'')+'</div>'+
          '<div style="font-size:var(--t-cap);color:var(--tx3)">More carbs on training days, fewer on rest</div></div>'+
        (on?'':'<button class="btn" style="width:auto;padding:7px 13px;font-size:var(--t-sm);background:var(--go);color:var(--on-tint);border:none" onclick="'+(canCycle?'setCalCycling(true,\'moderate\')':'go(\'train\')')+'">'+(canCycle?'Turn on':'Set split')+'</button>')+
      '</div>'+
      body+
    '</div>';
}
// The at-a-glance "today is a training/rest day" badge on the food log — so the shifted number never
// looks like a mistake. Silent when cycling is off.
function renderCycleBadge(cyc){
  const box=document.getElementById('nut-cycle-badge'); if(!box) return;
  if(!cyc || !cyc.cycled){ box.innerHTML=''; return; }
  const training = cyc.cycleDay==='training';
  const col = training ? 'var(--go)' : 'var(--tx3)';
  const bg = training ? 'var(--go-bg)' : 'var(--bg3)';
  const bd = training ? 'var(--go-bd)' : 'var(--bd)';
  const deltaTxt = cyc.cycleDelta>0 ? ('+'+cyc.cycleDelta+'g carbs today') : (cyc.cycleDelta<0 ? (cyc.cycleDelta+'g carbs today') : 'baseline');
  box.innerHTML =
    '<div style="display:flex;align-items:center;gap:10px;background:'+bg+';border:1px solid '+bd+';border-radius:var(--rm);padding:11px 14px;margin-bottom:14px">'+
      '<span style="color:'+col+';display:flex;align-items:center">'+(training?svgIcon("flame",18):svgIcon("moon",18))+'</span>'+
      '<div style="flex:1;min-width:0">'+
        '<div style="font-size:var(--t-base);color:var(--tx);font-weight:600">'+(training?'Training day':'Rest day')+' <span style="font-family:var(--font-text);font-size:var(--t-cap);color:'+col+';font-weight:400">· '+deltaTxt+'</span></div>'+
        '<div style="font-size:var(--t-cap);color:var(--tx3);line-height:1.4;margin-top:1px">Carbs shifted to match your day — protein held, weekly total unchanged.</div>'+
      '</div>'+
    '</div>';
}
function setCalGoalFromTDEE(tdee){
  // tdee = the learned MAINTENANCE. Turn it into the goal-appropriate daily target first, then build
  // a full protein-protected macro target from that (not a bare calorie swap that leaves carbs/fat
  // stale). Protein scales up on a cut to spare muscle, per the goal.
  const adj = goalAdjustedTarget(tdee);
  const goals = macrosForCalories(adj.cal, { proPerKg: adj.proPerKg });
  goals._ts = Date.now();
  ls('totry_nut_goals', goals);
  ls('totry_nut_macros', goals);
  if(typeof syncToCloud==='function') syncToCloud();
  haptic('success');
  const msg = adj.isAdjusted
    ? 'Maintenance ~' + tdee.toLocaleString() + ' → your ' + adj.label + ' ' + adj.cal.toLocaleString() + ' cal · ' + goals.pro + 'g protein.'
    : 'Maintenance set to ' + tdee.toLocaleString() + ' cal · ' + goals.pro + 'g protein held firm.';
  showToast('Goal updated ✓', msg);
  if(typeof prefillNutGoals==='function') prefillNutGoals();
  if(typeof renderNutSetupNudge==='function') renderNutSetupNudge(); // hide "starter numbers" instantly — the save took
  if(typeof renderAdaptiveTDEE==='function') try{ renderAdaptiveTDEE(); }catch(_){}
  renderNutritionLog();
}

// Warmup ramp calculator: from your top working weight, the standard pyramid —
// bar/light ×10, 40%×8, 60%×5, 80%×2-3 — so you arrive at the work set primed, not fried.
async function openWarmupCalc(){
  const w = parseFloat(await askText('Top working weight today', 'In kilograms.', {type:'number', confirmLabel:'Build the warm-up', value: ls('totry_last_warmup_target')||''}));
  if(!w || isNaN(w) || w <= 0) return;
  ls('totry_last_warmup_target', w);
  const r5 = x => Math.max(20, Math.round(x/2.5)*2.5); // round to 2.5kg, never below the bar
  const ramp = [
    {pct:'Bar / light', wt: w>=60 ? 20 : r5(w*0.3), reps:'×10'},
    {pct:'40%', wt:r5(w*0.4), reps:'×8'},
    {pct:'60%', wt:r5(w*0.6), reps:'×5'},
    {pct:'80%', wt:r5(w*0.8), reps:'×2–3'}
  ];
  const m=document.createElement('div');
  m.className='modal-bg open';
  m.style.alignItems='center';
  m.innerHTML='<div class="modal">'+
    '<div class="modal-handle"></div>'+
    '<h3>Warmup ramp → '+w+'kg</h3>'+
    '<div class="modal-sub">Rest ~45–60s between warmup sets.</div>'+
    ramp.map(s=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 4px;border-bottom:1px solid var(--bd)">'+
      '<span style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3)">'+s.pct+'</span>'+
      '<span style="font-size:var(--t-base);color:var(--tx)">'+wFmt(s.wt)+' <span style="color:var(--tx3);font-size:var(--t-sm)">'+s.reps+'</span></span>'+
    '</div>').join('')+
    '<button class="btn primary" onclick="closeModal(this)" style="margin-top:14px">Got it</button>'+
    '</div>';
  document.body.appendChild(m);
  haptic('tap');
}

// ── THE HANDOFF ──
// SOUL-ARCHITECTURE, GROW: "make them FEEL like one loop — each hands off to the next with a line of
// meaning." Three cards in a grid are three tabs. A line under each saying what it just earned the
// NEXT one is a loop: you trained, so you are owed this fuel, and here is what your body did with it.
//
// Deterministic only — every number below is counted from what the person actually logged, never
// estimated and never asked of a model. A line is written ONLY when it is true; an empty card says
// nothing rather than something encouraging, because a handoff that is invented is worse than none.
// Same 7-day window as renderBodySystemReport, so the hub and the card can never disagree.
function renderGrowHandoffs(){
  const set = (id, text) => {
    const el = document.getElementById(id);
    if(!el) return;
    if(text){ el.textContent = text; el.classList.add('on'); }
    else { el.textContent = ''; el.classList.remove('on'); }
  };
  try{
    const now = Date.now(), W = 7*86400000;
    const inWeek = t => { const x = new Date(t).getTime(); return x > now - W && x <= now; };

    // TRAIN → what it earned
    // A RUN IS TRAINING — and getUnifiedTraining is the reader that knows it, merging Strava and
    // de-duplicating the Hevy copies. Reading totry_workouts directly meant a runner whose whole week
    // is Strava saw this handoff blank while Home said "3 session(s) this wk".
    // AND DO NOT UNWRAP TO .raw. A Strava activity's raw row carries `date`, not `ts` — that is the
    // whole reason getUnifiedTraining normalises it — so `.map(t => t.raw || t)` handed the filter
    // below rows with no `ts` and every run was dropped on the very line meant to include it. The
    // unified row already has ts, volume, durationMin and calories, which is everything wanted here.
    const ws = ((typeof getUnifiedTraining === 'function')
      ? getUnifiedTraining()
      : (ls('totry_workouts')||[])).filter(w => w && w.ts && inWeek(w.ts));
    // w.calories is set by Strava and Apple Health imports and by nothing else — a strength session
    // logged in THIS app stores durationMin and no calories, so this summed to 0 and the handoff fell
    // back to "fuel what you earned" with no figure, for exactly the people using our own logger.
    // _burnForWorkout is the burn ledger's own function and handles both: logged calories where they
    // exist, an honest ~6 kcal/min from duration where they do not. Same shape as the PR bug.
    const burned = Math.round(ws.reduce((a,w) => a +
      ((typeof _burnForWorkout === 'function') ? _burnForWorkout(w) : (Number(w.calories)||0)), 0));
    let trainLine = '';
    if(ws.length){
      const n = ws.length + (ws.length === 1 ? ' session' : ' sessions');
      // …but not to someone who turned the numbers off. Gentle mode exists for the person for whom
      // counting IS the problem, and it promises "no numbers to fight with"; the wordless form of this
      // line says the same true thing and keeps the handoff.
      const _gentle = (typeof nutGentle==='function') && nutGentle();
      // NO TYPED ARROW BESIDE THE SYSTEM CHEVRON. These three lines are row SUBTITLES in an inset
      // grouped list, and every one of them ended in " \u2192 do the next thing" \u2014 so the arrow landed
      // ~30pt left of the row's own chevron and the instruction wrapped alone onto a second line.
      // Two arrows in one row, one of them hand-painted. A Settings row states its value and lets
      // the chevron say "this goes somewhere"; the handoff is the order of the rows and what each
      // line is ABOUT, not a glyph that imitates the one the component already draws.
      trainLine = (burned > 0 && !_gentle)
        ? n + ' this week \u2014 about ' + burned.toLocaleString() + ' cal earned'
        : n + ' this week';
    }
    set('hand-train', trainLine);

    // NOURISH → what came back in, and whether the protein matched the training
    const log = ls('totry_nutlog') || {};
    const days = {};
    Object.keys(log).forEach(k => (log[k]||[]).forEach(e => {
      if(!e || !e.ts || !inWeek(e.ts)) return;
      const d = days[k] = days[k] || { cal:0, pro:0, t:0 };
      d.cal += Number(e.cal)||0; d.pro += Number(e.pro)||0;
      const t = new Date(e.ts).getTime();
      if(!isNaN(t) && t > d.t) d.t = t;                // newest entry stamps the day, for the sort above
    }));
    // Cap at 7. The keys are en-AU date strings and the window is a rolling 168 hours, so a person
    // who logs late one night and early the next morning can have EIGHT distinct day-keys inside it —
    // and the app told a consistent logger "8 of 7 days fuelled", which is the kind of sentence that
    // makes someone stop believing every other number on the screen.
    // Cap at 7, but keep the SEVEN MOST RECENT. A rolling 168-hour window can hold eight en-AU day
    // keys, so the count had to be capped — but slice(0,7) takes them in object insertion order,
    // which dropped whichever key was inserted last. That was usually TODAY: the protein average
    // silently excluded the food the person had just logged, which is the one number they came to
    // check. Sort by the day's own timestamp and keep the newest seven.
    const logged = Object.keys(days).filter(k => days[k].cal > 0)
      .sort((a, b) => (days[b].t || 0) - (days[a].t || 0))
      .slice(0, 7);
    let nourishLine = '';
    if(logged.length){
      const avgPro = Math.round(logged.reduce((a,k) => a + days[k].pro, 0) / logged.length);
      // …and the gram target 16px under the line that was just gated. Fixing the train handoff and
      // leaving this one meant the card still handed a numbers-off person a protein figure, on the
      // same card, in the same glance — which the app's own note calls worse than no promise at all.
      const _gentleN = (typeof nutGentle==='function') && nutGentle();
      nourishLine = logged.length + ' of 7 days fuelled'
        + ((avgPro > 0 && !_gentleN) ? ' \u00b7 ' + avgPro + 'g protein a day' : '');
    } else if(ws.length){
      // trained but never logged a meal: the loop is broken at this exact link, and saying so is the
      // most useful thing this line can do
      nourishLine = 'You trained, but nothing logged to fuel it';
    }
    set('hand-nourish', nourishLine);

    // TRACK → what the body actually did, which is the only honest verdict on the two above
    const body = (ls('totry_body')||[]).filter(e => e && Number(e.weight) > 0)
      .sort((a,b) => new Date(a.ts||a.date) - new Date(b.ts||b.date));
    let trackLine = '';
    // NOTHING ON THE SCALE THIS WEEK IS AN ANSWER. `older` takes every entry more than seven days
    // back — so for a person who has not weighed in since, that set INCLUDES the newest entry and
    // `from` and `to` become the same reading. diff 0, span 0, and the branch below announced "Two
    // weigh-ins, hours apart" for two readings fifty days apart, while the card underneath printed
    // "0KG WK" and "the scale says +0kg — your data disagrees". A fabricated zero, twice, and the same
    // zero went to the AI through __weekReadCtx. Say the truth: there is nothing to read yet.
    const recent = body.filter(e => new Date(e.ts||e.date).getTime() > now - W);
    if(body.length >= 2 && !recent.length){
      trackLine = 'No weigh-in this week \u2014 step on the scale and this line can tell you something';
    } else if(body.length >= 2){
      const older = body.filter(e => new Date(e.ts||e.date).getTime() <= now - W);
      const from = older.length ? Number(older[older.length-1].weight) : Number(body[0].weight);
      const to = Number(body[body.length-1].weight);
      // ONE NUMBER, TWICE. This line and the card 68px below it are both on screen at once and both
      // answer "what did the week do" — and they disagreed, because this differenced two RAW readings
      // while the card differenced two SMOOTHED ones: "-2.9kg over the week" directly above "-0.7KG
      // WK", and -1.5lb above -1.3LB for a pounds user. A single reading can move a kilo on water
      // alone, which is exactly why the card smooths; the hub now asks the same question the same way,
      // and falls back to the raw pair only when there is not enough history to smooth.
      const _tNow  = (typeof getTrendWeight === 'function') ? getTrendWeight(body) : null;
      const _tPrev = (typeof getTrendWeight === 'function' && older.length) ? getTrendWeight(older) : null;
      const diff = (_tNow != null && _tPrev != null)
        ? Math.round((_tNow - _tPrev) * 10) / 10
        : Math.round((to - from) * 10) / 10;
      const unit = (typeof wDelta === 'function') ? wDelta(diff, { zero:'steady' }) : (diff + 'kg');
      // "Over the week" has to actually BE over a week. When there is no weigh-in older than seven
      // days this compared the first and last of a much shorter span — two readings on the same
      // morning became "+0.4kg over the week", which is a scale fluctuation reported as a trend and
      // is exactly the false mechanism this app refuses elsewhere. Say the real span, or say nothing.
      const fromT = new Date((older.length ? older[older.length-1] : body[0]).ts || (older.length ? older[older.length-1] : body[0]).date).getTime();
      const toT   = new Date(body[body.length-1].ts || body[body.length-1].date).getTime();
      const spanDays = Math.round((toT - fromT) / 86400000);
      if(spanDays < 2){
        trackLine = 'Two weigh-ins, hours apart \u2014 give it a few days before it means anything';
      } else {
        // I fixed the SHORT side and left the long one: >= 6 days meant "over the week" whether the
        // gap was seven days or ninety-six. Telling someone their three months of work happened "over
        // the week" is the same error in the other direction, and it makes the number meaningless.
        const span = spanDays <= 8 ? 'over the week'
                   : spanDays <= 45 ? 'over ' + Math.round(spanDays / 7) + ' weeks'
                   : 'over ' + Math.round(spanDays / 30) + ' months';
        // ATTRIBUTE IT TO WHAT ACTUALLY HAPPENED. This credited "the training and the fuel" whatever the
        // week held — including to someone with zero workouts and zero meals logged, whose Train and
        // Nourish handoffs directly above were both EMPTY, and to the runner whose training the app
        // could not see at all. Naming a cause the app has no evidence for is the false mechanism this
        // card exists to avoid. Name the fronts with data; with neither, state the change and stop.
        // PRESENCE IS NOT EVIDENCE. The previous fix covered the ZERO case and left the one-day case,
        // so a single logged day credited a two-week weight change to "the fuel" \u2014 and the Nourish row
        // directly above said "1 of 7 days fuelled" in the same glance. A person reads both lines at
        // once and the app contradicts itself. Ask for enough of a week to mean something: four days
        // of food is the app's own confidence bar (lowConf = daysLogged < 4, in the card below), and
        // two sessions is a week of training rather than an outing. Under that, state the change and
        // stop \u2014 which is what this block's own note has said all along.
        const _did = [];
        if(ws.length >= 2) _did.push('the training');
        if(logged.length >= 4) _did.push('the fuel');
        const _cause = _did.length ? ' \u2014 that is what ' + _did.join(' and ') + ' did' : '';
        trackLine = diff === 0 ? 'Holding steady ' + span + _cause
                               : unit + ' ' + span + _cause;
      }
    } else if(body.length === 1){
      trackLine = 'One weigh-in so far \u2014 one more and the trend starts';
    } else if(ws.length || logged.length){
      trackLine = 'Nothing weighed yet \u2014 this is where the work shows up';
    }
    set('hand-track', trackLine);

    // AND THE SAME SENTENCES, INSIDE THE FRONTS THEY DESCRIBE. One computation, several mount
    // points -- the shape renderLifeWoven(boxId) already uses -- so the hub's thread and the
    // front's thread cannot drift apart. Each front points at the NEXT one in the chain
    // SOUL-ARCHITECTURE names (Train -> fuel it -> Nourish -> see what it did -> Track), carries
    // that front's own measured line as its subtitle, and renders nothing at all when the line is
    // empty, because a thread with no evidence behind it is just another button.
    const thread = function(hostId, toTab, title, line, icon){
      const host = document.getElementById(hostId);
      if(!host) return;
      if(!line){ host.innerHTML = ''; return; }
      host.innerHTML = (typeof iosList === 'function' && typeof iosRow === 'function')
        ? iosList([ iosRow({ title: title, sub: line, icon: icon, tone: 'blue', onclick: "go('" + toTab + "')" }) ])
        : '';
    };
    thread('thread-train', 'nourish', 'Fuel what you earned', nourishLine, 'flame');
    thread('thread-nourish', 'track', 'See what it did', trackLine, 'scale');
  }catch(_){ }
}

// ── YOUR BODY, ONE SYSTEM ──
// The unifier: Train + Nourish + Track are one loop — you train, you fuel it, your body
// changes, which reveals your real burn, which tunes your targets. This card shows the
// whole loop for the last 7 days in one glance, with a Coach hand-off to make sense of it.
function renderBodySystemReport(){
  // This card renders on the GROW hub, not only in Nourish \u2014 which is why the gentle-mode promise
  // ("this person does not see calorie or macro figures") was being kept on one tab and broken on
  // another. Read it once, here, and let every figure below ask.
  const _gentleCard = (typeof nutGentle === 'function') && nutGentle();
  const containers = ['body-system-report-grow'].map(id=>document.getElementById(id)).filter(Boolean);
  if(!containers.length) return;
  const now = Date.now(), W = 7*86400000;
  const stat = (val,lbl,color)=>'<div style="background:var(--bg3);border-radius:var(--rs);padding:10px;text-align:center"><div style="font-family:var(--font-text);font-size:var(--t-base);color:'+(color||'var(--tx)')+'">'+val+'</div><div style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--tx3);text-transform:uppercase;letter-spacing:.045em;margin-top:2px">'+lbl+'</div></div>';
  const arrow = (cur,prev)=> (prev==null||cur==null||prev===0) ? '' : (cur>prev*1.03?' <span style="color:var(--gr)">\u2191</span>':cur<prev*0.97?' <span style="color:var(--re)">\u2193</span>':' <span style="color:var(--tx3)">\u2192</span>');
  const inWin=(t,a,b)=>{const x=new Date(t).getTime();return x>now-a&&x<=now-b;};

  // TRAIN: this week vs last week, plus intensity (RPE 9+ share)
  // Same reader as the handoff above, for the same reason: "0 WORKOUTS / No volume logged" sat one tap
  // from "3 session(s) this wk", and tapping "Deeper read from Coach" sent the model "Training: 0
  // workouts, 0kg volume" inside the same request whose system context said three sessions — the app
  // handing the AI two contradictory answers about the same week.
  // Unified rows, NOT their .raw — a Strava row's raw form has `date` and no `ts`, so unwrapping
  // dropped every run at the filter. `.raw` is used only for the RPE walk below, which needs the
  // real set objects; the unified row's own `exercises` is a COUNT.
  const ws=((typeof getUnifiedTraining === 'function')
    ? getUnifiedTraining()
    : (ls('totry_workouts')||[])).filter(w=>w&&w.ts);
  const wk=ws.filter(w=>inWin(w.ts,W,0)), pw=ws.filter(w=>inWin(w.ts,2*W,W));
  const wCount=wk.length, wVol=Math.round(wk.reduce((a,w)=>a+(w.volume||0),0));
  const pCount=pw.length, pVol=Math.round(pw.reduce((a,w)=>a+(w.volume||0),0));
  let hard=0, totSets=0;
  wk.forEach(w=>(((w.raw&&w.raw.exercises)||w.exercises||[])).forEach(ex=>((ex&&ex.sets)||[]).forEach(x=>{ if(x){ totSets++; const r=parseFloat(x.rpe); if(r>=9) hard++; } })));
  const intense = totSets>=8 && (hard/totSets)>0.4;

  // NOURISH: per-day sums, this week + previous
  const log=ls('totry_nutlog')||{};
  const day={}, pday={};
  // THE KEY IS THE DAY. totry_nutlog is an OBJECT keyed by the person's own local date — the same
  // en-AU key the diary, the ring and computeAdaptiveTDEE all use — and this threw that key away with
  // Object.values(), then rebuilt a day from `e.date || ts.slice(0,10)`. No writer sets `.date` on a
  // nutlog entry, so it was always the first ten characters of the UTC stamp: east of UTC every meal
  // logged after 10am local lands on the NEXT calendar day, and one day of eating is split across two.
  // Measured on one store, same seven days: UTC read "2,200 avg cal/day, protein 1.7g/kg" and
  // Australia/Sydney read "2,043 ↓, 1.58g/kg" off the same rows — and the two disagreed with
  // getLifeState() (2200) and with the card's own TDEE input, so the card contradicted itself and then
  // issued a different "one adjustment" depending on the reader's timezone.
  Object.entries(log).forEach(([dayKey, es])=>{ (es||[]).forEach(e=>{ if(!e||!e.ts) return;
    if(inWin(e.ts,W,0)){ (day[dayKey]=day[dayKey]||{c:0,p:0}); day[dayKey].c+=e.cal||0; day[dayKey].p+=e.pro||0; }
    else if(inWin(e.ts,2*W,W)){ (pday[dayKey]=pday[dayKey]||{c:0}); pday[dayKey].c+=e.cal||0; } }); });
  // "8/7 DAYS". The window above is 7 x 24 HOURS by timestamp, but the buckets are LOCAL CALENDAR
  // days — so a window that opens mid-afternoon eight days ago catches that evening's meals and
  // today's, and a person who logs dinner every night is told they logged 8 of 7 days. Keep the
  // window for the totals and bound the DAY COUNT to the seven calendar days it claims to describe.
  const _last7 = (function(){
    const out = {};
    for(let i=0;i<7;i++){
      const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-i);
      out[dayKeyOf(d)] = true;
    }
    return out;
  })();
  const dks=Object.keys(day).filter(k=>day[k].c>0 && _last7[k]);
  const daysLogged=dks.length;
  const avgCal=daysLogged?Math.round(dks.reduce((a,k)=>a+day[k].c,0)/daysLogged):null;
  const avgPro=daysLogged?Math.round(dks.reduce((a,k)=>a+day[k].p,0)/daysLogged):null;
  const pdk=Object.keys(pday).filter(k=>pday[k].c>0);
  const pAvgCal=pdk.length?Math.round(pdk.reduce((a,k)=>a+pday[k].c,0)/pdk.length):null;

  // TRACK: trend now vs trend a week ago + weigh-in count
  const body=(ls('totry_body')||[]).filter(e=>e&&e.weight>0).sort((a,b)=>new Date(a.ts)-new Date(b.ts));
  const trend=(typeof getTrendWeight==='function'&&body.length)?getTrendWeight(body):null;
  const wAgo=body.filter(e=>new Date(e.ts).getTime()<=now-W);
  const trendPrev=(typeof getTrendWeight==='function'&&wAgo.length)?getTrendWeight(wAgo):null;
  // wAgo is "everything older than a week". With no weigh-in SINCE, that is the whole set — so trend
  // and trendPrev were computed from identical data and weekChange came out a confident 0.0. The card
  // then printed "0KG WK" and "the scale says +0kg — your data disagrees", and sent that same zero to
  // the AI through __weekReadCtx. A week with nothing on the scale has no change to report.
  const _weighedThisWeek = wAgo.length < body.length;
  // PER WEEK. The older reading can be a month back, and a month's change is not a week's: everything
  // below compares this with a weekly goal and a weekly energy balance.
  const _at=e=>new Date(e.ts||e.date).getTime();
  const _spanD=(wAgo.length&&body.length)?(_at(body[body.length-1])-_at(wAgo[wAgo.length-1]))/86400000:0;
  const weekChange=(trend!=null&&trendPrev!=null&&_weighedThisWeek)?Math.round((trend-trendPrev)*(7/Math.max(7,_spanD))*10)/10:null;
  const weighIns=body.filter(e=>inWin(e.ts,W,0)).length;

  const domains=(wCount>0?1:0)+(daysLogged>=2?1:0)+(body.length>=2?1:0);
  if(domains<2){
    // A LABEL, AND THE ROLES THE CARD ALREADY HAS. "Your body, one system" was a four-word comma
    // phrase where a one-to-three-word label goes, and both of its inline declarations were dead:
    // .eyebrow paints itself --tx2 !important, so color:var(--go) rendered grey, and .card .eyebrow
    // sets its own margin. Under it, a 15px paragraph hand-set to line-height:1.65 \u2014 25pt of leading
    // against the 20pt of the row subtitles 40px above it, same size, same ink, visibly looser.
    // .card-body is that role at the standard 15/1.45; .flush because it is the card's last line.
    const preview='<div class="eyebrow">One system</div>'+
      '<div class="card-body flush">Train, Nourish and Track feed one loop. Log a workout, a couple of days of food, and a weigh-in \u2014 this becomes your weekly verdict: is it working, and the one thing to change.</div>'+
      // The three buttons that were here — "Log a workout", "Log a meal", "Log a weigh-in" —
      // went to exactly the same places as the three hub cards sitting directly above this card.
      // Six ways into three destinations, stacked. The card's job is to explain that they are one
      // loop; the hub is the way in, and the handoff lines under each card now say what is next.
      '';
    containers.forEach(b=>{b.style.display='block';b.innerHTML=preview;});
    return;
  }

  // GOAL INTENT \u2014 the loop judges itself against where you say you're going
  const goal=ls('totry_body_goal');
  let goalRow='';
  if(!goal){
    goalRow='<div style="font-size:var(--t-sm);color:var(--tx2);margin-bottom:8px">What are you aiming for? One tap \u2014 the loop will judge itself against it.</div>'+
      '<div style="display:flex;gap:6px;margin-bottom:10px">'+
      '<button class="btn" style="flex:1;font-size:var(--t-sm);background:var(--bg3)" onclick="setBodyGoal(\'cut\')">Cut \u2212'+wFmt(0.5,{bare:true})+wUnit()+'/wk</button>'+
      '<button class="btn" style="flex:1;font-size:var(--t-sm);background:var(--bg3)" onclick="setBodyGoal(\'maintain\')">Maintain</button>'+
      '<button class="btn" style="flex:1;font-size:var(--t-sm);background:var(--bg3)" onclick="setBodyGoal(\'build\')">Build +'+wFmt(0.25,{bare:true})+wUnit()+'/wk</button>'+
      '</div>';
  }

  const lowConf = daysLogged<4;
  const gkg = (avgPro&&trend)?Math.round(avgPro/trend*100)/100:null;
  const tdeeR = (typeof computeAdaptiveTDEE==='function')?computeAdaptiveTDEE():null;

  // ENERGY-BALANCE VERDICT (MacroFactor's deepest idea, in one honest sentence)
  let verdict='';
  if(lowConf){ verdict='<span style="color:var(--tx3)">Low confidence \u2014 only '+daysLogged+' day'+(daysLogged===1?'':'s')+' of food logged. Log most days and this becomes a real verdict.</span>'; }
  else if(tdeeR&&weekChange!=null){
    const bal=Math.round((avgCal!=null?avgCal:tdeeR.avgIntake)-tdeeR.tdee);
    const exp=Math.round(bal*7/7700*100)/100;
    const agree=Math.abs(exp-weekChange)<=0.35;
    // NUMBERS OFF REACHES THE VERDICT TOO. The tile above was gated and this sentence beside it was not,
    // so the person who turned calories off read "Eating ~-520 cal/day vs your real burn" on the Grow
    // hub. Under gentle mode the verdict says the one thing it is for -- whether intake and the scale
    // agree -- with no calorie figure and no expectation derived from one.
    verdict = _gentleCard
      ? 'What you are eating and what the scale is doing '+(agree?'<span style="color:var(--gr)">line up \u2713</span>':'<span style="color:var(--go)">do not line up yet \u2014 keep logging tight</span>')+'.'
      : 'Eating ~'+(bal>=0?'+':'')+bal+' cal/day vs your real burn \u2192 expect '+(exp>=0?'+':'')+wFmt(exp)+'/wk; the scale says '+(weekChange>=0?'+':'')+wFmt(weekChange)+' \u2014 your data '+(agree?'<span style="color:var(--gr)">agrees \u2713</span>':'<span style="color:var(--go)">disagrees \u2014 keep logging tight</span>')+'.';
    if(goal){
      const tgt=goal.rate||0;
      const onPace=Math.abs(weekChange-tgt)<=0.25;
      // The stat row at the top of this same card is already in the person's unit; this clause and the
      // three buttons below were the last kilograms left on it, so a pounds user read "182.5lb /
      // -1.3LB WK" and then "Goal cut (-0.5kg/wk)" in the same box.
      verdict+=' Goal <b>'+goal.mode+'</b> ('+(tgt>=0?'+':'')+wFmt(tgt)+'/wk): '+(onPace?'<span style="color:var(--gr)">on pace \u2713</span>':'<span style="color:var(--go)">off pace</span>')+'.';
    }
  } else { verdict='<span style="color:var(--tx3)">~3 weeks of weight + food unlocks the energy-balance verdict \u2014 keep logging.</span>'; }

  // ONE COMPUTED ADJUSTMENT \u2014 weakest link wins (rule-based, costs nothing)
  let adjust='Hold the line \u2014 keep doing exactly this for another week.';
  // A CARD MUST NOT CONTRADICT ITSELF FOUR LINES APART. lowConf guarded exactly one branch of this
  // cascade, so a week with 0 days of food logged fell through to the default and read "Low confidence
  // — only 0 days of food logged" above "THIS WEEK'S ONE ADJUSTMENT: Hold the line — keep doing exactly
  // this for another week." There is nothing to hold and nothing to keep doing; the gap IS the
  // adjustment, and it outranks the others because every one of them is computed from the days that
  // were not logged.
  // BUT A GAP IN FOOD DATA CANNOT INVALIDATE A READING OF THEIR TRAINING. Putting lowConf at the HEAD
  // of this cascade fixed one absurdity and created another: it outranked the three adjustments that
  // have nothing to do with food. Someone training four times a week, logging food on three days,
  // whose lifting volume just fell from 12,000kg to 6,000kg, read the low-confidence sentence twice —
  // once as the verdict and again in the gold box headed THIS WEEK'S ONE ADJUSTMENT — and lost "Volume
  // cliff: 6,000kg vs 12,000kg last week — protect the floor", the one actionable, evidence-backed
  // instruction the card had. The food-derived branches still defer to lowConf, because they are
  // computed from the days that were not logged. The others no longer do, and lowConf still catches
  // the case it was added for: it now sits where 'Hold the line' used to, so nobody with nothing
  // logged is told to keep doing exactly this.
  if(pVol>0&&wVol<pVol*0.7) adjust='Volume cliff: '+wVol.toLocaleString()+'kg vs '+pVol.toLocaleString()+'kg last week \u2014 protect the floor: even two short sessions count.';
  else if(intense) adjust=Math.round(hard/totSets*100)+'% of your sets hit RPE 9\u201310 \u2014 strong week; plan a lighter day before your body plans it for you.';
  // Under gentle mode the same two adjustments are said without a figure. The instruction is the
  // point; the number was never the point.
  else if(_gentleCard&&!lowConf&&goal&&goal.mode!=='maintain'&&gkg!=null&&gkg<1.6) adjust='Protein is running low for what you are asking of your body \u2014 add a solid source to one more meal a day.';
  else if(_gentleCard&&!lowConf&&goal&&goal.mode==='cut'&&tdeeR&&avgCal!=null&&(avgCal-tdeeR.tdee)>0) adjust='You are eating a little above what this goal needs \u2014 nothing dramatic, just slightly smaller portions at the meal you least look forward to.';
  else if(!lowConf&&goal&&goal.mode!=='maintain'&&gkg!=null&&gkg<1.6) adjust='Protein is '+gkg+'g/kg \u2014 push toward 1.6\u20132.2 (\u2248'+Math.round((trend||80)*1.8)+'g/day). Highest-leverage fix this week.';
  else if(!lowConf&&goal&&goal.mode==='cut'&&tdeeR&&avgCal!=null&&(avgCal-tdeeR.tdee)>0) adjust='You\'re cutting but eating ~'+Math.round(avgCal-tdeeR.tdee)+' above your real burn \u2014 trim ~250/day and re-check next week.';
  else if(weighIns<2) adjust='Only '+weighIns+' weigh-in'+(weighIns===1?'':'s')+' this week \u2014 2\u20133 quick morning weigh-ins make the trend trustworthy.';
  else if(lowConf) adjust='Only '+daysLogged+' day'+(daysLogged===1?'':'s')+' of food logged this week \u2014 log most days and the rest of this card becomes a real verdict.';

  const html='<div class="eyebrow">Your body \u00b7 last 7 days'+(lowConf?' \u00b7 <span style="color:var(--tx3)">low data</span>':'')+'</div>'+
    goalRow+
    // minmax(0,1fr), not 1fr: a bare 1fr is minmax(AUTO,1fr), so a column whose longest unbreakable
    // word exceeds its share grows and takes the width from its siblings. Measured at 320pt after
    // the labels went to 13px: 97 / 80 / 75px instead of equal thirds, with the trend label broken
    // across two lines. 320pt is what iOS Display Zoom produces on a 393pt phone.
    '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px">'+
    stat(wCount+arrow(wCount,pCount),'workout'+(wCount===1?'':'s'),wCount>0?'var(--go)':'var(--tx3)')+
    // GENTLE MODE REACHES THIS CARD TOO. The promise is "this person does not see calorie or macro
    // figures", and it was kept on the Nourish tab and nowhere else — this card renders on GROW, so
    // a woman who turned numbers off read "1,076 AVG CAL/DAY" on the hub. Same data, said as shape:
    // how many days she actually fuelled, which is the thing the card is really telling her.
    (_gentleCard
      // 'days fuelled' not 'fuelled' was the GENTLE arm of this ternary, and v644b shortened only
      // the arm beside it ('avg cal/day' -> 'cal/day') when raising these labels to the 13px floor.
      // So at 13px/.045em the middle tile wrapped to two lines for exactly the person who turned the
      // numbers off, and the row grew to match — a wrapping caps label, which craft-audit fails
      // builds over, invisible to it because its seed is not in gentle mode. The value already says
      // '/7', so the word 'days' was carrying nothing the tile did not already show.
      ? stat((daysLogged!=null?daysLogged:'\u2014')+'/7','fuelled', daysLogged>=5?'var(--gr)':'var(--tx3)')
      : stat((avgCal!=null?avgCal.toLocaleString():'\u2014')+arrow(avgCal,pAvgCal),'cal/day'))+
    // ' wk' dropped: this card's own eyebrow reads "Your body \u00b7 last 7 days", so the suffix restated
    // the window the header already states, and at 13px/.045em it was the difference between
    // "\u22120.9KG" fitting an 84px column at 320pt and "\u22120.9KG WK" breaking across two lines there.
    // 320pt is iOS Display Zoom on a 393pt phone, not a hypothetical width.
    // The number they read off the scale, with the smoothed one under it and named. The week's movement
    // is in the line below, where it has room to say what it is.
    stat(body.length?wFmt(body[body.length-1].weight):'\u2014',trend!=null?'trend '+wFmt(trend,{bare:true}):'weight')+
    '</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.65">'+
    (wVol?wVol.toLocaleString()+'kg lifted'+arrow(wVol,pVol):'No volume logged')+
    // A macro ratio is a figure too: under gentle mode only the tick survives, as "protein on track".
    (gkg!=null
      ? (_gentleCard
          ? (gkg>=1.6?' \u00b7 protein on track <span style="color:var(--gr)">\u2713</span>':'')
          : ' \u00b7 protein '+gkg+'g/kg'+(gkg>=1.6?' <span style="color:var(--gr)">\u2713</span>':''))
      : '')+
    (daysLogged?' \u00b7 '+daysLogged+'/7 days logged':'')+
    (weekChange!=null?' \u00b7 trend '+(weekChange===0?'steady':wDelta(weekChange)+(_spanD>8?' a week':' this week')):'')+'</div>'+
    '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.65;margin-top:8px;padding-top:8px;border-top:1px solid var(--bd)">'+verdict+'</div>'+
    '<div style="font-size:var(--t-sm);line-height:1.6;margin-top:8px;padding:10px;background:var(--go-bg);border-radius:var(--rs);color:var(--tx)"><span style="font-family:var(--font-text);font-size:var(--t-cap);color:var(--go);text-transform:uppercase;letter-spacing:.045em;display:block;margin-bottom:4px">This week\'s one adjustment</span>'+adjust+'</div>'+
    '<button class="btn subtle" onclick="askCoachWeekRead()" style="margin-top:10px">Deeper read from Coach</button>';
  containers.forEach(b=>{b.style.display='block';b.innerHTML=html;});
  window.__weekReadCtx={wCount,wVol,avgCal,avgPro,daysLogged,trend,weekChange,goal:goal||null,gkg,tdee:tdeeR?tdeeR.tdee:null};
}
function setBodyGoal(mode){
  const rate = mode==='cut' ? -0.5 : mode==='build' ? 0.25 : 0;
  ls('totry_body_goal', {mode, rate});
  // `mode` is cut / maintain / bulk — a statement about their body and what they think of it.
  logEvent('goal_set');
  haptic('tick');
  renderBodySystemReport();
}
function askCoachWeekRead(){
  const c = window.__weekReadCtx || {};
  // THIS TEXT IS TYPED AS THE PERSON. sendCoachPrompt() puts it straight into the visible input and
  // sends it, so every figure here appears on screen in her own words — and it quoted her weight in
  // KILOGRAMS three times to someone who reads pounds, and her calorie average out loud to someone
  // who has numbers turned OFF. The coach's own context builders (nutPromptBlock, buildCtx,
  // lifeStateBrief) already carry this week's data to the model, gentle-aware and unit-aware, so
  // restating it in her mouth bought nothing and broke a promise. Ask the question a person would
  // actually ask; the data is already in the room.
  if((typeof nutGentle === 'function' && nutGentle()) || (typeof wUnit === 'function' && wUnit() !== 'kg')){
    go('coach');
    setTimeout(function(){ if(typeof sendCoachPrompt === 'function'){
      sendCoachPrompt('Read my week as one system \u2014 training, food, and how my body responded. Is it working, and what is the single adjustment for next week?');
    } }, 400);
    return;
  }
  const p = 'Read my week as one system. Goal: ' + (c.goal ? c.goal.mode + ' at ' + c.goal.rate + 'kg/wk' : 'not set') +
    '. Training: ' + (c.wCount||0) + ' workouts, ' + (c.wVol||0) + 'kg volume. Food: ' + (c.avgCal!=null?c.avgCal:'?') + ' avg cal, ' +
    (c.avgPro!=null?c.avgPro:'?') + 'g protein (' + (c.gkg!=null?c.gkg:'?') + 'g/kg) across ' + (c.daysLogged||0) + ' days. Body: trend ' +
    (c.trend!=null?c.trend:'?') + 'kg, ' + (c.weekChange==null?'?':c.weekChange) + 'kg change this week. Real burn ~' + (c.tdee!=null?c.tdee:'?') +
    '. One honest paragraph: is it working, and the single adjustment for next week.';
  go('coach');
  setTimeout(() => { if(typeof sendCoachPrompt === 'function') sendCoachPrompt(p); }, 400);
}

function renderNutTrend(){
  const card=document.getElementById('nut-trend-card');
  const box=document.getElementById('nut-trend-chart');
  if(!card||!box) return;
  const log=ls('totry_nutlog')||{};
  const goal=(ls('totry_nut_goals')||{}).cal||2100;
  // Build last 14 days
  const days=[];
  for(let i=13;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);
    const key=dayKeyOf(d);
    const entries=log[key]||[];
    const cal=Math.round(entries.reduce((a,e)=>a+(e.cal||0),0));
    days.push({key, cal, label:d.toLocaleDateString('en-AU',{day:'numeric'})});
  }
  const daysWithData=days.filter(d=>d.cal>0).length;
  if(daysWithData<2){ card.style.display='none'; return; }
  card.style.display='block';
  
  const W=320,H=130,padL=34,padR=8,padT=12,padB=20;
  const maxV=Math.max(goal*1.2, ...days.map(d=>d.cal));
  const barW=(W-padL-padR)/days.length;
  const y=v=>padT+(1-v/maxV)*(H-padT-padB);
  
  // The labels carry NO font-family and NO font-size of their own. They used to say
  // font-family="DM Mono,monospace" font-size="8" — and the comment above #weight-chart text in
  // shell-head.html describes that exact pair as a defect it had already fixed on ITS chart, in
  // those words: "the point labels in 'DM Mono' - a face this app stopped shipping - at 8px".
  // This chart kept both halves. Measured in a browser, all four runs rendered at 8px in system
  // monospace, because nothing declares an @font-face for DM Mono any more. They are styled by
  // #nut-trend-chart text now, beside the weight chart's rule, at the same 12px in the app's own
  // rounded face. The fills STAY as attributes: the goal number is deliberately tinted and the day
  // labels are not, so a single CSS fill would flatten a distinction that means something.
  // It had never been looked at: renderNutTrend returns early below unless food is logged on 2+ of
  // the last 14 days, and the repo seed logs ONE day, so the card is display:none in every
  // craft-audit run. The seed logs two days now so this chart is inside the measurement.
  let svg='<svg aria-hidden="true" viewBox="0 0 '+W+' '+H+'" style="width:100%;display:block">';
  // Goal line
  const gy=y(goal);
  svg+='<line x1="'+padL+'" y1="'+gy.toFixed(1)+'" x2="'+(W-padR)+'" y2="'+gy.toFixed(1)+'" stroke="var(--go)" stroke-width="1" stroke-dasharray="3,3" opacity="0.7"/>';
  svg+='<text x="'+(padL-4)+'" y="'+(gy+3).toFixed(1)+'" text-anchor="end" fill="var(--go)">'+goal+'</text>';
  // Bars
  days.forEach((d,i)=>{
    const x=padL+i*barW+1;
    const bw=barW-2;
    if(d.cal>0){
      const bh=(H-padB)-y(d.cal);
      const over=d.cal>goal*1.1;
      const color=over?'var(--re)':(d.cal>=goal*0.85?'var(--gr)':'var(--go)');
      svg+='<rect x="'+x.toFixed(1)+'" y="'+y(d.cal).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(0,bh).toFixed(1)+'" rx="2" fill="'+color+'"/>';
    } else {
      svg+='<rect x="'+x.toFixed(1)+'" y="'+(H-padB-2)+'" width="'+bw.toFixed(1)+'" height="2" rx="1" fill="rgba(255,255,255,0.06)"/>';
    }
    if(i===0||i===days.length-1||i===Math.floor(days.length/2)){
      svg+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle" fill="var(--tx3)">'+d.label+'</text>';
    }
  });
  svg+='</svg>';
  
  // Average of days with data
  const avg=Math.round(days.filter(d=>d.cal>0).reduce((a,d)=>a+d.cal,0)/daysWithData);
  box.innerHTML=svg+
    '<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:10px;border-top:1px solid var(--bd);font-family:var(--font-text);font-size:var(--t-cap)">'+
      '<span style="color:var(--tx3)">14-day avg: <span style="color:var(--tx)">'+avg+' cal</span></span>'+
      '<span style="color:var(--tx3)">Goal: <span style="color:var(--go)">'+goal+'</span></span>'+
    '</div>';
}
// ── MICRONUTRIENT PANEL ─────────────────────────────────────
// RDA (Recommended Daily Allowance) approximate values for adults.
// These are NOT prescriptive — just reference points so the bar means something.
const MICRO_RDA = {
  // Macros extension
  fiber: {rda: 30, unit: 'g', label: 'Fiber'},
  sugar: {rda: 50, unit: 'g', label: 'Sugar (max)', max: true},
  sodium: {rda: 2300, unit: 'mg', label: 'Sodium (max)', max: true},
  sat_fat: {rda: 20, unit: 'g', label: 'Sat fat (max)', max: true},
  cholesterol: {rda: 300, unit: 'mg', label: 'Cholesterol (max)', max: true},
  // Vitamins
  vit_a: {rda: 900, unit: 'mcg', label: 'Vitamin A'},
  vit_c: {rda: 90, unit: 'mg', label: 'Vitamin C'},
  vit_d: {rda: 15, unit: 'mcg', label: 'Vitamin D'},
  vit_e: {rda: 15, unit: 'mg', label: 'Vitamin E'},
  vit_k: {rda: 120, unit: 'mcg', label: 'Vitamin K'},
  b1: {rda: 1.2, unit: 'mg', label: 'B1 (Thiamin)'},
  b2: {rda: 1.3, unit: 'mg', label: 'B2 (Riboflavin)'},
  b3: {rda: 16, unit: 'mg', label: 'B3 (Niacin)'},
  b6: {rda: 1.7, unit: 'mg', label: 'B6'},
  b9: {rda: 400, unit: 'mcg', label: 'B9 (Folate)'},
  b12: {rda: 2.4, unit: 'mcg', label: 'B12'},
  // Minerals
  calcium: {rda: 1000, unit: 'mg', label: 'Calcium'},
  iron: {rda: 18, unit: 'mg', label: 'Iron'},
  magnesium: {rda: 400, unit: 'mg', label: 'Magnesium'},
  phosphorus: {rda: 700, unit: 'mg', label: 'Phosphorus'},
  potassium: {rda: 3500, unit: 'mg', label: 'Potassium'},
  zinc: {rda: 11, unit: 'mg', label: 'Zinc'},
  selenium: {rda: 55, unit: 'mcg', label: 'Selenium'},
  copper: {rda: 0.9, unit: 'mg', label: 'Copper'}
};

function toggleMicroPanel(){
  const panel = document.getElementById('micro-panel');
  const arrow = document.getElementById('micro-panel-arrow');
  const toggle = document.getElementById('micro-panel-toggle');
  if(!panel) return;
  const open = panel.style.display !== 'none' && panel.style.display !== '';
  if(open){
    panel.style.display = 'none';
    if(arrow) arrow.style.transform = 'rotate(0deg)';
    if(toggle) toggle.querySelector('span').textContent = 'Show vitamins & minerals';
  } else {
    panel.style.display = 'block';
    if(arrow) arrow.style.transform = 'rotate(180deg)';
    if(toggle) toggle.querySelector('span').textContent = 'Hide vitamins & minerals';
  }
}

function renderMicroPanel(totals){
  const panel = document.getElementById('micro-panel');
  if(!panel) return;
  
  // Group: vitamins / minerals
  const vits = ['vit_a','vit_c','vit_d','vit_e','vit_k','b1','b2','b3','b6','b9','b12'];
  const mins = ['calcium','iron','magnesium','phosphorus','potassium','zinc','selenium','copper'];
  
  const rowHtml = (key) => {
    const def = MICRO_RDA[key];
    if(!def) return '';
    const val = totals[key] || 0;
    const pct = Math.min(200, Math.round((val / def.rda) * 100));
    // For "max" type (sodium/sugar/sat_fat/cholesterol), over is bad
    // For normal nutrients, over is fine (excess water-soluble vitamins just excrete)
    let color;
    if(def.max){
      color = pct >= 100 ? 'var(--re)' : pct >= 75 ? 'var(--go)' : 'var(--gr)';
    } else {
      color = pct >= 100 ? 'var(--gr)' : pct >= 50 ? 'var(--go)' : 'var(--tx2)';
    }
    const barWidth = Math.min(100, pct);
    return '<div style="display:flex;align-items:center;gap:10px;padding:5px 0;font-size:var(--t-cap)">' +
      '<div style="min-width:100px;color:var(--tx2)">' + def.label + '</div>' +
      '<div style="flex:1;height:5px;background:var(--bg3);border-radius:3px;overflow:hidden">' +
        '<div style="height:100%;background:' + color + ';width:' + barWidth + '%;transition:width 0.3s"></div>' +
      '</div>' +
      '<div style="min-width:78px;text-align:right;font-family:var(--font-text);color:' + color + '">' + (Math.round(val * 10) / 10) + def.unit + ' · ' + pct + '%</div>' +
    '</div>';
  };
  
  panel.innerHTML =
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin-bottom:8px">Vitamins</div>' +
    vits.map(rowHtml).join('') +
    '<div style="font-family:var(--font-text);font-size:var(--t-micro);color:var(--tx3);text-transform:uppercase;letter-spacing:0.01em;margin:14px 0 8px">Minerals</div>' +
    mins.map(rowHtml).join('') +
    '<div style="font-family:var(--font-serif);font-size:var(--t-cap);font-style:italic;color:var(--tx3);text-align:center;margin-top:14px;line-height:1.5">RDA = standard adult reference. % is approximate guidance, not prescription. Only USDA-sourced foods contribute micros — branded foods and AI-estimated meals may not.</div>';
}

// MFP rip: tap \u270e on a diary row \u2192 serving modal prefilled \u2192 saving REPLACES the entry.
function editFoodEntry(date, id){
  const log = ls('totry_nutlog') || {};
  const en = (log[date] || []).find(e => e.id === id);
  if(!en) return;
  const qty = en.qty || 1;
  const per = v => Math.round(((v || 0) / qty) * 1e6) / 1e6;
  const food = { name: en.name, brand: 'Editing \u2014 adjust serving or qty', servings: [{ name: en.serving || '1 serving', cal: per(en.cal), pro: per(en.pro), carb: per(en.carb), fat: per(en.fat) }] };
  // A gram/ml-weighed entry must re-open weighed. Without __exact the quantity field is labelled
  // "servings", so editing 91g of oats read "91 servings" next to 150 cal.
  if(/type the exact amount|^\s*(grams|millilitres)\b/i.test(en.serving || '')){
    food.servings[0].__exact = true;
    food.__unit = /millilitre|\bml\b/i.test(en.serving || '') ? 'ml' : 'g';
  }
  const CORE = ['id','name','cal','pro','carb','fat','serving','qty','meal','ts','date','source'];
  // On the serving as well as the food: these figures are for one of THIS serving, so the sheet must not
  // scale them again.
  Object.keys(en).forEach(k => { if(CORE.indexOf(k) === -1 && typeof en[k] === 'number'){ food[k] = food.servings[0][k] = en[k] / qty; } });
  openServingModal(food);
  window.__editingEntry = { date, id };
  document.getElementById('serving-modal')?.classList.remove('for-recipe');   // a diary row stays a diary row
  const q = document.getElementById('sm-qty'); if(q) q.value = qty;
  if(en.meal && typeof selectMealChip === 'function') selectMealChip(en.meal);
  // openServingModal() reset the quantity to 1 and previewed ONE serving. Setting .value from JS
  // fires no input event, so the modal showed per-serving macros beside a field saying "2" — the
  // person approved 101 cal while 202 was what saved (or "fixed" the quantity to 4 and saved 404).
  // What is SHOWN must be what is SAVED.
  if(typeof updateServingPreview === 'function') updateServingPreview();
}

// The per-day nutlog union is handed 'totry_nutlog' as its tombstone key, and nothing was recording one
// — so a deleted food came back on the next pull exactly as a deleted journal entry used to. The union
// keys each entry by syncIdOf, so the tombstone has to be recorded the same way, from the same diff.
function deleteFoodEntry(date,id){
  const log=ls('totry_nutlog')||{};
  let removed=null, idx=-1;
  if(log[date]){
    const before=log[date];
    idx=before.findIndex(e=>e.id===id);
    removed=idx>=0?before[idx]:null;
    const after=before.filter(e=>e.id!==id);
    tombstoneRemoved('totry_nutlog', before, after);
    log[date]=after;
  }
  ls('totry_nutlog',log);
  renderNutritionLog();
  // A logged meal is a minute of someone's day and a mis-tap took it with no confirmation and no
  // way back. Undo rather than a confirm dialog: this is a frequent, ordinary action and a modal on
  // every one of them is its own kind of harm.
  // The tombstone is the part that is easy to get wrong. tombstoneRemoved() has already recorded
  // this id as deleted, so putting the row back in localStorage alone would let the very next merge
  // delete it a second time — silently, and possibly on another device. tombstoneRevoke() is what
  // makes the restore outrank the deletion, and it exists for exactly this.
  if(removed && typeof showUndo==='function'){
    showUndo((removed.name||'Entry')+' removed', function(){   // showUndo escapes; escaping here too printed &#39;
      const l2=ls('totry_nutlog')||{};
      const arr=Array.isArray(l2[date])?l2[date]:[];
      if(!arr.some(e=>e.id===removed.id)){
        arr.splice(idx>=0&&idx<=arr.length?idx:arr.length, 0, removed);
        l2[date]=arr;
        ls('totry_nutlog',l2);
        // syncIdOf(), NOT removed.id. Tombstones are keyed by syncIdOf(x) — 'i'+x.id — on both
        // sides, and 01-sync.js says so in its own comment: if the two ever disagree the tombstone
        // silently never matches. Passing the raw id revoked nothing, so the meal came back on
        // screen and the next pull deleted it again and pushed that deletion to every device for
        // 180 days. removeWhyAffirmation, added in the same commit, already had this right.
        if(typeof tombstoneRevoke==='function') tombstoneRevoke('totry_nutlog', (typeof syncIdOf==='function') ? syncIdOf(removed) : removed.id);
      }
      renderNutritionLog();
    });
  }
}


function saveNutGoals(){
  const calV=document.getElementById('nut-goal-cal').value;
  const proV=document.getElementById('nut-goal-pro').value;
  const carbV=document.getElementById('nut-goal-carb')?.value;
  const fatV=document.getElementById('nut-goal-fat')?.value;
  const existing=ls('totry_nut_goals')||{};
  // "0" IS A TRUTHY STRING. `calV || existing.cal || 2100` keeps "0", parseInt makes it 0, and the
  // care gate below then read `cal > 0 && cal < floor` — so a goal of zero calories skipped the one
  // door in this app built to notice restriction, and was stored as the person's target. That is the
  // single most dangerous number this field can hold, and it was the one number that got through.
  const _num = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
  const cal = _num(calV) != null ? _num(calV) : (_num(existing.cal) != null ? _num(existing.cal) : 2100);
  const pro = _num(proV) != null ? _num(proV) : (_num(existing.pro) != null ? _num(existing.pro) : 170);
  // A target that is zero, negative or absurd is not a target. Refuse it rather than store it — and
  // still open the care door, because someone typing 0 is telling us something.
  if(!(cal > 0) || cal > 20000){
    if(typeof showToast === 'function') showToast('That is not a target I can hold you to', 'Give me a calorie number above zero — or leave it blank and I will work one out with you.');
    if(cal === 0 && typeof showLowCalorieCare === 'function') setTimeout(() => showLowCalorieCare(), 400);
    return;
  }
  const goals={cal,pro};
  // Carbs/fat optional in the form — but a goal with 0 carbs/0 fat is meaningless and shows as
  // "0g" everywhere. If the user provides them, use them; otherwise DERIVE sensible targets from
  // the remaining calories after protein (≈25% of remaining cals to fat, the rest to carbs).
  if(carbV!=='' && carbV!=null) goals.carb=parseInt(carbV);
  if(fatV!=='' && fatV!=null) goals.fat=parseInt(fatV);
  if(goals.carb==null || goals.fat==null){
    const proCal = pro * 4;
    const remain = Math.max(0, cal - proCal);
    if(goals.fat==null) goals.fat = Math.round((remain * 0.30) / 9);   // ~30% of remaining cals from fat
    if(goals.carb==null){ const fatCal = goals.fat * 9; goals.carb = Math.round(Math.max(0, remain - fatCal) / 4); }
  }
  goals._ts = Date.now();
  ls('totry_nut_goals',goals);
  // NOTHING IS WRITTEN HERE. The 'manual' stamp used to go into totry_calorie_goal_type, which holds
  // a DIRECTION, and broke all four of its readers. Moving it to its own key fixed that and created a
  // smaller version of the same fault: totry_goal_source had one writer and zero readers, in a round
  // whose whole subject was removing exactly that. The fact worth recording — that this target was
  // typed by hand rather than calculated — has no consumer yet. When one exists (calcTDEE asking
  // before it overwrites a hand-set target would be the obvious one), write the key THEN, with the
  // reader in the same commit.
  renderNutritionLog();
  prefillNutGoals();
  let msg='Cal: '+cal+' \u00b7 Protein: '+pro+'g';
  if(goals.carb) msg+=' \u00b7 Carbs: '+goals.carb+'g';
  if(goals.fat) msg+=' \u00b7 Fat: '+goals.fat+'g';
  // Adaptation, made felt at the decision moment \u2014 not a one-time number. Kills the "set it once" feeling.
  showToast('Target set \u2014 and it adapts', msg+' \u00b7 I\u2019ll recalibrate this from your real weight & intake as you go.');
  if(typeof renderNutSetupNudge==='function') renderNutSetupNudge(); // reflect the save immediately, no tab-restart needed
  if(typeof renderNutritionLog==='function') renderNutritionLog();
  haptic('success');
  // Duty of care: a goal this low is below what the body needs to function. We don't lecture
  // or set a "safe" number — we gently open a door to support and let the person decide.
  // _calFloor(), not a bare 1200, so a man setting 1400 gets the same door a woman setting 1100 does.
  // Deliberately still does NOT override the person's own number — the comment above is the design:
  // open a door, never lecture, never silently "correct" what they chose.
  if(cal < ((typeof _calFloor === 'function') ? _calFloor() : 1200)){
    setTimeout(() => showLowCalorieCare(), 600);
  }
}

// Compassionate, non-judgmental note when a very low calorie target is set.
// Never frames the low number as a valid target; points toward support.
function showLowCalorieCare(){
  if(document.getElementById('lowcal-care-modal')) return;
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.id = 'lowcal-care-modal';
  m.style.alignItems = 'center';
  m.innerHTML = '<div class="modal">' +
    '<div class="modal-handle"></div>' +
    '<h3>A gentle word, friend.</h3>' +
    '<p class="modal-sub">That goal is quite low — lower than what most bodies need to function and recover well. You know yourself best, and this stays your choice. But this app exists to help you become more, not less, and I\'d be failing you if I didn\'t say that out loud.</p>' +
    '<p style="font-size:var(--t-sm);color:var(--tx2);line-height:1.65;margin-bottom:14px">If food or your body feels like a hard place right now, you don\'t have to carry that alone. Talking to a doctor or a trained, caring person can change everything — that\'s strength, not weakness.</p>' +
    '<button class="btn primary" onclick="closeModal(this)" style="margin-bottom:8px">I hear you</button>' +
    '<button class="btn" onclick="showEDSupport()" style="background:var(--bg3);font-size:var(--t-base)">Find support</button>' +
  '</div>';
  document.body.appendChild(m);
}
function showEDSupport(){
  closeOpenSheets();
  const m = document.createElement('div');
  m.className = 'modal-bg open';
  m.style.alignItems = 'center';
  m.innerHTML = '<div class="modal">' +
    '<div class="modal-handle"></div>' +
    '<h3 style="margin-bottom:10px">Support that cares</h3>' +
    '<p style="font-size:var(--t-sm);color:var(--tx2);line-height:1.7;margin-bottom:14px">You reaching out is a real act of courage. These people are trained to help with food, body image, and eating struggles — with kindness, not judgment.</p>' +
    // FROM ED_LINES (v676 fix2), the list the phone's half-number check reads, so the number dialled here
    // is the number that check believes. A literal here is how the check came to call it broken.
    ED_LINES.map(function(l){
      return '<div style="background:var(--bg3);border-radius:var(--rm);padding:14px;margin-bottom:10px">' +
        '<div style="font-size:var(--t-base);color:var(--tx);margin-bottom:4px">' + _esc(l.name) + ' (' + _esc(l.region) + ')</div>' +
        '<div style="font-size:var(--t-hd);margin-top:2px"><a href="tel:' + String(l.contact).replace(/\s+/g, '') + '" style="color:var(--go);text-decoration:none;border-bottom:1px solid var(--go-bd)">' + _esc(l.contact) + '</a></div>' +
        '<div style="font-size:var(--t-cap);color:var(--tx3);margin-top:4px">' + _esc(l.detail) + '</div>' +
      '</div>';
    }).join('') +
    '<div style="background:var(--bg3);border-radius:var(--rm);padding:14px;margin-bottom:10px">' +
      '<div style="font-size:var(--t-base);color:var(--tx);margin-bottom:4px">Your GP / doctor</div>' +
      '<div style="font-size:var(--t-sm);color:var(--tx2);line-height:1.5">A trusted first step — they can refer you to the right care privately.</div>' +
      // The rows either side of this one are dialable; this one named the door and gave no way to it.
      '<div style="font-size:var(--t-sm);margin-top:2px"><a href="'+HEALTH_FINDER+'" target="_blank" rel="noopener" style="display:inline-block;padding:6px 0;color:var(--go);text-decoration:none;border-bottom:1px solid var(--go-bd)">Find a GP near you</a></div>' +
    '</div>' +
    '<div style="background:var(--bg3);border-radius:var(--rm);padding:14px;margin-bottom:14px">' +
      '<div style="font-size:var(--t-base);color:var(--tx);margin-bottom:4px">Lifeline (if in crisis)</div>' +
      '<div style="font-size:var(--t-hd);margin-top:2px"><a href="tel:131114" style="color:var(--go);text-decoration:none;border-bottom:1px solid var(--go-bd)">13 11 14</a></div>' +
      '<div style="font-size:var(--t-cap);color:var(--tx3);margin-top:4px">24/7 crisis support</div>' +
    '</div>' +
    '<button class="btn quiet" onclick="closeModal(this)">Close</button>' +
  '</div>';
  document.body.appendChild(m);
}

// Prefill the goals form with whatever is currently saved so users can see/edit them
// A new person silently gets a generic 2,100/170 target that could be 500+ cal off what they
// actually burn — the MyFitnessPal weakness. The personalised calculator exists but is collapsed at
// the very bottom, so most never find it. This surfaces one warm, dismissible nudge at the TOP until
// they set a target that fits them (detected by the _ts stamp every real save writes). It disappears
// the moment their goal is personalised — no nagging.
// True only while the first-run empty card is the body of this tab. Declared beside the nudge that
// reads it, rather than near the card that writes it, because this is the consumer.
let _nutFirstRunCard = false;
function renderNutSetupNudge(){
  const box = document.getElementById('nut-setup-nudge');
  if(!box) return;
  const g = ls('totry_nut_goals');
  const personalised = g && g._ts;                 // any real save (manual, TDEE calc, adaptive) stamps _ts
  if(personalised || ls('totry_nut_setup_dismissed') || _nutFirstRunCard){ box.innerHTML=''; return; }
  const def = (typeof defaultNutGoals==='function') ? defaultNutGoals() : {cal:2100};
  // This was right to exist and wrong to shout. Five lines of prose under an italic headline, over a
  // full-width gold button, sitting ABOVE the ring — so the first thing on the food screen was an ad
  // for a settings page, and the number he opened the app to see started below the fold. The warning
  // is worth one line and a link. Both still land; only one of them takes the top of the screen.
  box.innerHTML =
    '<div class="setup-strip">' +
      // The banner I compressed this morning printed the actual calorie target, and "numbers off" is a
      // promise to someone whose relationship with those numbers is the reason the mode exists. The
      // original five-line version never named a figure. In gentle mode neither does this.
      // NAME THE NUMBER THEY ACTUALLY HAVE. This printed def.cal — the generic default — while the
      // target in force is the stored goal whenever one exists unstamped. A person restoring a backup
      // made before the _ts stamp, or syncing from an older device, read "Your 2100 cal target is a
      // generic starting point" on a screen showing 2600. The nudge was right that the target is not
      // personalised; it was wrong about what the target IS, which is the app stating something false
      // about the person's own data.
      '<span class="setup-strip-t">' + ((typeof nutGentle === 'function' && nutGentle())
        ? 'Your target is a generic starting point.'
        : ('Your ' + ((g && g.cal) || def.cal || 2100) + ' cal target is a generic starting point.')) + '</span>' +
      // The dismiss was a bare \u00d7 glyph. It is the only "no" on this prompt, and iOS gives a "no" a
      // word \u2014 the aria-label already said "Dismiss" to anybody using a screen reader, so the
      // sighted person was the one being asked to read a multiplication sign.
      // Both are .footnote-link now — the role the app already names for "a footnote that is really a
      // control", 44pt tall. They were two 13px text runs 34px high, one tint and one in the secondary
      // grey; a decline painted as dimmer text is not a control anywhere in iOS.
      '<span class="setup-strip-acts">' +
        '<button type="button" class="footnote-link" onclick="openNutSetup()">Set a real one</button>' +
        '<button type="button" class="footnote-link" onclick="dismissNutSetup()">Not now</button>' +
      '</span>' +
    '</div>';
}
function openNutSetup(){
  const d = document.getElementById('nut-goals-details');
  if(d){ d.open = true; d.scrollIntoView({behavior:'smooth', block:'center'}); }
  const age = document.getElementById('tdee-age'); if(age) setTimeout(()=>{ try{ age.focus(); }catch(_){} }, 400);
  if(typeof haptic==='function') haptic('tap');
}
function dismissNutSetup(){
  ls('totry_nut_setup_dismissed', true);
  const box = document.getElementById('nut-setup-nudge'); if(box) box.innerHTML='';
  if(typeof haptic==='function') haptic('tap');
}
function prefillNutGoals(){
  // TDEE FIELDS FIRST — deliberately above the `if(!g)return` below, which is about nut goals only and
  // would silently skip everything after it for anyone who has not set goals yet.
  //
  // #tdee-sex had no `selected` and nothing ever prefilled it, so it always read "Male" — and calcTDEE
  // PERSISTED that to totry_sex. A woman who set her sex in Settings and then opened the calculator had
  // it silently flipped: her calorie and protein defaults changed (1900/110 -> 2100/170) and her cycle
  // card disappeared, because cycleOn() requires userSex()==='female'. The control now shows the truth.
  try{
    const sx = document.getElementById('tdee-sex');
    const stored = (typeof userSex==='function') ? userSex() : null;
    if(sx && (stored === 'male' || stored === 'female')) sx.value = stored;
    // And show what we already know rather than making someone retype it — an empty field here falls
    // back to a hardcoded 70kg/175cm, which is a confidently wrong calorie target for most people.
    const wEl = document.getElementById('tdee-weight');
    if(wEl && !wEl.value){
      const body = ls('totry_body') || [];
      // b.weight and b.ts — the fields every writer of totry_body actually stores (logBody, the scale CSV
      // import, the Eufy screenshot) and every other reader uses. I wrote b.w/b.d, which exist on no
      // entry, so the filter returned [] for everyone with weigh-ins and this could never fire once.
      const last = body.filter(b => b && (b.weight != null)).sort((a,b) => new Date(b.ts||b.date||0) - new Date(a.ts||a.date||0))[0];
      // AND CONVERT IT ON THE WAY IN. totry_body stores kilograms — canonical, everywhere — while
      // calcTDEE reads this box through dispToKg(). So the stored number went in raw and came back
      // out divided by 2.2: an 82kg man on pounds opened Nourish to a box labelled "Weight (lb)"
      // already holding "82", pressed Calculate, and the app saved him 2095 cal and 67g of protein
      // for a body it had recorded as 37.19kg — against the ~2790 and ~148g its own maths gives him.
      // No warning and no refusal, because 37kg clears the sanity floor. That target is then the
      // whole Nourish screen, is synced, is exported, and is what the coach is told he should eat;
      // in an app whose soul is never to under-fuel anyone, this was the worst number it could hold.
      // The label above the box was already swapping to (lb); only the value never came with it.
      if(last && last.weight) wEl.value = kgToDisp(last.weight);
    }
    const hEl = document.getElementById('tdee-height');
    if(hEl && !hEl.value){ const h = ls('totry_height'); if(h) hEl.value = h; }
  }catch(_){ }
  const g=ls('totry_nut_goals');if(!g)return;
  const set=(id,v)=>{const el=document.getElementById(id);if(el&&v!=null)el.value=v;};
  set('nut-goal-cal',g.cal);set('nut-goal-pro',g.pro);set('nut-goal-carb',g.carb);set('nut-goal-fat',g.fat);
}

// ── WATER TRACKER ─────────────────────────────────────────────
// Daily cups (default 8). Resets per day. Persists across sessions.
// Water on a given day, in ML, from the store that is actually written. The two habit auto-tick sites
// below both read `totry_water_<date>` — a key that appears nowhere else in this file and that nothing
// has ever written — and compared the resulting 0 against a goal in GLASSES. So a water habit could
// never tick itself no matter how much someone logged, in an app whose whole pitch is that it notices.
// The real store is totry_water: an object keyed by the en-AU date string, holding millilitres, with
// the same pre-ml back-compat getWaterCount() applies.
function waterMlOn(dateStr){
  try{
    const all = ls('totry_water') || {};
    let v = all[dateStr] || 0;
    if(v > 0 && v < 50) v = v * 250;   // old data stored cups
    return v;
  }catch(_){ return 0; }
}
function getWaterCount(){
  // nutDayKey() is the day the tab is SHOWING, not necessarily today — every other logger on this tab
  // uses it, and water did not, so a glass logged while reviewing Tuesday landed on today instead.
  const today = nutDayKey();
  const water = ls('totry_water') || {};
  let v = water[today] || 0;
  // Backward-compat: old data stored cups (small numbers). If it looks like cups (<50), convert to ml.
  if(v > 0 && v < 50) v = v * 250;
  return v; // ml
}
function setWaterCount(ml){
  // nutDayKey() is the day the tab is SHOWING, not necessarily today — every other logger on this tab
  // uses it, and water did not, so a glass logged while reviewing Tuesday landed on today instead.
  const today = nutDayKey();
  const water = ls('totry_water') || {};
  water[today] = Math.max(0, Math.round(ml));
  ls('totry_water', water);
}
// ONE SOURCE OF TRUTH for the water goal, in MILLILITRES. Settings used to write GLASSES (8) into
// the very same key Nourish read as MILLILITRES (2500) — so a person who set their water target
// silently collapsed their goal to 8ml and the ring read "done" instantly. Any legacy small value is
// interpreted as glasses and converted, so existing users are healed without touching their data.
function waterGoalMl(){
  const v = parseFloat(ls('totry_water_goal'));
  if(!v || isNaN(v) || v <= 0) return 2500;
  return (v <= 30) ? Math.round(v * 250) : Math.round(v);   // <=30 can only be glasses
}
function waterBaseGoal(){ return waterGoalMl(); } // ml (2.5 L default)
// Hydration scaled to training (the Train×Nourish squeeze #7). A training day sweats out more, so
// the goal lifts ~600ml on days you train — only when there's a real training signal (split, calendar,
// or a logged workout), so it never bumps for someone who isn't training. Small, deterministic, sound.
function isWaterTrainingDay(){ try{ return typeof _isTrainingToday==='function' && _isTrainingToday(); }catch(_){ return false; } }
function getWaterGoal(){ return waterBaseGoal() + (isWaterTrainingDay() ? 600 : 0); }
function addWater(ml){
  const before = getWaterCount();
  setWaterCount(before + ml);
  renderWaterTracker();
  haptic('tick');
  const goal = getWaterGoal();
  if(before < goal && getWaterCount() >= goal){
    showToast('Hydrated', 'Water goal hit — ' + (goal/1000).toFixed(1) + ' L today.');
    haptic('celebrate');
  }
}
// Legacy aliases (in case anything still calls these)
function renderWaterTracker(){
  const ml = getWaterCount();
  const goal = getWaterGoal();
  const countEl = document.getElementById('water-count');
  const cupsEl = document.getElementById('water-cups');
  if(countEl) countEl.textContent = (ml/1000).toFixed(2).replace(/0$/,'') + ' / ' + (goal/1000).toFixed(1) + ' L' + (isWaterTrainingDay() ? ' · +0.6 training' : '');
  if(!cupsEl) return;
  cupsEl.innerHTML = '';
  // Show glasses in 250ml increments toward goal
  const glassMl = 250;
  const totalGlasses = Math.max(Math.ceil(goal/glassMl), Math.ceil(ml/glassMl));
  const filledGlasses = Math.floor(ml/glassMl);
  for(let i = 0; i < totalGlasses; i++){
    const cup = document.createElement('div');
    const filled = i < filledGlasses;
    // Ten glasses at a hard-coded 30px plus nine 6px gaps need 354px; the row is 348. So the tenth
    // glass of the goal the card states right above it dropped alone onto a second line — the goal
    // looked broken by six pixels. Let the row divide itself by however many glasses the goal takes.
    cup.style.cssText = 'flex:1 1 0;min-width:16px;max-width:34px;height:36px;border:2px solid ' + (filled ? 'var(--bl)' : 'var(--bd)') + ';border-radius:4px 4px 8px 8px;background:' + (filled ? 'var(--bl)' : 'transparent') + ';cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding-bottom:2px;font-size:9px;color:' + (filled ? '#fff' : 'var(--tx3)') + ';transition:all 0.2s';
    cup.title = filled ? '250 ml' : 'Tap to fill';
    cup.textContent = filled ? '✓' : '';
    cup.onclick = () => {
      setWaterCount(filled ? i * glassMl : (i + 1) * glassMl);
      renderWaterTracker();
      haptic('tick');
    };
    cupsEl.appendChild(cup);
  }
}

// ── FASTING TIMER (intermittent fasting) ──────────────────────
// Default 16:8. Stored as {startTs, protocol}. Live-updates while active.
let _fastingInterval = null;
function getFastingState(){
  const s = ls('totry_fasting') || {startTs: null, protocol: 16};
  // ABANDONED, NOT HEROIC. Nothing stopped this clock: start a 16-hour fast, forget, and three days
  // later it was still counting — and the coach read those hours as a fast in progress and urged the
  // person on. A fast that has run past twice its own target, or past 36 hours, is someone who closed
  // the app, not someone still going. Forget it rather than celebrate it.
  try{
    if(s && s.startTs){
      const hrs = (Date.now() - s.startTs) / 3600000;
      const ceiling = Math.min(36, Math.max(24, (parseInt(s.protocol,10) || 16) * 2));
      if(!(hrs >= 0) || hrs > ceiling){ s.startTs = null; ls('totry_fasting', s); }
    }
  }catch(_){ }
  return s;
}
function saveFastingState(s){ ls('totry_fasting', s); }
function saveFastingProtocol(hours){
  const s = getFastingState();
  s.protocol = parseInt(hours);
  saveFastingState(s);
  renderFastingTimer();
}
function toggleFasting(){
  const s = getFastingState();
  if(s.startTs){
    // End fast
    const elapsedHr = (Date.now() - s.startTs) / 3600000;
    const log = ls('totry_fast_log') || [];
    log.unshift({
      startTs: s.startTs,
      endTs: Date.now(),
      hoursTarget: s.protocol,
      hoursActual: Math.round(elapsedHr * 10) / 10
    });
    ls('totry_fast_log', log.slice(0, 100));
    
    s.startTs = null;
    saveFastingState(s);
    
    if(elapsedHr >= s.protocol){
      showToast('Fast complete', 'You hit ' + s.protocol + 'h. Strong.');
      haptic('celebrate');
      setTimeout(() => showVerseToast('fasting_milestone', 'Word for the fast'), 800);
    } else {
      showToast('Fast ended', 'You went ' + Math.round(elapsedHr * 10) / 10 + 'h of ' + s.protocol + 'h.');
    }
  } else {
    // Start fast
    s.startTs = Date.now();
    saveFastingState(s);
    showToast('Fasting started', 'Target: ' + s.protocol + 'h. You got this.');
    haptic('success');
  }
  renderFastingTimer();
}
// Computus — Gregorian Easter for a given year (Meeus/Jones/Butcher). Used to locate Lent.
function easterDate(year){
  const a=year%19, b=Math.floor(year/100), c=year%100, d=Math.floor(b/4), e=b%4,
    f=Math.floor((b+8)/25), g=Math.floor((b-f+1)/3), h=(19*a+b-d-g+15)%30,
    i=Math.floor(c/4), k=c%4, l=(32+2*e+2*i-h-k)%7, m=Math.floor((a+11*h+22*l)/451),
    month=Math.floor((h+l-7*m+114)/31), day=((h+l-7*m+114)%31)+1;
  return new Date(year, month-1, day);
}
// Returns {kind, note} if today is a traditional day of fasting/abstinence, else null.
function catholicFastingDay(d){
  // "✝ Friday — the Church's ancient day of penance, kept in memory of the Cross" was rendering on the
  // food screen for Muslim, Hindu, Buddhist and secular users: a cross glyph and Church doctrine to
  // someone who chose another path, or none. The app's promise is faith full but never FORCED, and a
  // liturgical calendar nobody asked for is the plainest possible breach of it. The card is right for
  // the tradition that keeps it, and belongs to no one else.
  try{
    if(typeof faithTradition === 'function' && faithTradition() !== 'christianity') return null;
  }catch(_){ }
  d = d || new Date();
  const y = d.getFullYear();
  const dayMid = new Date(y, d.getMonth(), d.getDate());
  const easter = easterDate(y);
  const ashWed = new Date(easter); ashWed.setDate(easter.getDate()-46);
  const goodFri = new Date(easter); goodFri.setDate(easter.getDate()-2);
  const lentEnd = new Date(easter); // Lent runs Ash Wed → Holy Saturday
  const inLent = dayMid >= new Date(y,ashWed.getMonth(),ashWed.getDate()) && dayMid < easter;
  const sameDay = (a,b)=>a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
  const dow = d.getDay(); // 5 = Friday
  // NO FRIDAY PENANCE ON A SOLEMNITY (v679.3). Canon 1251 keeps Friday abstinence "unless a solemnity
  // falls on a Friday", and this said "Friday — the Church's ancient day of penance" on Christmas Day 2026
  // and on 1 January 2027 (Mary, Mother of God). The universal solemnities that can fall on a Friday: the
  // fixed ones below, the Easter Octave (Easter Friday) and the Sacred Heart (Easter + 68 days).
  const _addDays = n => { const x = new Date(easter); x.setDate(easter.getDate() + n); return x; };
  const _fixedSol = ['0-1','2-19','2-25','5-24','5-29','7-15','10-1','11-8','11-25'];
  const _solemnity = _fixedSol.indexOf(dayMid.getMonth() + '-' + dayMid.getDate()) >= 0 ||
    sameDay(dayMid, _addDays(5)) || sameDay(dayMid, _addDays(68));
  if(sameDay(dayMid, ashWed)) return {kind:'Ash Wednesday', note:'Ash Wednesday — a day of fasting and abstinence. The Church begins Lent hungry on purpose: a small emptiness that makes room for God.'};
  if(sameDay(dayMid, goodFri)) return {kind:'Good Friday', note:'Good Friday — a day of fasting and abstinence. Today the fast is a way of keeping watch at the Cross.'};
  if(dow===5 && _solemnity) return null;
  if(inLent && dow===5) return {kind:'Lenten Friday', note:'A Friday in Lent — traditionally a day of abstinence from meat. Offering up a small hunger this Friday joins it to something larger.'};
  if(dow===5) return {kind:'Friday', note:'Friday — the Church\u2019s ancient day of penance, kept in memory of the Cross. A simple fast or abstinence today is a quiet way to mark it.'};
  return null;
}
function renderFastingRhythm(){
  const el = document.getElementById('fasting-rhythm');
  if(!el) return;
  // Respect a user who's turned the rhythm off, and a per-day dismissal.
  if(ls('totry_fast_rhythm_off')){ el.style.display='none'; return; }
  const today = dayKeyOf();
  if(ls('totry_fast_rhythm_dismissed') === today){ el.style.display='none'; return; }
  const f = catholicFastingDay();
  if(!f){ el.style.display='none'; return; }
  el.innerHTML =
    '<div style="display:flex;align-items:flex-start;gap:8px">'+
      '<div style="flex:1"><span style="color:var(--go)">✝ '+f.kind+'.</span> '+f.note+'</div>'+
      '<button onclick="ls(&apos;totry_fast_rhythm_dismissed&apos;,dayKeyOf());document.getElementById(&apos;fasting-rhythm&apos;).style.display=&apos;none&apos;" style="background:none;border:none;color:var(--tx3);font-size:var(--t-base);cursor:pointer;padding:0;flex-shrink:0;line-height:1;min-width:28px;min-height:28px;display:inline-flex;align-items:center;justify-content:center">×</button>'+
    '</div>';
  el.style.display = 'block';
}
function renderFastingTimer(){
  // Catholic rhythm, offered gently inside the existing timer — never enforced. The Church
  // keeps a calendar of fasting and abstinence; for a man whose faith is part of his growth,
  // a fast lands differently when it's joined to that. We surface a quiet note on traditional
  // days (Fridays, Ash Wednesday, Lenten Fridays, Ember Days) — information, not obligation.
  try{ renderFastingRhythm(); }catch(_){}
  try{ renderFastSeason(); }catch(_){}
  const s = getFastingState();
  const protoSel = document.getElementById('fasting-protocol');
  if(protoSel) protoSel.value = String(s.protocol);
  
  const status = document.getElementById('fasting-status');
  const clock = document.getElementById('fasting-clock');
  const target = document.getElementById('fasting-target');
  const bar = document.getElementById('fasting-bar');
  const btn = document.getElementById('fasting-toggle');
  if(!status || !clock || !btn) return;
  
  if(_fastingInterval){ clearInterval(_fastingInterval); _fastingInterval = null; }
  
  if(!s.startTs){
    status.textContent = 'Not fasting';
    status.style.color = 'var(--tx3)';
    clock.textContent = '--:--:--';
    if(target) target.textContent = 'Tap start when you finish your last meal';
    if(bar) bar.style.width = '0%';
    btn.textContent = 'Start fast';
    btn.style.background = 'var(--gr)';
    btn.style.color = '#000';
    return;
  }
  
  const update = () => {
    const now = Date.now();
    const elapsedMs = now - s.startTs;
    const elapsedHr = elapsedMs / 3600000;
    const targetMs = s.protocol * 3600000;
    const pct = Math.min(100, (elapsedMs / targetMs) * 100);
    
    const h = Math.floor(elapsedMs / 3600000);
    const m = Math.floor((elapsedMs % 3600000) / 60000);
    const sec = Math.floor((elapsedMs % 60000) / 1000);
    clock.textContent = String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(sec).padStart(2,'0');
    
    if(elapsedHr >= s.protocol){
      status.textContent = 'Fast complete · keep going if you want';
      status.style.color = 'var(--gr)';
      clock.style.color = 'var(--gr)';
    } else {
      status.textContent = 'Fasting · ' + Math.round(pct) + '% of ' + s.protocol + 'h';
      status.style.color = 'var(--go)';
      clock.style.color = 'var(--tx)';
    }
    
    if(target){
      const remainMs = Math.max(0, targetMs - elapsedMs);
      const rh = Math.floor(remainMs / 3600000);
      const rm = Math.floor((remainMs % 3600000) / 60000);
      target.textContent = elapsedHr >= s.protocol ? 'Target hit. End anytime.' : rh + 'h ' + rm + 'm to go';
    }
    if(bar) bar.style.width = pct + '%';
    btn.textContent = 'End fast';
    btn.style.background = 'var(--re)';
    btn.style.color = '#fff';
  };
  update();
  _fastingInterval = setInterval(update, 1000);
}

