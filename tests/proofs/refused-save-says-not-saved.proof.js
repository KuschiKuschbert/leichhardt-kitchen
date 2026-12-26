// Proof (25 Dec 2026): a save the server refused while the screen was locked, once the device has a new sign-in, now
// says Not saved after the same person's PIN and gives the words back. Before it stayed held for ever and Sign out
// refused. Nothing is sent a second time. The stand-in, no real data.
// cd tests && npm run prove -- refused-save-says-not-saved
module.exports = {
  title: 'A refused save says Not saved and gives the words back',
  asked: 'After the same person\'s PIN, say Not saved and give the words back. Under a new sign-in nothing is resent by itself.',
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
    // a page whose own answer said nothing: a prep tick, with a new line refused just before it
    const day = L.ymd(new Date(L.NOW)), item = 'kitchens/' + L.PIN + '/days/' + day + '/items/';
    const q = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400, width: 390, height: 844, extra: { [item + 'tz']: { text: 'Slice zebra', qty: '1 tub', station: 'Larder', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 3600000, done: false, deleted: false, by: 'bo' } } });
    await q.evaluate(() => { window.__heard = ''; new MutationObserver(() => { document.querySelectorAll('.p-sync, .p-toast').forEach(e => { __heard += ' ' + e.innerText; }); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await L.waitFor(q, () => !!document.querySelector('.nb-box[data-id="tz"]')); await q.evaluate(() => { __fake.mode = 'hold'; });
    await q.fill('#p-text', 'Peel yams'); await q.keyboard.press('Enter'); await run(q, 500); await q.keyboard.press('Escape'); await run(q, 500);
    await q.locator('.nb-box[data-id="tz"]').first().click(); await run(q, 300);
    if (!await q.$('#pt-sheet [data-pt="choose"][data-id="ann"]')) await q.locator('#pt-sheet [data-pt="others"]').click();
    await q.locator('#pt-sheet [data-pt="choose"][data-id="ann"]').click(); await run(q, 500);
    await L.waitFor(q, () => LK_PREP.unsent(), null, 4000); await run(q, 3500);
    await q.evaluate(() => LK_PREP.nightLock()); await run(q, 300);
    await q.evaluate(() => { __fake.mode = 'ok'; __fake.failHeld('permission-denied'); }); await run(q, 300);
    await q.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(q, 1500);
    await q.evaluate(() => { __heard = ''; });
    if (await q.$('#pf1')) { await q.fill('#pf1', '2222'); await run(q, 1500); }
    await q.evaluate(() => { location.hash = '#/prep'; }); await run(q, 1000);
    await P.step('a new line and a tick were refused behind the lock: Ann is back, one slip names both, and the ticked line is open again', q);
    await P.check('both refused saves are named on one slip, and it says to check first', async () => /Not saved: Peel yams, Slice zebra\. Check that it is not done already/.test(await q.evaluate(() => [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' '))));
    await run(q, 4000);
    await P.check('All sent never follows it', async () => !/All sent/.test(await q.evaluate(() => __heard)));
    await P.check('the slip is still there until OK', async () => { const up = () => q.evaluate(() => /Peel yams, Slice zebra/.test([...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' '))); if (!await up()) return false; await q.locator('.p-toast-bad .p-toast-btn').first().click(); await run(q, 300); return !(await up()); });
    await q.context().close();
    // no answer at all under the new sign-in: the team page is not left on Saving, and the pick is not lost
    const K = 'kitchens/' + L.PIN + '/', main = L.seed()[K + 'config/main'], team = { day, on: [{ id: 'sam', sh: 'lunch', sec: 'larder' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
    const t = await L.open(b, '#/team', { who: 'sam', deviceMode: 'shared', wait: 1400, width: 1280, height: 900, extra: { [K + 'config/main']: Object.assign({}, main, { kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }] }), [K + 'team/' + day]: team } });
    await L.waitFor(t, () => !!document.querySelector('[data-p="tm-save"]'), null, 6000); await L.pick(t, 'select[data-k="tm-sec:sam:lunch"]', 'grill'); await run(t, 300);
    await t.evaluate(() => { __fake.mode = 'hold'; }); await t.locator('[data-p="tm-save"]').first().click(); await run(t, 500); await t.evaluate(() => LK_PREP.nightLock()); await run(t, 300);
    await t.evaluate(([k, d]) => { __fake.mode = 'ok'; __fake.write(k, d); }, [K + 'team/' + day, team]);   // it never got there
    await t.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(t, 1500);
    if (await t.$('#pf1')) { await t.fill('#pf1', '1111'); await run(t, 1500); } await t.evaluate(() => { location.hash = '#/team'; }); await run(t, 1000);
    await P.step('a team save that never got an answer: Sam is back, his pick is there, and Save works', t);
    await P.check('the team page says it may not be saved, with the pick kept and Save ready', async () => t.evaluate(() => /may not be saved\. Your changes are still here/.test(document.body.innerText) && document.querySelector('select[data-k="tm-sec:sam:lunch"]').value === 'grill' && !document.querySelector('[data-p="tm-save"]').disabled));
    await t.context().close();
  }
};
