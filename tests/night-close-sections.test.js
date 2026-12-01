// Every section packs down (head chef, 1 Dec 2026): a fourth numbered list for Fryers, salads and dessert, each section's
// own nightly jobs under Pack down and the jobs that come round under Cleaning, the floor job at the station that owns
// it, and a station with no numbered list still waits on an unlinked one. All fixtures are synthetic.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const day = '2026-11-30', clock = Date.parse(day + 'T21:01:00+10:00'); // a Monday, a minute after the close time
const key = name => 'kitchens/' + L.PIN + '/' + name;
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'sd', name: 'Salads and dessert' }, { id: 'pass', name: 'Pass' }];
const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
const base = { from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam', prev: '', next: '' };
function task(code, section, change) {
  const job = JSON.parse(JSON.stringify(all.find(t => t.plan.template === code)));
  const name = section ? sections.find(s => s.id === section).name : '';
  return Object.assign(job, { section: section || '', sectionName: name, shared: !section, root: code }, base, change || {});
}
// a step from the fourth list, the way it is saved: shared, its group read from its template id
const fry = { text: 'Skim and wipe down the fryers', area: 'Fryers, salads and dessert', section: '', sectionName: '', shared: true,
  dows: [0, 1, 2, 3, 4, 5, 6], guide: '', root: 'pd-fry-01', ...base,
  plan: { template: 'pd-fry-01', method: 'Skim the fryers.', responsibility: 'Fryers, salads and dessert', checks: [], timing: 'close', verification: false, verifiers: [], review: '' } };
function programme(extra) {
  const x = {
    [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections, nightCloseTime: '21:00' },
    [key('cleaningTasks/pd-grill-01')]: task('pd-grill-01'),
    [key('cleaningTasks/sc-grill-01')]: task('sc-grill-01', 'grill'),
    [key('cleaningTasks/pd-fry-01')]: fry,
    [key('cleaningTasks/sc-fry-01')]: task('sc-fry-01', 'sd'),
    [key('cleaningTasks/sc-fry-02')]: task('sc-fry-02', 'sd'),
    [key('cleaningTasks/c20')]: task('c20', 'pass'),
    [key('cleaningTasks/c15')]: task('c15', 'pass'),
    // option A: the floor job once a night, at its section's pack down
    [key('cleaningTasks/c03')]: task('c03', 'pass', { plan: { ...all.find(t => t.plan.template === 'c03').plan, timing: 'close' } })
  };
  return Object.assign(x, extra || {});
}
async function station(b, sec, extra) {
  const name = sections.find(s => s.id === sec).name;
  const p = await L.open(b, '#/', { who: 'ann', clock, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec },
    init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec, name, self: true, at: clock }))});`, extra: programme(extra) });
  await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'));
  await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent));
  return p;
}
// Cleaning by day (head chef, 1 Dec 2026): the station's Cleaning page by day, from the same lists as Night close.
async function dayPage(b, sec, extra) {
  const name = sections.find(s => s.id === sec).name;
  // 14:00 the same Monday: after the close time the book opens the station on Night close itself
  const p = await L.open(b, '#/cleaning', { who: 'ann', clock: Date.parse(day + 'T14:00:00+10:00'), deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec },
    init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec, name, self: true, at: clock }))});`, extra: programme(extra) });
  await L.waitFor(p, () => !!document.querySelector('.cln-station .cln-mine-title') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
  const said = await p.evaluate(() => ({ pack: [...document.querySelectorAll('.cln-mine .cln-row')].map(r => r.dataset.id).join(','),
    clean: [...document.querySelectorAll('.cln-own-clean .cln-row')].map(r => r.dataset.id).join(','), lines: [...document.querySelectorAll('.cln-line-name')].map(e => e.textContent).join('|') }));
  await p.context().close();
  return said;
}
async function step(p, i) {
  await p.click('[data-night-step="' + i + '"]');
  const label = i ? 'Cleaning' : 'Pack down';
  await L.waitFor(p, l => !!document.querySelector('[data-night-book] .cln-page[aria-label="' + l + '"] .hint'), label);
  return p.evaluate(() => ({ rows: [...document.querySelectorAll('[data-night-book] .cln-row')].map(r => r.dataset.id).join(','),
    label: document.querySelector('[data-night-book] .cln-page .hint').textContent, state: document.querySelector('[aria-current="step"] small').textContent }));
}
(async () => {
  const b = await L.start();
  try {
    let p = await station(b, 'sd');
    let pack = await step(p, 0), clean = await step(p, 1);
    ok(pack.rows === 'pd-fry-01' && clean.rows === 'sc-fry-02', 'fourth list: Fryers, salads and dessert packs down its own numbered steps; its Monday job is Cleaning (' + pack.rows + ' | ' + clean.rows + ')');
    await p.context().close();
    let page = await dayPage(b, 'sd');
    ok(page.pack === pack.rows && page.clean === clean.rows, 'same lists: the Salads and dessert screen by day shows Night close\'s Pack down and its section clean (' + page.pack + ' | ' + page.clean + ')');

    p = await station(b, 'pass');
    pack = await step(p, 0); clean = await step(p, 1);
    ok(pack.rows === 'c20,c03' && clean.rows === 'c15', 'every section: Pass packs down its nightly jobs with the floor job last, and its Mon, Wed, Fri job is Cleaning (' + pack.rows + ' | ' + clean.rows + ')');
    await p.context().close();
    page = await dayPage(b, 'pass');
    ok(page.pack === pack.rows && page.clean === clean.rows, 'same lists: the Pass screen by day shows Night close\'s Pack down, floor job last, and its section clean (' + page.pack + ' | ' + page.clean + ')');

    p = await station(b, 'grill');
    pack = await step(p, 0); clean = await step(p, 1);
    ok(pack.rows === 'pd-grill-01' && clean.rows === 'sc-grill-01', 'linked list unchanged: Grill keeps its numbered steps and its Monday job (' + pack.rows + ' | ' + clean.rows + ')');
    await p.context().close();
    page = await dayPage(b, 'grill');
    ok(page.pack === pack.rows && page.clean === clean.rows && page.lines === 'Salads and dessert|Pass', 'same lists: the Grill screen by day matches Night close, and each other section is one line (' + page.lines + ')');

    // a numbered list with no section link: a station with no numbered list of its own still waits, even with nightly jobs
    const unlinked = { [key('cleaningTasks/pd-hot-01')]: task('pd-hot-01') };
    p = await station(b, 'pass', unlinked);
    pack = await step(p, 0);
    ok(/section link/.test(pack.label) && pack.state === 'Needs a link', 'link safety: Pass waits on the unlinked Hot larder list instead of finishing, and its tab says so (' + pack.label + ')');
    await p.context().close();
    page = await dayPage(b, 'pass', unlinked);
    ok(page.pack === 'c20,c03' && page.lines === 'Grill|Salads and dessert|Hot larder: pack down', 'link safety by day: the unlinked list is a line of its own under its list name, not in Pass\'s Pack down (' + page.lines + ')');
    p = await station(b, 'grill', unlinked);
    pack = await step(p, 0);
    ok(!/section link/.test(pack.label) && pack.rows === 'pd-grill-01', 'link safety: a station with its own numbered list is not held by another list (' + pack.label + ')');
    await p.context().close();

    // the chef's grouped Cleaning view knows the fourth list, and says how often the floor job runs now
    p = await L.open(b, '#/cleaning', { who: 'sam', clock, extra: programme() });
    await L.waitFor(p, () => !!document.querySelector('.cln-work-groups [data-cln-group]'));
    const chef = await p.evaluate(() => ({
      groups: [...document.querySelectorAll('.cln-work-groups [data-cln-group]')].map(g => g.dataset.clnGroup).join(','),
      fry: (document.querySelector('[data-cln-group="fry"]') || {}).textContent || '',
      floor: (document.querySelector('[data-cln-group="floor"]') || {}).textContent || '',
      hint: [...document.querySelectorAll('#main p.hint')].map(x => x.textContent).find(t => /^Pack down:/.test(t)) || ''
    }));
    ok(chef.groups === 'general,grill,fry,floor' && /Fryers, salads and dessert/.test(chef.fry), 'chef view: the fourth list is its own fold, not General cleaning (' + chef.groups + ')');
    ok(/end of night/.test(chef.floor) && !/each service/.test(chef.floor), 'chef view: a once-a-night floor job does not say each service (' + chef.floor.trim().slice(0, 80) + ')');
    ok(chef.hint === 'Pack down: Grill, Fryers, salads and dessert. Finish overhead shelves and frames before the final floor clean.', 'chef view: the Pack down line names the lists that are there (' + chef.hint + ')');
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
