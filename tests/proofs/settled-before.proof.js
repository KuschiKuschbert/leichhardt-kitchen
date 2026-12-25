// Proof (25 Dec 2026): a save answered behind the lock is settled when the same person types the PIN, also when the
// screen got a new sign-in of its own meanwhile (docs/device-sessions.md). A job not saved is told to its person.
// cd tests && npm run prove -- settled-before
module.exports = {
  title: 'A save from before the lock is finished when you are back, and Sign out works',
  decided: 'After a lock, tell the same person how their save went, and do not hold up Sign out for a save that is done.',
  async run(P) {
    const { L, b } = P;
    const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
    const swap = p => p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); });
    const pin = async (p, v) => { await p.fill('#pf1', '', { timeout: 4000 }); await p.fill('#pf1', v, { timeout: 4000 }); await run(p, 1500); };
    const slip = p => p.evaluate(() => [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' ').replace(/\s+/g, ' '));
    const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await run(p, 800); };
    const hold = p => p.evaluate(() => { __fake.mode = 'hold'; });
    const away = async (p, code) => { await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300); await p.evaluate(c => { __fake.mode = 'ok'; if (c) __fake.failHeld(c); else __fake.release(); }, code || ''); await run(p, 300); await swap(p); await run(p, 1500); };

    // 1. a saved line, and Sign out
    let p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400 });
    await P.step('On the kitchen screen Ann adds Pickled onions. The signal is slow', p, async () => { await hold(p); await p.fill('#p-text', 'Pickled onions'); await p.keyboard.press('Enter'); await run(p, 400); });
    await P.step('The screen locks. The line is saved behind the lock, and the screen gets a new sign-in of its own', p, () => away(p));
    await P.step('Ann types her PIN', p, async () => { await pin(p, '2222'); await go(p, '#/prep'); });
    await P.check('Pickled onions is on the list, once', () => p.evaluate(() => Object.entries(__fake.dump()).filter(([k, v]) => /\/items\//.test(k) && v && v.text === 'Pickled onions').length === 1));
    await P.check('Nothing waits any more', () => p.evaluate(() => !LK_PREP.unsent()));
    await P.step('Ann signs out from the chef hat', p, async () => { await L.notYou(p); await run(p, 800); });
    await P.check('Ann is signed out', () => p.evaluate(() => !LK_PREP.privateAccess()));
    await P.step('Bo taps his name and types the PIN', p, async () => { await go(p, '#/prep'); await p.click('.p-name[data-id="bo"]', { timeout: 3000 }); await run(p, 300); await pin(p, '3333'); await go(p, '#/prep'); });
    await P.check('Bo is on the prep list', () => p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who === 'bo'));
    await P.check('No page errors on the kitchen screen', () => p.errors.length === 0);
    await p.context().close();

    // 2. a job that was not saved
    const box = '[data-k="todo-text"]';
    p = await L.open(b, '#/todo', { who: 'sam', deviceMode: 'shared', wait: 1400 });
    await P.step('Sam adds a job to the to-do list. The signal is slow', p, async () => { await hold(p); await p.fill(box, 'Call the coolroom fitter'); await p.click('[data-p="todo-save"]'); await run(p, 400); });
    await P.step('The screen locks. The job could not be saved. Sam types the PIN', p, async () => { await away(p, 'invalid-argument'); await pin(p, '1111'); await go(p, '#/todo'); });
    await P.check('Sam reads that it was not saved', async () => /Not saved/.test(await slip(p)));
    await P.check('The words are back in the box', async () => await p.inputValue(box, { timeout: 2000 }) === 'Call the coolroom fitter');
    await P.check('No page errors for Sam', () => p.errors.length === 0);
    await p.context().close();

    // 3. the same, with the next job already begun
    p = await L.open(b, '#/todo', { who: 'sam', deviceMode: 'shared', wait: 1400 });
    await P.step('Sam adds a job and begins the next one', p, async () => { await hold(p); await p.fill(box, 'Call the coolroom fitter'); await p.click('[data-p="todo-save"]'); await run(p, 400); await p.fill(box, 'Order tongs'); });
    await P.step('The first job could not be saved. The screen locked, and Sam types the PIN', p, async () => { await away(p, 'invalid-argument'); await pin(p, '1111'); await go(p, '#/todo'); });
    await P.check('The slip names the job that was not saved', async () => /Not saved: Call the coolroom fitter/.test(await slip(p)));
    await P.check('Order tongs is still in the box', async () => await p.inputValue(box, { timeout: 2000 }) === 'Order tongs');
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
