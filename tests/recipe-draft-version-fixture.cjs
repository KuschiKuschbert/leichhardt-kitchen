const L = require('./lib');
const capturedLegacy = require('./legacy-recipe-draft-fixture.json');

const recipeId = 'zz-kitchen-draft-rice';
const drawingId = recipeId + '-plate';
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const recipe = { id: recipeId, no: '901', kind: 'batch', forLine: 'Batch', name: 'Test Rice', yield: '5 kg', ingredients: [{ q: '1 kg', name: 'Rice', none: true }] };
const baseRecipe = { r: recipe, v: 1, by: 'ann', upd: L.NOW - 60000, src: 'new', base: '', removed: false };
const baseDrawing = { rid: recipeId, slot: 'plate', name: 'Test Rice, plate', surf: { fam: 'none' }, els: [], defs: '{}', v: 1, by: 'ann', upd: L.NOW - 60000, removed: false };
const chef = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const config = { people: [chef('ann', 'Ann', 'head'), chef('sam', 'Sam', 'sous')], headId: 'ann', sousIds: ['sam', 'ann'] };

async function startDraft(b, type, fresh = false, width = 390, kind = 'batch', fakeSDK, fields) {
  const drawing = type === 'drawing';
  const extra = { [key('config', 'main')]: config, [key('book', 'index')]: { r: {}, d: {} } };
  const index = extra[key('book', 'index')];
  if (!fresh || drawing) { extra[key('recipes', recipeId)] = { ...baseRecipe, r: { ...recipe, kind, ...fields } }; index.r[recipeId] = 1; }
  if (!fresh && drawing) { extra[key('drawings', drawingId)] = baseDrawing; index.d[drawingId] = 1; }
  const hash = '#/manage/' + (drawing ? 'draw/' + (fresh ? 'new/' + recipeId + '/plate' : drawingId) : (fresh ? 'new/' : 'r/') + recipeId);
  const draftKey = drawing ? 'lk.dw.draft.' + (fresh ? 'new-' : '') + drawingId : 'lk.mg.draft.' + (fresh ? 'new-' : '') + recipeId;
  const recordKey = drawing ? key('drawings', drawingId) : key('recipes', recipeId);
  const p = await L.open(b, '#/manage', { who: 'ann', extra, width, fakeSDK });
  const select = a => '[data-' + (drawing ? 'dw' : 'mg') + '="' + a + '"]';
  const go = x => p.evaluate(h => { location.hash = h; }, x);
  const open = async () => { await go(hash); await p.locator(drawing ? '.dw-svg' : '.mg-ed').waitFor(); };
  const record = () => p.evaluate(k => window.__fake.dump()[k] || null, recordKey);
  const waitVersion = v => L.waitFor(p, ([k, n]) => window.__fake.dump()[k]?.v >= n, [recordKey, v], 10000);
  const storedDraft = () => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), draftKey);
  const conflictText = async () => (await p.locator('.warn').filter({ has: p.locator(select('mine')) }).allTextContents())[0] || '';
  await open();
  if (drawing) {
    await L.dwAdd(p); await p.fill('#dw-q', 'rump'); await p.click('.dw-tile[data-v="rump"]');
  } else {
    await L.chapter(p, 'card'); await p.fill('#mg-name', 'Ann’s Test Rice');
  }
  const leave = async () => {
    await go('#/manage'); await L.waitFor(p, k => location.hash === '#/manage' && !document.querySelector('.mg-ed, .dw-svg') && !!localStorage.getItem(k), draftKey);
  };
  const removeVersion = async (editRecipe) => {
    const draft = await storedDraft();
    delete draft.v;
    if (drawing) delete draft.id;
    // Old recipe drafts could hold the displayed version after opening on a newer save.
    else if (!fresh) draft.e.meta.v = 2;
    if (editRecipe) editRecipe(draft.e.d);
    await p.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [draftKey, draft]);
  };
  const saveBySam = async ({ same = false, v = fresh ? 1 : 2, reload = true, editRecipe, upd = baseRecipe.upd } = {}) => {
    const kept = await storedDraft();
    const newer = drawing ? { ...baseDrawing, v, upd, by: 'sam', els: same ? kept.els : [], surf: same ? kept.surf : { fam: 'none' }, name: same ? kept.name : 'Sam’s Test Rice, plate' }
      : { ...baseRecipe, v, upd, by: 'sam', r: same ? kept.e.d : { ...recipe, name: 'Sam’s Test Rice' } };
    if (editRecipe) editRecipe(newer.r);
    await p.evaluate(({ recordKey, newer, idxKey, id, col, reload }) => {
      const f = window.__fake, idx = f.dump()[idxKey];
      f.write(recordKey, newer);
      f.write(idxKey, { ...idx, [col]: { ...idx[col], [id]: newer.v } });
      // Ann returns after the recipe index's refresh interval, with her draft still on the phone.
      if (reload) localStorage.removeItem('lk.rx');
    }, { recordKey, newer, idxKey: key('book', 'index'), id: drawing ? drawingId : recipeId, col: drawing ? 'd' : 'r', reload });
    if (reload) {
      await p.reload();
      await L.waitFor(p, ({ id, col, v }) => col === 'd' ? (window.LK_RX?.artVersions()[id] === v) : (window.LK_RX?.change(id)?.v === v), { id: drawing ? drawingId : recipeId, col: drawing ? 'd' : 'r', v });
    }
  };
  const resume = async () => { await open(); await p.click(select('kept-use')); };
  const save = async (button = 'save') => { await p.click(select(button)); await L.settle(p, 350); };
  const hasAnnChanges = async () => drawing ? !!(await p.$('.dw-el[data-i="0"]')) : (await p.locator('#mg-name').inputValue()) === 'Ann’s Test Rice';
  return { p, open, leave, storedDraft, removeVersion, saveBySam, record, waitVersion, select, conflictText, resume, save, hasAnnChanges };
}

