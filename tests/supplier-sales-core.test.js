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

// Open item 21: a part can say which card line it was linked for (the line's name and note key) and the card's amount
// for it then. Every phone keeps both before any phone saves them, so a link with them never stops the sales page.
test('a part keeps the card line it was linked for, both fields or neither, through a save and a re-import', () => {
  const withLine = part(rump, 165, 'g', null, { line: 'rump | ', lineQ: '150 g' });
  const kept = S.validateLink(link('Rump and Chips', part(schnitzel, 1, 'pieces', 30), withLine));
  assert.deepEqual(kept.parts.find(p => p.iid === rump.id), { ...withLine, unit: 'g', perOrder: 1000 });
  assert.equal('line' in kept.parts.find(p => p.iid === schnitzel.id), false, 'a part without the detail gets none');
  const saved = S.validateSales(report([row('Rump and Chips', 10)]), [link('Zulu'), link('Rump and Chips', withLine)], '2024-03-03');
  assert.equal(saved.links[0].parts[0].line, 'rump | ');
  assert.equal(saved.links[0].parts[0].lineQ, '150 g');
  invalid(() => S.validateLink(link('A dish', part(rump, 165, 'g', null, { line: 'rump | ' }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 165, 'g', null, { lineQ: '150 g' }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 165, 'g', null, { line: '', lineQ: '150 g' }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 165, 'g', null, { line: 'rump | ', lineQ: 150 }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 165, 'g', null, { line: 'rump\n| ', lineQ: '150 g' }))));
  invalid(() => S.validateLink(link('A dish', part(rump, 165, 'g', null, { line: 'r'.repeat(401), lineQ: '150 g' }))));
  // The portion map import finds the same link the same, and leaves the saved detail in place
  const items = [rump].map(i => ({ ...i, name: 'SAMPLE ' + i.id, archived: false, aliases: [] }));
  const shop = [{ id: supplierId, name: 'Sample', items }];
  const map = { rows: [{ name: 'Steak', item: 'Rump', qty: 0.25 }], ignore: [], problems: [], units: [{ name: 'Rump', unit: 'kg', pack: null, yield: 1 }] };
  const chosen = new Map([['rump', { sid: supplierId, iid: rump.id }]]);
  const had = [link('Steak', part(rump, 0.25, 'kg', 1, { line: 'rump | ', lineQ: '250 g' }))];
  const again = S.planPortionMap(map, null, had, shop, chosen, new Set());
  assert.deepEqual(again.same, ['Steak']);
  assert.equal(again.links[0].parts[0].lineQ, '250 g');
});

test('a saved link keeps its card line again only when the line is on the card once and the amount still counts it', () => {
  const card = { id: 'card-sarnie', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '180 g', name: 'Topside steak' }, { q: '1 slice', name: 'Cheese' },
    { q: '[To come]', name: 'Relish' }, { q: '50 g', name: 'Tomato' }, { q: '30 g', name: 'Tomato' }] };
  const key = name => S.cardLines(card).find(l => l.name === name).key;
  const top = amount => part(rump, amount, 'g', 1000);
  assert.deepEqual(S.cardLineFor(top(198), card, key('Topside steak')), { line: key('Topside steak'), lineQ: '180 g' }, 'the card amount now');
  assert.deepEqual(S.cardLineFor(top(180), card, key('Topside steak')), { line: key('Topside steak'), lineQ: '180 g' }, 'no trim');
  assert.equal(S.cardLineFor(top(165), card, key('Topside steak')), null, 'kept short of the 180 g card: dropped');
  assert.equal(S.cardLineFor(top(270), card, key('Topside steak')), null, 'a trim of 50 % or more: dropped');
  assert.equal(S.cardLineFor(top(198), card, 'brisket | '), null, 'the line is not on the card any more');
  assert.equal(S.cardLineFor(top(60), card, key('Tomato')), null, 'the line is twice on the card');
  assert.equal(S.cardLineFor(top(60), card, key('Relish')), null, 'a line with no amount');
  assert.equal(S.cardLineFor(top(198), null, key('Topside steak')), null, 'no card');
  assert.equal(S.cardLineFor(top(198), card, ''), null, 'no line');
  assert.deepEqual(S.cardLineFor(part(schnitzel, 1, 'slice', 30), card, key('Cheese')), { line: key('Cheese'), lineQ: '1 slice' }, 'a count');
  assert.equal(S.cardLineFor(part(schnitzel, 1, 'kg', 30), card, key('Cheese')), null, 'a weight for a count');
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
  assert.deepEqual([...memory.keys()], [S.cardLines(cardRump)[0].ask]);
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
  // a card the chef said Yes to for this till name (a guess) names no card line (open item 21)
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
  const book = [...stepFourCards, cardSteakSanga], ask = S.cardPlan(dishes, book, [], stepFourCatalogue, {}).ingredients;
  // one name match question for the line and its item, whichever card's size: the 250 g card and the 1 piece one
  assert.deepEqual(ask.map(i => [i.name, i.item, i.size, i.dishes]), [['Rump', steak.name, '', ['250g Rump', 'Steak Sanga']]]);
  const confirmed = new Set(ask.map(i => i.key)), trim = new Map([[S.itemKey(supplierId, steak.id), 0]]);
  const out = S.cardPlan(dishes, book, [], stepFourCatalogue, { confirmed, trim });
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

// A recipe card changed in the book after its dish was linked (head chef 14 Dec 2026). The raised lines the link may
// count less than are said, never which supplier item is a line's, and never an amount to save. Cards, dishes and
// items are made up.
const cardSarnie = { id: 'card-sarnie', kind: 'main', name: 'Steak Sandwich', ingredients: [{ q: '150 g', name: 'Rump', note: 'grain-fed' }, { q: '[Qty]', name: 'Rocket' }] };
function moved(card, qs, extra) { return { ...card, ...extra, ingredients: card.ingredients.map((i, n) => qs[n] ? { ...i, q: qs[n] } : i) }; }
function edits(...pairs) {
  return new Map(pairs.map(([before, after, more]) => [after.id, { before, exact: true, moved: false, v: 1, upd: 1765670400000, by: 'staff-sample', ...more }]));
}
function short(links, before, after, more, book) {
  return S.cardShort(links, book || [...cards.filter(c => c.id !== after.id), after], edits([before, after, more]));
}
// the raised lines said for a dish, as [name, now, was], or null when the dish is not said
function said(out, name) {
  const row = out.get(S.nameKey(name));
  return row ? row.lines.map(l => [l.name, l.now.q, l.was ? l.was.q : null]) : null;
}

test('a card raised after the link was made says the line, now and before, and asks the chef to check the link', () => {
  const raised = moved(cardSarnie, ['180 g']);
  const out = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, raised);
  const row = out.get(S.nameKey('Steak Sandwich'));
  assert.deepEqual(Object.keys(row), ['name', 'card', 'v', 'upd', 'by', 'lines']);
  assert.deepEqual([row.name, row.card, row.v, row.upd, row.by], ['Steak Sandwich', { id: 'card-sarnie', name: 'Steak Sandwich', was: '' }, 1, 1765670400000, 'staff-sample']);
  assert.deepEqual(row.lines, [{ name: 'Rump', note: 'grain-fed', now: { amount: 180, unit: 'g', q: '180 g' }, was: { amount: 150, unit: 'g', q: '150 g' }, till: null }]);
  // a link in kg, or with no trim, is the same line before the change
  assert.deepEqual(said(short([link('Steak Sandwich', part(steak, 0.165, 'kg', 1))], cardSarnie, raised), 'Steak Sandwich'), [['Rump', '180 g', '150 g']]);
  assert.deepEqual(said(short([link('Steak Sandwich', part(steak, 150, 'g', 1000))], cardSarnie, raised), 'Steak Sandwich'), [['Rump', '180 g', '150 g']]);
});

