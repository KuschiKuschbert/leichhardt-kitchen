// Proof (15 Dec 2026): a refused Cleaning tick says why in plain words (the second session's review). Synthetic data:
// one job due today in the stand-in; the server refuses the tick, as when another screen ticked it first.
// cd tests && npm run prove -- cleaning-refused-words --old origin/main
module.exports = {
  title: 'Cleaning: a refused tick says why in plain words',
  asked: 'Keep going until everything open is fixed and retested. The reviewer found Cleaning showing the database\'s own words.',
  async run(P) {
    const { L, b } = P;
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const extra = { [key('sections', 'larder')]: { name: 'Larder', uses: 5, hidden: false },
      [key('cleaningTasks', 'coldroom')]: { root: 'coldroom', prev: '', next: '', text: 'Wipe coldroom handles', area: 'Coldroom', section: 'larder', sectionName: 'Larder',
        shared: false, dows: [0, 1, 2, 3, 4, 5, 6], guide: '', from: L.NOW - 14 * 86400000, until: 253402178400000, at: L.NOW - 15 * 86400000, by: 'sam' },
      [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: [{ id: 'larder', name: 'Larder' }] } };
    const p = await L.open(b, '#/cleaning', { who: 'ann', extra, wait: 1200, width: 390, height: 844, init: () => {
      const date = new Date(Date.now() + 10 * 3600000).toISOString().slice(0, 10);
      localStorage.setItem('lk.sec.ann', JSON.stringify({ d: date, sec: 'larder', name: 'Larder', self: true, at: Date.now() }));
    } });
    await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="coldroom"]'), null, 8000);
    await p.evaluate(() => { __fake.deny = /cleaning(Done|Actions)\//; });
    await p.click('[data-cln="tick"][data-id="coldroom"]');
    await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="coldroom"] .cln-row-error'), null, 6000).catch(() => {});
    await L.settle(p, 300);
    await P.step('Ann ticks Wipe coldroom handles. Another screen had already ticked it, so the server says no', p);
    const said = async () => (await p.locator('.cln-row[data-id="coldroom"]').innerText()).replace(/\s+/g, ' ');
    await P.check('No database words on screen', async () => !/Missing or insufficient permissions/.test(await said()));
    await P.check('It says it may have been ticked on another screen, and to tap Refresh', async () => /ticked on another screen\. Tap Refresh/.test(await said()));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.filter(e => !/^console:/.test(e)).length === 0);
    await p.context().close();
  }
};
