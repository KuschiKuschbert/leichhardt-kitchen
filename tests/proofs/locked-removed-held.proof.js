// Proof (15 Dec 2026): a locked shared screen still has a way in once the held cook is marked Stopped working here
// (the second session's review). Synthetic data: the made-up kitchen; Ann's typed line, then the head chef's change.
// cd tests && npm run prove -- locked-removed-held --old origin/main
module.exports = {
  title: 'Locked screen: a way in after Stopped working here',
  asked: 'Keep going until everything open is fixed and retested. The reviewer found a locked shared screen nobody could get past.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', width: 390, height: 844, wait: 1200 });
    await p.fill('#p-text', 'Half typed line');
    await p.clock.runFor(11 * 60000); await L.settle(p, 400);
    await p.evaluate(() => { const k = 'kitchens/' + LK_PREP.state.pin + '/config/main', v = __fake.dump()[k];
      __fake.write(k, Object.assign({}, v, { people: v.people.map(x => x.id === 'ann' ? Object.assign({}, x, { active: false }) : x) })); });
    await L.settle(p, 600);
    if (await p.$('.wall-sign a[href="#/prep"]')) { await p.click('.wall-sign a[href="#/prep"]'); await L.settle(p, 500); }
    await P.step('Ann left a line half typed. The screen locked, then the head chef marked Ann Stopped working here', p);
    await P.check('The screen says whose work is kept and offers Not me', async () => !!(await p.$('[data-p="who-change"]')) && /Tap Not me twice to let it go/.test(await p.locator('.p-card').first().innerText()));
    if (await p.$('[data-p="who-change"]')) {
      await p.locator('[data-p="who-change"]').click(); await L.settle(p, 200);
      await p.locator('[data-p="who-change"]').click(); await L.settle(p, 600);
    }
    await p.locator('.p-name[data-id="bo"]').click({ timeout: 3000 }).catch(() => {}); await L.settle(p, 500);
    await P.step('Bo taps Not me twice, then his own name', p);
    await P.check('Bo gets his own PIN box', async () => !!(await p.$('#pf1')) && /Bo, enter your PIN|Hi Bo/.test(await p.locator('#rtitle').innerText()));
    await P.check('Ann\'s line was never saved', async () => !(await p.evaluate(() => Object.values(__fake.dump()).some(v => v && /Half typed line/.test(v.text || '')))));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
