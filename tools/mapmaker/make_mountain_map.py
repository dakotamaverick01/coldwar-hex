"""Bakes the mountain map "salang" (the Salang road below the tunnel, Afghanistan) into data/maps/: python3 -I tools/mapmaker/make_mountain_map.py
Raw data in RAW: Overture Maps parquet files for the box 69.00,35.20,69.20,35.36 (fetch_overture.py) and cop_N35_E069.tif
(Copernicus GLO-30, https://copernicus-dem-30m.s3.amazonaws.com/). North is up: convoys come down from the tunnel in the north-west and leave toward Kabul in the south-east.
New fields in the map file: steep (vehicles cannot climb, tools/game_rules.js), arid (tools/visual/arid.py), nation AF (tools/world_afghan.js),
shelf = the road's own height, cut into the slope, green = terraced fields, rocks = hexes with crags that give cover.
Heights are true to scale (vex 1): these mountains need no stretching. Buildings and the exact line of the road are today's, not those of 1985."""
import json,math,sys,numpy as np,shapely,pyarrow.parquet as pq
from PIL import Image,ImageDraw
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union,linemerge
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
RAW='/tmp/raw/';D='data/maps/salang';LON,LAT=69.1105,35.2790;MPU=12.5;VEX=1.0;BHX,BHZ=160,177
mx,my=111320*math.cos(math.radians(LAT)),110950
def W(g): return shapely.transform(g,lambda p:np.column_stack([(p[:,0]-LON)*mx/MPU,(LAT-p[:,1])*my/MPU]))
def LL(X,Z): return LON+X*MPU/mx,LAT-Z*MPU/my
AREA=box(-255,-255,255,255)
def load(k):
    o=[]
    for r in pq.read_table(RAW+k+'.parquet').to_pylist():
        g=W(shapely.make_valid(shapely.from_wkb(r['geometry'])))
        if g.intersects(AREA): r['g']=g.intersection(AREA) if g.geom_type!='Point' else g;o.append(r)
    return o
lines=lambda g:[g] if g.geom_type=='LineString' else [q for q in getattr(g,'geoms',[]) for q in lines(q)]
polys=lambda g:[g] if g.geom_type=='Polygon' else [q for q in getattr(g,'geoms',[]) for q in polys(q)]
rnd=lambda v,n=2:round(float(v),n)
def even(l,st): n=max(2,int(l.length/st)+1);return [l.interpolate(i/(n-1),normalized=True) for i in range(n)]
pts=lambda l,st=1.5:[[rnd(p.x),rnd(p.y)] for p in even(l.simplify(.1),st)]
def merge(ls):
    ls=[l for l in ls if l.length>0];return sorted(lines(linemerge(ls)) if len(ls)>1 else ls,key=lambda l:-l.length)
