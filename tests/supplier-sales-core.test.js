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
