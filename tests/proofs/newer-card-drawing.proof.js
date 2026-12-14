// Proof (15 Dec 2026, docs/recipe-fold.md): a recipe card with a drawing made in the book, changed by the owner after
// the head chef, waits for his choice and says the newer card has not got his drawing. cd tests && npm run prove -- newer-card-drawing
const fsKey = (L, p) => ['kitchens', L.PIN].concat(p).join('/');
const P0 = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
global.window = global.window || {}; require('../../js/data.js');
const D = global.window.LK_DATA;
const file = id => JSON.parse(JSON.stringify(D.recipes.find(r => r.id === id)));
const AT = Date.UTC(2026, 11, 12, 22);   // 08:00 on 13 Dec, Queensland
const burgerOld = Object.assign(file('burger'), { yield: '[Older copy]' }); burgerOld.ingredients.pop();
const aioliMine = Object.assign(file('aioli'), { yield: '[Mine]' }); aioliMine.ingredients.push({ q: '1 tsp', name: 'Lemon juice', none: true });
const doc = (r, v, upd) => ({ r, v, upd, by: 'ann', src: 'book', base: 'abcd1234', removed: false, off: false });
const extra = L => ({
  [fsKey(L, ['config', 'main'])]: { people: [P0('sam', 'Sam', 'sous'), P0('ann', 'Ann', 'head'), P0('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true },
  [fsKey(L, ['book', 'index'])]: { r: { burger: 3, aioli: 2 } },
  [fsKey(L, ['recipes', 'burger'])]: doc(burgerOld, 3, 5),
  [fsKey(L, ['recipes', 'aioli'])]: doc(aioliMine, 2, 7)
});
// what the nightly fold writes into js/data.js: the burger taken (the file held his copy), the aioli waiting
const lists = t => t.replace('\n  menuOrder: [', '\n  bookCards: {\n    taken: { burger: [3, 5, ' + AT + '] },\n    waiting: { aioli: [2, 7, ' + AT + '] }\n  },\n  menuOrder: [');
const top = p => p.evaluate(() => window.scrollTo(0, 0));

module.exports = {
  title: 'A card with a book drawing waits for the head chef',
  asked: 'Put the 7 drawing cards on the waiting list.',
  async run(P) {
    const { L, b } = P;
    const ex = extra(L);
    // the aioli as the head chef saved it, with a drawing made in the book; the nightly fold put it on the waiting list
    ex[fsKey(L, ['recipes', 'aioli'])] = doc(Object.assign(JSON.parse(JSON.stringify(aioliMine)), { art: '@d-aioli' }), 2, 7);
    const p = await L.open(b, '#/chef', { who: 'ann', extra: ex, dataJs: lists, wait: 1600 });
    await L.waitFor(p, () => !!(window.LK_RX && window.LK_RX.change('aioli')), null, 8000).catch(() => {});
    await P.step('Ann opens the chef panel: the drawing card waits for her', p, async () => {
      await L.waitFor(p, () => !!document.querySelector('.c-newer'), null, 6000).catch(() => {});
      await p.evaluate(() => { const r = document.querySelector('.c-newer'); if (r) r.scrollIntoView({ block: 'center' }); });
    });
    await P.check('Today at a glance names the waiting card', () => p.evaluate(() => { const r = document.querySelector('.c-newer'); return !!r && /A newer card is waiting: Garlic Aioli/.test(r.textContent); }));
    await P.step('Ann taps Choose: the note says the newer card has not got her drawing', p, async () => {
      await p.click('.c-newer a');
      await L.waitFor(p, () => !!document.querySelector('.mg-newer'), null, 8000).catch(() => {});
      await p.evaluate(() => { const r = document.querySelector('.mg-newer'); if (r) r.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
    });
    await P.check('The note says her version has a drawing made in the book, and the newer card shows the card\'s own drawing until it is drawn again', () => p.evaluate(() => { const t = (document.querySelector('.mg-newer-drawn') || {}).textContent || ''; return /drawing made in the book/.test(t) && /until it is drawn again/.test(t); }));
    await P.check('Show the newer card and Keep mine are both on the card', () => p.evaluate(() => !!document.querySelector('.mg-newer [data-mg="off"]') && !!document.querySelector('.mg-newer [data-mg="keep-mine"]')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
