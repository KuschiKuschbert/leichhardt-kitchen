// The error log (11 Dec 2026, docs/error-log.md): every role, against the real Firestore emulator only.
// Any PIN session adds to a record (n only grows, done only goes back to false); only the admin reads it, marks it
// fixed, opens it again or deletes it.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, collection, query, where, orderBy, limit, getDoc, getDocs, setDoc, updateDoc, deleteDoc, increment, writeBatch, setLogLevel } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { anonContext, dailySession, seedOwnerDevice, sessionTime } from './device-auth-fixtures.mjs';
setLogLevel(process.env.RULE_DEBUG ? 'error' : 'silent');
const K = 'kitchens/0000/', email = 'owner@test.local', at = Date.now();
const today = new Date(at + 10 * 3600000).toISOString().slice(0, 10), fp = 'a1b2c3d4e5f6', id = today + '_' + fp;
const env = await initializeTestEnvironment({ projectId: 'demo-errlog', firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8').replaceAll('KITCHEN_PIN', '0000').replaceAll('OWNER_EMAIL', email).replaceAll('PLATFORM_EMAIL', email).replaceAll('PLATFORM_ID', '') } });
await env.clearFirestore();
// owner and ownkit are the admin device; kit is the head chef on a phone, sam a sous chef, ann and lou staff, vic staff on
// no list, fay a function manager only, tab a shared tablet in bo's session; the rest have no PIN session
const roles = { owner: '', ownkit: 'kit', kit: 'kit', sam: 'sam', ann: 'ann', lou: 'lou', vic: 'vic', fay: 'fay', tab: 'bo', anonymous: '', unverified: '', other: '' };
const admins = ['owner', 'ownkit'], writers = ['owner', 'ownkit', 'kit', 'sam', 'ann', 'lou', 'vic', 'fay', 'tab'];
const dbs = Object.fromEntries(Object.keys(roles).map(r => [r, (r === 'unverified' ? env.authenticatedContext(r, { email, email_verified: false })
  : r === 'other' ? env.authenticatedContext(r, { email: 'other@test.local', email_verified: true }) : anonContext(env, r)).firestore()]));
dbs.signedout = env.unauthenticatedContext().firestore();
const config = { staffIds: ['kit', 'sam', 'ann', 'lou', 'vic', 'fay', 'bo'], sousIds: ['kit', 'sam'], headId: 'kit', fnIds: ['fay'], fnOnlyIds: ['fay'], people: [], by: 'sam' };
let checks = 0, failed = 0;
async function expect(label, allowed, action) {
  let got;
  try { await action(); got = true; }
  catch (e) { if (e.code !== 'permission-denied') throw e; if (process.env.RULE_DEBUG && allowed) console.log('DEBUG ' + label + ': ' + e.message); got = false; }
  checks++;
  if (got !== allowed) { failed++; console.log('FAIL ' + label + ': ' + (got ? 'allowed' : 'refused')); }
}
async function seed(values) { await env.withSecurityRulesDisabled(async c => { const db = c.firestore(), b = writeBatch(db); for (const [path, data] of Object.entries(values)) data === null ? b.delete(doc(db, K + path)) : b.set(doc(db, K + path), data); await b.commit(); }); }
const stored = { day: today, fp, kind: 'error', msg: 'TypeError: x is undefined', src: 'js/prep.js:120 draw', stack: 'at draw (js/prep.js:120:4)', page: '#/prep', ver: '2026-12-11 15:05', dev: 'iPhone Safari 18 app', role: 'staff', n: 3, last: at - 60000, done: false, by: 'ann' };
async function reset(extra) {
  // Each reset's sessions from the clock now, not from the file's start: a run that crosses 04:00 stays signed in
  const t = await sessionTime();
  const values = { 'config/main': config, ['errors/' + id]: extra === null ? null : { ...stored, ...extra } };
  for (const [r, who] of Object.entries(roles)) if (who) { values['pinset/' + who] = { at: 1 }; values['sessions/' + r] = dailySession(who, { at: t }); }
  await seed(values);
  for (const uid of admins) await seedOwnerDevice(env, { uid, headId: 'kit', at: t });
}
const by = r => roles[r] || '';
// exactly what errSend() writes in js/prep.js: a merged set with n as an increment
const send = (db, r, add = 1, over = {}, key = id) => setDoc(doc(db, K + 'errors/' + key), { day: today, fp, kind: 'error', msg: stored.msg, src: stored.src, stack: stored.stack, page: '#/orders', ver: stored.ver, dev: 'Android Chrome 131', role: 'staff', n: increment(add), last: at, done: false, by: by(r), ...over }, { merge: true });
// exactly what Mark fixed and Open again write
const mark = (db, r, done) => updateDoc(doc(db, K + 'errors/' + id), { done, doneAt: done ? at : 0, doneBy: done ? 'kit' : '', by: by(r) });

for (const [r, db] of Object.entries(dbs)) {
  const admin = admins.includes(r), writer = writers.includes(r);
  await reset(null);
  await expect(r + ' sends a new error', writer, () => send(db, r, 2));
  await reset();
  await expect(r + ' adds a repeat', writer, () => send(db, r));
  await reset();
  await expect(r + ' adds a repeat whose numbers differ (same id)', writer, () => send(db, r, 1, { msg: 'TypeError: x is undefined at 4', src: 'js/prep.js:131 draw' }));
  await reset({ done: true, doneAt: at - 1000, doneBy: 'kit' });
  await expect(r + ' sends a repeat of a fixed error (it opens again)', writer, () => send(db, r));
  await reset();
  await expect(r + ' reads one record', admin, () => getDoc(doc(db, K + 'errors/' + id)));
  await expect(r + ' reads the last 14 days', admin, () => getDocs(query(collection(db, K + 'errors'), where('day', '>=', today), orderBy('day', 'desc'), limit(300))));
  await expect(r + ' marks it fixed', admin, () => mark(db, r, true));
  await reset({ done: true, doneAt: at - 1000, doneBy: 'kit' });
  await expect(r + ' opens it again', admin, () => mark(db, r, false));
  await reset();
  await expect(r + ' deletes it', admin, () => deleteDoc(doc(db, K + 'errors/' + id)));
}

// what a PIN session may not do, checked on a staff phone and on the admin device
for (const r of ['ann', 'ownkit']) {
  const db = dbs[r];
  for (const [label, over, add, key] of [
    ['n going down', {}, -1], ['n not growing', {}, 0], ['n jumping by more than 1000', {}, 1001],
    ['marking it fixed with a repeat', { done: true }], ['changing the kind', { kind: 'event' }],
    ['changing the day', { day: '2026-01-01' }], ['changing the fingerprint', { fp: 'ffffffffffff' }],
    ['an unknown field', { extra: 1 }], ['a long message', { msg: 'x'.repeat(301) }], ['a long detail', { stack: 'x'.repeat(1501) }],
    ['a long device', { dev: 'x'.repeat(61) }], ['a long role', { role: 'x'.repeat(13) }], ['a text time', { last: 'now' }],
    ['another writer\'s id', { by: 'sam' }]
  ]) {
    await reset();
    await expect(r + ' refused: ' + label, r === 'ownkit' && label === 'another writer\'s id', () => send(db, r, add == null ? 1 : add, over, key));
  }
  for (const [label, over] of [
    ['an unknown kind', { kind: 'warning' }], ['a bad fingerprint', { fp: 'NOT-HEX' }], ['an id that does not match', { day: '2026-01-01' }],
    ['marked fixed on arrival', { done: true }], ['a long page', { page: 'x'.repeat(81) }], ['a long version', { ver: 'x'.repeat(21) }],
    ['a missing message', { msg: null }]
  ]) {
    await reset(null);
    await expect(r + ' refused new record with ' + label, false, () => send(db, r, 1, over));
  }
  await reset();
  await expect(r + ' refused: staff fields with Mark fixed', false, () => updateDoc(doc(db, K + 'errors/' + id), { done: true, doneAt: at, doneBy: 'kit', msg: 'x', by: by(r) }));
  await expect(r + ' refused: done that is not true or false', false, () => updateDoc(doc(db, K + 'errors/' + id), { done: 'yes', doneAt: at, doneBy: 'kit', by: by(r) }));
}
await env.cleanup();
console.log((failed ? 'FAIL ' + failed + ' of ' : 'PASS ') + checks + ' error log rules checks');
if (failed) process.exit(1);
