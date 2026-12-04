using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;

namespace KitchenSnapApp
{
    // Small key=value files in %LOCALAPPDATA%\KitchenSnap. Everything survives a restart.
    public static class Store
    {
        static readonly object Gate = new object();

        public static string Day(DateTime d) { return d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture); }

        public static DateTime? ParseDay(string s)
        {
            DateTime d;
            if (DateTime.TryParseExact((s ?? "").Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out d)) return d;
            return null;
        }

        public static Dictionary<string, string> ReadKv(string path)
        {
            var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            lock (Gate)
            {
                try
                {
                    if (!File.Exists(path)) return map;
                    foreach (string raw in File.ReadAllLines(path, Encoding.UTF8))
                    {
                        string line = raw.Trim();
                        if (line.Length == 0 || line.StartsWith("#")) continue;
                        int i = line.IndexOf('=');
                        if (i > 0) map[line.Substring(0, i).Trim()] = line.Substring(i + 1).Trim();
                    }
                }
                catch (Exception ex) { Log.Write("Could not read " + Path.GetFileName(path) + ": " + ex.Message); }
            }
            return map;
        }

        public static void WriteKv(string path, Dictionary<string, string> map)
        {
            lock (Gate)
            {
                var lines = new List<string>();
                foreach (var kv in map) lines.Add(kv.Key + "=" + OneLine(kv.Value));
                string tmp = path + ".tmp";
                File.WriteAllLines(tmp, lines.ToArray(), Encoding.UTF8);
                if (File.Exists(path)) File.Delete(path);
                File.Move(tmp, path);
            }
        }

