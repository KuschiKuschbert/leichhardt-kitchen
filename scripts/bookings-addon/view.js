// Shared by the popup and the floating window.
import { dayKey, nextDays } from './bookings.js';
export const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
export const say = (key, o) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString('en-AU', o); };
export const ERRORS = {
  offline: 'No connection. Trying again shortly.', 'site-down': 'SevenRooms is not answering. Trying again shortly.',
  preparing: 'SevenRooms is still preparing this day. Trying again shortly.', 'sign-in': 'Sign in to SevenRooms in this browser.',
  venue: 'Open your venue in SevenRooms once.', 'wrong-day': 'SevenRooms sent a different day, so it is not shown.', unread: 'Could not read this day.'
};
export async function read() {
  const b = (await chrome.storage.session.get('board')).board || { days: {} }, today = dayKey(new Date());
  return { ...b, today, list: nextDays(new Date(), 8).map(key => ({ key, ...b.days[key] })) };
}
export function covers(b, d) {
  if (b.unsure || d.error) return '?';
  if (!d.rows) return '-';
  return d.rows.reduce((n, r) => n + (r.guests || 0), 0) + (d.rows.some(r => r.guests === null) ? '+' : '');
}
export function numbers(b, chosen) {
  return b.list.map(d => {
    const e = make('button', undefined, [d.key === b.today && 'today', d.stale && 'old', d.key === chosen && 'on'].filter(Boolean).join(' '));
    e.dataset.day = d.key;
    e.title = `${say(d.key, { weekday: 'long', day: 'numeric', month: 'long' })}: ` + (d.rows && !b.unsure ? `${covers(b, d)} covers, ${d.rows.length} booking${d.rows.length === 1 ? '' : 's'}${d.stale ? '. Old number' : ''}` : b.unsure ? 'no bookings found on any day, check SevenRooms' : ERRORS[d.error] || 'reading');
    e.setAttribute('aria-label', e.title);
    e.append(make('small', d.key === b.today ? 'Today' : say(d.key, { weekday: 'short' }) + ' ' + say(d.key, { day: 'numeric' })), make('b', covers(b, d)));
    return e;
  });
}
export const onChange = f => chrome.storage.session.onChanged.addListener(f);
