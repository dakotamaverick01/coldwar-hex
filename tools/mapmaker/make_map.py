"""Bakes one battlefield from real map data into data/maps/<id>.json + <id>_h.bin (heights) + <id>_f.bin (woods).
Usage: python3 tools/mapmaker/make_map.py <map id> <folder with the raw data>
Raw data (not in the repo): parquet files from fetch_overture.py (Overture Maps), wc.npy (ESA WorldCover woods), N50E011.hgt / N50E012.hgt (AWS Terrain Tiles).
World units: 1 unit = 12.5 m, +x = east, +z = south, north (-z) is the enemy side. The settings for each map are in MAPS below."""
import sys, json, math, numpy as np, pyarrow.parquet as pq, shapely, shapely.affinity
from shapely.ops import linemerge, unary_union, substring
from shapely.geometry import LineString, Point, Polygon, box
from scipy.ndimage import map_coordinates, gaussian_filter, gaussian_filter1d
MAPS = {
  'rudolphstein': dict(name='Rudolphstein, the autobahn bridge', lon=11.7795, lat=50.4140, vex=1.4, river_half=1.35,
    towns=['Rudolphstein', 'Sparnberg', 'Moos', 'Sachsenvorwerk', 'Tiefengrün', 'Eisenbühl', 'Lehesten', 'Schnarchenreuth', 'Pottiga'],
    # 1985: every road over the border river was cut; only the autobahn bridge stood (reopened Dec 1966)
    cut_river_roads=True, autobahn_bridge=dict(len=254 / 12.5, width=1.9, spans=8), border=True,
    # shallow places a tank can wade: at Sparnberg, and in the bend to the east (our choice for the game, not surveyed in 1985)
    fords=[dict(x=-42, z=25), dict(x=118, z=-1)]),
  # 1985: the B2 crossing at Toepen/Juchhoeh had been closed since 19 Dec 1966; a 700 m concrete wall (1966) split Moedlareuth along the Tannbach
  'moedlareuth': dict(name='Mödlareuth, the divided village', lon=11.8830, yards=True, lat=50.4184, vex=1.4, river_half=1.0, towns=['Mödlareuth', 'Töpen', 'Gebersreuth', 'Königshof', 'Untertiefendorf', 'Obertiefendorf', 'Dobareuth', 'Straßenreuth', 'Juchhöh', 'Hohendorf'],
    border=True, fence_gap=3.2, wall=(11.8830, 50.4150, 700)),
  # 1985: the Untreusee dam was finished in 1981, so the lake is right; the western bypass (approved 2014) is left out
  'oberkotzau': dict(name='Oberkotzau, the railway town', lon=11.9331, yards=True, lat=50.2632, vex=1.4, river_half=1.05, towns=['Oberkotzau', 'Fattigau', 'Döhlau', 'Haideck', 'Autengrün', 'Pfaffengrün'],
    river_names=['Saale'], road_bridges=True, min_lot=65),
  # 1985: airfield open since 1968 (720 m of asphalt, lengthened later; the length in 1985 is not known to us, today's 1,480 m is drawn)
  'pirk': dict(name='Pirk, the Hof airfield', lon=11.8564, yards=True, lat=50.2880, vex=1.4, river_half=1.0, towns=['Pirk', 'Konradsreuth', 'Brand', 'Föhrenreuth', 'Wölbattendorf', 'Osseck', 'Martinsreuth'], runway=True, min_lot=65),
  # a small board (25 rows): the Bundeswehr listening tower on the Grosser Kornberg, in service 1976 to 1994 (en.wikipedia.org, Grosser Kornberg)
  'kornberg': dict(name='Großer Kornberg, the listening post', lon=12.0275, lat=50.1802, yards=True, vex=1.4, river_half=1.0, towns=['Schönwald', 'Niederlamitz', 'Spielberg', 'Vorsuchhütte'], board=(105, 122), mast=(12.0212, 50.1831), clear=(12.0212, 50.1831, 8),
    open_land=True, felled=[(8, 22, 11), (-22, 50, 10), (46, 34, 12), (-62, 22, 10), (34, -62, 12), (-24, -78, 11), (70, 84, 14), (12, 92, 12), (-70, 82, 10), (76, -20, 10), (-84, -50, 11)]),      # the felled patches are ours, to open the forest up for the game
  # a big board (49 rows): the Berlin autobahn passes the town on the west side
  'muenchberg': dict(name='Münchberg, town on the autobahn', lon=11.7860, lat=50.1965, yards=True, vex=1.4, river_half=1.0, towns=['Münchberg', 'Straas', 'Poppenreuth', 'Mechlenreuth', 'Schlegel', 'Laubersreuth', 'Meierhof', 'Markersreuth', 'Weißdorf', 'Seulbitz', 'Sauerhof', 'Ahornis', 'Schödlas', 'Biengarten'], board=(190, 209), min_lot=75),
  # the city: old town, river bridges and main station. Landmarks (marks) stand on their real spots: [x, z, yaw, L, B, kind in neon/hof.js].
  # Later than 1985 or not known to us, so left out: big halls and shopping centres (over 1,500 m2), Freiheitshalle (rebuilt 2009-2012), the theatre
  'hof': dict(gaps=[(-29.47, -11.32), (-22.02, -44.47), (-12.61, -41.54), (-40.32, 18.98), (-43.05, 1.07), (-27.94, 0.81), (-5.86, 25.42), (-27.58, -11.82), (-9.02, 24.69), (-26.7, -44.69), (-43.21, 22.58), (25.45, 52.12), (-22.72, -31.19), (-47.62, 8.82), (-19.2, -31.52), (1.92, 58.57), (-36.59, 33.1), (-58.68, 11.78), (19.1, 55.22), (-40.47, -2.95), (24.13, 49.57), (-20.44, -43.33), (-50.47, 19.47), (-27.3, -48.93), (-35.78, 38.39), (-33.95, 3.87), (-27.45, 4.51), (-27.07, 27.96)],
      name='Hof, the city', lon=11.9209, lat=50.3161, yards=True, vex=1.4, river_half=1.0, towns=['Hof'], board=(105, 122), river_names=['Saale'], road_bridges=True, min_lot=95, max_lot=1500, parts=[('Neustadt', -14, -50), ('Altstadt', -28, -6), ('Bahnhof', 13, 62), ('Vorstadt', -17, -88)], rows=True, yard=2.3, reach=(150, 165), far_lot=240,
    marks=[(-5.7, -51.4, -0.31, 57, 35, 'michaelis'), (-18.2, -50.7, -3.02, 46, 23, 'rathaus'), (-31.6, -2.5, 1.66, 42, 24, 'marien'), (-16.8, 12.7, -2.97, 35, 20, 'lorenz'), (-10.0, -74.0, 1.62, 24, 21, 'hospital'),
      (14.1, 70.8, 2.65, 139, 47, 'hbf'), (-53.3, -62.4, 2.51, 37, 21, 'brewery'),
      # the railway works is there today; the shapes of 1985 (a curved engine shed) are not known to us in detail
      (47.4, 89.0, -0.49, 60, 30, 'engine_shed'), (53.6, 92.2, -0.49, 24, 24, 'turntable'), (16.0, 74.3, 2.65, 100, 8, 'platform_roof'), (17.2, 76.7, 2.65, 100, 8, 'platform_roof')]),
  # the open heath of the Soltau-Lueneburg training area (Red Areas 1 and 2), where British tanks trained from the 1950s until 1994. Top of the board = north-east.
  'heath': dict(name='The heath at Wulfsberg', lon=9.8875, lat=53.1227, turn=40, tiles=['N53E009', 'N53E010'], smooth=1.6, cover='wcv.tif', heath=True, nation='UK', vex=2.2, river_half=1.0, river_names=['-'],
    towns=['Niederhaverbeck', 'Oberhaverbeck', 'Tütsberg', 'Wulfsberg', 'Bockheber', 'Benninghöfen', 'Barrl', 'Hof Möhr'], board=(170, 191), min_lot=60, yards=True),
}
mid, raw = sys.argv[1], sys.argv[2].rstrip('/') + '/'; M = MAPS[mid]
MPU, HX, HZ = 12.5, 215, 235
mx, my = 111320 * math.cos(math.radians(M['lat'])), 111250
TC, TS = math.cos(math.radians(M.get('turn', 0))), math.sin(math.radians(M.get('turn', 0)))      # turn = compass direction that lies at the top of the board
def _w(p): dx, dz = (p[:, 0] - M['lon']) * mx / MPU, (M['lat'] - p[:, 1]) * my / MPU; return np.column_stack([dx * TC + dz * TS, -dx * TS + dz * TC])
def W(g): return shapely.transform(g, _w)
def LL(x, z): return M['lon'] + (x * TC - z * TS) * MPU / mx, M['lat'] - (x * TS + z * TC) * MPU / my
AREA = box(-HX, -HZ, HX, HZ)
def load(kind):
    t = pq.read_table(raw + kind + '.parquet'); C4 = [LL(a, b) for a in (-HX, HX) for b in (-HZ, HZ)]; lo0, lo1, la0, la1 = min(c[0] for c in C4), max(c[0] for c in C4), min(c[1] for c in C4), max(c[1] for c in C4); out = []
    for r in t.to_pylist():
        g = shapely.from_wkb(r['geometry']); b = g.bounds
        if b[2] < lo0 or b[0] > lo1 or b[3] < la0 or b[1] > la1: continue
        r['g'] = W(g).intersection(AREA) if g.geom_type != 'Point' else W(g)
        if not r['g'].is_empty: out.append(r)
    return out
