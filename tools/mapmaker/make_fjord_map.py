"""Bakes the winter map "skibotn" (Skibotn on the Lyngen fjord, Troms, northern Norway) into data/maps/. North is up: the shore road from Finnmark comes in at the top.
Raw data in RAW: Overture Maps parquet files for the box 20.05,69.30,20.50,69.48 (fetch_overture.py) and cop_N69_00_E019.tif / _E020.tif
(Copernicus GLO-30, https://copernicus-dem-30m.s3.amazonaws.com/). The heights are a surface model with trees in it, so they are smoothed.
Besides the files of make_map.py it writes skibotn_s.bin (shingle on the shore) and skibotn_d.bin (the mountains around, 121 x 121 heights in metres, 200 m apart).
The river Skibotnelva is drawn at sea level all the way (it really falls about 8 m on this board), with the banks lowered to match."""
import json,math,sys,numpy as np,shapely,pyarrow.parquet as pq
from PIL import Image
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union,linemerge
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
RAW='/tmp/raw/';D='data/maps/skibotn';LON,LAT=20.2764,69.3826;MPU=12.5;VEX=1.4;BHX,BHZ=160,177
mx,my=111320*math.cos(math.radians(LAT)),111500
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
pts=lambda l,st=1.5:[[rnd(p.x),rnd(p.y)] for p in even(l.simplify(.12),st)]
def merge(ls):
    ls=[l for l in ls if l.length>0];return sorted(lines(linemerge(ls)) if len(ls)>1 else ls,key=lambda l:-l.length)
DEM=np.hstack([np.asarray(Image.open(RAW+f'cop_N69_00_E0{e}.tif')) for e in (19,20)]).astype('f4')
S1=gaussian_filter(DEM,(1.8,1.0))
def elev(x,z,a=S1): lo,la=LL(np.asarray(x,float),np.asarray(z,float));return map_coordinates(a,[(70-la)*3600-.5,(lo-19)*1800-.5],order=1,mode='nearest')
wat=load('water');sea=unary_union([p for r in wat if r['class'] in('ocean','bay','sea') for p in polys(r['g'])]).buffer(0)
# the main river: its polygons where they exist, else a 4-unit wide line
rp=[p for r in wat if r['class'] in('river','water') for p in polys(r['g']) if p.area>6]
rl=merge([l for r in wat if r['class']=='river' and 'Skibotnelva' in str((r['names'] or {}).get('primary')) for l in lines(r['g'])])
main_r=unary_union(rl) if rl else Point(9999,9999)
river=unary_union([p for p in rp if p.distance(main_r)<1.5]+[l.buffer(1.9) for l in rl]).buffer(.5).buffer(-.3)
wet=unary_union([sea,river]).buffer(0);wet=unary_union([p for p in polys(wet) if p.area>30])
print('sea',round(sea.area),'river lines',[round(l.length) for l in rl],'river area',round(river.area))
R,S=250,2.0;n=251;ax=np.linspace(-R,R,n);GX,GZ=np.meshgrid(ax,ax);P=shapely.points(GX.ravel(),GZ.ravel())
def signed(g,PP): return np.where(shapely.contains(g,PP),-shapely.distance(AREA.difference(g),PP),shapely.distance(g,PP))
shapely.prepare(wet);sd=signed(wet,P).reshape(n,n);ds=shapely.distance(sea,P).reshape(n,n)
hm=np.maximum(elev(GX.ravel(),GZ.ravel()).reshape(n,n),0)
# river level: ground height at the nearest bank, faded out with distance, comes off the land beside the river
rv=river.buffer(3).exterior if river.geom_type=='Polygon' else unary_union([p.buffer(3).exterior for p in polys(river)])
near=shapely.line_interpolate_point(rv,shapely.line_locate_point(rv,P)) if rv.geom_type in('LineString','LinearRing') else shapely.ops.nearest_points
if callable(near):
    q=[l for l in lines(rv)] or [LineString(p.exterior.coords) for p in polys(river)]
    d0=np.stack([shapely.distance(l,P) for l in q]);i=d0.argmin(0);near=np.array([shapely.line_interpolate_point(q[a],shapely.line_locate_point(q[a],p)) for a,p in zip(i,P)])
