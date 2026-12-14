// Pure supplier sales contracts. All POS rows and catalogue items here are synthetic.
const assert = require('node:assert/strict');
const S = require('../js/supplier-sales-core.js');
const C = require('../js/supplier-core.js');

const supplierId = 'sample-supplier';
const schnitzel = { id: 'sample-schnitzel', pack: '30 pieces', orderUnit: 'pack', parUnit: 'pieces', factor: 30 };
const rump = { id: 'sample-rump', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
const mince = { id: 'sample-mince', pack: '', orderUnit: '', parUnit: '', factor: 0 };
const catalogue = [{ id: supplierId, items: [schnitzel, rump, mince] }];

function report(rows) { return { start: '2024-02-26', end: '2024-03-03', rows }; }
function row(name, qty) { return { name, qty }; }
function part(item, amount, unit, perOrder, overrides) {
  return { sid: supplierId, iid: item.id, amount, unit, perOrder, orderUnit: item.orderUnit,
    catalogueKey: S.catalogKey(item), ...overrides };
}
function link(name, ...parts) { return { name, parts }; }
function get(result, item) { return result.suggestions.get(S.itemKey(supplierId, item.id)); }
function invalid(action) { assert.throws(action, error => error && error.code === 'invalid'); }
function test(name, run) { run(); console.log('PASS ' + name); }

test('inclusive calendar weeks validate across leap day and cannot end after the kitchen date', () => {
  const data = report([row('A dish', 1)]);
  assert.deepEqual(S.validateReport(data, '2024-03-03'), data);
  invalid(() => S.validateReport(data, '2024-03-02'));
  invalid(() => S.validateReport({ ...data, end: '2024-03-04' }, '2024-03-04'));
  invalid(() => S.validateReport({ ...data, start: '2023-02-29', end: '2023-03-06' }, '2024-03-03'));
  invalid(() => S.validateReport({ ...data, end: '2024-03-3' }, '2024-03-03'));
});

test('only normalised names and bounded numeric counts survive validation', () => {
  const rows = [row('Zulu', 4), row('Chicken Schnitzel', 200), row(' chicken    schnitzel ', 140)];
  const expected = [row('Chicken Schnitzel', 340), row('Zulu', 4)];
  assert.deepEqual(S.validateReport(report(rows)).rows, expected);
  assert.deepEqual(S.validateReport(report([...rows].reverse())).rows, expected);
  assert.equal(S.nameKey(' Italian  Schnitzel (1) '), 'italian schnitzel (1)');
  for (const quantity of ['10', -1, NaN, Infinity, 1000001]) invalid(() => S.validateReport(report([row('A dish', quantity)])));
  invalid(() => S.validateReport(report([row('Dish', 1000000), row('DISH', 1)])));
  invalid(() => S.validateReport(report([{ name: 'A dish', qty: 1, revenue: 1 }])));
  invalid(() => S.validateReport(report([])));
  invalid(() => S.validateReport(report(Array(1001).fill(rows[0]))));
});

test('part validation uses the book’s units and checks source shape before storage', () => {
  const named = S.validateLink(link(' A  dish ', part(rump, 250, 'grams')));
  assert.equal(named.name, 'A dish');
  assert.equal(named.parts[0].unit, 'g');
  assert.equal(named.parts[0].perOrder, 1000);
  assert.deepEqual(S.validateLink(link('To ignore')), { name: 'To ignore', parts: [] });
  invalid(() => S.validateLink(link('A dish', part(rump, 250, 'g', 1))));
  invalid(() => S.validateLink(link('A dish', part(schnitzel, 1, 'pieces'))));
  invalid(() => S.validateLink(link('A dish', part(rump, 0, 'g'))));
  invalid(() => S.validateLink(link('A dish', part(rump, 250, 'g', null, { sid: 'bad:id' }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 250, 'g', null, { catalogueKey: '' }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 250, 'g', null, { extra: 1 }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 250, 'g'), part(rump, 250, 'g'))));
  invalid(() => S.validateLink(link('A dish', ...Array(9).fill(part(rump, 250, 'g')))));
  invalid(() => S.validateSales(null, [link('A dish'), link(' a   DISH ')]));
  invalid(() => S.validateSales(null, Array(1001).fill(link('A dish'))));
  assert.deepEqual(S.validateSales(null, [link('Zulu'), link('A dish')]).links, [link('A dish'), link('Zulu')]);
});

test('confirm only mapped lines, sum before pack rounding and return ordinary order quantities', () => {
  const weekly = report([row('Chicken Schnitzel', 200), row('Schnitzel Lunch', 140), row('250 g Rump', 188),
    row('Beef Mince', 111), row('Unknown Special', 9), row('Not ordered', 0), row('Ignore this', 15)]);
  const links = [
    link('Chicken schnitzel', part(schnitzel, 1, 'pieces', 30)),
    link('Schnitzel Lunch', part(schnitzel, 1, 'piece', 30)),
    link('250 g Rump', part(rump, 250, 'g')),
    link('Beef Mince', part(mince, 0.16, 'kg', 1, { orderUnit: 'kilos' })),
    link('Ignore this')
  ];
  const result = S.suggest(weekly, links, catalogue);
  const pack = get(result, schnitzel);
  assert.deepEqual([pack.amount, pack.unit, pack.qty], [12, 'packs', '12 packs']);
  assert.match(pack.reason, /340 pieces.*30 pieces.*Rounded up/);
  assert.equal(get(result, rump).qty, '47 kg');
  assert.equal(get(result, mince).qty, '17.76 kg');
  assert.equal(C.parseQuantity(get(result, mince).qty, mince.orderUnit).unit, 'kg');
  assert.deepEqual(result.review.map(entry => entry.name), ['Unknown Special']);
  assert.equal(mince.orderUnit, '');
  const exactlyAcrossThree = S.suggest(report([row('A', 10), row('B', 10), row('C', 10)]),
    ['A', 'B', 'C'].map(name => link(name, part(schnitzel, 1, 'pieces', 30))), catalogue);
  assert.equal(get(exactlyAcrossThree, schnitzel).qty, '1 packs');
});

test('all portions on a stale, archived or conflicting recipe are held', () => {
  const links = [
    link('Combo', part(rump, 1, 'kg'), part(schnitzel, 1, 'pieces', 30)),
    link('Solo rump', part(rump, 1, 'kg'))
  ];
  const weekly = report([row('Combo', 5), row('Solo rump', 2)]);
  const equivalents = { ...schnitzel, orderUnit: 'packs', pack: '   30 PIECES ', parUnit: 'pcs' };
  assert.equal(S.catalogKey(equivalents), S.catalogKey(schnitzel));
  for (const changed of [{ ...schnitzel, pack: '24 pieces' }, { ...schnitzel, archived: true }, { ...schnitzel, factor: 24 }, { ...schnitzel, orderUnit: 'bags' }]) {
    const result = S.suggest(weekly, links, [{ id: supplierId, items: [changed, rump] }]);
    assert.equal(result.suggestions.size, 1);
    assert.equal(get(result, rump).qty, '2 kg');
    assert.deepEqual(result.review.map(entry => entry.name), ['Combo']);
    assert.deepEqual(result.review[0].link, S.validateLink(links[0]));
  }
  const missing = S.suggest(weekly, links, [{ id: supplierId, items: [rump] }]);
  assert.equal(missing.review.length, 1);
  const incorrect = S.suggest(weekly, [link('Combo', part(schnitzel, 1, 'pieces', 29))], catalogue);
  assert.match(incorrect.review[0].reason, /conversion differs/);
  assert.equal(incorrect.suggestions.size, 0);
});

test('conflicting explicit conversion rates hold each affected recipe in either input order', () => {
  const item = { ...schnitzel, parUnit: '', factor: 0 };
  const catalog = [{ id: supplierId, items: [item, rump] }];
  const weekly = report([row('Dish A', 1), row('Dish B', 1)]);
  const links = [link('Dish A', part(item, 200, 'g', 1000), part(rump, 1, 'kg')), link('Dish B', part(item, 0.3, 'kg', 2))];
  for (const pair of [links, [...links].reverse()]) {
    const result = S.suggest(weekly, pair, catalog);
    assert.equal(result.suggestions.size, 0);
    assert.deepEqual(result.review.map(entry => entry.name), ['Dish A', 'Dish B']);
  }
  const equivalent = [links[0], link('Dish B', part(item, 0.3, 'kg', 1))];
  assert.equal(get(S.suggest(weekly, equivalent, catalog), item).amount, 1);
});

test('ambiguous mapping and amounts beyond the order parser limit remain for review', () => {
  const weekly = report([row('Dish A', 100000), row('Dish B', 2)]);
  const result = S.suggest(weekly, [
    link('Dish A', part(rump, 1, 'kg')),
    link('Dish B', part(schnitzel, 1, 'pieces', 30)),
    link('dish b')
  ], catalogue);
  assert.equal(result.suggestions.size, 0);
  assert.match(result.review[0].reason, /cannot be entered/);
  assert.match(result.review[1].reason, /More than one/);
});

const smallSteak = { id: 'cut-250', pack: '8 each', orderUnit: 'box', parUnit: 'pieces', factor: 8 };
const largeSteak = { id: 'cut-500', pack: '4 each', orderUnit: 'box', parUnit: 'pieces', factor: 4 };
const cuts = [{ id: supplierId, items: [smallSteak, largeSteak, rump] }];
const cutParts = [
  link('Small plate', part(smallSteak, 1, 'pieces', 8)),
  link('Board', part(smallSteak, 1, 'pieces', 8)),
  link('Large plate', part(largeSteak, 1, 'pieces', 4))
];
function sold(date, name, qty) { return { date, name, qty }; }
function sample(start, end, rows, days = []) { return { report: { start, end, rows }, days }; }
const firstWeek = sample('2024-03-04', '2024-03-10',
  [row('Small plate', 7), row('Board', 4), row('Large plate', 9), row('Other', 1)],
  [sold('2024-03-04', 'Small plate', 5), sold('2024-03-04', 'Board', 4), sold('2024-03-05', 'Small plate', 2),
    sold('2024-03-04', 'Large plate', 9), sold('2024-03-06', 'Other', 1)]);
const secondWeek = sample('2024-03-11', '2024-03-17', [row('Small plate', 5), row('Board', 2), row('Large plate', 1)],
  [sold('2024-03-11', 'Small plate', 5), sold('2024-03-11', 'Board', 2), sold('2024-03-12', 'Large plate', 1)]);
function cutForecast(weeks, item, options = {}, links = cutParts) {
  return S.forecast(weeks, links, cuts, { sid: supplierId, iid: item.id, start: '2024-03-18', end: '2024-03-18', ...options });
}

test('the whole dated export reconciles by product, with bounded dates and canonical spellings', () => {
  const weekly = report([row('Dish', 0.3), row('Other', 0)]);
  assert.deepEqual(S.validateDays(weekly, []), []);
  assert.deepEqual(S.validateDays(weekly, [sold('2024-02-26', 'DISH', 0.1), sold('2024-02-26', ' dish ', 0.2)]),
    [sold('2024-02-26', 'Dish', 0.1 + 0.2)]);
  for (const bad of [[sold('2024-02-29', 'Dish', 1)], [sold('2024-03-04', 'Dish', 0.3)],
    [sold('2024-02-30', 'Dish', 0.3)], [sold('2024-02-29', 'Unknown', 0.3)],
    [sold('2024-02-29', 'Dish', -1)], [sold('2024-02-29', 'Other', 0)], Array(7001).fill(sold('2024-02-29', 'Dish', 0))]) {
    invalid(() => S.validateDays(weekly, bad));
  }
});

test('pre-cut IDs stay separate, dish aliases consolidate and whole packs round after usable stock and incoming', () => {
  const weeks = [firstWeek, secondWeek], options = { end: '2024-03-19' };
  const small = cutForecast(weeks, smallSteak, options);
  assert.deepEqual([small.amount, small.weekly, small.weeks, small.datedWeeks, small.source, small.unit, small.perOrder],
    [9, 9, 2, 2, 'daily', 'pieces', 8]);
  assert.deepEqual(small.dates, [{ date: '2024-03-18', amount: 8 }, { date: '2024-03-19', amount: 1 }]);
  assert.equal(cutForecast(weeks, largeSteak, options).amount, 5);
  assert.equal(S.orderTopUp(small, 0, 0).qty, '2 boxes');
  assert.equal(S.orderTopUp(small, 0, 1).qty, '1 boxes');
  assert.equal(S.orderTopUp(small, 2, 7).amount, 0);
  assert.equal(S.orderTopUp(small, 0, null), null);
  assert.equal(S.prepTopUp(small, 2, 0).qty, '7 pieces');
  assert.equal(S.prepTopUp(small, 2, 12).qty, '10 pieces');
  assert.equal(S.prepTopUp(small, 12, 9).amount, 0);
  assert.equal(S.prepTopUp(small, { amount: 0, unit: 'g' }, 0), null);
});

test('weekly-only needs an explicit horizon count and entirely absent weeks do not train a zero', () => {
  const weeklyOnly = { report: firstWeek.report, days: [] };
  const absent = sample('2024-03-11', '2024-03-17', [row('Other', 12)], [sold('2024-03-11', 'Other', 12)]);
  const summary = cutForecast([weeklyOnly, absent], smallSteak);
  assert.deepEqual([summary.amount, summary.weekly, summary.weeks, summary.datedWeeks, summary.source], [null, 11, 1, 0, 'weekly']);
  assert.equal(S.orderTopUp(summary, 0, 0), null);
  assert.equal(cutForecast([weeklyOnly], smallSteak, { allocation: 0 }).amount, 0);
  assert.equal(cutForecast([weeklyOnly], smallSteak, { allocation: 4 }).source, 'allocation');
  invalid(() => cutForecast([weeklyOnly], smallSteak, { allocation: -1 }));
  assert.equal(cutForecast([absent], smallSteak, { allocation: 4 }).source, 'none');
  assert.equal(cutForecast([], largeSteak).weekly, null);
  assert.equal(cutForecast([firstWeek], smallSteak, { start: '2024-03-21', end: '2024-03-21' }).amount, null);
  assert.equal(cutForecast([firstWeek], smallSteak, { start: '2024-03-20', end: '2024-03-20' }).amount, 0);
});

test('weekly corrections replace earlier counts, overlapping weeks and future training are withheld', () => {
  const correction = sample(firstWeek.report.start, firstWeek.report.end, [row('Small plate', 2)], [sold('2024-03-04', 'Small plate', 2)]);
  const corrected = cutForecast([firstWeek, correction], smallSteak);
  assert.deepEqual([corrected.amount, corrected.weeks], [2, 1]);
  assert.equal(S.productForecast([firstWeek, correction], ' small PLATE ', '2024-03-18', '2024-03-18').amount, 2);
  assert.equal(cutForecast([firstWeek], smallSteak, { start: '2024-03-05', end: '2024-03-06' }).amount, null);
  const overlap = sample('2024-03-05', '2024-03-11', [row('Small plate', 99)]);
  assert.equal(cutForecast([firstWeek, overlap], smallSteak, { allocation: 2 }).amount, null);
});

test('stale links hold the affected item without silently using just its other dishes', () => {
  const stale = link('Board', part(smallSteak, 1, 'pieces', 6));
  assert.equal(cutForecast([firstWeek], smallSteak, {}, [cutParts[0], stale]).source, 'none');
  assert.equal(cutForecast([firstWeek], smallSteak, {}, [cutParts[0], cutParts[0]]).source, 'none');
  assert.equal(cutForecast([firstWeek], smallSteak, {}, [cutParts[2]]).source, 'none');
});

test('compatible metric portions convert before top-up, incompatible portions need review', () => {
  const metric = [link('Board', part(rump, 0.25, 'kg')), link('Small plate', part(rump, 250, 'g'))];
  const demand = cutForecast([firstWeek], rump, {}, metric);
  assert.deepEqual([demand.unit, demand.amount, demand.perOrder], ['kg', 2.25, 1]);
  assert.equal(S.prepTopUp(demand, { amount: 500, unit: 'g' }, 1.5).qty, '1.75 kg');
  assert.equal(S.orderTopUp(demand, 0.5, { amount: 500, unit: 'g' }).qty, '1.25 kg');
  const mixed = [metric[0], link('Small plate', part(rump, 1, 'pieces', 4))];
  assert.equal(cutForecast([firstWeek], rump, {}, mixed).amount, null);
});

test('preparing once freezes the observed weeks while a new read uses its corrected counts', () => {
  const weeks = [structuredClone(firstWeek)], snapshot = S.prepareHistory(weeks);
  assert.equal(S.prepareHistory(snapshot), snapshot);
  assert.deepEqual(cutForecast(snapshot, smallSteak), cutForecast(weeks, smallSteak));
  weeks[0].report.rows[0].qty = 10;
  weeks[0].days[0].qty = 8;
  assert.equal(S.productForecast(snapshot, 'Small plate', '2024-03-18', '2024-03-18').amount, 5);
  assert.equal(S.productForecast(S.prepareHistory(weeks), 'Small plate', '2024-03-18', '2024-03-18').amount, 8);
});

// Import portion map (1 Dec 2026): name matches never guess, units first, changes are kept unless chosen
test('portion map name matches need every word and an agreeing size', () => {
  const kg = (id, name) => ({ id, name, pack: 'KG', orderUnit: 'kg', parUnit: 'kg', factor: 1, archived: false, aliases: [] });
  const shop = [{ id: 'meat', name: 'Sample Meats', items: [kg('rump250', 'SAMPLE RUMP G/FED 250GX4 R/W'), kg('shoulder', 'SAMPLE LAMB SHOULDER UN-NETTED'),
    kg('flank', 'SAMPLE FLANK STEAK'), kg('other', 'SAMPLE OTHER SUPPLIER PRODUCT')] }];
  const map = { rows: [['Steak', '250gm Rump'], ['Big steak', '500gm Rump'], ['Rissoles', 'Lamb Mince'], ['Flank', '350gm Flank'], ['Fish', 'Fish (supplier product to confirm)']]
    .map(([name, item]) => ({ name, item, qty: 1 })), ignore: [], units: [] };
  const picks = S.portionSuggestions(map, [], shop);
  assert.equal(picks.get('250gm rump').iid, 'rump250');
  assert.equal(picks.get('350gm flank').iid, 'flank');
  assert.equal(picks.has('500gm rump'), false, 'a 500 g rump is never matched to the 250 g rump');
  assert.equal(picks.has('lamb mince'), false, 'lamb mince is never matched to a lamb shoulder');
  assert.equal(picks.has('fish (supplier product to confirm)'), false, 'an item the map marks to confirm is never matched');
});

test('portion map plan: units first, counts per order unit, partial recipes, and changes kept by default', () => {
  const items = [schnitzel, rump, mince].map(i => ({ ...i, name: 'SAMPLE ' + i.id, archived: false, aliases: [] }));
  const shop = [{ id: supplierId, name: 'Sample', items }];
  const map = { rows: [{ name: 'Parma', item: 'Schnitzel', qty: 1 }, { name: 'Seniors parma', item: 'Schnitzel', qty: 0.5 },
    { name: 'Steak', item: 'Rump', qty: 0.25 }, { name: 'Burger', item: 'Mince', qty: 0.16 }, { name: 'Board', item: 'Rump', qty: 0.25, partial: true }],
    ignore: [{ name: 'Gravy' }], problems: [], units: [{ name: 'Schnitzel', unit: 'each', pack: 30, yield: 1 }, { name: 'Rump', unit: 'kg', pack: null, yield: 1 }, { name: 'Mince', unit: 'kg', pack: null, yield: 1 }] };
  const chosen = new Map([['schnitzel', { sid: supplierId, iid: schnitzel.id }], ['rump', { sid: supplierId, iid: rump.id }], ['mince', { sid: supplierId, iid: mince.id }]]);
  const plan = S.planPortionMap(map, report([row('Parma', 120), row('Steak', 80)]), [], shop, chosen, new Set());
  assert.deepEqual(plan.link.map(l => l.name).sort(), ['Parma', 'Seniors parma', 'Steak']);
  assert.equal(plan.link.find(l => l.name === 'Parma').parts[0].orders, 4, '120 parmas at one piece, 30 pieces a pack, is 4 packs');
  assert.deepEqual(plan.review.map(r => r.name).sort(), ['Board', 'Burger']);
  assert.match(plan.review.find(r => r.name === 'Burger').reason, /no order unit yet/);
  assert.deepEqual(plan.ignore, ['Gravy']);
  // A re-import with a changed portion keeps the book unless the chef chooses the map
  const changed = { ...map, rows: map.rows.map(r => r.name === 'Steak' ? { ...r, qty: 0.3 } : r) };
  const kept = S.planPortionMap(changed, null, plan.links, shop, chosen, new Set());
  assert.equal(kept.differ.length, 1);
  assert.equal(kept.links.find(l => l.name === 'Steak').parts[0].amount, 0.25);
  const used = S.planPortionMap(changed, null, plan.links, shop, chosen, new Set(['steak']));
  assert.equal(used.links.find(l => l.name === 'Steak').parts[0].amount, 0.3);
  // A supplier item's units changed since linking: the same amount is still shown as different, with the reason
  const moved = shop.map(s => ({ ...s, items: s.items.map(i => i.id === rump.id ? { ...i, pack: '5 kg' } : i) }));
  const paused = S.planPortionMap(map, null, plan.links, moved, chosen, new Set());
  assert.equal(paused.differ.find(d => d.name === 'Steak').catalogueChanged, true);
});

// The days an order covers by default (council, 13 Dec 2026, condition 7). A supplier with a 15:00 cut-off on Sunday
// for Monday and on Wednesday for Thursday. Queensland is UTC+10 with no daylight saving.
test('the cover days run to the day before the next delivery and move at the cut-off, not at midnight or 04:00', () => {
  const at = (day, hhmm) => Date.parse(day + 'T' + hhmm + ':00+10:00');
  const cut = (day, del, extra) => ({ cutoffId: 'north', at: at(day, '15:00'), deliveryDay: del, hol: false, done: false, ...extra });
  const list = [cut('2026-12-13', '2026-12-14'), cut('2026-12-16', '2026-12-17'), cut('2026-12-20', '2026-12-21'), cut('2026-12-23', '2026-12-24'),
    { cutoffId: 'other', at: at('2026-12-14', '10:00'), deliveryDay: '2026-12-15' }];
  const before = S.coverDays(list, 'north', at('2026-12-13', '14:59'), '2026-12-13');
  assert.deepEqual(before, { from: '2026-12-13', until: '2026-12-16', delivery: '2026-12-14', next: '2026-12-17', placed: false });
  // A minute after the cut-off the order is for Thursday's delivery, to last until the next Monday's
  const after = S.coverDays(list, 'north', at('2026-12-13', '15:01'), '2026-12-13');
  assert.deepEqual([after.delivery, after.until], ['2026-12-17', '2026-12-20']);
  // Midnight and 04:00 change the kitchen's today only: the days to cover still end on the same day
  assert.equal(S.coverDays(list, 'north', at('2026-12-14', '00:01'), '2026-12-13').until, '2026-12-20');
  assert.equal(S.coverDays(list, 'north', at('2026-12-14', '04:01'), '2026-12-14').until, '2026-12-20');
  assert.equal(S.coverDays(list, 'north', at('2026-12-14', '04:01'), '2026-12-14').from, '2026-12-14');
  // An order already placed for that delivery is said, so it is never treated as nothing coming
  assert.equal(S.coverDays([cut('2026-12-13', '2026-12-14', { done: true }), list[1]], 'north', at('2026-12-13', '09:00'), '2026-12-13').placed, true);
  // The book does not guess: no cut-off, one delivery only (weekly), a holiday order, or dates out of order
  assert.equal(S.coverDays(list, '', at('2026-12-13', '09:00'), '2026-12-13'), null);
  assert.equal(S.coverDays([list[0]], 'north', at('2026-12-13', '09:00'), '2026-12-13'), null);
  assert.equal(S.coverDays([cut('2026-12-13', '2026-12-14', { hol: true }), list[1]], 'north', at('2026-12-13', '09:00'), '2026-12-13'), null);
  assert.equal(S.coverDays([list[1], cut('2026-12-16', '2026-12-15')], 'north', at('2026-12-13', '09:00'), '2026-12-13'), null);
});

// The row's On hand count, in the row's own unit, against the link's portion unit (council, 13 Dec 2026)
test('on hand in kg counts against a link in grams, and a count in the order unit uses its pack size', () => {
  const rumpNeed = { amount: 5300, unit: 'g', perOrder: 1000, orderUnit: 'kg' }, caseNeed = { amount: 20, unit: 'pieces', perOrder: 5, orderUnit: 'cases' };
  assert.equal(S.countIn({ amount: 1.5, unit: 'kg' }, rumpNeed), 1500);
  assert.equal(S.countIn({ amount: 2, unit: 'case' }, caseNeed), 10);
  assert.equal(S.countIn({ amount: 2, unit: 'bags' }, caseNeed), null);
  assert.equal(S.countIn({ amount: 2, unit: '' }, rumpNeed), null);
  const top = S.orderTopUp({ amount: 5300, unit: 'g', perOrder: 1000, orderUnit: 'kg' }, { amount: 1.5, unit: 'kg' }, 0);
  assert.equal(top.qty, '3.8 kg');
});

// Recipe cards fill the one-dish link (step 2 of the sales links mix, 13 Dec 2026). Cards, items and dishes are made up.
const cardRump = { id: 'card-rump', kind: 'main', name: '250 g Rump', avc: '250G Rump S26', ingredients: [
  { q: '250 g', name: 'Rump', note: 'grain-fed' }, { q: '1 g', name: 'Sea salt flakes' },
  { q: '80 ml', name: 'Mushroom sauce', link: 'mushroom-sauce' }, { q: '[Qty]', name: 'Garnish' }] };
const cardBigRump = { id: 'card-rump-500', kind: 'main', name: '500 g Rump', ingredients: [{ q: '500 g', name: 'Rump', note: 'grain-fed' }] };
const cardFrench = { id: 'card-french', kind: 'main', name: 'Schnitzel French', ingredients: [{ q: '1', name: 'Chicken schnitzel', note: 'hand cut' }] };
const cardMexican = { id: 'card-mexican', kind: 'main', name: 'Schnitzel Mexican', ingredients: [{ q: '1', name: 'Chicken schnitzel', note: 'panko' }] };
const cardParmy = { id: 'card-parmy', kind: 'main', name: 'Parmy', ingredients: [{ q: '1', name: 'Chicken schnitzel', note: 'hand cut' }] };
const cardSoon = { id: 'card-soon', kind: 'main', name: 'Pie of the Day', ingredients: [{ q: '[Qty]', name: 'Pie' }, { q: '[Qty]', name: 'Mash', link: 'mash' }] };
const cardBatch = { id: 'card-batch', kind: 'batch', name: '250 g Rump', ingredients: [] };
const cards = [cardRump, cardBigRump, cardFrench, cardMexican, cardParmy, cardSoon, cardBatch];
const steak = { id: 'sample-steak', name: 'RUMP STEAK GRAIN FED', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
const handCut = { id: 'sample-hand', name: 'CHICKEN SCHNITZEL HAND CUT', pack: '30 pieces', orderUnit: 'case', parUnit: 'pieces', factor: 30 };
const panko = { id: 'sample-panko', name: 'CHICKEN SCHNITZEL PANKO', pack: '30 pieces', orderUnit: 'case', parUnit: 'pieces', factor: 30 };
const cardCatalogue = [{ id: supplierId, name: 'Sample', items: [steak, handCut, panko] }];

test('a till name finds its one dish card, however its spacing, case and season tag are written', () => {
  for (const name of ['250 g Rump', '250g rump', ' 250G RUMP ', '250G Rump S26', '250gm Rump']) assert.equal(S.dishCard(name, cards).recipe, cardRump, name);
  // a batch recipe with the same name is not a dish; a different size, a word more, or nothing typed gives no card
  for (const name of ['300g Rump Special', '250 g Rump Special', '', 'Rump']) assert.equal(S.dishCard(name, cards).recipe, null, name);
  assert.equal(S.dishCard('300g Rump Special', cards).reason, 'none');
  // two dish cards with the same name give none: the chef chooses
  assert.deepEqual(S.dishCard('250 g Rump', [...cards, { ...cardRump, id: 'card-rump-copy' }]), { recipe: null, reason: 'several' });
});

test('a card reads its amounts, asks the unit of a bare 1, and names house recipes and To come', () => {
  const lines = S.cardLines(cardRump);
  assert.deepEqual(lines.map(l => [l.name, l.kind, l.amount, l.unit]), [['Rump', 'amount', 250, 'g'], ['Sea salt flakes', 'amount', 1, 'g'],
    ['Mushroom sauce', 'house', 0, ''], ['Garnish', 'toCome', 0, '']]);
  assert.deepEqual(S.cardLines(cardFrench).map(l => [l.kind, l.amount, l.unit]), [['amount', 1, '']]);
  assert.deepEqual(S.cardLines(cardSoon).map(l => l.kind), ['toCome', 'house']);
  // the name and note together tell the two schnitzels apart
  assert.notEqual(S.cardLines(cardFrench)[0].key, S.cardLines(cardMexican)[0].key);
});

test('250 g on the card fills against a kg item by name; salt with no item and a 300 g till name are not filled', () => {
  const fill = S.cardFill('250g Rump', cardRump, [], cards, cardCatalogue);
  const rumpLine = fill.lines.find(l => l.name === 'Rump'), salt = fill.lines.find(l => l.name === 'Sea salt flakes');
  assert.deepEqual([rumpLine.item, rumpLine.from, rumpLine.till], [{ sid: supplierId, iid: steak.id }, 'name', undefined]);
  assert.equal(salt.item, null);
  // the card's 250 g is a starting point: the link is valid once the chef answers trim (10 % on top is 275 g)
  assert.equal(S.withTrim(250, 'g', 10), 275);
  assert.equal(S.withTrim(250, 'g', 0), 250);
  assert.equal(S.withTrim(0.25, 'kg', 10), 0.275);
  for (const unanswered of [undefined, '', -5, 100, 'ten']) assert.equal(S.withTrim(250, 'g', unanswered === '' ? NaN : unanswered), null, String(unanswered));
  const saved = S.validateLink(link('250g Rump', part(steak, S.withTrim(250, 'g', 10), 'g', 1000)));
  assert.equal(saved.parts[0].amount, 275);
  // a till name with another size: the card is offered, its amount is not (the chef types it)
  const big = S.cardFill('300g Rump Special', cardRump, [], cards, cardCatalogue).lines.find(l => l.name === 'Rump');
  assert.deepEqual(big.till, { amount: 300, unit: 'g' });
  assert.equal(S.cardFill('0.25kg Rump', cardRump, [], cards, cardCatalogue).lines[0].till, undefined);
});

test('a bare 1 against pieces in a case asks how many are in the case before it saves', () => {
  invalid(() => S.validateLink(link('Schnitzel French', part(handCut, 1, 'pieces', undefined))));
  assert.equal(S.validateLink(link('Schnitzel French', part(handCut, 1, 'pieces', 30))).parts[0].perOrder, 30);
});

test('the French and Mexican schnitzels keep their own supplier item; links that disagree give none', () => {
  // the two items tie on the name, so only memory can fill them, and only from the same name and note
  const empty = S.cardFill('Parmy', cardParmy, [], cards, cardCatalogue).lines[0];
  assert.equal(empty.item, null);
  const links = [link('Schnitzel French', part(handCut, 1, 'pieces', 30)), link('Schnitzel Mexican', part(panko, 1, 'pieces', 30))];
  assert.deepEqual(S.cardFill('Parmy', cardParmy, links, cards, cardCatalogue).lines[0].item, { sid: supplierId, iid: handCut.id });
  assert.equal(S.cardFill('Parmy', cardParmy, links, cards, cardCatalogue).lines[0].from, 'links');
  const cardTaco = { id: 'card-taco', kind: 'main', name: 'Schnitzel Taco', ingredients: [{ q: '1', name: 'Chicken schnitzel', note: 'panko' }] };
  assert.deepEqual(S.cardFill('Schnitzel Taco', cardTaco, links, [...cards, cardTaco], cardCatalogue).lines[0].item, { sid: supplierId, iid: panko.id });
  // the dish's own saved link is not its memory
  assert.equal(S.cardFill('Schnitzel French', cardFrench, links.slice(0, 1), cards, cardCatalogue).lines[0].item, null);
  const disagree = [links[0], link('Parmy', part(panko, 1, 'pieces', 30))];
  assert.equal(S.cardFill('Schnitzel Taco', cardFrench, disagree, cards, cardCatalogue).lines[0].item, null);
  // a part pairs with the line it fits: 275 g of rump is the rump line, never the 1 g of salt
  const memory = S.cardMemory([link('250g Rump', part(steak, 0.275, 'kg', 1))], cards, cardCatalogue);
  assert.deepEqual([...memory.keys()], [S.cardLines(cardRump)[0].key]);
  // an archived item is never offered from memory
  const archived = [{ ...cardCatalogue[0], items: [{ ...handCut, archived: true }, panko] }];
  const fromArchived = S.cardFill('Parmy', cardParmy, links, cards, archived).lines[0];
  assert.deepEqual([fromArchived.item.iid, fromArchived.from], [panko.id, 'name'], 'with hand cut archived, the one schnitzel left matches by name');
});

test('a card that is all To come fills nothing, and an item’s week adds every dish that uses it', () => {
  assert.deepEqual(S.cardFill('Pie of the Day', cardSoon, [], cards, cardCatalogue).lines.filter(l => l.item), []);
  const week = report([row('250g Rump', 39), row('500g Rump', 12), row('Schnitzel French', 30)]);
  const links = [link('250g Rump', part(steak, 250, 'g', 1000)), link('500g Rump', part(steak, 0.5, 'kg', 1)), link('Schnitzel French', part(handCut, 1, 'pieces', 30))];
  assert.deepEqual(S.itemWeek(week, links, supplierId, steak.id, 'kg'), { total: 15.75, names: ['250g Rump', '500g Rump'], partial: false });
  assert.deepEqual(S.itemWeek(week, links, supplierId, handCut.id, 'kg'), { total: 0, names: [], partial: true });
});

// The till's own names (13 Dec 2026, from the head chef's phone): a likely card is offered, never filled, and only one
test('a till name finds its likely card: the one card with every word, Add lines to their topper, a serve size said', () => {
  const card = (id, kind, name, extra) => ({ id, kind, name, ingredients: [], ...extra });
  const book = [
    card('wings', 'snack', 'Fried Chicken Wings'), card('parmy', 'main', 'Chicken Parmy'), card('mexican', 'main', 'Chicken Schnitzel Mexican'),
    card('cookie', 'dessert', 'Skillet Cookie'), card('calamari', 'snack', 'Salt and Szechuan Pepper Calamari'), card('calamari-top', 'side', 'Calamari Topper'),
    card('chicken-top', 'side', 'Chicken Topper'), card('prawn-top', 'side', 'Prawn Topper'), card('diane', 'batch', 'Diane Sauce'),
    card('barra', 'main', 'Barramundi')
  ];
  const guess = name => { const g = S.dishGuess(name, book); return g.recipe ? g.recipe.id : g.reason; };
  assert.equal(guess('Chicken Wings - Small'), 'wings');
  assert.equal(guess('Chicken Parma (Special)(Mexican)'), 'parmy', 'words in brackets are set aside when the whole name finds no card');
  assert.equal(guess('Chicken Schnitzel (Mexican)'), 'mexican', 'words in brackets count first');
  assert.equal(guess('Cookie - Dessert'), 'cookie');
  assert.equal(guess('Add Calamari 2 - (Pasta/Salad Mod)'), 'calamari-top', 'an Add line goes to its topper when several cards share the word');
  assert.equal(guess('Add Chicken - (Pasta/Salad)'), 'chicken-top');
  assert.equal(guess('Add Prawns 1 - (Pasta/Salad Mod)'), 'prawn-top');
  assert.equal(guess('Calamari'), 'several', 'no Add: two calamari cards, so no guess');
  assert.equal(guess('Chicken'), 'several');
  assert.equal(guess('$$ Sauce Dianne'), 'none', 'a batch is not a dish, and Dianne is not Diane');
  assert.equal(guess('Add Halloumi - (Pasta/Salad Mod)'), 'none');
  assert.equal(guess(''), 'none');
  assert.equal(guess('Barramundi'), 'barra');
  assert.equal(S.dishCard('Chicken Wings - Small', book).recipe, null, 'the exact match is unchanged: the guess is its own step');
  assert.deepEqual(['Chicken Wings - Small', 'Kids Parmy', 'Chicken Parma (Special)', 'Small Chips'].map(S.tillPortion), ['Small', 'Kids', '', 'Small']);
});

test('a serve size in the till name leaves every card amount to the chef', () => {
  const small = S.cardFill('250g Rump - Small', cardRump, [], cards, cardCatalogue).lines[0];
  assert.equal(small.portion, 'Small');
  assert.equal(S.cardFill('250g Rump', cardRump, [], cards, cardCatalogue).lines[0].portion, undefined);
});

// Smarter sales links (head chef, 13 Dec 2026): most sold first, the same dish under another till name, the trim said before
test('most sold first: what the linked dishes count, and how many of the most sold still to link reach 80 %', () => {
  const r = (qty, linked) => ({ qty, linked });
  assert.deepEqual(S.salesCover([r(50, false), r(30, true), r(15, false), r(5, false), r(0, false)]), { total: 100, linked: 30, share: 0.3, top: 1 });
  assert.equal(S.salesCover([r(10, false), r(10, false), r(10, false), r(10, false), r(10, false)]).top, 4);
  assert.equal(S.salesCover([r(90, true), r(10, false)]).top, 0, 'already over 80 %: nothing more to say');
  assert.deepEqual(S.salesCover([]), { total: 0, linked: 0, share: 0, top: 0 });
});

test('the same dish under another till name: only the words in brackets differ, never a size or a serve', () => {
  const k = S.siblingKey;
  assert.equal(k('Chicken Parma (Special)(Mexican)'), 'chicken parma');
  assert.equal(k('Chicken Parma (Special)(Texan)'), 'chicken parma');
  assert.equal(k('Chicken Parma'), 'chicken parma');
  assert.equal(k('Add Prawns 1 - (Pasta/Salad Mod)'), k('Add Prawns 1 - (Steak Mod)'));
  assert.notEqual(k('Chicken Wings - Small'), k('Chicken Wings - Large'), 'a size outside the brackets is part of the name');
  for (const name of ['Rump (300g)', 'Chicken Parma (Kids)', 'Chips (Large)', 'Wedges (2 pc)', 'Chips (Regular)', '(Special)', '']) assert.equal(k(name), '', name);
});

test('the trim a saved link shows for its supplier item, worked out from its card and never stored', () => {
  const key = S.itemKey(supplierId, steak.id);
  const cardSandwich = { id: 'card-sandwich', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '150 g', name: 'Rump' }] };
  const cardOdd = { id: 'card-odd', kind: 'main', name: 'Odd Steak', ingredients: [{ q: '133 g', name: 'Rump' }] };
  const book = [...cards, cardSandwich, cardOdd];
  // 275 g on the 250 g card and 0.55 kg on the 500 g card are both 10 %: one answer, said twice
  const agree = S.trimMemory([link('250g Rump', part(steak, 275, 'g', 1000)), link('500 g Rump', part(steak, 0.55, 'kg', 1))], book, cardCatalogue);
  assert.deepEqual(agree.get(key), [{ pct: 10, name: '250g Rump', n: 2 }]);
  // answers that differ are both kept, most used first: 600 g on the 500 g card and 160 g on the 133 g card are both 20 %
  const differ = S.trimMemory([link('250g Rump', part(steak, 275, 'g', 1000)), link('500 g Rump', part(steak, 600, 'g', 1000)), link('Odd Steak', part(steak, 160, 'g', 1000))], book, cardCatalogue);
  assert.deepEqual(differ.get(key).map(m => [m.pct, m.n]), [[20, 2], [10, 1]]);
  // the gram is rounded: 133 g and 10 % is 146 g, still 10 %; a hand-typed 274 g on the 250 g card is 9.6 %
  assert.equal(S.trimMemory([link('Odd Steak', part(steak, 146, 'g', 1000))], book, cardCatalogue).get(key)[0].pct, 10);
  assert.equal(S.trimMemory([link('250g Rump', part(steak, 274, 'g', 1000))], book, cardCatalogue).get(key)[0].pct, 9.6);
  // the card a till name looks like counts too: Steak Sandwich (Lunch) is the Steak Sandwich card
  assert.equal(S.trimMemory([link('Steak Sandwich (Lunch)', part(steak, 165, 'g', 1000))], book, cardCatalogue).get(key)[0].pct, 10);
  // a bigger serve is not trim: Steak Sandwich (Large) at 240 g against the 150 g card says nothing
  assert.equal(S.trimMemory([link('Steak Sandwich (Large)', part(steak, 240, 'g', 1000))], book, cardCatalogue).size, 0);
  // no trim, a count, a dish with no card and an archived item say nothing
  assert.equal(S.trimMemory([link('250g Rump', part(steak, 250, 'g', 1000))], book, cardCatalogue).size, 0);
  assert.equal(S.trimMemory([link('Schnitzel French', part(handCut, 1, 'pieces', 30))], book, cardCatalogue).size, 0);
  assert.equal(S.trimMemory([link('Mystery Dish', part(steak, 275, 'g', 1000))], book, cardCatalogue).size, 0);
  const gone = [{ ...cardCatalogue[0], items: [{ ...steak, archived: true }, handCut, panko] }];
  assert.equal(S.trimMemory([link('250g Rump', part(steak, 275, 'g', 1000))], book, gone).size, 0);
});

