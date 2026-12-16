import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { analyse } from './analysis.mjs';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Emulator required');
initializeApp({ projectId: 'demo-analysis' });
const db = getFirestore(), K = db.collection('kitchens').doc('0000');
const at = Date.parse('2026-10-31T04:00:00Z'), yesterday = '2026-10-30';
await db.recursiveDelete(K);
await K.collection('references').doc('milk').set({ alias: 'Milk', label: 'Milk', recipeId: 'milk' });
await K.collection('days').doc(yesterday).collection('items').doc('p').set({ text: 'Milk', done: true, doneBy: 'Example recorder', doneById: 'ann', doneAt: at - 1000,
  preparedBy: 'Example cook', preparedById: 'bo', preparedAt: at - 1000, station: 'Larder' });
await K.collection('waste').doc(yesterday).collection('lines').doc('w').set({ text: 'Milk', amount: 2, unit: 'L' });
const get = async id => (await K.collection('analysis').doc(id).get()).data();
const r1 = await analyse(K, { days: 3, at });
assert.equal((await get('range-7')).counts.prep, 1);
assert.equal((await get('range-7')).people.bo.Larder, 1, 'Published analysis credits the reported worker.');
assert.equal((await get('range-7')).people.ann, undefined, 'The recorder is not counted as a second worker.');
const initialGeneration = (await get('current')).generation;
assert.equal((await K.collection('analysisDaily').doc(initialGeneration + '_' + yesterday).get()).data().entries.find(e => e.source === 'prep').person, 'bo', 'The daily contribution keeps the same worker as the published range.');
await K.collection('days').doc(yesterday).collection('items').doc('p').update({ doneAt: at - 500 });
const r2 = await analyse(K, { days: 3, at: at + 1 });
assert.equal((await get('range-7')).counts.prep, 1);
assert.equal((await get('range-7')).people.ann.Larder, 1, 'An old-client re-tick does not inherit a previous prepared worker.');
assert.equal((await get('range-7')).people.bo, undefined);
await K.collection('days').doc(yesterday).collection('items').doc('p').update({ deleted: true });
const r3 = await analyse(K, { days: 3, at: at + 2 });
assert.equal((await get('range-7')).counts.prep, undefined);
const generation = (await get('current')).generation;
await assert.rejects(analyse(K, { days: 3, budget: 2, at: at + 3 }));
assert.equal((await get('current')).generation, generation);
assert.equal((await K.collection('analysisDaily').get()).size, 6);
// Plan B 4.1 (7 Nov 2026): the empty days before the first written day are not read again, and the generation before
// last is deleted by name, with no reads
// (the Records cleaning count is read once per day, on the first night only, so it is left out of this comparison)
assert.deepEqual([r1.full, r1.first, r2.full, (r1.reads - r1.records.reads) - (r2.reads - r2.records.reads)], [true, yesterday, false, 8], 'The two empty days before the first are skipped (4 reads each): ' + JSON.stringify([r1.full, r1.first, r2.full, r1.reads, r2.reads, r1.records, r2.records]));
assert.ok(r2.records.reads <= 1, 'Records: a night after the first reads no cleaning for days already counted (at most last night\'s board, 1 read): ' + r2.records.reads);
assert.deepEqual([r2.cleanup, r3.cleanup, r3.removed], ['none', 'named', 3], 'The generation before last is deleted by name: ' + JSON.stringify([r2.cleanup, r3.cleanup, r3.removed]));
await assert.rejects(analyse(K, { days: 91 }));
for (let i = 0; i < 3000; i += 400) { const batch = db.batch(); for (let j = i; j < Math.min(3000, i + 400); j++) batch.set(K.collection('days').doc(yesterday).collection('items').doc('large-' + j), { text: 'x'.repeat(160), station: 's'.repeat(80), qty: 'q'.repeat(80) }); await batch.commit(); }
await assert.rejects(analyse(K, { days: 3, at: at + 4 }), /analysis-day-too-large/);
assert.equal((await get('current')).generation, generation);
// The Dashboard record: counted like Insights and Wastage, published with the same generation, no prices.
const K2 = db.collection('kitchens').doc('000001'), d2 = '2026-10-29', t0 = Date.parse(d2 + 'T00:00:00Z');
await db.recursiveDelete(K2);
const prep = { a: { text: 'Slaw', station: 'Larder', addedAt: t0, done: true, doneAt: t0 + 90 * 60000, doneById: 'cy' }, b: { text: 'Steak', station: 'Grill', addedAt: t0 },
  c: { text: 'Rolled', station: 'Grill', rolled: 1 }, d: { text: 'Ahead', rolled: 1, ahead: true }, e: { text: 'Gone', deleted: true, done: true },
  f: { text: 'Practice', tst: true, done: true }, g: { text: 'Herbs', addedAt: t0, done: true, doneAt: t0 + 30 * 60000 } };
