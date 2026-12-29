// Proof (29 Dec 2026): a Shift ping saved behind the lock does not leave its button on Saving (docs/device-sessions.md).
// cd tests && npm run prove -- shift-ping-saving-stuck
module.exports = {
  title: 'A shift ping saved behind the lock no longer leaves its button on Saving',
  decided: 'When a ping is saved while the screen is locked, its button works again once the same person is back, and the ping is there once.',
  async run(P) {
    const { L, b } = P, text = '[data-k="n-text"]', save = '[data-p="n-save"]';
    const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
    const pings = p => p.evaluate(() => Object.entries(__fake.dump()).filter(([k, v]) => /\/notes\/[^/]+$/.test(k) && v && !v.removed).map(([k, v]) => v.text).join(' | '));
    const button = p => p.evaluate(s => { const e = document.querySelector(s); return e ? { t: e.innerText, off: e.disabled } : { t: '', off: true }; }, save);
    const p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, height: 844, wait: 1400 });
    await P.step('Sam writes a ping and taps Save ping. The signal is slow', p, async () => {
      await L.chef(p, 'pings'); await L.settle(p, 400); await L.tap(p, '[data-p="n-new"]'); await L.settle(p, 200);
      await p.fill(text, 'Barramundi is off tonight'); await p.evaluate(() => { __fake.mode = 'hold'; }); await L.tap(p, save); await run(p, 400);
      await p.locator(save).scrollIntoViewIfNeeded();
    });
    await P.step('The screen locks, and the ping is saved behind the lock. Somebody taps Not me once', p, async () => {
      await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300);
      await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await run(p, 300);
      await p.locator('[data-p="who-change"]').first().click(); await run(p, 400);
    });
    await P.step('Sam types the PIN and is back at the ping', p, async () => { await p.fill('#pf1', '1111'); await run(p, 3000); await p.locator(save).scrollIntoViewIfNeeded(); });
    await P.check('The button is not on Saving', async () => { const s = await button(p); return !!s.t && !/Saving/.test(s.t); });
    await P.step('Sam changes the ping and saves it', p, async () => { await p.fill(text, 'Barramundi is back on'); await run(p, 300); if (!(await button(p)).off) await L.tap(p, save); await run(p, 3000); });
    await P.check('The change is saved, and the ping is there once', async () => await pings(p) === 'Barramundi is back on');
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
