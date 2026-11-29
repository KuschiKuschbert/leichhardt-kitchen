// The Orders checklist survives rollover in one record per booking. All data here is synthetic.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, getDocs, query, documentId, where, setDoc, updateDoc, deleteDoc,
  writeBatch, runTransaction, setLogLevel } from 'firebase/firestore';
import { anonContext, dailySession, seedOwnerDevice } from './device-auth-fixtures.mjs';

setLogLevel('silent');
const prefix = 'kitchens/000000/';
const rules = readFileSync(process.env.RULES || new URL('../../firestore.rules', import.meta.url), 'utf8')
  .replaceAll('KITCHEN_PIN', '000000').replaceAll('OWNER_EMAIL', 'headchef@test.local')
  .replaceAll('PLATFORM_EMAIL', 'headchef@test.local').replaceAll('PLATFORM_ID', '');
// Move kitchen PIN stages a second copy of the destination match. Its source path stays on the old kitchen.
let staged = rules;
for (const [name, id] of [['fnorders', 'fid'], ['fnsent', 'sid']]) {
  const match = staged.match(new RegExp('^    match /kitchens/000000/' + name + '/\\{' + id + '\\} \\{[\\s\\S]*?^    \\}', 'm'))[0];
  const destination = match.replaceAll('kitchens/000000/', 'kitchens/8888/')
    .replace('documents/kitchens/8888/' + name + '/$(' + id + ')', 'documents/kitchens/000000/' + name + '/$(' + id + ')');
  staged = staged.replace(match, () => match + '\n' + destination);
}
const env = await initializeTestEnvironment({ projectId: 'demo-function-orders', firestore: { rules: staged } });
const phone = id => anonContext(env, id).firestore();
const order = (db, fid) => doc(db, prefix + 'fnorders/' + fid);
const put = (path, data) => env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), prefix + path), data));
const sample = { name: 'Party pies', u: 'pieces', read: true, ranged: false, n: 20, lo: 20, sig: '' };
const stamp = (fields = {}) => ({ rev: 1, by: 'head', at: Date.now(), coverage: { 'i_party%20pies%7Cpieces': sample }, ...fields });

