// Dates and dish names here are synthetic. Exercise the real store with the session bridge and Firestore Lite stand-in.
const assert = require('node:assert/strict');
const L = require('./lib');
const F = require('./supplier-fixtures');

(async () => {
  const browser = await L.start();
  try {
    const p = await L.open(browser, '#/suppliers/northside', { who: 'bo', extra: F.fixture({}) });
    await L.waitFor(p, () => window.LK_PREP?.supplier().edit() && window.LK_SUP_STORE?.salesHistory === 1, null, 15000);
    await p.evaluate(async () => {
      await window.LK_APP.load('js/supplier-sales-core.js?v=2');
      window.weekStore = window.LK_SUP_STORE.create(window.LK_PREP.supplier());
    });
    const report = { start: '2024-01-01', end: '2024-01-07', rows: [{ name: 'Synthetic meal', qty: 10 }] };
    const days = [{ date: report.start, name: 'Synthetic meal', qty: 10 }];
    const archived = () => p.evaluate(() => window.weekStore.loadSalesWeeks());
    const save = (version, data, detail) => p.evaluate(([v, r, d]) => window.weekStore.saveSales(v, r, [], d === null ? undefined : d).catch(e => { throw new Error(e.message || e.code); }), [version, data, detail ?? null]);
    const weekKey = F.key(['supplierSalesWeeks', report.start]);
    const weeklyPath = F.key(['suppliersales', 'weekly']);
    const get = key => p.evaluate(path => window.__fake.dump()[path], key);
    assert.equal((await save(0, report, days)).v, 1);
    assert.deepEqual(await archived(), [{ report, days }]);
    assert.equal((await save(0, report, days)).v, 1, 'identical retry must succeed without a second revision');
    const datedElsewhere = [{ ...days[0], date: report.end }];
    assert.equal((await save(1, report, datedElsewhere)).v, 2);
    assert.equal((await get(weekKey)).v, 2, 'a corrected day with an unchanged weekly total is saved');
    await assert.rejects(save(2, { ...report, start: '2024-01-07', end: '2024-01-13' }, []), /overlaps/);
    assert.equal((await get(weeklyPath)).v, 2, 'refusing overlapping ranges keeps the current snapshot intact');
    const corrected = { ...report, rows: [{ name: 'Synthetic meal', qty: 12 }] };
    assert.equal((await save(2, corrected)).v, 3);
    assert.deepEqual(await archived(), [{ report: corrected, days: [] }], 'ordinary correction clears stale daily counts');
    const legacy = { ...corrected, rows: [{ name: 'Synthetic meal', qty: 17 }] };
    // An older client writes the weekly document only using its original public store contract.
    await p.evaluate(async r => {
      const B = window.LK_PREP.supplier();
      const fs = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-lite.js');
      const db = fs.getFirestore((await B.ready()).app);
      await B.transact(fs, db, async (tx, by) => {
        const ref = fs.doc(db, ...B.base(), 'suppliersales', 'weekly');
        const old = (await tx.get(ref)).data();
        tx.set(ref, { ...old, v: old.v + 1, at: old.at + 1, by, report: r });
      });
    }, legacy);
    assert.deepEqual(await archived(), [{ report: legacy, days: [] }], 'trial reads respect a currently visible legacy correction');
    const next = { ...report, start: '2024-01-08', end: '2024-01-14' };
    assert.equal((await save(4, next)).v, 5);
    assert.deepEqual(await archived(), [{ report: legacy, days: [] }], 'outgoing legacy correction survives the normal next upload');
    assert.equal((await get(weekKey)).report.rows[0].qty, 17);
    assert.equal(await get(F.key(['supplierSalesWeeks', next.start])), undefined, 'ordinary imports do not create new trial weeks');

    const third = { ...report, start: '2024-01-15', end: '2024-01-21' };
    await p.evaluate(() => { window.__fake.denyReads = /\/supplierSalesWeeks(?:\/|$)/; });
    assert.equal((await save(5, third)).v, 6, 'normal upload still works with the older ruleset');
    await assert.rejects(save(5, next), /changed/, 'fallback retains the expected revision check');
    await assert.rejects(save(6, third, []), /permission-denied/, 'trial import never falls back to a partial save');
    await p.evaluate(() => { window.__fake.denyReads = null; });
    assert.equal((await get(weeklyPath)).v, 6);
    const examples = Array.from({ length: 10 }, (_, i) => {
      const date = offset => new Date(Date.UTC(2024, 0, 1 + i * 7 + offset)).toISOString().slice(0, 10);
      const r = { ...report, start: date(0), end: date(6) };
      return { id: r.start, v: 1, at: i + 1, by: 'bo', report: r, days: [] };
    });
    const records = F.fixture();
    for (const { id, ...week } of examples) records[F.key(['supplierSalesWeeks', id])] = week;
    const owner = await L.open(browser, '#/suppliers/northside', { admin: true, extra: records });
    await L.waitFor(owner, () => window.LK_PREP?.supplier().owner() && window.LK_SUP_STORE?.salesHistory === 1, null, 15000);
    const outcome = await owner.evaluate(async () => {
      await window.LK_APP.load('js/supplier-sales-core.js?v=2');
      const store = window.LK_SUP_STORE.create(window.LK_PREP.supplier());
      const recent = await store.loadSalesWeeks();
      const backup = await store.exportAll();
      return { recent: recent.map(w => w.report.start), saved: backup.supplierSalesWeeks };
    });
    assert.deepEqual(outcome.recent, examples.slice(-8).reverse().map(w => w.id), 'weekly planning is bounded to the latest eight');
    assert.deepEqual(outcome.saved.sort((a, b) => a.id.localeCompare(b.id)), examples, 'owner backup includes all weeks with exact IDs and corrections');
    console.log('PASS supplier sales history: corrections, duplicate and overlapping periods, ordinary uploads, old clients, and missing trial rules');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
