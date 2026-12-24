"""Bakes the other winter maps of the Norway chapter into data/maps/: python3 -I tools/mapmaker/make_arctic_map.py <evenes|oteren|bardufoss>
The first one, skibotn, has its own script (make_fjord_map.py); this is the same recipe for places with an airfield, lakes and rivers above the sea.
Raw data in RAW/<id>/: Overture Maps parquet files (fetch_overture.py with the box in MAPS), and in RAW/: cop_<tile>.tif (Copernicus GLO-30, https://copernicus-dem-30m.s3.amazonaws.com/).
ref = height in metres that becomes 0 in the game: the water level of the rivers and the sea there. Rivers really fall on their way; here each is drawn at that one level, and the land beside it is moved with it.
Files as in make_fjord_map.py. cut = boxes (west, south, east, north) with things built after 1985 that are left out."""
import json,math,sys,numpy as np,shapely,pyarrow.parquet as pq
from PIL import Image
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union,linemerge
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
MAPS={
 # the runway of 1973; today's hangars for the F-35 and the P-8 in the south-west corner are left out
 'evenes':dict(name='Evenes airfield',lon=16.6781,lat=68.4900,box='16.52,68.43,16.84,68.55',tiles=['N68_00_E016'],ref=20,runway=['17','35'],towns=[('Evenes',16.6960,68.4950),('Airfield',16.6850,68.4885)],cut=[(16.655,68.468,16.678,68.4795)]),
 'oteren':dict(name='Oteren, at the end of the Storfjord',lon=19.8840,lat=69.2520,box='19.72,69.19,20.06,69.32',tiles=['N69_00_E019','N69_00_E020'],ref=0,towns=[('Oteren',19.8810,69.2555)],cut=[]),
 'bardufoss':dict(widen=1.1,name='Bardufoss airfield',lon=18.5404,lat=69.0550,box='18.36,68.99,18.72,69.12',tiles=['N69_00_E018'],ref=34,fords=[(-23.0,-104.0),(40.0,-112.0)],runway=['10','28'],towns=[('Andselv',18.5010,69.0640),('Bardufoss',18.4950,69.0480),('Airfield',18.5450,69.0590)],cut=[]),
}
ID=sys.argv[1];M=MAPS[ID];TOP='/tmp/raw/';RAW=TOP+ID+'/';D='data/maps/'+ID;LON,LAT,REF=M['lon'],M['lat'],M['ref'];MPU=12.5;VEX=1.4;BHX,BHZ=160,177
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
DEM=np.hstack([np.asarray(Image.open(TOP+f'cop_{t}.tif')) for t in M['tiles']]).astype('f4')-REF;LA1,LO0=int(M['tiles'][0][1:3])+1,int(M['tiles'][0][-3:]);PXW=DEM.shape[1]/len(M['tiles'])
S1=gaussian_filter(DEM,(1.8,1.0))
def elev(x,z,a=S1): lo,la=LL(np.asarray(x,float),np.asarray(z,float));return map_coordinates(a,[(LA1-la)*3600-.5,(lo-LO0)*PXW-.5],order=1,mode='nearest')
wat=load('water');sea=unary_union([p for r in wat if r['class'] in('ocean','bay','sea') and REF==0 for p in polys(r['g'])]).buffer(0)      # only where the sea is the water level of the map
none=Polygon()
river=unary_union([p for r in wat if r['class']=='river' for p in polys(r['g']) if p.area>40]).buffer(.5).buffer(-.3) if ID!='evenes' else none
if not river.is_empty and M.get('widen'): river=unary_union([river]+[p.buffer(M['widen']) for p in polys(river.difference(river.buffer(-2.4).buffer(2.6))) if p.area>2]).buffer(.4).buffer(-.4)      # a 25 m river is drawn about twice as wide, or the 25 m height grid would swallow it
wet=unary_union([sea,river]).buffer(0);wet=unary_union([p for p in polys(wet) if p.area>30] or [none])
print('sea',round(sea.area),'river area',round(river.area))
R,S=250,2.0;n=251;ax=np.linspace(-R,R,n);GX,GZ=np.meshgrid(ax,ax);P=shapely.points(GX.ravel(),GZ.ravel())
def signed(g,PP): return np.where(shapely.contains(g,PP),-shapely.distance(AREA.difference(g),PP),shapely.distance(g,PP))
hm=elev(GX.ravel(),GZ.ravel()).reshape(n,n);sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
sd=signed(wet,P).reshape(n,n) if not wet.is_empty else np.full((n,n),99.)
if not river.is_empty:      # how high the nearest stretch of river really is; the land beside it moves down (or up) with it
    core=[p for q in polys(river.difference(sea)) for p in polys(q.buffer(-.7)) if p.area>3];tr=shapely.STRtree(core);ix=tr.nearest(P);at=np.array([c.exterior.interpolate(c.exterior.project(p)).coords[0] for c,p in zip([core[k] for k in ix],P)])
    lv=gaussian_filter(elev(at[:,0],at[:,1]).reshape(n,n),4);dr=shapely.distance(river,P).reshape(n,n);print('river level',lv[dr<1].min(),lv[dr<1].max());hm=hm-lv*(1-sm(12,75,dr))