// Link from the recipe cards, many dishes at once (step 4, head chef 14 Dec 2026: one Yes for each dish or group).
// Dishes, cards and items are made up.
const cardWings = { id: 'card-wings', kind: 'main', name: 'Fried Chicken Wings', ingredients: [{ q: '500 g', name: 'Chicken wings' }] };
const cardBurger = { id: 'card-burger', kind: 'main', name: 'Beef Burger', ingredients: [{ q: '1', name: 'Burger bun' }, { q: '150 g', name: 'Beef patty' }] };
const wingsItem = { id: 'sample-wings', name: 'CHICKEN WINGS', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
const bunItem = { id: 'sample-bun', name: 'BURGER BUN', pack: '', orderUnit: 'carton', parUnit: '', factor: 0 };
const stepFourCards = [...cards, cardWings, cardBurger];
const stepFourCatalogue = [{ id: supplierId, name: 'Sample', items: [steak, handCut, panko, wingsItem, bunItem] }];

test('step 1 sorts the week: a card by name, one question per likely card, the rest stay in To link', () => {
  const week = report([row('250g Rump', 40), row('Schnitzel Special (Mexican)', 5), row('Schnitzel Special (French)', 4), row('Parmy (Special)(Texan)', 22),
    row('Parmy (Special)(Mexican)', 31), row('Chicken Wings - Small', 50), row('Coke 375ml', 44), row('Soup', 0), row('Parmy (Kids)', 7)]);
  const out = S.cardWeek(week, [], stepFourCards);
  assert.deepEqual(out.byName.map(d => [d.name, d.recipe.id]), [['250g Rump', 'card-rump']]);
  // till names that differ only in brackets and look like the same card are one question, most sold first
  assert.deepEqual(out.ask.map(g => [g.recipe.id, g.qty, g.names.map(d => d.name)]), [
    ['card-parmy', 53, ['Parmy (Special)(Mexican)', 'Parmy (Special)(Texan)']],
    ['card-wings', 50, ['Chicken Wings - Small']],
    ['card-parmy', 7, ['Parmy (Kids)']],
    ['card-mexican', 5, ['Schnitzel Special (Mexican)']],
    ['card-french', 4, ['Schnitzel Special (French)']]]);
  assert.deepEqual(out.left.map(d => d.name), ['Coke 375ml']);
  assert.equal(out.linked, 0);
  // a dish with a link or a Leave out is not on the page: its sibling is asked alone
  const some = S.cardWeek(week, [link('Parmy (Special)(Texan)', part(handCut, 1, 'pieces', 30)), link('Coke 375ml')], stepFourCards);
  assert.deepEqual(some.ask.map(g => [g.qty, g.names.map(d => d.name)]).slice(0, 2), [[50, ['Chicken Wings - Small']], [31, ['Parmy (Special)(Mexican)']]]);
  assert.equal(some.linked, 2);
  assert.deepEqual(some.left, []);
});

test('step 2 asks once per ingredient and trim once per supplier item, and holds a dish until its lines are answered', () => {
  const dishes = [{ name: '250g Rump', qty: 40, recipeId: 'card-rump' }, { name: '500 g Rump', qty: 14, recipeId: 'card-rump-500' },
    { name: 'Chicken Wings - Small', qty: 50, recipeId: 'card-wings' }, { name: 'Burger', qty: 20, recipeId: 'card-burger' },
    { name: 'Parmy (Special)(Mexican)', qty: 31, recipeId: 'card-parmy' }, { name: 'Pie', qty: 3, recipeId: 'card-soon' }];
  // the hand cut schnitzel was linked before, so its line is settled; nothing else is
  const links = [link('Schnitzel French', part(handCut, 1, 'pieces', 30))];
  const first = S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, {});
  assert.deepEqual(first.ingredients.map(i => [i.name, i.item, i.dishes]), [['Rump', steak.name, ['250g Rump', '500 g Rump']], ['Chicken wings', wingsItem.name, ['Chicken Wings - Small']], ['Burger bun', bunItem.name, ['Burger']]]);
  assert.deepEqual(first.notCounted.map(i => [i.name, i.dishes]), [['Sea salt flakes', ['250g Rump']], ['Beef patty', ['Burger']]]);
  assert.deepEqual(first.review.map(r => r.name), ['Pie']);
  // only the settled dish goes in the map; a count with no unit on the card is counted in pieces
  assert.deepEqual(first.map.rows, [{ line: 0, name: 'Parmy (Special)(Mexican)', item: handCut.name, qty: 1, partial: false }]);
  assert.deepEqual(first.map.units, [{ name: handCut.name, unit: 'pieces', yield: null }]);
  assert.equal(S.planPortionMap(first.map, report([]), links, stepFourCatalogue, first.chosen, new Set()).link.length, 1);

  // Yes to each ingredient: the rump asks trim once for both cards, the Small wings ask their own amount, the bun its count
  const confirmed = new Set(first.ingredients.map(i => i.key));
  const asked = S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, { confirmed });
  const rumpItem = asked.items.find(i => i.iid === steak.id), wings = asked.items.find(i => i.iid === wingsItem.id);
  assert.equal(rumpItem.trimNeeded, true);
  assert.equal(rumpItem.entries.length, 2);
  assert.deepEqual(wings.entries.map(e => [e.need, e.amount]), [['typed', null]], 'a Small serve is the chef’s to type, never the card’s 500 g');
  assert.deepEqual(asked.dishes.filter(d => d.ready).map(d => d.name), ['Burger', 'Parmy (Special)(Mexican)']);

  const trim = new Map([[S.itemKey(supplierId, steak.id), 10]]);
  const typed = new Map([[S.nameKey('Chicken Wings - Small') + '#0', 300]]);
  const done = S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, { confirmed, trim, typed });
  assert.deepEqual(done.map.rows.map(r => [r.name, r.item, r.qty]), [['250g Rump', steak.name, 275], ['500 g Rump', steak.name, 550],
    ['Chicken Wings - Small', wingsItem.name, 300], ['Burger', bunItem.name, 1], ['Parmy (Special)(Mexican)', handCut.name, 1]]);
  // a bun bought by the carton with no pack size asks how many pieces are in one carton before it links
  const plan = S.planPortionMap(done.map, report([]), links, stepFourCatalogue, done.chosen, new Set());
  const bunOrder = done.items.find(i => i.iid === bunItem.id).orders[0];
  assert.equal(plan.items.find(o => o.key === bunOrder.key).needsCount, true);
  assert.deepEqual(plan.review.map(r => r.name), ['Burger']);
  assert.equal(plan.link.length, 4);
  const counts = new Map([[bunOrder.key, 24]]);
  const counted = S.planPortionMap(S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, { confirmed, trim, typed, counts }).map, report([]), links, stepFourCatalogue,
    S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, { confirmed, trim, typed, counts }).chosen, new Set());
  assert.equal(counted.link.length, 5);
  assert.deepEqual(counted.links.find(l => l.name === 'Burger').parts.map(p => [p.amount, p.unit, p.perOrder]), [[1, 'pieces', 24]]);

  // a held item keeps its dishes in To link; a chef's own item for a line with none counts it
  const held = S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, { confirmed, trim, typed, hold: new Set([S.itemKey(supplierId, steak.id)]) });
  assert.deepEqual(held.map.rows.map(r => r.name), ['Chicken Wings - Small', 'Burger', 'Parmy (Special)(Mexican)']);
  const items = new Map([[first.notCounted[1].key, { sid: supplierId, iid: steak.id }], [first.notCounted[0].key, null]]);
  const chosen = S.cardPlan(dishes, stepFourCards, links, stepFourCatalogue, { confirmed, trim, typed, items });
  assert.deepEqual(chosen.map.rows.filter(r => r.name === 'Burger').map(r => [r.item, r.qty]).sort(), [[bunItem.name, 1], [steak.name, 165]]);
  assert.deepEqual(chosen.notCounted.map(i => [i.name, i.skipped]), [['Sea salt flakes', true]]);
});

