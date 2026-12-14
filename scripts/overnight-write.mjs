/*
  The overnight check's writer (14 Dec 2026, scripts/overnight-check.cjs, .github/workflows/overnight-check.yml, job
  Write). Takes the look's answer (LOOK, JSON: { <venue>: { jobs } }) for this job's venue (VENUE), checks its shape
  with checkJobs() and saves kitchens/<KITCHEN_PIN>/analysis/jobs whole: { v: 1, at, jobs }. A set, never a merge, so no
  old field stays. 0 reads, 1 write a run. Never touches analysis/health. Refuses (exit 1, nothing written) when this
  venue has no answer or the answer is the wrong shape: an old record growing old is honest, a blank one is not.
  Needs FIREBASE_SA (a service account key, JSON) and KITCHEN_PIN. Nothing secret is printed.
  For a test run against the Firestore emulator: FIRESTORE_EMULATOR_HOST=127.0.0.1:8089 KITCHEN_PIN=0000 VENUE=leichhardt LOOK='{...}' node overnight-write.mjs
*/
import { createRequire } from 'module';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
const { checkJobs } = createRequire(import.meta.url)('./overnight-check.cjs');

const pin = process.env.KITCHEN_PIN || '';
if (!/^\d{4}$/.test(pin)) { console.error('KITCHEN_PIN is missing or not 4 digits. Nothing was written.'); process.exit(1); }
const venue = process.env.VENUE || '';
let jobs;
try {
  const look = JSON.parse(process.env.LOOK || '');
  const mine = look && typeof look === 'object' ? look[venue] : null;
  if (!mine || typeof mine !== 'object') throw new Error('The look has no answer for this venue.');
  jobs = checkJobs(mine.jobs);
} catch (e) {
  console.error('The overnight check\'s answer for ' + venue.slice(0, 40) + ' could not be used (' + (e instanceof SyntaxError ? 'not JSON' : e.message.replace(/\.$/, '')) + '). Nothing was written.');
  process.exit(1);
}

if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
else {
  let sa;
  try { sa = JSON.parse(process.env.FIREBASE_SA || ''); } catch (e) { console.error('FIREBASE_SA is missing or not JSON. Nothing was written.'); process.exit(1); }
  initializeApp({ credential: cert(sa), projectId: sa.project_id });
}
try {
  await getFirestore().collection('kitchens').doc(pin).collection('analysis').doc('jobs').set({ v: 1, at: Date.now(), jobs });
  console.log('Saved: ' + Object.keys(jobs).map(k => k + ' ' + jobs[k].st).join(', ') + '.');
} catch (e) {
  // Error messages can hold document paths. Neither belongs in public Actions logs.
  console.error('The record could not be saved. The Inbox keeps the last one, and says when it grows old.');
  process.exitCode = 1;
}