DEM=np.asarray(Image.open(RAW+'cop_N35_E069.tif')).astype('f4')
S1=gaussian_filter(DEM,(.7,.6))
def elev(x,z,a=S1): lo,la=LL(np.asarray(x,float),np.asarray(z,float));return map_coordinates(a,[(36-la)*3600-.5,(lo-69)*3600-.5],order=1,mode='nearest')
R,S=250,2.0;n=251;ax=np.linspace(-R,R,n);GX,GZ=np.meshgrid(ax,ax)
raw=elev(GX.ravel(),GZ.ravel()).reshape(n,n);inb=(abs(GX)<=BHX)&(abs(GZ)<=BHZ);REF=float(math.floor(raw[inb].min()/10)*10-10);print('ref',REF,'board from',raw[inb].min(),'to',raw[inb].max())
wat=load('water');seg=load('segment')
road=lambda cl,L:[l for l in merge([l for r in seg if r['subtype']=='road' and r['class'] in cl for l in lines(r['g'])]) if l.length>L]
main=road(['trunk'],20);print('main',[(round(l.length),l.coords[0],l.coords[-1]) for l in main])
side=[l for l in road(['tertiary','unclassified','track','residential'],14)]
P=shapely.points(GX.ravel(),GZ.ravel())
stream=[l for l in merge([l for r in wat if r['class'] in('stream','river') for l in lines(r['g'])]) if l.length>40]
SU=unary_union(stream)
# the stream falls all the way: its bed is the lowest ground so far on the way down, and the slopes are carved to meet it
h=raw-REF
def carve(h,l,w=7):
    q=even(l,1.0);e=map_coordinates(h,[[(p.y+R)/S for p in q],[(p.x+R)/S for p in q]],order=1);e=gaussian_filter1d(e,6)
    if e[0]<e[-1]: q=q[::-1];e=e[::-1]
    e=np.maximum(np.minimum.accumulate(e),e-14);t=shapely.STRtree(q);i=t.nearest(P);d=shapely.distance(P,np.array(q)[i]).reshape(n,n);lv=e[i].reshape(n,n);k=np.clip(1-(d-2)/w,0,1);k=k*k*(3-2*k)
    return h*(1-k)+np.minimum(h,lv+np.maximum(d-1.5,0)*4)*k
for l in sorted(stream,key=lambda l:-l.length): h=carve(h,l)
def prof(l,w):
    q=pts(l,1.5);e=map_coordinates(h,[[(p[1]+R)/S for p in q],[(p[0]+R)/S for p in q]],order=1);e=gaussian_filter1d(e,w,mode='nearest');return [[a,b,rnd(e[i]/MPU*VEX,3)] for i,(a,b) in enumerate(q)]
shelf=[prof(l,7) for l in main]
gr=[abs(s[i+4][2]-s[i][2])/6 for s in shelf for i in range(len(s)-4)];print('steep road',[(s[i][0],s[i][1],round(s[i+4][2]-s[i][2],1)) for s in shelf for i in range(0,len(s)-4,4) if abs(s[i+4][2]-s[i][2])>1.5 and abs(s[i][0])<165 and abs(s[i][1])<180]);print('road grade max',max(gr),'mean',sum(gr)/len(gr))
base=-90.0
SL=np.hypot(*np.gradient(gaussian_filter(h,.5),S*MPU));print('slope on the board, share over 20/30/38 degrees',[(SL[inb]>math.tan(math.radians(a))).mean().round(2) for a in (20,30,38)])
at=lambda a,x,z:(lambda v:v if np.ndim(x) else float(v[0]))(map_coordinates(a,[(np.atleast_1d(z).astype(float)+R)/S,(np.atleast_1d(x).astype(float)+R)/S],order=1,mode='nearest'))
slope=lambda x,z:at(SL,x,z)
MR=unary_union(main);lots=[]
for r in load('building'):
    for p in polys(r['g']):
        m2=p.area*MPU**2;x,z=p.centroid.x,p.centroid.y
        if m2<40 or abs(x)>185 or abs(z)>205: continue
        k=np.array(p.minimum_rotated_rectangle.exterior.coords);e0,e1=k[1]-k[0],k[2]-k[1];l0,l1=np.hypot(*e0)*MPU,np.hypot(*e1)*MPU;Lg,B,d=(l0,l1,e0) if l0>=l1 else (l1,l0,e1)
        Lg,B=min(Lg,18),min(B,12);rr=math.hypot(Lg,B)/2/MPU
        if MR.distance(Point(x,z))<.45+B/2/MPU or SU.distance(Point(x,z))<1.1 or slope(x,z)>.75: continue
        if any(math.hypot(o[0]-x,o[1]-z)<(math.hypot(o[3],o[4])/2/MPU+rr)*.8 for o in lots): continue
        lots.append([rnd(x),rnd(z),rnd(math.atan2(-d[1],d[0]),3),rnd(Lg,1),rnd(B,1),'house'])
