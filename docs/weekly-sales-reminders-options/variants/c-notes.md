# C. File uploads inside Kitchen

Open Kitchen, then **File uploads**. Its closed cover names the jobs available to this role. Both the panel’s Find result and a due item in Today lead to this same fold. Admin sees the due item in Inbox. Head and sous chefs see it in Dashboard. The single **My sales reminder** editor offers the day, time and an on/off switch.

- [Head chef at first entry](c-head-closed-390.webp) · [Open fold](c-head-open-context-390.webp) · [My sales reminder](c-head-reminder-390.webp) · [Dashboard when due](c-head-due-390.webp)
- [Admin imports](c-admin-open-context-390.webp) · [Guide and drawing locations](c-admin-other-files-390.webp) · [Inbox when due](c-admin-due-390.webp)
- [Sous chef handoff](c-sous-open-context-390.webp) · [Last approved report](c-sous-sales-390.webp) · [Personal reminder](c-sous-reminder-390.webp)
- [Panel Find](c-head-find-390.webp) · [Tablet](c-head-open-768.webp) · [Laptop](c-head-open-1280.webp) · [Desktop](c-head-open-1920.webp)

## What changes on first entry

Source is the current book at `bdc271c` with the proposed fold injected into the fixture DOM. Counts are complete existing Kitchen tool or setting rows above the fixed bottom bar, or the viewport edge when the bar is absent. The measurements start at scroll zero. A setting row that ends one pixel behind the bar is partial. The five room controls retain their positions throughout.

| Panel | Viewport | Existing rows | Fold closed | Fold open | First existing row, before → closed |
| --- | --- | ---: | ---: | ---: | ---: |
| Head chef | 390 × 844 | 4 | 3 | 0 | 470 → 542 px |
| Sous chef | 390 × 844 | 4 | 3 | 0 | 470 → 542 px |
| Admin | 390 × 844 | 1 | 0 | 0 | 664 → 736 px |
| Head chef | 768 × 1024 | 5 | 5 | 2 | 558 → 630 px |
| Head chef | 1280 × 800 | 5 | 4 | 1 | 426 → 498 px |
| Head chef | 1920 × 1080 | 5 | 5 | 4 | 469 → 541 px |

An enabled head chef or admin reaches the real sales chooser in four actions from Today using the room route. Tap **Kitchen → File uploads → Weekly sales report → Import sales**. When a report is due, the three actions are **Weekly sales due → Weekly sales report → Import sales**. The first action opens the fold and focuses the correct row. The existing chef hat offers a shorter familiar path. The catalogue row opens Manage catalogue. Admin’s roster row opens the real planner at Choose roster file. Other file types lists directions to the specific guide and drawing editors.

The measured normal-cover title contrast is 13.01 to 1 and the subtitle contrast is 5.50 to 1. The rendered foregrounds are RGB 28/29/31 and 85/88/94, on 224/226/230, with effective ancestor opacity 1. Each capture fit the viewport width. The measurements cover the normal cover only. The test harness substitutes system fonts for external Google fonts.

## What the preview exercises

The example clock is Sunday 29 November 2026 at 14:00 Queensland time, with a personal Sunday 09:00 reminder. The example expected week is 22–28 November. The supplier fixture holds an older approved report, 15–21 November. Production trading-week selection still needs a venue decision.

The browser checks cover a changed weekday and time, turning the personal reminder off, its in-session acknowledgement, searching for the reminder from another room, the due link, and hiding that cue when the fixture says received or status unavailable. They also open the sales and catalogue file choosers as head chef and admin, and the roster chooser as admin. Sous chefs see the prior approved report and the head chef/admin handoff. The browser Back check returns to the open Kitchen fold after the supplier page. The admin roster’s same-panel Back behaviour remains to be verified for a production route.

The preview keeps preferences in page memory. Delivery, persistence, server acknowledgement, handover recovery, rules and role enforcement still need implementation checks. Opening a chooser leaves the fixture’s report alone. The captures use synthetic records. One 1280 px run logged a disconnected-resource console message while the chooser and navigation checks passed.

Run `node docs/weekly-sales-reminders-options/variants/c-render.cjs` from the checkout with the dependencies in `tests/`, Chromium and Python with Pillow. The runner starts the repository’s test-only server on loopback, applies the proposed fold to the signed-in fixture’s DOM and writes the images and [measurements](c-measurements.json). [Preview behaviour](c-fold.cjs) · [Preview styles](c-fold.css) · [Rendering and checks](c-render.cjs)
