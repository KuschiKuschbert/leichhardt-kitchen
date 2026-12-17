// Depth levels (head chef, 2 Dec 2026, docs/depth-options/brief.md): the book has three levels of depth, Flat, Raised
// paper (--lift-raised) and Floating (--lift-float, and --lift-float-up for a sheet from the bottom), plus the Add
// bar's edge on a phone (--lift-dock). Before them the book had six paper shadows and five pop-up shadows for the
// same kinds of thing. A new outer shadow in the book's own stylesheets uses a token. The short list below holds
// the small ones that are not a surface's depth (pins, a slider knob, the notebook spines, the hover lift, the tab
// underline), each with its reason; anything else fails here. Inset edges and focus rings (0 0 0 Npx) are not depth.
// The hidden games (js/games/games.css, 17 Dec 2026) wear the same levels as the book: no glow, bevel or blur of their own.
// The seasonal, April Fools and Your season sheets are their own occasions and are not checked.
const fs = require('fs'), path = require('path'), assert = require('assert');
const files = ['css/app.css', 'css/cooling.css', 'css/prep-expiry.css', 'js/games/games.css'];
const ALLOWED = {
  '0 3px 0 rgb(0 0 0 / .16)': 'the dark top bar\'s ledge (made quieter, head chef 2 Dec 2026)',
  '0 3px 0 var(--accent)': 'the chosen tab and PIN cell underline, not depth',
  '0 3px 0 rgb(28 29 31 / 0.12)': 'the hover lift on a button (felt taps, 1 Dec 2026)',
  '0 2px 6px rgba(28, 29, 31, 0.3)': 'a drawing pin and its ring',
  '0 1px 3px rgba(28, 29, 31, 0.25)': 'a pin label on a laid plate drawing',
  '0 2px 0 rgba(0, 0, 0, 0.25)': 'the pin on a docket or Home card',
  'drop-shadow(0 3px 0 rgba(0, 0, 0, 0.18))': 'the docket, cut to its torn shape (a box shadow cannot follow it)',
  '0 3px 0 rgba(0, 0, 0, 0.14)': 'a PIN box, pressed into the page',
  '0 1px 2px rgb(0 0 0 / 0.3)': 'a switch knob',
  '0 4px 16px rgba(0, 0, 0, 0.35)': 'the play ring over a video still',
  '0 6px 18px rgba(194, 69, 26, 0.28)': 'Draw it for me: the one orange action glow in the drawing studio',
  '0 2px 8px rgba(0, 0, 0, 0.12)': 'the drawing studio drawer\'s close button',
  '0 -6px 16px rgba(28, 29, 31, 0.14)': 'a slip that stacks above another',
  '5px 0 9px color-mix(in srgb, var(--ink) 8%, transparent)': 'the to-do and drinks notebook spine, right side',
  '-5px 0 9px color-mix(in srgb, var(--ink) 8%, transparent)': 'the to-do and drinks notebook spine, left side',
  '1.8em .2em 0 #fff9': 'the hidden games, Pass Panic: a steam puff drawn with a shadow, not depth',
  '.9em -.5em 0 #fffa': 'the hidden games, Pass Panic: a steam puff drawn with a shadow, not depth'
};
// the parts of a box-shadow list split at top-level commas
function parts(v) { const out = []; let depth = 0, cur = ''; for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; }
const outer = p => p && p !== 'none' && p !== '0 0 transparent' && !/^inset\b/.test(p) && !/^var\(--lift-/.test(p) && !/^0 0 0 [\d.]+px\b/.test(p);
const found = {};
for (const f of files) {
  const css = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/box-shadow:\s*([^;}]+)/g)) parts(m[1].trim()).filter(outer).forEach(p => { (found[p] = found[p] || []).push(f); });
  for (const m of css.matchAll(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g)) { if (/^var\(--lift-/.test(m[1].trim())) continue; const p = 'drop-shadow(' + m[1] + ')'; (found[p] = found[p] || []).push(f); }
}
const stray = Object.keys(found).filter(k => !ALLOWED[k]);
assert.deepStrictEqual(stray, [], 'a shadow that is not one of the depth levels (use var(--lift-raised), var(--lift-float) or var(--lift-float-up), or add it here with its reason): ' + stray.join(' | '));
const gone = Object.keys(ALLOWED).filter(k => !found[k]);
assert.deepStrictEqual(gone, [], 'an allowed shadow no longer in the book: take it off the list: ' + gone.join(' | '));
const app = fs.readFileSync(path.join(__dirname, '..', 'css/app.css'), 'utf8');
['--lift-raised: 0 4px 0 rgb(28 29 31 / .12)', '--lift-float: 0 12px 32px rgb(28 29 31 / .22)', '--lift-float-up: 0 -8px 24px rgb(28 29 31 / .2)'].forEach(t => assert.ok(app.includes(t), 'the depth level is defined once: ' + t));
console.log('PASS depth levels: every outer shadow in ' + files.length + ' stylesheets is a depth level or one of ' + Object.keys(ALLOWED).length + ' named small ones');

// In the browser: the paper and the sheets render the level, the right way round, at a phone and a laptop width
(async () => {
  const L = require('./lib'), { R, ok } = L.results(), b = await L.start();
  const y = s => { const m = /(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/.exec(s || ''); return m ? +m[2] : NaN; };
  for (const width of [390, 1280]) {
    let p = await L.open(b, '#/orders', { who: 'sam', wait: 1500, width, height: width === 390 ? 844 : 900 });
    const pg = await p.evaluate(() => { const e = document.querySelector('.nb-page'), s = e && getComputedStyle(e); return s ? { shadow: s.boxShadow, radius: s.borderTopLeftRadius } : null; });
    ok(!!pg && y(pg.shadow) === 4 && pg.radius === '10px', width + ': the Orders notebook page is raised paper with round corners (' + JSON.stringify(pg) + ')');
    await p.click('.wtop-who'); await L.waitFor(p, () => !!document.querySelector('.wm'), null, 4000).catch(() => {}); await L.settle(p, 300);
    const wm = await p.evaluate(() => { const e = document.querySelector('.wm'); return e ? getComputedStyle(e).boxShadow : ''; });
    ok(width === 390 ? y(wm) < 0 : y(wm) > 0, width + ': the chef hat menu casts its shadow ' + (width === 390 ? 'up, as a sheet from the bottom' : 'down, as a menu over the page') + ' (' + wm + ')');
    ok(p.errors.length === 0, width + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
