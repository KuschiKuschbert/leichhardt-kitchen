// Section cleaning (25 Nov 2026): the head chef's own jobs for each section, loaded by a chef, each to a kitchen section,
// and the words that say how often a job comes round. Synthetic kitchen sections and people on the Firebase stand-in.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const DAY = 86400000, OPEN = 253402178400000;
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const id = code => 'clean-template-' + code;
const at = day => Date.parse(day + 'T00:00:00+10:00');
const all = () => schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
// "Hot Larder" is spelt with a capital L here and no section is called "Fryers, salads and dessert": the Load panel
// offers the section with the same name whatever its capitals, and leaves the other group on Shared kitchen
const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fryers', 'Fryers'], ['salads', 'Salads and dessert'], ['hl', 'Hot Larder']];
const sections = (list = SECS) => ({
  ...Object.fromEntries(list.map(([sec, name]) => [key('sections', sec), { name, uses: 5, hidden: false }])),
  [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: list.map(([sec, name]) => ({ id: sec, name })) }
});
// a task as the import writes it: section is a kitchen section id, or '' for a shared one
function task(code, section, changes = {}) {
  const draft = all().find(t => t.plan.template === code), sec = SECS.find(s => s[0] === section);
  return { ...draft, section: sec ? sec[0] : '', sectionName: sec ? sec[1] : '', shared: !sec, root: id(code), prev: '', next: '',
    from: at('2026-11-01'), until: OPEN, at: MON - 20 * DAY, by: 'sam', ...changes };
}
const loaded = (list, changes = {}) => ({ ...sections(), ...Object.fromEntries(list.map(([code, section, more]) => [key('cleaningTasks', id(code)), task(code, section, more)])), ...changes });
const records = (p, collection) => p.evaluate(name => Object.entries(__fake.dump()).filter(([k]) => k.includes('/' + name + '/')).map(([path, data]) => ({ path, ...data })), collection);
const listed = p => L.waitFor(p, () => { const page = document.querySelector('.cln-page'); return !!page && !/Loading cleaning/.test(page.textContent); });
// the cook picked a section at the start of shift, so Your section today stays away
// L.open runs these in the page, so each names its section itself
const pickedGrill = () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: 'grill', name: 'Grill', self: true, at: Date.now() })); };
const pickedSalads = () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: 'salads', name: 'Salads and dessert', self: true, at: Date.now() })); };
const pickedPans = () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: 'pans', name: 'Pans', self: true, at: Date.now() })); };
// a shared kitchen screen's own record, set to a section (js/device.js)
const screen = sec => ({ v: 2, mode: 'shared', ownerId: '', ...(sec ? { sec } : {}) });
// the page's titles and headings, top to bottom
const outline = p => p.$$eval('.cln-body .cln-mine-title > span, .cln-body .cln-mine-title > small, .cln-body .cln-rest-title:not(.cln-station-rest), .cln-body .cln-station-rest > span, .cln-body .cln-packdown-title, .cln-body .nb-hd > span:first-child, .cln-body .cln-line-name', es => es.map(e => e.textContent.trim()).join('|'));
// Cleaning by day (head chef, 1 Dec 2026): a cook's page once a section leads, each other section one line that opens
const day = p => L.waitFor(p, () => !!document.querySelector('.cln-station .cln-mine-title') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
const lines = p => p.$$eval('.cln-line-toggle', es => es.map(e => e.innerText.replace(/[\u25BE\u25B4]/g, '').replace(/\s+/g, ' ').trim()).join('|'));
const isOpen = (p, k) => p.$eval('[data-cln="line"][data-group="' + k + '"]', e => e.getAttribute('aria-expanded') === 'true');
// a tap on a line flips it, and focus stays on that line's button (the redraw replaces it), so a keyboard is not lost
async function toggle(p, k) {
  const was = await isOpen(p, k); await p.click('[data-cln="line"][data-group="' + k + '"]');
  await L.waitFor(p, ([k, was]) => { const e = document.querySelector('[data-cln="line"][data-group="' + k + '"]'); return !!e && (e.getAttribute('aria-expanded') === 'true') !== was; }, [k, was]);
  ok(await p.evaluate(k => { const e = document.activeElement; return !!e && e.dataset.cln === 'line' && e.dataset.group === k; }, k), 'line: focus stays on ' + k + ' after it ' + (was ? 'closes' : 'opens'));
}
async function openAll(p) { for (const k of await p.$$eval('[data-cln="line"][aria-expanded="false"]', es => es.map(e => e.dataset.group))) await toggle(p, k); }
async function closeAll(p) { for (const k of await p.$$eval('[data-cln="line"][aria-expanded="true"]', es => es.map(e => e.dataset.group))) await toggle(p, k); }
const rowsIn = (p, sel) => p.$$eval(sel + ' .cln-row', es => es.map(e => e.getAttribute('data-id').replace('clean-template-', '')).join(','));
const row = code => '.cln-row[data-id="' + id(code) + '"]';
const meta = (p, code) => p.locator(row(code) + ' .nb-meta').innerText();

(async () => {
  // ---- the list itself, no browser ----
  const drafts = schedule.sectionDrafts(), codes = drafts.map(t => t.plan.template);
  ok(drafts.length === 32 && new Set(codes).size === 32 && codes.every(c => /^sc-(grill|pans|fry|hot|pass|prep|gen)-\d\d$/.test(c)), 'data: 32 section jobs with their own stable ids');
  ok(schedule.templates.length === 26 && schedule.packDown.length === 25 && !schedule.drafts().concat(schedule.packDownDrafts()).some(t => /^sc-/.test(t.plan.template)), 'data: the general list and Pack down are untouched');
  ok(drafts.every(t => !t.plan.checks.length && !t.plan.verification && t.plan.timing === 'daily'), 'data: every job is one tap, with no check list and no second check');
  ok(drafts.every(t => t.dows.length >= 1 && t.shared === true && t.section === ''), 'data: every draft has a day and no section until a chef chooses one');
  const monthly = drafts.filter(t => t.plan.repeat);
  ok(monthly.length === 3 && monthly.every(t => t.plan.repeat.days === 28 && t.plan.repeat.anchor === '' && t.dows.length === 7), 'data: three monthly jobs repeat every 28 days and wait for a first date');
  const byGroup = g => drafts.filter(t => schedule.sectionGroupOf(t) === g).length;
  ok(schedule.sectionGroups.map(g => g.id + byGroup(g.id)).join(',') === 'grill6,pans5,fry7,hot8,pass1,prep1' && byGroup('') === 4, 'data: Grill 6, Pans 5, Fryers with salads and dessert 7, Hot larder 8, Pass 1, Prep 1, shared 4');
  const two = drafts.filter(t => t.plan.review);
  ok(two.length === 2 && two.every(t => schedule.sectionGroupOf(t) === '' && / and /.test(t.plan.responsibility)), 'data: a job the list gives to two sections is one shared job that names both, with a note');
  const days = [1, 2, 3, 4, 5, 6, 0].map(d => drafts.filter(t => !t.plan.repeat && t.dows.includes(d)).length);
  ok(days.join(',') === '12,12,11,11,7,7,11', 'data: Monday to Sunday the list adds 12,12,11,11,7,7,11 jobs, seven of them every day (' + days.join(',') + ')');
  // his lines with no day, on the days the council gave them (owner, 16 Dec 2026, open-questions-council.md): Sunday to
  // Thursday only, as Friday and Saturday take light jobs and these have no weight; the two unclear lines left out
  const NEW = { 'sc-grill-04': [2], 'sc-grill-05': [4], 'sc-grill-06': [1], 'sc-pans-04': [1], 'sc-fry-06': [3], 'sc-gen-04': [0], 'sc-fry-07': [3] };
  ok(Object.keys(NEW).every(c => { const t = drafts.find(d => d.plan.template === c); return t && !t.plan.repeat && JSON.stringify(t.dows) === JSON.stringify(NEW[c]); }), 'data: the lines with no day are on the council\'s days, one each, and the top of the ovens on Wednesday (owner, 17 Dec 2026)');
  // the screens every night at every section (owner, 17 Dec 2026): Pans and Hot larder's jobs are nightly, in their Pack down
  ok(['sc-pans-05', 'sc-hot-08', 'sc-pass-01', 'sc-prep-01'].every(c => { const t = drafts.find(d => d.plan.template === c); return t.dows.length === 7 && !t.plan.repeat && /^Every night/.test(t.plan.method); }), 'data: Pans, Hot larder, Pass and Prep wipe their screens every night');
  ok(schedule.sectionGroups.slice(-2).map(g => g.id + ':' + g.name).join() === 'pass:Pass,prep:Prep', 'data: Pass and Prep are their own sections in the list, matched by name at Load');
  const order = schedule.closeOrder;
  ok(order.indexOf('sc-pans-05') > order.indexOf('pd-pans-03') && order.indexOf('sc-pans-05') < order.indexOf('pd-pans-08') && order.indexOf('sc-hot-08') > order.indexOf('pd-hot-03') && order.indexOf('sc-hot-08') < order.indexOf('pd-hot-05'), 'close order: each screen sits with its section\'s nightly steps, after the shelves up high');
  ok(drafts.filter(t => !t.plan.repeat && t.dows.length < 7).every(t => !t.dows.includes(5) && !t.dows.includes(6)), 'data: no weekly section job is on Friday or Saturday');
  ok(!drafts.some(t => /empty out the fridges/i.test(t.text + t.plan.method)) && drafts.filter(t => /step up/i.test(t.text)).map(t => schedule.sectionGroupOf(t) + ':' + t.text).join() === 'fry:Step up and clean the top of the ovens', 'data: the top is the top of the ovens, at Fryers; Hot larder\'s weekly fridges are its Monday fridges, not another job');
  const gen4 = drafts.find(d => d.plan.template === 'sc-gen-04');
  ok(gen4.plan.method === 'Check the outside area. Clean and reorganise the takeaway containers in the dry goods storage room.' && gen4.plan.responsibility === 'Everyone', 'data: the outside area and the takeaway containers are one shared job in his words');
  ok(!/\u2014|Australian Venue|\bAVC\b/.test(JSON.stringify(drafts)) && drafts.every(t => t.text.length <= 160 && t.area.length <= 80 && t.plan.method.length <= 1000 && t.plan.review.length <= 500), 'data: plain words within the saved sizes');
  drafts[0].text = 'Changed'; drafts[0].dows.push(9);
  ok(schedule.sectionDrafts()[0].text === 'Clean the drawers' && schedule.sectionDrafts()[0].dows.length === 1, 'data: editing a draft cannot change the built-in list');

  const b = await L.start(); let p;
  async function step(label, run) {
    try { await run(); }
    catch (e) { ok(false, label + ': ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
    finally { if (p) { ok(!p.errors.length, label + ': no browser errors ' + p.errors.join(' | ')); await p.context().close(); p = null; } }
  }

  await step('a chef loads the list and chooses the sections', async () => {
    // a kitchen with a Pass and a Prep section (prep.js KS_USUAL): the screens go to each by name
    p = await L.open(b, '#/cleaning', { who: 'sam', wait: 1000, clock: MON, extra: sections(SECS.concat([['pass', 'Pass'], ['prep', 'Prep']])) });
    await listed(p);
    ok((await records(p, 'cleaningTasks')).length === 0, 'load: opening Cleaning never adds the section jobs by itself');
    await p.locator('[data-cln="setup"]').first().click(); await p.click('.cln-section-import summary');
    const offered = await p.$$eval('[data-cln-import-section]', es => es.map(e => e.getAttribute('data-cln-import-section') + '=' + e.value).join(','));
    ok(offered === 'grill=grill,pans=pans,fry=_shared,hot=hl,pass=pass,prep=prep', 'load: the section with the same name is offered, and a group with none stays on Shared kitchen (' + offered + ')');
    const loadWords = await p.locator('.cln-section-import .hint').allInnerTexts();
    ok(loadWords.some(t => /The cleaning list has its own section names\. Choose the kitchen's section for each one\./.test(t)) && !loadWords.some(t => /group/i.test(t)), 'load: one word, section, never "group" (' + loadWords.join(' / ') + ')');
    // the book's own picker stands in for the select (docs/adaptive-controls.md)
    await L.pick(p, '[data-cln-import-section="fry"]', 'fryers');
    ok(await p.inputValue('[data-cln-import-section="fry"]') === 'fryers' && await p.inputValue('[data-cln-import-section="hot"]') === 'hl', 'load: a chosen section stays chosen, and the others stay as offered');
    await p.click('[data-cln="import-section"]');
    await L.waitFor(p, () => Object.keys(__fake.dump()).filter(k => k.includes('/cleaningTasks/')).length === 32 && !LK_PREP.unsent());
    await L.waitFor(p, () => /Loaded section cleaning: 32 added, 0 already present/.test((document.querySelector('.cln-section-import') || {}).textContent || ''));
    const said = await p.locator('.cln-section-import .lk-stamp').innerText();
    ok(/3 repeat jobs need a first date in Repeat jobs/i.test(said), 'load: the panel says what it added and that three jobs wait for a first date');
    const saved = await records(p, 'cleaningTasks'), find = code => saved.find(t => t.plan.template === code);
    ok(find('sc-grill-01').section === 'grill' && find('sc-grill-01').sectionName === 'Grill' && find('sc-grill-01').shared === false, 'load: a Grill job is saved to the Grill section by its id');
    ok(find('sc-fry-03').section === 'fryers' && find('sc-hot-05').section === 'hl' && find('sc-hot-05').sectionName === 'Hot Larder', 'load: the chosen section is saved for Fryers and Hot larder');
    ok(find('sc-pass-01').section === 'pass' && find('sc-pass-01').shared === false && find('sc-prep-01').section === 'prep' && find('sc-prep-01').sectionName === 'Prep' && find('sc-pass-01').text === 'Wipe down the Pass screens' && find('sc-prep-01').text === 'Wipe down the Prep screens', 'load: the Pass and Prep screens go to the sections of the same name, each named for its station');
    ok(['sc-gen-01', 'sc-gen-02', 'sc-gen-03'].every(code => find(code).shared === true && find(code).section === ''), 'load: the three shared jobs stay under Shared kitchen');
    ok(saved.every(t => t.path.endsWith('/' + id(t.plan.template)) && t.by === 'sam' && t.until === OPEN && t.from === at('2026-11-30')), 'load: each job has its own stable document and starts today');
    ok((await records(p, 'cleaningDone')).length === 0, 'load: loading records no cleaning');
    const again = await p.evaluate(() => LK_PREP.cleaning().importTasks(LK_CLEANING_SCHEDULE.sectionDrafts()));
    ok(again.imported === 0 && again.skipped === 32 && (await records(p, 'cleaningTasks')).length === 32, 'load: loading again adds nothing and keeps the sections a chef chose');

    // the monthly jobs wait for a first date, and the page says so
    const notice = p.locator('.cln-plan .cln-first-date');
    ok(/3 repeat jobs need a first date/.test(await notice.innerText()) && await notice.locator('[data-cln="first-date"]').count() === 3, 'first date: Repeat tasks lists the three jobs that are not due yet');
    const due = await p.evaluate(code => { const C = LK_PREP.cleaning(), t = Object.values(__fake.dump()).find(x => x.plan && x.plan.template === code); return [C.due(t, '2026-11-30'), C.due(t, '2026-12-28')]; }, 'sc-grill-02');
    ok(!due[0] && !due[1], 'first date: a monthly job with no first date is never due');
    await notice.locator('[data-cln="first-date"][data-id="' + id('sc-grill-02') + '"]').click();
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'cln-repeat-anchor') && await p.inputValue('#cln-repeat-days') === '28', 'first date: the job opens in the editor on its first date, repeating every 28 days');
    await p.fill('#cln-repeat-anchor', '2026-12-07'); await p.click('[data-cln="save"]');
    await L.waitFor(p, () => Object.values(__fake.dump()).some(t => t.plan && t.plan.template === 'sc-grill-02' && t.plan.repeat.anchor === '2026-12-07') && !LK_PREP.unsent());
    await L.waitFor(p, () => /2 repeat jobs need a first date/.test((document.querySelector('.cln-plan .cln-first-date') || {}).textContent || ''));
    const dated = await p.evaluate(() => { const C = LK_PREP.cleaning(), t = Object.values(__fake.dump()).find(x => x.plan && x.plan.template === 'sc-grill-02' && x.plan.repeat.anchor); return [C.due(t, '2026-12-07'), C.due(t, '2026-12-08'), C.due(t, '2027-01-04')]; });
    ok(dated[0] && !dated[1] && dated[2], 'first date: with a date set the job is due that day and every 28 days after');
    await p.click('[data-cln="today"]'); await listed(p);
    ok(/2 repeat jobs need a first date/.test(await p.locator('.cln-first-date').first().innerText()), 'first date: the chef also sees the count on Today');
  });

  for (const width of [390, 768, 1280]) await step('a cook reads the day at ' + width, async () => {
    // Salads and dessert has no cleaning list here, so the page keeps its usual order (the section first layout is below)
    p = await L.open(b, '#/cleaning', { who: 'ann', width, wait: 1000, clock: MON, init: pickedSalads, extra: loaded([
      ['c01'], ['c15'], ['pd-grill-01'], ['pd-grill-04'],
      ['sc-grill-01', 'grill'], ['sc-grill-02', 'grill', { plan: { ...task('sc-grill-02').plan, repeat: { days: 28, anchor: '2026-11-02' } } }],
      ['sc-pans-01', 'pans'], ['sc-pans-02', 'pans'], ['sc-pans-03', 'pans'], ['sc-fry-02', 'fryers'], ['sc-hot-01', 'hl'], ['sc-gen-01'], ['sc-gen-03']]) });
    await listed(p); await L.waitFor(p, () => document.querySelectorAll('.cln-row').length === 10);
    const heads = await p.$$eval('.cln-body .nb-hd > span:first-child, .cln-packdown-title', es => es.map(e => e.textContent.trim()));
    ok(heads.join('|') === 'Fryers: section clean|Grill: section clean|Hot Larder: section clean|Pans: section clean|Shared kitchen|Pack down|Grill', width + ': each section has its own section clean heading, apart from its Pack down (' + heads.join('|') + ')');
    ok(await p.locator(row('sc-pans-02')).count() === 0 && await p.locator(row('sc-pans-03')).count() === 0 && await p.locator(row('sc-gen-01')).count() === 0, width + ': a Tuesday job, a Wednesday job and a monthly job with no first date are not on Monday');
    ok(/^Every Monday · /.test(await meta(p, 'sc-grill-01')) && /^Every 4 weeks · /.test(await meta(p, 'sc-grill-02')) && /^Mon, Wed, Fri · /.test(await meta(p, 'c15')), width + ': a job that is not nightly says how often before anything else');
    // design M (26 Nov 2026): a row does not repeat the section its heading says; a shared job keeps its place
    ok(await meta(p, 'sc-pans-01') === 'To do' && await meta(p, 'pd-grill-04') === 'To do' && await meta(p, 'sc-gen-03') === 'Sauces · Everyone · To do', width + ': a nightly job says only what its heading does not (' + await meta(p, 'pd-grill-04') + ')');
    ok(/To do$/.test(await meta(p, 'sc-grill-01')) && /To do$/.test(await meta(p, 'c15')), width + ': the state is still the last words on the line');
    const cut = await p.$$eval('.cln-row .nb-meta.cln-often', es => es.filter(e => e.scrollWidth > e.clientWidth + 1).length);
    ok(cut === 0 && await p.locator('.cln-row .nb-meta.cln-often').count() === 5, width + ': no line that says how often is cut off');
    ok(!(await L.overflow(p)), width + ': no sideways scroll');
    const targets = await p.$$eval('.cln-row button', es => es.filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; }));
    ok(targets.length >= 10 && targets.every(r => r.w >= 44 && r.h >= 44), width + ': every row control is at least 44 px');
    if (width !== 390) return;

    // one tap, and the same tap undoes it
    const box = '[data-cln="flow-quick"][data-id="' + id('sc-grill-01') + '"]';
    ok(await p.getAttribute(box, 'aria-pressed') === 'false', 'tick: a section job has a one-tap box');
    const before = await p.locator(row('sc-grill-01')).boundingBox();
    await p.click(box);
    await L.waitFor(p, () => Object.values(__fake.dump()).some(r => r.task === 'clean-template-sc-grill-01' && r.day === '2026-11-30' && r.done) && !LK_PREP.unsent());
    await L.waitFor(p, sel => { const r = document.querySelector(sel); return !!r && r.classList.contains('is-done') && !r.classList.contains('is-pending'); }, row('sc-grill-01'));
    const done = (await records(p, 'cleaningDone')).filter(r => r.task === id('sc-grill-01'));
    ok(done.length === 1 && done[0].doneById === 'ann' && done[0].flow && done[0].flow.slot === 'daily', 'tick: one tap records the job done by the cook');
    ok(/^Every Monday · /.test(await meta(p, 'sc-grill-01')) && /Ann · \d\d:\d\d$/.test(await meta(p, 'sc-grill-01')), 'tick: the line now ends with who and when (' + await meta(p, 'sc-grill-01') + ')');
    const after = await p.locator(row('sc-grill-01')).boundingBox();
    ok(Math.abs(after.height - before.height) < 1 && Math.abs(after.y - before.y) < 1, 'tick: the row does not move or change height when ticked');
    ok(/^1 of \d+\s+done today/.test(await p.locator('.cln-progress').innerText()), 'tick: the page count goes up by one, in words (' + await p.locator('.cln-progress').innerText() + ')');
    await p.click(box);
    await L.waitFor(p, () => Object.values(__fake.dump()).some(r => r.task === 'clean-template-sc-grill-01' && r.done === false) && !LK_PREP.unsent());
    await L.waitFor(p, sel => { const r = document.querySelector(sel); return !!r && !r.classList.contains('is-done') && !r.classList.contains('is-pending'); }, row('sc-grill-01'));
    ok(/To do$/.test(await meta(p, 'sc-grill-01')), 'tick: the same tap undoes it within the two minutes');

    // the words open the job: a method only where the head chef gave one
    await p.click('[data-cln="details"][data-id="' + id('sc-grill-01') + '"].cln-task-detail');
    const plain = await p.locator(row('sc-grill-01') + ' + .cln-detail, #cln-detail-2026-11-30_' + id('sc-grill-01')).first().innerText();
    ok(!/Method/.test(plain) && /Responsible:\s*Grill/.test(plain), 'details: a job with no method shows who is responsible and no empty Method heading');
    await p.click('[data-cln="details"][data-id="' + id('sc-fry-02') + '"].cln-task-detail');
    const how = await p.locator('#cln-detail-2026-11-30_' + id('sc-fry-02')).innerText();
    ok(/Method/.test(how) && /takeaway containers/.test(how), 'details: a job with a method shows it');
  });


  // ---- step 2: the page opens on your section ----
  const dated = { plan: { ...task('sc-grill-02').plan, repeat: { days: 28, anchor: '2026-11-02' } } };
  const whole = [['c01'], ['c15'], ['pd-hot-01'], ['pd-grill-01'], ['pd-grill-04'], ['pd-pans-01'],
    ['sc-grill-01', 'grill'], ['sc-grill-02', 'grill', dated], ['sc-grill-03', 'grill'],
    ['sc-pans-01', 'pans'], ['sc-pans-02', 'pans'], ['sc-hot-01', 'hl'], ['sc-fry-02', 'fryers'], ['sc-gen-03']];
  for (const width of [390, 768, 1280]) await step('your section first at ' + width, async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', width, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole) });
    await listed(p); await day(p);
    const said = await outline(p);
    ok(said === 'Grill|Your section today · section clean 0 of 2|Pack down|Grill: section clean|Shared kitchen|Rest of the kitchen|Pans|Fryers|Hot Larder', width + ': the cook\'s Pack down leads, then its section clean, Shared kitchen, then one line for each other section in kitchen order (' + said + ')');
    ok(await rowsIn(p, '.cln-mine [data-cln-packdown-group="Grill"]') === 'pd-grill-01,sc-grill-03,pd-grill-04', width + ': Pack down holds its steps and the section\'s nightly job in the chef\'s order, top to bottom (owner, 8 Dec 2026), as Night close does');
    ok(await rowsIn(p, '.cln-own-clean') === 'sc-grill-01,sc-grill-02', width + ': Grill: section clean holds the jobs that come round');
    ok(/Food away first, then top to bottom\. Floors are last\./.test(await p.locator('.cln-mine [data-cln-packdown-group="Grill"] .hint').innerText()), width + ': the floor reminder stays with the leading Pack down');
    const closed = await lines(p);
    ok(closed === 'Pans 0 of 2|Fryers 0 of 1|Hot Larder 0 of 2' && await p.locator('.cln-line .cln-row').count() === 0 && await p.locator('.cln-row').count() === 8, width + ': every other section is one closed line with its count in words, its rows not drawn (' + closed + ')');
    await openAll(p);
    const ids = await p.$$eval('.cln-row', es => es.map(e => e.dataset.id));
    ok(ids.length === 13 && new Set(ids).size === 13, width + ': opened, the lines hold the other jobs, and each of the 13 is on the page once (' + ids.length + ')');
    ok(await rowsIn(p, '[data-cln-line="pans"] [data-cln-packdown-group="Pans"]') === 'pd-pans-01,sc-pans-01', width + ': the same rule inside another section\'s line: the kick oven door after the Pans steps');
    ok(!(await L.overflow(p)) && await p.$$eval('.cln-row .nb-meta', es => es.filter(e => e.scrollWidth > e.clientWidth + 1).length) === 0, width + ': no sideways scroll and no small line cut off (Cleaning design M: each shows in full)');
    const targets = await p.$$eval('.cln-row button, .cln-line-toggle', es => es.filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; }));
    ok(targets.every(r => r.w >= 44 && r.h >= 44), width + ': every row control and every section line is at least 44 px');
    await closeAll(p);
    ok(await outline(p) === said && await p.locator('.cln-row').count() === 8, width + ': a second tap closes each line again');
    // design M (head chef, 26 Nov 2026, docs/cleaning-look-options/brief.md): the frame above the jobs is cut
    const frame = await p.evaluate(() => {
      const head = document.querySelector('.cln-book > .nb-ph'), count = document.querySelector('.cln-progress'), mine = document.querySelector('.cln-mine'), temp = document.querySelector('.cln-mine .cln-temp-line');
      const shared = [...document.querySelectorAll('.cln-others > section')].find(s => /^Shared kitchen/.test(s.querySelector('.nb-hd').textContent));
      return { count: count ? count.innerText.replace(/\s+/g, ' ').trim() : '', headRead: !!head.querySelector('.cln-readline [data-cln="refresh"]') && /^Checked \d\d:\d\d/.test(head.querySelector('.cln-readline').innerText), readAfter: !!document.querySelector('.cln-book > .cln-readline'),
        headBack: getComputedStyle(head.querySelector('.cln-readline')).backgroundColor, toggle: !!document.querySelector('[data-cln="temperature"]'),
        temp: temp ? temp.textContent : '', tempLast: !!temp && mine.lastElementChild === temp, topHint: /Record every/.test((document.querySelector('.cln-coverage') || {}).textContent || ''),
        sharedHint: shared ? [...shared.querySelectorAll(':scope > .hint')].map(h => h.textContent).join('') : '', groupCount: (document.querySelector('.cln-mine .cln-group-count') || {}).textContent || '',
        rest: document.querySelector('.cln-station-rest').innerText.replace(/\s+/g, ' ').trim(), orange: [...document.querySelectorAll('.cln-station .nb-hd')].filter(h => h.getClientRects().length && getComputedStyle(h).textTransform === 'uppercase').length };
    });
    // Cleaning design M (head chef, 15 Dec 2026, docs/cleaning-name-look-options/brief.md): no count in the header; each
    // list keeps its count beside its heading, and Checked and Refresh sit in the header, on the steel, with no box of their own
    ok(!frame.count && frame.headRead && !frame.readAfter && frame.headBack === 'rgba(0, 0, 0, 0)', width + ': no count in the header; Checked and Refresh are in it, with no box of their own (' + [frame.count, frame.headRead, frame.readAfter, frame.headBack].join(' | ') + ')');
    ok(frame.rest === 'Rest of the kitchen 0 of 13 in the kitchen', width + ': the kitchen\'s count sits with Rest of the kitchen (' + frame.rest + ')');
    ok(frame.orange === 0, width + ': no heading in orange capitals on a cook\'s page (' + frame.orange + ')');
    ok(!frame.toggle && frame.temp === 'Temperature logs must be completed first thing in the morning and before dinner service. Record them in the venue\'s temperature log.' && frame.tempLast, width + ': the temperature reminder is in full after the cook\'s own Pack down, not a link above it');
    ok(!frame.topHint && (!frame.sharedHint || /^Jobs after each service, prep or use: record each one\./.test(frame.sharedHint)), width + ': no repeats hint above the jobs; where there is one, it sits under Shared kitchen in plain words (' + frame.sharedHint + ')');
    ok(/^\d+ of \d+$/.test(frame.groupCount), width + ': a group\'s count is in words (' + frame.groupCount + ')');
    if (width !== 390) return;

    // the cook's own Pack down is first, so the read line has no Go to Pack down
    ok(await p.locator('[data-cln="pack-down-jump"]').count() === 0, 'read line: no Go to Pack down when the section\'s own Pack down leads the page');

    // a tick inside the leading section: one tap, and nothing on the page moves
    // where a row sits on the page itself, so a scroll does not count as a move
    const place = code => p.$eval(row(code), e => { const r = e.getBoundingClientRect(); return { y: Math.round(r.top + scrollY), height: Math.round(r.height) }; });
    const first = await place('sc-grill-01'), before = await place('sc-grill-03');
    await p.click('[data-cln="flow-quick"][data-id="' + id('sc-grill-03') + '"]');
    await L.waitFor(p, () => Object.values(__fake.dump()).some(r => r.task === 'clean-template-sc-grill-03' && r.done) && !LK_PREP.unsent());
    await L.waitFor(p, sel => { const r = document.querySelector(sel); return !!r && r.classList.contains('is-done') && !r.classList.contains('is-pending'); }, row('sc-grill-03'));
    const after = await place('sc-grill-03'), firstAfter = await place('sc-grill-01'), saidAfter = await outline(p);
    ok(after.y === before.y && after.height === before.height && firstAfter.y === first.y && saidAfter === said, 'tick: one tap in the leading section, and no row or heading moves (' + JSON.stringify([before, after, first, firstAfter]) + (saidAfter === said ? '' : ' ' + saidAfter) + ')');

    // moved to another section mid-shift: the page keeps its order until it is read again
    await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.sec.ann')); localStorage.setItem('lk.sec.ann', JSON.stringify({ ...v, sec: 'pans', name: 'Pans', at: Date.now() })); });
    await p.click('[data-cln="details"][data-id="' + id('c01') + '"].cln-task-detail');
    ok(await outline(p) === said, 'moved: a redraw does not reorder the page under the cook');
    await toggle(p, 'fryers');
    await p.click('[data-cln="refresh"]');
    await L.waitFor(p, () => { const t = document.querySelector('.cln-mine-title > span'); return !!t && t.textContent === 'Pans' && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent); });
    const moved = await outline(p);
    ok(moved === 'Pans|Your section today|Pack down|Shared kitchen|Rest of the kitchen|Grill|Fryers|Hot Larder', 'moved: Refresh opens the page on the new section (' + moved + ')');
    ok(!(await isOpen(p, 'fryers')) && await p.locator('.cln-line .cln-row').count() === 0, 'Refresh: the lines opened before it are closed once the list is read again');
  });


  await step('a kitchen that loaded the 21 jobs before gets only the 11 since (16 and 17 Dec 2026) when a chef loads again, less any added by hand', async () => {
    // the live book loaded the list before the 8 had days: every one of the 21 is there, saved to its section
    const before = schedule.sectionDrafts().map(t => t.plan.template).filter(c => !['sc-grill-04', 'sc-grill-05', 'sc-grill-06', 'sc-pans-04', 'sc-pans-05', 'sc-fry-06', 'sc-hot-08', 'sc-gen-04', 'sc-fry-07', 'sc-pass-01', 'sc-prep-01'].includes(c));
    const sec = c => ({ grill: 'grill', pans: 'pans', fry: 'fryers', hot: 'hl' })[schedule.sectionGroupOf({ plan: { template: c } })] || '';
    // a chef already added the drawer fridge by hand in Repeat jobs, as the old notes said to, in other capitals;
    // the same words on another section's hand-added job do not stop a section's own job
    const hand = (code, section, text) => { const t = task(code, section); return { ...t, text, root: 'clean-hand-' + code, plan: { ...t.plan, template: '' } }; };
    p = await L.open(b, '#/cleaning', { who: 'sam', wait: 1000, clock: MON, extra: loaded(before.map(c => [c, sec(c)]), {
      [key('cleaningTasks', 'clean-hand-sc-pans-04')]: hand('sc-pans-04', 'pans', ' wipe out and sanitise the drawer FRIDGE '),
      [key('cleaningTasks', 'clean-hand-sc-pans-05')]: hand('sc-pans-05', 'grill', 'Wipe down the screens') }) });
    await listed(p);
    await p.locator('[data-cln="setup"]').first().click(); await p.click('.cln-section-import summary');
    await L.pick(p, '[data-cln-import-section="fry"]', 'fryers');
    await p.click('[data-cln="import-section"]');
    await L.waitFor(p, () => /Loaded section cleaning: 10 added, 21 already present\. 1 already on your list by name, not added: Wipe out and sanitise the drawer fridge\./.test((document.querySelector('.cln-section-import') || {}).textContent || '') && !LK_PREP.unsent());
    const saved = await records(p, 'cleaningTasks'), find = code => saved.find(t => t.plan.template === code);
    ok(saved.length === 33 && before.every(c => find(c).from === at('2026-11-01')), 'load again: 10 added, the 21 and the 2 added by hand are not touched (' + saved.length + ')');
    ok(!find('sc-pans-04') && saved.filter(t => /drawer fridge/i.test(t.text)).length === 1, 'load again: the drawer fridge a chef added by hand is not added twice, and the message names it');
    ok(saved.filter(t => t.text === 'Wipe down the screens').length === 3 && find('sc-pass-01').shared === true && find('sc-prep-01').shared === true && find('sc-pass-01').text !== find('sc-prep-01').text, 'load again: the same words on another section do not stop Pans and Hot larder getting their screens; with no Pass or Prep section those two stay on Shared kitchen, named apart');
    ok(find('sc-pans-05').section === 'pans' && find('sc-pans-05').dows.length === 7 && find('sc-fry-07').section === 'fryers' && JSON.stringify(find('sc-fry-07').dows) === '[3]' && find('sc-fry-06').section === 'fryers' && find('sc-hot-08').section === 'hl' && find('sc-grill-06').section === 'grill' && JSON.stringify(find('sc-grill-06').dows) === '[1]', 'load again: each new job goes to the section the chef chose, on its day');
    ok(find('sc-gen-04').shared === true && JSON.stringify(find('sc-gen-04').dows) === '[0]', 'load again: the outside area and the takeaway containers are one shared job on Sunday');
  });

  await step('a kitchen that loaded the 29 jobs gets the top of the ovens and the Pass and Prep screens; its screens stay as loaded until a chef changes them', async () => {
    // a loaded job is never rewritten by a later change to the built-in list (docs/cleaning-schedule.md): the Wednesday
    // screens loaded on 16 Dec stay Wednesday until a chef changes them from the job's details (Change this job)
    const sec = c => ({ grill: 'grill', pans: 'pans', fry: 'fryers', hot: 'hl' })[schedule.sectionGroupOf({ plan: { template: c } })] || '';
    const before = schedule.sectionDrafts().map(t => t.plan.template).filter(c => !['sc-fry-07', 'sc-pass-01', 'sc-prep-01'].includes(c));
    const extra = loaded(before.map(c => [c, sec(c)]));
    ['sc-pans-05', 'sc-hot-08'].forEach(c => { extra[key('cleaningTasks', id(c))] = { ...extra[key('cleaningTasks', id(c))], dows: [3] }; });
    p = await L.open(b, '#/cleaning', { who: 'sam', wait: 1000, clock: MON, extra });
    await listed(p);
    await p.locator('[data-cln="setup"]').first().click(); await p.click('.cln-section-import summary');
    await L.pick(p, '[data-cln-import-section="fry"]', 'fryers');
    await p.click('[data-cln="import-section"]');
    await L.waitFor(p, () => /Loaded section cleaning: 3 added, 29 already present\./.test((document.querySelector('.cln-section-import') || {}).textContent || '') && !LK_PREP.unsent());
    const saved = await records(p, 'cleaningTasks'), find = code => saved.find(t => t.plan.template === code);
    ok(saved.length === 32 && find('sc-fry-07').section === 'fryers' && JSON.stringify(find('sc-fry-07').dows) === '[3]', 'load again: the top of the ovens is added to Fryers, on Wednesday');
    ok(JSON.stringify(find('sc-pans-05').dows) === '[3]' && JSON.stringify(find('sc-hot-08').dows) === '[3]', 'load again: the screens loaded on Wednesday are not rewritten; a chef changes them to every night');
  });
  await step('Cleaning by day: a closed line says what still needs doing', async () => {
    // the council's break-it checks (1 Dec 2026): a tick held or refused inside a line, the line then closed, the read after a save
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole) });
    await listed(p); await day(p);
    await toggle(p, 'pans');
    const pans = '[data-cln="flow-quick"][data-id="' + id('sc-pans-01') + '"]';
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click(pans);
    await L.waitFor(p, sel => !!document.querySelector(sel).closest('.cln-row.is-pending'), pans);
    await toggle(p, 'pans');
    const held = await lines(p);
    ok(/^Pans 0 of 2 1 not sent\|/.test(held), 'held: the closed line says 1 not sent, in words (' + held + ')');
    await toggle(p, 'pans');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => !LK_PREP.unsent() && !document.querySelector('.cln-row.is-pending'));
    await L.waitFor(p, () => /^Pans 1 of 2\b/.test((document.querySelector('[data-cln="line"][data-group="pans"]') || {innerText: ''}).innerText.replace(/\s+/g, ' ')));
    ok(await isOpen(p, 'pans') && await rowsIn(p, '[data-cln-line="pans"]') === 'pd-pans-01,sc-pans-01', 'sent: the read after the save keeps the line open, its rows in place');

    // refused: the row says so, and so does the line once closed, in the red ink the book keeps for a failure
    await toggle(p, 'hl');
    await p.evaluate(() => { __fake.mode = 'deny'; });
    await p.click('[data-cln="flow-quick"][data-id="' + id('sc-hot-01') + '"]');
    await L.waitFor(p, () => /refused/.test((document.querySelector('[data-cln="line"][data-group="hl"]') || {}).innerText || '') && !LK_PREP.unsent());
    await toggle(p, 'hl');
    const refused = await p.$eval('[data-cln="line"][data-group="hl"]', e => ({ text: e.innerText.replace(/[\u25BE\u25B4]/g, '').replace(/\s+/g, ' ').trim(), bad: [...e.querySelectorAll('.cln-line-state.is-bad')].map(x => x.textContent).join() }));
    ok(refused.text === 'Hot Larder 0 of 2 1 refused, try again' && refused.bad === '1 refused, try again', 'refused: the closed line says 1 refused, try again, in red ink (' + refused.text + ')');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    ok(!(await L.overflow(p)), 'states: a line with its words still fits a 390 px phone');
  });

  await step('the section arrives after the list is read', async () => {
    // no pick yet: the book asks Your section today over the page, and the answer brings the section to the top at once
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, extra: loaded(whole) });
    await listed(p); await L.waitFor(p, () => document.querySelectorAll('.cln-row').length === 13);
    await L.waitFor(p, () => !!document.querySelector('.ks-wrap, .ux-section-picker'));
    let said = await outline(p);
    ok(/^Fryers: section clean\|Grill: section clean/.test(said) && !(await p.locator('.cln-mine').count()), 'no section yet: the page keeps its usual order while the book asks (' + said + ')');
    await p.locator('.ks-wrap [data-ks="grill"], .ux-section-picker [data-ks="grill"], .ux-picker-option:has-text("Grill")').first().click();
    await L.waitFor(p, () => { const t = document.querySelector('.cln-mine-title > span'); return !!t && t.textContent === 'Grill'; });
    said = await outline(p);
    ok(/^Grill\|Your section today · section clean 0 of 2\|Pack down\|Grill: section clean\|Shared kitchen/.test(said), 'answered: the page opens on the chosen section without Refresh (' + said + ')');
    await p.context().close();

    // rostered: Today's team has the cook on Grill for lunch, so nobody is asked and Grill leads
    const cfgKey = key('config', 'main'), rostered = loaded(whole);
    rostered[cfgKey] = { ...rostered[cfgKey], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }] };
    rostered[key('team', '2026-11-30')] = { day: '2026-11-30', on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'dinner', sec: 'pans' }], br: [], v: 1, at: MON - 3600000, upd: MON - 3600000, by: 'sam' };
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1500, clock: MON, extra: rostered });
    await listed(p);
    await L.waitFor(p, () => { const t = document.querySelector('.cln-mine-title > span'); return !!t && t.textContent === 'Grill'; });
    said = await outline(p);
    ok(/^Grill\|Your section today · section clean 0 of 2\|Pack down\|Grill: section clean\|Shared kitchen/.test(said) && !(await p.locator('.ks-wrap').count()), 'rostered: the section from Today\'s team leads, and the cook is not asked (' + said + ')');
  });

  // Dishy (head chef, 5 Dec 2026): the Night KP jobs go to the section on Dishy for the day's last service, on today's
  // page only; each job stays shared in its record. Not set for the last service: they stay in Shared kitchen.
  await step('Dishy takes the Night KP jobs', async () => {
    const cfgKey = key('config', 'main'), kp = whole.concat([['c12'], ['c13'], ['c25']]);
    const dishyDay = dishy => { const x = loaded(kp); x[cfgKey] = { ...x[cfgKey], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }] };
      x[key('team', '2026-11-30')] = { day: '2026-11-30', on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'dinner', sec: 'grill' }, { id: 'bo', sh: 'dinner', sec: 'pans' }], br: [], v: 1, at: MON - 3600000, upd: MON - 3600000, by: 'sam', ...(dishy ? { dishy } : {}) };
      return x; };
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1500, clock: MON, extra: dishyDay([{ sh: 'dinner', sec: 'grill' }, { sh: 'lunch', sec: 'pans' }]) });
    await listed(p); await L.waitFor(p, () => !!document.querySelector('.cln-dishy'));
    said = await outline(p);
    ok(/^Grill\|Your section today · section clean 0 of 2\|Pack down\|Grill: section clean\|Dishy at Dinner\|Shared kitchen/.test(said), 'Dishy: the cook on the Dishy section at Dinner, the last service, has the dish jobs after their own (' + said + ')');
    ok(await rowsIn(p, '.cln-dishy') === 'c12,c13,c25' && !(await p.locator('.cln-others ' + row('c25')).count()), 'Dishy: every Night KP job is there, and not again in Shared kitchen (' + await rowsIn(p, '.cln-dishy') + ')');
    ok(Object.values(await p.evaluate(() => __fake.dump())).filter(x => x && x.plan && x.plan.template === 'c25').every(x => x.shared === true), 'Dishy: the job stays shared in its record');
    await p.context().close();
    p = await L.open(b, '#/cleaning', { who: 'bo', wait: 1500, clock: MON, init: pickedPans, extra: dishyDay([{ sh: 'dinner', sec: 'grill' }]) });
    await listed(p); await L.waitFor(p, () => /Dishy: Grill/.test(document.querySelector('.cln-page').textContent));
    said = await outline(p);
    ok(/Dishy: Grill\|Shared kitchen/.test(said) && await rowsIn(p, '.cln-others') !== '' && !(await p.locator('.cln-dishy').count()), 'Dishy: another cook sees the dish jobs as Dishy: Grill, before Shared kitchen (' + said + ')');
    await p.context().close();
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1500, clock: MON, extra: dishyDay([{ sh: 'lunch', sec: 'grill' }]) });
    await listed(p); await L.waitFor(p, () => { const t = document.querySelector('.cln-mine-title > span'); return !!t && t.textContent === 'Grill'; });
    said = await outline(p);
    ok(!/Dishy/.test(said) && !!(await p.locator('.cln-others ' + row('c25')).count()), 'Dishy: not set for the last service, the jobs stay in Shared kitchen (' + said + ')');
  });

  await step('a Pack down is tied only by the section a chef chose', async () => {
    // one Grill job moved to another section: Grill's Pack down is tied to no section and stays with the rest
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, init: pickedGrill, extra: loaded([['c01'], ['pd-grill-01'], ['sc-grill-01', 'grill'], ['sc-grill-03', 'pans']]) });
    await listed(p); await day(p);
    let said = await outline(p);
    ok(said === 'Grill|Your section today|Grill: section clean|Shared kitchen|Rest of the kitchen|Pans|Grill: pack down', 'one job moved: the section still leads with its own jobs, and its Pack down is not claimed: it is a line of its own (' + said + ')');
    await openAll(p);
    ok(await rowsIn(p, '[data-cln-packdown-group="Grill"]') === 'pd-grill-01' && await rowsIn(p, '[data-cln-line="pans"]') === 'sc-grill-03', 'one job moved: a nightly job stays under its own section when no Pack down is tied to it');
    await p.context().close();

    // the group left on Shared kitchen: nothing is tied, so the page keeps its usual order for a Grill cook too
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, init: pickedGrill, extra: loaded([['c01'], ['pd-grill-01'], ['sc-grill-01'], ['sc-grill-03']]) });
    await listed(p); await L.waitFor(p, () => document.querySelectorAll('.cln-row').length === 4);
    said = await outline(p);
    ok(said === 'Shared kitchen|Pack down|Grill', 'left on Shared kitchen: no section leads and Pack down stays where it was (' + said + ')');
    await p.context().close();

    // a renamed section: the link is the section's id, so the new name leads with its Pack down
    const renamed = SECS.map(([sec, name]) => [sec, sec === 'grill' ? 'Char grill' : name]);
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, init: pickedGrill, extra: { ...loaded([['c01'], ['pd-grill-01'], ['sc-grill-01', 'grill'], ['sc-grill-03', 'grill']]), ...sections(renamed) } });
    await listed(p); await day(p);
    said = await outline(p);
    ok(said === 'Char grill|Your section today · section clean 0 of 1|Pack down|Char grill: section clean|Shared kitchen', 'renamed: the section leads under its name now, with its Pack down (' + said + ')');
    await p.context().close();

    // a section taken off the kitchen's list: its jobs tie nothing
    const removed = SECS.filter(([sec]) => sec !== 'grill');
    p = await L.open(b, '#/cleaning', { who: 'sam', wait: 1000, clock: MON, extra: { ...loaded([['c01'], ['pd-grill-01'], ['pd-pans-01'], ['sc-grill-01', 'grill'], ['sc-pans-01', 'pans']]), ...sections(removed) } });
    await listed(p);
    await p.locator('[data-cln="setup"]').first().click(); await p.click('.cln-section-import summary');
    const links = await p.locator('.cln-pack-links').innerText();
    ok(/Grill pack down is not tied to a section/.test(links) && /Pans pack down opens with Pans/.test(links) && /Hot larder pack down is not tied to a section/.test(links) && /only while all of its jobs are in that one section/.test(links) && !/group/i.test(links), 'setup: Repeat tasks says which section each Pack down opens with, and which is not tied (' + links + ')');
  });

  await step('design M: the repeats hint sits under Shared kitchen', async () => {
    // a job recorded after each use (c16) is on the day: the plain hint goes with Shared kitchen, not above the jobs
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole.concat([['c16']])) });
    await listed(p); await day(p);
    const at = await p.evaluate(() => { const shared = [...document.querySelectorAll('.cln-others > section')].find(s => /^Shared kitchen/.test(s.querySelector('.nb-hd').textContent)); const hint = shared && shared.querySelector(':scope > .hint'); return { hint: hint ? hint.textContent : '', top: /Record every/.test((document.querySelector('.cln-coverage') || {}).textContent || ''), count: (shared.querySelector('.cln-group-count') || {}).textContent }; });
    ok(at.hint === 'Jobs after each service, prep or use: record each one. The count only knows the ones recorded.' && !at.top, 'repeats: the hint is one plain line under Shared kitchen, none above the jobs');
    ok(/^\d+ of \d+$/.test(at.count), 'repeats: Shared kitchen counts in words, without "+ repeats" beside the hint (' + at.count + ')');
  });

  await step('design M on a phone still holding the older saved stylesheet', async () => {
    // the page is lazy and can be newer than the saved css/app.css (sw.js): without the new rules it must still read and fit
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedPans, extra: loaded(whole) });
    await listed(p); await L.waitFor(p, () => !!document.querySelector('.cln-you'));
    await p.evaluate(() => { for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch (e) { continue; } for (let i = rules.length - 1; i >= 0; i--) if (/\.cln-(count|you|temp-line|station|line|own-clean)|is-screen/.test(rules[i].cssText)) sheet.deleteRule(i); } });
    await L.settle(p, 200);
    const old = await p.evaluate(() => { const b = document.querySelector('.cln-you .btn').getBoundingClientRect(); return { h: b.height, band: document.querySelector('.cln-you b').textContent, temp: !!document.querySelector('.cln-temp-line').textContent }; });
    ok(!(await L.overflow(p)) && old.h >= 44 && /^You: Pans/.test(old.band) && old.temp, 'old stylesheet: the band, its 44 px link and the temperature words still show, with no sideways scroll (' + Math.round(old.h) + ' px)');
    // Cleaning by day (1 Dec 2026): the station layout drawn on the same old sheet, its lines opened by the band and by hand
    await p.click('.cln-you [data-cln="pack-down-jump"]'); await openAll(p);
    const once = await p.evaluate(() => { const ids = [...document.querySelectorAll('.cln-row')].map(r => r.dataset.id), t = [...document.querySelectorAll('.cln-line-toggle')].map(e => e.getBoundingClientRect().height); return { n: ids.length, unique: new Set(ids).size, low: t.filter(h => h < 44).length }; });
    ok(once.n === 13 && once.unique === 13 && once.low === 0 && !(await L.overflow(p)), 'old stylesheet: each of the 13 jobs is drawn once, every section line is 44 px or more, nothing runs off (' + once.n + ')');
  });

  await step('a cook whose section has no pack down: the band is words, not an empty box', async () => {
    // step 5 of the device coverage plan, F3 and F6 (30 Nov 2026): "You: Larder" alone in a 2 px ink frame read as a text
    // box, and Go to Pack down sat in the middle of the read line. Ann on Salads and dessert at the Grill screen.
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 1920, height: 1080, touch: true, wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedSalads, extra: loaded(whole) });
    await listed(p); await L.waitFor(p, () => !!document.querySelector('.cln-you'));
    const band = await p.evaluate(() => { const y = document.querySelector('.cln-you'), cs = getComputedStyle(y), line = document.querySelector('.cln-readline'), go = line.querySelector('[data-cln="pack-down-jump"]'), r = line.getBoundingClientRect();
      return { words: y.textContent, btn: !!y.querySelector('.btn'), edge: cs.borderTopColor, fill: cs.backgroundColor, go: go ? Math.round(go.getBoundingClientRect().left - r.left) : -1, half: Math.round(r.width / 2) }; });
    ok(/^You: Salads and dessert$/.test(band.words) && !band.btn, 'no pack down: the band says only whose section it is (' + band.words + ')');
    ok(band.edge === 'rgba(0, 0, 0, 0)' && band.fill === 'rgba(0, 0, 0, 0)', 'no pack down: no frame round the words, so it does not look like a text box (' + band.edge + ', ' + band.fill + ')');
    ok(band.go === -1, 'read line: no Go to Pack down, the screen\'s own Pack down leads the page');
  });

  await step('design M step 2: two columns on a section screen', async () => {
    // a 1920 x 1080 touch station screen set to Grill, Ann on Pans: the screen's section left, the rest of the kitchen right
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 1920, height: 1080, touch: true, wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedPans, extra: loaded(whole) });
    await listed(p); await L.waitFor(p, () => !!document.querySelector('.cln-split .cln-you'));
    const wide = await p.evaluate(() => {
      const box = sel => document.querySelector(sel).getBoundingClientRect(), m = box('.cln-split > .cln-mine'), c = box('.cln-split > .cln-own-clean'), o = box('.cln-split > .cln-others'), page = box('.page');
      const seen = e => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; };
      return { side: c.left > m.right && Math.abs(c.top - m.top) < 40 && Math.abs(o.left - c.left) < 2 && o.top >= c.bottom - 1, page: Math.round(page.width),
        rows: [...document.querySelectorAll('.cln-row')].filter(seen).length, all: document.querySelectorAll('.cln-row').length, lines: [...document.querySelectorAll('.cln-line')].filter(seen).length };
    });
    ok(wide.side && wide.page > 1700 && !(await L.overflow(p)), 'wide: Pack down on the left, the screen\'s section clean at the top of the right column, the rest of the kitchen under it (' + wide.page + ' px)');
    ok(wide.rows === 8 && wide.all === 8 && wide.lines === 3, 'wide: the screen\'s jobs, Shared kitchen and a line for each other section all in view on one 1920 x 1080 screen (' + wide.rows + ' rows, ' + wide.lines + ' lines)');
    ok(await outline(p) === 'This screen: Grill|Pack down|Grill: section clean|Shared kitchen|Rest of the kitchen|Pans|Fryers|Hot Larder', 'wide: the order is the same as on a phone');
    // the band's link opens the Pans line in the right column and lands on it; a tick there (one tap, the cook signed in) moves nothing
    await p.click('.cln-you [data-cln="pack-down-jump"]');
    ok(await p.evaluate(() => { const e = document.activeElement; return !!e && e.dataset.cln === 'line' && e.dataset.group === 'pans' && e.getAttribute('aria-expanded') === 'true' && !!e.closest('.cln-others'); }) && await rowsIn(p, '[data-cln-line="pans"]') === 'pd-pans-01,sc-pans-01', 'wide: Go to Pans pack down opens Pans in the right column and lands on it');
    const pans = id('sc-pans-01'), y = () => p.evaluate(() => [...document.querySelectorAll('.nb-box')].map(b => Math.round(b.getBoundingClientRect().top + scrollY)).join(','));
    const before = await y();
    await p.evaluate(() => { __fake.mode = 'hold'; });
    const box = '[data-cln="flow-quick"][data-id="' + pans + '"], [data-cln="tick"][data-id="' + pans + '"]';
    await p.click(box);
    await L.waitFor(p, () => !!document.querySelector('.cln-row.is-pending'));   // held: Not sent, not Saved
    await p.evaluate(sel => document.querySelector(sel).click(), box);   // a second tap while the first is sending
    ok(!(await p.locator('#cln-worker-sheet').count()), 'double tap: no Who did this on a station tick');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });   // the signal comes back, the held tick is sent
    await L.waitFor(p, () => !LK_PREP.unsent());
    const done = Object.values(await p.evaluate(() => __fake.dump())).filter(r => r.task === 'clean-template-sc-pans-01' && r.done);
    // a held write, once sent, makes the page read the day again: wait for the list to be back
    await L.waitFor(p, () => document.querySelectorAll('.cln-row').length === 10 && !!document.querySelector('.cln-you') && !document.querySelector('.cln-row.is-pending'));
    ok(done.length === 1 && await y() === before, 'double tap: one record, and no box moved on the page (' + done.length + ')');
    ok(await isOpen(p, 'pans'), 'sent: the read after the held tick keeps the Pans line open');
    const counts = await p.evaluate(() => ({ band: document.querySelector('.cln-you b').textContent, heading: document.querySelector('[data-cln-packdown-group="Pans"] .cln-group-count').textContent }));
    ok(counts.band.endsWith(counts.heading) && /1 of/.test(counts.heading), 'wide: the band and the Pans heading show the same count (' + counts.band + ' / ' + counts.heading + ')');
    await p.context().close();
    // only a cook's Cleaning page widens: another page at 1920 keeps the book's width
    p = await L.open(b, '#/prep', { who: 'ann', width: 1920, height: 1080, wait: 1000, clock: MON });
    await L.settle(p, 400);
    ok(await p.evaluate(() => Math.round(document.querySelector('.page').getBoundingClientRect().width)) <= 1240, 'wide: Prep at 1920 keeps the book\'s width');
    await p.context().close();
    // a phone keeps one column: the cook's section above the rest
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole) });
    await listed(p); await L.waitFor(p, () => !!document.querySelector('.cln-split'));
    ok(await p.evaluate(() => { const y = sel => document.querySelector(sel).getBoundingClientRect(); return y('.cln-own-clean').top > y('.cln-mine').bottom - 1 && y('.cln-others').top > y('.cln-own-clean').bottom - 1; }), 'phone: one column, the cook\'s Pack down, then its section clean, then the rest');
  });

  // ---- step 3: a shared kitchen screen set to a section ----
  // design M, what the council left to check in the built page (15 Dec 2026, docs/cleaning-name-look-options/brief.md,
  // Still to check): the words in the header, the small lines, the counts and the hints are readable on their real
  // surfaces, and a tick moves nothing, on a phone and on a section screen, at normal and Extra large text.
  // The book has one look (no dark mode), so these are its colours.
  for (const [width, height, where] of [[390, 844, {}], [1920, 1080, { touch: true, deviceMode: 'shared', profile: screen('grill') }]]) for (const size of ['normal', 'xlarge']) await step('design M readable and still at ' + width + ', ' + size + ' text', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', width, height, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole), ...where });
    await listed(p); await day(p);
    await p.evaluate(s => document.documentElement.setAttribute('data-text', s), size); await L.settle(p, 200);
    const worst = await p.evaluate(() => {
      // a colour as Chrome gives it: rgb(), rgba() or color(srgb r g b / a), the last on 0 to 1
      const rgba = s => { const c = (s.match(/[\d.]+/g) || []).map(Number), srgb = /^color\(srgb/.test(s); const v = srgb ? c.slice(0, 3).map(x => x * 255).concat(c.length > 3 ? c[3] : 1) : c; return v.length === 3 ? v.concat(1) : v; };
      const over = (a, b) => { const al = a[3] + b[3] * (1 - a[3]); return al ? [0, 1, 2].map(i => (a[i] * a[3] + b[i] * b[3] * (1 - a[3])) / al).concat(al) : [0, 0, 0, 0]; };
      const lum = c => c.slice(0, 3).map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((n, x, i) => n + x * [.2126, .7152, .0722][i], 0);
      const ratio = e => { let f = rgba(getComputedStyle(e).color), bg = [0, 0, 0, 0];
        for (let n = e; n; n = n.parentElement) { const st = getComputedStyle(n), c = rgba(st.backgroundColor), a = +st.opacity; f = over(f, c); bg = over(bg, c); f[3] *= a; bg[3] *= a; }
        f = over(f, [255, 255, 255, 1]); bg = over(bg, [255, 255, 255, 1]); const A = lum(f), B = lum(bg); return (Math.max(A, B) + .05) / (Math.min(A, B) + .05); };
      const kinds = { 'the header words': '.cln-readline *', 'the small lines': '.cln-body .nb-meta', 'the counts': '.cln-body .cln-group-count', 'the section clean words': '.cln-mine-title small', 'the hints': '.cln-body .hint' };
      return Object.entries(kinds).map(([kind, sel]) => {
        const els = [...document.querySelectorAll(sel)].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
        const rs = els.map(ratio), low = Math.min(...rs);
        return { kind, n: els.length, low, text: els.length ? els[rs.indexOf(low)].textContent.trim().slice(0, 24) : '' };
      }).filter(k => k.n);
    });
    ok(worst.length >= 4 && worst.every(k => k.low >= 4.5), width + ' ' + size + ': every piece of design M passes 4.5:1 on its own surface (' + worst.map(k => k.kind + ' ' + k.low.toFixed(2)).join(', ') + ')');
    // a tick in the leading Pack down: no heading, row or line on the page moves
    const tops = () => p.$$eval('.cln-body .cln-row, .cln-body .nb-hd, .cln-line', es => es.map(e => Math.round(e.getBoundingClientRect().top + scrollY)));
    const before = await tops(), tick = '.cln-mine [data-cln="flow-quick"][data-id="' + id('pd-grill-01') + '"]';
    await p.click(tick);
    await L.waitFor(p, sel => !LK_PREP.unsent() && document.querySelector(sel).closest('.cln-row').classList.contains('is-done'), tick);
    await L.settle(p, 300);
    const after = await tops(), moved = before.filter((t, i) => after[i] !== t).length;
    ok(before.length === after.length && moved === 0, width + ' ' + size + ': a tick moves nothing on the page (' + moved + ' of ' + before.length + ' moved)');
    ok(!(await L.overflow(p)), width + ' ' + size + ': no sideways scroll');
  });

  await step('a station screen opens on its own section', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedPans, extra: loaded(whole) });
    await listed(p); await day(p);
    let said = await outline(p);
    ok(said === 'This screen: Grill|Pack down|Grill: section clean|Shared kitchen|Rest of the kitchen|Pans|Fryers|Hot Larder', 'station: the screen\'s section leads whoever signs in, and says so (' + said + ')');
    ok(await lines(p) === 'Pans 0 of 2|Fryers 0 of 1|Hot Larder 0 of 2', 'station: each other section is one line with its count');
    ok(await p.locator('[data-cln="pack-down-jump"]').count() === 1 && await p.locator('.cln-you [data-cln="pack-down-jump"]').innerText() === 'Go to Pans pack down', 'station: the band\'s one link names the cook\'s own section');
    await p.click('[data-cln="pack-down-jump"]');
    ok(await p.evaluate(() => { const e = document.activeElement; return !!e && e.dataset.group === 'pans' && e.getAttribute('aria-expanded') === 'true'; }) && await rowsIn(p, '[data-cln-line="pans"] [data-cln-packdown-group="Pans"]') === 'pd-pans-01,sc-pans-01', 'station: Go to Pans pack down opens Pans and lands on it');
    // refused: the line, closed, still says so (the council's break-it check, 1 Dec 2026)
    await p.evaluate(() => { __fake.mode = 'deny'; });
    await p.click('[data-cln="flow-quick"][data-id="' + id('sc-pans-01') + '"]');
    await L.waitFor(p, () => /refused/.test((document.querySelector('[data-cln="line"][data-group="pans"]') || {}).innerText || '') && !LK_PREP.unsent());
    const sheetSays = await p.locator('.cln-row[data-id="' + id('sc-pans-01') + '"]').innerText();
    await toggle(p, 'pans');
    ok(/Could not save|not allowed|refused|Try again/i.test(sheetSays) && (await lines(p)).startsWith('Pans 0 of 2 1 refused, try again|'), 'refused, then Cancel: the closed Pans line says 1 refused, try again (' + (await lines(p)).split('|')[0] + ')');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    said = await outline(p);
    ok(!(await L.overflow(p)), 'station: no sideways scroll at 390 px');
    ok(await p.evaluate(() => !localStorage.getItem('lk.sec.ann') || JSON.parse(localStorage.getItem('lk.sec.ann')).sec === 'pans') && (await records(p, 'shifts')).length === 0, 'station: the cook\'s own section is untouched and no shift record is written');

    // one tick, one tap: it goes to the cook signed in (head chef, 1 Dec 2026)
    const before = await outline(p);
    ok(/Ticks go to Ann\./.test(await p.locator('.cln-who').innerText()), 'station: the page says who ticks go to');
    await p.click('[data-cln="flow-quick"][data-id="' + id('sc-grill-03') + '"]');
    await L.waitFor(p, () => Object.values(__fake.dump()).some(r => r.task === 'clean-template-sc-grill-03' && r.done && r.workerId === 'ann') && !LK_PREP.unsent());
    const after = await outline(p);
    ok(after === before && !(await p.$('#cln-worker-sheet')), 'station: a tick records the cook signed in, with no Who did this, and nothing reorders' + (after === before ? '' : ' (' + before + ' // ' + after + ')'));

    // the kitchen settings arrive while a tick is still sending (2 Dec 2026, docs/flaky-tests.md): the page was asked to
    // load again, booked a full read for after the save, and the whole list became "Loading cleaning..." under the
    // cook's thumb for a moment, though nothing had changed. The list stays, and nothing is read again.
    const reads0 = await p.evaluate(() => window.__fake.bill.filter(x => /cleaning(Tasks|Done)/.test(x.path)).length);
    await p.evaluate(() => { window.__fake.mode = 'hold'; window.__blank = 0; const sel = '.cln-body .cln-line-name'; new MutationObserver(() => { if (!document.querySelector(sel)) window.__blank++; }).observe(document.body, { childList: true, subtree: true }); });
    await p.click('[data-cln="flow-quick"][data-id="' + id('sc-grill-01') + '"]');
    await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => window.dispatchEvent(new Event('lk-cfg')));
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
    await L.waitFor(p, () => !LK_PREP.unsent() && Object.values(__fake.dump()).some(r => r.task === 'clean-template-sc-grill-01' && r.done));
    await L.settle(p, 400);
    const held = await p.evaluate(r0 => ({ blank: window.__blank, loading: !!document.querySelector('.cln-body') && /Loading cleaning/.test(document.querySelector('.cln-page').innerText), reads: window.__fake.bill.filter(x => /cleaning(Tasks|Done)/.test(x.path)).length - r0 }), reads0);
    ok(held.blank === 0 && !held.loading && held.reads === 0 && await outline(p) === before, 'station: the kitchen settings arriving while a tick sends leave the list on screen and read nothing again (' + JSON.stringify(held) + ')');

    // another person on the screen: the lines Ann opened start closed for Bo (Cleaning by day, 1 Dec 2026)
    await toggle(p, 'fryers');
    await L.notYou(p);
    await L.waitFor(p, () => !LK_PREP.privateAccess());
    await p.locator('.p-name[data-id="bo"]').click(); await p.locator('[data-k="pf1"]').fill('3333');
    await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'bo', null, 8000);
    await p.evaluate(() => { location.hash = '#/cleaning'; });
    await listed(p); await day(p);
    ok(!(await isOpen(p, 'fryers')) && await p.locator('.cln-line .cln-row').count() === 0, 'new person: the lines are closed again for the next person on the screen');
  });

  await step('a station screen and the cook\'s own section', async () => {
    // nobody picked yet: the screen leads; the answer changes the words and the link, never the order
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), extra: loaded(whole) });
    await listed(p); await day(p);
    await L.waitFor(p, () => !!document.querySelector('.ks-wrap, .ux-section-picker'));
    let said = await outline(p);
    ok(/^This screen: Grill\|Pack down\|Grill: section clean\|Shared kitchen/.test(said) && !(await p.locator('.cln-you').count()) && await p.locator('[data-cln="pack-down-jump"]').count() === 0, 'no pick yet: the screen\'s section leads with its own Pack down, so no link (' + said + ')');
    await p.locator('.ks-wrap [data-ks="pans"], .ux-section-picker [data-ks="pans"], .ux-picker-option:has-text("Pans")').first().click();
    await L.waitFor(p, () => /^You: Pans/.test((document.querySelector('.cln-you b') || {}).textContent || ''));
    const answered = await outline(p), band = await p.locator('.cln-you b').innerText();
    ok(answered === said && /^You: Pans, pack down 0 of 2$/.test(band) && await p.locator('[data-cln="pack-down-jump"]').count() === 1 && await p.locator('.cln-you [data-cln="pack-down-jump"]').innerText() === 'Go to Pans pack down', 'answered: a band names the cook\'s section, its count and the one link; the order does not change (' + band + ')');
    // the cook moves to another section later: the words and the link follow, and still nothing reorders
    await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.sec.ann')); localStorage.setItem('lk.sec.ann', JSON.stringify({ ...v, sec: 'hl', name: 'Hot Larder', at: Date.now() })); });
    await p.click('[data-cln="details"][data-id="' + id('c01') + '"].cln-task-detail');
    const later = await outline(p);
    ok(later === said && /^You: Hot Larder/.test(await p.locator('.cln-you b').innerText()) && await p.locator('[data-cln="pack-down-jump"]').innerText() === 'Go to Hot Larder pack down', 'moved later: the words and the link name the section now, the order holds (' + later + ')');
    // the screen's section is taken off the kitchen's list while the page is open: the cook's own section leads
    const cfgKey = key('config', 'main');
    await p.evaluate(k => { const c = __fake.dump()[k]; __fake.write(k, { ...c, kitSecs: c.kitSecs.filter(x => x.id !== 'grill') }); }, cfgKey);
    await L.waitFor(p, () => { const t = document.querySelector('.cln-mine-title > span'); return !!t && t.textContent === 'Pans'; });
    const gone = await outline(p);
    ok(/^Pans\|Your section today\|/.test(gone), 'removed while open: the cook\'s own section leads without Refresh (' + gone + ')');
    await p.context().close();

    // the link names the Pack down group it goes to, whatever the section is called now
    const saute = SECS.map(([sec, name]) => [sec, sec === 'pans' ? 'A much longer name for the saute and stove section' : name]);
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 360, wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedPans, extra: { ...loaded(whole), ...sections(saute) } });
    await listed(p); await day(p);
    const longName = 'A much longer name for the saute and stove section', band360 = await p.$eval('.cln-you', e => ({ cut: e.scrollWidth > e.clientWidth + 1, btn: e.querySelector('.btn').scrollWidth > e.querySelector('.btn').clientWidth + 1 }));
    ok(await p.locator('[data-cln="pack-down-jump"]').innerText() === 'Go to ' + longName + ' pack down' && (await outline(p)).endsWith('|' + longName + '|Fryers|Hot Larder') && !band360.cut && !band360.btn && !(await L.overflow(p)), 'renamed long: the link names the section as its line does, wraps, and fits a 360 px phone');
    ok(await p.$eval('.cln-readline', e => e.scrollWidth <= e.clientWidth + 1), 'renamed long: the line with the check time and the links does not run over');
    await p.context().close();

    // the screen is set to a section with no cleaning today: the cook's own section leads, as on a screen with none set
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('salads'), init: pickedPans, extra: loaded(whole) });
    await listed(p); await day(p);
    said = await outline(p);
    ok(/^Pans\|Your section today\|Pack down\|Shared kitchen/.test(said), 'no cleaning for the screen\'s section: the cook\'s own section leads (' + said + ')');
    await p.context().close();

    // renamed: the screen keeps its section by id and shows the name now
    const renamed = SECS.map(([sec, name]) => [sec, sec === 'grill' ? 'Char grill' : name]);
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedPans, extra: { ...loaded(whole), ...sections(renamed) } });
    await listed(p); await day(p);
    said = await outline(p);
    ok(/^This screen: Char grill\|Pack down\|Char grill: section clean/.test(said) && /^You: Pans/.test(await p.locator('.cln-you b').innerText()), 'renamed: the screen\'s section leads under its name now (' + said + ')');
    await p.context().close();

    // taken off the kitchen's list: the screen has no section, so the cook's own leads
    const removed = SECS.filter(([sec]) => sec !== 'grill');
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('grill'), init: pickedPans, extra: { ...loaded(whole), ...sections(removed) } });
    await listed(p); await day(p);
    said = await outline(p);
    ok(/^Pans\|Your section today\|/.test(said), 'removed: a section no longer on the list leads nothing (' + said + ')');
    await p.context().close();

    // a personal device never follows a screen's section, even with one in its record
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, profile: { v: 2, mode: 'personal', ownerId: 'ann', sec: 'grill' }, init: pickedPans, extra: loaded(whole) });
    await listed(p); await day(p);
    said = await outline(p);
    ok(/^Pans\|Your section today\|/.test(said) && await p.evaluate(() => LK_DEVICE.section() === '' && LK_DEVICE.setSection('grill') === false), 'personal device: the person\'s own section leads, and a screen\'s section cannot be set (' + said + ')');
    await p.context().close();

    // the longest names on the title line of a phone
    const long = SECS.map(([sec, name]) => [sec, sec === 'fryers' ? 'Fryers, salads and dessert' : name]);
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, deviceMode: 'shared', profile: screen('fryers'), init: pickedSalads, extra: { ...loaded(whole), ...sections(long) } });
    await listed(p); await day(p);
    const title = await p.$eval('.cln-mine-title', e => ({ text: e.textContent, cut: e.scrollWidth > e.clientWidth + 1, wide: e.getBoundingClientRect().right > innerWidth }));
    const you = await p.$eval('.cln-you', e => ({ text: e.textContent, cut: e.scrollWidth > e.clientWidth + 1, wide: e.getBoundingClientRect().right > innerWidth }));
    ok(/This screen: Fryers, salads and dessert/.test(title.text) && /^You: Salads and dessert/.test(you.text) && !title.cut && !title.wide && !you.cut && !you.wide && !(await L.overflow(p)), 'long names: the title and the band wrap and nothing runs off a 390 px phone (' + you.text + ')');
  });

  await step('the head chef sets this screen\'s section in Settings', async () => {
    p = await L.open(b, '#/settings', { admin: true, deviceMode: 'shared', wait: 1800, extra: sections() });
    await L.waitFor(p, () => !!document.querySelector('[data-row="screensec"]'), null, 10000);
    const val = () => p.$eval('[data-row="screensec"] .st-v', e => e.textContent);
    ok(await val() === 'None', 'settings: a shared kitchen screen shows This screen\'s section, None at first');
    await p.click('[data-row="screensec"] .st-btn');
    const chips = await p.$$eval('[data-row="screensec"] .chip', es => es.map(e => e.textContent + (e.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|'));
    ok(chips === 'No section*|Grill|Pans|Fryers|Salads and dessert|Hot Larder', 'settings: the head chef has a chip for each kitchen section (' + chips + ')');
    ok(/A head or sous chef's own view does not change/.test(await p.locator('[data-row="screensec"] .st-body').innerText()), 'settings: the row says whose page changes');
    const signedIn = await p.evaluate(() => ({ who: LK_PREP.state.who, authed: LK_PREP.state.authed }));
    await p.evaluate(() => { __fake.bill = []; __fake.ruleBill = []; __fake.writes = []; });
    await p.click('[data-row="screensec"] [data-act="setscreensec"][data-val="grill"]');
    await L.waitFor(p, () => (document.querySelector('[data-row="screensec"] .st-v') || {}).textContent === 'Grill');
    const after = await p.evaluate(() => ({ who: LK_PREP.state.who, authed: LK_PREP.state.authed, profile: JSON.parse(localStorage.getItem('lk.device.v2')), reads: (__fake.bill || []).length + (__fake.ruleBill || []).length, writes: (__fake.writes || []).length, pressed: [...document.querySelectorAll('[data-row="screensec"] .chip[aria-pressed="true"]')].map(e => e.textContent).join(',') }));
    ok(after.profile.sec === 'grill' && after.profile.mode === 'shared' && after.pressed === 'Grill', 'settings: one tap saves the section on this screen and the chip shows it');
    ok(after.who === signedIn.who && after.authed === signedIn.authed && after.reads === 0 && after.writes === 0, 'settings: nobody is signed out, and the change costs no read and no write (' + after.reads + ' reads, ' + after.writes + ' writes)');
    await p.click('[data-row="screensec"] [data-act="setscreensec"][data-val=""]');
    await L.waitFor(p, () => (document.querySelector('[data-row="screensec"] .st-v') || {}).textContent === 'None');
    ok(await p.evaluate(() => !('sec' in JSON.parse(localStorage.getItem('lk.device.v2')))), 'settings: No section clears it');
    ok(await p.evaluate(() => { LK_DEVICE.setSection('grill'); LK_DEVICE.reset(); return localStorage.getItem('lk.device.v2') === null && LK_DEVICE.section() === ''; }), 'settings: Forget this device forgets the section with the device');
    await p.context().close();

    // the head chef comes back to a screen that already has a section, and changes it
    p = await L.open(b, '#/settings', { admin: true, deviceMode: 'shared', profile: screen('grill'), wait: 1800, extra: sections() });
    await L.waitFor(p, () => !!document.querySelector('[data-row="screensec"]'), null, 10000);
    ok(await val() === 'Grill', 'settings: a screen already set shows its section to the head chef');
    await p.click('[data-row="screensec"] .st-btn');
    ok(await p.$$eval('[data-row="screensec"] .chip[aria-pressed="true"]', es => es.map(e => e.textContent).join(',')) === 'Grill', 'settings: its chip is the pressed one');
    await p.click('[data-row="screensec"] [data-act="setscreensec"][data-val="pans"]');
    await L.waitFor(p, () => (document.querySelector('[data-row="screensec"] .st-v') || {}).textContent === 'Pans');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('lk.device.v2')).sec === 'pans' && !!LK_PREP.state.who), 'settings: the head chef changes it to another section and stays signed in');
    ok(await p.evaluate(() => LK_PREP.setScreenSection('not-a-section') === 'gone' && JSON.parse(localStorage.getItem('lk.device.v2')).sec === 'pans'), 'settings: a section that is not on the kitchen\'s list is refused as gone, and the saved one stays');
    // another tab on this device changes only the section: Cleaning is told, and the access listeners stay asleep
    const heard = await p.evaluate(() => { const got = []; ['lk-device', 'lk-device-section'].forEach(n => window.addEventListener(n, () => got.push(n))); const was = localStorage.getItem('lk.device.v2'), next = JSON.stringify({ ...JSON.parse(was), sec: 'grill' }); window.dispatchEvent(new StorageEvent('storage', { key: 'lk.device.v2', oldValue: was, newValue: next })); window.dispatchEvent(new StorageEvent('storage', { key: 'lk.device.v2', oldValue: was, newValue: JSON.stringify({ ...JSON.parse(was), mode: 'personal' }) })); return got.join(','); });
    ok(heard === 'lk-device-section,lk-device', 'another tab: a change of the section alone is not an access change; a change of device type still is (' + heard + ')');
    await p.context().close();

    // a cook on the same kind of screen reads it and cannot change it
    p = await L.open(b, '#/settings', { who: 'ann', deviceMode: 'shared', profile: screen('grill'), wait: 1800, init: pickedPans, extra: sections() });
    await L.waitFor(p, () => !!document.querySelector('[data-row="screensec"]'), null, 10000);
    await p.click('[data-row="screensec"] .st-btn');
    ok(await val() === 'Grill' && await p.locator('[data-row="screensec"] .chip').count() === 0 && /The head chef can change this after signing in/.test(await p.locator('[data-row="screensec"] .st-body').innerText()), 'settings: a cook sees the section and cannot change it');
    ok(await p.evaluate(() => LK_PREP.setScreenSection('pans') === 'locked' && JSON.parse(localStorage.getItem('lk.device.v2')).sec === 'grill'), 'settings: the book refuses a change from anyone but the head chef, and says why');
    await p.context().close();

    // a personal device has no such row
    p = await L.open(b, '#/settings', { who: 'ann', wait: 1800, init: pickedPans, extra: sections() });
    await L.waitFor(p, () => !!document.querySelector('[data-row="device"]'), null, 10000);
    ok(await p.locator('[data-row="screensec"]').count() === 0, 'settings: a personal device has no screen section row');
  });

  await step('a held save says Not sent', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, init: pickedGrill, extra: loaded([['sc-grill-01', 'grill']]) });
    await listed(p); await L.waitFor(p, () => document.querySelectorAll('.cln-row').length === 1);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click('[data-cln="flow-quick"][data-id="' + id('sc-grill-01') + '"]');
    await L.waitFor(p, sel => { const r = document.querySelector(sel); return !!r && r.classList.contains('is-pending'); }, row('sc-grill-01'));
    const held = await meta(p, 'sc-grill-01');
    ok(/^Every Monday · /.test(held) && !/Ann · \d\d:\d\d$/.test(held), 'held save: the line keeps how often and does not say done (' + held + ')');
    ok(await p.evaluate(() => !!LK_PREP.unsent()) && await p.getAttribute('[data-cln="flow-quick"][data-id="' + id('sc-grill-01') + '"]', 'aria-busy') === 'true', 'held save: the tick is waiting to send and the box says so');
  });

  // the floor clean is recorded each service: its heading said "0 of 0", read as nothing due (15 Dec 2026, the council)
  await step('a list of record-each jobs says Record each, not 0 of 0', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, init: pickedGrill, extra: loaded([['pd-grill-01'], ['c03']]) });
    await listed(p); await L.waitFor(p, sel => !!document.querySelector(sel), row('c03'));
    const floors = () => p.$eval(row('c03'), r => r.closest('section').querySelector('.cln-group-count').textContent.trim());
    const before = await floors();
    ok(before === 'Record each', 'record each: the floor clean\'s heading says Record each before any record (' + before + ')');
    ok(!/\b0 of 0\b/.test(await p.$eval('.cln-page', e => e.innerText)), 'record each: no heading on the page says 0 of 0');
    // Cleaning design M (15 Dec 2026): the row says it too, on screen and read aloud, never "0/0 recorded"
    const said = await meta(p, 'c03'), aloud = await p.$eval(row('c03') + ' .nb-box', b => b.getAttribute('aria-label') || '');
    ok(/Record each service$/.test(said) && !/0\/0/.test(said + aloud) && /Record each service$/.test(aloud), 'record each: the row says Record each service, and so does its box read aloud (' + said + ' | ' + aloud + ')');
    // one floor clean recorded after lunch service
    const checks = all().find(t => t.plan.template === 'c03').plan.checks, done = { day: '2026-11-30', task: id('c03'), version: 1, done: true, doneAt: MON - 3600000,
      doneById: 'ann', doneBy: 'Ann', workerId: 'ann', worker: 'Ann', by: 'ann', flow: { slot: 'service-lunch', kind: 'service', status: 'complete', checked: checks, note: '', verifiedBy: '', verifiedAt: 0 } };
    await p.context().close();
    p = await L.open(b, '#/cleaning', { who: 'ann', wait: 1000, clock: MON, init: pickedGrill, extra: loaded([['pd-grill-01'], ['c03']], { [key('cleaningDone', '2026-11-30_' + id('c03') + '__service-lunch')]: done }) });
    await listed(p); await L.waitFor(p, sel => !!document.querySelector(sel), row('c03'));
    ok(await floors() === '1 recorded', 'record each: once recorded, the heading says how many are recorded (' + await floors() + ')');
    ok(/1 of 1 recorded; record each service$/.test(await meta(p, 'c03')), 'record each: once recorded, the row says how many in words (' + await meta(p, 'c03') + ')');
  });

  // a heading's count holds its width through a tick (15 Dec 2026, the Cleaning council's K2): with the kitchen's own
  // Barlow, "0 of 2" and "2 of 2" were different widths, so at Extra large text a long heading wrapped and unwrapped
  // on a tick and every row under it moved. The fonts are the council's local copies, so no network is needed.
  await step('a heading count keeps its width through a tick at Extra large text', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole) });
    await listed(p); await day(p);
    const font = require('fs').readFileSync(require('path').join(__dirname, '../docs/cleaning-chef-options/fonts/barlow.woff2')).toString('base64');
    await p.addStyleTag({ content: "@font-face{font-family:'Barlow';font-weight:400;src:url(data:font/woff2;base64," + font + ") format('woff2')}" });
    ok(await p.evaluate(async () => (await document.fonts.load('400 16px Barlow')).length > 0), 'count width: the kitchen\'s Barlow is loaded');
    await p.evaluate(() => document.documentElement.setAttribute('data-text', 'xlarge'));
    for (const k of ['pans', 'hl']) if (!(await isOpen(p, k))) await toggle(p, k);
    // every count, said as it is now and as it will be once every job is done: the done number is changed in place
    const sameDone = () => p.$$eval('.cln-body .cln-group-count', es => es.filter(e => e.offsetParent).map(e => {
      const was = e.textContent, m = /^(\d+)( of |\/)(\d+)/.exec(was);
      if (!m) return { was, same: true };
      const before = e.getBoundingClientRect().width, done = e.firstElementChild || e.firstChild, had = done.textContent;
      done.textContent = e.firstElementChild ? m[3] : had.replace(m[1], m[3]);
      const after = e.getBoundingClientRect().width; done.textContent = had;
      return { was, before, after, same: Math.abs(before - after) < 0.5 };
    }));
    const say = list => list.map(w => w.was + (w.same ? '' : ' ' + w.before.toFixed(1) + '>' + w.after.toFixed(1))).join(', ');
    const widths = await sameDone();
    ok(widths.length >= 4 && widths.every(w => w.same), 'count width: every heading count is as wide done as not done (' + say(widths) + ')');
    const plain = await p.$eval('.cln-own-clean .nb-hd .cln-group-count', e => { const w = e.getBoundingClientRect().width, c = document.createElement('span'); c.className = 'cln-group-count'; c.textContent = e.textContent; e.parentNode.appendChild(c); const n = c.getBoundingClientRect().width; c.remove(); return w - n; });
    ok(Math.abs(plain) < 6, 'count width: the count takes no more room than its own words, so the heading keeps its room (' + plain.toFixed(1) + ' px)');
    // and a real tick: the section clean heading and the row under it stay where they were
    const hd = '.cln-own-clean .nb-hd', first = '.cln-own-clean ' + row('sc-grill-02');
    const place = () => p.evaluate(([hd, first]) => ({ count: document.querySelector(hd + ' .cln-group-count').getBoundingClientRect().width, top: document.querySelector(first).getBoundingClientRect().top + scrollY, text: document.querySelector(hd + ' .cln-group-count').textContent }), [hd, first]);
    const before = await place();
    await p.click('.cln-own-clean [data-cln="flow-quick"][data-id="' + id('sc-grill-01') + '"]');
    await L.waitFor(p, ([hd, was]) => (document.querySelector(hd + ' .cln-group-count') || {}).textContent !== was && !LK_PREP.unsent(), [hd, before.text]);
    const after = await place();
    ok(Math.abs(before.count - after.count) < 0.5 && Math.abs(before.top - after.top) < 0.5, 'count width: a tick at Extra large leaves the count and the next row still (' + before.text + ' ' + before.count.toFixed(1) + ' px, ' + after.text + ' ' + after.count.toFixed(1) + ' px; row moved ' + (after.top - before.top).toFixed(1) + ' px)');
    // 9 of 10 to 10 of 10: the done number keeps room for the total's two digits
    await p.context().close();
    const shared = ['c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11'].map(c => [c]);
    p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, wait: 1000, clock: MON, init: pickedGrill, extra: loaded(whole.concat(shared)) });
    await listed(p); await day(p);
    await p.addStyleTag({ content: "@font-face{font-family:'Barlow';font-weight:400;src:url(data:font/woff2;base64," + font + ") format('woff2')}" });
    await p.evaluate(async () => { await document.fonts.load('400 16px Barlow'); document.documentElement.setAttribute('data-text', 'xlarge'); });
    const tens = await sameDone(), ten = tens.filter(w => /of \d\d/.test(w.was));
    ok(ten.length >= 1 && tens.every(w => w.same), 'count width: a list of ten or more is as wide at all done (' + say(ten) + ')');
  });

  // the chef's line about jobs recorded each time says it as the cook's page does (chef first, plain words, 15 Dec 2026)
  await step('a chef reads the record each line in the same words as a cook', async () => {
    p = await L.open(b, '#/cleaning', { who: 'sam', wait: 1000, clock: MON, extra: loaded([['c01'], ['c03']]) });
    await listed(p);
    const said = await p.locator('.cln-coverage').innerText();
    ok(/^Jobs after each service, prep or use: record each one\. The count only knows the ones recorded\./.test(said) && !/count each time/.test(said), 'chef: the line says record each one, the cook\'s words (' + said + ')');
  });

  await step('a chef sees the section jobs in General cleaning', async () => {
    p = await L.open(b, '#/cleaning', { who: 'sam', wait: 1000, clock: MON, extra: loaded([['c01'], ['pd-grill-01'], ['sc-grill-01', 'grill'], ['sc-hot-01', 'hl']]) });
    await listed(p);
    const groups = await p.$$eval('[data-cln="group"]', es => es.map(e => e.getAttribute('data-group')).join(','));
    ok(groups === 'general,grill', 'chef: the five work groups are unchanged; section jobs sit in General cleaning (' + groups + ')');
    await p.click('[data-cln="group"][data-group="general"]');
    ok(await p.locator('[data-cln-group="general"] ' + row('sc-grill-01')).count() === 1 && /^Every Monday · Grill · Grill · /.test(await meta(p, 'sc-grill-01')), 'chef: the row says how often, the area and its section');
    await p.locator('[data-cln="setup"]').first().click();
    await p.fill('#cln-repeat-search', 'drawers');
    await p.click('[data-cln="edit"][data-id="' + id('sc-grill-01') + '"]');
    ok(await p.inputValue('#cln-section') === 'grill' && await p.locator('[data-cln="dow"][aria-pressed="true"], .cln-repeat [aria-pressed="true"]').count() === 1, 'chef: a loaded job opens in the same editor, with its section and its day');
  });

  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
