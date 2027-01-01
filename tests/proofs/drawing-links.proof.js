// Drawings the book draws by itself leave a linked plate, a refused plate and a renamed ingredient alone.
const { startDraft } = require('../recipe-draft-version-fixture.cjs');

module.exports = {
  title: 'Drawings the book draws by itself keep what is already there',
  asked: 'The book never swaps out a plate a recipe already has, never draws a side view after its plate was refused, and a renamed ingredient keeps the right Pass label.',
  async run(P) {
    const { L, b } = P;
    const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
    const chef = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
    const config = { people: [chef('ann', 'Ann', 'head'), chef('sam', 'Sam', 'sous')], headId: 'ann', sousIds: ['sam', 'ann'] };
    const RID = 'zz-test-rump', PLATE = RID + '-plate';
    const recipe = { id: RID, no: '902', kind: 'main', forLine: 'Plate', name: 'Test Rump', ingredients: [{ q: '250 g', name: 'Rump steak', none: true }, { q: '150 g', name: 'Mash', none: true }] };
    const rec = (r, v) => ({ r, v, by: 'ann', upd: L.NOW - 60000, src: 'new', base: '', removed: false });
    const plate = { rid: RID, slot: 'plate', name: 'Test Rump, plate', surf: { fam: 'plate', size: 30 }, els: [], defs: '{}', v: 1, by: 'ann', upd: L.NOW - 60000, removed: false,
      vb: '-110 -110 220 220', k: 1, svgS: '<circle r="90" fill="#eee" stroke="#555"/><rect x="-45" y="-25" width="90" height="50" fill="#8a3b22"/>', svgF: '<circle r="90" fill="#eee" stroke="#555"/><rect x="-45" y="-25" width="90" height="50" fill="#8a3b22"/>' };

    async function draw(known) {
      const extra = { [key('config', 'main')]: config, [key('recipes', RID)]: rec(recipe, 1), [key('drawings', PLATE)]: plate, [key('book', 'index')]: { r: { [RID]: 1 }, d: known ? { [PLATE]: 1 } : {} } };
      const p = await L.open(b, '#/manage/draw/new/wings/plate', { who: 'ann', extra, wait: 1200 });
      await L.waitFor(p, ([id, d, known]) => !!(window.LK_SMART && window.LK_SMART.autoDraw && window.LK_RX.change(id) && (!known || window.LK_RX.artVersions()[d])), [RID, PLATE, known], 20000);
      if (known) await p.evaluate(([k, v]) => window.__fake.write(k, v), [key('recipes', RID), rec({ ...recipe, art: '@' + PLATE, pins: [{ label: 'Rump steak', x: 50, y: 50, ing: 'Rump steak', tags: [] }] }, 2)]);
      await p.evaluate(id => window.LK_SMART.autoDraw(id), RID);
      await L.settle(p, 500);
      return p;
    }
    const dump = p => p.evaluate(() => window.__fake.dump());

    let p = await draw(true);
    await P.step('Another device linked Ann\'s plate. The book then draws by itself on this phone', p, async () => {
      const s = await dump(p), r = s[key('recipes', RID)];
      await p.evaluate(([id, r, idx]) => { window.LK_RX.put(window.LK_PREP.book().pin(), id, r, idx); window.LK_PREP.book().changed(); location.hash = '#/r/' + id; }, [RID, r, s[key('book', 'index')]]);
      await L.settle(p, 1200);
    });
    await P.check('The recipe still links the plate it had', async () => (await dump(p))[key('recipes', RID)].r.art === '@' + PLATE);
    await p.context().close();

    p = await draw(false);
    await P.check('A plate the book refused gets no side view', async () => !(await dump(p))[key('drawings', RID + '-side')]);
    await p.context().close();

    const d = await startDraft(b, 'recipe', false, 390, 'main');
    p = d.p;
    await p.evaluate(() => {
      const gates = window.testDrawingSaves = {};
      Object.defineProperty(window, 'LK_DRAW', { configurable: true, set(module) {
        const persist = module.persist;
        module.persist = drawing => new Promise(resolve => { gates[drawing.slot] = resolve; }).then(() => persist(drawing));
        Object.defineProperty(window, 'LK_DRAW', { value: module, configurable: true, writable: true });
      } });
    });
    await P.step('Ann saves, then renames Rice to Brown rice while the drawing is on its way', p, async () => {
      await p.click(d.select('save'));
      await d.waitVersion(2);
      await L.waitFor(p, () => !!window.testDrawingSaves.plate, null, 20000);
      await L.openRow(p, 0);
      await p.fill('[data-f="ing.0.name"]', 'Brown rice');
    });
    await P.step('Ann leaves, the drawing lands, Ann comes back and keeps the changes', p, async () => {
      await d.leave();
      await p.evaluate(() => window.testDrawingSaves.plate());
      await d.waitVersion(3);
      await L.waitFor(p, () => !!window.testDrawingSaves.side);
      await p.evaluate(() => window.testDrawingSaves.side());
      await d.waitVersion(4);
      await L.settle(p, 350);
      await d.resume();
      await L.chapter(p, 'draw');
      await p.locator('.mg-pins').scrollIntoViewIfNeeded();
    });
    await P.check('The Pass label says Brown rice', () => p.evaluate(() => [...document.querySelectorAll('.mg-pins input, .mg-pins button, .mg-pins li')].map(x => (x.value || '') + ' ' + x.textContent).join(' ').includes('Brown rice')));
    await p.context().close();
  }
};
