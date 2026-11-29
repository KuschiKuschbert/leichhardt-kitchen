// The timer also runs while the book is closed. Public logs contain counts only.
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import venues from './venues.cjs';
import { updatePrepChart } from './prep-chart.mjs';

try {
  const venue = venues.venueById(process.env.VENUE);
  const pin = process.env.KITCHEN_PIN || '';
  if (!venue.prepChart || !/^\d{4,6}$/.test(pin)) throw new Error('Missing matcher configuration');
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  let app;
  if (emulator) {
    const projectId = process.env.GCLOUD_PROJECT || '';
    if (!projectId.startsWith('demo-')) throw new Error('Use a demo emulator project');
    app = initializeApp({ projectId });
  } else {
    const credentials = process.env.FIREBASE_SA;
    const projectId = venues.guard(venue, credentials, process.env.VENUE_PROJECT);
    app = initializeApp({ projectId, credential: cert(JSON.parse(credentials)) });
  }
  const kitchen = getFirestore(app).collection('kitchens').doc(pin);
  const report = await updatePrepChart(kitchen, Date.now());
  console.log(report.updated ? 'Prep categories checked for ' + report.count + ' lines.' : 'Prep categories already checked this hour.');
} catch {
  console.error('Prep category matching failed. The last complete report is retained.');
  process.exitCode = 1;
}
