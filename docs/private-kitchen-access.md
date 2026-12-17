# Public recipes and private kitchen access

Approved by Kuschi, 25 October 2026. This policy replaces the earlier kitchen-PIN-only reading model.

## Access contract

- Signed out: current recipes and their plating drawings only. The kitchen PIN opens the minimal name picker; a personal PIN opens operational data. Anonymous Firebase authentication is not a personal login.
- Staff: existing prep, orders, wastage, transfer, guide, published minute, ping-reading and kitchen-mail permissions after login. Existing restrictions on historical records remain.
- Functions coordinator (`fnc`, canonical `fnOnlyIds`): public recipes, function management/service information and today's delivery temperature records. No operational lists, staff administration, supplier data or kitchen mail. The separate Functions tick (`fnIds`) still controls booking writes.
- Head chef and sous chef: recipe and drawing management. Supplier catalogue editing remains head-chef/admin only.
- Head chef / Sous chef panel (`#/chef`, chosen 8 November 2026): the current personal PIN session must match canonical `headId` or `sousIds`. Its rooms share the admin shell and expose existing chef work under its existing checks. An editable role label, typed email or remembered Google does not grant panel access.
- Section prep standards (8 November 2026): kitchen readers can view the catalogue; only the canonical head chef or verified matching owner session can create, revise, archive or restore it. Sous panel access grants reference access, not editing. See [prep standards](prep-standards.md).
- Admin: verified owner Google identity plus that device's current head-chef PIN session and matching device grant. Remembered Google alone never opens private operations. See [device sessions](device-sessions.md). At a second venue (19 Nov 2026, [venues](venues.md)) also the platform owner: his verified Google identity plus that device's PIN session of his own profile there (`PLATFORM_ID`) and a matching grant. The venue's admin cannot change, lock out or reset that profile. At Leichhardt the owner is the platform owner and nothing changes.
- Personal devices keep Google remembered, have no idle logout and lock kitchen access at 04:00 Queensland time for a daily PIN unlock. Shared screens clear this device's Google and PIN on the 10-minute idle lock and at 04:00. A cook (never a chef) who typed their PIN on a shared screen this shift reopens a session there from a server-checked shift pass by tapping their name (1 Dec 2026, [device sessions](device-sessions.md#tap-your-name-on-a-shared-screen-1-dec-2026)). Voluntary handover clears private work, waits for unsent writes and never transfers the previous person's authority. Scheduled locks preserve the same person's unfinished work behind the PIN screen.

### Chef panel boundaries

Today reuses the loaded current-day prep/order lists, team plan, Chef to-do, Shift pings and permitted shared Kitchen mail. An unread list says **Not read yet**; opening the dashboard adds no admin analytics, assessment or watch-list query. Reports is read only: opening a prep/order history report, changing its day or pressing Refresh reads that selected day, one document read per line and at least one for an empty query. Uncached or refreshed reports require a server answer, with explicit loading and failure states; a previously confirmed complete range can use the existing memory cache.

