// Proof (14 Dec 2026): a cooling check that is due shows on a locked kitchen screen, first, and rings once.
// cd tests && npm run prove -- locked-cooling
// The kitchen tablet has Pings when locked on and nobody is signed in. A batch went in at 12:30, so its 2-hour check
// is due at 14:30. Before, the locked screen showed nothing and stayed silent until someone signed in.
const MIN = 60000;
const RUN = 'proof-cooling-run', stamp = v => ({ __fakeTimestamp: v });
const people = [{ id: 'sam', name: 'Sam', role: 'head', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true }];
const seed = L => {
  const K = p => ['kitchens', L.PIN].concat(p).join('/');
  return {
    [K(['config', 'main'])]: { people, headId: 'sam', sousIds: ['sam'], staffIds: ['sam', 'ann'], showBadges: true },
    [K(['pingscreens', 'anon-test'])]: { by: 'sam', at: 1, name: 'Kitchen tablet', v: 1 },
    [K(['cooling', 'current'])]: { v: 1, run: RUN, rev: 1, firstAt: stamp(L.NOW - 90 * MIN), firstBy: 'ann', secondAt: 0, secondBy: '', by: 'ann' }
  };
};
const keepOn = L => 'localStorage.setItem("lk.pingscreen.v1", ' + JSON.stringify(JSON.stringify({ uid: 'anon-test', pin: L.PIN, on: true, sound: 'bell', feat: true })) + ');';
const count = p => p.evaluate(() => { window.__cool = 0; const C = window.LK_CHIME; if (C) C.playCooling = function (done) { window.__cool++; if (done) done(); return true; }; });
const slot = p => p.evaluate(() => { const s = document.querySelector('.lp-slot'); return s ? s.innerText.replace(/\s+/g, ' ').trim() : ''; });
const locked = (P, hash, o) => P.L.open(P.b, hash, Object.assign({ who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, wait: 1500,
  clock: P.L.NOW + 29 * MIN, init: keepOn(P.L), extra: seed(P.L) }, o));
module.exports = {
  title: 'A cooling check that is due shows on the locked kitchen screen',
  asked: 'Build the recommended cooling design: the check shows on a locked kitchen screen, rings once, and the person who signs in records it as today.',
  async run(P) {
    const { L, b } = P;
    let p = await locked(P, '#/prep');
    await count(p);
    await P.step('14:31 on the locked kitchen tablet (768 px): the 2-hour check comes due', p, async () => { await p.clock.runFor(2 * MIN); await L.settle(p, 1200); });
    await P.check('The locked screen says the 2-hour check is due since 14:30, and what to do', async () =>
      /^Cooling check due 2-hour check, due since 14:30 Enter it in Operandio, then sign in and tap I’ve recorded this in Operandio\./.test(await slot(p)));
    await P.check('It is first in the panel, above the pings', () => p.evaluate(() => { const s = document.querySelector('.lp-slot'); return !!(s && s.firstElementChild && s.firstElementChild.classList.contains('lc')); }));
    await P.check('The cooling chimes ring once as it comes due', async () => (await p.evaluate(() => window.__cool)) === 1);
    await P.check('The automatic update waits while the check is due', () => p.evaluate(() => !!(LK_PREP.coolHold && LK_PREP.coolHold())));
    await P.step('Three minutes later, still locked', p, async () => { await p.clock.runFor(3 * MIN); await L.settle(p, 800); });
    await P.check('No second ring for the same check', async () => (await p.evaluate(() => window.__cool)) === 1);
    await P.step('Ann signs in with her PIN', p, async () => {
      const nm = await p.$('[data-p="who-change"]'); if (nm) { await nm.click(); await L.settle(p, 300); }
      await p.click('.p-name[data-id="ann"]'); await L.settle(p, 300);
      await p.locator('[data-k="pf1"]').fill('2222');
      await L.waitFor(p, () => !!document.querySelector('.cooling-ping'), null, 8000).catch(() => {});
      await L.settle(p, 600);
    });
    await P.check('Ann gets the cooling ping with its button, as today, without the chimes ringing again',
      async () => await p.$('.cooling-ping') !== null && (await p.evaluate(() => window.__cool)) === 1);
    await p.context().close();

    p = await locked(P, '#/prep', { width: 1920, height: 1080, clock: L.NOW + 35 * MIN });
    await P.step('The same check on a 1920 px kitchen screen', p, async () => { await L.settle(p, 600); });
    await P.check('1920: the headline reads from the bench (30 px or more)', () => p.evaluate(() => { const h = document.querySelector('.lc-h'); return !!h && parseFloat(getComputedStyle(h).fontSize) >= 30; }));
    await p.context().close();

    p = await locked(P, '#/prep', { width: 390, height: 844, clock: L.NOW + 35 * MIN });
    await P.step('On a 390 px phone used as a kitchen screen', p, async () => { await L.settle(p, 600); });
    await P.check('390: below the sign-in card, no sideways scroll', async () => !(await L.overflow(p)) && p.evaluate(() => {
      const c = document.querySelector('.lp-wrap .p-card'), s = document.querySelector('.lc'); return !!(c && s) && s.getBoundingClientRect().top >= c.getBoundingClientRect().bottom; }));
    await p.context().close();

    p = await locked(P, '#/', { clock: L.NOW + 35 * MIN });
    await P.step('Home on the locked tablet', p, async () => { await L.settle(p, 800); });
    await P.check('Home shows the cooling check too', async () => /Cooling check due/.test(await slot(p)));
    await p.context().close();

    p = await locked(P, '#/prep', { clock: L.NOW + 35 * MIN, cold: '/cooling/' });
    await P.step('No signal for cooling for more than 10 seconds', p, async () => { await p.clock.runFor(11000); await L.settle(p, 600); });
    await P.check('It says it could not check cooling, never "nothing due"', async () => /^Could not check cooling\. Sign in to see it\./.test(await slot(p)));
    await p.context().close();

    p = await L.open(b, '#/settings', { who: 'sam', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 40 * MIN, wait: 1500, extra: seed(L) });
    await P.step('Settings, Pings when locked', p, async () => { await p.click('#st-h-lockpings'); await L.settle(p, 600); await p.locator('#st-b-lockpings').scrollIntoViewIfNeeded(); });
    await P.check('Settings says it also shows cooling and that updates wait', async () =>
      /Also shows a cooling check that is due\. Updates wait while a cooling check is running or due\./.test(await p.locator('#st-b-lockpings').innerText().catch(() => '')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
