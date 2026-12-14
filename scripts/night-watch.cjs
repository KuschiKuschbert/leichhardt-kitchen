/*
  The night watch (14 Dec 2026, docs/night-watch.md). The night jobs start on time, and each one only once its data is in.

  GitHub's own timer started the 03:00 jobs 2 to 21 hours late, and some nights not at all (Nightly learning: 16:48 on
  13 Dec, 00:21 the next night on 2 Dec, none for the night of 3 Dec; GitHub ran the 10 minute cut-off job only 3 to 7
  times a day). Google's Cloud Scheduler starts Cut-off pushes every 10 minutes on time (docs/firestore-usage.md, The
  push timer), so its Night watch job runs this each time and starts what is due:
    Nightly learning   from 03:00 kitchen time (17:00 UTC)
    Nightly backup     from 03:30
    Fold recipes       from 04:40, and only once tonight's backup file of the book's own venue is there, so it never
                       folds the night before's file
    Overnight check    from 05:07, once learning, backup and (Mondays) the Lock probe have finished (passed or gave up):
                       it reads how they went and keeps the record the admin's Inbox reads (scripts/overnight-check.cjs).
                       A check run before 05:07 (it also runs after each night job), or before tonight's learning
                       and backup runs last finished, is not tonight's check: it read them unfinished.
  and once a week, the week running from Monday 03:00:
    Lock probe         Monday from 04:00 (GitHub's timer: 2 to 6 hours late)
    Flaky test report  Monday from 07:13 (3 to 5 hours late)
  A job that already did its work tonight, or is running, is left alone. One that failed is started again 20 minutes
  after, at most 3 runs a night in all (each reads a few thousand documents, docs/firestore-usage.md, from the
  kitchen's 50,000 a day). After the third failed run, one issue (label night-watch) says which job and night.

  The guard (done): the first job of each night workflow asks it before any work, for GitHub's own timed run and for a
  run the watch started. It lets the work go ahead only when the watch itself would start it now, so a late timed run
  never reads the book a second time in service, never goes past the 3 runs, and Fold recipes never folds before
  tonight's backup. Run workflow by hand always goes ahead (the workflow does not ask then), and so does an overnight
  check that follows a night job (workflow_run).
  A run counts as done only when its work job passed for every venue that is set up ("Learn (leichhardt)"): a run the
  guard stopped shows green but did no work, and counts as nothing. One venue picked by hand is not the whole night.

  The night: from 03:00 kitchen time (17:00 UTC) to 03:00 the next day. Kitchen time is Queensland, UTC+10 all year.

    node scripts/night-watch.cjs run              start what is due (Cut-off pushes, job Night watch)
    node scripts/night-watch.cjs done <workflow>  prints done=true when this run should do nothing, else done=false;
                                                  GitHub not answering is done=false, so the job runs
  Needs GITHUB_TOKEN (or GH_TOKEN) and GITHUB_REPOSITORY; done leaves out its own run (GITHUB_RUN_ID). Reads runs, jobs
  and artifacts, starts workflows, writes one issue. No secrets beyond the built-in token, no Firestore.
  tests/night-watch.test.js checks decide() and guard() night by night.
*/
'use strict';
const path = require('path');

const MIN = 60 * 1000, HOUR = 60 * MIN;
const NIGHT_UTC_HOUR = 17;          // 03:00 kitchen time
const KITCHEN = 10 * HOUR;          // Queensland, no daylight saving
const MAX_RUNS = 3;                 // runs of one job in one night, retries included
const RETRY_GAP = 20 * MIN;         // after a failed run, before the next
const ACTIVE = ['queued', 'in_progress', 'waiting', 'requested', 'pending'];
const ISSUE_LABEL = 'night-watch';

