// The mark for a past day is not lost at a lock, a handover or a reload (30 Dec 2026). Two past days ticked within
// 5 seconds: the first is marked at once, the second waits (markPast()). Locked meanwhile, its mark never went, and other
// phones kept that day as it was. Now the day waits on the device (lk.past.wait) and the next chef in sends it as
// themselves. Never a cook, and never to another kitchen. Two made-up kitchens.
const fs = require('fs'), path = require('path');
const L = require('./lib');
const { R, ok } = L.results();
const NEXT = '4321', KEPT = 'lk.past.wait', PINS = { sam: '1111', ann: '2222', bo: '3333' };
const old = (...x) => ['kitchens', L.PIN, ...x].join('/'), next = (...x) => ['kitchens', NEXT, ...x].join('/');
const day = n => L.ymd(new Date(L.NOW - n * 86400000)), CFG = old('config', 'main'), BEFORE = L.NOW - 3600000;
// Sam is the head chef, Ann a sous chef, Bo a cook. Another phone's fix this morning named day 5
function book() {
  const cfg = JSON.parse(JSON.stringify(L.seed()[CFG]));
  cfg.people.forEach(q => { if (q.id === 'ann') Object.assign(q, { role: 'sous', add: true, tick: true, del: true }); });
  Object.assign(cfg, { headId: 'sam', sousIds: ['sam', 'ann'], pastEdit: { p: BEFORE, pDays: [day(5)], pPrev: BEFORE - 7200000, pFor: BEFORE } });
  const x = { [CFG]: cfg }, all = L.seed({ [CFG]: cfg });
  Object.keys(all).forEach(k => { if (!/\/(items|lines)\//.test(k)) x[k.replace(old(), next())] = JSON.parse(JSON.stringify(all[k])); });
  delete x[next('config', 'main')].pastEdit;
  [1, 2, 3].forEach(n => { x[old('days', day(n), 'items', 'y' + n)] = { text: 'Past job ' + n, station: 'Larder', qty: '', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - n * 86400000, done: false, deleted: false }; });
  return x;
}
const mark = (p, k) => p.evaluate(k => (__fake.dump()[k] || {}).pastEdit || {}, k || CFG);
const stamps = p => p.evaluate(k => [].concat.apply([], __fake.writes).filter(o => o.path === k && o.data && o.data.pastEdit).map(o => ({ by: o.data.by, days: o.data.pastEdit.pDays })), CFG);
const kept = p => p.evaluate(k => localStorage.getItem(k) || '', KEPT);
const names = m => (m.pDays || []).slice().sort().join();
async function goBack(p, n) { for (let i = 0; i < n; i++) { await p.click('[data-p="day"][data-d="-1"]'); await L.settle(p, 250); } }
async function tick(p, n) {
  await L.waitFor(p, id => !!document.querySelector('[data-p="tick"][data-id="' + id + '"]'), 'y' + n, 4000);
  await L.tap(p, '[data-p="tick"][data-id="y' + n + '"]');
  // a shared device asks who did it: the chef who is signed in
  if (await p.evaluate(() => LK_DEVICE.mode() === 'shared')) await p.click('.pt-recent [data-pt="choose"][data-id="sam"]', { timeout: 3000 });
  await L.waitFor(p, k => (__fake.dump()[k] || {}).done === true, old('days', day(n), 'items', 'y' + n), 4000);
}
// the wait of up to 5 seconds ends when the check says so, not on a slow computer's clock: its timer is held here
function holdWait() {
  const real = window.setTimeout; window.__waits = [];
  window.setTimeout = function (fn) { if (typeof fn === 'function' && /markPastNow/.test(String(fn))) { window.__waits.push(fn); return -1; } return real.apply(window, arguments); };
}
async function waitEnds(p) { ok(await p.evaluate(() => { const l = window.__waits.splice(0); l.forEach(f => f()); return l.length; }) === 1, 'the test is real: the second mark was waiting'); await L.settle(p, 400); }
// two past days inside the 5 seconds: day 1 marked, day 2 still waiting
async function two(p, name) {
  await goBack(p, 1); await tick(p, 1);
  await L.waitFor(p, a => ((__fake.dump()[a.k].pastEdit || {}).pDays || []).indexOf(a.d) >= 0, { k: CFG, d: day(1) }, 4000);
  await goBack(p, 1); await tick(p, 2);
  await L.waitFor(p, () => window.__waits.length === 1, null, 4000);   // its save is answered, its mark waits
  const m = await mark(p);
  ok(names(m) === [day(1), day(5)].sort().join(), name + ': set up, the first day is marked and the second still waits (' + names(m) + ')');
}
async function signIn(p, id) {
  if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + id + '"]'); await p.waitForSelector('#pf1'); }
  await p.fill('#pf1', PINS[id]);
  await L.waitFor(p, id => LK_PREP.state.who === id && LK_PREP.privateAccess() && LK_PREP.state.configFull, id, 8000); await L.settle(p, 500);
}
// the screen locks, Not me, and the next person's own PIN (a first sign-in opens Home, so back to Prep first)
async function handOver(p, id) { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 400); await p.evaluate(() => LK_PREP.nightLock()); await L.settle(p, 300); await p.click('[data-p="who-change"]'); await L.settle(p, 300); await signIn(p, id); }
async function run(name, f) { let p; const b = run.b; try { await f(async (hash, o) => (p = await L.open(b, hash, Object.assign({ who: 'sam', extra: book(), wait: 1500, init: holdWait }, o)))); ok(!p.errors.length, name + ': no page errors ' + p.errors.join(' | ')); } catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); } if (p) await p.context().close(); }

