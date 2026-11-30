import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import venues from './venues.cjs';

const venue = venues.venueById(process.env.VENUE);
venues.guard(venue, process.env.FIREBASE_SA, process.env.VENUE_PROJECT);
const file = gunzipSync(Buffer.from(process.env.KITCHENSNAP_WINDOWS_GZIP || '', 'base64'), { maxOutputLength: 1024 * 1024 });
const expected = '6dd11f01b69eb46929a23343bf381d33e1cc04b5452fe01cf214e3da81f34369';
if (createHash('sha256').update(file).digest('hex') !== expected) throw new Error('KitchenSnap checksum mismatch.');
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)), projectId: venue.firebase.projectId });
try {
  const ref = getFirestore(app).doc('adminDownloads/kitchenSnap');
  const encoded = file.toString('base64');
  const matches = snapshot => snapshot.exists && snapshot.get('file') === encoded;
  if (!matches(await ref.get())) {
    await ref.set({ file: encoded });
    if (!matches(await ref.get())) throw new Error('KitchenSnap verification failed.');
  }
  console.log('Verified the Windows download for ' + venue.name + '.');
} finally {
  await deleteApp(app);
}
