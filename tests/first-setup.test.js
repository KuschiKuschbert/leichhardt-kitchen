// Chef first (2 Dec 2026, docs/chef-first.md): a brand new kitchen with no names. The PIN screen says so as a quiet
// line, not an error, and gives the head chef the way in (the admin panel, where Google sign-in leads to first setup).
// Made-up data and the Firebase stand-in only.
const L = require('./lib');
const { R, ok } = L.results();
const CFG = ['kitchens', L.PIN, 'config', 'main'].join('/');

(async () => {
  const b = await L.start();
  const p = await L.open(b, '#/prep', { who: '', extra: { [CFG]: { people: [], staffIds: [] } }, wait: 1500, width: 390, height: 844 });
  await L.waitFor(p, () => /Who are you\?/.test(document.body.textContent), null, 9000);
  const t = await L.txt(p, '.p-card');
  ok(/No names yet\. Head chef: open the admin panel/.test(t), 'no names: the screen says what to do (' + t.slice(0, 120) + ')');
  ok(!(await p.$('.p-card .p-err')), 'no names is a quiet line, not an error');
  ok(await p.getAttribute('.p-card a[href="#/admin"]', 'class') !== null, 'the head chef gets Open the admin panel');
  ok(!p.errors.length && !(await L.overflow(p)), 'no page errors, no sideways scroll ' + p.errors.join(' | '));
  await p.context().close(); await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
