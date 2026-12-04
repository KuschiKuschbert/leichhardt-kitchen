using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading;
using System.Windows.Forms;

namespace KitchenSnapApp
{
    public class MainForm : Form
    {
        AppConfig _config;
        bool _startHidden;
        bool _allowClose;
        NotifyIcon _trayIcon;
        System.Windows.Forms.Timer _scheduleTimer;
        TextBox _txtEmail, _txtWindow, _txtOpen;
        KsTime _dtpTime1, _dtpTime2, _dtpLunchEnd;
        KsCheck _chkAutoStart, _chkCropStats;
        KsStatus _status;
        EventWaitHandle _showEvent;

        // Only one job at a time. Try times are for today and reset at midnight.
        volatile bool _busy;
        DateTime _triesDay = DateTime.MinValue;
        DateTime? _lastLunchTry, _firstDinnerTry, _lastDinnerTry, _lastSendTry, _lastMissedTry;

        public MainForm(AppConfig config, bool startHidden)
        {
            _config = config;
            _startHidden = startHidden;
            if (Store.ParseDay(Store.GetState("FirstRunDate")) == null) Store.SetState("FirstRunDate", Store.Day(DateTime.Today));
            Store.TidyPending(DateTime.Today);
            if (_config.IsConfigured()) Installer.ApplyAutoStart(_config.AutoStart);
            Installer.KeepAwake();
            InitializeUI();
            InitializeTray();
            InitializeTimer();
            try
            {
                _showEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.ShowSettingsEvent);
                ThreadPool.RegisterWaitForSingleObject(_showEvent, delegate
                {
                    try { BeginInvoke((MethodInvoker)ShowSettingsWindow); } catch { }
                }, null, -1, false);
            }
            catch { }
        }

        // ---------- the window ----------

        void InitializeUI()
        {
            SuspendLayout();
            AutoScaleDimensions = new SizeF(96F, 96F);
            AutoScaleMode = AutoScaleMode.Dpi;
            Text = _config.IsConfigured() ? "KBSnap" : "KBSnap setup";
            ClientSize = new Size(480, 730);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Theme.Page;
            ForeColor = Theme.Ink;
            Font = Theme.Body(9.5f);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            Controls.Add(new KsHeader { Dock = DockStyle.Top, Height = 84, Right = "version " + Program.VersionText });
            Controls.Add(new Label
            {
                Text = _config.IsConfigured() ? "Takes the Lunch and Dinner Cover pictures from the kitchen screen and sends one email a day."
                                              : "Enter the email address for the daily cover report, then Save and hide.",
                Location = new Point(20, 98), Size = new Size(440, 36), ForeColor = Theme.Muted, Font = Theme.Body(9.5f)
            });

            Place(Theme.Caps("Send the daily report to"), 20, 142);
            var email = new KsField(_config.RecipientEmail) { Location = new Point(20, 160), Width = 440 };
            _txtEmail = email.Box;
            Controls.Add(email);

            Place(Theme.Caps("Window title contains"), 20, 212);
            var window = new KsField(_config.WindowKeyword) { Location = new Point(20, 230), Width = 440 };
            _txtWindow = window.Box;
            Controls.Add(window);

            Place(Theme.Caps("If it is not open, open this (optional)"), 20, 282);
            var opener = new KsField(_config.OpenIfClosed) { Location = new Point(20, 300), Width = 440 };
            _txtOpen = opener.Box;
            Controls.Add(opener);

            Place(Theme.Caps("Lunch Cover from"), 20, 352);
            _dtpTime1 = TimePicker(20, 370, _config.LunchMinute);
            Place(Theme.Caps("Lunch shift ends"), 170, 352);
            _dtpLunchEnd = TimePicker(170, 370, _config.LunchEndMinute);
            Place(Theme.Caps("Dinner and email at"), 320, 352);
            _dtpTime2 = TimePicker(320, 370, _config.DinnerMinute);

            _chkCropStats = Check("Keep only the Current Shift Stats box in the picture", 426, _config.CropStatsBox);
            _chkAutoStart = Check("Start by itself when Windows starts", 456, _config.AutoStart);

            var check = AddButton("Check everything", 20, 496, 150, false, OnCheckClick);
            Controls.Add(new Label { Text = "Tests each step and sends a short test email, not the daily report.", Location = new Point(180, 498), Size = new Size(280, 38), ForeColor = Theme.Muted, Font = Theme.Body(8.5f) });

            AddButton("Capture Lunch Now", 20, 560, 140, false, OnCaptureLunchNowClick);
            AddButton("Send Daily Email Now", 168, 560, 164, false, OnSendEmailNowClick);
            var save = AddButton("Save and hide", 340, 560, 120, true, OnSaveClick);
            AcceptButton = save;

            _status = new KsStatus { Location = new Point(20, 620), Size = new Size(440, 92) };
            Controls.Add(_status);
            RefreshStatus();
            ResumeLayout(true);
        }

        void Place(Control c, int x, int y) { c.Location = new Point(x, y); Controls.Add(c); }

        KsCheck Check(string text, int y, bool on)
        {
            var c = new KsCheck(text, on) { Location = new Point(20, y - 3), Width = 440 };
            Controls.Add(c);
            return c;
        }

        KsButton AddButton(string text, int x, int y, int width, bool primary, EventHandler click)
        {
            var b = new KsButton(text, primary) { Location = new Point(x, y), Width = width, Height = 42 };
            b.Click += click;
            Controls.Add(b);
            return b;
        }

        KsTime TimePicker(int x, int y, int minute)
        {
            var p = new KsTime(minute) { Location = new Point(x, y - 2), Width = 130 };
            Controls.Add(p);
            return p;
        }

