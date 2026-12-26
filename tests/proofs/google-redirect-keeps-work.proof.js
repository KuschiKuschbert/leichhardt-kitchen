// Proof (27 Dec 2026): when the browser blocks the Google window, the page never leaves for Google with a change not sent.
// Before, the whole page went to Google and the unsent work, kept only in the page's memory, was gone.
// Stand-in, synthetic head chef. cd tests && npm run prove -- google-redirect-keeps-work
module.exports = {
  title: 'A blocked Google window never drops a change that is not sent yet',
  asked: 'If the Google window is blocked while a change is not sent, the book stays open and says to wait and try again, or to allow pop-ups. With nothing unsent, Google opens in the page as before.',
  async run(P) {
    const { L, b } = P;
    const key = (...q) => ['kitchens', L.PIN, ...q].join('/');
    const base = L.seed()[key('config', 'main')];
    const extra = { [key('config', 'main')]: { ...base, headId: 'head', people: base.people.concat([{ id: 'head', name: 'Example head', role: 'head', active: true, add: true, tick: true, del: true, ping: true }]),
      staffIds: (base.staffIds || []).concat(['head']), sousIds: (base.sousIds || []).concat(['head']), pingIds: (base.pingIds || []).concat(['head']) },
      [key('pinset', 'head')]: { at: 1 }, [key('staffpins', 'head')]: { hash: L.sha('lk:head:4444') } };
    const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
    const trips = p => p.evaluate(() => +(sessionStorage.getItem('fake.redirects') || 0));   // times the whole page went to Google
    const unsent = p => p.evaluate(() => LK_PREP.unsent());
    const google = p => p.evaluate(() => !!LK_PREP.state.user);
    const told = p => p.evaluate(() => /window was blocked, and a change is not sent yet\. Wait until it is sent, or allow pop-ups/.test(document.querySelector('#app').textContent));
    const popup = (p, code) => p.evaluate(c => { window.__fakePopup = c; }, code);
    const tap = async p => { const g = p.locator('[data-p="signin"]'); if (await g.count()) await g.click(); await run(p, 1200); };
    const leave = p => p.on('dialog', d => d.accept().catch(() => {}));   // an iPad does not ask before it leaves the page

    // the head chef's own phone: a save starts while the Google window is tried
    const p = await L.open(b, '#/admin', { admin: true, ownerGoogle: false, adminGrant: false, who: 'head', wait: 1400, extra });
    leave(p); await L.waitFor(p, () => LK_PREP.privateAccess() && !LK_PREP.unsent() && !!document.querySelector('[data-p="signin"]'));
    await P.step('Phone: the head chef taps Sign in with Google while a change is being sent, and the window is blocked', p, async () => {
      await popup(p, 'auth/popup-blocked');
      await p.evaluate(async () => {
        const book = LK_PREP.book(), fb = await book.ready(); __fake.mode = 'hold';
        document.querySelector('[data-p="signin"]').click();
        book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', LK_TIME.day(), 'items', 'late-example'),
          { text: 'Pickled quokka', qty: '', station: 'Larder', done: false, deleted: false, addedBy: 'Example head', addedById: 'head', addedAt: LK_TIME.now() }, true]]);
      });
      await run(p, 1200);
    });
    await P.check('Phone: the page stays and the change is still being sent', async () => await trips(p) === 0 && await unsent(p));
    await P.check('Phone: the words say to wait and try again, or allow pop-ups', () => told(p));
    await P.step('Phone: the change is sent, and the head chef taps again. The page goes to Google and comes back', p, async () => {
      await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(p, 600); await tap(p);
      await L.waitFor(p, () => +(sessionStorage.getItem('fake.redirects') || 0) >= 1 && window.LK_PREP && !!LK_PREP.state.user, null, 8000); await run(p, 1200);
    });
    await P.check('Phone: with nothing unsent the page goes to Google once and comes back signed in, as before', async () => await trips(p) === 1 && await google(p) && !p.errors.length);
    await p.context().close();

    // the shared tablet: the head chef's own old save waits behind the lock
    const t = await L.open(b, '#/admin', { admin: true, who: 'head', deviceMode: 'shared', width: 768, height: 1024, wait: 1400, extra });
    leave(t); await L.waitFor(t, () => LK_PREP.privateAccess() && !LK_PREP.unsent());
    await P.step('Shared tablet: the head chef\'s own save waits behind the lock, and the Google window is blocked', t, async () => {
      await t.evaluate(async () => { const book = LK_PREP.book(), fb = await book.ready(); __fake.mode = 'hold';
        book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'daily', 'head-answered-example'), { example: fb.fs.increment(1) }, true]]); });
      await L.waitFor(t, () => LK_PREP.unsent(), null, 4000);
      await t.evaluate(() => LK_PREP.nightLock()); await run(t, 300);
      await t.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(t, 300);
      await popup(t, 'auth/popup-blocked'); await t.evaluate(() => { location.hash = '#/admin'; }); await run(t, 400); await tap(t);
    });
    await P.check('Shared tablet: the page stays and the save is still held', async () => await trips(t) === 0 && await unsent(t));
    await P.check('Shared tablet: the words say to wait and try again, or allow pop-ups', () => told(t));
    await P.step('Shared tablet: pop-ups are allowed, and the head chef taps again', t, async () => { await popup(t, ''); await tap(t); });
    await P.check('Shared tablet: Google opens, the old words are gone and the save is still held', async () => await google(t) && !await told(t) && await unsent(t));
    await P.step('Shared tablet: the head chef types the PIN', t, async () => { await t.fill('#pf1', '4444'); await run(t, 1500); });
    await P.check('Shared tablet: the save is finished and the head chef is in as the admin', async () => !await unsent(t) && await t.evaluate(() => LK_PREP.state.level === 'owner') && await trips(t) === 0 && !t.errors.length);
    await t.context().close();
  }
};