for (const [id, x] of Object.entries(prep)) await K2.collection('days').doc(d2).collection('items').doc(id).set(x);
const waste = { a: { text: 'Brisket', amount: 1.5, unit: 'kg', reason: 'excess', station: 'Larder' }, b: { text: ' brisket ', amount: 0.5, unit: 'kg', reason: 'excess', station: 'Larder' },
  c: { text: 'Brisket', amount: 9, unit: 'kg', deleted: true }, d: { text: 'Rolls', amount: '2', unit: 'each', reason: 'expired' } };
for (const [id, x] of Object.entries(waste)) await K2.collection('waste').doc(d2).collection('lines').doc(id).set(x);
for (const [id, x] of Object.entries({ a: { dir: 'out', text: 'Milk' }, b: { dir: 'in', text: 'Eggs' }, c: { dir: 'out', text: 'Old', deleted: true } })) await K2.collection('transfers').doc(d2).collection('lines').doc(id).set(x);
await K2.collection('references').doc('ai-slaw').set({ alias: 'Slaw', label: 'Slaw', recipeId: 'slaw' });
await K2.collection('config').doc('main').set({ people: [{ id: 'ann', name: 'Ann' }, { id: 'cy', name: 'Cy' }, { id: 'dee', name: 'Dee' }, { id: 'gone', name: 'Gone', active: false }],
  kitSecs: [{ id: 'larder', name: 'Larder' }, { id: 'grill', name: 'Grill', off: true }], staffSee: { cleaning: true } });
