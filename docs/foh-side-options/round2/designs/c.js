/* Design C, one running list (removes the most friction): no Open or Close to choose and no steps. The section's day is
   one list in time order: what is due before the doors open, then the close folded until its time; done jobs leave the
   list into a Done fold at the bottom. A manager adds a job from one quick add line with its defaults showing (section,
   open or close, every day), sees all sections at once, and has the Manager to-do as a fold at the top of the same page.
   The first run starts from a list the venue manager already has (a photo, Word or Excel file), examples second. */
(function () {
  var F = window.FOH, V = window.FOH_VIEW, mgr = /^(vm|edit|todo|setup)$/.test(V);
  var root = F.frame(mgr ? '' : 'Bar', mgr ? ['Today', 'Guides', 'More'] : ['Bar today', 'Guides', 'More'], 0);
  F.css('.r-fold{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:48px;margin:.3rem 0;padding:0 .2rem;border:0;border-bottom:1px solid var(--rule);background:none;font:700 1rem var(--body);color:var(--ink);text-align:left}' +
    '.r-fold span{font-weight:400;color:var(--muted)}' +
    '.r-head{margin:.8rem 0 .1rem;font:700 1.05rem var(--body)}.r-head span{font-weight:400;color:var(--muted)}' +
    '.r-quick{position:sticky;bottom:0;margin:0 -1rem;padding:.6rem 1rem;background:var(--surface-work);border-top:2px solid var(--surface-work-edge)}' +
    '.r-quick .foh-add{margin:0}.r-def{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem}' +
    '.r-def button{min-height:36px;padding:0 .7rem;border-radius:999px;border:1px solid var(--edge);background:var(--surface-paper);font:600 .85rem var(--body)}' +
    '.r-todo{border:1.5px solid var(--surface-work-edge);border-radius:10px;padding:0 .8rem;margin:.6rem 0;background:var(--surface-paper)}' +
    '.r-start .btn{display:block;width:100%;min-height:56px;margin:.6rem 0;text-align:left}');
  if (V === 'setup') {
    root.appendChild(F.el('<section class="r-start"><div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">Start your lists</h2><span class="nb-date">Bar, Floor, Beer garden and Gaming</span></div></div>' +
      '<p class="foh-who" style="font-size:1rem;color:var(--ink)">The book needs each section\'s open and close jobs. Use what you have now.</p>' +
      '<button class="btn dark" type="button">Upload a list you already have<br><small>A photo of the paper list, a Word or Excel file. You check every job before it is saved.</small></button>' +
      '<button class="btn" type="button">Start from examples<br><small>A short list for each section to change or remove.</small></button>' +
      '<button class="btn" type="button">Start empty<br><small>Add jobs one by one.</small></button></div></section>'));
    return;
  }
  var left = F.open.slice(F.doneOpen), close = V === 'staff-close';
  var all = mgr;
  var openRows = left.map(function (j) { return F.row(j[0], (all ? 'Bar · ' : '') + j[1]); }).join('') +
    (all ? [['Set out the menus on every table', 'Floor'], ['Wipe down and sanitise every high-top table in the beer garden', 'Beer garden'], ['Turn on the gaming machines', 'Gaming']].map(function (j) { return F.row(j[0], j[1]); }).join('') : '');
  var todo = V === 'todo' ? '<div class="r-todo"><button type="button" class="r-fold" aria-expanded="true">Manager to-do <span><span class="foh-late">1 late</span> · 2 due today · 9 open ▴</span></button><ul class="nb-rows">' +
    F.todo.map(function (t) { return F.row(t[0], t[1] || 'Added by Jo, Thu').replace('<span class="nb-meta">' + F.esc(t[1]), '<span class="nb-meta' + (t[2] === 'late' ? ' foh-late' : '') + '">' + F.esc(t[1])); }).join('') + '</ul></div>' :
    mgr ? '<div class="r-todo"><button type="button" class="r-fold" aria-expanded="false">Manager to-do <span><span class="foh-late">1 late</span> · 2 due today · 9 open ▾</span></button></div>' : '';
  var body = close ?
    '<button type="button" class="r-fold">Open · all 14 done ✓ <span>▾</span></button><p class="r-head">Close <span>· from [21:00] · 18 left</span></p><ul class="nb-rows">' + F.close.map(function (j) { return F.row(j[0], j[1]); }).join('') + '</ul>' :
    '<p class="r-head">Open <span>· before the doors at [10:00] · ' + (all ? '24 left across 4 sections' : left.length + ' left') + '</span></p><ul class="nb-rows">' + openRows + '</ul>' +
    '<button type="button" class="r-fold">Close · from [21:00] <span>' + (all ? '46 jobs' : '18 jobs') + ' ▾</span></button>' +
    '<button type="button" class="r-fold">Done today <span>' + (all ? '14' : '6') + ' ▾</span></button>';
  var quick = mgr ? '<div class="r-quick"><div class="foh-add"><input aria-label="Add a job" placeholder="Add a job"' + (V === 'edit' ? ' value="Check the keg room is locked"' : '') + '><button class="btn dark" type="button">Add</button></div>' +
    (V === 'edit' ? '<div class="r-def"><button type="button">Bar ▾</button><button type="button">Close ▾</button><button type="button">Every day ▾</button><button type="button">Manager to-do instead</button></div>' : '') + '</div>' : '';
  root.appendChild(F.el('<section class="foh-two"><div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">' + (mgr ? 'Today' : 'Bar today') + '</h2><span class="nb-date">' + F.day + (mgr ? ' · Jo, venue manager' : '') + '</span></div><span class="nb-prog">' + (close ? '18 left' : all ? '24 left' : left.length + ' left') + '</span></div>' +
    todo + '<div class="foh-chips"><button type="button" class="foh-chip" aria-pressed="' + !all + '">Bar</button><button type="button" class="foh-chip" aria-pressed="' + all + '">All sections</button></div>' +
    '<p class="foh-who">Ticks go to <b>' + (mgr ? 'Jo' : 'FOH team') + '</b>.</p>' + body + quick + '</div>' +
    '<div>' + (mgr ? '' : '<p class="nb-hd">Other sections</p><ul class="foh-other">' + F.others.map(function (o) { return '<li>' + o[0] + ' <span>Open ' + (o[1] - o[2]) + ' left</span></li>'; }).join('') + '</ul>') + '</div></section>'));
})();
