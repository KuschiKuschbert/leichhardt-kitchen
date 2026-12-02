# Proposal: regroup the admin rooms and Settings after the 2 December additions

**The problem.** The admin panel grew page by page. It now has five rooms with 23 pages, plus Inbox and Dashboard pinned above them. The owner and head chef asked on 3 Dec 2026 whether things could be grouped better "with all the latest additions". The evidence packet lists nine findings: a Team page inside Reports beside a Team room, Name links and Saved name links in two rooms, a Prep room with one page, a Venue room whose Overview repeats seven of its own tabs, Inbox and Dashboard shown twice, the admin and chef panels putting Shift pings and Minutes in different rooms, and a Settings Venue group that shows one row until you search.

**Who has it, how often.** The head chef (owner), most days, at the office computer (1920 x 1080 or 1280) and sometimes on the phone. Sous chefs use the chef panel, which shares the room idea. Staff never see the admin panel; staff Settings is out of scope except where a group is shared.

**What people do today.** Find (the `/` key) jumps to any page or setting, so a misplaced page is found by name. Without Find, the head chef opens a room and scans its tabs.

**The change, in outline (round 2 draws it).** Regroup pages so each has one home and one name: fix the duplicate and split names, decide whether Prep stays a room, decide whether Venue's Overview or its tabs is the way in, line the chef panel up with the admin panel, and decide what Settings' Venue group shows. No page is removed and no capability changes.

**Cost.** Mostly `A_GROUPS`, `A_TAB_NAMES`, `C_GROUPS` and the Overview groups in `js/prep.js`, `stKitchen()` in `js/app.js`, and the tests that open rooms by name (about 20 admin test files use `L.adminTab` by page id, which stays). No reads, no rules, no new files on the phones. Risk: the head chef relearns where things are; test churn in admin-nav, admin-kit, chef-panel and settings tests.

**Design references.** Linear (consistent frame, one name per thing, navigation quieter than the work), Things 3 (today's work apart from occasional setup), Headspace (plain short labels a new head chef at a second venue understands).

**Charts** are a separate choice in the same brief (quick check): the Insights "Lines each day" bar graph compares new lines written on a day with all lines ticked that day (rolled-in lines included), so the two bars count different things, and "Every day at a glance" above it already shows each day's done, written and rolled as a heatmap.