test('a lower card, a raise the link still counts, a link made from the new card and no change say nothing', () => {
  const sold = [link('Steak Sandwich', part(steak, 165, 'g', 1000))];
  assert.equal(short(sold, cardSarnie, moved(cardSarnie, ['120 g'])).size, 0);
  // 165 g is 160 g plus 3 %: it may count the new card
  assert.equal(short(sold, cardSarnie, moved(cardSarnie, ['160 g'])).size, 0);
  assert.equal(short(sold, cardSarnie, moved(cardSarnie, ['165 g'])).size, 0);
  // already changed: 198 g is the new 180 g plus 10 %, and 180 g the new card with no trim
  assert.equal(short([link('Steak Sandwich', part(steak, 198, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g'])).size, 0);
  assert.equal(short([link('Steak Sandwich', part(steak, 180, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g'])).size, 0);
  // nothing changed in the book, or only another card: nothing to say
  assert.equal(S.cardShort(sold, [...cards, cardSarnie], new Map()).size, 0);
  assert.equal(S.cardShort(sold, [...cards, cardSarnie], null).size, 0);
  assert.equal(short(sold, cardWings, moved(cardWings, ['600 g']), {}, [...cards, cardSarnie, moved(cardWings, ['600 g'])]).size, 0);
});

test('a line is said only when a part of the link was that line before: the line plus a trim under 50 %', () => {
  const raised = moved(cardSarnie, ['180 g']);
  // a schnitzel by the piece, or 120 g already below the line before, was never the 150 g line
  assert.equal(short([link('Steak Sandwich', part(handCut, 1, 'pieces', 30))], cardSarnie, raised).size, 0);
  assert.equal(short([link('Steak Sandwich', part(steak, 120, 'g', 1000))], cardSarnie, raised).size, 0);
  // 149.9 g is the 150 g line as weighed; 224 g is 49 % on it, 225 g is 50 %: not a trim a chef links
  assert.deepEqual(said(short([link('Steak Sandwich', part(steak, 149.9, 'g', 1000))], cardSarnie, moved(cardSarnie, ['250 g'])), 'Steak Sandwich'), [['Rump', '250 g', '150 g']]);
  assert.deepEqual(said(short([link('Steak Sandwich', part(steak, 224, 'g', 1000))], cardSarnie, moved(cardSarnie, ['250 g'])), 'Steak Sandwich'), [['Rump', '250 g', '150 g']]);
  assert.equal(short([link('Steak Sandwich', part(steak, 225, 'g', 1000))], cardSarnie, moved(cardSarnie, ['250 g'])).size, 0);
  // the new line counted: 249.8 g is 250 g as weighed
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000), part(wingsItem, 249.8, 'g', 1000))], cardSarnie, moved(cardSarnie, ['250 g'])).size, 0);
  // a line written again in kg, or a link in kg, at the same amount: nothing went up, and nothing is below the card
  assert.equal(short([link('Steak Sandwich', part(steak, 150, 'g', 1000))], cardSarnie, moved(cardSarnie, ['0.15 kg'])).size, 0);
  assert.equal(short([link('Steak Sandwich', part(steak, 0.18, 'kg', 1))], cardSarnie, raised).size, 0);
  // a part in ml never counts a line in grams
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'ml', 1000))], cardSarnie, raised).size, 0);
});

test('steak and chips: a part that was another line before never counts a raised line, and a part already at the new card says nothing', () => {
  const chipsItem = { id: 'sample-chips', name: 'CHIPS 10MM', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const plate = { id: 'card-plate', kind: 'main', name: 'Steak and Chips', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '200 g', name: 'Chips' }] };
  const plate2 = moved(plate, ['180 g']), book = [...stepFourCards, plate2];
  const sold = (rump, chips) => short([link('Steak and Chips', part(steak, rump, 'g', 1000), part(chipsItem, chips, 'g', 1000))], plate, plate2, {}, book);
  // the chips' 220 g fits a rump raised to 180 g, but they are the 200 g chips line: the rump is said
  assert.deepEqual(said(sold(165, 220), 'Steak and Chips'), [['Rump', '180 g', '150 g']]);
  // the same with the chips saved first: which line a part fits first does not matter
  assert.deepEqual(said(short([link('Steak and Chips', part(chipsItem, 220, 'g', 1000), part(steak, 165, 'g', 1000))], plate, plate2, {}, book), 'Steak and Chips'), [['Rump', '180 g', '150 g']]);
  // the rump changed with Change, at 198 g or at the chips' own 200 g: nothing is below the rump now
  assert.equal(sold(198, 220).size, 0);
  assert.equal(sold(200, 220).size, 0);
  // a small raise both parts already count: the rump's 165 g is no less than 160 g, and the chips' 176 g is the chips line
  const small = { ...plate, ingredients: [{ q: '150 g', name: 'Rump' }, { q: '160 g', name: 'Chips' }] }, small2 = moved(small, ['160 g']);
  assert.equal(short([link('Steak and Chips', part(steak, 165, 'g', 1000), part(chipsItem, 176, 'g', 1000))], small, small2, {}, [...stepFourCards, small2]).size, 0);
});

test('a serve size, or a size typed for a till name on neither card, is the chef’s own amount and says nothing', () => {
  const raised = moved(cardSarnie, ['180 g']);
  assert.equal(short([link('Steak Sandwich (Large)', part(steak, 165, 'g', 1000))], cardSarnie, raised).size, 0);
  // a card with the serve size in its own name is that serve: its raise is said (the real Kids Spaghetti Bolognese's
  // garlic bread, ½ piece, was never said), and a link typed for another amount is not
  const kids = { id: 'card-kids', kind: 'main', name: 'Kids Steak', ingredients: [{ q: '100 g', name: 'Rump' }, { q: '½ piece', name: 'Garlic bread' }] };
  const kids2 = moved(kids, ['120 g', '1 piece']);
  assert.deepEqual(said(short([link('Kids Steak', part(steak, 110, 'g', 1000), part(bunItem, 0.5, 'pieces', 12))], kids, kids2, {}, [...stepFourCards, kids2]), 'Kids Steak'),
    [['Rump', '120 g', '100 g'], ['Garlic bread', '1 piece', '½ piece']]);
  assert.equal(short([link('Kids Steak', part(steak, 60, 'g', 1000))], kids, kids2, {}, [...stepFourCards, kids2]).size, 0);
  // the Rump Special card's till name says 300g: 300 g is that dish's own amount, the card's 250 g or 350 g are not
  const special = { id: 'card-special', kind: 'main', name: 'Rump Special', avc: '300g Rump Special', ingredients: [{ q: '250 g', name: 'Rump' }] };
  assert.equal(short([link('300g Rump Special', part(steak, 300, 'g', 1000))], special, moved(special, ['350 g'])).size, 0);
});

test('a till name with the old size, a renamed card and a later change are said; a folded card is not', () => {
  // 250G Rump still says 250 g: said with the till size, so the chef types what one sale uses
  const rump300 = moved(cardRump, ['300 g']);
  const till = short([link('250G Rump', part(steak, 275, 'g', 1000))], cardRump, rump300).get(S.nameKey('250G Rump')).lines[0];
  assert.deepEqual([till.now.q, till.was.q, till.till], ['300 g', '250 g', { amount: 250, unit: 'g' }]);
  // a till name that writes the size as 250GM or 250 grams is the same
  for (const name of ['250GM Rump', '250 grams Rump']) {
    const gm = short([link(name, part(steak, 275, 'g', 1000))], cardRump, rump300, {}, [...cards.filter(c => c.id !== 'card-rump'), { ...rump300, avc: name }]).get(S.nameKey(name)).lines[0];
    assert.deepEqual(gm.till, { amount: 250, unit: 'g' }, name);
  }
  // a renamed card is found by its name before the change
  const sanga = moved(cardSarnie, ['180 g'], { name: 'Steak Sanga' });
  const renamed = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, sanga).get(S.nameKey('Steak Sandwich'));
  assert.deepEqual([renamed.card, renamed.lines.length], [{ id: 'card-sarnie', name: 'Steak Sanga', was: 'Steak Sandwich' }, 1]);
  // only the till's AVC name changed: found by its name before, and not called renamed in words
  const avcOnly = { ...cardSarnie, avc: 'Steak Sanga S26' }, avc2 = moved(avcOnly, ['180 g'], { avc: 'Steak Sanga Lunch S26' });
  assert.deepEqual(short([link('Steak Sanga', part(steak, 165, 'g', 1000))], avcOnly, avc2).get(S.nameKey('Steak Sanga')).card.was, '');
  // not sure the book's file is the card before the change: the card now, with no was, and never found by its name before
  const later = short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, moved(cardSarnie, ['180 g']), { exact: false, moved: true, v: 3 });
  assert.deepEqual([later.get(S.nameKey('Steak Sandwich')).v, said(later, 'Steak Sandwich')], [3, [['Rump', '180 g', null]]]);
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, sanga, { moved: true }).size, 0);
  // folded into the book's file, or made in the book: no card before the change on the phone, so nothing tells the
  // change from what was there before, and nothing is said
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], null, moved(cardSarnie, ['180 g'])).size, 0);
});

