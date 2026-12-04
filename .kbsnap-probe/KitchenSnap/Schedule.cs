using System;
using System.Collections.Generic;

namespace KitchenSnapApp
{
    // What the timer should do next. Pure logic, no Windows calls, so it can be tested anywhere.
    public enum Job { None, Lunch, Dinner, SendDaily, SendMissed }

    public sealed class ScheduleInput
    {
        public DateTime Now;
        public int LunchMinute;          // minutes after midnight: start taking the Lunch Cover, for example 15:55 = 955
        public int LunchEndMinute;       // the ODM moves to the dinner shift: never a Lunch Cover from here, for example 16:00
        public int DinnerMinute;         // the Dinner Cover and the email
        public bool LunchGood;           // a Lunch Cover with its stats box read is on disk for today
        public bool DinnerSaved;         // any Dinner Cover for today is on disk
        public bool DinnerGood;          // ...and its stats box was read
        public bool DailySent;           // today's email has gone out
        public DateTime? LastLunchTry;   // today's tries only
        public DateTime? FirstDinnerTry;
        public DateTime? LastDinnerTry;
        public DateTime? LastSendTry;
        public List<DateTime> MissedDays = new List<DateTime>();
        public DateTime? LastMissedTry;
    }

    public static class Schedule
    {
        public const int LunchRetryMinutes = 1;        // lunch has a short window, so try every minute
        public const int LunchRefreshMinutes = 5;      // a fresh, later Lunch Cover while the window is open
        public const int CaptureRetryMinutes = 2;      // a failed Dinner Cover is tried again after this long
        public const int DinnerKeepTryingMinutes = 20; // then the email goes with what there is
        public const int SendRetryMinutes = 5;         // a failed email is tried again after this long
        public const int LateAfterMinutes = 10;        // a Dinner Cover this much after its time is marked late
        public const int MaxMissedDays = 14;

        static bool Due(DateTime now, DateTime? last, int minutes)
        {
            return last == null || now < last.Value || (now - last.Value).TotalMinutes >= minutes;
        }

        static int MinuteOf(DateTime t) { return t.Hour * 60 + t.Minute; }

        public static Job Decide(ScheduleInput s)
        {
            if (s.MissedDays != null && s.MissedDays.Count > 0 && Due(s.Now, s.LastMissedTry, SendRetryMinutes))
                return Job.SendMissed;

            int m = MinuteOf(s.Now);

            // Dinner time or later (until midnight): capture until the stats box is read or the time is up,
            // then always send, with or without pictures.
            if (!s.DailySent && m >= s.DinnerMinute)
            {
                bool stopTrying = s.FirstDinnerTry != null
                    && (s.Now - s.FirstDinnerTry.Value).TotalMinutes >= DinnerKeepTryingMinutes;
                if (s.DinnerGood || stopTrying)
                    return Due(s.Now, s.LastSendTry, SendRetryMinutes) ? Job.SendDaily : Job.None;
                return Due(s.Now, s.LastDinnerTry, CaptureRetryMinutes) ? Job.Dinner : Job.None;
            }

            // The lunch window: from the lunch time until the ODM changes shift. Never after it, because the
            // Current Shift Stats then show the dinner shift.
            int end = Math.Min(s.LunchEndMinute, s.DinnerMinute);
            if (m >= s.LunchMinute && m < end)
            {
                if (!s.LunchGood) return Due(s.Now, s.LastLunchTry, LunchRetryMinutes) ? Job.Lunch : Job.None;
                // Already have one: a fresh one every few minutes, and always one in the last minute.
                bool lastMinute = m == end - 1 && (s.LastLunchTry == null || MinuteOf(s.LastLunchTry.Value) < end - 1 || s.LastLunchTry.Value.Date != s.Now.Date);
                if (lastMinute || Due(s.Now, s.LastLunchTry, LunchRefreshMinutes)) return Job.Lunch;
            }

            return Job.None;
        }

        // A new picture replaces the saved one only if it is at least as good: a read stats box beats an unread one.
        public static bool Replaces(bool newGood, bool savedExists, bool savedGood)
        {
            return !savedExists || newGood || !savedGood;
        }

        // Days before today with no email at all, from the first day this version ran.
        public static List<DateTime> MissedDays(DateTime today, DateTime? firstRun, DateTime? lastReported)
        {
            var list = new List<DateTime>();
            if (firstRun == null) return list;
            DateTime yesterday = today.Date.AddDays(-1);
            DateTime start = firstRun.Value.Date;
            if (lastReported != null && lastReported.Value.Date.AddDays(1) > start)
                start = lastReported.Value.Date.AddDays(1);
            DateTime earliest = yesterday.AddDays(-(MaxMissedDays - 1));
            if (start < earliest) start = earliest;
            for (DateTime d = start; d <= yesterday; d = d.AddDays(1)) list.Add(d);
            return list;
        }

        public static bool IsLate(DateTime taken, int scheduledMinute)
        {
            return MinuteOf(taken) - scheduledMinute > LateAfterMinutes;
        }

        public static bool TryParseTime(string hhmm, out int minutes)
        {
            minutes = 0;
            if (string.IsNullOrEmpty(hhmm)) return false;
            string[] p = hhmm.Trim().Split(':');
            int h, mi;
            if (p.Length != 2 || !int.TryParse(p[0], out h) || !int.TryParse(p[1], out mi)) return false;
            if (h < 0 || h > 23 || mi < 0 || mi > 59) return false;
            minutes = h * 60 + mi;
            return true;
        }

        public static string Hhmm(int minutes)
        {
            return (minutes / 60).ToString("00") + ":" + (minutes % 60).ToString("00");
        }
    }
}