try {
  await env.clearFirestore();
  const people = ['head', 'sous', 'staff', 'function'];
  await put('config/main', { staffIds: people, headId: 'head', sousIds: ['sous'], fnOnlyIds: ['function'] });
  for (const id of people) {
    await put('pinset/' + id, { at: 1 });
    await put('sessions/' + id, dailySession(id));
  }
  await seedOwnerDevice(env, { uid: 'owner', headId: 'head' });
  await put('sessions/expired', dailySession('head', { at: Date.now() - 86400000 }));
  for (const id of ['one', 'two', 'three', 'four', 'empty', 'large']) {
    await put('functions/' + id, { status: 'confirmed' });
  }
  await put('functions/draft', { status: 'draft' });
  await put('functions/removed', { status: 'confirmed', removed: true });
  await put('functions/cancelled', { status: 'cancelled' });
  const head = phone('head'), sous = phone('sous'), staff = phone('staff'), owner = phone('owner');
  const getOne = db => getDoc(order(db, 'one'));
  const getGroup = db => getDocs(query(collection(db, prefix + 'fnorders'), where(documentId(), 'in', ['one', 'two', 'absent'])));
  await assertSucceeds(getOne(staff));
  await assertSucceeds(getGroup(staff));
  for (const db of [phone('function'), phone('expired'), phone('no-pin'), env.unauthenticatedContext().firestore()]) {
    await assertFails(getOne(db));
    await assertFails(getGroup(db));
    await assertFails(setDoc(order(db, 'one'), stamp()));
  }
  await assertFails(setDoc(order(staff, 'one'), stamp({ by: 'staff' })));
  await assertFails(setDoc(order(sous, 'one'), stamp()));
  await assertFails(setDoc(order(owner, 'one'), stamp({ by: 'sous' })));
  for (const fid of ['missing', 'draft', 'removed', 'cancelled']) await assertFails(setDoc(order(head, fid), stamp()));

  // A shared tick includes four distinct bookings. Older clients continue to read and tick normal order rows.
  const ids = ['one', 'two', 'three', 'four'];
  const shared = writeBatch(head);
  for (const fid of ids) shared.set(order(head, fid), stamp());
  await assertSucceeds(shared.commit());
  assert.equal((await assertSucceeds(getGroup(staff))).size, 2);
  await assertSucceeds(updateDoc(order(sous, 'one'), { rev: 2, by: 'sous', coverage: {} }));
  await assertFails(updateDoc(order(head, 'one'), { rev: 2, by: 'head' }));
  await assertFails(updateDoc(order(head, 'one'), { rev: 4, by: 'head' }));
  await assertSucceeds(updateDoc(order(owner, 'one'), { rev: 3, by: 'head', coverage: { 'i_party%20pies%7Cpieces': sample } }));
  await assertFails(deleteDoc(order(owner, 'one')));

  const tooMany = Object.fromEntries(Array.from({ length: 257 }, (_, i) => ['i_component' + i, sample]));
  for (const invalid of [{ rev: 0 }, { rev: 2 }, { extra: true }, { at: 0 }, { at: 'today' },
    { at: Date.now() + 3600000 }, { coverage: [] }, { coverage: null }, { coverage: tooMany }]) {
    await assertFails(setDoc(order(head, 'large'), stamp(invalid)));
  }
  delete tooMany.i_component256;
  await assertSucceeds(setDoc(order(head, 'large'), stamp({ coverage: tooMany })));
  await assertSucceeds(setDoc(order(sous, 'empty'), stamp({ by: 'sous', coverage: {} })));

  // The client allows one item to complete up to eight bookings at once. Each last item also ticks its stock line.
  const day = new Date(Date.now() + 10 * 3600000).toISOString().slice(0, 10);
  const eight = Array.from({ length: 8 }, (_, i) => 'group-' + (i + 1));
  const tomorrow = new Date(Date.now() + 34 * 3600000).toISOString().slice(0, 10);
  const platters = Array.from({ length: 12 }, (_, i) => ({ rid: 'platter-' + i, qty: i + 1 }));
  const stock = Object.fromEntries(platters.map(l => [l.rid, l.qty]));
  const stockBody = fid => ({ text: ('Function stock: 🥳 ' + fid + ' ' + 'platter '.repeat(20)).slice(0, 120),
    qty: '78 platters', fn: fid, recipes: platters.map(l => l.rid), dupOk: true });
  const orderedAt = Date.now();
  const mark = (fid, x = {}) => ({ fid, day, date: tomorrow, line: 'fn-' + fid, at: orderedAt, by: 'sous',
    stock, ordered: true, ...x });
  const marker = (db, fid) => doc(db, prefix + 'fnsent/stock_' + fid + '_' + day);
  const refs = eight.map(fid => ({
    fid, booking: doc(sous, prefix + 'functions/' + fid),
    progress: order(sous, fid),
    line: doc(sous, prefix + 'orders/' + day + '/lines/fn-' + fid)
  }));
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore(), seed = writeBatch(db);
    for (const fid of eight) {
      seed.set(doc(db, prefix + 'functions/' + fid), { status: 'confirmed', od: day, date: tomorrow, lines: platters,
        effects: { order: stockBody(fid), restore: { ...stockBody(fid), text: 'Function restored, check the order: ' + fid } } });
      seed.set(doc(db, prefix + 'orders/' + day + '/lines/fn-' + fid), {
        ...stockBody(fid),
        addedBy: 'Head', addedById: 'head', addedAt: orderedAt - 1000, by: 'head', deleted: false
      });
    }
    await seed.commit();
  });
  await assertSucceeds(runTransaction(sous, async tx => {
    await Promise.all(refs.flatMap(r => {
      const stamp = day.replaceAll('-', ''), companions = ['-', '-r', '-x'].map(kind =>
        doc(sous, prefix + 'orders/' + day + '/lines/fn-' + r.fid + kind + stamp));
      return [r.booking, r.progress, r.line, ...companions].map(ref => tx.get(ref));
    }));
    for (const r of refs) {
      tx.set(r.progress, stamp({ by: 'sous' }));
      tx.set(marker(sous, r.fid), mark(r.fid));
      tx.update(r.line, { ordered: true, orderedAt, orderedBy: 'Sous', by: 'sous' });
    }
  }));
  assert.equal((await getDoc(refs[7].line)).data().ordered, true);

  const fid = eight[0], coordinator = phone('function'), ref = marker(sous, fid);
  assert.equal((await assertSucceeds(getDoc(marker(coordinator, fid)))).data().ordered, true);
  await assertFails(getDoc(doc(coordinator, prefix + 'orders/' + day + '/lines/fn-' + fid)));
  await assertFails(setDoc(marker(coordinator, fid), mark(fid, { by: 'function' })));
  await assertFails(setDoc(marker(staff, fid), mark(fid, { by: 'staff' })));
  await assertFails(setDoc(marker(owner, fid), mark(fid)));
  for (const fields of [{ at: orderedAt + 1 }, { by: 'head' }, { ordered: false }, { line: 'fn-other' }, { date: day },
    { stock: { ...stock, 'platter-11': 13 } }, { stock: { other: 2 } }, { extra: true }]) {
    await assertFails(setDoc(ref, mark(fid, fields)));
  }
  const undo = writeBatch(sous);
  undo.update(refs[0].line, { ordered: false, orderedBy: '', orderedAt: 0, by: 'sous' });
  undo.set(ref, mark(fid, { ordered: false }));
  await assertSucceeds(undo.commit());
  assert.equal((await getDoc(marker(coordinator, fid))).data().ordered, false);

  const suffix = day.replaceAll('-', ''), source = stockBody(fid);
  for (const [ending, text] of [['-' + suffix, source.text.replace('Function stock:', 'Function stock changed:').slice(0, 120)],
    ['-r' + suffix, 'Function restored, check the order: ' + fid]]) {
    const line = 'fn-' + fid + ending, path = 'orders/' + day + '/lines/' + line;
    const current = { ...source, text, ordered: true, addedAt: orderedAt - 5000, orderedAt };
    await put(path, current);
    await assertSucceeds(setDoc(ref, mark(fid, { line })));
    await put(path, { ...current, text: 'Past stock requirements' });
    await assertFails(setDoc(ref, mark(fid, { line })));
    await put(path, { ...current, addedAt: current.orderedAt + 1 });
    await assertFails(setDoc(ref, mark(fid, { line })));
    await assertSucceeds(setDoc(ref, mark(fid, { line, ordered: false })));
  }

  const original = { ...source, ordered: true, orderedAt };
  delete original.fn;
  await put('orders/' + day + '/lines/fn-' + fid, original);
  await assertSucceeds(setDoc(ref, mark(fid)));
  await put('orders/' + day + '/lines/fn-' + fid, { ...original, orderedAt: 0 });
  await assertFails(setDoc(ref, mark(fid)));
  await assertSucceeds(setDoc(ref, mark(fid, { ordered: false })));

  await put('orders/' + day + '/lines/fn-' + fid, { ...original, fn: fid });
  for (const field of ['confAt', 'canAt', 'stockAt']) {
    const booking = (await getDoc(refs[0].booking)).data();
    await put('functions/' + fid, { ...booking, [field]: orderedAt + 1 });
    await assertFails(setDoc(ref, mark(fid)));
    await assertSucceeds(setDoc(ref, mark(fid, { ordered: false })));
    await put('functions/' + fid, booking);
  }

  const oldMarker = (await getDoc(ref)).data(), copiedMarker = db => doc(db, 'kitchens/8888/fnsent/stock_' + fid + '_' + day);
  await assertFails(setDoc(copiedMarker(sous), oldMarker));
  await assertFails(setDoc(copiedMarker(owner), { ...oldMarker, ordered: true }));
  await assertSucceeds(setDoc(copiedMarker(owner), oldMarker));
  await assertSucceeds(setDoc(copiedMarker(owner), oldMarker));

  // One booking being cancelled before a shared update invalidates the whole operation.
  await put('functions/four', { status: 'cancelled' });
  const stale = writeBatch(sous);
  stale.update(order(sous, 'two'), { rev: 2, by: 'sous', coverage: {} });
  stale.update(order(sous, 'four'), { rev: 2, by: 'sous', coverage: {} });
  await assertFails(stale.commit());
  assert.equal((await getDoc(order(staff, 'two'))).data().rev, 1);
  assert.equal((await getDoc(order(staff, 'four'))).data().rev, 1);
  // A verified owner's move preserves another chef's attribution and revision even on a cancelled booking.
  // The normal published PIN cannot use this route to replace its own progress.
  const historical = stamp({ by: 'sous', rev: 7 });
  await put('fnorders/past', historical);
  const moved = db => doc(db, 'kitchens/8888/fnorders/past');
  await assertFails(setDoc(order(owner, 'past'), historical));
  await assertFails(setDoc(moved(owner), historical)); // destination booking must already have been copied
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'kitchens/8888/functions/past'), { status: 'cancelled' }));
  await assertFails(setDoc(moved(sous), historical));
  await assertFails(setDoc(moved(owner), { ...historical, coverage: {} }));
  await assertSucceeds(setDoc(moved(owner), historical));
  await assertSucceeds(setDoc(moved(owner), historical)); // interrupted PIN copy retried
  await put('fnorders/past', { ...historical, rev: 8 });
  await assertFails(setDoc(moved(owner), { ...historical, rev: 8 })); // existing destination differs
  assert.deepEqual((await getDoc(moved(owner))).data(), historical);
  console.log('PASS function order progress: kitchen reads, confirmed bookings, chef identity, revision, size, atomic completion and source-verified PIN copy.');
} finally {
  await env.cleanup();
}
