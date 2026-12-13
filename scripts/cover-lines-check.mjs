// Check for scripts/cover-lines-core.mjs and scripts/cover-lines.mjs (each cook's line from the covers, 13 Dec 2026).
// Made-up nights and made-up people only. The writing part runs on the Firestore emulator.
// Proves: who was on comes from each person's hours (their own, else their shift's), never a shift's name; Off today and
// a short overlap are left out; fixes are laid over the email and a held record counts as unknown; records wait for
// their warm-ups; a record a third above the best is held until released, then announced once with its day named;
// a slow night, a low number or a night someone was not on never gives a line; the five kinds and their words; the kind
// said yesterday moves last; the night job writes no one's line until the head chef turns them on, leaves everything as
// it was when the mailbox failed, and never writes kbsnap/days or kbsnap/fixes.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { addDays } from './kbsnap-core.mjs';
import { whoWorked, numbers, recordFor, holds, slow, linesFor, pick, total, weekday, HOLD } from './cover-lines-core.mjs';
import { writeLines } from './cover-lines.mjs';

const SH = [{ id: 'am', from: 600, to: 960 }, { id: 'pm', from: 960, to: 1380 }, { id: 'close', from: 1260, to: 1440 }];
const svc = (i, at) => ({ i, k: 12, f: 20, at });

// Who was on
let w = whoWorked({ on: [
  { id: 'ann', sh: 'am' }, { id: 'bo', sh: 'pm' }, { id: 'cy', sh: 'am', from: 600, to: 1320 }, { id: 'di', sh: 'close' },
  { id: 'ed', sh: 'nope' }, { id: 'fi', sh: 'pm' }, { id: 'ann', sh: 'pm' }
], off: [{ id: 'fi' }] }, SH, { l: svc(100, '15:45'), d: svc(200, '21:15') });
assert.deepEqual(w.l, ['ann', 'cy'], 'lunch: the morning shift and a long day');
assert.deepEqual(w.d, ['ann', 'bo', 'cy'], 'dinner: the evening shift, a long day, and a person on two shifts counted once');
assert.ok(!w.d.includes('di'), 'a close that covers dinner by 15 minutes does not count');
assert.ok(!w.l.concat(w.d).includes('ed'), 'no hours anywhere: not guessed');
assert.ok(!w.d.includes('fi'), 'Off today: left out');
assert.deepEqual(whoWorked({ on: [{ id: 'x', sh: 'lunch' }] }, [], {}), { l: [], d: [] }, 'a shift called lunch means nothing without hours');
assert.deepEqual(whoWorked(null, SH, {}), { l: [], d: [] }, 'no plan: nobody');
assert.deepEqual(whoWorked({ on: [{ id: 'g', sh: 'x', from: 1200, to: 120 }] }, [], {}).d, ['g'], 'a close past midnight');

// Numbers, fixes and holds
const n0 = numbers({ '2026-12-01': { l: svc(100), d: svc(200) }, '2026-12-02': { l: svc(74), d: null } },
  { days: { '2026-12-02': { l: svc(14) } } }, []);
assert.equal(n0['2026-12-02'].l, 14, 'a fix replaces the email');
assert.equal(total(n0['2026-12-02']), null, 'a day with a service not read has no total');
assert.equal(total(numbers({ '2026-12-01': { l: svc(100), d: svc(200) } }, {}, ['2026-12-01'])['2026-12-01']), null, 'a held day counts as unknown');

// A made-up season: 42 days, lunch 100 + dinner 200 (Saturdays 150 + 300), ann on every lunch, bo every dinner, cy both
const T = '2027-02-10', days = {}, team = {};
for (let i = 42; i >= 1; i--) {
  const d = addDays(T, -i), sat = weekday(d) === 'Saturday';
  days[d] = { l: svc(sat ? 150 : 100, '15:45'), d: svc(sat ? 300 : 200, '21:15'), pc: 'TESTPC1', got: i };
  team[d] = { day: d, on: [{ id: 'ann', sh: 'am' }, { id: 'bo', sh: 'pm' }, { id: 'cy', sh: 'x', from: 600, to: 1380 }], br: [] };
}
const Y = addDays(T, -1), who = {};
for (const d of Object.keys(days)) who[d] = whoWorked(team[d], SH, days[d]);
let nums = numbers(days, {}, []);
assert.equal(recordFor(Y, nums), null, 'an ordinary night is no record');
const big = JSON.parse(JSON.stringify(days)); big[Y].d = svc(360, '21:15');   // 460: above every day (Saturdays 450), under the hold
nums = numbers(big, {}, []);
assert.equal(recordFor(Y, nums).kind, 'day', 'busiest day yet after 28 days');
const early = {}; for (const d of Object.keys(big).slice(-10)) early[d] = big[d];
assert.equal(recordFor(Y, numbers(early, {}, [])), null, 'no record in the first weeks (warm-up)');
assert.deepEqual(holds(nums, {}, T), [], '460 against 450: no hold');
const huge = JSON.parse(JSON.stringify(days)); huge[Y].d = svc(600, '21:15');   // 700 against the best 450
const rawH = numbers(huge, {}, []);
assert.ok(700 > 450 * HOLD);
assert.deepEqual(holds(rawH, {}, T), [Y], 'a record a third above the best is held');
assert.deepEqual(holds(rawH, { release: { [Y]: 1 } }, T), [], 'released by the head chef: no longer held');

