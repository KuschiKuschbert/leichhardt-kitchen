// Booked covers on Home and on their own page (head chef, 2 Jan 2027, docs/booked-covers.md). Made-up numbers.
// cd tests && npm run prove -- booked-covers
module.exports = {
  title: 'Booked covers for today and the next 7 days, on every phone and section screen',
  asked: 'Show the daily booking totals for today and the next 7 days on every phone, with the day by the hour for lunch and dinner. Build the mix, and show the next 7 days briefly too.',
  async run(P) {
    const { L, b } = P, day = n => L.ymd(new Date(L.NOW + n * 86400000));
    const extra = { [['kitchens', L.PIN, 'summary', 'bookings'].join('/')]: { v: 1, at: L.NOW - 110 * 60000, days: {
      [day(0)]: { l: 28, d: 64, h: { l: { 11: 4, 12: 14, 13: 10 }, d: { 17: 12, 18: 31, 19: 16, 20: 5 } } }, [day(1)]: { l: 36, d: 88, h: { l: { 11: 6, 12: 18, 13: 12 }, d: { 17: 14, 18: 38, 19: 28, 20: 8 } } },
      [day(2)]: { l: 42, d: 51 }, [day(3)]: { l: 0, d: 12 }, [day(4)]: { l: 6, d: 18 }, [day(5)]: { l: 0, d: 0 }, [day(6)]: { l: 9, d: 22 }, [day(7)]: { l: 14, d: 70 } } } };
    const has = (p, s, re) => p.evaluate(([x, r]) => { const e = document.querySelector(x); return !!e && e.offsetParent !== null && new RegExp(r).test(e.innerText.replace(/\s+/g, ' ')); }, [s, re]);
    for (const [width, height] of [[390, 844], [768, 1024]]) {
      const p = await L.open(b, '#/', { who: 'ann', width, height, touch: true, extra, wait: 1800 });
      await P.step('Ann opens Home, ' + width + ' px', p);
      await P.check(width + ' px: Home says 92 booked today, lunch 28, dinner 64', () => has(p, '#hm-covline', 'Booked today 92: lunch 28, dinner 64'));
      await P.step('Taps the line, ' + width + ' px', p, async () => { const a = await p.$('.bk-line'); if (a) await a.click(); await L.settle(p, 500); });
      await P.check(width + ' px: the page shows the day by the hour and the week', async () => await has(p, '#covers-root', '18:00 to 19:00 31') && await has(p, '#covers-root', 'Sun|Mon|Tue') && (await p.locator('.bk-w tbody tr').count()) === 6);
      await P.check(width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
    const p = await L.open(b, '#/', { who: 'ann', width: 1920, height: 1080, touch: true, extra, wait: 1800 });
    await P.step('A section screen: hours open, the next 7 days in a strip', p);
    await P.check('The section screen shows today by the hour with no tap', () => has(p, '#hm-covers', '18:00 to 19:00 31'));
    await P.check('And a total for each of the next 7 days', async () => (await p.locator('.bk-days > span').count()) === 7 && await has(p, '#hm-covers', '124'));
    await p.context().close();
  }
};
