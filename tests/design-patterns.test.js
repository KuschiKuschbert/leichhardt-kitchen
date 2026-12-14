// Design and behaviour patterns (head chef, 8 Nov 2026: "maintain consistency"). docs/design-patterns.md names the pieces
// a new screen is built from; this file keeps that page true. Every class, colour token and helper below is one the page
// names: if one is renamed or removed, this fails, so the page and the code change together (a test may not read docs/,
// CLAUDE.md, so the names live here as well). It also fails when a file declares one top-level function or var name
// twice: the second silently replaces the first (7 Nov 2026, a var and a function both called tmMine in js/prep.js).
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const list = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.js')).map(f => dir + '/' + f);
const jsFiles = ['js', 'js/lib', 'js/seasonal'].filter(d => fs.existsSync(path.join(root, d))).flatMap(list);
const css = fs.readdirSync(path.join(root, 'css')).filter(f => f.endsWith('.css')).map(f => read('css/' + f)).join('\n');
const js = jsFiles.map(read).join('\n');

// the names docs/design-patterns.md uses, by section
const CLASSES = [
  'page-swiping', 'page-swipe-surface',
  'wall-sign', 'wall-hint',
  'lp-wrap', 'lp-slot', 'lp', 'lp-h', 'lp-i', 'lp-chk', 'lp-line', 'lp-bad', 'lp-miss', 'hm-missed',
  // cooling on the locked screen (14 Dec 2026)
  'lc', 'lc-h', 'lc-due', 'lc-how', 'lc-bad',
  'hm-welcome', 'hm-welcome-long', 'hm-welcome-compact', 'hm-say', 'nb-tmr-n', 'nb-pw-row', 'mascot', 'mascot-host', 'mascot-still', 'nb-fin', 'nb-fin-art', 'nb-fin-w', 'nb-fin-say', 'nb-fin-sec', 'tm-glance', 'tm-dishy', 'tm-dishy-k', 'tm-dishy-svc', 'tm-off-btn', 'tm-off-pick', 'tm-off-names', 'tm-offline', 'tm-off-k', 'tm-off-one', 'tm-off-back', 'tm-off-day', 'tm-home-off', 'tm-dishy-warn', 'hm-dishy', 'hm-day-dishy', 'nb-scene', 'nb-w40', 'nb-w28', 'nb-f192', 'nb-f96', 'nb-f64', 'nb-f48', 'nb-f0', 'nb-noart', 'p-toast-two', 'p-toast-say',
  'up-heading', 'up-toggle', 'up-jobs', 'up-cue',
  'su-last-kind', 'su-last-wide', 'su-last-dow',
  'su-attn', 'su-warn', 'su-portion-dishes', 'su-portion-fold', 'su-portion-hint',
  // Sales links and Order from sales (13 Dec 2026): the count that adds up, the ticks, the open dish in the dock, the sum, the answer first
  'su-sales-count', 'su-sales-tick', 'su-dock-linking', 'su-sales-sum', 'su-q', 'su-plan-answer', 'su-plan-sum',
  // the recipe cards fill the one-dish link (13 Dec 2026, step 2): where it came from, the trim question, what was not filled
  'su-card-line', 'su-card-hint', 'su-card-rest', 'su-trim', 'su-trim-sum', 'su-card-ask', 'su-sales-wait', 'su-sales-cover', 'su-sales-alike',
  'ko-row', 'ko-chip', 'ko-say',
  'fe-list-tools', 'fe-contact-row', 'fe-tcell', 'fe-time', 'fe-tsay', 'fe-tq', 'fe-tamb', 'fe-tl', 'fe-tl-o',
  'cooling-clock', 'cooling-clock-status', 'cooling-chip', 'cooling-menu', 'cooling-row', 'cooling-start', 'cooling-status', 'cooling-error',
  'ux-swipe', 'ux-swipe-handle', 'ux-swipe-dragging',
  'ux-modal', 'ux-modal-close', 'ux-modal-head', 'ux-modal-title', 'ux-modal-grip', 'ux-modal-shade',
  'nb-prog', 'p-card', 'p-h', 'hint', 'btn-row', 'btn', 'dark', 'p-link', 'p-err', 'chip', 'ux-picker', 'hm-team-staff', 'hm-staff-first', 'hm-rota', 'hm-tp-move', 'hm-starts', 'hm-st', 'hm-st-t', 'hm-st-n', 'hm-st-sec', 'hm-st-back', 'hm-st-again', 'hm-st-now', 'hm-st-none', 'is-gone',
  'el-log', 'el-top', 'el-row', 'el-head', 'el-kind', 'el-state', 'el-msg', 'el-src', 'el-line', 'el-pre', 'el-acts', 'el-status', 'el-cap',
  'nt-wrap', 'nt-bg', 'nt', 'nt-grip', 'nt-in', 'nt-head', 'nt-eb', 'nt-h', 'nt-date', 'nt-body', 'nt-foot', 'nt-got', 'nt-got-slot',
  'tm-chip', 'wtop-icons', 'rb-venue', 'is-due', 'nb-pw', 'nb-tmset', 'nb-tmday', 'tm-fold', 'nb-ai', 'nb-aw', 'nb-onslot', 'nb-hbar', 'wb-list', 'nb-sgr', 'nb-sgadd', 'o-cut-fold', 'o-cut-cue', 'o-cut-action', 'o-cut-more', 'dl-at', 'dl-dot', 'dl-rb', 'hm-board', 'hm-a', 'hm-paper', 'hm-sec', 'w-secs', 'tr-card', 'tr-cv', 'tr-ret', 'fn-c0', 'fn-cnext', 'fn-end', 'fn-quiet', 'fn-svc-board', 'fn-svc-cd', 'fn-svc-diet', 'fn-svc-k', 'fn-svc-kin', 'fn-svc-kslot', 'fn-svc-kmore', 'fn-svc-shelf', 'fn-svc-trip', 'fn-ws', 'fn-svc-wl', 'jumps', 'ch-grid', 'ch-line', 'find-i',
  'set-block', 'label', 'a-ch-h', 'dsh-need-miss', 'rec-attn', 'rec-attn-n', 'cln-weigh-row', 'cln-weigh-ctl', 'cln-weigh-h', 'cln-weigh-filter', 'cln-weigh-dock', 'cln-kind', 'cln-weigh-err', 'cln-days', 'cln-days-sum', 'cln-day-row', 'cln-day-staff', 'cln-days-save', 'cln-sug-wrap', 'cln-sug-start', 'cln-sug-off', 'cln-sug-sum', 'cln-sug-rules', 'cln-sug-list', 'cln-sug-row', 'cln-sug', 'cln-sug-state', 'cln-sug-dock', 'rec-miss', 'rec-miss-h', 'rec-who', 'rec-sec-h', 'clk-sec', 'clk-quiet', 'clk-look', 'clk-acts', 'clk-form', 'c-tools', 'c-tool', 'c-tool-go', 'a-tablewrap', 'a-table', 'a-plain', 'sk-c', 'a-legend', 'dsh-inbox', 'dsh-dtile', 'dsh-cmp', 'dsh-charts-btn', 'tm-learn', 'a-find', 'fd-sheet', 'a-g-c', 'wm-tile', 'wm-due',
  'ps-viewbar', 'ps-minimum', 'ps-grid', 'ps-section', 'ps-fields', 'ps-form-grid', 'ps-catalogue-row', 'ps-standard',
  'ad-admin', 'ad-layout', 'a-nav', 'ad-main', 'ad-heading', 'a-tabs', 'a-pane',
  'nt-dot', 'nt-meta', 'nt-at', 'g-mode', 'g-bar', 'g-vplay', 'gv-frame', 'g-vnone', 'tv-row', 'g-vmove', 'g-vloop', 'g-vposter', 'g-vring', 'g-vsoon', 'tm-tl', 'tm-tlbar', 'dr-run', 'dr-oh', 'st-av', 'st-can', 'todo-more',
  'todo-notebook', 'todo-book', 'todo-bookhead', 'todo-spine', 'todo-work', 'todo-formtitle', 'todo-status', 'todo-privacy',
  'tm-notebook', 'tm-nbook', 'tm-nhead', 'tm-nspine', 'tm-work', 'tm-viewbar', 'tm-shift-scroll', 'tm-dayperson', 'tm-away-slot',
  'tm-weeknav', 'tm-daypick',
  'nb-later', 'pa-cal', 'pa-for', 'pa-n', 'pa-row',
  'rcp-row', 'rcp-papers', 'rcp-paper', 'rcp-bar', 'rcp-go',
  'ys-offer', 'ys-offer-t', 'ys-offer-b', 'ys-offer-err', 'ys-st', 'ys-frame', 'ys-tex', 'ys-bars', 'ys-skip', 'ys-pan', 'ys-tap', 'ys-nav', 'ys-paper', 'ys-still',
  'mg-ing-field', 'mg-with-ing-panel', 'mg-ing-panel', 'mg-ing-panel-head',
  'pp-workspace', 'pp-head', 'pp-row', 'pp-main', 'pp-name-toggle', 'pp-can', 'pp-st', 'pp-editor', 'pp-acts', 'pp-ed', 'pp-ticks', 'pp-leave', 'a-gone', 'lv-tool', 'is-lock',
  'tm-focus-page', 'tm-date-controls', 'tm-week-reveal', 'tm-row-fields', 'tm-row-summary', 'tm-detail-workbench', 'tm-focus-grid', 'tm-focus-save', 'tm-live-strip', 'tm-focus-panel', 'tm-admin-plan',
  'tm-grid', 'tm-grid-head', 'tm-grid-row', 'tm-grid-who', 'tm-grid-sh', 'tm-grid-count', 'tm-grid-cell', 'tm-grid-off', 'tm-grid-brk', 'tm-grid-note', 'tm-bench-shifts', 'tm-occ-add', 'tm-occ-row', 'a-sh-occ',
  'tm-short-line', 'tm-short-mark', 'tm-roster-flag', 'tm-short-band', 'tm-short-fact', 'tm-short-tf', 'tm-short-why', 'tm-short-row', 'tm-short-link', 'tm-short-accept', 'is-short-here', 'has-short',
  'tm-plan', 'tm-planhead', 'tm-plan-svcs', 'tm-plan-hours', 'tm-tlrow', 'tm-tlrow-main', 'tm-tlrow-day', 'tm-rowbar', 'tm-rowticks', 'tm-tlsvc', 'tm-tlsvc-head', 'tm-tlsvc-name', 'tm-tlsvc-sec', 'tm-tlsvc-more', 'tm-tlday', 'tm-brline', 'tm-brone', 'tm-braddwho', 'tm-tloff', 'tm-tlundo', 'tm-tlrole', 'tm-tlhint', 'tm-rostered', 'tm-rostered-k', 'tm-hrs', 'a-sh-busy', 'a-sh-need', 'a-sh-bnote',
  'tm-person-row', 'tm-person-details', 'tm-planstate', 'tm-next-overview', 'tm-roster', 'tm-roster-days', 'tm-roster-missing', 'tm-roster-time', 'tm-roster-link', 'tm-roster-links',

'tm-worksheet', 'tm-worksheet-head', 'tm-person-head', 'tm-person-section', 'tm-quick-add', 'tm-quick-people', 'tm-quick-services',
  'cln-page', 'cln-book', 'cln-row', 'cln-day-pick', 'cln-form', 'cln-detail', 'cln-task-detail', 'cln-occurrence', 'cln-checks', 'cln-import', 'cln-packdown', 'cln-packdown-title', 'cln-temperature',
  'cln-chef-page', 'cln-fold', 'cln-fold-toggle', 'cln-repeat-browser', 'cln-repeat-layout', 'cln-template-summary', 'cln-editor',
  // section cleaning (25 Nov 2026): the small line that says how often, the Load panel and the first date notice
  'cln-often', 'cln-section-import', 'cln-first-date', 'cln-mine', 'cln-mine-title', 'cln-rest-title',
  // design M (26 Nov 2026): a cook's count in plain ink, a station screen's band, the temperature line after the cook's jobs
  'cln-count', 'cln-you', 'cln-temp-line', 'cln-split', 'cln-others',
  // Cleaning by day (1 Dec 2026): the station layout, its own section clean and one line per other section
  'cln-station', 'cln-station-list', 'cln-station-hd', 'cln-station-rest', 'cln-own-clean', 'cln-line', 'cln-line-toggle', 'cln-line-name', 'cln-line-state', 'cln-line-cue', 'cln-line-body',
  // Night close (1 Dec 2026): the step's name, Finish, when the books were checked, Open a book, a refused row
  'nc-step', 'nc-next', 'nc-finish', 'nc-read', 'nc-more', 'nc-books', 'nc-lines', 'nc-done', 'cln-close', 'is-refused',
  // Night close friction (1 Dec 2026): on a shared screen, who ticks go to, with Someone else
  'cln-who',
  // Night close motion (1 Dec 2026): a Done step's tick and underline, a new step's work rising in
  'nc-tick', 'nc-in',
  // Felt taps (1 Dec 2026): a sheet's redrawn copy keeps still, a Cleaning tick confirmed, a recipe tick drawn
  'ux-modal-still', 'is-saved-now', 'is-just',
  // Felt taps, round 2 (1 Dec 2026): a confirmed trip's wash, a guide step rising in, a page fading in
  'is-out-now', 'lk-rise', 'lk-fade-in',
  // Pack down in one tap (2 Dec 2026): a job's checks as one line under its name
  'cln-checks-line',
  // Use a spreadsheet (2 Dec 2026): the bar in Repeat jobs and the check of what the book read
  'cln-sheet', 'cln-sheet-file', 'cln-sheet-done', 'cln-sheet-review', 'cln-sheet-count', 'cln-sheet-bad', 'cln-sheet-list', 'cln-sheet-row', 'cln-sheet-tag',
  'pp-sheet', 'pp-sheet-file', 'pp-sheet-review', 'pp-sheet-count', 'pp-sheet-list',
  'ps-sheet', 'ps-sheet-file', 'ps-sheet-review', 'ps-sheet-count', 'ps-sheet-list',
  'su-sheet', 'su-sheet-file', 'su-sheet-review', 'su-sheet-count', 'su-sheet-dropped', 'su-sheet-list',
  // Chef first change links (2 Dec 2026): quiet p-links to the editor that holds what the page shows
  'tm-change', 'o-cut-change', 'ps-change', 'al-change', 'sec-change',
  // Holiday orders, step 2b (3 Dec 2026): the month of days to tap
  'hol-cal', 'hol-cal-m', 'hol-cal-g', 'hol-cal-w', 'hol-cal-d', 'hol-cal-n', 'hol-cal-s',
  // Change this job (2 Dec 2026): a chef's quiet link in a job's details to the editor in Repeat tasks
  'cln-change',
  'dr-notebook', 'dr-book', 'dr-bookhead', 'dr-usual', 'dr-work', 'dr-spine', 'dr-people',
  'is-leaving', 'nb-offw', 'nb-fnoff', 'fn-next-off', 'nb-forfn', 'nb-tick-status', 'p-toast-chip',
  'fn-daycard', 'fn-dp-tog', 'fn-dp-miss', 'fn-dp-g', 'fn-paper-prep', 'fn-paper-fns', 'fn-paper-fn',
  'ev-card', 'ev-h', 'ev-not', 'ev-old', 'ev-wk', 'ev-wl', 'ev-src', 'ev-one', 'ev-short', 'tm-ev', 'fn-nw',
  'fn-ahead', 'fn-ahead-b', 'fn-ahead-l', 'fn-ahead-t', 'fn-ahead-n', 'fn-ahead-p', 'fn-ahead-more', 'fn-ahead-hide', 'is-ahead',
  'fn-hm', 'fn-hm-line', 'fn-hu', 'fn-hu-got', 'fn-hu-undo', 'fn-ahead-ack', 'fn-wk', 'fn-seen', 'fn-seen-l', 'fn-seen-r', 'fn-seen-t',
  'o-fn-tag', 'o-fn-when', 'o-fn-for', 'o-fn-held', 'fno-order', 'fno-tick', 'fno-allocations', 'fno-roster', 'fno-feedback',
  'lk-fb', 'lk-ftag', 'lk-fillnote', 'lk-weigh', 'lk-why',
  'dl-heading-line', 'dl-records-jump',
  // the consistency sweep, step 3 (20 Nov 2026): the main button, corners, the destructive look and the chosen state
  // the consistency sweep, step 3 (20 Nov 2026): every search the pill, one Save bar frame, the function form's bar, empty lists
  'tr-list-head',
  'lk-del', 'nt-later', 'mlp-go', 'mlp-later', 'sheet-o', 'ps-pick', 'view-opt', 'nb-tab', 'nb-onbtn', 'mg-sw', 'fn-more', 'gz-b', 'su-use', 'p-toast-btn', 'upd-bar',
  // the day control and its step chips, the supplier mark (the consistency sweep, step 3, 20 Nov 2026)
  'find-wrap', 'sv-dock', 'a-savebar', 'mg-bar', 'fe-bar', 'fe-live', 'fe-btns', 'fe-body', 'fe-out', 'fe-side', 'a-tab-echo', 'dsh-head-echo', 'fn-out-slot', 'su-order-actions', 'empty', 'ux-table-empty', 'lv-none', 'nt-none', 'nb-empty', 'fn-strip-l', 'fn-strip-stale', 'fn-strip-in', 'is-strip', 'p-readerr', 'nb-nav', 'nav-step', 'o-dayctl', 'cut-mark'
];
const TOKENS = ['--lift-raised', '--lift-float', '--lift-float-up', '--lift-dock', '--ink', '--wall-ink', '--paper', '--bg', '--muted', '--faint', '--line', '--accent', '--accent-ink', '--tag', '--done', '--done-ink',
  '--bar', '--bar-text', '--display', '--body', '--r-act', '--r-pick', '--small-ink', '--hit',
  '--bad-ink', '--bad-tint', '--bad-on-dark', '--done-on-dark',
  '--surface-work', '--surface-work-edge', '--surface-people', '--surface-people-edge', '--surface-paper', '--surface-reference', '--del-ink'];
