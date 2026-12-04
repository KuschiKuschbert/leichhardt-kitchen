using System;
using System.Collections.Generic;
using System.Globalization;

namespace KitchenSnapApp
{
    // When does the ODM start a new shift? Its meal count only goes up during a shift, so a drop between two
    // readings is a reset. Pure logic; the log is "yyyy-MM-dd HH:mm HH:mm" (the day, last reading before, first after).
    public static class ResetWatch
    {
        public const int EveryMinutes = 5;
        public const int KeepEntries = 30;

        public static bool IsReset(int? before, int? after)
        {
            return before != null && after != null && after.Value < before.Value;
        }

        public static string Entry(DateTime before, DateTime after)
        {
            return after.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + " " + before.ToString("HH:mm") + " " + after.ToString("HH:mm");
        }

        public static List<string> Add(List<string> log, string entry)
        {
            var l = new List<string>(log);
            if (!l.Contains(entry)) l.Add(entry);
            while (l.Count > KeepEntries) l.RemoveAt(0);
            return l;
        }

        public static List<string> Parse(string joined)
        {
            var l = new List<string>();
            foreach (string e in (joined ?? "").Split(';')) if (e.Trim().Length > 0) l.Add(e.Trim());
            return l;
        }

        // "Seen: today 15:58 to 16:00, 23:55 to 00:00; yesterday 15:58 to 16:00." Newest days first, up to 3.
        public static string Summary(List<string> log, DateTime today)
        {
            var days = new List<string>();
            var text = new Dictionary<string, string>();
            for (int i = log.Count - 1; i >= 0; i--)
            {
                string[] p = log[i].Split(' ');
                if (p.Length != 3) continue;
                if (!text.ContainsKey(p[0])) { if (days.Count == 3) continue; days.Add(p[0]); text[p[0]] = ""; }
                text[p[0]] = p[1] + " to " + p[2] + (text[p[0]].Length > 0 ? ", " + text[p[0]] : "");
            }
            if (days.Count == 0) return "";
            var parts = new List<string>();
            foreach (string d in days)
            {
                string name = d == today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ? "today"
                    : d == today.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ? "yesterday" : d;
                parts.Add(name + " " + text[d]);
            }
            return "ODM numbers reset: " + string.Join("; ", parts.ToArray()) + ".";
        }

        public const int EarliestEnd = 10 * 60; // never move Lunch shift ends before 10:00

        // Moves Lunch shift ends to just after the last reading that still showed lunch, when a clear reset
        // (both meal counts agreeing, the count at least halved) was seen inside the lunch window on one day.
        // Only ever earlier. If the end falls before the lunch start, the start moves 5 minutes before it.
        public static bool Adjust(int lunchFrom, int lunchEnd, int beforeMinute, int afterMinute, int beforeMeals, int afterMeals, out int newFrom, out int newEnd)
        {
            newFrom = lunchFrom; newEnd = lunchEnd;
            if (afterMinute <= beforeMinute || afterMinute <= lunchFrom || afterMinute >= lunchEnd) return false;
            if (afterMeals * 2 > beforeMeals) return false;
            int end = beforeMinute + 1;
            if (end < EarliestEnd || end >= lunchEnd) return false;
            newEnd = end;
            newFrom = lunchFrom < end ? lunchFrom : Math.Max(EarliestEnd - 5, end - 5);
            return true;
        }

        // A reset already seen before Lunch shift ends means it is set too late. A reset only known to be
        // somewhere around the end (the first reading after it at or past the end) is not reported.
        public static string Hint(List<string> log, int lunchFrom, int lunchEnd)
        {
            for (int i = log.Count - 1; i >= 0; i--)
            {
                string[] p = log[i].Split(' ');
                int a, b;
                if (p.Length != 3 || !Schedule.TryParseTime(p[1], out a) || !Schedule.TryParseTime(p[2], out b) || b < a) continue;
                if (b > lunchFrom && b < lunchEnd)
                    return "The ODM reset between " + p[1] + " and " + p[2] + " on " + p[0] + ", before Lunch shift ends (" + Schedule.Hhmm(lunchEnd)
                        + "). Set Lunch shift ends to " + p[1] + " or earlier.";
            }
            return "";
        }
    }
}