test('step 2 never adds one supplier item in grams to the same item in pieces', () => {
  const cardSteakSanga = { id: 'card-sanga', kind: 'main', name: 'Steak Sanga', ingredients: [{ q: '1', name: 'Rump', note: 'grain-fed' }] };
  const dishes = [{ name: '250g Rump', qty: 40, recipeId: 'card-rump' }, { name: 'Steak Sanga', qty: 9, recipeId: 'card-sanga' }];
  const confirmed = new Set(['rump | grain-fed']), trim = new Map([[S.itemKey(supplierId, steak.id), 0]]);
  const out = S.cardPlan(dishes, [...stepFourCards, cardSteakSanga], [], stepFourCatalogue, { confirmed, trim });
  const it = out.items.find(i => i.iid === steak.id);
  assert.deepEqual(it.orders.map(o => [o.label, o.unit]), [[steak.name + ', in g', 'g'], [steak.name + ', in pieces', 'pieces']]);
  assert.deepEqual(out.map.rows.map(r => [r.name, r.item, r.qty]), [['250g Rump', steak.name + ', in g', 250], ['Steak Sanga', steak.name + ', in pieces', 1]]);
  assert.equal(new Set(out.map.units.map(u => S.nameKey(u.name))).size, 2);
});

test('the week from the cards is flagged only at 3 times what was ordered for the same days', () => {
  assert.equal(S.farOff(64, 12), 5.3);
  assert.equal(S.farOff(36, 12), 3);
  assert.equal(S.farOff(30, 12), 0);
  assert.equal(S.farOff(64, 0), 0);
  assert.equal(S.farOff(0, 12), 0);
});

