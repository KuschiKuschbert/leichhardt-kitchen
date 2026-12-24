// Proof (24 Dec 2026): a form that breaks never stops the book from locking or a person from signing out, and the next
// person finds nothing of the last one. The forms are broken by the proof itself; the kitchen and its names are made up.
// cd tests && npm run prove -- lock-broken-form --old 11fb985c
module.exports = {
  title: 'A form that breaks no longer stops the lock or Sign out',
  asked: 'An open form that breaks must never stop the lock. Sign out and Not me always finish, and the next person finds nothing of the last one.',
  async run(P) {
    const { L, b } = P;
    const key = (...x) => ['kitchens', L.PIN].concat(x).join('/'), cfg = L.seed()[key('config', 'main')];
    const extra = { [key('config', 'main')]: Object.assign({}, cfg, { sousIds: ['sam', 'ann', 'bo'], people: cfg.people.map(x => x.id === 'bo' ? Object.assign({}, x, { role: 'sous' }) : x) }) };
    const four = Date.parse(L.ymd(new Date(L.NOW)) + 'T04:00:00+10:00');
    // short waits: on the old book the tap that does not work is the point
    const run = async (p, ms) => { for (let i = 0; i < 6; i++) await p.clock.runFor(ms / 6).catch(() => {}); await L.settle(p, 300); };
    const open = async (hash, width, o) => { const p = await L.open(b, hash, Object.assign({ who: 'sam', deviceMode: 'shared', extra, wait: 1500, width }, o)); p.setDefaultTimeout(4000); return p; };
    const go = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); await run(p, 1200); };
    const words = p => p.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('input,textarea')].filter(e => e.getClientRects().length).map(e => e.value).join(' '));
    // the form breaks until it is put away: the next person opens a new one
    const breaks = (p, page, part) => p.evaluate(([page, part]) => {
      const m = window[page], was = m[part]; m[part] = function () { throw new Error('made up'); };
      ['reset', 'drop'].filter(f => f !== part && m[f]).forEach(f => { const f0 = m[f]; m[f] = function () { m[part] = was; return f0.apply(this, arguments); }; });
    }, [page, part]);
    const locked = p => p.evaluate(() => !!LK_PREP.workLock() && !LK_PREP.privateAccess());
    const nobody = p => p.evaluate(() => !LK_PREP.state.who && !LK_PREP.state.authed && !LK_PREP.workLock());
    const inside = (p, who) => p.evaluate(who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who);
    const type = async (p, box, text) => { await p.waitForSelector(box, { state: 'attached' }); await L.reveal(p, box); await p.fill(box, text); await p.evaluate(() => document.activeElement.blur()); await run(p, 600); };
    const notMe = async p => { if (!await p.$('[data-p="who-change"]')) await go(p, '#/prep'); for (let i = 0; i < 2 && !await nobody(p); i++) { await p.click('[data-p="who-change"]'); await run(p, 400); } };
    const bo = async p => { if (!await p.$('.p-name') && !await p.$('#pf1')) await go(p, '#/prep'); await p.click('.p-name[data-id="bo"]'); await run(p, 400); await p.fill('#pf1', '3333'); await run(p, 1800); };

    // 1. the kitchen tablet, left alone
    let p = await open('#/deliveries', 1280);
    await P.step('Kitchen tablet. Sam types a delivery, then walks away. The form has broken', p, async () => { await type(p, '#dl-supplier', 'Harbour Foods'); await breaks(p, 'LK_DELIVERY', 'dirty'); });
    await P.step('Nobody touches the tablet for 11 minutes', p, () => run(p, 11 * 60000));
    await P.check('Tablet: it locks by itself', () => locked(p));
    await P.check('Tablet: what Sam typed is off the screen', async () => !/Harbour Foods/.test(await words(p)));
    await P.check('Tablet: Sam\'s work is held for Sam', () => p.evaluate(() => !!LK_PREP.workLock() && LK_PREP.blockedRecorder() === 'sam'));
    await P.step('Bo taps Not me twice, signs in with their PIN and opens Delivery received', p, async () => { await notMe(p); await bo(p); await go(p, '#/deliveries'); });
    await P.check('Tablet: Bo is in, and the delivery form is empty', async () => await inside(p, 'bo') && !/Harbour Foods/.test(await words(p)) && await p.inputValue('#dl-supplier') === '');
    await p.context().close();

    // 2. the 04:00 lock on a phone
    p = await open('#/manage/r/burger', 390, { clock: four - 60000 });
    await type(p, '#mg-name', 'Harbour burger'); await breaks(p, 'LK_MG', 'dirty');
    await P.step('A shared phone at 03:59, with a broken recipe form open. 04:00 passes', p, () => run(p, 90000));
    await P.check('04:00: the phone locks', () => locked(p));
    await P.check('04:00: the recipe form is off the screen', async () => !await p.$('#mg-name') && !/Harbour burger/.test(await words(p)));
    await p.context().close();

    // 3. Sign out, twice because something is not saved
    p = await open('#/deliveries', 390);
    await type(p, '#dl-supplier', 'Harbour Foods'); await breaks(p, 'LK_DELIVERY', 'reset');
    await P.step('Sam taps Sign out twice, with a delivery typed. The form cannot be put away', p, async () => {
      await p.click('.wtop-who'); await L.settle(p, 200);
      await p.click('.wm-out'); await L.settle(p, 200); await p.click('.wm-out'); await run(p, 800);
    });
    await P.check('Sign out: Sam is signed out', () => nobody(p));
    await P.check('Sign out: what Sam typed is off the screen', async () => !/Harbour Foods/.test(await words(p)));
    await P.step('Bo signs in and opens Delivery received', p, async () => { await bo(p); await go(p, '#/deliveries'); });
    await P.check('Sign out: Bo is in, and the delivery form is empty', async () => await inside(p, 'bo') && await p.inputValue('#dl-supplier') === '');
    await p.context().close();

    // 4. the second Not me behind the lock
    p = await open('#/manage/r/burger', 390);
    await type(p, '#mg-name', 'Harbour burger'); await breaks(p, 'LK_MG', 'drop'); await run(p, 11 * 60000);
    await P.step('The phone locked with Sam\'s recipe open. Bo taps Not me twice', p, () => notMe(p));
    await P.check('Not me: the second tap lets Sam\'s work go', () => nobody(p));
    await P.step('Bo signs in and opens the same recipe', p, async () => { await bo(p); await go(p, '#/manage/r/burger'); await L.reveal(p, '#mg-name'); });
    await P.check('Not me: Bo is in, and the recipe has its saved name', async () => await inside(p, 'bo') && await p.inputValue('#mg-name') === 'Chicken Burger');
    await P.check('Not me: none of Sam\'s words are left on the phone', () => p.evaluate(() => LK_PREP.state.who === 'bo' && !Object.keys(localStorage).some(k => k !== 'fake.fs' && localStorage.getItem(k).includes('Harbour burger'))));
    await p.context().close();
  }
};
