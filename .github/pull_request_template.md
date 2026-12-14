## Why
<!-- What was wrong or missing for the team, with numbers when there are any (times, sizes, reads). -->

## Council
<!-- What the service council decided (.claude/skills/service-council/SKILL.md). A new page, tab, button, setting, workflow or design: the verdict, taps and lines on a 390 px phone before and after, who disagreed, the brief. Summarise contract fit (including colour/state checks for visual work), where each new piece goes (inline, fold, sheet or page) and the loudest thing with what missing it costs, useful or rejected reference principles and unresolved issues; link sources and evidence, or explain what does not apply. A fix, tests, docs or CI: Not needed, with the reason. -->
<!-- If round 2 ran: link the three structurally different designs (or requested count), the all-three mix assessment, and one clear recommendation with reasons and its main downside. A recommended mix needs a combined preview, its own evidence and an explicit review status. -->
<!-- If a council or quick check ran: summarise leading Break-it findings, their evidence status, repairs and unresolved checks. Keep security reproduction details private; do not call an untested risk a reproduced failure. -->
Verdict: (Build, Build smaller, Don't build, Your call, or Not needed with the reason)

## What changes for the team
<!-- Plain words. Screenshots for anything that looks different. -->

## Proof
<!-- What the owner asked, in their words, and what proves it works (.claude/skills/prove-it/SKILL.md, docs/proof.md): each check with Before and After (PASS or FAIL), the command (cd tests && npm run prove -- <name>), the verdict line, and "Pictures sent to the owner in the session". Never commit the pictures. Notes, CI or tests only: "No proof: nothing in the book changed". -->

## Files
<!-- One line per file or part changed. -->

## Tests
<!-- Tests added or changed, and the run: node --check, cd tests && npm test (and tests/rules if the rules changed). -->
<!-- Rules, saved shell or startup files, or a 100 line edit to js/prep.js or js/app.js (pre-merge.sh says): the /code-review medium run and what it found, fixed or answered. Anything else: leave this out. -->
<!-- Layout changes: separate preview measurements from full implemented-app measurements and explain differences. Timed features: cover relevant calendar/deadline/recurrence boundaries and required-record readiness, separately from daily unlock. -->

## Reads, rules and saved data
<!-- New Firestore reads (when they run, how many), rules changes and their publish order, new fields or lk.* copies. "None" if none. -->

## Backup and the second venue
<!-- New saved data: is it in the nightly backup (scripts/nightly-backup.mjs, docs/backup-recovery.md), or say why not. A change to venues/, a workflow, the rules' admin lines or js/firebase-config.js: what it does at each venue, the Strand included (docs/venues.md). "None" if none. -->

## Made dead or replaced
<!-- What this change makes dead or replaces (a page, a button, a word, a field, a file), and where every old name was changed: screen, notes, tests, code. "Nothing" if nothing. -->

## Rollback
<!-- Revert this pull request, plus anything else needed (rules to publish back, data that stays). -->

## Left to do
<!-- Anything not finished, or "Nothing". -->