test('a count raised in its own unit is said; a bun counted in cartons and a line changed between a count and a weight are not', () => {
  const french2 = moved(cardFrench, ['2']);
  assert.deepEqual(said(short([link('Schnitzel French', part(handCut, 1, 'pieces', 30))], cardFrench, french2), 'Schnitzel French'), [['Chicken schnitzel', '2', '1']]);
  assert.equal(short([link('Schnitzel French', part(handCut, 2, 'pieces', 30))], cardFrench, french2).size, 0);
  // the bun in cartons of an unknown size: as bought it cannot be held against 2 buns
  const burger2 = moved(cardBurger, ['2']);
  assert.equal(short([link('Beef Burger', part(bunItem, 0.042, 'carton', 1))], cardBurger, burger2, {}, [...stepFourCards.filter(c => c.id !== 'card-burger'), burger2]).size, 0);
  assert.equal(short([link('Beef Burger', part(bunItem, 1, 'carton', 1))], cardBurger, burger2, {}, [...stepFourCards.filter(c => c.id !== 'card-burger'), burger2]).size, 0);
  // 1 slice to 2 slices and 1 leaf to 2 leaves are the same unit, one or many
  const toastie = { id: 'card-toastie', kind: 'main', name: 'Cheese Toastie', ingredients: [{ q: '1 slice', name: 'Cheese' }, { q: '1 leaf', name: 'Lettuce' }] };
  const toastie2 = moved(toastie, ['2 slices', '2 leaves']), book = [...stepFourCards, toastie2];
  assert.deepEqual(said(short([link('Cheese Toastie', part(bunItem, 1, 'slice', 10), part(handCut, 1, 'leaf', 30))], toastie, toastie2, {}, book), 'Cheese Toastie'), [['Cheese', '2 slices', '1 slice'], ['Lettuce', '2 leaves', '1 leaf']]);
  assert.equal(short([link('Cheese Toastie', part(bunItem, 2, 'slice', 10), part(handCut, 2, 'leaf', 30))], toastie, toastie2, {}, book).size, 0);
  // a count is the line plus under 50 %, as a weight: 1.2 buns linked for 1 bun is that line, 1.5 or 2 buns are not
  assert.deepEqual(said(short([link('Beef Burger', part(bunItem, 1.2, 'pieces', 12))], cardBurger, burger2, {}, [...stepFourCards.filter(c => c.id !== 'card-burger'), burger2]), 'Beef Burger'), [['Burger bun', '2', '1']]);
  const burger3 = moved(cardBurger, ['3']);
  for (const buns of [1.5, 2]) assert.equal(short([link('Beef Burger', part(bunItem, buns, 'pieces', 12))], cardBurger, burger3, {}, [...stepFourCards.filter(c => c.id !== 'card-burger'), burger3]).size, 0, buns + ' buns');
  // 1 slice now 2 pieces: another count, nothing to compare
  assert.equal(short([link('Cheese Toastie', part(bunItem, 1, 'slice', 10))], toastie, moved(toastie, ['2 pieces']), {}, [...stepFourCards, moved(toastie, ['2 pieces'])]).size, 0);
  // 2 pieces of a house pickle never count 2 slices of cheese
  const pickled = { ...toastie, ingredients: [toastie.ingredients[0], { q: '1', name: 'Pickle', link: 'pickle' }] }, pickled2 = moved(pickled, ['2 slices']);
  assert.deepEqual(said(short([link('Cheese Toastie', part(bunItem, 1, 'slice', 10), part(handCut, 2, 'pieces', 30))], pickled, pickled2, {}, [...stepFourCards, pickled2]), 'Cheese Toastie'), [['Cheese', '2 slices', '1 slice']]);
  // a count before and a weight now, or the other way: nothing shows it went up
  const surf = { id: 'card-surf', kind: 'main', name: 'Surf and Turf', ingredients: [{ q: '1', name: 'Rump' }, { q: '200 g', name: 'Chicken wings' }] };
  const surf2 = moved(surf, ['180 g', '2']);
  assert.equal(short([link('Surf and Turf', part(steak, 1, 'pieces', 4), part(wingsItem, 200, 'g', 1000))], surf, surf2, {}, [...stepFourCards, surf2]).size, 0);
});

test('every raised line a part may count is said, and a line doubled, added or removed is not compared', () => {
  const surf = { id: 'card-surf', kind: 'main', name: 'Surf and Turf', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '200 g', name: 'Chicken wings' }] };
  const surf2 = moved(surf, ['180 g', '250 g']), book = [...stepFourCards, surf2];
  assert.deepEqual(said(short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 220, 'g', 1000))], surf, surf2, {}, book), 'Surf and Turf'),
    [['Rump', '180 g', '150 g'], ['Chicken wings', '250 g', '200 g']]);
  // the wings already below their line before the change: only the rump
  assert.deepEqual(said(short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 120, 'g', 1000))], surf, surf2, {}, book), 'Surf and Turf'), [['Rump', '180 g', '150 g']]);
  // the same line twice on a card, before or now, is not one line to compare
  const twice = { ...surf, ingredients: [...surf.ingredients, { q: '20 g', name: 'Rump' }] }, twice2 = moved(twice, ['180 g', '250 g']);
  assert.deepEqual(said(short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 220, 'g', 1000))], twice, twice2, {}, [...stepFourCards, twice2]), 'Surf and Turf'), [['Chicken wings', '250 g', '200 g']]);
  const doubled = { ...surf2, ingredients: [...surf2.ingredients, { q: '20 g', name: 'Rump' }] };
  assert.deepEqual(said(short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 220, 'g', 1000))], surf, doubled, {}, [...stepFourCards, doubled]), 'Surf and Turf'), [['Chicken wings', '250 g', '200 g']]);
  // two Rump lines before and one now: not one line to compare
  const one = { ...surf2, ingredients: [{ q: '180 g', name: 'Rump' }, surf2.ingredients[1]] };
  assert.deepEqual(said(short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 220, 'g', 1000))], twice, one, {}, [...stepFourCards, one]), 'Surf and Turf'), [['Chicken wings', '250 g', '200 g']]);
  // a line renamed in the change is a new line: nothing to compare it with
  const renamedLine = { ...surf2, ingredients: [{ q: '180 g', name: 'Rump cap' }, surf2.ingredients[1]] };
  assert.deepEqual(said(short([link('Surf and Turf', part(steak, 165, 'g', 1000), part(wingsItem, 220, 'g', 1000))], surf, renamedLine, {}, [...stepFourCards, renamedLine]), 'Surf and Turf'), [['Chicken wings', '250 g', '200 g']]);
});

