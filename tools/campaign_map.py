# Draws assets/campaign/map.jpg (780 x 900): python3 -I tools/campaign_map.py <folder from tools/mapmaker/fetch_overture.py + the two .hgt height files> <out.jpg>
# and prints each battlefield's place on it in percent, for BATTLES in tools/campaign_rules.js.
import sys, numpy as np, pyarrow.parquet as pq, shapely, math
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
raw=sys.argv[1].rstrip('/')+'/'; S=2; W,H=780*S,900*S
lon0,lon1=11.635,12.085; k=math.cos(math.radians(50.3)); span=(lon1-lon0)*k*H/W; lat1=50.457; lat0=lat1-span
hg=[np.frombuffer(open(raw+f,'rb').read(),'>i2').reshape(3601,3601).astype('f4') for f in('N50E011.hgt','N50E012.hgt')]
dem=np.hstack([hg[0][:,:-1],hg[1]])
yy,xx=np.mgrid[0:H,0:W]; la=lat1-(yy+.5)/H*(lat1-lat0); lo=lon0+(xx+.5)/W*(lon1-lon0)
z=gaussian_filter(map_coordinates(dem,[(51-la)*3600,(lo-11)*3600],order=1),5*S)
gy,gx=np.gradient(z); sh=np.clip((-gx*.7-gy*.7)*S*.10,-1,1)
base=np.array([240,232,196],'f4')*np.ones((H,W,1)); hi=np.clip((z-470)/330,0,1)[...,None]
img=base*(1-hi)+np.array([206,192,150])*hi; img*=(1+sh*.30)[...,None]
im=Image.fromarray(np.clip(img,0,255).astype('u1')); d=ImageDraw.Draw(im)
def px(c): return [((x-lon0)/(lon1-lon0)*W,(lat1-y)/(lat1-lat0)*H) for x,y in c]
box=shapely.box(lon0,lat0,lon1,lat1)
def rd(f,cols): 
    t=pq.read_table(raw+f+'.parquet',columns=cols).to_pydict(); g=shapely.from_wkb(t['geometry']); return t,g
def line(g,c,w):
    for q in shapely.get_parts(g):
        if q.geom_type=='LineString': d.line(px(q.coords),fill=c,width=w,joint='curve')
t,g=rd('water',['geometry','class','subtype','names'])
for i in np.nonzero(shapely.intersects(g,box))[0]:
    n=(t['names'][i] or {}).get('primary') or ''
    if 'olygon' in g[i].geom_type:
        if g[i].area>4e-6:
            for q in shapely.get_parts(g[i]): d.polygon(px(q.exterior.coords),fill=(108,152,178))
    elif t['class'][i]=='river' or 'Saale' in n: line(g[i],(94,142,172),(5 if 'Saale' in n else 2)*S)
t,g=rd('segment',['geometry','class','subtype','routes'])
st={'secondary':((196,170,112),2),'primary':((168,112,62),3),'trunk':((168,112,62),3),'motorway':((146,58,32),6)}
hit=np.nonzero(shapely.intersects(g,box))[0]
for i in hit:
    if t['subtype'][i]=='rail' and t['class'][i] in('standard_gauge',None): line(g[i],(74,70,62),S)
for c in st:
    for i in hit:
        if c=='motorway' and not any((r.get('ref') or '').replace(' ','')=='A9' for r in (t['routes'][i] or [])): continue      # A72 and A93 left out: not checked how much was open in 1985
        if t['class'][i]==c and t['subtype'][i]=='road': line(g[i],st[c][0],st[c][1]*S)
t=pq.read_table(raw+'division_boundary.parquet').to_pydict(); bg=shapely.from_wkb(t['geometry'])
for i in range(len(bg)):
    if t['subtype'][i] in('region','country') and bg[i].intersects(box):
        q=bg[i].intersection(box); b=q.bounds
        if t['subtype'][i]=='region' and b[1]>50.41 and b[0]>11.95: continue      # Thuringia and Saxony: both East German
        line(q,(176,30,36),4*S if t['subtype'][i]=='region' else 3*S)
im=im.resize((W//S,H//S),Image.LANCZOS)
im.save(sys.argv[2],quality=86)
P=dict(a=(11.7795,50.4140),b=(11.8564,50.2880),e=(11.9331,50.2632),g=(11.8830,50.4184),k=(12.0275,50.1802),m=(11.7860,50.1965))
P['d']=(11.9189,50.3199)      # the Saale crossing north of Hof
print({q:[round((x-lon0)/(lon1-lon0)*100,1),round((lat1-y)/(lat1-lat0)*100,1)] for q,(x,y) in P.items()})
