// The made-up day for the sick day study (7 Dec 2026): the one-break fixture, with sections set, one break each,
// Larder on Dishy for Dinner and Dinner's busy time needing 6, so losing Mo makes Dinner too few.
const F = require('../team-one-break-options/fixture.cjs');
const H = F.H;
const secs = { gus: '', sam: '', ari: 'grill', bea: 'pans', cal: 'fryer', dev: 'grill', eli: 'grill', fen: 'pans', mo: 'larder' };
const fixture = () => {
  const x = F.fixture(), cfg = x[F.CFG], t = x[F.TEAM];
  cfg.kitShifts = cfg.kitShifts.map(s => s.id === 'dinner' ? Object.assign({}, s, { busy: { from: H(18), to: H(20), n: 6 } }) : s);
  t.on = t.on.map(o => Object.assign({}, o, { sec: secs[o.id] }));
  t.br = [{ id: 'mo', sh: 'allday', at: H(15), len: 30 }, { id: 'ari', sh: 'lunch', at: H(12), len: 30 }, { id: 'eli', sh: 'dinner', at: H(19, 30), len: 30 }];
  t.dishy = [{ sh: 'lunch', sec: 'grill' }, { sh: 'dinner', sec: 'larder' }];
  return x;
};
module.exports = Object.assign({}, F, { fixture });
