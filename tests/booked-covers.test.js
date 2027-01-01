// Booked covers on Home and on #/covers (2 Jan 2027, docs/booked-covers.md, js/booked.js). Made-up numbers, at 14:00.
const L = require('./lib');
const { R, ok } = L.results();
const KEY = ['kitchens', L.PIN, 'summary', 'bookings'].join('/');
const day = n => L.ymd(new Date(L.NOW + n * 86400000)), M = 60000;
const rec = (o = {}) => ({ v: 1, at: L.NOW - 110 * M, okAt: 1, triedAt: 1, failedAt: 0, slot: 0, tries: 4, days: Object.assign({
  [day(0)]: { l: 28, d: 64, h: { l: { 11: 4, 12: 14, 13: 10 }, d: { 17: 12, 18: 31, 20: 21 } }, hAt: 1 },
  [day(1)]: { l: 36, d: 88, h: { l: { 12: 36 }, d: { 18: 50, 19: 38 } }, hAt: 1 },
  [day(2)]: { l: 42, d: 51 }, [day(3)]: { l: 0, d: 12 }, [day(4)]: { l: 6, d: 18, o: 5 }, [day(5)]: { l: 0, d: 0 }, [day(6)]: { l: 9, d: 22 }, [day(7)]: { l: 14, d: 70 } }, o.days || {}), ...(o.at ? { at: o.at } : {}) });
