// Scheduler integration with synthetic kitchen records. Transaction conflicts retry from a fresh snapshot.
const assert = require('node:assert/strict');
const HOUR = 3600000, first = Date.parse('2026-11-27T23:10:00+10:00'), day = '2026-11-27';
const list = 'days/' + day + '/items/', report = 'analysis/prep-chart';
const copy = value => structuredClone(value);
const config = { kitSecs: [{ id: 'pass', name: 'Pass', was: ['Larder', 'Old name'] }, { id: 'grill', name: 'Grill', was: ['Old name'] }] };
const standard = (name, aliases, changes = {}) => ({ name, aliases, sectionId: 'pass', archived: false, v: 3, ...changes });

function fixture(seed = {}) {
  const docs = { 'config/main': copy(config), ...copy(seed) }, reads = [], writes = [];
  let revision = 0;
  const f = { docs, reads, writes, fail: '', interleave: null };
  function record(path) { return { path, collection: name => query(path + '/' + name) }; }
  function query(path, filters = [], max, fields) {
    return {
      path, filters, max, fields,
      doc: key => record(path + '/' + key),
      where: (field, op, values) => query(path, [...filters, { field, op, values }], max, fields),
      limit: n => query(path, filters, n, fields),
      select: (...selected) => query(path, filters, max, selected)
    };
  }
  f.K = { collection: query, firestore: { async runTransaction(work) {
    for (;;) {
      const readRevision = revision, snapshot = copy(docs), pending = new Map();
      function snap(path, fields) {
        const data = snapshot[path];
        return { id: path.split('/').pop(), exists: data !== undefined,
          data: () => fields ? Object.fromEntries(fields.filter(k => Object.hasOwn(data, k)).map(k => [k, copy(data[k])])) : copy(data) };
      }
      const tx = {
        async getAll(...args) {
          const { fieldMask } = args.pop();
          return args.map(r => { reads.push(r.path); if (f.fail === r.path) throw new Error('Synthetic read failure'); return snap(r.path, fieldMask); });
        },
        async get(q) {
          reads.push(q.path);
          if (f.fail === q.path) throw new Error('Synthetic read failure');
          assert.ok(q.max && q.fields, 'source queries must be projected and bounded');
          const rows = Object.keys(snapshot).filter(k => k.startsWith(q.path + '/') && !k.slice(q.path.length + 1).includes('/'))
            .filter(k => q.filters.every(({ field, op, values }) => { assert.equal(op, 'in'); return values.includes(snapshot[k][field]); }))
            .sort().slice(0, q.max).map(k => snap(k, q.fields));
          return { size: rows.length, docs: rows };
        },
        set(ref, value) { assert.equal(ref.path, report); pending.set(ref.path, copy(value)); },
        update(ref, patch) {
          assert.ok(snapshot[ref.path] && ref.path.startsWith('days/'));
          assert.deepEqual(Object.keys(patch), ['prepChartHint']);
          pending.set(ref.path, Object.assign({}, snapshot[ref.path], copy(patch)));
        }
      };
      const result = await work(tx);
      if (f.interleave && pending.size) { const interleave = f.interleave; f.interleave = null; await interleave(); }
      if (readRevision !== revision) continue;
      for (const [path, value] of pending) { docs[path] = value; writes.push(value); revision++; }
      return result;
    }
  } } };
  return f;
}

