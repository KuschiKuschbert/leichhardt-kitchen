/* Design A, the Cleaning page in front of house words (changes the least): one Lists page per section, Open and Close
   chips by hand, done jobs struck in place, the other sections one line each, a job's method in a fold under its row,
   the manager changes a job on its row, the Manager to-do on its own page as the Chef to-do is. */
(function () {
  var F = window.FOH, V = window.FOH_VIEW, mgr = /^(vm|edit|todo|setup)$/.test(V);
  var root = F.frame(V === 'todo' ? '' : 'Bar', mgr ? ['Lists', 'Manager to-do', 'More'] : ['Lists', 'Guides', 'More'], V === 'todo' ? 1 : 0);
  var close = V === 'staff-close', list = close ? F.close : F.open, done = close ? 0 : F.doneOpen;
  var left = list.length - done;
  var rows = function (ex) {
    return list.map(function (j, i) {
      var d = i < done, txt = j[0], meta = j[1] + (d ? ' · FOH team 09:2' + i : '');
      if (V === 'edit' && i === 6) return '<li class="nb-row" style="flex-wrap:wrap;font-family:var(--body);font-size:1rem;font-weight:400;padding:.6rem 0">' +
        '<label class="field" style="flex:1 1 100%"><span class="label">Job</span><input value="' + F.esc(txt) + '"></label>' +
        '<label class="field" style="flex:1 1 100%"><span class="label">How to</span><textarea rows="2">[Pour off into the drip tray, check it runs clear]</textarea></label>' +
        '<p class="foh-who" style="flex:1 1 100%">Every day · Bar open · Glasses and ice</p>' +
        '<div class="btn-row" style="flex:1 1 100%"><button class="btn dark" type="button">Save this job</button><button class="btn" type="button">Remove</button><button class="btn" type="button">Cancel</button></div></li>';
      return F.row(txt, meta, d, (ex && i >= done ? '<span class="foh-ex">Example</span>' : '') + (mgr ? '<button type="button" class="foh-x">Change</button>' : ''));
    }).join('');
  };
  var chips = '<div class="foh-chips" role="group" aria-label="Which list"><button type="button" class="foh-chip" aria-pressed="' + !close + '">Open · ' + (close ? F.open.length - F.doneOpen : left) + ' left</button><button type="button" class="foh-chip" aria-pressed="' + close + '">Close · ' + (close ? left : F.close.length) + ' left</button></div>';
  var others = '<p class="nb-hd">Other sections</p><ul class="foh-other">' + F.others.map(function (o) { return '<li>' + o[0] + ' <span>' + (close ? 'Close ' + o[3] + ' left' : 'Open ' + (o[1] - o[2]) + ' of ' + o[1] + ' left') + ' ▾</span></li>'; }).join('') + '</ul>';
  if (V === 'todo') { F.todoPage(root); return; }
  if (V === 'setup') {
    var col = function (name, l, n) { return '<div class="nb-page" style="margin-bottom:1rem"><div class="nb-ph"><h3 class="nb-title" style="font-size:2.2rem">Bar · ' + name + '</h3><span class="nb-prog">' + l.length + ' jobs</span></div><ul class="nb-rows">' + l.map(function (j) { return F.row(j[0], 'Every day · ' + j[1], false, '<span class="foh-ex">Example</span><button type="button" class="foh-x">Change</button>'); }).join('') + '</ul><p><button class="btn" type="button">Add a job to ' + name.toLowerCase() + '</button></p></div>'; };
    root.appendChild(F.el('<section><h2 id="rtitle">Lists for each section</h2><p class="hint">Examples to start you off. Keep, change or remove each one; a job stops saying Example once you save it.</p>' +
      '<div class="foh-chips"><button class="foh-chip" aria-pressed="true">Bar</button><button class="foh-chip" aria-pressed="false">Floor</button><button class="foh-chip" aria-pressed="false">Beer garden</button><button class="foh-chip" aria-pressed="false">Gaming</button><button class="foh-chip" aria-pressed="false">Change sections</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr));gap:1rem">' + col('Open', F.open) + col('Close', F.close) + '</div></section>'));
    return;
  }
  var page = '<div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">Bar</h2><span class="nb-date">' + F.day + '</span></div><span class="nb-prog">' + left + ' left</span></div>' + chips +
    '<p class="foh-who">' + (mgr ? 'Ticks go to <b>Jo</b>.' : 'Ticks go to <b>FOH team</b>.') + '</p><ul class="nb-rows">' + rows(mgr) + '</ul>' +
    (mgr ? '<p><button class="btn" type="button">Add a job to Bar ' + (close ? 'close' : 'open') + '</button></p>' : '') + '</div>';
  root.appendChild(F.el('<section class="foh-two">' + page + '<div>' + others + '</div></section>'));
})();
