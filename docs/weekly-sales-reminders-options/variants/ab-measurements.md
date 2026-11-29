# Find and Uploads in the running panels

Chromium loaded the Kitchen Book at `bdc271c` from the repository’s test server. The test Firebase adapter supplied a head-chef PIN session, a verified admin session, or a sous-chef PIN session. The two previews changed the browser DOM in memory. They used the running panel, fonts, original Find dialog, room controls, supplier workspace, planner and service tabs. The example is a personal in-app reminder for Sunday at 09:00 Queensland time for the 22–28 November 2026 report. This review used synthetic data.

## Which screen to open

| Job | A · Find | B · Uploads |
| --- | --- | --- |
| Head chef, everyday phone | [“upload” results](a-head-find-390.webp) | [Six-room strip and job rows](b-head-uploads-390.webp) |
| Verified admin, everyday phone | [Four search results](a-admin-find-390.webp) | [Three jobs and personal reminder](b-admin-uploads-390.webp) |
| Sous chef, everyday phone | [Handoff and reminder](a-sous-find-390.webp) | [One job and a reminder](b-sous-uploads-390.webp) |
| Head chef reminder editor | [At the end of Supplier order](a-head-reminder-390.webp) | [In the Uploads room](b-head-reminder-390.webp) |
| Due on Today, head chef | [Dashboard](a-head-due-390.webp) | [Dashboard with six rooms](b-head-due-390.webp) |
| Due on Today, admin | [Inbox](a-admin-due-390.webp) | [Inbox with six rooms](b-admin-due-390.webp) |
| Where an admin chooses the roster file | [From Find](a-admin-roster-owner-390.webp) | [From Uploads](b-admin-roster-owner-390.webp) |
| Other file types | Use the existing host editors | [Guide and drawing directions](b-admin-others-390.webp) |
| Sous chef opens the sales task | Supplier order, same destination | [Read-only handoff](b-sous-handoff-390.webp) |
| 768 × 1024 · head chef | [Find](a-head-find-768.webp) | [Uploads](b-head-uploads-768.webp) |
| 1280 × 800 · head chef | [Find](a-head-find-1280.webp) | [Uploads](b-head-uploads-1280.webp) |
| 1920 × 1080 · head chef | [Find](a-head-find-1920.webp) | [Uploads](b-head-uploads-1920.webp) |

## Directness

Counts start with the panel open and stop when the chooser opens. A tap on a job opens its owning workflow and brings the existing action into view. Choosing a file and reviewing or applying it happen in that workflow. Entering a search term is a separate action. The native Find box receives focus when the dialog opens.

| From the panel | A · Find | B · Uploads |
| --- | --- | --- |
| Sales or catalogue, head chef | 3 taps plus a query | 3 taps |
| Roster, admin | 3 taps plus a query | 3 taps |
| Sales handoff, sous chef | 2 taps plus a query | 2 taps |
| Open personal reminder editor | 2 taps plus a query | 2 taps |
| Due cue to sales chooser, head chef | 2 taps, chooser observed | 2 taps, chooser observed |

The browser opened the real CSV/XLSX sales and JSON catalogue choosers for head chef and the real Humanforce CSV chooser for admin, through both variants. No file was selected. The sous chef saw a handoff to the head chef or admin. Browser Back after head sales, admin roster and sous handoff restored the searched term and selected result in A, or the selected job in B. Enter opened the first task match in A. The query terms exercised were “upload”, “sales”, “roster”, “catalogue” and “sales reminder”. Head, admin and sous received three, four and two task results respectively for “upload”.

## Measured fit

Each capture used the CSS viewport at device scale factor 1 after the fonts loaded. Widths and heights are rounded CSS pixels. The result counts cover complete action rows at initial scroll. The 390 × 844 phone’s fixed service bar starts at y=779.

| Available room area | A · Five existing rooms | B · Sixth room after Prep |
| --- | --- | --- |
| 390 px phone · 358 px strip | One row, 72 × 44 px per room | Two rows of three, 119 × 44 px per room, 88 px total |
| 768 px tablet · 728 px strip | One row, 146 × 44 px per room | One row, 121 × 44 px per room |
| 1280 and 1920 px · 164 px desktop rail | Five 52 px buttons and gaps, 286 px total | Six 52 px buttons and gaps, 344 px total |

On the phone, six equal columns left about 49 px for text. Reports measured 58 px, Kitchen 57 px and Uploads 61 px. Six content-sized columns fitted the labels at normal type without a mail count, with only about 0.3 px text-width headroom in each column. Adding a count exhausted that space. Even with reduced padding, Today (12) needed 75.3 px and had 74.3 px available. The captured B uses two rows throughout the narrow layout so a count or text-size change will not rearrange the navigation. At the app’s 125% type setting, Today (12) needed 94 px. The two-row B offered 105 px and all labels fitted. The existing A strip offered 58 px there and clipped the count, Reports and Kitchen. The document matched the viewport width in every captured role and size.

The A phone dialog displayed all three head results, all four admin results, or both sous results. Each result measured 66 px high. The B page displayed both head job rows, all three admin rows, or the single sous handoff row. Each measured 58 px high. The head, admin and sous reminder folds were fully visible. The admin’s closed Other file types fold extended 18 px under the service bar. Scrolling revealed it. These measurements exclude the system keyboard. Its height and the scrolling needed to reach results on a physical phone remain to be checked.

The 57 px due cue also has a cost. In the head dashboard the first pair of tiles began at y=706 before the preview. They began at y=793 in A and y=837 in B on the due fixture. Zero complete tiles fitted before or after, but the upper 73 px of the first pair had been visible before. A’s new search results occupy the temporary dialog only. B’s second room row also takes 44 px while using other panel pages on this phone. Service tabs retain their positions. In the fixtures each design showed one cue for a due week and zero for received or unavailable status.

The result or job name used rgb(28,29,31) over rgb(251,248,241), a measured contrast ratio of 15.90 to 1. The selected phone room used white on rgb(28,29,31), 16.87 to 1. These are samples of normal text and the selected phone room. Keyboard focus contrast, screen readers, physical touch, acknowledgement of a real reminder write and notification delivery need separate verification.
