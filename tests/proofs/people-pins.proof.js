// Proof (15 Dec 2026): People says who has set a PIN (chef first, sensible defaults, docs/chef-first.md). A new person
// may set a PIN for 7 days; People did not say who had set one or when that time ended, so a roster uploaded early ran
// out unseen. The head chef's rows now say "No PIN yet" with the day and time, or that the time ran out and Reset PIN
// fixes it, with a No PIN yet filter.
// cd tests && npm run prove -- people-pins
module.exports = {
  title: 'People: who has set a PIN',
  asked: 'People does not say who has set a PIN or when a new person\'s 7 days end (the recommended next step).',
  async run(P) {
    const { L, b } = P;
    const k = p => ['kitchens', L.PIN].concat(p).join('/');
    const people = [
      { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
      { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
      { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true },
      { id: 'cy', name: 'Cy', role: 'staff', add: true, tick: true, del: false, active: true }
    ];
    const extra = {
      [k(['config', 'main'])]: { people, sousIds: ['sam'], showBadges: true, staffSee: { cleaning: true }, pinOpen: { bo: L.NOW + 3 * 86400000, cy: L.NOW - 86400000 } },
      [k(['pinset', 'bo'])]: undefined, [k(['staffpins', 'bo'])]: undefined
    };
    const p = await L.open(b, '#/admin', { admin: true, extra, width: 390, height: 844, wait: 1800 });
    await L.adminTab(p, 'people');
    await L.waitFor(p, () => !!document.querySelector('.pp-pin-st'), null, 8000).catch(() => {});
    await p.evaluate(() => document.querySelector('.pp-row[data-pid="bo"]').scrollIntoView({ block: 'center' }));
    await P.step('The head chef opens People. Bo was added three days ago, Cy eight days ago; neither has picked their name yet', p);
    await P.check('Bo says "No PIN yet. Can set one until" a day and a time', async () => /^No PIN yet\. Can set one until .+, \d\d:\d\d$/.test((await p.locator('.pp-row[data-pid="bo"] .pp-pin-st').innerText()).trim()));
    await P.check('Cy says the time ran out and Reset PIN fixes it', async () => /The time to set one ran out: Reset PIN with them there/.test(await p.locator('.pp-row[data-pid="cy"]').innerText()));
    await P.check('Ann and Sam, who have a PIN, have no extra line', async () => await p.locator('.pp-row[data-pid="ann"] .pp-pin-st, .pp-row[data-pid="sam"] .pp-pin-st').count() === 0);
    await p.evaluate(() => document.querySelector('[data-p="lv-f"][data-lv="people"][data-v="nopin"]').click());
    await L.settle(p, 300);
    await p.locator('[data-lv="people"]').first().scrollIntoViewIfNeeded();
    await P.step('He taps the No PIN yet filter', p);
    await P.check('It lists Bo and Cy only', async () => (await p.$$eval('.pp-row[data-pid]', r => r.map(x => x.getAttribute('data-pid')).sort().join(','))) === 'bo,cy');
    await p.evaluate(() => document.querySelector('[data-p="a-person-open"][data-id="cy"]').click());
    await L.settle(p, 400);
    await p.evaluate(() => { const e = document.querySelector('#pp-editor .pp-pin-note'); if (e) e.scrollIntoView({ block: 'center' }); });
    await P.step('He opens Cy', p);
    await P.check('Cy\'s page says when the time ended and what Reset PIN does', async () => /Their time to set one ended .+\. Reset PIN lets them set one in the next 30 minutes\./.test(await p.locator('#pp-editor').innerText()));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
