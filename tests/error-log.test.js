// The error log (11 Dec 2026, docs/error-log.md): js/boot.js catches the book's errors and app events on the phone,
// js/prep.js sends them (one merged record per error per day, quietly, within the daily limits), and the admin reads
// them in Kitchen setup, Error log, grouped, and marks them fixed or open again.
const L = require('./lib');
const { R, ok } = L.results();
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), yesterday = L.ymd(new Date(L.NOW - 86400000));
const errors = p => p.evaluate(() => Object.entries(window.__fake.dump()).filter(([k]) => /\/errors\/[^/]+$/.test(k)).map(([k, v]) => Object.assign({ id: k.split('/').pop() }, v)));
// a real error in the page: a same-origin script (the book's rules allow only those) that throws as it loads. An error
// thrown inside page.evaluate() does not reach the page's error listener the way the book's own code does.
const thrown = async (p, msg) => {
  if (!p.__throwRoute) {
    p.__throwRoute = true;
    await p.route(u => /\/tests\/__throw\.js/.test(String(u.href || u)), r => r.fulfill({ status: 200, contentType: 'application/javascript',
      body: '(function boomTest() { throw new Error(' + JSON.stringify(new URL(r.request().url()).searchParams.get('m')) + '); })();' }));
  }
  await p.evaluate(m => new Promise(res => { const s = document.createElement('script'); s.src = 'tests/__throw.js?m=' + encodeURIComponent(m) + '&n=' + Math.random(); s.onload = s.onerror = () => setTimeout(res, 50); document.head.appendChild(s); }), msg);
};
const flush = async p => { await p.evaluate(() => window.LK_ERR.flush()); await L.settle(p, 400); };
const P = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1 \'Zz';
const rec = (day, fp, x) => Object.assign({ day, fp, kind: 'error', msg: 'TypeError: boom', src: 'js/prep.js:120:4', stack: 'at draw (js/prep.js:120:4)', page: '#/prep', ver: '2026-12-11 15:05', dev: 'iPhone Safari 18 app', role: 'staff', n: 1, last: L.NOW - 60000, done: false, by: 'sam' }, x);

