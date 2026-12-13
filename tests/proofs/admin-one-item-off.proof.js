// Proof (13 Dec 2026): One item comes off Reports. The head chef chose it on 3 Dec 2026 (pull request 1011, rebuilt
// from main). Reports keeps six tabs; One item stays as Item evidence behind Match item names, Explore evidence, in
// Prep. A renamed page says its old name after its line until the end of 2026. The stand-in, no real data.
// cd tests && npm run prove -- admin-one-item-off
const tabs = p => p.locator('.a-tab').evaluateAll(n => n.map(e => e.getAttribute('data-t')));
module.exports = {
  title: 'One item comes off Reports, and renamed admin pages say their old name for now',
  asked: 'Take one out has my permission: One item comes off Reports (3 Dec 2026). Rebuild it fresh from main (13 Dec 2026).',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/admin', { admin: true, adminPage: 'insights', width: 1280, wait: 1800 });
    await P.step('The head chef opens Admin, Reports on a 1280 laptop', p, async () => { await p.click('[data-g="reports"]'); await L.settle(p, 400); });
    await P.check('Reports has six tabs: Prep list, Food safety, Wastage, Transfers, By person, Suggestions; no One item', async () =>
      JSON.stringify(await tabs(p)) === JSON.stringify(['insights', 'records', 'waste', 'transfers', 'team', 'learning']));
    await P.check('Prep list says its old name after its line: Was Insights.', async () => /Was Insights\.$/.test((await p.locator('.ad-intro').innerText()).trim()));
    await P.step('Prep, Match item names', p, async () => { await L.adminTab(p, 'references'); await L.settle(p, 400); });
    await P.check('Match item names still has Explore evidence', () => p.evaluate(() => !!document.querySelector('[data-ai="page"][data-value="analysis"]')));
    await P.step('The head chef taps Explore evidence: Item evidence, in Prep', p, async () => { await p.click('[data-ai="page"][data-value="analysis"]'); await L.settle(p, 600); await p.evaluate(() => window.scrollTo(0, 0)); });
    await P.check('Item evidence opens in Prep with Match item names lit, and says it was One item', async () =>
      await p.evaluate(() => LK_PREP.state.atab) === 'analysis' && await p.locator('[data-g="prep"][aria-current="page"]').count() === 1 &&
      await p.locator('[data-t="references"][aria-pressed="true"]').count() === 1 && /Was One item\./.test(await p.locator('.ad-intro').innerText()));
    await P.check('No sideways scroll and no page errors at 1280', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/admin', { admin: true, adminPage: 'insights', width: 390, wait: 1800 });
    await P.step('Reports on a 390 phone', p, async () => { await p.click('[data-g="reports"]'); await L.settle(p, 400); await p.evaluate(() => window.scrollTo(0, 0)); });
    await P.check('Six tabs on the phone too, and the old name does not push the page sideways', async () =>
      (await tabs(p)).length === 6 && !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
