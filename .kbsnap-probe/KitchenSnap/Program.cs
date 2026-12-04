using System;
using System.Threading;
using System.Windows.Forms;

namespace KitchenSnapApp
{
    internal static class Program
    {
        [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();
        public const string VersionText = "1.4";
        public const string ShowSettingsEvent = "Local\\KitchenSnapShowSettings";
        const string MutexName = "Local\\KitchenSnapTrayAppMutex"; // same name as 1.0

        static bool Acquire(Mutex m, int ms)
        {
            try { return m.WaitOne(ms); }
            catch (AbandonedMutexException) { return true; } // the other copy was closed
        }

        [STAThread]
        static void Main(string[] args)
        {
            // Sharp text on scaled screens; set before any window, so the window scales itself (AutoScaleMode.Dpi).
            try { SetProcessDPIAware(); } catch { }
            // A test mode for checking the reading on a Windows machine: KBSnap.exe --probe <results.txt> <picture.png>...
            if (args != null && args.Length >= 3 && args[0] == "--probe")
            {
                var lines = new System.Collections.Generic.List<string>();
                var dump = new System.Text.StringBuilder();
                for (int i = 2; i < args.Length; i++)
                {
                    WindowCaptureMailer.ProbeDump = new System.Text.StringBuilder();
                    lines.Add(System.IO.Path.GetFileName(args[i]) + ": " + WindowCaptureMailer.Probe(args[i]));
                    dump.AppendLine(System.IO.Path.GetFileName(args[i])).Append(WindowCaptureMailer.ProbeDump);
                }
                WindowCaptureMailer.ProbeDump = null;
                System.IO.File.WriteAllLines(args[1], lines.ToArray());
                System.IO.File.WriteAllText(args[1] + ".words.txt", dump.ToString());
                return;
            }
            bool tray = false;
            if (args != null)
                foreach (string a in args)
                    if (string.Equals(a, "--tray", StringComparison.OrdinalIgnoreCase)) tray = true;

            AppDomain.CurrentDomain.UnhandledException += delegate (object s, UnhandledExceptionEventArgs e)
            {
                Log.Write("Crashed: " + e.ExceptionObject);
            };
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
            Application.ThreadException += delegate (object s, ThreadExceptionEventArgs e)
            {
                Log.Write("Error kept running: " + e.Exception);
            };

            using (var mutex = new Mutex(false, MutexName))
            {
                if (!Acquire(mutex, 0))
                {
                    // Start-up and the watchdog: already running is the normal case, stay quiet.
                    if (tray) return;
                    if (!Installer.TakeOverFromOtherCopies() || !Acquire(mutex, 8000))
                    {
                        try { EventWaitHandle.OpenExisting(ShowSettingsEvent).Set(); }
                        catch
                        {
                            Application.EnableVisualStyles();
                            KsDialog.Show(null, "ALREADY RUNNING", Theme.Done, "KBSnap is already running. Its KB icon is in the system tray, next to the clock.");
                        }
                        return;
                    }
                }

                try
                {
                    Log.Write("KBSnap " + VersionText + " started" + (tray ? " by Windows" : " by hand") + " from " + Application.ExecutablePath);
                    Application.EnableVisualStyles();
                    Application.SetCompatibleTextRenderingDefault(false);
                    AppConfig config = AppConfig.Load();
                    Application.Run(new MainForm(config, tray && config.IsConfigured()));
                    Log.Write("KBSnap closed.");
                }
                finally
                {
                    try { mutex.ReleaseMutex(); } catch { }
                }
            }
        }
    }
}
