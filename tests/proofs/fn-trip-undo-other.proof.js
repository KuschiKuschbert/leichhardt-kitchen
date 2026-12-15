// Proof (16 Dec 2026): two cooks send trips of one round. Ann sends 4 Antipasto; Sam's trip sends the 3 Pizza left and
// ticks the round as Sam. Ann's Undo would also take Sam's tick back, which only Sam or a chef may do, so the book
// refused it and told Ann only the sender can take a trip back. Her shelf now says whose trip finished the round and
// that a chef can undo it; the head chef's Undo still works. Made-up people and records on the stand-in.
// cd tests && npm run prove -- fn-trip-undo-other
function fixture(L, M) {
  const key = p => ['kitchens', L.PIN].concat(p).join('/'), today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm));
  const people = [
    { id: 'sam', name: 'Sam', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'bo', name: 'Bo', role: 'head', add: true, tick: true, del: true, active: true },
    { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
  ];
  const cfg = { people, headId: 'bo', sousIds: ['bo'], pingIds: ['bo'], fnIds: ['fay'], staffIds: ['sam', 'ann', 'bo', 'fay'], showBadges: true };
  const WED = M.derive({ v: 1, status: 'confirmed', name: 'Wedding reception', date: today, start: at(today, '17:30'), loc: 'Marquee', guests: 40,
    mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: at(today, '18:30'), note: '' }],
    lines: [['antipasto-platter', 'Antipasto Platter', 4], ['pizza-platter', 'Pizza Platter', 3]].map(([rid, name, q]) => ({ rid, name, unit: 'platter', spec: '', fp: '', qty: q, u: M.toU([q]) })),
    was: {}, chg: [], cBy: 'fay', cAt: 1, confBy: 'fay', confAt: 1, by: 'fay', upd: L.NOW - 3600000 });
  const RA = WED.rounds[0].at, T1 = at(today, '18:34'), T2 = T1 + 20000, id = 'wed_' + RA;
  return { T1, x: { [key(['config', 'main'])]: cfg, [key(['functions', 'wed'])]: WED,
    [key(['fnsent', id + '_t1'])]: { fid: 'wed', at: RA, day: today, k: 1, n: { 'antipasto-platter': 4 }, sentAt: T1, sentBy: 'ann', by: 'ann' },
    [key(['fnsent', id + '_t2'])]: { fid: 'wed', at: RA, day: today, k: 2, n: { 'pizza-platter': 3 }, sentAt: T2, sentBy: 'sam', by: 'sam' },
    [key(['fnsent', id])]: { fid: 'wed', at: RA, day: today, sent: true, sentAt: T2, sentBy: 'sam', by: 'sam' } } };
}
const shelf = p => p.evaluate(() => { const s = document.getElementById('fn-shelf'); if (s) s.scrollIntoView({ block: 'center' }); });
const first = '.fn-svc-trips > li:nth-child(1)';
module.exports = {
  title: 'Functions: an earlier trip after another cook finished the round says a chef can undo it',
  asked: 'Keep going until everything open is fixed and retested; a second session reviews it as a senior engineer. (Its third check: an earlier sender could not undo their trip once another cook finished the round, and read a message that was not true for them.)',
  async run(P) {
    const { L, b } = P, M = require('../../js/functions.js'), f = fixture(L, M);
    let p = await L.open(b, '#/fn/now', { who: 'ann', extra: f.x, clock: f.T1 + 60000, width: 390, wait: 1800 });
    await L.waitFor(p, () => document.querySelectorAll('.fn-svc-trip').length === 2);
    await P.step('Ann, a minute after her trip 1, on the service view (390 px); Sam\'s trip 2 finished the round', p, () => shelf(p));
    await P.check('Ann\'s trip 1 has no Undo the book would refuse', async () => !(await p.$(first + ' [data-fn="trip-undo"]')));
    await P.check('It says whose trip finished the round and that a chef can undo it', () => p.evaluate(s => /Sam's trip finished the round: a chef can undo/.test(document.querySelector(s).textContent), first));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    p = await L.open(b, '#/fn/now', { who: 'bo', extra: f.x, clock: f.T1 + 60000, width: 390, wait: 1800 });
    await L.waitFor(p, () => !!document.querySelector('.fn-svc-trip [data-fn="trip-undo"]'));
    await P.step('Bo, the head chef, taps Undo on Ann\'s trip 1', p, async () => { await p.click(first + ' [data-fn="trip-undo"]'); await L.settle(p, 900); await shelf(p); });
    await P.check('Trip 1 is taken back with the round\'s tick, and the slip says Undone by name', () => p.evaluate(() => {
      const d = window.__fake.dump(), t = Object.keys(d).find(k => /_t1$/.test(k)), r = Object.keys(d).find(k => /fnsent\/wed_\d+$/.test(k));
      return d[t].void === true && d[r].sent === false && /Undone: trip 1 of Wedding reception/.test((document.querySelector('.p-toasts') || {}).textContent || ''); }));
    await p.context().close();
  }
};
