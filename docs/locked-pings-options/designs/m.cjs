// The recommended mix M: B's live panel beside the sign-in card and B's one-line missed ping, with the parts every
// scorer asked for: the existing ping row (Safety keeps its filled tag and tinted row, no grey "read" dot), "sent 15:00"
// on each ping, no panel when nothing is on (one quiet line, from A and C), a failure said in words, an outline Got it,
// and "Your own pings show after you sign in." C's band and I'll do it are left out (they move the PIN card).
const ROW = (text, tag) => '<li class="nt-i pvm-i t-' + (tag || 'none') + '"><div class="nt-w"><p>' + text + '</p><span class="nt-meta">' + (tag === 'safety' ? '<span class="nt-tag">Safety</span> ' : '') + 'For everyone · sent 15:00 · from Sam</span></div></li>';
const GAMING = ROW('Gaming room snacks: 2 platters to the gaming room by 15:15');
const SAFETY = ROW('Walk-in door sticks. Push it shut until the fridge tech comes.', 'safety');
const CHK = 'Checked 15:05. Your own pings show after you sign in.';
const panel = rows => '<section class="pvm" aria-labelledby="pvm-h"><h3 class="pvm-h" id="pvm-h">Shift pings for everyone</h3><ul class="nt-list pvm-list">' + rows + '</ul><p class="pvm-chk">' + CHK + '</p></section>';
module.exports = {
  css: `
@media (min-width: 700px) {
  #prep-root.pvm-row { display: grid; grid-template-columns: minmax(18rem, 26rem) minmax(0, 1fr); gap: 20px; align-items: start; max-width: 1240px; }
  #prep-root.pvm-row > .p-card { grid-column: 1; grid-row: 1; }
  #prep-root.pvm-row > .pv-box { grid-column: 2; grid-row: 1 / span 4; }
}
.pvm { margin: 18px 0 0; padding: 14px 18px 12px; border: 2px solid var(--ink); border-radius: var(--radius); background: var(--paper); }
.pv-box .pvm { margin-top: 0; }
.wall-sign + .pv-box { margin: 18px 0 22px; }
.pvm-h { margin: 0; font: 700 0.8125rem var(--display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent-ink); }
.pvm-list { padding: 10px 0 2px; gap: 14px; }
.pvm-i { display: block; }
.pvm-i p { font: 700 1.375rem/1.3 var(--body); }
.pvm-i .nt-meta { display: block; margin-top: 4px; font-size: 0.9375rem; font-weight: 600; }
.pvm-chk { margin: 12px 0 0; padding-top: 8px; border-top: 1.5px solid var(--line); font-size: 0.875rem; color: var(--muted); }
.pvm-line { margin: 18px 0 0; font-size: 0.9375rem; color: var(--muted); }
.pv-box .pvm-line { margin-top: 0; }
.pvm-bad { margin: 18px 0 0; font-size: 1rem; font-weight: 700; color: var(--bad-ink); }
.pv-box .pvm-bad { margin-top: 0; }
@media (min-width: 1400px) { .pvm-i p { font-size: 2rem; } .pvm-i .nt-meta, .pvm-line, .pvm-bad { font-size: 1.125rem; } .pvm-h { font-size: 1rem; } .pvm-chk { font-size: 1rem; } }
.pvm-miss { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 0 0 10px; padding: 10px 12px 10px 14px; border: 1.5px solid var(--line); border-left: 5px solid var(--accent-ink); border-radius: var(--radius); background: var(--paper); }
.pvm-miss-t { flex: 1 1 16rem; min-width: 0; font-size: 1rem; line-height: 1.35; }
.pvm-miss-t b { color: var(--accent-ink); }
.pvm-miss-t span { color: var(--muted); }
.pvm-miss .btn { min-height: 44px; }
`,
  pin: () => ({ html: panel(GAMING), where: { after: '.p-card', parentCls: 'pvm-row' } }),
  who: () => ({ html: panel(SAFETY + GAMING), where: { after: '.p-card', parentCls: 'pvm-row' } }),
  home: () => ({ html: panel(GAMING), where: { after: '.wall-sign' } }),
  // nothing on: no panel, one quiet line beside the card
  quiet: () => ({ html: '<p class="pvm-line">No pings for everyone on now. Checked 15:05.</p>', where: { after: '.p-card', parentCls: 'pvm-row' } }),
  fail: () => ({ html: '<p class="pvm-bad">Could not check pings since 14:58. Sign in to see them.</p>', where: { after: '.p-card', parentCls: 'pvm-row' } }),
  // the first person in on this screen after the ping ran out while it was locked: one line, outline Got it, once
  missed: () => ({
    html: '<div class="pvm-miss" role="status"><span class="pvm-miss-t"><b>Missed ping, sent 15:00.</b> Gaming room snacks: 2 platters to the gaming room by 15:15. <span>For everyone, from Sam. Nobody was signed in here. Check it is still needed.</span></span><button type="button" class="btn">Got it</button></div>',
    where: { before: '#prep-root > .nb-wrap' }
  }),
  setting: () => ({
    html: '<div class="st-row" data-row="lockpings"><button type="button" class="st-btn" aria-expanded="true"><span class="st-l">Pings when locked</span><span class="st-v"><span>On</span></span></button>' +
      '<div class="st-body set-block"><p class="hint">While this screen is locked, pings for everyone show on it with the kitchen\'s ping sound. Pings for one person never show. Only the head chef changes this.</p>' +
      '<div class="chips" role="group" aria-label="Pings when locked"><button type="button" class="chip" aria-pressed="true">On</button><button type="button" class="chip" aria-pressed="false">Off</button></div>' +
      '<p class="hint">2 screens have it on: this one and one more. Turn any of them off in Admin, People, Kitchen screens.</p></div></div>',
    where: { afterText: 'How this device is used' }
  })
};