lines = lambda g: [g] if g.geom_type == 'LineString' else [q for q in getattr(g, 'geoms', []) for q in lines(q)]
polys = lambda g: [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) for q in polys(q)]
def merge(ls):
    ls = [l for l in ls if l.length > 0]
    if not ls: return []
    return sorted(lines(linemerge(ls)) if len(ls) > 1 else ls, key=lambda l: -l.length)
def even(l, step): n = max(2, int(l.length / step) + 1); return [l.interpolate(i / (n - 1), normalized=True) for i in range(n)]
rnd = lambda v, n=2: round(float(v), n)

# ---- heights ----
hgt = lambda n: np.fromfile(raw + n + '.hgt', '>i2').reshape(3601, 3601).astype('f4')
TL = M.get('tiles', ['N50E011', 'N50E012']); N1, E0 = int(TL[0][1:3]) + 1, int(TL[0][4:])      # two height tiles side by side
DEM = np.hstack([hgt(TL[0])[:, :-1], hgt(TL[1])])
DEM = gaussian_filter(DEM, M.get('smooth', 0.7))
def elev(x, z): lo, la = LL(np.asarray(x, float), np.asarray(z, float)); return map_coordinates(DEM, [(N1 - la) * 3600, (lo - E0) * 3600], order=3, mode='nearest')
R, S = 250, 2.0; n = int(2 * R / S) + 1; ax = np.linspace(-R, R, n); GX, GZ = np.meshgrid(ax, ax)
hm = elev(GX.ravel(), GZ.ravel()).reshape(n, n); base = float(np.floor(hm.min()))
np.round((hm - base) * 10).astype('<u2').tofile(f'data/maps/{mid}_h.bin')

