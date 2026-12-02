// Chef looked (head chef, 2 Dec 2026, docs/close-look-options/brief.md): the nightly run keeps each Pack down station's
// facts for the night it finished (fs.pk). The admin's Inbox shows last night's stations with something unusual and no
// look yet as one row; it opens that night in Records at its close. There a station with something unusual comes
// first, with All good or To fix; the quiet ones share one All good. To fix saves the look, a kitchen mail and a chef
// to-do line in one write. The face of the page names no person; who the ticks went to sits behind a fold. Made-up people.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
// Records lists one month at a time: until the 9th the test's clock is the last day of last month (as cleaning-results)
const DOM = +L.ymd(new Date(L.NOW)).slice(8), NOW = DOM <= 8 ? L.NOW - DOM * 86400000 : L.NOW;
const DAY = 86400000, day = n => L.ymd(new Date(NOW - n * DAY));
const y = day(1);
const st = (g, o) => Object.assign({ g, due: 3, done: 3, miss: [], unable: [], wait: [], w: ['Ann'], from: '21:05', to: '21:31', se: 0, sew: [], re: [], j: ['Job one ' + g, 'Job two ' + g, 'Job three ' + g], q: 1 }, o || {});
const PK = { v: 1, s: [
  st('hot', { done: 2, miss: ['Wipe hot larder wall'], w: ['Bo'], from: '21:20', to: '21:52', q: 0, j: ['Turn off and clean fryers', 'Wipe hot larder wall', 'Clean impingers'] }),
  st('grill', { w: ['Ann', 'Ben'], se: 2, sew: ['Ben'], re: [{ t: 'Turn off grill heat lamps', d: 1, at: ['21:30', '21:32'] }], q: 0, from: '21:12', to: '21:41' }),
  st('pans', { w: ['Ben'] }), st('fry', { w: ['Cy'] })
] };
const whole = { cv: 2, due: 30, done: 29, miss: ['Wipe hot larder wall'], missN: 1, unable: [], unableN: 0, wait: [], waitN: 0, ev: 0, evRec: 0, r: [], rN: 0, rn: { due: 0, done: 0, miss: 0, unable: 0, wait: 0 } };
const rows = () => { const out = []; for (let i = 25; i >= 1; i--) { const d = day(i), fs = { v: 1, del: [], c: whole, cool: { k: 'none' } }; if (d === y) fs.pk = PK;
  out.push({ day: d, p: { n: 20, w: 18, t: 17, r: 2, sec: {}, mins: {}, who: {} }, w: { n: 0, reason: {}, sec: {}, items: [] }, x: { out: 0, in: 0 }, fs }); } return out; };
