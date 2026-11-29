// Exercise the order writes produced for a booking edit, including a change after the letter limit.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const day = '2026-11-29', previousDay = '2026-11-28', service = '2026-12-03';
const at = Date.UTC(2026, 10, 29, 2);
const window = { LK_TIME: { day: () => day, now: () => at }, LK_PREP: { whoName: () => 'Synthetic chef' }, addEventListener() {} };
const document = { addEventListener() {} };
vm.runInNewContext(readFileSync(join(__dirname, '../js/functions.js'), 'utf8'), { window, document, setInterval() {}, setTimeout() {} });
const { M, orderOps } = window.LK_FN;
const api = { fs: () => ({ doc: (_, ...parts) => parts.join('/') }), db: () => ({}), pin: () => 'demo', who: () => 'chef' };
const first = { rid: 'a', name: 'Long platter description to exercise the length limit', qty: 1 };
const second = { rid: 'b', name: 'Second platter', qty: 3 }, third = { rid: 'c', name: 'Third platter', qty: 2 };
const booking = { name: 'Function '.repeat(8).trim(), date: service, status: 'confirmed', od: day, lines: [first, second, third] };
const redistributed = { ...booking, lines: [first, { ...second, qty: 2 }, { ...third, qty: 3 }] };
const replacement = { ...booking, lines: [first, { ...second, rid: 'replacement' }, third] };
const body = M.orderBody(booking, 'event');
assert.equal(body.text.length, 120);
for (const edited of [redistributed, replacement]) {
  assert.equal(M.orderBody(edited, 'event').text, body.text);
  assert.equal(M.orderBody(edited, 'event').qty, body.qty);
  for (const orderDay of [day, previousDay]) {
    const [op, ...others] = orderOps(api, { ...booking, od: orderDay }, { ...edited, od: orderDay }, 'event', at);
    assert.ok(op, 'An actual stock change must refresh the order even when its displayed words and total stay the same.');
    assert.equal(others.length, 0);
    assert.equal(op[1], 'kitchens/demo/orders/' + day + '/lines/fn-event' + (orderDay === previousDay ? '-20261129' : ''));
    assert.equal(op[2].addedAt, at);
    assert.equal(op[2].text, M.orderBody(edited, 'event', orderDay === previousDay ? 'Function stock changed' : undefined).text);
    assert.deepEqual(Array.from(op[2].recipes), edited.lines.map(line => line.rid));
  }
}
assert.equal(orderOps(api, booking, { ...booking, notes: 'New note', start: at + 60000 }, 'event', at).length, 0);
const late = { ...booking, od: previousDay };
const cancelled = { ...late, status: 'cancelled', od: '', canAt: at };
assert.ok(orderOps(api, late, cancelled, 'event', at)[0][1].endsWith('/fn-event-x20261129'));
const restored = orderOps(api, cancelled, late, 'event', at, true);
assert.equal(restored.length, 2);
assert.equal(restored[0][2].deleted, true);
assert.ok(restored[1][1].endsWith('/fn-event-r20261129'));
const tomorrow = { ...booking, id: 'event', date: M.addDays(day, 1) };
const receipt = { fid: tomorrow.id, date: tomorrow.date, day, ordered: true, stock: M.orderStock(tomorrow), at };
assert.deepEqual(Array.from(M.soon([tomorrow], at, { ['stock_event_' + day]: receipt }), x => x.kind), ['tomorrow'],
  'confirming the stock leaves tomorrow’s service reminder for the same booking');
console.log('Platter edits refresh the reminder or raise a late change. Notes, cancellation and restoration keep their own behaviour.');
