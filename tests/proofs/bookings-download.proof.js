// Bookings on your computer in Settings (owner, 1 Jan 2027, docs/bookings-addon.md).
// cd tests && npm run prove -- bookings-download
module.exports = {
  title: 'Everyone can download the SevenRooms bookings add-on from Settings',
  asked: 'Implement the extension download to the Kitchen Book in the Settings page, downloadable for all.',
  async run(P) {
    const { L, b } = P;
    for (const [who, say, width, height] of [['ann', 'Ann (staff) on a computer', 1280, 900], ['', 'Nobody signed in, on a computer', 1280, 900], ['ann', 'Ann on a phone', 390, 844]]) {
      const p = await L.open(b, '#/settings', { who, width, height, wait: 1500 });
      await P.step(say + ' opens Bookings on your computer', p, async () => {
        const row = await p.$('[data-row="bookings"]');
        if (row) { await L.setRow(p, 'bookings'); await row.evaluate(e => e.scrollIntoView({ block: 'center' })); }
        else await p.evaluate(() => document.querySelector('[data-row="book"]').scrollIntoView({ block: 'center' }));
        await L.settle(p, 300);
      });
      await P.check(say + ': tapping Download gives Bookings Numbers.zip', async () => {
        const a = await p.$('[data-row="bookings"] a[download]');
        if (!a) return false;
        const [d] = await Promise.all([p.waitForEvent('download'), a.click()]);
        return d.suggestedFilename() === 'Bookings Numbers.zip' && require('fs').statSync(await d.path()).size > 20000;
      });
      await P.check(say + ': no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
