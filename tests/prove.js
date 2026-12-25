/*
  Proof for the owner (9 Dec 2026, docs/proof.md, .claude/skills/prove-it/SKILL.md): walks what was asked in the book,
  on the old book and on the new one, takes a picture at each step and builds one proof sheet with the pictures side by
  side and every check, PASS or FAIL, on each side.

    cd tests && npm run prove -- prep-add-line          tests/proofs/prep-add-line.proof.js: old (origin/main) and new
    npm run prove -- prep-add-line --new-only           the new book only (nothing to compare: a new page, say)
    npm run prove -- prep-add-line --old main~3         compare with another commit, branch or tag

  The sheet: tests/shots/proof/<name>/sheet.png (and sheet.html beside the pictures). tests/shots/ is ignored by git:
  the pictures are sent to the owner, never committed. Only the stand-in (tests/fake/, Sam, Ann and Bo) is ever shown.
  It exits 1 when a check fails on the new book, so a proof cannot pass by its pictures alone.

  A proof file exports { title, asked, run }, or decided in place of asked when nobody asked for it. run(P) gets:
    P.L                          tests/lib.js (open, settle, waitFor, pLog and the rest)
    P.b                          the browser
    P.side                       'old' or 'new'
    await P.step(caption, page, fn, { full, el })
                                 runs fn (may be missing), then takes a picture of page (the screen as a phone shows it;
                                 full: the whole page; el: one element). An error in fn is written under the picture,
                                 and the proof goes on: on the old book a button that does not exist yet is the point.
    await P.check(text, fn)      fn returns true or false (an error counts as false). Same text on both sides.
    P.ok(cond, text)             the same for a value already in hand
  Pages open at 390 x 844 by default (L.open), at 2 pixels per CSS pixel here (LK_SCALE), so the pictures are sharp.
*/
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT_ROOT = path.join(__dirname, 'shots', 'proof');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// This container has no Google Chrome: use the headless shell Playwright installed, if there is one (CLAUDE.md, step 2).
function chrome() {
  if (process.env.CHROME) return process.env.CHROME;
  try {
    const base = '/opt/pw-browsers';
    const d = fs.readdirSync(base).filter(n => /^chromium_headless_shell-\d+$/.test(n)).sort().pop();
    const f = d && path.join(base, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (f && fs.existsSync(f)) return f;
  } catch (e) {}
  return '';
}

// One side, in its own node process (BASE is read when tests/lib.js loads).
async function side(name, which) {
  const L = require('./lib');
  const proof = require(path.join(__dirname, 'proofs', name + '.proof.js'));
  const dir = path.join(OUT_ROOT, name, which);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const rec = { side: which, steps: [], checks: [], error: '' };
  const b = await L.start();
  const P = {
    L, b, side: which,
    async step(caption, page, fn, o) {
      o = o || {};
      let error = '';
      if (fn) try { await fn(); } catch (e) {
        error = String(e && e.message || e).split('\n')[0].slice(0, 200);
        // say it in kitchen words: a tap or a wait that timed out found nothing there
        const t = /^(?:locator|page)\.(\w+): Timeout (\d+)ms exceeded/.exec(error) || /^waitFor: timed out/.exec(error);
        if (t) error = t[1] ? 'nothing to ' + (t[1] === 'click' || t[1] === 'tap' ? 'tap' : t[1] === 'fill' ? 'type in' : 'find') + ' there (waited ' + (+t[2] / 1000) + ' s)' : 'what this step waits for never came';
      }
      const file = String(rec.steps.length + 1).padStart(2, '0') + '.png';
      try {
        if (page && !page.isClosed()) {
          // no hover left on whatever the last tap was over (it lit up a tab bar button in the pictures)
          await page.mouse.move(0, 0).catch(() => {});
          await L.settle(page, 300);
          if (o.el) await page.locator(o.el).first().screenshot({ path: path.join(dir, file) });
          else await page.screenshot({ path: path.join(dir, file), fullPage: !!o.full });
        }
      } catch (e) { error = error || 'No picture: ' + String(e && e.message || e).split('\n')[0].slice(0, 160); }
      rec.steps.push({ caption, file: fs.existsSync(path.join(dir, file)) ? which + '/' + file : '', error });
    },
    async check(text, fn) {
      let pass = false, note = '';
      try { pass = !!(await fn()); } catch (e) { note = String(e && e.message || e).split('\n')[0].slice(0, 160); }
      rec.checks.push({ text, pass, note });
    },
    ok(cond, text) { rec.checks.push({ text, pass: !!cond, note: '' }); }
  };
  try { await proof.run(P); } catch (e) { rec.error = String(e && e.stack || e).split('\n').slice(0, 3).join(' '); }
  await b.close().catch(() => {});
  fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(rec, null, 1));
  for (const c of rec.checks) console.log((c.pass ? 'PASS ' : 'FAIL ') + c.text + (c.note ? ' (' + c.note + ')' : ''));
  if (rec.error) console.log('FAIL the proof stopped: ' + rec.error);
}