// A recipe card changed in the book after its dish was linked (head chef 14 Dec 2026). Only a sure short is said, and
// the one-tap amount keeps the link's own trim. Cards, dishes and items are made up.
const cardSarnie = { id: 'card-sarnie', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '150 g', name: 'Rump', note: 'grain-fed' }, { q: '[Qty]', name: 'Rocket' }] };
function moved(card, qs, extra) { return { ...card, ...extra, ingredients: card.ingredients.map((i, n) => qs[n] ? { ...i, q: qs[n] } : i) }; }
function edits(...pairs) {
  return new Map(pairs.map(([before, after, more]) => [after.id, { before, exact: true, v: 1, upd: 1765670400000, by: 'staff-sample', ...more }]));
}
function short(links, before, after, more, book, catalogue) {
  return S.cardShort(links, book || [...cards.filter(c => c.id !== after.id), after], catalogue || stepFourCatalogue, edits([before, after, more]));
}

test('a card raised after the link was made says the link counts less, with the same trim on the new card', () => {
  const raised = moved(cardSarnie, ['180 g']);
  const out = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, raised);
  const said = out.get(S.nameKey('Steak Sandwich'));
  assert.deepEqual([said.name, said.card, said.v, said.by], ['Steak Sandwich', { id: 'card-sarnie', name: 'Steak Sandwich', was: '' }, 1, 'staff-sample']);
  assert.equal(said.parts.length, 1);
  const p = said.parts[0];
  assert.deepEqual([p.i, p.iid, p.amount, p.unit, p.pct, p.why, p.till], [0, steak.id, 165, 'g', 10, '', null]);
  assert.deepEqual([p.line, p.now, p.was], [{ name: 'Rump', note: 'grain-fed' }, { amount: 180, unit: 'g', q: '180 g' }, { amount: 150, unit: 'g', q: '150 g' }]);
  // 180 g and the link's 10 % is 198 g, in the link's own unit: 0.198 kg for a link in kg
  assert.deepEqual(p.offer, { amount: 198, unit: 'g' });
  const kg = short([link('Steak Sandwich', part(steak, 0.165, 'kg', 1))], cardSarnie, raised).get(S.nameKey('Steak Sandwich')).parts[0];
  assert.deepEqual([kg.pct, kg.offer], [10, { amount: 0.198, unit: 'kg' }]);
  // no trim on the link: the new card's amount
  assert.deepEqual(short([link('Steak Sandwich', part(steak, 150, 'g', 1000))], cardSarnie, raised).get(S.nameKey('Steak Sandwich')).parts[0].offer, { amount: 180, unit: 'g' });
});

