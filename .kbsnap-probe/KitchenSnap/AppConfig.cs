using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

namespace KitchenSnapApp
{
    // config.ini, same file and keys as version 1.0, so settings carry over.
    public class AppConfig
    {
        public string RecipientEmail = "";
        public string WindowKeyword = "kitchen odm";
        public string Time1 = "15:45";
        public string Time2 = "21:15";
        public string LunchEnd = "16:00";   // the ODM changes from the lunch to the dinner shift
        public bool AutoStart = true;
        public bool CropStatsBox = true;
        public bool OpenFoldedStats = true; // tap the ODM's "<" once when the stats are folded away (OpenFoldedStats=false in the settings file turns it off)
        public string OpenIfClosed = ""; // optional: the ODM web address or program, opened when its window is not there

        public bool IsConfigured()
        {
            return !string.IsNullOrWhiteSpace(RecipientEmail) && RecipientEmail.Contains("@") && !string.IsNullOrWhiteSpace(WindowKeyword);
        }

        public int LunchMinute { get { int m; return Schedule.TryParseTime(Time1, out m) ? m : 15 * 60 + 45; } }
        public int LunchEndMinute { get { int m; return Schedule.TryParseTime(LunchEnd, out m) ? m : 16 * 60; } }
        public int DinnerMinute { get { int m; return Schedule.TryParseTime(Time2, out m) ? m : 21 * 60 + 15; } }

        public static string GetAppDataDir()
        {
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "KitchenSnap");
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            return dir;
        }

        public static string GetPendingDir()
        {
            string dir = Path.Combine(GetAppDataDir(), "pending");
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            return dir;
        }

        static string GetConfigPath() { return Path.Combine(GetAppDataDir(), "config.ini"); }

        public static AppConfig Load()
        {
            var c = new AppConfig();
            string path = GetConfigPath();
            if (!File.Exists(path)) return c;
            try
            {
                foreach (string raw in File.ReadAllLines(path, Encoding.UTF8))
                {
                    string line = raw.Trim();
                    if (line.Length == 0 || line.StartsWith("#")) continue;
                    int i = line.IndexOf('=');
                    if (i <= 0) continue;
                    string k = line.Substring(0, i).Trim();
                    string v = line.Substring(i + 1).Trim();
                    if (k == "RecipientEmail") c.RecipientEmail = v;
                    else if (k == "WindowKeyword" && v.Length > 0) c.WindowKeyword = v;
                    else if (k == "Time1" && v.Length > 0) c.Time1 = v;
                    else if (k == "Time2" && v.Length > 0) c.Time2 = v;
                    else if (k == "LunchEnd" && v.Length > 0) c.LunchEnd = v;
                    else if (k == "AutoStart") c.AutoStart = string.Equals(v, "true", StringComparison.OrdinalIgnoreCase);
                    else if (k == "OpenIfClosed") c.OpenIfClosed = v;
                    else if (k == "OpenFoldedStats") c.OpenFoldedStats = !string.Equals(v, "false", StringComparison.OrdinalIgnoreCase);
                    else if (k == "CropStatsBox") c.CropStatsBox = string.Equals(v, "true", StringComparison.OrdinalIgnoreCase);
                }
            }
            catch (Exception ex) { Log.Write("Could not read config.ini: " + ex.Message); }
            int l = c.LunchMinute, e = c.LunchEndMinute, d = c.DinnerMinute;
            if (e <= l || e > d)
            {
                // Settings from 1.0, or a late lunch: keep a 5 minute window after the lunch time so lunch is never skipped.
                int fixedEnd = Math.Min(l + 5, d);
                Log.Write("Lunch shift ends " + c.LunchEnd + " did not fit lunch " + c.Time1 + " and dinner " + c.Time2 + ". Using " + Schedule.Hhmm(fixedEnd) + ". Check it in Settings.");
                c.LunchEnd = Schedule.Hhmm(fixedEnd);
            }
            return c;
        }

        public void Save(bool applyStartUp = true)
        {
            var lines = new List<string>();
            lines.Add("RecipientEmail=" + RecipientEmail);
            lines.Add("WindowKeyword=" + WindowKeyword);
            lines.Add("Time1=" + Time1);
            lines.Add("Time2=" + Time2);
            lines.Add("LunchEnd=" + LunchEnd);
            lines.Add("AutoStart=" + (AutoStart ? "true" : "false"));
            lines.Add("CropStatsBox=" + (CropStatsBox ? "true" : "false"));
            lines.Add("OpenFoldedStats=" + (OpenFoldedStats ? "true" : "false"));
            lines.Add("OpenIfClosed=" + Store.OneLine(OpenIfClosed));
            File.WriteAllLines(GetConfigPath(), lines.ToArray(), Encoding.UTF8);
            if (applyStartUp) Installer.ApplyAutoStart(AutoStart);
        }

        public AppConfig Clone()
        {
            return (AppConfig)MemberwiseClone();
        }
    }
}
