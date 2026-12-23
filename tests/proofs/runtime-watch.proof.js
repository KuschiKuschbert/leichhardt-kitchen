module.exports = {
  title: 'Health samples on the Prep phone',
  asked: 'Record repeated backtracking and a failed save quietly, while the cook keeps the same Prep controls and feedback.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/prep', { who: 'sam', width: 390, height: 844 });
    const add = '[data-p="write"]', close = '.p-sheet [data-p="p-log-close"]';
    const local = (msg, detail) => p.evaluate(({ msg, detail }) => {
      const entries = Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).filter(x => x.msg === msg);
      return entries.length === 1 && entries[0].n === 1 && entries[0].page === '' && entries[0].stack === detail;
    }, { msg, detail });
    await P.step('Sam switches between Prep and Orders four times', p, async () => {
      for (const name of ['orders', 'prep', 'orders', 'prep']) {
        await p.click('.tabbar a[href="#/' + name + '"]');
        await L.waitFor(p, h => location.hash === h && document.querySelector('.tabbar a[aria-current="page"]').getAttribute('href') === h, '#/' + name);
      }
    });
    await P.check('Four alternating tab taps give one fixed sample', () => local(
      'Health: Repeated tab returns', 'Four consecutive switches in 30 seconds ending on Prep'));
    await P.step('Sam opens the usual Add a line sheet', p, () => p.click(add));
    await P.check('The sheet has the usual item field and Close button', async () => !!(await p.$('.p-sheet #p-text')) && !!(await p.$(close)));
    await P.step('Sam closes the untouched sheet three times', p, async () => {
      for (let i = 0; i < 3; i++) {
        if (i) await p.click(add);
        await p.clock.runFor(650);
        await p.click(close);
        await p.locator('.p-sheet').waitFor({ state: 'detached' });
      }
    });
    await P.check('The Prep list is back and Add a line is still available', async () => !!(await p.$(add)) && !(await p.$('.p-sheet')));
    await P.check('Three quick returns give one sample with no route or typed details', () => local(
      'Health: Prep add sheet reopened', 'Three quick closes of the untouched Prep add sheet within 45 seconds'));
    await P.step('Sam adds a line and the stand-in refuses the save', p, async () => {
      await p.evaluate(() => { window.__fake.deny = /\/items\//; });
      await p.fill('#p-text', 'Synthetic prep line');
      await p.press('#p-text', 'Enter');
      await L.waitFor(p, () => /Could not (?:save|send)|Not saved|was refused/.test(document.body.innerText));
    });
    await P.check('The refused save leaves one sample without the name of the line', () => local('Health: Save refused', 'Save refused'));
    await P.check('The diagnostics add no work to the Not sent strip', () => p.evaluate(() => !LK_PREP.unsent()));
    await p.context().close();
  }
};
