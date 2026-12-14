// The nightly recipe fold (3 Dec 2026, docs/recipe-fold.md): scripts/recipe-fold-pr.sh opens or refreshes one draft
// pull request with the folded js/data.js, and .github/workflows/recipe-fold.yml keeps the backup away from the token.
// Pure node and git, no browser: a local origin and a stand-in gh that answers from that origin.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
const root = path.resolve(__dirname, '..');
const B = 'feat/recipe-fold', MARK = 'Folded-by: recipe-fold workflow';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fold-pr-'));
const sh = (cmd, cwd, env) => cp.execSync(cmd, { cwd, env: Object.assign({}, process.env, env || {}), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const git = (args, cwd) => sh('git -c user.name=T -c user.email=t@example.com -c init.defaultBranch=main ' + args, cwd);
const data = (updated, extra) => "window.LK_DATA = {\n  updated: '" + updated + "',\n  recipes: [" + (extra || '') + "]\n};\n";

// origin with main, and a stand-in gh: pull requests kept in a JSON file
const origin = path.join(tmp, 'origin.git'), seed = path.join(tmp, 'seed'), fake = path.join(tmp, 'fake'), bin = path.join(tmp, 'bin');
[seed, fake, bin].forEach(d => fs.mkdirSync(d));
git('init -q --bare ' + origin, tmp);
git('init -q', seed); fs.mkdirSync(path.join(seed, 'js'));
fs.writeFileSync(path.join(seed, 'js/data.js'), data('1 December 2026'));
fs.writeFileSync(path.join(seed, 'README.md'), 'x\n');
git('add -A', seed); git('commit -q -m start', seed); git('push -q ' + origin + ' HEAD:refs/heads/main', seed);
fs.writeFileSync(path.join(bin, 'gh'), `#!/usr/bin/env node
const fs = require('fs'), cp = require('child_process'), a = process.argv.slice(2), F = process.env.FAKE_DIR;
fs.appendFileSync(F + '/calls', JSON.stringify(a) + '\\n');
const prs = fs.existsSync(F + '/prs.json') ? JSON.parse(fs.readFileSync(F + '/prs.json', 'utf8')) : [];
const url = a.filter(x => /^repos\\//.test(x))[0] || '', patch = a.indexOf('PATCH') >= 0, field = k => { const i = a.findIndex(x => x.indexOf(k + '=') === 0); return i < 0 ? null : a[i].slice(k.length + 1); };
if (/\\/pulls\\?state=all/.test(url)) { const p = prs[prs.length - 1]; console.log(p ? p.number + ' ' + p.state + ' ' + (p.merged_at || '-') : ''); }
else if (/\\/issues\\/\\d+\\/comments$/.test(url)) { const n = +url.split('/')[4], p = prs.find(x => x.number === n); const bd = field('body'); (p.comments = p.comments || []).push(bd.charAt(0) === '@' ? fs.readFileSync(bd.slice(1), 'utf8') : bd); fs.writeFileSync(F + '/prs.json', JSON.stringify(prs)); console.log('Said why on #' + n); }
else if (patch && field('state')) { const n = +url.split('/').pop(), p = prs.find(x => x.number === n); p.state = field('state'); fs.writeFileSync(F + '/prs.json', JSON.stringify(prs)); console.log('Closed #' + n); }
else if (patch) { const n = +url.split('/').pop(), p = prs.find(x => x.number === n); p.title = field('title'); p.body = fs.readFileSync(field('body').slice(1), 'utf8'); p.updates = (p.updates || 0) + 1; fs.writeFileSync(F + '/prs.json', JSON.stringify(prs)); console.log('Updated #' + n); }
else if (/\\/pulls$/.test(url)) { const p = { number: 100 + prs.length, state: 'open', title: field('title'), head: field('head'), base: field('base'), draft: field('draft'), body: fs.readFileSync(field('body').slice(1), 'utf8') }; prs.push(p); fs.writeFileSync(F + '/prs.json', JSON.stringify(prs)); console.log('Opened #' + p.number); }
else { console.error('stand-in gh: not expected ' + a.join(' ')); process.exit(9); }
`, { mode: 0o755 });

const prs = () => (fs.existsSync(path.join(fake, 'prs.json')) ? JSON.parse(fs.readFileSync(path.join(fake, 'prs.json'), 'utf8')) : []);
const setPrs = p => fs.writeFileSync(path.join(fake, 'prs.json'), JSON.stringify(p));
const branchSha = () => { try { return sh('git rev-parse refs/heads/' + B, origin).trim(); } catch (e) { return ''; } };
const report = 'Changed in the book and folded: 2 (slaw, wings)\nNew recipes folded (1): new-dish\nAlready the same as the file: 40\n';

// one nightly run: a fresh shallow checkout of main, the fold job's output, then the script
let runN = 0;
function run(folded) {
  const work = path.join(tmp, 'work' + (++runN)), dir = path.join(tmp, 'fold' + runN);
  sh('git clone -q --depth=1 --branch main file://' + origin + ' ' + work, tmp);
  fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'data.js'), folded); fs.writeFileSync(path.join(dir, 'report.txt'), report);
  try {
    const out = sh('bash ' + path.join(root, 'scripts/recipe-fold-pr.sh') + ' 2>&1', work, { PATH: bin + ':' + process.env.PATH, FAKE_DIR: fake, ORIGIN: origin, FOLD_DIR: dir, REPO: 'kitchen/book', RUN_URL: 'https://example.com/run/1', RUNNER_TEMP: dir, GH_TOKEN: 'x' });
    return { code: 0, out };
  } catch (e) { return { code: e.status, out: String(e.stdout || '') + String(e.stderr || '') }; }
}

