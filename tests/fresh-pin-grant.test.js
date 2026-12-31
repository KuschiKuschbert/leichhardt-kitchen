// A fresh PIN starts clean (31 Dec 2026, docs/device-sessions.md). An admin grant this device kept from an earlier unlock
// goes in the same write that opens the next session, and only there: a lock and a Sign out send no delete of their own
// for it without Google, because one that waits for signal could land on a newer sign-in in another tab. Before, a grant that stayed made the server refuse some of
// the head chef's changes. Nobody gets more than before: the head chef's Google still writes the new grant by itself.
const fs = require('fs'), path = require('path');
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const UID = 'anon-test', GRANT = key('adminDevices', UID), SESSION = key('sessions', UID);
const stamp = at => ({ __fakeTimestamp: at });
const cutoff = Date.parse(L.ymd(new Date(L.NOW)) + 'T04:00:00+10:00');
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true, ping: role !== 'staff' });
const PINS = { hc: '4444', plat: '6161', sam: '1111', ann: '2222' };
const people = [person('hc', 'Hana', 'head'), person('plat', 'Pat', 'sous'), person('sam', 'Sam', 'sous'), person('ann', 'Ann', 'staff')];
const base = { [key('config', 'main')]: { people, headId: 'hc', staffIds: people.map(p => p.id), sousIds: ['hc', 'plat', 'sam'], pingIds: ['hc', 'plat', 'sam'] } };
for (const p of people) {
  base[key('pinset', p.id)] = { at: 1 }; base[key('staffpins', p.id)] = { hash: L.sha('lk:' + p.id + ':' + PINS[p.id]) };
  base[key('drinks', p.id)] = { kind: 'flat', size: 'reg', at: L.NOW - 86400000, by: p.id };
}
// from an earlier unlock of the head chef on this device
const LEFT = { by: 'hc', pinAt: 1, issuedAt: stamp(L.NOW - 7200000), exp: cutoff + 86400000, googleUid: 'owner', at: stamp(L.NOW - 7200000), v: 2 };
const left = { ...base, [GRANT]: LEFT };
const venueInit = () => {
  window.__fakePlatform = { email: 'platform@test.local', id: 'plat' };
  window.__fakeGoogleUser = { uid: 'google-plat', email: 'platform@test.local', emailVerified: true, isAnonymous: false, authTime: Math.floor(Date.now() / 1000) };
};

const at = (p, k) => p.evaluate(k => __fake.dump()[k] || null, k);
const leave = p => p.evaluate(a => __fake.write(a.k, a.v), { k: GRANT, v: LEFT });
const state = p => p.evaluate(() => { const s = LK_PREP.state; return { who: s.who || '', authed: !!s.authed, level: s.level || '', locked: !!s.privacyLocked, google: !!s.user, inside: LK_PREP.privateAccess(), unsent: !!LK_PREP.unsent() }; });
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 400); };
const toPrep = async p => { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); };
const boxes = async (p, who) => {
  if (!await p.$('#pf1') && !await p.$('.p-name') && !await p.$('.p-shift')) await toPrep(p);
  const name = '.p-name[data-id="' + who + '"]';
  if (!await p.$('#pf1') && await p.$(name)) { await p.click(name); await L.settle(p, 300); }
};
const pin = async (p, who) => {
  await boxes(p, who); await p.fill('#pf1', PINS[who]);
  await L.waitFor(p, who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who, 8000); await L.settle(p, 500);
};
const owner = p => L.waitFor(p, () => LK_PREP.state.level === 'owner' && LK_PREP.ownerHere(), null, 8000).then(() => true, () => false);
const signOut = async p => {
  await toPrep(p); await p.evaluate(() => { const g = document.querySelector('.nt-got'); if (g) g.click(); });
  await p.click('.wtop-who'); await L.settle(p, 200); await p.click('.wm [data-who="out"]'); await L.settle(p, 500);
};
// the write that opened the last session: what went with it, and from which sign-in
const opening = p => p.evaluate(k => { const w = __fake.writes.filter(b => b.some(o => o.path === k && o.kind === 'set')).pop() || []; return w.map(o => o.kind + ' ' + o.path.split('/')[2] + ' ' + (o.app || '')).sort(); }, SESSION);
const ms = v => v == null ? null : typeof v === 'number' ? v : v.__fakeTimestamp != null ? v.__fakeTimestamp : v.seconds * 1000 + (v.nanoseconds || 0) / 1e6;
const matches = (g, s, by) => !!g && !!s && g.by === by && s.by === by && g.pinAt === s.pinAt && g.exp === s.exp && ms(g.issuedAt) === ms(s.issuedAt);
// a grant of the device's own that opens nothing by itself: an admin only read, asked for as the device
const adminRead = p => p.evaluate(async () => {
  const fb = await LK_PREP.book().ready();
  try { await fb.fs.getDocFromServer(fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'config', 'admins')); return 'allowed'; } catch (e) { return e.code; }
});