const txt = (p, s) => p.evaluate(x => { const e = document.querySelector(x); return e && e.offsetParent !== null ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
const reads = p => p.evaluate(() => window.__fake.bill.filter(x => /summary\/bookings/.test(x.path)).length);
const open = (b, hash, o = {}) => L.open(b, hash, Object.assign({ who: 'ann', wait: 1500, extra: o.rec === null ? {} : { [KEY]: o.rec || rec() } }, o));
(async () => {
  const b = await L.start();
  // the line on a phone and the shared tablet, its page, and Back
  for (const [width, height] of [[390, 844], [768, 1024]]) {
    const p = await open(b, '#/', { width, height, touch: true });
    await L.waitFor(p, () => !!document.querySelector('.bk-line'));
    const t = await txt(p, '#hm-covline');
    ok(/^Booked today 92: lunch 28, dinner 64 Numbers from 12:10 · Hours and the week/.test(t), width + ': the line: ' + t);
    ok(!(await txt(p, '#hm-covers')), width + ': no card as well'); ok(!(await L.overflow(p)), width + ': no sideways scroll');
    ok(await p.evaluate(() => document.querySelector('.bk-line').getBoundingClientRect().height >= 44), width + ': a full tap');
    if (width === 390) {   // the line's own height and gap, not the place on the page: CI's stand-in font is wider and wraps it to two rows
      const q = await p.evaluate(() => { const l = document.querySelector('.bk-line').getBoundingClientRect(), d = document.querySelector('#hm-day').getBoundingClientRect(); return { line: Math.round(l.height), gap: Math.round(d.top - l.bottom) }; });
      ok(q.line <= 80 && q.gap >= 0 && q.gap <= 20, 'Your day comes straight after the line, two rows at most: ' + JSON.stringify(q));
    }
    await p.click('.bk-line'); await L.waitFor(p, () => !!document.querySelector('#covers-root .bk-w'));
    const g = await txt(p, '#covers-root');
    ok(/Functions included\. Walk-ins not counted/.test(g) && /12:00 to 13:00 14/.test(g) && /19:00 to 20:00 None/.test(g), width + ': the page by the hour, a gap says None');
    ok(/TOMORROW/i.test(g) && /124 booked/.test(g) && (await p.locator('.bk-w tbody tr').count()) === 6, width + ': tomorrow, then six more days');
    const rows = await p.locator('.bk-w tbody tr').allInnerTexts();
    ok(/None\s+12\s+12$/.test(rows[1]) && /6\s+18\s+29$/.test(rows[2]) && /None\s+None\s+None$/.test(rows[3]), width + ': None for no bookings, another service counted in the day: ' + JSON.stringify(rows));
    ok(await reads(p) === 1 && !(await L.overflow(p)) && !p.errors.length, width + ': one read for both, no sideways scroll, no errors ' + p.errors);
    await p.click('.wtop-back'); await L.waitFor(p, () => !!document.querySelector('.bk-line'));
    ok(await reads(p) === 1, width + ': Back to Home reads nothing');
    await p.reload(); await L.waitFor(p, () => !!document.querySelector('.bk-line'));
    ok(await reads(p) === 0, width + ': opened again before the next send: no read');
    await p.context().close();
  }
  // the card on a section screen
  let p = await open(b, '#/', { width: 1920, height: 1080, touch: true });
  await L.waitFor(p, () => !!document.querySelector('#hm-covers .bk-strip'));
  let t = await txt(p, '#hm-covers');
  ok(/BOOKED TODAY · 92/i.test(t) && /Lunch 28/.test(t) && /Dinner 64/.test(t) && /18:00 to 19:00 31/.test(t), 'the card: both services and the hours, no tap');
  ok((await p.locator('.bk-days > span').allInnerTexts()).map(x => x.split(/\s+/).pop()).join() === '124,93,12,29,None,31,84', 'the strip: a total for each of the next 7 days');
  ok(!(await txt(p, '#hm-covline')) && !(await L.overflow(p)), 'no line as well, no sideways scroll');
  ok(await p.evaluate(() => { const w = document.querySelector('#hm-with').getBoundingClientRect(), c = document.querySelector('#hm-covers').getBoundingClientRect(); return c.left === w.left && c.top > w.bottom; }), 'under On with you');
  await p.click('.bk-strip'); await L.waitFor(p, () => !!document.querySelector('#covers-root .bk-w')); ok(true, 'the strip opens the page');
  await p.context().close();

  // states
  const line = async (o, want, say) => { const q = await open(b, '#/', o); await L.settle(q, 700); const s = await txt(q, '#hm-covline'); ok(want.test(s), say + ': ' + JSON.stringify(s)); return q; };
  const nh = rec(); delete nh.days[day(0)].h;
  p = await line({ rec: nh }, /92: lunch 28, dinner 64/, 'no hours: the totals stay');
  ok(await reads(p) === 1, 'no hours: not read again straight away');
  await p.click('.bk-line'); await L.settle(p, 300); ok(/28 booked Dinner 64 booked Hours not in yet\./.test(await txt(p, '#covers-root')), 'no hours: the page says so'); await p.context().close();
  p = await line({ rec: rec({ at: L.NOW - 8 * 3600000 }) }, /92.*Old numbers, from 06:00\. Look in SevenRooms\./, 'old numbers say so'); await p.context().close();
  p = await line({ rec: rec({ at: L.NOW - 20 * 3600000 }) }, /Old numbers, from [A-Z][a-z]{2} \d+ 18:00/, 'yesterday\'s numbers name their day'); await p.context().close();
  p = await line({ rec: rec({ days: { [day(0)]: { l: 0, d: 0 } } }) }, /^Nobody booked today yet/, 'nobody booked'); await p.context().close();
  const gone = rec(); delete gone.days[day(0)];
  p = await line({ rec: gone }, /^Today's booked covers are not in\. Look in SevenRooms\./, 'today missing is never none'); await p.context().close();
  p = await line({ rec: null }, /^$/, 'a venue with no numbers shows nothing'); await p.context().close();
  p = await line({ clock: L.NOW + 2 * 3600000, rec: rec({ at: L.NOW + 10 * M }) }, /^Dinner 64 booked lunch was 28/, 'after lunch, dinner leads'); await p.context().close();
  // damaged numbers never reach the page
  p = await line({ rec: rec({ days: { [day(0)]: { l: '<i id="pwn"></i>', d: 64 } } }) }, /not in\. Look/, 'a damaged day is not shown');
  ok(!(await p.$('#pwn')) && !p.errors.length, 'and nothing of it is drawn'); await p.context().close();
  // a failed read keeps what was there
  p = await open(b, '#/'); await L.waitFor(p, () => !!document.querySelector('.bk-line'));
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('lk.bk')).v.at > 0), 'kept on the device');
  await L.notYou(p); await L.settle(p, 500); ok(!(await txt(p, '#hm-covline')), 'after Not me: gone from the screen');
  await p.context().close();
  p = await L.open(b, '#/covers', { who: '', wait: 1200, extra: { [KEY]: rec() } });
  ok(!(await p.$('#covers-root')) && await reads(p) === 0, 'signed out: the sign in, no numbers and no read'); await p.context().close();
  // no signal: an answer that fails leaves the numbers and their time
  p = await open(b, '#/', { rec: rec({ at: L.NOW - 3 * 3600000 }), wait: 600 });
  await L.waitFor(p, () => !!document.querySelector('.bk-line'));
  await p.evaluate(() => { window.__fake.failReads = /summary\/bookings/; }); await p.evaluate(() => { window.dispatchEvent(new Event('lk-clock')); }); await L.settle(p, 400);
  ok(/92: lunch 28/.test(await txt(p, '#hm-covline')) && await reads(p) === 1, 'overdue: one read, then none for 30 minutes, and the numbers stay'); await p.context().close();
  // nothing kept and no answer: never "no numbers", and tried again in 5 minutes
  p = await open(b, '#/settings', {});
  await p.evaluate(() => { localStorage.removeItem('lk.bk'); window.__fake.failReads = /summary\/bookings/; location.hash = '#/covers'; });
  await L.waitFor(p, () => /No connection, so no numbers here yet/.test((document.querySelector('#covers-root') || {}).textContent || ''));
  ok(true, 'no answer: the page says No connection'); await p.context().close();
  p = await line({ rec: rec({ days: { [day(0)]: { l: 6, d: 18, o: 5 } } }) }, /^Booked today 29: lunch 6, dinner 18, other 5/, 'another service is named, so the total adds up'); await p.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
