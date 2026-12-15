// Proof (15 Dec 2026): Cleaning design M, chosen by the owner from the third Cleaning council
// (docs/cleaning-name-look-options/brief.md). A cook whose section leads has no count in the header: Checked and Refresh
// sit there and each list counts beside its heading, so a cook from another section at a section screen no longer reads
// that screen's count over their own. A section clean waiting under Pack down is named beside the section's name. Small
// lines show in full. Rows say "0 of 2 recorded", not "0/2". The chef's Today counts each group line one way.
// cd tests && npm run prove -- cleaning-design-m
const schedule = require('../../js/cleaning-schedule');
const WED = Date.parse('2026-12-02T04:00:00Z'), DAY = 86400000, OPEN = 253402178400000;   // Wednesday 2 December 2026, 14:00 in the kitchen
const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fry', 'Fryers, salads and dessert'], ['hot', 'Hot larder']];
function extra(L) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts()).forEach(d => {
    const id = 'clean-template-' + d.plan.template, g = schedule.sectionGroupOf(d), sec = SECS.find(s => s[0] === g);
    out[k('cleaningTasks', id)] = { ...d, shared: !sec, section: sec ? sec[0] : '', sectionName: sec ? sec[1] : '', root: id, prev: '', next: '', from: Date.parse('2026-11-01T00:00:00+10:00'), until: OPEN, at: WED - 20 * DAY, by: 'sam' };
  });
  SECS.forEach(([id, name]) => { out[k('sections', id)] = { name, uses: 5, hidden: false }; });
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], kitSecs: SECS.map(([id, name]) => ({ id, name })) };
  return out;
}
const pick = sec => new Function("const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: '" + sec + "', name: '" + sec + "', self: true, at: Date.now() }));");
async function open(P, o) {
  const { L, b } = P;
  const p = await L.open(b, '#/cleaning', { width: 390, height: 844, wait: 1000, extra: extra(L), ...o });
  await L.waitFor(p, () => { const pg = document.querySelector('.cln-page'); return !!pg && !/Loading cleaning/.test(pg.textContent) && !!document.querySelector('.cln-row, .cln-fold-toggle'); }, null, 10000);
  await L.settle(p, 400);
  return p;
}
const header = p => p.$eval('.cln-book > .nb-ph', h => ({ count: !!h.querySelector('.cln-count'), read: !!h.querySelector('.cln-readline [data-cln="refresh"]'), text: h.innerText.replace(/\s+/g, ' ').trim() }));
module.exports = {
  title: 'Cleaning design M: counts beside their lists, small lines in full',
  asked: 'Build the recommended Cleaning design M: no count in a cook\'s header, each count beside its list, small lines in full, honest words for jobs recorded each time, and the chef\'s Today counting one way.',
  async run(P) {
    const { L } = P;
    let p = await open(P, { who: 'ann', clock: WED, init: pick('grill') });
    await P.step('Ann on Grill, Wednesday 14:00, her phone', p);
    const h = await header(p);
    await P.check('The header has no count; Checked and Refresh sit in it', async () => !h.count && h.read);
    await P.check('No small line under a job is cut short', async () => (await p.$$eval('.cln-row .nb-meta', es => es.filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).length)) === 0);
    await P.check('The food labels job says "0 of 2 recorded", not "0/2"', async () => /0 of 2 recorded; record each prep/.test(await p.$eval('.cln-page', e => e.innerText)) && !/\b\d+\/\d+ recorded/.test(await p.$eval('.cln-page', e => e.innerText)));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await open(P, { who: 'ann', clock: WED - DAY, init: pick('hot') });
    await P.step('Ann on Hot larder, Tuesday: a section clean is due as well as Pack down', p);
    await P.check('Beside the section\'s name: "Your section today · section clean 0 of 2"', async () => (await p.$eval('.cln-mine-title small', e => e.textContent)) === 'Your section today · section clean 0 of 2');
    await p.context().close();

    p = await open(P, { who: 'ann', width: 1920, height: 1080, clock: WED - 2 * DAY, init: pick('hot'), touch: true, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' } });
    await P.step('The Grill section screen, Monday: Ann signed in, on Hot larder today', p);
    const s = await header(p);
    await P.check('No count of the Grill screen in the header over Ann\'s own; her band says whose ticks these are', async () => !s.count && /^You: Hot larder, pack down \d+ of \d+/.test(await p.$eval('.cln-you', e => e.innerText.trim())));
    await P.check('No sideways scroll and no page errors on the section screen', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await open(P, { who: 'sam', clock: WED });
    await P.step('Sam, head chef, Today on his phone', p);
    const lines = await p.$$eval('[data-cln="group"]', es => es.map(e => [e.querySelector('strong').textContent, e.querySelector('.cln-fold-count').textContent.trim(), e.querySelector('small').textContent]));
    await P.check('Every group line counts one way: "n left", or "Record each" for the floor clean', async () => lines.every(([, n]) => /^\d+ left$|^Record each$|^\d+ recorded$/.test(n)) && lines.some(([, n]) => n === 'Record each'));
    await P.check('No "0/0 done so far", and no "28 jobs" beside "0/27"', async () => !lines.some(([, n, s]) => /\d+\/\d+ done so far|\bjobs?$/.test(s + ' ' + n)));
    await P.check('His orange 0/50 and the first-date notice stay where they were', async () => /^0\/\d+/.test(await p.$eval('.cln-progress', e => e.textContent.trim())) && (await p.locator('.cln-first-date').count()) === 1);
    await p.context().close();
  }
};
