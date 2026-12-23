const L = require('./lib');
const { openCapturedRecipeDraft } = require('./recipe-draft-version-fixture.cjs');
const captured = require('./legacy-recipe-draft-fixture.json');
const { R, ok } = L.results();

(async () => {
  const b = await L.start();
  try {
    for (const reordered of [false, true]) {
      const d = await openCapturedRecipeDraft(b, reordered);
      try {
        const saved = await d.record(), offer = d.p.locator('[data-mg="kept-use"]');
        if (reordered) {
          ok(await d.storedDraft() === captured.draft, 'the different migrated draft keeps the exact bytes from the earlier editor');
          await offer.click();
          await d.p.click('[data-mg="save"]');
          const warning = d.p.locator('.warn').filter({ has: d.p.locator('[data-mg="mine"]') });
          await warning.waitFor();
          ok(/older draft.*by Sam/i.test(await warning.textContent()), 'different ingredient order still asks before saving');
        } else {
          ok(!await offer.count() && await d.p.isDisabled('[data-mg="save"]'), 'the exact older draft is skipped when the saved recipe matches');
          ok(await d.storedDraft() === null, 'the matching older draft belonging to this chef is cleared');
        }
        ok(JSON.stringify(await d.record()) === JSON.stringify(saved), 'comparing the migrated draft makes no recipe write');
      } finally { await d.p.context().close(); }
    }
    const { identity, ...missingOwner } = JSON.parse(captured.draft);
    const someoneElse = { ...missingOwner, identity: '000000|anon-test|sam' };
    const newerDraft = { ...missingOwner, identity, v: captured.record.v + 1 };
    const protectedDrafts = [
      ['unreadable', '{'],
      ['without an owner', JSON.stringify(missingOwner)],
      ['belonging to someone else', JSON.stringify(someoneElse)],
      ['from a newer copy than the editor can show', JSON.stringify(newerDraft)]
    ];
    for (const [label, raw] of protectedDrafts) {
      const d = await openCapturedRecipeDraft(b, false, raw);
      try {
        ok(await d.storedDraft() === raw && !await d.p.$('[data-mg="kept-use"]'), 'the editor leaves a draft ' + label + ' alone');
      } finally { await d.p.context().close(); }
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(R.join('\n')); console.error(e); process.exit(1); });