(async () => {
  const b = await L.start();

  // a staff phone: an error and a failed task are kept, then sent once as one record each, with who, where and the device
  let p = await L.open(b, '#/prep', { wait: 1500 });
  ok(await p.evaluate(() => !!(window.LK_ERR && window.LK_ERR.API === 1)), 'the error catcher is on every page');
  await thrown(p, 'Test boom 12 in the oven');
  await p.evaluate(() => { Promise.reject(new Error('Test lost 3 sends')); });
  await L.settle(p, 200);
  ok(await p.evaluate(() => window.LK_ERR.pending()) === 2, 'an error and a failed task wait on the phone');
  await flush(p);
  let list = await errors(p);
  const boom = list.find(x => x.kind === 'error'), lost = list.find(x => x.kind === 'promise');
  ok(list.length === 2 && boom && lost, 'both are sent: one record each (' + list.map(x => x.kind + ' ' + x.msg).join(' | ') + ')');
  ok(boom && boom.id === today + '_' + boom.fp && /^[a-f0-9]{12}$/.test(boom.fp) && boom.day === today, 'the record is named by the day and a fingerprint');
  ok(boom && boom.n === 1 && boom.msg === 'Test boom 12 in the oven' && boom.page === '#/prep' && boom.by === 'sam' && boom.role && boom.dev && boom.done === false, 'it says what, where, who sent it and on what device (' + JSON.stringify(boom) + ')');
  ok(lost && lost.msg === 'Test lost 3 sends', 'a failed task keeps its message');

  // the same error again (its numbers differ) joins its group, and repeats go at most every 10 minutes
  await thrown(p, 'Test boom 13 in the oven'); await thrown(p, 'Test boom 14 in the oven');
  await flush(p);
  list = await errors(p);
  ok(list.length === 2 && list.find(x => x.kind === 'error').n === 1, 'repeats wait their 10 minutes: nothing more is written yet');
  await p.clock.fastForward(601000);
  await flush(p);
  list = await errors(p);
  ok(list.length === 2 && list.find(x => x.kind === 'error').n === 3, 'after 10 minutes the repeats are added to the same record (n ' + (list.find(x => x.kind === 'error') || {}).n + ')');

  // the daily limit: at most 15 different errors a day from one phone
  for (let i = 0; i < 20; i++) await p.evaluate(m => { window.dispatchEvent(new ErrorEvent('error', { message: m, filename: location.href.replace(/#.*$/, '') + 'js/prep.js', lineno: 1, colno: 1 })); }, 'Test distinct ' + String.fromCharCode(65 + i));
  const stats = await p.evaluate(() => window.LK_ERR.stats());
  ok(stats.made === 15 && stats.dropped === 7, 'at most 15 different errors a day are kept (' + JSON.stringify(stats) + ')');
  // an app event: a sign-out is on the log, with who
  await p.evaluate(() => window.LK_ERR.event('Signed out', 'Sam (staff). Tapped Sign out.'));
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('lk.errlog')).list && Object.values(JSON.parse(localStorage.getItem('lk.errlog')).list).some(x => x.kind === 'event' && x.msg === 'Signed out' && /Tapped Sign out/.test(x.stack))), 'an event is kept with its detail');
  // with no signal, an error record waiting to send is not work the person has not sent: Sign out and the strip ignore it
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await p.clock.fastForward(601000);
  await flush(p);
  ok(await p.evaluate(() => !window.LK_PREP.unsent()), 'an error record on its way is not on the Not sent strip');
  await p.context().close();

  // a phone with nobody signed in keeps its errors, and writes nothing
  p = await L.open(b, '#/prep', { who: '', wait: 1500 });
  await thrown(p, 'Test boom before sign in');
  await flush(p);
  ok((await errors(p)).length === 0 && await p.evaluate(() => window.LK_ERR.pending()) >= 1, 'with nobody signed in, the error waits on the phone and nothing is written');
  await p.context().close();

  // the admin's Error log: grouped, open first, with Mark fixed and Open again
  const extra = {
    [fsKey(['errors', yesterday + '_aaaaaaaaaaaa'])]: rec(yesterday, 'aaaaaaaaaaaa', { n: 3, last: L.NOW - 86400000, dev: 'Android Chrome 131' }),
    [fsKey(['errors', today + '_aaaaaaaaaaaa'])]: rec(today, 'aaaaaaaaaaaa', { n: 2 }),
    [fsKey(['errors', today + '_bbbbbbbbbbbb'])]: rec(today, 'bbbbbbbbbbbb', { kind: 'event', msg: 'Lock screen: idle', src: '', stack: 'Ann (staff). Shared device. Last used 12 min ago. Page #/orders', n: 2, by: 'ann' }),
    [fsKey(['errors', yesterday + '_cccccccccccc'])]: rec(yesterday, 'cccccccccccc', { msg: 'Fixed thing', done: true, doneAt: L.NOW - 3600000, doneBy: 'sam' }),
    [fsKey(['errors', yesterday + '_dddddddddddd'])]: rec(yesterday, 'dddddddddddd', { msg: 'Back again', done: true, doneAt: L.NOW - 80000000, doneBy: 'sam' }),
    [fsKey(['errors', today + '_dddddddddddd'])]: rec(today, 'dddddddddddd', { msg: 'Back again' }),
    [fsKey(['errors', today + '_eeeeeeeeeeee'])]: rec(today, 'eeeeeeeeeeee', { msg: 'Hostile ' + P, src: 'src ' + P, stack: 'stack ' + P, page: 'page ' + P, dev: 'dev ' + P, role: 'staff' })
  };
  for (const width of [360, 1280]) {
    p = await L.open(b, '#/admin', { admin: true, who: '', width, height: 900, extra, adminPage: 'errors', wait: 1600 });
    await L.waitFor(p, () => document.querySelectorAll('.el-log .el-row').length > 0, null, 10000).catch(() => {});
    ok(await p.evaluate(() => LK_PREP.state.atab === 'errors' && LK_PREP.adminWhere('errors') === 'Admin, Kitchen setup, Error log'), width + ': the Error log is in Kitchen setup');
    const rows = await p.$$eval('.el-row', els => els.map(e => ({ fp: e.getAttribute('data-fp'), text: e.textContent })));
    ok(rows.length === 4 && !rows.some(r => r.fp === 'cccccccccccc'), width + ': Open shows the four open groups, not the fixed one (' + rows.map(r => r.fp).join(' ') + ')');
    const a = rows.find(r => r.fp === 'aaaaaaaaaaaa') || { text: '' };
    ok(/Seen 5 times on 2 days/.test(a.text) && /Android Chrome 131/.test(a.text) && /iPhone Safari 18 app/.test(a.text), width + ': one row adds up the same error over days and devices');
    ok(/Came back after it was marked fixed/.test((rows.find(r => r.fp === 'dddddddddddd') || {}).text || ''), width + ': an error that happened again after its fix says so');
    ok(await p.evaluate(() => !document.querySelector('#pwn') && !window.__pwn && !document.querySelector('[data-pwn]')), width + ': what a phone sent is shown as plain text');
    await L.choose(p, '[data-p="lv-f"][data-lv="el-groups"][data-v="events"]'); await L.settle(p, 250);   // the filter chips sit behind a picker on the page
    ok(await p.$$eval('.el-row', els => els.map(e => e.getAttribute('data-fp')).join(' ')) === 'bbbbbbbbbbbb', width + ': Events shows the lock screen only');
    await L.choose(p, '[data-p="lv-f"][data-lv="el-groups"][data-v="open"]'); await L.settle(p, 250);
    if (width === 360) {
      await p.click('.el-row[data-fp="aaaaaaaaaaaa"] [data-el="fixed"]');
      await L.waitFor(p, () => /Marked fixed: TypeError: boom/.test((document.querySelector('.el-status') || {}).textContent || ''), null, 5000).catch(() => {});
      const s = await p.evaluate(() => window.__fake.dump());
      const recs = Object.entries(s).filter(([k]) => /\/errors\/\d{4}-\d{2}-\d{2}_aaaaaaaaaaaa$/.test(k)).map(([, v]) => v);
      ok(recs.length === 2 && recs.every(v => v.done === true && v.doneAt > 0 && v.doneBy), 'Mark fixed marks every record of that error');
      ok(/Marked fixed: TypeError: boom/.test(await L.txt(p, '.el-status')), 'Mark fixed says what it marked');
      await L.choose(p, '[data-p="lv-f"][data-lv="el-groups"][data-v="fixed"]'); await L.settle(p, 250);
      ok(await p.$$eval('.el-row', els => els.map(e => e.getAttribute('data-fp')).sort().join(' ')) === 'aaaaaaaaaaaa cccccccccccc', 'Fixed shows what was marked fixed');
      await p.click('.el-row[data-fp="cccccccccccc"] [data-el="reopen"]');
      await L.waitFor(p, () => /Open again: Fixed thing/.test((document.querySelector('.el-status') || {}).textContent || ''), null, 5000).catch(() => {});
      const c = (await p.evaluate(() => window.__fake.dump()))[fsKey(['errors', yesterday + '_cccccccccccc'])];
      ok(c && c.done === false && c.doneAt === 0 && c.doneBy === '', 'Open again clears the fix (' + JSON.stringify(c && { done: c.done, doneAt: c.doneAt }) + ')');
      // a refused save says so and changes nothing on screen
      await L.choose(p, '[data-p="lv-f"][data-lv="el-groups"][data-v="open"]'); await L.settle(p, 250);
      await p.evaluate(() => { window.__fake.deny = /\/errors\//; });
      await p.click('.el-row[data-fp="bbbbbbbbbbbb"] [data-el="fixed"]');
      await L.waitFor(p, () => /Not saved/.test((document.querySelector('.el-status') || {}).textContent || ''), null, 5000).catch(() => {});
      ok(/Not saved\. Lock screen: idle is as it was/.test(await L.txt(p, '.el-status')) && await p.locator('.el-row[data-fp="bbbbbbbbbbbb"] [data-el="fixed"]').count() === 1, 'a refused Mark fixed says so and the row stays open');
      await p.evaluate(() => { window.__fake.deny = null; });
    }
    ok(!(await L.overflow(p)), width + ': no sideways scroll');
    ok(p.errors.length === 0, width + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // the staff never see the Error log: the rules keep the records to the admin, and no staff page links to it
  p = await L.open(b, '#/prep', { wait: 1200 });
  ok(await p.evaluate(() => !document.querySelector('.el-log')), 'staff pages have no Error log');
  await p.context().close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
