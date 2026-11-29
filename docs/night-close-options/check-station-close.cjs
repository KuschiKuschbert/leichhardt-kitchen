// Exercise the assembled, offline design with real Chrome and fictional station records.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { start } = require('../../tests/lib');

const story = pathToFileURL(path.join(__dirname, 'transition.html')).href;
const sizes = [[390, 844], [768, 1024], [1280, 900], [1920, 1080]];

function control(page, kind, action, extra = '') {
  return page.locator(`[data-${kind}="${action}"]${extra}:visible`).first();
}

async function trip(page, book) {
  await control(page, 'station', 'books').click();
  await control(page, 'station', 'open-book', `[data-book="${book}"]`).click();
}

async function unlock(page, cook) {
  await control(page, 'station', 'unlock').click();
  await control(page, 'station', 'choose-person', `[data-person="${cook}"]`).click();
  await control(page, 'station', 'confirm-pin').click();
}

async function stationStep(page, step) {
  const panel = page.locator(`.nc-notebook .nw-work[data-nw-step="${step}"][data-nw-section="Grill"]`);
  await panel.waitFor();
  assert.equal(await page.locator('.nt-kitchen [data-act="back-service"]:visible, .nt-kitchen [data-night="defer"]:visible, .nt-kitchen [data-night="page"][data-target="home"]:visible').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'screen fits horizontally');
}

