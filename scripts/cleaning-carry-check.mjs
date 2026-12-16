// The 03:00 carried list on the Firestore emulator (scripts/cleaning-carry.mjs; docs/cleaning-schedule.md, A missed
// weekly or monthly job stays due): what it reads and writes, the first night, a kitchen where only chefs use Cleaning, Unable to complete and a failed run.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { writeCarry } from './cleaning-carry.mjs';
import { at } from './records-core.mjs';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Emulator required');
initializeApp({ projectId: 'demo-carry' });
const db = getFirestore(), K = db.collection('kitchens').doc('0000');
await db.recursiveDelete(K);
const WED = '2026-12-16', when = at(WED, 180), OPEN = 253402178400000; // 03:00 on Wednesday 16 December
const plan = { template: '', method: '', responsibility: '', checks: ['Clean'], timing: 'daily', verification: false, verifiers: [], review: '' };
const job = (id, o = {}) => ({ root: id, text: id, from: at('2026-11-01'), until: OPEN, dows: [1], plan, ...o });
const carry = async day => { const s = await K.collection('cleaningCarry').doc(day).get(); return s.exists ? s.data() : null; };
// the first night: the carry starts today, so a job missed on Monday, before it started, is not carried; the list is
// still written, empty. Cleaning is off for the team (only chefs use it) and Records never started counting: it runs anyway
await K.collection('config').doc('main').set({ staffSee: { cleaning: false } });
await K.collection('cleaningTasks').doc('wk').set(job('wk'));
let r = await writeCarry(K, { at: when });
assert.deepEqual([r.written, (await carry(WED)).c, (await K.collection('analysis').doc('carry').get()).data().from], [true, {}, WED], 'first night: an empty list is written and the carry starts today');
// a later night: started before Monday, chefs only (no cleanFrom: Records counts nothing yet, owner 17 Dec 2026). Monday
// jobs: one missed, one done, one done late on Tuesday, one Unable to complete on Monday and one on Tuesday; an edited one
await K.collection('analysis').doc('carry').set({ v: 1, from: '2026-12-01', at: when });
for (const id of ['done', 'late', 'nope', 'nope2']) await K.collection('cleaningTasks').doc(id).set(job(id));
await K.collection('cleaningTasks').doc('ed-1').set(job('ed-1', { root: 'ed', until: at('2026-12-16'), next: 'ed-2' }));
await K.collection('cleaningTasks').doc('ed-2').set(job('ed-2', { root: 'ed', from: at('2026-12-16'), prev: 'ed-1' }));
const tick = (task, day) => ({ day, task, version: 1, done: true, doneAt: at(day, 600), doneById: 'ann', doneBy: 'Ann', workerId: 'ann', worker: 'Ann', by: 'ann', flow: { slot: 'daily', kind: 'daily', status: 'complete', checked: ['Clean'], note: '', verifiedBy: '', verifiedAt: 0 } });
await K.collection('cleaningDone').doc('2026-12-14_done__daily').set(tick('done', '2026-12-14'));
await K.collection('cleaningDone').doc('2026-12-15_late__daily').set(tick('late', '2026-12-15'));
const unable = (task, day) => ({ ...tick(task, day), done: false, flow: { slot: 'daily', kind: 'daily', status: 'blocked', checked: [], note: 'Fryer on', verifiedBy: '', verifiedAt: 0 } });
await K.collection('cleaningDone').doc('2026-12-14_nope__daily').set(unable('nope', '2026-12-14'));
await K.collection('cleaningDone').doc('2026-12-15_nope2__daily').set(unable('nope2', '2026-12-15'));
for (const d of ['2026-12-01', '2026-11-25', '2026-11-24']) await K.collection('cleaningCarry').doc(d).set({ day: d, c: {}, at: 0 });
r = await writeCarry(K, { at: when });
const list = await carry(WED);
assert.deepEqual([list.day, list.c, list.at], [WED, { wk: '2026-12-14', 'ed-2': '2026-12-14' }, when], 'missed on Monday: carried since Monday, the edited job under today\'s revision; done, done late and Unable to complete on its turn or later: not carried');
assert.deepEqual([await carry('2026-12-01'), await carry('2026-11-25'), (await carry('2026-11-24')).day], [null, null, '2026-11-24'], 'the lists from 15 to 21 days back are deleted by name; older ones are left (a week each night covers a skipped night)');
// 1 start read, 7 revisions, 6 turns, then Tuesday for the 4 not finished on Monday
assert.equal(r.reads, 1 + 7 + 6 + 4, 'reads: ' + r.reads);
// a failed run writes nothing: yesterday's list stays as it was, and today has none
await K.collection('cleaningCarry').doc(WED).delete();
await assert.rejects(writeCarry(K, { at: when, maxRefs: 9 }), /carry-too-many-reads/);
assert.equal(await carry(WED), null, 'a failed run writes no list, so the page reads it as not known yet');
console.log('Cleaning carried list emulator checks passed.');