bl=gaussian_filter(np.maximum(elev(shapely.get_x(near),shapely.get_y(near)).reshape(n,n)-2.0,0),2);dr=shapely.distance(river,P).reshape(n,n)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hm=np.maximum(hm-bl*(1-sm(10,60,dr)),0)
land=np.maximum(hm,1.5);shore=0.1+0.42*np.clip(sd,0,9)
h=np.where(sd>0,np.where(sd<7,np.minimum(shore,land)*(1-sm(3,7,sd))+land*sm(3,7,sd),land),-0.5+np.maximum(sd,-40)*0.35)
base=-40.0;np.round((h-base)*10).astype('<u2').tofile(D+'_h.bin');print('heights',h.min(),h.max())
fx,fz=np.meshgrid(-210+np.arange(420)+.5,-230+np.arange(460)+.5);FP=shapely.points(fx.ravel(),fz.ravel());DW=shapely.distance(wet,FP).reshape(fx.shape)
np.uint8(np.clip(1-(DW-0.9-0.7*np.sin(fx*.4)*np.sin(fz*.33))/1.1,0,1)*255).tofile(D+'_s.bin')      # a strip of bare shingle where the tide keeps the snow away
seg=load('segment');road=lambda cl,L:[l for l in merge([l for r in seg if r['subtype']=='road' and r['class'] in cl for l in lines(r['g'])]) if l.length>L]
raw_main=road(['trunk','primary','secondary','tertiary'],3);dry=wet.buffer(0.8);cut=lambda ls,k=3:[q for l in ls for q in lines(l.difference(dry)) if q.length>k]
bridges=[]
for l in raw_main:
    x=l.intersection(river)
    for q in lines(x):
        if q.length<1.5 or any(math.hypot(b['m'][0]-q.centroid.x,b['m'][1]-q.centroid.y)<8 for b in bridges) or abs(q.centroid.y)>BHZ+20 or abs(q.centroid.x)>BHX+10: continue
        s0,s1=l.project(Point(q.coords[0])),l.project(Point(q.coords[-1]));s0,s1=min(s0,s1)-1.6,max(s0,s1)+1.6;a,b=l.interpolate(s0),l.interpolate(s1)
        bridges.append(dict(kind='fjord',a=[rnd(a.x),rnd(a.y)],b=[rnd(b.x),rnd(b.y)],width=0.95,m=[q.centroid.x,q.centroid.y]))
for b in bridges: b.pop('m')
print('bridges',bridges)
bank=unary_union([LineString([b['a'],b['b']]).buffer(1.0) for b in bridges]) if bridges else Point(9999,9999)
main=[q for l in raw_main for q in lines(l.difference(dry.difference(bank))) if q.length>3]
side=cut(road(['residential','living_street','unclassified'],3))+cut(road(['track'],14))+cut(road(['service'],9))
lots=[]
for r in load('building'):
    for p in polys(r['g']):
        m2=p.area*MPU**2
        if m2<60 or m2>2500: continue
        q=p.minimum_rotated_rectangle
        if q.geom_type!='Polygon': continue
        k=np.array(q.exterior.coords);e0,e1=k[1]-k[0],k[2]-k[1];l0,l1=np.hypot(*e0)*MPU,np.hypot(*e1)*MPU;Lg,B,d=(l0,l1,e0) if l0>=l1 else (l1,l0,e1);x,z=q.centroid.x,q.centroid.y
        if abs(x)>185 or abs(z)>205 or Point(x,z).distance(wet)<1.2: continue
        if any(abs(o[0]-x)<1.5 and abs(o[1]-z)<1.5 and math.hypot(o[0]-x,o[1]-z)<(o[3]+Lg)/4/MPU for o in lots): continue      # sheds against a house wall
        nm=str((r['names'] or {}).get('primary'));kind='church' if r['class'] in('church','chapel') else 'house' if m2<260 else 'barn'
        lots.append([rnd(x),rnd(z),rnd(math.atan2(-d[1],d[0]),3),rnd(min(Lg,45),1),rnd(min(B,20),1),kind]);
        if nm!='None' or kind=='church': print('  ',nm,lots[-1])