const HELPERS = ['stripItems', 'stripInner', 'staleWords', 'prepStrip', 'prepPlaceSave', 'prepPlaceBack', 'tmShortPaint', 'tmShortOf', 'tmBusy', 'tmShortView', 'tmShortBandHTML', 'tmOkCovers', 'tmOkKeep', 'homeHeading', 'homeWords', 'signInBlock', 'lastNext', 'homeWelcomeWords', 'homeWelcomePaint', 'whoNamePaint', 'tmIcon', 'retrySoon', 'waiting', 'cacheOnly', 'inkLabel', 'inkWait', 'mnName', 'AdaptivePicker', 'SwipeDismiss', 'ModalFrame', 'enhance', 'readErr', 'readRetry',
  'svButton', 'svStart', 'svDone', 'svFail', 'svLine', 'errMsg', 'failed', 'toast', 'slipName', 'arm', 'armed', 'W', 'canW',
  'ovPush', 'ovDone', 'trapTab', 'sheetOpen', 'sheetBusy', 'sheetNext', 'lvHTML', 'homeSlot', 'homePaint', 'homeRotaHTML', 'tmAwayHTML', 'tmNextHTML', 'tmGridShifts', 'tmPlanRowHTML', 'tmPlanHeadHTML', 'tmBarHTML', 'tmGridCellHTML', 'tmAwayPaint', 'tmAwayHidden', 'dkRunHTML', 'dkTeamHTML', 'dkFormHTML', 'panelShellHTML', 'psPanelHTML', 'psHintHTML', 'psReferenceHTML', 'psRolloutHTML',
  'fnOrdTag', 'orderTag', 'fnoHTML', 'platterNeeds', 'fbHTML', 'ftagHTML', 'fillAfterTap'];