# ---- water ----
wat = load('water'); rivers = merge([l for r in wat if r['class'] == 'river' and (not M.get('river_names') or (r['names'] or {}).get('primary') in M['river_names']) for l in lines(r['g'])])
rivers = [l for l in rivers if l.length > 60]
def profile(l, step):      # points [x, z, metres]: the water falls steadily downstream
    P = even(l, step); x = np.array([p.x for p in P]); z = np.array([p.y for p in P]); d = np.linspace(-3, 3, 7)
    e = np.min([elev(x + a, z + b) for a in d for b in d], axis=0); e = gaussian_filter1d(e, 6, mode='nearest')
    if e[-5:].mean() > e[:5].mean(): e = np.maximum.accumulate(e[::1]) if False else np.minimum.accumulate(e[::-1])[::-1]
    else: e = np.minimum.accumulate(e)
    return x, z, gaussian_filter1d(e, 8, mode='nearest')
RIV = [profile(l, 1.0) for l in rivers]
refM = float(np.median(np.concatenate([e for _, _, e in RIV]))) if RIV else float(np.median(hm)); Y = lambda m: (m - refM) / MPU * M['vex']
river_geo = unary_union(rivers) if rivers else Point(9999, 9999)
streams = [l for l in merge([l for r in wat if r['class'] == 'stream' or (r['class'] == 'river' and M.get('river_names') and (r['names'] or {}).get('primary') not in M['river_names']) for l in lines(r['g'])]) if l.length > 28]
ponds = [p.simplify(0.15) for r in wat if r['class'] in ('pond', 'water', 'reservoir', 'lake') for p in polys(r['g']) if p.area * MPU ** 2 > 1500 and p.distance(river_geo) > 1.5]

