// Today's team (7 Nov 2026, docs/todays-team-options/brief.md): the head chef and the sous chefs put today's team on the
// kitchen's shifts, with a section on each shift and their breaks. The round chip left of the bell (filled until the day
// is saved), the chef hat tile and Set today's team under the done count lead to #/team. Use it fills last week's team
// to check, Spread them sets a shift's breaks, Save writes team/<day> with the next version and never over a newer save.
// The Shifts row in the admin panel. The staff side: once their day is set, a round chip (filled 30 minutes before a
// break and after a change) opens Your day; their day under the done count and in the chef hat; their section follows
// the plan and the shift that counts now (the next one in a gap), so they are not asked; their own moves are logged.
const L = require('./lib');
const { R, ok } = L.results(), { txt, tap } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), lastWeek = L.ymd(new Date(L.NOW - 7 * 86400000));
const TEAM = fsKey(['team', today]), CFG = fsKey(['config', 'main']);
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }
];
const SECS = [{ id: 'grill', name: 'Grill', off: false }, { id: 'pans', name: 'Pans', off: false }, { id: 'larder', name: 'Larder', off: false }];
const SHIFTS = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }];
const cfg = x => ({ [CFG]: Object.assign({ people, sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo'], showBadges: true, prepStandardsEnabled: true, kitSecs: SECS, kitShifts: SHIFTS }, x || {}) });
const dayTitle = new Date(today + 'T12:00:00+10:00').toLocaleDateString('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'long', day: 'numeric', month: 'long' });
const store = p => p.evaluate(() => window.__fake.dump());
// The rows on one clock (16 Nov 2026): every person's pickers sit in their row, so only the tools fold needs opening.
async function tools(p) { const d = p.locator('details.tm-batch'); if (!await d.evaluate(e => e.open)) await d.locator(':scope > summary').click(); await L.settle(p, 120); }
const pick = async (p, k, v) => { if (!k.includes(':')) await tools(p); await L.pick(p, 'select[data-k="' + k + '"]', String(v)); return true; };
const saveWords = p => txt(p, '.tm-save').then(x => x || '');
const chip = p => p.evaluate(() => { const c = document.querySelector('.wtop .tm-slot .tm-chip'); return c ? { due: c.classList.contains('is-due'), label: c.getAttribute('aria-label'), href: c.getAttribute('href') } : null; });
const titleCut = p => p.evaluate(() => { const b = document.querySelector('.wtop-brand b'), i = document.querySelector('.wtop-icons'); return !b || b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > i.getBoundingClientRect().left + 1; });
// Empty days start with the inline staff chooser; someone already on the day joins another service with Add a service
// in their row (the details chip and its Add are gone)
const onShift = async (p, id, sh) => {
  if (!await p.locator('.tm-tlrow[data-id="' + id + '"]').count()) {
    if (!await p.locator('.tm-quick-add').isVisible()) await p.locator('.tm-focus-toolbar [data-p="tm-add-staff"]').click();
    if (sh) for (const choice of await p.locator('input[data-k^="tm-quick-shift:"]').all()) await choice.setChecked(await choice.getAttribute('data-k') === 'tm-quick-shift:' + sh);
    await p.locator('input[data-k="tm-quick-person:' + id + '"]').check();
    await tap(p, '[data-p="tm-quick-add"]'); await L.settle(p, 200); return true;
  }
  await L.pick(p, 'select[data-k="tm-addsvc:' + id + '"]', sh);
  return !!await p.locator('.tm-tlrow[data-id="' + id + '"] .tm-tlsvc[data-sh="' + sh + '"]').count();
};
// Take off replaced Remove Lunch and its breaks: the first tap arms it in place, the second takes them off
const takeOff = async (p, id, sh) => {
  const off = '[data-p="tm-off"][data-id="' + id + '"][data-sh="' + sh + '"]';
  await p.locator(off).click(); await L.settle(p, 150); await p.locator(off).click(); await L.settle(p, 200);
};
const linesSeen = p => p.evaluate(() => { const bar = document.querySelector('.nb-addline').getBoundingClientRect().top; return [...document.querySelectorAll('[id^="nbr-"]')].filter(e => { const q = e.getBoundingClientRect(); return q.top >= 0 && q.bottom <= bar; }).length; });
// Measure the approved local view choice separately from the unchanged team header and work rows.
const withoutViewChoice = async p => {
  const rows = () => p.locator('[id^="nbr-"]').evaluateAll(nodes => nodes.map(e => ({ top: e.getBoundingClientRect().top, height: e.getBoundingClientRect().height })));
  const before = await rows();
  const height = await p.$eval('.ps-viewbar', e => { const h = e.getBoundingClientRect().height; e.style.display = 'none'; return h; });
  const seen = await linesSeen(p);
  const after = await rows();
  await p.$eval('.ps-viewbar', e => { e.style.display = ''; });
  return { height, seen, shift: before[0].top - after[0].top, rowsSame: before.length === after.length && before.every((row, i) => Math.abs(row.height - after[i].height) < 0.1) };
};
// Lines are counted in the book's own fonts (Caveat, Barlow), on a page of their own. The stand-in's empty fonts leave each
// machine its own fallback, and a Mac's fitted one line more than CI's. Two more lines at the end of the list, so that
// hiding the view choice still has a row to bring up. If the fonts cannot load: a FAIL under CI, so a lost line cannot pass
// there uncounted; on a computer of your own it says NOT COUNTED.
const FONTS = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Barlow:wght@400;600;700&family=Barlow+Condensed:wght@600;700&display=swap';
const MORE = Object.fromEntries(['Wipe shelves', 'Fill tubs'].map((text, k) => [fsKey(['days', today, 'items', 'more' + k]), { text, station: 'Larder', qty: '', recipe: '', addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - 1000 + k, done: false, deleted: false }]));
const countInBookFonts = async (b, who, extra, ready, want, words, forExpiry = 0) => {
  const p = await L.open(b, '#/prep', { who, extra: Object.assign({}, extra, MORE), wait: 1800 });
  await L.waitFor(p, s => !!document.querySelector(s), ready, 8000);
  await p.context().unroute(/fonts\.(googleapis|gstatic)\.com/);
  const css = await p.addStyleTag({ url: FONTS }).then(() => true, () => false);
  const got = css && await p.evaluate(() => Promise.race([Promise.all(['700 22px Caveat', '600 16px Barlow', '700 16px "Barlow Condensed"'].map(f => document.fonts.load(f))).then(r => r.every(x => x.length > 0)), new Promise(r => setTimeout(() => r(false), 8000))]));
  if (!got) {
    const note = words + ': NOT COUNTED, the book\'s fonts could not load here';
    if (!process.env.CI) console.log(note);
    ok(!process.env.CI, note);
  }
  else {
    await p.evaluate(() => document.fonts.ready); await L.settle(p, 400);
    // A chef's Expiry check row on All takes one line of this height (head chef, 1 January 2027, every section in one
    // place, docs/expiry-seen-options/brief.md): forExpiry is that line, 0 for staff, who have no row. The page's other
    // lines are counted without it
    const withIt = await linesSeen(p), rows = await p.locator('details.px-every').count();
    await p.evaluate(() => { const e = document.querySelector('details.px-every'); if (e) e.closest('li').style.display = 'none'; });
    const r = await withoutViewChoice(p), seen = await linesSeen(p);
    ok(seen === want && r.seen === want + 1, words + ', in the book\'s fonts: ' + want + ' lines, ' + (want + 1) + ' without the view choice (' + seen + ', ' + r.seen + ')');
    ok(rows === forExpiry && withIt >= want - forExpiry, words + ': ' + (forExpiry ? 'the Expiry check row costs one line at most' : 'no Expiry check row, every line stays') + ' (' + withIt + ' of ' + want + ')');
  }
  await p.context().close();
};

(async () => {
  const b = await L.start();
  let p, s;

  // a sous chef, nothing set for today yet: the chip is filled, the chef hat says Not set yet, the prep list says so too
  p = await L.open(b, '#/prep', { who: 'sam', extra: cfg(), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.wtop .tm-slot .tm-chip'), null, 8000);
  let c = await chip(p);
  ok(!!c && c.due && /not set yet/.test(c.label) && c.href === '#/team', 'chip: a sous chef sees the Today\'s team chip, filled while not set (' + JSON.stringify(c) + ')');
  ok(/Set today's team/.test(await txt(p, '.nb-tmset') || ''), 'prep list: Set today\'s team under the done count');
  // 2 lines until the redesign's step 1 (8 Nov 2026) put a phone line's buttons beside its words; 3 since; 4 since the
  // gap fix the same day. The approved 44 px Work / Before service choice then cost one row. The counts are made in the
  // book's own fonts by countInBookFonts; here, the space the choice takes and the rows it leaves unchanged.
  await countInBookFonts(b, 'sam', cfg(), '.nb-tmset', 5, 'prep list: a sous chef with Before service and Set today\'s team showing', 1);
  const chefWithoutChoice = await withoutViewChoice(p);
  ok(chefWithoutChoice.height === 44 && chefWithoutChoice.shift === 52 && chefWithoutChoice.rowsSame, 'prep list: the 44 px view choice and its 8 px gap move rows down by 52 px at the same heights (' + JSON.stringify(chefWithoutChoice) + ')');
  const headWith = await p.evaluate(() => document.querySelector('.nb-left .nb-ph').getBoundingClientRect().height);
  ok(!(await titleCut(p)), 'top bar: "Kitchen Book" is whole at 390 px with the chip');
  await p.click('.wtop-who'); await L.settle(p, 300);
  ok(/Today's team\s*Not set yet/.test(await txt(p, '.wm .wm-team') || ''), 'chef hat: a Today\'s team tile says Not set yet');
  await p.keyboard.press('Escape'); await L.settle(p, 200);
  ok(p.errors.length === 0, 'prep list: no page errors ' + p.errors.join(' | '));

  // the page: tick people onto Lunch, a section, a break, Spread them, Dinner with another section, Save
  await p.click('.wtop .tm-slot .tm-chip'); await L.settle(p, 900);
  ok(/#\/team$/.test(p.url()) && /Today's team/.test(await txt(p, '#rtitle') || ''), 'page: the chip opens Today\'s team');
  ok(/No team saved yet/.test(await txt(p, '.tm-draftstate') || '') && !!(await p.$('[data-p="tm-use"]')), 'page: not set yet, and Same as last Saturday? Use it is offered');
  ok(await p.locator('input[data-k="tm-quick-shift:lunch"]').isChecked(), 'page: Lunch is the explicit initial service choice');
  ok(await p.$eval('[data-p="tm-save"]', e => e.disabled), 'page: Save is off while nothing changed');
  await onShift(p, 'ann');
  ok(await pick(p, 'tm-sec:ann:lunch', 'grill'), 'page: Ann on Lunch gets a section picker');
  ok(await onShift(p, 'sam'), 'page: Sam is ticked onto Lunch');
  ok(await p.$eval('select[data-k="tm-sec:sam:lunch"]', e => e.value === '' && [...e.options].some(o => o.value === '' && o.textContent === 'Sous chef')), 'page: a sous chef has a section picker too, starting on their role');
  // one break per person (17 Nov 2026): + Break is Ann's own, by her name, not one on each service line
  await tap(p, '[data-p="tm-addbr"][data-id="ann"]'); await L.settle(p, 200);
  // the time picker shows as its enhanced button when the book draws one, so either one holding the focus counts
  const brFocus = await p.evaluate(() => { const a = document.activeElement, s = document.querySelector('select[data-k^="tm-bat:ann:"]'); return { ok: !!a && !!s && (a === s || a === s.nextElementSibling && a.classList.contains('ux-picker-trigger')), at: a ? a.tagName + '.' + a.className : 'none' }; });
  ok(brFocus.ok, 'page: + Break puts the focus on the new break\'s time, the next thing to choose (focus on ' + brFocus.at + ')');
  // her break line's pickers carry the break's start in their key (tm-bat:ann:<at>:0), so each is looked up as it is now
  ok(await pick(p, await L.brKey(p, 'ann', 0), 870) && await pick(p, await L.brKey(p, 'ann', 0, 'blen'), 45), 'page: Ann gets a break at 14:30 for 45 minutes');
  await L.settle(p, 150);
  ok((await p.$eval('[data-p="tm-save"]', e => e.disabled)) === false, 'page: Save is on once something changed');
  ok(TEAM in (await store(p)) === false, 'page: nothing is saved before Save');
  await onShift(p, 'bo');
  await tools(p);
  await pick(p, 'tm-spfrom', 720); await L.settle(p, 100);
  await tap(p, '[data-p="tm-spread"]'); await L.settle(p, 200);
  ok(/3 breaks from 12:00/.test(await txt(p, '.tm-save') || ''), 'page: Spread them sets 3 breaks from 12:00, one at a time (' + (await txt(p, '.tm-save')) + ')');
  ok(await onShift(p, 'ann', 'dinner') && /Ann added to Dinner\. Not saved yet\./.test(await saveWords(p)), 'page: Add a service puts Ann on Dinner in one pick and says so (' + await saveWords(p) + ')');
  const secFocus = await p.evaluate(() => { const a = document.activeElement, s = document.querySelector('select[data-k="tm-sec:ann:dinner"]'); return { ok: !!a && !!s && (a === s || a === s.nextElementSibling && a.classList.contains('ux-picker-trigger')), at: a ? a.tagName + '.' + a.className : 'none' }; });
  ok(secFocus.ok, 'page: Add a service puts the focus on the new service\'s section, the next thing to set (focus on ' + secFocus.at + ')');
  ok(await p.$eval('select[data-k="tm-sec:ann:dinner"]', e => e.value) === 'grill', 'page: Ann on Dinner starts with her Lunch section');
  await pick(p, 'tm-sec:ann:dinner', 'pans'); await L.settle(p, 150);
  // the workbench's "Also on Lunch: Grill" is gone: her row holds both services in time order, and Dinner's picker
  // offers her Lunch section first
  const annLines = await p.$$eval('.tm-tlrow[data-id="ann"] .tm-tlsvc', l => l.map(e => e.dataset.sh));
  ok(JSON.stringify(annLines) === '["lunch","dinner"]' && await p.$eval('select[data-k="tm-sec:ann:lunch"]', e => e.value) === 'grill' && await p.$eval('select[data-k="tm-sec:ann:dinner"]', e => e.options[0].textContent) === 'Same as Lunch: Grill', 'page: Ann\'s row shows she is also on Lunch, on Grill (' + annLines.join(', ') + ')');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => !!window.__fake.dump()[k], TEAM, 8000);
  s = await store(p);
  const t = s[TEAM], on = JSON.stringify(t.on), br = JSON.stringify(t.br);
  ok(t.v === 1 && t.day === today && t.by === 'sam' && typeof t.upd === 'number' && t.at === t.upd, 'save: version 1, today, by Sam');
  ok(on === JSON.stringify([{ id: 'ann', sh: 'dinner', sec: 'pans' }, { id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: '' }, { id: 'sam', sh: 'lunch', sec: '' }]), 'save: who is on which shift and section (' + on + ')');
  ok(br === JSON.stringify([{ id: 'sam', sh: 'lunch', at: 720, len: 30 }, { id: 'ann', sh: 'lunch', at: 750, len: 30 }, { id: 'bo', sh: 'lunch', at: 780, len: 30 }]), 'save: the breaks Spread them set (' + br + ')');
  ok(typeof (s[CFG].pastEdit || {}).t === 'number', 'save: the team stamp tells the other phones');
  await L.settle(p, 1500);
  ok((await txt(p, '.tm-save') || '').includes('Team for ' + dayTitle + ' saved at ') && /\d\d:\d\d: 3 people on/.test(await txt(p, '.tm-save') || ''), 'save: the page names the saved date and how many on (' + (await txt(p, '.tm-save')) + ')');
  c = await chip(p);
  ok(!!c && !c.due, 'chip: plain once today\'s team is saved');
  await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 800);
  ok(!(await p.$('.nb-tmset')), 'prep list: Set today\'s team has gone once it is saved');
  ok(Math.abs(await p.evaluate(() => document.querySelector('.nb-left .nb-ph').getBoundingClientRect().height) - headWith) < 0.5, 'prep list: the header keeps its height with or without the link, so nothing below moves');
  await p.evaluate(() => { location.hash = '#/team'; }); await L.settle(p, 800);
  ok(p.errors.length === 0, 'page: no page errors ' + p.errors.join(' | '));

  // another chef saves meanwhile: this page's save is refused and says so, the changes stay, Refresh reads theirs
  await p.evaluate(([k, d]) => window.__fake.write(k, d), [TEAM, Object.assign({}, t, { v: 2, upd: t.upd + 60000, by: 'sam', on: t.on.slice(0, 2) })]);
  await takeOff(p, 'bo', 'lunch');
  ok(!await p.locator('.tm-tlrow[data-id="bo"]').count() && /Bo taken off Lunch\. Break 13:00 to 13:30 goes too\. Not saved yet\. Bo is not on this day now: Undo, or Add staff, puts them back\./.test(await saveWords(p)), 'Take off: two taps take Bo off his only service, and the words say so, naming the break that goes with it (' + await saveWords(p) + ')');
  await tap(p, '[data-p="tm-save"]'); await L.settle(p, 1500);
  ok((await txt(p, '.tm-save') || '').includes('Not saved: Sam saved the team for ' + dayTitle + ' at ') && /\d\d:\d\d\. Your changes are still here/.test(await txt(p, '.tm-save') || ''), 'conflict: a save over a newer one names its date and keeps the draft (' + (await txt(p, '.tm-save')) + ')');
  ok((await store(p))[TEAM].v === 2, 'conflict: the newer save stays as it is');
  await tap(p, '[data-p="tm-refresh"]'); await L.settle(p, 200);
  ok(!!(await p.$('.tm-page')), 'conflict: Refresh asks a second tap first (the changes would go)');
  await tap(p, '[data-p="tm-refresh"]'); await L.settle(p, 900);
  ok(/Saved \d\d:\d\d.*Sam/.test(await txt(p, '.tm-draftstate') || '') && (await p.$eval('[data-p="tm-save"]', e => e.disabled)), 'conflict: after Refresh the page shows theirs, nothing to save');
  await p.context().close();

  // Use it: last week's team filled in to check, people no longer on the list and shifts taken off left out
  const lw = { day: lastWeek, on: [{ id: 'bo', sh: 'dinner', sec: 'pans' }, { id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'gone', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'brunch', sec: 'grill' }], br: [{ id: 'bo', sh: 'dinner', at: 1140, len: 60 }], v: 3, at: 1, upd: 1, by: 'sam',
    dishy: [{ sh: 'dinner', sec: 'pans' }, { sh: 'lunch', sec: 'larder' }] };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [fsKey(['team', lastWeek])]: lw }), wait: 1800 });
  await tools(p); await tap(p, '[data-p="tm-use"]'); await L.settle(p, 900);
  ok(/Filled in from last \w+day: 2 people/.test(await txt(p, '.tm-save') || ''), 'use it: last week\'s team filled in for 2 people (' + (await txt(p, '.tm-save')) + ')');
  ok(!(fsKey(['team', today]) in (await store(p))), 'use it: nothing saved until Save');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => !!window.__fake.dump()[k], TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.on) === JSON.stringify([{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'dinner', sec: 'pans' }]) && JSON.stringify(s.br) === JSON.stringify([{ id: 'bo', sh: 'dinner', at: 1140, len: 60 }]), 'use it: saved as checked (' + JSON.stringify(s.on) + ')');
  ok(JSON.stringify(s.dishy) === JSON.stringify([{ sh: 'dinner', sec: 'pans' }, { sh: 'lunch', sec: 'grill' }]), 'use it: Dishy is not copied from last week (its Lunch Larder), the Save picks it fairly (head chef, 6 Dec 2026) (' + JSON.stringify(s.dishy) + ')');
  ok(p.errors.length === 0, 'use it: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Dishy (5 Dec 2026, docs/dishy-options/brief.md): a day saved with Dishy keeps it through a Save of sections. Stored
  // out of order, with a second Lunch entry and a broken one: the page opens unchanged (Save off), and the Save sends
  // the clean list in service order. Before step 1 of Dishy, this Save dropped it.
  const dy = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }], br: [], v: 2, at: 1, upd: 1, by: 'sam',
    dishy: [{ sh: 'lunch', sec: 'larder' }, { sh: 'dinner', sec: 'grill' }, { sh: 'lunch', sec: 'pans' }, { sh: 5, sec: 'x' }] };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: dy }), wait: 1800 });
  ok((await p.$eval('[data-p="tm-save"]', e => e.disabled)) === true, 'dishy: a saved day with Dishy opens unchanged, Save off');
  // Ann moves, so Larder (Lunch's Dishy) still has Bo: a section left empty is picked again (8 Dec 2026, below)
  await pick(p, 'tm-sec:ann:lunch', 'pans'); await L.settle(p, 150);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 3, TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.dishy) === JSON.stringify([{ sh: 'dinner', sec: 'grill' }, { sh: 'lunch', sec: 'larder' }]) && s.on.some(o => o.id === 'ann' && o.sec === 'pans'), 'dishy: a Save of sections keeps the day\'s Dishy, clean and in order (' + JSON.stringify(s.dishy) + ')');
  await L.settle(p, 600);
  ok((await p.$eval('[data-p="tm-save"]', e => e.disabled)) === true, 'dishy: after the Save nothing reads as changed');
  ok(p.errors.length === 0, 'dishy: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Off today, step 1 (8 Dec 2026, docs/sick-day-options/brief.md): a day saved with someone off keeps it through a Save
  // of sections. Stored with a second entry for Cy, Ann off while on Lunch (on wins), a broken entry, a roster time that
  // does not hold and a third break: the page opens unchanged (Save off) and the Save sends the clean list. Before step 1
  // this Save dropped it (off undefined).
  const offCy = { id: 'cy', by: 'sam', at: 5, was: [{ sh: 'dinner', sec: 'larder', from: 1020, to: 1260, roster: [1020, 1290] }, { sh: 'lunch', sec: 'grill', from: 600, to: 900, roster: [700, 800] }, { sh: 'dinner', sec: 'pans' }],
    br: [{ sh: 'dinner', at: 1110, len: 30 }, { sh: 'lunch', at: 720, len: 30 }, { sh: 'lunch', at: 780, len: 30 }] };
  const od = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }], br: [], v: 2, at: 1, upd: 1, by: 'sam',
    off: [offCy, { id: 'cy', by: 'gus', at: 6, was: [], br: [] }, { id: 'ann', by: 'sam', at: 5, was: [], br: [] }, { id: 7, was: [] }] };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: od }), wait: 1800 });
  ok((await p.$eval('[data-p="tm-save"]', e => e.disabled)) === true, 'off: a saved day with someone off opens unchanged, Save off');
  await pick(p, 'tm-sec:bo:lunch', 'pans'); await L.settle(p, 150);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 3, TEAM, 8000);
  s = (await store(p))[TEAM];
  const offWant = [{ id: 'cy', by: 'sam', at: 5, was: [{ sh: 'dinner', sec: 'larder', from: 1020, to: 1260, roster: [1020, 1290] }, { sh: 'lunch', sec: 'grill', from: 600, to: 900 }], br: [{ sh: 'dinner', at: 1110, len: 30 }, { sh: 'lunch', at: 720, len: 30 }] }];
  ok(JSON.stringify(s.off) === JSON.stringify(offWant) && s.on.some(o => o.id === 'bo' && o.sec === 'pans'), 'off: a Save of sections keeps who is off, clean: one entry each, nobody on and off at once (' + JSON.stringify(s.off) + ')');
  await L.settle(p, 600);
  ok((await p.$eval('[data-p="tm-save"]', e => e.disabled)) === true, 'off: after the Save nothing reads as changed');
  ok(p.errors.length === 0, 'off: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Same as last <weekday> on a day where Bo is off: last week's Bo is left out, and the off mark is kept
  const lw2 = { day: lastWeek, on: [{ id: 'bo', sh: 'dinner', sec: 'pans' }, { id: 'ann', sh: 'lunch', sec: 'grill' }], br: [{ id: 'bo', sh: 'dinner', at: 1140, len: 60 }], v: 3, at: 1, upd: 1, by: 'sam' };
  const onlyOff = { day: today, on: [], br: [], v: 1, at: 1, upd: 1, by: 'sam', off: [{ id: 'bo', by: 'sam', at: 1, was: [{ sh: 'dinner', sec: 'pans' }], br: [] }] };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: onlyOff, [fsKey(['team', lastWeek])]: lw2 }), wait: 1800 });
  await tools(p); await tap(p, '[data-p="tm-use"]'); await L.settle(p, 900);
  ok(/Filled in from last \w+day: 1 person/.test(await txt(p, '.tm-save') || ''), 'off: last week fills in 1 person, not Bo who is off (' + (await txt(p, '.tm-save')) + ')');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.on) === JSON.stringify([{ id: 'ann', sh: 'lunch', sec: 'grill' }]) && JSON.stringify(s.br) === '[]' && JSON.stringify(s.off.map(o => o.id)) === '["bo"]', 'off: saved with Ann on and Bo still off (' + JSON.stringify(s) + ')');
  ok(p.errors.length === 0, 'off, use it: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Off today, step 2 (head chef, 8 Dec 2026, the mix): Off today beside Add staff opens the day's names as the first line
  // of the plan; one tap marks Ann off every service with her break, no Tap again; the dock names the sections left with
  // nobody; one off line under the services line with who marked it and Put back; Save keeps what was taken.
  const offDay = { day: today, on: [{ id: 'ann', sh: 'dinner', sec: 'grill', from: 960, to: 1290, roster: [960, 1290] }, { id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }], br: [{ id: 'ann', sh: 'dinner', at: 1110, len: 30 }], v: 1, at: 1, upd: 1, by: 'sam' };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: offDay }), wait: 1800 });
  const dateTop = () => p.evaluate(() => Math.round(document.querySelector('.tm-focus-toolbar').getBoundingClientRect().top));
  const top0 = await dateTop();
  await tap(p, '.tm-focus-toolbar [data-p="tm-off-pick"]'); await L.settle(p, 150);
  const pickList = await p.evaluate(() => { const s = document.querySelector('.tm-plan > .tm-off-pickli .tm-off-pick'); return s ? { first: s.closest('li') === document.querySelector('.tm-plan').firstElementChild, names: [...s.querySelectorAll('.tm-off-names button')].map(x => x.textContent) } : null; });
  ok(pickList && pickList.first && JSON.stringify(pickList.names) === '["Ann","Bo"]', 'off today: the button opens the day\'s names as the first line of the plan (' + JSON.stringify(pickList) + ')');
  ok(await dateTop() === top0, 'off today: opening the list moves nothing above it');
  await tap(p, '.tm-off-names [data-p="tm-off-day"][data-id="ann"]'); await L.settle(p, 150);
  ok(/Ann is off today\. Not saved yet\. Nobody on Grill at Lunch and Dinner now\./.test(await saveWords(p)), 'off today: one tap, the dock says who and which sections are empty (' + await saveWords(p) + ')');
  // the list stays open for the next name (head chef, 8 Dec 2026), and focus moves to it
  ok(!(await p.$('.tm-tlrow[data-id="ann"]')) && JSON.stringify(await p.$$eval('.tm-off-names button', l => l.map(x => x.textContent))) === '["Bo"]', 'off today: Ann\'s row goes, the list stays open with Bo');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-id') === 'bo' && document.activeElement.closest('.tm-off-names') !== null), 'off today: focus moves to the next name');
  ok(/Off today\s*Ann\s*Sam, not saved yet\s*Put back/.test(await txt(p, '.tm-plan > .tm-offline') || ''), 'off today: one line names her, who marked it and Put back (' + await txt(p, '.tm-plan > .tm-offline') + ')');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.on) === JSON.stringify([{ id: 'bo', sh: 'lunch', sec: 'larder' }]) && JSON.stringify(s.br) === '[]' && s.off.length === 1 && s.off[0].id === 'ann' && s.off[0].by === 'sam' && s.off[0].at > 0 &&
    JSON.stringify(s.off[0].was) === JSON.stringify([{ sh: 'dinner', sec: 'grill', from: 960, to: 1290, roster: [960, 1290] }, { sh: 'lunch', sec: 'grill' }]) && JSON.stringify(s.off[0].br) === JSON.stringify([{ sh: 'dinner', at: 1110, len: 30 }]),
    'off today: saved off every service, with what was taken (' + JSON.stringify(s) + ')');
  await L.settle(p, 600);
  ok(/Off today\s*Ann\s*Sam, 14:00/.test(await txt(p, '.tm-plan > .tm-offline') || '') && (await p.$eval('[data-p="tm-save"]', e => e.disabled)) && !(await p.$('.tm-off-pick')), 'off today: after Save the line has the time, nothing to save, the list is closed');
  ok(!(await L.overflow(p)), 'off today: no sideways scroll at 390');
  ok(p.errors.length === 0, 'off today: no page errors ' + p.errors.join(' | '));
  const saved = s;
  await p.context().close();

  // Put back at 16:00: Lunch is over, so only Dinner comes back, with its section, roster hours and break
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: saved }), wait: 1800, clock: L.NOW + 2 * 3600000 });
  await tap(p, '.tm-offline [data-p="tm-off-back"][data-id="ann"]'); await L.settle(p, 150);
  ok(/Put back: Ann is on Dinner again, with their sections, hours and breaks\. Lunch is over, so not put back\. Not saved yet\./.test(await saveWords(p)), 'put back: says what came back and what did not (' + await saveWords(p) + ')');
  ok(!(await p.$('.tm-offline')) && !!(await p.$('.tm-tlrow[data-id="ann"]')), 'put back: the off line goes, Ann\'s row is back');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 3, TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(s.off === undefined && s.on.some(o => o.id === 'ann' && o.sh === 'dinner' && o.sec === 'grill' && o.from === 960 && JSON.stringify(o.roster) === '[960,1290]') && !s.on.some(o => o.id === 'ann' && o.sh === 'lunch') && JSON.stringify(s.br) === JSON.stringify([{ id: 'ann', sh: 'dinner', at: 1110, len: 30 }]), 'put back: saved on Dinner with her hours and break, not off (' + JSON.stringify(s) + ')');
  await p.context().close();

  // Two off in a row: open once, one tap per name (3 taps, 4 with Close; it was 4 then 6). Nobody left: it says so and
  // focus is on Close.
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: offDay }), wait: 1800 });
  await tap(p, '.tm-focus-toolbar [data-p="tm-off-pick"]'); await L.settle(p, 150);
  await tap(p, '.tm-off-names [data-id="ann"]'); await L.settle(p, 150);
  await tap(p, '.tm-off-names [data-id="bo"]'); await L.settle(p, 150);
  ok(/Bo is off today\. Not saved yet\. Nobody on Larder at Lunch now\./.test(await saveWords(p)) && /Ann[\s\S]*Bo/.test(await txt(p, '.tm-offline') || ''), 'two off: each tap answers, both on the off line (' + await saveWords(p) + ')');
  ok((await txt(p, '.tm-off-none')) === 'Nobody else is on today.' && await p.evaluate(() => document.activeElement && document.activeElement.textContent === 'Close' && !!document.activeElement.closest('.tm-off-pick')), 'two off: nobody left, it says so and Close has the focus');
  await tap(p, '.tm-off-pick [data-p="tm-off-pick"]'); await L.settle(p, 150);
  ok(!(await p.$('.tm-off-pick')), 'two off: Close ends the list');
  ok(p.errors.length === 0, 'two off: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Put back at 22:00: Lunch and Dinner are over, so nothing can come back. The mark stays and says why (before the
  // review fix it was dropped, and the saved day lost who was off).
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: saved }), wait: 1800, clock: L.NOW + 8 * 3600000 });
  await tap(p, '.tm-offline [data-p="tm-off-back"][data-id="ann"]'); await L.settle(p, 150);
  ok(/Ann stays off\. Dinner and Lunch are over, so not put back\. Add staff puts them on a later service\./.test(await saveWords(p)) && /Ann/.test(await txt(p, '.tm-offline') || '') && (await p.$eval('[data-p="tm-save"]', e => e.disabled)), 'put back late: Ann stays off, it says why, nothing to save (' + await saveWords(p) + ')');
  ok(p.errors.length === 0, 'put back late: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // The old way in: Take off Bo's Lunch (with its Tap again), then "Sick or off: off all day" in the answer marks him off
  // with that service kept, so Put back returns it. Add staff puts Ann back on and says she is no longer off.
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: saved }), wait: 1800 });
  await tap(p, '[data-p="tm-off"][data-id="bo"][data-sh="lunch"]'); await tap(p, '[data-p="tm-off"][data-id="bo"][data-sh="lunch"]'); await L.settle(p, 150);
  await tap(p, '.tm-tlundo [data-p="tm-off-day"][data-id="bo"]'); await L.settle(p, 150);
  ok(/Bo is off today\. Not saved yet\. Nobody on Larder at Lunch now\./.test(await saveWords(p)) && /Bo/.test(await txt(p, '.tm-offline') || ''), 'off all day from a Take off: Bo is off and says so (' + await saveWords(p) + ')');
  await onShift(p, 'ann', 'dinner');
  ok(/No longer off: Ann\./.test(await saveWords(p)) && !/Ann/.test(await txt(p, '.tm-offline') || ''), 'add staff: Ann is on again and no longer off (' + await saveWords(p) + ')');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 3, TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.off.map(o => [o.id, o.was.map(w => w.sh)])) === '[["bo",["lunch"]]]' && s.on.some(o => o.id === 'ann'), 'off all day from a Take off: saved with his Lunch kept for Put back (' + JSON.stringify(s.off) + ')');
  ok(p.errors.length === 0, 'off all day: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Staff: one quiet line under who is on, in View today's full team
  p = await L.open(b, '#/', { who: 'ann', extra: Object.assign(cfg(), { [TEAM]: { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }], br: [], v: 2, at: 1, upd: 1, by: 'sam', off: [{ id: 'bo', by: 'sam', at: 1, was: [{ sh: 'lunch', sec: 'larder' }], br: [] }] } }), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('#hm-team .tm-home-off'), null, 8000).catch(() => {});
  ok((await txt(p, '#hm-team .tm-home-off')) === 'Off today: Bo', 'staff Home: "Off today: Bo" in the full team (' + await txt(p, '#hm-team .tm-home-off') + ')');
  await p.context().close();
  // nobody on yet and Bo off: the off line still shows under "not set yet"
  p = await L.open(b, '#/', { who: 'ann', extra: Object.assign(cfg(), { [TEAM]: { day: today, on: [], br: [], v: 2, at: 1, upd: 1, by: 'sam', off: [{ id: 'bo', by: 'sam', at: 1, was: [{ sh: 'lunch', sec: 'larder' }], br: [] }] } }), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('#hm-team .tm-home-off'), null, 8000).catch(() => {});
  ok(/not been set yet/.test(await txt(p, '#hm-team') || '') && (await txt(p, '#hm-team .tm-home-off')) === 'Off today: Bo', 'staff Home, nobody on: "Off today: Bo" still shows (' + await txt(p, '#hm-team') + ')');
  await p.context().close();

  // Dishy step 2 (5 Dec 2026, the mix M): one plain line above the services line, a picker per service offering the
  // sections someone is on for it; set, saved, said when its section empties; the cook's Home says it under Your section
  const dy2 = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }, { id: 'ann', sh: 'dinner', sec: 'grill' }, { id: 'sam', sh: 'lunch', sec: '' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: dy2 }), wait: 1800 });
  const line = await p.evaluate(() => { const l = document.querySelector('.tm-plan > .tm-dishy'), h = document.querySelector('.tm-planhead');
    const o = k => [...document.querySelectorAll('select[data-k="' + k + '"] option')].map(x => x.value + '=' + x.textContent);
    return { at: !!l && !!h && !!(l.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING), hidden: l ? l.closest('[aria-hidden="true"]') !== null : true, inHead: !!document.querySelector('.tm-planhead .tm-dishy'), lunch: o('tm-dishy:lunch'), dinner: o('tm-dishy:dinner') }; });
  ok(line.at && !line.hidden && !line.inHead, 'dishy line: above the services line, outside the sticky head, read by screen readers (' + JSON.stringify(line) + ')');
  ok(JSON.stringify(line.lunch) === '["=Not set","grill=Grill","larder=Larder","-=No Dishy"]' && JSON.stringify(line.dinner) === '["=Not set","grill=Grill","-=No Dishy"]', 'dishy line: each service offers only the sections someone is on, never a chef role (' + JSON.stringify(line) + ')');
  await pick(p, 'tm-dishy:lunch', 'larder'); await L.settle(p, 150);
  ok(/Dishy at Lunch: Larder\. Not saved yet\./.test(await saveWords(p)) && (await p.$eval('[data-p="tm-save"]', e => e.disabled)) === false, 'dishy line: a pick says what it did and turns Save on (' + await saveWords(p) + ')');
  await pick(p, 'tm-dishy:dinner', '-'); await L.settle(p, 150);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.dishy) === JSON.stringify([{ sh: 'dinner', sec: '' }, { sh: 'lunch', sec: 'larder' }]), 'dishy line: saved with the day, No Dishy kept apart from Not set (' + JSON.stringify(s.dishy) + ')');
  await L.settle(p, 600);
  await takeOff(p, 'bo', 'lunch');
  ok(/Nobody on Larder at Lunch\. Pick another section, or Save picks again\./.test(await txt(p, '.tm-dishy-warn') || ''), 'dishy line: says so in words when nobody is on its section (' + (await txt(p, '.tm-dishy-warn')) + ')');
  ok(/Not saved yet\. Nobody is on Larder at Lunch now, and it has Dishy\. Save picks Dishy again\./.test(await saveWords(p)), 'dishy: the Take off words say its section has nobody on it now (' + await saveWords(p) + ')');
  // Take off then Save (8 Dec 2026): Dishy on a section nobody is on is picked again fairly, never saved with nobody to do
  // the dishes (before, Lunch stayed Larder and Cleaning gave Larder the close dishes). Dinner's No Dishy is kept.
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 3, TEAM, 8000); await L.settle(p, 400);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.dishy) === JSON.stringify([{ sh: 'dinner', sec: '' }, { sh: 'lunch', sec: 'grill' }]) && /Lunch Grill \(nobody on Larder now; Ann/.test(await saveWords(p)), 'dishy: Take off then Save picks Lunch again (Grill, Ann), says why, keeps Dinner\'s No Dishy (' + JSON.stringify(s.dishy) + ' ' + await saveWords(p) + ')');
  ok(!(await p.locator('.tm-dishy-warn').count()), 'dishy: no Nobody on warning once picked again');
  ok(p.errors.length === 0, 'dishy line: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // Dishy picked fairly (head chef, 6 Dec 2026, docs/dishy-fair-options/brief.md): no button, the Save fills each service
  // left Not set. Sam did dishes 3 days ago (the nightly count), Ann yesterday (a saved day after the count, read at the
  // Save), Bo never. Lunch: Larder (Ann and Bo) against Grill (Sam): Larder, because Bo has waited longest (rating a
  // section by its most recent person would give Grill). Dinner: Ann (Grill, done today at Lunch) against Sam (Pans):
  // Pans. Tomorrow's saved Dishy (Sam) never counts.
  const dayAgo = n => L.ymd(new Date(L.NOW - n * 86400000)), tomorrow = L.ymd(new Date(L.NOW + 86400000));
  const fair = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }, { id: 'bo', sh: 'lunch', sec: 'larder' }, { id: 'sam', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'dinner', sec: 'grill' }], br: [], v: 1, at: 1, upd: 1, by: 'sam' };
  const fairExtra = () => Object.assign(cfg(), { [TEAM]: fair,
    [fsKey(['teamsum', 'main'])]: { v: 1, day: today, from: dayAgo(30), to: dayAgo(2), days: [], usual: {}, learn: {}, dishy: { sam: [dayAgo(3), 2] } },
    [fsKey(['team', dayAgo(1)])]: { day: dayAgo(1), on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }], br: [], v: 1, at: 1, upd: 1, by: 'sam', dishy: [{ sh: 'lunch', sec: 'grill' }] },
    [fsKey(['team', tomorrow])]: { day: tomorrow, on: [{ id: 'sam', sh: 'lunch', sec: 'pans' }], br: [], v: 1, at: 1, upd: 1, by: 'sam', dishy: [{ sh: 'lunch', sec: 'pans' }] } });
  p = await L.open(b, '#/team', { who: 'sam', extra: fairExtra(), wait: 1800 });
  ok(!(await p.locator('[data-p="tm-dishy-fair"]').count()), 'dishy fair: no button, the Save picks it');
  ok(await onShift(p, 'sam', 'dinner'), 'dishy fair: Sam added to Dinner');
  await pick(p, 'tm-sec:sam:dinner', 'pans'); await L.settle(p, 150);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAM, 8000); await L.settle(p, 400);
  const fairSaid = await saveWords(p);
  ok(JSON.stringify((await store(p))[TEAM].dishy) === JSON.stringify([{ sh: 'dinner', sec: 'pans' }, { sh: 'lunch', sec: 'larder' }]), 'dishy fair: the Save sets Larder at Lunch (Bo has waited longest) and Pans at Dinner (Ann did Lunch), tomorrow not counted (' + JSON.stringify((await store(p))[TEAM].dishy) + ')');
  ok(/Dishy picked fairly: Lunch Larder \(Ann: last did dishes \d+ \w+, 1 time; Bo: not since 5 Dec\), Dinner Pans \(Sam: last did dishes \d+ \w+, 2 times\)\./.test(fairSaid), 'dishy fair: the Save words say who and why (' + fairSaid + ')');
  ok((await p.$eval('select[data-k="tm-dishy:lunch"]', e => e.value)) === 'larder' && (await p.$eval('[data-p="tm-save"]', e => e.disabled)) === true, 'dishy fair: the picker shows it, nothing left to save');
  ok(p.errors.length === 0, 'dishy fair: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // a chef's own choice is kept: with Lunch set by hand, the Save fills only Dinner. A failed read saves the team
  // without Dishy and says so.
  p = await L.open(b, '#/team', { who: 'sam', extra: fairExtra(), wait: 1800 });
  await pick(p, 'tm-dishy:lunch', 'grill'); await L.settle(p, 150);
  await p.evaluate(() => { window.__fake.failReads = /\/team$/; });
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAM, 8000); await L.settle(p, 400);
  ok(JSON.stringify((await store(p))[TEAM].dishy) === JSON.stringify([{ sh: 'lunch', sec: 'grill' }]) && /Dishy not set: could not read who did dishes\./.test(await saveWords(p)), 'dishy fair: a failed read still saves the team, keeps the chef\'s Lunch, leaves Dinner Not set and says so (' + await saveWords(p) + ')');
  await p.evaluate(() => { window.__fake.failReads = null; });
  await pick(p, 'tm-sec:ann:dinner', 'pans'); await L.settle(p, 150);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 3, TEAM, 8000); await L.settle(p, 400);
  ok(JSON.stringify((await store(p))[TEAM].dishy) === JSON.stringify([{ sh: 'dinner', sec: 'pans' }, { sh: 'lunch', sec: 'grill' }]), 'dishy fair: the next Save fills only Dinner, the chef\'s Lunch kept (' + JSON.stringify((await store(p))[TEAM].dishy) + ')');
  ok(p.errors.length === 0, 'dishy fair (kept, failed): no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Lunch's Dishy saved earlier counts for Dinner the same day; a refused Save takes its own pick back out of the draft.
  // Lunch Larder (Ann and Bo) is saved; Dinner: Grill (Ann, then Bo added) against Pans (Sam, 3 days ago). Ann's last
  // turn before today is 10 days ago and Bo has none, so without today's Lunch Grill would win; with it, Pans.
  const same = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }, { id: 'bo', sh: 'lunch', sec: 'larder' }, { id: 'ann', sh: 'dinner', sec: 'grill' }, { id: 'sam', sh: 'dinner', sec: 'pans' }], br: [], v: 1, at: 1, upd: 1, by: 'sam', dishy: [{ sh: 'lunch', sec: 'larder' }] };
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: same, [fsKey(['teamsum', 'main'])]: { v: 1, day: today, from: dayAgo(30), to: dayAgo(1), days: [], usual: {}, learn: {}, dishy: { sam: [dayAgo(3), 2], ann: [dayAgo(10), 1] } } }), wait: 1800 });
  ok(await onShift(p, 'bo', 'dinner'), 'dishy same day: Bo added to Dinner');
  await pick(p, 'tm-sec:bo:dinner', 'grill'); await L.settle(p, 150);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAM, 8000); await L.settle(p, 400);
  ok(JSON.stringify((await store(p))[TEAM].dishy) === JSON.stringify([{ sh: 'dinner', sec: 'pans' }, { sh: 'lunch', sec: 'larder' }]) && /Dinner Pans \(Sam: last did dishes/.test(await saveWords(p)), 'dishy same day: Lunch\'s saved Larder counts, so Dinner goes to Pans, not Ann and Bo again (' + JSON.stringify((await store(p))[TEAM].dishy) + ' ' + await saveWords(p) + ')');
  ok(p.errors.length === 0, 'dishy same day: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // a Save another chef got in before is refused: its own Dinner pick comes back out of the draft, so the next Save picks again
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: same }), wait: 1800 });
  await pick(p, 'tm-sec:sam:dinner', 'grill'); await L.settle(p, 150);
  await p.evaluate(([k, d]) => window.__fake.write(k, d), [TEAM, Object.assign({}, same, { v: 2, upd: 2 })]);
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, () => /Not saved/.test((document.querySelector('.tm-save') || {}).textContent || ''), null, 8000); await L.settle(p, 300);
  ok((await p.$eval('select[data-k="tm-dishy:dinner"]', e => e.value)) === '' && !(await store(p))[TEAM].dishy.some(o => o.sh === 'dinner'), 'dishy: a refused Save leaves Dinner Not set in the draft, so the next Save picks again (' + await saveWords(p) + ')');
  ok(p.errors.length === 0, 'dishy refused: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  p = await L.open(b, '#/', { who: 'ann', extra: Object.assign(cfg(), { [TEAM]: Object.assign({}, dy2, { dishy: [{ sh: 'dinner', sec: 'grill' }, { sh: 'lunch', sec: 'larder' }] }) }), wait: 1800 });
  ok((await txt(p, '#hm-day .hm-dishy') || '') === 'Dishy at Dinner' && !(await p.locator('#hm-day .hm-day-dishy').count()), 'dishy home: Ann on Grill both services, Dishy at Dinner, reads it under Your section while Lunch shows (' + (await txt(p, '#hm-day .hm-dishy')) + ')');
  await p.context().close();
  p = await L.open(b, '#/', { who: 'bo', extra: Object.assign(cfg(), { [TEAM]: Object.assign({}, dy2, { dishy: [{ sh: 'dinner', sec: 'grill' }, { sh: 'lunch', sec: 'larder' }] }) }), wait: 1800 });
  ok((await txt(p, '#hm-day .hm-day-value') || '').replace(/\s+/g, ' ').trim() === 'Larder + Dishy' && !(await p.locator('#hm-day .hm-dishy').count()), 'dishy home: Bo on Larder at Lunch, with Dishy now, reads "Larder + Dishy" in line with the section (' + (await txt(p, '#hm-day .hm-day-value')) + ')');
  await p.context().close();

  // no signal: the record cannot be read, so the page and the chip never say "not set yet"
  p = await L.open(b, '#/team', { who: 'sam', extra: cfg(), failReads: '/team(?:/|$)', wait: 1800 });
  ok((await txt(p, '.tm-page') || '').includes('Could not load the team for ' + dayTitle) && !/Not set yet/.test(await txt(p, '.tm-page') || ''), 'no signal: the page says which date could not load, not "not set yet"');
  const tries = await p.evaluate(() => window.__fake.reads.filter(r => /\/team\//.test(r)).length);
  // a tap that draws the page again still reads nothing (the date list; the details' Add tapped here before is gone)
  await L.settle(p, 1500); await tap(p, '[data-p="tm-date-toggle"]'); await L.settle(p, 500);
  ok(await p.evaluate(() => window.__fake.reads.filter(r => /\/team\//.test(r)).length) === tries && tries <= 2, 'no signal: it does not read again by itself before 5 minutes (' + tries + ' tries)');
  c = await chip(p);
  ok(!!c && !c.due && /could not check/.test(c.label), 'no signal: the chip is plain and says it could not check');
  await p.context().close();

  // Today's plan already read for the top bar's chip, then the planner's week read fails: the page keeps today's plan.
  // Before (24 Nov 2026) it said it could not load when the chip's answer came first, and showed the plan when it came second.
  const chipPlan = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
  p = await L.open(b, '#/prep', { who: 'sam', extra: Object.assign(cfg(), { [TEAM]: chipPlan }), failReads: '/team$', wait: 1800 });
  await L.waitFor(p, () => window.__fake.reads.some(r => /\/team\/\d{4}-\d{2}-\d{2}$/.test(r)), null, 8000).catch(() => {});
  await L.settle(p, 600);
  await p.evaluate(() => { location.hash = '#/team'; }); await L.settle(p, 800);
  const weekFail = await txt(p, '.tm-page') || '';
  ok(await p.locator('.tm-tlrow[data-id="ann"]').count() === 1 && !/Could not load the team/.test(weekFail), 'week read fails after today\'s own read: the page keeps today\'s plan (' + weekFail.slice(0, 120).replace(/\s+/g, ' ') + ')');
  ok(p.errors.length === 0, 'week read fails: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // staff, nothing set yet: no chip, no line, and the page by its address says who sets it
  p = await L.open(b, '#/prep', { who: 'ann', extra: cfg(), wait: 1800 });
  ok(!(await p.$('.wtop .tm-slot .tm-chip')) && !(await p.$('.nb-tmset')) && !(await p.$('.nb-tmday')), 'staff: no chip, no Set today\'s team and no day line while it is not set');
  await p.evaluate(() => { location.hash = '#/team'; }); await L.settle(p, 800);
  ok(/The head chef and the sous chefs set today's team/.test(await txt(p, '.tm-page') || ''), 'staff: #/team says the head chef and the sous chefs set it');
  ok(p.errors.length === 0, 'staff: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // staff, today's team set: Ann on Lunch (10:00 to 15:00) on Grill with a break at 14:30, and on Dinner on Pans with a
  // break at 19:00; Bo on a break now, back at 14:30. It is 14:00.
  const plan = x => Object.assign({ day: today, on: [{ id: 'ann', sh: 'dinner', sec: 'pans' }, { id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }, { id: 'sam', sh: 'lunch', sec: '' }],
    br: [{ id: 'bo', sh: 'lunch', at: 825, len: 45 }, { id: 'ann', sh: 'lunch', at: 870, len: 30 }, { id: 'ann', sh: 'dinner', at: 1140, len: 60 }], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' }, x || {});
  const SHIFT_ANN = fsKey(['shifts', today + '_ann']);
  p = await L.open(b, '#/prep', { who: 'ann', extra: Object.assign(cfg(), { [TEAM]: plan() }), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.wtop .tm-slot .tm-chip'), null, 8000);
  c = await chip(p);
  ok(!!c && c.due && /^Your day: Lunch: Grill · Break 14:30$/.test(c.label), 'staff chip: once her day is set, filled from 30 minutes before her break (' + JSON.stringify(c) + ')');
  ok(await txt(p, '.nb-tmday') === 'Lunch: Grill · Break 14:30', 'staff prep list: her day under the done count (' + (await txt(p, '.nb-tmday')) + ')');
  await countInBookFonts(b, 'ann', Object.assign(cfg(), { [TEAM]: plan() }), '.nb-tmday', 6, 'staff prep list: with Before service and her day showing');
  const staffWithoutChoice = await withoutViewChoice(p);
  ok(staffWithoutChoice.height === 44 && staffWithoutChoice.shift === 52 && staffWithoutChoice.rowsSame, 'staff prep list: the 44 px view choice and its 8 px gap move rows down by 52 px at the same heights (' + JSON.stringify(staffWithoutChoice) + ')');
  const hh = await p.evaluate(() => { const h = () => document.querySelector('.nb-left .nb-ph').getBoundingClientRect().height, a = h(), l = document.querySelector('.nb-tmday'); l.style.display = 'none'; const z = h(); l.style.display = ''; return [a, z]; });
  ok(Math.abs(hh[0] - hh[1]) < 0.5, 'staff prep list: the header keeps its height with the day line (' + JSON.stringify(hh) + ')');
  ok(!(await p.$('.ks-wrap')) && !(await p.$('.ux-section-picker')), 'staff section: not asked, the chef set it');
  await L.waitFor(p, k => !!window.__fake.dump()[k], SHIFT_ANN, 6000);
  s = (await store(p))[SHIFT_ANN];
  ok(!!s && s.sec === 'grill' && s.auto === true && s.sh === 'lunch' && s.by === 'ann', 'staff section: kept as the plan set it, for Lunch (' + JSON.stringify(s) + ')');
  ok(await p.$eval('[data-k="p-section"]', e => e.value) === 'Grill', 'staff section: a new prep line starts on Grill');
  ok(await p.evaluate(() => window.__fake.reads.filter(r => /\/team\//.test(r)).length) === 1, 'staff reads: today\'s team is read once');

  // Your day: Now, Break, Later, who is on a break now; Escape closes it and the focus goes back to the chip
  await p.click('.wtop .tm-slot .tm-chip'); await L.settle(p, 400);
  const day = await txt(p, '.tm-dw .nt') || '';
  ok(/Your day/.test(day) && /Now\s*Grill\s*Lunch, 10:00 to 15:00/.test(day) && /Break\s*14:30\s*30 minutes/.test(day) && /Later\s*Pans\s*Dinner, 16:00 to 22:00/.test(day), 'Your day: now, her break and later (' + day + ')');
  ok(/On break now: Bo, back 14:30\./.test(day) && /Set by Sam at \d\d:\d\d/.test(day), 'Your day: who is on a break now and when they are back, and who set it');
  ok(await p.evaluate(() => !!document.activeElement && document.activeElement.classList.contains('nt-later')), 'Your day: the focus starts on Close');
  ok(!(await L.overflow(p)), 'Your day: fits the phone');
  await p.keyboard.press('Escape'); await L.settle(p, 400);
  ok(!(await p.$('.tm-dw')) && await p.evaluate(() => !!document.activeElement && !!document.activeElement.closest('.wtop')), 'Your day: Escape closes it, the focus is back in the top bar');

  // the chef hat: her day under her name
  await p.click('.wtop-who'); await L.settle(p, 300);
  const hat = await p.$$eval('.wm .wm-day', e => e.map(x => x.textContent));
  ok(JSON.stringify(hat) === JSON.stringify(['Lunch: Grill · Break 14:30, 30 min', 'Dinner from 16:00: Pans']), 'chef hat: her day under her name (' + JSON.stringify(hat) + ')');
  // she moves herself to Larder: kept with the shift and logged, and her day says Larder
  await p.click('.wm [data-who="sec"]'); await L.settle(p, 300);
  await p.click('.ks-b[data-v="larder"]'); await L.settle(p, 600);
  s = (await store(p))[SHIFT_ANN];
  ok(!!s && s.sec === 'larder' && s.auto === false && s.sh === 'lunch' && Array.isArray(s.log) && s.log.length === 1 && s.log[0].sh === 'lunch' && s.log[0].sec === 'larder', 'my section: her own move is kept with the shift and logged (' + JSON.stringify(s) + ')');
  ok(await txt(p, '.nb-tmday') === 'Lunch: Larder · Break 14:30', 'my section: her day says Larder (' + (await txt(p, '.nb-tmday')) + ')');
  ok(p.errors.length === 0, 'staff: no page errors ' + p.errors.join(' | '));

  // a chef moves her break and saves: her phone hears the stamp, reads once more, and shows it as changed until she
  // opens Your day. The chef's later save wins over her own move.
  const v2 = plan({ v: 2, upd: L.NOW + 60000, br: [{ id: 'bo', sh: 'lunch', at: 825, len: 45 }, { id: 'ann', sh: 'lunch', at: 885, len: 30 }, { id: 'ann', sh: 'dinner', at: 1140, len: 60 }] });
  await p.evaluate(([k, d, cf, t]) => { const f = window.__fake; f.write(k, d); const m = f.dump()[cf]; f.write(cf, Object.assign({}, m, { pastEdit: Object.assign({}, m.pastEdit || {}, { t }) })); }, [TEAM, v2, CFG, L.NOW + 60000]);
  await L.waitFor(p, () => !!document.querySelector('.nb-tmday.is-changed'), null, 6000);
  ok(await txt(p, '.nb-tmday') === 'Lunch: Grill · Break 14:45', 'changed: her day line shows the new break, and the plan again (' + (await txt(p, '.nb-tmday')) + ')');
  c = await chip(p);
  ok(!!c && c.due && /Changed$/.test(c.label), 'changed: the chip is filled and says changed (' + JSON.stringify(c) + ')');
  ok(await p.evaluate(() => window.__fake.reads.filter(r => /\/team\//.test(r)).length) === 2, 'changed: one more read for the save');
  await p.click('.nb-tmday'); await L.settle(p, 400);
  ok(/Changed \d\d:\d\d by Sam/.test(await txt(p, '.tm-dw .nt-date') || ''), 'changed: Your day says when and who (' + (await txt(p, '.tm-dw .nt-date')) + ')');
  await p.click('.tm-dw .nt-later'); await L.settle(p, 400);
  ok(!(await p.$('.tm-dw')) && !(await p.$('.nb-tmday.is-changed')), 'changed: seen once Your day was opened');
  ok(p.errors.length === 0, 'changed: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // between shifts the next one counts (15:30: Dinner from 16:00), and on Dinner its own section and break (16:30)
  p = await L.open(b, '#/prep', { who: 'ann', extra: Object.assign(cfg(), { [TEAM]: plan() }), clock: L.NOW + 90 * 60000, wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.nb-tmday'), null, 8000);
  ok(await txt(p, '.nb-tmday') === 'Dinner from 16:00: Pans · Break 19:00', 'gap: at 15:30 the next shift counts (' + (await txt(p, '.nb-tmday')) + ')');
  c = await chip(p);
  ok(!!c && !c.due, 'gap: the chip is plain, no break near');
  await L.waitFor(p, k => !!window.__fake.dump()[k], SHIFT_ANN, 6000);
  ok((await store(p))[SHIFT_ANN].sec === 'pans', 'gap: her section for the day is Pans, from the next shift');
  await p.context().close();
  p = await L.open(b, '#/prep', { who: 'ann', extra: Object.assign(cfg(), { [TEAM]: plan() }), clock: L.NOW + 150 * 60000, wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.nb-tmday'), null, 8000);
  ok(await txt(p, '.nb-tmday') === 'Dinner: Pans · Break 19:00', 'dinner: at 16:30 her Dinner section and break (' + (await txt(p, '.nb-tmday')) + ')');
  ok(p.errors.length === 0, 'dinner: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Chefs take a section too, and split shifts (head chef, 7 Nov 2026): a Day shift of 10:00 to 22:00 starts Spread
  // them on a 2 hour split (since 9 Dec 2026; 2.5 hours before) 4.5 hours in; splits and meal breaks spread apart; + Break starts with the split (one
  // break per person, 17 Nov 2026: the split comes from one unbroken stretch of 9 hours or more of their day)
  const DAY = [{ id: 'day', name: 'Day', from: 600, to: 1320, off: false }];
  p = await L.open(b, '#/team', { who: 'sam', extra: cfg({ kitShifts: DAY }), wait: 1800 });
  await onShift(p, 'ann');
  await onShift(p, 'bo'); await onShift(p, 'sam');
  ok(await pick(p, 'tm-sec:sam:day', 'pans'), 'chef section: Sam puts himself on Pans');
  await tools(p);
  ok(await p.$eval('select[data-k="tm-spfrom"]', e => e.value) === '870' && await p.$eval('select[data-k="tm-splen"]', e => e.value) === '120' && await p.$eval('select[data-k="tm-spmode"]', e => e.value) === '0', 'split: on a 10:00 to 22:00 shift Spread them starts on a 2 hour split at 14:30, all together');
  await tap(p, '[data-p="tm-addbr"][data-id="sam"]'); await L.settle(p, 200);
  ok(await p.$eval('select[data-k="' + await L.brKey(p, 'sam', 0, 'blen') + '"]', e => e.value) === '120' && await p.$eval('select[data-k="' + await L.brKey(p, 'sam', 0) + '"]', e => e.value) === '870' && /Sam: split 14:30 to 16:30, a 12 hour day\. Not saved yet\./.test(await saveWords(p)), '+ Break: on a long shift the first one is the split, and the words say why (' + await saveWords(p) + ')');
  await tap(p, '[data-p="tm-spread"]'); await L.settle(p, 200);
  ok(/3 splits from 14:30, all together/.test(await txt(p, '.tm-save') || ''), 'split: Spread them, all together (' + (await txt(p, '.tm-save')) + ')');
  await pick(p, 'tm-spfrom', 1080); await pick(p, 'tm-splen', 30); await pick(p, 'tm-spmode', '2'); await L.settle(p, 100);
  await tap(p, '[data-p="tm-spread"]'); await L.settle(p, 200);
  ok(/3 breaks from 18:00, two per group, starting every 30 min/.test(await txt(p, '.tm-save') || ''), 'split: then the meal breaks, two at a time, keeping the splits (' + (await txt(p, '.tm-save')) + ')');
  // was: every person could add a third break. Two at most a person since 17 Nov 2026 (the head chef's choice): with a
  // split and a meal break each, nobody is offered + 2nd break, and nothing else in the row adds one
  let thirdBreaks = 0;
  for (const id of ['ann', 'bo', 'sam']) thirdBreaks += await p.locator('.tm-tlrow[data-id="' + id + '"] [data-p="tm-addbr"]').count();
  ok(thirdBreaks === 0, 'split: two breaks each, so nobody is offered a third (two at most a person)');
  await tap(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => !!window.__fake.dump()[k], TEAM, 8000);
  s = (await store(p))[TEAM];
  ok(JSON.stringify(s.on.filter(o => o.id === 'sam')) === JSON.stringify([{ id: 'sam', sh: 'day', sec: 'pans' }]), 'chef section: saved (' + JSON.stringify(s.on) + ')');
  ok(JSON.stringify(s.br) === JSON.stringify([{ id: 'ann', sh: 'day', at: 870, len: 120 }, { id: 'bo', sh: 'day', at: 870, len: 120 }, { id: 'sam', sh: 'day', at: 870, len: 120 }, { id: 'ann', sh: 'day', at: 1080, len: 30 }, { id: 'sam', sh: 'day', at: 1080, len: 30 }, { id: 'bo', sh: 'day', at: 1110, len: 30 }]), 'split: the splits and the meal breaks saved, chefs first, two at a time (' + JSON.stringify(s.br) + ')');
  ok(p.errors.length === 0, 'split: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // what Ann and Sam see (a 2.5 hour split saved before 9 Dec 2026 is still a split): the split with the time they are back, every break left in Your day, Sam's section
  const dayPlan = { day: today, on: [{ id: 'ann', sh: 'day', sec: 'grill' }, { id: 'sam', sh: 'day', sec: 'pans' }], br: [{ id: 'ann', sh: 'day', at: 870, len: 150 }, { id: 'ann', sh: 'day', at: 1080, len: 30 }], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
  p = await L.open(b, '#/prep', { who: 'ann', extra: Object.assign(cfg({ kitShifts: DAY }), { [TEAM]: dayPlan }), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.nb-tmday'), null, 8000);
  ok(await txt(p, '.nb-tmday') === 'Day: Grill · Split 14:30 to 17:00', 'split, staff: her day line (' + (await txt(p, '.nb-tmday')) + ')');
  c = await chip(p);
  ok(!!c && c.due, 'split, staff: the chip is filled 30 minutes before her split');
  await p.click('.wtop .tm-slot .tm-chip'); await L.settle(p, 400);
  const sday = await txt(p, '.tm-dw .nt') || '';
  ok(/Split\s*14:30 to 17:00\s*2 hours 30 minutes/.test(sday) && /Break\s*18:00\s*30 minutes/.test(sday), 'split, Your day: the split and the meal break after it (' + sday + ')');
  await p.keyboard.press('Escape'); await L.settle(p, 300);
  ok(p.errors.length === 0, 'split, staff: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  p = await L.open(b, '#/prep', { who: 'ann', extra: Object.assign(cfg({ kitShifts: DAY }), { [TEAM]: dayPlan }), clock: L.NOW + 60 * 60000, wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.nb-tmday'), null, 8000);
  ok(await txt(p, '.nb-tmday') === 'Day: Grill · On split, back 17:00', 'split, staff: during it, when she is back (' + (await txt(p, '.nb-tmday')) + ')');
  await p.context().close();
  p = await L.open(b, '#/prep', { who: 'sam', extra: Object.assign(cfg({ kitShifts: DAY }), { [TEAM]: dayPlan }), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.nb-tmday'), null, 8000);
  ok(await txt(p, '.nb-tmday') === 'Day: Pans', 'chef section: Sam\'s day line names his section, not his role (' + (await txt(p, '.nb-tmday')) + ')');
  await p.context().close();

  // Step 4, the nightly training numbers (teamsum/main): on the chef's page a cook's usual section for today's weekday
  // and shift fills in on a tick, and their row says it (no In training line since 10 Nov 2026); staff never read them
  const at12 = d => new Date(d + 'T12:00:00Z'), dowToday = at12(today).getUTCDay(), wdName = at12(today).toLocaleDateString('en-AU', { weekday: 'long', timeZone: 'UTC' });
  const yday = L.ymd(new Date(L.NOW - 86400000)), d3 = L.ymd(new Date(L.NOW - 3 * 86400000)), TSUM = fsKey(['teamsum', 'main']);
  const tsumRec = { v: 1, at: L.NOW - 36000000, day: today, from: L.ymd(new Date(L.NOW - 30 * 86400000)), to: yday,
    days: [{ day: d3, s: [{ p: 'ann', sec: 'Grill', sh: 'lunch' }, { p: 'bo', sec: 'Larder', sh: 'lunch' }] }, { day: yday, s: [{ p: 'ann', sec: 'Grill', sh: 'lunch' }, { p: 'ann', sec: 'Pans', sh: 'dinner' }] }],
    usual: { [dowToday + '|lunch']: { ann: ['grill', 6, 8], bo: ['gone', 3, 8] } }, learn: { ann: ['Pans'] } };
  const withSum = () => Object.assign(cfg(), { [TSUM]: tsumRec });
  p = await L.open(b, '#/team', { who: 'sam', extra: withSum(), wait: 1800 });
  ok(await onShift(p, 'ann'), 'usual: Ann is ticked onto Lunch');
  ok(await p.$eval('select[data-k="tm-sec:ann:lunch"]', e => e.value) === 'grill', 'usual: she starts on her usual section, Grill');
  // the workbench's usual line is gone with the panel: once she is moved off it, her Lunch picker offers it first
  await pick(p, 'tm-sec:ann:lunch', 'pans');
  const usualFirst = await p.$eval('select[data-k="tm-sec:ann:lunch"]', e => [e.options[0].value, e.options[0].textContent]), annRow = await txt(p, '.tm-tlrow[data-id="ann"]') || '';
  ok(usualFirst[0] === 'grill' && usualFirst[1] === 'Usually Grill, 6 of the last 8 ' + wdName + 's' && !/In training/.test(annRow), 'usual: her Lunch picker offers her usual section first, and no In training line though the record has one (' + usualFirst.join(': ') + ')');
  await onShift(p, 'bo');
  ok(await p.$eval('select[data-k="tm-sec:bo:lunch"]', e => e.value) === '', 'usual: a section taken off the list is not filled in');
  ok(await p.evaluate(() => window.__fake.reads.filter(r => /\/teamsum\//.test(r)).length) === 1, 'usual: the numbers are read once');
  ok(p.errors.length === 0, 'usual: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  p = await L.open(b, '#/prep', { who: 'ann', extra: withSum(), wait: 1800 });
  await p.evaluate(() => { location.hash = '#/team'; }); await L.settle(p, 600);
  ok(await p.evaluate(() => window.__fake.reads.filter(r => /\/teamsum\//.test(r)).length + window.__fake.refused.filter(r => /\/teamsum\//.test(r.path)).length) === 0, 'staff: the training numbers are never read');
  await p.context().close();

  // Cross-training hint on the planner (10 Nov 2026): Bo has no Pans shifts and Ann, with 6, is on Pans this service, so
  // Bo's row says so; Ann, the only cook here with 5 or more on her own section, gets none. No hint when the counts failed
  // to load or are older than yesterday.
  const learnDays = [0, 1, 2, 3, 4, 5].map(i => ({ day: L.ymd(new Date(L.NOW - (i + 2) * 86400000)), s: [{ p: 'ann', sec: 'Pans', sh: 'lunch' }].concat(i < 2 ? [{ p: 'bo', sec: 'Grill', sh: 'lunch' }] : []) }));
  const learnSum = { ...tsumRec, days: learnDays, usual: {} };
  const learnPlan = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'pans' }, { id: 'bo', sh: 'lunch', sec: 'grill' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
  // the hint is a note on the person's service line now (.tm-tlhint); the hours sentence shares the .tm-learn look
  const learnHints = async q => q.$$eval('.tm-tlrow', rows => rows.map(r => [r.getAttribute('data-id'), (r.querySelector('.tm-tlhint') || {}).textContent || '']));
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TSUM]: learnSum, [TEAM]: learnPlan }), wait: 1800 });
  await L.waitFor(p, () => !!document.querySelector('.tm-tlhint'), null, 8000).catch(() => {});
  let hints = await learnHints(p);
  ok(JSON.stringify(hints.filter(h => h[1])) === JSON.stringify([['bo', 'Not on Pans in 30 days. Ann is on Pans in this plan.']]), 'learn: only Bo gets a hint, pairing him with Ann on Pans (one service on the day, so no service name before it) (' + JSON.stringify(hints) + ')');
  ok(!(await L.overflow(p)) && p.errors.length === 0, 'learn: no sideways scroll or page errors ' + p.errors.join(' | '));
  await p.context().close();
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TSUM]: learnSum, [TEAM]: learnPlan }), failReads: '/teamsum/', wait: 1800 });
  await L.settle(p, 1200);
  ok(await p.locator('.tm-tlhint').count() === 0 && await p.locator('.tm-tlrow').count() > 0, 'learn: no hint when the counts could not load');
  await p.context().close();
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(cfg(), { [TSUM]: { ...learnSum, day: L.ymd(new Date(L.NOW - 3 * 86400000)) }, [TEAM]: learnPlan }), wait: 1800 });
  await L.settle(p, 1200);
  ok(await p.locator('.tm-tlhint').count() === 0 && await p.locator('.tm-tlrow').count() > 0, 'learn: no hint from counts older than yesterday');
  await p.context().close();

  // the admin: Who worked where counts the shifts, Reports, Team has a shifts table (Training retired 10 Nov 2026)
  p = await L.open(b, '#/admin', { admin: true, who: '', width: 1280, height: 900, adminPage: '', wait: 2500, extra: Object.assign(withSum(), { [fsKey(['shifts', today + '_ann'])]: { day: today, sec: 'larder', name: 'Larder', auto: false, at: L.NOW - 3600000, by: 'ann' } }) });
  await L.kitchenRow(p, 'secs', 600);
  await L.waitFor(p, () => /Pans 1/.test((document.querySelector('[data-lvb="ks-days"]') || {}).textContent || ''), null, 6000).catch(() => {});
  const where = await txt(p, '[data-lvb="ks-days"]') || '';
  ok(/Ann/.test(where) && /Grill 2/.test(where) && /Pans 1/.test(where) && /Larder 1/.test(where) && /Bo/.test(where), 'admin: who worked where counts the shifts from the plans and today\'s pick (' + where.slice(0, 200) + ')');
  await L.adminTab(p, 'team');
  await L.waitFor(p, () => !!document.querySelector('.sk-shifts'), null, 8000).catch(() => {});
  const grid = await txt(p, '.sk-shifts') || '';
  ok(/Grill/.test(grid) && /Pans/.test(grid) && /Ann/.test(grid) && /Bo/.test(grid), 'admin: the Team report has shifts on each section (' + grid.slice(0, 160) + ')');
  // Who has worked where (10 Nov 2026): one page from shifts, sections few people worked in words, ticks behind a fold
  const team = await txt(p, '.a-pane') || '';
  ok(/Who has worked where/.test(team) && /At a glance/.test(team) && /Only Ann worked Pans\s*1 shift\./.test(team) && !/Cross-training chances|Section habits|Shifts on each section/.test(team), 'admin: Who has worked where replaces the four parts and names Pans as a section few people worked (' + ((team.match(/Sections few people.{0,200}/) || [''])[0]) + ')');
  ok(await p.locator('details.sk-ticks').count() === 1 && !(await p.$eval('details.sk-ticks', e => e.open)), 'admin: the ticks table waits behind a closed fold');
  // Plain words in the report's filters and counts (12 Nov 2026): "Everyone", "All sections", never "All person" or "1 days"
  const firsts = await p.$$eval('.a-pane select[aria-label^="Filter "]', s => s.map(e => e.options[0].textContent));
  ok(firsts.length > 0 && firsts.includes('Everyone') && !firsts.some(t => /^All (person|section|who|status|role|reason|category|feature|venue)$/i.test(t)), 'admin: each table filter starts with plain words (' + firsts.join(', ') + ')');
  ok(!/\b1 days\b|about 1 lines/.test(team), 'admin: one day and one line are said in the singular');
  ok(!(await L.overflow(p)), 'admin: no sideways scroll');
  ok(p.errors.length === 0, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the smallest phones and the laptop: the title whole, the page tabs on one row, nothing sideways
  for (const w of [360, 375]) {
    p = await L.open(b, '#/prep', { who: 'sam', extra: cfg(), width: w, wait: 1600 });
    await L.waitFor(p, () => !!document.querySelector('.wtop .tm-slot .tm-chip'), null, 8000);
    ok(!(await titleCut(p)), 'top bar: "Kitchen Book" is whole at ' + w + ' px with the chip');
    await p.context().close();
  }
  for (const w of [390, 768, 1280]) {
    p = await L.open(b, '#/team', { who: 'sam', extra: cfg(), width: w, wait: 1600 });
    await onShift(p, 'ann');
    const controlsFit = await p.evaluate(() => {
      const controls = [...document.querySelectorAll('.wtop .cooling-chip, .wtop .tm-slot .tm-chip, .wtop .nbell, .wtop .wtop-who')].filter(e => !!e.getClientRects().length);
      return controls.length === 4 && controls.every(e => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth; });
    });
    ok(controlsFit && !(await titleCut(p)), 'top bar at ' + w + ' px: clock, team, bell and chef hat retain 44px controls and the title fits');
    ok(!(await L.overflow(p)), 'page at ' + w + ' px: no sideways scroll');
    ok(p.errors.length === 0, 'page at ' + w + ' px: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // The chip must not wrap the page tabs on a tablet or laptop. Measured in the book's own font, Barlow, which the phones
  // and laptops show (the saved copy keeps it): the tests stand Google Fonts in with nothing, and the stand-in fonts differ
  // from machine to machine (wider on GitHub's runner, 7 Nov 2026). The same top bar is measured with the chip and
  // without it. If Barlow cannot load here, the check says so and measures nothing.
  for (const w of [720, 768, 1100, 1200, 1279, 1280]) {
    p = await L.open(b, '#/prep', { who: 'sam', extra: cfg(), width: w, wait: 1500 });
    await p.context().unroute(/fonts\.(googleapis|gstatic)\.com/);
    const css = await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;600;700&family=Barlow+Condensed:wght@700&display=swap' }).then(() => true, () => false);
    const got = css && await p.evaluate(() => Promise.race([Promise.all(['600 16px Barlow', '700 16px "Barlow Condensed"'].map(f => document.fonts.load(f))).then(r => r.every(x => x.length > 0)), new Promise(r => setTimeout(() => r(false), 8000))]));
    if (!got) { ok(true, 'top bar at ' + w + ' px: Barlow could not load here, the chip and the tabs were not measured'); await p.context().close(); continue; }
    await p.evaluate(() => document.fonts.ready);
    await L.settle(p, 300);
    const rows = await p.evaluate(() => { const n = document.querySelector('.wtop .pnav'), c = document.querySelector('.wtop .tm-slot .tm-chip'); if (!n || !c) return null; const withChip = n.getBoundingClientRect().height; c.style.display = 'none'; const without = n.getBoundingClientRect().height; c.style.display = ''; return [withChip, without]; });
    ok(!!rows && rows.every(height => Math.abs(height - 44) < 1), 'top bar at ' + w + ' px, in Barlow: the chip keeps the page tabs on one row (' + JSON.stringify(rows) + ')');
    await p.context().close();
  }

  // the head chef sets up the shifts in Admin, Kitchen, Shifts: Add Lunch and Dinner, their times, Save changes
  p = await L.open(b, '#/admin', { admin: true, width: 1280, height: 900, adminPage: '', wait: 2500, extra: { [CFG]: { people, sousIds: ['sam'], staffIds: ['sam', 'ann', 'bo'], showBadges: true, kitSecs: SECS } } });
  await L.kitchenRow(p, 'shifts');
  ok(/No shifts yet/.test(await txt(p, '.a-sh') || ''), 'admin: the Shifts row says there are none yet');
  await tap(p, '[data-p="sh-usual"]'); await L.settle(p, 300);
  const setTime = (i, k, v) => p.evaluate(([i, k, v]) => { const e = document.querySelector('[data-a="sh' + k + '"][data-i="' + i + '"]'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [i, k, v]);
  await setTime(0, 'from', '10:00'); await setTime(0, 'to', '15:00'); await L.settle(p, 300);
  await tap(p, '[data-p="a-save"]'); await L.settle(p, 1200);
  s = (await store(p))[CFG];
  ok(JSON.stringify(s.kitShifts) === JSON.stringify([{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false, occ: false }, { id: 'dinner', name: 'Dinner', from: null, to: null, off: false, occ: false }]), 'admin: the shifts saved with Lunch\'s times (' + JSON.stringify(s.kitShifts) + ')');
  ok(JSON.stringify(s.kitSecs) === JSON.stringify(SECS), 'admin: the sections are kept as they were');
  ok(/Lunch 10:00 to 15:00, Dinner/.test(await txt(p, '[data-p="k-row"][data-r="shifts"]') || ''), 'admin: the row says what it is set to');
  ok(p.errors.length === 0, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
