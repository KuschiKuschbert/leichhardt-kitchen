# KBSnap and the right Kitchen Book: council round 1

**Asked, 13 December 2026:** if KBSnap and the Kitchen Book are offered to other venues, can the book and KBSnap connect, so the right numbers reach the right venue's book? Will the venue code always be the same, and can KBSnap come with it, or must someone type it?

This is role-based analysis from a written proposal and an evidence packet of the current contracts (source commit 222d355, KBSnap 2.7). There were no screenshots of the admin page at 1280 px or 1920 x 1080 and no prototype. It is not research with staff.

## The proposal judged

A Connect KBSnap button in Admin, Lunch and dinner covers, making a one-time pairing code (used up at the first report or after 7 days). The code reaches KBSnap by a `kbsnap://connect` link, the clipboard or typing. KBSnap always asks first. The first report to the book's mailbox claims the code (PC and sending address), and later numbers count only from that pair. Numbers still reach the book only through stage 2 ([cover stats](../cover-stats-options/brief.md)), and the signed venue list stays as a fallback. Admin shows Connected or Not connected and a Disconnect.

## Verdict: no majority. The owner chose Build smaller

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build | No service page changes, so main jobs stay one tap. In writing: KBSnap only shows a window when someone has just acted at that PC, never by itself, never in service. |
| Head chef | Build smaller | The problem is not here yet: one venue, already connected. Nothing is delivered until stage 2. "Pairing code", "Disconnect" and a PC's id are tech words. Put the venue into the download instead. |
| Skeptic | Don't build (not yet) | Nothing to pair with yet; the signed venue list covers it. A public endpoint past App Check is new surface for a once-only setup. Drop the code; stamp the venue into the Download button; the copy address follows from the venue. |
| New starter | Build | It stops a typed venue or address going nowhere. But "Not connected" is shown for waiting, failed and run out alike: show Waiting for the first report, Connected and Code ran out in words, and number the steps (1 Download, 2 Connect). |
| Keeper of the book | Build smaller | Serving a code to KBSnap past App Check needs a Cloud Function (the paid Blaze plan) or a public file that shows each venue's mailbox. The claim trusts a plain-text PC name and a From address. Hold the claim step until stage 2. |

**Disagreement:** the cook and the new starter would build the pairing as proposed, with their changes; the head chef, keeper and skeptic would not build a code at all yet. Three of five landed on the same smaller idea: the venue comes with the download.

## Leading break-it findings

| Scenario | Disposition |
| --- | --- |
| Wrong machine: Connect tapped on the head chef's laptop, KBSnap on the kitchen PC, so the link and clipboard miss and the code is typed | Gone with the code. The download is opened on the kitchen PC, and a file copied over keeps its name. |
| A faked email claims a venue first (the PC name in the data line is plain text) | Open, for stage 2: the nightly job must check the mailbox copy's sender signature (DKIM and SPF) before it trusts numbers. Not evidenced. |
| Two sources disagree (typed by hand, the venue list, a new venue) and nobody is told | KBSnap 2.8 writes one order: typed by hand, then the venue list, then the download. A PC with a venue set never takes one from a file name. More settings says where the venue came from. Tested in KBSnap's venue tests. |
| A stale code on the clipboard pairs the wrong venue | Gone with the code. |
| KBSnap pops up over the dockets | Nothing new appears on the kitchen screen. The venue is read once at start, silently, and logged. |

## What was chosen (owner, 13 December 2026)

The smaller version: **the venue in the download.**

- The venue code is the book's own name for the venue (for example `leichhardt`). It never changes once given, even if the venue is renamed.
- Each venue's book gives its own download, `KBSnap-<venue>.exe` from `kbsnap-updates`. Opened on a new kitchen PC, KBSnap keeps that venue and the book's copy address for it (`kbkitchenbook+<venue>@gmail.com`). Nothing to type, nothing to pair, nothing for KBSnap to fetch, no new endpoint and no cost.
- Built in KBSnap 2.8. Publish update writes one download per venue, the same bytes as `KBSnap.exe`. The book's Download for Windows link changes to the venue's file once it is published.
- Not built: pairing codes, Connected status, Disconnect and the claim step. If stage 2 is approved, its own round checks the sender signature and how a venue's numbers are matched to its book.
