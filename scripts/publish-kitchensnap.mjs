import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { unpackKitchenSnap } from './kitchensnap-file.mjs';
import venues from './venues.cjs';

const venue = venues.venueById(process.env.VENUE);
venues.guard(venue, process.env.FIREBASE_SA, process.env.VENUE_PROJECT);
const { file, version } = unpackKitchenSnap(process.env.KITCHENSNAP_WINDOWS_GZIP, process.env.KITCHENSNAP_WINDOWS_GZIP_2);
const app = initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)), projectId: venue.firebase.projectId });
try {
  const ref = getFirestore(app).doc('adminDownloads/kitchenSnap');
  const encoded = file.toString('base64');
  const matches = snapshot => snapshot.exists && snapshot.get('file') === encoded;
  if (!matches(await ref.get())) {
    await ref.set({ file: encoded });
    if (!matches(await ref.get())) throw new Error('KitchenSnap verification failed.');
  }
  console.log('Verified the Windows download (KitchenSnap ' + version + ') for ' + venue.name + '.');
} finally {
  await deleteApp(app);
}
