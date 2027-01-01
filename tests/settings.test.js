// Settings, sorted by who a setting is for (3 Nov 2026, head chef chose A: docs/settings-options/brief.md). Your card
// at the top, then You, This phone, Notifications and About and help. Rows say what they are set to and open in place;
// each role sees only its own rows, from the same checks the pages and the rules use.
const L = require('./lib');
const { R, ok } = L.results();
const today = L.ymd(new Date(L.NOW));
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const groups = p => p.evaluate(() => [...document.querySelectorAll('.st-grp .st-gh .label')].map(e => e.textContent));
const rows = p => p.evaluate(() => [...document.querySelectorAll('.st-row')].map(e => e.getAttribute('data-row')));
const value = (p, id) => p.evaluate(i => { const v = document.querySelector('[data-row="' + i + '"] .st-v'); return v ? v.textContent : null; }, id);
const caps = p => p.evaluate(() => [...document.querySelectorAll('.st-caps li')].map(e => e.textContent));
const versionColours = (p, ready) => p.evaluate(ready => {
  const header = document.querySelector('#st-h-version'), value = header.querySelector('.st-v span');
  const sample = document.createElement('span');
  sample.style.color = ready ? 'var(--small-ink)' : 'var(--done-ink)';
  sample.style.backgroundColor = 'var(--hit)';
  header.appendChild(sample);
  const headerColour = getComputedStyle(header).backgroundColor;
  const background = headerColour === 'rgba(0, 0, 0, 0)' ? getComputedStyle(header.parentElement).backgroundColor : headerColour;
  const matches = getComputedStyle(value).color === getComputedStyle(sample).color &&
    (background === getComputedStyle(sample).backgroundColor) === ready;
  sample.remove();
  return matches;
}, ready);