yards=[];A=np.array([[l[0],l[1],math.hypot(l[3],l[4])/2/MPU,l[3]*l[4]/100] for l in lots]);gone=np.zeros(len(lots),bool)
for r in range(-21,22):
    for c in range(-18,19):
        hx,hz=(c+(.5 if r%2 else 0))*10,r*8.660254
        if abs(hx)>=BHX or abs(hz)>=BHZ: continue
        nr=np.hypot(A[:,0]-hx,A[:,1]-hz)<12;ins=np.hypot(A[:,0]-hx,A[:,1]-hz)<5.2
        if A[ins&~gone,3].sum()<2: continue
        best=None
        for ox in np.arange(-2.4,2.5,.6):
            for oz in np.arange(-2.4,2.5,.6):
                if SU.distance(Point(hx+ox,hz+oz))<1.6: continue
                hit=nr&~gone&(np.hypot(A[:,0]-hx-ox,A[:,1]-hz-oz)<2.6+A[:,2]);cost=hit.sum()+.1*math.hypot(ox,oz)+slope(hx+ox,hz+oz)*4
                if best is None or cost<best[0]: best=(cost,ox,oz,hit)
        if best is None: continue
        gone|=best[3];yards.append([r,c,rnd(hx+best[1]),rnd(hz+best[2])])
# the survey is 30 m coarse, so its slopes are as smooth as dunes: spurs and gullies are added, none near the road, the stream or a house (invented detail, up to about 12 m)
def ridge(l,s): q=gaussian_filter(np.random.default_rng(s).normal(size=(n,n)),l/S/2.6);return 1-np.abs(q/q.std())*1.25
gy,gx=np.gradient(gaussian_filter(h,4));gl=np.hypot(gx,gy)+1e-6;sh=9.0      # stretched down the slope
def along(a):
    o=np.zeros_like(a);k=np.linspace(-1,1,7)
    for t in k: o+=map_coordinates(a,[np.arange(n)[:,None]+gy/gl*t*sh/S,np.arange(n)[None]+gx/gl*t*sh/S],order=1,mode='nearest')
    return o/len(k)
rg0=along(ridge(13,3));rg0/=rg0.std();rg1=along(ridge(7,5));rg1/=rg1.std();free=np.clip((np.minimum(shapely.distance(unary_union([MR,SU]),P).reshape(n,n)-4,shapely.distance(shapely.multipoints(A[:,:2]),P).reshape(n,n)-3))/8,0,1)
h=h+free*np.clip((SL-.25)/.4,0,1)*(rg0*6.5+rg1*3.0);np.round((h-base)*10).astype('<u2').tofile(D+'_h.bin');print('heights',h.min(),h.max())
print('lots',len(lots),'yards',len(yards),'given up',int(gone.sum()));lots=[l for l,g in zip(lots,gone) if not g]
fx,fz=np.meshgrid(-210+np.arange(420)+.5,-230+np.arange(460)+.5);FP=shapely.points(fx.ravel(),fz.ravel());shapely.prepare(SU)
farm=unary_union([p for r in load('land_use') if r['class'] in('farmland','orchard') for p in polys(r['g'])]+[l.buffer(2.6) for l in stream[:1]]);shapely.prepare(farm)
ds=shapely.distance(SU,FP).reshape(fx.shape);fs=slope(fx.ravel(),fz.ravel()).reshape(fx.shape);dl=shapely.distance(shapely.multipoints(A[:,:2]),FP).reshape(fx.shape)
rg=np.random.default_rng(7);nz=gaussian_filter(rg.normal(size=fx.shape),3.2);nz/=nz.std()
inf=shapely.contains_xy(farm,fx,fz)
f=((nz>.35)&(fs<.5)&((inf&(dl<16))|(ds<4))).astype('f4')      # poplars, willows, walnuts and mulberries: by the water and between the terraces
f=gaussian_filter(f,.6);np.clip(f*255,0,255).astype('u1').tofile(D+'_f.bin');print('trees',(f>.45).mean())
hx=[(r,c,(c+(.5 if r%2 else 0))*10,r*8.660254) for r in range(-20,21) for c in range(-16,17)];hx=[q for q in hx if abs(q[2])<BHX and abs(q[3])<BHZ];rocks=[]
hh=lambda x,z:at(h,x,z)
for r,c,x,z in hx:      # crags: where the ground bulges out of the slope, so they stand on spurs and ridges like the real ones
    a=np.arange(6)*math.pi/3;bul=(hh(x,z)-hh(x+9*np.cos(a),z+9*np.sin(a)).mean())
    if bul>7 and MR.distance(Point(x,z))>7: rocks.append([r,c])
