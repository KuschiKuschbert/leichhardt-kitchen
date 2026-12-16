import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { analyse } from './analysis.mjs';
import { writeCarry } from './cleaning-carry.mjs';
const pin = process.env.KITCHEN_PIN || '';
if (!/^\d{4}$/.test(pin)) throw new Error('Missing kitchen configuration');
if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
else { const sa = JSON.parse(process.env.FIREBASE_SA || '{}'); initializeApp({ credential: cert(sa), projectId: sa.project_id }); }
const K = getFirestore().collection('kitchens').doc(pin);
try {
  const result = await analyse(K);
  console.log('Analysis complete: ' + result.days + ' days; ' + result.reads + ' reads; ' + (result.full ? 'every day read (full run)' : result.reused + ' older days taken as published') + '; cleanup ' + result.cleanup + '; day digests: ' + result.digests.written + ' written, ' + result.digests.deleted + ' removed; team: ' + result.team.days + ' days with shifts worked.');
} catch (e) {
  // Error messages can contain document paths or typed text. Neither belongs in public Actions logs.
  await K.collection('analysis').doc('health').set({ at: Date.now(), status: 'failed' }).catch(() => {});
  console.error('Analysis failed. Previous published summaries remain available.'); process.exitCode = 1;
}
// Cleaning: today's carried list (16 Dec 2026, scripts/cleaning-carry.mjs). Its own try: it never stops the analysis
// and the analysis never stops it. A failure writes nothing, so the page reads the list as not known yet. It warns and
// does not turn the night red: the Night watch would start the whole learning job again (reviewer, 16 Dec 2026).
// Keep this order: analyse() reads each counted day's carried list for Records' late cleans before writeCarry()
// deletes the oldest (15 to 21 days back). Swapped, the oldest day would lose its late cleans.
try {
  const carry = await writeCarry(K);
  console.log(carry.written ? 'Cleaning carried list: ' + carry.carried + ' carried; ' + carry.reads + ' reads.' : 'Cleaning carried list: not written (' + carry.skipped + ').');
} catch (e) {
  console.log('::warning::Cleaning carried list failed. Nothing written; a carried job cannot be ticked until the next run.');
}
