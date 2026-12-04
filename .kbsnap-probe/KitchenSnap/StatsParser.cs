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
        public OcrWordBox OnlineWord;           // where the ODM's ONLINE word sits: the "<" that opens folded stats is under it
        public bool ItemsFound, TimeFound;
        // Where things sit, for a close-up of one number: the right edge of the E and D columns
        // and the middle and height of the two lines. NaN when not known.
        public double ColE = double.NaN, ColD = double.NaN;
        public double ItemsCy = double.NaN, ItemsH = double.NaN, TimeCy = double.NaN, TimeH = double.NaN;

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
        public static int? NumberOf(string token) { return Number(token); }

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
        static List<KeyValuePair<int, double>> NumbersAfter(Row row, double labelRight)
        {
            var list = new List<KeyValuePair<int, double>>();
            var ws = new List<OcrWordBox>(row.Words);
            ws.Sort((a, b) => a.X.CompareTo(b.X));
            foreach (var w in ws)
            {
                if (w.X < labelRight - 1) continue;
                int? n = Number(w.Text);
                // Right of the label only numbers sit, and Windows reads the ODM's 0 as the letter O
                // (all zeros before service, 5 Dec 2026), so a lone O there is 0.
                if (n == null && Regex.IsMatch((w.Text ?? "").Trim().TrimEnd(':', '.', ','), "^[Oo]$")) n = 0;
                if (n != null) list.Add(new KeyValuePair<int, double>(n.Value, w.Right));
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

            foreach (var w in words)
                if (w != null && string.Equals((w.Text ?? "").Trim(' ', '.', ':', '!'), "OFFLINE", StringComparison.OrdinalIgnoreCase)) { s.Offline = true; break; }

            foreach (var w in words)
                if (w != null && string.Equals((w.Text ?? "").Trim(' ', '.', ':', '!', '\u2022', '\u25CF'), "ONLINE", StringComparison.OrdinalIgnoreCase)) { s.OnlineWord = w; break; }

            var itemNums = items != null ? NumbersAfter(items, LabelRight(items, @"items")) : null;
            var timeNums = time != null ? NumbersAfter(time, LabelRight(time, @"time|mins|min\W*\)|\)")) : null;
            if (items != null) { s.ItemsFound = true; s.ItemsCy = items.Cy; s.ItemsH = items.H; }
            if (time != null) { s.TimeFound = true; s.TimeCy = time.Cy; s.TimeH = time.H; }

            // The columns: the E and D heading letters, else a line where both numbers were read.
            foreach (var r in rows)
            {
                if (!inBox(r) || (items != null && r.Cy >= items.Cy)) continue;
                foreach (var w in r.Words)
                {
                    string t = (w.Text ?? "").Trim();
                    if (t == "E") s.ColE = w.Right;
                    else if (t == "D") s.ColD = w.Right;
                }
            }
            if (double.IsNaN(s.ColE) || double.IsNaN(s.ColD) || s.ColD <= s.ColE)
            {
                s.ColE = double.NaN; s.ColD = double.NaN;
                foreach (var n in new[] { itemNums, timeNums })
                    if (n != null && n.Count == 2) { s.ColE = n[0].Value; s.ColD = n[1].Value; break; }
            }

            int? ne, nd;
            if (Split(itemNums, s, true, out ne, out nd))
            {
                if (ne != null && ne.Value <= MaxMeals) s.MealsKitchen = ne;
                if (nd != null && nd.Value <= MaxMeals) s.MealsFoh = nd;
            }
            if (Split(timeNums, s, false, out ne, out nd))
            {
                if (ne != null && ne.Value <= MaxMinutes) s.KitchenMin = ne;
                if (nd != null && nd.Value <= MaxMinutes) s.FohMin = nd;
            }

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
            Describe(s);
            return s;
        }

        // The two numbers of a line, E then D. Two or more read: the first two. One read: its column
        // by where it sits; with no columns known, a lone meal count counts as the kitchen's (the two
        // are nearly always the same) and a lone time is left out rather than guessed.
        static bool Split(List<KeyValuePair<int, double>> n, ShiftStats s, bool meals, out int? e, out int? d)
        {
            e = null; d = null;
            if (n == null || n.Count == 0) return false;
            if (n.Count >= 2) { e = n[0].Key; d = n[1].Key; return true; }
            double right = n[0].Value;
            if (!double.IsNaN(s.ColE) && !double.IsNaN(s.ColD))
            {
                if (Math.Abs(right - s.ColE) <= Math.Abs(right - s.ColD)) e = n[0].Key; else d = n[0].Key;
                return true;
            }
            if (meals) { e = n[0].Key; return true; }
            return false;
        }

        // The problem line, from what was read. Run again after reads are put together.
        public static void Describe(ShiftStats s)
        {
            var problems = new List<string>();
            if (s.Offline) problems.Add("the ODM showed OFFLINE, so these numbers may be old");
            if (!s.ItemsFound) problems.Add("the No. of Items line was not found");
            else if (s.MealsKitchen != null && s.MealsFoh != null)
            {
                // Front of house can be behind the kitchen when the picture is taken, so keep the
                // kitchen count and say so; a misread shows up here too.
                if (s.MealsKitchen != s.MealsFoh) problems.Add("the kitchen and front of house meal counts differ (" + s.MealsKitchen + " and " + s.MealsFoh + ")");
            }
            else if (s.MealsKitchen != null || s.MealsFoh != null) problems.Add("only one meal count was read");
            else problems.Add("the meal counts were not read");
            if (!s.TimeFound) problems.Add("the Average Time line was not found");
            else if (s.KitchenMin == null || s.FohMin == null) problems.Add("the average times were not all read");
            s.Problem = problems.Count > 0 ? Capital(string.Join("; ", problems.ToArray())) + "." : "";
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
