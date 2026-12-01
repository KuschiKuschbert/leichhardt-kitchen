// The main-branch guard (scripts/guard-main.mjs, the PreToolUse hook in .claude/settings.json).
// It refuses a push to main, a commit on main, and an Edit or Write in a checkout on main.
// It must not refuse a branch whose name only contains the word, and a new folder on main is still on main.
// Node only, no browser: each case runs the hook with the event Claude Code sends and reads its exit code.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..'), hook = path.join(root, 'scripts', 'guard-main.mjs');
const R = [], ok = (condition, message) => R.push((condition ? 'PASS ' : 'FAIL ') + message);

function run(event) {
  const r = spawnSync(process.execPath, [hook], { input: JSON.stringify(event), encoding: 'utf8', timeout: 10000 });
  return r.status;
}
function repo(branch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-guard-'));
  const git = args => execFileSync('git', ['-C', dir].concat(args), { stdio: 'ignore' });
  git(['init', '-q']);
  git(['checkout', '-q', '-b', branch]);
  git(['-c', 'user.email=guard@example.invalid', '-c', 'user.name=guard', 'commit', '-q', '--allow-empty', '-m', 'start']);
  fs.mkdirSync(path.join(dir, 'docs'));
  return dir;
}

const onMain = repo('main'), onBranch = repo('feat/guard-check');
try {
  const bash = (command, cwd) => run({ tool_name: 'Bash', tool_input: { command }, cwd });
  const pushes = [
    ['git push -u origin fix/main-menu', false],
    ['git push -u origin ux/main-tab', false],
    ['git push -u origin claude/focused-franklin-97ibn8', false],
    ['git push -u origin feat/x && git log origin/main', false],
    ['git push origin main', true],
    ['git push origin HEAD:main', true],
    ['git push origin +main', true],
    ['git push origin HEAD:refs/heads/main', true],
    ['git push --force origin master', true],
    ['git -C ../x push origin main', true],
  ];
  pushes.forEach(([command, refused]) => {
    const code = bash(command, onBranch);
    ok(code === (refused ? 2 : 0), (refused ? 'refuses ' : 'allows ') + JSON.stringify(command) + ' (exit ' + code + ')');
  });
  ok(bash('git commit -q -m x', onMain) === 2, 'refuses a commit in a checkout on main');
  ok(bash('git commit -q -m x', onBranch) === 0, 'allows a commit on a branch');

  const write = file => run({ tool_name: 'Write', tool_input: { file_path: file }, cwd: path.dirname(file) });
  ok(write(path.join(onMain, 'docs', 'a.md')) === 2, 'refuses a Write in an existing folder on main');
  ok(write(path.join(onMain, 'new', 'deeper', 'a.md')) === 2, 'refuses a Write in a folder on main that does not exist yet');
  ok(write(path.join(onBranch, 'new', 'deeper', 'a.md')) === 0, 'allows a Write in a new folder on a branch');
  ok(run({ tool_name: 'Edit', tool_input: { file_path: path.join(onMain, 'docs', 'a.md') }, cwd: onMain }) === 2, 'refuses an Edit on main');
  ok(write(path.join(os.tmpdir(), 'lk-guard-outside-' + process.pid, 'a.md')) === 0, 'allows a Write outside any checkout');
  ok(run({ tool_name: 'Read', tool_input: { file_path: path.join(onMain, 'docs', 'a.md') }, cwd: onMain }) === 0, 'allows a Read on main');
} finally {
  fs.rmSync(onMain, { recursive: true, force: true });
  fs.rmSync(onBranch, { recursive: true, force: true });
}

R.forEach(line => console.log(line));
const failed = R.filter(line => line.startsWith('FAIL')).length;
console.log(failed + ' failed of ' + R.length);
process.exit(failed ? 1 : 0);
