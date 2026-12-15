// Proof (15 Dec 2026): Home shows the kitchen's sections under Prep by section, and the head chef changes them from
// there (chef first, Fix where you see it, docs/chef-first.md). Today's team and Prep had Change sections; Home sent him
// to Admin, Overview, Kitchen sections.
// cd tests && npm run prove -- home-change-sections
module.exports = {
  title: 'Home: Change sections under Prep by section',
  asked: 'Kitchen sections show on Home but are changed only in Admin (the recommended next step).',
  async run(P) {
    const { L, b } = P;
    const CFG = ['kitchens', L.PIN, 'config', 'main'].join('/');
    const extra = { [CFG]: { ...L.seed()[CFG], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }] } };
    const p = await L.open(b, '#/', { admin: true, extra, width: 390, height: 844, wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('#hm-prep .hm-secs'), null, 9000).catch(() => {});
    await p.evaluate(() => { const e = document.querySelector('#hm-prep'); if (e) e.scrollIntoView({ block: 'center' }); });
    await P.step('The head chef opens Home on his own device: Prep by section', p);
    await P.check('Under the sections: "Out of date? Change sections"', async () => /Out of date\? Change sections/.test(await p.locator('#hm-prep').innerText()));
    await p.locator('#hm-prep [data-hm-change]').click();
    await L.waitFor(p, () => location.hash === '#/admin', null, 8000).catch(() => {});
    await L.settle(p, 600);
    await P.step('He taps Change sections', p);
    await P.check('It opens the admin page where the sections are changed', async () => (await p.evaluate(() => location.hash)) === '#/admin' && await p.evaluate(() => localStorage.getItem('lk.prep.atab')) === 'kitchen-home');
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    const q = await L.open(b, '#/', { who: 'sam', extra, width: 390, height: 844, wait: 1500 });
    await L.waitFor(q, () => !!document.querySelector('#hm-prep .hm-secs'), null, 9000).catch(() => {});
    await q.evaluate(() => { const e = document.querySelector('#hm-prep'); if (e) e.scrollIntoView({ block: 'center' }); });
    await P.step('Sam, a sous chef, opens Home', q);
    await P.check('He sees Prep by section with no Change sections: only the head chef can change sections', async () => await q.locator('#hm-prep .hm-secs').count() === 1 && await q.locator('#hm-prep .hm-change').count() === 0);
    await q.context().close();
  }
};
