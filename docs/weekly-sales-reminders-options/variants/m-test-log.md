# Combined preview M

Local Chromium opened the existing book with synthetic head chef, sous chef and Admin sessions. The fixture clock was Sunday 29 November 2026 at 14:00 Queensland time. The expected report covered 22–28 November and the last received report covered 15–21 November. The preview keeps each reminder in page memory.

## Kitchen layout

Rows count as complete when the entire original tool lies above the fixed bottom bar with the page at its initial scroll position. The open phone screenshots are scrolled to show the section heading and its job rows. The table uses the initial, unscrolled position for all three counts.

| Panel and viewport | Original complete rows | M closed | M open | First original row y, original → M closed |
| --- | ---: | ---: | ---: | ---: |
| Head chef, 390 × 844 | 4 | 4 | 0 | 470 → 471 px |
| Sous chef, 390 × 844 | 4 | 4 | 1 | 470 → 471 px |
| Admin Overview, 390 × 844 | 1 | 1 | 0 | 664 → 665 px |
| Head chef, 768 × 1024 | 5 | 5 | 3 | 558 → 559 px |
| Head chef, 1280 × 800 | 5 | 5 | 1 | 426 → 428 px |
| Head chef, 1920 × 1080 | 5 | 5 | 5 | 469 → 471 px |

The five room buttons kept their positions. All six sessions had zero horizontal overflow in both states. The heading toggle measured 137 × 44 px. Shift+Tab gave it a 3 px outline and Enter expanded it. Text contrast was 13.01:1 on the toggle, 15.90:1 on the job names, 6.73:1 on secondary text and 5.05:1 on the Due label.

## Phone journeys

- Typing **upload** in the existing Find sheet returned File uploads first, followed by the signed-in role’s jobs. Enter expanded File uploads and focused its toggle in the same panel. In Admin this worked from Kitchen → Suppliers & pars, landing on Kitchen → Overview. Searching for **sales reminder** opened the personal editor. Humanforce returned Weekly roster for Admin. JSON returned Supplier catalogue for Admin and head chef.
- The 22–28 November due cue appeared once on Admin Inbox and each chef Dashboard. It stayed hidden for disabled or future personal reminders and for received or unavailable report states.
- The cue took head chef and Admin straight to the focused **Import sales** button in Supplier order. A second tap opened the existing CSV/XLSX chooser. Sous chef reached the focused handoff on the first tap and could read the previous report through Sales links. The sous session exposed neither the sales chooser nor a publish control.
- The catalogue row reached the existing JSON chooser for head chef and Admin. Admin’s roster row reached the existing Humanforce CSV chooser. No files were selected or submitted. Browser Back restored focus to the due cue or catalogue row after visiting its destination.
- All three phone journeys completed with zero page errors. Verify Back restoration of the previous Find query and result when returning from a local fold or reminder during implementation. Test the 24-hour time entry with physical phone keyboards. Durable preferences, production report status, real staff findability and live permission enforcement need their own checks.

[Full fixture measurements](m-measurements.json) · [Capture runner](m-render.cjs)