print('rocks',len(rocks),'of',len(hx))
green=[[[rnd(a),rnd(b)] for a,b in p.simplify(.4).exterior.coords] for p in polys(farm.intersection(box(-200,-215,200,215))) if p.area>6]
sx=np.linspace(-60,60,121)*200/MPU;DX,DZ=np.meshgrid(sx,sx);dm=elev(DX.ravel(),DZ.ravel(),gaussian_filter(DEM,(2.2,2)))-REF;np.round(np.clip(dm,0,None)).astype('<u2').reshape(121,121).tofile(D+'_d.bin');print('mountains',dm.min(),dm.max())
power=[pts(l,6) for l in merge([l for r in load('infrastructure') if r['class']=='power_line' for l in lines(r['g'])])][:2]
json.dump(dict(id='salang',name='The Salang road',centre=[LON,LAT],size=n,spacing=S,half=R,mpu=MPU,base_m=base,ref_m=0,sea_m=REF,vex=VEX,rivers=[],streams=[pts(l) for l in stream],ponds=[],autobahn=[],rail=[],main=[pts(l) for l in main],shelf=shelf,side=[pts(l,2) for l in side],bridges=[],fords=[],marsh=[],towns=[dict(name='Yusuf’s village',x=95,z=52)],lots=lots,yards=yards,border=[],fjord=True,inland=True,steep=True,arid=True,nation='AF',front=[],coast=[],power=[],harbor=[],green=green,rocks=rocks,credit='Roads, water, buildings, fields: Overture Maps (c) OpenStreetMap contributors, ODbL. Heights: Copernicus GLO-30 (c) DLR/Airbus, provided under COPERNICUS by the European Union and ESA.'),open(D+'.json','w'),separators=(',',':'),ensure_ascii=False)
k=3;N=1000;gy,gx=np.gradient(h,25.);sh=np.clip(.75+gx*.6+gy*.6,.2,1.25)*np.interp(h,[0,1400],[130,215]);T=lambda q:[(p[0]*k+N/2,p[1]*k+N/2+60) for p in q]
im=Image.fromarray(np.uint8(np.clip(sh,0,255))).resize((1500,1500)).crop((250,190,1250,1310)).convert('RGB');d=ImageDraw.Draw(im)
for g in green: d.polygon(T(g),outline='#208020')
yy,xx=np.nonzero(f>.45)
for a,b in zip(xx[::2],yy[::2]): d.point(T([(a-210,b-230)]),fill='#105010')
for l in stream: d.line(T(l.coords),fill='#30a0ff',width=3)
for l in side: d.line(T(l.coords),fill='orange')
for l in main: d.line(T(l.coords),fill='red',width=4)
for l in lots: x,z=T([l[:2]])[0];d.rectangle([x-2,z-2,x+2,z+2],fill='yellow')
for r,c in rocks: x,z=T([((c+(.5 if r%2 else 0))*10,r*8.660254)])[0];d.ellipse([x-6,z-6,x+6,z+6],outline='#a04010')
for r,c,x,z in hx:
    if r%2==0 and c%2==0: d.text((x*k+N/2-14,z*k+N/2+54),f'{r},{c}\n{int(hh(x,z))}',fill='black')
im.save('/tmp/s/salang.png')
