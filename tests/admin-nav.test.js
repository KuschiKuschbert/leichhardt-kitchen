// Grouped workspace navigation and retained admin pages.
const L = require('./lib'); const { R, ok } = L.results();
(async () => {
  const b = await L.start();
  for (const width of [390, 768, 1280]) {
    const p = await L.open(b, '#/admin', { admin: true, width, height: 900, wait: 1800 });
    const groups = await p.locator('.a-group').evaluateAll(nodes => nodes.map(el => el.getAttribute('data-g')));
    ok(JSON.stringify(groups) === JSON.stringify(['today', 'reports', 'team', 'prep', 'kitchen']), width + ': five rooms: Home, Reports, Team, Prep and Kitchen setup (' + groups.join(', ') + ')');
    ok(await p.locator('.a-groups').isVisible() && await p.locator('[data-k="ai-section"]').count() === 0, width + ': the rooms are buttons at every width, with no section picker');
    if (width >= 1000) ok(await p.evaluate(() => getComputedStyle(document.querySelector('.a-groups')).boxShadow) === 'none', width + ': the laptop rail has no outline box (the phone row draws one)');
    await p.click('[data-g="today"]'); await L.settle(p, 200);
    ok(await p.locator('[data-t="inbox"]').count() === 1 && await p.locator('[data-t="dashboard"]').count() === 1 && await p.locator('[data-t="references"]').count() === 0 && await p.locator('[data-t="training"]').count() === 0, width + ': Home offers the Inbox and How we\'re going, and no Training page (retired 10 Nov 2026)');
    ok(await p.locator('.a-quick, .a-quick-list').count() === 0, width + ': no page pinned above the rooms: each page shows once');
    // each room opens on a page that costs little: never a report that reads 60 days, except Reports itself (3 Dec 2026)
    for (const g of ['today', 'team', 'prep', 'kitchen']) {
      await p.click('[data-g="' + g + '"]'); await L.settle(p, 200);
      const first = await p.evaluate(() => LK_PREP.state.atab);
      ok(['insights', 'team', 'waste', 'transfers', 'learning', 'proofreader', 'analysis', 'records'].indexOf(first) < 0, width + ': ' + g + ' opens on ' + first + ', not a 60 day report');
    }
    // every page has one room, and Settings and Find name it from the same list
    const where = await p.evaluate(() => ['inbox', 'dashboard', 'mail', 'notes', 'insights', 'records', 'waste', 'transfers', 'team', 'analysis', 'learning', 'people', 'plan', 'minutes', 'prep-standards', 'guides', 'references', 'proofreader', 'kitchen-home', 'cutoffs', 'suppliers', 'tools', 'errors'].map(t => LK_PREP.adminWhere(t)));
    ok(where.every(w => /^Admin, (Home|Reports|Team|Prep|Kitchen setup), \S/.test(w)) && new Set(where).size === where.length, width + ': every page has one room and its own name (' + where.join(' | ') + ')');
    await p.click('[data-g="today"]'); await L.settle(p, 200);
    await L.adminTab(p, 'reference-records');
    ok(await p.evaluate(() => LK_PREP.state.atab) === 'reference-records' && await p.locator('[data-g="prep"][aria-current="page"]').count() === 1 && await p.locator('[data-t="references"][aria-pressed="true"]').count() === 1 && await p.locator('[data-t="reference-records"]').count() === 0, width + ': Saved matches opens from Match item names, in Prep, with no tab of its own');
    await p.click('[data-g="team"]'); await L.settle(p, 200);
    ok(await p.locator('[data-g="team"][aria-current="page"]').count() === 1 && await p.evaluate(() => LK_PREP.state.atab) === 'people' && await p.locator('[data-t="training-records"]').count() === 0, width + ': Team opens People, with no Assessments page');
    // One item came off Reports (head chef, 3 Dec 2026): Reports has six tabs, and Where items came from opens from Match item names
    await p.click('[data-g="reports"]'); await L.settle(p, 200);
    ok(JSON.stringify(await p.locator('.a-tab').evaluateAll(n => n.map(e => e.getAttribute('data-t')))) === JSON.stringify(['insights', 'records', 'waste', 'transfers', 'team', 'learning']), width + ': Reports has six tabs and no One item');
    await L.adminTab(p, 'learning');
    ok(/Was Learning\./.test(await p.locator('.ad-intro').innerText()) === (await p.evaluate(() => LK_TIME.day()) < '2027-01-01'), width + ': a renamed page says its old name until the end of 2026');
    await L.adminTab(p, 'analysis');
    ok(await p.evaluate(() => LK_PREP.state.atab) === 'analysis' && await p.locator('[data-g="prep"][aria-current="page"]').count() === 1 && await p.locator('[data-t="references"][aria-pressed="true"]').count() === 1, width + ': Where items came from opens from Match item names, in Prep');
    // Item evidence is Where items came from again (owner, 15 Dec 2026, chef first): the old name under it until 2027
    ok(/Was Item evidence\./.test(await p.locator('.ad-intro').innerText()) === (await p.evaluate(() => LK_TIME.day()) < '2027-01-01') && !/Was One item/.test(await p.locator('.ad-intro').innerText()), width + ': Where items came from says it was Item evidence');
    await L.adminTab(p, 'references');
    ok(await p.locator('[data-ai="page"][data-value="analysis"]', { hasText: 'Where items came from' }).count() === 1 && !/Item evidence/.test(await L.txt(p, '.ai-workspace')), width + ': Match item names opens Where items came from by its name');
    for (const tab of ['references', 'reference-records', 'analysis', 'insights', 'team', 'waste', 'transfers', 'learning', 'people', 'tools', 'cutoffs', 'minutes', 'guides', 'errors']) {
      await L.adminTab(p, tab);
      ok(await p.evaluate(t => LK_PREP.state.atab === t, tab), width + ': retained page id ' + tab);
    }
    // Renamed pages use their new names in their own heading (13 Dec 2026): the heading is the A_TAB_NAMES name, not the older one
    for (const [tab, sel, name] of [['records', '.a-pane h3.a-title', 'Food safety'], ['insights', '.a-pane h3.a-title', 'Prep list'], ['team', '.a-pane h3.a-title', 'By person'], ['cutoffs', '.a-pane .a-cut .label', 'Order deadlines']]) {
      await L.adminTab(p, tab); await L.settle(p, 500);
      const heads = await p.locator(sel).allInnerTexts();
      ok(heads.length > 0 && heads[0].trim() === name, width + ': the ' + tab + ' page is headed ' + name + ' (' + heads.join(' | ') + ')');
    }
    // the Dashboard's Open buttons need its nightly numbers, so admin-dashboard.test.js checks them
    await L.adminTab(p, 'insights'); await L.settle(p, 700);
    if (width >= 1100) {
      ok(await p.evaluate(() => document.querySelector('.a-nav').getBoundingClientRect().right <= document.querySelector('.a-pane').getBoundingClientRect().left), 'desktop sidebar sits beside report');
      await p.evaluate(() => scrollTo(0, 700)); await L.settle(p, 100);
      await L.adminTab(p, 'people');
      ok(await p.evaluate(() => scrollY < 5), 'desktop page change starts at the top');
    }
    ok(!(await L.overflow(p)), width + ': no sideways scroll');
    ok(p.errors.length === 0, width + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
    // a phone that last had the Review desk's old landing page ('overview') opens Prep on Match item names
    const q = await L.open(b, '#/admin', { admin: true, adminPage: 'overview', width, height: 900, wait: 1800 });
    ok(await q.evaluate(() => LK_PREP.state.atab) === 'overview' && await q.locator('[data-g="prep"][aria-current="page"]').count() === 1 && await q.locator('[data-t="references"][aria-pressed="true"]').count() === 1, width + ': the retained page id overview opens Prep on Match item names');
    await q.context().close();
    // a device whose last page was Training or Assessments (retired 10 Nov 2026) opens the Inbox, not a blank pane
    for (const old of ['training', 'training-records']) {
      const r = await L.open(b, '#/admin', { admin: true, adminPage: old, width, height: 900, wait: 1800 });
      ok(await r.evaluate(() => LK_PREP.state.atab) === 'inbox' && await r.evaluate(() => localStorage.getItem('lk.prep.atab')) === 'inbox' && await r.locator('.dsh-inbox').count() === 1, width + ': a saved ' + old + ' page opens the Inbox');
      ok(r.errors.length === 0, width + ': no page errors after a retired saved page ' + r.errors.join(' | '));
      await r.context().close();
    }
  }
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
