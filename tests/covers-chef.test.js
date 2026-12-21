// Lunch and dinner covers for the head chef (step 2 of each cook's line from the covers, 13 Dec 2026,
// docs/cover-stats-options/brief.md, Chosen; js/cover-chef.js). The admin Inbox and the head chef's Today at a glance show
// last night's numbers from KBSnap, a record held for the head chef's look, the switch for the team's morning lines
// (off until 14 full days in a row), and the last 7 days with a Change on each. Sous chefs and staff see none of it.
// Example data only.
const L = require('./lib');
const { R, ok } = L.results();
const path = (...p) => ['kitchens', L.PIN, ...p].join('/');
const DAY = 86400000, ymd = i => L.ymd(new Date(L.NOW - i * DAY));
const svc = (i, k, f, at) => ({ i, k, f, at });
const days = {};
for (let i = 20; i >= 1; i--) days[ymd(i)] = { l: svc(100 + i, 10, 18, '15:45'), d: svc(200 + i, 14, 22, '21:15'), pc: 'TESTPC1', got: L.NOW - i * DAY };
days[ymd(3)].d = null;                                     // three nights ago dinner was not read: that day still counts
const y = ymd(1), held = ymd(2);
const extra = (fixes, many, mail) => {
  const d = JSON.parse(JSON.stringify(days));
  if (!many) for (let i = 6; i <= 20; i++) delete d[ymd(i)];   // 5 days of numbers so far
  return {
    [path('kbsnap', 'days')]: { v: 1, okAt: L.NOW - 5 * 3600000, failedAt: 0, days: d, ...(mail || {}) },
    [path('kbsnap', 'team')]: { v: 1, day: L.ymd(new Date(L.NOW)), y: { day: y, i: 302, rec: null }, held: [{ day: held, i: 610, best: 420 }] },
    ...(fixes ? { [path('kbsnap', 'fixes')]: fixes } : {})
  };
};
const card = p => L.waitFor(p, () => { const c = document.querySelector('.cov'); return c && !/Loading/.test(c.textContent); }, null, 10000);
const text = p => p.evaluate(() => (document.querySelector('.cov') || {}).textContent.replace(/\s+/g, ' ').trim());
const fixesWrites = p => p.evaluate(() => window.__fake.writes.flat().filter(x => /\/kbsnap\//.test(x.path)).map(x => ({ path: x.path, data: x.data })));

(async () => {
  const b = await L.start();
  for (const width of [390, 1280]) {
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }), wait: 1600 });
    await card(p).catch(() => {});
    const t = await text(p);
    ok(/Lunch and dinner covers/.test(t) && new RegExp(L.ymd(new Date(L.NOW - DAY)).slice(8) * 1 + '').test(t) && /302 meals\. Lunch 101 meals, kitchen 10 min, front of house 18 min\. Dinner 201 meals, kitchen 14 min, front of house 22 min\./.test(t), width + ': the Inbox says last night\'s covers in words (' + t.slice(0, 160) + ')');
    ok(/Held for your look: .*610 meals is a third more than the best so far \(420\)\. The team sees it only once you say it is right\./.test(t), width + ': a held record waits for the head chef');
    ok(/The team's morning lines are off/.test(t) && /5 days of numbers so far/.test(t) && await p.locator('[data-cov="on"]').isDisabled(), width + ': the lines stay off until 14 days have numbers (5 so far, a day with only lunch counts)');
    ok(!/Could not read KBSnap's email/.test(t) && !(await p.$('.cov-mail')), width + ': a good night shows no mail line');
    ok(await L.overflow(p) === 0 || !(await L.overflow(p)), width + ': no sideways scroll');
    const reads = await p.evaluate(() => window.__fake.bill.filter(x => /\/kbsnap\//.test(x.path)).length);
    ok(reads === 3, width + ': 3 reads for the card (' + reads + ')');
    if (width === 1280) {
      // Change a day in the fold
      await p.click('.cov-fold summary');
      await p.click('[data-cov="edit"][data-day="' + y + '"]');
      await p.fill('[data-cov-in="li"]', '140');
      await p.fill('[data-cov-in="dk"]', '');
      await p.click('.cov-edit [type="submit"]');
      await L.waitFor(p, () => /Saved:/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
      let w = await fixesWrites(p);
      const fx = w.length && w[w.length - 1].data;
      ok(w.length === 1 && /kbsnap\/fixes$/.test(w[0].path) && fx.v === 3 && fx.days[y].l.i === 140 && fx.days[y].d.k === null && fx.days[y].d.i === 201 && fx.teamOn === false,
        'Change: one save of kbsnap/fixes, v one up, the fixed lunch, an emptied time kept as unknown, never 0 (' + JSON.stringify(fx && fx.days && fx.days[y]) + ')');
      ok(/Saved: .* 341 meals\. The team's lines use it from tomorrow morning\./.test(await text(p)) && /Changed by you/.test(await text(p)), 'Change: the answer names the day and the new total, and the line says it was changed');
      // release the held record
      await p.click('[data-cov="release"]');
      await L.waitFor(p, () => /tomorrow morning/.test((document.querySelector('.cov-say') || {}).textContent || '') && !document.querySelector('[data-cov="release"]'), null, 5000).catch(() => {});
      w = await fixesWrites(p);
      ok(w.length === 2 && w[1].data.v === 4 && typeof w[1].data.release[held] === 'number' && w[1].data.days[y].l.i === 140, 'It is right, show the team: saved as a release, the earlier fix kept');
      ok(!(await text(p)).includes('Held for your look'), 'the held record leaves the card once released');
      // what is typed survives a redraw of the page; Cancel leaves nothing saved
      await p.click('[data-cov="edit"][data-day="' + y + '"]');
      await p.fill('[data-cov-in="li"]', '155');
      await p.click('[data-cov="refresh"]');   // the card draws Loading, then itself again
      await card(p).catch(() => {});
      ok(await p.inputValue('[data-cov-in="li"]').catch(() => '') === '155' && await p.evaluate(() => document.querySelector('.cov-fold').open), 'Change: a redraw keeps what was typed and the open fold');
      // minutes with no meals are refused in words
      await p.fill('[data-cov-in="li"]', '');
      await p.click('.cov-edit [type="submit"]');
      ok(/type the meals for a service with times/.test(await text(p)) && (await fixesWrites(p)).length === 2, 'Change: times with no meals are refused in words, nothing saved');
      await p.click('[data-cov="cancel"]');
      // a save from an old copy is refused, in words
      await p.evaluate(k => window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { v: 99 })), path('kbsnap', 'fixes'));
      await p.click('[data-cov="edit"][data-day="' + y + '"]');
      await p.fill('[data-cov-in="li"]', '150');
      await p.click('.cov-edit [type="submit"]');
      await L.waitFor(p, () => /Not saved/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
      ok(/changed on another device\. Tap Refresh/.test(await text(p)) && (await fixesWrites(p)).length === 2, 'a save from an old copy is refused in words, nothing written');
      await p.close();
    } else await p.close();
  }
  // the night job could not read the mailbox (failedAt later than okAt): last night's day never came in, as on the real
  // job (a failed read keeps the days it had and adds none). One line names the newest day with numbers, and that day shows.
  const failedDays = JSON.parse(JSON.stringify(days));
  for (const i of [1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) delete failedDays[ymd(i)];
  const day2 = L.ymd(new Date(L.NOW - 2 * DAY)).slice(8) * 1;
  for (const width of [390, 1280]) {
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, false, { okAt: L.NOW - 30 * 3600000, failedAt: L.NOW - 2 * 3600000, days: failedDays }), wait: 1600 });
    await card(p).catch(() => {});
    const line = await p.evaluate(() => { const e = document.querySelector('.cov .cov-mail'); return e ? e.textContent : ''; });
    ok(/^Could not read KBSnap's email last night\. The numbers below are from [^.]*\.$/.test(line) && new RegExp('\\b' + day2 + '\\b').test(line), width + ': the card says the email could not be read, naming the newest day with numbers (' + line + ')');
    const top = await p.evaluate(() => { const e = document.querySelector('.cov .cov-y'); return e ? e.textContent : ''; });
    ok(new RegExp('\\b' + day2 + '\\b').test(top) && /304 meals\. Lunch 102 meals/.test(top), width + ': that day\'s numbers show under the line, not an empty last night (' + top + ')');
    ok(!(await L.overflow(p)), width + ': no sideways scroll');
    await p.close();
  }
  {
    // a failure older than the last good read shows nothing
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, false, { okAt: L.NOW - 2 * 3600000, failedAt: L.NOW - 30 * 3600000 }), wait: 1600 });
    await card(p).catch(() => {});
    ok(!(await p.$('.cov-mail')), 'a failure older than the last good read shows no line');
    await p.close();
  }
  {
    // the mailbox has never been read: one line says so, not two
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 390, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, false, { okAt: 0, failedAt: L.NOW - 2 * 3600000, days: {} }), wait: 1600 });
    await card(p).catch(() => {});
    const t = await text(p);
    ok(/Could not read KBSnap's email last night\. Nothing has come in yet\./.test(t) && !/None have come in yet/.test(t), 'no numbers yet and the email could not be read: one line says so (' + t.slice(0, 160) + ')');
    await p.close();
  }
  // 14 full days in a row: the head chef can turn the lines on, from their own Today at a glance
  {
    const p = await L.open(b, '#/chef', { who: 'head', admin: true, adminPage: '', width: 390, height: 900, extra: extra({ v: 7, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, true), wait: 1600 });
    await card(p).catch(() => {});
    ok(/20 days of numbers so far/.test(await text(p)) && !(await p.locator('[data-cov="on"]').isDisabled()), 'head chef: Turn on is ready after 14 days of numbers');
    await p.click('[data-cov="on"]');
    await L.waitFor(p, () => /lines start tomorrow morning/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
    const w = await fixesWrites(p);
    ok(w.length === 1 && w[0].data.teamOn === true && w[0].data.v === 8, 'head chef: the lines turned on, v one up');
    ok(/The team's morning lines are on/.test(await text(p)), 'head chef: the card says they are on, with Turn them off');
    await p.close();
  }
  // Fix from tomorrow (owner, 14 Dec 2026): with the lines on, lowering last night says today's lines keep the old number
  {
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra: extra({ v: 7, teamOn: true, days: {}, release: {}, at: 1, by: 'head' }, true), wait: 1600 });
    await card(p).catch(() => {});
    await p.click('.cov-fold summary');
    await p.click('[data-cov="edit"][data-day="' + y + '"]');
    await p.fill('[data-cov-in="di"]', '150');
    await p.click('.cov-edit [type="submit"]');
    await L.waitFor(p, () => /Saved:/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
    ok(/Today's lines already went out with the old number\. Tomorrow's use yours\./.test(await text(p)), 'lines on, last night lowered: the card says today\'s lines keep the old number until tomorrow');
    await p.close();
  }
  // a failed save says so and keeps the card as it was
  {
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra: extra({ v: 7, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, true), wait: 1600 });
    await card(p).catch(() => {});
    await p.evaluate(() => { window.__fake.deny = /kbsnap\/fixes/; });
    await p.click('[data-cov="on"]');
    await L.waitFor(p, () => /Not saved/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
    ok(/Not saved: only the head chef, on their own PIN, can change the covers\./.test(await text(p)) && /lines are off/.test(await text(p)), 'a save the rules refuse says so in words and the lines stay off');
    await p.close();
  }
  // KBSnap 2.12: two screens at the venue sent the report (the night job names them in days[d].two). The top line names
  // the newest such day, how many days this week, and the fix on the extra screen; a name that is not plain words is
  // dropped, never drawn. One screen: no line (every other case above).
  for (const width of [390, 1280]) {
    const twoDays = JSON.parse(JSON.stringify(days));
    twoDays[ymd(4)].two = ['Kitchen ODM 1', 'Kitchen ODM 2'];
    twoDays[ymd(2)].two = ['Kitchen ODM 1', 'Kitchen ODM 2', '<img src=x onerror=alert(1)>'];
    twoDays[ymd(12)].two = ['Old ODM', 'Kitchen ODM 1'];             // older than a week: not counted
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, true, { days: twoDays }), wait: 1600 });
    await card(p).catch(() => {});
    const line = await p.evaluate(() => { const e = document.querySelector('.cov .cov-two'); return e ? e.textContent : ''; });
    const day = L.ymd(new Date(L.NOW - 2 * DAY)).slice(8) * 1;
    ok(/^Two screens sent the covers report on 2 days this week, the last on [^:]+: Kitchen ODM 1 and Kitchen ODM 2\. Only one should\. On the one that should not send: the KB icon by the clock, Settings, More settings, untick Send the daily report from this screen\.$/.test(line) && new RegExp('\\b' + day + '\\b').test(line),
      width + ': two screens sent: the top line names them, the newest day and the fix (' + line + ')');
    const first = await p.evaluate(() => { const c = document.querySelector('.cov'); const e = c && c.querySelector('.cov-two'); return !!e && !e.previousElementSibling.matches('p, .cov-held'); });
    ok(first, width + ': it is the card\'s top line, above last night\'s numbers');
    ok(!(await p.$('.cov img')) && !(await p.evaluate(() => /onerror/.test(document.querySelector('.cov').innerHTML))), width + ': a name that is not plain words is never drawn');
    ok(!(await L.overflow(p)), width + ': no sideways scroll');
    const reads = await p.evaluate(() => window.__fake.bill.filter(x => /\/kbsnap\//.test(x.path)).length);
    ok(reads === 3, width + ': no new read for the line (' + reads + ')');
    await p.close();
  }
  {
    // one day only: no count of days
    const oneDay = JSON.parse(JSON.stringify(days));
    oneDay[ymd(1)].two = ['ODMPC1', 'ODMPC2'];
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, true, { days: oneDay }), wait: 1600 });
    await card(p).catch(() => {});
    const line = await p.evaluate(() => { const e = document.querySelector('.cov .cov-two'); return e ? e.textContent : ''; });
    ok(/^Two screens sent the covers report on [^:]+: ODMPC1 and ODMPC2\. Only one should\./.test(line) && !/days this week/.test(line), 'one day: the line names it without a count (' + line + ')');
    await p.close();
  }
  {
    // one screen: no line
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra: extra({ v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }, true), wait: 1600 });
    await card(p).catch(() => {});
    ok(!(await p.$('.cov-two')), 'one screen sent each day: no line');
    await p.close();
  }
  // sous chefs and staff: no card, no read
  for (const who of ['sam', 'ann']) {
    const p = await L.open(b, who === 'sam' ? '#/chef' : '#/', { who, width: 390, height: 900, extra: extra(null), wait: 1600 });
    const none = await p.evaluate(() => !document.querySelector('.cov') && !window.__fake.reads.some(x => /\/kbsnap\//.test(x)));
    ok(none, who + ': no covers card and no read of the covers');
    await p.close();
  }
  await b.close();
  L.report(R, 'covers-chef');
})();