// A legacy name-only draft and a later save with the same name. Only the ingredient check flags can differ.
async function legacyIngredientDraft(b, keptNone, savedNone) {
  const d = await startDraft(b, 'recipe');
  function setNone(r, none) {
    if (none === undefined) delete r.ingredients[0].none;
    else r.ingredients[0].none = none;
  }
  await d.leave();
  await d.removeVersion(r => setNone(r, keptNone));
  await d.saveBySam({ same: true, editRecipe: r => setNone(r, savedNone) });
  return d;
}

// The draft string came from the earlier book's editor in the stand-in kitchen.
async function openCapturedRecipeDraft(b, reorderIngredients = false, draft = capturedLegacy.draft) {
  const record = structuredClone(capturedLegacy.record), id = record.r.id;
  if (reorderIngredients) record.r.ingredients.reverse();
  const draftKey = 'lk.mg.draft.' + id, recordKey = key('recipes', id), indexKey = key('book', 'index');
  const index = { r: { [id]: record.v } };
  const extra = { [key('config', 'main')]: config, [recordKey]: record, [indexKey]: index };
  const p = await L.open(b, '#/manage', { who: 'ann', extra });
  await p.evaluate(({ id, draftKey, draft, record, index }) => {
    localStorage.setItem(draftKey, draft);
    window.LK_RX.put(window.LK_PREP.book().pin(), id, record, index);
    window.LK_PREP.book().changed();
    location.hash = '#/manage/r/' + id;
  }, { id, draftKey, draft, record, index });
  await p.locator('.mg-ed').waitFor();
  return {
    p,
    record: () => p.evaluate(k => window.__fake.dump()[k], recordKey),
    storedDraft: () => p.evaluate(k => localStorage.getItem(k), draftKey)
  };
}

