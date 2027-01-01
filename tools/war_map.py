# Draws assets/briefing/front_war.webp, the map of the whole war: python3 -I tools/war_map.py <folder with Natural Earth 1:50m geojson + the two Sofia fonts as ttf> <out.webp>
# A third word "su" draws the Soviet print for the briefings of Soviet battles (assets/briefing/front_su.webp); it also needs Old Standard TT bold as oldb.ttf.
# Countries, lakes and rivers: Natural Earth (public domain). The border between the two Germanies is put in by hand (IGB). Prints each front's place on the sheet in percent, for FRONTS in tools/war_rules.js.
import json, math, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import shape, box, LineString, Polygon
from shapely.ops import unary_union, split
from scipy.ndimage import gaussian_filter
D, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]; SU = sys.argv[3:4] == ['su']
SEA, NEU, WEST, EAST = ((184, 212, 214), (236, 230, 208), (214, 219, 205), (240, 187, 160)) if SU else ((171, 196, 200), (224, 219, 199), (240, 232, 198), (226, 196, 164))
W, H, S = 1050, 1212, 2                                   # 420 x 485 map units, like the other front maps
def pr(lon, lat):                                        # transverse mercator round 15 east
    l, p = math.radians(lon - 15), math.radians(lat); b = math.cos(p) * math.sin(l); return .5 * math.log((1 + b) / (1 - b)), math.atan2(math.tan(p), math.cos(l))
yt, yb = pr(15, 71.6)[1], pr(15, 47.0)[1]; k = H * S / (yt - yb); cx = pr(14.4, 58)[0]
F = lambda lon, lat, *_: ((pr(lon, lat)[0] - cx) * k + W * S / 2, (yt - pr(lon, lat)[1]) * k)
view = box(-14, 43, 48, 73); load = lambda n: json.load(open(D + n + '.geojson'))['features']
C = {f['properties']['ADMIN']: shape(f['geometry']).buffer(0).intersection(view) for f in load('ne_50m_admin_0_countries')}
IGB = [(10.9,54.6),(10.95,53.96),(10.76,53.82),(10.83,53.55),(10.6,53.37),(10.95,53.2),(11.3,53.06),(11.55,53.05),(11.25,52.87),(10.95,52.84),(10.95,52.45),(11.06,52.2),(10.95,52.05),(10.6,52.0),(10.6,51.6),(10.2,51.45),(9.95,51.35),(10.2,51.15),(10.0,50.9),(10.05,50.6),(10.4,50.4),(10.75,50.3),(11.0,50.35),(11.25,50.5),(11.45,50.42),(11.95,50.4),(12.1,50.31),(12.4,50.1)]
de = C.pop('Germany'); east = unary_union([p for p in split(de, LineString(IGB)).geoms if p.representative_point().x > 11.2 and p.centroid.y > 50.3 and p.centroid.x > 11]); west = de.difference(east)
NATO = ['Norway','Denmark','Netherlands','Belgium','Luxembourg','France','Italy','United Kingdom','Turkey','Greece','Iceland','Spain']; PACT = ['Poland','Czechia','Slovakia','Hungary','Romania','Bulgaria','Russia','Estonia','Latvia','Lithuania','Belarus','Ukraine','Moldova']
pact = unary_union([east] + [C[n] for n in PACT if n in C]); nato = unary_union([west] + [C[n] for n in NATO if n in C]); neu = unary_union([g for n, g in C.items() if n not in NATO + PACT and not g.is_empty])
im = Image.new('RGB', (W * S, H * S), SEA); d = ImageDraw.Draw(im)
polys = lambda g: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and not p.is_empty]
def fill(g, c, edge=None, w=1):
    for p in polys(g):
        e = [F(*q) for q in p.exterior.coords]; d.polygon(e, fill=c)
        for h in p.interiors: d.polygon([F(*q) for q in h.coords], fill=SEA)
        if edge: d.line(e, fill=edge, width=w, joint='curve')
sea = np.zeros((H * S, W * S), 'f4'); m = Image.new('L', im.size, 0); dm = ImageDraw.Draw(m)
for g in (nato, pact, neu):
    for p in polys(g): dm.polygon([F(*q) for q in p.exterior.coords], fill=255)
land = np.asarray(m, 'f4') / 255; near = gaussian_filter(land, 11 * S); a = np.asarray(im, 'f4').copy(); a += (near * (1 - land))[..., None] * np.array([26, 18, 10], 'f4') * 1.6; im = Image.fromarray(np.clip(a, 0, 255).astype('u1')); d = ImageDraw.Draw(im)      # lighter water along the coast
line = (120, 112, 92)
fill(neu, NEU, line, S); fill(nato, WEST, line, S); fill(pact, EAST, line, S)
def draw(g, c, w):
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type == 'LineString' and len(q.coords) > 1: d.line([F(*p) for p in q.coords], fill=c, width=w, joint='curve')
for f in load('ne_50m_rivers_lake_centerlines'):
    g = shape(f['geometry']); 
    if f['properties'].get('scalerank', 9) <= 6 and g.intersects(view): draw(g.intersection(view), (120, 158, 178), 2 * S)
for f in load('ne_50m_lakes'):
    g = shape(f['geometry']).buffer(0).intersection(view)
    if not g.is_empty and g.area > .02: fill(g, (150, 182, 194))