// due: minutes after 03:00 kitchen time (weekly: Monday 03:00). work: the name of the job that does the work,
// "<work> (<venue>)", or just "<work>" with oneJob (no venues). needsBackup: starts only once tonight's backup file of
// the book's venue is in; foldOnly: runs for that venue alone; weekly: once a week, the week from Monday 03:00.
// after: only its runs from its due time on count as tonight's, and it waits while a job in WAIT is still to run.
// Fold recipes stays third (run() asks it again by place).
const JOBS = [
  { file: 'nightly-learning.yml', name: 'Nightly learning', due: 0, work: 'Learn' },
  { file: 'nightly-backup.yml', name: 'Nightly backup', due: 30, work: 'Backup' },
  { file: 'recipe-fold.yml', name: 'Fold recipes', due: 100, work: 'Fold', needsBackup: true, foldOnly: true },
  { file: 'lock-probe.yml', name: 'Lock probe', due: 60, work: 'Probe', weekly: true },
  { file: 'flaky-report.yml', name: 'Flaky test report', due: 253, work: 'report', oneJob: true, weekly: true },
  { file: 'overnight-check.yml', name: 'Overnight check', due: 127, work: 'Write', after: true },
];
// The jobs an after job waits for, and what counts as not finished yet: running, waiting to try again, or due to start.
const AFTER = ['nightly-learning.yml', 'nightly-backup.yml'];
// It also waits while the Monday Lock probe is still trying (a try 3 at 05:00 that passes would otherwise stay red in
// the Inbox all day). Lock probe runs never move afterDone: one run by hand at midday is not a reason to check again.
const WAIT = AFTER.concat(['lock-probe.yml']);
const BUSY = ['running', 'pause', 'start'];
const busy = steps => steps.some(s => WAIT.indexOf(s.file) >= 0 && BUSY.indexOf(s.action) >= 0);

// The start of the night that holds this moment (ms): the last 17:00 UTC at or before it.
function nightStart(ms) {
  const d = new Date(ms);
  let s = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), NIGHT_UTC_HOUR);
  if (s > ms) s -= 24 * HOUR;
  return s;
}
// The start of the week that holds this moment: the last Monday 03:00 kitchen time (Sunday 17:00 UTC) at or before it.
function weekStart(ms) {
  let s = nightStart(ms);
  while (new Date(s).getUTCDay() !== 0) s -= 24 * HOUR;
  return s;
}
// A job's window: tonight, or this week for a weekly job.
function windowStart(job, ms) { return job.weekly ? weekStart(ms) : nightStart(ms); }
// The kitchen date the night starts on, YYYY-MM-DD.
function nightDay(start) { return new Date(start + KITCHEN).toISOString().slice(0, 10); }
// A moment as the kitchen's clock reads it, HH:MM.
function kitchenTime(ms) { return new Date(ms + KITCHEN).toISOString().slice(11, 16); }

const t = x => Date.parse(x);
const active = r => ACTIVE.indexOf(r.status) >= 0;
// worked: the IO side sets it on a green run from its jobs (true: every venue's work job passed). A green run with
// worked false did nothing (the guard stopped it, or one venue picked by hand), and a cancelled run (GitHub drops a
// waiting run when a newer one joins its one-at-a-time queue): neither is a pass nor a try.
const idle = r => r.status === 'completed' && (r.conclusion === 'cancelled' || (r.conclusion === 'success' && r.worked === false));
const passed = r => r.status === 'completed' && r.conclusion === 'success' && r.worked !== false;

// When tonight's runs of the jobs in AFTER last finished (ms, 0 when none). A run the guard stopped did nothing and does
// not count, so GitHub's late timed backup in the afternoon never makes the morning's check old.
function finishedAt(runsByFile, start) {
  let end = 0;
  for (const f of AFTER) for (const r of (runsByFile || {})[f] || []) {
    if (r.status === 'completed' && !idle(r) && t(r.created_at) >= start) end = Math.max(end, t(r.updated_at || r.created_at));
  }
  return end;
}