test('a lower card, a small raise the trim still covers, and a link made from the new card say nothing', () => {
  const sold = [link('Steak Sandwich', part(steak, 165, 'g', 1000))];
  assert.equal(short(sold, cardSarnie, moved(cardSarnie, ['120 g'])).size, 0);
  assert.equal(short(sold, cardSarnie, moved(cardSarnie, ['160 g'])).size, 0);
  assert.equal(short(sold, cardSarnie, moved(cardSarnie, ['165 g'])).size, 0);
  // already updated: 198 g is the new 180 g plus 10 %
  assert.equal(short([link('Steak Sandwich', part(steak, 198, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g'])).size, 0);
  // nothing changed in the book, or only another card: nothing to say
  assert.equal(S.cardShort(sold, [...cards, cardSarnie], stepFourCatalogue, new Map()).size, 0);
  assert.equal(S.cardShort(sold, [...cards, cardSarnie], stepFourCatalogue, null).size, 0);
  assert.equal(short(sold, cardWings, moved(cardWings, ['600 g']), {}, [...cards, cardSarnie, moved(cardWings, ['600 g'])]).size, 0);
  // the change stays on the card's own line: a link with no part for the changed line says nothing
  assert.equal(short([link('Steak Sandwich', part(handCut, 1, 'pieces', 30))], cardSarnie, moved(cardSarnie, ['180 g'])).size, 0);
});

test('a serve size, or a size typed for a till name on neither card, is the chef’s own amount and says nothing', () => {
  const raised = moved(cardSarnie, ['180 g']);
  assert.equal(short([link('Steak Sandwich (Large)', part(steak, 165, 'g', 1000))], cardSarnie, raised).size, 0);
  // a serve size in the till name leaves the amounts to the chef, even when a card has the same name
  const kids = { id: 'card-kids', kind: 'main', name: 'Kids Steak', ingredients: [{ q: '100 g', name: 'Rump' }] };
  const kids2 = moved(kids, ['120 g']);
  assert.equal(short([link('Kids Steak', part(steak, 110, 'g', 1000))], kids, kids2, {}, [...stepFourCards, kids2]).size, 0);
  // the Rump Special card's till name says 300g: 300 g is that dish's own amount, the card's 250 g or 350 g are not
  const special = { id: 'card-special', kind: 'main', name: 'Rump Special', avc: '300g Rump Special', ingredients: [{ q: '250 g', name: 'Rump' }] };
  assert.equal(short([link('300g Rump Special', part(steak, 300, 'g', 1000))], special, moved(special, ['350 g'])).size, 0);
});

test('a till name with the old size, a renamed card and a later change are said with no one tap; a folded card is not said', () => {
  // 250G Rump still says 250 g: the chef types what one sale uses
  const rump300 = moved(cardRump, ['300 g']);
  const till = short([link('250G Rump', part(steak, 275, 'g', 1000))], cardRump, rump300).get(S.nameKey('250G Rump')).parts[0];
  assert.deepEqual([till.why, till.offer, till.till, till.pct], ['till', null, { amount: 250, unit: 'g' }, 10]);
  // a renamed card is found by its name before the change
  const sanga = moved(cardSarnie, ['180 g'], { name: 'Steak Sanga' });
  const renamed = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, sanga).get(S.nameKey('Steak Sandwich'));
  assert.deepEqual([renamed.card, renamed.parts[0].why, renamed.parts[0].offer], [{ id: 'card-sarnie', name: 'Steak Sanga', was: 'Steak Sandwich' }, 'renamed', null]);
  // not the head chef's first change on this book: the card before may not be the one the link came from
  const later = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g']), { exact: false, v: 3 }).get(S.nameKey('Steak Sandwich'));
  assert.deepEqual([later.v, later.parts[0].why, later.parts[0].offer, later.parts[0].pct], [3, 'version', null, 10]);
  // a till name that writes the size as 250GM or 250 grams is the same
  for (const name of ['250GM Rump', '250 grams Rump']) {
    const gm = short([link(name, part(steak, 275, 'g', 1000))], cardRump, rump300, {}, [...cards.filter(c => c.id !== 'card-rump'), { ...rump300, avc: name }]).get(S.nameKey(name)).parts[0];
    assert.deepEqual([gm.why, gm.offer, gm.till], ['till', null, { amount: 250, unit: 'g' }], name);
  }
  // only the till's AVC name changed: found by its name before, said with no one tap, and not called renamed in words
  const avcOnly = { ...cardSarnie, avc: 'Steak Sanga S26' }, avc2 = moved(avcOnly, ['180 g'], { avc: 'Steak Sanga Lunch S26' });
  const byAvc = short([link('Steak Sanga', part(steak, 165, 'g', 1000))], avcOnly, avc2).get(S.nameKey('Steak Sanga'));
  assert.deepEqual([byAvc.card.was, byAvc.parts[0].why, byAvc.parts[0].offer], ['', 'renamed', null]);
  // folded into the book's file, or made in the book: no card before the change on the phone, so nothing tells the
  // change from what was there before, and nothing is said
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], null, moved(cardSarnie, ['180 g'])).size, 0);
});

test('a count raised in pieces offers the new count; a bun counted in cartons and a line already below say nothing', () => {
  const french2 = moved(cardFrench, ['2']);
  const count = short([link('Schnitzel French', part(handCut, 1, 'pieces', 30))], cardFrench, french2).get(S.nameKey('Schnitzel French')).parts[0];
  assert.deepEqual([count.pct, count.why, count.offer], [0, '', { amount: 2, unit: 'pieces' }]);
  // the bun in cartons of an unknown size: as bought it cannot be held against 2 buns
  const burger2 = moved(cardBurger, ['2']);
  assert.equal(short([link('Beef Burger', part(bunItem, 0.042, 'carton', 1))], cardBurger, burger2, {}, [...stepFourCards.filter(c => c.id !== 'card-burger'), burger2]).size, 0);
  // Surf and Turf: the rump went up, the wings did not; the wings part was already below its line and is not the change's doing
  const surf = { id: 'card-surf', kind: 'main', name: 'Surf and Turf', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '200 g', name: 'Chicken wings' }] };
  const surf2 = moved(surf, ['180 g']);
  const said = short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 120, 'g', 1000))], surf, surf2, {}, [...stepFourCards, surf2]).get(S.nameKey('Surf and Turf'));
  assert.deepEqual(said.parts.map(p => [p.i, p.iid, p.why, p.offer]), [[0, steak.id, '', { amount: 198, unit: 'g' }]]);
  // the wings part at 150 g fits the rump's old 150 g by amount, but the rump line is for the rump: the wings are never
  // offered the rump's new amount, and the rump keeps its one tap
  const both = short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 150, 'g', 1000))], surf, surf2, {}, [...stepFourCards, surf2]).get(S.nameKey('Surf and Turf'));
  assert.deepEqual(both.parts.map(p => [p.i, p.iid, p.why, p.offer, p.was.amount]), [[0, steak.id, '', { amount: 198, unit: 'g' }, 150]]);
});

test('a part summed from two lines of the same name has no one trim, so it gets no one tap', () => {
  const stir = { id: 'card-stir', kind: 'main', name: 'Rump Stir Fry', ingredients: [{ q: '200 g', name: 'Rump' }, { q: '20 g', name: 'Rump strips' }] };
  const stir2 = moved(stir, ['300 g']);
  // 264 g is the 200 g line plus 32 %, or both lines (220 g) plus 20 %
  const p = short([link('Rump Stir Fry', part(steak, 264, 'g', 1000))], stir, stir2, {}, [...stepFourCards, stir2]).get(S.nameKey('Rump Stir Fry')).parts[0];
  assert.deepEqual([p.why, p.offer, p.pct], ['sum', null, 32]);
  // two lines with no word in common are not summed: Rump and Chicken wings (260 g is the 200 g line plus 30 %)
  const mixed = { id: 'card-mixed', kind: 'main', name: 'Mixed Grill', ingredients: [{ q: '200 g', name: 'Rump' }, { q: '20 g', name: 'Chicken wings' }] };
  const mixed2 = moved(mixed, ['300 g']);
  const q = short([link('Mixed Grill', part(steak, 260, 'g', 1000))], mixed, mixed2, {}, [...stepFourCards, mixed2]).get(S.nameKey('Mixed Grill')).parts[0];
  assert.deepEqual([q.why, q.offer], ['', { amount: 390, unit: 'g' }]);
});

// From the review of the card-changed line (14 Dec 2026): a part pairs only with a line for its own supplier item, a
// lowered line or a link already below its line is not said, and an odd trim gets no one tap.
const portion = { id: 'sample-portion', name: 'RUMP STEAK 150G PORTION', pack: '', orderUnit: 'pieces', parUnit: 'pieces', factor: 1 };
const potatoes = { id: 'sample-potatoes', name: 'POTATOES WASHED', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
const pasta = { id: 'sample-pasta', name: 'FETTUCCINE DRY', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
const reviewCatalogue = [{ id: supplierId, name: 'Sample', items: [steak, handCut, panko, wingsItem, bunItem, portion, potatoes, pasta] }];

test('a part never takes another line’s new amount: a steak bought by the piece and the bun’s count, potatoes and the rump', () => {
  const sliders = { id: 'card-sliders', kind: 'main', name: 'Steak Sliders', ingredients: [{ q: '1', name: 'Slider bun' }, { q: '150 g', name: 'Rump' }] };
  const sliders3 = moved(sliders, ['3']);
  assert.equal(short([link('Steak Sliders', part(portion, 1, 'pieces', 1))], sliders, sliders3, {}, [...stepFourCards, sliders3], reviewCatalogue).size, 0);
  const chips = { id: 'card-chips', kind: 'main', name: 'Steak and Chips', ingredients: [{ q: '250 g', name: 'Rump' }, { q: '200 g', name: 'Hand-cut chips', link: 'chips' }] };
  const chips300 = moved(chips, ['300 g']);
  assert.equal(short([link('Steak and Chips', part(portion, 1, 'pieces', 1), part(potatoes, 275, 'g', 1000))], chips, chips300, {}, [...stepFourCards, chips300], reviewCatalogue).size, 0);
  // the ham went up; the mozzarella part fits the ham's old amount but is not the ham
  const ham = { id: 'sample-ham', name: 'HAM SHAVED', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const mozz = { id: 'sample-mozz', name: 'MOZZARELLA SHREDDED', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const parma = { id: 'card-parma', kind: 'main', name: 'Chicken Parma', ingredients: [{ q: '40 g', name: 'Ham' }, { q: '[Qty]', name: 'Mozzarella' }] };
  const parma50 = moved(parma, ['50 g']), withCheese = [{ id: supplierId, name: 'Sample', items: [steak, ham, mozz] }];
  const said = short([link('Chicken Parma', part(ham, 44, 'g', 1000), part(mozz, 44, 'g', 1000))], parma, parma50, {}, [...stepFourCards, parma50], withCheese).get(S.nameKey('Chicken Parma'));
  assert.deepEqual(said.parts.map(p => [p.iid, p.offer]), [[ham.id, { amount: 55, unit: 'g' }]]);
});

test('a line two parts claim is said for neither', () => {
  // an old link with the rump twice: 165 g pairs with the 150 g line by its trim, 166 g by its supplier item
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000), part(steak, 166, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g'])).size, 0);
});

test('a lowered line and a link that was already below its line say nothing, even found by its supplier item', () => {
  const carbonara = { id: 'card-carb', kind: 'main', name: 'Fettuccine Carbonara', ingredients: [{ q: '250 g', name: 'Fettuccine', note: 'cooked' }, { q: '[Qty]', name: 'Carbonara sauce', link: 'carb' }] };
  const sold = [link('Fettuccine Carbonara', part(pasta, 100, 'g', 1000))];
  for (const q of ['220 g', '300 g']) {
    const changed = moved(carbonara, [q]);
    assert.equal(short(sold, carbonara, changed, {}, [...stepFourCards, changed], reviewCatalogue).size, 0, q);
  }
});

test('an odd trim gets no one tap: 165 g on a 160 g card is 3 %, unless another link holds 3 % for the item', () => {
  const sarnie160 = moved(cardSarnie, ['160 g']), sarnie180 = moved(cardSarnie, ['180 g']);
  const odd = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], sarnie160, sarnie180).get(S.nameKey('Steak Sandwich')).parts[0];
  assert.deepEqual([odd.pct, odd.why, odd.offer], [3, 'trim', null]);
  // 500 g Rump at 515 g is the same 3 %: a trim the kitchen uses for that item
  const held = short([link('Steak Sandwich', part(steak, 165, 'g', 1000)), link('500 g Rump', part(steak, 515, 'g', 1000))], sarnie160, sarnie180).get(S.nameKey('Steak Sandwich')).parts[0];
  assert.deepEqual([held.pct, held.why, held.offer], [3, '', { amount: 185, unit: 'g' }]);
});


test('a count that grows from one changes its word: 1 slice to 2 slices and 1 leaf to 2 leaves offer the new count', () => {
  const cheese = { id: 'sample-cheese', name: 'CHEESE SLICED', pack: '', orderUnit: 'packs', parUnit: 'packs', factor: 1 };
  const lettuce = { id: 'sample-oakleaf', name: 'OAK LEAF LETTUCE', pack: '', orderUnit: 'boxes', parUnit: 'boxes', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, cheese, lettuce] }];
  const burger = { id: 'card-cheeseburger', kind: 'main', name: 'Cheeseburger', ingredients: [{ q: '1 slice', name: 'Cheese' }, { q: '1 leaf', name: 'Oak leaf lettuce' }] };
  const two = moved(burger, ['2 slices', '2 leaves']);
  const said = short([link('Cheeseburger', part(cheese, 1, 'slice', 20), part(lettuce, 1, 'leaf', 30))], burger, two, {}, [...stepFourCards, two], shop).get(S.nameKey('Cheeseburger'));
  // the link keeps its own unit, so the item's sums still add up; the card's words say the count
  assert.deepEqual(said.parts.map(p => [p.i, p.why, p.offer, p.now.q, p.was.q]),
    [[0, '', { amount: 2, unit: 'slice' }, '2 slices', '1 slice'], [1, '', { amount: 2, unit: 'leaf' }, '2 leaves', '1 leaf']]);
  // 3 slices to 4 slices was always said; 2 slices back to 1 slice never is
  assert.equal(short([link('Cheeseburger', part(cheese, 2, 'slices', 20))], two, moved(two, ['1 slice']), {}, [...stepFourCards, moved(two, ['1 slice'])], shop).size, 0);
});

test('a line that changed between a count and a weight, found by its supplier item, says nothing: nothing shows it went up', () => {
  const barra = { id: 'sample-barra', name: 'BARRAMUNDI FILLET', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, barra] }];
  const fish = { id: 'card-barra', kind: 'main', name: 'Barramundi', ingredients: [{ q: '1 pc', name: 'Barramundi' }] };
  for (const [was, q, amount, unit] of [['1 pc', '200 g', 180, 'g'], ['1', '220 g', 200, 'g'], ['100 ml', '120 g', 110, 'g'], ['100 g', '4', 3, 'pieces']]) {
    const before = moved(fish, [was]), after = moved(fish, [q]);
    assert.equal(short([link('Barramundi', part(barra, amount, unit, unit === 'g' ? 1000 : 1))], before, after, {}, [...stepFourCards, after], shop).size, 0, was + ' to ' + q);
  }
  // the same line in grams both times is still said by its item
  const g = short([link('Barramundi', part(barra, 170, 'g', 1000))], moved(fish, ['160 g']), moved(fish, ['200 g']), {}, [...stepFourCards, moved(fish, ['200 g'])], shop).get(S.nameKey('Barramundi'));
  assert.ok(g && g.parts.length === 1 && g.parts[0].now.q === '200 g');
});

test('a one-tap amount rounded to the gram is never below the card: 5 g scaled to 6.25 g with no trim is Check it with Change', () => {
  const salt = { id: 'sample-salt', name: 'TABLE SALT FINE', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, salt] }];
  const belly = { id: 'card-belly', kind: 'main', name: 'Pork Belly', ingredients: [{ q: '5 g', name: 'Table salt' }] };
  const scaled = moved(belly, ['6.25 g']), book = [...stepFourCards, scaled];
  // 6 g to the gram is still short of 6.25 g; saved, it would read as a 20 % trim on the 5 g card and be offered at 8 g
  const p = short([link('Pork Belly', part(salt, 5, 'g', 1000))], belly, scaled, {}, book, shop).get(S.nameKey('Pork Belly')).parts[0];
  assert.deepEqual([p.pct, p.offer, p.why, p.now.q], [0, null, 'trim', '6.25 g']);
  // rounded up past the card it keeps its one tap: 5.5 g is 10 %, and 6.25 g plus 10 % is 7 g to the gram
  const up = short([link('Pork Belly', part(salt, 5.5, 'g', 1000))], belly, scaled, {}, book, shop).get(S.nameKey('Pork Belly')).parts[0];
  assert.deepEqual([up.pct, up.offer, up.why], [10, { amount: 7, unit: 'g' }, '']);
});