# every built-up hex gets one open yard, as in make_map.py
yards=[];A=np.array([[l[0],l[1],math.hypot(l[3],l[4])/2/MPU,l[3]*l[4]/100,l[5]=='church'] for l in lots]);gone=np.zeros(len(lots),bool)
for r in range(-21,22):
    for c in range(-18,19):
        hx,hz=(c+(.5 if r%2 else 0))*10,r*8.660254
        if abs(hx)>=BHX or abs(hz)>=BHZ: continue
        nr=np.hypot(A[:,0]-hx,A[:,1]-hz)<12;ins=np.hypot(A[:,0]-hx,A[:,1]-hz)<5.2
        if A[ins&~gone,3].sum()<2: continue
        best=None
        for ox in np.arange(-2.4,2.5,.6):
            for oz in np.arange(-2.4,2.5,.6):
                if wet.distance(Point(hx+ox,hz+oz))<3: continue
                hit=nr&~gone&(np.hypot(A[:,0]-hx-ox,A[:,1]-hz-oz)<2.9+A[:,2]);cost=hit.sum()+50*A[hit,4].sum()+.1*math.hypot(ox,oz)
                if best is None or cost<best[0]: best=(cost,ox,oz,hit)
        if best is None or best[0]>40: continue
        gone|=best[3];yards.append([r,c,rnd(hx+best[1]),rnd(hz+best[2])])