async function ordinaryLinkRedraw(b, remove) {
  const linkedId = 'zz-kitchen-draft-checked', linkedName = 'Checked test component';
  const ingredient = { name: 'Rice', q: '1 kg', ...(remove ? { link: linkedId } : { tags: ['Gluten'] }) };
  const pin = { label: 'Rice', ing: 'Rice', x: 45, y: 45, ...(remove ? { link: linkedId } : { tags: ['Gluten'] }) };
  const d = await startDraft(b, 'recipe', false, 390, 'main', undefined, { art: '@' + drawingId, ingredients: [ingredient], pins: [pin] });
  let release;
  const slowDrawing = new Promise(resolve => { release = resolve; });
  try {
    await d.p.route('**/js/smart.js*', async route => { await slowDrawing; await route.continue(); });
    await d.p.evaluate(({ pin, recipeId, drawingId, linkedId, linkedName, at }) => {
      const book = window.LK_PREP.book(), f = window.__fake, root = 'kitchens/' + pin + '/';
      const linked = { r: { id: linkedId, name: linkedName, kind: 'component', no: '908', ingredients: [{ name: 'Rice', q: '1 kg', none: true }] }, by: 'sam', v: 1, upd: at, src: 'new', removed: false };
      const drawing = { rid: recipeId, slot: 'plate', name: 'Test auto plate', v: 1, by: 'sam', upd: at,
        surf: { fam: 'plate', shape: 'round', size: 30, rim: 'wide', finish: 'gloss', col: 'white' },
        els: [{ t: 'item', a: 'rump@1', x: 1, y: 1, s: 1, r: 0, ing: 'Rice' }], defs: '{}',
        vb: '-110 -110 220 220', k: 1, svgS: '', svgF: '<circle cx="0" cy="0" r="20"/>', removed: false,
        layout: { auto: true, lv: 2, seed: 11 } };
      const idx = f.dump()[root + 'book/index'];
      idx.r[linkedId] = 1;
      idx.d[drawingId] = 1;
      f.write(root + 'recipes/' + linkedId, linked);
      f.write(root + 'drawings/' + drawingId, drawing);
      f.write(root + 'book/index', idx);
      window.LK_RX.put(book.pin(), linkedId, linked, idx);
      window.LK_RX.putArt(book.pin(), drawingId, drawing);
      book.changed();
    }, { pin: L.PIN, recipeId, drawingId, linkedId, linkedName, at: L.NOW });
    await d.p.fill('#mg-name', 'Test rice platter');
    await L.openRow(d.p, 0);
    const input = d.p.locator('#mg-link-0');
    await input.fill(remove ? '' : linkedName);
    await input.press('Tab');
    if (remove) await L.choose(d.p, '[data-mg="tag"][data-i="0"][data-v="Gluten"]');
    await d.save();
    await d.waitVersion(2);
    const saved = await d.record();
    if (saved.r.ingredients[0].link !== (remove ? undefined : linkedId) || !saved.r.ingredients[0].tags?.includes('Gluten')) {
      throw new Error('The ordinary Save fixture did not store the intended link and Gluten');
    }
    await d.p.evaluate(id => { location.hash = '#/r/' + id; }, recipeId);
    const first = await describeLinkCard(d.p);
    release();
    await L.waitFor(d.p, k => window.__fake.dump()[k]?.v === 2, key('drawings', drawingId), 15000);
    await L.waitFor(d.p, ([drawingId, recipeId]) => window.LK_RX?.artVersions()[drawingId] === 2 && window.LK_RX?.change(recipeId)?.v >= 3, [drawingId, recipeId], 10000);
    const redraw = await describeLinkCard(d.p);
    return { first, redraw };
  } finally { release(); await d.p.context().close(); }
}

async function describeLinkCard(p) {
  const pin = p.locator('#r-plate .pin').first();
  await pin.waitFor();
  const recipe = await L.txt(p, '#r-allergens');
  if (await p.locator('.lens-fold').getAttribute('open') === null) await p.locator('.lens-fold summary').press('Enter');
  const chip = '.lens-fold [data-val="Gluten"]';
  if (await p.locator(chip).getAttribute('aria-pressed') !== 'true') await L.choose(p, chip);
  await L.waitFor(p, () => document.querySelector('.lens-fold [aria-pressed="true"]')?.dataset.val === 'Gluten');
  const lens = await pin.innerText();
  const link = await pin.getAttribute('href');
  if (link) {
    const target = link.split('/').at(-1);
    const name = await p.evaluate(id => window.LK_APP.byId(id)?.name, target);
    await pin.click();
    await L.waitFor(p, expected => document.querySelector('#rtitle')?.textContent === expected, name);
    const label = await L.txt(p, '#r-allergens');
    await p.evaluate(id => { location.hash = '#/r/' + id; }, recipeId);
    await p.locator('#r-plate .pin').first().waitFor();
    return { label, recipe, lens, link };
  }
  if (await pin.getAttribute('aria-pressed') !== 'true') await pin.click();
  const label = await L.txt(p, '.cols > .col:first-child .box.outline');
  return { label, recipe, lens, link };
}

module.exports = { startDraft, legacyIngredientDraft, openCapturedRecipeDraft, ordinaryLinkRedraw };