test('the review rounds’ cards: a line is said, never which supplier item is its own, and it clears once the link counts the new card', () => {
  const pizza = { id: 'sample-pizza-cheese', name: 'PIZZA CHEESE SHREDDED 2KG', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const buffalo = { id: 'sample-buffalo', name: 'BUFFALO MOZZARELLA 125G', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const marg = { id: 'card-marg', kind: 'main', name: 'Margherita', ingredients: [{ q: '1', name: 'Pizza dough', link: 'pizza-dough' }, { q: '100 g', name: 'Mozzarella' }, { q: '[Qty]', name: 'Buffalo mozzarella', note: 'torn' }] };
  const marg2 = moved(marg, [null, '150 g']), book = [...stepFourCards, marg2];
  const out = short([link('Margherita', part(pizza, 110, 'g', 1000), part(buffalo, 125, 'g', 1000))], marg, marg2, {}, book);
  assert.deepEqual(said(out, 'Margherita'), [['Mozzarella', '150 g', '100 g']]);
  // nothing in what is said names a supplier item or an amount to save
  assert.doesNotMatch(JSON.stringify(out.get(S.nameKey('Margherita'))), /sample-|PIZZA|BUFFALO|offer|parts/);
  // the chef raised the pizza cheese with Change: it counts the new card, and the line goes
  assert.equal(short([link('Margherita', part(pizza, 165, 'g', 1000), part(buffalo, 125, 'g', 1000))], marg, marg2, {}, book).size, 0);
  // the pancake batter's milk is not the cream, but it may be: the Cream line is said, the milk is never named
  const milk = { id: 'sample-milk', name: 'MILK FULL CREAM 2L', pack: '', orderUnit: 'each', parUnit: 'ml', factor: 2000 };
  const pancakes = { id: 'card-pancakes', kind: 'main', name: 'Pancakes', ingredients: [{ q: '100 ml', name: 'Pancake batter', link: 'batter' }, { q: '40 ml', name: 'Cream', note: 'whipped' }] };
  const pancakes2 = moved(pancakes, [null, '60 ml']);
  const cream = short([link('Pancakes', part(milk, 50, 'ml', 2000))], pancakes, pancakes2, {}, [...stepFourCards, pancakes2]);
  assert.deepEqual(said(cream, 'Pancakes'), [['Cream', '60 ml', '40 ml']]);
  assert.doesNotMatch(JSON.stringify(cream.get(S.nameKey('Pancakes'))), /sample-|MILK|offer|parts/);
});

test('two lines of one amount, a raise the trim covers and a link fixed with Change: each part counts one line', () => {
  // round 10 on the real cards: the OZ Smash Burger's 50 g beetroot and 50 g tomato. A part that fitted the other line
  // before was taken as that line's, so the beetroot stayed said after Change and on a link made from the new card
  const smash = { id: 'card-smash', kind: 'main', name: 'Smash Burger', ingredients: [{ q: '50 g', name: 'Sliced beetroot' }, { q: '50 g', name: 'Tomato' }] };
  const smash2 = moved(smash, ['60 g']), book = [...stepFourCards, smash2];
  const beet = { ...wingsItem, id: 'sample-beet' }, tomato = { ...wingsItem, id: 'sample-tomato' };
  assert.deepEqual(said(short([link('Smash Burger', part(beet, 50, 'g', 1000), part(tomato, 50, 'g', 1000))], smash, smash2, {}, book), 'Smash Burger'), [['Sliced beetroot', '60 g', '50 g']]);
  assert.equal(short([link('Smash Burger', part(beet, 60, 'g', 1000), part(tomato, 50, 'g', 1000))], smash, smash2, {}, book).size, 0, 'fixed with Change');
  assert.equal(short([link('Smash Burger', part(beet, 66, 'g', 1000), part(tomato, 55, 'g', 1000))], smash, smash2, {}, book).size, 0, 'made from the new card');
  // the Chickpea Mushroom Burger: 72 g of avocado covers 60 g raised to 66 g; the tomato's 60 g fitted the avocado
  // line before, and is the tomato's
  const chick = { id: 'card-chick', kind: 'main', name: 'Chickpea Burger', ingredients: [{ q: '60 g', name: 'Chunky avocado' }, { q: '50 g', name: 'Tomato' }] };
  const chick2 = moved(chick, ['66 g']);
  assert.equal(short([link('Chickpea Burger', part(beet, 72, 'g', 1000), part(tomato, 60, 'g', 1000))], chick, chick2, {}, [...stepFourCards, chick2]).size, 0);
  // two lines raised: both said; one fixed, the other is still said; both fixed, nothing
  const bowl = { id: 'card-bowl', kind: 'main', name: 'Pumpkin Bowl', ingredients: [{ q: '50 g', name: 'Feta' }, { q: '80 g', name: 'Pumpkin' }] };
  const bowl2 = moved(bowl, ['60 g', '96 g']), bowlBook = [...stepFourCards, bowl2];
  const bowlSaid = (feta, pumpkin) => said(short([link('Pumpkin Bowl', part(beet, feta, 'g', 1000), part(tomato, pumpkin, 'g', 1000))], bowl, bowl2, {}, bowlBook), 'Pumpkin Bowl');
  assert.deepEqual(bowlSaid(50, 80), [['Feta', '60 g', '50 g'], ['Pumpkin', '96 g', '80 g']]);
  assert.deepEqual(bowlSaid(60, 80), [['Pumpkin', '96 g', '80 g']]);
  assert.equal(bowlSaid(60, 96), null);
  // both 50 g lines raised and only the beetroot fixed: the link cannot tell which 50 g part is which, so both stay
  // said until the tomato is fixed too
  const smashBoth = moved(smash, ['60 g', '60 g']), smashBook = [...stepFourCards, smashBoth];
  assert.deepEqual(said(short([link('Smash Burger', part(beet, 60, 'g', 1000), part(tomato, 50, 'g', 1000))], smash, smashBoth, {}, smashBook), 'Smash Burger'),
    [['Sliced beetroot', '60 g', '50 g'], ['Tomato', '60 g', '50 g']]);
  assert.equal(short([link('Smash Burger', part(beet, 60, 'g', 1000), part(tomato, 60, 'g', 1000))], smash, smashBoth, {}, smashBook).size, 0);
  // a link of the proteins only: the rump's 165 g fits the 120 g chips line no part was linked for, and is still said
  // (round 10 first missed 266 of 1,265 raises on the real cards linked this way)
  const plate = { id: 'card-plate', kind: 'main', name: 'Rump and Chips', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '120 g', name: 'Chips' }] };
  const plate2 = moved(plate, ['250 g']), plateBook = [...stepFourCards, plate2];
  assert.deepEqual(said(short([link('Rump and Chips', part(steak, 165, 'g', 1000))], plate, plate2, {}, plateBook), 'Rump and Chips'), [['Rump', '250 g', '150 g']]);
  assert.equal(short([link('Rump and Chips', part(steak, 275, 'g', 1000))], plate, plate2, {}, plateBook).size, 0, 'fixed with Change');
});

// Update (open item 21, step 2): a part saved from the recipe card keeps its card line and that line's amount
// then (line, lineQ). When that line goes up, Update keeps the part's own trim on the new amount.
const rumpLine = S.cardLines(cardSarnie)[0].key;
function lined(amount, unit, lineQ, item) { return part(item || steak, amount, unit, unit === 'kg' ? 1 : 1000, { line: rumpLine, lineQ }); }

test('Update keeps the part’s trim on the raised line: 165 g on 150 g becomes 198 g on 180 g', () => {
  const now = S.cardLines(moved(cardSarnie, ['180 g']))[0];
  assert.deepEqual(S.lineUpdate(lined(165, 'g', '150 g'), now), { amount: 198, lineQ: '180 g' });
  // no trim: the new line as it is; a part in kg stays in kg; a line written in kg reads the same
  assert.deepEqual(S.lineUpdate(lined(150, 'g', '150 g'), now), { amount: 180, lineQ: '180 g' });
  assert.deepEqual(S.lineUpdate(lined(0.165, 'kg', '150 g'), now), { amount: 0.198, lineQ: '180 g' });
  assert.deepEqual(S.lineUpdate(lined(165, 'g', '0.15 kg'), now), { amount: 198, lineQ: '180 g' });
  // a count raised in its own unit
  const two = S.cardLines({ ingredients: [{ name: 'Schnitzel', q: '2' }] })[0];
  assert.deepEqual(S.lineUpdate(part(handCut, 1, 'pieces', 30, { line: two.key, lineQ: '1' }), two), { amount: 2, lineQ: '2' });
});

test('Update gives nothing for a part short of its old line, a lower line, a unit change or no saved line', () => {
  const now = S.cardLines(moved(cardSarnie, ['180 g']))[0];
  assert.equal(S.lineUpdate(lined(140, 'g', '150 g'), now), null, 'short of the old line: the chef’s own amount');
  assert.equal(S.lineUpdate(lined(225, 'g', '150 g'), now), null, 'a 50 % trim is not a trim a chef links');
  assert.equal(S.lineUpdate(lined(165, 'g', '150 g'), S.cardLines(moved(cardSarnie, ['120 g']))[0]), null);
  assert.equal(S.lineUpdate(lined(165, 'g', '150 g'), S.cardLines(moved(cardSarnie, ['150 g']))[0]), null);
  assert.equal(S.lineUpdate(lined(165, 'g', '150 g'), S.cardLines(moved(cardSarnie, ['2']))[0]), null);
  assert.equal(S.lineUpdate(lined(165, 'ml', '150 g'), now), null);
  assert.equal(S.lineUpdate(part(steak, 165, 'g', 1000), now), null);
  assert.equal(S.lineUpdate(lined(165, 'g', '[Qty]'), now), null);
});

