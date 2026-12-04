using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace KitchenSnapApp
{
    // covers.csv on the kitchen PC: one row per day, opened in Excel. Pure text logic here; the file part is CoversLog.
    public static class CoversCsv
    {
        public static readonly string[] Columns = {
            "Date", "Day", "Lunch meals", "Lunch kitchen min", "Lunch front of house min", "Lunch picture at",
            "Dinner meals", "Dinner kitchen min", "Dinner front of house min", "Dinner picture at",
            "Meals for the day", "Email sent at", "Notes"
        };

        public static string Header { get { return Line(Columns); } }

        static string Cell(string v)
        {
            v = (v ?? "").Replace("\r", " ").Replace("\n", " ");
            // A cell starting with = + - @ would run as a formula in Excel: keep it text.
            if (v.Length > 0 && "=+-@".IndexOf(v[0]) >= 0) v = "'" + v;
            return v.IndexOfAny(new[] { ',', '"' }) >= 0 ? "\"" + v.Replace("\"", "\"\"") + "\"" : v;
        }

        public static string Line(IList<string> cells)
        {
            var sb = new StringBuilder();
            for (int i = 0; i < cells.Count; i++) { if (i > 0) sb.Append(','); sb.Append(Cell(cells[i])); }
            return sb.ToString();
        }

        public static List<string> Split(string line)
        {
            var cells = new List<string>();
            var sb = new StringBuilder();
            bool quoted = false;
            for (int i = 0; i < line.Length; i++)
            {
                char c = line[i];
                if (quoted)
                {
                    if (c == '"' && i + 1 < line.Length && line[i + 1] == '"') { sb.Append('"'); i++; }
                    else if (c == '"') quoted = false;
                    else sb.Append(c);
                }
                else if (c == '"') quoted = true;
                else if (c == ',') { cells.Add(sb.ToString()); sb.Length = 0; }
                else sb.Append(c);
            }
            cells.Add(sb.ToString());
            while (cells.Count < Columns.Length) cells.Add("");
            return cells;
        }

        // Sets the given columns of the row for a date, adding the row (in date order) if there is none.
        // Columns not given keep what they had. "Day" and "Meals for the day" are worked out.
        public static List<string> Upsert(List<string> lines, DateTime day, IDictionary<string, string> values)
        {
            var data = new List<string>();
            foreach (string l in lines)
            {
                string t = l.TrimStart('\uFEFF');
                if (t.Trim().Length == 0 || t == Header) continue;
                data.Add(t);
            }
            string key = day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            int at = data.FindIndex(l => Split(l)[0] == key);
            List<string> row = at >= 0 ? Split(data[at]) : new List<string>(new string[Columns.Length]);
            for (int i = 0; i < row.Count; i++) if (row[i] == null) row[i] = "";
            row[0] = key;
            row[1] = day.ToString("ddd", CultureInfo.InvariantCulture);
            foreach (var kv in values)
            {
                int i = Array.IndexOf(Columns, kv.Key);
                if (i >= 0) row[i] = kv.Value ?? "";
            }
            int l1, l2;
            row[10] = int.TryParse(row[2], out l1) && int.TryParse(row[6], out l2) ? (l1 + l2).ToString() : "";
            string line = Line(row);
            if (at >= 0) data[at] = line;
            else
            {
                int pos = data.FindIndex(l => string.CompareOrdinal(Split(l)[0], key) > 0);
                if (pos < 0) data.Add(line); else data.Insert(pos, line);
            }
            data.Insert(0, Header);
            return data;
        }

        public static Dictionary<string, string> FromRecord(string kind, CaptureRecord r)
        {
            string p = kind == "lunch" ? "Lunch " : "Dinner ";
            return new Dictionary<string, string>
            {
                { p + "meals", r.Meals }, { p + "kitchen min", r.KitchenMin }, { p + "front of house min", r.FohMin }, { p + "picture at", r.TimeText }
            };
        }
    }
}
