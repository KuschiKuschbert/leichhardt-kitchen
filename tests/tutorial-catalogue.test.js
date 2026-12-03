// The tutorial guides (js/tutorials.js) are made from the video storyboards by scripts/tutorials/catalogue.mjs, never by
// hand (docs/tutorial-videos.md). On 3 Dec 2026 they had drifted both ways: a storyboard changed without the guides,
// and the guides changed by hand without the storyboards. No browser: this builds the list again from the storyboards
// and checks js/tutorials.js says the same. A video's length is left out: it comes from the film, which CI never makes.
const path = require('path');
const { pathToFileURL } = require('url');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);

(async () => {
  const cat = await import(pathToFileURL(path.join(__dirname, '..', 'scripts', 'tutorials', 'catalogue.mjs')).href);
  const made = await cat.build(path.join(__dirname, 'no-film-here'));
  const kept = cat.current();
  const strip = t => ({ id: t.id, n: t.n, title: t.title, who: t.who, sum: t.sum, steps: t.steps, pv: t.pv || 0 });
  ok(kept.length > 0, 'js/tutorials.js can be read');
  ok(made.map(t => t.id).join() === kept.map(t => t.id).join(), 'the same videos in the same order (' + kept.length + ' in js/tutorials.js, ' + made.length + ' storyboards)');
  for (const t of made) {
    const k = kept.find(x => x.id === t.id);
    if (!k) continue;
    const a = strip(t), b = strip(k);
    for (const f of ['title', 'who', 'sum', 'pv']) ok(a[f] === b[f], t.id + ': ' + f + ' matches its storyboard' + (a[f] === b[f] ? '' : ' (storyboard "' + a[f] + '", guide "' + b[f] + '")'));
    const diff = a.steps.map((s, i) => s === b.steps[i] ? '' : 'step ' + (i + 1) + ': storyboard "' + s + '", guide "' + (b.steps[i] || '') + '"').filter(Boolean);
    ok(!diff.length && a.steps.length === b.steps.length, t.id + ': steps match its storyboard' + (diff.length ? ' (' + diff[0] + ')' : a.steps.length === b.steps.length ? '' : ' (' + a.steps.length + ' steps against ' + b.steps.length + ')'));
    ok(k.len > 0, t.id + ': has a length');
  }
  R.forEach(r => console.log(r));
  const bad = R.filter(r => r.startsWith('FAIL')).length;
  console.log(bad + ' failed of ' + R.length + (bad ? '. Run node scripts/tutorials/catalogue.mjs after changing a storyboard, and commit js/tutorials.js with it.' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1); });
