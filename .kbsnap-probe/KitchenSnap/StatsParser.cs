using System;
using System.Collections.Generic;
using System.Text;
using System.Text.RegularExpressions;

namespace KitchenSnapApp
{
    // One word Windows read from the picture, with where it sits (pixels of the picture that was read).
    public sealed class OcrWordBox
    {
        public string Text = "";
        public double X, Y, W, H;
        public OcrWordBox() { }
        public OcrWordBox(string t, double x, double y, double w, double h) { Text = t; X = x; Y = y; W = w; H = h; }
        public double Cy { get { return Y + H / 2; } }
        public double Right { get { return X + W; } }
    }

    // The Current Shift Stats box. E = kitchen, D = front of house. Null means not read, never 0.
    public sealed class ShiftStats
    {
        public int? MealsKitchen, MealsFoh, KitchenMin, FohMin;
        public bool HeadingFound;
        public bool Offline;                    // the ODM said OFFLINE: its numbers may be old
        public double Left, Top, Right, Bottom; // the box, when the heading was found
        public string Problem = "";

        // Good enough to stop trying: the box was found, the meals were read and the ODM was online.
        public bool Good { get { return HeadingFound && MealsKitchen != null && !Offline; } }
        public bool AnyRead { get { return MealsKitchen != null || KitchenMin != null || FohMin != null; } }
        public bool AllRead { get { return MealsKitchen != null && KitchenMin != null && FohMin != null; } }
        public int Count { get { return (MealsKitchen != null ? 1 : 0) + (KitchenMin != null ? 1 : 0) + (FohMin != null ? 1 : 0); } }
    }

    public static class StatsParser
    {
        public const int MaxMeals = 5000, MaxMinutes = 240;

        sealed class Row
        {
            public List<OcrWordBox> Words = new List<OcrWordBox>();
            public double Cy, H;
            public string Text
            {
                get
                {
                    Words.Sort((a, b) => a.X.CompareTo(b.X));
                    var sb = new StringBuilder();
                    foreach (var w in Words) sb.Append(w.Text).Append(' ');
                    return sb.ToString().Trim();
                }
            }
        }

        // Words on the same line of the screen, whatever order the reader gave them in.
        static List<Row> Rows(List<OcrWordBox> words)
        {
            var sorted = new List<OcrWordBox>(words);
            sorted.RemoveAll(w => w == null || string.IsNullOrEmpty(w.Text) || w.H <= 0);
            sorted.Sort((a, b) => a.Cy.CompareTo(b.Cy));
            var rows = new List<Row>();
            foreach (var w in sorted)
            {
                Row hit = null;
                foreach (var r in rows)
                    if (Math.Abs(r.Cy - w.Cy) <= Math.Max(r.H, w.H) * 0.6) { hit = r; break; }
                if (hit == null) { hit = new Row { Cy = w.Cy, H = w.H }; rows.Add(hit); }
                hit.Words.Add(w);
                hit.Cy = (hit.Cy * (hit.Words.Count - 1) + w.Cy) / hit.Words.Count;
                hit.H = Math.Max(hit.H, w.H);
            }
            return rows;
        }

        // A number word, allowing the usual misreads of 0 and 1. Anything else is not a number.
        static int? Number(string token)
        {
            string t = token.Trim().TrimEnd(':', '.', ',', ';').TrimStart('(').TrimEnd(')');
            if (t.Length == 0 || t.Length > 4) return null;
            var sb = new StringBuilder();
            foreach (char c in t)
            {
                if (c >= '0' && c <= '9') sb.Append(c);
                else if (c == 'O' || c == 'o') sb.Append('0');
                else if (c == 'l' || c == 'I' || c == '|') sb.Append('1');
                else return null;
            }
            if (!Regex.IsMatch(t, "[0-9]")) return null; // a bare "O" or "I" is a letter
            int n;
            return int.TryParse(sb.ToString(), out n) ? n : (int?)null;
        }

        // The numbers to the right of a label, left to right.
        static List<int> NumbersAfter(Row row, double labelRight)
        {
            var list = new List<int>();
            var ws = new List<OcrWordBox>(row.Words);
            ws.Sort((a, b) => a.X.CompareTo(b.X));
            foreach (var w in ws)
            {
                if (w.X < labelRight - 1) continue;
                int? n = Number(w.Text);
                if (n != null) list.Add(n.Value);
            }
            return list;
        }

