// A forgotten daily head PIN cannot strand an original shared-device save. All identities and records are synthetic.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const day = L.ymd(new Date(L.NOW)), cutoff = Date.parse(day + 'T04:00:00+10:00');
const base = L.seed()[key('config', 'main')];
const extra = {
  [key('config', 'main')]: { ...base, headId: 'head', people: base.people.concat([{ id: 'head', name: 'Example head', role: 'head', active: true, add: true, tick: true, del: true, ping: true }]),
    staffIds: (base.staffIds || []).concat(['head']), sousIds: (base.sousIds || []).concat(['head']), pingIds: (base.pingIds || []).concat(['head']) },
  [key('pinset', 'head')]: { at: 1 },
  [key('staffpins', 'head')]: { hash: L.sha('lk:head:4444') }
};


// The head chef's own admin save, answered behind the lock (25 Dec 2026): Google opens while it waits, PIN and grant still needed
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const swap = (p, uid) => p.evaluate(async id => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: id, isAnonymous: true }); }, uid);
const peek = p => p.evaluate(async () => ({ unsent: LK_PREP.unsent(), rec: LK_PREP.blockedRecorder(), inside: LK_PREP.privateAccess(), level: LK_PREP.state.level, google: !!(await LK_PREP.book().ready()).ownerAuth.currentUser,
  slip: [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' ').replace(/\s+/g, ' ') }));
const answeredAdmin = async p => {
  await L.waitFor(p, () => LK_PREP.privateAccess() && !LK_PREP.unsent());
  await p.evaluate(async () => {
    const book = LK_PREP.book(), fb = await book.ready(); __fake.mode = 'hold';
    book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'daily', 'head-answered-example'), { example: fb.fs.increment(1) }, true]]);
  });
  await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
  await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300);
  await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(p, 300);
};
const typePin = async (p, v) => { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 400); if (!await p.$('#pf1')) return; await p.fill('#pf1', ''); await p.fill('#pf1', v); await run(p, 1500); };
const googleTap = async p => { await p.evaluate(() => { location.hash = '#/admin'; }); await run(p, 400); const b = p.locator('[data-p="signin"]'); if (await b.count()) await b.click(); await run(p, 1200); };
const headPart = async (b, name, fn) => {
  const p = await L.open(b, '#/admin', { admin: true, who: 'head', deviceMode: 'shared', wait: 1400, extra });
  try { await fn(p, name + ': '); ok(!p.errors.length, name + ': no page errors ' + p.errors.join(' | ')); }
  catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); }
  await p.context().close();
};
const settledAfterGoogle = async (p, at, pinFirst) => {
  const s = await peek(p);
  ok(s.google && !/Not sent yet/.test(s.slip), at + 'Google opens while the head chef\'s own old save waits ' + JSON.stringify(s));
  ok(pinFirst ? !s.unsent : s.unsent, at + (pinFirst ? 'the PIN was typed, so Google and its grant finish it ' : 'Google alone settles nothing ') + JSON.stringify(s));
  if (!pinFirst) await typePin(p, '4444');
  const n = await p.evaluate(() => __fake.writes.filter(x => JSON.stringify(x).includes('head-answered-example')).length);
  const t = await peek(p);
  ok(!t.unsent && t.inside && t.level === 'owner', at + 'after the PIN and the grant nothing waits ' + JSON.stringify(t));
  ok(n === 1, at + 'the save is not sent again (' + n + ' sends)');
  ok(await p.evaluate(() => LK_PREP.signOut(true)) !== false, at + 'and Sign out works');
};

async function deniedUntilBoundary(p, admin) {
  await L.waitFor(p, () => LK_PREP.privateAccess() && !LK_PREP.unsent());
  await p.evaluate(async admin => {
    const book = LK_PREP.book(), fb = await book.ready(), reject = Promise.reject;
    Promise.reject = function (error) {
      if (error && error.code === 'permission-denied') {
        Promise.reject = reject; __fake.mode = 'ok';
        return new Promise((yes, no) => { window.__headRefusal = () => no(error); });
      }
      return reject.call(Promise, error);
    };
    __fake.mode = 'deny';
    const state = LK_PREP.state, ref = admin
      ? fb.fs.doc(fb.db, 'kitchens', state.pin, 'daily', 'head-recovery-example')
      : fb.fs.doc(fb.db, 'kitchens', state.pin, 'days', LK_TIME.day(), 'items', 'staff-recovery-example');
    const value = admin ? { example: fb.fs.increment(1) }
      : { text: 'Staff recovery example', qty: '2 tubs', station: 'Larder', done: false, deleted: false, addedBy: 'Ann', addedById: 'ann', addedAt: LK_TIME.now() };
    window.__headSaved = false; window.__headError = '';
    book.W([['set', ref, value, true]]).then(() => { window.__headSaved = true; }, error => { window.__headError = error.code || 'failed'; });
  }, admin);
  await L.waitFor(p, () => typeof window.__headRefusal === 'function');
  await p.clock.runFor(90000); await L.settle(p, 200);
  await p.evaluate(() => window.__headRefusal()); await L.settle(p, 200);
}