// Slow nights
const slowD = JSON.parse(JSON.stringify(days)); slowD[Y].l = svc(60, '15:45');
assert.equal(slow(Y, 'l', numbers(slowD, {}, [])), true, 'a lunch under the weekday median is slow');
assert.equal(slow(Y, 'd', numbers(slowD, {}, [])), false, 'dinner that night was not');

// The lines
const said = {};
let L = linesFor('ann', T, numbers(days, {}, []), who, said);
assert.ok(L.some(x => x.k === 'there' && x.t === 'You and 1 other sent out 100 meals at lunch yesterday.'), 'you were there, at lunch, with one other');
L = linesFor('bo', T, numbers(days, {}, []), who, said);
assert.ok(L.some(x => x.t === 'You and 1 other sent out 200 meals at dinner last night.'), 'at dinner, with one other');
L = linesFor('cy', T, numbers(days, {}, []), who, said);
assert.ok(L.some(x => x.t === 'You and 2 others sent out 300 meals yesterday.'), 'both services: the day, with two others');
L = linesFor('ann', T, numbers(slowD, {}, []), who, said);
assert.ok(!L.some(x => x.k === 'there'), 'a slow night: never "you were there"');
assert.ok(!JSON.stringify(L).includes(' 60 '), 'and never the low number');
L = linesFor('zed', T, numbers(days, {}, []), who, said);
assert.deepEqual(L, [], 'someone not on any night gets nothing (the usual welcome)');
L = linesFor('cy', T, numbers(big, {}, []), who, said);
assert.equal(L[0].t, 'Busiest day yet: 460 meals went out. You were on for it.', 'the record first');
assert.ok(!linesFor('cy', T, numbers(huge, {}, [Y]), who, said).some(x => x.k === 'record'), 'a held record: no line');
assert.ok(!JSON.stringify(linesFor('cy', T, numbers(huge, {}, [Y]), who, said)).includes('700'), 'and no number from it');
const late = addDays(T, 2);
L = linesFor('cy', late, numbers(huge, { release: { [Y]: 1 } }, []), who, said);
assert.equal(L[0].t, 'On ' + weekday(Y) + ' the kitchen sent out 700 meals, the busiest day yet. You were on for it.', 'released late: said with its day');
assert.ok(!linesFor('cy', late, numbers(huge, {}, []), who, { [Y]: 1 }).some(x => x.k === 'record'), 'announced once only');
// today like a day you worked: T's weekday, every one worked
L = linesFor('ann', T, numbers(days, {}, []), who, said);
const td = L.find(x => x.k === 'today');
assert.ok(td && td.onToday === true, 'today line: shown only if on today');
assert.equal(td.t, weekday(T) + 's run about 300 meals. You were on for the last four.', 'its words');
// a streak: the last three nights 320, 330, 340 (over 300)
const st = JSON.parse(JSON.stringify(days));
for (const [i, v] of [[3, 220], [2, 230], [1, 240]]) st[addDays(T, -i)].d = svc(v, '21:15');
const stL = linesFor('bo', T, numbers(st, {}, []), who, said);
assert.ok(stL.some(x => x.t === 'Third night in a row over 300.') || stL.some(x => x.k === 'record'), 'a streak (or the record that night beats it)');
// your own best and a milestone
const best = JSON.parse(JSON.stringify(days)); best[Y].l = svc(95, '15:45'); best[addDays(T, -9)].l = svc(104, '15:45');
// ann: every lunch 100 or 150 on Saturdays, so her best is a Saturday's 150; nothing "close"
assert.ok(!linesFor('ann', T, numbers(best, {}, []), who, said).some(x => x.k === 'best'), 'not close to her best: no best line');
const mine = JSON.parse(JSON.stringify(days)); mine[Y].l = svc(140, '15:45');
assert.ok(linesFor('ann', T, numbers(mine, {}, []), who, said).some(x => x.t.startsWith('Your biggest shift is still ') && x.t.endsWith('Last night came close at 140.')), 'within a tenth of her best');
const ms = {}; for (const d of Object.keys(days).slice(-5)) ms[d] = days[d];   // ann: 100 a lunch, passes 500 on the 5th
assert.ok(linesFor('ann', T, numbers(ms, {}, []), who, said).some(x => x.t === "That's 500 meals out on your shifts since the book started counting."), 'a personal milestone');
// the order
assert.deepEqual(pick([{ k: 'there' }, { k: 'today' }, { k: 'record' }], 'there').map(x => x.k), ['record', 'today', 'there'], 'records first; yesterday\'s kind moves last');
assert.deepEqual(pick([{ k: 'there' }], 'there').map(x => x.k), ['there'], 'kept when it is the only true one');
assert.ok(!JSON.stringify(linesFor('cy', T, numbers(days, {}, []), who, said)).match(/\b(kitchen|front) (time|min)/), 'no times, ever');
console.log('cover lines: the core passes');

