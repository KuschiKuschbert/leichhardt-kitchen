// A made-up busy shift for the expiry check drawings. Uses the click tests' in-memory kitchen: no real names, lines or tubs.
const L = require('../../tests/lib');
const day = n => L.ymd(new Date(L.NOW + n * 86400000));
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const sections = ['Larder', 'Pans', 'Grill', 'Fryer'];
const jobs = {
  Larder: ['Slaw', 'Diced onion', 'Aioli', 'Pick coriander', 'Slice tomato', 'Garden salad', 'Wash cos lettuce', 'Portion feta'],
  Pans: ['Gravy', 'Pumpkin soup', 'Cooked rice', 'Risotto base', 'Blanch broccolini', 'Mushroom sauce'],
  Grill: ['Portion rump', 'Marinate chicken', 'Burger patties', 'Trim eye fillet'],
  Fryer: ['Crumb schnitzels', 'Cut chips', 'Calamari dust', 'Set up bench']
};
// name, section, chart food, storage, days ago made (null: ticked today, label not written)
const tubs = [
  ['Pumpkin soup', 'Pans', 'Soups', 'fridge', 3], ['Cooked rice', 'Pans', 'Cooked rice and pasta', 'fridge', 2],
  ['Potato salad', 'Larder', 'Prepared coleslaw, potato or pasta salad', 'fridge', 4], ['Garden salad', 'Larder', 'Prepared side or garden salads', 'fridge', 2],
  ['Raw chicken pieces', 'Grill', 'Fresh chicken or turkey pieces', 'fridge', 1], ['Mushroom soup', 'Pans', 'Soups', 'fridge', 0],
  ['Cos lettuce', 'Larder', 'Iceberg or cos lettuce', 'fridge', 1]
];
// The names have been taught: today's ticks brought these tubs, each still without a label
const labels = { Larder: ['Slaw', 'Diced onion', 'House mayo, packet', 'Cucumber batons', 'Diced tomatoes', 'Rocket', 'Pasta salad', 'Cut carrots', 'Side salad'],
  Pans: ['Gravy', 'Tomato soup', 'Cooked pasta', 'Cream sauce'], Grill: ['Burger patties', 'Raw beef steaks'], Fryer: ['Cooked prawns'] };
const chef = [{ id: 'head', name: 'Alex', role: 'head', active: true, add: true, tick: true, del: true, ping: true },
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }];
// kind: 'before' has no unlabelled tubs (the names are not taught yet), 'none' has no tubs at all
const noCheck = ['Aioli', 'Risotto base', 'Crumb schnitzels'];
function fixture(kind) {
  const x = {}, cfg = L.seed()[key('config', 'main')];
  Object.assign(cfg, { people: chef, headId: 'head', sousIds: ['head', 'sam'], staffIds: ['head', 'sam', 'ann', 'bo'],
    kitSecs: sections.map(name => ({ id: name.toLowerCase(), name })) });
  delete cfg.addIds; delete cfg.tickIds; delete cfg.delIds;
  x[key('config', 'main')] = cfg;
  x[key('pinset', 'head')] = { at: 1 };
  x[key('staffpins', 'head')] = { hash: L.sha('lk:head:4444') };
  x[key('drinks', 'head')] = { kind: 'flat', size: 'reg', at: L.NOW - 86400000, by: 'head' };
  ['i1', 'i2', 'i3', 'i4', 'i5', 'i6'].forEach(i => { x[key('days', day(0), 'items', i)] = undefined; });
  let n = 0;
  sections.forEach(station => jobs[station].forEach(text => {
    x[key('days', day(0), 'items', 'job' + n)] = { text, station, qty: n % 3 ? '1 tub' : '2 tubs', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 9000000 + n * 1000, done: false, deleted: false };
    if (noCheck.includes(text)) Object.assign(x[key('days', day(0), 'items', 'job' + n)], { done: true, doneBy: 'Bo', doneById: 'bo', doneAt: L.NOW - 3600000 });
    n++;
  }));
  function tub(name, section, category, storage, ago, i) {
    const src = day(-(ago || 0)), id = 'tub' + i, tickAt = L.NOW - (ago || 0) * 86400000 - 7200000 + i * 60000;
    x[key('expiryBatches', src + '~' + id + '~' + tickAt)] = { sourceDay: src, sourceId: id, tickAt, name, section, category,
      storage: storage || 'unknown', made: storage ? src : '', useBy: '', bestBefore: '', checkOn: '', recheckOn: '', recheckNext: '', qualityOn: '',
      planDay: '', planId: '', wasteDay: '', moreBefore: {}, outcome: '', open: true, v: 1, at: tickAt, by: 'bo', lastOp: 'tick' };
  }
  if (kind !== 'none') tubs.forEach((t, i) => tub(...t, i));
  if (!kind) { let i = 40; sections.forEach(s => labels[s].forEach(name => tub(name, s, '', '', 0, i++))); }
  return x;
}
module.exports = { L, fixture, day };
