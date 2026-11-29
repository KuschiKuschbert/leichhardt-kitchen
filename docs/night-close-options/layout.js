/* Navigation for the five independent Night close studies. The work books own all entries. */
const layoutShortSteps = ['Pack down', 'Cleaning', 'Wastage', 'Mon prep', 'Orders'];
const layoutStockRoute = [2, 3, 4, 0, 1];
const layoutQuestions = [
  'What needs packing down?',
  'Which cleaning jobs are left?',
  'What went to waste?',
  'What needs prepping tomorrow?',
  'What stock do you need?'
];

function layoutButton(action, label, glyph, value, style = '') {
  const attr = value === undefined ? '' : ' data-val="' + esc(value) + '"';
  return '<button type="button" class="btn nc-btn ' + style + '" data-act="' + action + '"' + attr + '>' +
    (glyph ? icon(glyph, 18) : '') + '<span>' + esc(label) + '</span></button>';
}

function layoutSectionPicker() {
  return '<details class="nc-section-picker"><summary aria-label="Choose work section, ' + esc(s.section) +
    ' selected">' + icon('section', 18) + '<span>' + esc(s.section) + '</span>' + icon('down', 14) +
    '</summary><div class="nc-section-list">' + sections.map(name =>
      '<button type="button" data-act="section" data-val="' + esc(name) + '" aria-pressed="' +
      (s.section === name) + '">' + esc(name) + (s.section === name ? icon('check', 16) : '') + '</button>'
    ).join('') + '</div></details>';
}

function layoutBar(withSection = true) {
  return '<div class="nc-utility">' + layoutButton('back-service', 'Back to service', 'back', undefined, 'quiet') +
    '<div class="nc-utility-end"><span class="nc-date">' + icon('moon', 15) + 'Sun 29 Nov</span>' +
    (withSection ? layoutSectionPicker() : '') + '</div></div>';
}

function layoutStatus(step, section) {
  const state = statusFor(step, section);
  return '<span class="nc-status' + (state.done ? ' is-checked' : '') + '">' +
    (state.done ? icon('checkcircle', 15) : '<span class="nc-open-dot" aria-hidden="true"></span>') +
    '<span>' + esc(state.label) + '</span></span>';
}

function layoutJumpList() {
  return '<details class="nc-jump"><summary>' + icon('list', 17) +
    'Choose a step' + icon('down', 14) + '</summary><div>' +
    steps.map((title, k) => '<button type="button" data-act="step" data-val="' + k + '" aria-current="' +
      (k === s.step ? 'step' : 'false') + '"><span>' + icon(stepIcons[k], 17) + esc(title) +
      '</span>' + layoutStatus(k, s.section) + '</button>').join('') + '</div></details>';
}

function layoutForward(k, order = [0, 1, 2, 3, 4]) {
  const next = order[order.indexOf(k) + 1];
  return next === undefined ? layoutButton('summary', 'Review close', 'arrow') :
    layoutButton('next', 'Next · ' + steps[next], 'arrow');
}

function layoutFoot(k, order = [0, 1, 2, 3, 4], backLabel) {
  const previous = order[order.indexOf(k) - 1];
  const back = backLabel ? layoutButton('board', backLabel, 'back', undefined, 'quiet') :
    previous !== undefined ? layoutButton('prev', 'Previous', 'back', undefined, 'quiet') : '';
  return '<nav class="nc-foot" aria-label="Guide navigation">' + back +
    '<div class="nc-push-right">' + layoutForward(k, order) + '</div></nav>';
}

function layoutBookLink(k) {
  return layoutButton('book', 'Open ' + books[k], 'book', k, 'quiet nc-book-link');
}

function layoutTicket(k) {
  return '<section class="nc-layout nc-ticket">' + layoutBar() +
    '<article class="nc-ticket-paper"><header class="nc-ticket-head"><div><span class="eyebrow">Closing ticket</span>' +
    '<h1>' + esc(layoutQuestions[k]) + '</h1></div><div class="nc-ticket-count"><b>' + (k + 1) +
    '</b><span>of 5</span></div></header><div class="nc-ticket-rule" aria-hidden="true"></div>' +
    '<div class="nc-ticket-meta"><span>' + icon(stepIcons[k], 18) + esc(steps[k]) + '</span>' +
    layoutJumpList() + '</div><div class="nc-ticket-work">' + workPanel(k, s.section) + '</div>' +
    layoutFoot(k) + '</article><div class="nc-external">' + layoutBookLink(k) + '</div></section>';
}

function layoutStationRows(section) {
  return steps.map((title, k) =>
    '<button type="button" class="nc-job" data-act="step" data-val="' + k + '" data-layout-section="' +
    esc(section) + '"><span class="nc-job-glyph">' + icon(stepIcons[k], 19) +
    '</span><span class="nc-job-words"><b>' + esc(title) + '</b>' + layoutStatus(k, section) +
    '</span>' + icon('arrow', 16) + '</button>').join('');
}