        public static string Stamp(DateTime t) { return t.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture); }

        public static DateTime? ParseStamp(string s)
        {
            DateTime d;
            if (DateTime.TryParseExact((s ?? "").Trim(), "yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out d)) return d;
            return null;
        }

        public static string OneLine(string s) { return (s ?? "").Replace("\r", " ").Replace("\n", " ").Trim(); }

        // ---- state.ini: what was sent and when ----
        static string StatePath { get { return Path.Combine(AppConfig.GetAppDataDir(), "state.ini"); } }

        public static string GetState(string key)
        {
            string v;
            return ReadKv(StatePath).TryGetValue(key, out v) ? v : "";
        }

        public static void SetState(string key, string value)
        {
            lock (Gate)
            {
                var map = ReadKv(StatePath);
                map[key] = value ?? "";
                WriteKv(StatePath, map);
            }
        }

        // ---- pending/<kind>_<day>.png and .txt: screenshots waiting to be emailed ----
        public static string ImagePath(string kind, DateTime day) { return Path.Combine(AppConfig.GetPendingDir(), kind + "_" + Day(day) + ".png"); }
        static string RecordPath(string kind, DateTime day) { return Path.Combine(AppConfig.GetPendingDir(), kind + "_" + Day(day) + ".txt"); }
        static string NotesPath(DateTime day) { return Path.Combine(AppConfig.GetPendingDir(), "notes_" + Day(day) + ".txt"); }

        public static void SaveRecord(string kind, DateTime day, CaptureRecord r)
        {
            var map = new Dictionary<string, string>();
            map["ServiceLabel"] = r.ServiceLabel;
            map["ImagePath"] = r.ImagePath;
            map["DateText"] = r.DateText;
            map["TimeText"] = r.TimeText;
            map["WindowTitle"] = r.WindowTitle;
            map["ItemCountText"] = r.ItemCountText;
            map["Note"] = r.Note;
            map["Meals"] = r.Meals;
            map["KitchenMin"] = r.KitchenMin;
            map["FohMin"] = r.FohMin;
            map["StatsProblem"] = r.StatsProblem;
            map["StatsOk"] = r.StatsOk ? "true" : "false";
            WriteKv(RecordPath(kind, day), map);
        }

        public static CaptureRecord LoadRecord(string kind, DateTime day)
        {
            string path = RecordPath(kind, day);
            if (!File.Exists(path)) return null;
            var m = ReadKv(path);
            var r = new CaptureRecord();
            string v;
            if (m.TryGetValue("ServiceLabel", out v)) r.ServiceLabel = v;
            if (m.TryGetValue("ImagePath", out v)) r.ImagePath = v;
            if (m.TryGetValue("DateText", out v)) r.DateText = v;
            if (m.TryGetValue("TimeText", out v)) r.TimeText = v;
            if (m.TryGetValue("WindowTitle", out v)) r.WindowTitle = v;
            if (m.TryGetValue("ItemCountText", out v)) r.ItemCountText = v;
            if (m.TryGetValue("Note", out v)) r.Note = v;
            if (m.TryGetValue("Meals", out v)) r.Meals = v;
            if (m.TryGetValue("KitchenMin", out v)) r.KitchenMin = v;
            if (m.TryGetValue("FohMin", out v)) r.FohMin = v;
            if (m.TryGetValue("StatsProblem", out v)) r.StatsProblem = v;
            if (m.TryGetValue("StatsOk", out v)) r.StatsOk = v == "true";
            if (string.IsNullOrEmpty(r.ImagePath) || !File.Exists(r.ImagePath)) return null;
            return r;
        }

        // The last problem for lunch or dinner on a day, shown in the email when there is no picture.
        public static void SetNote(DateTime day, string kind, string text)
        {
            lock (Gate)
            {
                var map = ReadKv(NotesPath(day));
                map[kind] = text ?? "";
                WriteKv(NotesPath(day), map);
            }
        }

        public static string GetNote(DateTime day, string kind)
        {
            string v;
            return ReadKv(NotesPath(day)).TryGetValue(kind, out v) ? v : "";
        }

        public static void ClearDay(DateTime day)
        {
            foreach (string kind in new[] { "lunch", "dinner" })
            {
                TryDelete(ImagePath(kind, day));
                TryDelete(RecordPath(kind, day));
            }
            TryDelete(NotesPath(day));
        }

        // Old files from days long gone.
        public static void TidyPending(DateTime today)
        {
            try
            {
                foreach (string f in Directory.GetFiles(AppConfig.GetPendingDir()))
                {
                    string name = Path.GetFileNameWithoutExtension(f);
                    int i = name.LastIndexOf('_');
                    DateTime? d = i > 0 ? ParseDay(name.Substring(i + 1)) : null;
                    if (d == null || d.Value < today.Date.AddDays(-(Schedule.MaxMissedDays + 7))) TryDelete(f);
                }
            }
            catch { }
        }

        public static void TryDelete(string path)
        {
            try { if (File.Exists(path)) File.Delete(path); } catch { }
        }
    }

    // covers.csv next to config.ini: the day's numbers on the kitchen PC, one row per day. When Excel has the
    // file open Windows locks it, so a row that cannot be written waits and is written on the next try.
    public static class CoversLog
    {
        static readonly object Gate = new object();
        static readonly List<KeyValuePair<DateTime, Dictionary<string, string>>> Pending = new List<KeyValuePair<DateTime, Dictionary<string, string>>>();
        static bool _warned;

        public static string PathName { get { return Path.Combine(AppConfig.GetAppDataDir(), "covers.csv"); } }

        public static void Note(DateTime day, IDictionary<string, string> values)
        {
            lock (Gate) Pending.Add(new KeyValuePair<DateTime, Dictionary<string, string>>(day.Date, new Dictionary<string, string>(values)));
            Flush();
        }

        public static void Flush()
        {
            lock (Gate)
            {
                if (Pending.Count == 0) return;
                try
                {
                    var lines = File.Exists(PathName) ? new List<string>(File.ReadAllLines(PathName, Encoding.UTF8)) : new List<string>();
                    foreach (var p in Pending) lines = CoversCsv.Upsert(lines, p.Key, p.Value);
                    File.WriteAllText(PathName, string.Join("\r\n", lines.ToArray()) + "\r\n", new UTF8Encoding(true)); // a BOM, so Excel reads it as UTF-8
                    Pending.Clear();
                    _warned = false;
                }
                catch (Exception ex)
                {
                    if (!_warned) Log.Write("covers.csv could not be written (it may be open in Excel). Trying again in a few minutes: " + ex.Message);
                    _warned = true;
                }
            }
        }

        public static void EnsureExists()
        {
            lock (Gate)
            {
                try { if (!File.Exists(PathName)) File.WriteAllText(PathName, CoversCsv.Header + "\r\n", new UTF8Encoding(true)); } catch { }
            }
        }
    }

    // log.txt next to config.ini: what happened and why, for the next time something goes wrong.
    public static class Log
    {
        static readonly object Gate = new object();
        public static string PathName { get { return System.IO.Path.Combine(AppConfig.GetAppDataDir(), "log.txt"); } }

        public static void Write(string message)
        {
            lock (Gate)
            {
                try
                {
                    string p = PathName;
                    if (File.Exists(p) && new FileInfo(p).Length > 512 * 1024)
                    {
                        string old = System.IO.Path.Combine(AppConfig.GetAppDataDir(), "log.old.txt");
                        if (File.Exists(old)) File.Delete(old);
                        File.Move(p, old);
                    }
                    File.AppendAllText(p, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture) + "  " + Store.OneLine(message) + Environment.NewLine, Encoding.UTF8);
                }
                catch { }
            }
        }
    }
}