/*
  What to do for one job tonight. runs: this workflow's recent runs on main (any trigger, the current run left out);
  ms: now; backupIn: tonight's backup file of the book's venue is there; others: for an after job, the jobs it waits for
  are not finished yet; afterDone: for an after job, when they last finished tonight (finishedAt()). An after job's run
  counts only from its due time and from afterDone on: a check that ran while backup waited to try again read it
  unfinished. Returns { action, why }, action one of
    passed     it did its work tonight (an after job: since its due time and since the night jobs finished)
    running    a run is queued or running (from any night)
    early      before its time
    waiting    its data is not in yet (Fold recipes before tonight's backup, the overnight check before the night jobs end)
    pause      the last run failed less than 20 minutes ago
    gave-up    3 runs tonight, none passed
    start      start it now
*/
function decide(job, runs, ms, backupIn, others, afterDone) {
  const start = windowStart(job, ms), from = job.after ? Math.max(start + job.due * MIN, afterDone || 0) : start;
  const all = runs || [], tonight = all.filter(r => t(r.created_at) >= from && !idle(r));
  const held = !!(job.after && others);   // the night jobs are still busy: nothing so far is tonight's check
  if (!held && tonight.some(passed)) return { action: 'passed', why: job.weekly ? 'passed this week' : 'passed tonight' };
  if (all.some(active)) return { action: 'running', why: 'a run is queued or running' };
  if (ms < start + job.due * MIN) return { action: 'early', why: 'starts at ' + kitchenTime(start + job.due * MIN) };
  if (job.needsBackup && !backupIn) return { action: 'waiting', why: 'waits for tonight\'s backup' };
  if (held) return { action: 'waiting', why: 'waits for the night jobs to finish' };
  // A backstop: if runs keep ending green with no work (a work job renamed, so worked() cannot see it), stop at twice
  // the cap rather than start one every 10 minutes. tests/night-watch.test.js checks each work job's name.
  if (all.filter(r => t(r.created_at) >= from && idle(r)).length >= 2 * MAX_RUNS) return { action: 'gave-up', why: 'runs keep ending with no work done' };
  if (tonight.length >= MAX_RUNS) return { action: 'gave-up', why: tonight.length + ' runs ' + (job.weekly ? 'this week' : 'tonight') + ', none passed' };
  // The 20 minutes count from the last run that ended without a pass, a cancelled one included
  const last = all.filter(r => t(r.created_at) >= from && r.status === 'completed' && !(r.conclusion === 'success' && r.worked === false))
    .map(r => t(r.updated_at || r.created_at)).sort((a, b) => b - a)[0];
  if (last && ms - last < RETRY_GAP) return { action: 'pause', why: 'the last run failed, next try at ' + kitchenTime(last + RETRY_GAP) };
  return { action: 'start', why: tonight.length ? 'try ' + (tonight.length + 1) + ' of ' + MAX_RUNS : 'not started yet ' + (job.weekly ? 'this week' : 'tonight') };
}
// The guard: this run does its work only when the watch would start it now.
function guard(job, runs, ms, backupIn, others, afterDone) { return decide(job, runs, ms, backupIn, others, afterDone).action !== 'start'; }

// Every job: runsByFile maps a workflow file to its runs. The after jobs are decided last, from the others' answers.
function plan(ms, runsByFile, backupIn) {
  const step = (job, others, afterDone) => Object.assign({ file: job.file, name: job.name }, decide(job, runsByFile[job.file], ms, backupIn, others, afterDone));
  const first = JOBS.filter(j => !j.after).map(j => step(j));
  const afterDone = finishedAt(runsByFile, nightStart(ms));
  return first.concat(JOBS.filter(j => j.after).map(j => step(j, busy(first), afterDone)));
}

// The venues set up now, and the venue whose js/data.js this repository holds (on GitHub Pages with the full book).
function liveVenues() { const V = require(path.join(__dirname, 'venues.cjs')); return V.loadVenues().filter(v => v.live).map(v => v.id); }
function foldVenue() {
  const V = require(path.join(__dirname, 'venues.cjs'));
  const own = V.loadVenues().filter(v => v.host === 'pages' && v.book === 'full');
  return own.length === 1 ? own[0].id : '';
}
// A green run did its work: the work job passed for every venue it must cover (or, with oneJob, the one job passed).
function worked(job, jobs, venues) {
  if (job.oneJob) return (jobs || []).some(j => j.name === job.work && j.conclusion === 'success');
  return venues.length > 0 && venues.every(id => (jobs || []).some(j => j.name === job.work + ' (' + id + ')' && j.conclusion === 'success'));
}
// The fold venue's backup file in one run's artifacts (the name nightly-backup.yml gives it).
function hasBackupOf(venue, artifacts, runId) {
  return !!venue && (artifacts || []).some(a => !a.expired && a.name === 'kitchen-book-' + venue + '-backup-' + runId);
}

