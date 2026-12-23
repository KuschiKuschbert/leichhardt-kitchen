const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const L = require('./lib');
const { startDraft } = require('./recipe-draft-version-fixture.cjs');
const { R, ok } = L.results();

const id = 'zz-kitchen-draft-rice', plateId = id + '-plate';
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const sdk = fs.readFileSync(path.join(__dirname, 'fake/firebase-firestore.js'), 'utf8');
const finish = 'function finishOps(ops) {';
if (!sdk.includes(finish)) throw new Error('The stand-in write path changed');
// Check each recipe and drawing version against the copy saved before the batch.
const strict = { 'firebase-firestore.js': sdk.replace(finish, finish + `
  const stale = ops.some(({ ref, data }) => {
    const p = ref.path;
    return p.length === 4 && p[0] === 'kitchens' && ['recipes', 'drawings'].includes(p[2])
      && data?.v !== ((store[key(p)] || {}).v || 0) + 1;
  });
  if (stale) return Promise.reject({ code: 'permission-denied' });
`) };
const start = (b, type, fresh = false, kind = 'batch', fields) => startDraft(b, type, fresh, 390, kind, strict, fields);
const clock = L.NOW + 5 * 60000;
const plate = { rid: id, slot: 'plate', name: 'Sam’s hand drawing', surf: { fam: 'none' }, els: [{ t: 'item', a: 'rump@1', x: 40, y: 40, s: 1, r: 0, fixed: true }], defs: '{}', vb: '0 0 100 100', k: 1, svgS: '', svgF: '', v: 1, by: 'sam', upd: clock, removed: false };

async function setRecord(p, col, doc, data) {
  await p.evaluate(({ recordKey, idxKey, col, doc, data }) => {
    const f = window.__fake, idx = f.dump()[idxKey], slot = col === 'recipes' ? 'r' : 'd';
    f.write(recordKey, data);
    f.write(idxKey, { ...idx, [slot]: { ...idx[slot], [doc]: data.v } });
  }, { recordKey: key(col, doc), idxKey: key('book', 'index'), col, doc, data });
}

async function newerPlate(d, pins) {
  const initial = await d.record();
  await setRecord(d.p, 'drawings', plateId, plate);
  await setRecord(d.p, 'recipes', id, { ...initial, r: { ...initial.r, art: '@' + plateId, pins }, by: 'sam', v: initial.v + 1, upd: clock });
}

async function plateLabelDetail(d) {
  await d.p.evaluate(i => { location.hash = '#/r/' + i; }, id);
  await d.p.click('#r-plate [data-k="pick:0"]');
  return await L.txt(d.p, '.cols > .col:first-child .box.outline') || '';
}

async function manualPlate(b, action) {
  const d = await start(b, 'recipe', false, 'main');
  try {
    const initial = await d.record(), plateKey = key('drawings', plateId);
    await setRecord(d.p, 'drawings', plateId, plate);
    await setRecord(d.p, 'recipes', id, { ...initial, r: { ...initial.r, art: '@' + plateId }, by: 'sam', v: 2, upd: clock });
    await d.save();
    if (action === 'theirs') {
      await d.save('theirs'); await d.save('theirs');
      await L.chapter(d.p, 'card'); await d.p.fill('#mg-yield', '9 kg');
      await d.save();
    } else await d.save('mine');
    await d.waitVersion(3);
    await L.settle(d.p, 1200);
    const stored = await d.p.evaluate(k => window.__fake.dump()[k], plateKey);
    ok(JSON.stringify(stored) === JSON.stringify(plate), action + ': Sam’s hand drawing stays saved');
    const recipe = await d.record(), toast = await L.txt(d.p, '.mg-toasts');
    ok(recipe.v >= 3 && recipe.r.art === '@' + plateId, action + ': the recipe retains the hand drawing’s link');
    ok(!/Drawn:\s*plate/i.test(toast || ''), action + ': the automatic drawing does not announce a plate');
  } finally { await d.p.context().close(); }
}

