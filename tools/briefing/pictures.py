"""Makes everything in assets/briefing/ from its sources.
Usage, from the repo root: python3 tools/briefing/pictures.py <folder with the map sheets from topo.py> <folder from vehicles.cjs> <folder with fonts>
Not made here: title_p.webp and title_l.webp (Blender, tools/briefing/scene.py), table.webp, manila.webp, paper.webp and stamp.png (textures, same script)."""
import sys, os, glob, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SHEETS, VEH, FONTS = sys.argv[1:4]; OUT = 'assets/briefing/'; what = sys.argv[4:] or ['sheets', 'veh', 'photos', 'fronts']
for d in ('sheets', 'veh', 'photos'): os.makedirs(OUT + d, exist_ok=True)

if 'sheets' in what:      # the full sheet, and a small one for the folders and while the big one loads
    for f in glob.glob(SHEETS + '/*.png'):
        im = Image.open(f).convert('RGB'); n = os.path.basename(f)[:-4]
        im.save(OUT + f'sheets/{n}.webp', quality=58, method=5); im.resize((210, 230), Image.LANCZOS).save(OUT + f'sheets/{n}_t.webp', quality=50)
        if not n.endswith('_su'): im.crop((0, 500, 2100, 1801)).resize((720, 446), Image.LANCZOS).save(OUT + f'sheets/{n}_s.webp', quality=62, method=5)

if 'veh' in what:         # printed in black ink on a card
    for f in glob.glob(VEH + '/*.png'):
        im = Image.open(f); im = im.crop(im.getbbox()); im.thumbnail((330, 200), Image.LANCZOS); a = np.asarray(im).astype('f4'); g = np.clip((a[..., :3] @ [.3, .59, .11] / 255 - .12) * 1.35, 0, 1) ** .9 * 205
        o = np.dstack([g * 1.0, g * .97, g * .93, a[..., 3]]).clip(0, 255).astype('u1'); Image.fromarray(o, 'RGBA').save(OUT + 'veh/' + os.path.basename(f)[:-4] + '.webp', quality=70, method=5)

# black and white photos: [name, source, where to cut (share of the picture height for the upright ones)]
PH = [(n, f'campaign/{n}.jpg', None) for n in 'a b c d e f h i j k l m ba bb bc bd na nb nc nd'.split()] + [
    ('saale', 'menu/saale.webp', .62), ('fields', 'menu/saale.webp', .12), ('hof', 'menu/hof.webp', .45), ('ober', 'menu/ober.webp', .55), ('wall', 'menu/wall.webp', .52), ('post', 'menu/korn.webp', .5), ('muen', 'menu/muen.webp', .6), ('tank', 'menu/title.webp', .45),
    ('skibotn', 'menu/skibotn.webp', .62), ('oteren', 'menu/oteren.webp', .5), ('salang', 'menu/salang.webp', .62), ('heath', 'menu/heath.webp', .55), ('evenes', 'menu/evenes.webp', .42), ('win', 'menu/win.webp', .6), ('lose', 'menu/lose.webp', .33), ('snowwin', 'menu/snowwin.webp', .55), ('snowlose', 'menu/snowlose.webp', .5), ('baywin', 'menu/baywin.webp', .5), ('baylose', 'menu/baylose.webp', .5)]
if 'photos' in what:
    rs = np.random.default_rng(3); W, H = 660, 440; yy, xx = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; vig = 1 - .28 * (xx ** 2 + yy ** 2) ** 1.3 / 2
    for n, src, at in PH:
        im = Image.open('assets/' + src).convert('RGB'); w, h = im.size
        if at is not None: hh = int(w / 1.5); y = int(min(max(h * at - hh / 2, 0), h - hh)); im = im.crop((0, y, w, y + hh))
        a = np.asarray(im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.5))).astype('f4') @ [.36, .52, .12] / 255; lo, hi = np.percentile(a, (1, 99)); a = np.clip((a - lo) / (hi - lo), 0, 1); a = a * a * (3 - 2 * a) * .75 + a * .25
        gr = np.asarray(Image.fromarray((rs.standard_normal((H, W)) * 38 + 128).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(.7))).astype('f4') - 128
        a = (.07 + a * .86) * vig * 255 + gr * 1.15 * (1.15 - np.abs(a - .5)); Image.fromarray(np.dstack([a * 1.0, a * .985, a * .94]).clip(0, 255).astype('u1')).save(OUT + f'photos/{n}.webp', quality=42, method=5)

# the three campaign maps with their names printed on, folded like an army sheet
TOWNS = {'hof': ('map', [('Hof', 57.5, 46.5, 34), ('Berg', 46, 27, 22), ('Töpen', 60, 21, 22), ('Naila', 11, 41, 24), ('Oberkotzau', 83, 58, 22), ('Rehau', 90, 64, 24), ('Schwarzenbach', 71, 71.5, 22), ('Münchberg', 35, 85, 28), ('Kornberg', 85, 90, 22), ('Mödlareuth', 73, 11.6, 22), ('Rudolphstein', 14, 14.5, 22), ('EAST GERMANY', 17, 5, 26), ('WEST GERMANY', 15, 27, 26)]),
  'baltic': ('map_baltic', [('Faxe', 20.6, 21, 26), ('Faxe Ladeplads', 45, 33.5, 26), ('Rødvig', 59.8, 25.2, 24), ('Stevns', 63, 9.8, 26), ('Præstø', 9.2, 50.5, 24), ('Stege', 57, 81.5, 24), ('Møn', 73, 86.8, 28), ('DENMARK', 12, 5, 28)]),
  'norway': ('map_norway', [('Tromsø', 60.3, 12.7, 28), ('Narvik', 24, 83.5, 28), ('Setermoen', 47, 59.5, 22), ('Finnsnes', 36, 35.5, 22), ('Evenes', 9, 85.3, 24), ('Bardufoss', 51, 52.8, 24), ('Oteren', 80, 41.6, 24), ('Skibotn', 90, 21.8, 24), ('SWEDEN', 86, 76, 28)])}
if 'fronts' in what:
    for k, (src, names) in TOWNS.items():
        im = Image.open(f'assets/campaign/{src}.jpg').convert('RGB'); W, H = im.size; im = Image.blend(im, Image.new('RGB', im.size, (243, 238, 224)), .16); d = ImageDraw.Draw(im)
        for t, x, y, s in names: d.text((W * x / 100, H * y / 100), t, font=ImageFont.truetype(FONTS + '/sofiax.ttf', s), anchor='mm', fill=(29, 26, 23), stroke_width=2, stroke_fill=(243, 238, 224))
        a = np.asarray(im).astype('f4'); yy, xx = np.mgrid[0:H, 0:W].astype('f4'); sh = np.ones((H, W), 'f4')
        for q, s in [(xx - W * .333, 1), (xx - W * .667, -1), (yy - H * .5, 1)]: sh += .07 * (np.exp(-((q - 3) / 3) ** 2) * .7 - np.exp(-((q + 3) / 4) ** 2)) + np.sign(q) * .018 * s * np.exp(-np.abs(q) / 60)
        Image.fromarray((a * sh[..., None]).clip(0, 255).astype('u1')).save(OUT + f'front_{k}.webp', quality=72, method=5)