test('a raised card offers Update only when every said line has its own saved part and the card is found by name', () => {
  const raised = moved(cardSarnie, ['180 g']);
  const row = short([link('Steak Sandwich', lined(165, 'g', '150 g'))], cardSarnie, raised).get(S.nameKey('Steak Sandwich'));
  assert.deepEqual(row.lines[0].update, { line: rumpLine, sid: supplierId, iid: steak.id, amount: 198, unit: 'g', lineQ: '180 g' });
  // a link made before the line was saved is said, with no Update
  assert.equal(short([link('Steak Sandwich', part(steak, 165, 'g', 1000))], cardSarnie, raised).get(S.nameKey('Steak Sandwich')).lines[0].update, undefined);
  // two parts saved for one line: the book cannot tell which to raise
  assert.equal(short([link('Steak Sandwich', lined(165, 'g', '150 g'), lined(150, 'g', '150 g', wingsItem))], cardSarnie, raised).get(S.nameKey('Steak Sandwich')).lines[0].update, undefined);
  // a till name with the old size: the chef types what one sale uses
  const till = short([link('150g Steak Sandwich', lined(165, 'g', '150 g'))], cardSarnie, raised).get(S.nameKey('150g Steak Sandwich'));
  assert.equal(till && till.lines[0].update, undefined);
  // the card renamed: found by its name before, never updated
  const renamedCard = { ...raised, name: 'Steak Sanga' };
  const re = short([link('Steak Sandwich', lined(165, 'g', '150 g'))], cardSarnie, renamedCard).get(S.nameKey('Steak Sandwich'));
  assert.equal(re.card.was, 'Steak Sandwich');
  assert.equal(re.lines[0].update, undefined);
  // two lines raised and one saved without its line: no Update for any part of the dish
  const bowl = { id: 'card-bowl', kind: 'main', name: 'Pumpkin Bowl', ingredients: [{ q: '50 g', name: 'Feta' }, { q: '80 g', name: 'Pumpkin' }] };
  const bowl2 = moved(bowl, ['60 g', '96 g']), keys = S.cardLines(bowl).map(l => l.key);
  const feta = part(wingsItem, 55, 'g', 1000, { line: keys[0], lineQ: '50 g' });
  const one = short([link('Pumpkin Bowl', feta, part(steak, 80, 'g', 1000))], bowl, bowl2, {}, [...stepFourCards, bowl2]).get(S.nameKey('Pumpkin Bowl'));
  assert.deepEqual(one.lines.map(l => l.update), [undefined, undefined]);
  const both = short([link('Pumpkin Bowl', feta, part(steak, 80, 'g', 1000, { line: keys[1], lineQ: '80 g' }))], bowl, bowl2, {}, [...stepFourCards, bowl2]).get(S.nameKey('Pumpkin Bowl'));
  assert.deepEqual(both.lines.map(l => [l.update.amount, l.update.lineQ]), [[66, '60 g'], [96, '96 g']]);
  // the updated link counts the new card: nothing is said
  const after = { name: 'Steak Sandwich', parts: [lined(198, 'g', '180 g')] };
  assert.equal(short([after], cardSarnie, raised).size, 0);
});

test('a link made from the dish’s own recipe card keeps its card line; a guessed card or a workbook row never has one', () => {
  const dishes = [{ name: '250g Rump', qty: 40, recipeId: 'card-rump' }];
  const own = S.cardPlan(dishes, stepFourCards, [], stepFourCatalogue, {});
  const yes = { confirmed: new Set(own.ingredients.map(i => i.key)), trim: new Map([[S.itemKey(supplierId, steak.id), 10]]) };
  const cp = S.cardPlan(dishes, stepFourCards, [], stepFourCatalogue, yes);
  const rumpKey = S.cardLines(cardRump).find(l => l.name === 'Rump').key;
  assert.deepEqual(cp.map.rows.map(r => [r.name, r.qty, r.cardLine, r.cardQ]), [['250g Rump', 275, rumpKey, '250 g']]);
  const plan = S.planPortionMap(cp.map, report([]), [], stepFourCatalogue, cp.chosen, new Set());
  const made = plan.links.find(l => l.name === '250g Rump');
  assert.deepEqual(made.parts.map(p => [p.amount, p.unit, p.line, p.lineQ]), [[275, 'g', rumpKey, '250 g']]);
  S.validateLink(made);
  // the same rows from a workbook carry no card line, so the parts have none
  const plain = S.planPortionMap({ ...cp.map, rows: cp.map.rows.map(({ cardLine, cardQ, ...r }) => r) }, report([]), [], stepFourCatalogue, cp.chosen, new Set());
  assert.equal('line' in plain.links.find(l => l.name === '250g Rump').parts[0], false);
  // the same card chosen for a till name it is not named for (a guess or Choose another): the rows name no card line
  const other = S.cardPlan([{ name: 'Rump Special', qty: 12, recipeId: 'card-rump' }], stepFourCards, [], stepFourCatalogue, yes);
  assert.deepEqual(other.map.rows.map(r => [r.name, r.qty, 'cardLine' in r]), [['Rump Special', 275, false]]);
  // a serve size typed for the till name is the chef's amount: its row has no card line
  const small = [{ name: 'Chicken Wings - Small', qty: 50, recipeId: 'card-wings' }];
  const wings = S.cardPlan(small, stepFourCards, [], stepFourCatalogue,
    { confirmed: new Set(S.cardPlan(small, stepFourCards, [], stepFourCatalogue, {}).ingredients.map(i => i.key)), typed: new Map([[S.nameKey('Chicken Wings - Small') + '#0', 300]]) });
  assert.deepEqual(wings.map.rows.map(r => [r.qty, 'cardLine' in r]), [[300, false]]);
  // two card lines on one supplier item add up to one part: it is neither line, so it has none
  const plate = { id: 'card-rump-plate', kind: 'main', name: 'Rump Plate', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '50 g', name: 'Rump', note: 'extra' }] };
  const two = [{ name: 'Rump Plate', qty: 5, recipeId: plate.id }], book = [...stepFourCards, plate];
  const sum = S.cardPlan(two, book, [], stepFourCatalogue, { confirmed: new Set(S.cardPlan(two, book, [], stepFourCatalogue, {}).ingredients.map(i => i.key)), trim: yes.trim });
  assert.deepEqual(sum.map.rows.map(r => [r.qty, 'cardLine' in r]), [[220, false]]);
});

// The trim chip after a card went up (owner, 15 Dec 2026): an old amount against the raised card is no trim. A part
// saved with its card line gives its trim against that line exactly; any other part pairs only under 50 %, and not
// at all in a dish whose card changed under its link.
test('trim memory: a saved card line is exact, a guess stays under 50 %, and a changed card gives no guess', () => {
  const key = S.itemKey(supplierId, steak.id);
  const sarnie = { ...cardSarnie, ingredients: [{ q: '180 g', name: 'Rump', note: 'grain-fed' }, { q: '90 g', name: 'Bacon' }] };
  const book = [...cards, sarnie];
  // 165 g linked as 150 g plus 10 % before the rump went up to 180 g: it fits only the 90 g bacon, as 83 %
  const old = [link('Steak Sandwich', part(steak, 165, 'g', 1000))];
  assert.equal(S.trimMemory(old, book, cardCatalogue).size, 0, 'no 83 % from the bacon line');
  // 165 g on a 120 g line is 37.5 %: a guess under 50 % still counts, unless the card changed under the link
  const chips = { ...cardSarnie, ingredients: [{ q: '180 g', name: 'Rump', note: 'grain-fed' }, { q: '120 g', name: 'Chips' }] };
  assert.equal(S.trimMemory(old, [...cards, chips], cardCatalogue).get(key)[0].pct, 37.5);
  const short = new Map([[S.nameKey('Steak Sandwich'), {}]]);
  assert.equal(S.trimMemory(old, [...cards, chips], cardCatalogue, short).size, 0, 'a dish whose card changed gives no guessed trim');
  // the part saved with its card line: 165 g on 150 g is 10 %, whatever the card says now, changed or not
  const saved = [link('Steak Sandwich', lined(165, 'g', '150 g'))];
  assert.deepEqual(S.trimMemory(saved, book, cardCatalogue).get(key), [{ pct: 10, name: 'Steak Sandwich', n: 1 }]);
  assert.deepEqual(S.trimMemory(saved, book, cardCatalogue, short).get(key), [{ pct: 10, name: 'Steak Sandwich', n: 1 }]);
  // after Update, 198 g on 180 g is still 10 %; a saved line the part does not count gives nothing
  assert.equal(S.trimMemory([link('Steak Sandwich', lined(198, 'g', '180 g'))], book, cardCatalogue).get(key)[0].pct, 10);
  assert.equal(S.trimMemory([link('Steak Sandwich', lined(140, 'g', '150 g'))], book, cardCatalogue).size, 0);
  // the saved part takes no card line from another part: the 120 g chips line is left for the chips
  const both = [link('Steak Sandwich', lined(165, 'g', '150 g'), part(wingsItem, 132, 'g', 1000))];
  const out = S.trimMemory(both, [...cards, chips], stepFourCatalogue);
  assert.deepEqual([out.get(key)[0].pct, out.get(S.itemKey(supplierId, wingsItem.id))[0].pct], [10, 10]);
});

