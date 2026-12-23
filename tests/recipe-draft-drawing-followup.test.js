const L = require('./lib');
const { startDraft } = require('./recipe-draft-version-fixture.cjs');
const { R, ok } = L.results();

async function drawingAfterRecipeSave(b, changed) {
  const d = await startDraft(b, 'recipe');
  let release;
  const held = new Promise(resolve => { release = resolve; });
  try {
    await d.p.route('**/js/smart.js*', async route => { await held; await route.continue(); });
    await d.p.click(d.select('save'));
    await d.waitVersion(2);
    await L.waitFor(d.p, () => /Saved/.test(document.querySelector('.mg-bar .mg-state')?.textContent || ''));
    await L.chapter(d.p, 'card');
    await d.p.fill('#mg-yield', '7 kg');
    if (changed) await d.saveBySam({ v: 3, reload: false });
    else await d.leave();
    release();
    await d.waitVersion(changed ? 4 : 3);
    await L.settle(d.p, 350);
    if (changed) await d.leave();
    const kept = await d.storedDraft();
    ok(kept?.v === (changed ? 2 : 3) && kept.e.d.yield === '7 kg', changed
      ? 'a drawing made after Sam saves cannot move Ann’s kept recipe to Sam’s version'
      : 'Ann’s automatic drawing and later edit are kept together when she leaves');
    await d.p.reload();
    await d.resume();
    await d.save();
    if (changed) {
      const saved = await d.record();
      ok(/Changed on another device/.test(await d.conflictText()) && saved.r.name === 'Sam’s Test Rice' && saved.r.yield === '5 kg', 'the automatic drawing keeps Sam’s recipe and Save still asks before replacing it');
    } else {
      const saved = await d.record();
      ok(!await d.conflictText() && saved.r.yield === '7 kg' && !!saved.r.art, 'Ann’s later edit saves without asking and keeps the automatic drawing');
    }
  } finally { release(); await d.p.context().close(); }
}

async function reopenBetweenDrawings(b) {
  const d = await startDraft(b, 'recipe', false, 390, 'main');
  try {
    await d.p.evaluate(() => {
      // Hold each drawing just before its real save so the editor can be reopened between the two answers.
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
    await L.waitFor(d.p, () => !!window.testDrawingSaves.plate);
    await L.chapter(d.p, 'card');
    await d.p.fill('#mg-yield', '7 kg');
    await d.leave();
    await d.open();
    await d.p.locator(d.select('kept-use')).waitFor();
    await d.p.evaluate(() => window.testDrawingSaves.plate());
    await d.waitVersion(3);
    await L.waitFor(d.p, () => !!window.testDrawingSaves.side);
    await d.leave();
    await d.p.evaluate(() => window.testDrawingSaves.side());
    await d.waitVersion(4);
    await L.settle(d.p, 350);
    const kept = await d.storedDraft();
    ok(kept?.v === 2 && kept.e.d.yield === '7 kg', 'a kept draft cannot skip the plate update and follow the side view alone');
    await d.resume();
    await d.save();
    const saved = await d.record();
    ok(/Changed on another device/.test(await d.conflictText()) && !!saved.r.art && !!saved.r.side && saved.r.yield === '5 kg', 'the plate and side view stay saved while Ann is asked about her kept edit');
  } finally { await d.p.context().close(); }
}

(async () => {
  const b = await L.start();
  try {
    await drawingAfterRecipeSave(b, true);
    await drawingAfterRecipeSave(b, false);
    await reopenBetweenDrawings(b);
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(R.join('\n')); console.error(e); process.exitCode = 1; });