test('a card whose book file changed after the head chef’s copy says the card as it is, with no was and no one tap', () => {
  // the owner's newer card waits for the head chef's choice: the file's line is not what the card said when linked
  const p = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g']), { exact: false, moved: true }).get(S.nameKey('Steak Sandwich')).parts[0];
  assert.deepEqual([p.why, p.offer, p.was, p.now.q, p.pct], ['version', null, null, '180 g', 10]);
  // the page says moved for any change after the first (Keep mine stamps the newer file as the copy's base): no was
  const later = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g']), { exact: false, v: 2, moved: true }).get(S.nameKey('Steak Sandwich')).parts[0];
  assert.deepEqual([later.why, later.was], ['version', null]);
  // a till name that is only the moved file's name is not found by it: the book never called the card that
  const sanga = moved(cardSarnie, ['180 g'], { name: 'Steak Sanga' });
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, sanga, { exact: false, moved: true }).size, 0);
  // the first change on an unmoved file keeps both
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, sanga).get(S.nameKey('Steak Sandwich')).card.was, 'Steak Sandwich');
});

test('the dish’s own link never says which item a raised line is: 200 g of chips fits the topside raised to 180 g', () => {
  const chips = { id: 'sample-chips', name: 'FROZEN CHIPS STRAIGHT CUT', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const bacon = { id: 'sample-bacon', name: 'BACON SHORTCUT', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, chips, bacon] }];
  const sarnie = { id: 'card-sarnie', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '90 g', name: 'Shortcut bacon' }, { q: '1 portion', name: 'Chips', note: '200 g raw' }] };
  const raised = moved(sarnie, ['180 g']), book = [...stepFourCards, raised];
  // the chips part, bought by the kg, fits only the raised steak line; the steak part no longer does
  const said = short([link('Steak Sandwich', part(steak, 165, 'g', 1000), part(bacon, 90, 'g', 1000), part(chips, 200, 'g', 1000))], sarnie, raised, {}, book, shop).get(S.nameKey('Steak Sandwich'));
  assert.ok(said, 'the raise is said');
  assert.deepEqual(said.parts.map(p => [p.iid, p.offer]), [[steak.id, { amount: 198, unit: 'g' }]]);
  // Scale amounts by 1.2: the 165 g steak fits only the raised 108 g bacon line, and both raises are said at once
  const scaled = moved(sarnie, ['180 g', '108 g']);
  const both = short([link('Steak Sandwich', part(steak, 165, 'g', 1000), part(bacon, 90, 'g', 1000))], sarnie, scaled, {}, [...stepFourCards, scaled], shop).get(S.nameKey('Steak Sandwich'));
  assert.deepEqual(both.parts.map(p => [p.iid, p.offer]), [[steak.id, { amount: 198, unit: 'g' }], [bacon.id, { amount: 108, unit: 'g' }]]);
});

test('another dish’s link never says which item a line is: a Chips line that names no item says nothing', () => {
  const fries = { id: 'sample-fries', name: 'FRIES 10MM STRAIGHT CUT', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const thigh = { id: 'sample-thigh', name: 'CHICKEN THIGH CRUMBED', pack: '', orderUnit: 'boxes', parUnit: 'boxes', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, fries, thigh] }];
  const poutine = { id: 'card-poutine', kind: 'side', name: 'Poutine Fries', ingredients: [{ q: '200 g', name: 'Chips' }, { q: '160 ml', name: 'Gravy' }] };
  const burger = { id: 'card-chicken-burger', kind: 'main', name: 'Chicken Burger', ingredients: [{ q: '1', name: 'Crumbed thigh' }, { q: '150 g', name: 'Chips' }] };
  const raised = moved(burger, [null, '180 g']), gravy = moved(poutine, [null, '180 ml']);
  const sold = [link('Poutine Fries', part(fries, 200, 'g', 1000)), link('Chicken Burger', part(thigh, 1, 'pieces', 40), part(fries, 150, 'g', 1000))];
  // "chips" is not in the item's name: only the Poutine's link says the Chips line is the fries. A link fits a line by its
  // amount alone, sometimes by chance, and may be for its card before or after a change: it never names the item
  const said = (poutineChange, book) => {
    const changes = edits([burger, raised]);
    if (poutineChange) changes.set('card-poutine', { before: poutineChange.before, exact: !!poutineChange.before, moved: false, v: 1, upd: 1765670400000, by: 'staff-sample' });
    const row = S.cardShort(sold, book, shop, changes).get(S.nameKey('Chicken Burger'));
    return row ? row.parts.map(p => [p.iid, p.offer]) : null;
  };
  assert.equal(said(null, [...stepFourCards, poutine, raised]), null, 'the Poutine card never changed');
  assert.equal(said({ before: poutine }, [...stepFourCards, gravy, raised]), null, 'the Poutine gravy changed in the book');
  assert.equal(said({ before: null }, [...stepFourCards, poutine, raised]), null, 'the Poutine change already folded into the book file');
  // with "chips" in the item's name the Chips line names it: 150 g and no trim goes to 180 g
  const chipsItem = { ...fries, name: 'CHIPS 10MM STRAIGHT CUT' };
  const named = S.cardShort([link('Chicken Burger', part(thigh, 1, 'pieces', 40), part(chipsItem, 150, 'g', 1000))], [...stepFourCards, raised],
    [{ id: supplierId, name: 'Sample', items: [steak, chipsItem, thigh] }], edits([burger, raised])).get(S.nameKey('Chicken Burger'));
  assert.deepEqual(named.parts.map(p => [p.iid, p.offer]), [[fries.id, { amount: 180, unit: 'g' }]]);
});

test('another raised dish’s link is read against its card before the change, so it never names the wrong item', () => {
  const chips = { id: 'sample-chips', name: 'FROZEN CHIPS STRAIGHT CUT', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, chips] }];
  const plate = (id, name) => ({ id, kind: 'main', name, ingredients: [{ q: '150 g', name: 'Rump' }, { q: '1 portion', name: 'Chips' }] });
  const lunch = plate('card-lunch', 'Lunch Steak'), dinner = plate('card-dinner', 'Dinner Steak');
  const lunch2 = moved(lunch, ['180 g']), dinner2 = moved(dinner, ['250 g']);
  // fitted to the Lunch Steak raised to 180 g, its 210 g chips part looks like the rump: the Dinner Steak's chips would
  // then be said against the rump line
  const sold = [link('Lunch Steak', part(steak, 165, 'g', 1000), part(chips, 210, 'g', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000), part(chips, 210, 'g', 1000))];
  const out = S.cardShort(sold, [...stepFourCards, lunch2, dinner2], shop, edits([lunch, lunch2], [dinner, dinner2]));
  assert.deepEqual(out.get(S.nameKey('Dinner Steak')).parts.map(p => [p.iid, p.offer]), [[steak.id, { amount: 275, unit: 'g' }]]);
  assert.deepEqual(out.get(S.nameKey('Lunch Steak')).parts.map(p => [p.iid, p.offer]), [[steak.id, { amount: 198, unit: 'g' }]]);
});

test('an odd trim is sure only from another dish’s link read as linked, never from one fitted to its raised card', () => {
  const plate = (id, name, q) => ({ id, kind: 'main', name, ingredients: [{ q, name: 'Rump' }] });
  const lunch = plate('card-lunch', 'Lunch Steak', '150 g'), dinner = plate('card-dinner', 'Dinner Steak', '160 g');
  const lunch2 = moved(lunch, ['160 g']), dinner2 = moved(dinner, ['200 g']);
  // the Lunch Steak's 165 g was a 10 % trim on 150 g; fitted to its card raised to 160 g it reads as 3 %
  const sold = [link('Lunch Steak', part(steak, 165, 'g', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000))];
  const p = S.cardShort(sold, [...stepFourCards, lunch2, dinner2], stepFourCatalogue, edits([lunch, lunch2], [dinner, dinner2])).get(S.nameKey('Dinner Steak')).parts[0];
  assert.deepEqual([p.pct, p.why, p.offer], [3, 'trim', null]);
  // a dish whose card did not change still makes 3 % sure for the item
  const kept = S.cardShort([link('Lunch Steak', part(steak, 165, 'g', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000))], [...stepFourCards, plate('card-lunch', 'Lunch Steak', '160 g'), dinner2], stepFourCatalogue, edits([dinner, dinner2])).get(S.nameKey('Dinner Steak')).parts[0];
  assert.deepEqual([kept.pct, kept.why, kept.offer], [3, '', { amount: 206, unit: 'g' }]);
});

test('a link saved after its card changed is read against the card before and as shown, so an Update on one dish never names another dish’s item', () => {
  const frites = { id: 'card-frites', kind: 'main', name: 'Steak Frites', ingredients: [{ q: '100 g', name: 'Rump' }, { q: '200 g', name: 'Chips' }] };
  const plate = { id: 'card-plate', kind: 'main', name: 'Beef Plate', ingredients: [{ q: '150 g', name: 'Beef' }, { q: '150 g', name: 'Chips' }] };
  const frites2 = moved(frites, ['200 g']), plate2 = moved(plate, [null, '200 g']);
  // the Steak Frites link Updated to 220 g for its rump raised to 200 g: read against the card before, 220 g fits only
  // the 200 g chips, and the Beef Plate's 165 g of steak would be said against its raised chips
  const plateSaid = (frites, frites2, amount) => S.cardShort([link('Steak Frites', part(steak, amount, 'g', 1000)), link('Beef Plate', part(steak, 165, 'g', 1000))],
    [...stepFourCards, frites2, plate2], stepFourCatalogue, edits([frites, frites2], [plate, plate2])).has(S.nameKey('Beef Plate'));
  for (const amount of [110, 220]) assert.equal(plateSaid(frites, frites2, amount), false, amount + ' g');
  // relinked with Change for a rump lowered from 200 g to 180 g: 198 g fits only the 150 g chips before the change
  const lower = { ...frites, ingredients: [{ q: '200 g', name: 'Rump' }, { q: '150 g', name: 'Chips' }] };
  assert.equal(plateSaid(lower, moved(lower, ['180 g']), 198), false);
});

test('another dish saved again, folded or changed in the book file never names the wrong item or makes an odd trim sure', () => {
  const chips = { id: 'sample-chips', name: 'FROZEN CHIPS STRAIGHT CUT', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const topside = { id: 'sample-topside', name: 'TOPSIDE STEAK', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const plate = (id, name, q) => ({ id, kind: 'main', name, ingredients: [{ q: q || '150 g', name: 'Rump' }, { q: '1 portion', name: 'Chips' }] });
  const lunch = plate('card-lunch', 'Lunch Steak'), dinner = plate('card-dinner', 'Dinner Steak');
  const lunch2 = plate('card-lunch', 'Lunch Steak', '180 g'), dinner2 = plate('card-dinner', 'Dinner Steak', '250 g');
  // the Lunch Steak link was made for 150 g: on its card raised to 180 g its 210 g of chips fits only the rump
  const dinnerSaid = (meat, lunchChange) => {
    const shop = [{ id: supplierId, name: 'Sample', items: [meat, chips] }];
    const sold = [link('Lunch Steak', part(meat, 165, 'g', 1000), part(chips, 210, 'g', 1000)), link('Dinner Steak', part(meat, 165, 'g', 1000), part(chips, 210, 'g', 1000))];
    const changes = edits([dinner, dinner2]);
    if (lunchChange) changes.set('card-lunch', { before: lunch, exact: false, v: 2, moved: true, upd: 1765670400000, by: 'staff-sample', ...lunchChange });
    const row = S.cardShort(sold, [...stepFourCards, lunch2, dinner2], shop, changes).get(S.nameKey('Dinner Steak'));
    return row ? row.parts.map(p => [p.iid, p.offer]) : null;
  };
  for (const [what, change] of [['saved again', {}], ['folded', { before: null }], ['raised in the book file only', null]]) {
    assert.deepEqual(dinnerSaid(steak, change), [[steak.id, { amount: 275, unit: 'g' }]], what + ': the Rump line names the steak the Dinner Steak link holds');
    assert.equal(dinnerSaid(topside, change), null, what + ': nothing shows which item the Rump line is, and the Chips line names the chips');
  }
  // 165 g was a 10 % trim on 150 g; on the Lunch Steak saved again or folded at 160 g it reads as 3 %
  const one = (id, name, q) => ({ id, kind: 'main', name, ingredients: [{ q, name: 'Rump' }] });
  const l1 = one('card-lunch', 'Lunch Steak', '150 g'), d1 = one('card-dinner', 'Dinner Steak', '160 g');
  const l2 = moved(l1, ['160 g']), d2 = moved(d1, ['200 g']);
  for (const more of [{ exact: false, v: 2, moved: true }, { before: null, exact: false, moved: true }]) {
    const p = S.cardShort([link('Lunch Steak', part(steak, 165, 'g', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000))], [...stepFourCards, l2, d2], stepFourCatalogue,
      edits([l1, l2, more], [d1, d2])).get(S.nameKey('Dinner Steak')).parts[0];
    assert.deepEqual([p.pct, p.why, p.offer], [3, 'trim', null], JSON.stringify(more));
  }
  // saved again after the nightly fold put 160 g into the book file: its card before is 160 g too, so both readings say
  // 3 %, but a card changed more than once may hold a change this phone cannot see
  const again = S.cardShort([link('Lunch Steak', part(steak, 165, 'g', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000))], [...stepFourCards, l2, d2], stepFourCatalogue,
    edits([l2, l2, { exact: false, v: 2, moved: true }], [d1, d2])).get(S.nameKey('Dinner Steak')).parts[0];
  assert.deepEqual([again.pct, again.why, again.offer], [3, 'trim', null]);
});

test('the dish’s own link, under another till name or found by a guess, never makes its own odd trim sure', () => {
  const card = { id: 'card-steak-sandwich', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '1', name: 'Turkish roll' }] };
  const raised = moved(card, ['200 g']);
  const odd = (links) => { const p = S.cardShort(links, [raised], stepFourCatalogue, edits([card, raised])).get(S.nameKey('Steak Sandwich')).parts[0]; return [p.pct, p.why, p.offer]; };
  assert.deepEqual(odd([link('Steak Sandwich', part(steak, 183, 'g', 1000))]), [22, 'trim', null]);
  // Link it the same way gives the special the same 183 g: the same dish, not a second dish that holds 22 %
  assert.deepEqual(odd([link('Steak Sandwich', part(steak, 183, 'g', 1000)), link('Steak Sandwich (Special)', part(steak, 183, 'g', 1000))]), [22, 'trim', null]);
  // renamed to the till's name and raised in one save: its own 161 g, 7 % on the card before, is still its own
  const deluxe = { id: 'card-deluxe', kind: 'main', name: 'Steak Sandwich Deluxe', ingredients: [{ q: '150 g', name: 'Rump' }] };
  const renamed = moved(deluxe, ['180 g'], { name: 'Steak Sandwich' });
  const p = S.cardShort([link('Steak Sandwich', part(steak, 161, 'g', 1000))], [renamed], stepFourCatalogue, edits([deluxe, renamed])).get(S.nameKey('Steak Sandwich')).parts[0];
  assert.deepEqual([p.pct, p.why, p.offer], [7, 'trim', null]);
  // a second till name that finds the dish's card by a guess is the same dish: its 64 g on the 60 g Strips line is 7 %,
  // and never makes the dish's own 7 % sure
  const c1 = { id: 'card-charlie', kind: 'main', name: 'Dish Charlie', ingredients: [{ q: '140 g', name: 'Rump' }, { q: '60 g', name: 'Strips' }] };
  const c2 = moved(c1, ['190 g']);
  const own = S.cardShort([link('Dish Charlie', part(steak, 150, 'g', 1000)), link('Dish Charlie (Special)', part(steak, 64, 'g', 1000))], [c2], stepFourCatalogue, edits([c1, c2]))
    .get(S.nameKey('Dish Charlie')).parts[0];
  assert.deepEqual([own.pct, own.why, own.offer], [7, 'trim', null]);
});