test('card fill memory: an old amount against a raised card names no supplier item for another line', () => {
  const bacon = { id: 'sample-bacon', name: 'SHORTCUT BACON', pack: '', orderUnit: 'kg', parUnit: 'kg', factor: 1 };
  const cat = [{ id: supplierId, name: 'Sample', items: [steak, bacon] }];
  const sarnie = { ...cardSarnie, ingredients: [{ q: '180 g', name: 'Rump', note: 'grain-fed' }, { q: '90 g', name: 'Rasher' }] };
  const from = (links, short, card) => S.cardFill('Lunch Special', card || sarnie, links, [...cards, sarnie], cat, short).lines.map(l => [l.name, l.item ? l.item.iid : null, l.from]);
  // 165 g linked as 150 g plus 10 % fitted the 90 g line at up to double: the rasher took the rump's item
  assert.deepEqual(from([link('Steak Sandwich', part(steak, 165, 'g', 1000))]), [['Rump', steak.id, 'name'], ['Rasher', null, '']]);
  // saved with its card line, the part is the rump's, by its line, whatever its amount now
  const rumpKey = S.cardLines(sarnie)[0].key;
  assert.deepEqual(from([link('Steak Sandwich', part(steak, 165, 'g', 1000, { line: rumpKey, lineQ: '150 g' }))]), [['Rump', steak.id, 'links'], ['Rasher', null, '']]);
  // under 50 % a guess still pairs (165 g on a 120 g rasher line), unless the dish's card changed under its link
  const small = { ...sarnie, ingredients: [{ q: '180 g', name: 'Rump', note: 'grain-fed' }, { q: '120 g', name: 'Rasher' }] };
  const fill = short => S.cardFill('Lunch Special', small, [link('Steak Sandwich', part(steak, 165, 'g', 1000))], [...cards, small], cat, short).lines.map(l => [l.name, l.item ? l.item.iid : null]);
  assert.deepEqual(fill(), [['Rump', steak.id], ['Rasher', steak.id]]);
  assert.deepEqual(fill(new Map([[S.nameKey('Steak Sandwich'), {}]])), [['Rump', steak.id], ['Rasher', null]]);
  // Link from the recipe cards passes the same list on (answers.short)
  const plan = short => S.cardPlan([{ name: 'Lunch Special', qty: 9, recipeId: small.id }], [...cards, small], [link('Steak Sandwich', part(steak, 165, 'g', 1000))], cat, { short })
    .notCounted.map(i => i.name);
  assert.deepEqual([plan(), plan(new Map([[S.nameKey('Steak Sandwich'), {}]]))], [[], ['Rasher']]);
});

// Update old links (owner, 15 Dec 2026): a dish linked before the book kept the card line is filled again from its own
// card on the recipe cards page, so a raised card offers Update. Its own amount stays where it counts the card.
const cardMelt = { id: 'card-melt', kind: 'main', name: 'Steak Melt', ingredients: [{ q: '150 g', name: 'Rump', note: 'grain-fed' }] };
const cardRoll = { id: 'card-roll', kind: 'main', name: 'Rump Roll', ingredients: [{ q: '100 g', name: 'Rump', note: 'grain-fed' }] };
const againBook = [...stepFourCards, cardSarnie, cardMelt, cardRoll];
const againKeys = (...names) => new Set(names.map(S.nameKey));
function againPlan(dishes, links, answers, book) {
  const first = S.cardPlan(dishes, book || againBook, links, stepFourCatalogue, answers);
  const all = { ...answers, confirmed: new Set(first.ingredients.map(i => i.key)) };
  const cp = S.cardPlan(dishes, book || againBook, links, stepFourCatalogue, all);
  return { cp, plan: S.planPortionMap(cp.map, report([]), links, stepFourCatalogue, cp.chosen, answers.again, answers.again) };
}

test('old links: a linked dish with its own card by name and no saved card line can be filled again', () => {
  const week = report([row('Steak Sandwich', 40), row('Steak Melt', 12), row('250g Rump', 20), row('Rump Special', 9),
    row('Steak Sandwich - Kids', 4), row('Rump Roll', 3), row('Burger', 2)]);
  const links = [
    link('Steak Sandwich', part(steak, 165, 'g', 1000)),
    link('Steak Melt', part(steak, 150, 'g', 1000, { line: rumpLine, lineQ: '150 g' })),
    link('250g Rump', part(steak, 275, 'g', 1000)),
    link('Rump Special', part(steak, 275, 'g', 1000)),
    link('Steak Sandwich - Kids', part(steak, 100, 'g', 1000)),
    link('Rump Roll'),
    link('Burger', part(steak, 150, 'g', 1000))];
  const w = S.cardWeek(week, links, againBook);
  // the melt has its line, the rump a till size, the special only a guessed card, the kids a serve, the roll is left out,
  // and Burger has no card by its name
  assert.deepEqual(w.again.map(d => [d.name, d.qty, d.recipe.id]), [['Steak Sandwich', 40, 'card-sarnie']]);
  assert.equal(w.linked, 7);
});

test('filled again: each dish keeps its own amount where it counts the card, gains its line, and is never rewritten by another dish’s trim', () => {
  const links = [link('Steak Sandwich', part(steak, 165, 'g', 1000)), link('Steak Melt', part(steak, 150, 'g', 1000))];
  const dishes = [{ name: 'Steak Sandwich', qty: 40, recipeId: 'card-sarnie' }, { name: 'Steak Melt', qty: 12, recipeId: 'card-melt' },
    { name: 'Rump Roll', qty: 3, recipeId: 'card-roll' }];
  const again = againKeys('Steak Sandwich', 'Steak Melt'), item = S.itemKey(supplierId, steak.id);
  const asked = againPlan(dishes, links, { again });
  // the roll is new: its trim is asked; the two old dishes keep 165 g and 150 g, whatever the roll's trim
  assert.deepEqual(asked.cp.items.map(it => [it.key, it.trimNeeded]), [[item, true]]);
  const { cp, plan } = againPlan(dishes, links, { again, trim: new Map([[item, 20]]) });
  assert.deepEqual(cp.map.rows.map(r => [r.name, r.qty, r.cardLine, r.cardQ]),
    [['Steak Sandwich', 165, rumpLine, '150 g'], ['Steak Melt', 150, S.cardLines(cardMelt)[0].key, '150 g'], ['Rump Roll', 120, S.cardLines(cardRoll)[0].key, '100 g']]);
  // the same amounts with their lines now: replaced, not kept as the same
  assert.deepEqual(plan.same, []);
  assert.deepEqual(plan.differ.map(d => [d.name, d.replace]), [['Steak Sandwich', true], ['Steak Melt', true]]);
  const sarnie = plan.links.find(l => l.name === 'Steak Sandwich');
  assert.deepEqual(sarnie.parts.map(p => [p.amount, p.unit, p.line, p.lineQ]), [[165, 'g', rumpLine, '150 g']]);
  assert.equal(S.sameLink(links[0], sarnie), true, 'the amounts and items did not change');
  // a dish not filled again keeps its link, whatever the card plan says
  const kept = S.planPortionMap(cp.map, report([]), links, stepFourCatalogue, cp.chosen, new Set(), new Set());
  assert.deepEqual(kept.links.find(l => l.name === 'Steak Sandwich'), links[0]);
});