(async () => {
  const browser = await L.start();
  let p;
  try {
    p = await L.open(browser, '#/admin', { admin: true, who: 'head', deviceMode: 'shared', clock: cutoff - 60000, wait: 1000, extra });
    const uid = await p.evaluate(() => LK_PREP.state.uid);
    await deniedUntilBoundary(p, true);
    ok(await p.evaluate(() => LK_PREP.blockedRecorder() === 'head' && LK_PREP.unsent() && !__headSaved && !__headError), 'the atomic refusal retains the original head save after 04:00');
    ok(await p.evaluate(async () => !(await LK_PREP.book().ready()).ownerAuth.currentUser), 'the shared daily lock clears actual Google authentication');
    await p.locator('[data-p="signin"]').click();
    await L.waitFor(p, () => LK_PREP.state.ownerVerified && !!document.querySelector('[data-p="owner-reset"]'));
    ok(await p.evaluate(() => !LK_PREP.privateAccess() && !__headSaved), 'remembered work and fresh Google do not bypass the new personal PIN');
    const prior = await p.evaluate(k => __fake.dump()[k], key('pinset', 'head'));
    await p.locator('[data-p="owner-reset"]').click(); await L.settle(p, 100);
    ok(await p.evaluate(k => !!__fake.dump()[k], key('staffpins', 'head')), 'the first reset tap only asks for confirmation');
    await p.locator('[data-p="owner-reset"]').click();
    await L.waitFor(p, () => !!document.querySelector('#pf2'), null, 8000);
    ok(await p.evaluate(() => !__headSaved && !__headError && LK_PREP.unsent()), 'fresh Google reset keeps the save blocked until a replacement head PIN and grant exist');
    await p.locator('#pf1').fill('7777'); await p.locator('#pf2').fill('7777');
    await L.waitFor(p, () => __headSaved && !LK_PREP.unsent() && LK_PREP.state.level === 'owner', null, 10000);
    const saved = await p.evaluate(k => __fake.dump()[k], key('daily', 'head-recovery-example'));
    const session = await p.evaluate(k => __fake.dump()[k], key('sessions', uid));
    const grant = await p.evaluate(k => __fake.dump()[k], key('adminDevices', uid));
    ok(saved && saved.example === 1 && saved.by === 'head', 'the original payload is applied once with the original head recorder');
    ok(await p.evaluate(expected => LK_PREP.state.uid === expected && LK_PREP.state.who === 'head' && !__headError, uid), 'recovery keeps the same anonymous device and resolves the original save');
    ok(session && grant && session.pinAt !== prior.at && session.pinAt === grant.pinAt && session.exp === grant.exp && JSON.stringify(session.issuedAt) === JSON.stringify(grant.issuedAt), 'the replacement PIN session and owner grant match the new PIN cycle');
    ok(!p.errors.length, 'head PIN recovery has no browser errors ' + p.errors.join(' | '));
  } catch (error) {
    const state = p && await p.evaluate(() => ({ step: LK_PREP.state.pinStep, level: LK_PREP.state.level, message: LK_PREP.state.saveMsg, pinMessage: LK_PREP.state.pinMsg, blocked: LK_PREP.blockedRecorder() })).catch(() => null);
    ok(false, 'head PIN recovery: ' + String(error.message || error).split('\n')[0] + ' ' + JSON.stringify(state));
  }
  if (p) await p.context().close();

  try {
    p = await L.open(browser, '#/prep', { who: 'ann', deviceMode: 'shared', clock: cutoff - 60000, wait: 1000, extra });
    await deniedUntilBoundary(p, false);
    const headPin = await p.evaluate(k => __fake.dump()[k], key('pinset', 'head'));
    await p.goto(L.BASE + '#/admin'); await L.settle(p, 400);
    await p.locator('[data-p="signin"]').click(); await L.settle(p, 300);
    ok(await p.evaluate(async () => LK_PREP.blockedRecorder() === 'ann' && !(await LK_PREP.book().ready()).ownerAuth.currentUser), 'another staff recorder cannot use the pending-head Google recovery exception');
    ok(!await p.locator('[data-p="owner-reset"]').count() && await p.evaluate(a => JSON.stringify(__fake.dump()[a.key]) === JSON.stringify(a.pin), { key: key('pinset', 'head'), pin: headPin }), 'staff work cannot open or reset the head PIN');
    await p.goto(L.BASE + '#/prep'); await L.settle(p, 300);
    await p.locator('#pf1').fill('2222');
    await L.waitFor(p, () => __headSaved && !LK_PREP.unsent(), null, 10000);
    const saved = await p.evaluate(k => __fake.dump()[k], key('days', day, 'items', 'staff-recovery-example'));
    ok(saved && saved.by === 'ann' && saved.qty === '2 tubs', 'the staff payload can still recover through its own original PIN');
    ok(!p.errors.length, 'staff recovery guard has no browser errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'staff recovery guard: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();

  await headPart(browser, 'old save, new sign-in, Google first', async (p, at) => {
    await answeredAdmin(p); await swap(p, 'anon-new'); await run(p, 1200);
    await googleTap(p); await settledAfterGoogle(p, at);
  });
  await headPart(browser, 'old save, new sign-in, PIN first', async (p, at) => {
    await answeredAdmin(p); await swap(p, 'anon-new'); await run(p, 1200);
    await typePin(p, '4444'); const k = await peek(p); ok(k.inside && k.unsent, at + 'the PIN is typed first and the old save still waits ' + JSON.stringify(k)); await googleTap(p); await settledAfterGoogle(p, at, true);
  });
  await headPart(browser, 'old save, same sign-in, PIN first', async (p, at) => {
    await answeredAdmin(p);
    await typePin(p, '4444'); const k = await peek(p); ok(k.inside && k.unsent, at + 'the PIN is typed first and the old save still waits ' + JSON.stringify(k)); await googleTap(p); await settledAfterGoogle(p, at, true);
  });
  /* The Google window is blocked (27 Dec 2026): the whole page goes to Google instead, which drops what is only in its
     memory. So never while anything is unsent. An iPad does not ask before it leaves, so the test says yes to Leave */
  const trips = p => p.evaluate(() => +(sessionStorage.getItem('fake.redirects') || 0));
  const words = p => p.evaluate(() => { const e = document.querySelector('.p-card [role="alert"]'); return e ? e.textContent : ''; });
  const stays = /window was blocked.*not sent yet.*Wait until it is sent, or allow pop-ups/;
  const block = (p, code) => p.evaluate(c => { window.__fakePopup = c; }, code);
  for (const code of ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/popup-closed-by-user']) {
    const shut = code === 'auth/popup-closed-by-user';   // the head chef closed it: no words, as before, and a second tap opens it
    await headPart(browser, 'old save, ' + code, async (p, at) => {
      p.on('dialog', d => d.accept().catch(() => {}));
      await answeredAdmin(p); await block(p, code); await googleTap(p);
      const s = await peek(p), w = await words(p);
      ok(await trips(p) === 0 && s.unsent && s.rec === 'head', at + 'the page stays and the save is still held ' + JSON.stringify(s));
      ok(shut ? !w : stays.test(w), at + (shut ? 'no words ' : 'the words say why and what to do: ') + w);
      await block(p, ''); await googleTap(p);
      ok(!await p.evaluate(() => /window was blocked/.test(document.querySelector('#app').textContent)), at + 'the words go once Google opens');
      await settledAfterGoogle(p, at);
    });
  }
  try {
    p = await L.open(browser, '#/admin', { admin: true, ownerGoogle: false, adminGrant: false, who: 'head', wait: 1400, extra });
    p.on('dialog', d => d.accept().catch(() => {}));
    const at = 'a save starts while the window is tried: ', saved = () => p.evaluate(() => Object.keys(__fake.dump()).some(k => k.endsWith('/late-example')));
    await L.waitFor(p, () => LK_PREP.privateAccess() && !LK_PREP.unsent() && !!document.querySelector('[data-p="signin"]')); await block(p, 'auth/popup-blocked');
    await p.evaluate(async () => {
      const book = LK_PREP.book(), fb = await book.ready(); __fake.mode = 'hold';
      document.querySelector('[data-p="signin"]').click();
      book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', LK_TIME.day(), 'items', 'late-example'),
        { text: 'Pickled quokka', qty: '', station: 'Larder', done: false, deleted: false, addedBy: 'Example head', addedById: 'head', addedAt: LK_TIME.now() }, true]]);
    });
    await run(p, 1200);
    ok(await trips(p) === 0 && await p.evaluate(() => LK_PREP.unsent()), at + 'the page stays and the save is still being sent');
    ok(stays.test(await words(p)), at + 'the words say why and what to do: ' + await words(p));
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await L.waitFor(p, () => !LK_PREP.unsent(), null, 4000);
    ok(await saved(), at + 'the save gets there');
    await p.locator('[data-p="signin"]').click(); await L.waitFor(p, () => +(sessionStorage.getItem('fake.redirects') || 0) === 1 && window.LK_PREP && LK_PREP.state.user, null, 8000);
    ok(await trips(p) === 1 && await saved(), at + 'with nothing unsent the page goes to Google and comes back signed in, as before');
    ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'a save starts while the window is tried: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();
  // another person's held save: Google does not get past it
  try {
    p = await L.open(browser, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400, extra });
    await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#p-text', 'Pickled quokka'); await p.keyboard.press('Enter');
    await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
    await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300);
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(p, 300);
    await swap(p, 'anon-new'); await run(p, 1200);
    await googleTap(p); const s = await peek(p);
    ok(!s.google && s.unsent && s.rec === 'ann' && /Not sent yet/.test(s.slip), 'Ann\'s old save: Google does not open past it ' + JSON.stringify(s));
    ok(!p.errors.length, 'Ann\'s old save: no page errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'Ann\'s old save: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();
  await browser.close(); L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
