// Previews for the supplier requests council (3 Dec 2026). Not loaded by the book and not part of the test suite.
// Each design is drawn on the real Supplier order page in the click-test stand-in: the page is opened as it is today,
// then the function below changes the page in the browser. So the shell, rows and fonts are the app's, and the new
// pieces are a Preview, not code. Run from a temporary file in tests/ (see the brief, How the previews were made).

// The matched requests in the fixture, as the row line shows them. Use is offered only for one request with an amount
// in the item's order unit; two requests, or another unit, show the words only (round 1, the skeptic).
const ROWS = {
  't-stock': { words: 'Asked <b>2 kg</b> · Ann 13:00', use: '2 kg' },
  't-milk': { words: 'Asked <b>6 L</b> twice · Ann 10:40 and 13:00 · bought by the bottle', use: '' },
  't-bun': { words: 'Asked <b>2 packs</b> · Ann 10:50', use: '2 packs' },
  't-lemon': { words: 'Asked <b>1 box</b> · Sam 11:30', use: '1 box' }
};
const UNMATCHED = ['Cream 2 L', 'Gloves L 1 box', 'Eggs 2 trays', 'Cling wrap'];

// Runs in the page. design: 'A' | 'B' | 'C' | 'R'; stage: 'list' | 'failed' | 'review' | 'recorded'.
// R is the lead synthesis drawn after scoring: B's read on open, A's named line moved below the list, no read after
// Record, no count, no ticks. 'failed' draws R when the read on open did not come back.
function patch(design, stage, rows, unmatched) {
  const css = document.createElement('style');
  css.textContent = [
    '.pv-asked { flex-basis: 100%; font-size: .875rem; line-height: 1.5; color: var(--ink); }',
    '.pv-asked .su-use { margin-left: .5rem; vertical-align: middle; }',
    '.pv-asked b { font-weight: 700; }',
    '.pv-un { margin: .5rem 0 .6rem; font-size: .875rem; color: var(--muted); }',
    '.pv-un b { color: var(--ink); }',
    '.pv-line { margin: .5rem 0 0; font-size: .9375rem; }',
    '.pv-line a { font-weight: 700; color: var(--ink); }',
    '.pv-req { margin: .6rem 0 1rem; padding: .7rem .9rem; border-radius: var(--r-act); background: var(--beige); }',
    '.pv-req h3 { margin: 0 0 .4rem; font: 700 1.1rem var(--display); }',
    '.pv-req label { display: flex; gap: .6rem; align-items: flex-start; padding: .45rem 0; border-bottom: 1px solid var(--line); min-height: 44px; }',
    '.pv-req label:last-of-type { border-bottom: 0; }',
    '.pv-req input { width: 22px; height: 22px; margin-top: .1rem; flex: 0 0 22px; }',
    '.pv-req small { display: block; color: var(--muted); }',
    '.pv-req .pv-open { color: var(--small-ink); font-weight: 700; }'
  ].join('\n');
  document.head.appendChild(css);
  const strip = document.querySelector('.su-asked');
  if (stage === 'failed') {
    // R with no answer from the read: no row lines, one plain line where the strip was, never "no requests"
    if (strip) strip.remove();
    document.querySelectorAll('.su-request').forEach(e => e.remove());
    const p = document.createElement('p'); p.className = 'pv-un';
    p.innerHTML = '<b>Could not check staff requests.</b> No signal. <button type="button" class="p-x">Try again</button>';
    const head = document.querySelector('.su-table-head'); head.parentNode.insertBefore(p, head);
    return;
  }
  if (stage === 'list') {
    // the row line, in the Top up · Use spot (.su-count), and the old small "Staff asked for this" goes: said once
    Object.keys(rows).forEach(id => {
      const row = document.querySelector('.su-row[data-item="' + id + '"]'); if (!row) return;
      const old = row.querySelector('.su-request'); if (old) old.remove();
      const cell = row.querySelector('.su-count');
      const span = document.createElement('span'); span.className = 'pv-asked'; span.innerHTML = rows[id].words;
      cell.insertBefore(span, cell.firstChild);
      if (rows[id].use) { const u = document.createElement('button'); u.type = 'button'; u.className = 'su-use'; u.textContent = 'Use ' + rows[id].use; span.appendChild(u); }
    });
    if (strip) strip.remove();
    const none = document.querySelector('.su-asked-none'); if (none) none.remove();
    if (design === 'A') {
      // A: the chip still reads on a tap and opens Asked for; above the rows, only what is NOT on this supplier's list
      const p = document.createElement('p'); p.className = 'pv-un';
      p.innerHTML = '<b>Not on this list:</b> ' + unmatched.join(', ') + '. They stay on the <a href="#/orders">Order list</a>.';
      const head = document.querySelector('.su-table-head'); head.parentNode.insertBefore(p, head);
    } else {
      // B and C: read on open, so there is no Staff requests chip; Asked for is offered but not pressed (the test taps
      // All before this runs), so the list is not filtered
    }
    if (design === 'R') {
      // R: A's plain sentence, but below the list where B's fold was, so the first row does not move
      const p = document.createElement('p'); p.className = 'pv-un';
      p.innerHTML = '<b>Staff requests not on this list:</b> ' + unmatched.join(', ') + '. They stay on the <a href="#/orders">Order list</a>.';
      const sugg = document.querySelector('.su-disclosure'); sugg.parentNode.insertBefore(p, sugg);
    }
    if (design === 'B') {
      const sec = document.createElement('section'); sec.className = 'su-disclosure';
      sec.innerHTML = '<button type="button" class="su-disclosure-button" aria-expanded="false">' + unmatched.length + ' staff requests are not on this list <span class="hint">Show</span></button>';
      const sugg = document.querySelector('.su-disclosure'); sugg.parentNode.insertBefore(sec, sugg);
    }
  }
  if (stage === 'review' && design === 'C') {
    const lines = document.querySelector('.su-review .su-lines');
    const box = document.createElement('section'); box.className = 'pv-req';
    box.innerHTML = '<h3>Staff requests for these items</h3>' +
      '<label><input type="checkbox"><span><b>Test stock request, 2 kg</b> (Ann)<small>Ordering 2 kg. Tick it on the Order list when you record.</small></span></label>' +
      '<label><input type="checkbox"><span><b>Lemons, 1 box</b> (Sam)<small>Ordering 1 box. Tick it on the Order list when you record.</small></span></label>' +
      '<label><input type="checkbox" disabled><span><b>Milk bun, 2 packs</b> (Ann)<small class="pv-open">Ordering 1 pack, less than asked. Stays open on the Order list.</small></span></label>' +
      '<label><input type="checkbox" disabled><span><b>Milk, 6 L</b> (Ann, twice)<small class="pv-open">Ordering 3 bottles. Asked in litres, twice: check on the Order list.</small></span></label>' +
      '<p class="hint" style="margin:.4rem 0 0">Not on this list, still on the Order list: ' + unmatched.join(', ') + '.</p>';
    lines.parentNode.insertBefore(box, lines.nextSibling);
  }
  if (stage === 'recorded') {
    const st = document.querySelector('.su-status');
    if (design === 'B' && st) st.insertAdjacentHTML('beforeend', '<p class="pv-line">5 staff requests for these items are still open (read 14:02). Check the amounts and tick them on the <a href="#/orders">Order list</a>.</p>');
    if (design === 'R' && st) st.insertAdjacentHTML('beforeend', '<p class="pv-line">Staff asked for 4 of these items. Tick them on the <a href="#/orders">Order list</a> once they are ordered. Milk bun: 1 pack ordered, 2 asked.</p>');
    if (design === 'C' && st) st.insertAdjacentHTML('beforeend', '<p class="pv-line">Ticked on the Order list: Test stock request, Lemons. <button type="button" class="p-x">Undo</button><br>Still open there: Milk bun (1 of 2 packs), Milk (6 L twice).</p>');
    if (strip) strip.remove();
    Object.keys(rows).forEach(id => { const row = document.querySelector('.su-row[data-item="' + id + '"] .su-request'); if (row) row.remove(); });
  }
}
module.exports = { ROWS, UNMATCHED, patch };