test('filled again under a raised card: the same trim on the new amount; an amount that says nothing is asked', () => {
  const raised = moved(cardSarnie, ['180 g']), book = [...againBook.filter(c => c.id !== 'card-sarnie'), raised];
  const links = [link('Steak Sandwich', part(steak, 165, 'g', 1000))], again = againKeys('Steak Sandwich');
  const dishes = [{ name: 'Steak Sandwich', qty: 40, recipeId: 'card-sarnie' }], item = S.itemKey(supplierId, steak.id);
  const changed = S.cardShort(links, book, edits([cardSarnie, raised]));
  const up = againPlan(dishes, links, { again, short: changed }, book);
  assert.deepEqual(up.cp.map.rows.map(r => [r.qty, r.cardQ]), [[198, '180 g']]);
  assert.deepEqual(up.plan.links[0].parts.map(p => [p.amount, p.lineQ]), [[198, '180 g']]);
  // without the change record the old 165 g says nothing about 180 g: the trim is asked
  assert.equal(againPlan(dishes, links, { again }, book).cp.items[0].trimNeeded, true);
  assert.deepEqual(againPlan(dishes, links, { again, trim: new Map([[item, 5]]) }, book).cp.map.rows.map(r => r.qty), [189]);
  // an old amount short of the card before is the chef's own: asked
  const short140 = [link('Steak Sandwich', part(steak, 140, 'g', 1000))];
  assert.equal(againPlan(dishes, short140, { again, short: S.cardShort(short140, book, edits([cardSarnie, raised])) }, book).cp.items[0].trimNeeded, true);
  // a kg part counts the same: 0.165 kg keeps 165 g
  const kg = [link('Steak Sandwich', part(steak, 0.165, 'kg', 1))];
  assert.deepEqual(againPlan(dishes, kg, { again }).cp.map.rows.map(r => r.qty), [165]);
});

test('filled again: a supplier item the card does not make stays in the link; one gone from the catalogue keeps the link as it is', () => {
  const links = [link('Steak Sandwich', part(steak, 165, 'g', 1000), part(wingsItem, 100, 'g', 1000))];
  const again = againKeys('Steak Sandwich'), dishes = [{ name: 'Steak Sandwich', qty: 40, recipeId: 'card-sarnie' }];
  const { cp, plan } = againPlan(dishes, links, { again });
  const made = plan.links.find(l => l.name === 'Steak Sandwich');
  assert.deepEqual(made.parts.map(p => [p.iid, p.amount, p.line || '']).sort(), [[wingsItem.id, 100, ''], [steak.id, 165, rumpLine]].sort());
  S.validateLink(made);
  // a workbook import or a dish not filled again never adds the old parts
  const plain = S.planPortionMap(cp.map, report([]), links, stepFourCatalogue, cp.chosen, again, new Set());
  assert.deepEqual(plain.links.find(l => l.name === 'Steak Sandwich').parts.map(p => p.iid), [steak.id]);
  // an old part whose item left the catalogue: the dish stays as it is, with the reason
  const gone = [link('Steak Sandwich', part(steak, 165, 'g', 1000), part({ id: 'sample-gone', orderUnit: 'kg', pack: '' }, 1, 'kg', 1))];
  const g = againPlan(dishes, gone, { again });
  assert.deepEqual(g.plan.review, [{ name: 'Steak Sandwich', reason: 'One of its supplier items is not in the catalogue any more. Check it with Change.' }]);
  assert.deepEqual(g.plan.links.find(l => l.name === 'Steak Sandwich'), gone[0]);
});

test('filled again: a saved item for a card line that the card fill gives another item stays as it is; two lines on one item are asked', () => {
  // the Steak Melt was linked with its card line to the wings item: memory names it for the rump line on every card
  const melt = link('Steak Melt', part(wingsItem, 150, 'g', 1000, { line: rumpLine, lineQ: '150 g' }));
  const links = [link('Steak Sandwich', part(steak, 165, 'g', 1000)), melt];
  const again = againKeys('Steak Sandwich'), dishes = [{ name: 'Steak Sandwich', qty: 40, recipeId: 'card-sarnie' }];
  const reason = 'Its card’s Rump line is CHICKEN WINGS here, and its link has RUMP STEAK GRAIN FED. Check it with Change.';
  const { cp, plan } = againPlan(dishes, links, { again, trim: new Map([[S.itemKey(supplierId, wingsItem.id), 10]]) });
  assert.deepEqual(cp.review, [{ name: 'Steak Sandwich', reason }]);
  assert.deepEqual(cp.map.rows, []);
  assert.deepEqual(plan.links.find(l => l.name === 'Steak Sandwich'), links[0]);
  // the same under a raised card: 165 g counted the rump line before it went up
  const raised = moved(cardSarnie, ['180 g']), book = [...againBook.filter(c => c.id !== 'card-sarnie'), raised];
  const changed = S.cardShort(links, book, edits([cardSarnie, raised]));
  assert.deepEqual(againPlan(dishes, links, { again, short: changed }, book).cp.review, [{ name: 'Steak Sandwich', reason }]);
  // two card lines on one supplier item: the one saved part is neither, so both amounts are asked
  const plate = { id: 'card-plate-two', kind: 'main', name: 'Rump Plate', ingredients: [{ q: '150 g', name: 'Rump' }, { q: '140 g', name: 'Rump', note: 'extra' }] };
  const two = [{ name: 'Rump Plate', qty: 5, recipeId: plate.id }], plateLinks = [link('Rump Plate', part(steak, 165, 'g', 1000))];
  const asked = againPlan(two, plateLinks, { again: againKeys('Rump Plate') }, [...againBook, plate]);
  assert.equal(asked.cp.items[0].trimNeeded, true);
  assert.deepEqual(asked.cp.map.rows, []);
  const ten = againPlan(two, plateLinks, { again: againKeys('Rump Plate'), trim: new Map([[S.itemKey(supplierId, steak.id), 10]]) }, [...againBook, plate]);
  assert.deepEqual(ten.cp.map.rows.map(r => [r.qty, 'cardLine' in r]), [[319, false]]);
});

// Steak sizes from the cards (head chef, 15 Dec 2026). Cards, items and dishes are made up.
const cut250 = { id: 'sample-cut-250', name: 'RUMP STEAK 250G PORTION', pack: '20 x 250g', orderUnit: 'carton', parUnit: 'pieces', factor: 20 };
const cut500 = { id: 'sample-cut-500', name: 'RUMP STEAK 500G PORTION', pack: '10 x 500g', orderUnit: 'carton', parUnit: 'pieces', factor: 10 };
const cutPlain = { id: 'sample-cut-plain', name: 'EYE FILLET PORTIONS', pack: '', orderUnit: 'each', parUnit: 'pieces', factor: 1 };
const cardEye = { id: 'card-eye', kind: 'main', name: '180 g Eye Fillet', ingredients: [{ q: '180 g', name: 'Eye fillet' }] };
const steakBook = [...stepFourCards, cardEye];
const steakDishes = [{ name: '250g Rump', qty: 40, recipeId: 'card-rump' }, { name: '500 g Rump', qty: 14, recipeId: 'card-rump-500' }];
function steakCatalogue(...items) { return [{ id: supplierId, name: 'Sample', items }]; }

test('steak sizes: each size of a card is its own question and memory, so the 500 g never takes the 250 g item', () => {
  const lines = [S.cardLines(cardRump)[0], S.cardLines(cardBigRump)[0]];
  assert.equal(lines[0].key, lines[1].key, 'the saved card line is still the name and note');
  assert.deepEqual(lines.map(l => l.ask), ['rump | grain-fed @ 250 g', 'rump | grain-fed @ 500 g']);
  // a card with no size in its name keeps one question for its line
  assert.equal(S.cardLines(cardSarnie)[0].ask, S.cardLines(cardSarnie)[0].key);
  // two rump items tie on the name: each size is chosen on its own, and the 250 g answer never fills the 500 g card
  const tieA = { ...steak, id: 'sample-rump-a', name: 'GRAIN FED RUMP A' }, tieB = { ...steak, id: 'sample-rump-b', name: 'GRAIN FED RUMP B' };
  const plain = steakCatalogue(tieA, tieB), trim = new Map([[S.itemKey(supplierId, tieA.id), 0]]);
  const first = S.cardPlan(steakDishes, steakBook, [], plain, {});
  assert.deepEqual(first.notCounted.filter(q => q.name === 'Rump').map(q => [q.size, q.dishes]), [['250 g', ['250g Rump']], ['500 g', ['500 g Rump']]]);
  const items = new Map([[first.notCounted.find(q => q.size === '250 g').key, { sid: supplierId, iid: tieA.id }]]);
  const one = S.cardPlan(steakDishes, steakBook, [], plain, { items, trim });
  assert.deepEqual(one.map.rows.map(r => [r.name, r.item, r.qty]), [['250g Rump', tieA.name, 250]]);
  assert.deepEqual(one.notCounted.filter(q => q.name === 'Rump').map(q => q.dishes), [['500 g Rump']]);
  // a saved link for the 250 g is that size's memory only: the 500 g card's line is not filled from it
  const saved = [link('250g Rump', part(tieA, 250, 'g', 1000))];
  const special = { ...cardRump, id: 'card-rump-special', name: '250 g Rump Special', avc: '' };
  assert.deepEqual(S.cardFill('250 g Rump Special', special, saved, [...steakBook, special], plain).lines[0].item, { sid: supplierId, iid: tieA.id });
  assert.equal(S.cardFill('500 g Rump', cardBigRump, saved, steakBook, plain).lines[0].item, null);
  // the bulk rump is still offered by name to every size, asked once for the line and its item
  assert.equal(S.cardFill('500 g Rump', cardBigRump, saved, cards, cardCatalogue).lines[0].from, 'name');
});

