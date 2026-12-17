# The council on every open item (17 Dec 2026)

The owner asked for the council on everything still open that needs him or the head chef, "that keeps integrity and sanity", and to take its recommendations. Five fresh reviewers each read the same packet (every open item in `docs/open-work.md`, what the session can and cannot do, the standing rules) and checked the repo where they could:

- the head chef (what matters to the kitchen, Christmas service days away)
- the owner's time and sanity (the smallest list for the owner, each step with a default)
- the skeptic (what to drop, and trying to break the riskiest action)
- the keeper of the book (reads, tests, phone updates, nightly jobs)
- security and data integrity (what could leak, be lost or overstep)

This is role-based analysis, not a check with the real head chef. Nothing here changes the book on a phone.

## What it agreed

| Open item | Verdict | Who | What happens |
| --- | --- | --- | --- |
| Push timer token, ends 19 Nov 2027 (item 2) | Build now (5 of 5) | Session | The overnight check opens an issue when the timer has not run for 3 hours, and from 1 Oct 2027 one to renew the token. Issues only, no phone update ([overnight checks](overnight-checks.md), pull request #1199). |
| Restore rehearsal (item 2) | The owner, in Cloud Shell (4 of 5) | Owner | One restore of last night's Google backup into a new database, 3 checks in the console, deleted the same day: [backup recovery](backup-recovery.md#rehearse-one-restore). No workflow and no new rights for the account the workflows use: that was the riskiest change on the list (security, keeper, skeptic). Silence means wait. |
| Recipe fold report (item 1) | Head chef, after Christmas (5 of 5) | Head chef | 5 recipes hidden in the book are still in `js/data.js`; 14 show his own card until he picks Show the newer card or Keep mine. Hidden loses nothing, so nothing is urgent. The session never picks for him and never removes a recipe from `js/data.js` before he says so. |
| App Check token time (item 6) | Owner, after a real phone is timed (5 of 5) | Owner | It stays 1 hour. A longer time trades security for a faster first open; security's ceiling is 24 hours, never 7 days. Silence means 1 hour. |
| Try on a real phone (item 13) | Head chef or owner, one short run (5 of 5) | Head chef | Keep screen on first. The rest (a sheet swipe on iPhone and Android, the Smoker shift, one timed cold open) in January. The test browser cannot prove a thumb. |
| Rockhampton show holiday (item 10) | Ask the head chef first, then a dated list in January (4 of 5) | Head chef, then session | Ask whether suppliers change orders for show day. If yes: a dated list, 11 Jun 2026 and 10 Jun 2027 (qld.gov.au, Show holiday dates, "Rockhampton region", "Rockhampton Agricultural Show", read 17 Dec 2026), never a "second Thursday of June" rule (it is appointed each year). Years not on the list stay "[to come]". It ships with the January change below, one phone update. If no: dropped. |
| Supplier sales re-import (item 12) | Leave until January (5 of 5) | Owner and head chef | The file stays out of the repo, chat, tests and workflows; only a chef's upload in the book. |
| Beast Burger (item 11) | Head chef (5 of 5) | Head chef | "To come" stays until he fills it. The session fills nothing in. |
| OZ tank job and Load section cleaning | Head chef, at the next service (5 of 5) | Head chef | His taps, named and undoable. No script writes to the live cleaning jobs. |
| "Was ..." labels (item 20) | Leave until the first week of January (5 of 5) | Session | They hide themselves on 1 Jan 2027; the code comes out with the show holiday change, one phone update. |
| Draft #1072 | Leave (5 of 5) | Session | Another session's work; the owner said hands off. Looked at again after the 21 Dec flaky test report. |
| Optional Claude summary (item 16) | Drop (5 of 5) | | It would send kitchen data (staff names, shifts, wastage) to an outside service every night, needs a new secret and a running cost, and repeats the digest the book already has. |
| Chef looked for Pass and Prep (item 23) | Drop (3), leave (2) | | Nobody asked, and it needs a rules change. Raise it only if the head chef asks. |
| Old Drive files (item 15) | Drop from the list (3), ask the owner (2) | Owner | They harm nothing and the book uses none of them. Drive does not let the session bin them, so the owner gets the list once. |
| Read budget wording | Drop (5 of 5) | | Already decided: the total is the stricter test and stays. |

## Disagreement
- The head chef wanted nothing that updates the phones in Christmas week unless it fixes something broken. Everyone agreed; it decided the January timing for the show holiday and the "Was" labels.
- Restore: the owner's-time reviewer would accept a workflow if the cost was stated; security, keeper and skeptic said no workflow, because the account every job uses would need the right to create and delete databases.
- Show holiday: security would add 10 Jun 2027 now; the skeptic and the keeper asked the head chef first, because a question about orders nobody changes gets tapped past. The head chef and the keeper both put it in January.
- Old Drive files: two reviewers kept it as a two-minute ask for the owner; three dropped it from the list.

## Not worth anyone's time
The Claude summary, Chef looked for Pass and Prep, the read budget wording, and timing cold starts before Christmas.
