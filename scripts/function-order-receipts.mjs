// Older installed books only tick the dated order row. Carry those ticks and their Undo into the Functions feed.
// A quiet run reads one query. With due bookings, read their order rows, rolled notices and receipts in bounded pages.
import { cert, initializeApp } from 'firebase-admin/app';
import { FieldPath, getFirestore } from 'firebase-admin/firestore';
import { pathToFileURL } from 'node:url';
import M from '../js/functions.js';
import venues from './venues.cjs';

const pageSize = 64;
export async function reconcileFunctionOrders(kitchen, time) {
  const day = M.kday(time), id = FieldPath.documentId();
  const due = kitchen.collection('functions').where('od', '==', day).orderBy(id).limit(pageSize);
  const lines = kitchen.collection('orders').doc(day).collection('lines');
  let cursor = null, count = 0;
  do {
    const result = await kitchen.firestore.runTransaction(async tx => {
      const page = await tx.get(cursor ? due.startAfter(cursor) : due);
      const active = page.docs.filter(doc => {
        const f = doc.data();
        return f.status === 'confirmed' && !f.removed && f.date > day;
      });
      const next = page.size === pageSize ? page.docs[page.size - 1].id : null;
      if (!active.length) return { next, changed: 0 };
      const first = active[0].id, last = active.at(-1).id;
      const stockLines = prefix => tx.get(lines.where(id, '>=', prefix + first).where(id, '<=', prefix + last + '\uf8ff'));
      const refs = active.map(doc => kitchen.collection('fnsent').doc('stock_' + doc.id + '_' + day));
      const [direct, rolled, receipts] = await Promise.all([
        stockLines('fn-'), stockLines('r' + day.replace(/-/g, '') + '-fn-'), tx.getAll(...refs)
      ]);
      const rows = direct.docs.concat(rolled.docs).map(doc => ({ ...doc.data(), date: day, id: doc.id }));
      let changed = 0;
      active.forEach((doc, i) => {
        const f = { ...doc.data(), id: doc.id };
        const related = rows.filter(x => !x.deleted && M.lineOf(x, 'o', f.id));
        const confirmedAfter = Math.max(f.stockAt || 0, f.canAt || 0, f.confAt || 0);
        const proof = related.find(x => M.orderProofLine(f, f.id, x, day) && x.orderedAt >= confirmedAfter);
        const old = receipts[i].data();
        const complete = proof && related.every(x => x.ordered === true && Number.isFinite(x.orderedAt) &&
          x.orderedAt > 0 && x.orderedAt >= (x.addedAt || 0));
        if (complete) {
          if (old?.line === proof.id && M.stockConfirmed(f, old)) return;
          tx.set(refs[i], { fid: f.id, day, date: f.date, ordered: true, stock: M.orderStock(f),
            at: proof.orderedAt, line: proof.id, by: 'system' });
        } else {
          if (!old?.ordered) return;
          tx.update(refs[i], { ordered: false, at: time, by: 'system' });
        }
        changed++;
      });
      return { next, changed };
    });
    cursor = result.next;
    count += result.changed;
  } while (cursor);
  return count;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const pin = process.env.KITCHEN_PIN || '';
    if (!/^\d{4,6}$/.test(pin) || process.env.FIRESTORE_EMULATOR_HOST) throw new Error();
    const venue = venues.venueById(process.env.VENUE);
    const projectId = venues.guard(venue, process.env.FIREBASE_SA, process.env.VENUE_PROJECT);
    const app = initializeApp({ projectId, credential: cert(JSON.parse(process.env.FIREBASE_SA)) });
    const count = await reconcileFunctionOrders(getFirestore(app).collection('kitchens').doc(pin), Date.now());
    console.log('Function order reminders updated: ' + count);
  } catch {
    console.error('Could not reconcile function order reminders.');
    process.exitCode = 1;
  }
}