        // What happened today, in plain words, with the card's word and edge colour.
        void StatusFor(out string kind, out Color edge, out string text)
        {
            if (!_config.IsConfigured()) { kind = "SET UP"; edge = Theme.Accent; text = "Enter your email above, then Save and hide."; return; }
            DateTime today = DateTime.Today;
            CaptureRecord l = Store.LoadRecord("lunch", today);
            string lunchNote = Store.GetNote(today, "lunch");
            bool sent = Store.GetState("DailySentDate") == Store.Day(today);
            string problem = Store.GetState("LastProblemDay") == Store.Day(today) ? Store.GetState("LastProblem") : "";

            string lunch;
            if (l != null) lunch = "Lunch Cover saved at " + l.TimeText + ": " + l.StatsWords() + "." + (l.StatsOk ? "" : " " + lunchNote);
            else if (lunchNote.Length > 0) lunch = "Lunch Cover: " + lunchNote + " Trying again every " + Schedule.CaptureRetryMinutes + " minutes.";
            else lunch = sent ? "" : "Lunch Cover " + _config.Time1 + " to " + _config.LunchEnd + ".";

            if (sent)
            {
                kind = "DONE TODAY"; edge = Theme.Done;
                text = "Daily email sent at " + Store.GetState("LastEmailTime") + ". Next Lunch Cover tomorrow at " + _config.Time1 + ".";
            }
            else if (problem.Length > 0 || (l == null && lunchNote.Length > 0))
            {
                kind = "PROBLEM"; edge = Theme.Bad;
                text = (lunch + " " + (problem.Length > 0 ? problem : "Daily email at " + _config.Time2 + ".")).Trim();
            }
            else
            {
                kind = "ON SCHEDULE"; edge = Color.FromArgb(0xA3, 0x9A, 0x88);
                text = (lunch + " Daily email at " + _config.Time2 + ".").Trim();
            }
            var resets = ResetWatch.Parse(Store.GetState("ResetLog"));
            string hint = ResetWatch.Hint(resets, _config.LunchMinute, _config.LunchEndMinute);
            if (hint.Length > 0 && kind == "ON SCHEDULE") { kind = "CHECK SETTINGS"; edge = Theme.Accent; }
            DateTime? moved = Store.ParseDay(Store.GetState("AutoChangedDay"));
            string movedNote = moved != null && (today - moved.Value).TotalDays < 7 ? Store.GetState("AutoChanged") : "";
            text = (text + " " + (hint.Length > 0 ? hint : movedNote.Length > 0 ? movedNote : ResetWatch.Summary(resets, today))).Trim();
            if (text.Length > 300) text = text.Substring(0, 300) + "...";
        }

        void RefreshStatus()
        {
            try
            {
                string kind, text; Color edge;
                StatusFor(out kind, out edge, out text);
                _status.Set(kind, edge, text);
            }
            catch { }
            UpdateTray();
        }

        ToolStripLabel _menuState, _menuLast, _menuNext;
        string _trayKind = "";
        Icon _baseIcon, _dotIcon;
        DateTime _lastTick = DateTime.MinValue;

        [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr h);

        void InitializeTray()
        {
            var menu = new ContextMenuStrip { ShowImageMargin = false };
            // The top of the menu says how things are, before any action.
            _menuState = new ToolStripLabel { Font = Theme.Body(9.5f, FontStyle.Bold) };
            _menuLast = new ToolStripLabel { ForeColor = Theme.Ink };
            _menuNext = new ToolStripLabel { ForeColor = Theme.Muted };
            menu.Items.Add(_menuState);
            menu.Items.Add(_menuLast);
            menu.Items.Add(_menuNext);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Open Settings", null, delegate { ShowSettingsWindow(); });
            menu.Items.Add("Capture Lunch Cover Now", null, delegate { if (!_config.IsConfigured()) ShowSettingsWindow(); else StartManual(true); });
            menu.Items.Add("Capture Dinner && Send Email Now", null, delegate { if (!_config.IsConfigured()) ShowSettingsWindow(); else StartManual(false); });
            menu.Items.Add("Open numbers (covers.csv)", null, delegate
            {
                CoversLog.EnsureExists();
                try { Process.Start(new ProcessStartInfo(CoversLog.PathName) { UseShellExecute = true }); }
                catch { try { Process.Start("notepad.exe", "\"" + CoversLog.PathName + "\""); } catch { } }
            });
            menu.Items.Add("Open Log", null, delegate
            {
                try { Process.Start("notepad.exe", "\"" + Log.PathName + "\""); } catch { }
            });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Exit KBSnap", null, delegate
            {
                Log.Write("Closed from the tray menu.");
                _allowClose = true;
                _trayIcon.Visible = false;
                Application.Exit();
            });
            menu.Opening += delegate { UpdateTray(); };

            _trayIcon = new NotifyIcon();
            try { _baseIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { _baseIcon = SystemIcons.Application; }
            _trayIcon.Icon = _baseIcon;
            _trayIcon.ContextMenuStrip = menu;
            _trayIcon.DoubleClick += delegate { ShowSettingsWindow(); };
            // One click: a note with how today is going.
            _trayIcon.MouseClick += delegate (object o, MouseEventArgs e)
            {
                if (e.Button != MouseButtons.Left) return;
                UpdateTray();
                string kind, text; Color edge;
                StatusFor(out kind, out edge, out text);
                string body = text + "\n" + LastSnapLine() + "\n" + CheckedLine();
                if (body.Length > 250) body = body.Substring(0, 250) + "...";
                _trayIcon.ShowBalloonTip(6000, Headline(kind), body,
                    kind == "PROBLEM" ? ToolTipIcon.Error : kind == "SET UP" || kind == "CHECK SETTINGS" ? ToolTipIcon.Warning : ToolTipIcon.Info);
            };
            _trayIcon.Visible = true;
            UpdateTray();
        }

        static string Headline(string kind)
        {
            if (kind == "PROBLEM") return "KBSnap: something needs a look";
            if (kind == "SET UP") return "KBSnap: not set up yet";
            if (kind == "WORKING") return "KBSnap: working";
            if (kind == "CHECK SETTINGS") return "KBSnap: check Lunch shift ends";
            return "KBSnap: all good";
        }

