// Proof (15 Dec 2026): Item evidence is Where items came from again (owner, chef first: plain words). The admin page
// keeps its id, so saved pages and links work; its name in Find, Settings and the button on Match item names changes,
// and it says "Was Item evidence." until the end of 2026. The stand-in, no real data.
// cd tests && npm run prove -- where-items-came-from
module.exports = {
  title: 'Item evidence is Where items came from again',
  asked: 'Yes to the recommendation: rename the admin page Item evidence to Where items came from.',
  async run(P) {
    const { L, b } = P;
    for (const width of [1280, 390]) {
      const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: width === 390 ? 844 : 900, wait: 1800 });
      await L.adminTab(p, 'references'); await L.settle(p, 500);
      await P.step(width + ' px: the owner opens Prep, Match item names', p, null, { full: true });
      await P.check(width + ' px: the button to the page says "Where items came from"', async () => (await p.locator('[data-ai="page"][data-value="analysis"]').innerText()).trim() === 'Where items came from');
      await P.check(width + ' px: no "Item evidence" on Match item names', async () => !/Item evidence/.test(await L.txt(p, '.ai-workspace')));
      await p.click('[data-ai="page"][data-value="analysis"]'); await L.settle(p, 600); await p.evaluate(() => window.scrollTo(0, 0));
      await P.step(width + ' px: the owner taps it', p);
      await P.check(width + ' px: the page opens, Match item names lit, and says "Was Item evidence."', async () => await p.evaluate(() => LK_PREP.state.atab) === 'analysis' &&
        await p.locator('[data-t="references"][aria-pressed="true"]').count() === 1 && /Was Item evidence\./.test(await p.locator('.ad-intro').innerText()));
      await P.check(width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
