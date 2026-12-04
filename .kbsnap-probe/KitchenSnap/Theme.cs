using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace KitchenSnapApp
{
    // The Kitchen Book's look (css/app.css tokens): charcoal bar, paper page, ink words, orange action,
    // 8 px rectangles for buttons, a coloured left edge for status. Barlow is not on Windows, so
    // Bahnschrift Condensed (Windows 10 and 11) stands in for the display face, Segoe UI for the body.
    public static class Theme
    {
        public static readonly Color Bar = Color.FromArgb(0x2B, 0x2A, 0x27);
        public static readonly Color BarText = Color.FromArgb(0xFB, 0xF8, 0xF1);
        public static readonly Color BarAccent = Color.FromArgb(0xF0, 0x8A, 0x4B);
        public static readonly Color Page = Color.FromArgb(0xFB, 0xFA, 0xF7);
        public static readonly Color Paper = Color.White;
        public static readonly Color Ink = Color.FromArgb(0x1C, 0x1D, 0x1F);
        public static readonly Color Muted = Color.FromArgb(0x55, 0x58, 0x5E);
        public static readonly Color Line = Color.FromArgb(0xE0, 0xDB, 0xCF);
        public static readonly Color Edge = Color.FromArgb(0xD9, 0xD4, 0xC8);
        public static readonly Color Accent = Color.FromArgb(0xC2, 0x45, 0x1A);   // --accent-ink: white text reads on it
        public static readonly Color AccentHover = Color.FromArgb(0xA8, 0x3A, 0x14);
        public static readonly Color Hit = Color.FromArgb(0xFF, 0xF1, 0xE6);
        public static readonly Color Done = Color.FromArgb(0x23, 0x73, 0x47);     // --done-ink
        public static readonly Color Bad = Color.FromArgb(0x9B, 0x27, 0x16);      // --bad-ink

        static string _display;
        public static string DisplayFamily
        {
            get
            {
                if (_display == null)
                {
                    _display = "Segoe UI";
                    try
                    {
                        foreach (FontFamily f in FontFamily.Families)
                            if (f.Name == "Bahnschrift") { _display = "Bahnschrift"; break; }
                    }
                    catch { }
                }
                return _display;
            }
        }

        public static Font Body(float size, FontStyle style = FontStyle.Regular) { return new Font("Segoe UI", size, style); }

        public static Font Display(float size)
        {
            if (DisplayFamily == "Bahnschrift")
            {
                try { return new Font("Bahnschrift SemiBold Condensed", size); } catch { }
                return new Font("Bahnschrift", size, FontStyle.Bold);
            }
            return new Font("Segoe UI", size, FontStyle.Bold);
        }

        public static GraphicsPath Rounded(RectangleF r, float radius)
        {
            var p = new GraphicsPath();
            float d = radius * 2;
            if (d > r.Height) d = r.Height;
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        // Small capitals label above a field: "SEND THE DAILY REPORT TO".
        public static Label Caps(string text)
        {
            return new Label { Text = text.ToUpperInvariant(), Font = Body(8f, FontStyle.Bold), ForeColor = Muted, AutoSize = true, BackColor = Color.Transparent };
        }
    }

    // A rectangle that does something: orange filled (the main action) or paper with an ink edge.
    public class KsButton : Button
    {
        public bool Primary;
        bool _hover, _down;

        public KsButton(string text, bool primary)
        {
            Text = text;
            Primary = primary;
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            Font = Theme.Body(9.5f, FontStyle.Bold);
            Cursor = Cursors.Hand;
            Height = 40;
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
        }

        protected override void OnMouseEnter(EventArgs e) { _hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { _hover = false; _down = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnMouseDown(MouseEventArgs e) { _down = true; Invalidate(); base.OnMouseDown(e); }
        protected override void OnMouseUp(MouseEventArgs e) { _down = false; Invalidate(); base.OnMouseUp(e); }
        protected override void OnGotFocus(EventArgs e) { Invalidate(); base.OnGotFocus(e); }
        protected override void OnLostFocus(EventArgs e) { Invalidate(); base.OnLostFocus(e); }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Parent != null ? Parent.BackColor : Theme.Page);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            var r = new RectangleF(1.5f, 1.5f, Width - 3f, Height - 3f);
            Color fill = Primary ? (_down || _hover ? Theme.AccentHover : Theme.Accent) : (_down ? Theme.Hit : _hover ? Theme.Page : Theme.Paper);
            Color text = Primary ? Color.White : Theme.Ink;
            if (!Enabled) { fill = Theme.Line; text = Theme.Muted; }
            using (GraphicsPath p = Theme.Rounded(r, 8))
            {
                using (var b = new SolidBrush(fill)) g.FillPath(b, p);
                if (!Primary) using (var pen = new Pen(Theme.Ink, 1.5f)) g.DrawPath(pen, p);
                if (Focused && ShowFocusCues)
                    using (GraphicsPath f = Theme.Rounded(new RectangleF(-0.5f + 1, -0.5f + 1, Width - 2f, Height - 2f), 9))
                    using (var pen = new Pen(Theme.Accent, 2f)) g.DrawPath(pen, f);
            }
            TextRenderer.DrawText(g, Text.Replace("&&", "&"), Font, new Rectangle(0, 0, Width, Height), text,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
        }
    }

    // A white field with the book's rounded edge; the edge turns orange while typing.
    public class KsField : Panel
    {
        public readonly TextBox Box;

        public KsField(string text)
        {
            BackColor = Theme.Page;
            Height = 38;
            Padding = new Padding(10, 9, 10, 6);
            Box = new TextBox { BorderStyle = BorderStyle.None, Font = Theme.Body(10.5f), ForeColor = Theme.Ink, BackColor = Theme.Paper, Text = text, Dock = DockStyle.Fill };
            Box.GotFocus += delegate { Invalidate(); };
            Box.LostFocus += delegate { Invalidate(); };
            Controls.Add(Box);
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
            Cursor = Cursors.IBeam;
            Click += delegate { Box.Focus(); };
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Parent != null ? Parent.BackColor : Theme.Page);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            using (GraphicsPath p = Theme.Rounded(new RectangleF(1, 1, Width - 2.5f, Height - 2.5f), 8))
            {
                using (var b = new SolidBrush(Theme.Paper)) g.FillPath(b, p);
                using (var pen = new Pen(Box.Focused ? Theme.Accent : Theme.Ink, Box.Focused ? 2f : 1.2f)) g.DrawPath(pen, p);
            }
        }
    }

    // The status card, like an Inbox row: a small capitals word, a sentence, and a 4 px left edge whose
    // colour matches the word (green done, orange waiting, red problem). The word carries the meaning too.
    public class KsStatus : Control
    {
        public string Kind = "WAITING";
        public Color EdgeColor = Theme.Accent;

        public KsStatus()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw | ControlStyles.SupportsTransparentBackColor, true);
            Font = Theme.Body(9.5f);
        }

        public void Set(string kind, Color edge, string text)
        {
            Kind = kind; EdgeColor = edge; Text = text;
            Invalidate();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Parent != null ? Parent.BackColor : Theme.Page);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            var r = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
            using (GraphicsPath p = Theme.Rounded(r, 8))
            {
                using (var b = new SolidBrush(Theme.Paper)) g.FillPath(b, p);
                using (var pen = new Pen(Theme.Line, 1f)) g.DrawPath(pen, p);
                g.SetClip(p);
                using (var b = new SolidBrush(EdgeColor)) g.FillRectangle(b, 0, 0, 4 * g.DpiX / 96f, Height);
                g.ResetClip();
            }
            float s = g.DpiX / 96f;
            int x = (int)(16 * s);
            Color word = EdgeColor.GetBrightness() > 0.55f ? Theme.Muted : EdgeColor; // a light edge keeps readable words
            using (Font caps = Theme.Body(7.5f, FontStyle.Bold))
                TextRenderer.DrawText(g, Kind, caps, new Rectangle(x, (int)(10 * s), Width - x - 10, (int)(16 * s)), word, TextFormatFlags.NoPrefix);
            TextRenderer.DrawText(g, Text, Font, new Rectangle(x, (int)(28 * s), Width - x - 12, Height - (int)(34 * s)), Theme.Ink,
                TextFormatFlags.WordBreak | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
        }
    }

    // The charcoal top bar: a small orange label, the name, and the version on the right.
    public class KsHeader : Control
    {
        public string Kicker = "KITCHEN BOOK", Title = "KBSnap", Right = "";

        public KsHeader()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
            BackColor = Theme.Bar;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Theme.Bar);
            float s = g.DpiX / 96f;
            using (Font k = Theme.Body(8f, FontStyle.Bold))
                TextRenderer.DrawText(g, Kicker, k, new Point((int)(22 * s), (int)(16 * s)), Theme.BarAccent, TextFormatFlags.NoPrefix);
            using (Font t = Theme.Display(22f))
                TextRenderer.DrawText(g, Title, t, new Point((int)(19 * s), (int)(32 * s)), Theme.BarText, TextFormatFlags.NoPrefix);
            if (Right.Length > 0)
                using (Font v = Theme.Body(8.5f))
                {
                    Size sz = TextRenderer.MeasureText(Right, v);
                    TextRenderer.DrawText(g, Right, v, new Point(Width - sz.Width - (int)(20 * g.DpiX / 96f), (int)(20 * g.DpiX / 96f)), Color.FromArgb(0xC9, 0xC3, 0xB6), TextFormatFlags.NoPrefix);
                }
        }
    }
}

