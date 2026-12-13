// Proof (13 Dec 2026): unused styles and the Dashboard's unused chart point reader come out. Nothing a cook or chef
// sees should change: the bar tooltip still shows, Cleaning and Wastage look as before. The stand-in, no real data.
// cd tests && npm run prove -- dead-styles
const DAY = 86400000;
const ymd = t => new Date(t).toISOString().slice(0, 10);
module.exports = {
  title: 'Unused styles and chart code come out, and the Dashboard still shows its bar tooltip',
  asked: 'About 9 KB of styles that no code builds, and the Dashboard\'s chart point reader that can never run, come out (13 Dec 2026).',
  async run(P) {
    const { L, b } = P;
    const days = [];
    for (let i = 89; i >= 0; i--) {
      const t = L.NOW - (i + 1) * DAY, n = 20 + (i % 3), w = i < 7 ? 3 : 1;
      days.push({ day: ymd(t), p: { n, w: n - 2, t: n - 3, r: 2, sec: { Larder: 8, Grill: 6, Garnish: 4 }, mins: { Larder: [60, 70, 80], Grill: [40, 45, 50], Garnish: [200, 210, 220] } },
        w: { n: w, reason: { excess: w }, sec: { Larder: w }, items: [{ t: 'Brisket', u: 'kg', a: 0.5 * w, n: w }] }, x: { out: 1, in: i % 2 } });
    }
    const path = (...q) => ['kitchens', L.PIN, ...q].join('/');
    const extra = { [path('analysis', 'dashboard')]: { v: 1, generation: 'g1', at: L.NOW - 11 * 3600000, from: days[0].day, to: days[89].day, days },
      [path('analysis', 'health')]: { at: L.NOW - 11 * 3600000, status: 'ok' } };
    let p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra, wait: 1600 });
    await P.step('The head chef opens Admin, then How we\'re going (the Dashboard), on a 1280 laptop', p, async () => {
      await L.adminTab(p, 'dashboard'); await L.waitFor(p, () => document.querySelectorAll('.dsh-cmp-t tbody tr').length === 6, null, 10000);
    });
    await P.step('Show the charts, then point at a bar: its tooltip shows', p, async () => {
      await p.click('[data-dsh="charts"]'); await L.settle(p, 300);
      await p.focus('.dsh-bar'); await L.settle(p, 300);
      await p.evaluate(() => { const t = document.querySelector('.dsh-charts'); if (t) t.scrollIntoView({ block: 'center' }); });
    });
    await P.check('The bar tooltip still shows', async () => /lines/.test(await L.txt(p, '.dsh-panel > .dsh-tip') || ''));
    await P.check('The Dashboard has no chart point reader left', async () => p.evaluate(async () => {
      const js = await (await fetch('js/admin-dashboard.js')).text(), css = await (await fetch('css/app.css')).text();
      return !/showPoint|hidePoint|plotIndex/.test(js) && !/\.dsh-plot\b/.test(css);
    }));
    await P.check('No sideways scroll and no page errors on the Dashboard', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/cleaning', { width: 390, wait: 1600 });
    await P.step('Cleaning on a 390 px phone', p);
    await P.check('Cleaning has no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/waste', { width: 390, wait: 1600 });
    await P.step('Wastage on a 390 px phone', p);
    await P.check('Wastage has no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
