// Example proof (9 Dec 2026, docs/proof.md): Sam adds a Prep line on a phone and sees it on the list.
// cd tests && npm run prove -- prep-add-line --new-only
const today = L => L.ymd(new Date(L.NOW));
module.exports = {
  title: 'Sam adds a Prep line on a phone',
  asked: 'A cook can add a line to Prep from the Prep tab and sees it on the list straight away.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/prep', { who: 'sam', wait: 1600 });
    await P.step('Sam opens Prep on a 390 px phone', p);
    P.ok(await p.$('[data-p="write"]'), 'Add a line is on the Prep page, one tap from the tab');
    await P.step('Sam taps Add a line and types "Zest limes"', p, async () => {
      await p.click('[data-p="write"]');
      await L.waitFor(p, () => !!document.querySelector('.p-sheet #p-text'), null, 4000);
      await p.fill('#p-text', 'Zest limes');
    });
    await P.step('Sam taps Enter: the sheet says it was added', p, async () => {
      await p.press('#p-text', 'Enter');
      await L.waitFor(p, () => { const r = document.querySelector('.p-sheet .just-r'); return !!r && /Zest limes/.test(r.textContent); }, null, 4000);
    });
    await P.check('The sheet says Added just now, naming Zest limes', () => p.evaluate(() => { const r = document.querySelector('.p-sheet .just-r'); return !!r && /Added just now/i.test(r.textContent) && /Zest limes/.test(r.textContent); }));
    await P.check('The line is saved for today, by Sam', async () => {
      const all = await p.evaluate(() => window.__fake.dump());
      const pre = ['kitchens', L.PIN, 'days', today(L), 'items'].join('/');
      return Object.entries(all).some(([k, v]) => k.indexOf(pre) === 0 && v.text === 'Zest limes' && v.addedById === 'sam');
    });
    await P.step('Sam closes the sheet: Zest limes is on the list', p, async () => {
      await p.click('.p-sheet [data-p="p-log-close"]');
      await L.waitFor(p, () => !document.querySelector('.p-sheet'), null, 4000);
      await L.settle(p, 800);   // the list draws again once the sheet has gone: scroll after that
      await p.evaluate(() => { const r = [...document.querySelectorAll('.nb-row')].find(e => /Zest limes/.test(e.textContent)); if (r) r.scrollIntoView({ block: 'center' }); });
    });
    await P.check('Zest limes shows on the Prep list, in view', () => p.evaluate(() => [...document.querySelectorAll('.nb-row')].some(r => { const q = r.getBoundingClientRect(); return /Zest limes/.test(r.textContent) && q.top >= 0 && q.bottom <= innerHeight; })));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
