# Draws assets/campaign/map_baltic.jpg (780 x 900): Faxe Bay, with the town of Faxe Ladeplads enlarged in a circle.
#   python3 -I tools/campaign_map_baltic.py <folder> <out.jpg>
# <folder>: land, water and segment .parquet from tools/mapmaker/fetch_overture.py (box 11.93,54.88,12.72,55.40) and the four .hgt height files N54/N55 E011/E012.
# Prints the pins for BATTLES in tools/campaign_rules.js and the place names for BALTIC_TOWNS in tools/campaign_screens.js, in percent.
import sys, math, numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
raw = sys.argv[1].rstrip('/') + '/'; S = 2; W, H = 780, 900
hg = {(a, o): np.frombuffer(open(f'{raw}N{a}E0{o}.hgt', 'rb').read(), '>i2').reshape(3601, 3601).astype('f4') for a in (54, 55) for o in (11, 12)}
dem = np.vstack([np.hstack([hg[a, 11][:, :-1], hg[a, 12]])[(0 if a == 55 else 1):] for a in (55, 54)])
def load(f, cols):
    t = pq.read_table(raw + f + '.parquet', columns=cols + ['geometry']).to_pydict(); return t, shapely.from_wkb(t['geometry'])
WATER, LAND, ROAD = load('water', ['class', 'subtype']), load('land', ['class']), load('segment', ['class', 'subtype'])
def draw(lon0, lat1, w, h, mpp, close):            # mpp = meters per final pixel
    k = 111320 * math.cos(math.radians(55.2)); lon1 = lon0 + w * mpp / k; lat0 = lat1 - h * mpp / 111300; W2, H2 = w * S, h * S
    yy, xx = np.mgrid[0:H2, 0:W2]; la = lat1 - (yy + .5) / H2 * (lat1 - lat0); lo = lon0 + (xx + .5) / W2 * (lon1 - lon0)
    z = gaussian_filter(map_coordinates(dem, [(56 - la) * 3600, (lo - 11) * 3600], order=1, mode='nearest'), (2 if close else 4) * S)
    gy, gx = np.gradient(z); sh = np.clip((-gx * .7 - gy * .7) * S * (.5 if close else .28), -1, 1); hi = np.clip(z / 110, 0, 1)[..., None]
    img = (np.array([240, 232, 196], 'f4') * (1 - hi) + np.array([206, 192, 150]) * hi) * (1 + sh * .22)[..., None]
    im = Image.fromarray(np.clip(img, 0, 255).astype('u1')); d = ImageDraw.Draw(im); box = shapely.box(lon0, lat0, lon1, lat1)
    px = lambda c: [((x - lon0) / (lon1 - lon0) * W2, (lat1 - y) / (lat1 - lat0) * H2) for x, y in c]
    t, g = LAND
    if True:
        for i in np.nonzero(shapely.intersects(g, box))[0]:
            if t['class'][i] in ('forest', 'wood') and 'olygon' in g[i].geom_type and g[i].area > (2e-7 if close else 2e-5):
                for q in shapely.get_parts(g[i].intersection(box)):
                    if q.geom_type == 'Polygon': d.polygon(px(q.exterior.coords), fill=(204, 206, 158)); [d.polygon(px(r.coords), fill=(236, 228, 192)) for r in q.interiors]
    mask = Image.new('L', (W2, H2), 0); md = ImageDraw.Draw(mask); t, g = WATER
    for i in np.nonzero(shapely.intersects(g, box))[0]:
        if 'olygon' not in g[i].geom_type or (t['subtype'][i] != 'ocean' and g[i].area < (1e-7 if close else 8e-6)): continue
        for q in shapely.get_parts(g[i].intersection(box)):
            if q.geom_type == 'Polygon':
                one = Image.new('L', (W2, H2), 0); od = ImageDraw.Draw(one); od.polygon(px(q.exterior.coords), fill=255); [od.polygon(px(r.coords), fill=0) for r in q.interiors]; mask.paste(255, (0, 0), one)
    m = np.asarray(mask, 'f4') / 255; deep = gaussian_filter(m, 16 * S)[..., None]; sea = np.array([150, 186, 200]) * (1 - deep) + np.array([98, 143, 172]) * deep
    edge = np.clip(gaussian_filter(m, 1.2 * S) * 2, 0, 1)[..., None] * (1 - m[..., None]); a = np.asarray(im, 'f4') * (1 - edge * .35) + np.array([120, 110, 80]) * edge * .35
    im = Image.fromarray(np.clip(a * (1 - m[..., None]) + sea * m[..., None], 0, 255).astype('u1')); d = ImageDraw.Draw(im)
    t, g = ROAD; hit = np.nonzero(shapely.intersects(g, box))[0]
    st = {'residential': ((186, 170, 132), 2), 'unclassified': ((186, 170, 132), 2), 'tertiary': ((196, 164, 104), 4), 'secondary': ((182, 132, 78), 5), 'primary': ((168, 112, 62), 6)} if close else {'tertiary': ((206, 188, 140), 1), 'secondary': ((196, 170, 112), 2), 'primary': ((168, 112, 62), 3), 'trunk': ((168, 112, 62), 3)}
    for i in hit:
        if t['subtype'][i] == 'rail' and t['class'][i] in ('standard_gauge', None):
            for q in shapely.get_parts(g[i]): d.line(px(q.coords), fill=(74, 70, 62), width=(2 if close else 1) * S)
    for c, (col, wd) in st.items():                  # motorways left out: this one opened after 1985
        for i in hit:
            if t['class'][i] == c and t['subtype'][i] == 'road':
                for q in shapely.get_parts(g[i]): d.line(px(q.coords), fill=col, width=wd * S, joint='curve')
    return im, lambda lon, lat: ((lon - lon0) / (lon1 - lon0) * w, (lat1 - lat) / (lat1 - lat0) * h)
