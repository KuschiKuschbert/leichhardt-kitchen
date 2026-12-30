// cd tests && npm run prove -- oysters-kilpatrick
module.exports = {
  title: 'Oysters Kilpatrick on a phone',
  asked: 'Show the oysters, bacon and chives for one dozen and link the 1 L batch of sauce.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/recipes', { who: '', noPin: true, touch: true, wait: 1200 });
    const dish = '#shelves a.dish:not(.faded)[href="#/r/oysters-kilpatrick"]';
    const batch = '.ing a.ilink[href$="/smoked-kilpatrick-sauce"]';
    const lines = () => L.txt(p, '#r-ing + .ing');
    async function ingredients(link, name) {
      if (!await p.$(link)) return;
      await p.tap(link);
      await L.waitFor(p, name => document.querySelector('.card-head')?.textContent.includes(name), name);
      await p.tap('[data-act="jump"][data-val="r-ing"]');
      await L.settle(p, 650);
    }
    await P.step('Search Recipes for Kilpatrick', p, async () => {
      await p.fill('#find', 'Kilpatrick');
      await p.press('#find', 'Enter');
      await L.settle(p, 350);
    });
    P.ok(await p.$(dish) && await p.$('#shelves a.dish:not(.faded)[href="#/r/smoked-kilpatrick-sauce"]'), 'Search finds both the dish and the sauce');
    await P.step('Open Oysters Kilpatrick and tap Ingredients', p, () => ingredients(dish, 'Oysters Kilpatrick'));
    await P.check('One dozen uses 12 oysters, 100 g raw bacon and 3 g fresh chives', async () =>
      /1 dozen/.test(await L.txt(p, '.card-head .yield')) && /12 eaOysters.*100 gSmoked streaky baconraw weight.*3 gFresh chives/.test(await lines()));
    await P.check('The plate takes 60 ml of sauce, 5 ml per oyster', async () =>
      /60 mlSmoked Kilpatrick Sauce.*5 ml per oyster/.test(await lines()) && !!(await p.$(batch)));
    await P.step('Tap the sauce line and read the batch ingredients', p, () => ingredients(batch, '1 L finished'));
    await P.check('The linked card makes 1 L, including 420 ml Worcestershire sauce and 140 g butter', async () =>
      /1 L finished/.test(await L.txt(p, '.card-head .yield')) && /420 mlWorcestershire sauce.*140 gUnsalted butter/.test(await lines()));
    await P.check('The method finishes the sauce off the heat and measures the final litre', async () =>
      /760 ml.*off the heat.*lemon juice.*cold butter.*bring it to 1 L/.test(await L.txt(p, '.steps')));
    await p.context().close();
  }
};