// Cleaning has been switched on for this kitchen since 1 October: the count covers the whole window
await K2.collection('analysis').doc('current').set({ cleanFrom: '2026-10-01' });
await K2.collection('training').doc('t1').set({ personId: 'ann', section: 'Larder', status: 'confirmed', day: d2 });
await K2.collection('training').doc('t2').set({ personId: 'dee', section: 'Larder', status: 'in-training', day: d2 });
await K2.collection('training').doc('t3').set({ personId: 'cy', section: 'Larder', recipeId: 'slaw', status: 'confirmed', day: d2 });
// Today's team, step 4 (7 Nov 2026): plans and own section picks, counted into teamsum/main
await K2.collection('team').doc('2026-10-24').set({ day: '2026-10-24', on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' });
await K2.collection('team').doc('2026-10-17').set({ day: '2026-10-17', on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' });
await K2.collection('team').doc('2026-10-30').set({ day: '2026-10-30', on: [{ id: 'cy', sh: 'lunch', sec: 'grill' }, { id: 'sam', sh: 'lunch', sec: '' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' });
await K2.collection('team').doc('2026-08-01').set({ day: '2026-08-01', on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' });
await K2.collection('shifts').doc('2026-10-30_dee').set({ day: '2026-10-30', sec: 'larder', name: 'Larder', auto: false, at: 1, by: 'dee', sh: 'lunch', log: [{ sh: 'lunch', sec: 'larder', at: 1 }] });
await K2.collection('shifts').doc('2026-10-30_sam').set({ day: '2026-10-30', sec: 'sous', name: 'Sous chef', auto: true, at: 1, by: 'sam' });
await K2.collection('shifts').doc('2026-09-01_dee').set({ day: '2026-09-01', sec: 'larder', name: 'Larder', auto: false, at: 1, by: 'dee' });
// Records (13 Nov 2026): a day's deliveries and cleaning go on its Dashboard row (fs)
await K2.collection('deliveries').doc('r1').set({ day: d2, receivedAt: Date.parse(d2 + 'T07:42:00+10:00'), supplier: 'Bidfood', chilled: 3.1, frozen: null, note: '', receivedBy: 'Ann' });
const cfrom = Date.parse('2026-10-01T00:00:00+10:00'), copen = 253402178400000, cdows = [0, 1, 2, 3, 4, 5, 6];
await K2.collection('cleaningTasks').doc('c1').set({ text: 'Wipe benches', from: cfrom, until: copen, dows: cdows });
await K2.collection('cleaningTasks').doc('c2').set({ text: 'Cool room floor', from: cfrom, until: copen, dows: cdows });
await K2.collection('cleaningDone').doc(d2 + '_c1').set({ day: d2, task: 'c1', done: true });
// a missed weekly job (every Tuesday) done late on Thursday d2, from that day's carried list (16 Dec 2026)
await K2.collection('cleaningTasks').doc('c3').set({ root: 'c3', text: 'Clean behind the fryers', section: 'grill', sectionName: 'Grill', shared: false, from: cfrom, until: copen, dows: [2] });
await K2.collection('cleaningCarry').doc(d2).set({ day: d2, c: { c3: '2026-10-27' }, at: 1 });
await K2.collection('cleaningDone').doc(d2 + '_c3').set({ day: d2, task: 'c3', done: true, doneAt: Date.parse(d2 + 'T15:10:00+10:00'), worker: 'Ann', doneBy: 'Ann' });
const ts2 = hm => { const t = Date.parse(d2 + 'T' + hm + ':00+10:00'); return new Timestamp(Math.floor(t / 1000), 0); };
await K2.collection('cooling').doc('current').set({ v: 1, run: 'r1', rev: 2, windowAt: Date.parse(d2 + 'T10:00:00+10:00'), firstAt: ts2('14:05'), firstBy: 'cy', secondAt: ts2('16:10'), secondBy: 'cy', by: 'cy' });
await K2.collection('cooling').doc('recorded').set({ v: 1, run: 'r1', firstAt: ts2('16:07'), firstBy: 'ann', secondAt: 0, secondBy: '', by: 'ann' });
const teamRun = await analyse(K2, { days: 3, at });
const ts = (await K2.collection('teamsum').doc('main').get()).data();
assert.deepEqual([ts.day, ts.from, ts.to], ['2026-10-31', '2026-10-01', '2026-10-30'], 'teamsum: built for today, from the last 30 days.');
assert.deepEqual(ts.days, [{ day: '2026-10-17', s: [{ p: 'ann', sec: 'Larder', sh: 'lunch' }] }, { day: '2026-10-24', s: [{ p: 'ann', sec: 'Larder', sh: 'lunch' }] }, { day: '2026-10-30', s: [{ p: 'cy', sec: 'Grill', sh: 'lunch' }, { p: 'dee', sec: 'Larder', sh: 'lunch' }] }],
  'teamsum: shifts worked from the plans and an own pick, a section taken off still by its name, not a chef role, nothing older than 30 days: ' + JSON.stringify(ts.days));
assert.deepEqual(ts.usual, { '6|lunch': { ann: ['larder', 2, 2] } }, 'teamsum: Ann\'s usual Saturday lunch section, from the last 8 Saturdays\' plans.');
assert.deepEqual(ts.brk, {}, 'teamsum: usual break times kept with the plans (none saved here, so none learned).');
assert.equal(ts.learn, undefined, 'teamsum: who is In training is no longer worked out (nothing showed it), though training records are there.');
assert.deepEqual([teamRun.team.plans, teamRun.team.picks], [3, 2], 'teamsum: 8 weeks of plans and 30 days of picks read.');
const board = (await K2.collection('analysis').doc('dashboard').get()).data();
assert.equal(board.generation, (await K2.collection('analysis').doc('current').get()).data().generation, 'The dashboard publishes with its generation.');
assert.deepEqual(board.days.map(x => x.day), ['2026-10-28', '2026-10-29', '2026-10-30'], 'One row for every finished day, today left out.');
const row = board.days[1];
assert.deepEqual(row.p, { n: 5, w: 3, t: 2, r: 1, sec: { Larder: 1, Grill: 1, General: 1 }, mins: { Larder: [90], General: [30] }, who: { cy: 1 } }, 'Prep counts match Insights, with ticks per person.');
assert.deepEqual(row.w, { n: 3, reason: { excess: 2, expired: 1 }, sec: { Larder: 2, General: 1 }, items: [{ t: 'Brisket', u: 'kg', a: 2, n: 2 }, { t: 'Rolls', u: 'each', a: 0, n: 1 }] }, 'Waste counts lines and amounts.');
assert.deepEqual(row.x, { out: 1, in: 1 }, 'Transfers count out and in, not deleted lines.');
assert.deepEqual(row.fs.del, [{ at: '07:42', s: 'Bidfood', c: 3.1, f: null, n: '', by: 'Ann' }], 'Records: the day keeps its deliveries as recorded: ' + JSON.stringify(row.fs.del));
assert.deepEqual([row.fs.c.due, row.fs.c.done, row.fs.c.missN, row.fs.c.miss], [2, 1, 1, ['Cool room floor']], 'Records: the day counts its cleaning: ' + JSON.stringify(row.fs.c));
assert.deepEqual(board.days[0].fs.c.missN, 2, 'Records: a day with no ticks has both tasks missed.');
assert.deepEqual([row.fs.c.lN, row.fs.c.l], [1, [{ k: 'c3', t: 'Clean behind the fryers', s: 'grill', sn: 'Grill', st: 'd', turn: '2026-10-27', by: 'Ann', at: '15:10' }]],
  'Records: a carried job done on the day is kept as done late, with its missed turn, and adds nothing to due or missed: ' + JSON.stringify(row.fs.c));
assert.equal(board.days[0].fs.c.l, undefined, 'Records: a day with no carried list keeps no late cleans.');
assert.deepEqual(row.fs.cool, { k: 'batch', start: '14:05', by: 'Cy', s2: '16:10', s2by: 'Cy', r1: '16:07', r1by: 'Ann', r2: '', r2by: '' }, 'Records: the cooling batch is kept on its day: ' + JSON.stringify(row.fs.cool));
assert.deepEqual([board.days[0].fs.cool.k, board.days[2].fs.cool.k], ['before', 'none'], 'Records: the first night does not guess older days; the day after the batch had none.');
await K2.collection('cleaningDone').doc('2026-10-28_c2').set({ day: '2026-10-28', task: 'c2', done: true });
await analyse(K2, { days: 3, at: at + 1000 });
assert.equal((await K2.collection('analysis').doc('dashboard').get()).data().days[0].fs.c.missN, 2, 'Records: a counted day stays counted (its records cannot change after the day).');
assert.deepEqual([board.cleanFrom, row.fs.c.cv, row.fs.c.r, row.fs.c.rN], ['2026-10-01', 2, [], 0], 'Records: the board says when counting began; nightly jobs are not kept one by one: ' + JSON.stringify(row.fs.c));
// Results by section, step 1 (26 Nov 2026). Counting starts the day the run first finds Cleaning switched on.
const KC = db.collection('kitchens').doc('000009'), dashC = async () => (await KC.collection('analysis').doc('dashboard').get()).data();
await db.recursiveDelete(KC);
await KC.collection('config').doc('main').set({ people: [{ id: 'lou', name: 'Lou' }, { id: 'vic', name: 'Vic' }], kitSecs: [{ id: 'hot', name: 'Hot larder' }] });
await KC.collection('days').doc(yesterday).collection('items').doc('p').set({ text: 'Milk' });
// loaded before switch-on: a nightly job and a Saturday job for Hot larder, in two revisions with one root
await KC.collection('cleaningTasks').doc('n1').set({ text: 'Wipe benches', from: cfrom, until: copen, dows: cdows, shared: true, section: '' });
await KC.collection('cleaningTasks').doc('w1a').set({ text: 'Clean behind the pizza ovens', root: 'w1', from: cfrom, until: Date.parse('2026-10-20T00:00:00+10:00'), dows: [3], shared: false, section: 'hot', sectionName: 'Hot larder' });
await KC.collection('cleaningTasks').doc('w1b').set({ text: 'Clean behind the pizza ovens', root: 'w1', from: Date.parse('2026-10-20T00:00:00+10:00'), until: copen, dows: [6], shared: false, section: 'hot', sectionName: 'Hot larder' });
await KC.collection('team').doc('2026-10-31').set({ day: '2026-10-31', on: [{ id: 'lou', sh: 'dinner', sec: 'hot' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' });
await KC.collection('shifts').doc('2026-10-31_vic').set({ day: '2026-10-31', sec: 'hot', name: 'Hot larder', auto: false, at: 1, by: 'vic', sh: 'dinner' });
const offRun = await analyse(KC, { days: 3, at });
let bc = await dashC();
assert.deepEqual([bc.cleanFrom, bc.days.map(x => x.fs.c)], ['', [{ cv: 2, nc: 1 }, { cv: 2, nc: 1 }, { cv: 2, nc: 1 }]], 'Cleaning is not switched on: no day is counted, so jobs loaded early never read as missed: ' + JSON.stringify(bc.days.map(x => x.fs.c)));
assert.ok(offRun.records.reads <= 3, 'a night that counts no day reads no cleaning jobs or ticks (the board and the cooling batch only): ' + offRun.records.reads);
await KC.collection('config').doc('main').set({ staffSee: { cleaning: true } }, { merge: true });
const onRun = await analyse(KC, { days: 3, at: at + 1000 });
bc = await dashC();
assert.deepEqual([onRun.records.cleanFrom, bc.cleanFrom, bc.days.every(x => x.fs.c.nc === 1)], ['2026-10-31', '2026-10-31', true], 'the first run that finds Cleaning on starts counting from that day; the days before it stay not counted');
// the next night: Saturday 31 October is a finished day on or after the first day, and is counted
const nextRun = await analyse(KC, { days: 3, at: at + 86400000 });
bc = await dashC();
const satC = bc.days.find(x => x.day === '2026-10-31').fs.c;
assert.deepEqual([bc.cleanFrom, bc.days.map(x => x.day + ':' + (x.fs.c.nc ? 'not counted' : 'counted'))], ['2026-10-31', ['2026-10-29:not counted', '2026-10-30:not counted', '2026-10-31:counted']], 'only the days from the first day on are counted');
assert.deepEqual([satC.due, satC.missN, satC.r, satC.rn], [2, 2, [{ k: 'w1', t: 'Clean behind the pizza ovens', s: 'hot', sn: 'Hot larder', st: 'm' }], { due: 1, done: 0, miss: 1, unable: 0, wait: 0 }],
  'the weekly job is kept by its root id with its section; the nightly job is in the whole counts only: ' + JSON.stringify(satC));
assert.deepEqual(satC.ro, [{ s: 'hot', k: 'l', pk: 1, w: [{ n: 'Lou', sh: 'dinner', by: 'p' }, { n: 'Vic', sh: 'dinner', by: 'k' }] }], 'who was on the section with the missed job: the plan and an own pick, each with its source: ' + JSON.stringify(satC.ro));
assert.ok(nextRun.records.reads >= 2, 'the counted day read its jobs: ' + nextRun.records.reads);
// switched off again: the next day is not counted, and the counted day stays counted
await KC.collection('config').doc('main').set({ staffSee: { cleaning: false } }, { merge: true });
await analyse(KC, { days: 3, at: at + 2 * 86400000 });
bc = await dashC();
assert.deepEqual([bc.cleanFrom, bc.days.map(x => x.day + ':' + (x.fs.c.nc ? 'not counted' : 'counted'))], ['', ['2026-10-30:not counted', '2026-10-31:counted', '2026-11-01:not counted']], 'switched off: no new day is counted, and a counted day stays counted');
// Last night's close, by station (2 Dec 2026, docs/close-look-options/brief.md): worked out for the night just finished,
// from its action log (server times), then carried as it is; an older night has none
const KP = db.collection('kitchens').doc('000011'), dashP = async () => (await KP.collection('analysis').doc('dashboard').get()).data();
await db.recursiveDelete(KP);
await KP.collection('config').doc('main').set({ people: [{ id: 'ann', name: 'Ann' }, { id: 'ben', name: 'Ben' }], staffSee: { cleaning: true } });
await KP.collection('analysis').doc('current').set({ cleanFrom: '2026-10-01' });
await KP.collection('days').doc(yesterday).collection('items').doc('p').set({ text: 'Milk' });
const pd = (id, text, tpl) => KP.collection('cleaningTasks').doc(id).set({ text, from: cfrom, until: copen, dows: cdows, shared: false, section: 'grill', sectionName: 'Grill', plan: { template: tpl, timing: 'close', checks: [] } });
await pd('g1', 'Scrub grill', 'pd-grill-01'); await pd('g2', 'Wipe under grill', 'pd-grill-02'); await pd('h1', 'Turn off fryers', 'pd-hot-01'); await pd('h2', 'Wipe hot larder wall', 'pd-hot-02');
const tsY = hm => { const t = Date.parse(yesterday + 'T' + hm + ':00+10:00'); return new Timestamp(Math.floor(t / 1000), 0); };
const flowDone = (task, worker, workerId) => ({ day: yesterday, task, version: 1, done: true, doneAt: 1, doneById: 'ann', doneBy: 'Ann', workerId, worker, flow: { slot: 'close', kind: 'close', status: 'complete', checked: [], note: '', verifiedBy: '', verifiedAt: 0 } });
const act = (task, v, action, hm, snap) => KP.collection('cleaningActions').doc(yesterday + '_' + task + '__close_v' + v).set({ day: yesterday, task, occurrence: yesterday + '_' + task + '__close', version: v, action, at: tsY(hm), by: 'ann', snapshot: snap });
for (const [t, w, wid] of [['g1', 'Ann', 'ann'], ['g2', 'Ben', 'ben'], ['h1', 'Ann', 'ann']]) await KP.collection('cleaningDone').doc(yesterday + '_' + t + '__close').set(flowDone(t, w, wid));
await act('g1', 1, 'perform', '21:12', flowDone('g1', 'Ann', 'ann')); await act('g1', 2, 'reopen', '21:30', {}); await act('g1', 3, 'perform', '21:32', flowDone('g1', 'Ann', 'ann'));
await act('g2', 1, 'perform', '21:41', flowDone('g2', 'Ben', 'ben')); await act('h1', 1, 'perform', '21:20', flowDone('h1', 'Ann', 'ann'));
const pkRun = await analyse(KP, { days: 3, at });
let bp = await dashP(), pk = bp.days.find(x => x.day === yesterday).fs.pk;
assert.deepEqual(pk, { v: 1, s: [
  { g: 'hot', due: 2, done: 1, miss: ['Wipe hot larder wall'], unable: [], wait: [], w: ['Ann'], from: '21:20', to: '21:20', se: 0, sew: [], re: [], j: ['Turn off fryers', 'Wipe hot larder wall'], q: 0 },
  { g: 'grill', due: 2, done: 2, miss: [], unable: [], wait: [], w: ['Ann', 'Ben'], from: '21:12', to: '21:41', se: 1, sew: ['Ben'], re: [{ t: 'Scrub grill', d: 1, at: ['21:12', '21:30', '21:32'] }], j: ['Scrub grill', 'Wipe under grill'], q: 0 }
] }, 'last night\'s close: each station\'s facts from the action log, in Queensland time: ' + JSON.stringify(pk));
assert.deepEqual(bp.days.filter(x => x.fs.pk).map(x => x.day), ['2026-10-28', '2026-10-29', yesterday], 'the last 3 nights with none yet are worked out (a night a failed run left out is tried again)');
assert.ok(pkRun.records.reads >= 5, 'the night read its jobs, completions and actions: ' + pkRun.records.reads);
await KP.collection('cleaningActions').doc('late_v1').set({ day: yesterday, task: 'h2', version: 1, action: 'perform', at: tsY('23:00'), by: 'ann', snapshot: flowDone('h2', 'Ann', 'ann') });
await analyse(KP, { days: 3, at: at + 1000 });
bp = await dashP();
assert.deepEqual(bp.days.find(x => x.day === yesterday).fs.pk, pk, 'a night worked out is carried as it is, with no new read');
assert.equal(JSON.stringify(board).includes('price'), false);
// Needs you: Slaw is linked, so 6 of 7 recorded names wait; Cy (recipe only) and Dee (in training) need a Larder review.
assert.deepEqual(board.needs, { links: 6 }, 'Needs you counts the item links to review (the training counts went with the assessments): ' + JSON.stringify(board.needs));
// Day digests (Plan B 2.1, 5 Nov 2026): one record per past day with its prep and order lines, written only when they change
const dig = async day => (await K2.collection('digest').doc(day).get()).data();
const dg = await dig(d2);
assert.deepEqual(dg.prep.map(x => x.id), ['a', 'b', 'c', 'd', 'e', 'f', 'g'], 'The digest holds every prep line of the day, removed ones too, by id.');
assert.equal(dg.prep[0].text, 'Slaw'); assert.equal(dg.prep[4].deleted, true); assert.deepEqual(dg.orders, []);
assert.equal(dg.v, 1); assert.equal(dg.day, d2); assert.equal(dg.at, at);
assert.deepEqual(Object.keys((await K2.collection('digest').doc('_index').get()).data().days).sort(), ['2026-10-28', '2026-10-29', '2026-10-30'], 'The index has every day in the window, empty days too.');
const same = await analyse(K2, { days: 3, at: at + 60000 });
assert.equal(same.digests.written, 0, 'A night with nothing changed writes no digest.');
assert.equal((await dig(d2)).at, at, 'An unchanged day keeps its digest.');
await K2.collection('days').doc(d2).collection('items').doc('b').update({ done: true, doneAt: t0 + 3600000 });
const fixed = await analyse(K2, { days: 3, at: at + 120000 });
assert.equal(fixed.digests.written, 1, 'A past day fixed: only its digest is written again.');
assert.equal((await dig(d2)).prep.find(x => x.id === 'b').done, true); assert.equal((await dig(d2)).at, at + 120000);
const narrow = await analyse(K2, { days: 1, at: at + 180000 });
assert.equal(narrow.digests.deleted, 2, 'The days that left the window lose their digests.');
assert.equal(await dig('2026-10-28'), undefined); assert.equal((await dig('2026-10-30')).day, '2026-10-30');
await db.recursiveDelete(K2);
// Plan B 4.1: a line written into a day before the first waits for the full run (Sundays, kitchen time, or options.full),
// which also sweeps what a failed run left in analysisDaily
const K3 = db.collection('kitchens').doc('000002');
await db.recursiveDelete(K3);
await K3.collection('days').doc(yesterday).collection('items').doc('p').set({ text: 'Milk', done: true, station: 'Larder' });
const g3 = async id => (await K3.collection('analysis').doc(id).get()).data();
await analyse(K3, { days: 3, at });
await K3.collection('analysisDaily').doc('failedrun_' + yesterday).set({ day: yesterday, entries: [] });
await K3.collection('days').doc('2026-10-28').collection('items').doc('early').set({ text: 'Milk', done: true, station: 'Larder' });
const quiet = await analyse(K3, { days: 3, at: at + 1 });
assert.deepEqual([quiet.full, (await g3('range-7')).counts.prep], [false, 1], 'A line written into a day before the first is not read on a normal night.');
const swept = await analyse(K3, { days: 3, at: at + 2, full: true });
assert.deepEqual([swept.cleanup, (await g3('range-7')).counts.prep, (await g3('current')).first], ['swept', 2, '2026-10-28'], 'The full run reads it and moves the first day back.');
assert.equal((await K3.collection('analysisDaily').doc('failedrun_' + yesterday).get()).exists, false, 'The sweep removes what a failed run left.');
assert.equal((await K3.collection('analysisDaily').get()).size, 6, 'Two generations are kept.');
assert.equal((await analyse(K3, { days: 3, at: at + 86400000 })).full, true, 'Sundays (kitchen time) are a full run.');
await db.recursiveDelete(K3);
// Plan B 4.2: a normal night reads the last 14 days and the older days a fix names, and takes the rest as published
const K4 = db.collection('kitchens').doc('000003'), sh = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
await db.recursiveDelete(K4);
const d18 = sh('2026-10-31', -18), d17 = sh('2026-10-31', -17), d16 = sh('2026-10-31', -16);
await K4.collection('days').doc(d18).collection('items').doc('a').set({ text: 'Milk', done: true, station: 'Larder' });
await K4.collection('days').doc(d16).collection('items').doc('b').set({ text: 'Bread', done: true, station: 'Pastry' });
await K4.collection('days').doc(yesterday).collection('items').doc('c').set({ text: 'Milk', done: true, station: 'Larder' });
const g4 = async id => (await K4.collection('analysis').doc(id).get()).data();
const bare = x => { const o = Object.assign({}, x); delete o.generation; delete o.at; return JSON.stringify(o); };
const rA = await analyse(K4, { days: 20, at });
const rB = await analyse(K4, { days: 20, at: at + 10000 });
assert.deepEqual([rA.reused, rB.reused], [0, 4], 'The 4 days from 15 to 18 days ago are taken as published (the 2 before the first are skipped): ' + JSON.stringify([rA.reused, rB.reused]));
assert.ok(rB.reads <= rA.reads - 10, 'Taking them costs 1 read each, not 4 queries and their lines: ' + rA.reads + ' then ' + rB.reads);
const reusedRange = bare(await g4('range-30')), reusedBoard = bare(await g4('dashboard'));
const rC = await analyse(K4, { days: 20, at: at + 20000, full: true });
assert.deepEqual([rC.reused, bare(await g4('range-30')), bare(await g4('dashboard'))], [0, reusedRange, reusedBoard], 'A night with days taken as published publishes exactly what a full run does.');
await K4.collection('days').doc(d16).collection('items').doc('b').update({ text: 'Rolls' });
await analyse(K4, { days: 20, at: at + 30000 });
assert.equal(JSON.stringify(await g4('range-30')).includes('Rolls'), false, 'A change to an old day with no stamp waits for the full run.');
await K4.collection('config').doc('main').set({ pastEdit: { p: at + 35000, pDays: [d16], pPrev: 0, pFor: at + 35000 } }, { merge: true });
const rE = await analyse(K4, { days: 20, at: at + 40000 });
assert.deepEqual([rE.reused, JSON.stringify(await g4('range-30')).includes('Rolls')], [3, true], 'A fix that names its day has that day read again.');
await K4.collection('config').doc('main').set({ pastEdit: { x: at + 45000 } }, { merge: true });
assert.equal((await analyse(K4, { days: 20, at: at + 50000 })).reused, 0, 'A past transfer fix names no day, so every day is read.');
await K4.collection('references').doc('milk').set({ alias: 'Milk', label: 'Milk', recipeId: 'milk' });
assert.equal((await analyse(K4, { days: 20, at: at + 60000 })).reused, 0, 'A changed record link: every day is worked out again.');
assert.equal((await analyse(K4, { days: 20, at: at + 70000 })).reused, 4, 'The next night takes them as published again.');
await K4.collection('waste').doc(d17).collection('lines').doc('w1').set({ text: 'Brisket', amount: 2, unit: 'kg', reason: 'excess' });
await K4.collection('config').doc('main').set({ pastEdit: { w: at + 75000, wPrev: 0, wFor: at + 75000, wDays: [d17] } }, { merge: true });
const rW = await analyse(K4, { days: 20, at: at + 77000 });
assert.deepEqual([rW.reused, JSON.stringify(await g4('range-30')).includes('Brisket')], [3, true], 'A wastage fix that names its day has that day read again (7 Nov 2026).');
await K4.collection('config').doc('main').set({ pastEdit: { w: at + 78000 } }, { merge: true });
assert.equal((await analyse(K4, { days: 20, at: at + 79000 })).reused, 0, 'An older book\'s wastage stamp names no day: every day is read.');
await K4.collection('deliveries').doc('r1').set({ day: d17, receivedAt: at, supplier: 'Example supplier', chilled: 3 });
assert.equal((await analyse(K4, { days: 20, at: at + 80000 })).reused, 3, 'A delivery recorded for an old day: that day is read again.');
await db.recursiveDelete(K4);
console.log('PASS analysis worker attribution, dashboard counts, day digests, old-client re-ticks, reruns, corrections, atomic publication, read budget, generation retention, skipped empty days, named and swept cleanup, old days taken as published');
