// Tap your name on a shared screen (head chef, 1 Dec 2026, docs/shift-pin-options/brief.md). A cook who typed their PIN
// on a shared screen this shift taps their name to come back after the idle lock. The device writes a pass with a fresh
// PIN; a session opens from it only on that device, in the shared mode, before the pass ends and only when it was written
// in the current shift. Chefs always type their PIN. A PIN reset or removal from the list ends it.
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { anonContext, nextFour, seedOwnerDevice } from './device-auth-fixtures.mjs';
const K = 'kitchens/0000/';
const fill = (platform, id) => readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8').replaceAll('KITCHEN_PIN', '0000').replaceAll('OWNER_EMAIL', 'owner@test.local').replaceAll('PLATFORM_EMAIL', platform).replaceAll('PLATFORM_ID', id);
const rules = fill('owner@test.local', ''), rules2 = fill('platform@test.local', 'plat');
const env = await initializeTestEnvironment({ projectId: 'demo-shift-pass', firestore: { rules } });
const cfg = { people: [], staffIds: ['head', 'sam', 'ann', 'bo', 'fay'], sousIds: ['head', 'sam'], headId: 'head', fnIds: ['fay'], fnOnlyIds: ['fay'] };
const hash = id => createHash('sha256').update('lk:' + id + ':1111').digest('hex');
const off = f => env.withSecurityRulesDisabled(c => f(c.firestore()));
const put = (path, data) => off(d => setDoc(doc(d, K + path), data));
const db = uid => anonContext(env, uid).firestore();
// the shift the rules work out: from the shift change (default 16:00) or 04:00, Brisbane
function shift(t, at = 960) { const day = nextFour(t) - 86400000, mid = day + (at - 240) * 60000; return t >= mid ? { start: mid, end: nextFour(t) } : { start: day, end: mid }; }
const proof = (uid, id, at = Date.now()) => put('tries/' + id, { uid, tok: hash(id), at: Timestamp.fromMillis(at) });
const session = (uid, id, mode = 'shared', pinAt = 1) => setDoc(doc(db(uid), K + 'sessions/' + uid), { by: id, pinAt, exp: nextFour(Date.now()), at: serverTimestamp(), issuedAt: serverTimestamp(), mode, v: 2 });
const passOf = (id, x) => Object.assign({ by: id, pinAt: 1, at: serverTimestamp(), exp: shift(Date.now()).end, v: 1 }, x || {});
const writePass = (uid, id, x, as) => setDoc(doc(db(as || uid), K + 'sessions/' + uid + '/passes/' + id), passOf(id, x));
const lock = uid => off(d => deleteDoc(doc(d, K + 'sessions/' + uid)));
let checks = 0;
async function pass(p, what) { try { await assertSucceeds(p); } catch (e) { throw new Error('should pass: ' + what + ' (' + (e && e.message) + ')'); } checks++; }
async function deny(p, what) { try { await assertFails(p); } catch (e) { throw new Error('should be refused: ' + what); } checks++; }
try {
  await off(async d => {
    await setDoc(doc(d, K + 'config/main'), cfg);
    for (const id of cfg.staffIds) { await setDoc(doc(d, K + 'pinset/' + id), { at: 1 }); await setDoc(doc(d, K + 'staffpins/' + id), { hash: hash(id) }); }
  });
  await seedOwnerDevice(env, { uid: 'owner', headId: 'head' });

  // Ann types her PIN on the shared screen: her session opens, then the pass for this shift
  await proof('screen', 'ann'); await pass(session('screen', 'ann'), 'Ann opens a shared session with her PIN');
  await deny(writePass('screen', 'ann', { exp: shift(Date.now()).end + 60000 }), 'a pass that ends after the shift change');
  await deny(writePass('screen', 'ann', { pinAt: 2 }), 'a pass for another PIN version');
  await deny(writePass('screen', 'ann', { name: 'Ann' }), 'a pass with an extra field');
  await deny(writePass('screen', 'bo', { by: 'bo' }), 'a pass for someone not signed in here');
  await deny(writePass('screen', 'ann', null, 'other'), 'another device writes into the screen\'s passes');
  await pass(writePass('screen', 'ann'), 'Ann\'s pass for this shift, right after her PIN');
  // no pass without a fresh PIN, for a chef, or on a personal device
  await proof('screen2', 'bo', Date.now() - 3 * 60000); await put('sessions/screen2', { by: 'bo', pinAt: 1, exp: nextFour(Date.now()), at: Timestamp.now(), issuedAt: Timestamp.now(), mode: 'shared', v: 2 });
  await deny(writePass('screen2', 'bo'), 'a pass from a PIN typed more than 2 minutes ago');
  await proof('screen3', 'sam'); await pass(session('screen3', 'sam'), 'a sous chef opens a shared session with his PIN');
  await deny(writePass('screen3', 'sam'), 'a pass for a sous chef');
  await proof('screen4', 'head'); await pass(session('screen4', 'head'), 'the head chef opens a shared session with her PIN');
  await deny(writePass('screen4', 'head'), 'a pass for the head chef');
  await proof('screen5', 'fay'); await pass(session('screen5', 'fay'), 'a functions-only account opens a shared session with her PIN');
  await deny(writePass('screen5', 'fay'), 'a pass for a functions-only account');
  await proof('phone', 'bo'); await pass(session('phone', 'bo', 'personal'), 'Bo opens his own phone');
  await deny(writePass('phone', 'bo'), 'a pass on a personal device');

  // the screen locks (the session is deleted); Ann taps her name: a session opens from the pass, no PIN
  await lock('screen');
  await off(d => deleteDoc(doc(d, K + 'tries/ann')));
  await pass(session('screen', 'ann'), 'Ann taps her name and comes back without her PIN');
  await lock('screen');
  await deny(session('screen', 'ann', 'personal'), 'the pass opens a personal session');
  await deny(session('screen', 'bo'), 'Bo, with no pass on this screen, comes in without a PIN');
  await deny(session('elsewhere', 'ann'), 'Ann\'s pass opens a session on another device');
  // chefs never come in by a pass, even one written around the rules
  await put('sessions/screen/passes/sam', { by: 'sam', pinAt: 1, at: Timestamp.now(), exp: shift(Date.now()).end, v: 1 });
  await deny(session('screen', 'sam'), 'a sous chef comes in from a pass');
  // the shift: a pass from before this shift, or one that has ended, opens nothing
  const now = Date.now(), cur = shift(now);
  await put('sessions/screen/passes/bo', { by: 'bo', pinAt: 1, at: Timestamp.fromMillis(cur.start - 60000), exp: cur.end, v: 1 });
  await deny(session('screen', 'bo'), 'a pass written before this shift (the shift change moved earlier)');
  await put('sessions/screen/passes/bo', { by: 'bo', pinAt: 1, at: Timestamp.fromMillis(Math.max(cur.start, now - 1000)), exp: now - 1, v: 1 });
  await deny(session('screen', 'bo'), 'a pass that has ended (the shift change moved later)');
  // a PIN reset, or Ann off the list, ends her pass
  await put('pinset/ann', { at: 2 });
  await deny(session('screen', 'ann', 'shared', 2), 'Ann\'s pass after her PIN was reset');
  await deny(session('screen', 'ann', 'shared', 1), 'Ann\'s pass with her old PIN version');
  await put('pinset/ann', { at: 1 });
  await put('config/main', Object.assign({}, cfg, { staffIds: ['head', 'sam', 'bo'] }));
  await deny(session('screen', 'ann'), 'Ann\'s pass after she was taken off the list');
  await put('config/main', cfg);
  await pass(session('screen', 'ann'), 'Ann back on the list, her pass works again within the shift');
  await lock('screen');
  // the shift change set to 10:00 or 22:00 still lets a pass written in the current shift in
  for (const at of [600, 1320]) {
    await put('config/main', Object.assign({}, cfg, { shiftAt: at }));
    const s = shift(Date.now(), at);
    await put('sessions/screen/passes/ann', { by: 'ann', pinAt: 1, at: Timestamp.fromMillis(Math.max(s.start, Date.now() - 1000)), exp: s.end, v: 1 });
    await pass(session('screen', 'ann'), 'a pass written this shift, with the change at ' + at);
    await lock('screen');
    await put('sessions/screen/passes/ann', { by: 'ann', pinAt: 1, at: Timestamp.fromMillis(s.start - 60000), exp: s.end, v: 1 });
    await deny(session('screen', 'ann'), 'a pass from before this shift, with the change at ' + at);
  }
  await put('config/main', cfg);
  // the device clears its own passes (Forget device); nobody else does
  await deny(deleteDoc(doc(db('other'), K + 'sessions/screen/passes/ann')), 'another device deletes the screen\'s pass');
  await pass(deleteDoc(doc(db('screen'), K + 'sessions/screen/passes/ann')), 'the screen deletes its own pass');

  // the shift change setting: the admin saves 10:00 to 22:00 in half hours
  const owner = db('owner'), cfgRef = d => doc(d, K + 'config/main');
  await pass(updateDoc(cfgRef(owner), { shiftAt: 990 }), 'the admin sets the shift change to 16:30');
  for (const bad of [995, 540, 1350, '16:00', 16.5]) await deny(updateDoc(cfgRef(owner), { shiftAt: bad }), 'a shift change of ' + JSON.stringify(bad));
  await proof('screen', 'sam'); await pass(session('screen', 'sam'), 'a sous chef on the screen');
  await deny(updateDoc(cfgRef(db('screen')), { shiftAt: 900, by: 'sam' }), 'a sous chef moves the shift change');
  // back to the default shift change (the cases above left 16:30), the one passOf() works the pass's end out from
  await put('config/main', cfg);
  // the 04:00 line, as the stand-in answers it (tests/shift-pass.test.js): last night's shared session, already run out,
  // is enough for a pass while the PIN is fresh.
  await proof('screen6', 'ann');
  await put('sessions/screen6', { by: 'ann', pinAt: 1, exp: nextFour(Date.now()) - 86400000, at: Timestamp.fromMillis(Date.now() - 86400000), issuedAt: Timestamp.fromMillis(Date.now() - 86400000), mode: 'shared', v: 2 });
  await pass(writePass('screen6', 'ann'), 'a pass with a fresh PIN on a session that ran out last night');
  // only the anonymous device: a Google sign-in with the same id writes no pass and opens nothing from one
  await proof('gscreen', 'ann'); await put('sessions/gscreen', { by: 'ann', pinAt: 1, exp: nextFour(Date.now()), at: Timestamp.now(), issuedAt: Timestamp.now(), mode: 'shared', v: 2 });
  const google = env.authenticatedContext('gscreen', { email: 'ann@test.local', email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
  await deny(setDoc(doc(google, K + 'sessions/gscreen/passes/ann'), passOf('ann')), 'a Google sign-in writes a pass');
  await pass(writePass('gscreen', 'ann'), 'the anonymous device writes the same pass');
  await off(d => deleteDoc(doc(d, K + 'tries/ann')));
  await lock('gscreen');
  await deny(setDoc(doc(google, K + 'sessions/gscreen'), { by: 'ann', pinAt: 1, exp: nextFour(Date.now()), at: serverTimestamp(), issuedAt: serverTimestamp(), mode: 'shared', v: 2 }), 'a Google sign-in opens a session from a pass');
  await pass(session('gscreen', 'ann'), 'the anonymous device opens the same session');

  // a second venue (docs/venues.md): the platform owner is on the staff list and on neither chef list, and still always
  // types their PIN: no pass is written for them, and one written around the rules opens nothing. A cook there gets both
  const venue = await initializeTestEnvironment({ projectId: 'demo-shift-pass-venue', firestore: { rules: rules2 } });
  try {
    const at = f => venue.withSecurityRulesDisabled(c => f(c.firestore())), vput = (path, data) => at(d => setDoc(doc(d, K + path), data));
    await venue.clearFirestore();
    await vput('config/main', { people: [], staffIds: ['head', 'plat', 'ann'], sousIds: ['head'], headId: 'head', fnIds: [], fnOnlyIds: [] });
    for (const [id, yes] of [['plat', false], ['ann', true]]) {
      const uid = 'v-' + id, d = anonContext(venue, uid).firestore(), check = yes ? pass : deny;
      const open = () => setDoc(doc(d, K + 'sessions/' + uid), { by: id, pinAt: 1, exp: nextFour(Date.now()), at: serverTimestamp(), issuedAt: serverTimestamp(), mode: 'shared', v: 2 });
      await vput('pinset/' + id, { at: 1 }); await vput('staffpins/' + id, { hash: hash(id) });
      await vput('tries/' + id, { uid, tok: hash(id), at: Timestamp.now() });
      await pass(open(), 'venue: ' + id + ' opens a shared session with their PIN');
      await check(setDoc(doc(d, K + 'sessions/' + uid + '/passes/' + id), passOf(id)), 'venue: a pass for ' + id);
      await vput('sessions/' + uid + '/passes/' + id, { by: id, pinAt: 1, at: Timestamp.now(), exp: shift(Date.now()).end, v: 1 });
      await at(async x => { await deleteDoc(doc(x, K + 'tries/' + id)); await deleteDoc(doc(x, K + 'sessions/' + uid)); });
      await check(open(), 'venue: a session from a pass for ' + id);
    }
  } finally { await venue.cleanup(); }
  console.log(checks + ' shift pass rules checks passed.');
  await env.cleanup(); process.exit(0);
} catch (e) { console.error(e && e.message || e); await env.cleanup(); process.exit(1); }
