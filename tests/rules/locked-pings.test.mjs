// Pings for everyone on a locked kitchen screen (head chef, 1 Dec 2026, docs/locked-pings.md). A screen the head chef
// turned on (pingscreens/<its device id>) reads pings for everyone with nobody signed in on it, and nothing else. Only the
// head chef, signed in on that screen, or the admin turns one on; the head chef or the admin lists them and turns any off.
// Since 14 Dec 2026 (owner, docs/cooling-locked-options/brief.md) it also gets the two Operandio cooling records, and
// lists and writes no cooling.
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, where, setDoc, deleteDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { anonContext, dailySession, seedOwnerDevice } from './device-auth-fixtures.mjs';
const K = 'kitchens/0000/', now = Date.now(), day = new Date(now + 36000000).toISOString().slice(0, 10);
const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8').replaceAll('KITCHEN_PIN', '0000').replaceAll('OWNER_EMAIL', 'owner@test.local').replaceAll('PLATFORM_EMAIL', 'owner@test.local').replaceAll('PLATFORM_ID', '');
const env = await initializeTestEnvironment({ projectId: 'demo-locked-pings', firestore: { rules } });
const cfg = { people: [], staffIds: ['head', 'sam', 'ann', 'fn'], sousIds: ['sam'], headId: 'head', pingIds: ['head', 'sam'], fnOnlyIds: ['fn'] };
const ping = { text: 'Gaming room snacks', tag: 'none', start: day, until: day, dows: [], tm: 900, removed: false, at: now, upd: now, author: 'sam', by: 'sam' };
const rec = (by, x) => Object.assign({ by, at: now, name: 'Pass tablet', v: 1 }, x || {});
await env.withSecurityRulesDisabled(async c => {
  const db = c.firestore();
  await setDoc(doc(db, K + 'config/main'), cfg);
  for (const id of cfg.staffIds) { await setDoc(doc(db, K + 'pinset/' + id), { at: 1 }); await setDoc(doc(db, K + 'sessions/' + id), dailySession(id, { at: now })); }
  // the pass tablet, with the head chef signed in on it (a shared screen)
  await setDoc(doc(db, K + 'sessions/tablet'), dailySession('head', { at: now, mode: 'shared' }));
  await setDoc(doc(db, K + 'notes/everyone'), ping);
  await setDoc(doc(db, K + 'notes/everyone/seen/' + day + '_ann'), { day, at: now, by: 'ann' });
  // a record the removed Screens row saved (26 Nov 2026) under the old name: it must not count as a kitchen screen
  await setDoc(doc(db, K + 'screens/oldphone'), { sw: 390, sh: 844, w: 390, h: 760, dpr: 3, tp: 5, ptr: 'coarse', kind: 'personal', at: 1, by: 'ann' });
  await setDoc(doc(db, K + 'directnotes/forann'), Object.assign({}, ping, { to: 'ann', text: 'Just for Ann' }));
  await setDoc(doc(db, K + 'cooling/current'), { v: 1, run: 'locked-cooling-run-01', rev: 1, firstBy: 'ann', secondBy: '', by: 'ann', secondAt: 0 });
  await setDoc(doc(db, K + 'cooling/recorded'), { v: 1, run: 'locked-cooling-run-01', by: 'ann' });
  await setDoc(doc(db, K + 'cooling/other'), { v: 1 });
});
await seedOwnerDevice(env, { uid: 'owner', headId: 'head', at: now });
const db = id => anonContext(env, id).firestore();
const screen = (d, id) => doc(d, K + 'pingscreens/' + id);
const lockTablet = () => env.withSecurityRulesDisabled(c => deleteDoc(doc(c.firestore(), K + 'sessions/tablet')));
let checks = 0;
async function pass(p, what) { try { await assertSucceeds(p); } catch (e) { throw new Error('should pass: ' + what); } checks++; }
async function deny(p, what) { try { await assertFails(p); } catch (e) { throw new Error('should be refused: ' + what); } checks++; }
try {
  const tablet = db('tablet'), stranger = db('stranger'), head = db('head'), sam = db('sam'), ann = db('ann'), fn = db('fn'), owner = db('owner');
  const everyone = d => getDocs(query(collection(d, K + 'notes'), where('until', '>=', day)));

  // before it is turned on, a device with nobody signed in reads no pings and no cooling
  await deny(everyone(stranger), 'a signed-out device reads pings');
  await deny(getDoc(doc(stranger, K + 'cooling/current')), 'a signed-out device reads cooling');
  await deny(everyone(db('oldphone')), 'a device with an old Screens row record reads pings');
  // who may turn a screen on: the head chef on that screen only
  await deny(setDoc(screen(sam, 'sam'), rec('sam')), 'a sous chef turns their screen on');
  await deny(setDoc(screen(ann, 'ann'), rec('ann')), 'a cook turns their screen on');
  await deny(setDoc(screen(fn, 'fn'), rec('fn')), 'a functions-only account turns a screen on');
  await deny(setDoc(screen(head, 'tablet'), rec('head')), 'the head chef turns on another device');
  await deny(setDoc(screen(tablet, 'tablet'), rec('sam')), 'the head chef writes it as someone else');
  await deny(setDoc(screen(tablet, 'tablet'), rec('head', { pings: true })), 'a record with an extra field');
  await deny(setDoc(screen(tablet, 'tablet'), rec('head', { name: 'x'.repeat(61) })), 'a name over 60 characters');
  await deny(setDoc(screen(stranger, 'stranger'), rec('head')), 'a signed-out device turns itself on');
  await pass(setDoc(screen(tablet, 'tablet'), rec('head')), 'the head chef turns the pass tablet on, signed in on it');
  await pass(setDoc(screen(owner, 'owner'), rec('head', { name: 'Office' })), 'the admin turns their own screen on');

  // the tablet locks: its session is gone, and it still reads pings for everyone, and nothing else
  await lockTablet();
  await pass(everyone(tablet), 'the locked tablet reads pings for everyone');
  await pass(getDoc(doc(tablet, K + 'notes/everyone')), 'the locked tablet reads one ping');
  await pass(getDoc(screen(tablet, 'tablet')), 'the locked tablet reads its own record');
  await deny(getDocs(query(collection(tablet, K + 'directnotes'), where('to', '==', 'ann'), where('until', '>=', day))), 'the locked tablet reads pings for one person');
  await deny(getDoc(doc(tablet, K + 'directnotes/forann')), 'the locked tablet reads a ping for one person');
  await deny(getDocs(collection(tablet, K + 'notes/everyone/seen')), 'the locked tablet reads who has seen a ping');
  await deny(getDoc(doc(tablet, K + 'config/main')), 'the locked tablet reads the kitchen settings');
  await deny(getDocs(collection(tablet, K + 'pingscreens')), 'the locked tablet lists the screens');
  await deny(setDoc(doc(tablet, K + 'notes/forged'), Object.assign({}, ping, { by: 'head', author: 'head' })), 'the locked tablet writes a ping');
  await deny(setDoc(screen(tablet, 'tablet'), rec('head', { at: now + 1 })), 'the locked tablet changes its own record');
  await deny(deleteDoc(screen(tablet, 'tablet')), 'the locked tablet turns itself off');
  // cooling (owner, 14 Dec 2026): it gets the two records and nothing else, and writes nothing
  await pass(getDoc(doc(tablet, K + 'cooling/current')), 'the locked tablet reads the cooling timer');
  await pass(getDoc(doc(tablet, K + 'cooling/recorded')), 'the locked tablet reads the cooling confirmations');
  await deny(getDoc(doc(tablet, K + 'cooling/other')), 'the locked tablet reads another cooling document');
  await deny(getDocs(collection(tablet, K + 'cooling')), 'the locked tablet lists cooling');
  await deny(setDoc(doc(tablet, K + 'cooling/recorded'), { v: 1, run: 'locked-cooling-run-01', by: 'ann' }), 'the locked tablet writes a confirmation');
  await deny(setDoc(doc(tablet, K + 'cooling/current'), { v: 1 }), 'the locked tablet writes the timer');
  await deny(deleteDoc(doc(tablet, K + 'cooling/current')), 'the locked tablet deletes the timer');
  await deny(getDoc(doc(stranger, K + 'cooling/current')), 'a device without a record reads cooling');
  await deny(getDoc(doc(db('oldphone'), K + 'cooling/recorded')), 'a device with an old Screens row record reads cooling');
  // other devices
  await deny(everyone(stranger), 'a device without a record still reads no pings');
  await deny(getDoc(screen(stranger, 'tablet')), 'another device reads the tablet record');
  await deny(getDocs(collection(sam, K + 'pingscreens')), 'a sous chef lists the screens');
  await deny(getDocs(collection(ann, K + 'pingscreens')), 'a cook lists the screens');
  await pass(getDocs(collection(head, K + 'pingscreens')), 'the head chef lists the screens from their phone');
  await pass(getDocs(collection(owner, K + 'pingscreens')), 'the admin lists the screens');
  await deny(deleteDoc(screen(sam, 'tablet')), 'a sous chef turns the tablet off');
  await deny(deleteDoc(screen(ann, 'tablet')), 'a cook turns the tablet off');

  // the head chef turns it off from their phone: the locked tablet reads no pings any more
  await pass(deleteDoc(screen(head, 'tablet')), 'the head chef turns the tablet off from their phone');
  await deny(everyone(tablet), 'the tablet, turned off, reads no pings');
  await deny(getDoc(doc(tablet, K + 'cooling/current')), 'the tablet, turned off, reads no cooling');
  await pass(deleteDoc(screen(owner, 'owner')), 'the admin turns a screen off');

  // a head chef no longer on the list cannot turn screens on or off
  await env.withSecurityRulesDisabled(async c => {
    const f = c.firestore();
    await setDoc(doc(f, K + 'sessions/tablet'), dailySession('head', { at: now, mode: 'shared' }));
    await setDoc(doc(f, K + 'config/main'), Object.assign({}, cfg, { headId: 'sam' }));
  });
  await deny(setDoc(screen(tablet, 'tablet'), rec('head')), 'a former head chef turns a screen on');
  await deny(getDocs(collection(head, K + 'pingscreens')), 'a former head chef lists the screens');
  console.log(checks + ' locked-screen ping rules checks passed.');
} finally { await env.cleanup(); }
