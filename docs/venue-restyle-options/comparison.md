# Round two evidence for each reviewer

Read packet.md, frame.md and measurements.json. A, B and C have rendered opening screenshots at 390, 768 and 1280 px (-open.png) and a 390 px pack-down editor screenshot (-dinner.png). All use the same synthetic head-chef session, real app shell, standard text, Lunch 10:00 to 15:00, pack down 21:00, Grill and Pans. A is the implemented draft dd7d7a9b. B and C are DOM prototypes over that version. They share the existing fields and save controls. Baseline aaf6999b. Find and prior aliases are intended for every option; only A has the production wiring. No staff trial or field timing. The visible count is complete controls above bottom navigation; group entries are not individual settings.

| | A: Open list | B: Choose a topic | C: Three tasks first |
|---|---|---|---|
| Opening hierarchy | All named groups and values in one scrolling overview, page jumps | Seven subject buttons with examples; select one and return to topics | Two clocks and File uploads directly in view; other groups folded |
| Roster/pack down | 1 tap | 2 taps | 1 tap |
| Locate/open file directory | Scroll to named Files group or use page jump, then 1 tap on uploads | Choose Files then tap uploads, 2 taps | 1 tap from the opening screen |
| Other setting | Scroll or page jump, current value exposed | Choose topic then row | Open fold then row |
| Phone first screen | 3 setting rows | 4 topic buttons, 0 values | 3 actions and 3 group headers, 2 values |
| Cost/risk estimate | Existing draft, 1 PR; uploads farther away | 1 follow-up UI PR; Back/focus and hidden draft need work | 1 follow-up UI PR; depends on task frequency, fold recovery and persistent draft |
| Data | Existing editors and reads | Same intended; fixture only | Same intended; fixture only |

Three failure questions: can a chef tell two clocks apart; can someone find uploads under its heading and return to a pending edit; can a failed read or save look like known state? Device/role/section/time boundaries and unchanged mobile service navigation remain constraints. Relearning, contrast and user comprehension may be Not evidenced. Assess A+B+C, give a ranking and main disadvantage, each design's useful or rejected part. Avoid implying actions permanently saved merely from seeing an editor.

Follow-up on A, real editor with synthetic Firebase: changed Lunch start from 10:00 to 10:15, visited the weekly roster destination through File uploads and returned with Back. A refused write left 10:00 stored and 10:15 editable. The Save bar said “Try again”, “1 unsaved change” and “Not allowed to change these settings.” A permitted retry saved 10:15. This exercises client recovery, not live permissions.
