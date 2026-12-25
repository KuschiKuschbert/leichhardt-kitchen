/*
  The error log keeps fixed words (docs/error-log.md, Fixed words). A browser error with a made-up text of its own
  really happens on a made-up device first; the record that device kept is then opened in the admin's Error log,
  and the card is the picture.
    cd tests && npm run prove -- log-fixed-words
*/
module.exports = {
  title: 'The Error log keeps fixed words',
  asked: 'The Error log says what kind of error it was and where in the code, in fixed words only.',
  async run(P) {
    const { L, b } = P;
    // a script of the book's own folder that reads a note it cannot read: the browser puts the note's words in its error
    let p = await L.open(b, '#/prep', { who: 'sam', wait: 1200 });
    await p.route(u => /\/js\/zz-fault\.js/.test(String(u.href || u)), r => r.fulfill({ status: 200, contentType: 'application/javascript',
      body: 'function readNote() { JSON.parse("Pavlova for Samwise"); }\nreadNote();' }));
    await p.evaluate(() => new Promise(res => { const s = document.createElement('script'); s.src = 'js/zz-fault.js'; s.onload = s.onerror = () => setTimeout(res, 50); document.head.appendChild(s); }));
    const made = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).filter(x => x.kind === 'error'));
    await p.context().close();
    if (made.length !== 1) throw new Error('The device must keep one record, it kept ' + made.length);

    const x = made[0], extra = {};
    extra[['kitchens', L.PIN, 'errors', x.day + '_' + x.fp].join('/')] = { day: x.day, fp: x.fp, kind: x.kind, msg: x.msg, src: x.src, stack: x.stack, page: x.page, n: x.n, last: x.last,
      by: 'sam', role: 'staff', dev: 'iPad Safari 18', ver: '2026-12-25 10:00', done: false, doneAt: 0, doneBy: '' };
    p = await L.open(b, '#/admin', { admin: true, who: '', width: 390, height: 1300, extra, adminPage: 'errors', wait: 1600 });
    let text = '';
    await P.step('A made-up browser error', p, async () => {
      await L.waitFor(p, () => !!document.querySelector('.el-row .el-detail summary'), null, 10000);
      await p.click('.el-row .el-detail summary');
      text = await p.$eval('.el-row', e => e.innerText);
      await p.$eval('.el-row', e => e.scrollIntoView({ block: 'center' }));   // clear of the tab bar
    }, { el: '.el-row' });
    await p.context().close();
    P.ok(/SyntaxError: not valid JSON/.test(text), 'The card says what kind of error it was, in fixed words');
    P.ok(!!text && !/pavlova|samwise/i.test(text), 'The browser\'s own text is not on the card');
    P.ok(/readNote\s*\(\S*js\/zz-fault\.js:1:\d+\)/.test(text), 'It still says where in the code: the function, the file and the line');
  }
};