test('each dish checked has its own line memory and trims, never holding its own link', () => {
  const ham = { id: 'sample-ham', name: 'HAM SHAVED', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const mozz = { id: 'sample-mozz', name: 'MOZZARELLA SHREDDED', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [steak, ham, mozz] }];
  const lunch = { id: 'card-lunch', kind: 'main', name: 'Lunch Steak', ingredients: [{ q: '150 g', name: 'Rump' }] };
  const parma = { id: 'card-parma', kind: 'main', name: 'Chicken Parma', ingredients: [{ q: '40 g', name: 'Ham' }, { q: '[Qty]', name: 'Mozzarella' }] };
  const lunch2 = moved(lunch, ['180 g']), parma2 = moved(parma, ['50 g']);
  // the Parma's own 44 g of mozzarella fits only its 40 g ham line: kept from the Lunch Steak's check, it would say the
  // ham is the mozzarella and offer 55 g of it
  const out = S.cardShort([link('Lunch Steak', part(steak, 165, 'g', 1000)), link('Chicken Parma', part(mozz, 44, 'g', 1000))], [...stepFourCards, lunch2, parma2], shop, edits([lunch, lunch2], [parma, parma2]));
  assert.ok(out.has(S.nameKey('Lunch Steak')));
  assert.equal(out.has(S.nameKey('Chicken Parma')), false);
  // the Dinner Steak's own 2 % never makes 2 % sure for itself, after the Lunch Steak's check
  const one = (id, name, q) => ({ id, kind: 'main', name, ingredients: [{ q, name: 'Rump' }] });
  const l1 = one('card-lunch', 'Lunch Steak', '160 g'), d1 = one('card-dinner', 'Dinner Steak', '162 g');
  const l2 = moved(l1, ['180 g']), d2 = moved(d1, ['200 g']);
  const both = S.cardShort([link('Lunch Steak', part(steak, 165, 'g', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000))], [...stepFourCards, l2, d2], stepFourCatalogue, edits([l1, l2], [d1, d2]));
  assert.deepEqual([...both.values()].map(r => [r.name, r.parts[0].pct, r.parts[0].why, r.parts[0].offer]), [['Lunch Steak', 3, 'trim', null], ['Dinner Steak', 2, 'trim', null]]);
  // the Lunch Steak's gravy is checked first; its rump did not change, so its 165 g on 160 g still makes 3 % sure for the
  // Dinner Steak, which a memory kept from the Lunch Steak's own check would not hold
  const gravy = { id: 'sample-gravy', name: 'GRAVY MIX', pack: '', orderUnit: 'L', parUnit: 'L', factor: 1 };
  const withGravy = [{ id: supplierId, name: 'Sample', items: [steak, gravy] }];
  const g1 = { id: 'card-lunch', kind: 'main', name: 'Lunch Steak', ingredients: [{ q: '160 g', name: 'Rump' }, { q: '100 ml', name: 'Gravy' }] };
  const g2 = moved(g1, [null, '120 ml']), d3 = moved(one('card-dinner', 'Dinner Steak', '160 g'), ['200 g']);
  const sure = S.cardShort([link('Lunch Steak', part(steak, 165, 'g', 1000), part(gravy, 103, 'ml', 1000)), link('Dinner Steak', part(steak, 165, 'g', 1000))],
    [...stepFourCards, g2, d3], withGravy, edits([g1, g2], [one('card-dinner', 'Dinner Steak', '160 g'), d3]));
  assert.deepEqual([...sure.values()].map(r => [r.name, r.parts[0].pct, r.parts[0].why, r.parts[0].offer]), [['Lunch Steak', 3, 'trim', null], ['Dinner Steak', 3, '', { amount: 206, unit: 'g' }]]);
});

