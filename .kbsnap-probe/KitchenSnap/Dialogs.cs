using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace KitchenSnapApp
{
    // Messages in the book's look: the charcoal bar, a coloured word (with the word saying it, not only the
    // colour), the message, and the orange button. Replaces the plain Windows message boxes.
    public class KsDialog : Form
    {
        public static void Show(IWin32Window owner, string kind, Color edge, string message)
        {
            using (var d = new KsDialog(kind, edge, message, false)) d.ShowDialog(owner);
        }

        public static bool Ask(IWin32Window owner, string kind, string message, string yes, string no)
        {
            using (var d = new KsDialog(kind, Theme.Accent, message, true, yes, no)) return d.ShowDialog(owner) == DialogResult.Yes;
        }

        KsDialog(string kind, Color edge, string message, bool ask, string yes = "OK", string no = "Cancel")
        {
            AutoScaleDimensions = new SizeF(96F, 96F);
            AutoScaleMode = AutoScaleMode.Dpi;
            Text = "KBSnap";
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = MinimizeBox = false;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Theme.Page;
            Font = Theme.Body(10f);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            Size text = TextRenderer.MeasureText(message, Font, new Size(380, 1000), TextFormatFlags.WordBreak);
            int h = Math.Max(40, text.Height + 8);
            ClientSize = new Size(440, 66 + 30 + h + 76);
            Controls.Add(new KsHeader { Dock = DockStyle.Top, Height = 66, Kicker = "KITCHENSNAP", Title = Title(kind) });
            Controls.Add(new Label { Text = kind, Font = Theme.Body(8f, FontStyle.Bold), ForeColor = edge.GetBrightness() > 0.55f ? Theme.Muted : edge, Location = new Point(28, 82), AutoSize = true });
            Controls.Add(new Panel { BackColor = edge, Location = new Point(20, 80), Size = new Size(4, h + 26) });
            Controls.Add(new Label { Text = message, Font = Font, ForeColor = Theme.Ink, Location = new Point(28, 102), Size = new Size(392, h), UseMnemonic = false });

            var ok = new KsButton(yes, true) { Location = new Point(ask ? 300 : 320, ClientSize.Height - 58), Width = ask ? 120 : 100, Height = 40 };
            ok.Click += delegate { DialogResult = ask ? DialogResult.Yes : DialogResult.OK; Close(); };
            Controls.Add(ok);
            AcceptButton = ok;
            if (ask)
            {
                var cancel = new KsButton(no, false) { Location = new Point(170, ClientSize.Height - 58), Width = 120, Height = 40 };
                cancel.Click += delegate { DialogResult = DialogResult.No; Close(); };
                Controls.Add(cancel);
                CancelButton = cancel;
            }
        }

        static string Title(string kind)
        {
            if (kind == "PROBLEM") return "Something needs a look";
            if (kind == "DONE") return "Done";
            if (kind == "CHECK") return "Please check";
            return "KBSnap";
        }
    }

    public enum StepState { Waiting, Running, Ok, Warn, Fail }

    // The Check everything list: one row per step, ticked off as it goes, with what was found in words.
    public class KsChecklist : Form
    {
        sealed class Row { public string Name, Detail = ""; public StepState State = StepState.Waiting; }

        readonly List<Row> _rows = new List<Row>();
        readonly Panel _list;
        readonly KsButton _close;
        readonly Label _summary;

        public KsChecklist(string[] steps)
        {
            AutoScaleDimensions = new SizeF(96F, 96F);
            AutoScaleMode = AutoScaleMode.Dpi;
            Text = "KBSnap check";
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = MinimizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Theme.Page;
            Font = Theme.Body(9.5f);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            foreach (string s in steps) _rows.Add(new Row { Name = s });
            int listH = steps.Length * 58;
            ClientSize = new Size(480, 66 + 20 + listH + 110);
            Controls.Add(new KsHeader { Dock = DockStyle.Top, Height = 66, Kicker = "KITCHENSNAP", Title = "Check everything" });
            _list = new DoubleBufferedPanel { Location = new Point(20, 82), Size = new Size(440, listH), BackColor = Theme.Page };
            _list.Paint += PaintRows;
            Controls.Add(_list);
            _summary = new Label { Location = new Point(20, 90 + listH), Size = new Size(440, 40), ForeColor = Theme.Muted, Text = "Checking, this takes up to a minute..." };
            Controls.Add(_summary);
            _close = new KsButton("Close", true) { Location = new Point(360, ClientSize.Height - 56), Width = 100, Height = 40, Enabled = false };
            _close.Click += delegate { Close(); };
            Controls.Add(_close);
        }

        sealed class DoubleBufferedPanel : Panel { public DoubleBufferedPanel() { DoubleBuffered = true; } }

        // Safe from any thread.
        public void Set(int i, StepState state, string detail)
        {
            if (IsDisposed) return;
            if (InvokeRequired) { try { BeginInvoke((MethodInvoker)delegate { Set(i, state, detail); }); } catch { } return; }
            _rows[i].State = state;
            _rows[i].Detail = detail ?? "";
            _list.Invalidate();
        }

        public void Finish(string summary, bool allGood)
        {
            if (IsDisposed) return;
            if (InvokeRequired) { try { BeginInvoke((MethodInvoker)delegate { Finish(summary, allGood); }); } catch { } return; }
            _summary.Text = summary;
            _summary.ForeColor = allGood ? Theme.Done : Theme.Ink;
            _close.Enabled = true;
            _close.Focus();
        }

        void PaintRows(object sender, PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            float s = g.DpiX / 96f;
            int rowH = _list.Height / Math.Max(1, _rows.Count);
            using (Font bold = Theme.Body(9.5f, FontStyle.Bold))
            using (Font small = Theme.Body(8.5f))
                for (int i = 0; i < _rows.Count; i++)
                {
                    Row r = _rows[i];
                    int y = i * rowH;
                    float d = 22 * s, cx = 2 * s, cy = y + 8 * s;
                    Color c = r.State == StepState.Ok ? Theme.Done : r.State == StepState.Fail ? Theme.Bad : r.State == StepState.Warn ? Theme.Accent : Theme.Line;
                    using (var b = new SolidBrush(r.State == StepState.Waiting || r.State == StepState.Running ? Theme.Paper : c)) g.FillEllipse(b, cx, cy, d, d);
                    using (var pen = new Pen(r.State == StepState.Running ? Theme.Accent : c, 2f * s)) g.DrawEllipse(pen, cx, cy, d, d);
                    using (var pen = new Pen(Color.White, 2.4f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                    {
                        if (r.State == StepState.Ok) g.DrawLines(pen, new[] { new PointF(cx + d * .26f, cy + d * .52f), new PointF(cx + d * .44f, cy + d * .7f), new PointF(cx + d * .75f, cy + d * .32f) });
                        else if (r.State == StepState.Fail) { g.DrawLine(pen, cx + d * .32f, cy + d * .32f, cx + d * .68f, cy + d * .68f); g.DrawLine(pen, cx + d * .68f, cy + d * .32f, cx + d * .32f, cy + d * .68f); }
                        else if (r.State == StepState.Warn) { g.DrawLine(pen, cx + d * .5f, cy + d * .26f, cx + d * .5f, cy + d * .56f); g.FillEllipse(Brushes.White, cx + d * .42f, cy + d * .66f, d * .16f, d * .16f); }
                    }
                    int x = (int)(36 * s);
                    string word = r.State == StepState.Ok ? "" : r.State == StepState.Fail ? "  PROBLEM" : r.State == StepState.Warn ? "  CHECK" : r.State == StepState.Running ? "  checking..." : "";
                    TextRenderer.DrawText(g, r.Name + word, bold, new Point(x, (int)(y + 6 * s)), r.State == StepState.Fail ? Theme.Bad : Theme.Ink, TextFormatFlags.NoPrefix);
                    TextRenderer.DrawText(g, r.Detail, small, new Rectangle(x, (int)(y + 26 * s), _list.Width - x, rowH - (int)(26 * s)), Theme.Muted,
                        TextFormatFlags.WordBreak | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
                }
        }
    }
}
