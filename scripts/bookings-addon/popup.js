import { read, numbers, make, say, covers, onChange, ERRORS } from './view.js';
const $ = id => document.getElementById(id);
let chosen = null;
async function draw() {
  const b = await read(), day = b.list.find(d => d.key === chosen) || b.list[0];
  $('nums').replaceChildren(...numbers(b, day.key));
  const at = day.at ? new Date(day.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
  $('note').textContent = at ? (day.stale ? 'Old: last read ' : 'Updated ') + at : '';
  $('sign').hidden = !['sign-in', 'venue'].includes(b.problem);
  $('sign').querySelector('p').textContent = ERRORS[b.problem] || '';
  $('day').textContent = say(day.key, { weekday: 'long', day: 'numeric', month: 'long' }) + (day.rows && !b.unsure ? `: ${covers(b, day)} covers, ${day.rows.length} booking${day.rows.length === 1 ? '' : 's'}` : '');
  $('venue').textContent = (await chrome.storage.local.get('venue')).venue || '';
  const text = b.unsure ? 'No bookings found on any of the 8 days. Check this against SevenRooms.' : day.error ? ERRORS[day.error] || ERRORS.unread : !day.rows ? 'Reading bookings' : day.rows.length ? '' : 'No bookings';
  $('list').replaceChildren(...(text ? [make('li', text, 'empty')] : day.rows.map(r => {
    const li = make('li');
    li.append(make('time', r.time || '?'), make('span', r.name), make('b', r.guests === null ? '?' : r.guests));
    const more = [r.table && 'Table ' + r.table, r.notes].filter(Boolean).join('. ');
    if (more) li.append(make('small', more));
    return li;
  })));
}
$('nums').onclick = e => { const b = e.target.closest('[data-day]'); if (b) { chosen = b.dataset.day; draw(); } };
$('refresh').onclick = async () => { $('note').textContent = 'Reading'; await chrome.runtime.sendMessage('refresh'); draw(); };
$('float').onclick = async () => {
  const url = chrome.runtime.getURL('float.html'), [tab] = await chrome.tabs.query({ url });
  if (tab) { await chrome.tabs.update(tab.id, { active: true }); await chrome.windows.update(tab.windowId, { focused: true }); } else await chrome.tabs.create({ url, pinned: true });
  close();
};
$('sign').querySelector('button').onclick = () => chrome.tabs.create({ url: 'https://www.sevenrooms.com/login' });
$('forget').onclick = async () => { await chrome.runtime.sendMessage('forget'); chrome.tabs.create({ url: 'https://www.sevenrooms.com/login' }); };
$('report').onclick = async () => {
  const b = await read();
  await navigator.clipboard.writeText(JSON.stringify({ addon: chrome.runtime.getManifest().version, problem: b.problem, ...b.report, days: b.list.map(d => d.error || d.stale || (d.rows ? 'ok' : 'none')) }, null, 1));
  $('report').textContent = 'Copied. Paste it to Claude';
};
onChange(draw); draw();
