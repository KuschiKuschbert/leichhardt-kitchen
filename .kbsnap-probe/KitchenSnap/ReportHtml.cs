using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

namespace KitchenSnapApp
{
    public class CaptureRecord
    {
        public string ServiceLabel = "";
        public string ImagePath = "";
        public string DateText = "";
        public string TimeText = "";
        public string WindowTitle = "";
        public string ItemCountText = "";
        public string Note = "";
        public string Meals = "";        // kitchen column E, empty when not read
        public string KitchenMin = "";
        public string FohMin = "";       // front of house, column D
        public string StatsProblem = ""; // why a number was not read
        public bool StatsOk;              // the stats box was found and read, with the ODM online

        public string StatsWords() { return StatsParser.Words(Meals, KitchenMin, FohMin); }
        public bool AnyNumber { get { return Meals.Length > 0 || KitchenMin.Length > 0 || FohMin.Length > 0; } }
        public bool AllRead { get { return Meals.Length > 0 && KitchenMin.Length > 0 && FohMin.Length > 0; } }
    }

    public sealed class ReportSection
    {
        public string Title = "";      // "#..." is a day heading in a late report
        public CaptureRecord Record;   // null when there is no picture
        public string Missing = "";    // why there is no picture
    }

    // The email body: the 1.0 look (heading, date, one card per service with its picture), with the
    // numbers read from the picture under it. Pure, so it can be previewed and tested anywhere.
    public static class ReportHtml
    {
        public static string Esc(string text)
        {
            if (string.IsNullOrEmpty(text)) return "";
            return text.Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;").Replace("\"", "&quot;").Replace("'", "&#39;");
        }

        public static bool HasPicture(ReportSection s)
        {
            return !s.Title.StartsWith("#") && s.Record != null && File.Exists(s.Record.ImagePath);
        }

        static string Cell(string label, string value, bool last)
        {
            return "<td style='padding:6px 10px;" + (last ? "" : "border-right:1px solid #e2e8f0;") + "'>"
                + "<div style='font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.04em;'>" + label + "</div>"
                + "<div style='font-size:18px;font-weight:bold;color:" + (value.Length > 0 ? "#0f172a" : "#94a3b8") + ";'>"
                + (value.Length > 0 ? value : "not read") + "</div></td>";
        }

        static string Section(CaptureRecord rec, string contentId)
        {
            var sb = new StringBuilder();
            sb.Append("<div style='margin-bottom:24px;padding:12px;border:1px solid #d0d7de;border-radius:6px;background:#f8fafc;max-width:520px;'>");
            sb.Append("<div style='font-size:16px;font-weight:bold;color:#0f172a;margin-bottom:8px;'>").Append(Esc(rec.ServiceLabel)).Append("</div>");
            sb.Append("<div><img src='cid:").Append(contentId).Append("' style='max-width:100%;height:auto;border:1px solid #cbd5e1;' /></div>");
            sb.Append("<div style='margin-top:8px;font-size:13px;color:#334155;line-height:1.5;'>");
            sb.Append("<strong>Date:</strong> ").Append(Esc(rec.DateText)).Append(" &nbsp;|&nbsp; ");
            sb.Append("<strong>Time:</strong> ").Append(Esc(rec.TimeText)).Append("</div>");
            sb.Append("<div style='margin-top:8px;font-size:12px;color:#64748b;'>Read from the picture above by KBSnap:</div>");
            sb.Append("<table cellpadding='0' cellspacing='0' style='margin-top:4px;border:1px solid #e2e8f0;border-radius:6px;background:#ffffff;border-collapse:separate;'><tr>");
            sb.Append(Cell("Meals", Esc(rec.Meals), false));
            sb.Append(Cell("Kitchen time", rec.KitchenMin.Length > 0 ? Esc(rec.KitchenMin) + " min" : "", false));
            sb.Append(Cell("Front of house time", rec.FohMin.Length > 0 ? Esc(rec.FohMin) + " min" : "", true));
            sb.Append("</tr></table>");
            if (!string.IsNullOrWhiteSpace(rec.StatsProblem))
                sb.Append("<div style='margin-top:6px;font-size:12px;color:#64748b;'>").Append(Esc(rec.StatsProblem)).Append(" Check the picture.</div>");
            if (!string.IsNullOrWhiteSpace(rec.Note))
                sb.Append("<div style='margin-top:6px;font-size:12px;color:#b45309;'>").Append(Esc(rec.Note)).Append("</div>");
            sb.Append("</div>");
            return sb.ToString();
        }

        static string Missing(string title, string why)
        {
            return "<div style='margin-bottom:20px;padding:10px;border:1px dashed #f59e0b;color:#92400e;max-width:520px;'><strong>"
                + Esc(title) + ":</strong> " + Esc(why) + "</div>";
        }

        // Pictures get content ids img1, img2... in section order, matching HasPicture.
        public static string Build(string heading, List<ReportSection> sections, string footerNote, string dataLine, string version, string machine)
        {
            var html = new StringBuilder();
            html.Append("<html><body style='font-family:Segoe UI,Arial,sans-serif;color:#1e293b;'>");
            html.Append("<h2 style='margin-bottom:4px;'>Daily Kitchen Cover Report</h2>");
            html.Append("<p style='margin-top:0;color:#475569;font-size:13px;'>").Append(Esc(heading)).Append("</p>");
            int n = 0;
            foreach (ReportSection s in sections)
            {
                if (s.Title.StartsWith("#")) { html.Append("<h3 style='margin:18px 0 8px;'>").Append(Esc(s.Title.Substring(1))).Append("</h3>"); continue; }
                if (HasPicture(s)) html.Append(Section(s.Record, "img" + (++n)));
                else html.Append(Missing(s.Title, s.Missing));
            }
            if (!string.IsNullOrEmpty(dataLine))
                html.Append("<p style='margin-top:24px;color:#94a3b8;font-size:11px;font-family:Consolas,monospace;'>").Append(Esc(dataLine)).Append("</p>");
            html.Append("<p style='margin-top:8px;color:#94a3b8;font-size:11px;'>KBSnap ").Append(Esc(version)).Append(" on ").Append(Esc(machine));
            if (!string.IsNullOrEmpty(footerNote)) html.Append(". ").Append(Esc(footerNote));
            html.Append("</p></body></html>");
            return html.ToString();
        }

        // "Date: 2026-12-01. 312 meals today (lunch 86, dinner 226)." Kitchen numbers only, never a guessed total.
        public static string DayHeading(string day, CaptureRecord lunch, CaptureRecord dinner)
        {
            string h = "Date: " + day + ".";
            bool l = lunch != null && lunch.Meals.Length > 0, d = dinner != null && dinner.Meals.Length > 0;
            int a, b;
            if (l && d && int.TryParse(lunch.Meals, out a) && int.TryParse(dinner.Meals, out b))
                h += " " + (a + b) + " meals today (lunch " + a + ", dinner " + b + ").";
            else if (l || d)
                h += " Meals: lunch " + (l ? lunch.Meals : "not read") + ", dinner " + (d ? dinner.Meals : "not read") + ".";
            return h;
        }
    }
}
