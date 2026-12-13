/*
  The night watch (14 Dec 2026, docs/night-watch.md, scripts/night-watch.cjs). No browser and no GitHub: plan() is given
  made-up moments and the runs GitHub would list, and says what to start.
  The cases are real nights from GitHub's own timer: for the night of 3 Dec 2026 (kitchen time) it started no Nightly
  learning at all, and on 13 Dec it started the 03:00 run at 16:48. Under the watch both start at 03:00.
  Also checks the workflows: Cut-off pushes runs the watch with no link to the push job, and each night job's timed run
  does nothing once tonight's run passed.
*/
const fs = require('fs'), path = require('path');
const W = require('../scripts/night-watch.cjs');
let n = 0, fails = 0;
function ok(cond, msg) { n++; if (cond) console.log('PASS ' + msg); else { fails++; console.log('FAIL ' + msg); } }
function eq(a, b, msg) { const same = JSON.stringify(a) === JSON.stringify(b); ok(same, msg + (same ? '' : ' (got ' + JSON.stringify(a) + ', wanted ' + JSON.stringify(b) + ')')); }

const at = s => Date.parse(s);
const run = (created, status, conclusion, updated) => ({ created_at: created, updated_at: updated || created, status, conclusion: conclusion || null });
const L = 'nightly-learning.yml', B = 'nightly-backup.yml', F = 'recipe-fold.yml';
const acts = (ms, runs, backupIn) => W.plan(at(ms), runs || {}, !!backupIn).map(s => s.action);

// The night: from 17:00 UTC (03:00 kitchen time) to 17:00 the next day
eq(new Date(W.nightStart(at('2026-12-13T17:00:00Z'))).toISOString(), '2026-12-13T17:00:00.000Z', '03:00 kitchen time starts the night');
eq(new Date(W.nightStart(at('2026-12-13T16:59:59Z'))).toISOString(), '2026-12-12T17:00:00.000Z', 'a second before 03:00 is still the night before');
eq(new Date(W.nightStart(at('2026-12-14T06:48:00Z'))).toISOString(), '2026-12-13T17:00:00.000Z', 'the afternoon belongs to the night that started at 03:00');
eq(W.nightDay(W.nightStart(at('2026-12-13T17:30:00Z'))), '2026-12-14', 'the night is named by its kitchen date');

// Before 03:00 nothing starts: the day is not finished yet
eq(acts('2026-12-13T16:50:00Z', { [L]: [run('2026-12-12T17:01:00Z', 'completed', 'success')], [B]: [run('2026-12-12T17:31:00Z', 'completed', 'success')], [F]: [run('2026-12-12T18:41:00Z', 'completed', 'success')] }),
  ['passed', 'passed', 'passed'], 'at 02:50 last night\'s runs count, nothing starts');

// 3 Dec 2026: GitHub's timer started nothing. At 03:00 the watch starts learning, the others wait for their time.
eq(acts('2026-12-02T17:00:20Z', {}), ['start', 'early', 'early'], 'night of 3 Dec (no run from GitHub): learning starts at 03:00');
eq(acts('2026-12-02T17:30:15Z', { [L]: [run('2026-12-02T17:00:25Z', 'completed', 'success', '2026-12-02T17:03:30Z')] }), ['passed', 'start', 'early'], 'backup starts at 03:30');
eq(acts('2026-12-02T18:40:10Z', { [L]: [run('2026-12-02T17:00:25Z', 'completed', 'success')], [B]: [run('2026-12-02T17:30:20Z', 'completed', 'success')] }, true),
  ['passed', 'passed', 'start'], 'Fold recipes starts at 04:40 with tonight\'s backup in');

// 13 Dec 2026: GitHub's 03:00 run came at 16:48. With the watch, learning passed at 03:03 and that late run counts as tonight's
const dec13 = { [L]: [run('2026-12-12T17:00:30Z', 'completed', 'success', '2026-12-12T17:03:10Z')], [B]: [run('2026-12-12T17:30:30Z', 'completed', 'success')], [F]: [run('2026-12-12T18:40:30Z', 'completed', 'success')] };
eq(acts('2026-12-13T06:48:32Z', dec13, true), ['passed', 'passed', 'passed'], '13 Dec at 16:48: every night job already passed, nothing starts again');