function runSide(name, which, base) {
  return new Promise(res => {
    const env = Object.assign({}, process.env, { BASE: base, LK_SCALE: process.env.LK_SCALE || '2' });
    const c = spawn(process.execPath, [__filename, '--side', name, which], { env, stdio: 'inherit' });
    c.on('exit', () => res());
  });
}

function read(name, which) {
  try { return JSON.parse(fs.readFileSync(path.join(OUT_ROOT, name, which, 'result.json'), 'utf8')); } catch (e) { return null; }
}

// Queensland time, 24 hours (CLAUDE.md, Writing style)
function qld() {
  const d = new Date(Date.now() + 10 * 3600000);
  const p = n => String(n).padStart(2, '0');
  return d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ', ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
}

function sheetHTML(name, proof, olds, news, oldRef, newRef) {
  const sides = olds ? [['Before', olds, oldRef], ['After', news, newRef]] : [['After', news, newRef]];
  const nSteps = Math.max(...sides.map(s => s[1].steps.length));
  const texts = [];
  sides.forEach(s => s[1].checks.forEach(c => { if (texts.indexOf(c.text) < 0) texts.push(c.text); }));
  const result = (r, t) => { const c = r.checks.find(x => x.text === t); return c ? c : null; };
  const newFails = news.checks.filter(c => !c.pass).length + (news.error ? 1 : 0);
  const changed = olds ? texts.filter(t => { const a = result(olds, t), b = result(news, t); return b && b.pass && !(a && a.pass); }).length : 0;
  const verdict = newFails ? 'Not proved: ' + newFails + ' check' + (newFails > 1 ? 's' : '') + ' fail on the new book.'
    : olds ? (changed ? 'Proved: all ' + news.checks.length + ' checks pass on the new book, and ' + changed + ' of them fail on the old one.' : 'All ' + news.checks.length + ' checks pass, but none fails on the old book: this shows it works, not that the change made it work.')
    : 'All ' + news.checks.length + ' checks pass on the new book.';
  const mark = c => !c ? '<td class="na">not run</td>' : '<td class="' + (c.pass ? 'pass' : 'fail') + '">' + (c.pass ? 'PASS' : 'FAIL') + (c.note ? '<small>' + esc(c.note) + '</small>' : '') + '</td>';
  let rows = '';
  for (let i = 0; i < nSteps; i++) {
    const cap = (sides.map(s => s[1].steps[i]).find(Boolean) || {}).caption || '';
    rows += '<h2>' + (i + 1) + '. ' + esc(cap) + '</h2><div class="pair">' + sides.map(([label, r]) => {
      const st = r.steps[i];
      return '<figure><figcaption>' + label + '</figcaption>' + (st && st.file ? '<img src="' + esc(st.file) + '">' : '<div class="none">No picture</div>') + (st && st.error ? '<p class="err">Could not do this step: ' + esc(st.error) + '</p>' : '') + '</figure>';
    }).join('') + '</div>';
  }
  const table = '<table><tr><th>Check</th>' + sides.map(s => '<th>' + s[0] + '</th>').join('') + '</tr>' +
    texts.map(t => '<tr><td>' + esc(t) + '</td>' + sides.map(s => mark(result(s[1], t))).join('') + '</tr>').join('') + '</table>';
  const stopped = sides.filter(s => s[1].error).map(s => '<p class="err">' + s[0] + ': the proof stopped: ' + esc(s[1].error) + '</p>').join('');
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(proof.title) + '</title><style>' +
    'body{font:15px/1.4 system-ui,sans-serif;margin:24px;color:#1c1d1f;background:#f6f4ef;width:' + (olds ? 760 : 380) + 'px}' +
    'h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 8px}.asked{margin:0 0 6px}.meta{color:#666;font-size:12px;margin:0 0 12px}' +
    '.verdict{padding:10px 12px;border-radius:8px;font-weight:600;margin:0 0 8px}.ok{background:#dcefdc;color:#1d5a1d}.no{background:#f7d9d6;color:#8a1f12}.meh{background:#f4ead0;color:#6b4c00}' +
    '.pair{display:flex;gap:20px}figure{margin:0;width:360px}figcaption{font-weight:600;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#555;margin-bottom:4px}' +
    'img{width:360px;border:1px solid #ccc;border-radius:6px;display:block}.none{height:80px;border:1px dashed #bbb;display:flex;align-items:center;justify-content:center;color:#888}' +
    '.err{color:#8a1f12;font-size:13px;margin:4px 0 0}table{border-collapse:collapse;margin-top:24px;width:100%}td,th{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top;font-size:14px}' +
    'td.pass{color:#1d5a1d;font-weight:700;width:70px}td.fail{color:#8a1f12;font-weight:700;width:70px}td.na{color:#888;width:70px}td small{display:block;font-weight:400;color:#666}' +
    '</style></head><body><h1>' + esc(proof.title) + '</h1><p class="asked">' + (proof.decided ? 'Decided: ' + esc(proof.decided) : 'Asked: ' + esc(proof.asked || '')) + '</p>' +
    '<p class="meta">' + esc(qld()) + ' Queensland time. ' + sides.map(s => s[0] + ': ' + esc(s[2])).join('. ') + '. Made-up kitchen (Sam, Ann and Bo), never real data.</p>' +
    '<p class="verdict ' + (newFails ? 'no' : olds && !changed ? 'meh' : 'ok') + '">' + esc(verdict) + '</p>' + stopped + rows + table + '</body></html>';
}

