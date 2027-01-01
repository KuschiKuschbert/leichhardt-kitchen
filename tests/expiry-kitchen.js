// A made-up kitchen with tubs in four sections, for the expiry check's checks and its proof
// (tests/prep-expiry-every.test.js, tests/proofs/expiry-every-section.proof.js). No real names, lines or tubs.
const L = require('./lib');
const DAY = 86400000;
const day = n => L.ymd(new Date(L.NOW + n * DAY));
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const CONFIG = key('config', 'main'), STOCK = key('expiryBatches') + '/';
const SECTIONS = ['Larder', 'Pans', 'Grill', 'Fryer'];
const JOBS = { Larder: ['Slaw', 'Diced onion', 'Pick coriander', 'Slice tomato', 'Wash cos lettuce', 'Portion feta'], Pans: ['Gravy', 'Blanch broccolini', 'Mushroom sauce'],
  Grill: ['Portion rump', 'Burger patties', 'Trim eye fillet'], Fryer: ['Crumb schnitzels', 'Cut chips', 'Set up bench'] };
// name, section, chart food, made this many days ago
const DATED = [['Pumpkin soup', 'Pans', 'Soups', 3], ['Cooked rice', 'Pans', 'Cooked rice and pasta', 2], ['Potato salad', 'Larder', 'Prepared coleslaw, potato or pasta salad', 4],
  ['Garden salad', 'Larder', 'Prepared side or garden salads', 2], ['Raw chicken pieces', 'Grill', 'Fresh chicken or turkey pieces', 1], ['Mushroom soup', 'Pans', 'Soups', 0]];

// One tub as the book stores it. ago: the day it was ticked. category '' is a tub still waiting for its label.
function tub(id, name, section, category, ago, more) {
  const sourceDay = day(-ago), tickAt = L.NOW - ago * DAY - 7200000;
  const data = Object.assign({ sourceDay, sourceId: id, tickAt, name, section, category, storage: category ? 'fridge' : 'unknown', made: category ? sourceDay : '',
    useBy: '', bestBefore: '', checkOn: '', recheckOn: '', recheckNext: '', qualityOn: '', planDay: '', planId: '', wasteDay: '', moreBefore: {}, outcome: '', open: true,
    v: 1, at: tickAt, by: 'bo', lastOp: 'tick' }, more || {});
  return { id: sourceDay + '~' + id + '~' + tickAt, key: STOCK + sourceDay + '~' + id + '~' + tickAt, data };
}
const dated = () => DATED.map((t, i) => tub('tub' + i, t[0], t[1], t[2], t[3]));
const busy = () => dated().concat([tub('new1', 'Tomato soup', 'Pans', '', 0), tub('new2', 'Rocket', 'Larder', '', 0)]);

// Alex is the head chef, Sam a sous chef, Lou a lead, Ann and Bo staff. tubs: what is in the fridges
function kitchen(tubs, sections) {
  const x = {}, config = L.seed()[CONFIG];
  const P = (id, name, role, del) => ({ id, name, role, add: true, tick: true, del, active: true });
  Object.assign(config, { people: [P('head', 'Alex', 'head', true), P('sam', 'Sam', 'sous', true), P('lou', 'Lou', 'lead', true), P('ann', 'Ann', 'staff', false), P('bo', 'Bo', 'staff', false)],
    headId: 'head', sousIds: ['head', 'sam'], staffIds: ['head', 'sam', 'lou', 'ann', 'bo'],
    kitSecs: sections || SECTIONS.map(name => ({ id: name.toLowerCase(), name })) });
  delete config.addIds; delete config.tickIds; delete config.delIds;
  x[CONFIG] = config;
  ['head', 'lou'].forEach((id, i) => {
    x[key('pinset', id)] = { at: 1 };
    x[key('staffpins', id)] = { hash: L.sha('lk:' + id + ':' + (i ? '5555' : '4444')) };
    x[key('drinks', id)] = { kind: 'flat', size: 'reg', at: L.NOW - DAY, by: id };
  });
  ['i1', 'i2', 'i3', 'i4', 'i5', 'i6'].forEach(i => { x[key('days', day(0), 'items', i)] = undefined; });
  let n = 0;
  SECTIONS.forEach(station => JOBS[station].forEach(text => {
    x[key('days', day(0), 'items', 'job' + n)] = { text, station, qty: '1 tub', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 9000000 + n * 1000, done: false, deleted: false };
    n++;
  }));
  tubs.forEach(t => { x[t.key] = t.data; });
  return x;
}
module.exports = { L, day, key, tub, dated, busy, kitchen, CONFIG, STOCK, SECTIONS, DAY };
