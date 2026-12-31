// Tap your name on a shared screen (head chef, 1 Dec 2026, docs/shift-pin-options/brief.md). The 10-minute lock stays.
// A cook who typed their PIN on this screen this shift taps their name to come back; chefs always type their PIN; from
// the shift change (16:00 unless the admin moves it) everyone types it once more. The test clock opens at 14:00.
const L = require('./lib');
const { R, ok } = L.results();
const CFG = 'kitchens/' + L.PIN + '/config/main';
const privateOn = p => p.evaluate(() => LK_PREP.privateAccess());
const whoNow = p => p.evaluate(() => LK_PREP.state.who);
const card = p => p.$('.p-shift');
const names = p => p.$$eval('.p-shift-name .p-shift-who', l => l.map(x => x.textContent));
async function typePin(p, pin) { await p.fill('#pf1', pin); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000); await L.settle(p, 300); }
async function pick(p, id, pin) {
  // Not me (signed in) or Someone else (locked) goes to Who are you?, then the name and the PIN
  if (await privateOn(p)) { await L.notYou(p); if (await privateOn(p)) await L.notYou(p); }
  else { await p.click('[data-p="who-change"]'); await L.settle(p, 300); }
  if (!(await p.$('.p-name[data-id="' + id + '"]')) && await p.$('.wall-sign a[href="#/prep"]')) { await p.click('.wall-sign a[href="#/prep"]'); await L.settle(p, 400); }
  await p.click('.p-name[data-id="' + id + '"]'); await L.settle(p, 300); await typePin(p, pin);
}
// the lock; a first PIN of the day opened Home, where Kitchen sign in goes to the names
async function lock(p) {
  await p.clock.runFor(11 * 60000); await L.settle(p, 400);
  if (!(await p.$('.p-shift')) && await p.$('.wall-sign a[href="#/prep"]')) { await p.click('.wall-sign a[href="#/prep"]'); await L.settle(p, 500); }
}
(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/prep', { who: 'ann', noTok: true, touch: true, deviceMode: 'shared', wait: 1200 });
  ok(!(await card(p)) && !!(await p.$('#pf1')), 'shared: the first time this shift, Ann types her PIN');
  await typePin(p, '2222');
  ok(await privateOn(p), 'shared: Ann is in with her PIN');
  await L.waitFor(p, () => (JSON.parse(localStorage.getItem('lk.prep.shift') || '{}').l || []).some(x => x.id === 'ann' && x.p), null, 4000);
  ok(await p.evaluate(path => Object.keys(__fake.dump()).some(k => k.endsWith('/passes/ann')), CFG), 'shared: her PIN wrote a pass for this shift');

  // the lock: the list goes, and Ann's name is one tap back in. Her first PIN of the day opened Home: locked, Home
  // shows Kitchen sign in, which goes to the names (one more tap there)
  await p.clock.runFor(11 * 60000); await L.settle(p, 400);
  if (await p.evaluate(() => location.hash) === '#/') { ok(!!(await p.$('.wall-sign a[href="#/prep"]')), 'Home locked: Kitchen sign in shows'); await p.click('.wall-sign a[href="#/prep"]'); await L.settle(p, 500); }
  ok(!await privateOn(p) && !!(await card(p)) && !(await p.$('.nb-row')), 'lock: the list is hidden and Tap your name shows');
  ok(JSON.stringify(await names(p)) === '["Ann"]', 'lock: Ann is on the card');
  ok(/until 16:00/.test(await p.textContent('.p-shift .hint')), 'lock: the card says the names work until 16:00');
  await p.click('.p-shift-name[data-id="ann"]');
  await L.waitFor(p, () => LK_PREP.privateAccess(), null, 6000); await L.settle(p, 300);
  ok(await whoNow(p) === 'ann' && !(await p.$('#pf1')), 'tap: Ann is back in with one tap, no PIN');
  ok(/Working as Ann/.test(await p.textContent('.p-toast')), 'tap: the slip says Working as Ann');
  if (await p.evaluate(() => location.hash) !== '#/prep') { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); }
  const rows = await p.$$eval('.nb-row', l => l.map(x => Math.round(x.getBoundingClientRect().top)));
  // the first touch is real work: a tick on the first line. It works (Who did this? opens), and the slip goes
  await p.locator('.nb-row .nb-box').first().click(); await L.settle(p, 400);
  ok(!!(await p.$('#pt-sheet')), 'tap: the first tick after the name tap works (Who did this? opens)');
  ok(!(await p.$('.p-toast')) || !/Working as/.test(await p.textContent('.p-toast')), 'tap: the slip goes at the first touch');
  await p.keyboard.press('Escape'); await L.settle(p, 300);
  ok(JSON.stringify(rows) === JSON.stringify(await p.$$eval('.nb-row', l => l.map(x => Math.round(x.getBoundingClientRect().top)))), 'tap: no line moved when the slip went');
  // work Ann has not sent yet keeps the screen for her: Bo's name is refused, Ann's name finishes it under her name
  await p.evaluate(() => { __fake.mode = 'hold'; });
  await p.fill('#p-text', 'Laksa paste held'); await p.keyboard.press('Enter'); await L.settle(p, 400);
  await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
  await p.evaluate(() => { localStorage.setItem('lk.prep.shift', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('lk.prep.shift')), { l: JSON.parse(localStorage.getItem('lk.prep.shift')).l.concat([{ id: 'bo', at: 1, p: true }]) }))); });
  await lock(p);
  ok(/Ann's work is kept in this tab\. Ann taps their name to finish it\./.test(await p.textContent('.p-shift')), 'unsent: the card says Ann\'s work waits for her name');
  await p.click('.p-shift-name[data-id="bo"]'); await L.settle(p, 400);
  ok(!await privateOn(p) && /Ann taps their name to finish sending it/.test(await p.textContent('.p-toast')), 'unsent: Bo\'s name is refused, and the slip says why');
  // the signal comes back: the line goes as Ann, never as Bo; then Ann's name takes her back in
  await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
  await L.waitFor(p, () => Object.entries(__fake.dump()).some(([k, v]) => /\/items\//.test(k) && v && /laksa paste held/i.test(v.text || '')), null, 6000);
  ok(await p.evaluate(() => Object.entries(__fake.dump()).some(([k, v]) => /\/items\//.test(k) && v && /laksa paste held/i.test(v.text || '') && v.by === 'ann')), 'unsent: the held line is saved as Ann, not as Bo');
  if (!(await p.$('.p-shift-name[data-id="ann"]'))) { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); }
  await p.click('.p-shift-name[data-id="ann"]');
  await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'ann', null, 6000);
  await L.waitFor(p, () => !LK_PREP.unsent(), null, 6000);
  ok(true, 'unsent: Ann taps her name, and the saved line\'s answer finishes for her (nothing left waiting)');

  // Bo signs in with his PIN; after the lock both names show, in the order they typed their PIN
  await pick(p, 'bo', '3333');
  ok(await whoNow(p) === 'bo', 'Bo is in with his PIN');
  await lock(p);
  ok(JSON.stringify(await names(p)) === '["Ann","Bo"]', 'lock: Ann and Bo, in the order of their first PIN');
  // what Bo left goes when someone else taps their name, as with Not me: a draft, and a line typed and not saved
  await p.evaluate(() => { localStorage.setItem('lk.mg.draft.laksa', '{"name":"Bo laksa"}'); LK_PREP.state.wf.text = 'Chips'; LK_PREP.state.text = 'Laksa paste'; });
  await p.click('.p-shift-name[data-id="ann"]'); await L.settle(p, 300);
  if (!(await privateOn(p)) && await p.$('.p-shift-name[data-id="ann"].armed, .p-shift-name[data-id="ann"]')) { const t = await p.textContent('.p-shift-name[data-id="ann"]'); if (/Tap again/.test(t)) { ok(true, 'tap: Bo left typed work, so Ann\'s name asks a second tap'); await p.click('.p-shift-name[data-id="ann"]'); } }
  await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'ann', null, 8000);
  ok(!(await p.evaluate(() => localStorage.getItem('lk.mg.draft.laksa'))), 'tap: Ann taps in after Bo, and Bo\'s draft goes with the handover');
  ok(await p.evaluate(() => !LK_PREP.state.wf.text && !LK_PREP.state.text), 'tap: the lines Bo typed are gone, so nothing saves under Ann');

  // Sam is a sous chef: his name asks for his PIN every time
  await pick(p, 'sam', '1111');
  ok(await whoNow(p) === 'sam', 'Sam is in with his PIN');
  ok(!(await p.evaluate(path => Object.keys(__fake.dump()).some(k => k.endsWith('/passes/sam')), CFG)), 'a sous chef gets no pass');
  await lock(p);
  ok(JSON.stringify(await names(p)) === '["Ann","Bo","Sam"]', 'lock: the sous chef is on the card too');
  ok(/Chef · PIN/.test(await p.textContent('.p-shift-name[data-id="sam"]')) && !/Chef/.test(await p.textContent('.p-shift-name[data-id="ann"]')), 'lock: his name says Chef · PIN');
  await p.click('.p-shift-name[data-id="sam"]'); await L.settle(p, 500);
  ok(!await privateOn(p) && !!(await p.$('#pf1')) && /Chefs type their PIN/.test(await p.textContent('.p-card .hint')), 'chef: the PIN boxes, with why');
  await typePin(p, '1111');
  ok(await whoNow(p) === 'sam', 'chef: Sam is in with his PIN');

  // a sous chef's line waits to send and his name is not on the card (5 Dec 2026, seen on a kitchen screen).
  // The card refused every name and hid his PIN boxes, so nobody could get in. Now his own PIN card shows
  if (await p.evaluate(() => location.hash) !== '#/prep') { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); }
  await p.evaluate(() => { __fake.mode = 'hold'; });
  await p.fill('#p-text', 'Satay held'); await p.keyboard.press('Enter'); await L.settle(p, 400);
  await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
  await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.prep.shift')); v.l = v.l.filter(x => x.id !== 'sam'); localStorage.setItem('lk.prep.shift', JSON.stringify(v)); });
  await lock(p);
  ok(!await privateOn(p) && !(await card(p)) && /Sam/.test(await p.textContent('.p-card h2')), 'unsent, name off the card: Sam\'s own PIN card shows, not names that all refuse');
  await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await L.settle(p, 400);
  if (!(await p.$('#pf1')) && await p.$('[data-p="who"][data-id="sam"]')) { await p.click('[data-p="who"][data-id="sam"]'); await L.settle(p, 400); }
  await typePin(p, '1111');
  await L.waitFor(p, () => !LK_PREP.unsent(), null, 6000);
  ok(await whoNow(p) === 'sam' && await p.evaluate(() => Object.entries(__fake.dump()).some(([k, v]) => /\/items\//.test(k) && v && /satay held/i.test(v.text || '') && v.by === 'sam')), 'unsent, name off the card: Sam types his PIN, and the line is saved as Sam');

  // phone, tablet and section screen: the names are large enough, 16 px apart, nothing scrolls sideways
  await lock(p);
  ok(!!(await card(p)), 'lock again: the names show');
  for (const [w, h, min] of [[390, 844, 56], [768, 1024, 56], [1920, 1080, 88]]) {
    await p.setViewportSize({ width: w, height: h }); await L.settle(p, 200);
    const m = await p.$$eval('.p-shift-name', l => l.map(x => x.getBoundingClientRect()).map(r => ({ h: r.height, l: r.left, r: r.right, t: r.top })));
    const gap = m.length > 1 && m[1].t === m[0].t ? m[1].l - m[0].r : 16;
    ok(m.every(r => r.h >= min) && gap >= 16 && !(await L.overflow(p)), w + ' px: names ' + Math.round(m[0].h) + ' px tall, ' + Math.round(gap) + ' px apart, no sideways scroll');
  }
  await p.setViewportSize({ width: 390, height: 844 });

  // 16:00, the shift change: no names, the PIN boxes say why
  await p.clock.runFor(2 * 3600000); await L.settle(p, 500);
  ok(!(await card(p)) && !!(await p.$('#pf1')), '16:00: the names go and the PIN boxes come back');
  ok(/New shift from 16:00\. Type your PIN once, then your name is enough until 04:00\./.test(await p.textContent('.p-card .hint')), '16:00: the card says why it asks for the PIN');
  ok(!p.errors.length, 'shift pass: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // a pass the server refuses (a PIN reset, or the change moved): the name drops to the PIN boxes, never a false "in"
  p = await L.open(b, '#/prep', { who: 'bo', touch: true, deviceMode: 'shared', wait: 1200 });
  await p.evaluate(() => { const t = LK_TIME.now(), day = Math.floor((t + 21600000) / 86400000) * 86400000 - 21600000; localStorage.setItem('lk.prep.shift', JSON.stringify({ s: day, l: [{ id: 'bo', at: 1, p: true }] })); });
  await lock(p);
  ok(!!(await card(p)), 'refused: Bo\'s name is on the card');
  await p.click('.p-shift-name[data-id="bo"]'); await L.settle(p, 800);
  ok(!await privateOn(p) && !!(await p.$('#pf1')), 'refused: no pass on the server, so the PIN boxes, not a way in');
  await typePin(p, '3333');
  ok(await whoNow(p) === 'bo', 'refused: Bo types his PIN and is in');
  ok(!p.errors.length, 'refused pass: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // a personal phone never shows the card
  p = await L.open(b, '#/prep', { who: 'ann', noTok: true, touch: true, wait: 1200 });
  await typePin(p, '2222'); await lock(p);
  ok(await privateOn(p) && !(await card(p)), 'personal: no idle lock and no name card');
  await p.context().close();

  // a second venue (docs/venues.md): the platform owner always types their PIN, even when they are on neither chef list.
  // Like the rules (passWrite(), shiftPass()), the stand-in takes no pass for them and opens no session from one
  const K = 'kitchens/' + L.PIN + '/', person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true });
  const ids = ['hc', 'plat', 'ann'], seed = { [K + 'config/main']: { people: [person('hc', 'Hana', 'head'), person('plat', 'Pat', 'staff'), person('ann', 'Ann', 'staff')], headId: 'hc', staffIds: ids, sousIds: ['hc'], addIds: ids, tickIds: ids } };
  seed[K + 'pinset/plat'] = { at: 1 }; seed[K + 'staffpins/plat'] = { hash: L.sha('lk:plat:6161') };
  seed[K + 'drinks/plat'] = { kind: 'flat', size: 'reg', at: L.NOW - 86400000, by: 'plat' };
  const CLOCK = L.NOW;
  const passKey = id => K + 'sessions/anon-test/passes/' + id, stored = (pg, k) => pg.evaluate(x => __fake.dump()[x] || null, k);
  const venue = o => L.open(b, '#/prep', Object.assign({ who: 'plat', noTok: true, touch: true, deviceMode: 'shared', wait: 1200, extra: seed, clock: CLOCK, init: () => { window.__fakePlatform = { email: 'platform@test.local', id: 'plat' }; } }, o));
  // a write straight to the stand-in as this device: 'saved', or the code it is refused with. first: a record put there in
  // the same step, before the book can act on it
  const direct = (pg, k, data, first) => pg.evaluate(async ([k, data, first]) => {
    const fb = await LK_PREP.book().ready(), f = fb.fs, d = Object.assign({}, data);
    for (const x of ['at', 'issuedAt']) if (d[x] === 'server') d[x] = f.serverTimestamp();
    if (first) __fake.write(...first);
    try { await f.setDoc(f.doc(fb.db, ...k.split('/')), d); return 'saved'; } catch (e) { return e.code || String(e); }
  }, [k, data, first || null]);
  const plant = (pg, k, v) => pg.evaluate(([k, v]) => __fake.write(k, v), [k, v]);
  const four = CLOCK - (CLOCK + 6 * 3600000) % 86400000, endAt = t => t < four + 12 * 3600000 ? four + 12 * 3600000 : four + 86400000;
  const passFor = (id, t = CLOCK) => ({ by: id, pinAt: 1, at: 'server', exp: endAt(t), v: 1 });
  const sessFor = (id, x) => Object.assign({ by: id, pinAt: 1, at: 'server', issuedAt: 'server', exp: four + 86400000, mode: 'shared', v: 2 }, x);
  p = await venue();
  await typePin(p, '6161');
  ok(await whoNow(p) === 'plat', 'venue: the platform owner is in with their PIN');
  ok(!(await stored(p, passKey('plat'))), 'venue: their PIN writes no pass');
  ok(await direct(p, passKey('plat'), passFor('plat')) === 'permission-denied', 'venue: a pass for the platform owner is refused');
  await lock(p);
  ok(!!(await card(p)), 'venue: their name is on the card');
  await p.click('.p-shift-name[data-id="plat"]'); await L.settle(p, 800);
  ok(!await privateOn(p) && !!(await p.$('#pf1')), 'venue: tapping their name asks for the PIN');
  // a pass that got there around the rules opens nothing for them; the same pass for a cook does
  for (const [id, want] of [['plat', 'permission-denied'], ['ann', 'saved']]) {
    await plant(p, passKey(id), { by: id, pinAt: 1, at: { __fakeTimestamp: await p.evaluate(() => Date.now()) }, exp: endAt(CLOCK), v: 1 });
    ok(await direct(p, K + 'sessions/anon-test', sessFor(id)) === want, 'venue: a session from a stored pass, ' + id + ': ' + want);
  }
  await p.context().close();
  // a cook at the same venue still gets the pass, and one tap brings her back
  p = await venue({ who: 'ann' });
  await typePin(p, '2222');
  await L.waitFor(p, k => !!__fake.dump()[k], passKey('ann'), 4000);
  await lock(p); await p.click('.p-shift-name[data-id="ann"]');
  await L.waitFor(p, () => LK_PREP.privateAccess(), null, 6000);
  ok(await whoNow(p) === 'ann', 'venue: Ann taps her name and is in, no PIN');
  await p.context().close();

  // the rest of the pass rule, case by case as on the emulator (tests/rules/shift-pass.test.mjs): a PIN typed before 04:00
  // is no proof after it; a session that has run out still counts for a fresh PIN; only the anonymous device writes one
  const early = four + 30000;
  p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1200, clock: early });
  const pinTry = at => plant(p, K + 'tries/ann', { uid: 'anon-test', tok: L.sha('lk:ann:2222'), at });
  await pinTry(four - 30000);
  ok(await direct(p, passKey('ann'), passFor('ann', early)) === 'permission-denied', 'after 04:00: a pass from a PIN typed before 04:00 is refused');
  await pinTry(four + 10000);
  ok(await direct(p, passKey('ann'), passFor('ann', early)) === 'saved', 'after 04:00: a pass from a PIN typed after 04:00 is saved');
  const night = [K + 'sessions/anon-test', { by: 'ann', pinAt: 1, exp: four, at: { __fakeTimestamp: four - 60000 }, issuedAt: { __fakeTimestamp: four - 60000 }, mode: 'shared', v: 2 }];
  ok(await direct(p, passKey('ann'), passFor('ann', early), night) === 'saved', 'after 04:00: with a fresh PIN, last night\'s session is enough for the pass');
  await p.evaluate(() => { const real = window.__fakeAuthUser; window.__fakeAuthUser = a => Object.assign({}, real(a), { isAnonymous: false }); });
  ok(await direct(p, passKey('ann'), passFor('ann', early), [K + 'sessions/anon-test', Object.assign({}, night[1], { exp: four + 86400000, at: { __fakeTimestamp: four + 10000 }, issuedAt: { __fakeTimestamp: four + 10000 } })]) === 'permission-denied', 'a sign-in that is not the anonymous device writes no pass');
  ok(await direct(p, K + 'sessions/anon-test', sessFor('ann')) === 'permission-denied', 'nor opens a session');
  await p.context().close();

  // the admin moves the shift change to 16:30 in the Venue room; a People save keeps it
  const admin = await L.open(b, '#/admin', { admin: true, who: '', adminPage: 'kitchen-home' });
  await admin.click('[data-p="k-row"][data-r="shift"]');
  const at = v => admin.locator('[data-p="shift-at"][data-v="' + v + '"]');
  ok(await at(960).getAttribute('aria-pressed') === 'true', 'admin: 16:00 is chosen to start with');
  await at(990).click();
  await admin.click('[data-p="a-save"]:visible');
  await L.waitFor(admin, path => __fake.dump()[path].shiftAt === 990, CFG, 6000);
  ok(true, 'admin: the shift change saves as 16:30');
  // another save on the same settings keeps it (saveConfig() rebuilds the record)
  await admin.click('[data-p="k-row"][data-r="night"]'); await admin.click('[data-p="night-time"][data-v="21:00"]');
  await admin.click('[data-p="a-save"]:visible');
  await L.waitFor(admin, path => __fake.dump()[path].nightCloseTime === '21:00', CFG, 6000);
  ok(await admin.evaluate(path => __fake.dump()[path].shiftAt, CFG) === 990, 'admin: a night close save keeps the shift change at 16:30');
  for (const width of [390, 1280]) { await admin.setViewportSize({ width, height: 900 }); await L.settle(admin, 200); ok(!(await L.overflow(admin)), 'admin ' + width + ' px: no sideways scroll'); }
  ok(await admin.evaluate(path => __fake.dump()[path].shiftAt, CFG) === 990, 'admin: the stored shift change is 16:30');
  ok(!admin.errors.length, 'admin: no page errors ' + admin.errors.join(' | '));
  await admin.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