run=[l for r in load('infrastructure') if r['class']=='runway' for l in lines(r['g']) if l.length>80] if M.get('runway') else [];run=merge(run)[:1]
cutb=unary_union([Polygon([LLi for LLi in W(box(*c)).exterior.coords]) for c in M['cut']] or [none])
apr=[p for r in load('infrastructure') if r['class']=='apron' for p in polys(r['g']) if p.area>8 and not cutb.contains(p.centroid)] if run else [];txw=merge([l for r in load('infrastructure') if r['class']=='taxiway' for l in lines(r['g']) if not cutb.contains(l.centroid)]) if run else []
txw=[l for l in txw if l.length>5];zone=unary_union([l.buffer(5) for l in run]+[a.buffer(2) for a in apr]+[l.buffer(2) for l in txw]) if run else none
if run:
    w=1-np.clip(shapely.distance(zone,P).reshape(n,n)/5,0,1);w[sd<8]=0;hm=hm*(1-w)+gaussian_filter(hm,6)*w
land=np.maximum(hm,1.5) if not wet.is_empty else hm;shore=0.1+0.42*np.clip(sd,0,9)
h=np.where(sd>0,np.where(sd<7,np.minimum(shore,land)*(1-sm(3,7,sd))+land*sm(3,7,sd),land),-0.5+np.maximum(sd,-40)*0.35)
base=-60.0;np.round((h-base)*10).astype('<u2').tofile(D+'_h.bin');print('heights',h.min(),h.max())
fx,fz=np.meshgrid(-210+np.arange(420)+.5,-230+np.arange(460)+.5);FP=shapely.points(fx.ravel(),fz.ravel());DW=(shapely.distance(wet,FP) if not wet.is_empty else np.full(len(FP),99.)).reshape(fx.shape)
np.uint8(np.clip(1-(DW-0.9-0.7*np.sin(fx*.4)*np.sin(fz*.33))/1.1,0,1)*255).tofile(D+'_s.bin')      # a strip of bare shingle where the tide keeps the snow away
seg=load('segment');road=lambda cl,L:[l for l in merge([l for r in seg if r['subtype']=='road' and r['class'] in cl for l in lines(r['g'])]) if l.length>L]
raw_main=road(['trunk','primary','secondary','tertiary'],3);dry=wet.buffer(0.8) if not wet.is_empty else none;cut=lambda ls,k=3:[q for l in ls for q in lines(l.difference(dry)) if q.length>k]
bridges=[]
for l in raw_main:
    if river.is_empty: break
    x=l.intersection(river)
    for q in lines(x):
        if q.length<.5 or any(math.hypot(b['m'][0]-q.centroid.x,b['m'][1]-q.centroid.y)<8 for b in bridges) or abs(q.centroid.y)>BHZ+20 or abs(q.centroid.x)>BHX+10: continue
        s0,s1=l.project(Point(q.coords[0])),l.project(Point(q.coords[-1]));s0,s1=min(s0,s1)-1.6,max(s0,s1)+1.6;a,b=l.interpolate(s0),l.interpolate(s1)
        bridges.append(dict(kind='fjord',a=[rnd(a.x),rnd(a.y)],b=[rnd(b.x),rnd(b.y)],width=0.95,m=[q.centroid.x,q.centroid.y]))
