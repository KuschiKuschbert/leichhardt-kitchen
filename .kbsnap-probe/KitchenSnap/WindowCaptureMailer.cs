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
        struct POINT { public int X, Y; }
        [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
        [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
        [DllImport("user32.dll")] static extern void mouse_event(uint flags, int dx, int dy, uint data, UIntPtr extra);
        [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(POINT p);
        [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint flags);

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
                if (ProbeDump != null)
                {
                    ProbeDump.Append("  read x" + factor + " " + area + ":");
                    foreach (OcrWordBox w in words) ProbeDump.Append(" [" + w.Text + " " + (int)w.X + "," + (int)w.Y + "]");
                    ProbeDump.AppendLine();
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
        // Several reads of the same picture: the whole window, then close-ups of the box at three sizes.
        // Each number is the one most reads agree on. A number still missing is read on its own, cut out
        // of the picture by where its line and column sit. Windows can miss a short number in one read
        // and see it in another (1.4 on the 1 and 3 December dinner pictures).
        static ShiftStats ReadStats(Bitmap bmp, float scale, out Rectangle box)
        {
            box = FindStatsCropRegion(bmp, scale);
            string failed = "";
            ShiftStats whole = null;
            try { whole = ReadArea(bmp, new Rectangle(0, 0, bmp.Width, bmp.Height), 3); }
            catch (Exception ex) { failed = ex.Message; Log.Write("Reading the whole window failed: " + ex.Message); }
            Rectangle near = whole != null && whole.HeadingFound ? Padded(whole, bmp, scale) : box;
            if (whole != null && whole.HeadingFound) box = near;

            var reads = new List<ShiftStats>(); // in order of trust when reads disagree evenly
            foreach (int f in new[] { 4, 6, 3 })
            {
                try
                {
                    ShiftStats close = ReadArea(bmp, near, f);
                    reads.Add(close);
                    if ((whole == null || !whole.HeadingFound) && close.HeadingFound) { box = Padded(close, bmp, scale); near = box; }
                }
                catch (Exception ex) { if (failed.Length == 0) failed = ex.Message; Log.Write("Reading the stats box failed: " + ex.Message); break; }
            }
            if (whole != null) reads.Add(whole);
            if (reads.Count == 0) return new ShiftStats { Problem = "The numbers were not read: " + failed };

            ShiftStats best = Merge(reads);
            if (best.HeadingFound) ReadMissing(bmp, best);
            if (best.OnlineWord == null && whole != null) best.OnlineWord = whole.OnlineWord;
            if (whole != null && whole.Offline) best.Offline = true; // the close-up crop leaves out the ODM's top bar
            StatsParser.Describe(best);
            return best;
        }

        // One answer from several reads: the box from the first read that found it, each number by vote.
        static ShiftStats Merge(List<ShiftStats> reads)
        {
            var m = new ShiftStats();
            foreach (var r in reads)
            {
                m.Offline |= r.Offline; m.ItemsFound |= r.ItemsFound; m.TimeFound |= r.TimeFound;
                if (!m.HeadingFound && r.HeadingFound) { m.HeadingFound = true; m.Left = r.Left; m.Top = r.Top; m.Right = r.Right; m.Bottom = r.Bottom; }
                if (double.IsNaN(m.ColE) && !double.IsNaN(r.ColE)) { m.ColE = r.ColE; m.ColD = r.ColD; }
                if (double.IsNaN(m.ItemsCy) && !double.IsNaN(r.ItemsCy)) { m.ItemsCy = r.ItemsCy; m.ItemsH = r.ItemsH; }
                if (double.IsNaN(m.TimeCy) && !double.IsNaN(r.TimeCy)) { m.TimeCy = r.TimeCy; m.TimeH = r.TimeH; }
            }
            m.MealsKitchen = Vote(reads, r => r.MealsKitchen);
            m.MealsFoh = Vote(reads, r => r.MealsFoh);
            m.KitchenMin = Vote(reads, r => r.KitchenMin);
            m.FohMin = Vote(reads, r => r.FohMin);
            return m;
        }

        static int? Vote(List<ShiftStats> reads, Func<ShiftStats, int?> field)
        {
            var counts = new Dictionary<int, int>();
            int? best = null; int bestCount = 0;
            foreach (var r in reads)
            {
                int? v = field(r);
                if (v == null) continue;
                int c; counts.TryGetValue(v.Value, out c); counts[v.Value] = ++c;
            }
            foreach (var r in reads) // the earlier read wins a tie
            {
                int? v = field(r);
                if (v != null && counts[v.Value] > bestCount) { best = v; bestCount = counts[v.Value]; }
            }
            return best;
        }

        // A number still missing, read on its own: its line and column cut out, made large on white.
        static void ReadMissing(Bitmap bmp, ShiftStats s)
        {
            if (double.IsNaN(s.ColE) || double.IsNaN(s.ColD)) return;
            if (s.ItemsFound && !double.IsNaN(s.ItemsCy))
            {
                if (s.MealsKitchen == null) s.MealsKitchen = Limit(ReadCell(bmp, s.ColE, s.ColE - (s.ColD - s.ColE), s.ItemsCy, s.ItemsH), StatsParser.MaxMeals);
                if (s.MealsFoh == null) s.MealsFoh = Limit(ReadCell(bmp, s.ColD, s.ColE, s.ItemsCy, s.ItemsH), StatsParser.MaxMeals);
            }
            if (s.TimeFound && !double.IsNaN(s.TimeCy))
            {
                if (s.KitchenMin == null) s.KitchenMin = Limit(ReadCell(bmp, s.ColE, s.ColE - (s.ColD - s.ColE), s.TimeCy, s.TimeH), StatsParser.MaxMinutes);
                if (s.FohMin == null) s.FohMin = Limit(ReadCell(bmp, s.ColD, s.ColE, s.TimeCy, s.TimeH), StatsParser.MaxMinutes);
            }
        }

        static int? Limit(int? v, int max) { return v != null && v.Value <= max ? v : null; }

        // The cell from just right of the column before (leftEdge) to just past this column's right edge.
        static int? ReadCell(Bitmap bmp, double colRight, double leftEdge, double cy, double h)
        {
            if (h <= 0) return null;
            int x0 = (int)Math.Max(0, Math.Max(leftEdge + 2, colRight - h * 3.2));
            int x1 = (int)Math.Min(bmp.Width, colRight + h * 0.6);
            int y0 = (int)Math.Max(0, cy - h * 0.8);
            int y1 = (int)Math.Min(bmp.Height, cy + h * 0.8);
            if (x1 - x0 < 3 || y1 - y0 < 3) return null;
            var cell = new Rectangle(x0, y0, x1 - x0, y1 - y0);
            // Sizes, then the same sizes in plain black and white (the ODM's grey text on white).
            int[] sizes = { 6, 4, 8, 5, 3 };
            for (int i = 0; i < sizes.Length * 2; i++)
            {
                int f = sizes[i % sizes.Length];
                bool mono = i >= sizes.Length;
                try
                {
                    int pad = 30;
                    byte[] png;
                    using (var big = new Bitmap(cell.Width * f + pad * 2, cell.Height * f + pad * 2))
                    {
                        using (Graphics g = Graphics.FromImage(big))
                        {
                            g.Clear(Color.White);
                            g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
                            g.DrawImage(bmp, new Rectangle(pad, pad, cell.Width * f, cell.Height * f), cell, GraphicsUnit.Pixel);
                        }
                        if (mono) Mono(big);
                        using (var ms = new MemoryStream()) { big.Save(ms, ImageFormat.Png); png = ms.ToArray(); }
                    }
                    List<OcrWordBox> words = StatsOcrHelper.ReadWords(png);
                    if (ProbeDump != null) { ProbeDump.Append("  cell x" + f + (mono ? " mono" : "") + " " + cell + ":"); foreach (var w in words) ProbeDump.Append(" [" + w.Text + "]"); ProbeDump.AppendLine(); }
                    int? n = null; int found = 0;
                    foreach (var w in words) { int? v = StatsParser.NumberOf(w.Text); if (v == null && System.Text.RegularExpressions.Regex.IsMatch((w.Text ?? "").Trim(), "^[Oo]$")) v = 0; if (v != null) { n = v; found++; } }
                    if (found == 1) return n;
                }
                catch (Exception ex) { Log.Write("Reading one number failed: " + ex.Message); return null; }
            }
            return null;
        }

        // Dark pixels black, the rest white. Small pictures only (one number), so pixel by pixel is quick.
        static void Mono(Bitmap b)
        {
            for (int y = 0; y < b.Height; y++)
                for (int x = 0; x < b.Width; x++)
                {
                    Color c = b.GetPixel(x, y);
                    b.SetPixel(x, y, (c.R + c.G + c.B) / 3 < 170 ? Color.Black : Color.White);
                }
        }

        // Probe mode only: every word read, to see what Windows saw.
        public static System.Text.StringBuilder ProbeDump;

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

        // The picture of the window: asked to draw itself first, then the sure way (brought to the front for a
        // moment and copied from the screen). False when it stays blank.
        static bool Grab(IntPtr hwnd, Bitmap bmp, ref RECT r)
        {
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
                if (ok && !LooksBlank(bmp)) return true;
            }
            return CopyFromFront(hwnd, bmp, ref r);
        }

        static DateTime _lastTap = DateTime.MinValue;
        static string _noTapDay = ""; // a tap that did not bring the stats back stops taps for the rest of the day

        // The stats were not on the picture but the ODM was: someone may have folded them away with its "<".
        // Taps that "<" once, takes the picture again and reads it. At most one tap every 10 minutes, and
        // none for the rest of the day after a tap that did not bring the stats back. Never throws.
        static ShiftStats OpenFolded(IntPtr hwnd, Bitmap bmp, ref RECT r, float scale, ShiftStats stats, ref Rectangle box, DateTime? mustTakeBefore, ref DateTime grabbed)
        {
            try
            {
                if (stats.Offline || stats.OnlineWord == null) return stats; // another page, a pop-up or offline: leave it
                string why;
                FoldButton.Spot spot;
                using (var fast = new LockedPixels(bmp))
                    spot = FoldButton.Find(bmp.Width, bmp.Height, fast.Rgb, stats.OnlineWord, scale, out why);
                if (spot == null)
                {
                    Log.Write("The stats were not on the ODM and KBSnap tapped nothing: " + why + ".");
                    return stats;
                }
                string today = Store.Day(DateTime.Now);
                bool late = mustTakeBefore != null && (mustTakeBefore.Value - DateTime.Now).TotalSeconds < 45; // no second picture after the shift changes
                if (late || _noTapDay == today || (DateTime.Now - _lastTap).TotalMinutes < 10)
                {
                    stats.Problem = Join(stats.Problem, "The stats look folded away on the ODM: tap \"<\" under ONLINE to open them");
                    return stats;
                }
                _lastTap = DateTime.Now;
                string tapped = Tap(hwnd, r, spot);
                if (tapped.Length > 0)
                {
                    Log.Write("KBSnap did not tap the ODM: " + tapped + ".");
                    stats.Problem = Join(stats.Problem, "The stats look folded away on the ODM: tap \"<\" under ONLINE to open them");
                    return stats;
                }
                Thread.Sleep(1500); // let the stats slide open
                RECT again = r;
                if (!Grab(hwnd, bmp, ref again)) { _noTapDay = today; Log.Write("After the tap the ODM picture came out blank."); return stats; }
                r = again;
                grabbed = DateTime.Now; // the second picture is the one kept
                Rectangle box2;
                ShiftStats after = ReadStats(bmp, scale, out box2);
                if (after.HeadingFound)
                {
                    Log.Write("The stats were folded away on the ODM. KBSnap tapped \"<\" and they opened.");
                    box = box2;
                    return after;
                }
                _noTapDay = today;
                Log.Write("KBSnap tapped \"<\" on the ODM but the stats did not open. No more taps today.");
                after.Problem = Join(after.Problem, "The stats were folded away on the ODM. KBSnap tapped \"<\" once but they did not open: tap it by hand");
                box = box2;
                return after;
            }
            catch (Exception ex)
            {
                Log.Write("Opening the folded stats failed: " + ex.Message);
                return stats;
            }
        }

        static string Join(string a, string b) { return (a ?? "").Length == 0 ? b + "." : a.TrimEnd('.') + ". " + b + "."; }

        // One left click in the middle of the "<", with the ODM in front. Puts back the pointer and whatever
        // was in front. Returns why it did not tap, or "" once it tapped.
        static string Tap(IntPtr hwnd, RECT r, FoldButton.Spot spot)
        {
            IntPtr before = GetForegroundWindow();
            POINT was;
            bool hadCursor = GetCursorPos(out was);
            try
            {
                keybd_event(0x12, 0, 0, UIntPtr.Zero); // a tap of Alt lets a background program bring a window forward
                keybd_event(0x12, 0, 2, UIntPtr.Zero);
                BringWindowToTop(hwnd);
                SetForegroundWindow(hwnd);
                Thread.Sleep(700);
                RECT now;
                if (!GetWindowRect(hwnd, out now) || now.Left != r.Left || now.Top != r.Top || now.Right != r.Right || now.Bottom != r.Bottom)
                    return "the ODM window moved";
                var at = new POINT { X = r.Left + spot.CenterX, Y = r.Top + spot.CenterY };
                IntPtr under = WindowFromPoint(at);
                if (under == IntPtr.Zero || GetAncestor(under, 2) != hwnd) return "another window covers the ODM there"; // GA_ROOT
                SetCursorPos(at.X, at.Y);
                Thread.Sleep(60);
                mouse_event(0x0002, 0, 0, 0, UIntPtr.Zero); // left down
                Thread.Sleep(60);
                mouse_event(0x0004, 0, 0, 0, UIntPtr.Zero); // left up
                Thread.Sleep(120);
                return "";
            }
            finally
            {
                if (hadCursor) { try { SetCursorPos(was.X, was.Y); } catch { } }
                if (before != IntPtr.Zero && before != hwnd) { try { SetForegroundWindow(before); } catch { } }
            }
        }

        // Fast pixel reads for the button search (GetPixel is too slow for thousands of pixels).
        sealed class LockedPixels : IDisposable
        {
            readonly Bitmap _bmp; readonly BitmapData _data; readonly int[] _px; readonly int _w;
            public LockedPixels(Bitmap bmp)
            {
                _bmp = bmp; _w = bmp.Width;
                _data = bmp.LockBits(new Rectangle(0, 0, bmp.Width, bmp.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                _px = new int[_data.Stride / 4 * bmp.Height];
                Marshal.Copy(_data.Scan0, _px, 0, _px.Length);
                _w = _data.Stride / 4;
            }
            public int Rgb(int x, int y) { return _px[y * _w + x] & 0xFFFFFF; }
            public void Dispose() { _bmp.UnlockBits(_data); }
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
                    bool good = Grab(hwnd, bmp, ref r);
                    if (!good) throw new CaptureException("The screenshot of '" + title + "' came out blank, also with the ODM brought to the front. The screen may be locked, off or still loading.");
                    grabbed = DateTime.Now; // the moment the picture was taken, before reading it

                    Rectangle box;
                    stats = ReadStats(bmp, scale, out box);
                    if (!stats.HeadingFound && cfg.OpenFoldedStats) stats = OpenFolded(hwnd, bmp, ref r, scale, stats, ref box, mustTakeBefore, ref grabbed);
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