async function keepDrawingLinks(b) {
  const d = await start(b, 'recipe', false, 'main');
  const art = '@' + plateId, side = '@' + id + '-side', diagram = '@' + id + '-build';
  const part = '<circle cx="42" cy="43" r="8" fill="#aabbcc"/>';
  const pins = [{ label: 'Sam’s rice', x: 40, y: 40, tags: [], own: true }];
  try {
    const initial = await d.record();
    await d.p.fill('#mg-name', initial.r.name);
    await d.p.fill('#mg-yield', '9 kg');
    await setRecord(d.p, 'drawings', art.slice(1), { ...plate, svgF: part });
    await setRecord(d.p, 'drawings', side.slice(1), { ...plate, slot: 'side', svgF: part });
    await setRecord(d.p, 'drawings', diagram.slice(1), { ...plate, slot: 'build', svgF: part });
    await setRecord(d.p, 'recipes', id, { ...initial, r: { ...initial.r, art, side, diagram, pins }, by: 'sam', v: 2, upd: clock });
    await d.save();
    await d.save('mine');
    await d.waitVersion(3);
    const saved = (await d.record()).r;
    ok(saved.art === art && saved.yield === '9 kg' && JSON.stringify(saved.pins) === JSON.stringify(pins), 'Save mine keeps Sam’s plate and its labels with Ann’s yield');
    ok(saved.side === side && saved.diagram === diagram, 'Save mine keeps Sam’s side view and build drawing');
    ok(await d.p.isDisabled(d.select('save')), 'the confirmed save leaves nothing left to save');
    await L.chapter(d.p, 'card');
    await d.p.fill('#mg-yield', '10 kg');
    await d.save();
    const next = (await d.record()).r;
    ok(next.yield === '10 kg' && next.art === art && next.side === side && next.diagram === diagram && JSON.stringify(next.pins) === JSON.stringify(pins), 'the next ordinary Save keeps all carried drawings and labels');
    await d.p.evaluate(i => { localStorage.removeItem('lk.rx'); location.hash = '#/r/' + i; }, id);
    await d.p.reload();
    await L.waitFor(d.p, () => /10 kg/.test(document.querySelector('main')?.textContent || ''), null, 8000);
    const plateOnCard = await L.waitFor(d.p, () => !!document.querySelector('#r-plate circle[cx="42"][cy="43"]'), null, 4000).catch(() => false);
    ok(plateOnCard, 'the recipe card shows Sam’s hand drawing and Ann’s yield');
  } finally { await d.p.context().close(); }
}

async function keepDrawingRemoval(b) {
  const d = await start(b, 'recipe', false, 'main', { art: 'burger' });
  try {
    const initial = await d.record();
    await d.p.fill('#mg-name', initial.r.name);
    await L.chapter(d.p, 'draw');
    await L.pick(d.p, '#mg-art', '');
    await setRecord(d.p, 'drawings', plateId, plate);
    await setRecord(d.p, 'recipes', id, { ...initial, r: { ...initial.r, yield: '8 kg' }, by: 'sam', v: 2, upd: clock });
    await d.save();
    await d.save('mine');
    await L.waitFor(d.p, k => window.__fake.reads.includes(k), key('drawings', plateId));
    const saved = (await d.record()).r;
    ok(!saved.art && saved.yield === initial.r.yield, 'Save mine keeps Ann’s removal of a drawing and her original yield');
    ok(JSON.stringify(await d.p.evaluate(k => window.__fake.dump()[k], key('drawings', plateId))) === JSON.stringify(plate), 'the automatic save leaves the existing drawing intact');
  } finally { await d.p.context().close(); }
}

async function keepEditedDrawingLabels(b) {
  const pin = { label: 'Rice', x: 40, y: 40, tags: [], own: true };
  const d = await start(b, 'recipe', false, 'main', { pins: [pin] });
  try {
    const initial = await d.record();
    await L.chapter(d.p, 'draw');
    await d.p.fill('[data-f="pin.0.label"]', 'Ann’s rice');
    await setRecord(d.p, 'drawings', plateId, plate);
    await setRecord(d.p, 'recipes', id, { ...initial, r: { ...initial.r, art: '@' + plateId, pins: [{ ...pin, label: 'Sam’s rice' }] }, by: 'sam', v: 2, upd: clock });
    await d.save();
    await d.save('mine');
    const saved = (await d.record()).r;
    ok(saved.art === '@' + plateId && saved.pins.length === 1 && saved.pins[0].label === 'Ann’s rice', 'Save mine keeps a label Ann edited with the plate Sam drew');
  } finally { await d.p.context().close(); }
}

