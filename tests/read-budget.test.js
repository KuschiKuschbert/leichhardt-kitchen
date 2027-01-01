// Read budget (coding rules, 22 Oct 2026): what each page open and each reload costs in Firestore reads, counted the way
// the real Firestore bills them (tests/fake: a getDoc is one read, a query one per document, at least one, a listener what
// it first sends; since 7 Nov 2026 also the records the rules look up for each request, __fake.ruleBill). The free plan
// stops the book for the day at 50,000 reads, so a change that goes over a budget here either reads less or raises the
// budget in the same pull request, with the reason.
const L = require('./lib');
const { R, ok } = L.results();
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const day = n => L.ymd(new Date(L.NOW - n * 86400000));
// a kitchen that has been running a while: 300 learned prep items, 80 learned order items, a week of prep, orders and
// wastage behind it, and the people's tallies
const extra = {};
for (let i = 0; i < 300; i++) extra[fsKey(['learned', 'item-' + i])] = { text: 'Item ' + i, uses: 300 - i, dow: {}, secs: {}, qtys: {}, hidden: false };
for (let i = 0; i < 80; i++) extra[fsKey(['ordlearned', 'ord-' + i])] = { text: 'Order ' + i, uses: 80 - i, dow: {}, qtys: {}, hidden: false };
for (let d = 1; d <= 7; d++) for (let i = 0; i < 20; i++) {
  extra[fsKey(['days', day(d), 'items', 'p' + d + '-' + i])] = { text: 'Line ' + i, station: 'Larder', qty: '', recipe: '', addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - d * 86400000, done: true, doneAt: L.NOW - d * 86400000 + 3600000, deleted: false };
  if (i < 5) extra[fsKey(['orders', day(d), 'lines', 'o' + d + '-' + i])] = { text: 'Milk ' + i, qty: '2 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - d * 86400000, ordered: true, deleted: false };
}
['sam', 'ann', 'bo'].forEach(id => { extra[fsKey(['activity', id])] = { name: id, added: 3, ticked: 4, visits: 5, lastSeen: L.NOW - 3600000 }; });

// the reads a page asked for and the records the rules looked up for them (tests/fake: ruleBill), in one list
const billed = p => p.evaluate(() => window.__fake.bill.concat((window.__fake.ruleBill || []).map(x => ({ kind: 'rules', path: 'rules', n: x.n }))));
const unbill = p => p.evaluate(() => { window.__fake.bill = []; window.__fake.ruleBill = []; });
const sum = b => b.reduce((t, x) => t + x.n, 0);
function top(b) {
  const m = {};
  b.forEach(x => { const k = x.kind + ' ' + x.path.replace(/^kitchens\/[^/]+\//, '').replace(/\d{4}-\d{2}-\d{2}/g, 'DAY').replace(/\/[^/]+$/, x.kind === 'get' ? '/ID' : '$&'); m[k] = (m[k] || 0) + x.n; });
  return Object.keys(m).sort((a, b2) => m[b2] - m[a]).slice(0, 8).map(k => k + ' ' + m[k]).join(', ');
}
async function measure(b, hash, o, settle) {
  const p = await L.open(b, hash, Object.assign({ extra, wait: 2500 }, o || {}));
  await L.settle(p, settle || 1500);
  return p;
}
async function reportData(p) {
  await L.waitFor(p, () => { const s = LK_PREP.state; return s.stats && !s.stats.loading && s.ordStats && !s.ordStats.loading; });
  return p.evaluate(() => {
    const s = LK_PREP.state;
    return {
      prep: Object.values(s.stats.days).flat().filter(x => /^Line \d+$/.test(x.text)).length,
      orders: (s.ordStats.raw || []).filter(x => /^Milk \d+$/.test(x.text)).length,
      missing: (s.stats.miss || []).length + (s.ordStats.miss || []).length
    };
  });
}
(async () => {
  const b = await L.start();
  // measured 22 Oct 2026 with this seed: first open 657 (277 once the nightly summaries exist), first open before them 655, reload 17, admin 699, admin again 27 (before: first open 775, the
  // rollover read seven past days the past-days list had just read; reload 317 and admin again 699, the learned list and
  // the admin's past days read again every time). RB_SHOW=1 prints what costs most.
  // Transfers (23 Oct 2026): first open 659, with the summaries 279, reload 19 (today's transfer list and its summary,
  // one read each), admin 732 (the Transfers page reads its 30 days once a day, one query per day, empty days included),
  // admin again 28. The admin budget went from 720 to 760 for those 30.
  // 2 Nov 2026: the stand-in now loses its read cache on reload, like the app's memoryLocalCache. Reopening reports
  // in this page remains cheap. A full reload must fetch the fixture's 140 past prep and 35 order records again:
  // 219 reads including current data/session/listeners, rather than the former fake-persistent result of 44. The 240
  // reload ceiling records that existing runtime cost; no production reads or private persistent cache were added.
  // 5 Nov 2026 (Plan B 2.2): with the day digests the first open reads 14 past days for 15 reads (the index and one
  // query) and each rollover reads only the last day written: firstDig is measured below.
  // 7 Nov 2026 (Plan B 2.7): the owner grant no longer starts the live lists again and the sections are read once a
  // day: admin 633 to 626, admin again 221 to 211, admin with the digests 143 to 136. This seed has 6 lines today and no
  // sections; tests/live-lists.test.js measures a real day (40 lines, 12 sections).
  // 7 Nov 2026 (Plan B 6.2): the records the rules look up are counted too, about 4 for each request from a phone with a
  // session (tests/fake: ruleBill). Measured with them: first open 923 (264 of them the rules'), with the summaries
  // 540, with the digests 203, reload 86, admin 1238 (612), admin again 347, admin with the digests 396, the
  // Proofreader 207 and Manage functions with 12 bookings ahead 97 (129 before the functions listener started only
  // once on an open, the same pull request). The budgets went up by those lookups, not by new reads: first 680 to 960, firstSum 300 to 580,
  // firstDig 300 to 240 (down, with the digests), reload 40 to 110, admin 760 to 1300, adminDig 760 to 440, admin2 240 to
  // 400; proof and fnManage are new.
  // 25 Nov 2026, cleaning (new): a cook opening Cleaning with all three lists loaded measured 81: the 72 task documents,
  // 1 for today's completions and 8 rule lookups. It was 60 with the general list and Pack down alone, so the section
  // jobs add 21 reads per open per device. The budget of 90 leaves room for 9 tasks a chef types in.
  // 16 Dec 2026, a missed weekly or monthly job stays due (docs/cleaning-schedule.md): opening Cleaning reads today's
  // carried list once (cleaningCarry/<day>), 1 record and 4 rule lookups. A cook's open measured 94, up from 89; the
  // budget goes from 90 to 100. Night close's own reads leave the list out.
  // 14 Dec 2026, Backup and overnight checks (docs/nightly-jobs-options/brief.md): the Inbox reads the overnight check's
  // record (analysis/jobs) with the numbers and the run's health, once on open and on Refresh: 3 records, one more than
  // before (inboxRecords, new). The whole Inbox open with the digests is measured too (inbox, new): 172, 132 of them the
  // rules' lookups; the budget of 200 leaves a little room.
  // 14 Dec 2026, Settings' Backup row (owner: "show the last real backup time in Settings", docs/overnight-checks.md): the
  // owner's Settings reads the same record once a visit (settingsJobs, new: 1), none when the Inbox read it in the last
  // hour; staff never read it.
  // 23 Dec 2026, the device's own sign-in comes back after it was lost (docs/device-sessions.md, signInBack, new: 4): the
  // staff roster and one PIN check, with 2 rule lookups. Nothing while it is away. A signal that only drops reads neither.
  const BUDGET = { first: 960, firstSum: 580, firstDig: 240, reload: 110, admin: 1300, adminDig: 440, adminSamePage: 60, admin2: 400, proof: 260, fnManage: 140, cleaning: 100, nightCheck: 125, inboxRecords: 3, inbox: 200, settingsJobs: 1, signInBack: 4 };
  const show = !!process.env.RB_SHOW;

  // a staff phone opens the prep list for the first time today, then goes to orders, wastage and transfers
  let p = await measure(b, '#/prep', { who: 'ann' });
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/waste'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/transfers'; }); await L.settle(p, 1200);
  let bl = await billed(p);
  const first = sum(bl);
  if (show) console.log('first open: ' + first + ' (' + top(bl) + ')');
  // the same phone reloads (the 04:00 refresh, an update): what is kept for the day must not be read again
  await p.reload(); await L.settle(p, 2500);
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/waste'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/transfers'; }); await L.settle(p, 1200);
  bl = await billed(p);
  const reload = sum(bl);
  if (show) console.log('reload: ' + reload + ' (' + top(bl) + ')');
  ok(p.errors.length === 0, 'staff: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the same kitchen once the nightly job has written summary/learned and summary/ordlearned (22 Oct 2026): the phone reads
  // those two records instead of the 380 learned items
  const withSum = Object.assign({}, extra);
  withSum[fsKey(['summary', 'learned'])] = { day: day(0), items: Object.keys(extra).filter(k => /\/learned\//.test(k)).map(k => Object.assign({ id: k.split('/').pop() }, extra[k])) };
  withSum[fsKey(['summary', 'ordlearned'])] = { day: day(0), items: Object.keys(extra).filter(k => /\/ordlearned\//.test(k)).map(k => Object.assign({ id: k.split('/').pop() }, extra[k])) };
  p = await measure(b, '#/prep', { who: 'ann', extra: withSum });
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/waste'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/transfers'; }); await L.settle(p, 1200);
  bl = await billed(p);
  const firstSum = sum(bl);
  if (show) console.log('first open with the summaries: ' + firstSum + ' (' + top(bl) + ')');
  const learnedN = await p.evaluate(() => (window.LK_PREP.state.learned || []).length);
  ok(learnedN === 300, 'with the summaries: the phone still has all 300 learned items (' + learnedN + ')');
  ok(p.errors.length === 0, 'with the summaries: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // and once the 03:00 job has written the day digests too (Plan B 2.2, 5 Nov 2026): one record per past day with its
  // prep and order lines, so the hints read 14 past days for 15 reads instead of a query per day
  const withDig = Object.assign({}, withSum), digIndex = {};
  for (let d = 1; d <= 60; d++) {
    const lines = kind => Object.keys(extra).filter(k => k.indexOf('/' + kind + '/' + day(d) + '/') > 0).map(k => Object.assign({ id: k.split('/').pop() }, extra[k]));
    withDig[fsKey(['digest', day(d)])] = { v: 1, day: day(d), at: L.NOW - 11 * 3600000, prep: lines('days'), orders: lines('orders') };
    digIndex[day(d)] = 'fp' + d;
  }
  withDig[fsKey(['digest', '_index'])] = { v: 1, at: L.NOW - 11 * 3600000, days: digIndex };
  p = await measure(b, '#/prep', { who: 'ann', extra: withDig });
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/waste'; }); await L.settle(p, 1200);
  await p.evaluate(() => { location.hash = '#/transfers'; }); await L.settle(p, 1200);
  bl = await billed(p);
  const firstDig = sum(bl), pastLines = bl.filter(x => /\/(days|orders)\/\d{4}-\d{2}-\d{2}\//.test(x.path) && x.path.indexOf('/' + day(0) + '/') < 0);
  if (show) console.log('first open with the summaries and digests: ' + firstDig + ' (' + top(bl) + ')');
  ok(pastLines.length === 2, 'with the digests: the past lines read are the last written day\'s, once for each rollover (' + pastLines.map(x => x.path.split('/').slice(2, 4).join('/')).join(' ') + ')');
  const hints = await p.evaluate(() => ({ past: Object.keys(window.LK_PREP.state.past || {}).length, ord: (window.LK_PREP.state.ordHist || []).length }));
  ok(hints.past === 14 && hints.ord === 35, 'with the digests: the hints have 14 past days and 35 order lines (' + JSON.stringify(hints) + ')');
  ok(p.errors.length === 0, 'with the digests: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the head chef opens the admin panel (Insights, then Wastage, Transfers and Team)
  p = await measure(b, '#/admin', { admin: true, who: '' }, 2500);
  await L.adminTab(p, 'waste'); await L.settle(p, 1500);
  await L.adminTab(p, 'transfers'); await L.settle(p, 1500);
  await L.adminTab(p, 'team'); await L.settle(p, 1500);
  const beforeReturn = await reportData(p);
  bl = await billed(p);
  const admin = sum(bl);
  if (show) console.log('admin: ' + admin + ' (' + top(bl) + ')');
  ok(beforeReturn.prep === 140 && beforeReturn.orders === 35 && !beforeReturn.missing, 'first admin visit has all 140 seeded past prep lines and 35 order lines');
  // Another report visit without a reload uses this page's loaded data and memory cache.
  await unbill(p);
  await L.adminTab(p, 'insights'); await L.settle(p, 500);
  await L.adminTab(p, 'waste'); await L.settle(p, 500);
  await L.adminTab(p, 'transfers'); await L.settle(p, 500);
  await L.adminTab(p, 'team'); await L.settle(p, 500);
  bl = await billed(p);
  const adminSamePage = sum(bl), pastOnReturn = bl.filter(x => /\/(days|orders|transfers)\/\d{4}-\d{2}-\d{2}\//.test(x.path) && x.path.indexOf('/' + day(0) + '/') < 0);
  if (show) console.log('admin same page: ' + adminSamePage + ' (' + top(bl) + ')');
  ok(pastOnReturn.length === 0, 'returning to loaded admin reports in the same page adds no past-day server reads');
  // A full reload keeps the synthetic backend but loses the client's memory-only Firestore read cache.
  await p.reload(); await L.settle(p, 2500);
  await L.adminTab(p, 'waste'); await L.settle(p, 1500);
  await L.adminTab(p, 'transfers'); await L.settle(p, 1500);
  await L.adminTab(p, 'team'); await L.settle(p, 1500);
  const afterReload = await reportData(p);
  bl = await billed(p);
  const admin2 = sum(bl);
  if (show) console.log('admin again: ' + admin2 + ' (' + top(bl) + ')');
  ok(afterReload.prep === 140 && afterReload.orders === 35 && !afterReload.missing, 'reloaded admin reports fetch complete historical records rather than treating the empty memory cache as an empty report');
  ok(p.errors.length === 0, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the same admin panel once the day digests exist (Plan B 2.3, 5 Nov 2026): the reports' past days come from them
  p = await measure(b, '#/admin', { admin: true, who: '', extra: withDig }, 2500);
  await L.adminTab(p, 'waste'); await L.settle(p, 1500);
  await L.adminTab(p, 'transfers'); await L.settle(p, 1500);
  await L.adminTab(p, 'team'); await L.settle(p, 1500);
  const withDigests = await reportData(p);
  bl = await billed(p);
  const adminDig = sum(bl);
  if (show) console.log('admin with the digests: ' + adminDig + ' (' + top(bl) + ')');
  ok(withDigests.prep === 140 && withDigests.orders === 35 && !withDigests.missing, 'with the digests: the admin reports have all 140 past prep lines and 35 order lines');
  ok(!bl.some(x => /\/(days|orders)\/\d{4}-\d{2}-\d{2}\//.test(x.path) && x.path.indexOf('/' + day(0) + '/') < 0), 'with the digests: the admin reports read no past prep or order lines');
  ok(p.errors.length === 0, 'admin with the digests: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the Inbox (14 Dec 2026): the admin panel's first visit opens on it, with the day digests. Its nightly records are
  // three reads: the numbers, the run's health and the overnight check.
  p = await measure(b, '#/admin', { admin: true, who: '', adminPage: '', extra: withDig }, 3000);
  await L.waitFor(p, () => !!document.querySelector('.dsh-inbox .dsh-needs'), null, 10000).catch(() => {}); await L.settle(p, 500);
  bl = await billed(p);
  const inbox = sum(bl), inboxRecords = sum(bl.filter(x => /\/analysis\/(dashboard|health|jobs)$/.test(x.path)));
  if (show) console.log('inbox: ' + inbox + ' (' + top(bl) + ')');
  ok(await p.evaluate(() => window.LK_PREP.state.atab === 'inbox'), 'inbox: the admin panel opened on it');
  ok(inboxRecords === BUDGET.inboxRecords, 'inbox: the nightly records are ' + BUDGET.inboxRecords + ' reads, once (' + inboxRecords + ')');
  ok(inbox <= BUDGET.inbox, 'inbox: opening the admin panel on the Inbox costs ' + inbox + ' reads (budget ' + BUDGET.inbox + ')');
  ok(p.errors.length === 0, 'inbox: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the Proofreader (Plan B 6.2): the admin panel reopened on it, with the day digests
  p = await measure(b, '#/admin', { admin: true, who: '', adminPage: 'proofreader', extra: withDig }, 3000);
  bl = await billed(p);
  const proof = sum(bl);
  if (show) console.log('proofreader: ' + proof + ' (' + top(bl) + ')');
  ok(await p.evaluate(() => !!document.querySelector('[data-t="proofreader"][aria-current="page"], [data-t="proofreader"][aria-pressed="true"]')) || await p.evaluate(() => window.LK_PREP.state.atab === 'proofreader'), 'proofreader: the admin panel opened on it');
  ok(p.errors.length === 0, 'proofreader: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the Error log (11 Dec 2026, docs/error-log.md): the admin panel reopened on it, with 400 records over 20 days. It reads
  // once on open: the last 14 days, newest first, at most 300 records, so 300 reads for a busy fortnight, never more.
  const withErr = Object.assign({}, withDig);
  for (let i = 0; i < 400; i++) {
    const fp = ('000000000000' + i.toString(16)).slice(-12), d = day(i % 20);
    withErr[fsKey(['errors', d + '_' + fp])] = { day: d, fp, kind: i % 3 ? 'error' : 'event', msg: 'Test problem ' + i, src: 'js/prep.js:' + i, stack: '', page: '#/prep', ver: '', dev: 'iPhone Safari 18', role: 'staff', n: 1, last: L.NOW - (i % 20) * 86400000, done: false, by: 'sam' };
  }
  p = await measure(b, '#/admin', { admin: true, who: '', adminPage: 'errors', extra: withErr }, 3000);
  await L.waitFor(p, () => !!document.querySelector('.el-log .el-row'), null, 10000).catch(() => {});
  bl = await billed(p);
  const errReads = sum(bl.filter(x => /\/errors(\/|$)/.test(x.path)));
  if (show) console.log('error log: ' + sum(bl) + ' (' + top(bl) + ')');
  ok(errReads > 0 && errReads <= 300, 'error log: one bounded read on open, at most 300 records (' + errReads + ')');
  ok(await p.evaluate(() => window.LK_PREP.state.atab === 'errors') && await p.locator('.el-log').count() === 1, 'error log: the admin panel opened on it');
  ok(p.errors.length === 0, 'error log: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Manage functions (Plan B 6.2): a functions coordinator opens #/functions with 12 bookings ahead
  const F = require('../js/functions.js'), withFn = Object.assign({}, withSum);
  withFn[fsKey(['config', 'main'])] = Object.assign({}, L.seed()[fsKey(['config', 'main'])]);
  withFn[fsKey(['config', 'main'])].people = withFn[fsKey(['config', 'main'])].people.concat([{ id: 'fay', name: 'Fay', role: 'fnc', active: true }]);
  withFn[fsKey(['config', 'main'])].staffIds = (withFn[fsKey(['config', 'main'])].staffIds || []).concat(['fay']);
  withFn[fsKey(['config', 'main'])].fnIds = ['fay'];
  withFn[fsKey(['pinset', 'fay'])] = { at: 1 };
  withFn[fsKey(['staffpins', 'fay'])] = { hash: L.sha('lk:fay:5151') };
  for (let i = 0; i < 12; i++) {
    const d = L.ymd(new Date(L.NOW + (i * 5 + 1) * 86400000));
    withFn[fsKey(['functions', 'fn' + i])] = F.derive({ v: 1, status: 'confirmed', name: 'Booking ' + i, date: d, start: F.kat(d, 1080), loc: 'Garden', guests: 30, mode: 'all', lines: [{ rid: 'pizza-platter', name: 'Pizza platter', qty: 2, unit: 'platter', u: [0], spec: '', fp: '' }], rounds: [{ at: F.kat(d, 1110), note: '' }], notes: '', kc: '', kcBy: '', kcAt: 0, was: {}, chg: [], cBy: 'fay', cAt: 1, by: 'fay', upd: 1, od: '', confAt: 1 });
  }
  p = await measure(b, '#/functions', { who: 'fay', extra: withFn }, 2500);
  bl = await billed(p);
  const fnManage = sum(bl);
  if (show) console.log('manage functions: ' + fnManage + ' (' + top(bl) + ')');
  // the list opens on Drafts since 13 Dec 2026 (the coming ones are on Functions and events): All lists the 12, no new read
  await p.evaluate(() => { const c = document.querySelector('#fe-root [data-fe="chip"][data-v="all"]'); if (c) c.click(); }); await L.settle(p, 300);
  ok(await p.evaluate(() => (document.body.textContent.match(/Booking \d+/g) || []).length) >= 12, 'manage functions: the 12 bookings are listed under All');
  ok(p.errors.length === 0, 'manage functions: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Cleaning (25 Nov 2026, section cleaning): a cook opens Cleaning with the general list, Pack down and the section jobs
  // all loaded: 72 task documents. The page reads every live task once per open or Refresh, so each task a chef adds is
  // one more read here, per device. Counted from a book that is already open, so only Cleaning's own reads are in it.
  const sched = require('../js/cleaning-schedule'), withClean = Object.assign({}, extra);
  sched.drafts().concat(sched.packDownDrafts(), sched.sectionDrafts()).forEach(t => {
    const id = 'clean-template-' + t.plan.template;
    withClean[fsKey(['cleaningTasks', id])] = Object.assign({}, t, { sectionName: '', root: id, prev: '', next: '', from: L.NOW - 20 * 86400000, until: 253402178400000, at: L.NOW - 20 * 86400000, by: 'sam' });
  });
  p = await measure(b, '#/prep', { who: 'ann', extra: withClean }, 2000);
  await unbill(p);
  await p.evaluate(() => { location.hash = '#/cleaning'; });
  await L.waitFor(p, () => { const pg = document.querySelector('.cln-page'); return !!pg && !/Loading cleaning/.test(pg.textContent) && document.querySelectorAll('.cln-row').length > 20; });
  await L.settle(p, 800);
  bl = await billed(p);
  const cleaning = sum(bl);
  if (show) console.log('cleaning open: ' + cleaning + ' (' + top(bl) + ')');
  ok(p.errors.length === 0, 'cleaning open: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Night close (1 Dec 2026, the council's mix): Check again on a shared Grill screen reads the review marks, tonight's
  // Wastage, Prep and Orders lists for the section and the day's cleaning range: the guide's old Recheck, unchanged. The
  // list's own Refresh (the cleaning range only) is gone from the guide. Counted from the guide already open: measured 112
  // (the 72 task documents, 28 rule lookups, 7 prep, 2 orders, 1 waste, the review marks and the day's records).
  // 121 on 17 Dec 2026 with 81 task documents (the top of the ovens: one job, one read on every open); budget 120 -> 125.
  // 123 on 17 Dec 2026 with 83 (the Pass and Prep screens: two more reads), inside the budget; the next job wants the budget reworded.
  const cfgKey = fsKey(['config', 'main']), withClose = Object.assign({}, withClean);
  withClose[cfgKey] = Object.assign({}, (withClean[cfgKey] || L.seed()[cfgKey]), { kitSecs: [{ id: 'grill', name: 'Grill' }], nightCloseTime: '13:30' });
  p = await measure(b, '#/', { who: 'ann', deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' }, extra: withClose,
    init: () => localStorage.setItem('lk.sec.ann', JSON.stringify({ d: new Date(Date.now() + 36000000).toISOString().slice(0, 10), sec: 'grill', name: 'Grill', self: true, at: Date.now() })) }, 2000);
  await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('[data-night-action="refresh"]') && !/Checking/.test(document.querySelector('[data-night-status]').textContent));
  await L.settle(p, 800);
  await unbill(p);
  await p.click('[data-night-action="refresh"]');
  await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent) && !/Checking/.test(document.querySelector('[data-night-when]').textContent));
  await L.settle(p, 800);
  bl = await billed(p);
  const nightCheck = sum(bl);
  if (show) console.log('night close check again: ' + nightCheck + ' (' + top(bl) + ')');
  ok(p.errors.length === 0, 'night close check again: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  {
    ok(proof <= BUDGET.proof, 'admin panel opened on the Proofreader with the day digests: ' + proof + ' reads (budget ' + BUDGET.proof + ')');
    ok(fnManage <= BUDGET.fnManage, 'Manage functions with 12 bookings ahead: ' + fnManage + ' reads (budget ' + BUDGET.fnManage + ')');
    ok(nightCheck <= BUDGET.nightCheck, 'Night close Check again on a Grill screen with every built-in task loaded (83): ' + nightCheck + ' reads (budget ' + BUDGET.nightCheck + ')');
    ok(cleaning <= BUDGET.cleaning, 'Cleaning opened by a cook with every built-in task loaded (83): ' + cleaning + ' reads (budget ' + BUDGET.cleaning + ')');
    ok(first <= BUDGET.first, 'staff first open today: ' + first + ' reads (budget ' + BUDGET.first + ')');
    ok(firstSum <= BUDGET.firstSum, 'staff first open today with the nightly summaries: ' + firstSum + ' reads (budget ' + BUDGET.firstSum + ')');
    ok(firstDig <= BUDGET.firstDig, 'staff first open today with the summaries and day digests: ' + firstDig + ' reads (budget ' + BUDGET.firstDig + ')');
    ok(reload <= BUDGET.reload, 'staff reload the same day: ' + reload + ' reads (budget ' + BUDGET.reload + ')');
    ok(admin <= BUDGET.admin, 'admin panel open: ' + admin + ' reads (budget ' + BUDGET.admin + ')');
    ok(adminSamePage <= BUDGET.adminSamePage, 'admin reports revisited without reload: ' + adminSamePage + ' reads (budget ' + BUDGET.adminSamePage + ')');
    ok(adminDig <= BUDGET.adminDig, 'admin panel open with the day digests: ' + adminDig + ' reads (budget ' + BUDGET.adminDig + ')');
    ok(admin2 <= BUDGET.admin2, 'admin panel reloaded the same day with a fresh memory cache: ' + admin2 + ' reads (budget ' + BUDGET.admin2 + ')');
  }
  // a locked kitchen screen the head chef turned on (1 Dec 2026, docs/locked-pings.md): its pings listener reads the pings
  // for everyone not ended yet once (3 here), then nothing while nothing changes: an hour of minute ticks, a sign-in and
  // the idle lock after it do not start it again (it is kept for the kitchen day, outside stopLive())
  {
    const lpx = Object.assign({}, extra, { [fsKey(['pingscreens', 'anon-test'])]: { by: 'sam', at: 1, name: 'Kitchen tablet', v: 1 } });
    for (let i = 0; i < 3; i++) lpx[fsKey(['notes', 'lp' + i])] = { text: 'Ping ' + i, tag: 'none', start: day(0), until: day(0), dows: [], tm: 900 + i * 60, removed: false, at: 1, by: 'sam', author: 'sam' };
    const key = 'localStorage.setItem("lk.pingscreen.v1", ' + JSON.stringify(JSON.stringify({ uid: 'anon-test', pin: L.PIN, on: true, sound: 'off', feat: true })) + ');';
    const p = await measure(b, '#/prep', { who: '', deviceMode: 'shared', width: 768, height: 1024, init: key, extra: lpx });
    const first = (await billed(p)).filter(x => /\/notes$/.test(x.path));
    ok(sum(first) === 3, 'locked screen: the pings listener first reads the 3 pings for everyone (' + sum(first) + ')');
    await unbill(p);
    await p.clock.runFor(60 * 60000); await L.settle(p, 800);
    ok(sum((await billed(p)).filter(x => /\/notes$/.test(x.path))) === 0, 'locked screen: an hour later, no more ping reads');
    await p.context().close();
  }
  // the device's own sign-in goes and comes back (23 Dec 2026): up to the PIN screen, before anyone is let in again
  {
    const q = await measure(b, '#/prep', { who: 'ann' });
    await unbill(q);
    await q.evaluate(async () => { window.__fakeNoAnon = true; const fb = await LK_PREP.book().ready(); await fb.au.signOut(fb.auth); });
    await q.clock.runFor(20000); await L.settle(q, 500);
    const away = sum(await billed(q));
    await q.evaluate(() => { window.__fakeNoAnon = false; window.dispatchEvent(new Event('online')); });
    await q.clock.runFor(3000); await L.settle(q, 800);
    const bl = await billed(q), n = sum(bl);
    ok(away === 0, 'device sign-in away: nothing is read (' + away + ')');
    ok(n > 0 && n <= BUDGET.signInBack && await q.evaluate(() => LK_PREP.state.pinStep === 'enter' && !LK_PREP.privateAccess()), 'device sign-in back: ' + n + ' reads up to the PIN screen (budget ' + BUDGET.signInBack + ': ' + top(bl) + ')');
    await q.context().close();
  }
  // the expiry check for every section (1 Jan 2027, docs/expiry-seen-options/brief.md): the head chef's Prep, All reads
  // every open tub once on each arrival (12 here, back from a section too) and on Check again; no listener, and nothing for an hour of
  // minute ticks and redraws. Past a hundred tubs a look stops at 101 tub reads
  // (the rules' lookups are counted by the budgets above, not here). A cook's All reads only their own section, as before
  {
    const K = require('./expiry-kitchen'), tubs = n => Array.from({ length: n }, (_, i) => K.tub('rb' + String(i).padStart(3, '0'), 'Mushroom soup', ['Larder', 'Pans', 'Grill'][i % 3], 'Soups', 1));
    const px = async q => (await billed(q)).filter(x => /\/expiryBatches/.test(x.path)).map(x => x.kind + ' ' + x.n).join(', ');
    const go = (n, who) => measure(b, '#/prep', { who, extra: Object.assign({}, extra, K.kitchen(tubs(n))) });
    let q = await go(12, 'head');
    ok(await px(q) === 'query 12', 'expiry check, every section: 12 open tubs are 12 tub reads and no listener (' + await px(q) + ')');
    await q.clock.runFor(60 * 60000); await L.settle(q, 800);
    ok(await px(q) === 'query 12', 'expiry check, every section: an hour later, nothing more is read (' + await px(q) + ')');
    await q.evaluate(() => { document.querySelector('details.px-every').querySelector('[data-p="px-every-fold"]').click(); });
    await q.locator('[data-p="px-every-check"]').click(); await L.settle(q, 800);
    ok(await px(q) === 'query 12, query 12', 'expiry check, every section: Check again reads them once more (' + await px(q) + ')');
    await q.locator('[data-p="tab"][data-v="Larder"]').first().click(); await L.settle(q, 800);
    await q.locator('[data-p="tab"][data-v=""]').first().click(); await L.settle(q, 800);
    ok(/^query 12, query 12, listen \d+, query 12$/.test(await px(q)), 'expiry check, every section: a section is its own list, and coming back is one more look (' + await px(q) + ')');
    ok(q.errors.length === 0, 'expiry check, every section: no page errors ' + q.errors.join(' | '));
    await q.context().close();
    q = await go(140, 'head');
    ok(await px(q) === 'query 101', 'expiry check, every section: 140 open tubs still cost 101 tub reads on arriving (' + await px(q) + ')');
    await q.context().close();
    q = await go(12, 'ann');
    ok(!/query/.test(await px(q)), 'expiry check, every section: a cook on Prep reads no other section (' + (await px(q) || 'nothing') + ')');
    await q.context().close();
  }
  // Settings' Backup row (14 Dec 2026): the owner's Settings reads the overnight check's record once on a visit, and a
  // redraw, leaving and coming back within the hour read it no more; staff Settings never reads it
  {
    const jobs = { [fsKey(['analysis', 'jobs'])]: { v: 1, at: L.NOW - 9 * 3600000, jobs: { backup: { st: 'ok', last: L.NOW - 10.5 * 3600000, good: L.NOW - 10.5 * 3600000 } } } };
    const jobReads = async q => sum((await billed(q)).filter(x => /\/analysis\/jobs$/.test(x.path)));
    let q = await measure(b, '#/settings', { admin: true, who: '', extra: Object.assign({}, extra, jobs) }, 2500);
    await L.waitFor(q, () => /Last copy/.test((document.querySelector('[data-row="backup"] .st-v') || {}).textContent || ''), null, 8000).catch(() => {});
    await q.evaluate(() => { window.dispatchEvent(new Event('lk-cfg')); location.hash = '#/'; }); await L.settle(q, 800);
    await q.evaluate(() => { location.hash = '#/settings'; }); await L.settle(q, 1200);
    const sj = await jobReads(q);
    ok(sj === BUDGET.settingsJobs, 'Settings: the owner reads the overnight check once, then not again on a redraw or a second visit (' + sj + ', budget ' + BUDGET.settingsJobs + ')');
    ok(q.errors.length === 0, 'Settings: no page errors ' + q.errors.join(' | '));
    await q.context().close();
    q = await measure(b, '#/settings', { who: 'ann', extra: Object.assign({}, extra, jobs) }, 2500);
    ok(await jobReads(q) === 0, 'Settings: a sous chef never reads the overnight check (' + await jobReads(q) + ')');
    await q.context().close();
  }
  await b.close();
  L.report(R);
})();
