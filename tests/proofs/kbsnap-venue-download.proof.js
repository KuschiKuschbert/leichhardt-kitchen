// KBSnap's download names this book's venue (13 Dec 2026, docs/kbsnap-pairing-options/brief.md).
// cd tests && npm run prove -- kbsnap-venue-download
module.exports = {
  title: "Admin's KBSnap download is set for this kitchen",
  asked: 'Each venue\'s book gives its own KBSnap, named for the venue, so a new kitchen PC knows its venue with nothing typed.',
  async run(P) {
    const { L, b } = P;
    for (const width of [1280, 1920]) {
      const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: width === 1920 ? 1080 : 900, wait: 1600 });
      await P.step('The head chef opens Admin, Kitchen setup at ' + width + ' px', p, async () => {
        await L.settle(p, 600);
        await p.click('[data-p="a-group"][data-g="kitchen"]'); await L.settle(p, 400);
        await p.evaluate(() => { const a = document.querySelector('[data-p="covers-download"]'); if (a) a.scrollIntoView({ block: 'center' }); });
        await L.settle(p, 300);
      });
      await P.check(width + ': Download for Windows gives KBSnap-leichhardt.exe', () => p.evaluate(() => {
        const a = document.querySelector('[data-p="covers-download"]');
        return !!a && a.getAttribute('href') === 'https://github.com/KuschiKuschbert/kbsnap-updates/raw/main/KBSnap-leichhardt.exe' && /KBSnap-leichhardt\.exe/.test(a.textContent);
      }));
      await P.check(width + ': the hint says it is already set for this kitchen', () => p.evaluate(() => {
        const a = document.querySelector('[data-p="covers-download"]');
        const h = a && a.parentElement.querySelector('.hint');
        return !!h && /already set for this kitchen/.test(h.textContent);
      }));
      await P.check(width + ': no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
