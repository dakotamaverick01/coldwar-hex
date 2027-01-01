"""Turns a battlefield by 180 degrees, so that the side that came from the north now starts at the bottom of the screen.
   For battles where you command the Soviets: every rule, camera and road search treats the south edge as yours.
   python3 tools/mapmaker/turn_map.py rudolphstein   ->  data/maps/rudolphstein_n.json, _h.bin, _f.bin
   A hex (row, column) of the old map is (-row, -column) on the new one, and (-row, -column - 1) on odd rows."""
import json, sys
import numpy as np
mid = sys.argv[1]; new = mid + '_n'; D = 'data/maps/'
m = json.load(open(D + mid + '.json'))
r2 = lambda v: round(-v, 2) + 0.0
def pts(l): return [[r2(p[0]), r2(p[1]), *p[2:]] for p in l]
m['id'] = new; m['turned'] = True
for r in m['rivers']: r['pts'] = pts(r['pts'])
for k in ('streams', 'ponds', 'autobahn', 'rail', 'main', 'side'): m[k] = [pts(l) for l in m.get(k, [])]
m['border'] = pts(m['border'])
for b in m['bridges']: b['a'], b['b'] = pts([b['a'], b['b']])
for l in (m['fords'], m['towns']):
    for p in l: p['x'], p['z'] = r2(p['x']), r2(p['z'])
m['lots'] = [[r2(l[0]), r2(l[1]), round(l[2] + np.pi, 3), *l[3:]] for l in m['lots']]
if m.get('yards'): m['yards'] = [[-y[0], -y[1] - (y[0] & 1), r2(y[2]), r2(y[3])] for y in m['yards']]      # [row, column, x, z]: where a platoon stands in a town
left = [k for k in ('runway', 'apron', 'taxi', 'marsh', 'wall', 'sea') if m.get(k)]
if left: sys.exit('not handled yet: ' + ', '.join(left))
json.dump(m, open(D + new + '.json', 'w'), ensure_ascii=False, separators=(',', ':'))
np.fromfile(D + mid + '_h.bin', '<u2')[::-1].tofile(D + new + '_h.bin')
np.fromfile(D + mid + '_f.bin', 'u1')[::-1].tofile(D + new + '_f.bin')
ix = json.load(open(D + 'index.json')); print(new, 'done. Name it in', D + 'index.json:', ix)
