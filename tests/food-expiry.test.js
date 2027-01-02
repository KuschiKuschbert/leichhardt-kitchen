// Chart cells from Food Acceptance Chart v2.0, page 1, in printed order.
// Months are calendar months. UB, BB and visual checks have separate meanings.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const expiry = require('../js/food-expiry.js');
const matrix = [
  '3 7 8m', '5 7 6m', '4 7 8m', '5 7 8m', '2 3 3m', '3 6 9m', '2 4 6m',
  '2 8 6m', '4 8 2m', '3 5 6m', '2 4 3m', '4 8 3m', '3 stop 2m',
  '3 6 2m', 'bb bb stop', '3 6 4m', '3 6 4m', '3 6 4m', '5 8 6m', '3 6 stop', '3 stop 3m',
  '4 8 1m', '4 stop stop', '3 stop stop',
  '4w stop stop', '1 stop stop', '2 stop stop', '1 stop stop', 'bb stop bb',
  'ub stop stop', 'ub stop stop', '3 stop ?', 'ub stop stop', '5 stop stop',
  'bb stop stop', 'bb stop stop', 'bb 1m 3m', 'bb 2m max1y', 'bb stop 3m',
  'bb stop 3m', 'bb stop stop', '4 stop stop', 'bb stop bb',
  'bb stop stop', 'visual ? stop', '5 10 stop', '4 8 stop', '7 10 stop', '5 10 bb'
];
const stores = ['fridge', 'vac', 'freezer'];
function cell(r) {
  if (r.maxMonths === 12) return 'max1y';
  if (r.months) return r.months + 'm';
  if (r.text === '4 weeks' && r.days === 28) return '4w';
  return r.days ? String(r.days) : { blocked: 'stop', useby: 'ub', bestbefore: 'bb', review: '?', quality: 'visual' }[r.kind];
}
assert.equal(expiry.categories.length, 49);
assert.equal(new Set(expiry.categories).size, 49);
expiry.categories.forEach((category, index) => {
  assert.equal(stores.map(storage => cell(expiry.rule(category, storage))).join(' '), matrix[index], category);
  assert.equal(expiry.rule(category, 'unknown').kind, 'review', category);
});
for (const category of [null, [], 'not a food', 'toString', '__proto__']) assert.equal(expiry.rule(category, 'fridge').kind, 'review');
for (const storage of ['refrigerated then frozen', 'FRIDGE', 'ambient', null, '__proto__']) assert.equal(expiry.rule('Soups', storage).kind, 'review');
// The usual spot for the one tap (2 Jan 2027): food with a fixed fridge time the head chef named. Never raw meat or fish, dairy, deli, frozen or packet food.
const usual = expiry.categories.filter(category => expiry.usualSpot(category));
assert.deepEqual(usual, ['Cooked fish (seafood row)', 'Cooked shellfish', 'Leftover cooked meat or vegetable dishes', 'Stock-based gravy and steak sauces', 'Leftover cooked poultry and fish', 'Soups', 'Vegetable-based pasta sauces', 'Cream-based sauces', 'Cooked rice and pasta', 'Prepared coleslaw, potato or pasta salad', 'Prepared side or garden salads', 'Fresh eggs out of shell', 'Hard-cooked eggs', 'Soft or semi-cooked eggs', 'House-made desserts', 'Cut or processed fruit and vegetables', 'Mesclun, rocket or spinach', 'Iceberg or cos lettuce']);
for (const category of usual) assert.ok(expiry.usualSpot(category) === 'fridge' && expiry.rule(category, 'fridge').days > 0, category);
for (const category of ['', null, 'not a food', 'toString', '__proto__']) assert.equal(expiry.usualSpot(category), '');
const monday = '2026-11-30', tue = '2026-12-01', wed = '2026-12-02', thu = '2026-12-03';
const base = Object.freeze({ category: 'Soups', storage: 'fridge', made: monday, tickAt: Date.parse('2026-11-29T14:00:00Z') });
function model(fields = {}, day = wed) {
  return expiry.classify(Object.freeze({ ...base, ...fields }), day);
}
assert.equal(model().state, 'due');
assert.equal(model().due, wed);
assert.equal(model({}, thu).state, 'overdue');
assert.equal(model({}, tue).state, 'upcoming');
assert.equal(model({storage: 'vac'}).due, '2026-12-05');
assert.equal(model({category: 'Fresh eggs out of shell'}, monday).state, 'due');
assert.equal(model({category: 'Fresh eggs in shell'}).due, '2026-12-27');
assert.equal(model({storage:'freezer'}).due, '2027-03-29');
assert.equal(model({category: 'Firm cheese (cheddar)', storage: 'vac', made: '2028-01-31', tickAt: null}, '2028-02-20').due, '2028-02-28');
assert.equal(model({category: 'Hard cheese (Parmesan)', storage: 'freezer'}).state, 'review');
const maximum = model({category: 'Hard cheese (Parmesan)', storage: 'freezer'});
assert.equal(maximum.chartCeiling, '2027-11-29');
assert.equal(maximum.due, '', 'an upper bound is not the batch date');
for (const fields of [
  {category:'Gravy'}, {category:'Whole fruit or vegetables',storage:'vac'}, {category:'Opened cottage cheese',storage:'freezer'},
  {category:'Milk'}, {category:'Whole fruit or vegetables'}, {category:'Firm cheese (cheddar)'}, {storage:'unknown'}, {made:''}, {made: 'bad'},
  {made:'2026-02-30'}, {made:wed}, {tickAt:123.4}, {useBy:'2026-2-3'}, {bestBefore:'bad'}, {checkOn:[]}, {recheckOn:'today'}
]) assert.equal(model(fields).state, 'review', JSON.stringify(fields));
assert.equal(model({category:'Cooked rice and pasta',storage:'vac',useBy:thu}).state, 'blocked');
assert.equal(model({made:'', sourceDay:monday}).chartDue, '', 'no implied prep date');
const late = model({tickAt:Date.parse('2026-11-30T14:00:00Z')}, monday);
assert.equal(late.state, 'future', 'wait until it has actually been entered, in Queensland');
assert.equal(model({tickAt:Date.parse('2026-11-30T14:00:00Z')}).due, wed, 'no extension for a late tick');
const cap = model({useBy:tue});
assert.deepEqual([cap.due, cap.useBy, cap.chartDue, cap.kind], [tue,tue,wed,'useby']);
assert.equal(model({useBy:thu}).due, wed);
assert.equal(model({useBy:'2026-11-29'}).state, 'overdue');
assert.equal(model({category:'Milk',useBy:wed}).state, 'due');
assert.equal(model({category:'Milk',useBy:tue}).state, 'overdue');
for (const incomplete of [{category:''}, {storage:'unknown'}, {made:''}]) {
  const expired = model({...incomplete,useBy:tue});
  assert.equal(expired.state,'overdue');
  assert.equal(expired.kind,'useby');
  assert.equal(expired.due,tue);
  assert.equal(model({...incomplete,useBy:wed}).state,'due');
}
const qualityRows = [
  {category:'Whole fruit or vegetables',checkOn:wed},
  {category:'Firm cheese (cheddar)',bestBefore:wed}
];
for (const fields of qualityRows) {
  assert.equal(model(fields).state, 'quality');
  assert.equal(model(fields, thu).state, 'quality', 'a late quality check does not become an expiry');
  assert.equal(model({...fields,qualityOn:tue}).state, 'quality', 'an early inspection does not clear a later assessment');
  assert.equal(model({...fields,qualityOn:thu}).state, 'quality', 'future marks do not affect earlier views');
  assert.equal(model({...fields,qualityOn:wed}, thu).state, 'quiet');
  const found = model({...fields,qualityOn:wed,recheckOn:thu}, thu);
  assert.equal(found.state, 'stock');
  assert.equal(found.qualityChecked, true);
  assert.equal(found.qualityDue, wed);
  assert.equal(found.recheck, thu);
  assert.equal(model({...fields,recheckOn:wed}).state, 'quality', 'one tub may have two outstanding checks');
  assert.equal(model({...fields,recheckOn:wed}).recheck, wed);
  assert.equal(model({...fields,useBy:tue}).kind, 'useby');
  assert.equal(model({...fields,useBy:wed}).kind, 'useby', 'use-by wins a same-day tie');
  assert.equal(model({...fields,useBy:thu,qualityOn:wed}, thu).state, 'due');
  assert.equal(model({...fields,useBy:thu}, thu).due, thu, 'past quality check cannot hide a real use-by');
  assert.equal(model({...fields,useBy:thu,qualityOn:wed}, '2026-12-04').state, 'overdue');
}
assert.equal(model({recheckOn:tue}, tue).state, 'stock');
assert.equal(model({recheckOn:tue}, tue).due, wed);
assert.equal(model({recheckOn:thu}).recheck, '', 'tomorrow’s follow-up stays quiet today');
assert.equal(model({recheckOn:tue}).state, 'due');
assert.equal(model({recheckOn:tue}, thu).state, 'overdue');
assert.equal(model({recheckOn:tue}, thu).recheck, tue, 'unacknowledged stock checks carry forward');
for (const outcome of ['used','discarded','cancelled']) {
  const closed = model({outcome,recheckOn:wed});
  assert.equal(closed.state, 'terminal');
  assert.equal(closed.recheck, '');
  assert.equal(closed.attention, false);
}
for (const date of [null, {}, '2026-02-29', '2026-11-30T12:00:00Z', '0', '9999-13-01']) assert.equal(expiry.validDate(date), false);
assert.equal(expiry.addDays('2028-02-28', 1), '2028-02-29');
assert.equal(expiry.addDays('2026-02-30', 1), '');
assert.equal(expiry.addDays('9999-12-31', 1), '');
assert.equal(expiry.addDays(monday, 0.5), '');
assert.equal(expiry.classify(null, wed).state, 'review');
assert.equal(expiry.classify(base,'2026-00-01').state, 'review');
const context = {window:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../js/food-expiry.js'), 'utf8'), context);
const browser = context.window.LK_FOOD_EXPIRY;
assert.deepEqual(JSON.parse(JSON.stringify(browser.classify(base,wed))), model());
assert.deepEqual(JSON.parse(JSON.stringify(browser.matchFoodCategory('cracked eggs'))), {status:'matched',categories:['Fresh eggs out of shell']});
console.log('Food expiry: 147 storage cells, actual prep dates, package limits, physical and quality outcomes, and browser parity checked.');
