// The main tabs stay usable. Only a run of four quick reversals should leave a fixed signal.
const L = require('./lib');
const { R, ok } = L.results();
(async () => {
  const b = await L.start();
  const p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1400 });
  const samples = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {})
    .filter(x => x.msg === 'Health: Repeated tab returns'));
  async function roundTrip() {
    for (const name of ['orders', 'prep']) {
      await p.click('.tabbar a[href="#/' + name + '"]');
      await L.waitFor(p, h => location.hash === h && document.querySelector('.tabbar a[aria-current="page"]').getAttribute('href') === h, '#/' + name);
    }
  }
  await roundTrip();
  ok(!(await samples()).length, 'one return is normal');
  await p.click('[data-p="write"]');
  await p.click('.p-sheet [data-p="p-log-close"]');
  await roundTrip();
  ok(!(await samples()).length, 'opening a form separates the visits');
  await roundTrip();
  const a = await samples();
  ok(a.length === 1 && a[0].page === '' && a[0].stack === 'Four consecutive switches in 30 seconds ending on Prep',
    'repeated returns leave only a fixed destination and threshold');
  ok(await p.isVisible('[data-p="write"]') && !p.errors.length, 'the last tab is usable without a page error');
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
