import * as B from './bookings.js';

const SITE = 'https://www.sevenrooms.com';
const DAYS = 8, EVERY = 5;   // today and the next 7, read every 5 minutes: 8 requests a round
let running = null;

// Settings (venue, date spelling) stay on this PC. Bookings are kept in memory only, until the browser closes.
const settings = async () => ({ venue: null, format: null, ...(await chrome.storage.local.get(['venue', 'format'])) });
const board = async () => (await chrome.storage.session.get('board')).board || { days: {} };

async function put(b) {
  await chrome.storage.session.set({ board: b });
  const d = b.days[B.dayKey(new Date())], n = !d || !d.rows || b.unsure ? null : d.rows.reduce((t, r) => t + (r.guests || 0), 0);
  await chrome.action.setBadgeBackgroundColor({ color: b.problem ? '#b3402a' : '#f2b84b' });
  await chrome.action.setBadgeTextColor({ color: b.problem ? '#ffffff' : '#1a1508' });
  await chrome.action.setBadgeText({ text: b.problem === 'sign-in' || b.problem === 'venue' ? '!' : n === null ? '?' : String(n) });
  await chrome.action.setTitle({ title: n === null ? 'Bookings Numbers' : `Today: ${n} covers${b.problem ? ' (old number)' : ''}` });
}

// Reads one day the way SevenRooms' own day page does. It only reads.
async function ask(key, venue, format, retried) {
  const url = `${SITE}/api-yoa/actuals/day?date=${encodeURIComponent(B.writeDate(key, format))}&venue=${encodeURIComponent(venue)}`;
  let res;
  try { res = await fetch(url, { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(20000), headers: { accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' } }); }
  catch { return { error: 'offline' }; }
  const report = { status: res.status, format, shape: null };
  const done = o => ({ ...o, report });
  if (res.status === 401 && !retried) { await new Promise(r => setTimeout(r, 1500)); return ask(key, venue, format, true); }
  if (res.status === 401 || (res.redirected && /login/i.test(res.url))) return done({ error: 'sign-in' });
  if (res.status === 403 || res.status === 404) return done({ error: 'venue' });
  if (res.status === 429 || res.status >= 500) return done({ error: 'site-down' });
  let json;
  try { json = await res.json(); } catch { return done({ error: 'unread' }); }
  report.shape = B.shape(json);
  return done(res.ok ? B.readDay(json, key) : { error: 'unread' });
}

// Until a booking proves which date spelling SevenRooms takes, a refusal or an empty day may only
// mean the date was misread, so the other spellings are tried before either is believed.
async function readDay(key, s) {
  if (s.format) return ask(key, s.venue, s.format);
  let empty, bad, down;
  for (const format of [...new Set([s.likely, ...B.TRY].filter(Boolean))]) {
    const out = await ask(key, s.venue, format);
    if (out.rows && out.rows.length) { s.likely = format; if (out.sure) s.format = format; return out; }
    if (out.rows) empty = empty || out;
    else if (out.error === 'site-down') down = out;
    else if (['unread', 'wrong-day'].includes(out.error)) bad = bad || out;
    else return out;
  }
  return empty || bad || down;
}

async function round() {
  const s = await settings(), old = await board(), list = B.nextDays(new Date(), DAYS), days = {}, fresh = [];
  if (!s.venue) return put({ ...old, problem: 'venue' });
  let problem = '', report = null;
  for (const key of list) {
    const got = await readDay(key, s);
    report = got.report || report;
    if (got.rows) {
      const twin = fresh.find(k => days[k].rows && B.repeated(days[k].rows, got.rows));
      if (twin) days[key] = days[twin] = { error: 'wrong-day' };
      else { days[key] = { rows: got.rows, at: Date.now() }; if (got.rows.length) fresh.push(key); }
    } else {
      // Keep what was read before and say it is old. Never swap it for an empty day.
      const before = old.days[key];
      days[key] = before && before.rows ? { ...before, stale: got.error } : { error: got.error };
      if (['sign-in', 'venue', 'offline', 'site-down'].includes(got.error)) { problem = got.error; break; }
    }
  }
  if (problem) for (const k of list) {
    const d = days[k] && days[k].rows ? days[k] : old.days[k];
    days[k] = d && d.rows ? { ...d, stale: problem } : { error: problem };
  }
  // Two days with different bookings prove the spelling even when bookings carry no date.
  if (!s.format && s.likely && fresh.length > 1 && !list.some(k => days[k].error)) s.format = s.likely;
  // The venue can change while a round is running: then this round is for the wrong one.
  if ((await settings()).venue !== s.venue) return round();
  if (s.format) await chrome.storage.local.set({ format: s.format });
  await put({ days, problem, report, unsure: !s.format && list.every(k => days[k].rows && !days[k].rows.length) });
}
const refresh = () => running || (running = round().finally(() => { running = null; }));

async function useVenue(raw, format) {
  const venue = decodeURIComponent(raw), s = await settings();
  if (format && !s.format) await chrome.storage.local.set({ format });
  if (s.venue !== venue) { await chrome.storage.local.set({ venue }); await chrome.storage.session.remove('board'); return refresh(); }
  if ((await board()).problem) return refresh();
}

// SevenRooms' own day page shows which venue and date spelling it uses. Only the address is looked at.
chrome.webRequest.onCompleted.addListener(d => {
  if (d.tabId < 0 || d.statusCode !== 200) return;   // below 0 is this add-on's own reading
  const q = new URL(d.url).searchParams;
  if (q.get('venue')) useVenue(encodeURIComponent(q.get('venue')), B.formatOf(q.get('date') || ''));
}, { urls: [SITE + '/api-yoa/actuals/day*'] });
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (change.status !== 'complete' || !tab.url || !tab.url.startsWith(SITE + '/')) return;
  const m = /^\/manager2?\/([^/]+)\/./.exec(new URL(tab.url).pathname);
  if (m && !/^(login|logout|select|venues?|group|verify)$/i.test(m[1])) settings().then(s => { if (!s.venue) useVenue(m[1]); else board().then(b => b.problem && refresh()); });
});

chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (m === 'refresh') { refresh().then(() => reply(true)); return true; }
  if (m === 'forget') { chrome.storage.local.clear().then(() => chrome.storage.session.clear()).then(refresh).then(() => reply(true)); return true; }
});
chrome.alarms.onAlarm.addListener(refresh);
const start = () => { chrome.alarms.create('read', { periodInMinutes: EVERY }); refresh(); };
chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(start);
