// Emulator check for scripts/season-recap.mjs (Your season, 1 Dec 2026). Made-up kitchen, made-up cooks and lines.
// Proves: a tick from before the cook was named on shared screens never counts as theirs (the signed-in chef gets no
// credit for it); preparedById wins over doneById; a dish known before the counting date is not "new to you"; thin
// panels are hidden; deleted and open lines and lines after the season do not count; a cancelled or removed function
// is not the biggest; only a function's name, guests and day are kept; a preview writes nothing; saving writes one
// private record per cook and one for the kitchen; a second run writes the same and keeps the head chef's line and
// the cook's seen stamp; the log names nobody.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { checkSaved, readSeason, countSeason, writeSeason, summary, seasonLine, SEASON, ATTR_FROM, UNTIL_MS } from './season-recap.mjs';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Run on the Firestore emulator only.');
const app = initializeApp({ projectId: 'demo-test' }, 'season-recap-check');
const db = getFirestore(app), K = db.collection('kitchens').doc('535353'), put = (p, v) => db.doc(K.path + '/' + p).set(v);
const line = (id, x) => Object.assign({ text: id, qty: '1', station: 'Larder', done: true, deleted: false, doneAt: 1 }, x);
let n = 0; const day = (d, items) => Promise.all(items.map(x => put(`days/${d}/items/i${n++}`, x)));

await put('config/main', { people: [{ id: 'chef', name: 'Chef X', active: true }, { id: 'cook', name: 'Cook Y', active: true }, { id: 'newb', name: 'New Z', active: true },
  { id: 'gone', name: 'Gone', active: false }, { id: 'fnc', name: 'Fn', active: true }], staffIds: ['chef', 'cook', 'newb', 'fnc'], fnOnlyIds: ['fnc'] });
// October, before the cook was named: a shared screen credited the signed-in chef with the cook's onions
await day('2026-10-10', Array.from({ length: 8 }, () => line('Pickled onion', { recipe: 'onion', doneById: 'chef' })).concat([line('Brisket rub', { recipe: 'rub', doneById: 'cook', station: 'Grill' })]));
// November on: the cook is named (preparedById) while the chef is signed in (doneById)
const nov = [];
for (let i = 0; i < 6; i++) nov.push(line('Pickled onion', { recipe: 'onion', doneById: 'chef', preparedById: 'cook' }));
for (const r of ['rub', 'mash', 'slaw', 'jus']) nov.push(line(r, { recipe: r, doneById: 'cook', station: 'Grill' }));
nov.push(line('Not ticked', { recipe: 'x', done: false, doneById: 'cook' }), line('Deleted', { recipe: 'y', deleted: true, doneById: 'cook' }));
nov.push(line('Chef dish', { recipe: 'chefdish', doneById: 'chef' }), line('New one', { recipe: 'n1', doneById: 'newb' }));
await day('2026-11-20', nov);
await day('2026-12-30', Array.from({ length: 40 }, () => line('After the season', { recipe: 'late', doneById: 'cook' })));
await put('functions/f1', { name: 'Smith 60th', guests: 60, date: '2026-11-20', status: 'confirmed', contact: { phone: '0400 000 000' }, notes: 'private' });
await put('functions/f2', { name: 'Cancelled big', guests: 300, date: '2026-11-21', status: 'cancelled' });
await put('functions/f3', { name: 'Removed big', guests: 200, date: '2026-11-22', status: 'confirmed', removed: true });
await put('deliveries/d1', { day: '2026-11-20' }); await put('deliveries/d2', { day: '2026-12-30' });