async function carryLabelForRenamedIngredient(b) {
  const rice = { name: 'Rice', q: '1 kg', tags: ['Milk'] };
  const d = await start(b, 'recipe', false, 'main', { ingredients: [rice] });
  const drawn = { label: 'Rice', ing: 'Rice', x: 40, y: 40, tags: ['Milk'] };
  const own = { label: 'Chef’s label', ing: 'Rice', x: 60, y: 60, tags: ['Egg'], own: true };
  try {
    await L.chapter(d.p, 'ing');
    await d.p.fill('[data-f="ing.0.name"]', 'Brown rice');
    await L.openRow(d.p, 0);
    await L.choose(d.p, '[data-mg="tag"][data-i="0"][data-v="Milk"]');
    await L.choose(d.p, '[data-mg="tag"][data-i="0"][data-v="Milk"]');
    await L.choose(d.p, '[data-mg="tag"][data-i="0"][data-v="Gluten"]');
    await newerPlate(d, [drawn, own]);
    await d.save();
    await d.save('mine');
    const saved = (await d.record()).r;
    const [first, second] = saved.pins || [];
    ok(first?.label === 'Brown rice' && first.ing === 'Brown rice', 'the carried label follows the ingredient’s new name');
    ok(first?.tags.join() === 'Milk,Gluten' && saved.ingredients[0].tags.join() === 'Gluten', 'the carried label keeps Milk and adds the ingredient’s Gluten');
    ok(second?.label === own.label && second.ing === own.ing && second.tags.join() === 'Egg' && second.own === true, 'the chef’s own label and allergens stay as written');
    const detail = await plateLabelDetail(d);
    ok(/Brown rice/.test(detail) && /Gluten/.test(detail) && /Milk/.test(detail) && /Allergen details differ/.test(detail), 'the label on the card shows both allergens and says the details differ');
  } finally { await d.p.context().close(); }
}

async function keepTagAddedToStudioLabel(b) {
  const pin = { label: 'Rice', ing: 'Rice', x: 40, y: 40, tags: ['Milk'] };
  const d = await start(b, 'recipe', false, 'main', { art: 'burger', ingredients: [{ name: 'Rice', q: '1 kg', tags: ['Milk'] }], pins: [pin] });
  try {
    await d.p.route('**/js/smart.js*', route => route.abort());
    await L.chapter(d.p, 'draw');
    await d.p.click('.mg-pinrow [data-mg="pin-pick"][data-i="0"]');
    await L.choose(d.p, '[data-mg="tag"][data-w="pin"][data-i="0"][data-v="Egg"]');
    await d.save();
    const labelled = (await d.record()).r.pins[0];
    ok(labelled.tags.includes('Egg') && !labelled.own, 'the Egg chip saves on a Studio label without making it hand-written');
    await L.chapter(d.p, 'card'); await d.p.fill('#mg-yield', '8 kg');
    await newerPlate(d, [labelled]);
    await d.save(); await d.save('mine');
    ok((await d.record()).r.pins[0].tags.join() === 'Milk,Egg', 'Save mine keeps Egg added by the chef on the Studio label');
  } finally { await d.p.context().close(); }
}

async function keepAmbiguousLabel(b, rename) {
  const pin = { label: 'Flour', ing: 'Flour', x: 40, y: 40, tags: ['Gluten'] };
  const ingredients = [{ name: 'Flour (plain)', q: '1 kg', tags: ['Gluten'] }, { name: 'Flour (gluten free)', q: '1 kg', none: true }];
  const d = await start(b, 'recipe', false, 'main', { ingredients });
  try {
    if (rename) {
      await L.chapter(d.p, 'ing'); await d.p.fill('[data-f="ing.1.name"]', 'Rice flour');
    } else await d.p.fill('#mg-yield', '8 kg');
    await newerPlate(d, [pin]);
    await d.save(); await d.save('mine');
    const saved = (await d.record()).r.pins[0], label = rename ? 'after a rename' : 'after a yield change';
    ok(isDeepStrictEqual(saved, pin), 'the ambiguous Flour label keeps its name and Gluten ' + label);
    const detail = await plateLabelDetail(d);
    ok(/Gluten/.test(detail) && !/No listed allergens/.test(detail), 'the Flour label still shows Gluten on the card ' + label);
  } finally { await d.p.context().close(); }
}

