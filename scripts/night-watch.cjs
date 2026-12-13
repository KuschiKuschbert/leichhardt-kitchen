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
  A job that already passed tonight, or is running, is left alone. One that failed is started again 20 minutes after,
  at most 3 runs a night in all (learning and its analysis read about 4,500 documents a run and a backup about 4,000, from the kitchen's
  50,000 a day). After the third failed run, one issue (label night-watch) says which job and night, so the owner hears.
  GitHub's own timer stays as a fallback: a late timed run that finds the job already passed tonight does nothing
  (done, below), so it no longer reads the book again in the middle of service.

  The night: from 03:00 kitchen time (17:00 UTC) to 03:00 the next day. Kitchen time is Queensland, UTC+10 all year.

    node scripts/night-watch.cjs run              start what is due (Cut-off pushes, job Night watch)
    node scripts/night-watch.cjs done <workflow>  prints done=true when this workflow passed tonight, else done=false;
                                                  any doubt (GitHub not answering) is done=false, so the job runs
  Needs GITHUB_TOKEN (or GH_TOKEN) and GITHUB_REPOSITORY. Reads runs and artifacts, starts workflows, writes one issue.
  No secrets beyond the built-in token, no Firestore. tests/night-watch.test.js checks plan() night by night.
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

// due: minutes after 03:00 kitchen time. needsBackup: starts only once tonight's backup file of the book's venue is in.
const JOBS = [
  { file: 'nightly-learning.yml', name: 'Nightly learning', due: 0 },
  { file: 'nightly-backup.yml', name: 'Nightly backup', due: 30 },
  { file: 'recipe-fold.yml', name: 'Fold recipes', due: 100, needsBackup: true },
];

// The start of the night that holds this moment (ms): the last 17:00 UTC at or before it.
function nightStart(ms) {
  const d = new Date(ms);
  let s = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), NIGHT_UTC_HOUR);
  if (s > ms) s -= 24 * HOUR;
  return s;
}
// The kitchen date the night starts on, YYYY-MM-DD.
function nightDay(start) { return new Date(start + KITCHEN).toISOString().slice(0, 10); }
// 03:00 kitchen time plus some minutes, as the kitchen reads it.
function kitchenTime(ms) { return new Date(ms + KITCHEN).toISOString().slice(11, 16); }

const t = x => Date.parse(x);
const passed = r => r.status === 'completed' && r.conclusion === 'success';
const active = r => ACTIVE.indexOf(r.status) >= 0;

/*
  What to do for one job tonight. runs: this workflow's runs (any trigger) as GitHub lists them; ms: now;
  backupIn: tonight's backup file of the book's venue is there. Returns { action, why }, action one of
    passed     it passed tonight
    running    a run is queued or running
    early      before its time
    waiting    its data is not in yet (Fold recipes before tonight's backup)
    pause      the last run failed less than 20 minutes ago
    gave-up    3 runs tonight, none passed
    start      start it now
*/
function decide(job, runs, ms, backupIn) {
  const start = nightStart(ms);
  const tonight = (runs || []).filter(r => t(r.created_at) >= start);
  if (tonight.some(passed)) return { action: 'passed', why: 'passed tonight' };
  if (tonight.some(active)) return { action: 'running', why: 'a run is queued or running' };
  if (ms < start + job.due * MIN) return { action: 'early', why: 'starts at ' + kitchenTime(start + job.due * MIN) };
  if (job.needsBackup && !backupIn) return { action: 'waiting', why: 'waits for tonight\'s backup' };
  if (tonight.length >= MAX_RUNS) return { action: 'gave-up', why: tonight.length + ' runs tonight, none passed' };
  const last = tonight.map(r => t(r.updated_at || r.created_at)).sort((a, b) => b - a)[0];
  if (last && ms - last < RETRY_GAP) return { action: 'pause', why: 'the last run failed, next try at ' + kitchenTime(last + RETRY_GAP) };
  return { action: 'start', why: tonight.length ? 'try ' + (tonight.length + 1) + ' of ' + MAX_RUNS : 'not started yet tonight' };
}

// Every job: runsByFile maps a workflow file to its runs.
function plan(ms, runsByFile, backupIn) {
  return JOBS.map(job => Object.assign({ file: job.file, name: job.name }, decide(job, runsByFile[job.file], ms, backupIn)));
}

// The venue whose js/data.js this repository holds (the one on GitHub Pages with the full book), as Fold recipes finds it.
function foldVenue() {
  const V = require(path.join(__dirname, 'venues.cjs'));
  const own = V.loadVenues().filter(v => v.host === 'pages' && v.book === 'full');
  return own.length === 1 ? own[0].id : '';
}
// Its backup file in one run's artifacts (the name nightly-backup.yml gives it).
function hasBackupOf(venue, artifacts, runId) {
  return !!venue && (artifacts || []).some(a => !a.expired && a.name === 'kitchen-book-' + venue + '-backup-' + runId);
}