(async () => {
  const b = run.b = await L.start();

  await run('handover', async open => {
    const p = await open('#/prep', { deviceMode: 'shared' });
    await two(p, 'handover');
    await handOver(p, 'bo');
    await waitEnds(p);
    ok(names(await mark(p)) === [day(1), day(5)].sort().join() && (await stamps(p)).every(s => s.by === 'sam'), 'handover: nothing is sent while a cook is signed in');
    const k = JSON.parse(await kept(p) || 'null');
    ok(k && JSON.stringify(k) === JSON.stringify({ p: [day(2)] }), 'handover: only the date waits on the device, no name and no PIN (' + JSON.stringify(k) + ')');
    await handOver(p, 'ann');
    await L.waitFor(p, a => ((__fake.dump()[a.k].pastEdit || {}).pDays || []).indexOf(a.d) >= 0, { k: CFG, d: day(2) }, 4000).catch(() => {});
    const m = await mark(p), w = await stamps(p);
    ok(names(m) === [day(1), day(2), day(5)].sort().join() && m.pFor === m.p, 'handover: the next chef in sends the day that waited (' + names(m) + ')');
    ok(m.pPrev === BEFORE - 7200000, 'handover: the stamp carries on from the one before, so other phones miss no day');
    ok(w.length === 2 && w[1].by === 'ann', 'handover: sent once, as the chef who is signed in (' + JSON.stringify(w.map(s => s.by)) + ')');
    ok(!await kept(p), 'handover: once saved, nothing waits on the device');
    await handOver(p, 'sam');
    ok((await stamps(p)).length === 2, 'handover: a later sign-in sends nothing more');
  });

  await run('same chef', async open => {
    const p = await open('#/prep', { deviceMode: 'shared' });
    await two(p, 'same chef');
    await p.evaluate(() => LK_PREP.nightLock()); await waitEnds(p);
    await signIn(p, 'sam'); await L.settle(p, 500);
    ok(names(await mark(p)) === [day(1), day(2), day(5)].sort().join(), 'same chef: a lock longer than the 5 seconds, then their own PIN sends it');
  });

  await run('reload', async open => {
    const p = await open('#/prep');
    await two(p, 'reload');
    await p.reload(); await L.settle(p, 2000);
    await L.waitFor(p, a => ((__fake.dump()[a.k].pastEdit || {}).pDays || []).indexOf(a.d) >= 0, { k: CFG, d: day(2) }, 4000).catch(() => {});
    const m = await mark(p);
    ok(names(m) === [day(1), day(2), day(5)].sort().join() && m.pPrev === BEFORE - 7200000, 'reload: the day that waited is sent once the book is open again (' + names(m) + ')');
    ok((await stamps(p)).length === 1 && !await kept(p), 'reload: sent once, and nothing waits any more');
  });

  await run('two tabs', async open => {
    // the stand-in's server is one for both tabs
    const peer = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-firestore.js'), 'utf8') + "\nwindow.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });\n";
    const p = await open('#/prep', { fakeSDK: { 'firebase-firestore.js': peer } });
    await two(p, 'two tabs');
    const q = await p.context().newPage();
    await q.goto(p.url()); await L.settle(q, 1500);
    await L.waitFor(q, k => !localStorage.getItem(k), KEPT, 4000);
    ok((await stamps(q)).length === 1 && names(await mark(q)) === [day(1), day(2), day(5)].sort().join(), 'two tabs: the second tab sends the day that waited');
    await waitEnds(p);
    ok((await stamps(p)).length === 1, 'two tabs: the first tab does not send it again');
  });

  await run('no room', async open => {
    const p = await open('#/prep');
    await p.evaluate(k => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === k) throw new Error('full'); return set.call(this, key, v); }; }, KEPT);
    await two(p, 'no room');
    await waitEnds(p);
    ok(!await kept(p) && names(await mark(p)) === [day(1), day(2), day(5)].sort().join(), 'no room: a day the phone could not keep is still sent');
  });

  await run('refused', async open => {
    const p = await open('#/prep');
    await p.evaluate(() => { __fake.deny = /config\/main$/; });
    await goBack(p, 1); await tick(p, 1); await L.settle(p, 400);
    ok(/"p":\["/.test(await kept(p)) && names(await mark(p)) === day(5), 'refused: a mark the server did not take still waits');
    await p.reload(); await L.settle(p, 2000);
    ok(names(await mark(p)) === [day(1), day(5)].sort().join() && !await kept(p), 'refused: it goes the next time a chef is in');
  });

  await run('another kitchen PIN', async open => {
    const p = await open('#/prep', { admin: true, deviceMode: 'personal' });
    await two(p, 'another kitchen PIN');
    ok(!!await kept(p), 'another kitchen PIN: a day waits on the device');
    await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 400); await L.setRow(p, 'kpin');
    await p.click('[data-act="stkpin"]'); await L.settle(p, 100); await p.click('[data-act="stkpin"]'); await L.settle(p, 300);
    ok(!await kept(p), 'another kitchen PIN: the day goes with the kitchen it belongs to');
    await L.waitFor(p, () => !!document.querySelector('#p-pin'), null, 5000);
    await p.fill('#p-pin', NEXT); await L.settle(p, 300); if (await p.$('[data-p="pin-go"]')) await p.click('[data-p="pin-go"]'); await L.settle(p, 1200);
    await signIn(p, 'sam'); await waitEnds(p);
    ok(await p.evaluate(() => LK_PREP.state.pin) === NEXT && !Object.keys(await mark(p, next('config', 'main'))).length, 'another kitchen PIN: nothing is sent to the new kitchen');
  });

  await run('moved to a new PIN', async open => {
    const p = await open('#/admin', { admin: true, wait: 1800 });
    await L.adminTab(p, 'tools'); await L.settle(p, 200);
    await p.evaluate(([k, d]) => { localStorage.setItem(k, JSON.stringify({ p: [d] })); __fake.rulesFor = ['4321']; }, [KEPT, day(2)]);
    await p.fill('#a-newpin', NEXT); await p.fill('#a-newpin2', NEXT);
    await p.click('[data-p="move-pin"]'); await L.settle(p, 150); await p.click('[data-p="move-pin"]');
    await L.waitFor(p, () => !LK_PREP.state.moving, null, 15000); await L.settle(p, 1200);
    ok(await p.evaluate(() => LK_PREP.state.pin) === NEXT && !await kept(p), 'moved to a new PIN: the waiting day goes with the old one');
    ok(!names(await mark(p, next('config', 'main'))).includes(day(2)), 'moved to a new PIN: the new kitchen never hears of it');
  });

  await run('a tab left behind', async open => {
    const p = await open('#/prep');
    await goBack(p, 1);
    await p.evaluate(x => { localStorage.setItem('lk.prep.pin', x); }, NEXT);   // another tab changed the device's kitchen PIN
    await tick(p, 1); await L.settle(p, 300);
    ok(!await kept(p), 'a tab left behind: a tab still on the old kitchen PIN keeps no day for the new one');
  });

  await b.close();
  L.report(R);
})();