async function keepLabelOnHandCheckedRecipe(b) {
  const pin = { label: 'Rice', ing: 'Rice', x: 40, y: 40, tags: ['Egg'] };
  const contains = [{ allergen: 'Egg', from: 'Rice' }], check = [{ allergen: 'Milk', from: 'Seasoning' }];
  const d = await start(b, 'recipe', false, 'main', { ingredients: [{ name: 'Rice', q: '1 kg' }], contains, check });
  try {
    await newerPlate(d, [pin]);
    await d.save(); await d.save('mine');
    const saved = (await d.record()).r;
    ok(JSON.stringify(saved.contains) === JSON.stringify(contains) && JSON.stringify(saved.check) === JSON.stringify(check), 'the recipe’s hand-set Contains and Check lists stay saved');
    const detail = await plateLabelDetail(d);
    ok(saved.pins[0].tags.includes('Egg') && /Egg/.test(detail) && !/No listed allergens/.test(detail), 'a carried label keeps Egg even when the ingredient has no tags and the recipe is checked by hand');
  } finally { await d.p.context().close(); }
}

async function keepLabelLink(b, remove) {
  const pin = { label: 'Rice', ing: 'Rice', x: 40, y: 40, ...(remove ? { link: 'burger' } : { tags: [] }) };
  const d = await start(b, 'recipe', false, 'main', { ingredients: [{ name: 'Rice', q: '1 kg', ...(remove ? { link: 'burger' } : { none: true }) }] });
  try {
    await L.openRow(d.p, 0);
    const input = d.p.locator('#mg-link-0');
    await input.fill(remove ? '' : 'Chicken Burger');
    await input.press('Tab');
    if (remove) await d.p.click('[data-mg="none"][data-i="0"]');
    await newerPlate(d, [pin]);
    await d.save(); await d.save('mine');
    const saved = (await d.record()).r, label = remove ? 'removed' : 'added';
    ok(saved.pins[0].link === pin.link && saved.ingredients[0].link === (remove ? undefined : 'burger'), 'the label link stays as before when an ingredient link is ' + label);
    await d.p.evaluate(i => { location.hash = '#/r/' + i; }, id);
    const button = d.p.locator('#r-plate [data-k="pick:0"]');
    const detail = await button.waitFor({ timeout: 2000 }).then(async () => {
      await button.click();
      return await L.txt(d.p, '.cols > .col:first-child .box.outline') || '';
    }).catch(() => '');
    ok(/Allergen details differ|Allergens (incomplete|not checked|not confirmed)/.test(detail) && !/No listed allergens/.test(detail), 'the card warns when an ingredient link is ' + label + ' (' + detail + ')');
  } finally { await d.p.context().close(); }
}

async function carryLinksIntoLateDraft(b) {
  const d = await start(b, 'recipe', false, 'main');
  const pins = [{ label: 'Sam’s rice', x: 40, y: 40, tags: ['Egg'], own: true }];
  try {
    await newerPlate(d, pins);
    await d.save();
    await d.p.evaluate(() => { window.__fake.mode = 'hold'; });
    await d.p.click(d.select('mine'));
    await d.waitVersion(3);
    await d.p.fill('#mg-yield', '10 kg');
    await d.leave();
    await d.p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
    await L.waitFor(d.p, k => JSON.parse(localStorage.getItem(k) || 'null')?.v === 3, 'lk.mg.draft.' + id);
    const draft = await d.storedDraft();
    ok(draft.v === 3 && draft.e.d.art === '@' + plateId && draft.e.d.yield === '10 kg' && JSON.stringify(draft.e.d.pins) === JSON.stringify(pins), 'a draft left during Save mine retains the carried drawing and later yield');
    await d.resume(); await d.save();
    const saved = (await d.record()).r;
    ok(saved.art === '@' + plateId && saved.yield === '10 kg' && JSON.stringify(saved.pins) === JSON.stringify(pins), 'saving the resumed draft retains its carried drawing and labels');
  } finally { await d.p.context().close(); }
}