(async () => {
  const b = await L.start();

  // Staff: their card, their rows, folded until tapped
  let p = await L.open(b, '#/settings', { who: 'ann', wait: 1500 });
  ok(await L.txt(p, '.st-you .st-name') === 'Ann' && /Staff/.test(await L.txt(p, '.st-you .st-role')), 'staff: the card says who is signed in and their role');
  ok(JSON.stringify(await groups(p)) === JSON.stringify(['You', 'This phone', 'About and help']), 'staff: You, This phone, About and help (' + (await groups(p)) + ')');
  const annRows = await rows(p);
  ok(annRows.indexOf('practice') < 0 && annRows.indexOf('ticks') < 0 && annRows.indexOf('push') < 0, 'staff: no Practice, Ticked steps or cut-off pushes (' + annRows + ')');
  // one ping sound for the whole kitchen, set only in the admin panel: no sound in Settings (head chef, 3 Nov 2026)
  ok(!/sound/i.test(await L.txt(p, '#main')), 'staff: no ping sound in Settings');
  ok(await p.evaluate(() => [...document.querySelectorAll('.st-btn[data-act="strow"]')].every(e => e.getAttribute('aria-expanded') === 'false') && [...document.querySelectorAll('.st-body')].every(e => e.hidden && !e.offsetHeight)), 'staff: every row starts folded');
  await L.setRow(p, 'can');
  const annCan = await caps(p);
  ok(annCan.indexOf('Tick prep') >= 0 && annCan.indexOf('Add prep and order lines') >= 0 && annCan.indexOf('Remove prep lines') < 0 && annCan.indexOf('Manage staff') < 0, 'staff: What you can do follows their ticks (' + annCan + ')');
  ok(/Ask the head chef/.test(await L.txt(p, '#st-b-can')), 'staff: and says who to ask for more');
  ok(await p.$eval('#st-b-can', e => !e.hidden && e.offsetHeight > 0) && await p.$eval('[data-act="strow"][data-val="can"]', e => e.getAttribute('aria-expanded')) === 'true', 'staff: a tapped row opens in place');
  await L.setRow(p, 'text');
  await L.choose(p, '[data-act="settext"][data-val="large"]'); await L.settle(p, 300);
  ok(await p.evaluate(() => document.documentElement.getAttribute('data-text')) === 'large' && await value(p, 'text') === 'Large', 'staff: Text size changes the book and the row says Large');
  ok(await p.$eval('#st-b-can', e => !e.hidden), 'staff: open rows stay open after the page draws again');
  await L.setRow(p, 'version');
  await p.click('[data-act="updcheck"]');
  await L.waitFor(p, () => /newest copy|No signal/.test((document.querySelector('.st-umsg') || {}).textContent || ''), null, 10000);
  ok(await L.txt(p, '.st-umsg') === 'This is the newest copy.' && await value(p, 'version') === 'Up to date', 'Check for an update: this is the newest copy, Up to date (' + await L.txt(p, '.st-umsg') + ')');
  await p.click('.st-you [data-who="out"]');
  await L.waitFor(p, () => /Nobody signed in/.test((document.querySelector('.st-you .st-name') || {}).textContent || ''), null, 8000);
  ok(JSON.stringify(await groups(p)) === JSON.stringify(['This phone', 'About and help']), 'staff: Sign out on the card signs out, and You and Notifications go (' + (await groups(p)) + ')');
  ok(await value(p, 'bookings') === 'For Edge or Chrome', 'nobody signed in: Bookings on your computer is still there');
  ok(p.errors.length === 0, 'staff: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // A release arrives with Version folded. A later release is found from its changed stamp while Settings is closed.
  p = await L.open(b, '#/settings', { who: 'ann', wait: 1500 });
  await L.waitFor(p, () => document.querySelector('#st-h-version .st-v')?.textContent === 'Up to date');
  ok(await versionColours(p, false), 'the current copy has a green Version value on its normal row');
  const hat = p.locator('.wtop-who');
  const ring = () => hat.locator('svg').first().evaluate(svg => getComputedStyle(svg).outlineStyle);
  ok(await ring() === 'solid' && await hat.getAttribute('aria-description') === 'This device is up to date.', 'the chef hat shows and describes the current version');
  await p.locator('#st-h-text').focus();
  await p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: 'lk-new' })));
  ok(await value(p, 'version') === 'Update ready' && await p.locator('#st-b-version').isHidden() && await versionColours(p, true),
    'an update highlights the folded Version row in orange and says Update ready');
  ok(await p.getByText('Update ready', { exact: true }).count() === 1 && !await p.getByRole('button', { name: 'Update now', exact: true }).count() &&
    await p.evaluate(() => document.activeElement.id === 'st-h-text' && !document.querySelector('.upd-bar.is-on')),
    'the folded row shows the update once, keeps keyboard focus and adds no separate action or floating band');
  await L.setRow(p, 'version');
  const updateButton = p.locator('#st-b-version').getByRole('button', { name: 'Update now', exact: true });
  await Promise.all([p.waitForEvent('load'), updateButton.click()]);
  await L.waitFor(p, () => document.querySelector('#st-h-version .st-v')?.textContent === 'Up to date');
  ok(await versionColours(p, false) && await L.txt(p, '[data-act="updcheck"]') === 'Check for an update',
    'Update now in Version reloads the book and clears the highlight');

  await p.click('.st-head [data-act="done"]');
  await p.locator('#st-h-version').waitFor({ state: 'detached' });
  await p.route(u => u.href === L.BASE + 'index.html', r => r.request().method() === 'HEAD' ?
    r.fulfill({ status: 200, headers: { etag: '"next-settings-release"' } }) : r.fallback());
  await p.evaluate(() => LK_UPDATE.check());
  ok(await ring() === 'none' && !(await hat.getAttribute('aria-description')), 'finding a newer copy clears the hat ring outside Settings');
  ok(!(await p.$('.upd-bar.is-on')), 'finding the next release on another page stays silent');
  await p.evaluate(() => { location.hash = '#/settings'; });
  await p.locator('#st-h-version').waitFor();
  ok(await value(p, 'version') === 'Update ready' && await versionColours(p, true) && await L.txt(p, '[data-act="updcheck"]') === 'Update now',
    'returning to Settings highlights the next known release and offers Update now inside Version');
  await p.context().close();

  // Sous chef: their permissions and the cut-off pushes on this phone
  p = await L.open(b, '#/settings', { who: 'sam', wait: 1500 });
  await L.setRow(p, 'can');
  const samCan = await caps(p);
  ok(samCan.indexOf('Remove prep lines') >= 0 && samCan.indexOf('Shift pings') >= 0 && samCan.indexOf('Manage staff') >= 0 && samCan.indexOf('Admin panel on this device') < 0, 'sous chef: What you can do (' + samCan + ')');
  ok((await rows(p)).indexOf('push') >= 0 && await value(p, 'push') === 'Off', 'sous chef: Cut-off pushes on this phone, Off');
  ok(JSON.stringify(await groups(p)) === JSON.stringify(['You', 'This phone', 'Notifications', 'Team', 'About and help']), 'sous chef: a Team group, no The kitchen (' + (await groups(p)) + ')');
  ok(await p.$('#st-find') === null && (await rows(p)).indexOf('kpin') < 0, 'sous chef: no Find a setting, no kitchen PIN row');
  await L.setRow(p, 'setby');
  ok(/Pages staff see/.test(await L.txt(p, '#st-b-setby')) && /Only the head chef changes these/.test(await L.txt(p, '#st-b-setby')) && !/sound/i.test(await L.txt(p, '#main')), 'sous chef: what the head chef set, read only, and no ping sound');
  await p.click('[data-row="staff"] .st-btn'); await L.settle(p, 400);
  await L.waitFor(p, () => location.hash === '#/prep' && !!document.querySelector('[data-p="a-remove-person"]'), null, 8000);
  ok(await p.evaluate(() => location.hash) === '#/prep' && !!(await p.$('[data-p="a-remove-person"]')), 'sous chef: Manage staff opens the staff list');
  ok(p.errors.length === 0, 'sous chef: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Head chef on their own device: the device setup rows, and Admin panel instead of Manage staff
  p = await L.open(b, '#/settings', { admin: true, who: '', wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('[data-row="practice"]') && !!document.querySelector('[data-row="ticks"]'), null, 10000);
  await L.setRow(p, 'can');
  const headCan = await caps(p);
  ok(headCan.indexOf('Admin panel on this device') >= 0 && headCan.indexOf('Manage staff') < 0, 'head chef: Admin panel on this device, no Manage staff (' + headCan + ')');
  ok(/You set what everyone else can do in Staff and roles/.test(await L.txt(p, '#st-b-can')), 'head chef: says where everyone\'s permissions are set');
  ok(JSON.stringify(await groups(p)) === JSON.stringify(['You', 'This phone', 'Notifications', 'Kitchen setup', 'About and help']), 'head chef: The kitchen, no Team (' + (await groups(p)) + ')');
  ok(await value(p, 'k-people') === '4 people, 1 sous chef' && await value(p, 'k-sound') === 'Pass bell' && await value(p, 'k-mail') === 'Off', 'head chef: the kitchen rows say what each is set to');
  await p.fill('#st-find', 'sound'); await L.settle(p, 400);
  const found = await p.evaluate(() => [...document.querySelectorAll('.st-row')].filter(r => !r.hidden).map(r => r.getAttribute('data-row')));
  ok(JSON.stringify(found) === JSON.stringify(['k-sound']), 'Find a setting: "sound" leaves the kitchen\'s ping sound row (' + found + ')');
  ok(await p.evaluate(() => [...document.querySelectorAll('.st-grp')].filter(g => !g.hidden).length) === 1, 'Find a setting: groups with nothing found go');
  await p.fill('#st-find', 'Update ready');
  await L.waitFor(p, () => document.querySelector('.st-none').textContent.includes('Update ready'));
  ok(await p.locator('#st-h-version').isHidden(), 'searching for Update ready hides Version while the copy is current');
  await p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: 'lk-new' })));
  ok(await p.locator('#st-h-version').isVisible() && await versionColours(p, true) &&
    await p.evaluate(() => document.activeElement.id === 'st-find'),
    'a new release appears in the matching search and leaves focus in the search field');
  await p.fill('#st-find', 'zzzz'); await L.settle(p, 400);
  ok(/No setting matches/.test(await L.txt(p, '.st-none')), 'Find a setting: says when nothing matches');
  await p.fill('#st-find', ''); await p.click('.ux-search-clear').catch(() => {}); await L.settle(p, 400);
  ok(await p.locator('[data-row="venue"]').isVisible() && await p.locator('[data-row="k-sound"]').isHidden(), 'clearing search restores the single Venue entry');
  await p.fill('#st-find', 'sound');
  await p.click('[data-row="k-sound"] .st-btn'); await L.settle(p, 800);
  ok(await p.evaluate(() => location.hash) === '#/admin' && await p.evaluate(() => localStorage.getItem('lk.prep.atab')) === 'notes', 'head chef: Ping sound for every phone opens the admin Shift pings page');
  ok(p.errors.length === 0, 'head chef: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  /* Backup (owner, 14 Dec 2026: "show the last real backup time in Settings"; docs/overnight-checks.md): the row says the
     last real copy from the overnight check's record (analysis/jobs), Failed or Late first. No record, a refused read or
     a damaged record keep the schedule and never say it is fine. One read a visit, shared with the Inbox; staff never
     read it. The row always shows for the owner, in About and help. Example data only. L.NOW is 14:00 kitchen time. */
  {
    const H = 3600000, KEY = fsKey(['analysis', 'jobs']);
    const J = (st, x) => Object.assign({ st, last: L.NOW - 10.5 * H, good: L.NOW - 10.5 * H, url: '', step: '' }, x || {});
    const rec = backup => ({ v: 1, at: L.NOW - 9 * H, jobs: { backup, learn: J('ok'), analysis: J('ok'), lock: J('ok'), rules: J('ok') } });
    const jobReads = q => q.evaluate(() => window.__fake.reads.filter(k => /\/analysis\/jobs$/.test(k)).length);
    const backup = async (o, until) => {
      const q = await L.open(b, '#/settings', Object.assign({ admin: true, who: '', wait: 1800 }, o));
      await L.waitFor(q, () => !!document.querySelector('[data-row="backup"]'), null, 10000);
      if (until) await L.waitFor(q, u => new RegExp(u).test((document.querySelector('[data-row="backup"] .st-v') || {}).textContent || ''), until, 10000).catch(() => {});
      await L.settle(q, 400);
      return q;
    };
    // a good night: the copy at 03:30 today, said as today, shown when searching for backup
    p = await backup({ extra: { [KEY]: rec(J('ok')) } }, 'Last copy');
    ok(await value(p, 'backup') === 'Last copy today at 03:30', 'backup: a good night says the last real copy, today at 03:30 (' + await value(p, 'backup') + ')');
    // always shown (owner, 14 Dec 2026): on a plain visit, with nothing typed in Find, in About and help beside Version
    ok(await p.locator('[data-row="backup"]').isVisible() && await p.evaluate(() => { const r = document.querySelector('[data-row="backup"]'), g = r && r.closest('.st-grp'); return !!g && /About and help/.test(g.querySelector('.st-gh .label').textContent) && r.previousElementSibling && r.previousElementSibling.dataset.row === 'version' && !r.classList.contains('st-venue-result'); }),
      'backup: the row shows without searching, in About and help right after Version');
    await p.fill('#st-find', 'backup'); await L.settle(p, 400);
    ok(await p.locator('[data-row="backup"]').isVisible() && /Last copy today at 03:30/.test(await L.txt(p, '[data-row="backup"]')), 'backup: Find a setting shows the row with the last copy');
    await p.fill('#st-find', ''); await L.settle(p, 300);
    ok(await p.locator('[data-row="backup"]').isVisible(), 'backup: clearing Find keeps the row shown');
    ok(await jobReads(p) === 1, 'backup: one read of the overnight check on the visit (' + await jobReads(p) + ')');
    // a redraw (the kitchen settings or the person changing) never asks again; leaving and coming back within the hour neither
    await p.evaluate(() => { window.dispatchEvent(new Event('lk-cfg')); window.dispatchEvent(new Event('lk-who')); }); await L.settle(p, 400);
    await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 500);
    await p.evaluate(() => { location.hash = '#/settings'; });
    await L.waitFor(p, () => !!document.querySelector('[data-row="backup"]'), null, 8000); await L.settle(p, 500);
    ok(await jobReads(p) === 1 && await value(p, 'backup') === 'Last copy today at 03:30', 'backup: redraws and a second visit within the hour read nothing more (' + await jobReads(p) + ')');
    ok(p.errors.length === 0, 'backup: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // a failed backup: Failed first, with the last good copy (yesterday's)
    p = await backup({ extra: { [KEY]: rec(J('failed', { last: L.NOW - 10.5 * H, good: L.NOW - 34.5 * H, url: 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/1/job/2', step: 'Read the book' })) } }, 'Failed');
    ok(/^Failed\. Last copy \w{3},? \d{1,2} \w{3} at 03:30$/.test(await value(p, 'backup')), 'backup: a failed night says Failed, then the last real copy (' + await value(p, 'backup') + ')');
    await p.context().close();

    // late: the newest backup 30 hours ago, so none ran last night
    p = await backup({ extra: { [KEY]: rec(J('ok', { last: L.NOW - 30 * H, good: L.NOW - 30 * H })) } }, 'Late');
    ok(/^Late\. Last copy \w{3},? \d{1,2} \w{3} at 08:00$/.test(await value(p, 'backup')), 'backup: no backup for 27 hours says Late, then the last copy (' + await value(p, 'backup') + ')');
    await p.context().close();

    // no record yet, a damaged record and a refused read: the schedule, never a word that it is fine
    for (const [name, o] of [['no record yet', {}], ['a damaged record', { extra: { [KEY]: { v: 2, at: 'soon', jobs: { backup: { st: 'ok', good: '<b>x</b>' } } } } }], ['a job the check could not find', { extra: { [KEY]: rec(J('missing', { last: 0, good: 0 })) } }]]) {
      p = await backup(o);
      await L.waitFor(p, () => window.__fake.reads.some(k => /\/analysis\/jobs$/.test(k)), null, 8000).catch(() => {}); await L.settle(p, 500);
      ok(await value(p, 'backup') === 'Every night at 03:30' && await jobReads(p) === 1, 'backup: ' + name + ' keeps "Every night at 03:30" after its one read (' + await value(p, 'backup') + ', ' + await jobReads(p) + ')');
      await p.context().close();
    }
    p = await backup({ extra: { [KEY]: rec(J('ok')) }, failReads: 'analysis/jobs$' });
    await L.waitFor(p, () => window.__fake.reads.some(k => /\/analysis\/jobs$/.test(k)), null, 8000).catch(() => {}); await L.settle(p, 500);
    ok(await value(p, 'backup') === 'Every night at 03:30' && await jobReads(p) === 1, 'backup: a refused read keeps the schedule, never fine (' + await value(p, 'backup') + ', ' + await jobReads(p) + ')');
    // a read that failed is asked again on the next visit, once
    await p.evaluate(() => { window.dispatchEvent(new Event('lk-cfg')); location.hash = '#/'; }); await L.settle(p, 500);
    await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 800);
    ok(await jobReads(p) === 2 && await value(p, 'backup') === 'Every night at 03:30', 'backup: after a failed read, the next visit asks once more (' + await jobReads(p) + ')');
    await p.context().close();

    // the Inbox read it first this page load: Settings uses that copy, no second read
    p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 390, height: 900, wait: 1600, extra: { [KEY]: rec(J('ok')) } });
    await L.waitFor(p, () => window.__fake.reads.some(k => /\/analysis\/jobs$/.test(k)), null, 10000).catch(() => {}); await L.settle(p, 600);
    await p.evaluate(() => { location.hash = '#/settings'; });
    await L.waitFor(p, () => !!document.querySelector('[data-row="backup"]'), null, 8000); await L.settle(p, 600);
    ok(await jobReads(p) === 1 && await value(p, 'backup') === 'Last copy today at 03:30', 'backup: after the Inbox read it, Settings shows it with no read of its own (' + await jobReads(p) + ')');
    await p.context().close();

    // staff never read it, and have no Backup row
    for (const who of ['ann', 'sam']) {
      p = await L.open(b, '#/settings', { who, wait: 1500, extra: { [KEY]: rec(J('ok')) } });
      await L.settle(p, 800);
      ok(await jobReads(p) === 0 && !(await p.$('[data-row="backup"]')), who + ': no Backup row and no read of the overnight check (' + await jobReads(p) + ')');
      await p.context().close();
    }
  }

  // Nobody signed in: This phone and About and help, and Sign in from the card
  p = await L.open(b, '#/settings', { who: '', wait: 1200 });
  ok(JSON.stringify(await groups(p)) === JSON.stringify(['This phone', 'About and help']) && /Nobody signed in/.test(await L.txt(p, '.st-you')), 'nobody signed in: This phone and About and help, and a card that says so');
  await p.click('.st-you [data-who="signin"]'); await L.settle(p, 400);
  ok(await p.evaluate(() => location.hash) === '#/prep', 'nobody signed in: Sign in on the card opens Who are you?');
  ok(p.errors.length === 0, 'nobody signed in: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Sections set up: today's section on the card and its own row, changed from Settings
  const cfg = L.seed()[fsKey(['config', 'main'])];
  const extra = { [fsKey(['config', 'main'])]: Object.assign({}, cfg, { kitSecs: [{ id: 'grill', name: 'Grill', off: false }, { id: 'pass', name: 'Pass', off: false }] }) };
  p = await L.open(b, '#/settings', { who: 'ann', extra, init: { content: 'localStorage.setItem("lk.sec.ann", ' + JSON.stringify(JSON.stringify({ d: today, sec: 'grill', name: 'Grill' })) + ');' }, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-row="section"]'), null, 8000);
  ok(await value(p, 'section') === 'Grill' && /Grill today/.test(await L.txt(p, '.st-you .st-role')), 'sections: My section today, Grill, also on the card');
  await L.setRow(p, 'section');
  await p.click('[data-act="stsec"]');
  await L.waitFor(p, () => !!document.querySelector('.ks-b[data-v="pass"]'));
  await p.click('.ks-b[data-v="pass"]');
  await L.waitFor(p, () => (document.querySelector('[data-row="section"] .st-v') || {}).textContent === 'Pass');
  ok(await value(p, 'section') === 'Pass', 'sections: Change section picks Pass, and the row says so');
  ok(p.errors.length === 0, 'sections: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // At Extra large text the current values fit with their disclosure chevrons on a narrow shared screen.
  const longSection = 'Grill and the hot-larder lunch station';
  const longExtra = { [fsKey(['config', 'main'])]: { ...cfg, kitSecs: [{ id: 'grill', name: longSection, off: false }] } };
  const longPick = JSON.stringify(JSON.stringify({ d: today, sec: 'grill', name: longSection, self: true }));
  for (const width of [320, 390]) {
    p = await L.open(b, '#/settings', { who: 'ann', width, deviceMode: 'shared', settings: { text: 'xlarge' }, extra: longExtra,
      init: { content: 'localStorage.setItem("lk.sec.ann", ' + longPick + ');' } });
    await L.waitFor(p, () => !!document.querySelector('#st-h-section'));
    const summaries = await p.evaluate(() => ['section', 'device'].map(id => {
      const button = document.getElementById('st-h-' + id), summary = button.querySelector('.st-v'), text = summary.firstElementChild;
      const range = document.createRange();
      range.selectNodeContents(text);
      const textBox = text.getBoundingClientRect(), row = button.getBoundingClientRect();
      return { text: text.textContent, lines: range.getClientRects().length,
        fits: text.scrollWidth <= text.clientWidth + 1 && range.getBoundingClientRect().right <= textBox.right + 1,
        arrow: getComputedStyle(summary, '::after').content !== 'none' && summary.getBoundingClientRect().right > textBox.right,
        height: row.height, closed: button.getAttribute('aria-expanded') === 'false' && document.getElementById(button.getAttribute('aria-controls')).hidden };
    }));
    ok(summaries[0].text === longSection && summaries[1].text === 'Shared kitchen screen' && summaries.every(x => x.fits && x.arrow && x.closed && x.height >= 44),
      width + ' px Extra large: both current values fit with their disclosure chevrons (' + JSON.stringify(summaries) + ')');
    const headerFits = await p.locator('.st-head').evaluate(header => {
      const { left, right } = header.getBoundingClientRect();
      return [...header.children].every(child => {
        const bounds = child.getBoundingClientRect();
        return bounds.left >= left - 1 && bounds.right <= right + 1;
      });
    });
    ok(headerFits, width + ' px Extra large: the heading and Done fit within the Settings column');
    const overflow = await L.overflow(p);
    ok(!overflow, width + ' px Extra large: the Settings page has no sideways scroll' + (overflow ? ' (' + overflow + ')' : ''));
    await p.locator('#st-h-section').focus();
    await p.keyboard.press('Enter');
    ok(await p.locator('#st-h-section').evaluate(e => e === document.activeElement && e.getAttribute('aria-expanded') === 'true') && await p.locator('#st-b-section').isVisible(),
      width + ' px Extra large: the section opens in place and keeps the keyboard focus');
    await p.context().close();
  }

  // A name with markup in it shows as words on the card (everything from Firestore goes through esc())
  const trap = '<img src=x onerror="window.__bad=1">&Ann';
  const cfg2 = L.seed()[fsKey(['config', 'main'])];
  const named = { [fsKey(['config', 'main'])]: Object.assign({}, cfg2, { people: cfg2.people.map(x => x.id === 'ann' ? Object.assign({}, x, { name: trap }) : x) }) };
  p = await L.open(b, '#/settings', { who: 'ann', extra: named, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.st-you .st-name'));
  ok(await L.txt(p, '.st-you .st-name') === trap && await p.$('.st-you img') === null && !(await p.evaluate(() => window.__bad)), 'a name with markup shows as words on the card');
  ok(await L.txt(p, '.st-you .st-ring') === 'I' && await L.txt(p, '.wtop-av') === 'I', 'Settings and the hat use the first letter, skipping markup punctuation');
  await p.context().close();

  // A computer: group names in a left column, and the QR code to open the book on a phone
  p = await L.open(b, '#/settings', { who: 'ann', width: 1280, height: 900, wait: 1200 });
  ok(await p.$eval('[aria-labelledby="st-g-phone"]', e => e.querySelector('.st-gh').getBoundingClientRect().right < e.querySelector('.st-rows').getBoundingClientRect().left), 'computer: the group names sit in a left column');
  ok(await p.$eval('[data-row="qr"]', e => e.offsetHeight > 0), 'computer: Open on another phone is there');
  // Bookings on your computer (owner, 1 Jan 2027, docs/bookings-addon.md): for everyone, and the file is really there
  await L.setRow(p, 'bookings');
  const [zip] = await Promise.all([p.waitForEvent('download'), p.click('[data-row="bookings"] a[download]')]);
  const saved = require('path').join(require('os').tmpdir(), 'lk-bookings-' + process.pid + '.zip');
  await zip.saveAs(saved);
  const got = require('fs').readFileSync(saved); require('fs').unlinkSync(saved);
  ok(zip.suggestedFilename() === 'Bookings Numbers.zip' && got.equals(require('fs').readFileSync(require('path').join(__dirname, '../downloads/bookings-numbers.zip'))), 'computer: Bookings on your computer downloads the add-on');
  ok(await p.$$eval('[data-row="bookings"] li', e => e.length) === 5 && !(await L.overflow(p)) && p.errors.length === 0, 'computer: with the five steps, no sideways scroll, no page errors');
  await p.context().close();
  p = await L.open(b, '#/settings', { who: 'ann', wait: 1200 });
  ok(await p.$eval('[data-row="qr"]', e => e.offsetHeight === 0), 'phone: no QR code row (it is for scanning from a bigger screen)');
  await L.setRow(p, 'bookings');
  ok(/on a computer/.test(await L.txt(p, '#st-b-bookings')) && !(await L.overflow(p)), 'phone: Bookings on your computer says it is for a computer and fits');
  await p.context().close();

  // Settings rows alternate (head chef, 5 Nov 2026): every second row on screen in a group has a light tint, counted again
  // when a search hides rows and without the QR row on a phone (it shows from 900 px), so two tinted rows never touch. The
  // words sit in from the tint's edge. Kitchen, Overview in the admin panel uses the same rows and stays plain.
  const stripes = q => q.evaluate(() => [...document.querySelectorAll('.st-grp:not([hidden])')].map(g => [...g.querySelectorAll('.st-row')]
    .filter(r => r.getClientRects().length).map(r => getComputedStyle(r).backgroundColor === 'rgba(0, 0, 0, 0)' ? '0' : '1').join('')));
  const alternate = list => list.length > 0 && list.every(x => /^(01)*0?$/.test(x)) && list.some(x => x.indexOf('1') >= 0);
  for (const [who, width, extra] of [['ann', 390, {}], ['admin', 390, { admin: true }], ['admin', 1280, { admin: true }]]) {
    p = await L.open(b, '#/settings', Object.assign({ who: who === 'admin' ? '' : who, width, height: 900, wait: 1500 }, extra));
    await L.settle(p, 500);
    const s0 = await stripes(p);
    ok(alternate(s0), who + ' ' + width + ': rows alternate plain and tinted in every group (' + s0.join(' ') + ')');
    ok(await p.evaluate(() => { const r = document.querySelector('.st-grp .st-row'), l = r && r.querySelector('.st-l'); return !!l && l.getBoundingClientRect().left - r.getBoundingClientRect().left >= 8; }), who + ' ' + width + ': the words sit in from the tint\'s edge');
    if (who === 'admin') {
      await p.fill('#st-find', 'the'); await L.settle(p, 400);
      const s1 = await stripes(p), hid = await p.evaluate(() => document.querySelectorAll('.st-grp:not([hidden]) .st-row[hidden]').length);
      ok(hid > 0 && alternate(s1), who + ' ' + width + ': after a search hides ' + hid + ' rows, the rows left still alternate (' + s1.join(' ') + ')');
      await p.fill('#st-find', ''); await L.settle(p, 300);
    }
    ok(!(await L.overflow(p)), who + ' ' + width + ': no sideways scroll with the tint');
    ok(p.errors.length === 0, who + ' ' + width + ': stripes, no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'kitchen-home', who: '', width: 1280, height: 900, wait: 1600 });
  await L.settle(p, 500);
  ok(await p.evaluate(() => { const r = [...document.querySelectorAll('.k-home .st-row')]; return r.length > 2 && r.every(x => getComputedStyle(x).backgroundColor === 'rgba(0, 0, 0, 0)'); }), 'admin Kitchen, Overview: its rows stay plain');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
