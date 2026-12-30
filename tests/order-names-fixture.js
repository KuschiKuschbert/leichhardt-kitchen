// Made-up order words and supplier lists for Names staff see (tests/order-names.test.js and its proof). Nothing real.
const O = require('../docs/order-quick-names-options/fixture.cjs'), S = require('./supplier-fixtures');
const it = (id, name, pack, aliases) => ({ id, name, pack, group: 'Test', category: 'TEST', par: '', parUnit: '', orderUnit: '', factor: 0, aliases,
  archived: false, manual: false, source: { file: 'synthetic.pdf', page: 1, row: 1, name, par: '' } });
const sup = (name, items) => ({ name, cutoffId: '', v: 1, items, at: O.clock - 86400000, by: 'bo' });
function extra(patch) {
  const x = O.extra(), cfg = S.fixture();
  x[S.key(['config', 'main'])] = cfg[S.key(['config', 'main'])];
  x[O.key(['ordlearned', 'cos'])] = { text: 'cos', uses: 12, dow: { 2: 4 }, qtys: {} };
  x[O.key(['suppliers', 'greens'])] = sup('Test Greens', [it('g1', 'LETTUCE COS TWIN PK', '2 pack', ['Cos lettuce']), it('g2', 'LEMON 88 COUNT', 'box', []), it('g3', 'CHIP STRAIGHT CUT 10MM', '6 x 2 kg', ['chips'])]);
  x[O.key(['suppliers', 'dry'])] = sup('Test Dry Goods', [it('d1', 'GLOVE NITRILE BLUE LGE 100', '100 pack', ['blue gloves L']), it('d2', 'TOWEL ROLL KITCHEN 2PLY', '12 rolls', ['paper towel']), it('d3', 'CHIP CRINKLE 13MM', '6 x 2 kg', ['chips'])]);
  return Object.assign(x, patch || {});
}
module.exports = { extra, clock: O.clock, key: O.key, today: O.today };