async function keepOlderDrawingDraft(b) {
  const d = await start(b, 'recipe');
  try {
    await d.leave();
    await d.saveBySam({ editRecipe: r => { r.art = '@' + id + '-pan'; } });
    await d.resume();
    await d.p.route('**/js/smart.js*', route => route.abort());
    await d.save();
    await d.save('mine');
    const saved = (await d.record()).r;
    ok(!saved.art && saved.name === 'Ann’s Test Rice', 'Save mine uses the older draft’s link when its opening copy is unknown');
  } finally { await d.p.context().close(); }
}

async function ownAutomaticDrawing(b) {
  const d = await start(b, 'recipe');
  let release;
  const held = new Promise(resolve => { release = resolve; });
  try {
    await d.p.route('**/js/smart.js*', async route => { await held; await route.continue(); });
    await d.p.click(d.select('save'));
    await d.waitVersion(2);
    await L.waitFor(d.p, () => /Saved/.test(document.querySelector('.mg-state')?.textContent || ''));
    await d.p.evaluate(() => window.LK_PREP.book().changed());
    await L.chapter(d.p, 'card'); await d.p.fill('#mg-yield', '8 kg');
    release();
    await d.waitVersion(3);
    await L.settle(d.p, 400);
    await d.save();
    ok(!await d.conflictText() && (await d.record()).r.yield === '8 kg', 'the chef’s own automatic drawing leaves the form ready to save');
  } finally { release(); await d.p.context().close(); }
}

async function bannerWords(b, type, who, delta) {
  const d = await start(b, type);
  try {
    const recipe = type === 'recipe', col = recipe ? 'recipes' : 'drawings', doc = recipe ? id : plateId;
    const before = await d.record(), v = before.v + delta;
    const savedAt = clock - 2 * 86400000;
    if (delta > 1) await setRecord(d.p, col, doc, { ...before, v: before.v + 1, by: 'sam', upd: savedAt - 60000 });
    await setRecord(d.p, col, doc, { ...before, v, by: who, upd: savedAt });
    await d.save();
    const words = await d.conflictText(), by = who === 'ann' ? ' by you' : who === 'sam' ? ' by Sam' : '';
    const day = await d.p.evaluate(at => window.LK_PREP.book().dayShort(at), savedAt);
    const when = day + ' 14:05';
    const otherDrawing = type === 'drawing' && who !== 'ann';
    const ending = otherDrawing ? ' after you opened it.' : ' after you opened this ' + type + '.';
    const expected = delta === 1 ? 'Version ' + v + (otherDrawing ? ' of this drawing' : '') + ' was saved' + by + ' at ' + when + ending
      : 'This ' + type + ' has ' + delta + ' newer versions. The last was saved' + by + ' at ' + when + ' (version ' + v + ').';
    ok(words.includes('at ' + when), type + ': the warning gives the day and time of the last version' + by);
    if (delta > 1) ok(words.includes('This ' + type + ' has ' + delta + ' newer versions.'), type + ': the warning counts newer versions' + by);
    ok(words.includes(expected), type + ': the warning describes version ' + v + by + ' (' + words + ')');
    ok((await d.record()).v === v, type + ': showing the warning makes no write');
  } finally { await d.p.context().close(); }
}

