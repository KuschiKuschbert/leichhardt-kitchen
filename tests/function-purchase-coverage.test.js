// Quantities ordered for a booking are shared with the combined list. A tick records what
// was needed at that time. A later booking edit changes the balance without moving stock
// from one booking to another. These checks use the same recipe calculation as the book.
const assert = require('node:assert/strict');
const M = require('../js/functions.js');
const amounts = require('../js/amounts.js');

function needs(entries) {
  const recipes = Object.fromEntries(entries.map(e => [e.rid, { ingredients: e.ingredients }]));
  const booked = entries.map(e => ({ fid: e.fid, rid: e.rid, n: e.count, name: 'Club lunch', pname: e.rid }));
  const keyOf = (name, parsed, range) => name.toLowerCase() + '|' + (parsed ? parsed.u : range ? range.u : '?');
  return M.platterNeeds(booked, rid => recipes[rid], amounts, keyOf, []).items;
}
function platter(fid, rid, count, name, q) {
  return { fid, rid, count, ingredients: [{ name, q }] };
}
function pies(count, secondCount) {
  const list = [platter('wed', 'aussie', count, 'Party pies', '10 ea')];
  if (secondCount) list.push(platter('fri', 'aussie', secondCount, 'Party pies', '10 ea'));
  return needs(list)[0];
}
const bounds = amount => amount && [amount.lo, amount.n];
let order = M.purchaseCoverage(pies(2, 3), {});
assert.deepEqual(bounds(order.required), [50, 50]);
assert.deepEqual(order.remaining, order.required);
const tick = order.per.wed.required;
assert.equal(tick.name, 'Party pies');
order = M.purchaseCoverage(pies(2, 3), { wed: tick });
assert.deepEqual(bounds(order.remaining), [30, 30]);
assert.equal(order.per.wed.covered, true);
assert.equal(order.per.fri.covered, false);
assert.equal(order.covered, false);
order = M.purchaseCoverage(pies(3), { wed: tick });
assert.deepEqual(bounds(order.saved), [20, 20]);
assert.deepEqual(bounds(order.remaining), [10, 10]);
assert.equal(order.surplus, null);
order = M.purchaseCoverage(pies(1, 1), { wed: tick });
assert.deepEqual(bounds(order.surplus), [10, 10]);
assert.deepEqual(bounds(order.remaining), [10, 10]);
assert.equal(order.per.wed.covered, true);
assert.equal(order.per.fri.covered, false);
const removed = M.purchaseCoverage({ per: {} }, { wed: tick });
assert.equal(removed.required, null);
assert.equal(removed.remaining, null);
assert.deepEqual(removed.per.wed.surplus, tick);

const scallops = q => needs([platter('wed', 'seafood', 1, 'Scallops', q)])[0];
const rangeTick = M.purchaseCoverage(scallops('6-8 ea'), {}).per.wed.required;
assert.deepEqual(bounds(rangeTick), [6, 8]);
assert.ok(rangeTick.ranged && !rangeTick.read);
assert.equal(M.purchaseCoverage(scallops('6 to 8 ea'), { wed: rangeTick }).remaining, null);
assert.deepEqual(bounds(M.purchaseCoverage(scallops('12-16 ea'), { wed: rangeTick }).remaining), [4, 10]);
assert.deepEqual(bounds(M.purchaseCoverage(scallops('3-4 ea'), { wed: rangeTick }).surplus), [2, 5]);
assert.deepEqual(bounds(M.purchaseCoverage(scallops('7 ea'), { wed: rangeTick }).remaining), [0, 1]);
assert.equal(M.purchaseKey(scallops('6 ea')), M.purchaseKey(scallops('6-8 ea')));
assert.deepEqual(bounds(M.purchaseCoverage(scallops('6 pieces \u2013 8 ea'), {}).required), [6, 8]);
assert.ok(M.purchaseCoverage(scallops('6 kg to 8 pieces'), {}).required.sig);
assert.notEqual(M.purchaseKey(scallops('6-8 ea')), M.purchaseKey(scallops('6-8 kg')));
assert.notEqual(M.purchaseKey(scallops('6')), M.purchaseKey(scallops('a handful')));
assert.doesNotMatch(M.purchaseKey({k:'pies.with/slashes[*]~%|pieces'}), /[.\/~*\[\]]/);
const mix = [platter('wed', 'first', 2, 'Scallops', '2-4 ea'), platter('wed', 'last', 1, 'Scallops', '1 ea')];
for (const list of [mix, mix.slice().reverse()]) {
  const need = needs(list)[0];
  assert.deepEqual([need.ranged, need.lo, need.n], [true, 5, 9]);
  assert.deepEqual(bounds(M.purchaseCoverage(need, {}).required), [5, 9]);
}

const unknown = [platter('wed', 'prawn', 2, 'Crackers', 'handful'), platter('wed', 'cheese', 3, 'Crackers', '[quantity]')];
const ack = M.purchaseCoverage(needs(unknown)[0], {}).per.wed.required;
assert.ok(!ack.read && !ack.ranged && ack.sig);
assert.equal(M.purchaseCoverage(needs(unknown.slice().reverse())[0], { wed: ack }).covered, true);
for (const change of [platter('wed', 'prawn', 3, 'Crackers', 'handful'), platter('wed', 'prawn', 2, 'Crackers', 'two handfuls'), platter('wed', 'other', 2, 'Crackers', 'handful')]) {
  const revised = M.purchaseCoverage(needs([unknown[1], change])[0], { wed: ack });
  assert.equal(revised.covered, false);
  assert.ok(revised.remaining.sig && revised.remaining.sig !== ack.sig);
}
const bad = [null, false, [], {}, { ...tick, n: '20' }, { ...tick, n: Infinity }, { ...tick, n: NaN }, { ...tick, lo: 0.0001, n: 0.0001 }, { ...tick, other: {} }, { ...tick, read: { value: true } }, { ...tick, name: '' }, { ...ack, sig: '' }];
for (const value of bad) {
  const balance = M.purchaseCoverage(pies(2), { wed: value });
  assert.equal(balance.covered, false);
  assert.equal(balance.saved, null);
}
const named = needs([platter('constructor', 'first', 1, 'Pies', '12 ea')])[0];
assert.equal(M.purchaseCoverage(named, {}).per.constructor.required.n, 12);
for (const ingredients of [undefined, [], [null, {}, { name: '   ' }]]) {
  const booked = [{ fid: 'wed', rid: 'card', pname: 'Platter awaiting ingredients', n: 1 }];
  const result = M.platterNeeds(booked, () => ({ ingredients }), amounts, name => name, []);
  assert.deepEqual(result.missing, ['Platter awaiting ingredients']);
  assert.deepEqual(result.items, []);
}
console.log('Function purchase coverage passed');