        // Where the label's last word ends, found by the words that make it up.
        static double LabelRight(Row row, string lastWordPattern)
        {
            double right = double.MinValue;
            foreach (var w in row.Words)
                if (Regex.IsMatch(w.Text, lastWordPattern, RegexOptions.IgnoreCase)) right = Math.Max(right, w.Right);
            return right == double.MinValue ? double.MinValue : right;
        }

        static readonly Regex ItemsLabel = new Regex(@"no\W*of\W*items", RegexOptions.IgnoreCase);
        static readonly Regex TimeLabel = new Regex(@"average\W*time", RegexOptions.IgnoreCase);
        static readonly Regex CoversLabel = new Regex(@"no\W*of\W*covers", RegexOptions.IgnoreCase);
        static readonly Regex Heading = new Regex(@"shift\W*stats", RegexOptions.IgnoreCase);

        public static ShiftStats Parse(List<OcrWordBox> words)
        {
            var s = new ShiftStats();
            if (words == null || words.Count == 0) { s.Problem = "No text was read from the picture."; return s; }
            List<Row> rows = Rows(words);

            Row head = null;
            foreach (var r in rows) if (Heading.IsMatch(r.Text)) { head = r; break; }

            // Only rows below the heading (when found) and within a few lines of it.
            Func<Row, bool> inBox = r => head == null || (r.Cy > head.Cy && r.Cy - head.Cy < head.H * 14);
            Row items = null, time = null, covers = null;
            foreach (var r in rows)
            {
                if (!inBox(r)) continue;
                string t = r.Text;
                if (items == null && ItemsLabel.IsMatch(t)) items = r;
                else if (time == null && TimeLabel.IsMatch(t)) time = r;
                else if (covers == null && CoversLabel.IsMatch(t)) covers = r;
            }

            var problems = new List<string>();
            foreach (var w in words)
                if (w != null && string.Equals((w.Text ?? "").Trim(' ', '.', ':', '!'), "OFFLINE", StringComparison.OrdinalIgnoreCase)) { s.Offline = true; break; }
            if (s.Offline) problems.Add("the ODM showed OFFLINE, so these numbers may be old");
            if (items != null)
            {
                List<int> n = NumbersAfter(items, LabelRight(items, @"items"));
                if (n.Count >= 2)
                {
                    if (n[0] <= MaxMeals) s.MealsKitchen = n[0];
                    if (n[1] <= MaxMeals) s.MealsFoh = n[1];
                    // Front of house can be behind the kitchen when the picture is taken, so keep the
                    // kitchen count and say so; a misread shows up here too.
                    if (n[0] != n[1]) problems.Add("the kitchen and front of house meal counts differ (" + n[0] + " and " + n[1] + ")");
                }
                else if (n.Count == 1 && n[0] <= MaxMeals) { s.MealsKitchen = n[0]; problems.Add("only one meal count was read"); }
                else problems.Add("the meal counts were not read");
            }
            else problems.Add("the No. of Items line was not found");

            if (time != null)
            {
                List<int> n = NumbersAfter(time, LabelRight(time, @"time|mins|min\W*\)|\)"));
                if (n.Count >= 1 && n[0] <= MaxMinutes) s.KitchenMin = n[0];
                if (n.Count >= 2 && n[1] <= MaxMinutes) s.FohMin = n[1];
                if (n.Count < 2) problems.Add("the average times were not all read");
            }
            else problems.Add("the Average Time line was not found");

            if (head != null)
            {
                s.HeadingFound = true;
                double l = double.MaxValue, t = double.MaxValue, r = double.MinValue, b = double.MinValue;
                foreach (var row in new[] { head, items, time, covers })
                {
                    if (row == null) continue;
                    foreach (var w in row.Words)
                    {
                        l = Math.Min(l, w.X); t = Math.Min(t, w.Y);
                        r = Math.Max(r, w.Right); b = Math.Max(b, w.Y + w.H);
                    }
                }
                s.Left = l; s.Top = t; s.Right = r; s.Bottom = b;
            }
            if (problems.Count > 0) s.Problem = Capital(string.Join("; ", problems.ToArray())) + ".";
            return s;
        }

        static string Capital(string x) { return x.Length == 0 ? x : char.ToUpperInvariant(x[0]) + x.Substring(1); }

        // "86 meals, kitchen 20 min, front of house 32 min", with "not read" for any gap.
        public static string Words(string meals, string kitchen, string foh)
        {
            return (meals.Length > 0 ? meals + " meals" : "meals not read")
                + ", kitchen " + (kitchen.Length > 0 ? kitchen + " min" : "time not read")
                + ", front of house " + (foh.Length > 0 ? foh + " min" : "time not read");
        }
    }
}
