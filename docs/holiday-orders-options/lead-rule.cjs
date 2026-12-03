// Lead's rule for the mix: For = order day + the supplier's shortest usual lead. Usual orders whose delivery falls
// between the first and last holiday delivery are off. Prints holiday orders, off, kept, and duplicate deliveries.
const C = require('../../js/cutoffs.js');
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
function usual(s, from, to) { const out = []; for (let d = from; d <= to; d = C.shift(d, 1)) C.lines(s).forEach(l => { if (C.cutDow(l) === dow(d)) out.push([d, C.shift(d, l.pre)]); }); return out; }
function mix(s, taps, fix) {
  const lead = Math.min(...C.lines(s).map(l => l.pre));
  const hol = taps.map(t => [t, (fix && fix[t]) || C.shift(t, lead)]);
  const dels = hol.map(h => h[1]).sort(), a = dels[0], b = dels[dels.length - 1];
  const all = usual(s, '2026-12-14', '2027-01-10');
  const dup = dels.filter((d, i) => dels.indexOf(d) !== i);
  return { lead, hol: hol.map(h => C.dateText(h[0]) + ' for ' + C.dateText(h[1])).join('; '),
    off: all.filter(u => u[1] >= a && u[1] <= b).map(u => C.dateText(u[0]) + ' for ' + C.dateText(u[1])).join('; '),
    kept: all.filter(u => !(u[1] >= a && u[1] <= b) && u[0] >= '2026-12-19' && u[0] <= '2027-01-05').map(u => C.dateText(u[0]) + ' for ' + C.dateText(u[1])).join('; '),
    dup: dup.map(C.dateText).join(', ') || 'none' };
}
const sgs = C.clean([{ id: 'simon-george', name: 'Simon George', dd: [1, 4], at: 840, pre: 1, lead: 240 }])[0];
const coast = C.clean([{ id: 'coast', name: 'Coast Seafood', days: [{ d: 1, pre: 1, at: 840 }, { d: 3, pre: 5, at: 960 }] }])[0];
console.log('SGS email taps', mix(sgs, ['2026-12-21', '2026-12-23', '2026-12-28', '2026-12-30']));
console.log('Coast tap Thu 24, default', mix(coast, ['2026-12-24']));
console.log('Coast tap Thu 24, For changed to Wed 30', mix(coast, ['2026-12-24'], { '2026-12-24': '2026-12-30' }));
