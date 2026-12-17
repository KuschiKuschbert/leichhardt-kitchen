// Today's kitchen ladder. client-shapes exercises each role against the regular emulator clock.
// Pin request.time here to test either side of Queensland midnight and the separate 04:00 lock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDocFromServer, onSnapshot, runTransaction, setDoc, deleteDoc, setLogLevel } from 'firebase/firestore';
import { anonContext, dailySession } from './device-auth-fixtures.mjs';

setLogLevel('silent');
const source = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
  .replaceAll('KITCHEN_PIN', '0000').replaceAll('OWNER_EMAIL', 'headchef@test.local')
  .replaceAll('PLATFORM_EMAIL', 'headchef@test.local').replaceAll('PLATFORM_ID', '');
const midnight = Date.parse('2026-01-02T00:00:00+10:00'), four = midnight + 4 * 3600000;
const yesterday = '2026-01-01', today = '2026-01-02', root = 'kitchens/0000/';
const ref = (db, game = 'burger', day = today) => doc(db, root + 'gameDays/' + day + '/boards/' + game);
const score = (by, points) => ({ by, scores: { [by]: points } });
const read = async target => (await getDocFromServer(target)).data();
const save = (target, by, points) => setDoc(target, score(by, points), { merge: true });

async function fixture(at, check) {
  const rules = source.replaceAll('request.time', 'timestamp.value("' + new Date(at).toISOString() + '")');
  const env = await initializeTestEnvironment({ projectId: 'demo-games-' + at, firestore: { rules } });
  try {
    await env.clearFirestore();
    const cfg = { staffIds: ['ann', 'bo'], fnOnlyIds: [] };
    const seed = records => env.withSecurityRulesDisabled(async c => {
      const db = c.firestore();
      for (const [path, d] of Object.entries(records)) await setDoc(doc(db, root + path), d);
    });
    const session = by => dailySession(by, { at: midnight - 60000 });
    await seed({ 'config/main': cfg, 'pinset/ann': { at: 1 }, 'pinset/bo': { at: 1 },
      'sessions/phone': session('ann'), 'sessions/laptop': session('ann'), 'sessions/other': session('bo') });
    const db = id => anonContext(env, id).firestore();
    await check({ env, seed, cfg, phone: db('phone'), laptop: db('laptop'), other: db('other') });
  } finally { await env.cleanup(); }
}

async function closed(db, day, game = 'burger') {
  const target = ref(db, game, day);
  await assertFails(read(target));
  await assertFails(save(target, 'ann', 90000));
}

await fixture(midnight - 1, async ({ phone }) => {
  await save(ref(phone, 'burger', yesterday), 'ann', 1);
  await closed(phone, today);
});
await fixture(four, async ({ phone }) => { await closed(phone, today); });
await fixture(midnight, async ({ env, seed, cfg, phone, laptop, other }) => {
  await closed(phone, yesterday);
  await closed(phone, '2026-01-03');
  await closed(phone, '2026-1-2');
  for (const id of ['fridge0', 'fridge01', 'fridge19', 'fridge', 'solo', 'other']) await closed(phone, today, id);
  for (let order = 1; order <= 18; order++) await save(ref(phone, 'fridge' + order), 'ann', order);
  await save(ref(phone, 'rush'), 'ann', 0);
  await save(ref(phone, 'pairs'), 'ann', 100000);
  assert.deepEqual(await read(ref(other, 'rush')), score('ann', 0));
  assert.deepEqual(await read(ref(other, 'pairs')), score('ann', 100000));
  assert.deepEqual(await read(ref(other, 'fridge1')), score('ann', 1));
  assert.deepEqual(await read(ref(other, 'fridge18')), score('ann', 18));

  const target = ref(phone);
  for (const value of [-1, 100001, 0.5, '1000', true, null, {}]) await assertFails(save(target, 'ann', value));
  for (const value of [{ by: 'ann' }, { scores: { ann: 1 } }, { by: 'ann', scores: [] },
    { ...score('ann', 5), name: 'Ann' }, { by: 'ann', scores: { ann: 1, bo: 2 } }, score('bo', 5)]) {
    await assertFails(setDoc(target, value));
  }

  // The other player sees a confirmed empty board and then the first result without reloading.
  let stop, timer;
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('The other phone did not receive the first score')), 8000);
      let started = false;
      stop = onSnapshot(ref(other), { includeMetadataChanges: true }, snap => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        if (snap.exists()) return resolve(snap.data());
        if (!started) { started = true; save(target, 'ann', 25000).catch(reject); }
      }, reject);
    }).then(result => assert.deepEqual(result, score('ann', 25000)));
  } finally { clearTimeout(timer); if (stop) stop(); }

  await save(ref(other), 'bo', 25000);
  await assertFails(save(target, 'ann', 25000));
  await assertFails(save(target, 'ann', 20000));
  await assertFails(setDoc(target, score('ann', 50000)));
  await assertFails(setDoc(target, { by: 'ann', scores: { ann: 50000, bo: 75000 } }));
  await assertFails(deleteDoc(target));

  const finish = (db, by, points) => runTransaction(db, async tx => {
    const board = ref(db);
    const snapshot = await tx.get(board);
    if (snapshot.data().scores[by] < points) tx.set(board, score(by, points), { merge: true });
  });
  await Promise.all([finish(phone, 'ann', 50000), finish(laptop, 'ann', 75000), finish(other, 'bo', 100000)]);
  assert.deepEqual((await read(target)).scores, { ann: 75000, bo: 100000 });

  await closed(env.unauthenticatedContext().firestore(), today);
  await closed(anonContext(env, 'unsigned').firestore(), today);
  await closed(env.authenticatedContext('owner', { email: 'headchef@test.local', email_verified: true,
    firebase: { sign_in_provider: 'google.com' } }).firestore(), today);
  await seed({ 'config/main': { ...cfg, staffIds: ['bo'] } });
  await closed(phone, today);
  await seed({ 'config/main': cfg, 'pinset/ann': { at: 2 } });
  await closed(phone, today);
});
console.log('PASS kitchen ladder: daily boundary, separate orders and modes, live updates, best scores and personal sessions.');