const GLOBALS = ['ICON', 'LK_UX', 'LK_PREP_STANDARDS'];
HELPERS.push('pageSwipeFrom', 'navList', 'armCls', 'findWrap');
HELPERS.push('dayNavHTML');

const missing = [];
CLASSES.forEach(c => { if (!new RegExp('\\.' + c.replace(/[-]/g, '\\-') + '(?![A-Za-z0-9_-])').test(css)) missing.push('.' + c); });
// A name here must be built by some code, not only styled (13 Dec 2026): CSS for a class nothing builds is dead weight on every phone.
// A name made from a prefix, such as 'dsh-h' + n, is listed in BUILT_FROM_PREFIX with the prefix it comes from.
// The old Today's team names are held until the head chef says go (docs/open-work.md, item 14), then they leave with their styles.
// tm-grid is not in item 14's list, but it is the old grid those rows sat in, so it waits with them.
const BUILT_FROM_PREFIX = {};
const HELD_ITEM_14 = ['tm-viewbar', 'tm-dayperson', 'tm-row-fields', 'tm-row-summary', 'tm-grid', 'tm-grid-row', 'tm-grid-brk', 'tm-grid-note', 'tm-bench-shifts', 'tm-worksheet-head', 'tm-person-head', 'tm-person-section'];
const codeText = read('index.html') + '\n' + js;
const unbuilt = CLASSES.filter(c => !HELD_ITEM_14.includes(c) && !(BUILT_FROM_PREFIX[c] ? codeText.includes(BUILT_FROM_PREFIX[c]) : new RegExp('(?<![A-Za-z0-9_-])' + c.replace(/-/g, '\\-') + '(?![A-Za-z0-9_-])').test(codeText)));
assert.deepEqual(unbuilt, [], 'docs/design-patterns.md names these classes, but no code builds them: ' + unbuilt.join(', ') + '. Remove them with their styles, or list the prefix that builds them.');
TOKENS.forEach(t => { if (!new RegExp(t.replace(/[-]/g, '\\-') + '\\s*:').test(css)) missing.push(t); });
HELPERS.forEach(h => { if (!new RegExp('function ' + h + '\\s*\\(').test(js)) missing.push(h + '()'); });
GLOBALS.forEach(g => { if (!new RegExp('(var|const|window\\.)\\s*' + g + '\\s*=').test(js)) missing.push(g); });
assert.deepEqual(missing, [], 'docs/design-patterns.md names these, but the code no longer has them: ' + missing.join(', ') + '. Change the page and this list with the code.');

