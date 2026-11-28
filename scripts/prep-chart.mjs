// One private, replaceable snapshot per Queensland clock hour. Only this job writes it.
import FN from '../js/functions.js';
import { qldDay } from './records-core.mjs';
import { matchFoodCategory } from './food-acceptance.mjs';

const HOUR = 3600000, MAX_LINES = 500, MAX_STANDARDS = 1000;
const MAX_FUNCTIONS = 30, MAX_ROUNDS = 240;
const normal = value => value.trim().replace(/\s+/g, ' ').toLowerCase();

function refuse(reason) {
  const error = new Error('Prep chart unavailable (' + reason + ').');
  error.code = 'prep-chart-' + reason;
  throw error;
}

function word(value) { return typeof value === 'string' && !!value.trim(); }

function resolveSection(name, sections) {
  const key = normal(name);
  if (!key) return null;
  // A current name, including an archived section's, takes precedence over any renamed one.
  const current = sections.filter(s => normal(s.name) === key);
  const choices = current.length ? current : sections.filter(s => (s.was || []).some(previous => normal(previous) === key));
  if (choices.length !== 1 || choices[0].off || sections.filter(s => s.id === choices[0].id).length !== 1) return null;
  return choices[0];
}

async function sectionNames(tx, K, lines) {
  const names = new Set(lines.map(x => x.station || '').filter(Boolean));
  if (!names.size) return new Map();
  // Once per full scan with named sections: one config read, only the section names and IDs.
  const [config] = await tx.getAll(K.collection('config').doc('main'), { fieldMask: ['kitSecs'] });
  if (!config.exists) refuse('config');
  const sections = config.data().kitSecs ?? [];
  if (!Array.isArray(sections) || sections.some(s => !s || !word(s.id) || !word(s.name) ||
      (s.was !== undefined && (!Array.isArray(s.was) || s.was.length > 6 || !s.was.every(word))))) refuse('config');
  return new Map([...names].map(name => [name, resolveSection(name, sections)]));
}

async function catalogue(tx, K, sections) {
  const ids = [...new Set([...sections.values()].filter(Boolean).map(s => s.id))];
  const index = new Map();
  if (!ids.length) return index;
  if (ids.length > 30) refuse('section-limit');
  // One bounded query for the represented sections. It needs only the existing sectionId index.
  // Archived records count towards the bound, but supply no names. Edited records keep their positive revision.
  const snap = await tx.get(K.collection('prepStandards').where('sectionId', 'in', ids)
    .select('name', 'sectionId', 'aliases', 'archived', 'v').limit(MAX_STANDARDS + 1));
  if (snap.size > MAX_STANDARDS) refuse('standards-limit');
  for (const doc of snap.docs) {
    const s = doc.data();
    if (s.archived === true) continue;
    if (s.archived !== false || !ids.includes(s.sectionId) || !Number.isSafeInteger(s.v) || s.v < 1 ||
        !word(s.name) || !Array.isArray(s.aliases) || s.aliases.length > 12 || !s.aliases.every(word)) refuse('standard');
    for (const key of new Set([s.name, ...s.aliases].map(normal))) {
      const name = JSON.stringify([s.sectionId, key]);
      if (!index.has(name)) index.set(name, []);
      index.get(name).push(s);
    }
  }
  return index;
}

function matchLine(text, standards) {
  const direct = matchFoodCategory(text);
  if (!standards.length) return direct;
  // An exact approved alias can explain "Gravy" in one section. Its single named category must
  // agree with every other chart clue. Two standards sharing a name still need review.
  const names = new Set(standards.flatMap(s => [s.name, ...s.aliases]));
  const results = [...names].map(matchFoodCategory);
  results.push(direct);
  const categories = [...new Set(results.flatMap(r => r.categories))].sort();
  const certain = new Set(results.filter(r => r.status === 'matched').flatMap(r => r.categories));
  if (standards.length === 1 && certain.size === 1) {
    const [category] = certain;
    if (results.every(r => r.status === 'unmatched' || r.categories.includes(category))) {
      return { status: 'matched', categories: [category] };
    }
  }
  return { status: standards.length > 1 || categories.length ? 'review' : 'unmatched', categories };
}

