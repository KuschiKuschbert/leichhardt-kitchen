# Protected backup and recovery checks

**One backup per venue (19 Nov 2026, [venues.md](venues.md)).** The job runs once per venue, in its GitHub environment, with its own service account, kitchen PIN and `BACKUP_KEY`. Its artifact is `kitchen-book-<venue>-backup-<run>` and its file `kitchen-book-<venue>-<UTC date>.json.enc`; the export names its project (`project`). Last night's file is looked for among that venue's own artifacts only, and reused only when it names the same project; a file of another project, or one from before files named their project, means every day is read (so Leichhardt's first night after this change reads every day once, as on a Sunday). `scripts/backup-reuse-check.mjs` covers both.

The nightly job reads the existing included-data export, encrypts it, decrypts it again into a private temporary file and compares the bytes before upload. It keeps only the encrypted artifact for 90 days. New archives use format version 1 with authenticated encryption. The artifact name, `kitchen-book-<UTC date>.json.enc` filename and schedule stay the same. The backup key stays in the existing `BACKUP_KEY` repository secret and the owner's password manager. No new service or package is needed.

**Older days from last night's file** (Plan B 4.2, 7 Nov 2026, `docs/firestore-usage.md`). Before it reads, the workflow downloads the last successful run's encrypted file and decrypts it into the runner's temporary folder only (`PREV_BACKUP`, removed with tonight's plaintext). The prep, order, wastage, review and transfer days older than 14 that no past-day fix names (`config/main.pastEdit`: `pDays`, `oDays`, and `wDays` for a wastage line or review since 7 Nov 2026) are taken from it, not read again. Every file is still the whole window, so any one file is enough for a repair. Every day is read on Sundays (kitchen time), without a usable earlier file (missing, unreadable or more than 36 hours old), after a past transfer fix (its stamp names no day) or a stamp that cannot tell. The log says how many days were taken. Since 14 Dec 2026 it looks for that file on every page of saved files, newest first whichever page it is on, as Fold recipes does (before, one page of 100: a file past it meant every day was read again); `tests/backup-lookup.test.js` runs the step's own script. `scripts/backup-reuse-check.mjs` proves the reuse on the emulator.

This is an included-data backup, not a complete disaster-recovery image. The source export uses several reads, not one transactional database snapshot. Authentication and the runner's round trip confirm the exact included JSON bytes and format parameters, not freshness or cross-document consistency. Check the run, source revision and decrypted `exportedAt`, and reconcile relevant records before a real repair.

## Gaps

Found by the whole-app check of 13 December 2026, from the Nightly backup runs on GitHub (Queensland time).