for b in bridges: b.pop('m')
print('bridges',bridges)
# the middle line of every river: those hexes are water even where the river is narrower than a hex. Fords (ours, not surveyed) snap to it
flow=[] if river.is_empty else [pts(l) for l in merge([q for r in wat if r['class']=='river' for l in lines(r['g']) for q in lines(l.intersection(river.buffer(.6)))]) if l.length>12]
fl=unary_union([LineString(l) for l in flow]) if flow else none
fords=[dict(x=rnd(q.x),z=rnd(q.y)) for a,b in M.get('fords',[]) for q in [fl.interpolate(fl.project(Point(a,b)))]]
print('flow',len(flow),'fords',fords)
bank=unary_union([LineString([b['a'],b['b']]).buffer(1.0) for b in bridges]) if bridges else Point(9999,9999)
main=[q for l in raw_main for q in lines(l.difference(dry.difference(bank))) if q.length>3]
side=cut(road(['residential','living_street','unclassified'],3))+cut(road(['track'],14))+cut(road(['service'],9))
lots=[]
for r in load('building'):
    for p in polys(r['g']):
        m2=p.area*MPU**2
        if m2<60 or m2>9000 or cutb.contains(p.centroid): continue
        q=p.minimum_rotated_rectangle
        if q.geom_type!='Polygon': continue
        k=np.array(q.exterior.coords);e0,e1=k[1]-k[0],k[2]-k[1];l0,l1=np.hypot(*e0)*MPU,np.hypot(*e1)*MPU;Lg,B,d=(l0,l1,e0) if l0>=l1 else (l1,l0,e1);x,z=q.centroid.x,q.centroid.y
        if abs(x)>185 or abs(z)>205 or (not wet.is_empty and Point(x,z).distance(wet)<1.2): continue
        field=run and zone.buffer(6).contains(Point(x,z))
        if run and any(l.distance(p)<2.4 for l in run+txw): continue
        if m2>2500 and not field: B=min(B,34);Lg=min(Lg,60)
        if any(abs(o[0]-x)<1.5 and abs(o[1]-z)<1.5 and math.hypot(o[0]-x,o[1]-z)<(o[3]+Lg)/4/MPU for o in lots): continue      # sheds against a house wall
        nm=str((r['names'] or {}).get('primary'));kind='church' if r['class'] in('church','chapel') else 'house' if m2<260 else 'barn'
        hang=field and m2>380
        lots.append([rnd(x),rnd(z),rnd(math.atan2(-d[1],d[0]),3),rnd(min(Lg,70 if hang else 45),1),rnd(min(B,46 if hang else 20),1),'hangar' if hang else kind]);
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
                if not wet.is_empty and wet.distance(Point(hx+ox,hz+oz))<3: continue
                hit=nr&~gone&(np.hypot(A[:,0]-hx-ox,A[:,1]-hz-oz)<2.9+A[:,2]);cost=hit.sum()+50*A[hit,4].sum()+.1*math.hypot(ox,oz)
                if best is None or cost<best[0]: best=(cost,ox,oz,hit)
        if best is None or best[0]>40: continue
        gone|=best[3];yards.append([r,c,rnd(hx+best[1]),rnd(hz+best[2])])
