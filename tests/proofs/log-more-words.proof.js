/*
  The error log knows more faults by name (docs/error-log.md, Fixed words). Three made-up faults happen on a made-up
  device first: the phone's own database goes away, a supplier page's error with its code, and the 04:00 refresh. What
  that device kept is then opened in the admin's Error log, and the cards are the pictures.
    cd tests && npm run prove -- log-more-words
*/
module.exports = {
  title: 'The Error log knows more faults by name',
  asked: 'A phone or iPad that loses its own database shows by name in the Error log.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/prep', { who: 'sam', wait: 1200 });
    await p.evaluate(() => { localStorage.removeItem('lk.errlog'); localStorage.removeItem('lk.err.opens'); LK_ERR.why('the 04:00 refresh'); });
    await p.reload(); await L.settle(p, 1000);
    await p.evaluate(() => {
      const no = reason => window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason }));
      no(new DOMException('Connection to Indexed Database server lost. Refresh the page to try again', 'UnknownError'));
      no(Object.assign(new Error('Made-up supplier words'), { code: 'cutoff-conflict', stack: '' }));
    });
    const made = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).filter(x => x.kind === 'promise' || /^Book reloaded/.test(x.msg)));
    await p.context().close();
    const extra = {};
    made.forEach((x, i) => { extra[['kitchens', L.PIN, 'errors', x.day + '_' + x.fp].join('/')] = { day: x.day, fp: x.fp, kind: x.kind, msg: x.msg, src: x.src, stack: x.stack, page: x.page, n: x.n, last: x.last - i * 60000,
      by: 'sam', role: 'staff', dev: 'iPad Safari 18', ver: '2026-12-25 10:00', done: false, doneAt: 0, doneBy: '' }; });
    p = await L.open(b, '#/admin', { admin: true, who: '', width: 390, height: 1500, extra, adminPage: 'errors', wait: 1600 });
    let cards = [];
    await P.step('Three made-up faults: a lost database, a supplier page, the 04:00 refresh', p, async () => {
      await L.waitFor(p, () => !!document.querySelector('.el-row'), null, 10000);
      cards = await p.$$eval('.el-row', l => l.map(e => e.innerText));
      await p.$eval('.el-row', e => e.scrollIntoView({ block: 'start' }));
    });
    await p.context().close();
    P.ok(cards.some(t => /UnknownError: IndexedDB server lost/.test(t)), 'A database that went away says so, with its type');
    P.ok(cards.some(t => /\(cutoff-conflict\)/.test(t)), 'A supplier page\'s error keeps its code');
    P.ok(cards.some(t => /Book reloaded by itself: the 04:00 refresh/.test(t) && /Pages: #\/prep/.test(t)), 'A reload says which kind of page it was on');
    P.ok(cards.length > 0 && !cards.some(t => /made-up|refresh the page/i.test(t)), 'The error\'s own text is still not on the cards');
  }
};
