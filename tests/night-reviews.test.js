// Recheck station reviews against the owning books, including after another cook adds a line.
const L = require('./lib');
const { R, ok } = L.results();
const day = '2026-11-30', clock = Date.parse(day + 'T19:00:00+10:00');
const key = suffix => 'kitchens/' + L.PIN + '/' + suffix;
const config = { ...L.seed()[key('config/main')], kitSecs: [{ id: 'grill', name: 'Grill' }] };
const path = key('nightClose/' + day + '/sections/grill');
(async () => {
  const browser = await L.start();
  try {
    const page = await L.open(browser, '#/waste', { who: 'ann', clock, extra: { [key('config/main')]: config } });
    await L.waitFor(page, () => window.LK_PREP?.privateAccess() && LK_PREP.state.configFull);
    const load = () => page.evaluate(day => LK_PREP.nightReviews.load(day, 'grill'), day);
    const mark = (step, revision) => page.evaluate(async ([day, step, revision]) => {
      try { await LK_PREP.nightReviews.mark(day, 'grill', step, revision); return 'saved'; }
      catch (e) { return e.code || e.message; }
    }, [day, step, revision]);
    const initial = await load();
    ok(initial.waste.canReview && !initial.waste.reviewed && initial.waste.revision.length === 64, 'A confirmed empty Wastage step still needs an explicit review');
    ok(!initial.prep.canReview && !initial.prep.revision, 'An unrecognised tomorrow list cannot be confirmed');
    ok(await mark('waste', initial.waste.revision) === 'saved', 'Staff with Add and Tick records the reviewed fingerprint');
    const before = await page.evaluate(path => __fake.dump()[path], path);
    ok(before.waste.by === 'ann' && before.waste.revision === initial.waste.revision, 'The authenticated recorder and the displayed fingerprint are saved');
    ok(await mark('waste', initial.waste.revision) === 'saved' &&
      JSON.stringify(await page.evaluate(path => __fake.dump()[path], path)) === JSON.stringify(before), 'Retry of a confirmed review keeps its original time and recorder');
    ok(await mark('orders', initial.orders.revision) === 'saved' && (await load()).waste.reviewed, 'Reviewing another book preserves the Wastage mark');
    await page.evaluate(([path, value]) => __fake.write(path, value), [key('waste/' + day + '/lines/late'),
      { station: 'Grill', text: 'Pumpkin', reason: 'prep', amount: 2, unit: 'kg', addedAt: clock, addedBy: 'Bo', addedById: 'bo', by: 'bo' }]);
    ok(await mark('waste', initial.waste.revision) === 'failed-precondition', 'A stale screen cannot confirm after another cook logs a late Wastage entry');
    const changed = await load();
    ok(!changed.waste.reviewed && changed.waste.lines.some(line => line.text === 'Pumpkin') && changed.orders.reviewed, 'The late entry reopens only its own book');
    ok(await mark('waste', changed.waste.revision) === 'saved' && (await load()).waste.reviewed, 'The new, explicitly checked version can be confirmed');
    await page.evaluate(() => { __fake.denyReads = /\/waste\/[^/]+\/lines$/; });
    const refused = await load();
    ok(!refused.waste.canReview && !refused.waste.reviewed && !refused.waste.revision && refused.orders.reviewed, 'A failed read keeps the affected book unchecked');
    await page.evaluate(() => { __fake.denyReads = null; });
    for (const missing of ['tickIds', 'addIds']) {
      const next = { ...config, [missing]: config[missing].filter(id => id !== 'ann') };
      await page.evaluate(([path, cfg]) => __fake.write(path, cfg), [key('config/main'), next]);
      await L.waitFor(page, field => !LK_PREP.state.config[field].includes('ann'), missing);
      const result = await load();
      ok(!result.waste.canReview && await mark('waste', changed.waste.revision) === 'permission-denied',
        'Losing ' + (missing === 'tickIds' ? 'Tick' : 'Add') + ' prevents a station review on an already open screen');
    }
  } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