try {
  // 1. main already has it
  let r = run(data('1 December 2026'));
  ok(r.code === 0 && /Nothing to open/.test(r.out) && !branchSha() && !prs().length, 'main already has every change: no branch, no pull request');

  // 2. a fold: one commit on the branch, only js/data.js, a draft pull request with the Verdict line and the report
  const v1 = data('3 December 2026', "{ id: 'slaw' }");
  r = run(v1);
  const p = prs()[0] || {};
  ok(r.code === 0 && branchSha() && p.draft === 'true' && p.head === B && p.base === 'main', 'a fold opens one draft pull request from ' + B + ' (' + r.out.trim().split('\n').pop() + ')');
  ok(sh('git rev-list --count main..' + B, origin).trim() === '1' && sh('git diff --name-only main ' + B, origin).trim() === 'js/data.js', 'the branch holds one commit, changing js/data.js only');
  ok(sh('git log -1 --format=%B ' + B, origin).split('\n').indexOf(MARK) >= 0, 'the commit carries the fold mark');
  ok(/^Verdict: Not needed/m.test(p.body) && p.body.indexOf(report.trim()) >= 0 && /https:\/\/example\.com\/run\/1/.test(p.body), 'the body has a Verdict line the Council check accepts, the report and the run');
  ok(p.title === 'The recipe file takes in 3 recipes the head chef changed in the book', 'the title counts changed and new recipes (' + p.title + ')');
  ok(!/\u2014/.test(p.body + p.title), 'no em dashes');

  // 3. the next night, same recipes, only the updated date moved: nothing pushed
  const sha1 = branchSha();
  r = run(data('4 December 2026', "{ id: 'slaw' }"));
  ok(r.code === 0 && branchSha() === sha1 && prs().length === 1 && !prs()[0].updates && /already has these recipe changes/.test(r.out), 'the same fold the next night pushes nothing (Click tests do not run again)');

  // 4. more changes: the branch is replaced and the same pull request updated
  r = run(data('4 December 2026', "{ id: 'slaw' }, { id: 'wings' }"));
  ok(r.code === 0 && branchSha() !== sha1 && prs().length === 1 && prs()[0].updates === 1 && sh('git rev-list --count main..' + B, origin).trim() === '1', 'a new fold replaces the branch and updates the open pull request');

  // 5. someone else commits to the branch: left alone
  const other = path.join(tmp, 'other');
  sh('git clone -q --branch ' + B + ' file://' + origin + ' ' + other, tmp);
  fs.writeFileSync(path.join(other, 'README.md'), 'chef fix\n'); git('commit -q -am fix', other); git('push -q origin HEAD:' + B, other);
  const sha2 = branchSha();
  r = run(data('5 December 2026', "{ id: 'slaw' }, { id: 'brisket' }"));
  ok(r.code === 0 && branchSha() === sha2 && prs()[0].updates === 1 && /Someone else has committed/.test(r.out), 'a branch someone else committed to is left as it is');

  // 6. closed without merging, branch still there: no fold until the branch is deleted
  git('push -q origin --delete ' + B, other);
  run(data('5 December 2026', "{ id: 'slaw' }"));
  const sha3 = branchSha(), list = prs(); list[list.length - 1].state = 'closed'; setPrs(list);
  r = run(data('6 December 2026', "{ id: 'slaw' }, { id: 'ribs' }"));
  ok(r.code === 0 && branchSha() === sha3 && prs().length === list.length && /closed without merging/.test(r.out), 'a fold closed without merging stops the next ones until the branch is deleted');

  // 7. merged (squash) and the branch deleted: the next fold opens a new pull request
  list[list.length - 1].merged_at = '2026-12-06T00:00:00Z'; setPrs(list);
  git('push -q origin --delete ' + B, other);
  r = run(data('7 December 2026', "{ id: 'ribs' }"));
  ok(r.code === 0 && prs().length === list.length + 1 && prs()[prs().length - 1].state === 'open', 'after a merge the next fold opens a new pull request');

  // 8. main catches up with the open fold (the newer change won, 14 Dec 2026: #1112 would have put the 12 L sauces back
  // to 5 L): the out of date pull request is closed, says why, and its branch goes, so the next fold opens a new one
  r = run(data('8 December 2026', "{ id: 'ribs' }, { id: 'slaw' }"));
  const open8 = prs()[prs().length - 1];
  ok(r.code === 0 && open8.state === 'open' && branchSha(), 'a new fold is open');
  r = run(data('1 December 2026'));
  const shut = prs().filter(x => x.number === open8.number)[0];
  ok(r.code === 0 && shut.state === 'closed' && !branchSha() && /Nothing to open/.test(r.out), 'nothing left to fold: the open fold pull request is closed and its branch deleted (' + r.out.trim().split('\n').pop() + ')');
  ok(shut.comments && shut.comments.length === 1 && /Nothing left to fold/.test(shut.comments[0]) && /older copies/.test(shut.comments[0]) && !/\u2014/.test(shut.comments[0]), 'it says why in plain words');
  ok(shut.comments && shut.comments[0].indexOf(report.trim()) >= 0, 'and gives tonight\'s fold report, with what the head chef taps in the book');
  r = run(data('9 December 2026', "{ id: 'wings' }"));
  ok(r.code === 0 && prs().length === list.length + 2 && prs()[prs().length - 1].state === 'open', 'the next fold opens a new pull request');
  // someone else's commit on an out of date fold: left alone
  sh('git fetch -q origin', other); git('checkout -q -B mine origin/' + B, other);
  fs.writeFileSync(path.join(other, 'README.md'), 'owner fix\n'); git('commit -q -a --amend --no-edit', other); git('push -q -f origin HEAD:' + B, other);
  ok(sh('git log -1 --format=%B ' + B, origin).split('\n').indexOf(MARK) >= 0, 'an amended fold commit keeps the fold mark');
  const sha9 = branchSha();
  r = run(data('1 December 2026'));
  ok(r.code === 0 && branchSha() === sha9 && prs()[prs().length - 1].state === 'open' && /someone else has committed/.test(r.out), 'an out of date fold someone else amended (the mark kept) is left open');
} catch (e) { ok(false, 'script runs: ' + (e && e.stack || e)); }

