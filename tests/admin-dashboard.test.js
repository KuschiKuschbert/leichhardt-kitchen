// The admin Dashboard (3 Nov 2026): one nightly record, tiles that match Insights' counting, three headlines,
// readable charts, links into the reports, and honest failed or missing states. Example data only.
const L = require('./lib');
const { R, ok } = L.results();
const path = (...p) => ['kitchens', L.PIN, ...p].join('/');
const DAY = 86400000, last = L.ymd(new Date(L.NOW - DAY));
const hostile = '<img src=x onerror="window.__dshInjected=1">';
// 90 finished days. Mondays to Sundays get different loads; the last 7 days waste more; Garnish is slowest.
function rows() {
  const out = [];
  for (let i = 89; i >= 0; i--) {
    const t = L.NOW - (i + 1) * DAY, day = L.ymd(new Date(t)), dw = new Date(t).getDay(), busy = dw === 5 || dw === 6 ? 2 : 1;
    const n = 20 * busy + (i % 3), tk = n - 2 - (i % 4), w = i < 7 ? 3 : 1;
    out.push({ day, p: { n, w: n - 2, t: tk, r: 2, sec: { Larder: 8 * busy, Grill: 6 * busy, Garnish: 4 * busy + (i % 3) }, mins: { Larder: [60, 70, 80], Grill: [40, 45, 50], Garnish: [200, 210, 220] }, who: { sam: 5 + (i % 3) } },
      w: { n: w, reason: { excess: w - (i < 7 ? 1 : 0), ...(i < 7 ? { expired: 1 } : {}) }, sec: { Larder: w }, items: [{ t: i === 0 ? hostile : 'Brisket', u: 'kg', a: 0.5 * w, n: w }] },
      x: { out: 1, in: i % 2 } });
  }
  return out;
}
const days = rows();
const sum = (list, f) => list.reduce((s, r) => s + f(r), 0);
const last30 = days.slice(-30), pct30 = Math.round(100 * sum(last30, r => r.p.t) / sum(last30, r => r.p.n));
const extra = { [path('analysis', 'dashboard')]: { v: 1, generation: 'g1', at: L.NOW - 11 * 3600000, from: days[0].day, to: last, days },
  [path('analysis', 'health')]: { at: L.NOW - 11 * 3600000, status: 'ok' },
  // the overnight check (14 Dec 2026): every job fine, checked at 05:00 after the 03:00 backup
  [path('analysis', 'jobs')]: { v: 1, at: L.NOW - 9 * 3600000, jobs: Object.fromEntries(['backup', 'learn', 'analysis', 'lock', 'rules'].map(k => [k, { st: 'ok', last: L.NOW - 11 * 3600000, good: L.NOW - 11 * 3600000, url: '', step: '' }])) } };
// three records since 14 Dec 2026: the numbers, the run's health and the overnight check
const dashReads = p => p.evaluate(() => window.__fake.bill.filter(b => /\/analysis\/(dashboard|health|jobs)$/.test(b.path)).length);
const ready = p => L.waitFor(p, () => document.querySelectorAll('.dsh-cmp-t tbody tr').length === 6, null, 10000);
// Since redesign step 8 (8 Nov 2026) Today opens on the Inbox (today's numbers, then what needs you, the To do before)
// and the Dashboard is the page beside it: the same nightly record, read once for both.
const inbox = p => L.waitFor(p, () => !!document.querySelector('.dsh-inbox .dsh-needs'), null, 10000);
const inboxNums = p => L.waitFor(p, () => document.querySelectorAll('.dsh-inbox .dsh-dtile').length >= 2, null, 10000);
const toDash = async p => { await L.adminTab(p, 'dashboard'); await ready(p); };