print('lots',len(lots),'yards',len(yards),'given up',int(gone.sum()));lots=[l for l,g in zip(lots,gone) if not g]
LD=load('land');wood=unary_union([p for r in LD if r['class'] in('forest','wood') for p in polys(r['g'])]);farm=unary_union([p for r in load('land_use') if r['class'] in('farmland','grass','meadow','pitch','quarry','school','camp_site') for p in polys(r['g'])]+[Point(9999,9999)])
print('wood share',wood.area/AREA.area);f=shapely.contains_xy(wood.difference(farm.buffer(.5)).difference(wet.buffer(1.5)),fx,fz).astype('f4')
hf=elev(fx.ravel(),fz.ravel()).reshape(fx.shape);rg=np.random.default_rng(5);nz=gaussian_filter(rg.normal(size=fx.shape),7);nz/=nz.std()
f*=np.clip((330-hf)/80,0,1)*np.clip(1.25-np.maximum(nz-0.75,0)*2.2,0,1)      # natural clearings, and the birch line at about 300 m
f=gaussian_filter(f,.7);np.clip(f*255,0,255).astype('u1').tofile(D+'_f.bin');print('woods',(f>.45).mean())
streams=[pts(l) for l in cut([l for l in merge([l for r in wat if r['class']=='stream' or (r['class']=='river' and 'Skibotnelva' not in str((r['names'] or {}).get('primary'))) for l in lines(r['g'])]) if l.length>40 and l.distance(river)<200],20)]
ponds=[[[rnd(a),rnd(b)] for a,b in p.simplify(.2).exterior.coords] for r in wat if r['class'] in('water','lake','pond') for p in polys(r['g']) if p.area>12 and p.distance(river)>2 and p.distance(sea)>2]
coast=[[[rnd(a),rnd(b)] for a,b in l.simplify(.3).coords] for l in lines(shapely.boundary(sea.intersection(box(-200,-250,200,250))))]
infra=[(r['class'],lines(r['g'])+[LineString(p.exterior.coords) for p in polys(r['g'])]) for r in load('infrastructure') if r['class'] in('pier','breakwater')]
power=[pts(l,6) for l in merge([l for r in load('infrastructure') if r['class'] in('power_line',) for l in lines(r['g'])])][:3]
chapel=[l for l in lots if l[5]=='church'][0];sk=Point(*W(Point(20.2703,69.3895)).coords[0])
sx=np.linspace(-60,60,121)*200/MPU;DX,DZ=np.meshgrid(sx,sx);S2=gaussian_filter(DEM,(3.2,1.6));dm=elev(DX.ravel(),DZ.ravel(),S2).reshape(121,121);np.round(np.clip(dm,0,None)).astype('<u2').tofile(D+'_d.bin');print('mountains',dm.max())
json.dump(dict(id='skibotn',name='Skibotn on the Lyngen fjord',centre=[LON,LAT],size=n,spacing=S,half=R,mpu=MPU,base_m=base,ref_m=0,vex=VEX,rivers=[],streams=streams,ponds=ponds,autobahn=[],rail=[],main=[pts(l) for l in main],side=[pts(l,2) for l in side],bridges=bridges,fords=[],marsh=[],towns=[dict(name='Skibotn',x=rnd(sk.x),z=rnd(sk.y))],lots=lots,yards=yards,border=[],sea=0,fjord=True,winter=True,nation='NO',front=[],coast=coast,power=power,harbor=[[k,[[[rnd(a),rnd(b)] for a,b in l.coords] for l in ls]] for k,ls in infra],credit='Roads, water, buildings, woods: Overture Maps (c) OpenStreetMap contributors, ODbL. Heights: Copernicus GLO-30 (c) DLR/Airbus, provided under COPERNICUS by the European Union and ESA.'),open(D+'.json','w'),separators=(',',':'),ensure_ascii=False)
print('main',[(round(l.length),l.coords[0],l.coords[-1]) for l in main][:8],'side',len(side),'streams',len(streams),'ponds',len(ponds),'power',len(power),'harbor',len(infra),'town',sk)
from PIL import ImageDraw
N=1000;k=2.2;gy,gx=np.gradient(h,25.);sh=np.clip(.75+gx*1.5+gy*1.5,.2,1.25)*(150+h/3);im=Image.fromarray(np.uint8(np.clip(sh,0,255))).resize((1100,1100)).crop((50,50,1050,1050)).convert('RGB');d=ImageDraw.Draw(im);T=lambda q:[(x*k+N/2,z*k+N/2) for x,z in q]
ov=np.asarray(im).copy();FF=np.asarray(Image.fromarray(np.uint8(f*255)).resize((int(420*k),int(460*k)))) ;ox,oy=int(N/2-210*k),int(N/2-230*k)
yy,xx=np.mgrid[0:N,0:N];ii,jj=yy-oy,xx-ox;m=(ii>=0)&(ii<FF.shape[0])&(jj>=0)&(jj<FF.shape[1]);w=np.zeros((N,N));w[m]=FF[ii[m],jj[m]]/255.;ov=ov*(1-w[...,None]*.55)+np.array([40,90,50])*w[...,None]*.55
im=Image.fromarray(np.uint8(ov));d=ImageDraw.Draw(im)
for p in polys(wet): d.polygon(T(p.exterior.coords),fill='#4a7ba6')
for p in ponds: d.polygon(T(p),fill='#bfe0ff')
for l in streams: d.line(T(l),fill='#8fd0ff')
for l in side: d.line(T(l.coords),fill='white')
for l in main: d.line(T(l.coords),fill='red',width=2)
for l in lots: x,z=T([l[:2]])[0];d.rectangle([x-2,z-2,x+2,z+2],fill='yellow' if l[5]=='church' else '#702010')
for b in bridges: d.line(T([b['a'],b['b']]),fill='magenta',width=4)
for r in range(-20,21):
    for c in range(-16,17):
        x,z=(c+(.5 if r%2 else 0))*10,r*8.660254
        if abs(x)<BHX and abs(z)<BHZ and r%4==0 and c%2==0: d.text((x*k+N/2-8,z*k+N/2-5),f'{r},{c}',fill='black')
d.rectangle([N/2-BHX*k,N/2-BHZ*k,N/2+BHX*k,N/2+BHZ*k],outline='red');im.save('/tmp/skibotn.png')
