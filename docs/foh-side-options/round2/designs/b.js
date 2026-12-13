/* Design B, the guide by the clock (rethinks the flow): the shared tablet shows the open guide until the venue opens and
   the close guide from the close time, in steps by area of the bar (as the kitchen's Night close does), with Next. No
   Open or Close to choose. The managers' phone opens on a board of every section's progress and the Manager to-do
   count; jobs are added and changed on a Lists page of their own; the examples are kept or changed once, on one page. */
(function () {
  var F = window.FOH, V = window.FOH_VIEW, mgr = /^(vm|edit|todo|setup)$/.test(V);
  var root = F.frame(mgr ? '' : 'Bar', mgr ? ['Today', 'Lists', 'More'] : ['Bar now', 'Guides', 'More'], V === 'setup' || V === 'edit' ? 1 : 0);
  F.css('.g-steps{display:flex;gap:.25rem;overflow-x:auto;margin:.5rem 0;border-bottom:2px solid var(--surface-work-edge)}' +
    '.g-steps button{flex:0 0 auto;min-height:44px;padding:0 .8rem;border:0;border-bottom:3px solid transparent;background:none;font:700 .9rem var(--body);color:var(--muted)}' +
    '.g-steps button[aria-current="step"]{color:var(--ink);border-bottom-color:var(--ink)}' +
    '.g-steps .ok{color:var(--done)}' +
    '.g-next{width:100%;min-height:52px;margin:.8rem 0}' +
    '.g-when{margin:.2rem 0 .4rem;font:700 1.05rem var(--body)}' +
    '.g-board li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.2rem .8rem;padding:.6rem 0;border-bottom:1px solid var(--rule);font:400 .95rem var(--body)}' +
    '.g-board b{font-size:1.05rem}.g-bar{grid-column:1/-1;height:8px;border-radius:4px;background:#e6e0d4;overflow:hidden}.g-bar i{display:block;height:100%;background:var(--ink)}');
  if (V === 'todo') { F.todoPage(root); return; }
  if (V === 'vm') {
    var sec = [['Bar', 'Open', 14, 6], ['Floor', 'Open', 9, 6], ['Beer garden', 'Open', 7, 2], ['Gaming', 'Open', 5, 0]];
    root.appendChild(F.el('<section class="foh-two"><div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">Today</h2><span class="nb-date">' + F.day + ' · Jo, venue manager</span></div></div>' +
      '<p class="g-when">Opening · doors at [10:00]</p><ul class="nb-rows g-board">' + sec.map(function (s) { return '<li><b>' + s[0] + '</b><span>' + (s[3] ? s[3] + ' of ' + s[2] + ' done' : 'Not started') + '</span><span class="g-bar" aria-hidden="true"><i style="width:' + Math.round(100 * s[3] / s[2]) + '%"></i></span></li>'; }).join('') + '</ul>' +
      '<p class="foh-who">Close starts at [21:00]: 46 jobs across the four sections.</p></div>' +
      '<div><div class="foh-card"><h3>Manager to-do</h3><p><span class="foh-late">1 late</span> · 2 due today · 9 open</p><p><a class="p-link" href="#/">Open the Manager to-do</a></p></div></div></section>'));
    return;
  }
  if (V === 'setup' || V === 'edit') {
    if (V === 'edit') {
      root.appendChild(F.el('<section><div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">Bar open</h2><span class="nb-date">14 example jobs, not yet yours</span></div></div>' +
        '<p class="foh-who" style="font-size:1rem;color:var(--ink)">These are examples to start you off. Read them through, then keep them all, or change them first.</p>' +
        '<ul class="nb-rows">' + F.open.map(function (j) { return '<li class="nb-row" style="font-family:var(--body);font-size:1rem;font-weight:400"><span class="nb-main"><span class="nb-t">' + F.esc(j[0]) + '</span><span class="nb-meta">' + j[1] + '</span></span></li>'; }).join('') + '</ul>' +
        '<div class="btn-row" style="margin:.8rem 0"><button class="btn dark" type="button">Keep all 14</button><button class="btn" type="button">Change them first</button></div></div></section>'));
      return;
    }
    var grp = {}; F.open.forEach(function (j) { (grp[j[1]] = grp[j[1]] || []).push(j[0]); });
    root.appendChild(F.el('<section><h2 id="rtitle">Lists</h2><div class="foh-chips"><button class="foh-chip" aria-pressed="true">Bar</button><button class="foh-chip" aria-pressed="false">Floor</button><button class="foh-chip" aria-pressed="false">Beer garden</button><button class="foh-chip" aria-pressed="false">Gaming</button></div>' +
      '<div class="foh-chips"><button class="foh-chip" aria-pressed="true">Open guide</button><button class="foh-chip" aria-pressed="false">Close guide</button></div>' +
      '<div class="nb-page"><div class="nb-ph"><h3 class="nb-title" style="font-size:2.2rem">Bar open guide</h3><span class="nb-prog">4 steps</span></div>' +
      Object.keys(grp).map(function (g, n) { return '<p class="nb-hd">Step ' + (n + 1) + ' · ' + g + '</p><ul class="nb-rows">' + grp[g].map(function (t) { return '<li class="nb-row" style="font-size:1.4rem"><span class="nb-main"><span class="nb-t">' + F.esc(t) + '</span><span class="nb-meta">Every day</span></span><button type="button" class="foh-x">Change</button></li>'; }).join('') + '</ul>'; }).join('') +
      '<div class="btn-row" style="margin:.8rem 0"><button class="btn" type="button">Add a job</button><button class="btn" type="button">Add a step</button><button class="btn" type="button">Open and close times</button></div></div></section>'));
    return;
  }
  var close = V === 'staff-close', list = close ? F.close : F.open, done = close ? 0 : F.doneOpen, grp2 = {}, order = [];
  list.forEach(function (j, i) { if (!grp2[j[1]]) { grp2[j[1]] = []; order.push(j[1]); } grp2[j[1]].push([j[0], i < done]); });
  var cur = close ? order[0] : order.filter(function (g) { return grp2[g].some(function (x) { return !x[1]; }); })[0];
  var steps = '<div class="g-steps" role="tablist">' + order.map(function (g) { var all = grp2[g].every(function (x) { return x[1]; }); return '<button type="button"' + (g === cur ? ' aria-current="step"' : '') + (all ? ' class="ok"' : '') + '>' + (all ? '✓ ' : '') + g + '</button>'; }).join('') + '</div>';
  var left = list.length - done;
  root.appendChild(F.el('<section class="foh-two"><div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">' + (close ? 'Closing the bar' : 'Opening the bar') + '</h2><span class="nb-date">' + F.day + (close ? ' · close from [21:00]' : ' · doors at [10:00]') + '</span></div><span class="nb-prog">' + left + ' left</span></div>' + steps +
    '<p class="foh-who">Ticks go to <b>FOH team</b>.</p><ul class="nb-rows">' + grp2[cur].map(function (x) { return F.row(x[0], x[1] ? 'FOH team 09:20' : '', x[1]); }).join('') + '</ul>' +
    '<button type="button" class="btn dark g-next">Next: ' + order[order.indexOf(cur) + 1] + '</button>' +
    '<p class="foh-who"><a class="p-link" href="#/">' + (close ? 'Show the open guide' : 'Show the close guide') + '</a></p></div>' +
    '<div><p class="nb-hd">Other sections</p><ul class="foh-other">' + F.others.map(function (o) { return '<li>' + o[0] + ' <span>' + (close ? 'Close not started' : (o[2] ? o[2] + ' of ' + o[1] + ' done' : 'Not started')) + '</span></li>'; }).join('') + '</ul></div></section>'));
})();