- **20 Nov 2026 09:42 to 12 Dec 2026 09:10: no encrypted backup of Leichhardt.** The last good file before it is from 19 Nov 09:29. The job stopped every night at "Check the key is there before reading anything": the venue plumbing (#766) moved the secrets into the `leichhardt` environment, and the move ran the Lock probe and Nightly learning by hand, not the backup ([venues](venues.md), step 3 of the move now runs all four). Nobody saw it, because the Strand's job, not set up yet, made every night red already. Fixed 13 Dec 2026: a venue that is not live is skipped, so red is always real ([Skipped until set up](venues.md#skipped-until-set-up)). Google's own backups (below) kept Leichhardt daily from 20 Nov, so nothing was at risk of loss. **Fold recipes** folded nothing on those nights, yet showed green: it looked for the backup under its old name and read only the first page of saved files ([recipe fold](recipe-fold.md)); the head chef's changes stayed in the book's own copy. Fixed 13 Dec 2026 (#1098): it finds the backup by either name on every page, and goes red when the newest is over 36 hours old or has no file. After any change to a venue's secrets or environment, run Nightly backup by hand the same day. Since 14 Dec 2026 a failed backup is the first row of the owner's Inbox the morning after ([overnight checks](overnight-checks.md)).

**Not in the encrypted file** (checked 13 Dec 2026, three added 14 Dec 2026). Besides what is left out on purpose (the PIN fingerprints, sessions and device grants, guide page pictures and push addresses), the file has no copy of: `recap` (Your season lines), KBSnap's `kbsnap/team`, `kbsnap/cheer` and each cook's `cheer/<id>` (the night job writes them again from the numbers, the fixes and the team plans, all in the file), and the logs and counts rebuilt or kept for a short time (`errors`, `digest`, `teamsum`, `pingscreens`, `login`, `push`, `tries`). Leichhardt has all of them in Google's backups.

**Added 14 Dec 2026 (owner), for a venue on the free plan, which has only this file:** KBSnap's cover numbers and the head chef's fixes to them (`kbsnapDays`, `kbsnapFixes`), Chef looked (`closeLooks`) and each station's close (`nightClose`). About 20 to 250 more reads a night, up to about 400 on a Sunday and on the first night after the change (estimated from the code, not measured: 2 for KBSnap, up to 4 looks a night for 45 days, and a station close query for each of 14 days, 45 on Sundays, with about 4 to 5 stations a night; the reads in the table below). The admin's Backup button (`js/prep.js`, `exportAll`) does not have them yet; that needs a change on the phones.

## Google's own backups (Leichhardt, Plan C 4.3)

Set by the head chef in Cloud Shell on 20 November 2026, with billing on (Plan C, `docs/firestore-usage.md`). They are a second, complete copy next to the nightly encrypted file above, which every venue keeps (head chef, 20 Nov 2026: a venue on the free plan cannot have these).

```
gcloud config set project leichhardt-kitchen
gcloud firestore backups schedules create --database='(default)' --recurrence=daily --retention=7d
gcloud firestore backups schedules create --database='(default)' --recurrence=weekly --day-of-week=SUN --retention=14w
gcloud firestore backups schedules list --database='(default)'
```

- **What they hold.** The whole database at one moment, including what the encrypted file leaves out on purpose (PIN fingerprints, sessions and device grants, guide page pictures, push addresses). Not in them: the security rules, sign-in accounts (Firebase Authentication) and anything outside Firestore.
- **Limits.** One daily and one weekly schedule per database, kept at most 14 weeks. Google picks the time of day. A deleted backup cannot be brought back. Backups stay in the database's location and outlive the database.
- **Cost.** Billed for storage and for a restore, by size; no reads. At this book's size, a fraction of a cent a day.
- **Another venue** on the pay as you go plan can have the same with its own project id in the first line.
- **See them.** `gcloud firestore backups list --format="table(name, database, state)"`.
- **Restore.** A restore always makes a new database; it never writes over `(default)`. Pick a backup from the list, then:

```
gcloud firestore databases restore \
  --source-backup=projects/leichhardt-kitchen/locations/LOCATION/backups/BACKUP_ID \
  --destination-database=restore-YYYYMMDD
gcloud firestore operations list --database=restore-YYYYMMDD
```

  A restored database does not carry the live book's rules: check its Rules before anything else (Rehearse one restore, step 3), so no phone can read it. Compare it with the live book, then bring back only what was lost with a reviewed script, with the same care as the encrypted file (Isolated recovery assurance, below). Never point the book at it, and delete it when done (`gcloud firestore databases delete --database=restore-YYYYMMDD`), as it is billed while it exists.
- **Checked from Google's docs, not yet rehearsed.** The commands are from Google's Firestore backup page (read 14 Nov 2026). Rehearse one restore, below, and note the result here.

### Rehearse one restore

The owner's council (17 Dec 2026, [open items council](open-items-council.md)): the owner does it once, in Cloud Shell, on a quiet morning, about 15 minutes. Not from a workflow: the account the workflows use would need the right to create and delete databases, and every job would carry it.

1. List the backups and copy the newest daily one's name: `gcloud firestore backups list --format="table(name, database, state)"`.
2. Restore it into a new database named for today, never `(default)` (a restore refuses a name that exists): the restore command above with that name and `--destination-database=restore-YYYYMMDD`. Wait until `gcloud firestore operations list --database=restore-YYYYMMDD` says it is done.
3. In the Firebase console, Firestore, pick `restore-YYYYMMDD` and open its Rules. It must show no rules or `allow read, write: if false`. Anything else: delete the copy now (step 5) and stop. The copy holds the whole kitchen, PIN fingerprints and staff names included, so this is the step that matters most.
4. In the Firebase console, Firestore, pick `restore-YYYYMMDD` from the database list (not `(default)`), and open three things: the `config` collection's `main` document, yesterday's prep day, and last night's `analysis`. Each is there and matches what the book showed yesterday. A few reads, billed on that database; do not compare it with the live book, which spends the live day's reads.
5. Delete it the same day: `gcloud firestore databases delete --database=restore-YYYYMMDD`. A second database is billed from its first read and byte, outside the free daily reads (a few cents for one day). A restored copy has delete protection off; if it was ever turned on, run `gcloud firestore databases update --database=restore-YYYYMMDD --no-delete-protection` first.
6. Note here: the date, the backup's time, how long the restore took, and yes or no for the Rules check and each of the three checks. No project names, document contents or staff names, and never the backup's full name from step 1 (it holds the project's id).

Expected: the restore finishes in minutes at this size, its Rules let nobody in, and the three are there. If one of the three is missing or different, keep the copy (its Rules let nobody in), stop, and say so before anything else.

## Read a new archive

Use Node 22 or later and a trusted checkout containing `scripts/backup-crypto.mjs`. Download the artifact from the intended successful Nightly backup run, unzip it into a private folder outside this public repository, and select a new output filename. Do not put the key in a command, source file or shell history.

In bash, enter the key without displaying it:

```sh
read -r -s -p "Backup key: " BACKUP_KEY
printf '\n'
export BACKUP_KEY
node scripts/backup-crypto.mjs decrypt "/private/folder/kitchen-book-YYYY-MM-DD.json.enc" "/private/folder/verified-kitchen-book.json"
unset BACKUP_KEY
```

Replace the example paths with the downloaded archive and a new private destination. The command reads the key only from the environment. It never prints the key or JSON. It refuses an existing destination, including a symlink. It authenticates and validates UTF-8 object-shaped JSON in memory before staging private output. The final file appears atomically with mode `0600`; wrong keys, modified/truncated input and invalid JSON leave no output or staging file. A caught file-write failure removes its staging file. Use a local filesystem that supports same-directory hard links.

The technical input limit is 256 MiB of JSON, checked before allocating the file buffer. A larger archive fails as a whole rather than being truncated or uploaded as a partial backup. Review capacity and this limit if backup sizes approach it. Keep the key available independently of the GitHub secret: losing the key makes those archives unreadable.

## Read a trusted older archive

Older archives have OpenSSL's `Salted__` AES-256-CBC format, using PBKDF2-SHA256 with 200,000 iterations. Only when provenance has been checked, use the explicit mode:

```sh
node scripts/backup-crypto.mjs decrypt-legacy "/private/folder/older-kitchen-book.json.enc" "/private/folder/verified-legacy-kitchen-book.json"
```

Set and unset `BACKUP_KEY` as above. Readers accept historical nonempty passphrases, including shorter legacy keys; the new writer requires at least 16 characters. The reader supports the historical 8-byte salt and the documented 16-byte salt variant, determined from CBC block alignment. This mode checks padding, UTF-8 and JSON, but cannot verify legacy authenticity. It says so on success. New-format failure never falls back to legacy, and legacy mode never accepts the new envelope. Keep old archives and keys; existing archives are not rewritten.

## Format version 1

The binary prefix is fixed and authenticated. All sizes below are bytes.

| Offset | Size | Meaning |
| --- | --- | --- |
| 0 | 8 | ASCII `LKBACKUP` |
| 8 | 1 | Format version, `1` |
| 9 | 1 | Cipher id, `1` for AES-256-GCM |
| 10 | 1 | KDF id, `1` for PBKDF2-SHA256 |
| 11 | 4 | Big-endian iteration count, `200000` |
| 15 | 1 | Salt length, `16` |
| 16 | 1 | Nonce length, `12` |
| 17 | 1 | Tag length, `16` |
| 18 | 16 | Random salt |
| 34 | 12 | Random nonce |
| 46 | Variable | Ciphertext |
| End minus 16 | 16 | GCM authentication tag |

PBKDF2 derives the 32-byte key from the UTF-8 passphrase and random salt. The complete 46-byte prefix is GCM additional authenticated data. A fresh salt and nonce are generated for every encryption. The reader accepts only these exact version-1 parameters before deriving a key. No untrusted iteration count controls its work. No plaintext is released before `decipher.final()` accepts the tag. JSON validation is an additional check, not a replacement for authentication.

## Included data and omissions

The encrypted nightly archive includes `salesreminders`, one personal schedule per staff ID within its venue. It costs one nightly query. The app Backup and kitchen PIN copy cannot enumerate these private settings. When moving a kitchen to a new PIN root through the app, each chef can set their reminder again.

The exporter is `scripts/nightly-backup.mjs`. Cleaning has the top-level arrays `cleaningTasks` and `cleaningDone` (8 November 2026) and `cleaningActions` (9 November), prep standards add `prepStandards`, and cooling adds the explicit `coolingCurrent` and `coolingRecorded` sections (recording confirmations added 10 November 2026). Older archives may not contain these sections.

Supplier splits (9 November 2026) add an optional immutable `historyFrom`/`historyBefore` pair to a destination supplier, inside the existing `suppliers` section. A split can reuse an existing destination whose item IDs and own orders differ from the original supplier. Its optional immutable `historyItems` map completely records moved parent item IDs to destination item IDs. Manual Backup, nightly export and kitchen-PIN copy retain these raw fields, stable supplier/item IDs, destination item maps and own orders, archived original item maps and original order/audit subcollections. Restore both original and destination records with the exact lineage timestamp and complete map; do not rematch names, flatten inherited history into new orders or generate a fresh boundary. The owner-copy rules preserve exact restoration without requiring parent-first catalogue creation. A usable restored mapped split requires the compatible reader and published rules as well as the included original history. Older archives without lineage remain valid ordinary catalogues; older splits without a map retain identity matching. The mapping's new synthetic recovery and rules checks remain pending until their results are recorded in the pull request.

| Included section | Scope |
| --- | --- |
| `config` | `config/main`, including people, canonical permission ids and settings. |
| `days`, `orders`, `waste`, `wasteReviews`, `transfers`, `deliveries` | The selected window, normally 45 Queensland calendar days, with original document ids, values and attribution. `days` also holds the next 28 days' prep lines, the ones the admin planned ahead (18 Nov 2026). |
| `cleaningTasks`, `cleaningDone`, `cleaningActions` | Every immutable cleaning schedule revision, including closed and archived revisions; occurrence states and immutable action snapshots within the selected day window. Original task ids, methods, required checks, revision links, versions, worker, recorder, verification and server action time are preserved. The manual Backup button includes all three whole collections. |
| `cleaningPlan` | The one record of cleaning weights and kinds, keyed by each job's root id (26 November 2026). Read whole every night (1 read). A kitchen that has it also has cleaning history, so moving the kitchen PIN is refused for it as for the history. |
| `activity`, `sections`, `learned`, `ordlearned`, `learnlog`, `summary`, `analysis`, `analysisDaily`, `references`, `training`, `proofHistory`, `dashwatch`, `misses`, `views` | Included activity, analysis, source links, assessment and correction records, and the admin Dashboard's watch list. |
| `prepStandards` | Every active and archived prep standard, with section identity, aliases, minimum, unit, instructions, recipe link, author and version. Always read fresh, regardless of the dated window or reuse. |
| `expiryBatches` | The nightly archive includes every open physical batch and every batch with an action during the selected window (normally 45 days). It reads the open and recent records fresh in two queries and keeps each batch id once. The manual owner Backup includes the whole batch ledger. Both include the named source Prep tick, current and previous linked Prep plans and linked Wastage entry, when present. An included date outside the normal day window contains only these named rows. |
| `guides`, `mail`, `mailstat`, `drinks`, `shifts`, `daily`, `todos`, `team`, `cutdone`, `transferOpen` | Included team records, guide words/small pictures and outstanding-transfer index. |
| `notes`, `directnotes`, `minutes`, `book`, `recipes`, `drawings`, `drawtpl`, `drawlib`, `suppliers`, `supplierlinks`, `functions`, `fncontact`, `fnsent`, `fnseen` | Current included documents. Booking contacts remain private inside the encrypted archive. |
| `fnorders` | Ingredient quantities already ordered for each booking, with its ID, revision, recorder and time. Nightly and manual backups include every saved booking’s progress. Earlier archives can omit this section. The booking’s dated stock reminder retains its original order status. |
| `referencesHist`, `trainingHist`, `notesSeen`, `directnotesSeen`, `minutesHist`, `minutesSigns`, `recipesHist`, `drawingsHist`, `supplierOrders`, `supplierAudit`, `functionsHist` | Included history, acknowledgements, sign-offs, catalogue audit and order subcollections, retaining parent and record ids. |
| `supplierSales` | The latest approved sales quantities and period, with the saved product mappings, revision and original attribution. One named read per export, with `null` when absent. Manual Backup and a kitchen PIN move preserve the same record. Older archives may omit it. |
| `coolingCurrent`, `coolingRecorded` | The named timer and shared recording-confirmation documents, each `null` when absent. Both are included outside the dated window and retain their run IDs, actors and exact `{seconds, nanoseconds}` Timestamp components. An unstarted timer or unconfirmed recording pair remains `0` with its empty actor. Two document reads per export. |
| `kbsnapDays`, `kbsnapFixes` | KBSnap's cover numbers (`kbsnap/days`, about 400 days) and the head chef's fixes to them (`kbsnap/fixes`: changed numbers, released records, the team's lines on or off), each whole, `null` when absent (14 Dec 2026). The night job reads only the last 8 days of email and lays them over the record it finds, so a lost `days` record would keep only a week; nothing can rebuild the fixes. Two named document reads. Restore each to `kbsnap/days` and `kbsnap/fixes` unchanged; `kbsnap/team` and `kbsnap/cheer` come back by themselves the next night (a missing `cheer` announces no old record). |
| `closeLooks` | Chef looked: the admin's look at each Pack down station's close, `<day>_<station>`, within the selected window (14 Dec 2026). One day range query, read fresh every night because the admin may change an older look: one read per record (at most 4 a night, about 180 for 45 days), or one when empty. |
| `nightClose` | Each station's night close, `nightClose/<day>/sections/<section>` with its three marks (revision, recorder, time), by day like `days` (14 Dec 2026). One query per day, one read per station (or one when empty). A close cannot change after its dinner, so days older than 14 come from last night's file like the other dated records; a file from before 14 Dec 2026 has none, so its first night reads all 45 days once. The marks' times are kept as milliseconds, like the rest of the file: the book reads only each mark's revision and recorder. |
| `pins` | Inventory only: exported id, name and set time when present. It is not a usable PIN proof. |
| `exportedAt`, `by` | Export metadata. |

Intentionally absent: PIN fingerprints and the live PIN timestamp, uploaded guide page pictures, device PIN sessions and admin grants, Google/Firebase authentication state, the minimal login roster, `config/admins`, push addresses and sent-push state. Cooling exports only its named current and recorded documents. Credentials, App Check/provider settings, IAM, published rules, indexes, jobs and application source are separate operational dependencies. Public recipe mirrors are not a substitute for the included canonical recipes/drawings.

A recovery needs fresh personal PIN enrolment and device authority under the current access/device contracts. Do not copy old sessions, bypass private rules or revive Google-only operational access. Rebuild the minimal roster and public mirrors through the existing reviewed bootstrap procedure where required. Keep original guide files separately; the small pictures cannot recreate full page images.

For expiry recovery, first verify the archive’s venue and export time. Older archives may omit `expiryBatches`. Match each batch’s id, source day, source Prep id and tick timestamp. Restore the stored prep/opening date, storage, original package dates, quality assessment, outstanding stock checks, outcome, version and writer exactly as recorded. Also restore `labelBefore` (what the last label save replaced) where it is there: it is part of the record and both backups carry it. Its `at` is only Undo's two minute clock: a restored tub needs no Undo, so a number there is fine. Older archives do not have it, and a tub without it only has no Undo. Check each disposal against the Wastage line with the same id, its action day, version, quantity, unit and recorder. Keep a cancelled batch with its original tick identity even if the Prep line has since been ticked again. Recover older terminal rows from the owner’s full export, an earlier encrypted archive or a database backup.

When preparing the temporary rules for a kitchen PIN move, keep the original kitchen PIN in the `progressCopy` source path for function order progress. Copy the bookings first, then their `fnorders` documents with their original IDs, revisions, recorders, times and ingredient quantities. Also keep the original PIN in the `stockCopy` source path for `fnsent`. It allows the admin to copy an exact saved stock receipt before the dated order lines arrive.

The owner’s Move kitchen PIN tool checks for an existing batch before collecting the copy and again before starting destination writes. A batch-free kitchen can still move. Its server rebuilds derived Prep chart hints from its own catalogue. The source and full archives retain their recorded hints. A kitchen with expiry history needs a reviewed, source-bound recovery. Use the isolated recovery procedure below to assemble and verify the affected source lines, batches and Wastage records before an authorised repair. Resolve missing linked records or inconsistent versions against a trusted source before restoring. Retain original ids and timestamps. Replaying prep ticks, quality checks or discards would create new actions.

Cooling recovery must preserve the run identity, revision, writers and exact accepted starts, reconstructing Firestore Timestamps from their components. Never replace an original start with a fresh server timestamp or convert it to a numeric Firestore field. The shared clock derives each fixed deadline from its original start; restoring an elapsed first stage leaves the second stage waiting for a manual tap. Recording confirmations must also retain their exact run, stage timestamps and actors. Do not replace a confirmation with the restore time or infer confirmation from an expired timer or a personal dismissal. The recorded document may still name a previous batch; preserve it independently and use its run ID to prevent it clearing the current batch. A matching restored confirmation suppresses that stage’s reminder; an elapsed unconfirmed stage can still ping on a device that has not presented it. Older archives without the confirmation section provide no evidence that anyone recorded the check. Cooling has no closed-app delivery, queue or separate enablement to restore. The recovery rehearsal verifies Timestamp precision, unchanged stages/deadlines and confirmation attribution.

Older dated records outside the selected window need earlier archives or a scoped authorised source read. An old open loan's index can be included while its authoritative dated source is outside that window. Preserve and reconcile both before enabling returns after a real repair. No general production restore command is supplied here.

## Isolated recovery assurance

`scripts/backup-crypto-check.mjs` tests the actual workflow encryption/decryption/comparison command, fresh salts/nonces, correct and wrong keys, version/parameter changes, ciphertext/tag changes, truncation, invalid JSON, no-overwrite/private outputs, key/log handling, explicit legacy interoperability including short keys, forced round-trip mismatch and cleanup after failure.

`scripts/backup-recovery-check.mjs` accepts no input archive or destination arguments. It requires a literal `127.0.0.1` or `[::1]` Firestore emulator address and an explicit `demo-` project. It generates only synthetic data under isolated source and target kitchen paths. It runs the actual exporter, encrypts/decrypts it, validates every current included section, restores those included records in one atomic synthetic batch, compares every document and re-exports for equality. It checks zero/null/negative temperatures, recorder versus preparer, original quantities, canonical action-id arrays, current and historical booking effects, full active and archived prep standards with zero and unset minima, history and version fields, an older current cooling run with fractional-millisecond starts, its exact integer daily-window stamp and recording confirmations, an unstarted second stage, an unconfirmed recording pair, a previous-batch confirmation, and absent cooling records. Legacy cooling records remain recoverable without inventing a window stamp; expired recovered batches stay idle or unavailable and cannot revive pings at the next 10:00 opening. It confirms omitted authority, pages and unrelated cooling documents remain absent. Since 14 Dec 2026 it also round-trips KBSnap's numbers and fixes (a day far outside the window included), Chef looked and the station closes inside the window, keeps looks and closes outside it (and `kbsnap/team` and `kbsnap/cheer`) out, refuses a damaged section, restores an older archive without them, and gives `null` for an absent KBSnap record. `scripts/backup-reuse-check.mjs` checks that old station closes come from last night's file and are read again from a file that has none. Both test paths and local files are cleaned afterwards. This proves the stated included-data path, not production restore readiness.

The expiry rehearsal restores two physical tubs with the same food name, their old source lines, the old open tub’s replacement job and the recently discarded tub’s measured Wastage line. It verifies the exact outstanding stock date and version, and checks that unrelated lines on the older Prep day are excluded.

The cleaning checks preserve old, current and archived schedule revisions and their links, a cleaner who differs from the recorder, the saved time, the version and stamp retained by legacy Undo, and an enhanced occurrence with its exact immutable action snapshot. They exclude occurrence and action records before and after the selected window. A restore must keep task revision, occurrence and action ids intact so each included state still names its original task and audit trail.

Run the local checks after installing the existing `scripts` and `tests/rules` tooling:

```sh
cd scripts
node backup-crypto-check.mjs
../tests/rules/node_modules/.bin/firebase emulators:exec --only firestore --project demo-test "node backup-recovery-check.mjs"
```

The required PR processing gate retains all five previous checks and adds both new checks. The nightly job makes its plaintext export and verified copy private, and removes both in an `always()` cleanup step, including after a read/encryption/verification failure. Only `out/*.json.enc` is uploaded after the authenticated byte comparison succeeds.

## Rollout and rollback

Release the compatible reader, verification and writer together. Keep the new reader available for new archives and its explicit trusted legacy path for old ones. Reverting application code does not convert backup formats or restore data. Correct a writer problem through a normal PR while preserving the ability to read already-created version-1 archives; keep known-good encrypted artifacts and keys. The backup-format work itself needs no data migration, rules publication or production record write. Features included in the backup retain their own release requirements: the Operandio confirmation rules publish before its dependent client. Verify a subsequent scheduled backup’s format and successful job before calling a changed nightly writer verified in production.

Official sources checked 2 November 2026: [Node 22 crypto](https://nodejs.org/docs/latest-v22.x/api/crypto.html) for GCM AAD/tag/final and random IV handling; [OpenSSL 3.5 enc](https://docs.openssl.org/3.5/man1/openssl-enc/) for legacy PBKDF2/SHA256/salt compatibility and the command's lack of AEAD support. Local OpenSSL is 3.5.7. Local Node verification and CI's Node 22 result are recorded separately in the release evidence.
