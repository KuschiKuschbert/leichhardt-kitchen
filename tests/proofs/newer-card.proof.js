// Proof (14 Dec 2026, docs/recipe-newer-card-options/brief.md): the head chef no longer taps on every card the owner
// changed after him. cd tests && npm run prove -- newer-card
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
  title: 'The newer recipe card shows by itself',
  asked: 'The head chef no longer taps Go back to the book file\'s copy on each card the owner changed after him. He chooses only where the owner\'s change never had his version in it.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/r/burger', { who: 'ann', extra: extra(L), dataJs: lists, wait: 1600 });
    await L.waitFor(p, () => !!(window.LK_RX && window.LK_RX.change('aioli') && window.LK_RX.change('burger')), null, 8000).catch(() => {});
    await L.settle(p, 400);
    await P.step('Ann opens the Chicken Burger card: the owner\'s newer card shows, with no tap', p, () => top(p));
    await P.check('The burger card shows the owner\'s newer card, not Ann\'s older version', () => p.evaluate(y => window.LK_APP.byId('burger').yield === y, file('burger').yield));
    await P.check('The aioli still shows Ann\'s own card until she chooses', () => p.evaluate(() => window.LK_APP.byId('aioli').yield === '[Mine]'));

    await P.step('The chef panel: one quiet row, only while a card waits', p, async () => {
      await p.evaluate(() => { location.hash = '#/chef'; });
      await L.waitFor(p, () => !!document.querySelector('.c-newer'), null, 6000).catch(() => {});
      await p.evaluate(() => { const r = document.querySelector('.c-newer'); if (r) r.scrollIntoView({ block: 'center' }); });
    });
    await P.check('Today at a glance names the one waiting card, and Choose opens it', () => p.evaluate(() => { const r = document.querySelector('.c-newer'); const a = r && r.querySelector('a'); return !!r && /A newer card is waiting: Garlic Aioli/.test(r.textContent) && !!a && a.getAttribute('href') === '#/manage/r/aioli' && !a.classList.contains('dark'); }));

    await P.step('Ann taps Choose: what the newer card changes, and her two choices', p, async () => {
      await p.click('.c-newer a');
      await L.waitFor(p, () => !!document.querySelector('.mg-newer'), null, 8000).catch(() => {});
      await p.evaluate(() => { const r = document.querySelector('.mg-newer'); if (r) r.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
    });
    await P.check('The card says the owner updated it on 13 Dec, after her version 2, and lists the changed lines', () => p.evaluate(() => { const t = (document.querySelector('.mg-newer') || {}).textContent || ''; return /13 Dec/.test(t) && /after your version 2/.test(t) && /Takes out Lemon juice/.test(t) && !/js\/data|fold/i.test(t); }));
    await P.check('Show the newer card and Keep mine are both on the card', () => p.evaluate(() => !!document.querySelector('.mg-newer [data-mg="off"]') && !!document.querySelector('.mg-newer [data-mg="keep-mine"]')));

    await P.step('Ann taps Keep mine: her card is kept, by name', p, async () => {
      await p.click('[data-mg="keep-mine"]');
      await L.waitFor(p, () => { const t = document.querySelector('.mg-toasts .p-toast'); return !!t && /Kept your card/.test(t.textContent); }, null, 8000).catch(() => {});
    });
    await P.check('The slip says Kept your card: Garlic Aioli. Version 3., and nothing waits any more', () => p.evaluate(() => { const t = document.querySelector('.mg-toasts .p-toast'); return !!t && /Kept your card: Garlic Aioli\. Version 3\./.test(t.textContent) && window.LK_RX.waitingIds().length === 0; }));

    await P.step('The burger in Recipes and drawings: Newer card showing, and her version is kept', p, async () => {
      await L.settle(p, 4300);   // the Kept your card slip goes after 4 s
      await p.evaluate(() => { location.hash = '#/manage/r/burger'; });
      await L.waitFor(p, () => !!document.querySelector('.mg-newer'), null, 8000).catch(() => {});
      await top(p);
    });
    await P.check('The burger\'s form starts from the newer card and says Newer card showing. Your version 3 is kept.', () => p.evaluate(() => /Newer card showing\. Your version 3 is kept\./.test((document.querySelector('.mg-state') || {}).textContent || '') && !!document.querySelector('[data-mg="mine-use"]')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
