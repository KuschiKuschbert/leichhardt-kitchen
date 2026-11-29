# Where a chef finds uploads

**Chosen on 29 November 2026.** The head chef approved the compact combined design beside the Kitchen heading, role-aware Find results and a personal sales reminder in Today. The screenshots below record the council previews. [Operating contract](../supplier-sales.md#file-uploads-and-personal-reminders)
Current checkout and origin/main: bdc271c. The original reminder mock assumed a Chef Desk layout. The running app has a chef hat, an Admin panel and role-named Head chef and Sous chef panels. The question is whether a common place to find regular file imports and a personal weekly reminder earns a room in these panels. Someone with a report in hand should be able to find it again next week. The comparison should preserve current shortcuts and file review flows.

## Evidence for reviewers
- The existing rooms in both panels are Today, Reports, Team, Kitchen and Prep. Laptop and desktop have a rail. The narrow layout has a room strip. Find already locates pages and tools. Admin also has owner-only settings; a chef PIN is sufficient for the role's chef panel. The existing chef hat provides direct operational shortcuts.
- The Kitchen room in the chef panel uses whole-row Open links. The owner previously rejected a second tap that merely opened a page with another Open button. Desktop Home was previously reworked for clutter. Repeated header facts and session-long top banners have both needed removal after release. See Design misses and Chef Kitchen room notes.
- Weekly sales CSV/XLSX and private catalogue JSON are managed in the Supplier order workspace; sous chefs currently use sales information and place orders but cannot publish sales or change the catalogue. Roster CSV belongs to Today's team. Guide PDF/images belong in the guide editor. SVG belongs to an individual drawing. Backup and PIN is not a general recovery file picker. See the full file inventory for the exact owners.
- A room could provide one dependable signpost with job-specific links. Calling it “Uploads” also risks promising files that remain available only in context. Consider the existing Kitchen room and existing panel Find as real alternatives. Design for returning to the right spot with Back, personal recurring reminder settings (day/time in Queensland), confirmed report dates, a due cue outside the room, feature gates and role access. A directory requires no catalogue or roster preload. Reminder status and preference do require bounded reads.
- The default service task remains one tap from its tab. No new service overlay or global header control. Use the app's neutral surfaces, steel work edges, amber for actionable attention and green only for acknowledged saves. Use words for states. Linear: stable navigation. Things: today and upcoming distinct. Airbnb: task and next step together. Todoist: quick familiar action. Flighty: real times. Duolingo: confirmed feedback. Headspace: short labels.
- Where it goes: judge inline, fold, sheet and page against usage and crowding. Measure the room strip, navigation levels, chooser taps, visible rows, phone/tablet/desktop, fiftieth use. Do not claim unsupported contrast, real role enforcement or live delivery. Current app screenshots: historical implemented examples under docs/chef-kitchen-options/built-*.png and updated fixture captures under actual/ as they land. Use synthetic fixtures only.

## Evidence and previews

[All current app screenshots and tap counts](actual/index.md) · [Five file types, locations and permissions](upload-inventory.md) · [Find and sixth-room previews](variants/ab-measurements.md) · [Kitchen fold previews](variants/c-notes.md)

## Round one and design frame

Four reviewers voted Build smaller. The cook, head chef, new starter and keeper agreed that the job names should be findable while each file stays with its existing review flow. The skeptic voted against a sixth room and supported Find and a personal due line. The head chef and cook favoured a named group in Kitchen. The new starter wanted the sous chef's next action to be explicit. The keeper called for a confirmed report-period check independent of edits to product links. Reviewed by Codex agents in the council roles; Opus was unavailable in this session.

The upfront UX reviewer asked that the initial service actions stay in place and that only a verified due item compete for attention in a private panel. Compare named open rows, one fold and a room: look for a missing label, an extra Open action, a sixth button squeezing Prep, or a fold that hides overdue work. Phone 390 px, shared tablet 768 px, laptop 1280 px, section screen and admin desktop 1920 px. Keep the same job names across devices and use screen width to expose context. Preserve individual settings across returns and conceal them on handover. A future or disabled reminder stays quiet. The feature belongs in the signed-in panel; the front-of-house and service work screens already have their own jobs.

## Designs for the second round

- A. **Find a file task.** Use Find in the existing panel, with words such as upload, sales, roster and catalogue. The existing task owns the file and its review. The reminder editor is accessible from sales. Someone who already knows the destination can keep using the direct route.
- B. **Uploads room.** A sixth peer beside Today, Reports, Team, Kitchen and Prep. It brings the allowed file jobs and weekly sales reminder together, with directions for attachments that need an existing guide or drawing. Test the room labels in the 390 px strip.
- C. **Kitchen → File uploads.** The same labelled fold at the beginning of Kitchen in all three panels. It gives a stable browsing path and opens job-specific destinations. My sales reminder sits with weekly sales. Due work can also be reached directly from Today. Compare the extra tap against the cost of a sixth room and of requiring someone to guess a search term.

## What Find does today

A browser at the default landing page of each private panel returned “Nothing called that. Try another word.” for upload, sales, roster and catalogue. The query supplier found Supplier order in the chef panel and Suppliers & pars in Admin. This reproduces the discoverability problem on the local app. [Captured results](actual/find-results.json) · [Head chef Find screenshot](actual/head-find-upload-390.png)

## Implementation boundaries if chosen

1. Use the two existing panel renderers in `js/prep.js`. Reuse a single catalogue of job names, keywords, permitted actions and existing destinations across the chosen panel entry and Find. On Admin the landing surface is Inbox; head chefs and sous chefs enter on Dashboard. Put the personal due cue on those existing surfaces. Preserve the panel, room and open fold when returning from the task.
2. Open the importer's own review, with a user tap for the native file chooser, and recheck the role at the destination. Supplier order owns POS report and catalogue review. The Admin team planner owns the Humanforce CSV review. Guide PDF/photo and drawing SVG need a parent guide or drawing. Their directory entries can tell the person where to attach the file; they must not create blank parents. Do not infer that a person can write a file because it appeared in a search.
3. Persist the enable flag, weekday and local time per person and venue. Use the app's Queensland clock. The notification time is personal; the required report interval is shared. Confirm the trading-week anchor with the kitchen before enabling overdue checks. The Sunday example uses the seven finished days ending Saturday. Honour disabled and unavailable states, feature gates and session changes. The due line is in-app only and appears when the person opens the panel.
4. Keep existing permissions on signed-in operational records. A new preference needs an own-person read/write rule for all three roles. Verify with the rules emulator and publish compatible rules before the client. Use one bounded preference read and a due-only authoritative status read on relevant panel entry, shared by the cue and fold. No per-job read for the directory. Match the accepted report’s dates; selecting a file or changing product links cannot satisfy the reminder.
5. Before release, exercise Back, Find, keyboard and touch, the feature-off venue, empty and failed reads, late saves, role handover, 04:00 lock, retry and week boundaries. Contrast, real staff findability and live deployment require separate checks. Screenshots of the preview use the running app chrome, local DOM changes and fixture sessions.

## Round two ballots

Scores run from 1 (poor fit) to 5 (strong fit). Each reviewer inspected the original alternatives in the app shell independently. These scores apply to A, B and C.

| Council role | A · Find | B · Uploads room | C · Kitchen fold | First choice and reason |
| --- | ---: | ---: | ---: | --- |
| Cook mid-service | 3 | 2 | 4 | C. Someone holding a file can recognise the job. Typing on the phone adds work. |
| Head chef | 3 | 2 | 4 | C. Weekly sales and its reminder are together. |
| Skeptic | 4 | 2 | 3 | A. Find adds no height to the everyday screen; ask staff to try it before adding a permanent control. |
| New starter | 3 | 4 | 4 | B wins the tie for first use. Uploads is visible before a newcomer knows to look in Kitchen. |
| Keeper | 4 | 2 | 3 | A. Go directly to the existing restricted importer. C’s original due action stops on an intermediate row. |
| Screen designer | 3 | 2 | 4 | C. The panel keeps its familiar rooms and the head and sous actions are legible. Add A’s named results. |
| UX and interaction designer | 4 | 2 | 3 | A. Keep the everyday tools in place. Preserve a predictable Back action and the hat shortcut. |

Three reviewers ranked A first, three ranked C first and the new starter ranked B first. The clearest trade-off was between finding the job for the first time and paying a navigation or space cost every shift. Counts below use the capture runner’s geometry, measured before scrolling. Some reviewers estimated different counts from stills, especially the scrolled open-fold view.

| Criterion | A · Find | B · Room | C · Original fold |
| --- | --- | --- | --- |
| Room strip, 390 px | Existing 44 px row | Two rows, 88 px. One row clipped Reports, Kitchen and Uploads. | Existing 44 px row |
| Where the cost lands | Type a search term | Every room is 44 px lower on the phone. Desktop rail is 58 px taller. | First tool starts 72 px lower when Kitchen is open. |
| Complete ordinary chef Kitchen tools at 390 / 768 / 1280 / 1920 | Baseline 4 / 5 / 5 / 5 in the original room | The Uploads page exchanges tools for file jobs | 3 / 5 / 4 / 5 with fold closed |
| Phone file actions | Head, admin, sous see 3, 4, 2 search results including reminder settings | 2, 3, 1 operational file rows plus reminder and contextual file information | Role-specific rows shown on opening the fold |
| Existing shortcuts | Head/admin sales chooser in three taps from Home in this fixture | Same existing shortcut | Same existing shortcut |
| Personal reminder | Accessible via Find | Inside the room | Inside File uploads |
| Build effort | Search keywords + owner navigation + shared reminder | Room and responsive navigation + shared reminder | Local fold and role-aware links + shared reminder |
| Feedback and authority | All use the current owner to check the file and publish. New reminder settings and cross-device status remain design work. | Same | Same |

A search sheet and B’s regular-job rows measured 15.90:1 for the text/background pairs checked. C’s cover title and subtitle measured 13.01:1 and 5.50:1 in the fixture. Larger-type and onscreen keyboard behaviour still need device checks. Text and confirmed dates, not colour alone, establish the current state.

### Parts of the three designs

| Source | Take or leave | Reason and evidence |
| --- | --- | --- |
| A | Take named Find entries and the direct due action. | Weekly sales and roster currently return no result. Stable names (Linear, Headspace) lead to familiar owner actions (Todoist). |
| B | Take the concise, permission-aware list. Leave the sixth room out of the recommendation. | The new starter found B easiest to spot. Its dated action beside the job explains the next step (Airbnb). Six across clipped room names and a two-line bar costs 44 px on every phone panel. |
| C | Take the signposted Kitchen location, the disclosure and the single personal editor. Slim the closed state. | Keep occasional work together (Things). The first standalone fold took 72 px before a chef had asked to see it. Real due dates (Flighty) and acknowledgement on save (Duolingo) still need the underlying personal data contract. |

The combined design gives one directory two ways in. The kitchen task rows exist once; search and the personal due cue can open the owning task directly. Render the compact disclosure in the existing Kitchen section heading. Admin’s first section is on Overview. Its Find entry must explicitly select that subpage when returning from a different Kitchen tab.

## Implemented app

Open the chef hat, choose your panel, then **Kitchen → File uploads**. Admin uses **Kitchen → Overview → File uploads**. A direct shortcut from Today opens the sales task in one tap when the signed-in person's reminder is due. A head chef or admin can then open the POS file chooser with one more tap. Sous chefs see who can publish it.

| Where to look | Running app screenshot |
| --- | --- |
| Admin Kitchen, first section heading | [Find File uploads](implemented/admin-390-closed.webp) |
| Admin, head chef and sous chef directories | [Admin](implemented/admin-390-open.webp) · [Head chef](implemented/head-390-open.webp) · [Sous chef](implemented/sous-390-open.webp) |
| Set the weekday and time | [My sales reminder](implemented/head-390-reminder.webp) |
| Open an outstanding week directly | [Head chef Dashboard](implemented/head-390-due.webp) |
| Kitchen on a laptop | [1280 px](implemented/head-1280-open.webp) |

These screenshots show the implemented HTML, CSS and JavaScript in Chromium with the book’s synthetic test accounts. On a 390 × 844 phone the closed button is 137 × 44 px. Four existing tools still fit above the bottom bar for each chef and one complete settings row fits for Admin. Five original chef tools fit at 768, 1280 and 1920 px. The established shortcuts and five room buttons stay in place. Browser checks cover Find and Back, the role-specific file choosers, error recovery and an actual report publish through the existing importer.

## Recommended combined preview

**Choose the compact File uploads control inside Kitchen for a staff trial.** It shares the heading of Kitchen tools for the head and sous chef, and The kitchen in Admin → Kitchen → Overview. One press reveals that person's file jobs, My sales reminder and directions to attached files. Searchers get the same names in Find. A verified due week gets a direct route from Inbox or Dashboard into the report task. Under current access the sous chef sees “Weekly sales handoff”, the dates and who can publish. The operating week in the pictures is an example.

[Current phone](actual/head-kitchen-390.webp) · [Compact entry](variants/m-head-closed-390.webp) · [Opened for head](variants/m-head-open-390.webp) · [Opened for admin](variants/m-admin-open-390.webp) · [Opened for sous](variants/m-sous-open-390.webp) · [Personal reminder](variants/m-head-reminder-390.webp) · [Due on Today](variants/m-head-due-390.webp) · [Find](variants/m-head-find-390.webp) · [Laptop](variants/m-head-open-1280.webp) · [Geometry and interaction checks](variants/m-measurements.json)

| Actual app and local mix, fold closed | Complete original tools or settings before / after | First original row top before / after |
| --- | --- | --- |
| Head chef · 390 × 844 | 4 / 4 | 470 / 471 px |
| Admin · 390 × 844 | 1 / 1 | 664 / 665 px |
| Head chef · 768 × 1024 | 5 / 5 | 558 / 559 px |
| Head chef · 1280 × 800 | 5 / 5 | 426 / 428 px |
| Head chef · 1920 × 1080 | 5 / 5 | 469 / 471 px |

The compact button measures 137 × 44 px in this fixture, with a sampled text contrast of 13.01:1 and a 3 px visible keyboard outline. The room strip stays one row on the phone. The closed control trades C’s job descriptions for a short name. Users who see their private dashboard must still recognise Kitchen or try Find. In the fixture a direct search result and the due cue open the real owner screen; the next tap on Import sales opens its file chooser. Admin Find was checked after visiting Suppliers & pars and reopened the correct Kitchen Overview. Due and catalogue returns restored focus in the head/admin checks. Search → local fold or reminder → Back restoring the search and focus remains a production acceptance check.

**Focused review of the combined preview.** The screen designer approved the visual direction, the new starter recommended a staff trial, and the skeptic preferred the compact combination after inspecting the original and proposed screens. These are three follow-up judgements on this layout. The seven scores above cover the original alternatives. On a first-use trial, hand a chef a POS export while they are on Dashboard and observe where they go, then ask them to find their schedule the next week. This review did not involve kitchen staff using the prototypes.

At the time of the design review, these examples used in-memory schedules. The head chef approved implementation on 29 November 2026. Production release requires the agreed trading week, rules coverage, a personal preference store, failure/hand-over checks and the app's normal release process.
