// Emulator check for the server reconciliation of stock ticks from older books.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import M from '../js/functions.js';
import { reconcileFunctionOrders } from './function-order-receipts.mjs';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Run on the Firestore emulator only.');
const app = initializeApp({ projectId: 'demo-fn-receipt-check' }, 'function-order-receipts-check');
const db = getFirestore(app);
const kitchen = db.collection('kitchens').doc('receipt-check-' + randomUUID());
const day = '2026-11-29';
const time = M.kat(day, M.hmMin('14:00'));
const placed = time - 60000;
const date = M.addDays(day, 4);
const stamp = day.replace(/-/g, '');
const bookingRef = fid => kitchen.collection('functions').doc(fid);
const rowRef = id => kitchen.collection('orders').doc(day).collection('lines').doc(id);
const receiptRef = fid => kitchen.collection('fnsent').doc('stock_' + fid + '_' + day);

function booking(fid, options = {}) {
  return {
    name: 'Booking ' + fid, status: 'confirmed', od: day, date, confAt: time - 3600000,
    lines: [{ rid: 'aussie-platter', name: 'Aussie Platter', unit: 'platter', qty: 2 }],
    ...options
  };
}

function row(f, fid, options = {}, prefix) {
  return {
    ...M.orderBody(f, fid, prefix), addedAt: time - 1800000, ordered: true,
    orderedAt: placed, orderedBy: 'Sam', orderedById: 'sam', deleted: false, ...options
  };
}

async function receipts() {
  const snap = await kitchen.collection('fnsent').get();
  return Object.fromEntries(snap.docs.map(doc => [doc.data().fid, doc.data()]));
}

try {
  const seed = db.batch();
  const fns = {
    club: booking('club'), 'club-20261129': booking('club-20261129'), changed: booking('changed'),
    correction: booking('correction'), updated: booking('updated'),
    cancelled: booking('cancelled', { status: 'cancelled' }),
    'next-order': booking('next-order', { od: M.addDays(day, 1) })
  };
  for (const [fid, f] of Object.entries(fns)) seed.set(bookingRef(fid), f);
  seed.set(rowRef('fn-club'), row(fns.club, 'club'));
  seed.set(rowRef('fn-club-20261129'), row(fns['club-20261129'], 'club-20261129', { ordered: false, orderedAt: 0 }));
  seed.set(rowRef('fn-changed'), row(fns.changed, 'changed', { qty: '1 platter' }));
  seed.set(rowRef('fn-correction'), row(fns.correction, 'correction'));
  const correctionId = 'fn-correction-' + stamp;
  seed.set(rowRef(correctionId), row(fns.correction, 'correction', { ordered: false, orderedAt: 0 }, 'Function stock changed'));
  seed.set(rowRef('fn-updated'), row(fns.updated, 'updated', { text: 'Old booking quantities' }));
  const updatedId = 'fn-updated-' + stamp;
  seed.set(rowRef(updatedId), row(fns.updated, 'updated', {}, 'Function stock changed'));
  seed.set(rowRef('fn-cancelled'), row(fns.cancelled, 'cancelled'));
  seed.set(rowRef('fn-next-order'), row(fns['next-order'], 'next-order'));
  await seed.commit();

  assert.equal(await reconcileFunctionOrders(kitchen, time), 2, 'only complete current bookings get receipts');
  const first = await receipts();
  assert.deepEqual(Object.keys(first).sort(), ['club', 'updated'],
    'the open overlapping ID, mismatched quantity, open correction and other bookings stay without a receipt');
  assert.deepEqual(first.club, {
    fid: 'club', date, day, ordered: true, stock: { 'aussie-platter': 2 },
    at: placed, line: 'fn-club', by: 'system'
  }, 'the old whole-booking tick becomes a narrow stock receipt with its original timestamp');
  assert.equal(first.updated.line, updatedId, 'an exact ordered correction can prove the revised booking');
  assert.equal(await reconcileFunctionOrders(kitchen, time + 1000), 0, 'running again changes nothing');
  assert.deepEqual(await receipts(), first, 'the saved receipts remain identical');

  await rowRef('fn-club').update({ ordered: false, orderedAt: 0, orderedBy: '', orderedById: '' });
  const undone = time + 2000;
  assert.equal(await reconcileFunctionOrders(kitchen, undone), 1, 'an Undo from an older book retracts the receipt');
  assert.deepEqual((await receiptRef('club').get()).data(), { ...first.club, ordered: false, at: undone });
  assert.equal(await reconcileFunctionOrders(kitchen, time + 3000), 0, 'repeating the run preserves the retraction');

  const reordered = time + 4000;
  await rowRef('fn-club').update({ ordered: true, orderedAt: reordered, orderedBy: 'Sam', orderedById: 'sam' });
  await rowRef(correctionId).update({ ordered: true, orderedAt: reordered, orderedBy: 'Sam', orderedById: 'sam' });
  const concurrent = await Promise.all([
    reconcileFunctionOrders(kitchen, reordered + 1000), reconcileFunctionOrders(kitchen, reordered + 1000)
  ]);
  assert.equal(concurrent[0] + concurrent[1], 2, 'overlapping runs update each newly completed booking only once');
  const resumed = await receipts();
  assert.deepEqual(resumed.club, { ...first.club, ordered: true, at: reordered }, 'a later order restores its confirmation');
  assert.equal(resumed.correction.ordered, true, 'checking the last open correction allows confirmation');
  assert.deepEqual(resumed.updated, first.updated, 'unrelated confirmations keep their original timestamp');
  assert.equal(await reconcileFunctionOrders(kitchen, reordered + 2000), 0, 'the final state is idempotent');
  console.log('Function order receipts verified on the emulator with older ticks, corrections, Undo and overlapping runs.');
} finally {
  await db.recursiveDelete(kitchen);
  await deleteApp(app);
}
