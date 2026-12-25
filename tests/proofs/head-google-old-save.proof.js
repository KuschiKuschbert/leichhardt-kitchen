// Proof (25 Dec 2026): the head chef's own old admin save no longer shuts Google, and with it Sign out, on a shared screen.
// The owner said yes on 25 Dec 2026. Google opens; the PIN and the grant still settle the save; nothing is sent again.
// Stand-in, synthetic head chef. cd tests && npm run prove -- head-google-old-save
module.exports = {
  title: 'The head chef can open Google while their own old save waits',
  asked: 'The head chef may open Google while their own old save waits. The PIN and the grant are still needed.',
  async run(P) {
    const { L, b } = P;
    const key = (...q) => ['kitchens', L.PIN, ...q].join('/');
    const base = L.seed()[key('config', 'main')];
    const extra = { [key('config', 'main')]: { ...base, headId: 'head', people: base.people.concat([{ id: 'head', name: 'Example head', role: 'head', active: true, add: true, tick: true, del: true, ping: true }]),
      staffIds: (base.staffIds || []).concat(['head']), sousIds: (base.sousIds || []).concat(['head']), pingIds: (base.pingIds || []).concat(['head']) },
      [key('pinset', 'head')]: { at: 1 }, [key('staffpins', 'head')]: { hash: L.sha('lk:head:4444') } };
    const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
    const look = p => p.evaluate(async () => ({ unsent: LK_PREP.unsent(), inside: LK_PREP.privateAccess(), level: LK_PREP.state.level, google: !!(await LK_PREP.book().ready()).ownerAuth.currentUser,
      slip: [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' ').replace(/\s+/g, ' ') }));
    const sends = p => p.evaluate(() => __fake.writes.filter(x => JSON.stringify(x).includes('head-answered-example')).length);
    const pin = async p => { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 400); if (await p.$('#pf1')) { await p.fill('#pf1', ''); await p.fill('#pf1', '4444'); await run(p, 1500); } };
    const google = async p => { await p.evaluate(() => { location.hash = '#/admin'; }); await run(p, 400); const g = p.locator('[data-p="signin"]'); if (await g.count()) await g.click(); await run(p, 1200); };
    const start = async () => {
      const p = await L.open(b, '#/admin', { admin: true, who: 'head', deviceMode: 'shared', wait: 1400, extra });
      await L.waitFor(p, () => LK_PREP.privateAccess() && !LK_PREP.unsent());
      await p.evaluate(async () => { const book = LK_PREP.book(), fb = await book.ready(); __fake.mode = 'hold';
        book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'daily', 'head-answered-example'), { example: fb.fs.increment(1) }, true]]); });
      await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300);
      await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(p, 300);
      return p;
    };
    const newSignIn = async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1200); };
    for (const [name, order, swap] of [['New sign-in, Google first', 'g', true], ['New sign-in, PIN first', 'pg', true], ['Same sign-in, PIN first', 'pg', false]]) {
      const p = await start();
      await P.step(name + ': the head chef\'s own admin save was answered behind the lock', p, async () => { if (swap) await newSignIn(p); });
      await P.step('The head chef opens Google' + (order === 'pg' ? ' after typing the PIN' : ''), p, async () => { if (order === 'pg') await pin(p); await google(p); });
      await P.check('Google is open, with no Not sent yet slip', async () => { const s = await look(p); return s.google && !/Not sent yet/.test(s.slip); });
      await P.check(order === 'pg' ? 'The PIN was typed, so Google and its grant finish the save' : 'Google alone settles nothing: the save still waits', async () => (await look(p)).unsent === (order === 'g'));
      if (order === 'g') await P.step('The head chef types the PIN', p, async () => { await pin(p); });
      await P.check('Nothing waits, the head chef is in as the admin, and the save went out once', async () => { const s = await look(p); return !s.unsent && s.inside && s.level === 'owner' && await sends(p) === 1; });
      await P.check('Sign out works, and no page errors', async () => await p.evaluate(() => LK_PREP.signOut(true)) !== false && p.errors.length === 0);
      await p.context().close();
    }
    const a = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400, extra });
    await P.step('Ann\'s own line is answered behind the lock, then a new sign-in', a, async () => {
      await a.evaluate(() => { __fake.mode = 'hold'; }); await a.fill('#p-text', 'Pickled quokka'); await a.keyboard.press('Enter');
      await L.waitFor(a, () => LK_PREP.unsent(), null, 4000); await a.evaluate(() => LK_PREP.nightLock()); await run(a, 300);
      await a.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(a, 300); await newSignIn(a); await google(a);
    });
    await P.check('Another person\'s held save still stops Google', async () => { const s = await look(a); return !s.google && s.unsent && /Not sent yet/.test(s.slip); });
    await a.context().close();
  }
};