function layoutSectionBoard() {
  const ordered = [s.section, ...sections.filter(name => name !== s.section)];
  return '<section class="nc-layout nc-board">' + layoutBar(false) +
    '<header class="nc-board-title"><div><span class="eyebrow">' + icon('grid', 16) +
    'Night close</span><h1>Section board</h1></div><p>Choose a job in any section.</p></header>' +
    '<div class="nc-lanes">' + ordered.map(name => '<article class="nc-lane"><header>' +
      '<div><span class="nc-lane-note">' +
      (s.device === 'shared' && name === s.station ? 'This screen' : name === s.mine ? 'Your section' : 'Section') +
      '</span><h2>' + esc(name) + '</h2></div><span class="nc-lane-count">' + checkCount(name) + ' / 5</span></header>' +
      '<div class="nc-lane-jobs" aria-label="' + esc(name) + ' jobs">' + layoutStationRows(name) +
      '</div></article>').join('') + '</div><div class="nc-board-review">' +
    layoutButton('summary', 'Review close', 'clipboard', undefined, 'quiet') + '</div></section>';
}

function layoutBoardJob(k) {
  return '<section class="nc-layout nc-board">' + layoutBar() +
    '<div class="nc-assigned"><header class="nc-assigned-head"><span class="eyebrow">' + icon('grid', 16) +
    'Section board</span><h1>' + esc(steps[k]) + '</h1><div class="nc-assigned-meta"><span>' + icon('section', 16) +
    esc(s.section) + '</span>' + layoutStatus(k, s.section) + '</div></header>' +
    '<div class="nc-assigned-work">' + workPanel(k, s.section) + '</div>' +
    layoutFoot(k, undefined, 'Section board') + '</div><div class="nc-external">' + layoutBookLink(k) + '</div></section>';
}

function layoutBookTrail(k) {
  const currentBook = k < 2 ? 0 : k;
  const stops = [0, 2, 3, 4];
  return '<section class="nc-layout nc-trail">' + layoutBar() +
    '<div class="nc-trail-label">' + icon('route', 17) + '<span>Night close</span><i></i><span>Book trail</span></div>' +
    '<nav class="nc-book-tabs" aria-label="Books on the close route">' + stops.map(index =>
      '<button type="button" data-act="step" data-val="' + index + '" aria-current="' +
      (index === currentBook ? 'page' : 'false') + '">' + icon(index === 0 ? 'clean' : stepIcons[index], 20) +
      '<span>' + esc(books[index]) + '</span></button>').join('') + '</nav>' +
    '<article class="nc-book-spread"><header class="nc-book-cover"><span class="eyebrow">Kitchen book</span>' +
    '<h1>' + esc(books[k]) + '</h1><div>' + esc(s.section) + ' <span>·</span> ' +
    (k === 3 ? 'Monday 30 November' : 'Sunday 29 November') + '</div></header>' +
    (k < 2 ? '<nav class="nc-cleaning-choices" aria-label="Cleaning pages">' + [0, 1].map(index =>
      '<button type="button" data-act="step" data-val="' + index + '" aria-current="' +
      (k === index ? 'page' : 'false') + '">' + esc(index ? 'Cleaning jobs' : 'Pack down') + '</button>').join('') +
      '</nav>' : '') + '<div class="nc-trail-work">' + workPanel(k, s.section) + '</div></article>' +
    '<div class="nc-trail-end"><span>' + icon('route', 16) + 'Close step ' + (k + 1) + ' of 5</span>' +
    layoutBookLink(k) + '</div>' + layoutFoot(k) + '</section>';
}

function layoutStockKey() {
  return 'night-stock-walk|' + s.currentUser + '|' + s.section;
}

function layoutStockItem() {
  const value = drafts[layoutStockKey()];
  return typeof value === 'string' ? value : '';
}

function layoutCaptureCard() {
  const item = layoutStockItem();
  const labels = ['Log wastage', 'Add prep', 'Request stock'];
  return '<article class="nc-stock-card"><header><span class="nc-stock-glyph">' + icon('pen', 21) +
    '</span><div><h2>Use an ingredient</h2><p>Carry the name into the book you choose.</p></div></header>' +
    '<label for="nc-stock-name">Ingredient</label><input id="nc-stock-name" data-layout-input="stock" type="text" maxlength="120" autocomplete="off" placeholder="e.g. Carrots" value="' +
    esc(item) + '"><div class="nc-stock-dests">' + [2, 3, 4].map((index, pos) =>
      '<button type="button" data-act="step" data-val="' + index + '" data-layout-item="true"' +
      (item.trim() ? '' : ' disabled') + '>' + icon(stepIcons[index], 20) + '<span>' + labels[pos] +
      '</span>' + icon('arrow', 16) + '</button>').join('') + '</div></article>';
}