test('steak sizes: a pre-cut item of the card’s weight is one piece a sale, counted from the catalogue, with no trim', () => {
  const catalogue = steakCatalogue(steak, cut250, cut500, handCut);
  // the pre-cut item of the line's weight wins the name match; another weight never matches
  const fill = d => S.cardFill(d.name, steakBook.find(c => c.id === d.recipeId), [], steakBook, catalogue).lines[0];
  assert.deepEqual(steakDishes.map(d => [fill(d).item.iid, fill(d).from]), [[cut250.id, 'name'], [cut500.id, 'name']]);
  const first = S.cardPlan(steakDishes, steakBook, [], catalogue, {});
  assert.deepEqual(first.ingredients.map(i => [i.name, i.size, i.item, i.dishes]), [['Rump', '250 g', cut250.name, ['250g Rump']], ['Rump', '500 g', cut500.name, ['500 g Rump']]]);
  const confirmed = new Set(first.ingredients.map(i => i.key));
  const done = S.cardPlan(steakDishes, steakBook, [], catalogue, { confirmed });
  assert.deepEqual(done.items.map(it => [it.name, it.trimNeeded, it.entries.map(e => [e.unit, e.amount, e.cut])]),
    [[cut250.name, false, [['pieces', 1, true]]], [cut500.name, false, [['pieces', 1, true]]]]);
  assert.deepEqual(done.map.rows.map(r => [r.name, r.item, r.qty, r.cardLine]), [['250g Rump', cut250.name, 1, undefined], ['500 g Rump', cut500.name, 1, undefined]]);
  const plan = S.planPortionMap(done.map, report([]), [], catalogue, done.chosen, new Set());
  assert.deepEqual(plan.review, []);
  assert.deepEqual(plan.links.map(l => [l.name, l.parts.map(p => [p.iid, p.amount, p.unit, p.perOrder, p.orderUnit, p.line])]),
    [['250g Rump', [[cut250.id, 1, 'pieces', 20, 'cartons', undefined]]], ['500 g Rump', [[cut500.id, 1, 'pieces', 10, 'cartons', undefined]]]]);
  // the chef's own pre-cut item of another weight, or one with no weight in its name, asks pieces a sale
  const items = new Map([[first.ingredients[1].key, { sid: supplierId, iid: cut250.id }]]);
  const other = S.cardPlan(steakDishes, steakBook, [], catalogue, { confirmed, items });
  const big = other.dishes.find(d => d.name === '500 g Rump');
  assert.deepEqual(big.entries.map(e => [e.unit, e.need, e.amount, e.cut]), [['pieces', 'typed', null, true]]);
  const typed = new Map([[S.nameKey('500 g Rump') + '#0', 2]]);
  assert.deepEqual(S.cardPlan(steakDishes, steakBook, [], catalogue, { confirmed, items, typed }).map.rows.map(r => [r.name, r.item, r.qty]),
    [['250g Rump', cut250.name, 3], ['500 g Rump', cut250.name, 2]].map((r, i) => i ? r : ['250g Rump', cut250.name, 1]));
  const eye = S.cardPlan([{ name: '180g Eye Fillet', qty: 20, recipeId: 'card-eye' }], steakBook, [], steakCatalogue(cutPlain), {});
  const eyeYes = S.cardPlan([{ name: '180g Eye Fillet', qty: 20, recipeId: 'card-eye' }], steakBook, [], steakCatalogue(cutPlain), { confirmed: new Set(eye.ingredients.map(i => i.key)) });
  assert.deepEqual(eyeYes.dishes[0].entries.map(e => [e.unit, e.need, e.amount]), [['pieces', 'typed', null]]);
  // a bulk rump is weighed as before: 250 g with trim
  const bulk = S.cardPlan(steakDishes.slice(0, 1), steakBook, [], steakCatalogue(steak), {});
  const bulkDone = S.cardPlan(steakDishes.slice(0, 1), steakBook, [], steakCatalogue(steak), { confirmed: new Set(bulk.ingredients.map(i => i.key)), trim: new Map([[S.itemKey(supplierId, steak.id), 10]]) });
  assert.deepEqual(bulkDone.map.rows.map(r => [r.item, r.qty]), [[steak.name, 275]]);
});

test('steak sizes: a hand link of one piece of the 250 g item is the 250 g card’s memory, never the 500 g’s', () => {
  const catalogue = steakCatalogue(steak, cut250, cut500);
  const saved = [link('250 g Rump Special', part(cut250, 1, 'pieces', 20))];
  const book = [...steakBook, { ...cardRump, id: 'card-rump-special', name: '250 g Rump Special', avc: '' }];
  const memory = S.cardMemory(saved, book, catalogue);
  assert.deepEqual([...memory.entries()], [['rump | grain-fed @ 250 g', { sid: supplierId, iid: cut250.id }]]);
  const fill = S.cardFill('250g Rump', cardRump, saved, book, catalogue).lines[0];
  assert.deepEqual([fill.item.iid, fill.from], [cut250.id, 'links']);
  assert.deepEqual(S.cardFill('500 g Rump', cardBigRump, saved, book, catalogue).lines[0].item.iid, cut500.id);
});

test('steak sizes: an old link holding a pre-cut steak by weight is a stated change when filled again, never a silent one', () => {
  const catalogue = steakCatalogue(cut250);
  const board = { id: 'card-board', kind: 'main', name: 'Grill Board', ingredients: [{ q: '250 g', name: 'Rump steak' }] };
  const old = link('Grill Board', part(cut250, 250, 'g', 5000));
  const dishes = [{ name: 'Grill Board', qty: 12, recipeId: 'card-board' }], again = againKeys('Grill Board');
  assert.deepEqual(S.cardWeek(report([row('Grill Board', 12)]), [old], [board]).again.map(d => d.name), ['Grill Board']);
  const first = S.cardPlan(dishes, [board], [old], catalogue, { again });
  const cp = S.cardPlan(dishes, [board], [old], catalogue, { again, confirmed: new Set(first.ingredients.map(i => i.key)) });
  assert.deepEqual(cp.dishes[0].entries.map(e => [e.unit, e.amount, e.cut, e.kept]), [['pieces', 1, true, undefined]], 'a weight is never kept as pieces');
  // Keep as it is (not replaced): the link stays 250 g; the change is listed as different, with now and before
  const kept = S.planPortionMap(cp.map, report([]), [old], catalogue, cp.chosen, new Set(), again);
  assert.deepEqual(kept.differ.map(d => [d.name, d.replace, d.line.parts.map(x => [x.amount, x.unit]), d.current.parts.map(x => [x.amount, x.unit])]),
    [['Grill Board', false, [[1, 'pieces']], [[250, 'g']]]]);
  assert.equal(kept.links.find(l => l.name === 'Grill Board').parts[0].amount, 250);
  const replaced = S.planPortionMap(cp.map, report([]), [old], catalogue, cp.chosen, again, again);
  assert.deepEqual(replaced.links.find(l => l.name === 'Grill Board').parts.map(x => [x.amount, x.unit, x.perOrder]), [[1, 'pieces', 20]]);
});