        // "Last snap: Dinner Cover 21:15, 226 meals, kitchen 14 min" (today only).
        string LastSnapLine()
        {
            if (Store.GetState("LastCaptureDay") != Store.Day(DateTime.Today)) return "No snap taken yet today.";
            return "Last snap: " + Store.GetState("LastCapture");
        }

        string CheckedLine()
        {
            return _lastTick == DateTime.MinValue ? "Running." : "Running, last checked " + _lastTick.ToString("HH:mm") + ".";
        }

        string NextLine()
        {
            DateTime now = DateTime.Now, today = now.Date;
            int m = now.Hour * 60 + now.Minute;
            bool lunch = Store.LoadRecord("lunch", today) != null || Store.GetState("DailySentDate") == Store.Day(today);
            if (!_config.IsConfigured()) return "Open Settings to set it up.";
            if (!lunch && m < _config.LunchEndMinute) return "Next: Lunch Cover " + _config.Time1 + " to " + _config.LunchEnd + ".";
            if (Store.GetState("DailySentDate") != Store.Day(today)) return "Next: Dinner Cover and email at " + _config.Time2 + ".";
            return "Next: Lunch Cover tomorrow at " + _config.Time1 + ".";
        }

        // Hover text (Windows allows 63 characters), the menu's top lines and a coloured dot on the icon.
        void UpdateTray()
        {
            if (_trayIcon == null) return;
            try
            {
                string kind, text; Color edge;
                StatusFor(out kind, out edge, out text);
                if (_busy) { kind = "WORKING"; edge = Theme.Accent; }
                string tip;
                if (kind == "SET UP") tip = "KBSnap: not set up yet";
                else if (kind == "PROBLEM") tip = "KBSnap: needs a look. Click for details";
                else if (kind == "WORKING") tip = "KBSnap: taking a snap...";
                else if (kind == "CHECK SETTINGS") tip = "KBSnap: the ODM reset early. Click for details";
                else if (kind == "DONE TODAY") tip = "KBSnap: all good. Email sent " + Store.GetState("LastEmailTime");
                else if (Store.GetState("LastCaptureDay") == Store.Day(DateTime.Today)) tip = "KBSnap OK. Last: " + Store.GetState("LastCaptureShort");
                else tip = "KBSnap: all good. " + NextLine().Replace("Next: ", "Next ").TrimEnd('.');
                _trayIcon.Text = tip.Length > 63 ? tip.Substring(0, 63) : tip;

                _menuState.Text = Headline(kind);
                _menuState.ForeColor = kind == "PROBLEM" ? Theme.Bad : kind == "DONE TODAY" ? Theme.Done : Theme.Ink;
                _menuLast.Text = kind == "PROBLEM" ? Shorten(text, 90) : LastSnapLine();
                _menuNext.Text = NextLine() + " " + CheckedLine();

                if (kind != _trayKind)
                {
                    _trayKind = kind;
                    SetDot(kind == "PROBLEM" ? Theme.Bad : kind == "SET UP" || kind == "WORKING" || kind == "CHECK SETTINGS" ? Theme.Accent : Theme.Done);
                }
            }
            catch (Exception ex) { Log.Write("Tray update failed: " + ex.Message); }
        }

        static string Shorten(string s, int n) { return s.Length > n ? s.Substring(0, n) + "..." : s; }

        // The app icon with a small dot in the corner: green all good, orange setting up or working, red needs a look.
        void SetDot(Color dot)
        {
            try
            {
                Size sz = SystemInformation.SmallIconSize;
                using (var bmp = new Bitmap(sz.Width, sz.Height))
                {
                    using (Graphics g = Graphics.FromImage(bmp))
                    {
                        g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
                        g.DrawIcon(_baseIcon, new Rectangle(0, 0, sz.Width, sz.Height));
                        float d = sz.Width * 0.5f, x = sz.Width - d, y = sz.Height - d;
                        using (var ring = new SolidBrush(Color.White)) g.FillEllipse(ring, x - 1, y - 1, d + 1, d + 1);
                        using (var b = new SolidBrush(dot)) g.FillEllipse(b, x, y, d - 1, d - 1);
                    }
                    IntPtr h = bmp.GetHicon();
                    Icon icon = (Icon)Icon.FromHandle(h).Clone();
                    DestroyIcon(h);
                    _trayIcon.Icon = icon;
                    if (_dotIcon != null) _dotIcon.Dispose();
                    _dotIcon = icon;
                }
            }
            catch (Exception ex) { Log.Write("Tray icon failed: " + ex.Message); }
        }

        void InitializeTimer()
        {
            _scheduleTimer = new System.Windows.Forms.Timer();
            _scheduleTimer.Interval = 15000;
            _scheduleTimer.Tick += OnScheduleTick;
            _scheduleTimer.Start();
        }