const data = await readSeason(K);
const r = countSeason(data);
assert.equal(ATTR_FROM, '2026-11-05');
// kitchen
assert.equal(r.kitchen.from, '2026-10-10');
assert.equal(r.kitchen.lines, 9 + 12, 'done, undeleted lines in the season only');
assert.deepEqual(r.kitchen.busiest, { day: '2026-11-20', lines: 12 });
assert.deepEqual(r.kitchen.dish, { name: 'Pickled onion', n: 14 });
assert.deepEqual(r.kitchen.fn, { name: 'Smith 60th', guests: 60, day: '2026-11-20' }, 'cancelled and removed functions are not the biggest; only name, guests, day');
assert.equal(r.kitchen.functions, 1);
assert.equal(r.kitchen.deliveries, 1, 'deliveries after the season are not counted');
// people: active, on the list, not functions only
assert.deepEqual(Object.keys(r.people).sort(), ['chef', 'cook', 'newb']);
// the cook gets the onions they made from November (6), never the October ones the chef was credited with
assert.deepEqual(r.people.cook.mine, { name: 'Pickled onion', n: 6 });
assert.equal(r.people.chef.mine, null, 'the signed-in chef gets no credit for the cook\'s onions');
// new to you: rub was known in October, so only mash, slaw, jus and onion count (onion was the chef's in October, not the cook's)
assert.deepEqual(r.people.cook.firsts, { n: 4, names: ['Pickled onion', 'mash', 'slaw', 'jus'] });
assert.deepEqual(r.people.cook.sections, { names: ['Larder', 'Grill'], fresh: ['Larder'] }, 'Grill was the cook\'s in October');
// the line signed Chef, from the cook's own panels only (two facts at most), and a plain thank you when every panel is thin
assert.equal(r.people.cook.note, 'Cook Y, you made the pickled onion 6 times and learnt 4 new recipes this season. Thanks for all your work.');
assert.equal(r.people.newb.note, 'New Z, thanks for everything you put into this season.');
assert.equal(seasonLine('Sam', { mine: null, firsts: null, sections: { names: ['Grill', 'Larder'], fresh: ['Grill', 'Larder'] } }), 'Sam, you worked Grill and Larder for the first time this season. Thanks for all your work.');
assert.equal(seasonLine('', { mine: null, firsts: null, sections: null }), 'Thanks for everything you put into this season.');
for (const x of Object.values(r.people)) assert.ok(!/\u2014/.test(x.note), 'no em dash');
// thin panels are hidden
assert.equal(r.people.newb.mine, null); assert.equal(r.people.newb.firsts, null); assert.equal(r.people.newb.sections, null);
assert.equal(r.people.chef.sections, null);
// the log names nobody
const log = summary(r, data.reads);
for (const s of ['Chef X', 'Cook Y', 'New Z', 'chef', 'cook', 'newb', 'Smith', 'onion', 'Pickled']) assert.ok(!log.includes(s), 'the log must not say ' + s);
assert.ok(/Reads: about \d+/.test(log));
// a preview writes nothing
assert.equal((await K.collection('recap').get()).size, 0);
// saving: one record per cook and one for the kitchen; until is the end of 7 May
assert.equal(await writeSeason(K, r, Timestamp), 4);
const k = (await K.collection('recap').doc(SEASON + '_kitchen').get()).data();
assert.equal(k.until.toMillis(), UNTIL_MS); assert.equal(k.fn.name, 'Smith 60th'); assert.equal(k.fn.contact, undefined);
const cook1 = (await K.collection('recap').doc(SEASON + '_cook').get()).data();
assert.deepEqual(cook1.mine, { name: 'Pickled onion', n: 6 });
// the cook opens their story
await K.collection('recap').doc(SEASON + '_cook').update({ seenAt: 3 });
// a second run writes the same panels and line, and keeps the seen stamp
await writeSeason(K, countSeason(await readSeason(K)), Timestamp);
const cook2 = (await K.collection('recap').doc(SEASON + '_cook').get()).data();
assert.deepEqual({ ...cook2, at: 0, seenAt: 0 }, { ...cook1, at: 0, seenAt: 0 });
assert.equal(cook2.note, cook1.note);
assert.equal(cook2.seenAt, 3, 'a re-run keeps the cook\'s seen stamp');
// --check says who is missing by count and by role, names nobody and writes nothing
await K.collection('config').doc('main').update({ headId: 'chef' });
const seen = await checkSaved(K, UNTIL_MS - 1);
assert.equal(seen, 'On the list: 3. With an open recap: 3. Opened by the person: 1.\nHead chef: set yes, in the count yes, recap saved yes, open to them yes.\nKitchen\'s recap: saved yes, open yes.');
for (const s of ['Chef X', 'Cook Y', 'New Z', 'newb']) assert.ok(!seen.includes(s), 'the check must not say ' + s);
await K.collection('recap').doc(SEASON + '_chef').delete();
assert.match(await checkSaved(K, UNTIL_MS - 1), /With an open recap: 2\..*\nHead chef: set yes, in the count yes, recap saved no, open to them no\./);
assert.equal((await K.collection('recap').get()).size, 3, 'the check writes nothing');
console.log('Season recap check: passed.');
process.exit(0);