async function checkViewport(page, width) {
  if (width !== 1920) await page.locator('[data-night-scenario]').selectOption('shared-prep');
  await control(page, 'night', 'play').click();
  await stationStep(page, 0);
  assert.equal(await page.locator('.nc-notebook [data-act="step"]:visible').count(), 5);
  await control(page, 'act', 'step', '[data-val="1"]').click();
  await stationStep(page, 1);
  for (const book of ['orders', 'waste', 'prep', 'clean']) {
    await trip(page, book);
    await page.locator(book === 'prep' ? '.ns-prep' : '.nw-work').waitFor();
    assert.equal(await page.locator('.nt-kitchen .ns-tab:visible, .nt-kitchen [data-night="page"][data-target="home"]:visible').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${book} fits horizontally`);
    await control(page, 'station', 'return').click();
    await stationStep(page, 1);
  }
  await trip(page, 'orders');
  await control(page, 'night', 'trip-idle').click();
  await stationStep(page, 1);
  await page.reload();
  await stationStep(page, 1);
  console.log(`Passed ${width}px station takeover, four trips, idle return and reload.`);
}

async function checkInterruptedEntry(page) {
  await page.locator('[data-night-scenario]').selectOption('shared-prep');
  await control(page, 'night', 'prep-add').click();
  const input = page.locator('[data-night-draft]');
  const text = 'Slice late docket lemons';
  await input.fill(text);
  await control(page, 'night', 'play').click();
  await input.focus();
  await page.locator('[data-night-clock-display]').filter({ hasText: '21:00' }).first().waitFor();
  assert.equal(await input.inputValue(), text);
  assert.equal(await input.evaluate(el => el === document.activeElement), true);
  assert.equal(await page.locator('.nc-notebook').count(), 0);
  await control(page, 'night', 'prep-save').click();
  await stationStep(page, 0);
  await trip(page, 'prep');
  assert.equal(await page.locator('.ns-line:visible').filter({ hasText: text }).count(), 1);
  console.log('Passed interrupted entry, retained focus and exactly one saved Prep line.');
}

async function checkHeldEntry(page) {
  await page.locator('[data-night-scenario]').selectOption('shared-prep');
  await control(page, 'night', 'prep-add').click();
  const input = page.locator('[data-night-draft]');
  const draft = 'Hold this late docket';
  await input.fill(draft);
  await control(page, 'night', 'play').click();
  await control(page, 'station', 'finish-entry').click();
  await stationStep(page, 0);
  await control(page, 'night', 'idle-lock').click();
  await unlock(page, 'Cook 2');
  await stationStep(page, 0);
  await trip(page, 'prep');
  assert.equal(await input.count(), 0);
  assert.doesNotMatch(await page.locator('.ns-prep').innerText(), /Hold this late docket/);
  await control(page, 'night', 'idle-lock').click();
  await unlock(page, 'Cook 1');
  await stationStep(page, 0);
  await trip(page, 'prep');
  assert.equal(await input.inputValue(), draft);
  assert.equal(await page.locator('.ns-line').filter({ hasText: draft }).count(), 0);
  await control(page, 'night', 'prep-save').click();
  await stationStep(page, 0);
  await trip(page, 'prep');
  assert.equal(await page.locator('.ns-line:visible').filter({ hasText: draft }).count(), 1);
  console.log('Passed Keep draft and start, owner-only recovery after unlock, and one explicit save.');
}

async function checkElapsedTime(page) {
  // Play outside the kitchen just before its idle deadline. The dinner clock must keep going behind the PIN.
  await page.clock.fastForward(599_000);
  await control(page, 'night', 'play').click();
  await page.clock.runFor(1100);
  await page.locator('.st-lock').waitFor();
  await page.clock.runFor(2000);
  assert.equal(await page.locator('.nt-kitchen, .nc-notebook, .nw-work').count(), 0);
  await unlock(page, 'Cook 1');
  await stationStep(page, 0);
  assert.match(await page.locator('[data-night-clock-display]').innerText(), /21:00/);

  await trip(page, 'orders');
  await page.clock.fastForward(119_000);
  assert.equal(await page.locator('#nw-item').isVisible(), true);
  await page.clock.fastForward(1500);
  await stationStep(page, 0);
  // Returning to the guide by timer cannot count as the cook touching the screen.
  await page.clock.fastForward(478_000);
  assert.equal(await page.locator('.nc-notebook').isVisible(), true);
  await page.clock.fastForward(2000);
  await page.locator('.st-lock').waitFor();
  assert.equal(await page.locator('.nt-kitchen, .nc-notebook, .nw-work').count(), 0);
  console.log('Passed independent dinner clock while locked, two-minute trip return and ten-minute inactivity lock.');
}

async function checkPrivateDraft(page) {
  await control(page, 'night', 'play').click();
  await stationStep(page, 0);
  await trip(page, 'orders');
  const order = 'Private pantry request';
  await page.locator('#nw-item').fill(order);
  await control(page, 'night', 'trip-idle').click();
  assert.equal(await page.locator('#nw-item').inputValue(), order);
  await control(page, 'night', 'idle-lock').click();
  await page.locator('.st-lock').waitFor();
  assert.equal(await page.locator('.nw-work, .nc-notebook, .ns-prep').count(), 0);
  assert.doesNotMatch(await page.locator('body').innerText(), /Private pantry request|Scrub grill/);
  await page.reload();
  await page.locator('.st-lock').waitFor();
  await unlock(page, 'Cook 2');
  await stationStep(page, 0);
  await trip(page, 'orders');
  assert.equal(await page.locator('#nw-item').inputValue(), '');
  await control(page, 'night', 'idle-lock').click();
  await unlock(page, 'Cook 1');
  if (!await page.locator('#nw-item').isVisible()) await trip(page, 'orders');
  assert.equal(await page.locator('#nw-item').inputValue(), order);
  await control(page, 'act', 'nw-add').click();
  await stationStep(page, 0);
  await trip(page, 'orders');
  assert.equal(await page.locator('.nw-saved li').filter({ hasText: order }).count(), 1);
  await control(page, 'night', 'day-lock').click();
  await page.locator('.st-lock').waitFor();
  await unlock(page, 'Cook 1');
  assert.equal(await page.locator('.nw-work, .nc-notebook, .st-finished').count(), 0);
  console.log('Passed draft protection at two minutes, locked reload, two cooks, and 04:00.');
}

async function checkFinish(page) {
  await control(page, 'night', 'play').click();
  await stationStep(page, 0);
  const job = (action, i) => control(page, 'act', action, `[data-val="${i}"]`);
  const confirmWorker = () => job('nw-who', 'Cook 1').click();
  async function tick(i) {
    await job('nw-done', i).click();
    await confirmWorker();
  }
  for (const i of [1, 2]) await tick(i);
  await job('step', 1).click();
  await stationStep(page, 1);
  for (const i of [0, 2]) await tick(i);
  await job('nw-detail', 1).click();
  await job('nw-done', 1).click();
  assert.match(await page.locator('.nw-response').innerText(), /required check/i);
  await job('nw-block-open', 1).click();
  await page.locator('[data-nw-block="1"]').fill('Filter still in use');
  await job('nw-block', 1).click();
  await confirmWorker();
  for (const step of [2, 3, 4]) {
    await job('step', step).click();
    await stationStep(page, step);
    await control(page, 'act', 'nw-review').click();
  }
  assert.equal(await page.locator('[data-station="leave-finished"]:visible').count(), 0);
  await job('step', 1).click();
  assert.match(await page.locator('.nw-job').filter({ hasText: 'Filter still in use' }).innerText(), /Unable to complete/);
  await job('nw-detail', 1).click();
  await page.locator('[data-nw-job="1"][data-nw-check="0"]').check();
  await page.locator('[data-nw-job="1"][data-nw-check="1"]').check();
  await tick(1);
  await page.locator('.st-finished').waitFor();
  assert.match(await page.locator('.st-finished').innerText(), /Grill close complete/);
  await control(page, 'station', 'leave-finished').click();
  assert.equal(await page.locator('.nc-notebook, .st-finished').count(), 0);
  console.log('Passed required checks, blocked job, explicit reviews and section completion.');
}

async function checkPersonal(page) {
  await page.locator('[data-night-scenario]').selectOption('personal-prep');
  await control(page, 'night', 'play').click();
  await control(page, 'night', 'defer').click();
  assert.equal(await page.locator('.nc-notebook').count(), 0);
  await control(page, 'night', 'start').click();
  await page.locator('.nc-notebook .nw-work[data-nw-section="Pans"]').waitFor();
  await control(page, 'act', 'back-service').click();
  await page.locator('.ns-prep').waitFor();
  console.log('Passed voluntary phone close and return to service.');
}

async function run(browser, width, height, test, controlClock = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, timezoneId: 'Europe/Berlin' });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(8000);
    if (controlClock) {
      await page.clock.install({ time: new Date('2026-11-29T10:58:59Z') });
      await page.clock.pauseAt(new Date('2026-11-29T10:59:00Z'));
    }
    await page.goto(story);
    await test(page, width);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function check() {
  const browser = await start();
  try {
    for (const [width, height] of sizes) await run(browser, width, height, checkViewport);
    await run(browser, 768, 1024, checkInterruptedEntry);
    await run(browser, 768, 1024, checkHeldEntry);
    await run(browser, 1920, 1080, checkElapsedTime, true);
    await run(browser, 1920, 1080, checkPrivateDraft);
    await run(browser, 1280, 900, checkFinish);
    await run(browser, 390, 844, checkPersonal);
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exit(1); });