# ---- roads, autobahn, railway ----
seg = load('segment'); link = lambda r: 'link' in str(r.get('subclass') or '') or 'is_link' in str(r.get('road_flags') or '')
mw = [l for r in seg if r['class'] == 'motorway' and not link(r) for l in lines(r['g'])]
auto = []
if mw:
    ch = merge(mw)[:2]; print('motorway chains', [round(c.length) for c in ch])
    mid_line = []
    for p in even(ch[0], 2.0):
        q = ch[1].interpolate(ch[1].project(p)) if len(ch) > 1 else p
        mid_line.append(((p.x + q.x) / 2, (p.y + q.y) / 2) if p.distance(q) < 4 else (p.x, p.y))
    a = np.array(mid_line); a = np.column_stack([gaussian_filter1d(a[:, 0], 3, mode='nearest'), gaussian_filter1d(a[:, 1], 3, mode='nearest')])
    if a[0, 1] > a[-1, 1]: a = a[::-1]           # north to south
    auto = [LineString(a)]
def road_set(classes, keep=lambda l: True): return [l for l in merge([l for r in seg if r['subtype'] == 'road' and r['class'] in classes and not link(r) for l in lines(r['g'])]) if keep(l)]
def nocross(ls):
    if not M.get('cut_river_roads') or not rivers: return ls
    out = []
    for l in ls: out += [q for q in lines(l.difference(river_geo.buffer(M['river_half'] + 0.9))) if q.length > 3]
    return out