test('only what a link says on both its card before and as shown counts: a stale reading never names an item or a trim', () => {
  const topside = { id: 'sample-topside', name: 'TOPSIDE STEAK', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const potato = { id: 'sample-potato', name: 'FROZEN POTATO CUT', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const plate = (id, name, q) => ({ id, kind: 'main', name, ingredients: [{ q: q || '150 g', name: 'Rump' }, { q: '1 portion', name: 'Fries' }] });
  const lunch = plate('card-lunch', 'Lunch Steak'), dinner = plate('card-dinner', 'Dinner Steak');
  const lunch2 = plate('card-lunch', 'Lunch Steak', '180 g'), dinner2 = plate('card-dinner', 'Dinner Steak', '250 g');
  const dinnerSaid = (meat, lunchChange) => {
    const shop = [{ id: supplierId, name: 'Sample', items: [meat, potato] }];
    const sold = [link('Lunch Steak', part(meat, 165, 'g', 1000), part(potato, 210, 'g', 1000)), link('Dinner Steak', part(meat, 165, 'g', 1000), part(potato, 210, 'g', 1000))];
    const changes = edits([dinner, dinner2]);
    if (lunchChange) changes.set('card-lunch', { before: lunch, exact: true, v: 1, moved: false, upd: 1765670400000, by: 'staff-sample', ...lunchChange });
    const row = S.cardShort(sold, [...stepFourCards, lunch2, dinner2], shop, changes).get(S.nameKey('Dinner Steak'));
    return row ? row.parts.map(p => [p.iid, p.offer]) : null;
  };
  // no line names the potato: on the Lunch Steak raised to 180 g, 210 g of it fits only the rump, and only there
  assert.equal(dinnerSaid(topside, {}), null);
  // folded, saved again or raised only in the book file, it reads the same both ways, but its 165 g of steak fits no line
  // of its card: the link no longer fits its card and says nothing (once it offered 350 g of potato for the rump)
  for (const change of [{ before: null, exact: false }, { before: lunch2, exact: false, moved: true, v: 2 }, null]) assert.equal(dinnerSaid(topside, change), null, JSON.stringify(change));
  // the Rump line names the steak, but the Dinner Steak's own 210 g of potato fits its 150 g Rump line too and no line
  // names the potato: either could be the Rump line, so nothing is said, whatever the Lunch Steak's card did
  for (const change of [{}, { before: null, exact: false }, null]) assert.equal(dinnerSaid(steak, change), null, 'the steak, ' + JSON.stringify(change));
  // the Lunch Steak Updated to 176 g for its card raised to 160 g: read against its card before, that is 17 %
  const one = (id, name, q) => ({ id, kind: 'main', name, ingredients: [{ q, name: 'Rump' }] });
  const l1 = one('card-lunch', 'Lunch Steak', '150 g'), d1 = one('card-dinner', 'Dinner Steak', '150 g');
  const l2 = moved(l1, ['160 g']), d2 = moved(d1, ['200 g']);
  const odd = S.cardShort([link('Lunch Steak', part(steak, 176, 'g', 1000)), link('Dinner Steak', part(steak, 176, 'g', 1000))], [...stepFourCards, l2, d2], stepFourCatalogue, edits([l1, l2], [d1, d2]));
  assert.deepEqual([...odd.values()].map(r => [r.name, r.parts[0].pct, r.parts[0].why, r.parts[0].offer]), [['Dinner Steak', 17, 'trim', null]]);
  // the Rump Plate raised from 150 g and 100 g of chips to 400 g and 150 g: its 165 g of rump, linked for the 150 g
  // rump, fits only the 150 g Chips line now, but both lines before. It never says the Chips line is the rump
  const rump = { id: 'sample-rump', name: 'BEEF D RUMP MSA', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const fries = { id: 'sample-fries', name: 'POTATO FRIES 10MM', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const two = (id, name, a, b) => ({ id, kind: 'main', name, ingredients: [{ q: a, name: 'Rump steak', note: id === 'card-frites' ? 'MSA' : 'grass-fed' }, { q: b, name: 'Chips' }] });
  const f1 = two('card-frites', 'Steak Frites', '150 g', '150 g'), f2 = two('card-frites', 'Steak Frites', '150 g', '200 g');
  const r1 = two('card-plate', 'Rump Plate', '150 g', '100 g'), r2 = two('card-plate', 'Rump Plate', '400 g', '150 g');
  const big = S.cardShort([link('Steak Frites', part(rump, 165, 'g', 1000), part(fries, 165, 'g', 1000)), link('Rump Plate', part(rump, 165, 'g', 1000))],
    [f2, r2], [{ id: supplierId, name: 'Sample', items: [rump, fries] }], edits([f1, f2], [r1, r2]));
  assert.equal(big.size, 0);
});

test('a link that no longer fits its card never says which item a line is: its card may have changed under it', () => {
  const rump = { id: 'sample-rump', name: 'BEEF D RUMP MSA', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const fries = { id: 'sample-fries', name: 'POTATO FRIES 10MM', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const fish = { id: 'sample-fish', name: 'BARRA FILLET SKIN ON', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const shop = [{ id: supplierId, name: 'Sample', items: [rump, fries, fish] }];
  const card = (id, name, lines) => ({ id, kind: 'main', name, ingredients: lines.map(([q, n, note]) => note ? { q, name: n, note } : { q, name: n }) });
  const frites = card('card-frites', 'Steak Frites', [['150 g', 'Rump steak', 'MSA'], ['150 g', 'Chips']]), frites2 = moved(frites, [null, '200 g']);
  const plate = card('card-plate', 'Rump Plate', [['200 g', 'Rump steak', 'grass-fed'], ['150 g', 'Chips']]);
  const fishChips = card('card-fish', 'Fish and Chips', [['320 g', 'Fish fillet'], ['150 g', 'Chips']]);
  const said = (others, plateChange) => {
    const changes = edits([frites, frites2]);
    if (plateChange) changes.set('card-plate', { v: 1, upd: 1765670400000, by: 'staff-sample', ...plateChange });
    const row = S.cardShort([link('Steak Frites', part(rump, 165, 'g', 1000), part(fries, 165, 'g', 1000)), ...others], [frites2, plate, fishChips], shop, changes)
      .get(S.nameKey('Steak Frites'));
    return row ? row.parts.map(p => [p.iid, p.line.name, p.offer]) : null;
  };
  // the Rump Plate was linked at 165 g of rump and 132 g of chips for 150 g and 120 g; its card now says 200 g and
  // 150 g. Its rump fits only the Chips line, but its chips fit no line, so the link says nothing. Once it offered the
  // Steak Frites 220 g of rump for its Chips line
  const whole = link('Rump Plate', part(rump, 165, 'g', 1000), part(fries, 132, 'g', 1000));
  assert.equal(said([whole]), null, 'raised only in the book file');
  assert.equal(said([whole], { before: null, exact: false, moved: true }), null, 'folded');
  // a link of the rump alone: the 200 g Rump line no part fits is above its 165 g and within twice it
  const meat = link('Rump Plate', part(rump, 165, 'g', 1000));
  assert.equal(said([meat]), null, 'the rump alone');
  // the Fish and Chips link, on a card that did not change, holds the fries for its Chips line, but the line's name
  // names no item: another dish's link never says which item it is
  assert.equal(said([meat, link('Fish and Chips', part(fish, 352, 'g', 1000), part(fries, 165, 'g', 1000))]), null, 'the fish and chips');
});

test('a line another line of the card names more fully never takes that line’s item', () => {
  const item = (id, name, l) => ({ id, name, pack: '', orderUnit: l ? 'L' : 'kg', parUnit: l ? 'L' : 'kg', factor: 1 });
  const cheese = item('sample-cheese', 'PIZZA CHEESE SHREDDED'), buffalo = item('sample-buffalo', 'BUFFALO MOZZARELLA 125G'), sticks = item('sample-sticks', 'MOZZARELLA STICKS CRUMBED');
  const marg = q => ({ id: 'card-marg', kind: 'main', name: 'Margherita', ingredients: [{ q, name: 'Mozzarella' }, { q: '1', name: 'Buffalo mozzarella', note: 'torn' }] });
  const pepperoni = { id: 'card-pep', kind: 'main', name: 'Pepperoni Pizza', ingredients: [{ q: '120 g', name: 'Mozzarella' }] };
  const said = (items, links) => {
    const row = S.cardShort(links, [marg('150 g'), pepperoni], [{ id: supplierId, name: 'Sample', items }], edits([marg('100 g'), marg('150 g')])).get(S.nameKey('Margherita'));
    return row ? row.parts.map(p => [p.iid, p.offer]) : null;
  };
  // the Pepperoni Pizza's link holds the pizza cheese for its Mozzarella line, but another dish's link never says which
  // item a line is, and the ball of buffalo mozzarella (125 g) the card counts on its own line is never taken for it
  assert.equal(said([cheese, buffalo], [link('Margherita', part(cheese, 110, 'g', 1000), part(buffalo, 125, 'g', 1000)), link('Pepperoni Pizza', part(cheese, 132, 'g', 1000))]),
    null, 'the pepperoni pizza');
  // with no other pizza, "Mozzarella" names only the buffalo mozzarella, but the Buffalo mozzarella line names it more
  // fully: its 130 g is not 30 % trim on the Mozzarella line (once offered 195 g)
  const own = link('Margherita', part(cheese, 110, 'g', 1000), part(buffalo, 130, 'g', 1000));
  assert.equal(said([cheese, buffalo], [own]), null, 'the name');
  // with mozzarella sticks on the list too no item is named clearly, and the line's words are not enough either
  assert.equal(said([cheese, buffalo, sticks], [own]), null, 'the words');
  // "Cream" names only the sour cream, but the Sour cream line names it more fully, and only the prawns' link holds the
  // thickened cream for a Cream line: the Loaded Fries' 60 ml of sour cream (a dollop) never takes the Cream line
  const thick = item('sample-thick', 'THICKENED 35% 2L', true), sour = item('sample-sour', 'SOUR CREAM 2KG', true);
  const fries = ml => ({ id: 'card-loaded', kind: 'main', name: 'Loaded Fries', ingredients: [{ q: ml, name: 'Cream' }, { q: '1', name: 'Sour cream', note: 'dollop' }] });
  const prawns = { id: 'card-prawns', kind: 'main', name: 'Creamy Garlic Prawns', ingredients: [{ q: '80 ml', name: 'Cream' }] };
  const cream = S.cardShort([link('Loaded Fries', part(thick, 50, 'ml', 1000), part(sour, 60, 'ml', 1000)), link('Creamy Garlic Prawns', part(thick, 80, 'ml', 1000))],
    [fries('70 ml'), prawns], [{ id: supplierId, name: 'Sample', items: [thick, sour] }], edits([fries('50 ml'), fries('70 ml')])).get(S.nameKey('Loaded Fries'));
  assert.equal(cream, undefined);
});

test('a line that names one item is not enough: another part or line that could be it by its amount stops the one tap', () => {
  const item = (id, name) => ({ id, name, pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 });
  const mozz = item('sample-mozz', 'MOZZARELLA SHREDDED'), shaved = item('sample-shaved', 'PARMESAN CHEESE SHAVED'), grated = item('sample-grated', 'PARMESAN GRATED');
  const card = (id, name, lines) => ({ id, kind: 'main', name, ingredients: lines.map(([q, n, note]) => note ? { q, name: n, note } : { q, name: n }) });
  const said = (items, before, after, parts, name) => {
    const row = S.cardShort([link(name || 'Beef Lasagne', ...parts)], [after], [{ id: supplierId, name: 'Sample', items }], edits([before, after])).get(S.nameKey(name || 'Beef Lasagne'));
    return row ? row.parts.map(p => [p.iid, p.line.name, p.offer]) : null;
  };
  // "Cheese" names only the shaved parmesan, but the lasagne's Cheese line is the mozzarella: its 33 g fits the Cheese
  // line too and no line names it (once offered 44 g of parmesan for the Cheese line)
  const las = (cheese, other) => card('card-las', 'Beef Lasagne', [[cheese, 'Cheese'], ['30 g', other]]);
  assert.equal(said([mozz, shaved, grated], las('30 g', 'Parmesan'), las('40 g', 'Parmesan'), [part(mozz, 33, 'g', 1000), part(shaved, 33, 'g', 1000)]), null, 'the Parmesan line names no one item');
  assert.equal(said([mozz, shaved], las('30 g', 'Hard cheese'), las('40 g', 'Hard cheese'), [part(mozz, 33, 'g', 1000), part(shaved, 33, 'g', 1000)]), null, 'the Hard cheese line names nothing');
  // the parmesan alone: it fits the Hard cheese line too, which names no item
  assert.equal(said([mozz, shaved], las('30 g', 'Hard cheese'), las('40 g', 'Hard cheese'), [part(shaved, 33, 'g', 1000)]), null, 'the parmesan alone');
  // a Mozzarella line names the mozzarella, and the 11 g of parmesan fits no other line: 33 g goes to 44 g
  const named = (m) => card('card-las', 'Beef Lasagne', [[m, 'Mozzarella'], ['10 g', 'Parmesan']]);
  assert.deepEqual(said([mozz, shaved], named('30 g'), named('40 g'), [part(mozz, 33, 'g', 1000), part(shaved, 11, 'g', 1000)]), [[mozz.id, 'Mozzarella', { amount: 44, unit: 'g' }]]);
  // the wrap's 180 g of thigh fits its Chips line too, but the Crumbed chicken thigh line shares the thigh's words: the
  // chips keep their one tap. A line for the thigh that shares none of them leaves the Chips line not sure
  const thigh = item('sample-thigh', 'CHICKEN THIGH FILLET'), chips = item('sample-chips', 'CHIPS 3/8 CUT'), wrapItem = { ...item('sample-wrap', 'TORTILLA WRAPS 12 INCH'), orderUnit: 'pack', parUnit: 'pieces', factor: 12 };
  const wrap = (protein, q) => card('card-wrap', 'Chicken Wrap', [['1', 'Tortilla wrap'], ['1', protein], [q, 'Chips']]);
  const wrapParts = [part(wrapItem, 1, 'pieces', 12), part(thigh, 180, 'g', 1000), part(chips, 165, 'g', 1000)];
  assert.deepEqual(said([thigh, chips, wrapItem], wrap('Crumbed chicken thigh', '150 g'), wrap('Crumbed chicken thigh', '200 g'), wrapParts, 'Chicken Wrap'), [[chips.id, 'Chips', { amount: 220, unit: 'g' }]]);
  assert.equal(said([thigh, chips, wrapItem], wrap('Crumbed protein', '150 g'), wrap('Crumbed protein', '200 g'), wrapParts, 'Chicken Wrap'), null, 'the thigh named by no line');
  // the mixed grill's 220 g of rump fits its Chicken breast line too and its Steak line names no item: not sure which is
  // the chicken. With a Rump line the rump is that line's, and the chicken breast goes from 220 g to 275 g
  const rump = item('sample-rump', 'BEEF RUMP MSA'), breast = item('sample-breast', 'CHICKEN BREAST'), snag = item('sample-snag', 'PORK SAUSAGE THICK');
  const grill = (meat, q) => card('card-grill', 'Mixed Grill', [['200 g', meat], [q, 'Chicken breast'], ['100 g', 'Pork sausage']]);
  const grillParts = [part(rump, 220, 'g', 1000), part(breast, 220, 'g', 1000), part(snag, 110, 'g', 1000)];
  assert.equal(said([rump, breast, snag], grill('Steak', '200 g'), grill('Steak', '250 g'), grillParts, 'Mixed Grill'), null, 'the Steak line');
  assert.deepEqual(said([rump, breast, snag], grill('Rump', '200 g'), grill('Rump', '250 g'), grillParts, 'Mixed Grill'), [[breast.id, 'Chicken breast', { amount: 275, unit: 'g' }]]);
});

test('a line or part counts as another line’s by its name or its words, and only when they fit nothing else', () => {
  const item = (id, name) => ({ id, name, pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 });
  const card = (id, name, lines) => ({ id, kind: 'main', name, ingredients: lines.map(([q, n, note]) => note ? { q, name: n, note } : { q, name: n }) });
  const said = (items, before, after, parts) => {
    const row = S.cardShort([link(before.name, ...parts)], [after], [{ id: supplierId, name: 'Sample', items }], edits([before, after])).get(S.nameKey(before.name));
    return row ? row.parts.map(p => [p.iid, p.line.name, p.offer, p.why]) : null;
  };
  // a weighed Crumbed chicken thigh line names no item, but its words are the thigh's, and the thigh fits it: the chips
  // 165 g fit it too, yet the thigh accounts for it, so the chips go from 165 g to 220 g
  const thigh = item('sample-thigh', 'CHICKEN THIGH FILLET'), chips = item('sample-chips', 'CHIPS 3/8 CUT');
  const box = (t, c) => card('card-box', 'Chicken Box', [[t, 'Crumbed chicken thigh'], [c, 'Chips']]);
  assert.deepEqual(said([thigh, chips], box('150 g', '150 g'), box('150 g', '200 g'), [part(thigh, 165, 'g', 1000), part(chips, 165, 'g', 1000)]),
    [[chips.id, 'Chips', { amount: 220, unit: 'g' }, '']]);
  // the thigh at 400 g fits neither line: nothing shows the thigh line is not the chips', so not sure
  assert.equal(said([thigh, chips], box('150 g', '150 g'), box('150 g', '200 g'), [part(thigh, 400, 'g', 1000), part(chips, 165, 'g', 1000)]), null, 'the thigh fits no line');
  // a line whose words are another part's as well as this one's says nothing about either: Shaved topping and the
  // shaved mozzarella and parmesan
  const parm = item('sample-parm', 'PARMESAN CHEESE SHAVED'), mozz = item('sample-mozz', 'MOZZARELLA SHAVED');
  const top = (c) => card('card-top', 'Cheese Toastie', [[c, 'Cheese'], ['10 g', 'Shaved topping']]);
  assert.equal(said([parm, mozz], top('30 g'), top('40 g'), [part(parm, 33, 'g', 1000), part(mozz, 33, 'g', 1000)]), null, 'the shaved topping');
  // the parmesan fits the Shaved topping line too, and the mozzarella that fits that line shares its word as well
  const top2 = (c) => card('card-top', 'Cheese Toastie', [[c, 'Cheese'], ['30 g', 'Shaved topping']]);
  assert.equal(said([parm, mozz], top2('25 g'), top2('35 g'), [part(parm, 33, 'g', 1000), part(mozz, 55, 'g', 1000)]), null, 'the shaved topping fits both');
  // the Parmesan cheese line names the parmesan most fully, but it fits the Cheese line too, and "Cheese" names it as well
  const two = (c) => card('card-two', 'Cheesy Bake', [[c, 'Parmesan cheese'], ['30 g', 'Cheese']]);
  assert.equal(said([parm, mozz], two('30 g'), two('40 g'), [part(parm, 33, 'g', 1000)]), null, 'the Cheese line names it as well');
  // a part the line's own words name in part may be the line: the Shredded cheese line names only the shredded parmesan,
  // but the shredded mozzarella fits it too, whatever the Mozzarella balls line says
  const shredParm = item('sample-sp', 'PARMESAN CHEESE SHREDDED'), shredMozz = item('sample-sm', 'MOZZARELLA SHREDDED'), balls = item('sample-balls', 'MOZZARELLA BALLS');
  const pizza = (c) => card('card-pizza', 'White Pizza', [[c, 'Shredded cheese'], ['30 g', 'Mozzarella balls'], ['1 portion', 'Parmesan']]);
  assert.equal(said([shredParm, shredMozz, balls], pizza('30 g'), pizza('40 g'), [part(shredMozz, 33, 'g', 1000), part(balls, 33, 'g', 1000), part(shredParm, 33, 'g', 1000)]), null, 'the shredded mozzarella');
  // the Margherita's link of the buffalo mozzarella alone: the Mozzarella line names only it, but the Buffalo mozzarella
  // line names it more fully, so its 130 g is never 30 % on the Mozzarella line
  const cheese = item('sample-cheese', 'PIZZA CHEESE SHREDDED'), buffalo = item('sample-buffalo', 'BUFFALO MOZZARELLA 125G');
  const marg = q => card('card-marg', 'Margherita', [[q, 'Mozzarella'], ['1', 'Buffalo mozzarella', 'torn']]);
  assert.equal(said([cheese, buffalo], marg('100 g'), marg('150 g'), [part(buffalo, 130, 'g', 1000)]), null, 'the buffalo alone');
  // with no amount to go by (410 g on 300 g is 36.7 %), another line that names the item as well, or any other part weighed
  // the same way that no line accounts for, leaves the line not sure
  const grated = item('sample-grated', 'PARMESAN GRATED');
  const bake = (c, p) => card('card-bake', 'Pasta Bake', [[c, 'Cheese'], [p, 'Parmesan']]);
  assert.equal(said([parm, grated], bake('300 g', '100 g'), bake('450 g', '100 g'), [part(parm, 410, 'g', 1000)]), null, 'the Parmesan line names the item as well');
  const sauce = (c) => card('card-sauce', 'Cheese Sauce Pasta', [[c, 'Cheese'], ['1000 g', 'Sauce base']]);
  assert.equal(said([parm, mozz], sauce('300 g'), sauce('450 g'), [part(parm, 410, 'g', 1000), part(mozz, 1200, 'g', 1000)]), null, 'the mozzarella no line accounts for');
  // the same with the mozzarella on its own line: the Cheese line is the parmesan, said with no one tap
  const own = (c) => card('card-own', 'Two Cheese Pasta', [[c, 'Cheese'], ['1000 g', 'Mozzarella']]);
  assert.deepEqual(said([parm, mozz], own('300 g'), own('450 g'), [part(parm, 410, 'g', 1000), part(mozz, 1200, 'g', 1000)]), [[parm.id, 'Cheese', null, 'item']]);
});

test('another line counts as what the part could be only at that line plus a trim under 50 %', () => {
  const topside = { id: 'sample-topside', name: 'TOPSIDE STEAK', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const sarnie = (q, bacon) => ({ id: 'card-sarnie', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '1', name: 'Turkish roll' }, { q, name: 'Topside steak' }, { q: bacon, name: 'Shortcut bacon' }] });
  const said = bacon => {
    const row = S.cardShort([link('Steak Sandwich', part(topside, 165, 'g', 1000))], [sarnie('180 g', bacon)], [{ id: supplierId, name: 'Sample', items: [topside] }],
      edits([sarnie('150 g', bacon), sarnie('180 g', bacon)])).get(S.nameKey('Steak Sandwich'));
    return row ? row.parts.map(p => [p.iid, p.offer]) : null;
  };
  // the link holds the topside alone; no supplier item is the bacon. 165 g on the 90 g bacon line would be 83 % trim:
  // not a bacon part, so the topside's 10 % goes onto 180 g
  assert.deepEqual(said('90 g'), [[topside.id, { amount: 198, unit: 'g' }]]);
  // 165 g on a 120 g bacon line is 38 %: it could be the bacon, so not sure
  assert.equal(said('120 g'), null);
});
