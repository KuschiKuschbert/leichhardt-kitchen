// Drawings the book draws by itself must not move a link or a label the head chef would not expect:
// a plate the recipe already links stays linked, a side view is not drawn from a plate that was refused, and a Pass label
// follows a rename typed while the drawing was still on its way.
const L = require('./lib');
const { startDraft } = require('./recipe-draft-version-fixture.cjs');
const { R, ok } = L.results();

const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const chef = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const config = { people: [chef('ann', 'Ann', 'head'), chef('sam', 'Sam', 'sous')], headId: 'ann', sousIds: ['sam', 'ann'] };
const RID = 'zz-test-rump', PLATE = RID + '-plate';
const recipe = { id: RID, no: '902', kind: 'main', forLine: 'Plate', name: 'Test Rump', ingredients: [{ q: '250 g', name: 'Rump steak', none: true }, { q: '150 g', name: 'Mash', none: true }] };
const rec = (r, v) => ({ r, v, by: 'ann', upd: L.NOW - 60000, src: 'new', base: '', removed: false });
const plate = removed => ({ rid: RID, slot: 'plate', name: 'Test Rump, plate', surf: { fam: 'plate', size: 30 }, els: [], defs: '{}', v: 1, by: 'ann', upd: L.NOW - 60000, removed });

/* The book's automatic drawing on a phone that holds the recipe without a link. known: the phone has read the drawing
   already in the book. linked: another device linked it since this phone read the recipe. */
async function drawn(b, { known, linked, removed, lost, side }) {
  const extra = { [key('config', 'main')]: config, [key('recipes', RID)]: rec(recipe, 1), [key('drawings', PLATE)]: plate(!!removed),
    [key('book', 'index')]: { r: { [RID]: 1 }, d: known ? { [PLATE]: 1 } : {} } };
  // a side view already in the book, which this phone has read
  if (side) {
    extra[key('recipes', RID)] = rec({ ...recipe, side: '@' + RID + '-side' }, 1);
    extra[key('drawings', RID + '-side')] = { ...plate(false), slot: 'side', name: 'Test Rump, side view', layout: { auto: true, style: 'side', seed: 0 } };
    extra[key('book', 'index')].d[RID + '-side'] = 1;
  }
  const p = await L.open(b, '#/manage/draw/new/wings/plate', { who: 'ann', extra, wait: 1200 });
  try {
    await L.waitFor(p, ([id, d, known, side]) => !!(window.LK_SMART && window.LK_SMART.autoDraw && window.LK_RX.change(id) && (!known || window.LK_RX.artVersions()[d]) && (!side || window.LK_RX.artVersions()[id + '-side'])), [RID, PLATE, known, !!side], 20000);
    if (linked) await p.evaluate(([k, v]) => window.__fake.write(k, v), [key('recipes', RID), rec({ ...recipe, art: '@' + PLATE, pins: [{ label: 'Rump steak', x: 40, y: 40, ing: 'Rump steak', tags: [] }] }, 2)]);
    if (lost) await p.evaluate(d => { window.__fake.failReads = new RegExp('drawings/' + d + '$'); }, PLATE);
    const res = await p.evaluate(id => window.LK_SMART.autoDraw(id).then(x => x, () => null), RID);
    await L.settle(p, 300);
    return Object.assign(await p.evaluate(() => window.__fake.dump()), { res });
  } finally { await p.context().close(); }
}

async function renamedWhileDrawing(b) {
  const d = await startDraft(b, 'recipe', false, 390, 'main');
  try {
    await d.p.evaluate(() => {
      // Hold each drawing just before its real save, so the recipe's own save has landed and the drawing has not.
      const gates = window.testDrawingSaves = {};
      Object.defineProperty(window, 'LK_DRAW', {
        configurable: true,
        set(module) {
          const persist = module.persist;
          module.persist = drawing => new Promise(resolve => { gates[drawing.slot] = resolve; }).then(() => persist(drawing));
          Object.defineProperty(window, 'LK_DRAW', { value: module, configurable: true, writable: true });
        }
      });
    });
    await d.p.click(d.select('save'));
    await d.waitVersion(2);
    await L.waitFor(d.p, () => !!window.testDrawingSaves.plate, null, 20000);
    await L.openRow(d.p, 0);
    await d.p.fill('[data-f="ing.0.name"]', 'Brown rice');
    await d.leave();
    await d.p.evaluate(() => window.testDrawingSaves.plate());
    await d.waitVersion(3);
    await L.waitFor(d.p, () => !!window.testDrawingSaves.side);
    await d.p.evaluate(() => window.testDrawingSaves.side());
    await d.waitVersion(4);
    await L.settle(d.p, 350);
    const kept = await d.storedDraft();
    const labels = (kept?.e.d.pins || []).map(x => x.label + '/' + x.ing);
    ok(kept?.v === 4 && labels.join() === 'Brown rice/Brown rice', 'renamed, then left before the drawing landed: the kept Pass label has the new name (' + labels + ', version ' + kept?.v + ')');
  } finally { await d.p.context().close(); }
}

(async () => {
  const b = await L.start();
  try {
    // another device linked the plate, and this phone knows the drawing but not the link
    let s = await drawn(b, { known: true, linked: true });
    let r = s[key('recipes', RID)].r;
    ok(r.art === '@' + PLATE && !s[key('drawings', PLATE + '-2')], 'a linked plate stays linked: no second plate takes its place (' + r.art + ')');
    ok((r.pins || []).map(x => x.label).join() === 'Rump steak' && !r.side && !s[key('drawings', RID + '-side')], 'its Pass labels stay, and no side view is drawn from the plate that was refused');
    // the linked plate cannot be read (weak signal): the link stays, and the rest of the drawing run still finishes
    s = await drawn(b, { known: true, linked: true, lost: true });
    r = s[key('recipes', RID)].r;
    ok(!!s.res && s.res.unread.join() === 'Test Rump' && r.art === '@' + PLATE && !s[key('drawings', PLATE + '-2')], 'linked plate not readable: the link stays, and the save can say what was not checked (' + JSON.stringify(s.res && s.res.unread) + ', ' + r.art + ')');
    // the drawing already in the book was taken off: its link is free, so the dish gets a new plate
    s = await drawn(b, { known: true, linked: true, removed: true });
    r = s[key('recipes', RID)].r;
    ok(r.art === '@' + PLATE + '-2' && !!s[key('drawings', PLATE + '-2')] && r.side === '@' + RID + '-side', 'a removed plate is still replaced, with its side view (' + r.art + ', ' + r.side + ')');
    // the plate is already in the book and this phone has not read it: the plate is refused
    s = await drawn(b, { known: false });
    r = s[key('recipes', RID)].r;
    ok(s[key('drawings', PLATE)].v === 1 && !r.art && !r.side && !s[key('drawings', RID + '-side')], 'plate refused: no side view is drawn without it (' + r.side + ')');
    // the same, with a side view already in the book: it is not drawn again from a guessed plate
    s = await drawn(b, { known: false, side: true });
    ok(s[key('drawings', PLATE)].v === 1 && s[key('drawings', RID + '-side')].v === 1, 'plate refused: the side view already in the book is left as it is (version ' + s[key('drawings', RID + '-side')].v + ')');
    await renamedWhileDrawing(b);
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(R.join('\n')); console.error(e); process.exit(1); });