(async () => {
  const b = await L.start();
  for (const width of [390, 768, 1280]) {
    const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra, wait: 1600 });
    await inboxNums(p);
    ok(await L.txt(p, '.ad-title') === 'Inbox' && await L.txt(p, '.ad-eyebrow') === 'Home' && await p.evaluate(() => LK_PREP.state.atab) === 'inbox', width + ': a first visit opens the Inbox, named Inbox under Today');
    await toDash(p);
    ok(await p.locator('.dsh-needs').count() === 0 && await p.locator('.dsh-dtile').count() === 0, width + ': the Dashboard leaves today\'s numbers and the Inbox to the Inbox');
    ok(await p.locator('.dsh-head').count() === 3 && await L.txt(p, '.ad-title') === 'How we\'re going', width + ': the Dashboard is named How we\'re going, with three written headlines');
    ok(/Worse, last 7 days/.test(await L.txt(p, '.dsh-heads')) && await p.locator('.dsh-head .dsh-more').evaluateAll(b => b.every(x => /^Open (Prep list|Wastage)$/.test(x.textContent))), width + ': each headline names its period and the report it opens');
    // the Open buttons say the admin pages' own names (13 Dec 2026, A_TAB_NAMES): Prep list, never the older Insights
    const opens = await p.locator('.dsh-more').allInnerTexts();
    ok(opens.filter(t => t.trim() === 'Open Prep list').length >= 2 && opens.some(t => t.trim() === 'Order deadlines') && !opens.some(t => /Insights|^Cut-offs$/.test(t.trim())), width + ': the Open buttons say Prep list and Order deadlines, not Insights or Cut-offs (' + opens.join(' | ') + ')');
    const heads = await L.txt(p, '.dsh-heads');
    ok(/Waste is up: \d+ lines in the last 7 days, 7 the 7 before\./.test(heads) && /Garnish was the slowest section to tick/.test(heads), width + ': headlines say what changed in plain words (' + heads.slice(0, 160) + ')');
    const cell = await L.txt(p, '.dsh-cmp-t tbody tr:first-child td');
    ok(cell.replace(/\s/g, '') === pct30 + '%', width + ': ticked off counts all lines like Insights (' + cell + ' vs ' + pct30 + '%)');
    ok(await p.locator('.dsh-tile, .dsh-plot').count() === 0 && /Up 14, worse|worse/.test(await L.txt(p, '.dsh-cmp')), width + ': one comparison table in place of the tiles and the prep chart, the change in words');
    ok(await p.locator('#dsh-charts-body[hidden]').count() === 1 && await p.locator('[data-dsh="charts"][aria-expanded="false"]').count() === 1, width + ': the charts wait behind one button');
    ok(/30 days before/.test(await L.txt(p, '.dsh-range')), width + ': the 30 days are compared with the 30 before');
    ok(await dashReads(p) === 3, width + ': opening the Dashboard reads three records');
    ok(!await L.overflow(p), width + ': no sideways scroll');

    await p.click('[data-dsh="period"][data-v="90"]'); await L.settle(p, 200);
    ok(/no earlier period/.test(await L.txt(p, '.dsh-range')) && /No earlier 90 days/.test(await L.txt(p, '.dsh-cmp')) && !/Same as before/.test(await L.txt(p, '.dsh-cmp-t tbody')), width + ': 90 days says there is nothing earlier to compare');
    await p.click('[data-dsh="period"][data-v="7"]'); await L.settle(p, 200);
    ok(/7 days before/.test(await L.txt(p, '.dsh-range')) && await dashReads(p) === 3, width + ': changing the period reads nothing more');
    ok(!await L.overflow(p), width + ': no sideways scroll after changing the period');

    await p.click('[data-dsh="charts"]'); await L.settle(p, 200);
    ok(await p.locator('#dsh-charts-body:not([hidden]) .dsh-bar').count() > 0 && await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-dsh') === 'charts') && await dashReads(p) === 3, width + ': Show opens the charts in place, keeps focus on the button and reads nothing');
    await p.click('[data-dsh="period"][data-v="7"]'); await L.settle(p, 200);
    ok(await p.locator('[data-dsh="charts"][aria-expanded="true"]').count() === 1, width + ': the charts stay open through a redraw');
    await p.focus('.dsh-bar');
    ok(/lines/.test(await L.txt(p, '.dsh-panel > .dsh-tip')), width + ': a focused bar says its numbers');
    ok(await p.evaluate(() => window.__dshInjected) === undefined && (await L.txt(p, '.dsh-items')).includes('<img'), width + ': item names from the record are shown as words, never markup');

    await p.click('.dsh-cmp-t [data-t="waste"]'); await L.settle(p, 300);
    ok(await p.evaluate(() => LK_PREP.state.atab) === 'waste' && await p.evaluate(() => LK_PREP.state.statsRange) === 7 && await p.evaluate(() => (LK_PREP.state.wh || {}).period) === '7', width + ': a tile opens its report with the same period, and Wastage shows it');
    await L.adminTab(p, 'dashboard');
    await ready(p);
    ok(await dashReads(p) === 3, width + ': coming back reuses the numbers already read');
    await p.click('[data-dsh="refresh"]'); await ready(p); await L.settle(p, 200);
    ok(await dashReads(p) === 6, width + ': Refresh reads the three records again');
    await p.context().close();
  }

  // Needs you: open mail, minutes still to sign and an overdue action, a transfer not back, each opening its page.
  const ago = d => L.ymd(new Date(L.NOW - d * DAY));
  const loan = { dir: 'out', venue: 'Venue B', person: 'Jo', text: 'Butter', amount: 2, unit: 'kg', note: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 9 * DAY, deleted: false, by: 'bo' };
  const waiting = { ...extra, ...L.mail(), [path('analysis', 'dashboard')]: { ...extra[path('analysis', 'dashboard')], needs: { links: 3, training: 5, inTraining: 2 } },
    [path('minutes', 'mx')]: { no: 3, v: 1, status: 'published', date: ago(5), start: '14:00', loc: 'Kitchen', chair: 'sam', taker: 'sam', att: [{ id: 'ann', st: 'present' }, { id: 'sam', st: 'present' }],
      guests: '', decisions: 'Fryer oil every Monday', menu: '', safety: '', dates: '', other: '', acts: [{ text: 'Fix the cool room seal', who: 'sam', by: ago(2), st: 'open' }], next: '',
      pubAt: L.NOW - 5 * DAY, removed: false, at: L.NOW - 5 * DAY, upd: L.NOW - 5 * DAY },
    [path('minutes', 'mx', 'signs', '1_sam')]: { v: 1, st: 'read', at: L.NOW - 4 * DAY, name: 'Sam', by: 'sam' },
    [path('transfers', ago(9), 'lines', 'l1')]: loan, [path('transferOpen', ago(9) + '_l1')]: { date: ago(9), lineId: 'l1', record: loan, open: true } };
  for (const width of [390, 768, 1280]) {
    const q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 844, extra: waiting, wait: 1600 });
    await inboxNums(q);
    await L.waitFor(q, () => { const t = (document.querySelector('.dsh-needs') || {}).textContent || ''; return /kitchen mails open/.test(t) && /still to sign/.test(t) && /not returned/.test(t); }, null, 10000).catch(() => {});
    const needs = await L.txt(q, '.dsh-needs');
    ok(/3 kitchen mails open/.test(needs), width + ': Needs you counts the open kitchen mail (' + needs.slice(0, 200) + ')');
    // To do (4 Nov 2026, design B), the Inbox since redesign step 8 (8 Nov 2026): Today opens on it, today's numbers above
    // it, with the open mail itself, most urgent first, worked in place
    ok(await q.evaluate(() => { const t = document.querySelector('.dsh-needs'), day = document.querySelector('.dsh-day'); return !!t && !!day && /Inbox/.test(t.querySelector('h3').textContent) && !!(t.compareDocumentPosition(day) & Node.DOCUMENT_POSITION_FOLLOWING); }), width + ': the Inbox is Today\'s first page, what needs you above today\'s numbers');
    const priorities = await q.evaluate(() => {
      const list = document.querySelector('.dsh-inbox .dsh-need-list');
      const mail = list.querySelector('.dsh-todo-mail');
      const actions = [...list.querySelectorAll('.dsh-need > .btn')];
      const last = [...list.querySelectorAll('.dsh-need')].at(-1);
      const minutes = list.querySelector('.dsh-need > [data-t="minutes"]');
      const button = minutes.getBoundingClientRect();
      const row = minutes.closest('li').getBoundingClientRect();
      const tabs = document.querySelector('.tabbar')?.getBoundingClientRect();
      const fold = tabs?.height ? Math.min(tabs.top, innerHeight) : innerHeight;
      return { mailLast: list.lastElementChild === mail && mail.getBoundingClientRect().top >= last.getBoundingClientRect().bottom,
        targets: actions.every(action => { const rect = action.getBoundingClientRect(); return rect.height >= 44 && rect.width >= 44; }),
        beside: button.right === row.right && button.top < row.bottom && button.top >= row.top,
        minutesVisible: !!minutes && button.top >= 0 && button.bottom <= fold && scrollY === 0 };
    });
    ok(priorities.mailLast, width + ': the priority queue is before the actual mail details in reading and visual order');
    ok(priorities.targets && priorities.beside, width + ': the original priority controls sit on the right and have 44 px targets');
    ok(priorities.minutesVisible, width + ': late minutes can be opened from the first screen without revealing anything');
    const rows = await q.$$eval('.dsh-needs .dsh-ml .ml-row', els => els.map(e => e.querySelector('.ml-text').textContent));
    ok(rows.length === 3 && /Cool room door seal/.test(rows[0]) && /Fryer 2/.test(rows[1]), width + ': To do lists the open mail, food safety first (' + rows.join(' | ') + ')');
    await L.waitFor(q, () => ['m1', 'm2', 'm3'].every(id => (window.__fake.dump()['kitchens/000000/mail/' + id] || {}).seen === true), null, 8000).catch(() => {});
    ok(await q.evaluate(() => ['m1', 'm2', 'm3'].every(id => (window.__fake.dump()['kitchens/000000/mail/' + id] || {}).seen === true)), width + ': mail shown in To do counts as seen, as on Kitchen mail');
    ok(await q.locator('.mlp-wrap').count() === 0, width + ': the mail pop-up stays away while To do shows the mail');
    await q.click('.dsh-needs .ml-row:first-child [data-p="ml-tick"]');
    await L.waitFor(q, () => (window.__fake.dump()['kitchens/000000/mail/m2'] || {}).done === true && document.querySelectorAll('.dsh-needs .dsh-ml .ml-row').length === 2, null, 8000).catch(() => {});
    ok(await q.evaluate(() => (window.__fake.dump()['kitchens/000000/mail/m2'] || {}).done === true) && /2 kitchen mails open/.test(await L.txt(q, '.dsh-needs')) && await q.locator('.dsh-needs .dsh-ml .ml-row').count() === 2, width + ': ticking a line in To do marks it done and takes it off the list');
    ok(/Late/.test(needs) && /still to sign/.test(needs) && /1 of \d+ signed/.test(needs), width + ': Needs you says who has not signed the late minutes');
    ok(/1 meeting action past the date/.test(needs), width + ': Needs you lists the overdue meeting action');
    ok(/3 name links to check/.test(needs) && !/training review/.test(needs) && !/in training/i.test(needs), width + ': Needs you shows the item links count from the nightly run, and no training reviews (retired 10 Nov 2026) though the record still has them');
    ok(/1 transfer not returned/.test(needs) && /Oldest: Butter to Venue B, 9 days/.test(needs), width + ': Needs you lists the transfer not back, with the oldest');
    ok(/Backup and overnight checks fine, last checked today at 05:00\./.test(needs) && !/nightly run finished/i.test(needs), width + ': the overnight checks count as clear when every job passed (14 Dec 2026)');
    ok(!await L.overflow(q), width + ': no sideways scroll with Needs you');
    // The existing mail pop-up comes up by itself when mail is open; close it like a person would.
    await q.evaluate(() => { const x = document.querySelector('.mlp-wrap [data-ml="later"]'); if (x) x.click(); }); await L.settle(q, 300);
    await q.click('.dsh-needs [data-dsh="open"][data-t="mail"]'); await L.settle(q, 300);
    ok(await q.evaluate(() => LK_PREP.state.atab) === 'mail', width + ': Open mail opens the Kitchen mail page');
    await L.adminTab(q, 'inbox'); await inbox(q);
    await q.evaluate(() => { const x = document.querySelector('.mlp-wrap [data-ml="later"]'); if (x) x.click(); }); await L.settle(q, 200);
    await q.click('.dsh-needs [data-dsh="open"][data-t="references"]'); await L.settle(q, 300);
    ok(await q.evaluate(() => LK_PREP.state.atab) === 'references', width + ': the item links row opens the Review desk');
    await q.context().close();
  }
  // The week ahead: functions from the live list, cut-offs from the head chef's settings, the usual busy days. No reads.
  const M = require('../js/functions.js'), today = L.ymd(new Date(L.NOW)), d2 = M.addDays(today, 2), d1 = M.addDays(today, 1);
  const fnAt = (ymd, hm) => M.kat(ymd, M.hmMin(hm));
  const booking = (id, o) => M.derive({ id, v: 1, status: o.status || 'confirmed', name: o.name, date: o.date, start: fnAt(o.date, '18:00'), loc: 'Beer garden', guests: 60, gu: false, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    rounds: [{ at: fnAt(o.date, '18:30'), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'fay', cAt: L.NOW - DAY, confBy: 'fay', confAt: L.NOW - DAY, by: 'fay', upd: L.NOW - 3600000,
    ...(o.status === 'cancelled' ? { canBy: 'fay', canAt: L.NOW - 1800000 } : {}) });
  const cfgKey = path('config', 'main'), dow2 = new Date(d2 + 'T12:00:00Z').getUTCDay();
  const weekly = { ...extra, [cfgKey]: { ...L.seed()[cfgKey], cutoffs: [{ id: 'pfd', name: 'PFD', dd: [dow2], at: 15 * 60, pre: 1 }] },
    [path('functions', 'f1')]: booking('f1', { name: 'Smith 50th', date: d2 }), [path('functions', 'f2')]: booking('f2', { name: 'Called off', date: d2, status: 'cancelled' }),
    [path('functions', 'f3')]: booking('f3', { name: '<img src=x onerror="window.__dshInjected=3">', date: today }) };
  for (const width of [390, 1280]) {
    const q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra: weekly, wait: 1600 });
    await toDash(q);
    await L.waitFor(q, () => /Smith 50th/.test((document.querySelector('.dsh-week') || {}).textContent || ''), null, 10000).catch(() => {});
    const days = await q.$$eval('.dsh-wk-day', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    const quiet = await q.evaluate(() => (document.querySelector('.dsh-wk-quiet') || {}).textContent || '');
    ok(/^Today/.test(days[0]) && /^Tomorrow/.test(days[1]) && days.every(d => !/Nothing booked/.test(d)) && (days.length === 7 ? !quiet : new RegExp('^Nothing booked .+\\.$').test(quiet)), width + ': the week ahead lists the days with something on, the rest in one quiet line (' + days.length + ', ' + quiet + ')');
    ok(/Smith 50th, 18:00, 60 guests/.test(days[2]), width + ': a booking shows on its day with its time and guests (' + days[2] + ')');
    ok(!/Called off/.test(days.join(' ')), width + ': a cancelled booking is left out');
    ok(/Cut-off ?PFD 15:00/.test(days[1]), width + ': the supplier cut-off shows on the day the order closes (' + days[1] + ')');
    ok(days.some(d => /Usually busy ?About \d+ prep lines/.test(d)), width + ': the usually busy weekdays are marked');
    ok(await q.locator('.dsh-wk-fn a[href="#/fn/f1"]').count() === 1, width + ': a booking links to its function sheet');
    ok(await q.evaluate(() => window.__dshInjected) === undefined && days[0].includes('<img'), width + ': a function name shows as words, never markup');
    ok(!await L.overflow(q), width + ': no sideways scroll with the week ahead');
    await q.click('.dsh-week [data-dsh="open"][data-t="cutoffs"]'); await L.settle(q, 300);
    ok(await q.evaluate(() => LK_PREP.state.atab) === 'cutoffs', width + ': Cut-offs opens the order cut-offs page');
    await q.context().close();
  }

  let q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, extra, failReads: 'transferOpen', wait: 1600 });
  await inbox(q);
  await L.waitFor(q, () => /Could not load the open transfers/.test(document.body.textContent), null, 8000).catch(() => {});
  ok(/Could not load the open transfers/.test(await L.txt(q, '.dsh-needs')), 'a failed transfers read says so, never "nothing waiting"');
  ok(!/Nothing waiting for[^.]*transfers/.test(await L.txt(q, '.dsh-needs')), 'a failed transfers read is not counted as clear');
  await q.context().close();
  q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, extra, wait: 1600 });
  await inboxNums(q);
  await L.waitFor(q, () => /Nothing waiting/.test(document.body.textContent), null, 8000).catch(() => {});
  ok(/Nothing waiting for [^.]*transfers\. Backup and overnight checks fine, last checked today at 05:00\./.test(await L.txt(q, '.dsh-needs')), 'with nothing waiting, Needs you says so in words');
  await q.context().close();

  // The watch list: pinned keys from dashwatch/main, checked by type, each with its trend; add, remove, stale and failed saves.
  const wkey = path('dashwatch', 'main'), store = p => p.evaluate(k => window.__fake.dump()[k], wkey);
  const watched = { ...extra, [wkey]: { list: ['sec:Larder', 'person:sam', 'item:brisket|kg', 'bogus', 42, 'item:<img src=x onerror="window.__dshInjected=4">|kg'], v: 1, at: L.NOW, by: 'sam' } };
  for (const width of [390, 1280]) {
    const q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra: watched, wait: 1600 });
    await toDash(q);
    await L.waitFor(q, () => document.querySelectorAll('.dsh-wl').length > 0, null, 8000).catch(() => {});
    const rows = await q.$$eval('.dsh-wl', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    ok(rows.length === 4, width + ': the watch list shows the 4 good keys and drops the broken ones (' + rows.length + ')');
    ok(/Section ?Larder/.test(rows[0]) && /prep lines a day/.test(rows[0]) && /typical 1 h 10 min to tick/.test(rows[0]), width + ': a watched section shows its lines a day and time to tick (' + rows[0] + ')');
    ok(/Person ?Sam/.test(rows[1]) && /lines ticked off\. The 30 days before: \d+\./.test(rows[1]), width + ': a watched person shows lines ticked, against the period before (' + rows[1] + ')');
    ok(/Wasted item ?Brisket \(kg\)/.test(rows[2]) && /waste lines?, [\d.]+ kg/.test(rows[2]), width + ': a watched wasted item shows its lines and amount (' + rows[2] + ')');
    ok(await q.evaluate(() => window.__dshInjected) === undefined && rows[3].includes('<img'), width + ': a key with markup shows as words, never markup');
    ok(!await L.overflow(q), width + ': no sideways scroll with the watch list');
    await q.click('[data-dsh="watch-add"]'); await L.settle(q, 200);
    await q.fill('#dsh-watch-q', 'gri'); await L.settle(q, 300);
    const opts = await q.$$eval('[data-dsh="watch-pick"]', els => els.map(e => e.textContent));
    ok(JSON.stringify(opts) === '["Grill"]', width + ': Find narrows the sections to type (' + JSON.stringify(opts) + ')');
    ok(await q.evaluate(() => document.activeElement && document.activeElement.id) === 'dsh-watch-q', width + ': the Find box keeps focus while typing');
    await q.click('[data-dsh="watch-pick"]');
    await L.waitFor(q, k => { const d = window.__fake.dump()[k]; return d && d.v === 2; }, wkey, 8000).catch(() => {});
    let d = await store(q);
    ok(d && d.v === 2 && d.list.includes('sec:Grill') && d.list.length === 5 && !d.list.includes('bogus'), width + ': adding saves the cleaned list with the new key (' + JSON.stringify(d && d.list) + ')');
    ok(/Added Grill to the watch list/.test(await L.txt(q, '.dsh-watch')), width + ': the save is confirmed in words');
    await q.click('.dsh-wl [data-dsh="unwatch"][data-v="0"]');
    await L.waitFor(q, k => { const d = window.__fake.dump()[k]; return d && d.v === 3; }, wkey, 8000).catch(() => {});
    d = await store(q);
    ok(d && d.v === 3 && !d.list.includes('sec:Larder'), width + ': Remove saves the list without it');
    await q.evaluate(k => { window.__fake.write(k, { ...window.__fake.dump()[k], v: 9 }); }, wkey);
    await q.click('.dsh-wl [data-dsh="unwatch"][data-v="0"]'); await L.settle(q, 600);
    ok(/changed on another device/.test(await L.txt(q, '.dsh-watch')) && (await store(q)).v === 9, width + ': a list changed on another device is not overwritten');
    await q.evaluate(() => { window.__fake.deny = /dashwatch/; });
    await q.click('[data-dsh="refresh"]'); await ready(q); await L.waitFor(q, () => document.querySelectorAll('.dsh-wl').length > 0, null, 8000).catch(() => {});
    await q.click('.dsh-wl [data-dsh="unwatch"][data-v="0"]'); await L.settle(q, 600);
    ok(/Could not save the watch list/.test(await L.txt(q, '.dsh-watch')) && (await store(q)).v === 9, width + ': a refused save says so and changes nothing');
    await q.context().close();
  }
  { const q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, extra, failReads: 'dashwatch', wait: 1600 });
    await toDash(q); await L.waitFor(q, () => /Could not load the watch list/.test(document.body.textContent), null, 8000).catch(() => {});
    ok(/Could not load the watch list/.test(await L.txt(q, '.dsh-watch')) && await q.locator('[data-dsh="watch-add"]').count() === 0, 'a failed watch list read says so and offers no Add');
    await q.context().close(); }

  let p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 390, extra, failReads: 'analysis/dashboard', wait: 1600 });
  await L.waitFor(p, () => /Could not load the numbers/.test(document.body.textContent), null, 8000);
  ok(await p.locator('.dsh-dtile').count() === 0 && /Could not load the numbers/.test(await L.txt(p, '.dsh-day')), 'a failed read says so on the Inbox and shows no numbers');
  await L.adminTab(p, 'dashboard'); await L.settle(p, 300);
  ok(/Could not load the dashboard numbers/.test(await L.txt(p, '.dsh')) && await p.locator('.dsh-tile').count() === 0, 'and the same on the Dashboard, with no second try by itself');
  await p.context().close();

  p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 390, wait: 1600 });
  await L.waitFor(p, () => /come from the nightly run at 03:00/.test(document.body.textContent), null, 8000);
  ok(await p.locator('.dsh-tile, .dsh-dtile').count() === 0, 'before the first nightly run the page says when the numbers come, never 0');
  await p.context().close();

  p = await L.open(b, '#/admin', { admin: true, adminPage: 'insights', who: '', width: 1280, extra: { ...extra, [path('analysis', 'health')]: { at: L.NOW - 3600000, status: 'failed' } }, dashIntro: true, wait: 1600 });
  await inboxNums(p);
  ok(/did not finish/.test(await L.txt(p, '.dsh-fresh')), 'a failed nightly run is named, with the time of the numbers shown');
  await L.adminTab(p, 'insights'); await p.context().close();
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'insights', who: '', width: 1280, extra, wait: 1600 });
  await L.settle(p, 400);
  ok(await p.evaluate(() => LK_PREP.state.atab) === 'insights' && await dashReads(p) === 0, 'after the Dashboard has opened once, the panel returns to the last page and reads nothing for the Dashboard');
  await p.context().close();

  p = await L.open(b, '#/admin', { who: 'sam', width: 1280, extra, wait: 1600 });
  await L.settle(p, 400);
  ok(await p.locator('.dsh').count() === 0 && await dashReads(p) === 0, 'a sous chef without the head chef Google account gets no Dashboard and no reads of it');
  await p.context().close();
  // Dishy (head chef, 5 Dec 2026): today's team is saved but a service with people on it has no Dishy: one quiet Inbox
  // row; No Dishy counts as chosen, and the row goes away
  {
    const td = L.ymd(new Date(L.NOW)), cfg = { ...L.seed()[path('config', 'main')], ...(extra[path('config', 'main')] || {}), kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }] }, team = dishy => ({ ...extra, [path('config', 'main')]: cfg, [path('team', td)]: { day: td, on: [{ id: 'ann', sh: 'lunch', sec: '' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam', ...(dishy ? { dishy } : {}) } });
    let q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 390, height: 844, extra: team(), wait: 1600 });
    await L.waitFor(q, () => /Dishy for/.test((document.querySelector('.dsh-needs') || {}).textContent || ''), null, 10000).catch(() => {});
    const row = await q.evaluate(() => { const r = [...document.querySelectorAll('.dsh-need')].find(e => /Dishy for/.test(e.textContent)); return r ? { text: r.innerText.replace(/\s+/g, ' '), quiet: r.classList.contains('dsh-need-flat'), open: (r.querySelector('[data-t]') || {}).dataset } : null; });
    ok(!!row && /Not set Dishy for Lunch Which section does the dishes\. Set it on Today's team\. Set Dishy/i.test(row.text) && row.quiet && row.open && row.open.t === 'team', 'Dishy: a saved team with no Dishy for Lunch gets one quiet Inbox row that opens Today\'s team (' + JSON.stringify(row) + ')');
    await q.context().close();
    q = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 390, height: 844, extra: team([{ sh: 'lunch', sec: '' }]), wait: 1600 });
    await L.waitFor(q, () => !!document.querySelector('.dsh-needs'), null, 10000).catch(() => {}); await L.settle(q, 600);
    ok(!/Dishy for/.test(await L.txt(q, '.dsh-needs') || '') && !q.errors.length, 'Dishy: No Dishy counts as chosen, and the row stays away');
    await q.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