// one name, one meaning: a file's top-level function and var names (the smallest indent a function declaration has in it)
const twice = [];
jsFiles.forEach(f => {
  const lines = read(f).split('\n'), fns = [];
  lines.forEach((l, i) => { const m = /^( *)function ([A-Za-z0-9_$]+)\s*\(/.exec(l); if (m) fns.push({ ind: m[1].length, name: m[2], at: i + 1 }); });
  if (!fns.length) return;
  const top = Math.min(...fns.map(x => x.ind)), names = Object.create(null);
  const add = (n, at) => { (names[n] = names[n] || []).push(at); };
  fns.filter(x => x.ind === top).forEach(x => add(x.name, x.at));
  lines.forEach((l, i) => {
    const m = new RegExp('^ {' + top + '}var (.*)').exec(l); if (!m) return;
    // the names a var line declares: before each top-level = (skipping what is inside brackets and strings)
    let depth = 0, cur = '', q = '';
    const parts = [];
    for (const ch of m[1]) {
      if (q) { if (ch === q) q = ''; cur += ch; continue; }
      if (ch === '\'' || ch === '"' || ch === '`') { q = ch; cur += ch; continue; }
      if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--;
      if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    parts.forEach(p => { const n = /^\s*([A-Za-z0-9_$]+)\s*(=|;|$)/.exec(p); if (n) add(n[1], 'var ' + (i + 1)); });
  });
  Object.keys(names).forEach(n => { if (names[n].length > 1) twice.push(f + ': ' + n + ' (lines ' + names[n].join(', ') + ')'); });
});
assert.deepEqual(twice, [], 'A top-level name declared twice in one file: the second silently replaces the first. Rename one: ' + twice.join('; '));

// The function pieces read in the book's own text colours (14 Dec 2026, docs/events-options/brief.md, Smaller and flat:
// the rest): no hand-written #3b3a36 and no --ink-soft, a token that was never defined. --ink for a line that carries the
// work (what is booked, the notes, the next round), --muted for a line of times and place (docs/colour-coding.md).
const oldGrey = css.split('\n').filter(l => /#3b3a36|--ink-soft/i.test(l)).map(l => l.trim().slice(0, 60));
assert.deepEqual(oldGrey, [], 'The function pieces use --ink or --muted, never #3b3a36 or the undefined --ink-soft: ' + oldGrey.join('; '));

console.log('PASS design patterns: ' + CLASSES.length + ' classes, ' + TOKENS.length + ' colours and type, ' + (HELPERS.length + GLOBALS.length) + ' helpers still in the code; no top-level name declared twice in ' + jsFiles.length + ' files');
