# Section prep standards

Chosen 8 November 2026 after the three-design comparison and style alignment. The head chef approved the recommendation with “okay lets go”: one separate Prep room, normal typing guidance and the complete Before service reference. The [design brief](prep-par-options/brief.md) retains the council, alternatives and original measurements. Implementation and release evidence belong to [PR #612](https://github.com/KuschiKuschbert/leichhardt-kitchen/pull/612).

## What it does

The head-chef, sous-chef and verified admin panels share a fifth room, **Prep**. It contains one section catalogue and editor. The canonical head chef or matching verified owner device can add, edit, archive and restore standards. Sous chefs can read them. An editable staff role label never grants write access.

The verified admin controls **Smart prep par levels** in **Admin → Prep**. It is off until `config/main.prepStandardsEnabled` is explicitly `true`. While off, the staff view choice, matching hints and reference actions are hidden and make no standards reads; the normal prep list keeps its previous density. Head and sous chefs can still open the catalogue to prepare it. Turning it off keeps all standards, today’s work and unfinished drafts. Connected devices apply changes through the existing config listener; no extra listener or polling is added. Only verified admin can change this rollout setting, using the existing owner-only config permission. A PIN head chef’s catalogue editing right does not include rollout control. Other admin config saves preserve the current flag.

Each standard has an item name, minimum ready before service, unit, approved matching names, optional recipe and short check instruction. A blank minimum says **To come**; zero is a real minimum. Units can describe a chef-confirmed container size. Standards are not bundled with the app or invented from sample data. The head-requested one-time setup below imports supplied lists into the private catalogue. Sections must first exist in the kitchen configuration.

When enabled, **Work** remains the default on the staff Prep page. **Before service** shows the selected section's complete active reference, including items absent from today's tasks or already ticked. It has instructions, recipe links and an Add to prep action for people with Add permission. Already open matching work is shown for context. The section chooser and search share one toolbar under the title. At wider widths the read time and Refresh fit beside them. A failed read and the stale-copy warning appear above the list. There are no stock counts, shortfall calculations, saved readiness ticks or service sign-offs.

In the existing Add sheet, typing an exact canonical name or a unique head-approved matching name reveals **Minimum ready before service**. Matching is scoped to a uniquely resolved configured section ID. Partial words, likely typos and ambiguous names require an explicit choice. Unknown text remains ordinary free entry; unavailable standards are reported separately.

The existing combined free-text **Amount to make** field and unit chips remain. A match or section change never fills or changes that amount. Add from the reference starts with a blank amount. If another line is already being written, its draft is retained and opened first instead of being replaced.

## Not on today's prep first (3 December 2026)

Before service lists the section's minimums with no open line today first, then the ones already open (each says "Already on today's prep"), each part A to Z. A cook adding what is missing works from the top of the list instead of reading every row. The test is the row's own (`openWork`: an open, unticked line of that name or another name in that section), so an item ticked today counts as not on today's prep. Worked out once per draw, no read. Search keeps the order. With nothing open, the list is A to Z as before.

**Quick check** (the smart book audit's C3, `docs/smart-book-options/audit.md`). Verdict: Build smaller. Round 1: the job is real (every minimum has its own Add, and the only way to find the missing ones was to read each row for the note), and it adds value without a new control. Chef first: nothing to fix in place (Change minimums is unchanged); every word on screen is the row's existing words. Where it goes: inline, in the list's own order, not a filter. A filter chip was built first and measured: the book's shared controls turn it into an "All 3" picker on its own row, which moved the first item from y418 to y476 on a 390 px phone (y470 with the filter beside search) and took two taps to use. The order costs 0 taps and 0 lines (first item still at y418). Loudest thing: unchanged (Add to prep). Fiftieth use: an item moves to the bottom once a line for it is added; that happens after the Add sheet closes, never under a finger, and reads as done. Reference fit: Things keeps what still needs doing at the top. Not evidenced: real use on the line. Implemented app (stand-in) at 390, 768, 1280 and 1920 px, no sideways scroll. `tests/prep-before-service-missing.test.js`.

## Food acceptance chart matching

The Leichhardt timer checks today's saved Prep list against the 49 product rows in Food Acceptance Chart v2.0, issued 6 May 2024. Both open and ticked rows appear. The same line keeps its ID through edits or Undo. Two lines with the same name appear separately. Removed, practice and no-longer-needed function lines are excluded.

The matcher compares the whole food name with chart terms and explicit kitchen names. It also uses a section standard's approved matching names when the section resolves to one ID. For example, a Pans standard named “Stock-based gravy”, with “Gravy” as a matching name, can identify that section's gravy. Ambiguous terms, duplicate standards and conflicting categories go to **Needs review**. **No match** covers unrecognised products and ordinary jobs such as setting up a bench. A chef can clarify a recurring name in the existing section catalogue. The next scan picks up the change.

In **Admin → Prep**, open **Food acceptance chart matches**. The private report shows its Prep day, check time, section and tick state. Search or filter the rows. Refresh reads the latest saved report. If the timer is delayed, the timestamp still identifies the last completed scan. The matcher identifies food categories only. A batch expiry needs its actual preparation or opening date, storage method and any earlier package use-by. The kitchen counts the prep or opening day as day 1. A three-day refrigerated soup prepared Monday is due Wednesday. Quality checks and manufacturer dates keep their own meanings.

The existing ten-minute timer checks the latest report header. The first successful run in a Queensland clock hour replaces one document, `analysis/prep-chart`, under the venue's own kitchen. Overlapping runs are serialised. A failed or over-limit read leaves the previous report available. The job reads each of today's saved lines and standards in the represented sections once per scan, plus the config and any linked function rounds it needs. Opening or refreshing the report costs one admin read. Filtering it stays on the device. Reports stay in the admin's current session. The timer writes counts only to public job logs.

[Admin report with sample Prep lines](images/prep-chart-matches.png)

Only venues with `prepChart: true` run the job and show the report. Leichhardt uses this chart. A manual **Cut-off pushes** dispatch can select **Refresh the Prep category report only** to run just the matcher, subject to the same hourly check. For rollback, turning off the venue flag stops matching and hides the report at the next release. Existing batch and Wastage records stay in the venue. An hourly scan can attach a category hint to an unfinished line when an approved section alias changes its match. The hint identifies the exact name, section and day. The phone uses its existing Prep listener to receive it. Ordinary direct matches need zero hint writes. [Batch checks](reminder-options/brief.md#implemented-app)

## Existing patterns

The panel uses `panelShellHTML()`, its existing navigation/Find descriptors and one `lvHTML()` catalogue. Staff use the existing notebook and body-mounted Add sheet. Colours, fonts, actions and pickers come from `css/app.css`; the new styles only lay out the added content. The design-pattern registry includes their names.

`js/prep-standards.js` is a lazy module loaded when the panel room, reference or Add guidance is needed. It owns the catalogue cache, matching and one editor draft. The narrow `psAdapter()` bridge in `js/prep.js` provides canonical permissions, sections, existing helpers, current tasks and the normal `W()` write path. It adds no startup dependency, database listener or polling.

Minimums belong to the catalogue. This chosen A+C implementation does not persist a catalogue link or minimum on daily prep tasks. Existing duplicate handling, rollover, task quantities, completion and learning keep their current data contracts. A completed task is never evidence of usable stock.

## Data and permissions

Private records live at `kitchens/{kitchen}/prepStandards/{id}`. `sectionId` and document identity are stable; moving a standard to another section means archiving it and creating a new one. Renaming a configured section does not change its standards' identity.

| Field | Contract |
| --- | --- |
| `sectionId` | Immutable configured section ID, 1 to 80 route-safe characters |
| `name` | Nonblank text, up to 160 characters |
| `aliases` | Up to 12 nonblank matching names, each up to 160 characters |
| `minimum` | `null`, or a finite number from 0 to 1,000,000 |
| `unit` | Nonblank chef-confirmed text, up to 40 characters |
| `instruction` | Up to 500 characters; blank shows To come |
| `recipe` | Empty or a route-safe recipe ID, up to 160 characters |
| `archived` | Boolean; archived items remain manageable and are excluded from staff guidance |
| `v` | Positive integer; creates require 1, updates require the saved version plus 1 |
| `at`, `by` | Save time and current head recorder; the server validates both |

Rules permit kitchen readers, including view-only staff and sous chefs, to read. Signed-out and Functions-only accounts cannot read. Only the canonical head chef or verified matching owner session can write. The server checks every field and alias, author, immutable section, revision and archive shape. Hard deletion is refused. A stale save fails without replacing another chef device's change.

The design initially proposed one document per section. Per-item records allow complete server validation, independent revision checks and bounded pagination. The trade-off is one document read per item rather than one per section.

## Reads and freshness

Records stay in memory for the current kitchen/device/person. There is no persistent private browser cache. Reads occur on first need, explicit Refresh, a new kitchen day or reopening after 30 minutes away. Changing availability invalidates staff caches and pending page replies without discarding management drafts; re-enabling reads a fresh section when needed. Typing, filtering and normal redraws reuse the current complete data. Another device's changes appear at the next permitted refresh, not instantly.

Queries select a section and order by document ID. Staff queries also select `archived == false`. Each page requests at most 101 records, returning 100 and using the extra record only to detect a following page. Cost is the returned records plus each full page's sentinel, with at least one read for an empty query.

Staff guidance waits for the complete active section, up to 1,000 active standards. It never silently matches against a partial page. A missing page, malformed record or larger active list pauses matching and Add from the reference, with an explicit message. Management loads 100 records initially and provides explicit continuation, including archived items; search applies to loaded records. It remains usable to archive or correct items when staff guidance is incomplete. Archived accumulation does not impose a creation ceiling.

A failed staff refresh retains the last complete copy with its read time and a stale warning. Management retains previously loaded pages and labels search as limited to those items. It cannot become an empty section or a zero minimum. Reads and saves are checked against the original identity. Pending saves cannot race a refresh into replacing acknowledged data with an older cache.

## Drafts and feedback

Save is disabled for invalid or unchanged data and while awaiting acknowledgement. The normal `svButton()` / `svLine()` lifecycle gives the named result only after `W()` resolves. Errors retain the draft. Refresh compares revisions without replacing the draft; a stale editor must be reviewed before another save.

Changing items or sections does not silently discard edits. Cancel and Archive use the shared second-tap safeguard; archive confirmation belongs to that item and revision. Daily privacy locks retain the original person's draft and pending operation behind their PIN. Explicit handover follows the existing discard/unsent-work guards. Revoked head authority hides editing and prevents saving while retaining the original unfinished work.

## Backup and release

Nightly and manual backups include full current and archived standards. The isolated encrypted recovery rehearsal covers aliases, instructions, recipe links, revisions, zero and unset minima. Where the existing kitchen-PIN copy checks allow a move, standards keep their IDs and facts and start their destination revisions at 1 with the current head recorder and copy time. The source remains unchanged. Existing cleaning history blocks the entire PIN copy before any destination write until a reviewed cleaning-copy procedure is available.

The rules change is additive: a new private collection with head-only writes. Publish the reviewed rules before releasing the client that uses the collection, then verify the existing foundation and live Lock probe. No migration or production standards seeding is required. Keep publication, browser/emulator verification and actual live deployment evidence separate in the PR.

Rollback is a normal client revert. Preserve stored standards and their private access rules; an older client ignores the collection. Do not delete catalogue data or relax access to recover from a client problem.

## Grill and Pans setup, 9 November 2026

The head chef supplied the real Grill and Pans prep sheets and asked to implement them in the app. They provide 18 Grill rows and 19 Pans rows. Follow-up answers confirmed the ambiguous Grill tray notation and the two separate Pans prawn requirements: defrosting stock and ready stock in the fridge. The source container sizes and preparation instructions stay distinct. Weekly production is recorded as an instruction with an unset before-service minimum; it must not silently become a daily target. No recipe links or matching aliases are invented.

This is data setup for the already approved Prep room and Before service reference. It adds no screen, navigation, service step, stock count or automatic production amount. The 8 November A+C design and measured density remain applicable. Council quick check: **Build**, using the existing catalogue; Add and Tick stay one tap and no staff layout file changes.

`scripts/import-prep-standards.mjs` defaults to dry-run. It validates the complete supplied JSON before data access, resolves only unique active configured section names, checks the current canonical head and reads a bounded catalogue query in one transaction. Apply creates missing records with stable IDs, current head attribution, version 1 and the server read time. An exact saved standard is left intact; a conflicting or archived match aborts the entire import. Configuration, rollout, tasks, history and all saved revisions remain intact. It adds no new field or rule.

Operational source lists stay out of the public repository. `scripts/prep-import-crypto.mjs` protects the import with AES-256-GCM and wraps its fresh key using the existing Firebase service account's RSA public key with OAEP-SHA256. Only the public recipient key and ciphertext may enter GitHub logs or source. The runner decrypts to its temporary folder, checks the importer, previews all changes, applies the supplied setup and reads again to verify the result. It removes plaintext even when a step fails. Logs contain aggregate counts and fixed failure codes only.

The setup uses `.github/workflows/prep-minimums.yml` and existing `FIREBASE_SA` / `KITCHEN_PIN` secrets. The initial reviewed branch run loaded the supplied lists; further runs are manual and default to Preview. Normal pushes cannot reapply the import. A missing or ambiguous configured section, conflicting saved standard, malformed input, changed key or failed read blocks the setup without changing records. The app's staff rollout switch is preserved; the head chef can inspect standards while it is off. The setup is not a stock ledger or a daily prep task generator.

Verified 9 November 2026: 28 synthetic importer checks and protected-envelope round-trip, tamper, wrong-key and malformed-input checks pass. All six focused prep-standards/protected-import test files pass in Chromium. The actual app displays the supplied reference at 390, 768 and 1280 px with Firebase stand-ins, including both prawn requirements, fractional units, the weekly production note, explicit matching choices and a blank Amount to make. These checks do not establish a live staff login or native phone behaviour.

The separate [production setup run](https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/42595056227) succeeded: 37 records created, then 37 exact saved records verified by a fresh server read with none missing. Configuration and daily work were not changed. Plaintext cleanup passed. A source revert does not remove imported standards; later changes use the existing head-chef editor and revision checks.

## Verification record

The focused rules suite and full existing real-rules gate pass. Browser checks cover the real panel, matching/reference paths, all three widths, canonical roles, stale saves, escaping, read behaviour and retained work. Final pagination regressions, complete browser regression results and release status are recorded in the PR rather than inferred from source.

When enabled, with the actual Barlow/Caveat fonts and the existing 14-task density fixture, the local Work / Before service choice has 44 px controls and adds 72 px including the existing spacing. Five staff rows or four chef rows are fully visible above Add at 390 by 844 px, compared with six/five when only that choice is removed. Existing work rows retain their geometry. System fallback fonts can lose two visible rows in the team fixture; the controlled comparison still restores the original row heights and counts. Add and Tick remain one tap. [Measured evidence](prep-par-options/implemented-density.json). Native phone keyboard behaviour and live staff task time are not established by desktop browser checks.

## Implemented screens

Admin rollout switch, default off: [phone](prep-par-options/implemented-rollout-390.png), [tablet](prep-par-options/implemented-rollout-768.png), [laptop](prep-par-options/implemented-rollout-1280.png). All three use the existing checkbox styling, have 44 px targets and no horizontal overflow. [Measured checks](prep-par-options/implemented-rollout-checks.json).

These use synthetic records in the real application, with the actual Barlow/Caveat fonts. They are viewport captures; the management views are scrolled to the editor. [Recorded font, overflow, control-size and scroll checks](prep-par-options/implemented-checks.json) cover all nine views. No horizontal overflow or added control smaller than 44 px was found.

| Surface | Phone | Tablet | Laptop |
| --- | --- | --- | --- |
| Add guidance | [390 px](prep-par-options/implemented-add-390.png) | [768 px](prep-par-options/implemented-add-768.png) | [1280 px](prep-par-options/implemented-add-1280.png) |
| Before service | [390 px](prep-par-options/implemented-reference-390.png) | [768 px](prep-par-options/implemented-reference-768.png) | [1280 px](prep-par-options/implemented-reference-1280.png) |
| Management editor | [390 px](prep-par-options/implemented-management-390.png) | [768 px](prep-par-options/implemented-management-768.png) | [1280 px](prep-par-options/implemented-management-1280.png) |

## Use a spreadsheet (2 December 2026)

The head chef can download one section's minimums (Item, Minimum, Unit, Other names, What to check, Book ref), change numbers or add items in any spreadsheet app and bring the file back. The book shows what it read: changes as "was, now", new items, the same as a count, rows not read with the reason; only ticked rows are saved, one at a time with each item's version, so a competing save is refused, never overwritten. A blank minimum is To come. Nothing is archived from a spreadsheet. Offered only when the whole section is loaded. [Brief](chef-uploads-options/brief.md).

**Every section in one file** (owner, 3 Dec 2026, [chef first](chef-first.md)). Under the section's own buttons: **Download every section** and **Bring back every section**. The file is the same columns with Section first. Both read every section's whole list again first, page by page (`loadAll()` in `js/prep-standards.js`: one read per minimum, as opening each section and Load next page in turn), so new and changed are never guessed from part of a list or from a list older than the chef's edit; a failed read says "Could not read every section" and nothing is downloaded or read. The Section column splits the file (`LK_SHEET.split()`); each part goes through the same `minimumsRead()` against its own section, so its rules hold, and the check shows the file's own row numbers. A row with no section, or a section the book does not have, is not read. The ticked rows save one at a time to their own section, each with its version, as before. `tests/prep-standards-sheet.test.js` (Every section), `tests/sheet.test.js` (split).
