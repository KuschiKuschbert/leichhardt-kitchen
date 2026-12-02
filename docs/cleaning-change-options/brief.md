# Change this job: fix a cleaning job where you see it

Owner, 2 December 2026: "editing cleaning tasks on the go on the screen when cleaning comes up and a chef sees it's outdated, he would want to change that on the fly." First item from [Chef first](../chef-first.md).

## Chosen (owner, 2 December 2026)

**Jump and come back.** On Cleaning Today and Week, a head chef or sous chef sees a quiet **Change this job** at the end of a job's open details. It opens the existing editor in Repeat tasks on the job's current version, with no search. Save says "Saved <job>. Starts tomorrow." **Back to Today** returns to the same group and page with that job's details open and in view. Once changed, the row's small line ends "Changed from tomorrow" and its details say "Already changed. The new version starts tomorrow."; a second change the same day opens the version that starts tomorrow. Cooks see nothing new. Night close is not changed yet. Changes still start tomorrow (no rules change).

## Round 1 (5 fresh reviewers, 2 December 2026)

Verdict: **Build smaller, 5 of 5.** Role-based analysis from source and stand-in screenshots (Preview, synthetic data, 390, 768 and 1920 x 1080), not research with staff.

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Cooks' one-tap tick unchanged; a full editor in a live list pushes the group off a section screen |
| Head chef | Build smaller | Real for new venues' 51 generic jobs; cheapest version gets most of the value; no rules change |
| Skeptic | Build smaller | The first-date jump already reuses the editor; link to it rather than an editor in the list |
| New starter | Build smaller | A chef saves, sees the old wording and edits again: say "from tomorrow" on the row |
| Keeper of the book | Build smaller | No new reads; a second change the same day was refused: open the job's current version |

All five: Cleaning first, changes start tomorrow, head chef and sous chefs only, Save names the job. They split on where the editor opens: in place under the job (cook, new starter, head chef) or the existing editor in Repeat tasks with a way back (skeptic, keeper). The in-place editor departs from the approved M1 layout (one editor, in Repeat tasks) and risked a second Save next to Save checks; the owner chose jump and come back.

**Effective date.** Starting today would need a looser replacement rule (published before the code) near the rules size limit, and today's ticks and checks belong to the old version (a check's label is its saved identifier). Kept: changes start tomorrow.

Taps for a chef to change a job they are looking at: about 6 to 7 plus typing a search before (Repeat tasks, search, Edit, change, Save, Back to Today, reopen the group), 3 after (Change this job, change, Save) plus Back to Today, place kept. Lines on a 390 px phone: unchanged on a closed row; one line inside an open job's details, chefs only.

## Break-it findings

| Scenario | Disposition |
| --- | --- |
| A chef changes a job twice the same day: the row is the version closed tonight, and saving it is refused as out of date | Fixed: Change opens the job's current version. Checked in `tests/cleaning-change-job.test.js` |
| A chef thinks the change applied today and edits again | Fixed: "Changed from tomorrow" on the row and "Already changed" in its details. Checked in the same test |
| Back to Today with unsaved changes | Kept: the existing guard holds the draft and says "Save or undo your unsaved changes". Checked at 768 px |
| The daily lock or a handover while a draft is open | Unchanged: the same editor and its existing work-recovery guard (`tests/cleaning.test.js` covers the 04:00 lock with a draft) |
| A forgotten draft stops Night close's quiet refresh on a shared screen | Risk, unchanged from Repeat tasks today: the editor is not opened from Night close |

Plain words the reviewers flagged on Cleaning today ("repeats apply", "coverage is not configured", "known occurrences", "All states", task and job for the same thing) are in [Chef first](../chef-first.md) as their own change.