namespace KitchenSnapApp
{
    // The book's tick box: a rounded ink square with a white tick when on, an ink outline when off.
    public class KsCheck : Control
    {
        bool _checked;
        public event EventHandler CheckedChanged;

        public KsCheck(string text, bool on)
        {
            Text = text;
            _checked = on;
            Font = Theme.Body(9.5f);
            ForeColor = Theme.Ink;
            Height = 30;
            Cursor = Cursors.Hand;
            TabStop = true;
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw | ControlStyles.Selectable, true);
        }

        public bool Checked
        {
            get { return _checked; }
            set { if (_checked == value) return; _checked = value; Invalidate(); if (CheckedChanged != null) CheckedChanged(this, EventArgs.Empty); }
        }

        protected override void OnClick(EventArgs e) { Focus(); Checked = !Checked; base.OnClick(e); }
        protected override void OnKeyDown(KeyEventArgs e) { if (e.KeyCode == Keys.Space) { Checked = !Checked; e.Handled = true; } base.OnKeyDown(e); }
        protected override void OnGotFocus(EventArgs e) { Invalidate(); base.OnGotFocus(e); }
        protected override void OnLostFocus(EventArgs e) { Invalidate(); base.OnLostFocus(e); }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Parent != null ? Parent.BackColor : Theme.Page);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            float s = g.DpiX / 96f, size = 22 * s, y = (Height - size) / 2f;
            var box = new RectangleF(1.5f * s, y, size, size);
            using (GraphicsPath p = Theme.Rounded(box, 5 * s))
            {
                if (_checked)
                {
                    using (var b = new SolidBrush(Theme.Ink)) g.FillPath(b, p);
                    using (var pen = new Pen(Color.White, 2.4f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round, LineJoin = LineJoin.Round })
                        g.DrawLines(pen, new[] { new PointF(box.X + size * .24f, box.Y + size * .52f), new PointF(box.X + size * .43f, box.Y + size * .71f), new PointF(box.X + size * .77f, box.Y + size * .31f) });
                }
                else
                {
                    using (var b = new SolidBrush(Theme.Paper)) g.FillPath(b, p);
                    using (var pen = new Pen(Theme.Ink, 1.6f * s)) g.DrawPath(pen, p);
                }
            }
            if (Focused && ShowFocusCues)
                using (GraphicsPath f = Theme.Rounded(new RectangleF(box.X - 2.5f * s, box.Y - 2.5f * s, size + 5 * s, size + 5 * s), 7 * s))
                using (var pen = new Pen(Theme.Accent, 2f * s)) g.DrawPath(pen, f);
            int x = (int)(box.Right + 10 * s);
            TextRenderer.DrawText(g, Text, Font, new Rectangle(x, 0, Width - x, Height), ForeColor, TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
        }
    }

    // A 24-hour time in the book's rounded field: type "1559" or "15:59", or step a minute with the arrows,
    // the mouse wheel or the arrow keys. A time that does not exist goes back to the last good one.
    public class KsTime : Panel
    {
        readonly TextBox _box;
        int _minutes;
        Rectangle _up, _down;

        public KsTime(int minutes)
        {
            _minutes = Math.Max(0, Math.Min(1439, minutes));
            BackColor = Theme.Page;
            Height = 40;
            Padding = new Padding(12, 8, 30, 6);
            _box = new TextBox { BorderStyle = BorderStyle.None, Font = Theme.Body(12f, FontStyle.Bold), ForeColor = Theme.Ink, BackColor = Theme.Paper, Dock = DockStyle.Fill, MaxLength = 5, Text = Schedule.Hhmm(_minutes) };
            _box.GotFocus += delegate { Invalidate(); BeginInvoke((MethodInvoker)delegate { _box.SelectAll(); }); };
            _box.LostFocus += delegate { Commit(); Invalidate(); };
            _box.KeyDown += delegate (object o, KeyEventArgs e)
            {
                if (e.KeyCode == Keys.Up) { Step(1); e.Handled = true; }
                else if (e.KeyCode == Keys.Down) { Step(-1); e.Handled = true; }
                else if (e.KeyCode == Keys.Enter) { Commit(); }
            };
            _box.MouseWheel += delegate (object o, MouseEventArgs e) { Step(e.Delta > 0 ? 1 : -1); };
            Controls.Add(_box);
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
        }

        public int Minutes
        {
            get { Commit(); return _minutes; }
            set { _minutes = Math.Max(0, Math.Min(1439, value)); _box.Text = Schedule.Hhmm(_minutes); }
        }

        public string Hhmm { get { return Schedule.Hhmm(Minutes); } }

        void Step(int by)
        {
            Commit();
            Minutes = (_minutes + by + 1440) % 1440;
            _box.SelectAll();
        }

        void Commit()
        {
            string t = _box.Text.Trim().Replace(".", ":");
            if (t.Length == 4 && t.IndexOf(':') < 0) t = t.Substring(0, 2) + ":" + t.Substring(2);
            if (t.Length == 3 && t.IndexOf(':') < 0) t = "0" + t.Substring(0, 1) + ":" + t.Substring(1);
            int m;
            if (Schedule.TryParseTime(t, out m)) _minutes = m;
            if (_box.Text != Schedule.Hhmm(_minutes)) _box.Text = Schedule.Hhmm(_minutes);
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            if (_up.Contains(e.Location)) Step(1);
            else if (_down.Contains(e.Location)) Step(-1);
            else _box.Focus();
            base.OnMouseDown(e);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Parent != null ? Parent.BackColor : Theme.Page);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            float s = g.DpiX / 96f;
            bool focused = _box.Focused;
            using (GraphicsPath p = Theme.Rounded(new RectangleF(1, 1, Width - 2.5f, Height - 2.5f), 8))
            {
                using (var b = new SolidBrush(Theme.Paper)) g.FillPath(b, p);
                using (var pen = new Pen(focused ? Theme.Accent : Theme.Ink, focused ? 2f : 1.2f)) g.DrawPath(pen, p);
            }
            int w = (int)(22 * s), x = Width - w - (int)(6 * s), mid = Height / 2;
            _up = new Rectangle(x, 3, w, mid - 3);
            _down = new Rectangle(x, mid, w, Height - mid - 3);
            using (var b = new SolidBrush(Theme.Muted))
            {
                float cx = x + w / 2f, h = 4 * s;
                g.FillPolygon(b, new[] { new PointF(cx - h, mid - 3 * s), new PointF(cx + h, mid - 3 * s), new PointF(cx, mid - 3 * s - h) });
                g.FillPolygon(b, new[] { new PointF(cx - h, mid + 3 * s), new PointF(cx + h, mid + 3 * s), new PointF(cx, mid + 3 * s + h) });
            }
        }
    }
}