/* GitHub */
function api(p, opts) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  return fetch('https://api.github.com' + p, Object.assign({}, opts, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
  })).then(async res => {
    if (!res.ok) throw new Error('GitHub answered ' + res.status + ' for ' + p.split('?')[0]);
    return res.status === 204 ? null : res.json();
  });
}
const repo = () => process.env.GITHUB_REPOSITORY || '';
// Runs of one workflow since the night started (a night has a handful at most).
async function runsOf(file, start) {
  const since = encodeURIComponent('>=' + new Date(start).toISOString().replace(/\.\d{3}Z$/, 'Z'));
  const r = await api('/repos/' + repo() + '/actions/workflows/' + file + '/runs?per_page=30&created=' + since);
  return (r.workflow_runs || []).map(x => ({ id: x.id, status: x.status, conclusion: x.conclusion, event: x.event, created_at: x.created_at, updated_at: x.updated_at, html_url: x.html_url }));
}
async function backupIn(runs, start) {
  const venue = foldVenue();
  for (const r of runs.filter(x => x.status === 'completed' && t(x.created_at) >= start)) {
    const a = await api('/repos/' + repo() + '/actions/runs/' + r.id + '/artifacts?per_page=30');
    if (hasBackupOf(venue, a.artifacts, r.id)) return true;
  }
  return false;
}

// After the third failed run: one open issue per night, a line and a comment for each job (a comment sends the email).
async function tellOwner(day, gaveUp, runsByFile) {
  const title = 'A night job did not finish: night of ' + day;
  const open = await api('/repos/' + repo() + '/issues?state=open&labels=' + ISSUE_LABEL + '&per_page=20');
  let issue = (open || []).find(i => i.title === title);
  const lines = gaveUp.map(j => {
    const last = (runsByFile[j.file] || []).slice().sort((a, b) => t(b.created_at) - t(a.created_at))[0];
    return '- ' + j.name + ': ' + j.why + '.' + (last ? ' Last run: ' + last.html_url : '');
  });
  const fresh = lines.filter(l => !(issue && (issue.body || '').indexOf(l.split(':')[0]) >= 0));
  if (!fresh.length) return 0;
  const help = 'The night watch started each one ' + MAX_RUNS + ' times tonight and stops there, to keep the kitchen\'s reads. ' +
    'Open the last run, read its failed step, fix it, then use Run workflow on that job. Close this issue once it has passed (docs/night-watch.md).';
  if (!issue) {
    await api('/repos/' + repo() + '/issues', { method: 'POST', body: JSON.stringify({ title, labels: [ISSUE_LABEL], body: fresh.join('\n') + '\n\n' + help }) });
  } else {
    const [list, ...rest] = (issue.body || '').split('\n\n');
    await api('/repos/' + repo() + '/issues/' + issue.number, { method: 'PATCH', body: JSON.stringify({ body: [list].concat(fresh).join('\n') + '\n\n' + (rest.join('\n\n') || help) }) });
    await api('/repos/' + repo() + '/issues/' + issue.number + '/comments', { method: 'POST', body: JSON.stringify({ body: fresh.join('\n') }) });
  }
  return fresh.length;
}

async function run() {
  const ms = Date.now(), start = nightStart(ms), day = nightDay(start);
  const runsByFile = {};
  for (const j of JOBS) runsByFile[j.file] = await runsOf(j.file, start);
  const steps = plan(ms, runsByFile, false);
  // Only look for the backup file when Fold recipes would otherwise start (a few calls, not every 10 minutes all day).
  const fold = steps.find(s => s.file === 'recipe-fold.yml');
  if (fold.action === 'waiting' && await backupIn(runsByFile['nightly-backup.yml'], start)) Object.assign(fold, decide(JOBS[2], runsByFile[fold.file], ms, true));
  const out = ['Night of ' + day + ' (kitchen time), now ' + kitchenTime(ms) + ':'];
  for (const s of steps) {
    if (s.action === 'start') {
      await api('/repos/' + repo() + '/actions/workflows/' + s.file + '/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
      out.push('- ' + s.name + ': started (' + s.why + ').');
    } else out.push('- ' + s.name + ': ' + s.why + '.');
  }
  const gaveUp = steps.filter(s => s.action === 'gave-up');
  if (gaveUp.length) {
    const told = await tellOwner(day, gaveUp, runsByFile);
    out.push(told ? 'Told the owner in an issue (label ' + ISSUE_LABEL + ').' : 'The owner was already told in the issue.');
    gaveUp.forEach(s => console.log('::warning::' + s.name + ' did not pass tonight: ' + s.why + '.'));
  }
  console.log(out.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) require('fs').appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n');
}

async function done(file) {
  if (!JOBS.some(j => j.file === file)) throw new Error('Not a night job: ' + file);
  const start = nightStart(Date.now());
  const ok = (await runsOf(file, start)).some(passed);
  console.error(ok ? 'Already passed tonight (night of ' + nightDay(start) + '): this timed run does nothing.' : 'Not passed tonight yet: this run goes ahead.');
  return ok;
}

module.exports = { JOBS, MAX_RUNS, RETRY_GAP, nightStart, nightDay, decide, plan, hasBackupOf, foldVenue };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'run') run().catch(e => { console.log('::warning::The night watch could not finish: ' + e.message); process.exitCode = 1; });
  else if (cmd === 'done') done(arg).then(ok => console.log('done=' + ok), e => { console.error('Could not check (' + e.message + '): the run goes ahead.'); console.log('done=false'); });
  else { console.error('Use: node scripts/night-watch.cjs run | done <workflow file>'); process.exitCode = 2; }
}
