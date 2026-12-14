// Proof (14 Dec 2026): Ann saves a recipe on a slow signal and opens the card before the save is answered. Once the
// answer comes, the card shows what she saved. Before, the card kept the older allergens until the next read.
// cd tests && npm run prove -- allergen-late-answer
const ing = (name, x) => Object.assign({ q: '1 kg', name }, x || {});
const RICE = { id: 'zz-rice', no: '901', kind: 'batch', forLine: 'Batch', name: 'Zz Test Rice', yield: '5 kg', ingredients: [ing('Long grain rice'), ing('Water')] };
const P0 = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
function extra(L) {
  const k = p => ['kitchens', L.PIN].concat(p).join('/');
  return {
    [k(['config', 'main'])]: { people: [P0('sam', 'Sam', 'sous'), P0('ann', 'Ann', 'head'), P0('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true },
    [k(['book', 'index'])]: { r: { 'zz-rice': 1 } },
    [k(['recipes', 'zz-rice'])]: { r: RICE, v: 1, upd: L.NOW - 3600000, by: 'ann', src: 'new', base: '', removed: false }
  };
}
const allergens = p => p.evaluate(() => ((document.getElementById('r-allergens') || {}).textContent || '').replace(/\s+/g, ' '));
module.exports = {
  title: 'A saved recipe shows on the card, even when the card was opened before the save was answered',
  asked: 'Fix the flaky allergen test: when the head chef saves and goes to the card before the signal answers, the card shows what was saved.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/recipes', { who: 'ann', extra: extra(L), wait: 1500 });
    await L.waitFor(p, () => !!(window.LK_RX && window.LK_RX.syncedAt() && window.LK_APP && window.LK_APP.byId('zz-rice')), null, 8000);
    await P.step('Ann opens Zz Test Rice: both parts say not checked', p, async () => {
      await p.evaluate(() => { location.hash = '#/r/zz-rice'; });
      await L.waitFor(p, () => !!document.getElementById('r-allergens'), null, 4000);
      await p.evaluate(() => document.getElementById('r-allergens').scrollIntoView({ block: 'center' }));
    });
    await P.step('Ann edits the recipe and taps No allergens on the rice', p, async () => {
      await p.evaluate(() => { location.hash = '#/manage/r/zz-rice'; });
      await L.waitFor(p, () => !!document.getElementById('mg-name'), null, 6000);
      await L.openRow(p, 0);
      await p.click('[data-mg="none"][data-i="0"]'); await L.settle(p, 200);
      await p.evaluate(() => document.querySelector('[data-mg="none"][data-i="0"]').scrollIntoView({ block: 'center' }));
    });
    await P.step('The signal is slow: Ann taps Save and goes straight to the card, before the answer comes', p, async () => {
      await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await p.click('[data-mg="save"]');
      const k = ['kitchens', L.PIN, 'recipes', 'zz-rice'].join('/');
      await L.waitFor(p, k => { const s = window.__fake.dump()[k]; return !!(s && s.v === 2); }, k, 8000);
      await p.evaluate(() => { location.hash = '#/r/zz-rice'; });
      await L.settle(p, 400);
      await p.evaluate(() => document.getElementById('r-allergens').scrollIntoView({ block: 'center' }));
    });
    await P.step('The answer comes: the card shows only the water as not checked', p, async () => {
      await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
      await L.waitFor(p, () => { const x = (document.getElementById('r-allergens') || {}).textContent || ''; return /Water/.test(x) && !/Long grain rice/.test(x); }, null, 4000).catch(() => false);
      await L.settle(p, 300);
      await p.evaluate(() => document.getElementById('r-allergens').scrollIntoView({ block: 'center' }));
    });
    await P.check('The save reached the kitchen as version 2, with No allergens on the rice', () => p.evaluate(k => { const s = window.__fake.dump()[k]; return !!(s && s.v === 2 && s.r.ingredients[0].none === true); }, ['kitchens', L.PIN, 'recipes', 'zz-rice'].join('/')));
    await P.check('The card says only Water is not checked once the answer came', async () => { const t = await allergens(p); return /Allergens not checked yet/.test(t) && /Water/.test(t) && !/Long grain rice/.test(t); });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