mainr = nocross(road_set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified'], lambda l: l.length > 6))
side = nocross(road_set(['residential', 'living_street'], lambda l: l.length > 2)) + nocross(road_set(['track'], lambda l: l.length > 22))
rail = [l for l in merge([l for r in seg if r['subtype'] == 'rail' for l in lines(r['g'])]) if l.length > 20]
if M.get('road_bridges'):      # parallel tracks and sidings become one line, so the embankment is not drawn several times over
    keep = []
    for l in rail:
        rest = l.difference(unary_union([k.buffer(2.6) for k in keep])) if keep else l
        keep += [q for q in lines(rest) if q.length > 14]
    rail = keep
pts = lambda l, step=1.5: [[rnd(p.x), rnd(p.y)] for p in even(l.simplify(0.12), step)]

# ---- bridges: the autobahn over the river ----
bridges = []
if auto and rivers and M.get('autobahn_bridge'):
    x = auto[0].intersection(river_geo); x = x if x.geom_type == 'Point' else list(x.geoms)[0]
    X = [x] if auto[0].intersection(river_geo).geom_type == 'Point' else list(auto[0].intersection(river_geo).geoms); print('autobahn crosses the river at', [(round(p.x), round(p.y)) for p in X])
    s = float(np.mean([auto[0].project(p) for p in X])); b = M['autobahn_bridge']; p0, p1 = (auto[0].interpolate(s + d * b['len'] / 2) for d in (-1, 1))
    bridges.append(dict(kind='autobahn', a=[rnd(p0.x), rnd(p0.y)], b=[rnd(p1.x), rnd(p1.y)], width=b['width'], spans=b['spans']))
    s0, s1 = s - b['len'] / 2, s + b['len'] / 2
rail_cuts = []
if M.get('road_bridges'):      # an ordinary road or railway over the river: one straight bridge at each crossing, main roads first
    used = []
    def over(l, kind, width, reach):
        x = l.intersection(river_geo)
        for p in ([x] if x.geom_type == 'Point' else [q for q in getattr(x, 'geoms', []) if q.geom_type == 'Point']):
            if any(p.distance(q) < reach for q in used) or abs(p.x) > 175 or abs(p.y) > 195: continue
            s = l.project(p); h = M['river_half'] + 1.15; a, b = l.interpolate(max(0, s - h)), l.interpolate(min(l.length, s + h))
            if a.distance(b) < 1.6 * h: continue
            used.append(p); bridges.append(dict(kind=kind, a=[rnd(a.x), rnd(a.y)], b=[rnd(b.x), rnd(b.y)], width=width))
    for l in mainr: over(l, 'stone', 0.9, 9)
    for l in side: over(l, 'stone', 0.7, 9)
    bridges.sort(key=lambda b: abs(b['a'][0]) + abs(b['a'][1])); used = []
    for l in rail: over(l, 'rail', 0.8, 3)
    cut = river_geo.buffer(M['river_half'] + 1.1)
    bank = unary_union([LineString([b['a'], b['b']]).buffer(1.2) for b in bridges])
    mainr = [q for l in mainr for q in lines(l.difference(cut.difference(bank))) if q.length > 3]; side = [q for l in side for q in lines(l.difference(cut.difference(bank))) if q.length > 3]
    rail = [q for l in rail for q in lines(l.difference(cut)) if q.length > 6]
    print('bridges', [(b['kind'], round(b['a'][0]), round(b['a'][1])) for b in bridges])
def grade(l, br=None):     # a smooth roadbed: [x, z, y]
    P = even(l, 2.0); x = np.array([p.x for p in P]); z = np.array([p.y for p in P]); e = elev(x, z); d = np.linspace(0, l.length, len(P))
    if br:
        m = (d < br[0] - 1) | (d > br[1] + 1); e = np.interp(d, d[m], e[m])
    e = gaussian_filter1d(e, 7, mode='nearest'); return [[rnd(a), rnd(b), rnd(Y(c), 3)] for a, b, c in zip(x, z, e)]
autoG = [grade(l, (s0, s1) if bridges else None) for l in auto]
railG = [grade(l) for l in rail]

# ---- buildings: size and direction of every real one, big modern halls left out ----
new_zone = unary_union([r['g'] for r in load('land_use') if r['class'] in ('industrial', 'commercial', 'retail')] or [Point(9999, 9999)]).buffer(0)
field_zone = unary_union([r['g'] for r in load('infrastructure') if r['class'] == 'airport' and r['names']] or [Point(9999, 9999)]).buffer(1) if M.get('runway') else Point(9999, 9999)
lots = []; auto_geo = unary_union(auto) if auto else Point(9999, 9999)
for r in load('building'):
    for p in polys(r['g']):
        m2 = p.area * MPU ** 2
        if m2 < M.get('min_lot', 28) and (r['names'] or {}).get('primary') != 'Tower': continue
        q = p.minimum_rotated_rectangle; c = np.array(q.exterior.coords) if q.geom_type == 'Polygon' else None
        if c is None: continue
        e0, e1 = c[1] - c[0], c[2] - c[1]; l0, l1 = np.hypot(*e0) * MPU, np.hypot(*e1) * MPU
        L, B, d = (l0, l1, e0) if l0 >= l1 else (l1, l0, e1)
        cx, cz = q.centroid.x, q.centroid.y; pt = Point(cx, cz)
        if field_zone.contains(pt):      # the airfield's own buildings
            tower = (r['names'] or {}).get('primary') == 'Tower'
            if tower or m2 > 200: lots.append([rnd(cx), rnd(cz), rnd(math.atan2(-d[1], d[0]), 3), rnd(L, 1), rnd(B, 1), 'tower' if tower else 'hangar'])
            continue
        if pt.distance(auto_geo) < 2.6 or pt.distance(river_geo) < M['river_half'] + 0.8 or (m2 > 500 and new_zone.intersects(pt)) or m2 > M.get('max_lot', 2500): continue
        if M.get('far_lot') and (abs(cx) > M['board'][0] or abs(cz) > M['board'][1]) and m2 < M['far_lot']: continue
        kind = 'church' if r['class'] in ('church', 'chapel') and m2 > 90 else 'shed' if m2 < 65 else 'house' if m2 < 280 else 'barn'
        lots.append([rnd(cx), rnd(cz), rnd(math.atan2(-d[1], d[0]), 3), rnd(min(L, 60), 1), rnd(min(B, 22), 1), kind])
BHX, BHZ = M.get('board', (160, 177)); RX, RZ = M.get('reach', (max(185, BHX), max(205, BHZ))); lots = [l for l in lots if abs(l[0]) < RX and abs(l[1]) < RZ]      # nobody sees single houses further out
if M.get('marks'):      # landmarks take the place of the plain buildings on their spot
    foot = lambda l: shapely.affinity.translate(shapely.affinity.rotate(box(-l[3] / 2 / MPU, -l[4] / 2 / MPU, l[3] / 2 / MPU, l[4] / 2 / MPU), -l[2], use_radians=True), l[0], l[1])
    MK = [[a, b, c, d, e, 'church' if k in ('michaelis', 'marien', 'lorenz', 'hospital') else 'house', None, None, k] for a, b, c, d, e, k in M['marks']]; zone = unary_union([foot(l) for l in MK])
    lots = [l for l in lots if foot(l).intersection(zone).area < 0.3 * foot(l).area] + MK
print('buildings', len(lots), {k: sum(l[5] == k for l in lots) for k in ('church', 'house', 'barn', 'shed')})
# dense towns: every built-up hex gets one open yard where a platoon can stand without parking inside a house (loses the fewest houses)
yards = []
if M.get('yards'):
    HR = M.get('yard', 3.2); A = np.array([[l[0], l[1], math.hypot(l[3], l[4]) / 2 / MPU, l[3] * l[4] / 100, l[5] == 'church' or (len(l) > 8 and l[8] != 'cityrow')] for l in lots]); gone = np.zeros(len(lots), bool)
    for r in range(-25, 26):
        for c in range(-20, 21):
            hx, hz = (c + (.5 if r % 2 else 0)) * 10, r * 8.660254
            if abs(hx) >= BHX or abs(hz) >= BHZ: continue
            near = np.hypot(A[:, 0] - hx, A[:, 1] - hz) < 12; inside = np.hypot(A[:, 0] - hx, A[:, 1] - hz) < 5.2
            if A[inside & ~gone, 3].sum() < 3: continue
            if M.get('runway') and field_zone.contains(Point(hx, hz)): continue
            best = None
            for ox in np.arange(-2.4, 2.5, .6):
                for oz in np.arange(-2.4, 2.5, .6):
                    if river_geo.distance(Point(hx + ox, hz + oz)) < M['river_half'] + 3.4: continue
                    hit = near & ~gone & (np.hypot(A[:, 0] - hx - ox, A[:, 1] - hz - oz) < HR + A[:, 2]); cost = hit.sum() + 50 * A[hit, 4].sum() + .1 * math.hypot(ox, oz)
                    if best is None or cost < best[0]: best = (cost, ox, oz, hit)
            if best is None or best[0] > 40: continue
            gone |= best[3]; yards.append([r, c, rnd(hx + best[1]), rnd(hz + best[2])])
    print('yards', len(yards), 'houses given up', int(gone.sum()), 'of', len(lots)); lots = [l for l, g in zip(lots, gone) if not g]
if M.get('rows'):       # city blocks: town houses that stand wall to wall become one closed row (20 to 70 m), so a city costs no more to draw than a small town
    can = [i for i, l in enumerate(lots) if l[5] in ('house', 'barn') and len(l) == 6 and l[3] < 32 and 7 < l[4] < 17]; used, rows = set(), []
    P = {i: np.array(lots[i][:2]) for i in can}
    def seen(i, yaw):      # one house in the frame of a row: how wide along it, how deep
        d = (lots[i][2] - yaw) % math.pi; d = min(d, math.pi - d)
        return (lots[i][3], lots[i][4]) if d < 0.2 else (lots[i][4], lots[i][3]) if abs(d - math.pi / 2) < 0.2 else None
    for i in sorted(can, key=lambda i: -lots[i][3] * lots[i][4]):
        if i in used: continue
        best = None
        for yaw in (lots[i][2], lots[i][2] + math.pi / 2):
            ux, uz = math.cos(yaw), -math.sin(yaw); w, dp = seen(i, yaw); a, b, mem, deep = -w / 2, w / 2, [i], [dp]
            if not 8 < dp < 18: continue
            near = [j for j in can if j != i and j not in used and np.hypot(*(P[j] - P[i])) < 6.5]; grew = True
            while grew:
                grew = False
                for j in near:
                    if j in mem: continue
                    q = seen(j, yaw)
                    if not q or abs(q[1] - dp) > 5: continue
                    dx, dz = (P[j] - P[i]) * MPU; s, t = dx * ux + dz * uz, dx * uz - dz * ux
                    if abs(t) > 3.2: continue
                    lo_, hi_ = s - q[0] / 2, s + q[0] / 2
                    if (abs(lo_ - b) < 3 or abs(hi_ - a) < 3) and max(b, hi_) - min(a, lo_) < 71: a, b = min(a, lo_), max(b, hi_); mem.append(j); deep.append(q[1]); grew = True
            if len(mem) > 1 and (best is None or len(mem) > len(best[0])): best = (mem, a, b, float(np.median(deep)), yaw, ux, uz)
        if best and best[2] - best[1] > 19:
            mem, a, b, dp, yaw, ux, uz = best; used.update(mem); m = (a + b) / 2 / MPU; rows.append([rnd(P[i][0] + ux * m), rnd(P[i][1] + uz * m), rnd(yaw % (2 * math.pi), 3), rnd(b - a, 1), rnd(min(max(dp, 10), 14), 1), 'house', None, None, 'cityrow'])
    print('rows', len(rows), 'made of', len(used)); lots = [l for i, l in enumerate(lots) if i not in used] + rows
if M.get('gaps'):      # houses that leave a platoon no way through between two hexes (found by driving every pair of hexes on the finished map)
    n0 = len(lots); lots = [l for l in lots if len(l) > 8 and l[8] != 'cityrow' or not any(abs(l[0] - x) < 0.3 and abs(l[1] - z) < 0.3 for x, z in M['gaps'])]; print('cleared', n0 - len(lots), 'of', len(M['gaps']))
towns = []
for r in load('division'):
    nm = r['names'] and r['names']['primary']
    if nm in M['towns'] and r['class'] in ('village', 'hamlet', 'town') and AREA.contains(r['g']):
        near = np.array([[l[0], l[1]] for l in lots if math.hypot(l[0] - r['g'].x, l[1] - r['g'].y) < 24]); c = np.median(near, axis=0) if len(near) > 5 else [r['g'].x, r['g'].y]
        if nm not in [t['name'] for t in towns]: towns.append(dict(name=nm, x=rnd(c[0]), z=rnd(c[1])))
if M.get('parts'): towns = [dict(name=a, x=b, z=c) for a, b, c in M['parts']]; M['towns'] = [t['name'] for t in towns]
towns.sort(key=lambda t: M['towns'].index(t['name'])); print('towns', [(t['name'], round(t['x']), round(t['z'])) for t in towns])

# ---- woods, one value per 1-unit cell ----
fx, fz = np.meshgrid(-210 + np.arange(420) + .5, -230 + np.arange(460) + .5); lo, la = LL(fx.ravel(), fz.ravel())
if M.get('cover'):      # the ESA file itself: north and west edge in degrees come from the file
    import rasterio; from rasterio.windows import from_bounds
    with rasterio.open(raw + M['cover']) as d: win = from_bounds(lo.min() - .01, la.min() - .01, lo.max() + .01, la.max() + .01, d.transform).round_offsets().round_lengths(); WC = d.read(1, window=win); wW, wN = d.transform * (win.col_off, win.row_off)
else: WC = np.load(raw + 'wc.npy'); wW, wN = 11.5, 50.52
layer = lambda m, s=0.8: map_coordinates(gaussian_filter(m.astype('f4'), s), [(wN - la) * 12000 - .5, (lo - wW) * 12000 - .5], order=1).reshape(460, 420)
f = layer(WC == 10)

# ---- the border: fence line a little way behind it on the East German side ----
border, wall = [], []
if M.get('border'):
    # only the borders of Bavaria: the Thuringia-Saxony line (it reaches far north of here) was not a frontier
    bl = merge([l for r in load('division_boundary') if r['subtype'] == 'region' and r['bbox']['ymax'] < 50.6 for l in lines(r['g'])]); gap = M.get('fence_gap', 9); b0 = bl[0].simplify(9 if gap > 5 else 2)
    c = list(b0.coords); b0 = b0 if c[0][0] < c[-1][0] else LineString(c[::-1])
    cand = [lines(b0.offset_curve(d, join_style=2)) for d in (gap, -gap)]; north = min(cand, key=lambda ls: np.mean([l.centroid.y for l in ls]) if ls else 1e9)
    fence = max(north, key=lambda l: l.length).simplify(6 if gap > 5 else 1); border = [[rnd(a), rnd(b)] for a, b in fence.coords]
    if M.get('wall'):      # the concrete wall through the village, on the fence line
        wx, wz = (M['wall'][0] - M['lon']) * mx / MPU, (M['lat'] - M['wall'][1]) * my / MPU; s = fence.project(Point(wx, wz)); h = M['wall'][2] / MPU / 2
        wall = [[rnd(p.x), rnd(p.y)] for p in even(substring(fence, s - h, s + h), 2.0)]
        far = [q.simplify(5) for q in lines(fence.difference(LineString(wall).buffer(.5)))]; far.sort(key=lambda q: q.centroid.x); fence = LineString(list(far[0].coords) + [tuple(p) for p in wall] + list(far[-1].coords)); border = [[rnd(a), rnd(b)] for a, b in fence.coords]
        def shut(ls): return [q for l in ls for q in lines(l.difference(fence.buffer(1.0))) if q.length > 3]      # every road over the border ended at the fence
        mainr, side = shut(mainr), shut(side)
    strip = fence.buffer(4.2 if gap > 5 else 2.6); inside = shapely.contains_xy(strip, fx, fz); f[inside] = 0
    side_ = LineString([(a, b) for a, b in b0.coords])
# ---- a clearing with a tall mast or tower on it ----
if M.get('clear'):
    a, b = (M['clear'][0] - M['lon']) * mx / MPU, (M['lat'] - M['clear'][1]) * my / MPU; d = np.hypot(fx - a, fz - b); f *= np.clip((d - M['clear'][2]) / 3, 0, 1).reshape(f.shape)
if M.get('open_land'):      # ski slope and meadows are open
    ol = unary_union([p for r in load('land_use') if r['class'] in ('meadow', 'downhill', 'farmland') for p in polys(r['g'])] + [Point(9999, 9999)]).buffer(1.6); f[shapely.contains_xy(ol, fx, fz).reshape(f.shape)] = 0
for a, b, q in M.get('felled', []): f *= np.clip((np.hypot((fx - a) * 0.8, fz - b) - q + 2.5 * np.sin(np.arctan2(fz - b, fx - a) * 3 + a)) / 2, 0, 1).reshape(f.shape)
if M.get('mast'): a, b = (M['mast'][0] - M['lon']) * mx / MPU, (M['lat'] - M['mast'][1]) * my / MPU; lots = [l for l in lots if math.hypot(l[0] - a, l[1] - b) > 2.5] + [[rnd(a), rnd(b), 0.3, 12, 12, 'post']]
# ---- the airfield ----
runway, apron, taxi = [], [], []
if M.get('runway'):
    for r in load('infrastructure'):
        if r['class'] == 'runway': runway = [grade(l) for l in lines(r['g'])]
        if r['class'] == 'taxiway': taxi += [pts(l) for l in lines(r['g'])]
        if r['class'] == 'apron': apron = [[[rnd(a), rnd(b)] for a, b in p.exterior.coords] for p in polys(r['g'])]
    zone = unary_union([LineString(l).buffer(3) for l in taxi] + [Polygon(a).buffer(2) for a in apron] + [LineString([(p[0], p[1]) for p in l]).buffer(4) for l in runway]); f[shapely.contains_xy(zone, fx, fz)] = 0
np.clip(f * 255, 0, 255).astype('u1').tofile(f'data/maps/{mid}_f.bin')
if M.get('heath'):      # open heath: neither trees, fields nor houses; farmland on the map of today is left out
    fl = unary_union([p for r in load('land_use') if r['class'] in ('farmland', 'meadow', 'farmyard', 'residential') for p in polys(r['g'])] + [Point(9999, 9999)]); hz = layer((WC == 20) | (WC == 30) | (WC == 60), 1.2); hz[shapely.contains_xy(fl, fx, fz).reshape(hz.shape)] = 0
    hz = gaussian_filter(hz, 1.5); np.clip(hz * 1.15 * 255, 0, 255).astype('u1').tofile(f'data/maps/{mid}_e.bin'); print('heath share', (hz > .45).mean())
json.dump(dict(id=mid, name=M['name'], centre=[M['lon'], M['lat']], size=n, spacing=S, half=R, mpu=MPU, base_m=base, ref_m=rnd(refM, 2), vex=M['vex'],
    rivers=[dict(half=M['river_half'], pts=[[rnd(a), rnd(b), rnd(Y(c), 3)] for a, b, c in zip(*r)]) for r in RIV],
    streams=[pts(l) for l in streams], ponds=[[[rnd(a), rnd(b)] for a, b in p.exterior.coords] for p in ponds],
    autobahn=autoG, rail=railG, main=[pts(l) for l in mainr], side=[pts(l, 2.0) for l in side], bridges=bridges, fords=M.get('fords', []), marsh=M.get('marsh', []),
    towns=towns, lots=lots, border=border, **(dict(board=list(M['board'])) if M.get('board') else {}), **(dict(wall=wall) if wall else {}), **(dict(yards=yards) if yards else {}), **(dict(runway=runway, apron=apron, taxi=taxi) if runway else {}), **(dict(heath=1, nation=M['nation'], turn=M['turn']) if M.get('heath') else {}), credit='Roads, water, buildings, borders: Overture Maps (c) OpenStreetMap contributors, ODbL. Woods: ESA WorldCover 2021, CC BY 4.0. Heights: AWS Terrain Tiles.'),
    open(f'data/maps/{mid}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('heights', hm.min(), hm.max(), 'ref', refM, 'river pts', [len(r[0]) for r in RIV], 'streams', len(streams), 'ponds', len(ponds), 'main', len(mainr), 'side', len(side), 'rail', len(rail), 'border', len(border), 'woods', (f > .45).mean())
