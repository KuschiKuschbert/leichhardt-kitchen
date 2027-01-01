// The Bookings Numbers browser extension Settings hands out (docs/bookings-addon.md): the zip is the source, it may
// reach SevenRooms only, and a day it cannot read is never shown as a number. No browser: the Settings row and the
// download itself are in tests/settings.test.js.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'scripts/bookings-addon');
let bad = 0;
const ok = (yes, text) => { console.log((yes ? 'PASS  ' : 'FAIL  ') + text); if (!yes) bad++; };
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');

(async () => {
  const { pack, TO } = await import('../scripts/bookings-addon-zip.mjs');
  ok(pack().equals(fs.readFileSync(TO)), 'the zip holds the source as it is (node scripts/bookings-addon-zip.mjs after a change)');
  const m = JSON.parse(read('manifest.json')), app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  ok(app.includes("ADDON_V = '" + m.version + "'"), 'Settings asks for this version, so an older saved zip is never handed out');
  ok(JSON.stringify(m.host_permissions) === '["https://www.sevenrooms.com/*"]' && JSON.stringify(m.permissions) === '["storage","alarms","webRequest"]' && !m.content_scripts, 'it may reach SevenRooms only, and puts nothing in any page');
  const code = fs.readdirSync(DIR).filter(f => /\.(js|html|css)$/.test(f)).map(read).join('\n');
  ok([...code.matchAll(/https?:\/\/[^'"`\s/*]+/g)].every(x => x[0] === 'https://www.sevenrooms.com'), 'no other address is in it');
  ok(!/method:|innerHTML|eval\(|PATCH|DELETE/.test(code), 'it only reads, and writes names as words, never as markup');

  // read as a module whatever node makes of a .js file here
  const B = await import('data:text/javascript;base64,' + Buffer.from(read('bookings.js')).toString('base64'));
  const day = '2027-01-14', row = (o) => Object.assign({ id: 'a', date: day, est_arrival_time_display: '7:30 PM', total_guests: 4, client_display_name: 'Sample' }, o);
  const got = B.readDay({ data: { actuals: [row(), row({ id: 'b', est_arrival_time_display: '5:00 PM', total_guests: '2' }), row({ id: 'c', is_canceled: true })] } }, day);
  ok(got.rows.map(r => r.time + ' ' + r.guests).join() === '17:00 2,19:30 4', 'bookings in time order, 24-hour, cancelled left out');
  ok(B.readDay({ data: {} }, day).error === 'unread' && B.readDay({ data: { success: false, actuals: [] } }, day).error === 'preparing' && B.readDay({ data: { actuals: [{ x: 1 }] } }, day).error === 'unread', 'an answer it does not understand is never "no bookings"');
  ok(B.readDay({ data: { actuals: [row()] } }, '2027-01-15').error === 'wrong-day', 'an answer for another day is refused');
  ok(B.readDay({ data: { actuals: [row({ total_guests: null })] } }, day).rows[0].guests === null, 'a booking with no guest number says so, never 0');
  ok(B.nextDays(new Date(2027, 11, 28), 8).join().endsWith('2027-12-31,2028-01-01,2028-01-02,2028-01-03,2028-01-04'), 'today and the next 7 days, over New Year');
  ok(!/Sample|7:30/.test(JSON.stringify(B.shape({ data: { actuals: [row()] } }))), 'the problem report holds field names only');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