const board = { v: 1, generation: 'g1', at: NOW - 11 * 3600000, from: day(25), to: y, days: rows(), cleanFrom: day(25), needs: { links: 0 } };
const base = extra => Object.assign({ [key('analysis', 'dashboard')]: board, [key('analysis', 'health')]: { at: NOW - 11 * 3600000, status: 'ok' } }, extra || {});
const inbox = async (b, extra, width) => { const p = await L.open(b, '#/admin', { clock: NOW, admin: true, adminPage: '', who: '', width, height: width === 390 ? 844 : 900, extra: base(extra), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.dsh-needs'), null, 8000).catch(() => {}); await L.settle(p, 300); return p; };
const NAMES = /\b(Ann|Ben|Bo|Cy)\b/;
const secs = p => p.evaluate(() => [...document.querySelectorAll('.clk .clk-sec')].map(s => [...s.querySelectorAll('h6, .rec-line, .rec-who, .btn')].map(e => e.textContent.trim()).join(' ').replace(/\s+/g, ' ').trim()));
const writes = (p, re) => p.evaluate(src => window.__fake.writes.map(w => w.filter(x => new RegExp(src).test(x.path))).filter(w => w.length), re);

(async () => {
  const b = await L.start();
  for (const width of [390, 1280]) {
    const p = await inbox(b, null, width);
    await L.waitFor(p, () => !!document.querySelector('[data-w="close"]'), null, 8000).catch(() => {});
    const row = await p.evaluate(() => { const btn = document.querySelector('[data-w="close"]'), e = btn && btn.closest('.dsh-need'); return e ? { title: e.querySelector('.dsh-need-title').textContent, detail: e.querySelector('.dsh-need-detail').textContent, btn: btn.textContent, h: Math.round(btn.getBoundingClientRect().height) } : null; });
    ok(!!row && row.title === 'Last night\'s close: 2 sections to look at' && /^Hot larder, Grill\. /.test(row.detail) && !NAMES.test(row.title + row.detail) && row.h >= 44,
      width + ': the Inbox has one row for last night\'s close, naming the stations with something unusual and no person (' + JSON.stringify(row) + ')');
    ok((await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), width + ': the Inbox has no sideways scroll');
    await p.evaluate(() => document.querySelector('[data-w="close"]').click());
    await L.waitFor(p, () => !!document.querySelector('#rec-close-sec') && !!document.querySelector('.clk-acts'), null, 8000).catch(() => {}); await L.settle(p, 400);
    const landed = await p.evaluate(() => { const h = document.querySelector('#rec-close-sec'), r = h && h.getBoundingClientRect(); return { focus: document.activeElement && document.activeElement.id, top: r ? Math.round(r.top) : -1, vh: innerHeight }; });
    ok(landed.focus === 'rec-close-sec' && landed.top >= 0 && landed.top < landed.vh - 100, width + ': the row opens that night in Records with the close on screen and in focus (' + JSON.stringify(landed) + ')');
    const s = await secs(p);
    ok(s.length === 3 && /^Hot larder · Pack down 2 of 3 done Not done: Wipe hot larder wall\. Ticked 21:20 to 21:52\. Who did Hot larder's close All good To fix…$/.test(s[0]),
      width + ': a station with a job not done comes first, its facts, a closed fold and its two buttons (' + s[0] + ')');
    ok(/^Grill · Pack down 3 of 3 done Ticked 21:12 to 21:41\. Someone else: 2 jobs went to another cook\. Undone and done again: Turn off grill heat lamps \(21:30, 21:32\)\. /.test(s[1]), width + ': Someone else and undone and done again are facts, with times (' + s[1] + ')');
    ok(/^Nothing unusual · Pans, Fryers, salads and dessert Pans: Pack down 3 of 3 done, ticked 21:05 to 21:31\. .* All good for these 2$/.test(s[2]), width + ': the quiet stations share one All good (' + s[2] + ')');
    ok(!NAMES.test(s.join(' ')), width + ': with every fold closed, no person\'s name is on the close');
    const red = await p.evaluate(() => [...document.querySelectorAll('.clk .rec-adv')].map(e => e.textContent));
    ok(red.length === 1 && red[0] === 'Not done: Wipe hot larder wall.', width + ': only the job not done is in the failure red (' + red.join(' // ') + ')');
    await p.evaluate(() => document.querySelector('.clk .rec-who').click()); await L.settle(p, 300);
    const who = await p.evaluate(() => [...document.querySelectorAll('.clk .rec-who-list .rec-line')].map(e => e.textContent));
    ok(who.join(' | ') === 'Ticks went to: Bo.', width + ': the fold names who the ticks went to (' + who.join(' | ') + ')');
    const sizes = await p.evaluate(() => ({ btns: [...document.querySelectorAll('.clk .btn')].every(x => x.getBoundingClientRect().height >= 44), wide: document.documentElement.scrollWidth <= innerWidth }));
    ok(sizes.btns && sizes.wide, width + ': every button is 44 px tall; no sideways scroll');
    // All good for the quiet stations: one write, two looks, and the line says who looked and when
    await p.evaluate(() => [...document.querySelectorAll('.clk-quiet .btn')][0].click());
    await L.waitFor(p, () => !!document.querySelector('.clk-quiet .clk-look'), null, 5000).catch(() => {}); await L.settle(p, 300);
    const good = await writes(p, '/closeLooks/');
    ok(good.length === 1 && good[0].length === 2 && good[0].every(x => x.data.st === 'good' && x.data.day === x.path.split('/').pop().split('_')[0]) && good[0].map(x => x.data.g).join() === 'pans,fry',
      width + ': All good for these 2 saves both looks in one write (' + JSON.stringify(good.map(w => w.map(x => x.path))) + ')');
    const q = await p.evaluate(() => ({ look: document.querySelector('.clk-quiet .clk-look').textContent, toast: (document.querySelector('.p-toast') || {}).textContent || '' }));
    ok(/^✓ Chef looked: all good/.test(q.look) && /^Saved: Chef looked at Pans, Fryers, salads and dessert, all good\./.test(q.toast), width + ': the quiet group says Chef looked, and the slip names the stations (' + JSON.stringify(q) + ')');
    // To fix on Hot larder: the job, a note, then the look, the mail and the to-do in one write
    await p.evaluate(() => document.querySelector('[data-p="clk-fix"][data-g="hot"]').click()); await L.settle(p, 300);
    const form = await p.evaluate(() => ({ job: document.querySelector('#clk-job') && document.querySelector('#clk-job').value, focus: document.activeElement && document.activeElement.id }));
    ok(form.job === 'Wipe hot larder wall' && /^clk-job/.test(form.focus || ''), width + ': To fix opens on the job not done, its picker in focus (' + JSON.stringify(form) + ')');
    await p.click('#clk-job-picker'); await L.settle(p, 300);
    await p.evaluate(() => { const o = [...document.querySelectorAll('.ux-picker button')].filter(x => x.textContent.trim() === 'Turn off and clean fryers')[0]; if (o) o.click(); }); await L.settle(p, 300);
    await p.fill('#clk-note', 'Sides still greasy'); await L.settle(p, 100);
    await p.evaluate(() => document.querySelector('[data-p="clk-send"]').click());
    await L.waitFor(p, () => !!document.querySelector('.clk-look.is-fix'), null, 5000).catch(() => {}); await L.settle(p, 300);
    const fix = (await writes(p, '/(closeLooks|mail|mailstat|todos)/')).filter(w => w.some(x => /_hot$/.test(x.path)))[0] || [];
    const by = k => fix.filter(x => x.path.indexOf('/' + k + '/') > 0)[0];
    const dw = await p.evaluate(d => { const t = new Date(d + 'T12:00:00Z'); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getUTCDay()] + ' ' + t.getUTCDate() + ' ' + t.toLocaleDateString('en-AU', { month: 'short', timeZone: 'UTC' }); }, y);
    ok(fix.length === 4 && by('closeLooks').data.st === 'fix' && by('closeLooks').data.job === 'Turn off and clean fryers' && by('closeLooks').data.note === 'Sides still greasy',
      width + ': To fix saves the look with its job and note (' + JSON.stringify(fix.map(x => x.path)) + ')');
    ok(!!by('mail') && by('mail').data.cat === 'safety' && by('mail').data.pri === 'today' && by('mail').data.text === 'To fix, Hot larder close, ' + dw + ': Turn off and clean fryers. Sides still greasy.' && !!by('mailstat'),
      width + ': in the same write, a kitchen mail tagged Safety, Today, with its status (' + (by('mail') && by('mail').data.text) + ')');
    ok(!!by('todos') && by('todos').data.st === 'open' && by('todos').data.text === 'Fix: Turn off and clean fryers (Hot larder, ' + dw + ' close). Sides still greasy',
      width + ': and a chef to-do line (' + (by('todos') && by('todos').data.text) + ')');
    const done = await p.evaluate(() => ({ look: document.querySelector('.clk-look.is-fix').textContent, toast: (document.querySelector('.p-toast') || {}).textContent || '', left: document.querySelectorAll('.clk-acts').length }));
    ok(/^✕ To fix: Turn off and clean fryers.*Sides still greasy · Kitchen mail sent · On the chef to-do/.test(done.look) && /^Saved: To fix, Turn off and clean fryers\. Mail sent, and it is on the chef to-do\./.test(done.toast) && done.left === 1,
      width + ': the station shows To fix and the slip says what happened; Grill still waits (' + JSON.stringify(done) + ')');
    await p.close();
  }
  // a night already looked at: Records shows each look, and the Inbox has no row
  const looked = {}; ['hot', 'grill', 'pans', 'fry'].forEach(g => { looked[key('closeLooks', y + '_' + g)] = { day: y, g, st: g === 'grill' ? 'fix' : 'good', job: g === 'grill' ? 'Turn off grill heat lamps' : '', note: '', who: 'Kit', at: NOW - 3600000, by: 'kit' }; });
  const p2 = await inbox(b, looked, 1280);
  await L.settle(p2, 800);
  ok(!(await p2.evaluate(() => !!document.querySelector('[data-w="close"]'))), 'every station looked at: the Inbox has no row for last night\'s close');
  await p2.close();
  // an older night with no facts kept says so, never "nothing unusual"
  const p3 = await L.open(b, '#/admin', { clock: NOW, admin: true, extra: base(), width: 1280, height: 900, wait: 1800 });
  await L.adminTab(p3, 'records'); await L.waitFor(p3, () => !!document.querySelector('.rec-dayrow'), null, 8000).catch(() => {});
  await p3.evaluate(d => { const e = document.querySelector('[data-p="rec-day"][data-d="' + d + '"]'); if (e) e.click(); }, day(3)); await L.settle(p3, 500);
  const none = await p3.evaluate(() => (document.querySelector('.clk') || {}).textContent || '');
  ok(/Not kept for this night\./.test(none) && !/Nothing unusual/.test(none), 'a night the run did not keep says Not kept, never Nothing unusual (' + none + ')');
  await p3.close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
