// Proof (13 Dec 2026): two small things the head chef saw on the supplier order on a phone. The order card's delivery
// line said "Delivery: 2026-12-16" under a line that already said "for Wed 16 Dec", and Find an item beside
// Sales links (96) showed only "Ite". The sales week and the supplier items are made up.
// cd tests && npm run prove -- supplier-order-tidy --old <main before this change>
const F = require('../supplier-fixtures');
module.exports = {
  title: 'Supplier order: the delivery day in words, and room to search beside Sales links',
  asked: 'Fix the delivery date that reads 2026-12-16 on the order card, and the item search box squeezed down to "Ite" beside Sales links.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000);
    // a real week has about 100 dishes on the till, so the button says Sales links (96) as it did on the phone
    const rows = Array.from({ length: 96 }, (_, n) => ({ name: 'TEST DISH ' + (n + 1), qty: n + 1 }));
    const extra = F.fixture({ [F.key(['suppliersales', 'weekly'])]: { v: 1, at: L.NOW - 3600000, by: 'bo', links: [], report: { start, end, rows } } });
    const room = () => p.evaluate(() => {
      const q = document.querySelector('.su-toolbar input[data-sf="q"]'), cs = getComputedStyle(q), r = q.getBoundingClientRect();
      return Math.round(r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth));
    });
    const p = await L.open(b, '#/suppliers/northside', { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens the Northside order on a 390 px phone with this week’s sales imported', p, async () => {
      await p.evaluate(() => window.scrollTo(0, 0));
    });
    await P.check('Find an item has room for its words: at least 100 px with nothing typed', async () => await room() >= 100);
    await P.check('Sales links still sits on the same row, with its count: Sales links (96)', async () => {
      const t = await L.txt(p, '[data-su="sales-links"]');
      const same = await p.evaluate(() => {
        const q = document.querySelector('.su-toolbar input[data-sf="q"]').getBoundingClientRect(), s = document.querySelector('[data-su="sales-links"]').getBoundingClientRect();
        return s.top < q.bottom && s.bottom > q.top && s.right <= innerWidth;
      });
      return /Sales links\s*\(96\)/.test(t) && same;
    });
    await P.step('Bo types pork belly to find it', p, async () => {
      await p.fill('input[data-sf="q"]', 'pork belly');
    });
    await P.check('Typed words keep room beside the clear button: at least 70 px, about 9 letters', async () => await room() >= 70);
    await P.step('Bo scrolls to the order cut-off card', p, async () => {
      await p.fill('input[data-sf="q"]', '');
      await p.evaluate(() => document.querySelector('.su-cutoff').scrollIntoView({ block: 'center' }));
    });
    await P.check('The cut-off card says the delivery day once, in kitchen words, with no 2026-12-14 style date', async () => {
      const t = await L.txt(p, '.su-cutoff');
      return !/\d{4}-\d{2}-\d{2}/.test(t) && /for (Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2}/.test(t) && (t.match(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} [A-Z][a-z]{2}/g) || []).length === 1;
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