(async () => {
  const { updatePrepChart } = await import('../scripts/prep-chart.mjs');
  const { matchFoodCategory } = await import('../scripts/food-acceptance.mjs');
  const seed = {
    [list + 'a']: { text: 'Kitchen special', station: 'Larder', done: true, doneBy: 'Private cook' },
    [list + 'b']: { text: 'Kitchen special', station: 'Grill' },
    [list + 'c']: { text: 'Kitchen special', station: 'Old name' },
    [list + 'd']: { text: 'Cooked rice', station: 'Pass' },
    [list + 'e']: { text: 'Gravy', station: 'Grill' },
    [list + 'f']: { text: 'Fictional non-food job' },
    [list + 'g']: { text: 'Soup of the day', tst: true },
    [list + 'h']: { text: 'Soup of the day', deleted: true },
    [list + 'i']: { text: 'Soup of the day', removed: true },
    'prepStandards/p': standard('Pumpkin soup', ['Kitchen special']),
    'prepStandards/g': standard('Garden salad', ['Kitchen special'], { sectionId: 'grill' }),
    'prepStandards/archived': standard('Garden salad', ['Kitchen special'], { archived: true })
  };
  const f = fixture(seed);
  assert.deepEqual(await updatePrepChart(f.K, first), { updated: true, day, at: first, count: 6 });
  const rows = Object.fromEntries(f.docs[report].rows.map(row => [row.id, row]));
  assert.deepEqual(rows.a, { id: 'a', text: 'Kitchen special', section: 'Pass', done: true, ...matchFoodCategory('Pumpkin soup') });
  assert.deepEqual(rows.b, { id: 'b', text: 'Kitchen special', section: 'Grill', done: false, ...matchFoodCategory('Garden salad') });
  assert.equal(rows.c.status, 'unmatched', 'ambiguous old section name cannot borrow either standard');
  assert.equal(rows.c.section, 'Old name');
  assert.equal(rows.d.status, 'matched'); assert.equal(rows.e.status, 'review'); assert.equal(rows.f.status, 'unmatched');
  assert.deepEqual(f.reads, [report, list.slice(0, -1), 'config/main', 'prepStandards']);
  assert.ok(!JSON.stringify(f.docs[report]).includes('Private cook'));

  const last = copy(f.docs[report]);
  f.reads.length = 0;
  assert.deepEqual(await updatePrepChart(f.K, first + 10 * 60000), { updated: false, day, at: first });
  assert.deepEqual(f.reads, [report]); assert.deepEqual(f.docs[report], last);
  // The next full scan reflects text edits, new rows, removals and an undone tick. Stop before QLD midnight.
  const earlier = first - HOUR;
  const edits = fixture(seed);
  await updatePrepChart(edits.K, earlier);
  edits.docs[list + 'a'].done = false;
  edits.docs[list + 'f'] = { text: 'Cooked rice' };
  edits.docs[list + 'b'].deleted = true;
  edits.docs[list + 'g'].tst = false;
  await updatePrepChart(edits.K, first);
  const corrected = Object.fromEntries(edits.docs[report].rows.map(r => [r.id, r]));
  assert.equal(corrected.a.done, false); assert.equal(corrected.f.status, 'matched');
  assert.ok(corrected.g); assert.equal(corrected.b, undefined);

  const nextDay = '2026-11-28', tomorrow = 'days/' + nextDay + '/items/';
  f.docs[tomorrow + 'x'] = { text: 'Garden salad' };
  f.fail = tomorrow.slice(0, -1);
  await assert.rejects(updatePrepChart(f.K, first + HOUR), /Synthetic read failure/);
  assert.deepEqual(f.docs[report], last); f.fail = '';
  assert.deepEqual(await updatePrepChart(f.K, first + HOUR), { updated: true, day: nextDay, at: first + HOUR, count: 1 });
  assert.deepEqual(f.docs[report].rows.map(r => r.id), ['x']);
  assert.equal((await updatePrepChart(f.K, first)).at, first + HOUR);

  const conflict = fixture({
    [list + 'double']: { text: 'Kitchen special', station: 'Pass' },
    [list + 'direct']: { text: 'Cooked rice', station: 'Grill' },
    [list + 'partial']: { text: 'Kitche', station: 'Pass' },
    [list + 'gravy']: { text: 'Gravy', station: 'Pass' },
    [list + 'wrong']: { text: 'Gravy', station: 'Grill' },
    'prepStandards/s1': standard('Soup of the day', ['Kitchen special']),
    'prepStandards/s2': standard('Garden salad', ['Kitchen special']),
    'prepStandards/s3': standard('Garden salad', ['Cooked rice'], { sectionId: 'grill' }),
    'prepStandards/s4': standard('Stock-based gravy and steak sauces', ['Gravy']),
    'prepStandards/s5': standard('Pumpkin soup', ['Gravy'], { sectionId: 'grill' })
  });
  await updatePrepChart(conflict.K, first);
  const conflicts = Object.fromEntries(conflict.docs[report].rows.map(r => [r.id, r]));
  assert.equal(conflicts.double.status, 'review'); assert.equal(conflicts.double.categories.length, 2);
  assert.equal(conflicts.direct.status, 'review'); assert.equal(conflicts.direct.categories.length, 2);
  assert.equal(conflicts.partial.status, 'unmatched');
  assert.equal(conflicts.gravy.status, 'matched'); assert.deepEqual(conflicts.gravy.categories, ['Stock-based gravy and steak sauces']);
  assert.deepEqual(conflict.docs[list + 'gravy'].prepChartHint, {
    day, text: 'Gravy', station: 'Pass', status: 'matched', categories: ['Stock-based gravy and steak sauces']
  });
  assert.equal(conflict.docs[list + 'direct'].prepChartHint.status, 'review');
  assert.equal(conflict.docs[list + 'partial'].prepChartHint, undefined);
  assert.equal(conflicts.wrong.status, 'review', 'a claimed soup alias cannot resolve the chart candidates for gravy');
  const crowded = fixture({'prepStandards/s':standard('Pumpkin soup',['Bench special'])});
  for (let i=0; i<500; i++) crowded.docs[list+i] = {text:'Bench special', station:'Pass'};
  await updatePrepChart(crowded.K, earlier);
  assert.equal(crowded.docs[report].hintsPending,true);
  assert.equal(crowded.writes.length,500,'the report and 499 hints fit one commit');
  await updatePrepChart(crowded.K, earlier+60000);
  assert.equal(crowded.docs[report].hintsPending,undefined);
  assert.equal(Object.values(crowded.docs).filter(row=>row.prepChartHint?.categories[0]==='Soups').length,500);
  assert.equal((await updatePrepChart(crowded.K,earlier+120000)).updated,false,'ordinary hourly budget resumes');
  crowded.docs['prepStandards/s'].archived=true;
  await updatePrepChart(crowded.K,first);
  await updatePrepChart(crowded.K,first+60000);
  assert.equal(Object.values(crowded.docs).filter(row=>row.prepChartHint).length,0,'a retired alias cannot keep a stale category');

  // The competing run publishes while an old scan is in progress. Its write aborts the old
  // transaction. A retry for the same hour or a later kitchen day may only read the header.
  for (const competingAt of [first + 60000, first + HOUR]) {
    const race = fixture(seed);
    race.interleave = () => updatePrepChart(race.K, competingAt);
    assert.equal((await updatePrepChart(race.K, first)).updated, false);
    assert.equal(race.docs[report].at, competingAt);
    assert.equal(race.writes.filter(record => Array.isArray(record.rows)).length, 1);
    assert.equal(race.writes.length, competingAt < first + HOUR ? 2 : 1, 'only the winning day can attach its section hint');
    assert.equal(race.reads.at(-1), report);
  }

  const fn = fixture({
    [list + 'off']: { text: 'Cooked rice', fn: 'sent' },
    [list + 'open']: { text: 'Cooked rice', fnFor: ['sent', 'later'] },
    [list + 'kept']: { text: 'Cooked rice', fn: 'sent', keep: true },
    [list + 'done']: { text: 'Cooked rice', fn: 'sent', done: true },
    'functions/sent': { date: day, status: 'confirmed', rounds: [{ at: first }] },
    'functions/later': { date: day, status: 'confirmed', rounds: [{ at: first + 1800000 }] },
    ['fnsent/sent_' + first]: { at: first, sentAt: first, sent: true }
  });
  await updatePrepChart(fn.K, first);
  assert.deepEqual(fn.docs[report].rows.map(r => r.id), ['done', 'kept', 'open']);
  assert.equal(fn.reads.filter(k => k === 'functions/sent').length, 1);

  // A failed query, an invalid live record, or a truncated data source can never publish a partial day.
  const invalid = fixture(seed);
  await updatePrepChart(invalid.K, earlier);
  const good = copy(invalid.docs[report]);
  invalid.fail = 'prepStandards';
  await assert.rejects(updatePrepChart(invalid.K, first), /Synthetic read failure/); invalid.fail = '';
  invalid.docs['prepStandards/p'].aliases = 'Not an array';
  await assert.rejects(updatePrepChart(invalid.K, first), { code: 'prep-chart-standard' });
  invalid.docs['prepStandards/p'].aliases = [];
  for (let i = 0; i < 501; i++) invalid.docs[list + 'extra' + i] = { text: 'Soup of the day' };
  await assert.rejects(updatePrepChart(invalid.K, first), { code: 'prep-chart-lines-limit' });
  assert.deepEqual(invalid.docs[report], good);
  const excessive = fixture(seed);
  for (let i = 0; i < 1001; i++) excessive.docs['prepStandards/s' + i] = standard('House ' + i, []);
  await assert.rejects(updatePrepChart(excessive.K, first), { code: 'prep-chart-standards-limit' });
  assert.equal(excessive.writes.length, 0);
  const empty = fixture();
  assert.deepEqual(await updatePrepChart(empty.K, first), { updated: true, day, at: first, count: 0 });
  assert.deepEqual(empty.reads, [report, list.slice(0, -1)]);
  console.log('PASS prep chart matching, aliases, source corrections, read limits, functions, overlap and Queensland rollover.');
})().catch(error => { console.error(error); process.exit(1); });