for f in load('ne_50m_admin_0_boundary_lines_land'):
    g = shape(f['geometry'])
    if g.intersects(view) and {f['properties'].get('ADM0_LEFT'), f['properties'].get('ADM0_RIGHT')} != {'Czechia', 'Slovakia'}: draw(g.intersection(view), (128, 112, 88), int(1.6 * S))
curtain = nato.union(neu).buffer(.02).intersection(pact.boundary)      # where the two sides touch
for g in (curtain.geoms if hasattr(curtain, 'geoms') else [curtain]):
    if g.geom_type in ('LineString', 'MultiLineString') and g.length > .12 and not (27 < g.centroid.x and g.centroid.y < 48): draw(g, (168, 24, 26) if SU else (178, 40, 42), (3 if SU else 5) * S)
f1 = lambda s: ImageFont.truetype(D + ('oldb.ttf' if SU else 'SofiaXC-Bold.ttf'), int(s * S)); f2 = lambda s: ImageFont.truetype(D + ('oldb.ttf' if SU else 'SofiaXC-ExtraBold.ttf'), int(s * S))
def name(t, lon, lat, s, c=(58, 52, 42), f=f1, dot=False):
    x, y = F(lon, lat); 
    if dot: d.ellipse((x - 4 * S, y - 4 * S, x + 4 * S, y + 4 * S), fill=(40, 36, 30)); x += 9 * S; d.text((x, y), t, font=f(s), fill=(30, 28, 24), anchor='lm', stroke_width=2 * S, stroke_fill=(240, 232, 204))
    else: d.text((x, y), t, font=f(s), fill=c, anchor='mm')
for t, lon, lat, s in (('SWEDEN', 15.4, 62.2, 26), ('FINLAND', 26.3, 62.8, 25), ('NORWAY', 9.3, 61.4, 21), ('U.S.S.R.', 29.4, 57.2, 34), ('POLAND', 19.4, 52.1, 28), ('WEST\nGERMANY', 8.4, 51.7, 18), ('EAST\nGERMANY', 12.9, 51.75, 16), ('FRANCE', 3.4, 48.2, 24), ('BRITAIN', -1.5, 53.0, 20), ('CZECHO-\nSLOVAKIA', 16.6, 49.5, 17), ('AUSTRIA', 14.4, 47.55, 19), ('DENMARK', 9.1, 56.2, 15)) if SU else (('SWEDEN', 15.4, 62.2, 30), ('FINLAND', 26.3, 62.8, 30), ('NORWAY', 9.6, 61.4, 28), ('SOVIET UNION', 31.2, 56.9, 34), ('POLAND', 19.4, 52.1, 28), ('WEST\nGERMANY', 8.6, 51.9, 24), ('EAST\nGERMANY', 13.0, 52.0, 22), ('FRANCE', 3.2, 48.2, 28), ('BRITAIN', -1.6, 53.0, 28), ('CZECHOSLOVAKIA', 16.4, 49.5, 21), ('AUSTRIA', 14.4, 47.55, 19), ('DENMARK', 9.1, 56.2, 21)):
    x, y = F(lon, lat); d.multiline_text((x, y), t, font=f1(s), fill=(92, 80, 62), anchor='mm', align='center', spacing=2)
for t, lon, lat, s in (('North Sea', 3.2, 57.2, 26), ('Norwegian Sea', 4.4, 66.8, 28), ('Baltic Sea', 19.4, 55.9, 22), ('Barents Sea', 34.5, 71.0, 24)): name(t, lon, lat, s, (70, 104, 122))
for t, lon, lat in (('Copenhagen', 12.57, 55.68), ('Berlin', 13.4, 52.52), ('Oslo', 10.75, 59.91), ('Moscow', 37.6, 55.75), ('Murmansk', 33.1, 68.97), ('Bonn', 7.1, 50.73), ('London', -.13, 51.5), ('Leningrad', 30.3, 59.94)): name(t, lon, lat, 21, dot=True)
if SU:      # the net of degrees
    for lo in range(-10, 50, 10): d.line([F(lo, la) for la in np.arange(44, 73, .5)], fill=(90, 84, 74), width=S)
    for la in range(50, 75, 5): d.line([F(lo, la) for lo in np.arange(-25, 60, .5)], fill=(90, 84, 74), width=S)
a = np.asarray(im.resize((W, H), Image.LANCZOS), 'f4'); rng = np.random.default_rng(3); n = gaussian_filter(rng.normal(0, 1, (H, W)), 1.1) * 9 + gaussian_filter(rng.normal(0, 1, (H, W)), 60) * 420; a += n[..., None]
for x in (W / 3, W * 2 / 3): a *= (1 - .10 * np.exp(-((np.arange(W) - x) / 5) ** 2) + .05 * np.exp(-((np.arange(W) - x - 9) / 6) ** 2))[None, :, None]      # the folds of the sheet
for y in (H / 2,): a *= (1 - .10 * np.exp(-((np.arange(H) - y) / 5) ** 2) + .05 * np.exp(-((np.arange(H) - y - 9) / 6) ** 2))[:, None, None]
Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(OUT, quality=80, method=6)
for n, c in {'hof': (11.92, 50.32), 'baltic': (12.17, 55.21), 'norway': (18.5, 69.0), 'berlin': (13.4, 52.5)}.items(): x, y = F(*c); print(n, round(x / W / S * 100, 1), round(y / H / S * 100, 1))
