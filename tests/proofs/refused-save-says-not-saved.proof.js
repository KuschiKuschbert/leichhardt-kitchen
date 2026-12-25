// Proof (25 Dec 2026): a save the server refused while the screen was locked, once the device has a new sign-in, now
// says Not saved after the same person's PIN and gives the words back. Before it stayed held for ever and Sign out
// refused. Nothing is sent a second time. The stand-in, no real data.
// cd tests && npm run prove -- refused-save-says-not-saved
module.exports = {
  title: 'A refused save says Not saved and gives the words back',
  asked: 'After the same person\'s PIN, say Not saved and give the words back. Nothing is resent by itself.',
  async run(P) {
    const { L, b } = P;
    const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
    const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400, width: 390, height: 844 });
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.fill('#p-text', 'Pickled zebra'); await p.keyboard.press('Enter'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
    await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300);
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.failHeld('permission-denied'); }); await run(p, 300);
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1500);
    await P.step('the line was refused behind the lock, and the device has a new sign-in: Ann types her PIN', p);
    if (await p.$('#pf1')) { await p.fill('#pf1', '2222'); await run(p, 1500); }
    await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 500);
    await P.step('Ann is back: it says Not saved, and her words are in the add box', p);
    await P.check('it says Not saved, by name, and not Ask the head chef', async () => { const t = await p.evaluate(() => [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' ')); return /Not saved: Pickled zebra/.test(t) && !/Ask the head chef/.test(t); });
    await P.check('her words are back in the add box', async () => await p.$eval('#p-text', e => e.value) === 'Pickled zebra');
    await P.check('nothing waits, and Sign out works', async () => !(await p.evaluate(() => LK_PREP.unsent())) && await p.evaluate(() => LK_PREP.signOut(true)) !== false);
    await P.check('it was sent once and not again', async () => await p.evaluate(() => __fake.writes.filter(x => JSON.stringify(x).includes('Pickled zebra')).length) === 1);
    await P.check('no page errors', async () => p.errors.length === 0);
    await p.context().close();
  }
};
