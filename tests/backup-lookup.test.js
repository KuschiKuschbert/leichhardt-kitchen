// Nightly backup: "Last night's backup, for the days that have not changed" (14 Dec 2026, docs/backup-recovery.md).
// The step looks for this venue's newest saved backup so the old days are not read again. It asked for one page of 100
// saved files, as Fold recipes did before #1098; a file past that page meant every day was read again. This runs the
// step's own script with a stand-in gh that runs the step's --jq through jq page by page, and reads past the first page
// only with --paginate, like gh does. No browser. Needs bash, jq and sort (GitHub's runners have all three).
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const root = path.join(__dirname, '..');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
const wf = fs.readFileSync(path.join(root, '.github/workflows/nightly-backup.yml'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-backup-lookup-'));

const m = wf.match(/id: prev\n[\s\S]*?run: \|\n([\s\S]*?)\n      - name: Read the book\n/);
ok(!!m, 'the Last night\'s backup step has a script to run');
ok(/id: prev\n\s+continue-on-error: true\n/.test(wf), 'anything wrong in the step still lets the backup run, reading every day');
const tools = cp.spawnSync('jq', ['--version']).status === 0;
if (m && !tools && process.env.CI) ok(false, 'jq is on this runner');
else if (m && !tools) R.push('SKIP the step checks need jq (GitHub\'s runners have it)');
if (m && tools) {
  const lines = m[1].split('\n').map(l => l.replace(/^ {10}/, '')).join('\n');
  const ghdir = path.join(tmp, 'ghbin'); fs.mkdirSync(ghdir, { recursive: true });
  fs.writeFileSync(path.join(ghdir, 'gh'), [
    '#!/usr/bin/env bash',
    'if [ "$1" = api ]; then',
    '  f=""; all=""; prev=""; for a in "$@"; do [ "$prev" = --jq ] && f="$a"; [ "$a" = --paginate ] && all=1; prev="$a"; done',
    '  for p in "$PAGES"/*.json; do jq -r "$f" "$p" || exit 1; [ -n "$all" ] || break; done',
    'elif [ "$1" = run ]; then',
    '  echo "downloaded $3 $7" >&2; mkdir -p "$9"; echo x > "$9/b.json.enc"',
    'fi', ''].join('\n'), { mode: 0o755 });
  fs.writeFileSync(path.join(ghdir, 'node'), '#!/usr/bin/env bash\nexit 0\n', { mode: 0o755 });
  const art = (name, created, id, expired) => ({ name, created_at: created, expired: !!expired, workflow_run: { id } });
  const step = pages => {
    const t = fs.mkdtempSync(path.join(tmp, 'step-')), pd = path.join(t, 'pages'); fs.mkdirSync(pd);
    pages.forEach((p, i) => fs.writeFileSync(path.join(pd, (i + 1) + '.json'), JSON.stringify({ artifacts: p })));
    const o = cp.spawnSync('bash', ['-c', lines], { cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { PATH: ghdir + ':' + process.env.PATH, PAGES: pd, RUNNER_TEMP: t, GITHUB_OUTPUT: path.join(t, 'out'), GITHUB_REPOSITORY: 'a/b', VENUE: 'v', GH_TOKEN: 'x', BACKUP_KEY: 'x' }) });
    const out = fs.existsSync(path.join(t, 'out')) ? fs.readFileSync(path.join(t, 'out'), 'utf8') : '';
    return { code: o.status, log: o.stdout + o.stderr, out };
  };
  // a full first page of other files: Click tests' screenshots, Pages, the other venue's backup
  const page1 = Array.from({ length: 98 }, (_, i) => art('shots-' + i, '2026-12-14T1' + (i % 10) + ':00:00Z', 100 + i))
    .concat(art('github-pages', '2026-12-14T12:00:00Z', 9), art('kitchen-book-strand-backup-7', '2026-12-13T17:31:00Z', 7));

  let r = step([page1, [art('kitchen-book-v-backup-6', '2026-12-13T17:31:00Z', 6)]]);
  ok(r.code === 0 && /downloaded 6 kitchen-book-v-backup-6\b/.test(r.log) && /^file=.*prev\.json$/m.test(r.out),
    'last night\'s backup on the second page of saved files is found and used (before: "No earlier backup", every day read)');
  r = step([[art('kitchen-book-v-backup-5', '2026-12-12T17:31:00Z', 5)].concat(page1.slice(1)), [art('kitchen-book-v-backup-6', '2026-12-13T17:31:00Z', 6)]]);
  ok(r.code === 0 && /downloaded 6 kitchen-book-v-backup-6\b/.test(r.log), 'the newest backup is taken, whichever page it is on, not an older one on the first page');
  r = step([[art('kitchen-book-v-backup-6', '2026-12-13T17:31:00Z', 6)].concat(page1.slice(1)), [art('kitchen-book-v-backup-5', '2026-12-12T17:31:00Z', 5)]]);
  ok(r.code === 0 && /downloaded 6 kitchen-book-v-backup-6\b/.test(r.log), 'a newest backup on the first page still wins over an older one further on');
  r = step([page1, [art('kitchen-book-v-backup-8', '2026-12-13T17:31:00Z', 8, true), art('kitchen-book-v-backup-4', '2026-12-11T17:31:00Z', 4)]]);
  ok(r.code === 0 && /downloaded 4 kitchen-book-v-backup-4\b/.test(r.log), 'an expired backup is passed over for the newest one that can still be downloaded');
  r = step([page1, [art('shots-x', '2026-12-14T01:00:00Z', 3)]]);
  ok(r.code === 0 && /No earlier backup for this venue\. Every day is read\./.test(r.log) && !/downloaded/.test(r.log) && !r.out,
    'no backup of this venue on any page (another venue\'s does not count): it says so and every day is read');
}

fs.rmSync(tmp, { recursive: true, force: true });
R.forEach(x => console.log(x));
const failed = R.filter(x => x.startsWith('FAIL')).length;
console.log(failed + ' failed of ' + R.length);
process.exit(failed ? 1 : 0);
