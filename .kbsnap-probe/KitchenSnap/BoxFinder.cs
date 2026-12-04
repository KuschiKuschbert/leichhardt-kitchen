using System;

namespace KitchenSnapApp
{
    // Grows the area of the words out to the edges of the light box they sit in, so the saved picture
    // shows the whole box as it was on screen. Pure logic: the caller says which pixels are light.
    public static class BoxFinder
    {
        public struct Box
        {
            public int Left, Top, Right, Bottom; // Right and Bottom are exclusive
            public Box(int l, int t, int r, int b) { Left = l; Top = t; Right = r; Bottom = b; }
            public int Width { get { return Right - Left; } }
            public int Height { get { return Bottom - Top; } }
        }

        static bool MostlyLight(Func<int, int, bool> light, int x0, int x1, int y0, int y1)
        {
            int n = 0, yes = 0;
            for (int y = y0; y < y1; y++)
                for (int x = x0; x < x1; x++) { n++; if (light(x, y)) yes++; }
            return n > 0 && yes >= n * 0.85;
        }

        // seed: the words' area. Returns the light box around it, plus a small border of what is outside.
        public static Box Grow(int width, int height, Func<int, int, bool> light, Box seed, int border)
        {
            int l = Math.Max(0, seed.Left), t = Math.Max(0, seed.Top);
            int r = Math.Min(width, seed.Right), b = Math.Min(height, seed.Bottom);
            int maxX = Math.Max(20, seed.Width / 2), maxY = Math.Max(20, seed.Height / 2);
            for (int i = 0; i < maxX && l > 0 && MostlyLight(light, l - 1, l, t, b); i++) l--;
            for (int i = 0; i < maxX && r < width && MostlyLight(light, r, r + 1, t, b); i++) r++;
            for (int i = 0; i < maxY && t > 0 && MostlyLight(light, l, r, t - 1, t); i++) t--;
            for (int i = 0; i < maxY && b < height && MostlyLight(light, l, r, b, b + 1); i++) b++;
            // grow sideways once more now the height is known (text near an edge can stop the first pass)
            for (int i = 0; i < maxX && l > 0 && MostlyLight(light, l - 1, l, t, b); i++) l--;
            for (int i = 0; i < maxX && r < width && MostlyLight(light, r, r + 1, t, b); i++) r++;
            return new Box(Math.Max(0, l - border), Math.Max(0, t - border), Math.Min(width, r + border), Math.Min(height, b + border));
        }
    }
}
