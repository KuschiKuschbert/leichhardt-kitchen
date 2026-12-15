// Proof (15 Dec 2026): Where items came from in plain words (chef first, docs/chef-first.md, Plain words). The admin
// room said "Recorded evidence", "Source evidence", "Available infrastructure", "Coverage" and showed a record id on
// each line; a head chef who has never used the book reads "What was written", "Days counted" and "Lines written on
// 30 Nov 2026" instead. The fixture is the one in tests/admin-intelligence.test.js: Milk prepped on Larder and 2 L
// thrown out, yesterday.
// cd tests && npm run prove -- analysis-plain-words
const C = require('../../js/analysis-core');
const TECH = /evidence|generation|infrastructure|coverage|explicit|unconfirmed|data quality|source counts|recorded|record:|reference|analysis/i;
function fixture(L) {
  const path = (...p) => ['kitchens', L.PIN, ...p].join('/');
  const day = L.ymd(new Date(L.NOW - 86400000));
  const ref = { alias: 'Milk', label: 'Milk', recipeId: 'laksa', supplierId: '', itemId: '', guideId: 'lk-smoke-service', v: 1, at: L.NOW, by: 'owner' };
  const daily = C.daily(day, { prep: [{ id: 'p', text: 'Milk', done: true, doneById: 'ann', station: 'Larder' }], waste: [{ id: 'w', text: 'Milk', amount: 2, unit: 'L', reason: 'excess' }] }, [{ ...ref, id: 'ai-milk' }]);
  const agg = C.aggregate([daily]);
  const extra = { [path('references', 'ai-milk')]: ref,
    [path('analysis', 'current')]: { generation: 'g1', at: L.NOW, from: day, to: day, days: 1, inventory: { recipes: 42, bundledGuides: 12, uploadedGuides: 3, supplierItems: 180, references: 1 } },
    [path('analysis', 'health')]: { at: L.NOW, status: 'ok' }, [path('analysisDaily', 'g1_' + day)]: daily };
  for (const n of [7, 30, 90]) extra[path('analysis', 'range-' + n)] = { ...agg, generation: 'g1', from: day, to: day, days: 1, totalItems: agg.items.length, at: L.NOW, dates: [{ day, counts: daily.counts }] };
  extra[path('config', 'main')] = { ...L.seed()[path('config', 'main')], kitSecs: [{ id: 'larder', name: 'Larder' }] };
  return extra;
}
const openAll = p => p.evaluate(() => document.querySelectorAll('.ai-workspace details, details[data-ai-disclosure]').forEach(d => { d.open = true; }));
module.exports = {
  title: 'Where items came from, in plain words',
  asked: 'Plain words: a head chef who has never used the book understands every word in the admin room Where items came from, with no technical words and no record ids.',
  async run(P) {
    const { L, b } = P;
    const extra = fixture(L);
    for (const width of [1280, 390]) {
      const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: width === 390 ? 844 : 900, extra, wait: 1800 });
      await L.adminTab(p, 'analysis');
      await p.locator('[data-ai="item"]').first().click(); await L.settle(p, 400);
      await openAll(p);
      await P.step(width + ' px: the owner opens Where items came from and taps Milk, every fold opened', p, null, { full: true });
      const item = await L.txt(p, '#a-body, .ai-workspace');
      await P.check(width + ' px: the item says "Days counted", "What the book has" and "Lines counted, by book"', async () => /Days counted/.test(item) && /What the book has/.test(item) && /Lines counted, by book/.test(item));
      await P.check(width + ' px: no technical word on the item (evidence, coverage, infrastructure, recorded, reference, analysis)', async () => !TECH.test(item));
      await p.locator('[data-ai="evidence"]').first().click(); await L.settle(p, 500);
      await openAll(p);
      await P.step(width + ' px: the owner opens the day\'s lines', p, null, { full: true });
      const lines = await L.txt(p, '#a-body, .ai-workspace');
      await P.check(width + ' px: the day is in words, like "Lines written on 30 Nov 2026"', async () => /Lines written on \d{1,2} [A-Z][a-z]{2} \d{4}/.test(lines));
      await P.check(width + ' px: Milk is there with no record id', async () => /Milk/.test(lines) && !/Record: /.test(lines));
      await P.check(width + ' px: no technical word on the day\'s lines', async () => !TECH.test(lines));
      await P.check(width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
