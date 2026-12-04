using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace KitchenSnapApp
{
    // Keeps KBSnap running: a fixed home for the program, the Windows start-up entry,
    // a watchdog task that starts it again if it stops, and no sleep while it runs.
    public static class Installer
    {
        const string RunKey = "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run";
        const string RunName = "KBSnap";
        const string TaskName = "KBSnap watchdog";

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        static extern bool DeleteFile(string path);

        [DllImport("kernel32.dll")]
        static extern uint SetThreadExecutionState(uint flags);
        const uint ES_CONTINUOUS = 0x80000000, ES_SYSTEM_REQUIRED = 0x00000001;

        public static string InstalledExe { get { return Path.Combine(AppConfig.GetAppDataDir(), "KBSnap.exe"); } }

        public static string CurrentExe { get { return Application.ExecutablePath; } }

        static bool SamePath(string a, string b)
        {
            try { return string.Equals(Path.GetFullPath(a), Path.GetFullPath(b), StringComparison.OrdinalIgnoreCase); }
            catch { return false; }
        }

        // The "downloaded from the internet" mark can stop a program starting by itself.
        static void Unblock(string path)
        {
            try { DeleteFile(path + ":Zone.Identifier"); } catch { }
        }

        static bool SameFile(string a, string b)
        {
            try
            {
                if (!File.Exists(a) || !File.Exists(b)) return false;
                byte[] x = File.ReadAllBytes(a), y = File.ReadAllBytes(b);
                if (x.Length != y.Length) return false;
                for (int i = 0; i < x.Length; i++) if (x[i] != y[i]) return false;
                return true;
            }
            catch { return false; }
        }

        // Copies this program to %LOCALAPPDATA%\KitchenSnap so start-up never points at Downloads.
        public static string EnsureInstalledCopy()
        {
            string current = CurrentExe, installed = InstalledExe;
            Unblock(current);
            if (SamePath(current, installed)) return installed;
            try
            {
                if (!SameFile(current, installed))
                {
                    File.Copy(current, installed, true);
                    Log.Write("Copied KBSnap to " + installed);
                }
                Unblock(installed);
                return installed;
            }
            catch (Exception ex)
            {
                Log.Write("Could not copy KBSnap to its folder, using " + current + ": " + ex.Message);
                return current;
            }
        }

        // The old name's start-up entry, watchdog task and program copy are taken away once, so only KBSnap starts.
        static void RemoveOldName()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(RunKey, true))
                    if (key != null && key.GetValue("KitchenSnap") != null) { key.DeleteValue("KitchenSnap", false); Log.Write("Removed the old KitchenSnap start-up entry."); }
            }
            catch { }
            string old = Path.Combine(AppConfig.GetAppDataDir(), "KitchenSnap.exe");
            if (File.Exists(old) && !SamePath(old, CurrentExe)) { try { File.Delete(old); Log.Write("Removed the old KitchenSnap.exe copy."); } catch { } }
            ThreadPool.QueueUserWorkItem(delegate { RunSchtasks("/Delete /F /TN \"KitchenSnap watchdog\"", true); });
        }

        public static void ApplyAutoStart(bool enable)
        {
            RemoveOldName();
            string exe = enable ? EnsureInstalledCopy() : CurrentExe;
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(RunKey, true))
                {
                    if (key != null)
                    {
                        if (enable) key.SetValue(RunName, "\"" + exe + "\" --tray");
                        else if (key.GetValue(RunName) != null) key.DeleteValue(RunName, false);
                    }
                }
            }
            catch (Exception ex) { Log.Write("Start-up entry failed: " + ex.Message); }

            // The watchdog runs in the background so the settings window never waits for it.
            ThreadPool.QueueUserWorkItem(delegate
            {
                if (enable)
                    RunSchtasks("/Create /F /SC MINUTE /MO 10 /TN \"" + TaskName + "\" /TR \"\\\"" + exe + "\\\" --tray\"");
                else
                    RunSchtasks("/Delete /F /TN \"" + TaskName + "\"");
            });
        }

        // For Check everything: the start-up entry points at KBSnap's own copy, and the watchdog task is there.
        public static StepState CheckStartUp(bool wanted, out string detail)
        {
            if (!wanted) { detail = "Start by itself when Windows starts is off. After a restart someone must open KBSnap."; return StepState.Warn; }
            string run = "";
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(RunKey, false))
                    if (key != null) run = key.GetValue(RunName) as string ?? "";
            }
            catch { }
            bool entry = run.IndexOf(InstalledExe, StringComparison.OrdinalIgnoreCase) >= 0 && File.Exists(InstalledExe);
            bool task = false;
            try
            {
                var psi = new ProcessStartInfo("schtasks.exe", "/Query /TN \"" + TaskName + "\"") { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
                using (Process p = Process.Start(psi)) { p.StandardOutput.ReadToEnd(); p.WaitForExit(15000); task = p.ExitCode == 0; }
            }
            catch { }
            if (entry && task) { detail = "Starts with Windows from " + InstalledExe + ", and the watchdog starts it again if it stops."; return StepState.Ok; }
            if (!entry) { detail = "The Windows start-up entry is missing or points elsewhere. Press Save and hide, then check again."; return StepState.Fail; }
            detail = "Starts with Windows, but the watchdog task is missing, so a crash is not restarted. Press Save and hide, then check again.";
            return StepState.Warn;
        }

        static void RunSchtasks(string args, bool quiet = false)
        {
            try
            {
                var psi = new ProcessStartInfo("schtasks.exe", args);
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                psi.RedirectStandardOutput = true;
                psi.RedirectStandardError = true;
                using (Process p = Process.Start(psi))
                {
                    string output = p.StandardOutput.ReadToEnd() + p.StandardError.ReadToEnd();
                    p.WaitForExit(15000);
                    if (!quiet) Log.Write("Watchdog task: " + (p.ExitCode == 0 ? "ok" : "exit " + p.ExitCode + " " + output));
                }
            }
            catch (Exception ex) { Log.Write("Watchdog task failed: " + ex.Message); }
        }

        // Lets the screen turn off but stops the PC going to sleep while KBSnap runs.
        public static void KeepAwake()
        {
            try { SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED); } catch { }
        }

        // Opened by hand while another copy runs. A different file (an older or newer download)
        // is closed so this one takes over. The same file just shows its settings.
        // Returns true when this copy should carry on.
        public static bool TakeOverFromOtherCopies()
        {
            bool closedAny = false, sameCopyRunning = false;
            int me = Process.GetCurrentProcess().Id;
            foreach (Process p in Process.GetProcesses())
            {
                try
                {
                    if (p.Id == me || !(p.ProcessName.StartsWith("KBSnap", StringComparison.OrdinalIgnoreCase)
                        || p.ProcessName.StartsWith("KitchenSnap", StringComparison.OrdinalIgnoreCase))) continue; // KitchenSnap was its old name
                    string path = "";
                    try { path = p.MainModule.FileName; } catch { }
                    if (path.Length > 0 && SamePath(path, CurrentExe) && SameFile(path, CurrentExe)) { sameCopyRunning = true; continue; }
                    Log.Write("Closing the other KBSnap so this one takes over: " + path);
                    p.Kill();
                    p.WaitForExit(5000);
                    closedAny = true;
                }
                catch (Exception ex) { Log.Write("Could not close the other KBSnap: " + ex.Message); }
            }
            return closedAny && !sameCopyRunning;
        }
    }
}
