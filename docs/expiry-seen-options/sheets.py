# Puts phone pictures side by side with a caption, and saves every picture in 256 colours.
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
def font(n):
    for f in ('/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
def sheet(name, title, cells, h=844):
    gap = 24; W = gap + len(cells) * (390 + gap); im = Image.new('RGB', (W, h + 110), '#ffffff'); d = ImageDraw.Draw(im)
    d.text((gap, 14), 'Preview. ' + title, fill='#1C1D1F', font=font(24))
    for i, (f, cap) in enumerate(cells):
        x = gap + i * (390 + gap); d.text((x, 58), cap, fill='#1C1D1F', font=font(17))
        im.paste(Image.open(os.path.join(out, f + '.png')).convert('RGB').crop((0, 0, 390, h)), (x, 90)); d.rectangle((x - 1, 89, x + 390, 90 + h), outline='#A9AFB6')
    im.save(os.path.join(out, name + '.png'))
sheet('0-today-phone', 'Today, before any change', [('0-today-all-390', 'All: nothing about expiry'), ('0-today-larder-390', 'Larder: 11 to check')])
sheet('1-phone', 'The head chef sees every section', [('1-every-section-closed-390', '1. One row on All'), ('1-every-section-open-scrolled-390', '2. Tap it: by section'), ('1-tub-in-its-section-390', '3. Tap a tub: act on it')])
sheet('2-labels-phone', 'Finishing labels', [('2-labels-390', 'Two taps a tub'), ('2-labels-trouble-390', 'Saving, and not saved'), ('2-labels-question-390', 'A QUESTION, not decided: one tap')])
sheet('1-states', 'The other days', [('state-none', 'Nothing due'), ('state-failed', 'Could not load'), ('state-signal', 'No signal'), ('state-part', 'More than 100 open tubs')])
sheet('2-phone', 'The book learns your names', [('2-line-menu-390', '1. From the line\'s own menu'), ('2-choose-food-390', '2. Say which food it is'), ('2-gravy-390', 'When the name fits two foods'), ('2-change-390', 'Change or stop')])
for f in ['state-none', 'state-failed', 'state-signal', 'state-part', '0-today-all-390', '0-today-larder-390', '0-today-all-768', '0-today-all-1920', '1-every-section-open-390', '1-every-section-closed-390', '1-every-section-open-scrolled-390', '1-tub-in-its-section-390', '2-labels-390', '2-labels-question-390', '2-labels-trouble-390', '2-line-menu-390', '2-choose-food-390', '2-gravy-390', '2-change-390', '1-every-section-closed-768', '1-every-section-closed-1920', '1-tub-in-its-section-768', '2-line-menu-768', '2-line-menu-1920']: os.remove(os.path.join(out, f + '.png'))
lone = glob.glob(os.path.join(out, '*-768.png')) + glob.glob(os.path.join(out, '*-1280.png')) + glob.glob(os.path.join(out, '*-1920.png'))
for f in lone:   # a band on top that says what it is
    a = Image.open(f).convert('RGB'); b = Image.new('RGB', (a.width, a.height + 36), '#ffffff'); b.paste(a, (0, 36)); ImageDraw.Draw(b).text((16, 8), 'Preview, made-up kitchen', fill='#1C1D1F', font=font(17)); b.save(f)
for f in glob.glob(os.path.join(out, '*.png')):
    Image.open(f).convert('RGB').quantize(256, dither=Image.Dither.NONE).save(f, optimize=True)
print(max((os.path.getsize(f) // 1024, os.path.basename(f)) for f in glob.glob(os.path.join(out, '*.png'))))
