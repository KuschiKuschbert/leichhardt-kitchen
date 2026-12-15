// Proof (15 Dec 2026): Match item names and Saved matches in plain words (chef first, docs/chef-first.md, Plain words).
// The rooms said "Source reference", "Recorded name", "Change reference", "Revision history", "item groups to review"
// and "The latest analysis run failed"; a head chef new to the book now reads "names to check", "Not matched yet",
// "Change match", "Earlier versions" and "Last night's numbers did not come in". The page Item evidence became Where items came from
// later the same day (owner). Fixture: Milk matched to the laksa, Cream written and not matched, last night's run failed.
// cd tests && npm run prove -- name-links-plain-words --old origin/ux/analysis-plain-words
const C = require('../../js/analysis-core');
const TECH = /reference|recorded|explicit|alias|revision|analysis|summary|queue|confirmed link|item groups|\bsource\b/i;
function fixture(L) {
  const path = (...p) => ['kitchens', L.PIN, ...p].join('/');
  const day = L.ymd(new Date(L.NOW - 86400000));
  const ref = { alias: 'Milk', label: 'Milk', recipeId: 'laksa', supplierId: '', itemId: '', guideId: '', v: 1, at: L.NOW, by: 'owner' };
  const daily = C.daily(day, { prep: [{ id: 'p', text: 'Milk', done: true, doneById: 'ann', station: 'Larder' }, { id: 'q', text: 'Cream', done: true, doneById: 'ann', station: 'Larder' }] }, [{ ...ref, id: 'ai-milk' }]);
  const agg = C.aggregate([daily]);
  const extra = { [path('references', 'ai-milk')]: ref,
    [path('analysis', 'current')]: { generation: 'g1', at: L.NOW, from: day, to: day, days: 1 },
    [path('analysis', 'health')]: { at: L.NOW, status: 'failed' }, [path('analysisDaily', 'g1_' + day)]: daily };
  for (const n of [7, 30, 90]) extra[path('analysis', 'range-' + n)] = { ...agg, generation: 'g1', from: day, to: day, days: 1, totalItems: agg.items.length, at: L.NOW, dates: [{ day, counts: daily.counts }] };
  return extra;
}
module.exports = {
  title: 'Match item names and Saved matches, in plain words',
  asked: 'Plain words: a head chef who has never used the book understands every word in Match item names and Saved matches, with no technical words.',
  async run(P) {
    const { L, b } = P;
    const extra = fixture(L);
    for (const width of [1280, 390]) {
      const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: width === 390 ? 844 : 900, extra, wait: 1800 });
      await L.adminTab(p, 'references'); await L.settle(p, 600);
      const open = () => p.evaluate(() => document.querySelectorAll('.ai-workspace details').forEach(d => { d.open = true; }));
      await open();
      await P.step(width + ' px: the owner opens Match item names, its fold opened', p, null, { full: true });
      let t = await L.txt(p, '.ai-workspace');
      await P.check(width + ' px: last night\'s failed run is said in kitchen words', async () => /Last night's numbers did not come in/.test(t));
      await P.check(width + ' px: "1 name to check" with the days in words, and Cream "Not matched yet"', async () => /1 name to check\. \d{1,2} [A-Z][a-z]{2} \d{4}/.test(t) && /Not matched yet\s*Cream/.test(t));
      await P.check(width + ' px: no technical word (reference, recorded, revision, analysis, summary, queue, source)', async () => !TECH.test(t));
      await p.locator('[data-ai="review-reference"]').first().click(); await L.settle(p, 400); await open();
      await P.step(width + ' px: the owner taps Cream to match it', p, null, { full: true });
      t = await L.txt(p, '.ai-workspace');
      await P.check(width + ' px: the form says "Check the match" and "The name as the team writes it"', async () => /Check the match/.test(t) && /The name as the team writes it/.test(t));
      await P.check(width + ' px: no technical word on the form', async () => !TECH.test(t));
      await p.click('[data-ai="cancel"]'); await L.settle(p, 300);
      await p.click('[data-ai="page"][data-value="reference-records"]'); await L.settle(p, 500);
      await P.step(width + ' px: the owner opens Saved matches', p, null, { full: true });
      t = await L.txt(p, '.ai-workspace');
      await P.check(width + ' px: "1 saved match", "Change match" and "Earlier versions"', async () => /1 saved match\./.test(t) && /Change match/.test(t) && /Earlier versions/.test(t));
      await P.check(width + ' px: no technical word on Saved matches', async () => !TECH.test(t));
      await P.check(width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
