// Proof (24 Dec 2026): a locked shared screen stays locked after a reload, and a shared screen asks once after the update.
// cd tests && npm run prove -- lock-reload --old 11fb985c
module.exports = {
  title: 'A locked shared screen stays locked after a reload',
  asked: 'A shared screen that has locked stays locked until a PIN, also when the page loads again. After this update each shared screen asks once.',
  async run(P) {
    const { L, b } = P;
    const key = (...x) => ['kitchens', L.PIN].concat(x).join('/'), day = L.ymd(new Date(L.NOW)), JOB = 'Chicken stock';
    const extra = { [key('days', day, 'items', 'job0')]: { text: JOB, station: 'Pans', qty: '1 tub', done: false, deleted: false, addedAt: L.NOW - 300000, addedBy: 'Ann', addedById: 'ann' } };
    const run = async (p, ms) => { await p.clock.runFor(ms).catch(() => {}); await L.settle(p, 300); };
    const open = async (width, o) => { const p = await L.open(b, '#/prep', Object.assign({ who: 'sam', deviceMode: 'shared', extra, wait: 1500, width }, o)); p.setDefaultTimeout(4000); return p; };
    const reload = async p => { await p.reload({ waitUntil: 'load' }); await L.settle(p, 1300); };
    const asks = p => p.evaluate(job => !LK_PREP.privateAccess() && !document.body.innerText.includes(job) && !!document.querySelector('[data-k="pf1"], .p-name, [data-p="shift-name"]'), JOB);
    const inside = p => p.evaluate(job => LK_PREP.privateAccess() && LK_PREP.state.who === 'sam' && document.body.innerText.includes(job), JOB);
    const pin = async p => { if (!await p.$('[data-k="pf1"]')) await p.click('.p-name[data-id="sam"]'); await L.settle(p, 200); await p.fill('[data-k="pf1"]', '1111'); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 4000); await L.settle(p, 700); };

    for (const [name, width] of [['Kitchen tablet', 1280], ['Shared phone', 390]]) {
      const p = await open(width);
      await P.check(name + ': Sam is signed in, with the prep list', () => inside(p));
      await P.step(name + ': nobody uses it for 11 minutes, so it locks', p, async () => { await p.evaluate(() => { __fake.mute = /./; }); await run(p, 11 * 60000); });
      await P.check(name + ': it is locked', () => asks(p));
      await P.step(name + ': the page loads again', p, async () => { await run(p, 6000); await p.mouse.move(40, 300); await p.mouse.move(80, 340); await run(p, 300); await reload(p); });
      await P.check(name + ': it is still locked, with no list', () => asks(p));
      await P.step(name + ': Sam types their PIN', p, async () => { if (await asks(p)) await pin(p); });
      await P.check(name + ': the PIN brings the list back', () => inside(p));
      await p.context().close();
    }

    const p = await open(390);
    await P.step('Shared phone, Sam at work. The update arrives and the page loads again', p, async () => {
      // as an older book saved it
      await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.prep.sess')); delete v.holds; localStorage.setItem('lk.prep.sess', JSON.stringify(v)); });
      await reload(p);
    });
    await P.check('Update: the phone asks once', () => asks(p));
    await P.step('Sam types their PIN, and the page loads again later', p, async () => { if (await asks(p)) await pin(p); await reload(p); });
    await P.check('Update: it does not ask a second time', () => inside(p));
    await p.context().close();

    const own = await open(390, { deviceMode: 'personal' });
    await P.step('Sam\'s own phone. The update arrives and the page loads again', own, async () => {
      await own.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.prep.sess')); delete v.holds; localStorage.setItem('lk.prep.sess', JSON.stringify(v)); });
      await reload(own);
    });
    await P.check('Update: Sam\'s own phone does not ask', () => inside(own));
    await own.context().close();
  }
};
