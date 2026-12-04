using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace KitchenSnapApp
{
    public class CaptureException : Exception
    {
        public CaptureException(string message) : base(message) { }
    }

    public static class WindowCaptureMailer
    {
        struct RECT { public int Left, Top, Right, Bottom; }
        delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        // Filled in by build.sh from the private build settings; never committed.
        const string SenderEmail = "__SENDER_EMAIL__";
        const string AppPassword = "__APP_PASSWORD__";
        const string SmtpServer = "smtp.gmail.com";
        const int SmtpPort = 587;
        const int SW_MINIMIZE = 6, SW_RESTORE = 9;

        [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc f, IntPtr l);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
        [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
        [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
        [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
        [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
        [DllImport("kernel32.dll")] static extern uint SetThreadExecutionState(uint flags);

        static float GetWindowDpiScale(IntPtr hwnd)
        {
            try
            {
                using (Graphics g = Graphics.FromHwnd(hwnd))
                    if (g.DpiX > 0f) return g.DpiX / 96f;
            }
            catch { }
            return 1f;
        }

        // Unchanged from version 1.0: finds the white Shift Stats box in the top right.
        static Rectangle FindStatsCropRegion(Bitmap bmp, float scale)
        {
            int width = bmp.Width, height = bmp.Height;
            int x0 = Math.Max(0, width - (int)(560f * scale));
            int x1 = Math.Max(x0 + 1, width - (int)(4f * scale));
            int y0 = Math.Min(height - 1, (int)(55f * scale));
            int y1 = Math.Min(height, (int)(420f * scale));
            int minX = int.MaxValue, minY = int.MaxValue, maxX = int.MinValue, maxY = int.MinValue;
            for (int y = y0; y < y1; y += 2)
                for (int x = x0; x < x1; x += 2)
                {
                    Color c = bmp.GetPixel(x, y);
                    if (c.R >= 248 && c.G >= 248 && c.B >= 248)
                    {
                        if (x < minX) minX = x;
                        if (y < minY) minY = y;
                        if (x > maxX) maxX = x;
                        if (y > maxY) maxY = y;
                    }
                }
            if (minX < maxX && maxX - minX >= (int)(130f * scale) && maxY - minY >= (int)(65f * scale))
            {
                int pad = (int)(16f * scale);
                int l = Math.Max(0, minX - pad), t = Math.Max(0, minY - pad);
                int r = Math.Min(width, maxX + pad), b = Math.Min(height, maxY + pad);
                return new Rectangle(l, t, r - l, b - t);
            }
            int w = Math.Min(width, (int)(450f * scale));
            int hgt = Math.Min(height, (int)(320f * scale));
            return new Rectangle(width - w, 0, w, hgt);
        }

        // Reads one area of the screenshot, enlarged so small text reads well, and gives positions back
        // in screenshot pixels.
        static ShiftStats ReadArea(Bitmap src, Rectangle area, int factor)
        {
            int max = StatsOcrHelper.MaxImageDimension();
            factor = Math.Max(1, Math.Min(factor, max / Math.Max(1, Math.Max(area.Width, area.Height))));
            byte[] png;
            using (var big = new Bitmap(area.Width * factor, area.Height * factor))
            {
                using (Graphics g = Graphics.FromImage(big))
                {
                    g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
                    g.DrawImage(src, new Rectangle(0, 0, big.Width, big.Height), area, GraphicsUnit.Pixel);
                }
                using (var ms = new MemoryStream()) { big.Save(ms, ImageFormat.Png); png = ms.ToArray(); }
            }
            {
                List<OcrWordBox> words = StatsOcrHelper.ReadWords(png);
                foreach (OcrWordBox w in words)
                {
                    w.X = area.X + w.X / factor; w.Y = area.Y + w.Y / factor;
                    w.W /= factor; w.H /= factor;
                }
                return StatsParser.Parse(words);
            }
        }

        // The whole light box the words sit in, with a thin border of the screen around it.
        static Rectangle Padded(ShiftStats s, Bitmap bmp, float scale)
        {
            var seed = new BoxFinder.Box((int)s.Left, (int)s.Top, (int)Math.Ceiling(s.Right), (int)Math.Ceiling(s.Bottom));
            Func<int, int, bool> light = (x, y) => { Color c = bmp.GetPixel(x, y); return c.R >= 240 && c.G >= 240 && c.B >= 240; };
            BoxFinder.Box g;
            try { g = BoxFinder.Grow(bmp.Width, bmp.Height, light, seed, Math.Max(4, (int)(6 * scale))); }
            catch { int p = (int)(12 * scale); g = new BoxFinder.Box(Math.Max(0, seed.Left - p), Math.Max(0, seed.Top - p), Math.Min(bmp.Width, seed.Right + p), Math.Min(bmp.Height, seed.Bottom + p)); }
            return new Rectangle(g.Left, g.Top, Math.Max(1, g.Width), Math.Max(1, g.Height));
        }

        // Finds the Current Shift Stats box by its words, wherever it is on the screen and whatever the
        // screen's size or orientation, then reads it again close up if a number was missed. Falls back
        // to the 1.0 white-box search when the heading is not found. Never throws: a problem is kept as words.
        static ShiftStats ReadStats(Bitmap bmp, float scale, out Rectangle box)
        {
            box = FindStatsCropRegion(bmp, scale);
            ShiftStats best = null;
            string failed = "";
            ShiftStats whole = null;
            try { whole = ReadArea(bmp, new Rectangle(0, 0, bmp.Width, bmp.Height), 3); }
            catch (Exception ex) { failed = ex.Message; Log.Write("Reading the whole window failed: " + ex.Message); }
            best = whole;
            Rectangle near = whole != null && whole.HeadingFound ? Padded(whole, bmp, scale) : box;
            if (whole != null && whole.HeadingFound) box = near;
            if (whole == null || !whole.AllRead)
            {
                // Close up: the box found by its words, or the 1.0 white-box area.
                try
                {
                    ShiftStats close = ReadArea(bmp, near, 4);
                    if (best == null || close.Count > best.Count || (!best.HeadingFound && close.HeadingFound)) best = close;
                    if ((whole == null || !whole.HeadingFound) && close.HeadingFound) box = Padded(close, bmp, scale);
                }
                catch (Exception ex) { if (failed.Length == 0) failed = ex.Message; Log.Write("Reading the stats box failed: " + ex.Message); }
            }
            if (best == null) best = new ShiftStats { Problem = "The numbers were not read: " + failed };
            if (whole != null && whole.Offline && !best.Offline)
            {
                best.Offline = true; // the close-up crop leaves out the ODM's top bar
                best.Problem = (best.Problem.Length > 0 ? best.Problem.TrimEnd('.') + "; t" : "T") + "he ODM showed OFFLINE, so these numbers may be old.";
            }
            return best;
        }

        // A silent look at the meal count for the reset watch: never opens, restores or brings the ODM forward.
        public static int? QuietMeals(AppConfig cfg)
        {
            string title;
            IntPtr hwnd = FindTarget(cfg.WindowKeyword, out title);
            RECT r;
            if (hwnd == IntPtr.Zero || IsIconic(hwnd) || !GetWindowRect(hwnd, out r) || r.Right - r.Left <= 0 || r.Bottom - r.Top <= 0) return null;
            using (var bmp = new Bitmap(r.Right - r.Left, r.Bottom - r.Top))
            {
                using (Graphics g = Graphics.FromImage(bmp))
                {
                    IntPtr hdc = g.GetHdc();
                    bool ok = PrintWindow(hwnd, hdc, 2u);
                    g.ReleaseHdc(hdc);
                    if (!ok) return null;
                }
                if (LooksBlank(bmp)) return null;
                Rectangle box;
                ShiftStats s = ReadStats(bmp, GetWindowDpiScale(hwnd), out box);
                return s.Good && s.MealsFoh == s.MealsKitchen ? s.MealsKitchen : null; // both columns must agree
            }
        }

        public const int OpenWaitSeconds = 60;
        static DateTime _lastOpened = DateTime.MinValue; // open the ODM at most once every 10 minutes

        // Turns the monitor on if it went to standby (it does not unlock a locked screen).
        static void WakeDisplay()
        {
            try { SetThreadExecutionState(0x00000002u | 0x00000001u); } catch { } // display and system required, once
        }

        // Opens the ODM (a web address or a program) and waits for its window to appear.
        static IntPtr OpenAndWait(AppConfig cfg, out string title)
        {
            title = "";
            string what = cfg.OpenIfClosed.Trim();
            try
            {
                Log.Write("The ODM window was not open. Opening " + what);
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(what) { UseShellExecute = true });
            }
            catch (Exception ex)
            {
                Log.Write("Could not open " + what + ": " + ex.Message);
                return IntPtr.Zero;
            }
            for (int waited = 0; waited < OpenWaitSeconds; waited += 3)
            {
                Thread.Sleep(3000);
                IntPtr h = FindTarget(cfg.WindowKeyword, out title);
                if (h != IntPtr.Zero)
                {
                    Thread.Sleep(5000); // let the page fill in before the picture
                    return h;
                }
            }
            return IntPtr.Zero;
        }

        // Brings the window to the front, copies it from the screen, then puts back whatever was in front.
        static bool CopyFromFront(IntPtr hwnd, Bitmap bmp, ref RECT r)
        {
            IntPtr before = GetForegroundWindow();
            try
            {
                keybd_event(0x12, 0, 0, UIntPtr.Zero); // a tap of Alt lets a background program bring a window forward
                keybd_event(0x12, 0, 2, UIntPtr.Zero);
                if (IsIconic(hwnd)) ShowWindow(hwnd, SW_RESTORE);
                BringWindowToTop(hwnd);
                SetForegroundWindow(hwnd);
                Thread.Sleep(900);
                RECT now;
                if (GetWindowRect(hwnd, out now) && now.Right - now.Left == bmp.Width && now.Bottom - now.Top == bmp.Height) r = now;
                using (Graphics g = Graphics.FromImage(bmp))
                {
                    g.Clear(Color.Black);
                    g.CopyFromScreen(r.Left, r.Top, 0, 0, new Size(bmp.Width, bmp.Height));
                }
                bool good = !LooksBlank(bmp);
                Log.Write("Brought the ODM to the front for the picture: " + (good ? "worked" : "still blank"));
                return good;
            }
            catch (Exception ex)
            {
                Log.Write("Bringing the ODM to the front failed: " + ex.Message);
                return false;
            }
            finally
            {
                if (before != IntPtr.Zero && before != hwnd) { try { SetForegroundWindow(before); } catch { } }
            }
        }

        // For the --probe test mode: what KBSnap reads from a saved picture, the same way as from the screen.
        public static string Probe(string pngPath)
        {
            try
            {
                using (var bmp = new Bitmap(pngPath))
                {
                    Rectangle box;
                    ShiftStats s = ReadStats(bmp, 1f, out box);
                    return "meals=" + s.MealsKitchen + "/" + s.MealsFoh + " kitchen=" + s.KitchenMin + " foh=" + s.FohMin
                        + " heading=" + s.HeadingFound + " good=" + s.Good + " box=" + box.X + "," + box.Y + "," + box.Width + "x" + box.Height
                        + (s.Problem.Length > 0 ? " problem=" + s.Problem : "");
                }
            }
            catch (Exception ex) { return "error=" + ex.Message; }
        }

        // A picture that is one flat colour means the screen was locked, off or not drawn yet.
        static bool LooksBlank(Bitmap bmp)
        {
            int same = 0, total = 0;
            Color first = bmp.GetPixel(bmp.Width / 2, bmp.Height / 2);
            for (int i = 1; i <= 40; i++)
                for (int j = 1; j <= 40; j++)
                {
                    Color c = bmp.GetPixel(Math.Min(bmp.Width - 1, bmp.Width * i / 41), Math.Min(bmp.Height - 1, bmp.Height * j / 41));
                    total++;
                    if (Math.Abs(c.R - first.R) < 6 && Math.Abs(c.G - first.G) < 6 && Math.Abs(c.B - first.B) < 6) same++;
                }
            return same >= total * 0.995;
        }

        public static List<string> VisibleWindowTitles()
        {
            var titles = new List<string>();
            uint myPid = (uint)System.Diagnostics.Process.GetCurrentProcess().Id;
            EnumWindows(delegate (IntPtr h, IntPtr l)
            {
                uint pid;
                GetWindowThreadProcessId(h, out pid);
                if (pid == myPid || !IsWindowVisible(h)) return true;
                int len = GetWindowTextLength(h);
                if (len == 0) return true;
                var sb = new StringBuilder(len + 1);
                GetWindowText(h, sb, sb.Capacity);
                string t = sb.ToString().Trim();
                if (t.Length > 0 && t != "Program Manager" && !titles.Contains(t)) titles.Add(t);
                return true;
            }, IntPtr.Zero);
            return titles;
        }

        // The biggest visible window whose title contains the keyword, never KBSnap itself.
        static IntPtr FindTarget(string keyword, out string title)
        {
            string target = keyword.Trim().ToLowerInvariant();
            uint myPid = (uint)System.Diagnostics.Process.GetCurrentProcess().Id;
            IntPtr best = IntPtr.Zero;
            string bestTitle = "";
            long bestArea = -1;
            EnumWindows(delegate (IntPtr h, IntPtr l)
            {
                uint pid;
                GetWindowThreadProcessId(h, out pid);
                if (pid == myPid || !IsWindowVisible(h)) return true;
                int len = GetWindowTextLength(h);
                if (len == 0) return true;
                var sb = new StringBuilder(len + 1);
                GetWindowText(h, sb, sb.Capacity);
                string t = sb.ToString();
                if (!t.ToLowerInvariant().Contains(target)) return true;
                RECT r;
                long area = GetWindowRect(h, out r) ? (long)(r.Right - r.Left) * (r.Bottom - r.Top) : 0;
                if (IsIconic(h)) area = 0; // a minimised window counts, but a shown one wins
                if (area > bestArea) { bestArea = area; best = h; bestTitle = t; }
                return true;
            }, IntPtr.Zero);
            title = bestTitle;
            return best;
        }

        public static CaptureRecord CaptureWindowToDisk(AppConfig cfg, string serviceLabel, string targetFilePath, DateTime? mustTakeBefore = null)
        {
            if (string.IsNullOrWhiteSpace(cfg.WindowKeyword)) throw new CaptureException("The window title keyword is empty.");
            SetProcessDPIAware();
            WakeDisplay();
            string title;
            IntPtr hwnd = FindTarget(cfg.WindowKeyword, out title);
            string opened = "";
            bool timeToOpen = mustTakeBefore == null || (mustTakeBefore.Value - DateTime.Now).TotalSeconds > OpenWaitSeconds + 10;
            bool openedLately = (DateTime.Now - _lastOpened).TotalMinutes < 10;
            if (hwnd == IntPtr.Zero && !string.IsNullOrWhiteSpace(cfg.OpenIfClosed) && timeToOpen && !openedLately)
            {
                _lastOpened = DateTime.Now;
                hwnd = OpenAndWait(cfg, out title);
                opened = " KBSnap tried to open " + cfg.OpenIfClosed.Trim() + " and waited " + OpenWaitSeconds + " seconds.";
            }
            if (hwnd == IntPtr.Zero)
            {
                List<string> open = VisibleWindowTitles();
                throw new CaptureException("No open window has '" + cfg.WindowKeyword + "' in its title. Windows open: "
                    + (open.Count == 0 ? "none (the screen may be locked or still starting up)" : string.Join(" | ", open.GetRange(0, Math.Min(15, open.Count)).ToArray())) + "." + opened);
            }

            bool wasMinimised = IsIconic(hwnd);
            ShiftStats stats = null;
            DateTime grabbed = DateTime.Now;
            try
            {
                if (wasMinimised) { ShowWindow(hwnd, SW_RESTORE); Thread.Sleep(1200); }
                RECT r;
                if (!GetWindowRect(hwnd, out r)) throw new CaptureException("Could not read the size of '" + title + "'.");
                int w = r.Right - r.Left, h = r.Bottom - r.Top;
                if (w <= 0 || h <= 0) throw new CaptureException("'" + title + "' has no size on screen.");
                float scale = GetWindowDpiScale(hwnd);

                using (var bmp = new Bitmap(w, h))
                {
                    bool good = false;
                    foreach (uint flags in new uint[] { 2u, 0u })
                    {
                        bool ok;
                        using (Graphics g = Graphics.FromImage(bmp))
                        {
                            g.Clear(Color.Black);
                            IntPtr hdc = g.GetHdc();
                            ok = PrintWindow(hwnd, hdc, flags);
                            g.ReleaseHdc(hdc);
                        }
                        if (ok && !LooksBlank(bmp)) { good = true; break; }
                    }
                    // Then the sure way: bring the ODM to the front for a moment and copy it from the screen.
                    if (!good) good = CopyFromFront(hwnd, bmp, ref r);
                    if (!good) throw new CaptureException("The screenshot of '" + title + "' came out blank, also with the ODM brought to the front. The screen may be locked, off or still loading.");
                    grabbed = DateTime.Now; // the moment the picture was taken, before reading it

                    Rectangle box;
                    stats = ReadStats(bmp, scale, out box);
                    if (cfg.CropStatsBox)
                        using (Bitmap crop = bmp.Clone(box, bmp.PixelFormat))
                            crop.Save(targetFilePath, ImageFormat.Png);
                    else
                        bmp.Save(targetFilePath, ImageFormat.Png);
                }
            }
            finally
            {
                if (wasMinimised) { try { ShowWindow(hwnd, SW_MINIMIZE); } catch { } }
            }

            DateTime now = grabbed;
            var rec = new CaptureRecord();
            rec.ServiceLabel = serviceLabel;
            rec.ImagePath = targetFilePath;
            rec.DateText = Store.Day(now);
            rec.TimeText = now.ToString("HH:mm");
            rec.WindowTitle = title;
            if (stats != null)
            {
                rec.Meals = stats.MealsKitchen == null ? "" : stats.MealsKitchen.Value.ToString();
                rec.KitchenMin = stats.KitchenMin == null ? "" : stats.KitchenMin.Value.ToString();
                rec.FohMin = stats.FohMin == null ? "" : stats.FohMin.Value.ToString();
                rec.StatsProblem = stats.Problem;
                rec.StatsOk = stats.Good;
                if (stats.MealsKitchen != null) rec.ItemCountText = stats.MealsKitchen + (stats.MealsFoh != null ? " / " + stats.MealsFoh : "");
            }
            return rec;
        }

        // One email. Every section either has its picture or says why not, so a bad day still arrives.
        public static void SendReport(AppConfig cfg, string subject, string heading, List<ReportSection> sections, string footerNote, string dataLine)
        {
            if (!cfg.IsConfigured()) throw new Exception("No email address is saved.");
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
            var linked = new List<LinkedResource>();
            var attachments = new List<Attachment>();
            try
            {
                string html = ReportHtml.Build(heading, sections, footerNote, dataLine, Program.VersionText, Environment.MachineName);
                int n = 0;
                foreach (ReportSection s in sections)
                {
                    if (!ReportHtml.HasPicture(s)) continue;
                    var lr = new LinkedResource(s.Record.ImagePath, "image/png");
                    lr.ContentId = "img" + (++n);
                    lr.TransferEncoding = TransferEncoding.Base64;
                    linked.Add(lr);
                    var att = new Attachment(s.Record.ImagePath, "image/png");
                    att.Name = s.Record.ServiceLabel.Replace(" ", "_") + "_" + s.Record.DateText + "_" + s.Record.TimeText.Replace(":", "") + ".png";
                    attachments.Add(att);
                }

                using (var msg = new MailMessage(SenderEmail, cfg.RecipientEmail.Trim()))
                using (var smtp = new SmtpClient(SmtpServer, SmtpPort))
                {
                    msg.Subject = subject;
                    msg.IsBodyHtml = true;
                    AlternateView view = AlternateView.CreateAlternateViewFromString(html, Encoding.UTF8, "text/html");
                    foreach (LinkedResource lr in linked) view.LinkedResources.Add(lr);
                    msg.AlternateViews.Add(view);
                    foreach (Attachment a in attachments) msg.Attachments.Add(a);
                    smtp.EnableSsl = true;
                    smtp.Timeout = 60000;
                    smtp.Credentials = new NetworkCredential(SenderEmail, AppPassword);
                    smtp.Send(msg);
                }
            }
            finally
            {
                foreach (Attachment a in attachments) { try { a.Dispose(); } catch { } }
                foreach (LinkedResource lr in linked) { try { lr.Dispose(); } catch { } }
            }
        }
    }
}
