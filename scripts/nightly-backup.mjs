/*
  Nightly backup for the Kitchen Book. Run by .github/workflows/nightly-backup.yml at 03:30 kitchen time.

  Reads what the Backup button in the admin panel reads (js/prep.js, exportAll) and writes it as one JSON file in the
  same shape: config (people), prep lines, order lines, wastage and reviews, and transfers between venues (23 Oct 2026)
  for the last BACKUP_DAYS days (45), every shift ping with who has seen it, every meeting minutes with earlier versions
  and sign-offs, what the prep and order lists have learned, the learning log, the chef to-do list, tallies, sections,
  empty searches, card opens, the guides' words and small pictures, the recipes the head chef changed or added in the
  book with their earlier versions, shared protected words and immutable proofreader history, canonical Operandio cooling
  state and shared recording confirmations, who has set a PIN, and (14 Dec 2026) KBSnap's cover numbers with the head
  chef's fixes to them, Chef looked and each station's night close within the same day window.
  Cleaning includes every schedule revision, occurrence states and immutable actions within the selected day window.
  People's PIN fingerprints and the guides' page pictures are left out, like the button.
  The workflow then encrypts the file with the BACKUP_KEY secret and keeps it as a GitHub artifact for 90 days.

  Needs FIREBASE_SA (a service account key, JSON) and KITCHEN_PIN. Nothing secret is printed: the log says how many
  records were read. Reads only; nothing is written to the book.
  For a test run against the Firestore emulator: FIRESTORE_EMULATOR_HOST=127.0.0.1:8089 KITCHEN_PIN=0000 node nightly-backup.mjs out.json

  Plan B 4.2 (7 Nov 2026, docs/firestore-usage.md): PREV_BACKUP is last night's backup, decrypted by the workflow into
  the runner's temporary folder. The prep, order, wastage, review and transfer days older than REUSE_DAYS are taken from
  it instead of read again (5 queries and their lines a day), unless a past-day fix names the day (config/main.pastEdit,
  read as pastChanged() reads it on the phones). Every file is still the whole window. Every day is read on Sundays
  (kitchen time), without a usable earlier file (missing, unreadable, more than 36 hours old, or of another project or
  from before files named their project, 19 Nov 2026), after a past transfer fix
  (its stamp names no day) or a stamp that cannot tell. A past prep, order or wastage fix names its days (wDays since 7
  Nov 2026), so it is in the next night's backup. BACKUP_NOW (milliseconds) sets the time for the emulator check only.
*/
import { initializeApp, cert } from 'firebase-admin/app';
import Expiry from '../js/food-expiry.js';
import { getFirestore } from 'firebase-admin/firestore';
import { writeFileSync, readFileSync } from 'fs';

const PIN = process.env.KITCHEN_PIN || '';
const DAYS = +(process.env.BACKUP_DAYS || 45);
const OUT = process.argv[2] || 'backup.json';
const ZONE = 10 * 3600000; // Queensland: UTC+10, no daylight saving
if (!/^\d{4}$/.test(PIN)) { console.error('KITCHEN_PIN is missing or not 4 digits.'); process.exit(1); }

// The project this backup is of (19 Nov 2026, docs/venues.md): written into the file, and last night's file is only
// reused when it names the same project, so one venue's backup is never built from another venue's days.
let PROJECT;
if (process.env.FIRESTORE_EMULATOR_HOST) { PROJECT = process.env.GCLOUD_PROJECT || 'demo-test'; initializeApp({ projectId: PROJECT }); }
else {
  let sa;
  try { sa = JSON.parse(process.env.FIREBASE_SA || ''); } catch (e) { console.error('FIREBASE_SA is missing or not JSON.'); process.exit(1); }
  PROJECT = sa.project_id;
  initializeApp({ credential: cert(sa), projectId: sa.project_id });
}
const db = getFirestore();
const K = db.collection('kitchens').doc(PIN);

