// Proof (14 Dec 2026, docs/overnight-checks.md): Settings' Backup row shows the last real backup, from the overnight
// check's record. Made-up records only, on the click-test stand-in. cd tests && npm run prove -- settings-backup-time
const H = 3600000;
const jobs = (L, backup) => {
  const J = (st, x) => Object.assign({ st, last: L.NOW - 10.5 * H, good: L.NOW - 10.5 * H, url: '', step: '' }, x || {});
  return { [['kitchens', L.PIN, 'analysis', 'jobs'].join('/')]: { v: 1, at: L.NOW - 9 * H, jobs: { backup: backup(J), learn: J('ok'), analysis: J('ok'), lock: J('ok'), rules: J('ok') } } };
};
// a good night: the backup at 03:30 today (L.NOW is 14:00 kitchen time); a failed one: the last good copy yesterday at 03:30
const good = L => jobs(L, J => J('ok'));
const failed = L => jobs(L, J => J('failed', { good: L.NOW - 34.5 * H, url: 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/123/job/456', step: 'Check the key is there before reading anything' }));
const val = p => p.evaluate(() => (document.querySelector('[data-row="backup"] .st-v') || {}).textContent || '');
const reads = p => p.evaluate(() => window.__fake.reads.filter(k => /\/analysis\/jobs$/.test(k)).length);

module.exports = {
  title: 'Settings: the Backup row shows the last real backup',
  asked: 'Show the last real backup time in Settings.',
  async run(P) {
    const { L, b } = P;
    for (const width of [390, 1280]) {
      for (const [name, extra, rx, words] of [
        ['a good morning', good(L), '^Last copy today at 03:30$', 'says "Last copy today at 03:30"'],
        ['the morning after the backup failed', failed(L), '^Failed\\. Last copy .+ at 03:30$', 'says "Failed." first, then when the last real copy was']]) {
        const p = await L.open(b, '#/settings', { admin: true, who: '', width, height: width < 500 ? 844 : 900, extra, wait: 1800 });
        await L.waitFor(p, () => !!document.querySelector('#st-find'), null, 10000).catch(() => {});
        await L.waitFor(p, r => new RegExp(r).test((document.querySelector('[data-row="backup"] .st-v') || {}).textContent || ''), rx, 8000).catch(() => {});
        await P.step('The owner opens Settings: Backup sits in About and help, nothing typed, ' + width + ' px, ' + name, p, async () => {
          await p.evaluate(() => { const e = document.querySelector('[data-row="backup"]'); if (e) { e.scrollIntoView({ block: 'center' }); } });
          await L.settle(p, 300);
        });
        await P.check(width + ', ' + name + ': the Backup row ' + words, async () => new RegExp(rx).test(await val(p)) && await p.locator('[data-row="backup"]').isVisible() && await p.evaluate(() => (document.querySelector('#st-find') || {}).value === ''));
        await P.check(width + ', ' + name + ': one read of the overnight check, no sideways scroll, no page errors', async () => await reads(p) === 1 && !(await L.overflow(p)) && p.errors.length === 0);
        await p.context().close();
      }
    }
  }
};
