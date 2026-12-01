// Design A, "What this screen already knows" (changes the least). No rules change, no listener, no switch.
// Every shared kitchen screen keeps today's pings for everyone that it read while someone was signed in (memory only,
// its own list, never a person's pings). When one of them comes on while the screen is locked, a quiet card shows
// under the sign-in card, never over it, with the ping sound once, and a line saying when the screen last checked.
// The next person to sign in on this screen gets a ping that ran out while it was locked, in the existing pings sheet.
const ROW = (text, tag, by) => '<li class="nt-i t-' + (tag || 'none') + '"><span class="nt-dot" aria-hidden="true"></span><div class="nt-w"><p>' + text + '</p><span class="nt-meta">' + (tag === 'safety' ? '<span class="nt-tag">Safety</span> ' : '') + 'For everyone · from ' + by + '</span></div><time class="nt-at">15:00</time></li>';
const GAMING = ROW('Gaming room snacks: 2 platters to the gaming room by 15:15', 'none', 'Sam');
const SAFETY = ROW('Walk-in door sticks. Push it shut until the fridge tech comes.', 'safety', 'Sam');
const card = (rows, foot) => '<section class="pva" aria-labelledby="pva-h"><h3 class="pva-h" id="pva-h">Shift pings for everyone</h3><ul class="nt-list">' + rows + '</ul><p class="pva-as">' + foot + '</p></section>';
const AS_OF = 'Pings as of 14:54, when Ann last signed in. A newer one shows after the next sign-in.';
module.exports = {
  css: `
.pva { max-width: 40rem; margin: 18px 0 0; padding: 12px 0 14px; border: 1.5px solid var(--line); border-radius: var(--radius); background: var(--surface-paper); }
.pva-h { margin: 0 16px; font: 700 0.8125rem var(--display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent-ink); }
.pva .nt-list { padding: 10px 16px 2px; }
.pva-as { margin: 8px 16px 0; font-size: 0.875rem; color: var(--muted); }
.pva-none { margin: 18px 0 0; max-width: 40rem; font-size: 0.875rem; color: var(--muted); }
.wall-sign + .pv-box { margin-bottom: 22px; }
.wall-sign + .pv-box .pva { background: var(--paper); }
.pva-chk { display: block; margin: 2px 0 0; font-size: 0.9375rem; font-weight: 500; color: var(--ink); }
`,
  // the last person's PIN card, a ping on now
  pin: () => ({ html: card(GAMING, AS_OF), where: { after: '.p-card' } }),
  // Who are you?, two pings on now
  who: () => ({ html: card(SAFETY + GAMING, AS_OF), where: { after: '.p-card' } }),
  // the signed-out Home of a locked shared screen
  home: () => ({ html: card(GAMING, AS_OF), where: { after: '.wall-sign' } }),
  // locked, nothing on now: one quiet line
  quiet: () => ({ html: '<p class="pva-none">No pings on now, as of 14:54 when Ann last signed in.</p>', where: { after: '.p-card' } }),
  // the screen reloaded itself (04:00, an update) and nobody has signed in since: it knows nothing, and says so
  fail: () => ({ html: '<p class="pva-none">This screen has not checked pings since it restarted at 04:00. Sign in to check.</p>', where: { after: '.p-card' } }),
  // Bo signs in at 15:40: the existing sheet, once, on this screen, for a ping that ran out while it was locked
  missed: () => ({
    html: '<div class="nt-wrap"><div class="nt-bg"></div><section class="nt nt-board" role="dialog" aria-modal="true" aria-labelledby="nt-h"><div class="nt-grip" aria-hidden="true"></div><div class="nt-in">' +
      '<header class="nt-head"><span class="nt-eb">Bo</span><h2 class="nt-h" id="nt-h">Missed while the screen was locked</h2><span class="nt-date">Tuesday 1 December</span></header>' +
      '<div class="nt-body"><ul class="nt-list"><li class="nt-i t-none is-new"><span class="nt-dot" aria-hidden="true"></span><div class="nt-w"><p>Gaming room snacks: 2 platters to the gaming room by 15:15</p><span class="nt-meta"><span class="nt-tag">Missed</span> For everyone · from Sam</span><span class="pva-chk">Sent 15:00, when nobody was signed in here. Check it is still needed.</span></div><time class="nt-at">15:00</time></li></ul></div>' +
      '<footer class="nt-foot"><button type="button" class="nt-got">Got it</button><button type="button" class="nt-later">Close</button></footer></div></section></div>',
    where: 'body', cls: 'note-open'
  })
};