/* GitHub */
function api(p, opts) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  return fetch('https://api.github.com' + p, Object.assign({}, opts, {
    signal: AbortSignal.timeout(20 * 1000),   // a hung call is an error, never a held job
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
  })).then(async res => {
    if (!res.ok) throw new Error('GitHub answered ' + res.status + ' for ' + p.split('?')[0]);
    return res.status === 204 ? null : res.json();
  });
}
const repo = () => process.env.GITHUB_REPOSITORY || '';
// The newest runs of one workflow on main (a night has a handful), without the run asking, each green one of tonight
// marked worked or not from its jobs.
async function runsOf(job, start, own) {
  const r = await api('/repos/' + repo() + '/actions/workflows/' + job.file + '/runs?branch=main&per_page=30');
  const runs = (r.workflow_runs || []).filter(x => String(x.id) !== String(own || ''))
    .map(x => ({ id: x.id, status: x.status, conclusion: x.conclusion, event: x.event, created_at: x.created_at, updated_at: x.updated_at, html_url: x.html_url }));
  const venues = job.oneJob ? [] : job.foldOnly ? [foldVenue()].filter(Boolean) : liveVenues();
  // an after job's runs before its due time never count (decide()), so their jobs are not read: it runs after every
  // Publish rules run, often a dozen times a day. Newest first, so every run after the night jobs finished is read
  // before the loop can stop.
  const from = job.after ? start + job.due * MIN : start;
  for (const x of runs.filter(y => y.status === 'completed' && y.conclusion === 'success' && t(y.created_at) >= from)) {
    x.worked = worked(job, (await api('/repos/' + repo() + '/actions/runs/' + x.id + '/jobs?per_page=50')).jobs, venues);
    if (x.worked) break;   // one pass tonight is the answer; the rest need not be read
  }
  return runs;
}
// Tonight's backup file of the fold venue is in: one of tonight's finished backup runs holds it.
async function backupIn(start) {
  const venue = foldVenue(); if (!venue) return false;
  const r = await api('/repos/' + repo() + '/actions/workflows/nightly-backup.yml/runs?branch=main&status=completed&per_page=30');
  for (const x of (r.workflow_runs || []).filter(y => t(y.created_at) >= start)) {
    const a = await api('/repos/' + repo() + '/actions/runs/' + x.id + '/artifacts?per_page=30');
    if (hasBackupOf(venue, a.artifacts, x.id)) return true;
  }
  return false;
}

// The issue's title for a job that gave up: one per night, or one per week for the weekly jobs.
function issueTitle(job, ms) {
  const day = nightDay(windowStart(job, ms));
  return job.weekly ? 'A weekly job did not finish: week of ' + day : 'A night job did not finish: night of ' + day;
}
// After the third failed run: one issue per night (or week), found by its title (open or closed, so a closed one is
// not opened again), a line and a comment for each job (a comment sends the email).
async function tellOwner(title, gaveUp, runsByFile) {
  const list = await api('/repos/' + repo() + '/issues?state=all&labels=' + ISSUE_LABEL + '&per_page=30');
  const issue = (list || []).find(i => i.title === title);
  const lines = gaveUp.map(j => {
    const last = (runsByFile[j.file] || []).slice().sort((a, b) => t(b.created_at) - t(a.created_at))[0];
    return '- ' + j.name + ': ' + j.why + '.' + (last ? ' Last run: ' + last.html_url : '');
  });
  const fresh = lines.filter(l => !(issue && (issue.body || '').indexOf(l.split(':')[0] + ':') >= 0));
  if (!fresh.length) return 0;
  const help = 'The night watch started each one ' + MAX_RUNS + ' times and stops there, to keep the kitchen\'s reads. ' +
    'Open the last run, read its failed step, fix it, then use Run workflow on that job. Close this issue once it has passed (docs/night-watch.md).';
  if (!issue) {
    await api('/repos/' + repo() + '/issues', { method: 'POST', body: JSON.stringify({ title, labels: [ISSUE_LABEL], body: fresh.join('\n') + '\n\n' + help }) });
  } else {
    const [head, ...rest] = (issue.body || '').split('\n\n');
    await api('/repos/' + repo() + '/issues/' + issue.number, { method: 'PATCH', body: JSON.stringify({ body: [head].concat(fresh).join('\n') + '\n\n' + (rest.join('\n\n') || help) }) });
    await api('/repos/' + repo() + '/issues/' + issue.number + '/comments', { method: 'POST', body: JSON.stringify({ body: fresh.join('\n') }) });
  }
  return fresh.length;
}