const pad = n => (n < 10 ? '0' : '') + n;
function kitchenDay(ms) { const d = new Date(ms + ZONE); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
function shift(day, n) { const [y, m, d] = day.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
// Firestore timestamps become milliseconds, like the phones store them
function plain(x) {
  if (x && typeof x.toMillis === 'function') return x.toMillis();
  if (Array.isArray(x)) return x.map(plain);
  if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x)) o[k] = plain(x[k]); return o; }
  return x;
}
const grab = sn => sn.docs.map(d => Object.assign(plain(d.data()), { id: d.id }));
const all = name => K.collection(name).get().then(grab);
async function subs(list, top, name) {
  const into = {};
  for (const x of list) { const r = grab(await K.collection(top).doc(x.id).collection(name).get()); if (r.length) into[x.id] = r; }
  return into;
}

const NOW = process.env.FIRESTORE_EMULATOR_HOST && +process.env.BACKUP_NOW > 0 ? +process.env.BACKUP_NOW : Date.now();
const today = kitchenDay(NOW);
const out = { exportedAt: new Date(NOW).toISOString(), by: 'nightly backup', project: PROJECT, days: {}, orders: {}, waste: {}, wasteReviews: {}, transfers: {} };
let reads = 0;
const cfg = await K.collection('config').doc('main').get(); reads++;
out.config = cfg.exists ? plain(cfg.data()) : null;
// Nightly cooling costs two named document reads, including missing records or runs older than the date window.
// Preserve exact Timestamp components: recovery must retain deadlines and each staff recording confirmation.
const coolingRecords = await db.getAll(K.collection('cooling').doc('current'), K.collection('cooling').doc('recorded')); reads += 2;
for (const [index, section] of ['coolingCurrent', 'coolingRecorded'].entries()) {
  out[section] = null;
  if (!coolingRecords[index].exists) continue;
  const current = coolingRecords[index].data();
  out[section] = plain(current);
  for (const field of ['firstAt', 'secondAt']) if (current[field] && typeof current[field].toMillis === 'function') {
    out[section][field] = { seconds: current[field].seconds, nanoseconds: current[field].nanoseconds };
  }
}
// KBSnap's cover numbers (14 Dec 2026, docs/kbsnap.md). Two named document reads, each null when absent.
// kbsnap/fixes is typed by the head chef (corrected numbers, released records, the team's lines on or off): nothing
// can rebuild it. kbsnap/days holds about 400 days, but the night job reads only the last 8 days of mail and lays them
// over the record it finds, so a lost record keeps only a week. kbsnap/team and kbsnap/cheer are left out: the night
// job writes both again from days, fixes and the team plans (all in this file), and a missing cheer announces nothing old.
const kbsnapRecords = await db.getAll(K.collection('kbsnap').doc('days'), K.collection('kbsnap').doc('fixes')); reads += 2;
out.kbsnapDays = kbsnapRecords[0].exists ? plain(kbsnapRecords[0].data()) : null;
out.kbsnapFixes = kbsnapRecords[1].exists ? plain(kbsnapRecords[1].data()) : null;
// Nightly only: one query per collection, including every immutable proofreader event (one read per event).
for (const name of ['activity', 'sections', 'learned', 'ordlearned', 'learnlog', 'summary', 'analysis', 'analysisDaily', 'references', 'training', 'proofHistory', 'dashwatch', 'misses', 'views', 'guides', 'mail', 'mailstat', 'drinks', 'shifts', 'daily', 'todos', 'team', 'cutdone', 'transferOpen']) { out[name] = await all(name); reads += out[name].length; }
// All prep standards, including archived records. Always current, independent of the dated window and reuse.
out.prepStandards = await all('prepStandards'); reads += Math.max(1, out.prepStandards.length);
// Every open tub, even a frozen batch from months ago, plus every outcome recorded during the window.
// Two single-field queries avoid repeatedly reading older terminal history. An open tub can appear in both.
const expiryFrom = shift(today, -(DAYS - 1));
const expiryRows = new Map();
for (const query of [K.collection('expiryBatches').where('open', '==', true),
  K.collection('expiryBatches').where('at', '>=', Date.parse(expiryFrom + 'T00:00:00+10:00'))]) {
  const snap = await query.get();
  reads += Math.max(1, snap.size);
  for (const b of grab(snap)) {
    const prior = expiryRows.get(b.id);
    if (!prior || b.v >= prior.v) expiryRows.set(b.id, b);
  }
}
out.expiryBatches = [...expiryRows.values()].sort((a, b) => a.id.localeCompare(b.id));
// One day range query, only the backup window. No separate read for each delivery day.
out.deliveries = grab(await K.collection('deliveries').where('day', '>=', shift(today, -(DAYS - 1))).where('day', '<=', today).get());
reads += Math.max(1, out.deliveries.length);
// Nightly only: retain every schedule revision, including ones closed before the backup window, so the original
// task wording and revision links survive. One completion range query costs one read per record (or one if empty).
out.cleaningTasks = await all('cleaningTasks'); reads += Math.max(1, out.cleaningTasks.length);
// The cleaning weights (26 Nov 2026): one record, read whole every night. One read.
out.cleaningPlan = await all('cleaningPlan'); reads += Math.max(1, out.cleaningPlan.length);
out.cleaningDone = grab(await K.collection('cleaningDone').where('day', '>=', shift(today, -(DAYS - 1))).where('day', '<=', today).get());
reads += Math.max(1, out.cleaningDone.length);
// One additional dated query keeps the immutable action trail beside each included occurrence.
out.cleaningActions = grab(await K.collection('cleaningActions').where('day', '>=', shift(today, -(DAYS - 1))).where('day', '<=', today).get());
reads += Math.max(1, out.cleaningActions.length);
// Chef looked (14 Dec 2026, docs/close-look-options/brief.md): the admin's look at each station's close, one record per
// night and station. One day range query over the window, read fresh every night because the admin may change an older
// look: one read per record (at most 4 a night, about 180 for 45 days), or one when empty.
out.closeLooks = grab(await K.collection('closeLooks').where('day', '>=', shift(today, -(DAYS - 1))).where('day', '<=', today).get());
reads += Math.max(1, out.closeLooks.length);
out.referencesHist = await subs(out.references, 'references', 'hist');
out.trainingHist = await subs(out.training, 'training', 'hist');
out.notes = await all('notes'); out.notesSeen = await subs(out.notes, 'notes', 'seen');
out.directnotes = await all('directnotes'); out.directnotesSeen = await subs(out.directnotes, 'directnotes', 'seen');
out.minutes = await all('minutes'); out.minutesHist = await subs(out.minutes, 'minutes', 'hist'); out.minutesSigns = await subs(out.minutes, 'minutes', 'signs');
// the head chef's book: the index, every recipe changed or added in the book and every drawing, with their earlier versions
out.book = await all('book'); out.recipes = await all('recipes'); out.recipesHist = await subs(out.recipes, 'recipes', 'hist');
out.drawings = await all('drawings'); out.drawingsHist = await subs(out.drawings, 'drawings', 'hist');
out.drawtpl = await all('drawtpl'); out.drawlib = await all('drawlib');
// Private supplier catalogue, immutable order snapshots, catalogue audit and reminder occurrence links.
out.suppliers = await all('suppliers'); out.supplierOrders = await subs(out.suppliers, 'suppliers', 'orders');
out.supplierAudit = await subs(out.suppliers, 'suppliers', 'audit'); out.supplierlinks = await all('supplierlinks');
reads += out.suppliers.length + out.supplierlinks.length;
// The latest private sales report and mapping take one named read per backup, including when absent.
const sales = await K.collection('suppliersales').doc('weekly').get(); reads++;
out.supplierSales = sales.exists ? plain(sales.data()) : null;
// Every saved sales week remains part of the private backup, including corrections outside the dated window.
// One query nightly, one read per week or one for an empty collection.
out.supplierSalesWeeks = await all('supplierSalesWeeks'); reads += Math.max(1, out.supplierSalesWeeks.length);
// Server backup only. One nightly query reads one document per personal reminder (one read when empty).
out.salesreminders = await all('salesreminders'); reads += Math.max(1, out.salesreminders.length);
// function bookings (21 Oct 2026), their earlier versions and the booking contacts
out.functions = await all('functions'); out.functionsHist = await subs(out.functions, 'functions', 'hist'); out.fncontact = await all('fncontact'); out.fnsent = await all('fnsent');
// who said Got it to a function on Home (fnseen, 10 Nov 2026)
out.fnseen = await all('fnseen');
// A booking's ingredient ticks may still matter after its order day. Read every ledger once per nightly backup.
out.fnorders = await all('fnorders'); reads += Math.max(1, out.fnorders.length);
reads += out.functions.length + out.fncontact.length + out.fnsent.length + out.fnseen.length;
reads += out.book.length + out.recipes.length + out.drawings.length;
out.pins = (await all('pinset')).map(x => ({ id: x.id, name: x.name, setAt: x.setAt }));
reads += out.notes.length + out.directnotes.length + out.minutes.length + out.pins.length;
// Plan B 4.2: which old days come from last night's file (see the top)
const REUSE_DAYS = 14, DATED = ['days', 'orders', 'waste', 'wasteReviews', 'transfers'];
function namedSince(pe, kind, since) {
  const p = +pe[kind] || 0, days = pe[kind + 'Days'];
  if (p <= since) return [];
  if (pe[kind + 'For'] !== p || !Array.isArray(days) || (+pe[kind + 'Prev'] || 0) > since) return null;
  return days.filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
}
let prev = null;
if (process.env.PREV_BACKUP) { try { prev = JSON.parse(readFileSync(process.env.PREV_BACKUP, 'utf8')); } catch (e) { prev = null; } }
const since = prev ? Date.parse(prev.exportedAt) : NaN, fixed = new Set();
let reuse = !!prev && prev.project === PROJECT && new Date(NOW + ZONE).getUTCDay() !== 0 && Number.isFinite(since) && since < NOW && NOW - since < 36 * 3600000 &&
  DATED.every(k => prev[k] && typeof prev[k] === 'object' && !Array.isArray(prev[k]));