async function ownTakenLink(b, lost) {
  const d = await start(b, 'recipe', true);
  try {
    if (lost) {
      await d.p.evaluate(() => { window.__fake.lose = /\/recipes\/zz-kitchen-draft-rice$/; });
      await d.save();
      await d.waitVersion(1);
      await d.p.evaluate(() => { window.__fake.lose = null; });
    } else {
      await d.leave();
      const kept = await d.storedDraft();
      await setRecord(d.p, 'recipes', id, { r: { ...kept.e.d, name: 'Existing Test Rice' }, v: 5, by: 'ann', upd: clock, src: 'new', base: '', removed: false });
      await d.p.evaluate(() => localStorage.removeItem('lk.rx'));
      await d.p.reload();
      await L.waitFor(d.p, i => window.LK_RX?.change(i)?.v === 5, id);
      await d.resume();
    }
    const before = await d.record(), label = lost ? 'a new recipe whose answer was lost' : 'a second recipe with the chef’s own link name';
    await d.save();
    const error = await L.txt(d.p, '.mg-errs') || '';
    ok(error.includes('You already saved a recipe with the link name ' + id + '. Check it in the recipe list first.'), label + ': the message points to the existing recipe');
    ok(!await d.p.$(d.select('mine')) && JSON.stringify(await d.record()) === JSON.stringify(before) && !!await d.storedDraft(), label + ': Save keeps both copies and offers no replacement');
  } finally { await d.p.context().close(); }
}

async function bookFileCopy(b) {
  const extra = {
    [key('config', 'main')]: { headId: 'ann', people: [{ id: 'ann', name: 'Ann', role: 'head', active: true }] },
    [key('book', 'index')]: { r: {}, d: {} }
  };
  const p = await L.open(b, '#/manage', { who: 'ann', extra, fakeSDK: strict });
  try {
    const book = await p.evaluate(() => ({ r: window.LK_RX.pristine('burger'), base: window.LK_RX.fingerprint('burger') }));
    await setRecord(p, 'recipes', 'burger', { r: { ...book.r, name: 'Test saved burger' }, v: 1, by: 'ann', upd: clock, src: 'book', base: book.base, removed: false });
    await p.evaluate(() => localStorage.removeItem('lk.rx'));
    await p.reload();
    await L.waitFor(p, () => window.LK_RX?.change('burger')?.v === 1);
    await p.evaluate(() => { location.hash = '#/manage/r/burger'; });
    await p.locator('.mg-ed').waitFor();
    await L.chapter(p, 'hist');
    await p.click('[data-mg="off"]'); await p.click('[data-mg="off"]');
    await L.waitFor(p, k => window.__fake.dump()[k]?.v === 2 && !/Saving/.test(document.querySelector('.mg-state')?.textContent || ''), key('recipes', 'burger'));
    await p.evaluate(() => window.LK_PREP.book().changed());
    ok(await p.locator('#mg-name').inputValue() === book.r.name, 'showing the book file’s copy refreshes the editor');
  } finally { await p.context().close(); }
}

async function olderNewDrawing(b) {
  const d = await start(b, 'drawing', true);
  try {
    await d.leave();
    await d.removeVersion();
    await d.resume();
    await d.save();
    ok(!await d.conflictText() && (await d.record())?.v === 1, 'an older draft of an unsaved drawing saves without asking');
  } finally { await d.p.context().close(); }
}

(async () => {
  const b = await L.start();
  try {
    await keepDrawingLinks(b);
    await manualPlate(b, 'theirs');
    await manualPlate(b, 'mine');
    await keepDrawingRemoval(b);
    await keepEditedDrawingLabels(b);
    await carryLabelForRenamedIngredient(b);
    await keepTagAddedToStudioLabel(b);
    await keepAmbiguousLabel(b, false);
    await keepAmbiguousLabel(b, true);
    await keepLabelOnHandCheckedRecipe(b);
    await keepLabelLink(b, true);
    await keepLabelLink(b, false);
    await carryLinksIntoLateDraft(b);
    await keepOlderDrawingDraft(b);
    await ownAutomaticDrawing(b);
    for (const type of ['recipe', 'drawing']) {
      await bannerWords(b, type, 'ann', 1);
      await bannerWords(b, type, 'sam', 1);
      await bannerWords(b, type, 'ann', 2);
      await bannerWords(b, type, 'sam', 2);
      await bannerWords(b, type, '', 2);
    }
    await ownTakenLink(b, true);
    await ownTakenLink(b, false);
    await bookFileCopy(b);
    await olderNewDrawing(b);
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(R.join('\n')); console.error(e); process.exit(1); });
