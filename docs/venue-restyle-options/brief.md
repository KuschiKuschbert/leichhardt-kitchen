# Where should I change a Venue setting?

The Service Council recommended **A, the open list**. On 30 November the owner chose **A + B**, keeping the open list and adopting clearer headings. [Chosen design and previews](https://github.com/KuschiKuschbert/leichhardt-kitchen/pull/932). Six of seven reviewers preferred A. The new starter preferred C because the weekly roster upload was immediately visible alongside the two clocks. [Desktop view](A-1280-open.png) · [Phone view](A-390-open.png) · [Switch between all views locally](index.html)

## What the five reviewers agreed to change

All five voted **Build smaller**. The cook wanted to see the current time before opening either editor. The head chef wanted uploads under Files and to keep the existing Find. The skeptic asked for a test that leaves an edit, visits uploads and returns to a refused save. The new starter wanted recognisable words for roster hours and pack down, including the old search terms. The keeper wanted each editor to retain its existing save behaviour and the overview to use the existing reads. [Evidence packet](packet.md) · [Interaction designer's frame](frame.md) · [Setting owners and dependencies](../venue-settings-dependencies.md)

## Independent second-round scores

| Reviewer | A · Open list | B · Choose a topic | C · Three tasks first |
|---|---:|---:|---:|
| Cook | 5 | 2 | 4 |
| Head chef | 4.5 | 3 | 3.5 |
| Skeptic | 4 | 2 | 3 |
| New starter | 4 | 3 | 4 |
| Keeper | 5 | 2 | 3 |
| Interaction designer | 4.5 | 3 | 3.5 |
| Screen designer | 4 | 2 | 3 |

Scores are out of five. The new starter broke the tie in favour of C for the three sample tasks. How often staff actually use uploads remains unknown.

## Which parts earn their place?

| Design reference | A | B | C |
|---|---|---|---|
| Linear, predictable navigation | Consistent setting rows and existing Find | Extra topic and return step | Rows, shortcut and folds behave differently |
| Todoist, scan a list | Name and current value together | First screen shows topics only | Both current clock values visible |
| Flighty, glance at a time | Both clocks legible before opening | Open a topic to see a time | Both clocks together at the top |
| Headspace, understandable choices | Headings name each subject | Examples help a first-time visitor choose | First heading mixes files and times |
| Airbnb, group by purpose | Files has its own home | Files is a named destination | Uploads sits beside pack down |
| Things, reach recurring work | Quick for clocks, longer for uploads | Extra tap for every clock | Quick for all three promoted tasks |
| Duolingo, feedback after an action | Refusal and retry exercised | Recovery after topic changes unverified | Recovery after redraw unverified |

Keep A's structure. B's examples help when choosing a topic, but adding that index would hide current values or repeat the overview. C's upload shortcut helps a new starter, but adding a second route beside Find and Files has no measured frequency to justify it. At phone width A shows three complete setting rows against two in the baseline. Its real cost is the scroll or page jump to Files. [Task and tap comparison](comparison.md)

## What could go wrong?

- All three options say **Start pack down after dinner** on the way in, then show **Night close** and **Dinner ends** in the editor. Someone could mistake this for the venue's closing time. That wording mismatch was observed. A mistaken edit was not. If A is chosen, use **Start pack down at (Queensland time)** for the time field and carry “pack down” through the editor title. Keep Off and Manual start distinct.
- In A the test chef edited lunch, opened the weekly roster through uploads, came back and received a refused save. The stored time stayed at 10:00, the draft showed 10:15 and the screen offered retry. Retrying successfully stored 10:15. The test used the real client and synthetic Firebase.
- B adds a return journey between subjects. C's prototype collapses its groups on redraw and its uploads button straddles the group's edge on phone and tablet. Draft recovery across those journeys needs testing if either design is chosen.
- Across 390, 768 and 1280 px, opening views had no horizontal overflow. The smallest measured controls were 44 px in A and C and 69 px in B. Sampled normal-state phone text measured 6.73:1 to 15.90:1. Physical use, keyboard focus and return, other contrast states, 1920 px layout, staff comprehension and task frequency were outside these checks. [Measurements](measurements.json)

A is the actual implementation in [draft PR 932](https://github.com/KuschiKuschbert/leichhardt-kitchen/pull/932). B and C are prototypes over the same app and fixture. This review changes documentation only. The chosen mix keeps Files below the settings for service and sections.
