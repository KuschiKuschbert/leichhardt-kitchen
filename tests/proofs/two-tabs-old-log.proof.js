/*
  Proof (29 Dec 2026): a second tab never carries the last kitchen's notes into the next kitchen's Error log
  (docs/error-log.md, Another kitchen). Two made-up kitchens. The second tab's late write is forced, not raced: for one
  write it sees the phone as it was before the change. The new kitchen's records are then opened in the admin's Error log.
    cd tests && npm run prove -- two-tabs-old-log --old origin/main
*/
const fs = require('fs'), path = require('path');
module.exports = {
  title: 'The last kitchen\'s notes stay out of the next kitchen\'s Error log',
  asked: 'With the book open in two tabs, a new kitchen PIN never brings an old note with a name into the new kitchen\'s Error log.',
  async run(P) {
    const { L, b } = P;
    const NEXT = '4321', BUTTON = '[data-act="stkpin"]', LOG = 'lk.errlog', main = 'kitchens/' + L.PIN + '/', other = 'kitchens/' + NEXT + '/';
    const cfg = Object.assign({}, L.seed()[main + 'config/main'], { headId: 'sam' }), extra = { [main + 'config/main']: cfg }, all = L.seed({ [main + 'config/main']: cfg });
    Object.keys(all).forEach(k => { if (!/\/(items|lines)\//.test(k)) extra[k.replace(main, other)] = JSON.parse(JSON.stringify(all[k])); });
    // the stand-in's server is one for both tabs
    const peer = fs.readFileSync(path.join(__dirname, '..', 'fake', 'firebase-firestore.js'), 'utf8') + "\nwindow.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });\n";
    const p = await L.open(b, '#/prep', { admin: true, who: 'sam', deviceMode: 'personal', extra, wait: 1500, fakeSDK: { 'firebase-firestore.js': peer } }), q = await p.context().newPage();
    p.setDefaultTimeout(8000); q.setDefaultTimeout(8000);
    const pin = async () => { if (await q.$('#pf1')) { await q.fill('#pf1', '1111'); await L.settle(q, 1200); } };
    await q.goto(p.url()); await L.settle(q, 1300); await pin();
    let before;
    await P.step('The book is open in two tabs. This is the second, with Sam signed in', q, async () => {
      await q.evaluate(() => { location.hash = '#/prep'; LK_ERR.event('Signed out', 'Sam (head). Handed over.'); }); await L.settle(q, 700);
      before = await q.evaluate(() => Object.assign({}, localStorage));
      await q.evaluate(() => { window.__mark = 1; window.__up = lkServerUp; lkServerUp = () => Promise.resolve(false); });
    });
    await P.step('In the first tab Sam changes to another kitchen PIN. It asks who you are', p, async () => {
      await p.bringToFront(); await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 500); await L.setRow(p, 'kpin');
      for (const n of [1, 2]) { await p.click(BUTTON); await L.settle(p, n * 300); }
      await p.fill('#p-pin', NEXT); await L.settle(p, 300); const go = await p.$('[data-p="pin-go"]'); if (go) await go.click(); await L.settle(p, 1500);
    });
    // the second tab, still the old page, writes its old copy of the log back
    await q.evaluate(before => {
      const get = Storage.prototype.getItem;
      Storage.prototype.getItem = function (k) { return /^lk\.err/.test(k) ? (k in before ? before[k] : null) : get.call(this, k); };
      try { LK_ERR.event('Live list not stopped'); } finally { Storage.prototype.getItem = get; }
    }, before);
    P.ok(/Sam \(head\)/.test(await q.evaluate(k => localStorage.getItem(k) || '', LOG)), 'The test is real: the second tab put the old note back on the device');
    await P.step('The second tab goes to the new kitchen too, and Sam signs in there', q, async () => {
      await q.bringToFront(); await q.evaluate(() => { lkServerUp = window.__up; window.dispatchEvent(new Event('online')); });
      await L.waitFor(q, x => !window.__mark && window.LK_PREP && LK_PREP.state.pin === x, NEXT, 8000); await L.settle(q, 1500);
      if (!(await q.$('#pf1'))) { await q.click('.p-name[data-id="sam"]'); await q.waitForSelector('#pf1'); }
      await pin(); await q.evaluate(() => { LK_ERR.event('New kitchen note', 'plain words'); LK_ERR.flush(); }); await L.settle(q, 11000);
    });
    const sent = Object.entries(await q.evaluate(() => __fake.dump())).filter(([k]) => k.startsWith(other + 'errors/'));
    await P.check('A note made in the new kitchen is in its Error log', () => sent.some(([, v]) => v.msg === 'New kitchen note'));
    await P.check('No note of the old kitchen, and no name, is in it', () => !sent.some(([, v]) => /Sam|Signed out|Live list/.test(v.msg + ' ' + v.stack)));
    await P.check('The old name is off the device', async () => !/Sam \(head\)/.test(await q.evaluate(k => localStorage.getItem(k) || '', LOG)));
    await p.context().close();
    const records = {}; sent.forEach(([k, v]) => { records[k.replace(other, main)] = v; });
    for (const width of [390, 1280]) {
      const a = await L.open(b, '#/admin', { admin: true, who: '', width, height: 2600, extra: records, adminPage: 'errors', wait: 1600 });
      await P.step('The new kitchen\'s Error log, ' + width + ' px, with each note open', a, async () => {
        await L.waitFor(a, () => !!document.querySelector('.el-row'), null, 10000); await L.choose(a, '[data-p="lv-f"][data-lv="el-groups"][data-v="events"]').catch(() => {}); await L.settle(a, 250);
        await a.$$eval('.el-row .el-detail', l => l.forEach(e => { e.open = true; })); await L.settle(a, 200);
        await a.$eval('.el-log', e => e.scrollIntoView({ block: 'start' }));
      }, { el: '.el-log' });
      await a.context().close();
    }
  }
};
