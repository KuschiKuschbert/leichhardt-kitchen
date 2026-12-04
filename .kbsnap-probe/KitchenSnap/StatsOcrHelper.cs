using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;

namespace KitchenSnapApp
{
    // Windows' own text recognition (Windows 10 and 11). From 1.4 KBSnap is built against Windows' own
    // description of it (the Windows SDK contracts), so the compiler knows its types. Versions 1.0 to 1.3
    // looked it up by name while running, which cannot see Windows' answers in a .NET Framework program:
    // they never read a number ("Windows answered in an unknown way").
    public static class StatsOcrHelper
    {
        const int WaitMs = 15000;

        static T Wait<T>(Task<T> task, string step)
        {
            try
            {
                if (!task.Wait(WaitMs)) throw new Exception(step + ": Windows took longer than 15 seconds.");
                return task.Result;
            }
            catch (AggregateException ex)
            {
                Exception inner = ex.Flatten().InnerException ?? ex;
                throw new Exception(step + ": " + inner.Message.Trim());
            }
        }

        // The largest picture side Windows will read; bigger pictures are refused.
        public static int MaxImageDimension()
        {
            try { return (int)OcrEngine.MaxImageDimension; }
            catch { return 4000; }
        }

        static OcrEngine Engine()
        {
            OcrEngine e = null;
            try { e = OcrEngine.TryCreateFromUserProfileLanguages(); } catch { }
            if (e == null)
            {
                try { e = OcrEngine.TryCreateFromLanguage(new Windows.Globalization.Language("en-US")); } catch { }
            }
            if (e == null) throw new Exception("Windows text recognition has no language installed (add English in Windows language settings).");
            return e;
        }

        // Every word in a PNG picture with its position, read from memory: no file.
        public static List<OcrWordBox> ReadWords(byte[] png)
        {
            OcrEngine engine = Engine();
            using (var ms = new MemoryStream(png))
            {
                BitmapDecoder decoder = Wait(BitmapDecoder.CreateAsync(ms.AsRandomAccessStream()).AsTask(), "Decoding the picture");
                SoftwareBitmap bitmap = Wait(decoder.GetSoftwareBitmapAsync(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied).AsTask(), "Preparing the picture");
                OcrResult result = Wait(engine.RecognizeAsync(bitmap).AsTask(), "Reading the text");
                var words = new List<OcrWordBox>();
                foreach (OcrLine line in result.Lines)
                    foreach (OcrWord w in line.Words)
                        words.Add(new OcrWordBox(w.Text ?? "", w.BoundingRect.X, w.BoundingRect.Y, w.BoundingRect.Width, w.BoundingRect.Height));
                return words;
            }
        }
    }
}
