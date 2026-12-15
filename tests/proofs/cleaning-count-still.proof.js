// Proof (15 Dec 2026): on a cook's phone at Extra large text, a Cleaning heading's count changed width on a tick
// ("0 of 2" is wider than "1 of 2" in the kitchen's Barlow), so a long heading could wrap or unwrap and every row
// under it moved. The count now uses digits of one width, and the done number keeps room for the total's digits.
// The fonts are the council's local copies (docs/cleaning-chef-options/fonts), so the widths are the phone's.
// cd tests && npm run prove -- cleaning-count-still
const fs = require('fs'), path = require('path');
const schedule = require('../../js/cleaning-schedule');
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const OPEN = 253402178400000, DAY = 86400000;
const id = code => 'clean-template-' + code;
const all = () => schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
const JOBS = [['pd-grill-01'], ['pd-grill-04'], ['sc-grill-01', 'grill'], ['sc-grill-02', 'grill'], ['c01'], ['c02'], ['c04'], ['c05']];
function extra(L) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  out[k('sections', 'grill')] = { name: 'Grill', uses: 5, hidden: false };
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }] };
  JOBS.forEach(([code, sec]) => {
    const d = all().find(t => t.plan.template === code);
    out[k('cleaningTasks', id(code))] = { ...d, section: sec || '', sectionName: sec ? 'Grill' : '', shared: !sec, root: id(code), prev: '', next: '', from: Date.parse('2026-11-01T00:00:00+10:00'), until: OPEN, at: MON - 20 * DAY, by: 'sam' };
  });
  return out;
}
const pickedGrill = () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: 'grill', name: 'Grill', self: true, at: Date.now() })); };
const font = name => fs.readFileSync(path.join(__dirname, '../../docs/cleaning-chef-options/fonts', name)).toString('base64');
const HD = '.cln-own-clean .nb-hd';
// each visible count, as wide now as with every job done? The done number is changed in place, then put back
const doneWidths = p => p.$$eval('.cln-body .cln-group-count', es => es.filter(e => e.offsetParent).map(e => {
  const was = e.textContent, m = /^(\d+)( of |\/)(\d+)/.exec(was);
  if (!m) return true;
  const before = e.getBoundingClientRect().width, done = e.firstElementChild || e.firstChild, had = done.textContent;
  done.textContent = e.firstElementChild ? m[3] : had.replace(m[1], m[3]);
  const after = e.getBoundingClientRect().width; done.textContent = had;
  return Math.abs(before - after) < 0.5;
}));
const place = p => p.evaluate(hd => ({ count: document.querySelector(hd + ' .cln-group-count').getBoundingClientRect().width, text: document.querySelector(hd + ' .cln-group-count').textContent, top: document.querySelector('.cln-own-clean .cln-row:last-child').getBoundingClientRect().top + scrollY }), HD);

module.exports = {
  title: 'Cleaning: a heading\'s count holds still through a tick',
  asked: 'At Extra large text, ticking a Cleaning job no longer changes the width of its heading\'s count, so the heading does not rewrap and the rows under it stay put.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, height: 844, wait: 1000, clock: MON, init: pickedGrill, extra: extra(L) });
    await L.waitFor(p, sel => !!document.querySelector(sel), HD, 8000);
    await p.addStyleTag({ content: "@font-face{font-family:'Barlow';font-weight:400;src:url(data:font/woff2;base64," + font('barlow.woff2') + ") format('woff2')}"
      + "@font-face{font-family:'Barlow';font-weight:600;src:url(data:font/woff2;base64," + font('barlow-600.woff2') + ") format('woff2')}"
      + "@font-face{font-family:'Barlow';font-weight:700;src:url(data:font/woff2;base64," + font('barlow-700.woff2') + ") format('woff2')}"
      // only for the pictures: a dashed box round each count shows its width
      + ".cln-group-count{outline:1px dashed #b3261e;outline-offset:1px}" });
    await p.evaluate(async () => { await document.fonts.load('400 16px Barlow'); document.documentElement.setAttribute('data-text', 'xlarge'); });
    await p.evaluate(hd => document.querySelector(hd).scrollIntoView({ block: 'center' }), HD);
    await L.settle(p, 300);
    const before = await place(p);
    await P.step('Ann on Grill, Monday 14:00, her phone at Extra large text. Each count has a dashed box to show its width', p);
    await P.check('Every count on the screen is as wide as it will be with every job done', async () => (await doneWidths(p)).every(Boolean));
    await P.step('She ticks the first Grill: section clean job', p, async () => {
      await p.click('.cln-own-clean [data-cln="flow-quick"][data-id="' + id('sc-grill-01') + '"]');
      await L.waitFor(p, ([hd, was]) => document.querySelector(hd + ' .cln-group-count').textContent !== was && !LK_PREP.unsent(), [HD, before.text]);
      await L.settle(p, 300);
    });
    const after = await place(p);
    await P.check('After the tick the heading\'s count is the same width as before', async () => Math.abs(before.count - after.count) < 0.5);
    await P.check('The last row under the heading has not moved', async () => Math.abs(before.top - after.top) < 0.5);
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
