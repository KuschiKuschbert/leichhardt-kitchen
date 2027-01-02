// Undo's write is sent once (js/prep-expiry-store.js, undoLabel()). The real Firebase SDK, the version the book loads,
// against the emulator through a proxy that can be cut. By default a transaction is tried five times, so a tap with no
// signal lands by itself when the signal returns: the first case shows that, the second that one attempt does not.
// Node talks to Firestore over gRPC and a browser does not; the retrying is the SDK's own code in both.
import assert from 'node:assert/strict';
import { connect, createServer } from 'node:net';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, doc, getDocFromServer, getFirestore, runTransaction, setDoc, setLogLevel, terminate } from 'firebase/firestore';

setLogLevel('silent');
const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
const CUT_MS = 300, LATER_MS = 5000;
const sleep = ms => new Promise(done => setTimeout(done, ms));
const sockets = new Set();
let server;
function up(at) {
  server = createServer(phone => {
    const out = connect(Number(port), host);
    for (const s of [phone, out]) { sockets.add(s); s.on('error', () => {}); s.on('close', () => { phone.destroy(); out.destroy(); }); }
    phone.pipe(out).pipe(phone);
  });
  return new Promise(done => server.listen(at, '127.0.0.1', () => done(server.address().port)));
}
function down() { sockets.forEach(s => s.destroy()); sockets.clear(); return new Promise(done => server.close(done)); }
const apps = [];
function client(name, h, p) {
  const app = initializeApp({ projectId: 'demo-undo-once' }, name), db = getFirestore(app);
  connectFirestoreEmulator(db, h, Number(p)); apps.push({ app, db });
  return db;
}

const server0 = client('direct', host, port);
for (const [name, options, answer, made] of [['by default', undefined, 'sent', ''], ['one attempt', { maxAttempts: 1 }, 'unavailable', 'today']]) {
  await setDoc(doc(server0, 'tubs/' + name), { made: 'today' });
  const at = await up(0); await down();
  const phone = client(name, '127.0.0.1', at);
  const sent = runTransaction(phone, async tx => { tx.update(doc(phone, 'tubs/' + name), { made: '' }); }, options).then(() => 'sent', e => e.code);
  await sleep(CUT_MS);
  await up(at);
  assert.equal(await sent, answer, name);
  await sleep(LATER_MS);
  assert.equal((await getDocFromServer(doc(server0, 'tubs/' + name))).data().made, made, name + ': what the server holds after the signal is back');
  await down();
  console.log('PASS ' + name + (answer === 'sent' ? ': a tap with no signal lands later by itself' : ': a tap with no signal is never sent'));
}
for (const { app, db } of apps) { await terminate(db); await deleteApp(app); }
