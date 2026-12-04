using System;
using System.Collections.Generic;

namespace KitchenSnapApp
{
    // The ODM's small white "<" button that opens the Current Shift Stats again once someone folds them away.
    // It sits just under the ODM's ONLINE word, on the dark grey page. Found from the picture only, and only
    // when exactly one button fits: no match, or more than one, and KBSnap taps nothing.
    public static class FoldButton
    {
        public sealed class Spot
        {
            public int Left, Top, Width, Height;
            public int CenterX { get { return Left + Width / 2; } }
            public int CenterY { get { return Top + Height / 2; } }
        }

        static bool White(int rgb) { return ((rgb >> 16) & 255) >= 235 && ((rgb >> 8) & 255) >= 235 && (rgb & 255) >= 235; }

        // rgb(x, y) gives 0xRRGGBB for a pixel of the picture; online is where ONLINE was read, in the same pixels.
        public static Spot Find(int width, int height, Func<int, int, int> rgb, OcrWordBox online, float scale, out string why)
        {
            why = "";
            if (online == null) { why = "the ODM's ONLINE word was not seen"; return null; }
            if (scale <= 0) scale = 1f;
            int x0 = Math.Max(0, (int)(online.X - 90 * scale)), x1 = Math.Min(width, (int)Math.Ceiling(online.Right + 90 * scale));
            int y0 = Math.Max(0, (int)Math.Ceiling(online.Y + online.H)), y1 = Math.Min(height, (int)(online.Y + online.H + 110 * scale));
            if (x1 - x0 < 10 || y1 - y0 < 10) { why = "no room under ONLINE"; return null; }

            int w = x1 - x0, h = y1 - y0;
            var white = new bool[w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    white[y * w + x] = White(rgb(x0 + x, y0 + y));

            var seen = new bool[w * h];
            var found = new List<Spot>();
            var queue = new Queue<int>();
            bool open = false; // the stats box itself is there: the same button then folds them, so never tap
            for (int start = 0; start < white.Length; start++)
            {
                if (!white[start] || seen[start]) continue;
                int count = 0, l = w, t = h, r = -1, b = -1;
                bool edge = false;
                seen[start] = true; queue.Enqueue(start);
                while (queue.Count > 0)
                {
                    int p = queue.Dequeue(), px = p % w, py = p / w;
                    count++;
                    if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > b) b = py;
                    if (px == 0 || py == 0 || px == w - 1 || py == h - 1) edge = true; // part of something bigger
                    if (px > 0) Visit(p - 1, white, seen, queue);
                    if (px < w - 1) Visit(p + 1, white, seen, queue);
                    if (py > 0) Visit(p - w, white, seen, queue);
                    if (py < h - 1) Visit(p + w, white, seen, queue);
                }
                int bw = r - l + 1, bh = b - t + 1;
                if (bw >= 100 * scale && bh >= 40 * scale) open = true;
                if (edge) continue;
                if (bw < 14 * scale || bw > 80 * scale || bh < 10 * scale || bh > 50 * scale) continue; // a button's size
                if (bw < bh) continue;                                                                    // wider than tall
                if (count < bw * bh * 0.75) continue;                                                     // a filled box, not text
                int inside = 0;                                                                           // the arrow drawn on it
                for (int y = t; y <= b; y++) for (int x = l; x <= r; x++) if (!white[y * w + x]) inside++;
                if (inside < 3) continue;
                int ring = 0, ringWhite = 0;                                                              // dark page all round
                for (int y = t - 2; y <= b + 2; y++)
                    for (int x = l - 2; x <= r + 2; x++)
                    {
                        if (x >= l && x <= r && y >= t && y <= b) continue;
                        if (x < 0 || y < 0 || x >= w || y >= h) continue;
                        ring++; if (white[y * w + x]) ringWhite++;
                    }
                if (ring == 0 || ringWhite > ring / 10) continue;
                found.Add(new Spot { Left = x0 + l, Top = y0 + t, Width = bw, Height = bh });
            }
            if (open) { why = "the stats box looks open under ONLINE (the button there would fold it)"; return null; }
            if (found.Count == 1) return found[0];
            why = found.Count == 0 ? "no \"<\" button under ONLINE" : found.Count + " white buttons under ONLINE, so none was tapped";
            return null;
        }

        static void Visit(int q, bool[] white, bool[] seen, Queue<int> queue)
        {
            if (white[q] && !seen[q]) { seen[q] = true; queue.Enqueue(q); }
        }
    }
}
