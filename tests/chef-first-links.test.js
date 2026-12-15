// Chef first (2 Dec 2026, docs/chef-first.md): the head chef changes what a service page shows from that page.
// Today's team: Change shifts and Change sections; Orders: Change cut-offs in the cut-off fold; the recipe card: Check
// allergens and Write the method for a chef who may change recipes. Each opens the existing editor; nobody else sees them.
// Made-up people and the Firebase stand-in only.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const CFG = key('config', 'main');
const people = [
  { id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true },
  { id: 'sam', name: 'Sam K', role: 'sous', active: true, add: true, tick: true, del: true },
  { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true }
];
const services = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'dinner', name: 'Dinner', from: 1020, to: 1320 }];
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }];
const next = (new Date(L.NOW).getDay() + 1) % 7;
const cutoffs = [{ id: 'pfd', name: 'PFD', dd: [next], at: 15 * 60, pre: 1 }];
const fixture = () => ({ [CFG]: { people, headId: 'gus', sousIds: ['sam'], staffIds: ['gus', 'sam', 'ann'], kitShifts: services, kitSecs: sections, cutoffs } });
const atab = p => p.evaluate(() => localStorage.getItem('lk.prep.atab'));

(async () => {
  const b = await L.start(); let p;
  async function step(label, run) {
    try { await run(); }
    catch (e) { ok(false, label + ': ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
    finally { if (p) { ok(!p.errors.length, label + ': no browser errors ' + p.errors.join(' | ')); await p.context().close(); p = null; } }
  }

  await step('head chef on Today\'s team', async () => {
    p = await L.open(b, '#/team', { admin: true, extra: fixture(), wait: 1500, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('.tm-change'), null, 9000);
    ok(/Out of date\? Change shifts · Change sections/.test(await L.txt(p, '.tm-change')), 'Today\'s team: Change shifts and Change sections, in one quiet line');
    await p.click('.tm-change [data-v="secs"]');
    await L.waitFor(p, () => location.hash === '#/admin');
    ok(await atab(p) === 'kitchen-home', 'Change sections opens the admin Overview, where sections are changed');
    ok(!(await L.overflow(p)), 'no sideways scroll at 390 px');
  });

  await step('sous chef on Today\'s team', async () => {
    p = await L.open(b, '#/team', { who: 'sam', extra: fixture(), wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('.tm-notebook'), null, 9000);
    ok(!(await p.$('.tm-change')), 'a sous chef, who cannot change shifts or sections, sees no link');
  });

  await step('head chef on Orders', async () => {
    p = await L.open(b, '#/orders', { admin: true, extra: fixture(), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.o-cut-fold'), null, 10000);
    if (!(await p.$eval('.o-cut-fold', e => e.open))) await p.click('.o-cut-fold > summary');
    await L.waitFor(p, () => !!document.querySelector('[data-p="o-cut-change"]'));
    await p.click('[data-p="o-cut-change"]');
    await L.waitFor(p, () => location.hash === '#/admin');
    ok(await atab(p) === 'cutoffs', 'Change cut-offs opens Order cut-offs');
  });

  await step('sous chef on Orders', async () => {
    p = await L.open(b, '#/orders', { who: 'sam', extra: fixture(), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.o-cut-fold'), null, 10000);
    ok(!(await p.$('[data-p="o-cut-change"]')), 'a sous chef sees the cut-offs but no Change cut-offs');
  });

  await step('head chef on Prep', async () => {
    p = await L.open(b, '#/prep', { admin: true, extra: { [CFG]: { ...L.seed()[CFG], kitSecs: sections } }, wait: 1500, width: 390, height: 844 });
    await L.pLog(p);
    await L.waitFor(p, () => !!document.querySelector('.sec-chips'), null, 9000);
    ok(await p.locator('.sec-chips .sec-change').count() === 1, 'Prep: Change sections after the section chips, for the head chef');
    await p.click('.sec-chips .sec-change');
    await L.waitFor(p, () => location.hash === '#/admin');
    ok(await atab(p) === 'kitchen-home', 'Change sections opens the admin Overview');
  });

  // Home's Prep by section (15 Dec 2026): the same quiet line under the sections, for the head chef only
  await step('head chef on Home', async () => {
    p = await L.open(b, '#/', { admin: true, extra: { [CFG]: { ...L.seed()[CFG], kitSecs: sections } }, wait: 1500, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('#hm-prep .hm-secs'), null, 9000);
    ok(/^Out of date\? Change sections$/.test(await L.txt(p, '#hm-prep .hm-change') || ''), 'Home: Out of date? Change sections under Prep by section, for the head chef');
    await p.click('#hm-prep .hm-change [data-hm-change]');
    await L.waitFor(p, () => location.hash === '#/admin');
    ok(await atab(p) === 'kitchen-home', 'Home: Change sections opens the admin Overview, where sections are changed');
  });

  await step('a sous chef and a cook on Home', async () => {
    for (const who of ['sam', 'ann']) {
      const q = await L.open(b, '#/', { who, extra: { [CFG]: { ...L.seed()[CFG], kitSecs: sections } }, wait: 1500, width: 390, height: 844 });
      await L.waitFor(q, () => !!document.querySelector('#hm-prep .hm-secs'), null, 9000);
      ok(await q.locator('#hm-prep .hm-change').count() === 0, 'Home: ' + who + ' sees Prep by section with no Change sections');
      ok(!q.errors.length, 'Home, ' + who + ': no browser errors ' + q.errors.join(' | '));
      await q.context().close();
    }
  });

  await step('a cook on Prep', async () => {
    p = await L.open(b, '#/prep', { extra: { [CFG]: { ...L.seed()[CFG], kitSecs: sections } }, wait: 1500 });
    await L.pLog(p);
    await L.waitFor(p, () => !!document.querySelector('.sec-chips'), null, 9000);
    ok(!(await p.$('.sec-change')), 'a cook sees the section chips with no Change sections');
  });

  await step('a cook on a guide', async () => {
    p = await L.open(b, '#/guides/fryer', { who: 'ann', extra: L.guides(), wait: 1500, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('[data-p="g-suggest"]'), null, 9000);
    ok(/Something wrong here\? Tell Chef/.test(await L.txt(p, '[data-p="g-suggest"]')), 'a guide offers Tell Chef to someone who cannot change it');
    await p.click('[data-p="g-suggest"]');
    await L.waitFor(p, () => location.hash === '#/mail' && !!document.querySelector('#ml-text'), null, 8000);
    ok(/^Guide "Fryer oil change": $/.test(await p.inputValue('#ml-text')), 'Kitchen mail opens with the guide named, ready to type');
    ok(await p.getAttribute('[data-p="ml-cat"][data-v="other"]', 'aria-pressed') === 'true' && await p.getAttribute('[data-p="ml-pri"][data-v="week"]', 'aria-pressed') === 'true', 'what it is about and how soon are picked, and can be changed');
    ok(!(await p.$('[data-p="g-change"]')), 'no Change this guide for a cook');
  });

  await step('recipe card for a cook', async () => {
    p = await L.open(b, '#/recipes', { who: 'ann', extra: fixture(), wait: 1500 });
    const id = await p.evaluate(() => { const r = (window.LK_DATA || window.D || {}).recipes || []; const x = r.find(q => !q.sections || !q.sections.length); return x ? x.id : ''; });
    if (id) {
      await p.evaluate(i => { location.hash = '#/r/' + i; }, id); await L.settle(p, 600);
      ok(!/Write the method/.test(await L.txt(p, 'main') || '') , 'a cook gets no Write the method link');
    } else ok(true, 'no recipe without a method in this book: nothing to check');
  });

  await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