Team reuses the planner, staff roster editor and minutes sign-off register. In Staff and roles the admin, head chef and sous chefs alone can read [game activity for today](mini-games-options/brief.md#score-and-access-contract). The team can read game scores separately. A player can add to their own activity without reading it. Canonical permission approvals and PIN resets remain owner-admin actions. Published minutes retain their existing read/sign-off checks; writing and publishing remain owner-only. Shared mail reading and triage still need the existing sharing switch. Function booking still needs its separate Functions tick, and supplier catalogue edits remain Head chef/admin only. Kitchen links open those existing workspaces. Owner analytics, assessments, reference records, waste/transfer/delivery history, settings, security and backups keep their current checks.

The panel reuses existing editors, drafts and saves. Chef tab and room memory is separate from the saved owner admin tab. Role removal closes the panel and clears its private history/Find results; locks and handover use the existing device contract. This panel adds no rule, schema or permission change. See the [chosen implementation and verification](chef-panel-options/brief.md#chosen-implementation).

## Data boundaries

`login/roster` is the minimal sign-in bootstrap document: names, role/permission ids and active membership, with no kitchen settings, contact details, PIN hashes or operational records. It is readable by an authenticated Firebase client that knows the kitchen path. Only the admin, or a sous chef's matching staff-list batch with unchanged canonical permission ids, may update it.

`config/rosterLinks` (14 Nov 2026, `docs/roster-import-options/brief.md`) holds the head chef's roster name links: a name on the Humanforce roster and the id of the person in the book it is (a nickname). Only the admin (`isAdmin()`) may get, write or delete it; no kitchen device, sous chef or staff session reads it, and it cannot be listed. At most 80 links; only `links`, `upd` and `by`.

All operational reads require a valid personal session (or admin). One exception (head chef, 1 Dec 2026, [locked pings](locked-pings.md)): a shared screen the head chef turned on (`pingscreens/<its device id>`, written only by the head chef signed in on it or the admin) reads the pings for everyone (`notes`) with nobody signed in. Pings for one person, their read receipts and everything else stay private. `fnOnlyIds` is admin-controlled and excludes functions-only accounts from other kitchen reads and writes. Delivery receipts are the explicit all-login exception; they do not grant access to config, orders or supplier catalogues. Function-generated prep/order updates remain possible only for their own function in the same booking revision batch; the coordinator cannot read or edit unrelated lists. History subcollections are explicitly protected.

`publicBook/index`, `publicBook/matches`, `publicRecipes` and `publicDrawings` mirror current public recipe assets. Saves mirror the canonical kitchen documents in the same batch; rules require equality with those canonical documents. Histories and kitchen settings are never mirrored. The fixed public address lets a fresh visitor see edited/new recipes without knowing the kitchen PIN.

Delete function is a two-tap soft deletion: cancelled, `removed: true`, `kq: 0`, immutable previous version and generated prep/order reconciliation. Normal function lists and service views omit it. Database history remains available to authorised function managers and admin for audit/recovery; nothing is physically erased.

## Browser storage and offline behaviour

Google authentication is held in a separate named Firebase app: local persistence on personal devices, session persistence on shared screens. Operational Firebase authentication always uses a stable anonymous device UID. Personal PIN sessions expire at the next 04:00, and admin grants are bound to that exact session. See [device sessions](device-sessions.md) for device choice, server expiry, migration and recovery.

Operational Firestore records use an in-memory cache. Private screens are gated by the current valid PIN session. Public recipe and drawing assets retain their offline cache. Keep a tab open while changes are not sent; closing or reloading offline can lose its in-memory queue. The daily privacy lock does not force a reload over that work.

## Rollout

1. Run all browser and emulator checks on the feature branch.
2. Run `scripts/access-bootstrap.mjs` with the existing admin service account and kitchen PIN. It idempotently adds `fnOnlyIds`, builds the minimal roster and mirrors current recipe assets. No existing records are deleted, and no secrets or document contents are logged.
3. Release the client, then publish the stricter rules with **Publish rules**. The workflow automatically runs once **Publish site** has brought the site up to date with a main-branch commit (or after GitHub's own Pages deployment while Pages still publishes from the branch, `docs/site-publishing.md`) when access rules or preparation code changed; it is also available manually. The workflow repeats the preparation safely and runs the updated signed-out lock probe. Stale clients may be refused until refreshed, which is preferable to leaving private data open.
4. Verify the Pages release, live lock probe, and live browser tests. Do not call source-only changes a live security fix.

The browser's **Shared device** option no longer grants guest access. Google alone is not an operational login. The matching head-chef PIN and device grant are required. Shared-device locks clear Google locally without revoking other devices.

## Rollback

Keep the stricter read restrictions. Revert client defects on a new branch, patching that client to use `login/roster` and the same permission contract. Do not republish the old public-read rules. Added roster/mirror/soft-deletion data is additive and should be preserved. Restore a deleted function through a reviewed admin correction and matching history, not by deleting its audit records.
