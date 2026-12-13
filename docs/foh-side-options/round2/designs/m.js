/* The mix M (the reviewers' common ground, 13 Dec 2026): C's running list by the clock, with A's Open and Close chips
   as the fallback and the way to look at the other list; a ticked job stays struck through in place with Undo until the
   next tick, then joins Done; a job that is Not sent never leaves the list; A's quiet Change on each row for managers;
   one add line at the end of the list that adds to the list on screen and says so; B's per-section lines in words and
   its one Keep all page for the examples; the Manager to-do as C's fold on the managers' page; the count shown once, in
   ink, not orange; B's header words. Upload: a spreadsheet saved as CSV (js/sheet.js reads CSV); a photo or Word file later. */
(function () {
  var F = window.FOH, V = window.FOH_VIEW, mgr = /^(vm|edit|todo|setup)$/.test(V);
  var root = F.frame(mgr ? '' : 'Bar', mgr ? ['Today', 'Help', 'More'] : ['Bar today', 'Help', 'More'], 0);
  F.css('.r-fold{display:flex;justify-content:space-between;align-items:center;gap:.6rem;width:100%;min-height:48px;margin:.3rem 0;padding:0 .2rem;border:0;border-bottom:1px solid var(--rule);background:none;font:700 1rem var(--body);color:var(--ink);text-align:left}' +
    '.r-fold span{font-weight:400;color:var(--muted);text-align:right}.r-fold>b{white-space:nowrap}' +
    '.m-h{margin:.7rem 0 .1rem;font:700 1.1rem var(--body)}.m-h span{font-weight:400;color:var(--muted)}' +
    '.m-cnt{font:700 1.05rem var(--body);color:var(--ink);white-space:nowrap}' +
    '.m-undo{flex:0 0 auto;min-height:44px;padding:0 .6rem;border:1.5px solid var(--ink);border-radius:8px;background:var(--surface-paper);font:700 .875rem var(--body)}' +
    '.m-ns{display:inline-block;margin-left:.3rem;padding:0 .4rem;border-radius:999px;background:var(--accent-ink);color:#fff;font:700 .75rem/1.5 var(--body);vertical-align:.25em}' +
    '.m-said{margin:.4rem 0;font:600 .9rem var(--body);color:var(--ink)}' +
    '.r-todo{border:1.5px solid var(--surface-work-edge);border-radius:10px;padding:0 .8rem;margin:.6rem 0;background:var(--surface-paper)}' +
    '.m-start .btn{display:block;width:100%;min-height:56px;margin:.6rem 0;text-align:left}' +
    '@media(min-width:760px){.m-two{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:1.2rem;align-items:start}}');
  var head = function (title, sub, n) { return '<div class="nb-ph"><div><h2 class="nb-title" id="rtitle">' + title + '</h2><span class="nb-date">' + sub + '</span></div>' + (n ? '<span class="m-cnt">' + n + '</span>' : '') + '</div>'; };
  if (V === 'setup') {
    root.appendChild(F.el('<section class="m-start"><div class="nb-page">' + head('Bar open', '14 example jobs, not yet yours', '') +
      '<button class="btn" type="button">Use a list you already have<br><small>A spreadsheet saved as CSV. You check every job before it is saved.</small></button>' +
      '<p class="foh-who" style="font-size:1rem;color:var(--ink)">Or start from these examples. Read them through, then keep them all or change them first.</p>' +
      '<ul class="nb-rows">' + F.open.map(function (j) { return '<li class="nb-row" style="font-family:var(--body);font-size:1rem;font-weight:400"><span class="nb-main"><span class="nb-t">' + F.esc(j[0]) + '</span><span class="nb-meta">' + j[1] + '</span></span></li>'; }).join('') + '</ul>' +
      '<div class="btn-row" style="margin:.8rem 0"><button class="btn dark" type="button">Keep all 14</button><button class="btn" type="button">Change them first</button></div></div></section>'));
    return;
  }
  var close = V === 'staff-close', left = F.open.slice(F.doneOpen), chg = mgr ? '<button type="button" class="foh-x">Change</button>' : '';
  var just = !mgr && !close ? F.row(F.open[F.doneOpen - 1][0], 'Ticked by FOH team 09:25', true, '<button type="button" class="m-undo">Undo</button>') : '';
  var ns = !mgr && !close ? F.row(left[0][0], left[0][1], true).replace('</span><span class="nb-meta">', '<span class="m-ns">Not sent</span></span><span class="nb-meta">') : '';
  var rows = close ? F.close.map(function (j) { return F.row(j[0], j[1], false, chg); }).join('') :
    (mgr ? left.map(function (j) { return F.row(j[0], 'Bar · ' + j[1], false, chg); }).join('') +
      [['Set out the menus on every table', 'Floor'], ['Wipe down and sanitise every high-top table in the beer garden', 'Beer garden'], ['Turn on the gaming machines', 'Gaming']].map(function (j) { return F.row(j[0], j[1], false, chg); }).join('')
      : just + ns + left.slice(1).map(function (j) { return F.row(j[0], j[1]); }).join(''));
  var chips = '<div class="foh-chips" role="group" aria-label="Which list"><button type="button" class="foh-chip" aria-pressed="' + !close + '">Open</button><button type="button" class="foh-chip" aria-pressed="' + close + '">Close</button>' +
    (mgr ? '<button type="button" class="foh-chip" aria-pressed="true" style="margin-left:auto">All sections</button>' : '') + '</div>';
  var todo = !mgr ? '' : V === 'todo' ? '<div class="r-todo"><button type="button" class="r-fold" aria-expanded="true"><b>Manager to-do</b> <span><span class="foh-late">1 late</span> · 2 today · 9 open ▴</span></button><ul class="nb-rows">' +
    F.todo.map(function (t) { return F.row(t[0], t[1] || 'Added by Jo, Thu').replace('<span class="nb-meta">' + F.esc(t[1]), '<span class="nb-meta' + (t[2] === 'late' ? ' foh-late' : '') + '">' + F.esc(t[1])); }).join('') +
    '</ul><div class="foh-add"><input aria-label="Add to the Manager to-do" placeholder="Add to the Manager to-do"><button class="btn" type="button">Add</button></div></div>' :
    '<div class="r-todo"><button type="button" class="r-fold" aria-expanded="false"><b>Manager to-do</b> <span><span class="foh-late">1 late</span> · 2 today · 9 open ▾</span></button></div>';
  var add = mgr ? (V === 'edit' ? '<p class="m-said" role="status">Added to Bar open: Check the keg room is locked. <button type="button" class="p-link">Undo</button></p>' : '') +
    '<div class="foh-add"><input aria-label="Add a job to Bar open" placeholder="Add a job to Bar open"><button class="btn" type="button">Add</button></div>' : '';
  var sub = close ? F.day + ' · close from [21:00]' : F.day + ' · doors at [10:00]';
  var main = '<div class="nb-page">' + head(mgr ? 'Today' : close ? 'Closing the bar' : 'Opening the bar', mgr ? F.day + ' · Jo, venue manager' : sub, close ? '18 left' : mgr ? '24 left' : '8 left') + todo + chips +
    '<p class="foh-who">Ticks go to <b>' + (mgr ? 'Jo' : 'FOH team') + '</b>.</p>' + (mgr ? '<p class="m-h">Open <span>· doors at [10:00] · across 4 sections</span></p>' : '') +
    '<ul class="nb-rows">' + rows + (V === 'edit' ? F.row('Check the keg room is locked', 'Bar · Till', false, chg) : '') + '</ul>' + add +
    (close ? '' : '<button type="button" class="r-fold">Done today <span>' + (mgr ? '14' : '5') + ' ▾</span></button>') + '</div>';
  var others = '<div><p class="nb-hd">Other sections</p><ul class="foh-other">' + F.others.map(function (o) { return '<li>' + o[0] + ' <span>' + (close ? 'Close not started' : o[2] ? 'Open ' + o[2] + ' of ' + o[1] + ' done' : 'Open not started') + '</span></li>'; }).join('') + '</ul></div>';
  root.appendChild(F.el('<section class="m-two">' + main + (mgr ? '' : others) + '</section>'));
})();