// Fold recipes never folds the night before's file: it waits for tonight's backup
eq(acts('2026-12-13T19:00:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'success')], [B]: [run('2026-12-13T17:30:30Z', 'in_progress')] }), ['passed', 'running', 'waiting'], 'backup still running: fold waits');
eq(acts('2026-12-13T19:00:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'success')], [B]: [run('2026-12-13T17:30:30Z', 'completed', 'success')] }, false), ['passed', 'passed', 'waiting'],
  'backup passed but the book\'s own file is not in: fold waits');
eq(acts('2026-12-13T19:00:00Z', { [B]: [run('2026-12-12T17:30:30Z', 'completed', 'success')] }), ['start', 'start', 'waiting'], 'only last night\'s backup: fold waits, the others start');

// A run that is queued or running is left alone
eq(acts('2026-12-13T17:10:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'queued')] }), ['running', 'early', 'early'], 'a queued learning run is not started twice');

// A failed run is tried again after 20 minutes, 3 runs a night at most
const failed = (c, u) => run(c, 'completed', 'failure', u);
eq(acts('2026-12-13T17:10:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z')] })[0], 'pause', 'failed 6 minutes ago: waits');
eq(acts('2026-12-13T17:30:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z')] })[0], 'start', 'failed 26 minutes ago: tries again');
eq(acts('2026-12-13T18:30:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), failed('2026-12-13T17:30:30Z', '2026-12-13T17:34:00Z')] })[0], 'start', 'second failure: the third try');
const three = [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), failed('2026-12-13T17:30:30Z', '2026-12-13T17:34:00Z'), failed('2026-12-13T18:00:30Z', '2026-12-13T18:04:00Z')];
eq(acts('2026-12-13T23:00:00Z', { [L]: three })[0], 'gave-up', 'three failed runs: no fourth (the kitchen\'s reads), the owner is told');
eq(acts('2026-12-14T17:00:30Z', { [L]: three })[0], 'start', 'the next night starts afresh');
eq(acts('2026-12-13T23:00:00Z', { [L]: [failed('2026-12-13T17:00:30Z'), run('2026-12-13T17:30:30Z', 'completed', 'success')] })[0], 'passed', 'a failure then a pass: passed');
eq(acts('2026-12-13T17:35:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'cancelled', '2026-12-13T17:01:00Z')] })[0], 'start', 'a cancelled run counts as a try, not a pass');

// The backup file of the book's own venue, in the run that made it
eq(W.foldVenue(), 'leichhardt', 'Fold recipes\' venue is the one on GitHub Pages with the full book');
ok(W.hasBackupOf('leichhardt', [{ name: 'kitchen-book-leichhardt-backup-77', expired: false }], 77), 'the venue\'s file in that run counts');
ok(!W.hasBackupOf('leichhardt', [{ name: 'kitchen-book-strand-backup-77', expired: false }], 77), 'another venue\'s file does not');
ok(!W.hasBackupOf('leichhardt', [{ name: 'kitchen-book-leichhardt-backup-76', expired: false }], 77), 'a file named for another run does not');
ok(!W.hasBackupOf('', [{ name: 'kitchen-book--backup-77', expired: false }], 77), 'no venue, no file');

// The workflows
const root = path.join(__dirname, '..');
const wf = f => fs.readFileSync(path.join(root, '.github', 'workflows', f), 'utf8');
const cut = wf('cutoff-push.yml'), watch = cut.split('\n  night-watch:\n')[1] || '';
ok(!!watch, 'Cut-off pushes has the Night watch job');
ok(/node scripts\/night-watch\.cjs run/.test(watch), 'the Night watch runs the watch');
ok(!/\n    needs:/.test(watch) && /continue-on-error: true/.test(watch), 'the Night watch has no link to the push job and never turns its run red');
ok(/actions: write/.test(watch) && !/secrets\./.test(watch), 'the Night watch starts workflows with the built-in token only, no venue secret');
for (const job of W.JOBS) {
  const text = wf(job.file);
  ok(text.indexOf('node scripts/night-watch.cjs done ' + job.file) > 0, job.name + ': a timed run asks whether tonight\'s run passed');
  ok(/if: github\.event_name == 'schedule'\n/.test(text), job.name + ': only a timed run asks (Run workflow and the watch always run)');
  ok(/\n    if: needs\.venues?\.outputs\.done != 'true'\n/.test(text), job.name + ': the work is skipped when tonight\'s run passed');
  ok(/workflow_dispatch:/.test(text) && /actions: read/.test(text), job.name + ': can be started by the watch and read its own runs');
}

console.log((n - fails) + ' of ' + n + ' passed');
process.exit(fails ? 1 : 0);