im, at = draw(11.985, 55.352, W, H, 53, False)
R, CX, CY, Z = 196, 212, 656, 8.2                    # the circle: radius, middle, meters per pixel
LON, LAT = 12.1655, 55.2165; k = 111320 * math.cos(math.radians(55.2))
inn, at2 = draw(LON - R * Z / k, LAT + R * Z / 111300, 2 * R, 2 * R, Z, True)
d = ImageDraw.Draw(im); fx, fy = at(LON, LAT); ink = (58, 70, 44)
for s in (-1, 1):                                    # the two lines from the small circle to the big one
    a = math.atan2(CY - fy, CX - fx) + s * math.pi / 2; d.line([((fx + 14 * math.cos(a)) * S, (fy + 14 * math.sin(a)) * S), ((CX + R * .97 * math.cos(a)) * S, (CY + R * .97 * math.sin(a)) * S)], fill=ink, width=2 * S)
d.ellipse([(fx - 14) * S, (fy - 14) * S, (fx + 14) * S, (fy + 14) * S], outline=ink, width=3 * S)
m = Image.new('L', inn.size, 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * R * S, 2 * R * S], fill=255); im.paste(inn, ((CX - R) * S, (CY - R) * S), m)
d.ellipse([(CX - R - 3) * S, (CY - R - 3) * S, (CX + R + 3) * S, (CY + R + 3) * S], outline=(247, 242, 228), width=7 * S); d.ellipse([(CX - R - 5) * S, (CY - R - 5) * S, (CX + R + 5) * S, (CY + R + 5) * S], outline=ink, width=3 * S)
im.resize((W, H), Image.LANCZOS).save(sys.argv[2], quality=86)
pc = lambda p: [round(p[0] / W * 100, 1), round(p[1] / H * 100, 1)]
ROT = math.radians(230)                              # the game map is turned (tools/mapmaker/make_coast_map.py): board x, z -> longitude, latitude
def board(x, z): x, z = x * 12.5, z * 12.5; c, s = math.cos(ROT), math.sin(ROT); e, n = c * x + s * z, s * x - c * z; return 12.170578 + e / (111320 * math.cos(math.radians(55.220443))), 55.220443 + n / 111300
big = lambda x, z: (lambda q: (q[0] + CX - R, q[1] + CY - R))(at2(*board(x, z)))
print('pins', dict(ba=pc(at(12.42, 55.13)), bb=pc(big(-45, -42)), bc=pc(big(58, -16)), bd=pc(big(5, 75))))
print('towns', {n: pc(at(*q)) for n, q in dict(Faxe=(12.119, 55.256), Rødvig=(12.374, 55.254), Præstø=(12.045, 55.124), Stege=(12.285, 54.985), Stevns=(12.41, 55.31), Møn=(12.42, 54.98)).items()})
