// Two cooks send trips of one round (third check, 16 Dec 2026). Ann sends part of the wedding; seconds later Sam's
// trip sends the rest and ticks the round's own Sent record as Sam. Taking that tick back is for Sam or a chef
// (firestore.rules, fnsent), so Ann's Undo of her trip 1 would be refused whole and she would read that only the sender
// can take a trip back. Ann's shelf now says whose trip finished the round and that a chef can undo it, with no Undo
// button; a chef still has Undo and it takes the round's tick back with the trip. All records and people are made up.
const L = require('./lib'), M = require('../js/functions.js');
const { R, ok } = L.results(), { txt } = L;
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm));
const people = [
  { id: 'sam', name: 'Sam', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'head', add: true, tick: true, del: true, active: true },
  { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
];
const cfg = { people, headId: 'bo', sousIds: ['bo'], pingIds: ['bo'], fnIds: ['fay'], staffIds: ['sam', 'ann', 'bo', 'fay'], showBadges: true };
const rounds = [{ at: at(today, '18:30'), note: '' }];
const WED = M.derive({ v: 1, status: 'confirmed', name: 'Wedding reception', date: today, start: at(today, '17:30'), loc: 'Marquee', guests: 40,
  mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds,
  lines: [['antipasto-platter', 'Antipasto Platter', [4]], ['pizza-platter', 'Pizza Platter', [3]]].map(([rid, name, a]) => ({ rid, name, unit: 'platter', spec: '', fp: '', qty: a[0], u: M.toU(a) })),
  was: {}, chg: [], cBy: 'fay', cAt: 1, confBy: 'fay', confAt: 1, by: 'fay', upd: L.NOW - 3600000 });
const RA = WED.rounds[0].at, TRIP = k => key(['fnsent', 'wed_' + RA + '_t' + k]), ROUND = key(['fnsent', 'wed_' + RA]);
const T1 = at(today, '18:34'), T2 = T1 + 20000;
const base = () => ({ [key(['config', 'main'])]: cfg, [key(['functions', 'wed'])]: WED,
  [TRIP(1)]: { fid: 'wed', at: RA, day: today, k: 1, n: { 'antipasto-platter': 4 }, sentAt: T1, sentBy: 'ann', by: 'ann' },
  [TRIP(2)]: { fid: 'wed', at: RA, day: today, k: 2, n: { 'pizza-platter': 3 }, sentAt: T2, sentBy: 'sam', by: 'sam' },
  [ROUND]: { fid: 'wed', at: RA, day: today, sent: true, sentAt: T2, sentBy: 'sam', by: 'sam' } });
const flat = s => (s || '').replace(/\s+/g, ' ').trim();
const trip = k => '.fn-svc-trips > li:nth-child(' + k + ')';   // oldest first: trip 1, then trip 2
(async () => {
  const b = await L.start();

  // 1. Ann, a minute after her trip: Sam's trip finished the round, so her trip 1 offers no Undo and says why
  let p = await L.open(b, '#/fn/now', { who: 'ann', extra: base(), clock: T1 + 60000, width: 390, wait: 1500 });
  await L.waitFor(p, () => document.querySelectorAll('.fn-svc-trip').length === 2);
  ok(!(await p.$(trip(1) + ' [data-fn="trip-undo"]')), 'Ann: no Undo on her trip 1 once Sam\'s trip finished the round (the book would refuse it)');
  ok(/Sam's trip finished the round: a chef can undo/.test(flat(await txt(p, trip(1) + ' .fn-svc-tacts'))), 'Ann: trip 1 says whose trip finished the round and that a chef can undo it (' + flat(await txt(p, trip(1))).slice(0, 200) + ')');
  ok(!(await p.$(trip(2) + ' [data-fn="trip-undo"]')) && !/a chef can undo/.test(flat(await txt(p, trip(2)))), 'Ann: Sam\'s trip 2 shows no Undo and no note for her');
  const before = await p.evaluate(() => JSON.stringify(window.__fake.dump()));
  ok(before.indexOf('"void"') < 0, 'Ann: nothing is written');
  ok(p.errors.length === 0 && !(await L.overflow(p)), '390 px Ann: no page errors, no sideways scroll ' + p.errors.join(' | '));
  await p.context().close();

  // 2. Sam, who sent the last trip: his own Undo still shows and takes the tick back with it
  p = await L.open(b, '#/fn/now', { who: 'sam', extra: base(), clock: T2 + 30000, width: 390, wait: 1500 });
  await L.waitFor(p, () => document.querySelectorAll('.fn-svc-trip').length === 2);
  ok(!!(await p.$(trip(2) + ' [data-fn="trip-undo"]')) && !(await p.$(trip(1) + ' [data-fn="trip-undo"]')), 'Sam: Undo on his own trip 2 only');
  await p.context().close();

  // 3. Bo, the head chef: Undo on Ann's trip 1, and it takes the round's tick back in the same write
  p = await L.open(b, '#/fn/now', { who: 'bo', extra: base(), clock: T1 + 60000, width: 390, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.fn-svc-trip [data-fn="trip-undo"]'));
  ok(!/a chef can undo/.test(flat(await txt(p, '.fn-svc-shelf'))), 'Bo: a chef sees no note, only Undo');
  await p.click(trip(1) + ' [data-fn="trip-undo"]');
  await L.waitFor(p, k => !!(window.__fake.dump()[k] || {}).void, TRIP(1));
  await L.settle(p, 300);
  const s = await p.evaluate(() => window.__fake.dump());
  ok(s[TRIP(1)].voidBy === 'bo' && s[ROUND].sent === false && s[ROUND].sentBy === 'sam', 'Bo: trip 1 is taken back with the round\'s tick, which keeps who ticked it (' + JSON.stringify(s[ROUND]) + ')');
  ok(/Undone: trip 1 of Wedding reception \(4 Antipasto\)/.test(await txt(p, '.p-toasts') || ''), 'Bo: the slip says Undone, by name');
  ok(p.errors.length === 0, 'Bo: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
