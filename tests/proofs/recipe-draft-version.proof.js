const { startDraft, openCapturedRecipeDraft } = require('../recipe-draft-version-fixture.cjs');

module.exports = {
  title: 'The book asks before a kept draft replaces a saved edit',
  asked: 'Keep Ann’s edits, show the date and newer versions, clear a matching recipe draft and keep Sam’s drawing on the card.',
  async run(P) {
    for (const [type, width] of [['recipe', 390], ['drawing', 1280]]) {
      const d = await startDraft(P.b, type, false, width);
      try {
        await d.leave();
        const savedAt = P.L.NOW - 2 * 86400000 + 5 * 60000;
        await d.saveBySam({ v: 2, reload: false, upd: savedAt - 60000 });
        await d.saveBySam({ v: 3, upd: savedAt });
        await P.step('Ann returns to the ' + type + ' and keeps editing her draft.', d.p, d.resume);
        await P.step('Ann taps Save. The ' + type + ' editor should say who saved the other version.', d.p, async () => {
          await d.save();
          await d.p.evaluate(() => window.scrollTo(0, 0));
        });
        await P.check('The ' + type + ' asks before saving over Sam’s version.', async () => /Changed on another device.*by Sam/.test(await d.conflictText()));
        await P.check('The ' + type + ' counts the two newer versions.', async () => (await d.conflictText()).includes('This ' + type + ' has 2 newer versions.'));
        const when = await d.p.evaluate(at => { const book = window.LK_PREP.book(); return book.dayShort(at) + ' ' + book.clock(at); }, savedAt);
        await P.check('The ' + type + ' gives the day and time of the last version.', async () => (await d.conflictText()).includes('at ' + when));
        await P.check('Sam’s ' + type + ' stays saved and Ann’s changes stay in the editor.', async () => (await d.record()).by === 'sam' && await d.hasAnnChanges());
        await P.check('The ' + type + ' fits on screen and opens without page errors.', async () => !await P.L.overflow(d.p) && d.p.errors.length === 0);
      } finally { await d.p.context().close(); }
    }
    const d = await openCapturedRecipeDraft(P.b);
    try {
      await P.step('Ann returns to the recipe. Sam has already saved the same name and the ingredient is still unchecked.', d.p, async () => {
        await P.L.openRow(d.p, 4);
      });
      await P.check('The editor skips the identical draft and leaves Save off.', async () => !await d.p.$('[data-mg="kept-use"]') && await d.p.isDisabled('[data-mg="save"]'));
      const id = (await d.record()).r.id;
      await P.step('Ann returns to the recipe list after opening the matching recipe.', d.p, async () => {
        await d.p.evaluate(() => { location.hash = '#/manage'; });
        await d.p.locator('#mg-q').waitFor();
        await d.p.fill('#mg-q', id);
      });
      await P.check('The matching draft’s list tag and the empty filter are gone.', async () => !await d.storedDraft()
        && !await d.p.$('[data-mg="chip"][data-v="drafts"]') && !/Not saved yet/.test(await P.L.txt(d.p, '#mg-results') || ''));
      await d.p.evaluate(i => { location.hash = '#/manage/r/' + i; }, id);
      await d.p.locator('.mg-ed').waitFor();
      await P.L.openRow(d.p, 4);
      const none = '[data-mg="none"][data-i="4"]', save = '[data-mg="save"]';
      await P.check('The ingredient still shows as unchecked.', async () => await d.p.getAttribute(none, 'aria-pressed') === 'false');
      await P.step('Ann marks the ingredient No allergens.', d.p, async () => d.p.click(none));
      await P.check('Changing the ingredient to No allergens turns Save on.', async () => await d.p.isEnabled(save));
      await P.step('Ann taps No allergens again to restore the unchecked ingredient.', d.p, async () => d.p.click(none));
      await P.check('Restoring the unchecked ingredient leaves nothing to save.', async () => await d.p.isDisabled(save));
    } finally { await d.p.context().close(); }

    const ingredients = [{ name: 'Rice', q: '1 kg', tags: ['Milk'] }];
    const plate = await startDraft(P.b, 'recipe', false, 390, 'main', undefined, { ingredients });
    try {
      const id = (await plate.record()).r.id, drawing = id + '-plate';
      const labelDetail = '.cols > .col:first-child .box.outline';
      await P.L.chapter(plate.p, 'ing');
      await plate.p.fill('[data-f="ing.0.name"]', 'Brown rice');
      await P.L.openRow(plate.p, 0);
      const tag = a => P.L.choose(plate.p, '[data-mg="tag"][data-i="0"][data-v="' + a + '"]');
      await tag('Milk'); await tag('Milk'); await tag('Gluten');
      await plate.p.evaluate(({ id, drawing, clock, kitchen }) => {
        const root = 'kitchens/' + kitchen + '/', f = window.__fake;
        f.write(root + 'drawings/' + drawing, { rid: id, slot: 'plate', name: 'Sam’s plate', v: 1, by: 'sam', upd: clock,
          surf: { fam: 'none' }, els: [], defs: '{}', vb: '0 0 100 100', k: 1,
          svgS: '<circle cx="50" cy="50" r="46" fill="#fff5e9" stroke="#513e30"/>',
          svgF: '<ellipse cx="45" cy="49" rx="21" ry="14" fill="#ba8656"/>', removed: false });
        const idx = f.dump()[root + 'book/index'];
        f.write(root + 'book/index', { ...idx, d: { ...idx.d, [drawing]: 1 } });
      }, { id, drawing, clock: P.L.NOW, kitchen: P.L.PIN });
      await plate.saveBySam({ reload: false, editRecipe: recipe => {
        recipe.kind = 'main';
        recipe.ingredients = ingredients;
        recipe.art = '@' + drawing;
        recipe.pins = [{ label: 'Rice', ing: 'Rice', x: 40, y: 40, tags: ['Milk'] }];
      } });
      await P.step('Ann chooses Save mine over it after Sam has drawn the plate.', plate.p, async () => {
        await plate.save();
        await plate.save('mine');
        await plate.waitVersion(3);
      });
      await P.step('Ann opens the saved recipe and taps the label on Sam’s plate.', plate.p, async () => {
        await plate.p.evaluate(i => { localStorage.removeItem('lk.rx'); location.hash = '#/r/' + i; }, id);
        await plate.p.reload();
        await P.L.waitFor(plate.p, () => !!document.querySelector('#r-plate ellipse[cx="45"][cy="49"]'), null, 7000);
        await plate.p.click('#r-plate [data-k="pick:0"]');
        await plate.p.locator(labelDetail).scrollIntoViewIfNeeded();
      });
      await P.check('Sam’s plate stays on the recipe card.', async () => (await plate.record()).r.art === '@' + drawing
        && !!await plate.p.$('#r-plate ellipse[cx="45"][cy="49"]'));
      await P.check('The Brown rice label keeps Milk, adds Gluten and says the allergen details differ.', async () => {
        const details = await P.L.txt(plate.p, labelDetail) || '';
        return /Brown rice/.test(details) && /Gluten/.test(details) && /Milk/.test(details) && /Allergen details differ/.test(details);
      });
    } finally { await plate.p.context().close(); }

    const recipeId = 'zz-proof-linked-plate', componentId = 'zz-proof-milk-dressing';
    const ingredientsOnPlate = [{ name: 'Dressing', q: '20 g', link: componentId }];
    const record = r => ({ r, v: 1, upd: P.L.NOW, src: 'new' });
    const extra = {
      'publicBook/index': { r: { [recipeId]: 1, [componentId]: 1 } },
      ['publicRecipes/' + recipeId]: record({ id: recipeId, name: 'Test plate', kind: 'main', art: 'burger', ingredients: ingredientsOnPlate,
        pins: [{ label: 'Dressing with Egg', ing: 'Dressing', x: 45, y: 48, link: componentId, tags: ['Egg'] }] }),
      ['publicRecipes/' + componentId]: record({ id: componentId, name: 'Test milk dressing', kind: 'component',
        ingredients: [{ name: 'Milk', q: '100 ml', tags: ['Milk'] }], pins: [] })
    };
    const p = await P.L.open(P.b, '#/r/' + recipeId, { who: '', noPin: true, width: 390, settings: { view: 'pass' }, extra });
    try {
      const selected = p.locator('#r-plate .pin').first(), detail = '.cols > .col:first-child .box.outline';
      await P.step('Ann taps a plate label that has Egg alongside a link to the Milk dressing.', p, async () => {
        await selected.waitFor();
        const local = !await selected.getAttribute('href');
        await selected.click();
        if (local) await p.locator(detail).scrollIntoViewIfNeeded();
        else await p.getByText('Test milk dressing', { exact: true }).first().waitFor();
      });
      await P.check('The local label shows both Egg and Milk and asks Ann to check the difference.', async () => {
        const words = await P.L.txt(p, detail) || '';
        return /Egg/.test(words) && /Milk/.test(words) && /Allergen details differ/.test(words);
      });
    } finally { await p.context().close(); }
  }
};
