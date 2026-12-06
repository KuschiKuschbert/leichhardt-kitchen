/* Shared by the design previews (never loaded by the book): each day's blocks on #/fn and that day's added-up
   ingredients, the way a build would get them. M.platterNeeds() is the one sum (Prep and Orders use it); the platters
   are the confirmed functions booked that day, whole lines (booking day, head chef 6 Dec 2026). No reads. */
(function () {
  var FN = window.LK_FN, M = FN.M, A = window.LK_AMT, D = window.LK_DATA;
  function esc(s) { return FN.esc(s); }
  function dayOf(el) { var b = el.querySelector('[data-fn="print-prep"]'); return b ? b.getAttribute('data-day') : ''; }
  function fns(day) { return FN.list().filter(function (f) { return f.status === 'confirmed' && f.date === day; }); }
  function key(name, a, g) { return String(name).toLowerCase().replace(/\s+/g, ' ').trim() + '|' + (a ? a.u : g ? g.u : '?'); }
  function needs(day) {
    var ents = [];
    fns(day).forEach(function (f) { (f.lines || []).forEach(function (l) { ents.push({ fid: f.id, name: f.name, rid: l.rid, n: +l.qty || 0, pname: M.short(l.name) }); }); });
    var r = M.platterNeeds(ents, function (rid) { return D.recipes.filter(function (x) { return x.id === rid; })[0] || null; }, A, key,
      (D.fnStock || []).map(function (n) { return String(n).toLowerCase(); }));
    r.items.sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
    r.toCome = r.items.filter(function (e) { return !e.read && !e.ranged; }).length;
    r.fns = fns(day);
    return r;
  }
  function amt(e) {
    if (e.read) return A.say(e.n, e.u);
    if (e.ranged) return e.lo > 0 ? A.say(e.lo, '') + ' to ' + A.say(e.n, e.u) : 'up to ' + A.say(e.n, e.u);
    return 'To come';
  }
  // the page's day blocks: Today (.fn-sec with Service view) and each upcoming .fn-day
  function days() {
    var out = [], today = document.querySelector('.fn-list-page .fn-sec');
    if (today) out.push({ el: today, day: dayOf(today), today: true });
    document.querySelectorAll('.fn-list-page .fn-day').forEach(function (el) { out.push({ el: el, day: dayOf(el), today: false }); });
    return out;
  }
  function recipeLink(e) { return e.link ? '<a href="#/r/' + encodeURIComponent(e.link) + '">' + esc(e.name) + '</a>' : esc(e.name); }
  window.__dp = { needs: needs, amt: amt, days: days, esc: esc, recipeLink: recipeLink, M: M };
})();
