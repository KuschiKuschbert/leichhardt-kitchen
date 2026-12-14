// The admin Inbox, the Dashboard beside it and Find (redesign step 8, 8 Nov 2026, head chef: "b inbox with a dashboard";
// docs/whole-app-redesign-options/brief.md, Chosen and Build step 8). Today opens on the Inbox: today's numbers from the
// nightly record on top, each a tap into its report, then what needs the head chef. On a laptop the rail is dark, with
// Find, the Inbox with its count and the Dashboard over the four rooms. Find goes to any page, a part of the open page or
// a person, from what is already in memory: no reads. Example data only.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const M = require('../js/functions.js');
const path = (...p) => ['kitchens', L.PIN, ...p].join('/');
const DAY = 86400000, last = L.ymd(new Date(L.NOW - DAY)), today = L.ymd(new Date(L.NOW));
const days = [];
for (let i = 29; i >= 0; i--) {
  const t = L.NOW - (i + 1) * DAY, n = 20 + (i % 3), w = i < 7 ? 3 : 1;
  days.push({ day: L.ymd(new Date(t)), p: { n, w: n - 2, t: n - 2 - (i % 4), r: 2, sec: { Larder: 8 }, mins: { Larder: [60, 70, 80] }, who: { sam: 5 } },
    w: { n: w, reason: { excess: w }, sec: { Larder: w }, items: [{ t: 'Brisket', u: 'kg', a: 0.5 * w, n: w }] }, x: { out: 1, in: 0 } });
}
const lastDay = days[days.length - 1], pctLast = Math.round(100 * lastDay.p.t / lastDay.p.n);
const w7 = days.slice(-7).reduce((s, r) => s + r.w.n, 0), w14 = days.slice(-14, -7).reduce((s, r) => s + r.w.n, 0);
const fnAt = (ymd, hm) => M.kat(ymd, M.hmMin(hm));
const booking = M.derive({ id: 'f1', v: 1, status: 'confirmed', name: 'Smith 50th', date: today, start: fnAt(today, '18:00'), loc: 'Beer garden', guests: 60, gu: false, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
  rounds: [{ at: fnAt(today, '18:30'), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'fay', cAt: L.NOW - DAY, confBy: 'fay', confAt: L.NOW - DAY, by: 'fay', upd: L.NOW - 3600000 });
const extra = { ...L.mail(), [path('analysis', 'dashboard')]: { v: 1, generation: 'g1', at: L.NOW - 11 * 3600000, from: days[0].day, to: last, days, needs: { links: 3, training: 0, inTraining: 0 } },
  [path('analysis', 'health')]: { at: L.NOW - 11 * 3600000, status: 'ok' }, [path('functions', 'f1')]: booking };
const bill = p => p.evaluate(() => window.__fake.bill.reduce((n, x) => n + x.n, 0));
const atab = p => p.evaluate(() => LK_PREP.state.atab);
const nums = p => L.waitFor(p, () => document.querySelectorAll('.dsh-inbox .dsh-dtile').length === 3 && /Smith 50th|guests/.test((document.querySelector('.dsh-day') || {}).textContent || ''), null, 10000);
const closeMail = p => p.evaluate(() => { const x = document.querySelector('.mlp-wrap [data-ml="later"]'); if (x) x.click(); });
const findOpen = async (p, how) => {
  if (how === 'key') { await p.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {}); await p.keyboard.press('/'); }
  else await p.click('[data-p="a-find"]:visible');
  await L.waitFor(p, () => document.activeElement && document.activeElement.id === 'fd-q', null, 4000).catch(() => {});
};
const findList = p => p.$$eval('#fd-list .sheet-o', els => els.map(e => e.querySelector('strong').textContent + '|' + e.querySelector('span').textContent));

(async () => {
  const b = await L.start();
  for (const width of [390, 768, 1280]) {
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra, wait: 1600 });
    await nums(p).catch(() => {});
    ok(await txt(p, '.ad-title') === 'Inbox' && await atab(p) === 'inbox', width + ': Today opens on the Inbox, named Inbox');
    const tiles = await p.$$eval('.dsh-dtile', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    ok(tiles.length === 3 && new RegExp('^Prep ticked, \\w+day ' + pctLast + ' ?% ' + lastDay.p.t + ' of ' + lastDay.p.n + ' lines').test(tiles[0]), width + ': the first number is yesterday\'s prep ticked, from the nightly record (' + tiles[0] + ')');
    ok(new RegExp('^Waste, last 7 days ' + w7 + ' ?lines ' + (w7 - w14) + ' more than the 7 days before').test(tiles[1]), width + ': waste in lines against the 7 days before (' + tiles[1] + ')');
    ok(/^Functions today 1 60 guests, the first at 18:00/.test(tiles[2]), width + ': today\'s functions from the live list, with guests and the first start (' + tiles[2] + ')');
    const order = await p.evaluate(() => { const d = document.querySelector('.dsh-day'), n = document.querySelector('.dsh-needs'); return !!d && !!n && !!(n.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING) && /Inbox/.test(n.querySelector('h3').textContent); });
    ok(order, width + ': what needs you sits above today\'s numbers (10 Nov 2026)');
    ok(await p.locator('.dsh-tools, .dsh-heads, .dsh-week').count() === 0, width + ': the period chips, headlines and the week ahead stay on the Dashboard');
    // since 14 Dec 2026 also the overnight check's record (analysis/jobs): three records, once
    const dashReads = await p.evaluate(() => window.__fake.bill.filter(x => /\/analysis\/(dashboard|health|jobs)$/.test(x.path)).length);
    ok(dashReads === 3, width + ': the Inbox reads the nightly record once, three records (' + dashReads + ')');
    // the layout: Find in the dark rail on a laptop, in the heading on a phone and tablet
    const lay = await p.evaluate(() => {
      const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const rail = document.querySelector('.a-nav');
      return { railFind: vis(document.querySelector('.a-find-rail')), headFind: vis(document.querySelector('.a-find-head')), quick: !document.querySelector('.a-quick-list'),
        dark: getComputedStyle(rail).backgroundColor, count: (document.querySelector('[data-g="today"] .a-g-c') || {}).textContent || '', rows: (document.querySelector('.dsh-needs .dsh-panel-head .hint') || {}).textContent || '',
        find44: [...document.querySelectorAll('.a-find')].filter(vis).every(e => e.getBoundingClientRect().height >= 44 - .1) };
    });
    if (width >= 1000) {
      ok(lay.railFind && !lay.headFind && lay.quick && lay.dark === 'rgb(43, 42, 39)', width + ': the laptop rail is dark, with Find and the rooms, nothing pinned above them (' + JSON.stringify(lay) + ')');
      ok(lay.count && new RegExp('^' + lay.count + ' to look at').test(lay.rows), width + ': Home on the rail counts the Inbox rows (' + lay.count + ', ' + lay.rows + ')');
    } else ok(!lay.railFind && lay.headFind && lay.quick, width + ': Find sits in the heading and the rooms stay one row (' + JSON.stringify(lay) + ')');
    ok(lay.find44, width + ': Find is at least 44 px');
    // restyle (head chef, 10 Nov 2026): what needs you comes first, today's numbers follow, and no picked-row pane repeats a
    // row; Inbox and How we're going are Home's first two tabs at every width (3 Dec 2026)
    const inboxOrder = await p.evaluate(() => {
      const vis = e => !!e && e.getClientRects().length > 0, needs = document.querySelector('.dsh-inbox .dsh-needs'), day = document.querySelector('.dsh-inbox .dsh-day');
      return { first: !!needs && !!day && needs.getBoundingClientRect().top < day.getBoundingClientRect().top, pane: document.querySelectorAll('.dsh-pick, .dsh-need-pick').length,
        title: (document.querySelector('.ad-title') || {}).textContent, tabs: ['inbox', 'dashboard'].filter(t => vis(document.querySelector('.a-tab[data-t="' + t + '"]'))).length };
    });
    ok(inboxOrder.first && inboxOrder.pane === 0 && inboxOrder.title === 'Inbox', width + ': the Inbox is called Inbox, puts what needs you before the numbers and has no side pane (' + JSON.stringify(inboxOrder) + ')');
    ok(inboxOrder.tabs === 2, width + ': Inbox and How we\'re going are Home\'s tabs, once');
    ok(!(await L.overflow(p)) && p.errors.length === 0, width + ': no sideways scroll, no page errors ' + p.errors.join(' | '));

    // a number opens its report for the last 7 days
    await closeMail(p);
    await p.click('.dsh-dtile[data-t="waste"]'); await L.settle(p, 300);
    ok(await atab(p) === 'waste' && await p.evaluate(() => LK_PREP.state.statsRange) === 7, width + ': the waste number opens Wastage for the last 7 days');
    await L.adminTab(p, 'inbox'); await L.settle(p, 300);

    // Find: a page by name, with Enter; reads nothing
    await closeMail(p);
    const before = await bill(p);
    await findOpen(p, width >= 1000 ? 'key' : 'tap');
    ok(!!(await p.$('#fd-sheet .sheet-bg')) && await p.evaluate(() => document.activeElement && document.activeElement.id) === 'fd-q', width + ': Find opens as a sheet over the page with the cursor in its box' + (width >= 1000 ? ', from the / key' : ''));
    const all = await findList(p);
    ok(all.length >= 20 && all.indexOf('Order deadlines|Kitchen setup') >= 0 && !all.some(x => /\|Team, Staff and roles$/.test(x)), width + ': before typing it lists every page with its room, and no people yet (' + all.length + ')');
    await p.keyboard.type('deadl', { delay: 20 }); await L.settle(p, 150);
    ok((await findList(p))[0] === 'Order deadlines|Kitchen setup', width + ': typing narrows it (' + (await findList(p)).join(', ') + ')');
    await p.keyboard.press('Enter'); await L.settle(p, 300);
    ok(!(await p.$('#fd-sheet')) && await atab(p) === 'cutoffs' && await p.evaluate(() => document.activeElement && document.activeElement.id) === 'rtitle', width + ': Enter opens Order deadlines, on its heading');
    ok(await bill(p) === before, width + ': Find reads nothing');
    // Saved matches has no tab, but Find knows it by its name and its old one (3 Dec 2026)
    await findOpen(p, 'tap'); await p.keyboard.type('confirmed item links', { delay: 10 }); await L.settle(p, 150);
    ok((await findList(p))[0] === 'Saved matches|Prep, Match item names', width + ': Find finds Saved matches by its old name (' + (await findList(p)).join(', ') + ')');
    await p.keyboard.press('Escape'); await L.settle(p, 200);

    // a person, by a word of their name
    await closeMail(p);
    await findOpen(p, 'tap');
    await p.keyboard.type('ann', { delay: 20 }); await L.settle(p, 150);
    const people = (await findList(p)).filter(x => /\|Team, Staff and roles$/.test(x));
    ok(people.length === 1 && /^Ann/.test(people[0]), width + ': a word finds the person (' + people.join(', ') + ')');
    await p.click('#fd-list .sheet-o:has(span:text-is("Team, Staff and roles"))'); await L.settle(p, 400);
    ok(await atab(p) === 'people' && await p.evaluate(() => LK_PREP.state.personId) === 'ann', width + ': picking them opens their page');

    // a part of the open page: Backup and PIN has two blocks, Find scrolls to the one picked
    await L.adminTab(p, 'tools'); await L.settle(p, 300); await closeMail(p);
    await findOpen(p, 'tap');
    await p.keyboard.type('kitchen pin', { delay: 20 }); await L.settle(p, 150);
    const part = await findList(p);
    ok(part[0] === 'Kitchen PIN|On this page', width + ': the open page\'s parts come first (' + part.join(', ') + ')');
    await p.click('#fd-list .sheet-o');
    // the jump waits for the sheet's own Back to land (up to 600 ms, then two frames), so wait for the jump, not a fixed time
    const where = () => { const h = [...document.querySelectorAll('.a-pane .set-block > .label')].find(e => e.textContent.trim() === 'Kitchen PIN'); return h ? { top: Math.round(h.getBoundingClientRect().top), room: innerHeight - 60, moved: scrollY > 0 } : null; };
    await L.waitFor(p, () => { const h = [...document.querySelectorAll('.a-pane .set-block > .label')].find(e => e.textContent.trim() === 'Kitchen PIN'); const t = h && h.getBoundingClientRect().top; return scrollY > 0 && t >= 0 && t < innerHeight - 60; }, null, 8000).catch(() => {});
    await L.settle(p, 200);
    const top = await p.evaluate(where);
    ok(!!top && top.moved && top.top >= 0 && top.top < top.room, width + ': it scrolls to that part (' + JSON.stringify(top) + ')');

    // Escape and the backdrop close it, and the cursor goes back to Find
    await findOpen(p, 'tap');
    await p.keyboard.press('Escape'); await L.settle(p, 200);
    ok(!(await p.$('#fd-sheet')) && await p.evaluate(() => !!document.activeElement && document.activeElement.matches('[data-p="a-find"]')), width + ': Escape closes Find and gives Find the cursor back');
    await findOpen(p, 'tap');
    await p.mouse.click(5, 5); await L.settle(p, 200);
    ok(!(await p.$('#fd-sheet')), width + ': a tap on the dimmed page closes it');
    ok(p.errors.length === 0, width + ': no page errors after Find ' + p.errors.join(' | '));

    // How we're going is Home's second tab (3 Dec 2026: nothing pinned above the rooms)
    if (width >= 1000) {
      await p.click('[data-p="a-group"][data-g="today"]'); await L.settle(p, 300);
      await p.click('[data-p="a-tab"][data-t="dashboard"]'); await L.settle(p, 400);
      ok(await atab(p) === 'dashboard' && await txt(p, '.ad-title') === 'How we\'re going' && await txt(p, '.ad-eyebrow') === 'Home', width + ': Home\'s How we\'re going opens the Dashboard, named under Home');
    }
    await p.context().close();
  }
  /* Backup and overnight checks (owner chose design M, 14 Dec 2026, docs/nightly-jobs-options/brief.md): the overnight
     check's record (analysis/jobs) makes one row. For the owner a failed backup, lock check or rules publish is red and
     first, with Open in GitHub to the failed job; a stale check is first too; the rest is last. A later venue's head chef
     sees it quiet and last with no button. A read that failed never says fine. Example data only. */
  {
    const H = 3600000, RUN = 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/123/job/456', RUN2 = 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/124/job/457';
    const WF = f => 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/workflows/' + f;
    const J = (st, x) => Object.assign({ st, last: L.NOW - 11 * H, good: L.NOW - 11 * H, url: '', step: '' }, x || {});
    // checked at 05:00 today, after the 03:00 backup and numbers; the lock check ran 2 days ago, the rules 5
    const rec = (jobs, x) => Object.assign({ v: 1, at: L.NOW - 9 * H, jobs: Object.assign({ backup: J('ok'), learn: J('ok'), analysis: J('ok'),
      lock: J('ok', { last: L.NOW - 2 * DAY, good: L.NOW - 2 * DAY }), rules: J('ok', { last: L.NOW - 5 * DAY, good: L.NOW - 5 * DAY }) }, jobs || {}) }, x || {});
    const KEY = path('analysis', 'jobs');
    const rowsOf = p => p.$$eval('.dsh-needs .dsh-need', els => els.map(e => { const b = e.querySelector(':scope > button'), tg = e.querySelector('.dsh-tag');
      return { cls: e.className, tag: tg ? tg.textContent : '', tagCls: tg ? tg.className : '', title: (e.querySelector('.dsh-need-title') || {}).textContent || '', detail: (e.querySelector('.dsh-need-detail') || {}).textContent || '',
        btn: b ? b.textContent : '', act: b ? b.getAttribute('data-dsh') : '', u: b ? b.getAttribute('data-u') : '', bcls: b ? b.className : '' }; }));
    const clearText = p => p.evaluate(() => (document.querySelector('.dsh-needs .dsh-clear') || {}).textContent || '');
    const isJob = r => /Backup and overnight checks|Overnight checks|nightly backup|lock check|safety rules|nightly numbers|suggestions/.test(r.title);
    const open = async (record, until, o) => {
      const x = Object.assign({}, extra, (o && o.extra) || {});
      if (record !== undefined) x[KEY] = record;
      const p = await L.open(b, '#/admin', Object.assign({ admin: true, adminPage: '', who: '', width: 390, height: 900, wait: 1600 }, o || {}, { extra: x }));
      // who fixes it is known once the platform owner's id is read (canFix null until then draws the quiet form)
      if (!(o && o.platWait === false)) await L.waitFor(p, () => window.LK_PREP.state.platformSt === 'ok', null, 8000).catch(() => {});
      await L.waitFor(p, u => new RegExp(u).test((document.querySelector('.dsh-needs') || {}).textContent || ''), until, 10000).catch(() => {});
      await L.settle(p, 300);
      return p;
    };

    // a failed backup: red and first for the owner, before Today's team, with Open in GitHub to the failed job
    for (const width of [390, 1280]) {
      const p = await open(rec({ backup: J('failed', { last: L.NOW - 10 * H, good: L.NOW - 35 * H, url: RUN, step: 'Check the key is there before reading anything' }) }), 'Open in GitHub', { width });
      const r = await rowsOf(p), f = r[0] || {};
      ok(f.title === 'The nightly backup failed' && f.tag === 'Failed' && /dsh-need-due/.test(f.cls) && /dsh-tag-bad/.test(f.tagCls) && /^No copy since .+ at \d\d:\d\d\.$/.test(f.detail),
        width + ': a failed backup is the first row, red, saying when the last copy was (' + JSON.stringify(f) + ')');
      ok(f.btn === 'Open in GitHub' && f.act === 'gh' && f.u === RUN && f.bcls === 'btn', width + ': its button opens the failed job in GitHub (' + f.act + ' ' + f.u + ' ' + f.bcls + ')');
      ok(r.filter(isJob).length === 1 && r.findIndex(x => x.title === 'Today\'s team') > 0, width + ': one row for the checks, above Today\'s team (' + r.map(x => x.title).join(' / ') + ')');
      ok(!/nightly run finished/i.test(await L.txt(p, '.dsh-needs')), width + ': the old Nightly run words are gone');
      // measured contrast: the Failed tag and the mail row's tag each read at 4.5:1 or more on their own background
      const cr = await p.evaluate(() => {
        const rgb = s => (s.match(/[\d.]+/g) || []).map(Number), lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
        const bg = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0)) return c; } return [255, 255, 255]; };
        const ratio = e => { if (!e) return 0; const a = lum(rgb(getComputedStyle(e).color)), z = lum(bg(e)); return Math.round((Math.max(a, z) + .05) / (Math.min(a, z) + .05) * 100) / 100; };
        const tags = [...document.querySelectorAll('.dsh-needs .dsh-need .dsh-tag')];
        return { failed: ratio(tags.find(t => t.textContent === 'Failed')), mail: ratio(tags.find(t => /mail/.test(t.closest('.dsh-need').textContent))) };
      });
      ok(cr.failed >= 4.5 && cr.mail >= 4.5, width + ': the Failed and mail tags each meet 4.5:1 (' + JSON.stringify(cr) + ')');
      if (width >= 1000) {
        const c = await p.evaluate(() => ({ rows: document.querySelectorAll('.dsh-needs .dsh-need').length, badge: (document.querySelector('[data-g="today"] .a-g-c') || {}).textContent || '' }));
        ok(c.badge === String(c.rows), width + ': the rail counts the row like any other (' + JSON.stringify(c) + ')');
      }
      await p.evaluate(() => { window.open = (...a) => { window.__opened = a; return null; }; });
      await p.click('.dsh-needs [data-dsh="gh"]'); await L.settle(p, 200);
      ok(JSON.stringify(await p.evaluate(() => window.__opened)) === JSON.stringify([RUN, '_blank', 'noopener']), width + ': the tap opens the failed job in a new tab');
      ok(!p.errors.length && !(await L.overflow(p)), width + ': no page errors, no sideways scroll ' + p.errors.join(' | '));
      await p.context().close();
    }

    // two failures make one row: the worst, without its time, and one short sentence for the next; three say how many more
    let p = await open(rec({ backup: J('failed', { good: L.NOW - 35 * H, url: RUN }), lock: J('failed', { last: L.NOW - DAY, good: L.NOW - 8 * DAY, url: RUN2 }) }), 'failed too');
    let r = await rowsOf(p);
    ok(r.filter(isJob).length === 1 && r[0].title === 'The nightly backup failed' && /^No copy since [^.]+\. The lock check failed too\.$/.test(r[0].detail) && !/\d\d:\d\d/.test(r[0].detail),
      'two failures: one row, the backup first, "The lock check failed too." (' + r[0].detail + ')');
    await p.context().close();
    p = await open(rec({ backup: J('failed', { url: RUN }), lock: J('failed', { url: RUN2 }), rules: J('failed', { url: RUN2 }) }), 'more\\.');
    r = await rowsOf(p);
    ok(/The lock check failed too\. And 1 more\.$/.test(r[0].detail), 'three failures: the third is counted (' + r[0].detail + ')');
    await p.context().close();

    // a check that has not run for more than 36 hours: first, Not run, to the overnight check's page
    p = await open(rec({}, { at: L.NOW - 40 * H }), 'Overnight checks not run');
    r = await rowsOf(p);
    ok(r[0] && r[0].title === 'Overnight checks not run' && r[0].tag === 'Not run' && /dsh-need-att/.test(r[0].cls) && /^None since [^.]+, so the backup is not checked\.$/.test(r[0].detail) && !/\d\d:\d\d/.test(r[0].detail),
      'a stale check is the first row, Not run (' + JSON.stringify(r[0]) + ')');
    ok(r[0].act === 'gh' && r[0].u === WF('overnight-check.yml') && r[0].bcls === 'btn dark', 'its button opens the overnight check\'s page (' + r[0].u + ')');
    await p.context().close();

    // Learn failed, the numbers fine: last, amber, to the failed job
    p = await open(rec({ learn: J('failed', { good: L.NOW - 35 * H, url: RUN2 }) }), 'suggestions did not update');
    r = await rowsOf(p);
    const lr = r[r.length - 1] || {};
    ok(lr.title === 'Prep and order suggestions did not update' && lr.tag === 'Failed' && /dsh-need-att/.test(lr.cls) && /^The numbers here did\. Last good suggestions: .+ at \d\d:\d\d\.$/.test(lr.detail) && lr.u === RUN2 && lr.bcls === 'btn dark',
      'Learn failed with the numbers fine: the last row, not red, to the failed job (' + JSON.stringify(lr) + ')');
    await p.context().close();

    // the last row of the checks, as a plain record, for the cases below
    const jobRow = async p => { const x = (await rowsOf(p)).filter(isJob); return x.length === 1 ? x[0] : { n: x.length }; };
    const dash = (x) => Object.assign({}, extra[path('analysis', 'dashboard')], x);
    // Learn failed while the check could not find the numbers' step: no "The numbers here did." beside a sentence that says otherwise
    p = await open(rec({ learn: J('failed', { good: L.NOW - 35 * H, url: RUN2 }), analysis: J('missing', { last: 0, good: 0 }) }), 'could not be checked either');
    r = await jobRow(p);
    ok(r.title === 'Prep and order suggestions did not update' && /^Last good suggestions: [^.]+\. The nightly numbers could not be checked either\.$/.test(r.detail),
      'Learn failed, the numbers not found: it never says the numbers did (' + JSON.stringify(r) + ')');
    await p.context().close();
    // Learn failed and the numbers more than 36 hours old: the old numbers are said too
    p = await open(rec({ learn: J('failed', { good: L.NOW - 35 * H, url: RUN2 }) }), 'did not run either', { extra: { [path('analysis', 'dashboard')]: dash({ at: L.NOW - 40 * H }) } });
    r = await jobRow(p);
    ok(r.title === 'Prep and order suggestions did not update' && /^Last good suggestions: [^.]+\. The nightly numbers did not run either\.$/.test(r.detail),
      'Learn failed, the numbers 40 hours old: it never says the numbers did (' + JSON.stringify(r) + ')');
    await p.context().close();

    // Not run (late, judged on the phone): the backup more than 27 hours ago, with a button to its workflow page
    p = await open(rec({ backup: J('ok', { last: L.NOW - 30 * H, good: L.NOW - 30 * H }) }), 'backup did not run');
    r = await rowsOf(p);
    let jr = r[r.length - 1] || {};
    ok(jr.title === 'The nightly backup did not run' && jr.tag === 'Not run' && /dsh-need-att/.test(jr.cls) && /^No copy since .+ at \d\d:\d\d\.$/.test(jr.detail) && jr.act === 'gh' && jr.u === WF('nightly-backup.yml') && r.filter(isJob).length === 1,
      'a backup 30 hours ago: Not run, last, to the backup\'s page (' + JSON.stringify(jr) + ')');
    await p.context().close();
    // the lock check never found: Not run, no Last good
    p = await open(rec({ lock: J('none', { last: 0, good: 0 }) }), 'lock check did not run');
    jr = await jobRow(p);
    ok(jr.tag === 'Not run' && jr.title === 'The lock check did not run' && jr.detail === 'It checks private pages stay private, every Monday at 04:00.' && jr.u === WF('lock-probe.yml'),
      'no lock check found: Not run, to its page (' + JSON.stringify(jr) + ')');
    await p.context().close();
    // learn and analysis both not found: one row, named once
    p = await open(rec({ learn: J('missing', { last: 0, good: 0 }), analysis: J('missing', { last: 0, good: 0 }) }), 'could not be checked');
    jr = await jobRow(p);
    ok(jr.tag === 'Not checked' && jr.title === 'The nightly numbers could not be checked' && jr.detail === 'The overnight check could not find it in GitHub.' && jr.u === WF('nightly-learning.yml'),
      'learn and analysis not found: one row, the numbers named once (' + JSON.stringify(jr) + ')');
    await p.context().close();

    // the older signs still count: the run said it failed after the numbers were made
    const hFail = { [path('analysis', 'health')]: { at: L.NOW - 2 * H, status: 'failed' } };
    p = await open(rec(), 'did not update', { extra: hFail });
    r = await rowsOf(p);
    jr = r[r.length - 1] || {};
    ok(jr.title === 'The nightly numbers did not update' && jr.tag === 'Failed' && /dsh-need-att/.test(jr.cls) && /^The numbers here are from .+ at \d\d:\d\d\.$/.test(jr.detail) && jr.u === WF('nightly-learning.yml') && r.filter(isJob).length === 1,
      'the run said failed, the jobs fine: the numbers did not update, last (' + JSON.stringify(jr) + ')');
    await p.context().close();
    // the numbers more than 36 hours old
    p = await open(rec(), 'numbers did not run', { extra: { [path('analysis', 'dashboard')]: dash({ at: L.NOW - 40 * H }) } });
    jr = await jobRow(p);
    ok(jr.title === 'The nightly numbers did not run' && jr.tag === 'Not run' && /^The numbers here are from .+ at \d\d:\d\d\.$/.test(jr.detail),
      'numbers 40 hours old: the nightly numbers did not run (' + JSON.stringify(jr) + ')');
    await p.context().close();
    // the record could not be read and the older signs say failed: that row, saying the rest could not be read
    p = await open(undefined, 'could not be read', { extra: Object.assign({ [KEY]: rec() }, hFail), failReads: 'analysis/jobs$' });
    jr = await jobRow(p);
    ok(jr.title === 'The nightly numbers did not update' && /^The numbers here are from .+ at \d\d:\d\d\. The other checks could not be read\.$/.test(jr.detail),
      'a refused read and a failed run: the failed numbers, and the rest could not be read (' + JSON.stringify(jr) + ')');
    await p.context().close();

    // a damaged address draws no button
    p = await open(rec({ backup: J('failed', { url: 'https://evil.example/actions/runs/1/job/2' }) }), 'nightly backup failed');
    r = await rowsOf(p);
    ok(r[0] && r[0].title === 'The nightly backup failed' && !r[0].btn && await p.locator('[data-dsh="gh"]').count() === 0, 'a failed job whose address is not GitHub\'s draws no button (' + JSON.stringify(r[0]) + ')');
    await p.context().close();

    // the record could not be read: Not checked, with Refresh, never "fine"; the numbers above still show
    p = await open(undefined, 'Could not read them', { extra: { [KEY]: rec() }, failReads: 'analysis/jobs$' });
    r = await rowsOf(p);
    const nr = r[r.length - 1] || {};
    ok(nr.title === 'Backup and overnight checks' && nr.tag === 'Not checked' && nr.detail === 'Could not read them, so nothing here says they are fine.' && nr.act === 'refresh' && nr.btn === 'Refresh' && /dsh-need-wait/.test(nr.cls),
      'a refused read: Not checked, last, with Refresh (' + JSON.stringify(nr) + ')');
    ok(!/overnight checks fine/.test(await clearText(p)) && await p.locator('.dsh-inbox .dsh-dtile').count() >= 2, 'a refused read never says fine, and today\'s numbers still show');
    await p.context().close();

    // no record yet: Not checked yet, last, no button
    p = await open(undefined, 'Not checked yet');
    r = await rowsOf(p);
    const yr = r[r.length - 1] || {};
    ok(yr.title === 'Backup and overnight checks' && yr.tag === 'Not checked yet' && yr.detail === 'The first check runs tonight, after 05:00.' && !yr.btn, 'no record yet: Not checked yet, last, no button (' + JSON.stringify(yr) + ')');
    await p.context().close();

    // all fine: no row, and the quiet line says when it was checked; reads three records once
    p = await open(rec(), 'overnight checks fine');
    r = await rowsOf(p);
    ok(!r.some(isJob) && /Backup and overnight checks fine, last checked today at 05:00\./.test(await clearText(p)), 'all fine: no row, the quiet line says checked today at 05:00 (' + await clearText(p) + ')');
    const reads = await p.evaluate(() => window.__fake.bill.filter(x => /\/analysis\/(dashboard|health|jobs)$/.test(x.path)).map(x => x.path.split('/').pop()).sort().join());
    ok(reads === 'dashboard,health,jobs', 'opening the Inbox reads the three records once (' + reads + ')');
    await p.context().close();
    // fine, but checked before the latest backup: no clause
    p = await open(rec({ backup: J('ok', { last: L.NOW - 8 * H, good: L.NOW - 8 * H }) }), 'Nothing waiting');
    ok(!(await rowsOf(p)).some(isJob) && !/overnight checks fine/.test(await clearText(p)), 'checked before the latest backup: no row, and no fine clause (' + await clearText(p) + ')');
    await p.context().close();
    // the morning before tonight's check (as at 03:15): yesterday's check after yesterday's backup names its day, never "today"
    p = await open(rec({ backup: J('ok', { last: L.NOW - 20 * H, good: L.NOW - 20 * H }), learn: J('ok', { last: L.NOW - 20 * H, good: L.NOW - 20 * H }) }, { at: L.NOW - 19 * H }), 'overnight checks fine');
    const yclause = await clearText(p);
    ok(/Backup and overnight checks fine, last checked /.test(yclause) && !/last checked today/.test(yclause), 'checked yesterday: the clause names the day, not today (' + yclause + ')');
    await p.context().close();

    // a later venue's head chef: Owner to fix, quiet, last, no button, still counted
    const VK = 'kitchens/' + L.PIN + '/';
    const vpeople = [
      { id: 'hc', name: 'Hana', role: 'head', add: true, tick: true, del: true, ping: true, active: true },
      { id: 'plat-1', name: 'Pat', role: 'sous', add: true, tick: true, del: false, ping: true, active: true },
      { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
      { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true }];
    const venue = { [VK + 'config/main']: { people: vpeople, headId: 'hc', sousIds: ['hc', 'plat-1', 'sam'], pingIds: ['hc', 'plat-1', 'sam'], delIds: ['hc', 'plat-1', 'sam'], showBadges: true, staffSee: { cleaning: true } },
      [VK + 'config/platform']: { id: 'plat-1' }, [VK + 'pinset/plat-1']: { at: 1 }, [VK + 'staffpins/plat-1']: { hash: L.sha('lk:plat-1:6161') } };
    const venueInit = () => {
      window.__fakePlatform = { email: 'platform@test.local', id: 'plat-1' };
      window.__fakeGoogleUser = { uid: 'google-plat', email: 'platform@test.local', emailVerified: true, isAnonymous: false, authTime: Math.floor(Date.now() / 1000) };
    };
    p = await open(rec({ backup: J('failed', { good: L.NOW - 35 * H, url: RUN }) }), 'Owner to fix', { width: 1280, extra: venue, init: venueInit });
    r = await rowsOf(p);
    const vr = r[r.length - 1] || {};
    ok(vr.tag === 'Owner to fix' && vr.title === 'The nightly backup failed' && /dsh-need-wait/.test(vr.cls) && /^No copy since .+ at \d\d:\d\d\. The book's owner fixes this\. Tell them if it is still here tomorrow\.$/.test(vr.detail) && !vr.btn,
      'a later venue\'s head chef: Owner to fix, last, no button (' + JSON.stringify(vr) + ', ' + await p.evaluate(() => LK_PREP.state.platformSt + '/' + LK_PREP.state.platformId) + ')');
    ok(r.filter(isJob).length === 1 && !r.some(x => isJob(x) && /dsh-need-due/.test(x.cls)) && await p.locator('[data-dsh="gh"]').count() === 0, 'a later venue: one quiet row for the checks, nothing red, no GitHub button');
    const vc = await p.evaluate(() => ({ rows: document.querySelectorAll('.dsh-needs .dsh-need').length, badge: (document.querySelector('[data-g="today"] .a-g-c') || {}).textContent || '' }));
    ok(vc.badge === String(vc.rows), 'a later venue: the row is still counted (' + JSON.stringify(vc) + ')');
    ok(!p.errors.length, 'a later venue: no page errors ' + p.errors.join(' | '));
    await p.context().close();
    // while it is not known whose kitchen this is (the platform owner's id could not be read): the quiet form, no button
    p = await open(rec({ backup: J('failed', { good: L.NOW - 35 * H, url: RUN }) }), 'Owner to fix', { width: 1280, extra: venue, failReads: 'config/platform$', platWait: false,
      init: () => { window.__fakePlatform = { email: 'platform@test.local', id: 'plat-1' }; window.__fake.failApp = '[DEFAULT]'; } });
    r = await rowsOf(p);
    const ur = r[r.length - 1] || {};
    ok(await p.evaluate(() => LK_PREP.state.platformSt) !== 'ok' && ur.tag === 'Owner to fix' && ur.title === 'The nightly backup failed' && /dsh-need-wait/.test(ur.cls) && !ur.btn && await p.locator('[data-dsh="gh"]').count() === 0,
      'not known yet whose kitchen: Owner to fix, last, no button (' + JSON.stringify(ur) + ', ' + await p.evaluate(() => LK_PREP.state.platformSt) + ')');
    await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
