'use strict';

const stationBooks = [
  ['prep', 'Prep'],
  ['orders', 'Orders'],
  ['waste', 'Wastage'],
  ['clean', 'Cleaning']
];

function stationBar(ctx) {
  if (ctx.page === 'close' || ctx.page === 'recap') {
    return `<div class="st-guide-tools">
      <button type="button" class="st-link" data-station="books" aria-expanded="${Boolean(ctx.pickerOpen)}">${icon('book', 18)}Open a book</button>
    </div>`;
  }
  return `<nav class="st-return" aria-label="Pack down">
    <button type="button" class="st-return-button" data-station="return">${icon('back', 18)}Return to pack down</button>
    <span>${esc(ctx.section)} · ${esc(ctx.count)} of 5 checked</span>
  </nav>`;
}

function stationBookPicker(ctx) {
  return `<section class="st-picker" aria-labelledby="st-picker-title">
    <header><div><h2 id="st-picker-title" tabindex="-1">Open a book</h2>
    <p>Return to ${esc(ctx.section)} pack down when you save, tap Return, or leave the book idle for two minutes. An open draft waits.</p></div>
    <button type="button" class="st-link st-dismiss" data-station="dismiss-picker" aria-label="Close book picker">${icon('close', 18)}</button></header>
    <div class="st-book-options">${stationBooks.map(([key, title]) =>
      `<button type="button" class="st-book-choice" data-station="open-book" data-book="${key}">${icon(key, 20)}<span>${title}</span>${icon('arrow', 16)}</button>`
    ).join('')}</div></section>`;
}

function stationLock(ctx) {
  const demoPeople = ['Cook 1', 'Cook 2'];
  const title = ctx.unlocking ? 'Choose a demo cook' : 'Kitchen locked';
  const actions = ctx.unlocking
    ? `<div class="st-persons">${demoPeople.map(person =>
        `<button type="button" class="st-person" data-station="choose-person" data-person="${person}" aria-pressed="${ctx.selectedPerson === person}">${person}</button>`
      ).join('')}</div>
      <button type="button" class="nt-button nt-action" data-station="confirm-pin" ${demoPeople.includes(ctx.selectedPerson) ? '' : 'disabled'}>Simulate verified PIN</button>`
    : '<button type="button" class="nt-button nt-action" data-station="unlock">Unlock with PIN</button>';
  return `<main class="st-lock" aria-labelledby="st-lock-title">
    <section class="st-lock-card"><span class="st-lock-brand">${icon('book', 22)}Kitchen Book</span>
    <h1 id="st-lock-title" tabindex="-1">${title}</h1>
    <p>${ctx.unlocking ? 'Choose a fictional cook and use the demo button below.' : 'Use your own PIN to open the kitchen.'}</p>
    ${actions}</section></main>`;
}

function stationPending(ctx) {
  return `<div class="nt-phase-text st-pending">${icon('clock', 20)}<div>
    <strong>Pack down starts after this entry</strong>
    <small>Save this entry when you’re ready, or keep your draft.</small>
  </div></div><button type="button" class="nt-button" data-station="finish-entry">Keep draft &amp; start pack down</button>`;
}

function stationFinished(ctx) {
  if (ctx.count !== 5) return '';
  return `<section class="st-finished" aria-labelledby="st-finished-title">
    <div class="st-finished-mark">${icon('checkcircle', 34)}</div>
    <div class="st-finished-words"><h1 id="st-finished-title" tabindex="-1">${esc(ctx.section)} close complete</h1>
    <p>All five steps checked for this section.</p></div>
    <div class="st-finished-actions"><button type="button" class="nt-button nt-action" data-station="leave-finished">Back to service</button>
    <button type="button" class="st-link" data-station="see-handover">See handover</button></div>
  </section>`;
}