const pe = (out.config && out.config.pastEdit) || {};
for (const kind of ['p', 'o', 'w']) { const d = reuse ? namedSince(pe, kind, since) : []; if (d === null) reuse = false; else d.forEach(x => fixed.add(x)); }
if (reuse && (+pe.x || 0) > since) reuse = false;
const prevToday = reuse ? kitchenDay(since) : '', prevFrom = reuse ? shift(prevToday, -(DAYS - 1)) : '';
let lines = 0, dayN = 0, taken = 0;
for (let k = 0; k < DAYS; k++) {
  const d = shift(today, -k);
  if (reuse && k >= REUSE_DAYS && !fixed.has(d) && d >= prevFrom && d < prevToday) {
    DATED.forEach(key => { if (prev[key][d] != null) out[key][d] = prev[key][d]; });
    if (out.days[d]) { lines += out.days[d].length; dayN++; }
    taken++;
    continue;
  }
  const [items, ords, waste, review, trans] = await Promise.all([
    K.collection('days').doc(d).collection('items').get(), K.collection('orders').doc(d).collection('lines').get(),
    K.collection('waste').doc(d).collection('lines').get(), K.collection('waste').doc(d).get(),
    K.collection('transfers').doc(d).collection('lines').get()
  ]);
  reads += items.size + ords.size + waste.size + trans.size + 1;
  if (items.size) { out.days[d] = grab(items); lines += items.size; dayN++; }
  if (ords.size) out.orders[d] = grab(ords);
  if (waste.size) out.waste[d] = grab(waste);
  if (review.exists) out.wasteReviews[d] = plain(review.data());
  if (trans.size) out.transfers[d] = grab(trans);
}
// Each station's close (14 Dec 2026, docs/night-close.md): kitchens/<PIN>/nightClose/<day>/sections/<section>. The day
// record itself is never written, so a list of nightClose finds nothing: one query per day in the window, one read per
// station (or one when empty). A collection group query on 'sections' would also match the kitchen's own sections list.
// The rules allow a station's marks only during that dinner's 24 hours, so a close never changes after it: days older
// than REUSE_DAYS come from last night's file when it has them (a file from before 14 Dec 2026 has none: read them).
// The marks' times become milliseconds like the rest of the file: the book reads only each mark's revision and by.
out.nightClose = {};
const prevClose = reuse && prev.nightClose && typeof prev.nightClose === 'object' && !Array.isArray(prev.nightClose) ? prev.nightClose : null;
let closeDays = 0;
for (let k = 0; k < DAYS; k++) {
  const d = shift(today, -k);
  if (prevClose && k >= REUSE_DAYS && d >= prevFrom && d < prevToday) {
    if (Array.isArray(prevClose[d])) { out.nightClose[d] = prevClose[d]; closeDays++; }
    continue;
  }
  const close = await K.collection('nightClose').doc(d).collection('sections').get();
  reads += Math.max(1, close.size);
  if (close.size) { out.nightClose[d] = grab(close); closeDays++; }
}
// Lines planned for a later day (17 Nov 2026, docs/prep-ahead-options/brief.md): the next 28 days' prep lines too, so a
// restore keeps the head chef's plan. About 28 reads a night while those days hold nothing; never taken from the last backup.
const AHEAD = 28;
let planned = 0;
for (let k = 1; k <= AHEAD; k++) {
  const d = shift(today, k), items = await K.collection('days').doc(d).collection('items').get();
  reads += Math.max(1, items.size);
  if (items.size) { out.days[d] = grab(items); planned += items.size; }
}
// Fetch distinct linked lines outside the full day window only, scoped to this kitchen. An archived
// day's small selection of linked lines is not a full day and never becomes eligible for day reuse.
const links = new Map();
for (const b of out.expiryBatches) for (const link of Expiry.linkedLines(b)) {
  if (link.day >= expiryFrom && link.day <= (link.group === 'days' ? shift(today, AHEAD) : today)) continue;
  const ref = K.collection(link.group).doc(link.day).collection(link.group === 'days' ? 'items' : 'lines').doc(link.id);
  links.set(ref.path, { ...link, ref });
}
const outside = [...links.values()];
for (let offset = 0; offset < outside.length; offset += 100) {
  const chunk = outside.slice(offset, offset + 100);
  const result = await db.getAll(...chunk.map(link => link.ref));
  reads += chunk.length;
  for (const [i, snap] of result.entries()) {
    if (!snap.exists) continue; // A retired plan may be absent. Never invent a linked record.
    const { group, day: date } = chunk[i];
    (out[group][date] ||= []).push({ ...plain(snap.data()), id: snap.id });
  }
}
writeFileSync(OUT, JSON.stringify(out, null, 1), { mode: 0o600, flag: 'wx' });
console.log(taken ? taken + ' older days taken from the last backup (' + reads + ' reads).' : 'Every day read (' + reads + ' reads)' + (prev ? '' : ', no earlier backup to take older days from') + '.');
console.log('Backed up ' + lines + ' prep lines from ' + dayN + ' of the last ' + DAYS + ' days, ' + planned + ' on the next ' + AHEAD + ' days, ' + (out.notes.length + out.directnotes.length) + ' shift pings, minutes from ' + out.minutes.length + ' meetings, ' + out.learned.length + ' learned items, ' + out.guides.length + ' guides, ' + out.recipes.length + ' recipes changed in the book, station closes on ' + closeDays + ' nights and ' + out.closeLooks.length + ' Chef looked records (' + reads + ' reads).');
process.exit(0);
