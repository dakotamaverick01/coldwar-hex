# Draws assets/campaign/map_norway.jpg (780 x 900): northern Norway from Evenes to the Lyngen fjord, under snow.
#   python3 -I tools/campaign_map_norway.py <folder> <out.jpg>
# <folder>: segment.parquet (Overture main roads, box 16.2,68.2,20.95,69.85) and dem_<lat>_<lon>.tif (Copernicus GLO-90, N68/N69 E016 to E020). Where the height is 0 there is sea.
# Prints the pins for BATTLES in tools/campaign_rules.js and the names for NORWAY_TOWNS in tools/campaign_screens.js, in percent.
import sys, math, numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
Image.MAX_IMAGE_PIXELS = None
raw = sys.argv[1].rstrip('/') + '/'; S = 2; W, H = 780, 900
def tile(a, o):
    t = np.asarray(Image.open(f'{raw}dem_{a}_{o:03d}.tif'), 'f4'); return np.asarray(Image.fromarray(t).resize((800, 1200), Image.BILINEAR))
dem = np.vstack([np.hstack([tile(a, o) for o in range(16, 21)]) for a in (69, 68)])          # 1200 rows and 800 columns to a degree, from 70 N, 16 E
lat1, lat0 = 69.87, 68.13; mpp = (lat1 - lat0) * 111400 / H; k = 111320 * math.cos(math.radians(68.95)); lon0 = 16.42; lon1 = lon0 + W * mpp / k
W2, H2 = W * S, H * S; yy, xx = np.mgrid[0:H2, 0:W2]; la = lat1 - (yy + .5) / H2 * (lat1 - lat0); lo = lon0 + (xx + .5) / W2 * (lon1 - lon0)
at = lambda a: map_coordinates(a, [(70 - la) * 1200, (lo - 16) * 800], order=1, mode='nearest')
raw0 = at(dem); m = np.clip(gaussian_filter(at((dem <= 0.05).astype('f4')), 1.0) * 3 - 1, 0, 1); m[(gaussian_filter(m, 6 * S / 2) < .25)] = 0      # stray zero cells inland are not sea
z = gaussian_filter(raw0, 1.6 * S); gy, gx = np.gradient(z); sh = np.clip((-gx * .7 - gy * .7) * S * .035, -1, 1); hi = np.clip(z / 1100, 0, 1)[..., None]
img = (np.array([226, 222, 200], 'f4') * (1 - hi) + np.array([246, 247, 246]) * hi) * (1 + sh * .24)[..., None] + np.minimum(sh, 0)[..., None] * np.array([26, 14, -6])
deep = gaussian_filter(m, 14 * S)[..., None]; sea = np.array([150, 186, 200]) * (1 - deep) + np.array([98, 143, 172]) * deep
edge = np.clip(gaussian_filter(m, 1.1 * S) * 2, 0, 1)[..., None] * (1 - m[..., None]); a = img * (1 - edge * .4) + np.array([112, 112, 96]) * edge * .4
im = Image.fromarray(np.clip(a * (1 - m[..., None]) + sea * m[..., None], 0, 255).astype('u1')); d = ImageDraw.Draw(im)
px = lambda c: [((x - lon0) / (lon1 - lon0) * W2, (lat1 - y) / (lat1 - lat0) * H2) for x, y in c]
t = pq.read_table(raw + 'segment.parquet').to_pydict(); g = shapely.from_wkb(t['geometry'])
for c, col, wd in (('secondary', (190, 164, 116), 1), ('primary', (182, 132, 78), 2), ('trunk', (168, 98, 52), 3)):
    for i, q in enumerate(g):
        if t['class'][i] == c and t['subtype'][i] == 'road':
            for l in shapely.get_parts(q): d.line(px(l.coords), fill=col, width=wd * S, joint='curve')
im.resize((W, H), Image.LANCZOS).save(sys.argv[2], quality=86)
pc = lambda lon, lat: [round((lon - lon0) / (lon1 - lon0) * 100, 1), round((lat1 - lat) / (lat1 - lat0) * 100, 1)]
print('scale', round(mpp), 'm per pixel, east edge', round(lon1, 2))
print('pins', dict(na=pc(16.679, 68.489), nb=pc(20.272, 69.390), nc=pc(19.884, 69.252), nd=pc(18.540, 69.055)))
print('towns', {n: pc(*q) for n, q in dict(Tromsø=(18.955, 69.649), Narvik=(17.427, 68.438), Setermoen=(18.348, 68.862), Finnsnes=(17.981, 69.230), Evenes=(16.679, 68.489), Nordkjosbotn=(19.555, 69.217), Skibotn=(20.272, 69.390), Bardufoss=(18.54, 69.055), Oteren=(19.884, 69.252)).items()})
