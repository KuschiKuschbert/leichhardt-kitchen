// Design B, "A live pings panel beside the sign-in" (the proposal, rethought). A screen the head chef turns on
// (Settings on that screen; a list in Admin, People to turn any of them off) reads today's pings for everyone itself,
// with one listener kept for the day and a narrow rule. While it is locked, a panel beside the sign-in card (below it on
// a narrow screen) shows the pings on now in large words, with the ping sound once, and always says when it last
// checked, or that it could not. A missed ping is one line at the top of the page the next person lands on: no sheet.
const ITEM = (text, tag) => '<li class="pvb-i">' + (tag === 'safety' ? '<span class="nt-tag">Safety</span>' : '') + '<p>' + text + '</p><span class="pvb-m">For everyone · sent 15:00 · from Sam</span></li>';
const GAMING = ITEM('Gaming room snacks: 2 platters to the gaming room by 15:15');
const SAFETY = ITEM('Walk-in door sticks. Push it shut until the fridge tech comes.', 'safety');
const panel = (inner, foot) => '<section class="pvb" aria-labelledby="pvb-h"><h3 class="pvb-h" id="pvb-h">Shift pings for everyone</h3>' + inner + '<p class="pvb-chk">' + foot + '</p></section>';
const list = rows => '<ul class="pvb-list">' + rows + '</ul>';
module.exports = {
  css: `
@media (min-width: 700px) {
  .pvb-row, #prep-root.pvb-row { display: grid; grid-template-columns: minmax(18rem, 26rem) minmax(0, 1fr); gap: 20px; align-items: start; max-width: 1240px; }
  .pvb-row > .p-card { grid-column: 1; grid-row: 1; }
  .pvb-row > .pv-box { grid-column: 2; grid-row: 1 / span 4; }
}
.pv-box .pvb { margin-top: 0; }
.wall-sign + .pv-box { margin: 18px 0 22px; }
.pvb { margin: 18px 0 0; padding: 14px 18px 12px; border: 2px solid var(--ink); border-radius: var(--radius); background: var(--paper); }
.pvb-h { margin: 0; font: 700 0.8125rem var(--display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent-ink); }
.pvb-list { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.pvb-i { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.pvb-i p { margin: 0; font: 700 1.375rem/1.3 var(--body); overflow-wrap: anywhere; }
.pvb-m { font-size: 0.9375rem; font-weight: 600; color: var(--muted); }
.pvb-chk { margin: 12px 0 0; padding-top: 8px; border-top: 1.5px solid var(--line); font-size: 0.875rem; color: var(--muted); }
.pvb-none { margin: 10px 0 0; font-size: 1.0625rem; color: var(--muted); }
.pvb-bad { margin: 10px 0 0; font-size: 1.0625rem; font-weight: 700; color: var(--bad-ink); }
@media (min-width: 1400px) { .pvb-i p { font-size: 2rem; } .pvb-m, .pvb-none, .pvb-bad { font-size: 1.125rem; } .pvb-h { font-size: 1rem; } }
.pvb-miss { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 0 0 10px; padding: 10px 12px 10px 14px; border: 1.5px solid var(--line); border-left: 5px solid var(--accent-ink); border-radius: var(--radius); background: var(--paper); }
.pvb-miss-t { flex: 1 1 16rem; min-width: 0; font-size: 1rem; line-height: 1.35; }
.pvb-miss-t b { color: var(--accent-ink); }
.pvb-miss .btn { min-height: 44px; }
.pvb-set p { margin: 0 0 10px; }
`,
  pin: () => ({ html: panel(list(GAMING), 'Checked 15:05. Pings for one person never show here.'), where: { after: '.p-card', parentCls: 'pvb-row' } }),
  who: () => ({ html: panel(list(SAFETY + GAMING), 'Checked 15:05. Pings for one person never show here.'), where: { after: '.p-card', parentCls: 'pvb-row' } }),
  home: () => ({ html: panel(list(GAMING), 'Checked 15:05.'), where: { after: '.wall-sign' } }),
  quiet: () => ({ html: panel('<p class="pvb-none">No pings on now.</p>', 'Checked 15:05.'), where: { after: '.p-card', parentCls: 'pvb-row' } }),
  fail: () => ({ html: panel('<p class="pvb-bad">Could not check pings. Sign in to see them.</p>', 'Last checked 14:58. Trying again when the signal is back.'), where: { after: '.p-card', parentCls: 'pvb-row' } }),
  // Bo signs in at 15:40 and lands on Prep: one line above the list until Got it, no sheet
  missed: () => ({
    html: '<div class="pvb-miss" role="status"><span class="pvb-miss-t"><b>Missed at 15:00</b> Gaming room snacks: 2 platters to the gaming room by 15:15. <span class="pvb-m">For everyone, from Sam. Nobody was signed in here. Check it is still needed.</span></span><button type="button" class="btn dark">Got it</button></div>',
    where: { before: '#prep-root > .nb-wrap' }
  }),
  // the head chef's switch, on that screen, beside how the device is used
  setting: () => ({
    html: '<div class="st-row" data-row="lockpings"><button type="button" class="st-btn" aria-expanded="true"><span class="st-l">Pings when locked</span><span class="st-v"><span>On</span></span></button>' +
      '<div class="st-body set-block pvb-set"><p class="hint">While this screen is locked, pings for everyone show on it with the ping sound. Pings for one person never show. Only the head chef changes this.</p>' +
      '<div class="chips" role="group" aria-label="Pings when locked"><button type="button" class="chip" aria-pressed="true">On</button><button type="button" class="chip" aria-pressed="false">Off</button></div>' +
      '<p class="hint">2 screens have it on: this one and one more. Turn any of them off in Admin, People, Kitchen screens.</p></div></div>',
    where: { afterText: 'How this device is used' }
  })
};