print('lots',len(lots),'yards',len(yards),'given up',int(gone.sum()));lots=[l for l,g in zip(lots,gone) if not g]
LD=load('land');wood=unary_union([p for r in LD if r['class'] in('forest','wood') for p in polys(r['g'])]);farm=unary_union([p for r in load('land_use') if r['class'] in('farmland','grass','meadow','pitch','quarry','school','camp_site') for p in polys(r['g'])]+[Point(9999,9999)])
print('wood share',wood.area/AREA.area);f=shapely.contains_xy(wood.difference(farm.buffer(.5)).difference(wet.buffer(1.5) if not wet.is_empty else none),fx,fz).astype('f4')
hf=elev(fx.ravel(),fz.ravel()).reshape(fx.shape);rg=np.random.default_rng(5);nz=gaussian_filter(rg.normal(size=fx.shape),7);nz/=nz.std()
f*=np.clip((330-REF-hf)/80,0,1)*np.clip(1.25-np.maximum(nz-0.75,0)*2.2,0,1)      # natural clearings, and the birch line at about 300 m
f=gaussian_filter(f,.7)
if run: f[shapely.contains_xy(zone.buffer(3),fx,fz)]=0
np.clip(f*255,0,255).astype('u1').tofile(D+'_f.bin');print('woods',(f>.45).mean())
ponds=[p for r in wat if r['class'] in('water','lake','pond') for p in polys(r['g']) if p.area>12 and (wet.is_empty or p.distance(wet)>2)];lake=unary_union(ponds or [none])
streams=[pts(l) for l in cut([q for l in merge([l for r in wat if r['class'] in('stream','river') for l in lines(r['g'])]) for q in lines(l.difference(lake.buffer(.3))) if q.length>14 and (river.is_empty or q.distance(river)<200)],14)]
if run: streams=[s for s in streams if LineString(s).distance(run[0])>6]
ponds=[[[rnd(a),rnd(b)] for a,b in Polygon(p.exterior).simplify(.45).exterior.coords] for p in ponds]
coast=[] if sea.is_empty else [[[rnd(a),rnd(b)] for a,b in l.simplify(.3).coords] for l in lines(shapely.boundary(sea.intersection(box(-200,-250,200,250))))]
infra=[(r['class'],lines(r['g'])+[LineString(p.exterior.coords) for p in polys(r['g'])]) for r in load('infrastructure') if r['class'] in('pier','breakwater')]
power=[pts(l,6) for l in merge([l for r in load('infrastructure') if r['class'] in('power_line',) for l in lines(r['g'])])][:3]
towns=[dict(name=k,x=rnd(p.x),z=rnd(p.y)) for k,lo,la in M['towns'] for p in [W(Point(lo,la))]]
def prof(l):      # a runway is one long even slope, whatever the height data says
    q=pts(l,2);e=map_coordinates(h,[[(p[1]+R)/S for p in q],[(p[0]+R)/S for p in q]],order=1);k=np.poly1d(np.polyfit(range(len(q)),e,2));return [[a,b,rnd(k(i)/MPU*VEX,3)] for i,(a,b) in enumerate(q)]
sx=np.linspace(-60,60,121)*200/MPU;DX,DZ=np.meshgrid(sx,sx);S2=gaussian_filter(DEM,(3.2,1.6));dm=elev(DX.ravel(),DZ.ravel(),S2).reshape(121,121);np.round(np.clip(dm,0,None)).astype('<u2').tofile(D+'_d.bin');print('mountains',dm.max())
air=dict(runway=[prof(l) for l in run],runnum=M['runway'],apron=[[[rnd(a),rnd(b)] for a,b in a.simplify(.15).exterior.coords] for a in apr],taxi=[pts(l) for l in txw]) if run else {}
json.dump(dict(id=ID,name=M['name'],centre=[LON,LAT],size=n,spacing=S,half=R,mpu=MPU,base_m=base,ref_m=0,vex=VEX,rivers=[],streams=streams,ponds=ponds,autobahn=[],rail=[],main=[pts(l) for l in main],side=[pts(l,2) for l in side],bridges=bridges,fords=fords,flow=flow,**({} if REF==0 else dict(inland=True)),marsh=[],towns=towns,lots=lots,yards=yards,border=[],**(dict(sea=0) if not wet.is_empty else {}),**air,fjord=True,winter=True,nation='NO',front=[],coast=coast,power=power,harbor=[[k,[[[rnd(a),rnd(b)] for a,b in l.coords] for l in ls]] for k,ls in infra],credit='Roads, water, buildings, woods: Overture Maps (c) OpenStreetMap contributors, ODbL. Heights: Copernicus GLO-30 (c) DLR/Airbus, provided under COPERNICUS by the European Union and ESA.'),open(D+'.json','w'),separators=(',',':'),ensure_ascii=False)
print('main',[(round(l.length),l.coords[0],l.coords[-1]) for l in main][:8],'side',len(side),'streams',len(streams),'ponds',len(ponds),'power',len(power),'harbor',len(infra),'runway',[round(l.length*MPU) for l in run],'aprons',len(apr))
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
for l in run+txw: d.line(T(l.coords),fill='orange',width=2)
for a in apr: d.line(T(a.exterior.coords),fill='orange')
for r in range(-20,21):
    for c in range(-16,17):
        x,z=(c+(.5 if r%2 else 0))*10,r*8.660254
        if abs(x)<BHX and abs(z)<BHZ and r%4==0 and c%2==0: d.text((x*k+N/2-8,z*k+N/2-5),f'{r},{c}',fill='black')
d.rectangle([N/2-BHX*k,N/2-BHZ*k,N/2+BHX*k,N/2+BHZ*k],outline='red');im.save(f'/tmp/{ID}.png')