// The night job, on the emulator
initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
const db = getFirestore(), K = db.collection('kitchens').doc('9997');   // its own kitchen: kbsnap-check.mjs uses 9999 in the same emulator
const clock = Date.parse(T + 'T03:00:00+10:00');
await K.collection('config').doc('main').set({ kitShifts: SH });
for (const d of Object.keys(team)) await K.collection('team').doc(d).set(team[d]);
const daysRec = { v: 1, okAt: clock, triedAt: clock, failedAt: 0, sender: 'x', days: big, last: null };
await K.collection('kbsnap').doc('days').set(daysRec);

let r = await writeLines(K, clock);
assert.equal(r.ok, true); assert.equal(r.on, false);
assert.equal((await K.collection('cheer').get()).size, 0, 'not turned on: nobody gets a line');
const sum = (await K.collection('kbsnap').doc('team').get()).data();
assert.equal(sum.y.i, 460); assert.equal(sum.y.rec, 'day'); assert.equal(sum.day, T);
assert.ok(!JSON.stringify(sum).match(/"k"|"f"/), 'the summary has no times');
const st1 = (await K.collection('kbsnap').doc('cheer').get()).data();
assert.equal(Object.keys(st1.who).length, 42, 'the ledger: every day with numbers, read once');
assert.ok(st1.said[Y], 'a record while lines are off is not announced later');

await K.collection('kbsnap').doc('fixes').set({ teamOn: true });
const clock2 = Date.parse(addDays(T, 1) + 'T03:00:00+10:00');
big[T] = { l: svc(100, '15:45'), d: svc(200, '21:15'), pc: 'TESTPC1', got: 99 };
await K.collection('team').doc(T).set({ day: T, on: [{ id: 'ann', sh: 'am' }, { id: 'bo', sh: 'pm' }], br: [] });
await K.collection('kbsnap').doc('days').set({ ...daysRec, okAt: clock2, days: big });
r = await writeLines(K, clock2);
assert.equal(r.on, true); assert.equal(r.read, 8, 'a normal night works out the last 8 days again, so a swap fixed after the fact counts');
const ann = (await K.collection('cheer').doc('ann').get()).data();
assert.equal(ann.day, addDays(T, 1)); assert.ok(ann.lines.length >= 1 && ann.lines.length <= 3);
assert.ok(!(await K.collection('cheer').doc('cy').get()).data().lines.some(x => x.k === 'record'), 'yesterday\'s record (said while off) is not said now');
assert.deepEqual((await K.collection('kbsnap').doc('days').get()).data().days[Y].d, svc(360, '21:15'), 'kbsnap/days untouched');
assert.deepEqual((await K.collection('kbsnap').doc('fixes').get()).data(), { teamOn: true }, 'kbsnap/fixes untouched');

// A failed mailbox: everything stays
const before = (await K.collection('cheer').doc('ann').get()).data();
await K.collection('kbsnap').doc('days').set({ ...daysRec, okAt: clock2, failedAt: clock2 + 1, days: big });
r = await writeLines(K, clock2 + 86400000);
assert.equal(r.ok, false);
assert.deepEqual((await K.collection('cheer').doc('ann').get()).data(), before, 'a failed night leaves the lines as they were');
console.log('cover lines: the night job passes');
