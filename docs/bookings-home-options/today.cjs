// Today's Home as the council's baseline for the booking totals. Made-up kitchen only. Run from tests/:
//   CHROME=... node ../docs/bookings-home-options/today.cjs
const L = require('../../tests/lib'), M = require('../../js/functions.js'), path = require('path');
const key = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), tom = M.addDays(today, 1);
const ids = ['sam', 'ann', 'bo', 'cleo', 'dev', 'eli'], at = (d, hm) => M.kat(d, M.hmMin(hm));
const people = ids.map(id => ({ id, name: id[0].toUpperCase() + id.slice(1), role: id === 'sam' ? 'sous' : 'staff', add: true, tick: true, del: id === 'sam', active: true }));
const secs = [['grill', 'Grill'], ['sauce', 'Sauce'], ['larder', 'Larder']].map(([id, name]) => ({ id, name, off: false }));
const shifts = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }];
const next = (new Date(L.NOW).getDay() + 1) % 7;
const fn = (name, date, start, rounds) => M.derive({ v: 1, status: 'confirmed', name, date, start: at(date, start), st: false, loc: '', guests: 40, gu: false, mode: 'stag', notes: '', kc: '', kcBy: '', kcAt: 0,
  rounds: rounds.map(x => ({ at: at(date, x), note: '' })), lines: [{ rid: 'pizza-platter', name: 'Pizza Platter', unit: 'platter', spec: '', fp: '', qty: rounds.length * 2, u: M.toU(rounds.map(() => 2)) }], was: {}, chg: [], cBy: 'sam', cAt: L.NOW - 86400000, confBy: 'sam', confAt: L.NOW - 86400000, by: 'sam', upd: L.NOW - 3600000 });
const extra = () => ({
  [key('config', 'main')]: { people, sousIds: ['sam'], pingIds: ['sam'], staffIds: ids, showBadges: true, kitSecs: secs, kitShifts: shifts, cutoffs: [{ id: 'bne', name: 'B&E Chicken', dd: [next], at: 15 * 60, pre: 1 }] },
  [key('team', today)]: { day: today, on: [['ann', 'lunch', 'larder'], ['ann', 'dinner', 'larder'], ['sam', 'lunch', ''], ['bo', 'lunch', 'grill'], ['bo', 'dinner', 'grill'], ['cleo', 'lunch', 'sauce'], ['dev', 'dinner', 'sauce'], ['eli', 'dinner', 'larder']].map(([id, sh, sec]) => ({ id, sh, sec })), br: [{ id: 'ann', sh: 'lunch', at: 870, len: 30 }], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' },
  [key('functions', 'bday')]: fn('Birthday 60th', today, '18:00', ['18:10', '19:00']),
  [key('functions', 'wed')]: fn('Wedding reception', tom, '18:00', ['18:30'])
});
module.exports = { L, extra, today };
if (require.main === module) (async () => {
  const b = await L.start(), out = path.join(__dirname, 'previews');
  for (const [w, h] of [[390, 844], [768, 1024], [1920, 1080]]) for (const who of w === 390 ? ['ann', 'sam'] : ['ann']) {
    const p = await L.open(b, '#/', { who, width: w, height: h, touch: true, extra: extra(), wait: 1800 });
    await L.settle(p, 1500);
    await p.screenshot({ path: path.join(out, 'today-' + who + '-' + w + '.png') });
    if (w === 390) await p.screenshot({ path: path.join(out, 'today-' + who + '-' + w + '-full.png'), fullPage: true });
    console.log(w, who, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.hm > *, .wall-h, .hm-up > *')].map(e => { const r = e.getBoundingClientRect(); return [e.id || e.className, Math.round(r.top), Math.round(r.height), Math.round(r.width)]; }))));
    await p.close();
  }
  await b.close(); process.exit(0);
})();