(async () => {
  const b = await L.start();
  async function step(label, opt, go) {
    let p;
    try { p = await L.open(b, opt.hash || '#/prep', Object.assign({ wait: 1400, touch: true, extra: left }, opt)); await go(p, label + ': '); ok(!p.errors.length, label + ': no page errors ' + p.errors.join(' | ')); }
    catch (e) { ok(false, label + ': ' + String(e.message || e).split('\n')[0]); }
    if (p) await p.context().close();
  }

  /* ---------- the fault: the grant's delete does not reach the server at the lock ---------- */
  for (const how of ['refused', 'no answer']) await step('head chef, grant ' + how + ' at the lock', { who: 'hc', admin: true, deviceMode: 'shared', extra: base }, async (p, say) => {
    ok(await owner(p) && !!await at(p, GRANT), say + 'they are in with Google');
    await p.evaluate(h => { __fake[h === 'refused' ? 'deny' : 'mute'] = /\/adminDevices\//; }, how);
    await run(p, 11 * 60000); let s = await state(p);
    ok(s.locked && !s.inside && !s.google && !await at(p, SESSION), say + 'the screen locks and the session ends all the same ' + JSON.stringify(s));
    ok(!!await at(p, GRANT), say + '(the grant is still on the server, as the case needs)');
    await p.reload({ waitUntil: 'load' }); await L.settle(p, 1500);   // the server answers again
    await pin(p, 'hc'); s = await state(p);
    ok(s.inside && s.level !== 'owner' && !s.google, say + 'a fresh PIN without Google lets them in, not as admin ' + JSON.stringify(s));
    ok(!await at(p, GRANT), say + 'and the old grant is gone');
    ok(!s.unsent, say + 'nothing waits to be sent');
  });

  /* ---------- a grant that is still there when the next session opens goes in the same write ---------- */
  for (const mode of ['personal', 'shared']) for (const who of ['hc', 'ann']) await step(who + ' types the PIN, ' + mode, { who, dailyLocked: true, deviceMode: mode }, async (p, say) => {
    await boxes(p, who); await leave(p); const reads = await p.evaluate(() => __fake.reads.length);
    await pin(p, who); const s = await state(p);
    ok(s.inside && s.level !== 'owner' && !s.unsent, say + 'in, with nothing waiting to be sent ' + JSON.stringify(s));
    ok(!await at(p, GRANT), say + 'the leftover grant is gone');
    const w = await opening(p);
    ok(JSON.stringify(w) === '["delete adminDevices [DEFAULT]","set sessions [DEFAULT]"]', say + 'one write from this device did both ' + JSON.stringify(w));
    ok(await adminRead(p) === 'permission-denied', say + 'admin only data stays closed');
    ok(!(await p.evaluate(n => __fake.reads.slice(n), reads)).some(x => /adminDevices/.test(x)), say + 'the grant is never read');
  });
  await step('a cook taps their name', { who: 'ann', noTok: true, deviceMode: 'shared', extra: base }, async (p, say) => {
    await pin(p, 'ann'); await L.waitFor(p, () => (JSON.parse(localStorage.getItem('lk.prep.shift') || '{}').l || []).some(x => x.id === 'ann' && x.p), null, 5000);
    await run(p, 11 * 60000); if (!await p.$('.p-shift')) await toPrep(p);
    await leave(p); await p.click('.p-shift-name[data-id="ann"]');
    ok(await L.waitFor(p, () => LK_PREP.privateAccess(), null, 6000).then(() => true, () => false), say + 'Ann is back in with one tap'); await L.settle(p, 300);
    const w = await opening(p), s = await state(p);
    ok(!await at(p, GRANT) && JSON.stringify(w) === '["delete adminDevices [DEFAULT]","set sessions [DEFAULT]"]', say + 'the leftover grant went in the same write ' + JSON.stringify(w));
    ok(s.level !== 'owner' && await adminRead(p) === 'permission-denied' && !s.unsent, say + 'admin only data stays closed, and nothing waits to be sent');
  });

  /* ---------- a lock and a Sign out with no Google leave it to the next PIN ---------- */
  for (const how of ['lock', 'Sign out']) await step('a ' + how + ' with no Google', { who: 'hc', deviceMode: 'shared' }, async (p, say) => {
    ok(!(await state(p)).google && !!await at(p, GRANT), say + 'in on the PIN alone, with a grant left');
    if (how === 'lock') await run(p, 11 * 60000); else await signOut(p);
    ok(!(await state(p)).inside && !await at(p, SESSION), say + 'the session ends');
    ok(!(await p.evaluate(() => __fake.writes.flat().some(o => /adminDevices/.test(o.path)))), say + 'no delete of the grant is sent on its own');
    const next = how === 'lock' ? 'hc' : 'ann'; await pin(p, next); ok(!await at(p, GRANT), say + 'the next PIN here takes it off');
  });

  /* ---------- two tabs of one shared screen, one server: what an old tab sends late ---------- */
  const store = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-firestore.js'), 'utf8') + "\nwindow.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });\n";
  // the other tab: the head chef's PIN, then Google
  const second = async (p, say) => {
    const q = await p.context().newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(e.message)); q.loading = 0;
    await q.goto(p.url()); await run(q, 2500); await run(q, 22000); await pin(q, 'hc');
    await q.evaluate(() => { location.hash = '#/admin'; }); await L.settle(q, 600); await q.click('[data-p="signin"]');
    ok(await owner(q) && matches(await at(q, GRANT), await at(q, SESSION), 'hc') && await adminRead(q) === 'allowed', say + 'the other tab is in with the PIN and Google');
    return q;
  };
  const stays = async (q, was, say) => {
    ok(JSON.stringify([await at(q, GRANT), await at(q, SESSION)]) === was, say + 'the other tab\'s session and grant are as they were');
    ok((await state(q)).level === 'owner' && await adminRead(q) === 'allowed', say + 'and its admin still works on the server');
    ok(!q.errs.length, say + 'no errors in the other tab ' + q.errs.join(' | '));
  };
  const both = async q => JSON.stringify([await at(q, GRANT), await at(q, SESSION)]);
  await step('two tabs, the old one locks with no signal for the grant', { who: 'hc', deviceMode: 'shared', fakeSDK: { 'firebase-firestore.js': store } }, async (p, say) => {
    await p.evaluate(() => { __fake.late = /\/adminDevices\//; }); await run(p, 11 * 60000);
    ok((await state(p)).locked && !await at(p, SESSION), say + 'it locks, and its session is gone from the server');
    const q = await second(p, say), was = await both(q);
    await p.evaluate(() => __fake.land()); await run(q, 1500);
    await stays(q, was, say + 'its signal is back, ');
  });
  await step('two tabs, a PIN typed in the old one lands too late', { who: 'hc', dailyLocked: true, deviceMode: 'shared', extra: base, fakeSDK: { 'firebase-firestore.js': store } }, async (p, say) => {
    await boxes(p, 'hc'); await p.evaluate(() => { __fake.late = /\/sessions\//; }); await p.fill('#pf1', PINS.hc); await L.settle(p, 600);
    const q = await second(p, say); await run(q, 125000); const was = await both(q);
    ok(await p.evaluate(() => __fake.land()) === 1, say + 'the write that opens its session lands now'); await run(q, 1500);
    await stays(q, was, say + 'the server refuses it whole, ');
  });
  await step('two tabs, a name tapped in the old one lands late', { who: 'ann', noTok: true, deviceMode: 'shared', extra: base, fakeSDK: { 'firebase-firestore.js': store } }, async (p, say) => {
    await pin(p, 'ann'); await L.waitFor(p, () => (JSON.parse(localStorage.getItem('lk.prep.shift') || '{}').l || []).some(x => x.id === 'ann' && x.p), null, 5000);
    await run(p, 11 * 60000); if (!await p.$('.p-shift')) await toPrep(p);
    await p.evaluate(() => { __fake.late = /\/sessions\/[^/]+$/; }); await p.click('.p-shift-name[data-id="ann"]'); await run(p, 9000);
    ok(!(await state(p)).inside, say + 'after 8 seconds it gives up, and the write still waits');
    const q = await p.context().newPage(); q.loading = 0; await q.goto(p.url()); await run(q, 2500);
    if (!await q.$('.p-shift') && !await q.$('#pf1')) await toPrep(q);
    if (await q.$('.p-shift')) { await q.click('[data-p="who-change"]'); await L.settle(q, 500); }
    await pin(q, 'hc'); await q.evaluate(() => { location.hash = '#/admin'; }); await L.settle(q, 600); await q.click('[data-p="signin"]');
    ok(await owner(q), say + 'the head chef is in on the other tab with Google');
    const before = await at(q, SESSION); await p.evaluate(() => __fake.land()); await run(q, 1500);
    const s = await at(q, SESSION), g = await at(q, GRANT);
    ok(s && s.by === 'ann' && ms(s.issuedAt) !== ms(before.issuedAt) && !g, say + 'the session there now is Ann\'s, as with the session alone, and the grant of the one it replaced went with it');
    ok(await adminRead(p) === 'permission-denied' && !(await state(p)).inside, say + 'nobody gets admin from it');
  });

  /* ---------- the owner with Google gets the new grant straight after ---------- */
  await step('head chef with Google, personal, the next morning', { hash: '#/admin', who: 'hc', admin: true, deviceMode: 'personal', extra: base, clock: cutoff - 60000, sessionExp: cutoff }, async (p, say) => {
    ok(await owner(p), say + 'Admin is open before 04:00'); const was = await at(p, GRANT);
    await run(p, 90000); ok((await state(p)).locked, say + '04:00 locks');
    await pin(p, 'hc'); ok(await owner(p), say + 'the PIN opens Admin again, Google was kept');
    const g = await at(p, GRANT), s = await at(p, SESSION);
    ok(matches(g, s, 'hc') && ms(g.issuedAt) !== ms(was.issuedAt), say + 'the grant is a new one, for exactly this session');
    ok(await adminRead(p) === 'allowed' && !(await state(p)).unsent, say + 'admin data opens');
  });
  await step('head chef with Google, shared, after the idle lock', { hash: '#/admin', who: 'hc', admin: true, deviceMode: 'shared', extra: base }, async (p, say) => {
    ok(await owner(p), say + 'Admin is open'); await run(p, 11 * 60000);
    await leave(p); await pin(p, 'hc'); ok((await state(p)).level !== 'owner' && !await at(p, GRANT), say + 'the PIN alone is not admin');
    await p.evaluate(() => { location.hash = '#/admin'; }); await L.settle(p, 600); await p.click('[data-p="signin"]');
    ok(await owner(p) && matches(await at(p, GRANT), await at(p, SESSION), 'hc'), say + 'Google opens Admin with a grant for exactly this session');
  });
  await step('the second venue\'s platform owner, the next morning', { hash: '#/admin', who: 'plat', ownerGoogle: false, deviceMode: 'personal', init: venueInit, clock: cutoff - 5 * 60000, sessionExp: cutoff,
    extra: { ...base, [key('config', 'platform')]: { id: 'plat' } } }, async (p, say) => {
    await L.waitFor(p, () => !!document.querySelector('[data-p="signin"]'), null, 8000); await p.click('[data-p="signin"]');
    ok(await owner(p), say + 'Admin is open before 04:00');
    await run(p, 6 * 60000); await pin(p, 'plat');
    ok(await owner(p) && matches(await at(p, GRANT), await at(p, SESSION), 'plat'), say + 'his PIN opens Admin again, with a grant in his own name for exactly this session');
  });

  /* ---------- weak signal and no signal ---------- */
  for (const who of ['hc', 'ann']) await step(who + ' with no signal at the PIN', { who, dailyLocked: true, deviceMode: 'shared' }, async (p, say) => {
    await boxes(p, who); await leave(p); await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.fill('#pf1', PINS[who]); await L.settle(p, 600);
    ok(!(await state(p)).inside, say + 'the PIN waits for the signal');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    ok(await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000).then(() => true, () => false), say + 'in once it is back'); await L.settle(p, 500);
    const s = await state(p);
    ok(!await at(p, GRANT) && !s.unsent && s.level !== 'owner', say + 'the leftover grant is gone and nothing waits to be sent ' + JSON.stringify(s));
  });

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
