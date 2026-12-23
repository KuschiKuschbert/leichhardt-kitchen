const L = require('./lib');
const { startDraft, legacyIngredientDraft } = require('./recipe-draft-version-fixture.cjs');
const { R, ok } = L.results();

async function legacyIngredientChecks(b) {
  for (const [keptNone, savedNone] of [[undefined, false], [false, undefined], [true, undefined], [true, false], [undefined, true], [false, true]]) {
    const d = await legacyIngredientDraft(b, keptNone, savedNone);
    try {
      const label = 'older recipe draft ' + (keptNone ?? 'missing') + ' against ' + (savedNone ?? 'missing');
      const saved = await d.record();
      await d.open();
      const offered = !!await d.p.$(d.select('kept-use'));
      if (keptNone !== true && savedNone !== true) {
        ok(!offered && await d.p.isDisabled(d.select('save')), label + ': identical unchecked ingredients leave nothing to save');
        ok(!await d.storedDraft() && JSON.stringify(await d.record()) === JSON.stringify(saved), label + ': clears the redundant draft and keeps the saved copy');
        continue;
      }
      ok(offered, label + ': the changed allergen check is offered back');
      if (!offered) continue;
      await d.p.click(d.select('kept-use'));
      await L.openRow(d.p, 0);
      const checked = () => d.p.getAttribute('[data-mg="none"][data-i="0"]', 'aria-pressed');
      ok(await checked() === String(keptNone === true), label + ': the draft shows its own allergen check');
      await d.save();
      ok(/older draft.*by Sam/i.test(await d.conflictText()) && JSON.stringify(await d.record()) === JSON.stringify(saved), label + ': Save asks and leaves Sam’s check saved');
      const action = keptNone === true ? 'undo-all' : 'theirs';
      await d.save(action);
      await d.save(action);
      await L.openRow(d.p, 0);
      ok(await checked() === String(savedNone === true), label + ': the saved allergen check is restored');
      await L.chapter(d.p, 'card');
      await d.p.fill('#mg-yield', '6 kg');
      await d.leave();
      const ingredient = (await d.storedDraft()).e.d.ingredients[0];
      ok(ingredient.none === savedNone, label + ': the ingredient keeps its original flag in the next draft');
    } finally { await d.p.context().close(); }
  }
}

