// Proof (23 Dec 2026): a screen that loses its own sign-in keeps the kitchen PIN and the person's card, connects again by
// itself and asks for a PIN whose check was cut off. It locks in every role, and a Not saved slip stays with its person.
// cd tests && npm run prove -- device-sign-in-back
const M = require('../../js/functions.js');
module.exports = {
  title: 'A screen that loses its sign-in comes back by itself, and only asks for your own PIN',
  asked: 'When a screen loses its own sign-in, keep the kitchen PIN and the person\'s card, and connect again by itself.',
  async run(P) {
    const { L, b } = P;
    const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
    const seen = (p, q) => p.evaluate(q => !!(document.querySelector(q) || { getClientRects: () => [] }).getClientRects().length, q);
    const inside = (p, who) => p.evaluate(who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who);
    const pin = async (p, v) => { await p.fill('#pf1', '', { timeout: 4000 }); await p.fill('#pf1', v, { timeout: 4000 }); await run(p, 1500); };
    const card = async p => (await p.locator('.p-card').first().innerText({ timeout: 2000 }).catch(() => '')) || '';

    // 1. the sign-in goes while Ann is on Prep
    let p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    await P.step('Ann is on her prep list', p);
    await P.step('The phone loses its own sign-in and has no signal', p, async () => {
      await p.evaluate(async () => { window.__fakeNoAnon = true; const fb = await LK_PREP.book().ready(); await fb.au.signOut(fb.auth); });
      await run(p, 1500);
    });
    await P.check('The prep list closes at once', async () => !await inside(p, 'ann') && !await p.$('#nbr-i1'));
    await P.check('The kitchen PIN is kept: nobody is asked for it', async () => !await seen(p, '#p-pin') && await p.evaluate(() => !!LK_PREP.state.pin && localStorage.getItem('lk.prep.pin') === LK_PREP.state.pin));
    await P.check('Ann\'s own card stays, with Not me', async () => /Ann/.test(await p.locator('#rtitle').innerText()) && await seen(p, '[data-p="who-change"]'));
    await P.step('The signal comes back. Nobody touches the phone', p, async () => {
      await p.evaluate(() => { window.__fakeNoAnon = false; window.dispatchEvent(new Event('online')); });
      await run(p, 3000);
    });
    await P.check('It connects again by itself and asks for Ann\'s PIN', async () => await seen(p, '#pf1') && await p.evaluate(() => LK_PREP.state.who === 'ann' && LK_PREP.state.configState === 'ok'));
    await P.check('It waits for her PIN', async () => !await inside(p, 'ann'));
    await P.step('Ann types her own PIN and opens Prep', p, async () => {
      await pin(p, '2222'); await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 800);
    });
    await P.check('Ann is back on her prep list', async () => await inside(p, 'ann') && !!await p.$('#nbr-i1'));
    await P.check('No sideways scroll and no page errors on Ann\'s phone', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    // 2. the sign-in changes while a typed PIN is being checked
    p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
    await P.step('On a kitchen screen Ann types her PIN. The signal is slow', p, async () => {
      await p.click('.p-name[data-id="ann"]'); await run(p, 400);
      await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#pf1', '2222'); await run(p, 400);
    });
    const sent = () => p.evaluate(() => __fake.writes.filter(w => /\/tries\//.test(JSON.stringify(w))).length);
    const before = await sent();
    await P.step('The screen gets a new sign-in while her PIN is being checked, and 10 seconds pass', p, async () => {
      await p.evaluate(async () => { __fake.mode = 'ok'; const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); });
      await run(p, 10000);
    });
    await P.check('Her card stays, the box is empty and it says Type your PIN again.', async () => /Type your PIN again\./.test(await card(p)) && await p.inputValue('#pf1', { timeout: 2000 }) === '');
    await P.check('The old answer, late, changes nothing', async () => {
      await p.evaluate(() => __fake.release()); await run(p, 15000); return !await inside(p, 'ann');
    });
    await P.check('It waits for her to type the PIN', async () => await sent() === before);
    await P.step('Ann types her PIN again', p, async () => { await pin(p, '2222'); });
    await P.check('Ann is in', () => inside(p, 'ann'));
    await P.check('No page errors on the kitchen screen', () => p.errors.length === 0);
    await p.context().close();

    // 3. somebody with functions only
    const key = (...x) => ['kitchens', L.PIN].concat(x).join('/'), today = L.ymd(new Date(L.NOW)), t = hm => M.kat(today, M.hmMin(hm));
    p = await L.open(b, '#/fn', { who: 'bo', wait: 1800, extra: {
      [key('config', 'main')]: Object.assign({}, L.seed()[key('config', 'main')], { fnIds: ['bo'], fnOnlyIds: ['bo'] }),
      [key('functions', 'lantern')]: M.derive({ v: 1, status: 'confirmed', name: 'Lantern dinner', date: today, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
        rounds: [{ at: t('18:30'), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'bo', cAt: L.NOW, confBy: 'bo', confAt: L.NOW, by: 'bo', upd: L.NOW })
    } });
    const booking = () => p.evaluate(() => /Lantern dinner/.test(document.body.innerText));
    await P.step('Bo only sees Functions, with tonight\'s booking', p);
    await P.step('His phone loses its sign-in and gets a new one', p, async () => {
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.signOut(fb.auth); }); await run(p, 3000);
    });
    await P.check('The booking leaves the screen', async () => !await booking());
    await P.check('Bo\'s PIN card shows, with Not me', async () => /Bo, enter your PIN/.test(await card(p)) && await seen(p, '[data-p="who-change"]'));
    await P.step('Bo types his PIN', p, async () => { await pin(p, '3333'); });
    await P.check('Functions is back with the booking', async () => await inside(p, 'bo') && await booking());
    await P.check('No page errors on Bo\'s phone', () => p.errors.length === 0);
    await p.context().close();

    // 4. a slip stays with its person
    p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400 });
    await P.step('Ann adds Pick mint and it is not saved', p, async () => {
      await L.pLog(p); await p.evaluate(() => { __fake.deny = /\/items\//; });
      await p.fill('#p-text', 'Pick mint'); await p.press('#p-text', 'Enter'); await run(p, 1200);
      await p.evaluate(() => { __fake.deny = null; });
    });
    await P.check('Ann reads that her line was not saved', async () => /Not saved: Pick mint/.test(await p.evaluate(() => document.body.innerText)));
    await P.step('Ann clears the box and closes the sheet. The screen locks, Ann is taken off the staff list, and Bo signs in', p, async () => {
      await p.fill('#p-text', ''); await p.evaluate(() => { const x = document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]'); if (x) x.click(); }); await run(p, 400);
      await p.evaluate(() => LK_PREP.nightLock()); await run(p, 700);
      await p.evaluate(() => { const k = 'kitchens/' + LK_PREP.state.pin + '/config/main', c = __fake.dump()[k];
        __fake.write(k, Object.assign({}, c, { people: c.people.filter(x => x.id !== 'ann'), staffIds: c.staffIds.filter(x => x !== 'ann') })); });
      await run(p, 700);
      await p.click('.p-name[data-id="bo"]'); await run(p, 400); await pin(p, '3333');
      await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 800);
    });
    await P.check('Bo is in', () => inside(p, 'bo'));
    await P.check('The slip stays Ann\'s: Bo has a clear screen', async () => await inside(p, 'bo') && !/Pick mint/.test(await p.evaluate(() => document.body.innerText + ' ' + (document.getElementById('lk-live') || {}).textContent)));
    await P.check('No page errors after Bo signs in', () => p.errors.length === 0);
    await p.context().close();
  }
};
