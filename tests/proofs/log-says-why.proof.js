/*
  The error log says why (docs/error-log.md, Fixed causes). Each thing really happens on a made-up device first; the
  record that device kept is then opened in the admin's Error log, and the card is the picture.
    cd tests && npm run prove -- log-says-why --old d73f0c57
*/
const fs = require('fs');
module.exports = {
  title: 'The Error log says why',
  asked: 'The admin\'s Error log says why a screen locked, what kind of save was refused and what a slow start waited for, in fixed words only.',
  async run(P) {
    const { L, b } = P;
    // the one record of its kind a device kept
    const kept = async (p, msg) => {
      await L.waitFor(p, m => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).some(x => x.msg === m), msg, 8000).catch(() => {});
      const l = await p.evaluate(m => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).filter(x => x.msg === m), msg);
      await p.context().close();
      return l.length === 1 ? l[0] : null;
    };
    // the card, as the admin sees it with "What happened, last time" open
    const card = async (caption, x, by, group) => {
      const extra = {};
      if (x) extra[['kitchens', L.PIN, 'errors', x.day + '_' + x.fp].join('/')] = { day: x.day, fp: x.fp, kind: x.kind, msg: x.msg, src: x.src, stack: x.stack, page: x.page, n: x.n, last: x.last,
        by, role: 'staff', dev: 'iPad Safari 18', ver: '2026-12-25 10:00', done: false, doneAt: 0, doneBy: '' };
      const p = await L.open(b, '#/admin', { admin: true, who: '', width: 390, height: 1300, extra, adminPage: 'errors', wait: 1600 });
      let text = '';
      await P.step(caption, p, async () => {
        await L.waitFor(p, () => !!document.querySelector('.el-log'), null, 10000);
        if (group) { await L.choose(p, '[data-p="lv-f"][data-lv="el-groups"][data-v="' + group + '"]'); await L.settle(p, 250); }
        await p.click('.el-row .el-detail summary');
        text = await p.$eval('.el-row .el-pre', e => e.innerText.trim());
        await p.$eval('.el-row', e => e.scrollIntoView({ block: 'center' }));   // clear of the tab bar
      }, { el: '.el-row' });
      await p.context().close();
      return text;
    };

    // 1. Sam adds a prep line and the save is refused
    let p = await L.open(b, '#/prep', { who: 'sam' });
    await p.evaluate(() => { window.__fake.deny = /\/items\//; });
    await p.click('[data-p="write"]'); await p.fill('#p-text', 'Slice test onions'); await p.press('#p-text', 'Enter');
    let text = await card('A prep line of Sam\'s was refused', await kept(p, 'Health: Save refused'), 'sam', 'events');
    P.ok(text === 'prep line', 'A refused save says what kind it was: prep line');
    P.ok(!!text && !/onions/i.test(text), 'The words of the line are not in the log');

    // 2. Prep waits more than 8 seconds for the kitchen's settings
    const sdk = fs.readFileSync(__dirname + '/../fake/firebase-firestore.js', 'utf8'), del = 'function deliver(s) {';
    if (!sdk.includes(del)) throw new Error('The stand-in must be able to hold an answer');
    p = await L.open(b, '#/recipes', { who: 'sam', fakeSDK: { 'firebase-firestore.js': sdk.replace(del, del + '\n  if (/config\\/main$/.test(s.ref.path.join("/"))) return;') } });
    await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 300);
    for (let i = 0; i < 36; i++) await p.clock.runFor(250);
    text = await card('Prep was slow to open', await kept(p, 'Health: Slow kitchen load'), 'sam', 'events');
    P.ok(text === 'settings', 'A slow start says what it was waiting for: settings');

    // 3. a shared screen locks because the device lost its own sign-in
    p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared' });
    await p.evaluate(async () => { const f = await LK_PREP.book().ready(); await f.au.signOut(f.auth); });
    await L.waitFor(p, () => LK_PREP.state.privacyLocked).catch(() => {});
    P.ok(await p.evaluate(() => LK_PREP.state.privacyLocked && !LK_PREP.privateAccess()), 'The screen locks as before');
    text = await card('A shared screen locked', await kept(p, 'Lock screen: revoked'), 'ann', 'events');
    P.ok(/ Cause: device sign-in lost\.$/.test(text), 'A lock says its cause: device sign-in lost');
  }
};