async function run() {
  const ms = Date.now(), start = nightStart(ms), day = nightDay(start);
  const runsByFile = {};
  for (const j of JOBS) runsByFile[j.file] = await runsOf(j, windowStart(j, ms));
  const steps = plan(ms, runsByFile, false);
  // Only look for the backup file when Fold recipes would otherwise start (a few calls, not every 10 minutes all day).
  const fold = steps.find(s => s.file === 'recipe-fold.yml');
  if (fold.action === 'waiting' && await backupIn(start)) Object.assign(fold, decide(JOBS[2], runsByFile[fold.file], ms, true));
  // the overnight check was decided from learning and backup, which the fold does not change
  const out = ['Night of ' + day + ' (kitchen time), now ' + kitchenTime(ms) + ':'];
  for (const s of steps) {
    if (s.action === 'start') {
      await api('/repos/' + repo() + '/actions/workflows/' + s.file + '/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
      out.push('- ' + s.name + ': started (' + s.why + ').');
    } else out.push('- ' + s.name + ': ' + s.why + '.');
  }
  const gaveUp = steps.filter(s => s.action === 'gave-up');
  if (gaveUp.length) {
    let told = 0;
    const titles = gaveUp.map(s => issueTitle(JOBS.find(j => j.file === s.file), ms)).filter((x, i, a) => a.indexOf(x) === i);
    for (const title of titles) told += await tellOwner(title, gaveUp.filter(s => issueTitle(JOBS.find(j => j.file === s.file), ms) === title), runsByFile);
    out.push(told ? 'Told the owner in an issue (label ' + ISSUE_LABEL + ').' : 'The owner was already told in the issue.');
    // A warning once, when the owner is first told, not in every run until the night or week ends
    if (told) gaveUp.forEach(s => console.log('::warning::' + s.name + ' did not pass ' + (JOBS.find(j => j.file === s.file).weekly ? 'this week' : 'tonight') + ': ' + s.why + '.'));
  }
  console.log(out.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) require('fs').appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n');
}

async function done(file) {
  const job = JOBS.find(j => j.file === file);
  if (!job) throw new Error('Not a night job: ' + file);
  const ms = Date.now(), start = windowStart(job, ms), when = (job.weekly ? 'Week of ' : 'Night of ') + nightDay(start);
  const runs = await runsOf(job, start, process.env.GITHUB_RUN_ID);
  let others = false, afterDone = 0;
  if (job.after) {
    const first = [], byFile = {};
    for (const j of JOBS.filter(x => WAIT.indexOf(x.file) >= 0)) {
      byFile[j.file] = await runsOf(j, windowStart(j, ms));
      first.push(Object.assign({ file: j.file }, decide(j, byFile[j.file], ms, false)));
    }
    others = busy(first);
    afterDone = finishedAt(byFile, nightStart(ms));
  }
  const d = decide(job, runs, ms, job.needsBackup ? await backupIn(start) : false, others, afterDone);
  console.error(d.action === 'start' ? when + ': ' + d.why + ', so this run does the work.'
    : when + ': ' + d.why + '. This run does nothing (docs/night-watch.md).');
  return d.action !== 'start';
}

module.exports = { JOBS, AFTER, WAIT, MAX_RUNS, RETRY_GAP, ISSUE_LABEL, nightStart, weekStart, windowStart, nightDay, kitchenTime, issueTitle, finishedAt, decide, guard, plan, worked, hasBackupOf, foldVenue, liveVenues, api };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'run') run().catch(e => { console.log('::warning::The night watch could not finish: ' + e.message); process.exitCode = 1; });
  else if (cmd === 'done') done(arg).then(skip => console.log('done=' + skip), e => { console.error('Could not check (' + e.message + '): the run goes ahead.'); console.log('done=false'); });
  else { console.error('Use: node scripts/night-watch.cjs run | done <workflow file>'); process.exitCode = 2; }
}