async function main() {
  const a = process.argv.slice(2);
  if (a[0] === '--side') return side(a[1], a[2]);
  const name = a.find(x => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--old');
  if (!name || !fs.existsSync(path.join(__dirname, 'proofs', name + '.proof.js'))) {
    console.error('Usage: npm run prove -- <name> [--new-only] [--old <git ref>]. The proof file is tests/proofs/<name>.proof.js.');
    console.error('Proofs here: ' + (fs.existsSync(path.join(__dirname, 'proofs')) ? fs.readdirSync(path.join(__dirname, 'proofs')).filter(f => f.endsWith('.proof.js')).map(f => f.replace('.proof.js', '')).join(', ') : 'none') + '.');
    process.exit(1);
  }
  const newOnly = a.includes('--new-only'), oldRef = a.includes('--old') ? a[a.indexOf('--old') + 1] : 'origin/main';
  const c = chrome(); if (c) process.env.CHROME = c;
  const git = (...x) => execFileSync('git', ['-C', ROOT].concat(x), { encoding: 'utf8' }).trim();
  const newRef = (() => { try { return 'this branch at ' + git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain', '--untracked-files=no') ? ' with changes not committed' : ''); } catch (e) { return 'this folder'; } })();
  const out = path.join(OUT_ROOT, name);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const servers = [];
  const listen = (srv, port) => new Promise((res, rej) => { srv.once('error', rej); srv.listen(port, '127.0.0.1', () => { servers.push(srv); res(); }); });
  // the new book: this folder, as GitHub Pages would serve it
  await listen(require('./serve').make(), 8781);
  // the old book: a plain copy of the old commit's files (git archive: no worktree is made, so pre-merge.sh lists none)
  let oldDir = '', oldLabel = '';
  if (!newOnly) {
    oldDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-proof-old-'));
    try {
      oldLabel = oldRef + ' at ' + git('rev-parse', '--short', oldRef);
      execFileSync('sh', ['-c', 'git -C "$1" archive "$2" | tar -x -C "$3"', 'sh', ROOT, oldRef, oldDir]);
      const os2 = require(path.join(oldDir, 'tests', 'serve.js')); await listen(os2.make ? os2.make() : os2, 8782);
    } catch (e) {
      console.error('Could not serve ' + oldRef + ' (' + (e.message || e) + '). Run git fetch origin main, or use --new-only.');
      process.exit(1);
    }
  }
  if (!newOnly) { console.log('\n=== Before: ' + oldLabel); await runSide(name, 'old', 'http://127.0.0.1:8782/'); }
  console.log('\n=== After: ' + newRef); await runSide(name, 'new', 'http://127.0.0.1:8781/');
  servers.forEach(s => s.close());
  if (oldDir) fs.rmSync(oldDir, { recursive: true, force: true });

  const proof = require(path.join(__dirname, 'proofs', name + '.proof.js'));
  const olds = newOnly ? null : read(name, 'old'), news = read(name, 'new');
  if (!news) { console.error('The new book gave no result.'); process.exit(1); }
  fs.writeFileSync(path.join(out, 'sheet.html'), sheetHTML(name, proof, olds, news, oldLabel, newRef));
  // the sheet as one picture, to send to the owner
  const L = require('./lib');
  const b = await L.chromium.launch(L.chromeOpts());
  const pg = await (await b.newContext({ viewport: { width: olds ? 810 : 430, height: 600 }, deviceScaleFactor: 2 })).newPage();
  await pg.goto('file://' + path.join(out, 'sheet.html'));
  await pg.waitForLoadState('load');
  await pg.screenshot({ path: path.join(out, 'sheet.png'), fullPage: true });
  await b.close();
  const fails = news.checks.filter(c => !c.pass).length + (news.error ? 1 : 0);
  console.log('\nProof sheet: ' + path.join(out, 'sheet.png'));
  console.log(fails ? 'NOT PROVED: ' + fails + ' check(s) fail on the new book.' : 'All ' + news.checks.length + ' checks pass on the new book.');
  process.exit(fails ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
