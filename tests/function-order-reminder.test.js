// A booking's order reminder follows its own confirmed stock, even when other bookings are due.
const L = require('./lib'), M = require('../js/functions');
const { R, ok } = L.results();
const today = M.kday(L.NOW);
const path = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const orderPath = id => path('orders', today, 'lines', 'fn-' + id);
const coveragePath = id => path('fnorders', id);
const receiptPath = id => path('fnsent', 'stock_' + id + '_' + today);
const names = { club: 'Club lunch', garden: 'Garden dinner', team: 'Team supper' };
const orderNames = [names.club, names.garden];
const action = name => '[data-p="fno-' + name + '"]';
const card = '.fno-order';
const ingredient = name => '.fno-item:has([data-p="fno-split"][aria-label$="quantities for ' + name + '"])';
const ingredients = ['Party pies', 'Sausage rolls', 'Spring rolls, duck', 'Meatballs', 'Quiche'];

function booking(id, days, orderDay) {
  const date = M.addDays(today, days);
  const at = time => M.kat(date, M.hmMin(time));
  return M.derive({
    v: 1, status: 'confirmed', name: names[id], date, od: orderDay, start: at('17:30'), rounds: [{ at: at('18:30'), note: '' }],
    loc: 'Function room', guests: 40, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    lines: [{ rid: 'aussie-platter', name: 'Aussie Platter', unit: 'platter', spec: '', fp: '', qty: 2, u: M.toU([2]) }],
    was: {}, chg: [], cBy: 'sam', cAt: 1, confBy: 'sam', confAt: 1, by: 'sam', upd: L.NOW - 86400000
  });
}
function fixture(legacy = false) {
  const bookings = { club: booking('club', 2, today), garden: booking('garden', 3, today), team: booking('team', 1, '') };
  const people = [
    { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
  ];
  const docs = {
    [path('config', 'main')]: { people, sousIds: ['sam'], fnIds: ['fay'], fnOnlyIds: ['fay'] },
    [path('pinset', 'fay')]: { at: 1 }
  };
  for (const [id, f] of Object.entries(bookings)) {
    docs[path('functions', id)] = f;
    if (!f.od) continue;
    docs[orderPath(id)] = { ...M.orderBody(f, id), deleted: false, ordered: false, addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - 3600000 };
  }
  if (legacy) {
    const at = L.NOW - 60000;
    Object.assign(docs[orderPath('club')], { ordered: true, orderedBy: 'Sam', orderedById: 'sam', orderedAt: at });
    // The server can recover this confirmation from the old stock line without inventing ingredient purchases.
    docs[receiptPath('club')] = { fid: 'club', day: today, date: bookings.club.date, ordered: true,
      stock: { 'aussie-platter': 2 }, line: 'fn-club', at, by: 'sam' };
  }
  return docs;
}

async function openIngredients(page) {
  const fold = page.locator(card + ' ' + action('fold'));
  await fold.waitFor();
  if (await fold.getAttribute('aria-expanded') !== 'true') await fold.click();
  await page.locator(ingredient(ingredients[0])).waitFor();
}
function waitStock(page, club, garden) {
  return L.waitFor(page, ({ expected, paths }) => {
    const docs = window.__fake.dump();
    return paths.every((key, i) => !!docs[key] && docs[key].ordered === expected[i]);
  }, { expected: [club, garden], paths: [orderPath('club'), orderPath('garden')] });
}
async function checkOrders(page, selector, expected, message) {
  const board = await page.locator(selector).innerText();
  ok(orderNames.every(name => board.includes('Order the stock for ' + name) === expected.includes(name)), message + ' (' + board.replace(/\s+/g, ' ') + ')');
}
function bandState(selector) {
  const band = document.querySelector(selector);
  const rows = label => [...(band?.querySelectorAll(label) || [])].map(tag => tag.closest('button, .fn-sum-i')?.innerText || tag.parentElement.innerText);
  return { orders: rows('.fn-t-order'), tomorrow: rows('.fn-t-tom'), text: band?.innerText || '' };
}
async function checkBand(page, expected, message, tomorrow = false) {
  await L.waitFor(page, ({ names, expected }) => {
    const rows = [...document.querySelectorAll('#fn-band .fn-t-order')].map(tag =>
      tag.closest('button, .fn-sum-i')?.innerText || tag.parentElement.innerText);
    return names.every(name => rows.some(row => row.includes(name)) === expected.includes(name));
  }, { names: orderNames, expected }, 2000).catch(() => {});
  const b = await page.evaluate(bandState, '#fn-band');
  ok(orderNames.every(name => b.orders.some(row => row.includes(name)) === expected.includes(name)), message + ' (' + b.text.replace(/\s+/g, ' ') + ')');
  if (tomorrow) ok(b.tomorrow.some(row => row.includes(names.team)), 'tomorrow’s booking stays visible even when purchase reminders change on ' + page.url().split('#')[1]);
}
async function relay(writer, reader) {
  const docs = await writer.evaluate(paths => {
    const store = window.__fake.dump();
    return paths.map(key => [key, store[key]]);
  }, ['club', 'garden'].flatMap(id => [orderPath(id), coveragePath(id), receiptPath(id)]));
  // Independent fake stores. Relay the committed synthetic documents to the other phone's live listeners.
  await reader.evaluate(records => records.forEach(([key, value]) => { if (value) window.__fake.write(key, value); }), docs);
}

async function checkEditorChanges(browser) {
  const documents = fixture();
  const bookingPath = path('functions', 'club');
  const stockPath = orderPath('club');
  const receipt = receiptPath('club');
  delete documents[path('functions', 'garden')];
  delete documents[orderPath('garden')];
  delete documents[path('functions', 'team')];
  const orders = await L.open(browser, '#/orders', { who: 'sam', extra: documents });
  let editor;
  try {
    await openIngredients(orders);
    await orders.locator(action('bulk')).click();
    await orders.locator(action('confirm')).click();
    await L.waitFor(orders, key => window.__fake.dump()[key]?.ordered === true, receipt);
    await checkBand(orders, [], 'the original purchase clears the reminder');
    const purchased = await orders.evaluate(() => window.__fake.dump());
    const originalReceipt = purchased[receipt];
    // Each page L.open makes starts its own clock at NOW. Opened at NOW, the editor stamped a stock revision before
    // the receipt the Orders phone wrote whenever Orders took longer to get there (a loaded runner). Real phones
    // share one time, so the editor phone opens at the Orders phone's time.
    const clock = await orders.evaluate(() => Date.now());
    editor = await L.open(browser, '#/functions/club', { who: 'fay', extra: purchased, clock });
    const quantity = editor.locator('[data-ff="qty0"]');
    await quantity.waitFor();

    async function saveAndRelay(version) {
      await editor.locator('[data-fe="save"]:enabled').waitFor();
      await L.tap(editor, '[data-fe="save"]');
      await L.waitFor(editor, ({ key, version }) => window.__fake.dump()[key]?.v === version, { key: bookingPath, version }).catch(async error => {
        throw new Error('Editor did not save version ' + version + ': ' + await editor.locator('#fe-root').innerText(), { cause: error });
      });
      await editor.getByText(new RegExp('Version ' + version + '\\.')).first().waitFor();
      const [booking, line] = await editor.evaluate(keys => keys.map(key => window.__fake.dump()[key]), [bookingPath, stockPath]);
      await orders.evaluate(data => data.forEach(([key, value]) => window.__fake.write(key, value)),
        [[bookingPath, booking], [stockPath, line]]);
      return { booking, line };
    }

    await editor.locator('[data-ff="notes"]').fill('Serve near the stage.');
    const foodTime = editor.locator('[data-ff="foodT"]');
    await foodTime.fill('18:45');
    await foodTime.press('Tab');
    const irrelevant = await saveAndRelay(2);
    ok(irrelevant.booking.notes === 'Serve near the stage.' && M.kclock(irrelevant.booking.rounds[0].at) === '18:45' &&
      irrelevant.booking.stockAt === purchased[bookingPath].stockAt && irrelevant.line.addedAt === purchased[stockPath].addedAt,
      'the editor saves a note and a time change without rewriting or revising the stock line');
    await checkBand(orders, [], 'a note and time change leave the existing stock confirmation valid');

    await quantity.fill('3');
    await quantity.press('Tab');
    const larger = await saveAndRelay(3);
    ok(larger.booking.lines[0].qty === 3 && larger.booking.stockAt === larger.line.addedAt &&
      larger.booking.stockAt > originalReceipt.at, 'the larger quantity stamps a new stock revision (' +
      (larger.booking.stockAt - originalReceipt.at) + ' ms after the receipt)');
    await checkBand(orders, [names.club], 'the larger booking asks for a fresh stock check');

    await quantity.fill('2');
    await quantity.press('Tab');
    const returned = await saveAndRelay(4);
    ok(returned.booking.lines[0].qty === 2 && returned.booking.stockAt === returned.line.addedAt &&
      returned.booking.stockAt > larger.booking.stockAt, 'returning to the old quantity advances the stock revision again');
    await checkBand(orders, [names.club], 'the old receipt cannot clear a booking that changed back');

    const roster = orders.locator(action('roster'));
    if (await roster.getAttribute('aria-expanded') !== 'true') await roster.click();
    await orders.locator(action('booking') + '[data-f="club"]').click();
    const recheck = orders.getByRole('button', { name: 'Confirm booking stock checked' });
    await orders.evaluate(() => {
      window.__fake.liteCommitDelay = 650;
      window.__fake.deny = /\/fnsent\/stock_club_/;
    });
    await recheck.click();
    await orders.locator('.fno-feedback').getByText(/Saving/).waitFor();
    ok(await orders.locator('#fn-band .fn-t-order').isVisible(), 'the reminder stays while confirmation is waiting for the server');
    await orders.locator('.fno-feedback.is-error').waitFor();
    const afterRefusal = await orders.evaluate(key => window.__fake.dump()[key], receipt);
    ok(afterRefusal.at === originalReceipt.at, 'a refused confirmation leaves the old receipt intact');
    await checkBand(orders, [names.club], 'a refused confirmation does not clear the reminder');

    await orders.evaluate(() => {
      delete window.__fake.liteCommitDelay;
      delete window.__fake.deny;
    });
    await recheck.click();
    await L.waitFor(orders, ({ key, revision }) => window.__fake.dump()[key]?.at >= revision, { key: receipt, revision: returned.booking.stockAt });
    await checkBand(orders, [], 'only the successful recheck clears the reminder again');
    ok(!orders.errors.length && !editor.errors.length, 'no browser errors while editing or rechecking the booking');
  } finally {
    if (editor) await editor.context().close();
    await orders.context().close();
  }
}

(async () => {
  const browser = await L.start();
  try {
    const extra = fixture();
    const orders = await L.open(browser, '#/orders', { who: 'sam', extra });
    const home = await L.open(browser, '#/', { who: 'ann', extra });
    const functions = await L.open(browser, '#/recipes', { who: 'fay', extra });
    await functions.locator('#fn-band .fn-t-order').first().waitFor();
    await checkBand(functions, orderNames, 'Functions-only Recipes band starts with both due bookings');
    await openIngredients(orders);
    await home.getByText('Order the stock for ' + names.garden, { exact: true }).waitFor();
    await checkBand(orders, orderNames, 'expanded Orders header starts with both due bookings');
    await checkOrders(home, '#hm-board', orderNames, 'Home starts with both due bookings');

    for (const [index, name] of ingredients.entries()) {
      const row = orders.locator(ingredient(name));
      await row.locator(action('split')).click();
      const share = row.locator(action('buy') + '[data-f="club"]');
      await share.click();
      await orders.getByRole('button', { name: new RegExp('Undo ordered ' + name + '.*' + names.club) }).waitFor();
      if (index === 0) {
        await waitStock(orders, false, false);
        await checkBand(orders, orderNames, 'a partial purchase keeps both reminders');
      }
    }
    await waitStock(orders, true, false);
    await relay(orders, home);
    await relay(orders, functions);
    await checkBand(functions, [names.garden], 'Functions-only Recipes band drops just the other phone’s completed booking');
    const coordinatorReads = await functions.evaluate(() => {
      const fake = window.__fake;
      return {
        sent: fake.bill.some(entry => entry.kind === 'listen' && /\/fnsent$/.test(entry.path)),
        orders: [...fake.reads, ...fake.bill.map(entry => entry.path), ...fake.refused.map(entry => entry.path)]
          .filter(key => /\/(orders|fnorders)(?:\/|$)/.test(key))
      };
    });
    ok(coordinatorReads.sent && !coordinatorReads.orders.length,
      'Functions-only account receives confirmation without requesting Orders or ingredient purchase data (' + JSON.stringify(coordinatorReads) + ')');
    await L.waitFor(home, () => !document.querySelector('#hm-board [data-id="club"]'), null, 2000).catch(() => {});
    await checkOrders(home, '#hm-board', [names.garden], 'Home on another phone drops only the completed booking');
    await checkBand(orders, [names.garden], 'expanded Orders header keeps only the booking still due');

    await orders.locator(action('bulk')).click();
    await orders.locator(action('confirm')).click();
    await waitStock(orders, true, true);
    await orders.getByText(/All listed ingredients ordered/).waitFor();
    await checkBand(orders, [], 'bulk completion clears both order reminders from the Orders header', true);

    await orders.locator(card).getByRole('button', { name: 'Undo', exact: true }).click();
    await waitStock(orders, true, false);
    await checkBand(orders, [names.garden], 'Undo restores only the booking reopened by that purchase');
    await orders.goto(L.BASE + '#/recipes');
    await orders.locator('#fn-band .fn-band-h').waitFor();
    const more = orders.locator('#fn-band [data-fn="more"]');
    if (await more.isVisible()) await more.click();
    await checkBand(orders, [names.garden], 'full Recipes band keeps the booking still due', true);
    await orders.goto(L.BASE + '#/prep');
    await orders.locator('#fn-band .fn-t-order').waitFor();
    await checkBand(orders, [names.garden], 'compact Prep strip leads with the booking still due');

    const legacy = await L.open(browser, '#/prep', { who: 'ann', extra: fixture(true) });
    await legacy.locator('#fn-band .fn-t-order').waitFor();
    await checkBand(legacy, [names.garden], 'fresh Prep recognises a recovered whole-booking confirmation without ingredient history');
    ok([orders, home, functions, legacy].every(page => !page.errors.length), 'no browser errors during the order reminder checks');
    for (const page of [orders, home, functions, legacy]) await page.context().close();
    await checkEditorChanges(browser);
  } finally {
    await browser.close();
  }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