// The workflow: the backup and the token never meet, the plaintext goes, the pull request is a draft
const wf = fs.readFileSync(path.join(root, '.github/workflows/recipe-fold.yml'), 'utf8');
const job = name => { const i = wf.indexOf('\n  ' + name + ':\n'), rest = wf.slice(i + 1), j = rest.slice(1).search(/\n  [a-z][a-z0-9_-]*:\n/); return j < 0 ? rest : rest.slice(0, j + 1); };
const fold = job('fold'), pr = job('pull-request'), script = fs.readFileSync(path.join(root, 'scripts/recipe-fold-pr.sh'), 'utf8');
ok(/secrets\.BACKUP_KEY/.test(fold) && !/AUTOMERGE_TOKEN/.test(fold), 'the fold job has the backup key and not the pull request token');
ok(/secrets\.AUTOMERGE_TOKEN/.test(pr) && !/BACKUP_KEY|FIREBASE_SA|KITCHEN_PIN/.test(pr), 'the pull request job has the token and no venue secret');
ok(/name: Remove plaintext\n\s+if: always\(\)\n\s+run: rm -rf -- "\$RUNNER_TEMP\/backup\.json"/.test(fold), 'the decrypted backup is removed whatever happens');
ok(/backup\.json/.test(fold) && !/backup\.json/.test(pr) && /cp js\/data\.js "\$RUNNER_TEMP\/report\.txt" "\$RUNNER_TEMP\/fold\/"/.test(fold), 'only the folded file and the report are handed on');
ok(/test\(\\"\^kitchen-book-\(\$VENUE-\)\?backup-\[0-9\]\+\\\$\\"\)/.test(fold) && /b\.project !== process\.argv\[2\]/.test(fold), 'only this venue\'s own backup, and only of its own project');
ok(/v\.host === "pages" && v\.book === "full"/.test(job('venue')), 'only the venue this repository\'s js/data.js belongs to');
ok(/git add -- js\/data\.js\n/.test(script) && !/git add (-A|\.|--all)/.test(script) && /-F draft=true/.test(script) && /--force-with-lease=/.test(script), 'the script adds js/data.js only, opens drafts and pushes with a lease');
ok(/ref: main[^\n]*\n(\s+#[^\n]*\n)*\s+fetch-depth: 0\n/.test(fold), 'the fold job has the whole history of js/data.js (the newer change wins)');
ok(/echo "same=true"/.test(fold) && /if: steps\.fold\.outputs\.changed == 'true' \|\| steps\.fold\.outputs\.same == 'true'/.test(fold) && /if: needs\.fold\.outputs\.changed == 'true' \|\| needs\.fold\.outputs\.same == 'true'/.test(pr), 'with nothing to fold the report is still handed on and the pull request job runs, to close an out of date fold');
ok(/GITHUB_STEP_SUMMARY/.test(fold), 'the fold report is on the run\'s page');
ok(/cron: '40 18 \* \* \*'/.test(wf) && /cron: '30 17 \* \* \*'/.test(fs.readFileSync(path.join(root, '.github/workflows/nightly-backup.yml'), 'utf8')), 'it runs an hour after Nightly backup');

// A stale or empty backup must fail the run, never show green (13 Dec 2026). From 4 to 11 Dec every night said "No backup
// yet" and showed green: the backups then had the old name (kitchen-book-backup-<run>) or sat past the first page of
// artifacts. This runs the step's own script. The stand-in gh runs the step's own --jq through jq, page by page, and reads
// past the first page only with --paginate, like gh does. Needs bash, jq and GNU date (GitHub's runners have all three).
{
  const m = wf.match(/id: prev\n[\s\S]*?run: \|\n([\s\S]*?)\n      - name: Fold\n/);
  ok(!!m, 'the Last night\'s backup step has a script to run');
  const tools = cp.spawnSync('jq', ['--version']).status === 0 && cp.spawnSync('date', ['-u', '-d', '2020-01-01T00:00:00Z', '+%s']).status === 0;
  if (m && !tools && process.env.CI) ok(false, 'jq and GNU date are on this runner');
  else if (m && !tools) R.push('SKIP the backup step checks need jq and GNU date (GitHub\'s runners have both)');
  if (m && tools) {
    const lines = m[1].split('\n').map(l => l.replace(/^ {10}/, '')).join('\n');
    const ghdir = path.join(tmp, 'ghbin'); fs.mkdirSync(ghdir, { recursive: true });
    fs.writeFileSync(path.join(ghdir, 'gh'), [
      '#!/usr/bin/env bash',
      'if [ "$1" = api ]; then',
      '  f=""; all=""; prev=""; for a in "$@"; do [ "$prev" = --jq ] && f="$a"; [ "$a" = --paginate ] && all=1; prev="$a"; done',
      '  for p in "$PAGES"/*.json; do jq -r "$f" "$p" || exit 1; [ -n "$all" ] || break; done',
      'elif [ "$1" = run ]; then',
      '  echo "downloaded $3 $7" >&2; mkdir -p "$9"; [ -z "$MAKE_FILE" ] || echo x > "$9/b.json.enc"',
      'fi', ''].join('\n'), { mode: 0o755 });
    fs.writeFileSync(path.join(ghdir, 'node'), '#!/usr/bin/env bash\nexit 0\n', { mode: 0o755 });
    const art = (name, created, id) => ({ name, created_at: created, expired: false, workflow_run: { id } });
    const ago = h => new Date(Date.now() - h * 3600e3).toISOString().replace(/\.\d+Z$/, 'Z');
    const step = (pages, makeFile) => {
      const t = fs.mkdtempSync(path.join(tmp, 'step-')), pd = path.join(t, 'pages'); fs.mkdirSync(pd);
      pages.forEach((p, i) => fs.writeFileSync(path.join(pd, (i + 1) + '.json'), JSON.stringify({ artifacts: p })));
      const o = cp.spawnSync('bash', ['-c', lines], { cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { PATH: ghdir + ':' + process.env.PATH, PAGES: pd, MAKE_FILE: makeFile ? '1' : '', RUNNER_TEMP: t, GITHUB_OUTPUT: path.join(t, 'out'), GITHUB_REPOSITORY: 'a/b', VENUE: 'v', PROJECT: 'p', GH_TOKEN: 'x', BACKUP_KEY: 'x' }) });
      const out = fs.existsSync(path.join(t, 'out')) ? fs.readFileSync(path.join(t, 'out'), 'utf8') : '';
      return { code: o.status, log: o.stdout + o.stderr, out };
    };
    const others = [art('github-pages', ago(1), 9), art('shots-2', ago(2), 8), art('kitchen-book-strand-backup-7', ago(3), 7)];
    let r = step([others.concat(art('kitchen-book-v-backup-1', '2020-01-01T00:00:00Z', 1))]);
    ok(r.code === 1 && /::error::.*more than 36 hours ago.*Run Nightly backup by hand/.test(r.log), 'a backup over 36 hours old fails the run and says what to do');
    r = step([[art('kitchen-book-v-backup-2', ago(1), 2)]]);
    ok(r.code === 1 && /::error::The backup has no file.*Run Nightly backup by hand/.test(r.log), 'a backup artifact with no file fails the run');
    r = step([others]);
    ok(r.code === 0 && /No backup of v yet/.test(r.log) && !r.out, 'a venue that has never had a backup (another venue\'s does not count) is the one quiet exit');
    r = step([others.concat(art('kitchen-book-backup-3', '2026-11-18T23:31:39Z', 3))]);
    ok(r.code === 1 && /::error::.*from 2026-11-18T23:31:39Z, more than 36 hours ago/.test(r.log), 'a backup under the name from before the venues (kitchen-book-backup-<run>) counts, so a stale one fails the run');
    r = step([others, [art('kitchen-book-v-backup-4', '2020-01-01T00:00:00Z', 4)]]);
    ok(r.code === 1 && /more than 36 hours ago/.test(r.log), 'a stale backup past the first page of artifacts still fails the run');
    r = step([[art('kitchen-book-v-backup-5', ago(30), 5)].concat(others), [art('kitchen-book-v-backup-6', ago(2), 6)]], true);
    ok(r.code === 0 && /downloaded 6 kitchen-book-v-backup-6\b/.test(r.log) && /^file=.*backup\.json$/m.test(r.out), 'the newest backup is taken, whichever page it is on, and handed to the fold');
  }
}

fs.rmSync(tmp, { recursive: true, force: true });
R.forEach(x => console.log(x));
const failed = R.filter(x => x.startsWith('FAIL')).length;
console.log(failed + ' failed of ' + R.length);
process.exit(failed ? 1 : 0);
