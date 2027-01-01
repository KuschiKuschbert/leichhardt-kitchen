// Turns SevenRooms' answer for one day into what the widget shows.
// Field names with a (*) are used by SevenRooms' own public page code. The rest are
// likely spellings, tried in order, so a small difference does not blank the widget.
const two = n => String(n).padStart(2, '0');
const FORMATS = {
  'MM-DD-YYYY': (y, m, d) => `${m}-${d}-${y}`,
  'MM/DD/YYYY': (y, m, d) => `${m}/${d}/${y}`,
  'YYYY-MM-DD': (y, m, d) => `${y}-${m}-${d}`,
  'DD-MM-YYYY': (y, m, d) => `${d}-${m}-${y}`
};
const TRY = ['MM-DD-YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

const dayKey = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
// Noon keeps a clock change from skipping or repeating a day.
const nextDays = (today, n) => Array.from({ length: n }, (_, i) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12)));
const writeDate = (key, format) => FORMATS[format](...key.split('-'));

// The date format SevenRooms' own page just used. Its page is month first unless that cannot be.
function formatOf(text) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return 'YYYY-MM-DD';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return 'MM/DD/YYYY';
  const m = /^(\d{2})-\d{2}-\d{4}$/.exec(text);
  return m ? (Number(m[1]) > 12 ? 'DD-MM-YYYY' : 'MM-DD-YYYY') : null;
}

const first = (row, names) => { for (const n of names) if (row[n] !== undefined && row[n] !== null && row[n] !== '') return row[n]; };
const text = v => (typeof v === 'string' || typeof v === 'number') ? String(v).trim() : '';

// Minutes after midnight, or null. Takes "7:30 PM", "7:30pm", "19:30", "19:30:00" and "2027-01-14T19:30:00".
function minutes(v) {
  const m = /(?:^|[T\s])(\d{1,2}):(\d{2})(?::\d{2})?(?:\.\d+)?\s*([ap])?\.?m?/i.exec(text(v));
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0);
  return h < 24 && Number(m[2]) < 60 ? h * 60 + Number(m[2]) : null;
}

// The day a booking says it is for, when it says so in a form that can only be read one way.
function rowDay(row) {
  const v = text(first(row, ['date', 'date_formatted', 'reservation_date', 'date_yyyymmdd']));
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})[-/](\d{2})[-/](\d{4})/.exec(v);
  return m && (Number(m[2]) > 12 || m[1] === m[2]) ? `${m[3]}-${m[1]}-${m[2]}` : null;
}

function booking(row) {
  const status = text(first(row, ['status_display', 'status_formatted', 'status_name', 'status_simple', 'status']));
  const off = row.is_canceled === true /* (*) */ || row.is_cancelled === true || row.is_no_show === true || /cancel|no.?show/i.test(status);
  let at = null;
  for (const n of ['est_arrival_time_display' /* (*) */, 'arrival_time_display' /* (*) */, 'arrival_time', 'est_arrival_time', 'time_slot', 'reservation_time']) {
    at = minutes(row[n]); if (at !== null) break;
  }
  const g = text(first(row, ['total_guests' /* (*) */, 'max_guests' /* (*) */, 'party_size']));
  const name = text(first(row, ['client_display_name' /* (*) */, 'client_name', 'name'])) ||
    [row.first_name, row.last_name].map(text).filter(Boolean).join(' ');
  return {
    id: text(first(row, ['id' /* (*) */, 'reference_code'])), off, at,
    time: at === null ? '' : `${two(Math.floor(at / 60))}:${two(at % 60)}`,
    guests: /^\d+$/.test(g) ? Number(g) : null,
    name: name || 'No name',
    table: text(first(row, ['table_codes_display' /* (*) */, 'table_code_display', 'table_codes'])),
    notes: text(first(row, ['summary_notes_dining' /* (*) */, 'notes' /* (*) */])).replace(/\s+/g, ' ').slice(0, 400)
  };
}

// One day's answer: { rows } when it was understood, or { error }. An answer that was not
// understood is never turned into "no bookings".
function readDay(json, key) {
  const d = json && json.data;
  if (!d || typeof d !== 'object') return { error: 'unread' };
  if (d.success === false) return { error: 'preparing' };
  if (!Array.isArray(d.actuals)) return { error: 'unread' };
  const all = d.actuals.filter(r => r && typeof r === 'object');
  const days = all.map(rowDay).filter(Boolean);
  if (days.length && !days.includes(key)) return { error: 'wrong-day' };
  const rows = all.map(booking).filter(b => !b.off);
  if (rows.length && rows.every(b => b.at === null && b.guests === null)) return { error: 'unread' };
  // Just after midnight still belongs to the end of the night before.
  const order = b => b.at === null ? 9999 : b.at < 240 ? b.at + 1440 : b.at;
  rows.sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
  return { rows, sure: days.includes(key) };
}

// The same booking on two days means SevenRooms ignored the date that was asked for.
function repeated(a, b) {
  const ids = new Set(a.map(r => r.id).filter(Boolean));
  return b.some(r => ids.has(r.id));
}

// Names and types of fields only, never a value, so it is safe to send to someone.
function shape(v, depth = 0) {
  if (Array.isArray(v)) return v.length ? [shape(v[0], depth + 1)] : [];
  if (v && typeof v === 'object') {
    if (depth > 4) return 'object';
    return Object.fromEntries(Object.keys(v).filter(k => /^[a-z_]{1,50}$/i.test(k)).sort().map(k => [k, shape(v[k], depth + 1)]));
  }
  return v === null ? 'null' : typeof v;
}

export { TRY, dayKey, nextDays, writeDate, formatOf, minutes, readDay, repeated, shape };