function layoutStockBoard() {
  return '<section class="nc-layout nc-stock">' + layoutBar() +
    '<header class="nc-stock-head"><span class="eyebrow">' + icon('moon', 16) +
    'Night close</span><h1>Stock walk</h1></header><div class="nc-stock-spread">' + layoutCaptureCard() +
    '<aside class="nc-stock-rest"><div class="nc-stock-rest-head"><h2>Section jobs</h2><span>' +
    checkCount(s.section) + ' / 5 checked</span></div><div class="nc-lane-jobs">' + layoutStationRows(s.section) +
    '</div></aside></div><div class="nc-board-review">' +
    layoutButton('summary', 'Review close', 'clipboard', undefined, 'quiet') + '</div></section>';
}

function layoutStockWork(k) {
  const item = layoutStockItem().trim();
  const stockLabel = k > 1 && item ? '<span class="nc-stock-current">' + icon('pen', 16) +
    '<span>Walking with <strong>' + esc(item) + '</strong></span></span>' : '';
  return '<section class="nc-layout nc-stock">' + layoutBar() +
    '<article class="nc-stock-page"><header><div class="nc-stock-top"><span class="eyebrow">' + icon('route', 16) +
    'Stock walk</span>' + stockLabel + '</div><h1>' + esc(steps[k]) + '</h1></header>' +
    '<div class="nc-stock-form">' + workPanel(k, s.section) + '</div>' +
    '<div class="nc-stock-switch">' + layoutButton('board', 'Stock walk', 'grid', undefined, 'quiet') +
    layoutBookLink(k) + '</div>' + layoutFoot(k, layoutStockRoute) + '</article></section>';
}

function layoutSectionIndex(k) {
  return '<aside class="nc-index"><div class="nc-index-title"><span class="eyebrow">Section notebook</span><h2>' +
    esc(s.section) + '</h2><span class="nc-index-count">' + checkCount(s.section) + ' of 5 checked</span></div>' +
    '<nav class="nc-index-steps" aria-label="Close steps in ' + esc(s.section) + '">' + steps.map((title, i) => {
      const state = statusFor(i, s.section);
      return '<button type="button" data-act="step" data-val="' + i + '" aria-current="' +
        (i === k ? 'step' : 'false') + '" aria-label="' + esc(title + ', ' + state.label) + '">' +
        '<span class="nc-index-symbol">' + icon(state.done ? 'checkcircle' : stepIcons[i], 19) +
        '</span><span class="nc-index-copy"><strong>' + esc(title) + '</strong><small>' + esc(state.label) +
        '</small></span><span class="nc-index-short" aria-hidden="true">' + esc(layoutShortSteps[i]) +
        '</span></button>';
    }).join('') + '</nav></aside>';
}

function layoutNotebook(k, showUtility = true) {
  return '<section class="nc-layout nc-notebook">' + (showUtility ? layoutBar() : '') +
    '<div class="nc-binder"><header class="nc-binder-head"><div class="nc-binder-brand">' + icon('book', 23) +
    '<strong>Night close</strong></div><span class="nc-binder-service">Sunday dinner</span>' +
    '<span class="nc-binder-progress">' + checkCount(s.section) + ' of 5 checked</span></header><div class="nc-pages">' +
    layoutSectionIndex(k) + '<article class="nc-writing"><header class="nc-writing-head"><div>' +
    '<span class="eyebrow">Step ' + (k + 1) + ' of 5</span><h1>' + esc(steps[k]) + '</h1></div>' +
    layoutBookLink(k) + '</header><div class="nc-notebook-work">' + workPanel(k, s.section) + '</div>' +
    layoutFoot(k) + '</article></div></div></section>';
}

function guideHTML() {
  const k = s.step;
  switch (s.variant) {
    case 'A': return layoutTicket(k);
    case 'B': return s.board ? layoutSectionBoard() : layoutBoardJob(k);
    case 'C': return layoutBookTrail(k);
    case 'D': return s.board ? layoutStockBoard() : layoutStockWork(k);
    default: return layoutNotebook(k);
  }
}

function layoutInput(el) {
  if (el.dataset.layoutInput !== 'stock') return;
  drafts[layoutStockKey()] = el.value;
  saveDrafts();
  const card = el.closest('.nc-stock-card');
  for (const button of card.querySelectorAll('[data-layout-item]')) button.disabled = !el.value.trim();
}

function layoutAction(name, val, el) {
  if (name === 'step' && el.dataset.layoutSection && sections.includes(el.dataset.layoutSection)) {
    s.section = el.dataset.layoutSection;
  }
  if (s.variant !== 'D') return false;
  let target;
  if (name === 'step' && el.hasAttribute('data-layout-item')) target = Number(val);
  if (name === 'next' || name === 'prev') {
    const position = layoutStockRoute.indexOf(s.step);
    target = layoutStockRoute[position + (name === 'next' ? 1 : -1)];
  }
  const item = layoutStockItem().trim();
  if (item && target >= 2 && target <= 4) seedItem(s.section, target, item);
  return false;
}