async function visibleLines(tx, K, day) {
  // One read per persisted line (one minimum), up to 501 including the overflow sentinel. Read legacy
  // records without requiring deleted=false. Practice and removed rows never enter the report.
  const source = await tx.get(K.collection('days').doc(day).collection('items')
    .select('text', 'station', 'done', 'deleted', 'removed', 'tst', 'fn', 'fnFor', 'keep', 'prepChartHint').limit(MAX_LINES + 1));
  if (source.size > MAX_LINES) refuse('lines-limit');
  const lines = source.docs.map(doc => ({ ...doc.data(), id: doc.id })).filter(x => !x.deleted && !x.removed && !x.tst);
  if (lines.some(x => typeof x.text !== 'string' || x.station !== undefined && typeof x.station !== 'string' ||
      x.done !== undefined && typeof x.done !== 'boolean')) refuse('line');

  // A sent function's open rows come off on the phones before the nightly job marks them deleted.
  // Zero function reads for ordinary, finished or explicitly kept rows. Otherwise batch only the
  // linked functions (max 30) and their confirmed round records (max 240), using the phone's maths.
  const ids = new Set();
  for (const line of lines.filter(x => !x.done && !x.keep)) {
    if (line.fnFor !== undefined && !Array.isArray(line.fnFor)) refuse('function-link');
    for (const id of [...(line.fn ? [line.fn] : []), ...(line.fnFor || [])]) {
      if (!word(id) || id.includes('/')) refuse('function-link');
      ids.add(id);
    }
  }
  if (!ids.size) return lines;
  if (ids.size > MAX_FUNCTIONS) refuse('functions-limit');
  const bookings = await tx.getAll(...[...ids].map(id => K.collection('functions').doc(id)),
    { fieldMask: ['status', 'removed', 'date', 'rounds'] });
  const fns = bookings.filter(d => d.exists).map(d => ({ ...d.data(), id: d.id }));
  const rounds = new Set();
  for (const fn of fns.filter(f => !f.removed && f.status === 'confirmed')) {
    if (!Array.isArray(fn.rounds)) refuse('function-rounds');
    for (const r of fn.rounds) {
      if (!r || !Number.isSafeInteger(r.at)) refuse('function-rounds');
      rounds.add(fn.id + '_' + r.at);
    }
  }
  if (rounds.size > MAX_ROUNDS) refuse('rounds-limit');
  const ticks = rounds.size ? await tx.getAll(...[...rounds].map(id => K.collection('fnsent').doc(id)),
    { fieldMask: ['sent', 'sentAt', 'at'] }) : [];
  const sent = new Map(ticks.filter(d => d.exists).map(d => [d.id, d.data()]));
  return lines.filter(x => !FN.lineOff(x, 'p', fns, key => sent.get(key)));
}

export async function updatePrepChart(K, at) {
  if (!Number.isSafeInteger(at) || at <= 0) refuse('clock');
  const day = qldDay(at), ref = K.collection('analysis').doc('prep-chart');
  return K.firestore.runTransaction(async tx => {
    // Every scheduler wake reads one small projection. The transaction serialises overlapping jobs
    // and rechecks the hour on retry. Failed source reads never publish a partial or empty report.
    const [last] = await tx.getAll(ref, { fieldMask: ['v', 'day', 'at', 'hintsPending'] });
    if (last.exists) {
      const prior = last.data();
      if (prior.v !== 1 || !Number.isSafeInteger(prior.at) || prior.at <= 0 || prior.day !== qldDay(prior.at)) refuse('snapshot');
      if (prior.at > at || (Math.floor(prior.at / HOUR) === Math.floor(at / HOUR) && !prior.hintsPending)) {
        return { updated: false, day: prior.day, at: prior.at };
      }
    }
    const lines = await visibleLines(tx, K, day);
    const sections = await sectionNames(tx, K, lines);
    const index = await catalogue(tx, K, sections);
    const hints = [];
    const rows = lines.map(x => {
      const s = sections.get(x.station), section = s ? s.name : x.station || '';
      const exact = s && index.get(JSON.stringify([s.id, normal(x.text)]));
      const result = matchLine(x.text, exact || []);
      if (!x.done) {
        const direct = matchFoodCategory(x.text);
        // Ordinary chart matches are already on the phone. Only a different section result needs a hint.
        const differs = direct.status !== result.status || direct.categories.join('|') !== result.categories.join('|');
        const hint = differs ? { day, text: x.text, station: x.station || '', ...result } : null;
        const old = x.prepChartHint;
        if (hint ? !old || old.day !== day || old.text !== hint.text || old.station !== hint.station ||
          old.status !== hint.status || !Array.isArray(old.categories) || old.categories.join('|') !== hint.categories.join('|') : !!old) {
          hints.push({ id: x.id, hint });
        }
      }
      return { id: x.id, text: x.text, section, done: x.done === true, ...result };
    });
    const snapshot = { v: 1, day, at, rows };
    // Reserve over 200 KiB below the Firestore document limit for its map and field encoding.
    if (Buffer.byteLength(JSON.stringify(snapshot)) > 800 * 1024) refuse('size');
    // Reserve the last slot for the report. A full 500 changed aliases finishes on the next scheduler wake.
    if (hints.length > 499) snapshot.hintsPending = true;
    for (const { id, hint } of hints.slice(0, 499)) {
      tx.update(K.collection('days').doc(day).collection('items').doc(id), { prepChartHint: hint });
    }
    tx.set(ref, snapshot);
    return { updated: true, day, at, count: rows.length };
  });
}