(async () => {
  const b = await L.start();
  try {
    for (const type of ['recipe', 'drawing']) {
      const scenarios = ['changed', 'unchanged', 'old', 'same', 'new', 'new-taken', 'open-theirs'];
      if (type === 'recipe') scenarios.push('new-old', 'new-server-taken');
      for (const scenario of scenarios) {
        const fresh = scenario.startsWith('new');
        const d = await startDraft(b, type, fresh);
        try {
          await d.leave();
          if (['old', 'same', 'new-old'].includes(scenario)) await d.removeVersion();
          if (['changed', 'old', 'same', 'new-taken', 'open-theirs'].includes(scenario)) await d.saveBySam({ same: scenario === 'same' });
          if (scenario === 'new-server-taken') await d.saveBySam({ reload: false });
          const before = await d.record();
          const label = type + ' ' + scenario;
          if (scenario === 'same') {
            const filter = '[data-mg="chip"][data-v="drafts"]';
            if (type === 'recipe') {
              await L.choose(d.p, filter);
              await d.p.click('a[href="#/manage/r/zz-kitchen-draft-rice"]');
              await d.p.locator('.mg-ed').waitFor();
            } else await d.open();
            ok(!await d.p.$(d.select('kept-use')), label + ': identical older changes are not offered');
            ok(await d.p.isDisabled(d.select('save')), label + ': nothing to save');
            if (type === 'recipe') {
              ok(!await d.storedDraft(), label + ': clears the matching draft belonging to the open editor');
              await d.p.evaluate(() => { location.hash = '#/manage'; });
              await d.p.locator('#mg-q').waitFor();
              ok(!await d.p.$(filter) && !/Not saved yet/.test(await L.txt(d.p, '#mg-results') || ''), label + ': removes the draft tag and the empty draft filter');
            }
            continue;
          }
          await d.resume();
          if (scenario === 'changed') { await d.leave(); await d.resume(); }
          if (scenario === 'old') {
            await d.p.evaluate(() => { window.__fake.failReads = /\/(recipes|drawings)\/zz-kitchen-draft-rice/; });
            await d.save();
            ok(JSON.stringify(await d.record()) === JSON.stringify(before) && await d.hasAnnChanges(), label + ': with no signal the draft stays and no save is sent');
            await d.p.evaluate(() => { window.__fake.failReads = null; });
          }
          await d.save();
          if (scenario === 'open-theirs') {
            await d.save('theirs');
            ok(await d.hasAnnChanges() && !!await d.storedDraft(), label + ': the first tap keeps Ann’s work');
            await d.save('theirs');
            ok(!await d.hasAnnChanges() && !await d.storedDraft() && !await d.conflictText(), label + ': the second tap opens Sam’s copy');
            ok(JSON.stringify(await d.record()) === JSON.stringify(before), label + ': opening Sam’s copy makes no write');
          } else if (type === 'recipe' && ['new-taken', 'new-server-taken'].includes(scenario)) {
            ok(/already used by Sam/.test(await L.txt(d.p, '.mg-errs') || ''), label + ': the taken link name is refused');
            ok((await d.record()).by === 'sam' && await d.hasAnnChanges(), label + ': both changes are kept');
          } else if (['changed', 'old', 'new-taken'].includes(scenario)) {
            const conflict = await d.conflictText();
            ok(/Changed on another device/.test(conflict) && /by Sam/.test(conflict), label + ': Save asks and names Sam');
            if (scenario === 'old') ok(/This is an older draft/.test(conflict), label + ': the older draft is explained');
            ok(JSON.stringify(await d.record()) === JSON.stringify(before) && await d.hasAnnChanges(), label + ': Sam’s save and Ann’s changes are both kept');
            if (conflict) {
              let approved = before.v;
              if (scenario === 'changed') {
                await d.saveBySam({ v: before.v + 1, reload: false });
                await d.save('mine');
                approved = before.v + 1;
                const newer = await d.record();
                ok(newer.v === approved && newer.by === 'sam' && (await d.conflictText()).toLowerCase().includes('version ' + approved), label + ': a newer save needs its own confirmation');
              }
              await d.save('mine');
              const saved = await d.record();
              const edited = type === 'recipe' ? saved?.r?.name === 'Ann’s Test Rice' : saved?.els?.[0]?.a === 'rump@1';
              // A drawing made by the book can also update a recipe's links after the editor save.
              ok(saved && saved.v > approved && saved.by === 'ann' && edited, label + ': an explicit Save mine records Ann’s edit (version ' + saved?.v + ')');
            }
          } else {
            const saved = await d.record();
            ok(!await d.conflictText() && saved && saved.by === 'ann' && saved.v >= (before?.v || 0) + 1, label + ': Save works without asking');
          }
        } finally { await d.p.context().close(); }
      }
    }
    const d = await startDraft(b, 'drawing');
    try {
      await d.p.evaluate(() => { window.__fake.mode = 'hold'; });
      await d.save();
      await L.dwAdd(d.p);
      await d.p.fill('#dw-q', 'schnitty');
      await d.p.click('.dw-tile[data-v="chicken-schnitzel"]');
      await d.leave();
      await d.p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
      await L.settle(d.p, 350);
      const kept = await d.storedDraft();
      ok(kept?.v === 2 && kept.els.length === 2, 'drawing: a late save keeps the later edit on the confirmed version');
      await d.resume();
      await d.save();
      ok(!await d.conflictText() && (await d.record()).els.length === 2, 'drawing: the later edit saves without asking after the first save lands');
    } finally { await d.p.context().close(); }
    await legacyIngredientChecks(b);
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(R.join('\n')); console.error(e); process.exitCode = 1; });