        protected override void SetVisibleCore(bool value)
        {
            if (_startHidden)
            {
                _startHidden = false;
                if (!IsHandleCreated) CreateHandle();
                base.SetVisibleCore(false);
            }
            else base.SetVisibleCore(value);
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!_allowClose && e.CloseReason == CloseReason.UserClosing)
            {
                if (!_config.IsConfigured())
                {
                    if (KsDialog.Ask(this, "CHECK", "No email address is saved yet, so no report would be sent. Close KBSnap anyway?", "Close it", "Keep it open"))
                    {
                        _allowClose = true;
                        _trayIcon.Visible = false;
                        Application.Exit();
                    }
                    else e.Cancel = true;
                }
                else
                {
                    e.Cancel = true;
                    Hide();
                    _trayIcon.ShowBalloonTip(2000, "KBSnap Running", "Hidden in tray. Lunch capture at " + _config.Time1 + ", email at " + _config.Time2 + ".", ToolTipIcon.Info);
                }
            }
            else
            {
                if (e.CloseReason != CloseReason.UserClosing) Log.Write("Windows is closing KBSnap (" + e.CloseReason + ").");
                base.OnFormClosing(e);
            }
        }

        void ShowSettingsWindow()
        {
            RefreshStatus();
            Show();
            WindowState = FormWindowState.Normal;
            Activate();
        }

        bool ValidateAndSaveInputs()
        {
            string email = _txtEmail.Text.Trim(), keyword = _txtWindow.Text.Trim();
            if (email.Length == 0 || !email.Contains("@"))
            {
                KsDialog.Show(this, "CHECK", Theme.Accent, "Enter the email address the daily report goes to, for example chef@yourpub.com.au.");
                return false;
            }
            if (keyword.Length == 0)
            {
                KsDialog.Show(this, "CHECK", Theme.Accent, "Enter a word from the ODM window's title, for example kitchen odm.");
                return false;
            }
            string t1 = _dtpTime1.Hhmm, t2 = _dtpTime2.Hhmm, te = _dtpLunchEnd.Hhmm;
            if (string.CompareOrdinal(t1, te) >= 0 || string.CompareOrdinal(te, t2) > 0)
            {
                KsDialog.Show(this, "CHECK", Theme.Accent, "The times must go in order: Lunch Cover from, then Lunch shift ends, then Dinner and email.");
                return false;
            }
            _config.RecipientEmail = email;
            _config.WindowKeyword = keyword;
            _config.OpenIfClosed = _txtOpen.Text.Trim();
            _config.Time1 = t1;
            _config.Time2 = t2;
            _config.LunchEnd = te;
            _config.CropStatsBox = _chkCropStats.Checked;
            _config.AutoStart = _chkAutoStart.Checked;
            _config.Save();
            Log.Write("Settings saved: lunch " + t1 + " to " + te + ", email " + t2 + ", window '" + keyword + "', open if closed '" + _config.OpenIfClosed + "', start with Windows " + (_config.AutoStart ? "on" : "off") + ".");
            Text = "KBSnap";
            UpdateTray();
            return true;
        }

        static readonly string[] CheckSteps = {
            "Settings", "Starts by itself", "ODM window", "Picture", "Numbers read", "Email"
        };

        // Check everything: each step in turn, ticked off in its own window, with what was found in words.
        void OnCheckClick(object sender, EventArgs e)
        {
            if (!ValidateAndSaveInputs()) return;
            if (_busy) { KsDialog.Show(this, "CHECK", Theme.Accent, "KBSnap is busy with a picture or an email. Try again in a minute."); return; }
            var list = new KsChecklist(CheckSteps);
            AppConfig cfg = _config.Clone();
            _busy = true;
            list.Shown += delegate
            {
                ThreadPool.QueueUserWorkItem(delegate
                {
                    int problems = 0, checks = 0;
                    Action<int, StepState, string> set = (i, st, d) =>
                    {
                        if (st == StepState.Fail) problems++;
                        if (st == StepState.Warn) checks++;
                        list.Set(i, st, d);
                    };
                    string temp = Path.Combine(Path.GetTempPath(), "kitchensnap_check_" + Guid.NewGuid().ToString("N") + ".png");
                    try
                    {
                        set(0, StepState.Running, "");
                        set(0, StepState.Ok, "Report to " + cfg.RecipientEmail + ". Lunch Cover " + cfg.Time1 + " to " + cfg.LunchEnd + ", dinner and email at " + cfg.Time2 + ".");

                        set(1, StepState.Running, "");
                        string start;
                        StepState ss = Installer.CheckStartUp(cfg.AutoStart, out start);
                        set(1, ss, start);

                        set(2, StepState.Running, "Looking for a window with '" + cfg.WindowKeyword + "' in its title" + (cfg.OpenIfClosed.Length > 0 ? ", and opening it if it is closed" : "") + ".");
                        CaptureRecord rec = null;
                        try { rec = WindowCaptureMailer.CaptureWindowToDisk(cfg, "Check", temp); }
                        catch (Exception ex)
                        {
                            // A picture problem means the window was there; anything else stops at the window step.
                            bool found = ex is CaptureException && !ex.Message.StartsWith("No open window");
                            set(2, found ? StepState.Ok : StepState.Fail, found ? "Found." : ex.Message);
                            set(3, found ? StepState.Fail : StepState.Waiting, found ? ex.Message : "Not tried: no ODM window.");
                            set(4, StepState.Waiting, "Not tried: no picture.");
                        }
                        if (rec != null)
                        {
                            set(2, StepState.Ok, "Found: " + rec.WindowTitle);
                            set(3, StepState.Ok, "Taken at " + rec.TimeText + ".");
                            set(4, rec.StatsOk ? StepState.Ok : rec.AnyNumber ? StepState.Warn : StepState.Fail,
                                rec.StatsWords() + "." + (rec.StatsOk ? "" : " " + rec.StatsProblem) + " Compare them with the ODM screen.");
                        }

                        set(5, StepState.Running, "Sending a short test email to " + cfg.RecipientEmail + ".");
                        try
                        {
                            var sections = new List<ReportSection>();
                            if (rec != null) { rec.ServiceLabel = "Check picture"; sections.Add(new ReportSection { Title = "Check picture", Record = rec }); }
                            else sections.Add(new ReportSection { Title = "Check picture", Missing = "No picture: see the check list on the kitchen PC." });
                            WindowCaptureMailer.SendReport(cfg, "KBSnap check (" + DateTime.Now.ToString("yyyy-MM-dd HH:mm") + "): not the daily report",
                                "A test from Check everything on " + Environment.MachineName + ". The daily report still comes at " + cfg.Time2 + ".", sections, "", "");
                            set(5, StepState.Ok, "Sent to " + cfg.RecipientEmail + ". Look for \"KBSnap check\" in that inbox.");
                        }
                        catch (Exception ex) { set(5, StepState.Fail, "Not sent: " + ex.Message); }
                    }
                    catch (Exception ex) { Log.Write("Check everything stopped: " + ex.Message); problems++; }
                    finally { Store.TryDelete(temp); _busy = false; }
                    Log.Write("Check everything: " + problems + " problem(s), " + checks + " to check.");
                    list.Finish(problems == 0 && checks == 0 ? "All good. KBSnap is ready for service."
                        : problems == 0 ? "Works, with something to check above." : "Fix the step marked PROBLEM, then press Check everything again.", problems == 0 && checks == 0);
                    try { BeginInvoke((MethodInvoker)RefreshStatus); } catch { }
                });
            };
            list.ShowDialog(this);
        }

        void OnSaveClick(object sender, EventArgs e)
        {
            if (!ValidateAndSaveInputs()) return;
            RefreshStatus();
            Hide();
        }

        void OnCaptureLunchNowClick(object sender, EventArgs e)
        {
            if (!ValidateAndSaveInputs()) return;
            _status.Set("WORKING", Theme.Accent, "Capturing the Lunch Cover...");
            StartManual(true);
        }

        void OnSendEmailNowClick(object sender, EventArgs e)
        {
            if (!ValidateAndSaveInputs()) return;
            _status.Set("WORKING", Theme.Accent, "Capturing the Dinner Cover and sending the email...");
            StartManual(false);
        }

        // ---------- the schedule ----------

        void OnScheduleTick(object sender, EventArgs e)
        {
            _lastTick = DateTime.Now;
            TakeUpMovedSettings();
            if (_lastTick.Second < 15) UpdateTray(); // once a minute
            if (!_config.IsConfigured() || _busy) return;
            try
            {
                DateTime now = DateTime.Now, today = now.Date;
                if (_triesDay != today)
                {
                    _triesDay = today;
                    _lastLunchTry = _firstDinnerTry = _lastDinnerTry = _lastSendTry = null;
                }
                DateTime? sent = Store.ParseDay(Store.GetState("DailySentDate"));
                DateTime? missed = Store.ParseDay(Store.GetState("MissedReportedDate"));
                DateTime? lastReported = sent == null ? missed : (missed == null || sent > missed ? sent : missed);

                CaptureRecord lunchRec = Store.LoadRecord("lunch", today), dinnerRec = Store.LoadRecord("dinner", today);
                var s = new ScheduleInput
                {
                    Now = now,
                    LunchMinute = _config.LunchMinute,
                    LunchEndMinute = _config.LunchEndMinute,
                    DinnerMinute = _config.DinnerMinute,
                    LunchGood = lunchRec != null && lunchRec.StatsOk,
                    DinnerSaved = dinnerRec != null,
                    DinnerGood = dinnerRec != null && dinnerRec.StatsOk,
                    DailySent = sent != null && sent.Value == today,
                    LastLunchTry = _lastLunchTry,
                    FirstDinnerTry = _firstDinnerTry,
                    LastDinnerTry = _lastDinnerTry,
                    LastSendTry = _lastSendTry,
                    MissedDays = Schedule.MissedDays(today, Store.ParseDay(Store.GetState("FirstRunDate")), lastReported),
                    LastMissedTry = _lastMissedTry
                };
                Job job = Schedule.Decide(s);
                if (job == Job.None) { MaybeWatch(now); return; }

                if (job == Job.Lunch) _lastLunchTry = now;
                else if (job == Job.Dinner) { if (_firstDinnerTry == null) _firstDinnerTry = now; _lastDinnerTry = now; }
                else if (job == Job.SendDaily) _lastSendTry = now;
                else if (job == Job.SendMissed) _lastMissedTry = now;
                List<DateTime> missedDays = s.MissedDays;
                RunInBackground(job.ToString(), false, delegate (AppConfig cfg)
                {
                    if (job == Job.Lunch) return DoLunch(cfg, false);
                    if (job == Job.Dinner) return DoDinner(cfg, true);
                    if (job == Job.SendDaily) return DoSendDaily(cfg, false);
                    return DoSendMissed(cfg, missedDays);
                });
            }
            catch (Exception ex) { Log.Write("Timer error: " + ex.Message); }
        }

        void StartManual(bool lunch)
        {
            if (_busy)
            {
                KsDialog.Show(this, "CHECK", Theme.Accent, "KBSnap is busy with a picture or an email. Try again in a minute.");
                return;
            }
            RunInBackground(lunch ? "Capture Lunch Now" : "Send Daily Email Now", true, delegate (AppConfig cfg)
            {
                return lunch ? DoLunch(cfg, true) : DoSendDaily(cfg, true);
            });
        }

        delegate string Work(AppConfig cfg);

        void RunInBackground(string name, bool manual, Work work)
        {
            _busy = true;
            UpdateTray();
            AppConfig cfg = _config.Clone();
            ThreadPool.QueueUserWorkItem(delegate
            {
                string result;
                bool failed = false;
                try
                {
                    result = work(cfg);
                    Log.Write(name + ": " + result);
                }
                catch (Exception ex)
                {
                    failed = true;
                    result = ex.Message;
                    Log.Write(name + " failed: " + ex.Message);
                }
                finally { _busy = false; }

                try
                {
                    BeginInvoke((MethodInvoker)delegate
                    {
                        TakeUpMovedSettings();
                        RefreshStatus();
                        if (!manual) return; // never a pop-up on the kitchen screen from the schedule
                        if (failed) KsDialog.Show(this, "PROBLEM", Theme.Bad, name + " did not work. " + result);
                        else KsDialog.Show(this, "DONE", Theme.Done, result);
                    });
                }
                catch { }
            });
        }

        // ---------- the jobs (run off the window's thread) ----------

        static void RememberSnap(CaptureRecord rec)
        {
            Store.SetState("LastCaptureDay", rec.DateText);
            Store.SetState("LastCapture", rec.ServiceLabel + " " + rec.TimeText + ", " + rec.StatsWords());
            // Hover text: "Dinner 21:15, 226 meals, 14 min" fits Windows' 63 characters.
            Store.SetState("LastCaptureShort", rec.ServiceLabel.Replace(" Cover", "") + " " + rec.TimeText
                + (rec.Meals.Length > 0 ? ", " + rec.Meals + " meals" : "") + (rec.KitchenMin.Length > 0 ? ", " + rec.KitchenMin + " min" : ""));
        }

        static string LateNote(DateTime taken, int scheduledMinute)
        {
            return Schedule.IsLate(taken, scheduledMinute) ? "Taken late: set for " + Schedule.Hhmm(scheduledMinute) + "." : "";
        }

        // A manual capture before lunch time is only a test, so the real one still happens.
        string DoLunch(AppConfig cfg, bool manual)
        {
            DateTime now = DateTime.Now, today = now.Date;
            int m = now.Hour * 60 + now.Minute, end = Math.Min(cfg.LunchEndMinute, cfg.DinnerMinute);
            bool inWindow = m >= cfg.LunchMinute && m < end;
            if (manual && !inWindow)
            {
                // Outside the lunch window a capture is only a test: the Current Shift Stats may be another shift.
                string temp = Path.Combine(Path.GetTempPath(), "kitchensnap_test_" + Guid.NewGuid().ToString("N") + ".png");
                try
                {
                    CaptureRecord t = WindowCaptureMailer.CaptureWindowToDisk(cfg, "Lunch Cover", temp);
                    return "Test capture worked at " + t.TimeText + ". Read: " + t.StatsWords() + "." + (t.StatsOk ? "" : " " + t.StatsProblem)
                        + " The Lunch Cover itself is taken between " + cfg.Time1 + " and " + cfg.LunchEnd + ".";
                }
                finally { Store.TryDelete(temp); }
            }
            bool kept;
            CaptureRecord rec = TakeAndKeep(cfg, "lunch", "Lunch Cover", today, -1, out kept, today.AddMinutes(end));
            string read = " Read: " + rec.StatsWords() + "." + (rec.StatsOk ? "" : " " + rec.StatsProblem);
            if (!kept) return "Took another Lunch Cover at " + rec.TimeText + " but kept the earlier one, which read better.";
            return "Lunch Cover saved at " + rec.TimeText + "." + read + " It goes out with the Dinner Cover at " + cfg.Time2 + ".";
        }

        // Saves today's Dinner Cover; a manual one before dinner time goes to a temporary file instead.
        string DoDinner(AppConfig cfg, bool saveAsToday)
        {
            CaptureRecord rec;
            return CaptureDinner(cfg, saveAsToday, out rec);
        }

        string CaptureDinner(AppConfig cfg, bool saveAsToday, out CaptureRecord rec)
        {
            DateTime today = DateTime.Today;
            if (!saveAsToday)
            {
                string temp = Path.Combine(Path.GetTempPath(), "kitchensnap_dinner_" + Guid.NewGuid().ToString("N") + ".png");
                rec = WindowCaptureMailer.CaptureWindowToDisk(cfg, "Dinner Cover", temp);
                return "Dinner Cover taken at " + rec.TimeText + ". Read: " + rec.StatsWords() + ".";
            }
            bool kept;
            CaptureRecord fresh = TakeAndKeep(cfg, "dinner", "Dinner Cover", today, cfg.DinnerMinute, out kept);
            rec = kept ? fresh : Store.LoadRecord("dinner", today);
            if (!kept) return "Took another Dinner Cover at " + fresh.TimeText + " but kept the earlier one, which read better.";
            return "Dinner Cover saved at " + fresh.TimeText + ". Read: " + fresh.StatsWords() + "." + (fresh.StatsOk ? "" : " " + fresh.StatsProblem);
        }

        // Takes a picture to a new file, then keeps it in place of the saved one only if it reads at least as
        // well (a read stats box beats an unread one, a newer read one beats an older one). A failed picture
        // never touches the saved one.
        CaptureRecord TakeAndKeep(AppConfig cfg, string kind, string label, DateTime today, int lateFromMinute, out bool kept, DateTime? mustTakeBefore = null)
        {
            CaptureRecord saved = Store.LoadRecord(kind, today);
            string fresh = Path.Combine(Path.GetTempPath(), "kitchensnap_" + kind + "_" + Guid.NewGuid().ToString("N") + ".png");
            CaptureRecord rec;
            try
            {
                rec = WindowCaptureMailer.CaptureWindowToDisk(cfg, label, fresh, mustTakeBefore);
                int took;
                if (mustTakeBefore != null && Schedule.TryParseTime(rec.TimeText, out took)
                    && (rec.DateText != Store.Day(mustTakeBefore.Value) || took >= mustTakeBefore.Value.Hour * 60 + mustTakeBefore.Value.Minute))
                    throw new CaptureException("The picture was taken at " + rec.TimeText + ", after the lunch shift ended, so it was not kept.");
            }
            catch (Exception ex)
            {
                Store.TryDelete(fresh);
                if (saved == null || !saved.StatsOk)
                    Store.SetNote(today, kind, (saved == null ? "Not captured. " : "Kept an earlier picture that could not be read. ") + "Last try at " + DateTime.Now.ToString("HH:mm") + ": " + ex.Message);
                throw;
            }
            int newMeals, savedMeals;
            NoteReading(rec.StatsOk && !rec.StatsProblem.Contains("differ") && int.TryParse(rec.Meals, out newMeals) ? newMeals : (int?)null, DateTime.Now);
            if (saved != null && saved.StatsOk && rec.StatsOk && int.TryParse(rec.Meals, out newMeals) && int.TryParse(saved.Meals, out savedMeals) && newMeals < savedMeals)
            {
                Store.TryDelete(fresh);
                kept = false;
                Log.Write(label + " at " + rec.TimeText + " read " + newMeals + " meals, fewer than the " + savedMeals + " kept at " + saved.TimeText + ": the ODM has reset, so the earlier one stays.");
                return rec;
            }
            kept = Schedule.Replaces(rec.StatsOk, saved != null, saved != null && saved.StatsOk);
            if (!kept) { Store.TryDelete(fresh); return rec; }
            string final = Store.ImagePath(kind, today);
            File.Copy(fresh, final, true);
            Store.TryDelete(fresh);
            rec.ImagePath = final;
            rec.Note = lateFromMinute >= 0 ? LateNote(DateTime.Now, lateFromMinute) : "";
            Store.SaveRecord(kind, today, rec);
            RememberSnap(rec);
            CoversLog.Note(today, CoversCsv.FromRecord(kind, rec));
            Store.SetNote(today, kind, rec.StatsOk ? "" : "Kept this picture, but " + LowerFirst(rec.StatsProblem));
            return rec;
        }

        // Every meal count read goes here. A drop since the last one is a reset, written to the reset log.
        static readonly object WatchGate = new object();
        static void NoteReading(int? meals, DateTime at)
        {
            if (meals == null) return;
            lock (WatchGate)
            {
                int before;
                DateTime? beforeAt = Store.ParseStamp(Store.GetState("WatchAt"));
                if (int.TryParse(Store.GetState("WatchMeals"), out before) && beforeAt != null && ResetWatch.IsReset(before, meals))
                {
                    string entry = ResetWatch.Entry(beforeAt.Value, at);
                    Store.SetState("ResetLog", string.Join(";", ResetWatch.Add(ResetWatch.Parse(Store.GetState("ResetLog")), entry).ToArray()));
                    Log.Write("The ODM numbers reset: " + before + " meals at " + beforeAt.Value.ToString("HH:mm") + ", " + meals + " at " + at.ToString("HH:mm") + ".");
                    AutoAdjust(before, beforeAt.Value, meals.Value, at);
                }
                Store.SetState("WatchMeals", meals.Value.ToString());
                Store.SetState("WatchAt", Store.Stamp(at));
            }
        }

        // Set when KBSnap moved Lunch shift ends by itself; the window picks the new settings up.
        static volatile bool _settingsMoved;

        static void AutoAdjust(int beforeMeals, DateTime beforeAt, int afterMeals, DateTime afterAt)
        {
            if (beforeAt.Date != afterAt.Date) return;
            AppConfig c = AppConfig.Load();
            int from, end;
            if (!ResetWatch.Adjust(c.LunchMinute, c.LunchEndMinute, beforeAt.Hour * 60 + beforeAt.Minute, afterAt.Hour * 60 + afterAt.Minute, beforeMeals, afterMeals, out from, out end)) return;
            string was = c.LunchEnd, wasFrom = c.Time1;
            c.LunchEnd = Schedule.Hhmm(end);
            c.Time1 = Schedule.Hhmm(from);
            c.Save(false);
            string note = "Lunch shift ends moved from " + was + " to " + c.LunchEnd + (wasFrom != c.Time1 ? " (Lunch Cover from " + wasFrom + " to " + c.Time1 + ")" : "")
                + ": the ODM reset between " + beforeAt.ToString("HH:mm") + " and " + afterAt.ToString("HH:mm") + " on " + Store.Day(afterAt) + ". Change it back in Settings if that is wrong.";
            Store.SetState("AutoChanged", note);
            Store.SetState("AutoChangedDay", Store.Day(afterAt));
            Log.Write(note);
            _settingsMoved = true;
        }

        // On the window's thread: take up settings KBSnap changed by itself, and say so once.
        void TakeUpMovedSettings()
        {
            if (!_settingsMoved) return;
            _settingsMoved = false;
            _config = AppConfig.Load();
            try
            {
                _dtpTime1.Minutes = _config.LunchMinute;
                _dtpLunchEnd.Minutes = _config.LunchEndMinute;
            }
            catch { }
            RefreshStatus();
            try { _trayIcon.ShowBalloonTip(8000, "KBSnap changed a setting", Store.GetState("AutoChanged"), ToolTipIcon.Info); } catch { }
        }

        DateTime _lastWatch = DateTime.MinValue;

        // Between jobs, a silent look every few minutes, so resets are seen even when no picture is due.
        void MaybeWatch(DateTime now)
        {
            if (_busy || (now - _lastWatch).TotalMinutes < ResetWatch.EveryMinutes) return;
            _lastWatch = now;
            AppConfig cfg = _config.Clone();
            _busy = true;
            ThreadPool.QueueUserWorkItem(delegate
            {
                try { CoversLog.Flush(); NoteReading(WindowCaptureMailer.QuietMeals(cfg), DateTime.Now); }
                catch { }
                finally { _busy = false; }
            });
        }

        static string LowerFirst(string x) { return string.IsNullOrEmpty(x) ? "the numbers could not be read." : char.ToLowerInvariant(x[0]) + x.Substring(1); }

        // "lunch 86 meals 20 min, dinner 226 meals 14 min": kitchen numbers only, front of house stays in the body.
        static string SubjectNumbers(CaptureRecord lunch, CaptureRecord dinner)
        {
            return "lunch " + Short(lunch) + ", dinner " + Short(dinner);
        }

        static string Short(CaptureRecord r)
        {
            if (r == null) return "not captured";
            return (r.Meals.Length > 0 ? r.Meals + " meals" : "meals not read") + " " + (r.KitchenMin.Length > 0 ? r.KitchenMin + " min" : "time not read");
        }

        // One plain line a program can read later (for the Kitchen Book). A dash is a number not read.
        static string DataLine(DateTime day, CaptureRecord lunch, CaptureRecord dinner)
        {
            return "KBSnap data v1: pc=" + Environment.MachineName + "; day=" + Store.Day(day) + "; lunch=" + DataPart(lunch) + "; dinner=" + DataPart(dinner) + ";";
        }

        static string DataPart(CaptureRecord r)
        {
            if (r == null) return "none";
            Func<string, string> v = x => string.IsNullOrEmpty(x) ? "-" : x;
            return "meals " + v(r.Meals) + ", kitchen " + v(r.KitchenMin) + ", foh " + v(r.FohMin) + ", at " + v(r.TimeText)
                + (r.StatsProblem.Contains("differ") ? ", counts differ" : "");
        }

        static ReportSection Section(string title, CaptureRecord rec, string note, string notRunning)
        {
            return new ReportSection { Title = title, Record = rec, Missing = note.Length > 0 ? note : notRunning };
        }

        // The daily email always goes out, with whatever pictures exist and the reason for any that do not.
        string DoSendDaily(AppConfig cfg, bool manual)
        {
            DateTime now = DateTime.Now, today = now.Date;
            bool counts = !manual || now.Hour * 60 + now.Minute >= cfg.DinnerMinute;
            CaptureRecord dinner = null;
            string tempDinner = null;
            if (manual)
            {
                try
                {
                    CaptureDinner(cfg, counts, out dinner);
                    if (!counts) tempDinner = dinner.ImagePath;
                }
                catch (Exception ex) { Log.Write("Dinner Cover for Send Now failed: " + ex.Message); }
            }
            else dinner = Store.LoadRecord("dinner", today);

            try
            {
                CaptureRecord lunch = Store.LoadRecord("lunch", today);
                var sections = new List<ReportSection>
                {
                    Section("Lunch Cover", lunch, Store.GetNote(today, "lunch"),
                        now.Hour * 60 + now.Minute < cfg.LunchMinute ? "Not taken yet: set for " + cfg.Time1 + " to " + cfg.LunchEnd + "."
                            : "Not captured between " + cfg.Time1 + " and " + cfg.LunchEnd + ", when the lunch shift ended. KBSnap was not running or could not see the ODM then."),
                    Section("Dinner Cover", dinner, Store.GetNote(today, "dinner"), "Not captured.")
                };
                try
                {
                    WindowCaptureMailer.SendReport(cfg, "Daily Kitchen Cover Report (" + Store.Day(today) + "): " + SubjectNumbers(lunch, dinner), ReportHtml.DayHeading(Store.Day(today), lunch, dinner), sections,
                        ((counts ? "" : "Sent by hand before " + cfg.Time2 + "; the scheduled email still goes out. ") + ResetWatch.Summary(ResetWatch.Parse(Store.GetState("ResetLog")), today)
                        + (Store.GetState("AutoChangedDay") == Store.Day(today) ? " " + Store.GetState("AutoChanged") : "")).Trim(), DataLine(today, lunch, dinner));
                }
                catch (Exception ex)
                {
                    Store.SetState("LastProblemDay", Store.Day(today));
                    Store.SetState("LastProblem", "Email not sent at " + DateTime.Now.ToString("HH:mm") + ": " + ex.Message
                        + (manual ? "" : " Trying again every " + Schedule.SendRetryMinutes + " minutes."));
                    throw;
                }
                Store.SetState("LastEmailTime", DateTime.Now.ToString("HH:mm"));
                Store.SetState("LastProblem", "");
                if (counts)
                {
                    var notes = new List<string>();
                    if (lunch == null) notes.Add("Lunch: " + sections[0].Missing);
                    else if (!string.IsNullOrEmpty(lunch.Note)) notes.Add("Lunch: " + lunch.Note);
                    if (dinner == null) notes.Add("Dinner: " + sections[1].Missing);
                    else if (!string.IsNullOrEmpty(dinner.Note)) notes.Add("Dinner: " + dinner.Note);
                    CoversLog.Note(today, new Dictionary<string, string> { { "Email sent at", DateTime.Now.ToString("HH:mm") }, { "Notes", string.Join(" ", notes.ToArray()) } });
                    Store.SetState("DailySentDate", Store.Day(today));
                    Store.ClearDay(today);
                }
                string summary = "Sent " + (lunch != null ? "Lunch (" + lunch.TimeText + ")" : "no Lunch Cover")
                    + " and " + (dinner != null ? "Dinner (" + dinner.TimeText + ")" : "no Dinner Cover") + " to " + cfg.RecipientEmail + ".";
                return summary;
            }
            finally
            {
                if (tempDinner != null) Store.TryDelete(tempDinner);
            }
        }

        // Days that ended with no email (the screen was off, restarting, or the internet was down).
        string DoSendMissed(AppConfig cfg, List<DateTime> days)
        {
            var sections = new List<ReportSection>();
            var empty = new List<string>();
            var dataLines = new System.Text.StringBuilder();
            foreach (DateTime d in days)
            {
                CaptureRecord lunch = Store.LoadRecord("lunch", d), dinner = Store.LoadRecord("dinner", d);
                string ln = Store.GetNote(d, "lunch"), dn = Store.GetNote(d, "dinner");
                if (lunch == null && dinner == null && ln.Length == 0 && dn.Length == 0) { empty.Add(Store.Day(d)); continue; }
                const string notRunning = "Not captured: KBSnap was not running then.";
                dataLines.Append(DataLine(d, lunch, dinner)).Append(' ');
                sections.Add(new ReportSection { Title = "#" + d.ToString("dddd d MMMM yyyy") });
                sections.Add(Section("Lunch Cover", lunch, ln, notRunning));
                sections.Add(Section("Dinner Cover", dinner, dn, notRunning));
            }
            if (empty.Count > 0)
                sections.Add(new ReportSection
                {
                    Title = "No report",
                    Missing = string.Join(", ", empty.ToArray()) + ". KBSnap was not running at " + cfg.Time1 + " or " + cfg.Time2
                        + ". The kitchen screen may have been off, restarting or waiting at the Windows sign-in."
                });

            string first = Store.Day(days[0]), last = Store.Day(days[days.Count - 1]);
            string range = days.Count == 1 ? first : first + " to " + last;
            WindowCaptureMailer.SendReport(cfg, "Daily Kitchen Cover Report (" + range + ", sent late)",
                "This report could not be sent on the day. Sent " + DateTime.Now.ToString("yyyy-MM-dd HH:mm") + ".", sections, "", dataLines.ToString().Trim());

            foreach (DateTime d in days)
            {
                var v = new Dictionary<string, string> { { "Email sent at", "Late, " + DateTime.Now.ToString("yyyy-MM-dd HH:mm") } };
                CaptureRecord l2 = Store.LoadRecord("lunch", d), d2 = Store.LoadRecord("dinner", d);
                if (l2 == null && d2 == null) v["Notes"] = "No pictures: KBSnap was not running.";
                CoversLog.Note(d, v);
            }
            Store.SetState("MissedReportedDate", last);
            foreach (DateTime d in days) Store.ClearDay(d);
            return "Sent the late report for " + range + ".";
        }
    }
}
