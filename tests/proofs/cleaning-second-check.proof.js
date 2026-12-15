// Proof (15 Dec 2026): the head chef's word for the Pass check is Second check (chef first, plain words,
// docs/chef-first.md). Cleaning, Night close, Records and the Cleaning how-to said "Awaiting Pass check", "Verify Pass
// check" and "Pass checker"; they now say "Awaiting second check", "Confirm second check" and "second checker".
// cd tests && npm run prove -- cleaning-second-check
const schedule = require('../../js/cleaning-schedule');
module.exports = {
  title: 'Cleaning: the Pass check is the Second check',
  asked: 'Use "Second check" for the Pass check.',
  async run(P) {
    const { L, b } = P;
    const day = L.ymd(new Date(L.NOW)), kitchen = 'kitchens/' + L.PIN + '/';
    const task = id => ({ ...schedule.drafts().find(v => v.plan.template === id), sectionName: '', root: id, prev: '', next: '',
      from: L.NOW - 86400000, until: 253402178400000, at: L.NOW - 2 * 86400000, by: 'sam' });
    const food = task('c11'); food.plan.verifiers = ['sam'];
    const extra = {
      [kitchen + 'cleaningTasks/c01']: task('c01'),
      [kitchen + 'cleaningTasks/c11']: food,
      [kitchen + 'cleaningDone/' + day + '_c11__start']: { day, task: 'c11', done: false, version: 1, by: 'ann',
        doneAt: L.NOW - 30000, doneById: 'ann', doneBy: 'Ann', workerId: 'ann', worker: 'Ann',
        flow: { slot: 'start', kind: 'start', status: 'awaiting', checked: food.plan.checks, note: '', verifiedBy: '', verifiedAt: 0 } }
    };
    const p = await L.open(b, '#/cleaning', { who: 'sam', extra, width: 390, height: 844, wait: 1000 });
    await L.waitFor(p, () => !!document.querySelector('.cln-attention'), null, 8000);
    await P.step('Sam, the head chef, opens Cleaning: Ann has ticked the food labels, waiting for his check', p);
    await P.check('Needs attention says "1 awaiting second check"', async () => /1 awaiting second check/.test(await p.locator('.cln-attention').innerText()));
    await p.locator('[data-cln="group"][data-group="general"]').click();
    await p.locator('.cln-task-detail[data-id="c11"]').click();
    const panel = p.locator('.cln-plan-row[data-id="c11"] .cln-occurrence').first();
    await panel.locator('[data-cln="flow-verify"]').waitFor({ state: 'visible' });
    await panel.locator('[data-cln="flow-verify"]').scrollIntoViewIfNeeded();
    await P.step('He opens Cover and label all food', p);
    await P.check('The job says "Awaiting second check"', async () => /Awaiting second check/.test(await p.locator('.cln-plan-row[data-id="c11"]').innerText()));
    await P.check('His button says "Confirm second check"', async () => (await panel.locator('[data-cln="flow-verify"]').innerText()).trim() === 'Confirm second check');
    await panel.locator('[data-cln="flow-verify"]').click();
    await L.waitFor(p, () => Array.from(document.querySelectorAll('.cln-occurrence .lk-stamp, .p-toast')).some(e => /Second check saved for/.test(e.textContent)), null, 8000).catch(() => {});
    await P.step('He taps it', p);
    await P.check('It says "Second check saved for ..."', async () => /Second check saved for/.test(await p.locator('body').innerText()));
    await P.check('No "Pass check" on the page, no sideways scroll and no page errors', async () => !/Pass check/.test(await p.locator('body').innerText()) && !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
