"""Bakes the coast map "faxe" (Faxe Ladeplads) into data/maps/. Turned by 230 degrees so the sea lies on the enemy side (-z) of the board.
Raw data: Overture Maps parquet files for the box 12.03, 55.15, 12.30, 55.28 (fetch_overture.py) and N55E012.hgt (AWS Terrain Tiles) in RAW.
Besides the files of make_map.py it writes faxe_s.bin (where the sand is), and in the json: sea, coast, front (houses near the water), harbor, nation."""
import json,math,sys,numpy as np,shapely,shapely.affinity,pyarrow.parquet as pq
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union,linemerge
from scipy.ndimage import gaussian_filter,map_coordinates
RAW='/tmp/raw/';LON,LAT=12.170578,55.220443;MPU=12.5;ROT=math.radians(float(sys.argv[1]) if len(sys.argv)>1 else 230);VEX=1.4
mx,my=111320*math.cos(math.radians(LAT)),111300;c,s=math.cos(ROT),math.sin(ROT)
def W(g):
    def f(p):
        x=(p[:,0]-LON)*mx/MPU;z=(LAT-p[:,1])*my/MPU;return np.column_stack([x*c-z*s,x*s+z*c])
    return shapely.transform(g,f)
def LL(X,Z): x=X*c+Z*s;z=-X*s+Z*c;return LON+x*MPU/mx,LAT-z*MPU/my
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
wat=load('water');sea=unary_union([p for r in wat if r['class'] in('ocean','bay') for p in polys(r['g'])]).buffer(0)
print('sea share',sea.area/AREA.area,sea.bounds)
R,S=250,2.0;n=251;ax=np.linspace(-R,R,n);GX,GZ=np.meshgrid(ax,ax)
P=shapely.points(GX.ravel(),GZ.ravel());ins=shapely.contains(sea,P);sd=np.where(ins,-shapely.distance(shapely.boundary(sea) if False else AREA.difference(sea),P),shapely.distance(sea,P)).reshape(n,n)
DEM=gaussian_filter(np.fromfile(RAW+'N55E012.hgt','>i2').reshape(3601,3601).astype('f4'),1.6);lo,la=LL(GX.ravel(),GZ.ravel())
hm=map_coordinates(DEM,[(56-la)*3600,(lo-12)*3600],order=1).reshape(n,n)
# where is there a real sandy beach
sand=unary_union([p for r in load('land') if r['class']=='beach' for p in polys(r['g'])]);print('sand',sand.area,sand.bounds)
bd=shapely.distance(sand,P).reshape(n,n);isB=np.clip(1-(bd-3)/3,0,1)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
beach=-0.25+0.42*sd-0.02*np.sin(GX*.35)                                    # sand rises about 1.7 m over 50 m
dune=1.5+1.9*np.exp(-((sd-6.2)/1.7)**2)*(0.75+0.25*np.sin(GX*.21)*np.cos(GX*.083+1))
land=np.maximum(hm,1.6);low=np.where(sd<4.4,beach,np.maximum(dune,1.6));m=sm(6.5,14,sd);bh=low*(1-m)+land*m
quay=np.where(sd<0.6,0,np.maximum(1.7,np.minimum(hm,6)))
h=np.where(sd>0,bh*isB+(1-isB)*np.where(sd<1.6,1.7,np.maximum(1.8,hm)),-0.35+np.maximum(sd,-60)*0.10*isB+np.maximum(sd,-40)*0.22*(1-isB))
fx0,fz0=np.meshgrid(-210+np.arange(420)+.5,-230+np.arange(460)+.5)
T0=lambda a:map_coordinates(a,[(fz0+R)/S,(fx0+R)/S],order=1)
D1=shapely.distance(sea,shapely.points(fx0.ravel(),fz0.ravel())).reshape(fx0.shape);smk=T0(isB)*(1-np.clip((D1-4.6-1.2*np.sin(fx0*.4)*np.sin(fx0*.13))/2.2,0,1))
np.uint8(np.clip(smk,0,1)*255).tofile('data/maps/faxe_s.bin')
base=-20.0;np.round((h-base)*10).astype('<u2').tofile('data/maps/faxe_h.bin')
seg=load('segment');road=lambda cl,L:[l for l in merge([l for r in seg if r['subtype']=='road' and r['class'] in cl for l in lines(r['g'])]) if l.length>L]
dry=sea.buffer(1.2)
cut=lambda ls:[q for l in ls for q in lines(l.difference(dry)) if q.length>3]
main=cut(road(['trunk','primary','secondary','tertiary','unclassified'],6));side=cut(road(['residential','living_street'],2)+road(['track'],20))
elev=lambda x,z:map_coordinates(h,[(np.asarray(z)+R)/S,(np.asarray(x)+R)/S],order=1);Y=lambda m:m/MPU*VEX
def grade(l):
    q=even(l,2);x=np.array([p.x for p in q]);z=np.array([p.y for p in q]);e=gaussian_filter(elev(x,z),5,mode='nearest');return [[rnd(a),rnd(b),rnd(Y(d),3)] for a,b,d in zip(x,z,e)]
rail=[grade(l) for l in cut([l for l in merge([l for r in seg if r['subtype']=='rail' for l in lines(r['g'])]) if l.length>20])]
lots=[];front=[]
for r in load('building'):
    for p in polys(r['g']):
        m2=p.area*MPU**2
        if m2<80 or m2>2500: continue
        q=p.minimum_rotated_rectangle
        if q.geom_type!='Polygon': continue
        k=np.array(q.exterior.coords);e0,e1=k[1]-k[0],k[2]-k[1];l0,l1=np.hypot(*e0)*MPU,np.hypot(*e1)*MPU;Lg,B,d=(l0,l1,e0) if l0>=l1 else (l1,l0,e1);x,z=q.centroid.x,q.centroid.y
        if abs(x)>175 or z>180 or Point(x,z).distance(sea)<5: continue
        kind='church' if r['class'] in('church','chapel') and m2>90 else 'house' if m2<280 else 'barn'
        (front if Point(x,z).distance(sea)<26 and m2<900 else lots).append([rnd(x),rnd(z),rnd(math.atan2(-d[1],d[0]),3),rnd(min(Lg,60),1),rnd(min(B,22),1),kind])
fx,fz=np.meshgrid(-210+np.arange(420)+.5,-230+np.arange(460)+.5);wood=unary_union([p for r in load('land') if r['class'] in('forest','wood') for p in polys(r['g'])]).difference(sea.buffer(9))
f=gaussian_filter(shapely.contains_xy(wood,fx,fz).astype('f4'),.7);np.clip(f*255,0,255).astype('u1').tofile('data/maps/faxe_f.bin')
sc=merge([l for r in wat if r['class']=='stream' for l in lines(r['g'])]);streams=[pts(l) for l in cut([l for l in sc if l.length>28])]
infra=[(r['class'],lines(r['g'])+[p.exterior for p in polys(r['g'])]) for r in load('infrastructure') if r['class'] in('pier','breakwater')]
coast=[[[rnd(a),rnd(b)] for a,b in l.simplify(.3).coords] for l in lines(shapely.boundary(sea.intersection(box(-200,-250,200,250)))) ]
hy=Point(*W(Point(12.1690,55.2209)).coords[0])
json.dump(dict(id='faxe',name='Faxe Ladeplads, the landing beach',centre=[LON,LAT],size=n,spacing=S,half=R,mpu=MPU,base_m=base,ref_m=0,vex=VEX,rivers=[],streams=streams,ponds=[],autobahn=[],rail=rail,main=[pts(l) for l in main],side=[pts(l,2) for l in side],bridges=[],fords=[],marsh=[],towns=[dict(name='Faxe Ladeplads',x=rnd(hy.x),z=rnd(hy.y))],lots=lots,border=[],board=[105,122],sea=0,nation='DK',front=front,coast=coast,harbor=[[k,[[[rnd(a),rnd(b)] for a,b in l.coords] for l in ls]] for k,ls in infra],credit='Overture Maps'),open('data/maps/faxe.json','w'),separators=(',',':'))
print('lots',len(lots),'main',len(main),'rail',len(rail),'streams',len(streams),'town',hy)
from PIL import Image,ImageDraw
N=1000;k=2.0;im=Image.new('RGB',(N,N));px=np.asarray(Image.fromarray(np.uint8(np.clip((h+8)*12,0,255))).resize((N,N)));a=np.dstack([px]*3).copy();im=Image.fromarray(a);d=ImageDraw.Draw(im);T=lambda q:[(x*k+N/2,z*k+N/2) for x,z in q]
for p in polys(sea): d.polygon(T(p.exterior.coords),fill='#6fa0c4')
for p in polys(wood): d.polygon(T(p.exterior.coords),fill='#4d8040')
for p in polys(sand): d.polygon(T(p.exterior.coords),fill='#f4e090')
for l in side: d.line(T(l.coords),fill='white')
for l in main: d.line(T(l.coords),fill='red',width=2)
for l in rail: d.line(T([q[:2] for q in l]),fill='black',width=2)
for l in lots+front: x,z=T([l[:2]])[0];d.rectangle([x-1,z-1,x+1,z+1],fill='#603020')
for _,ls in infra:
    for l in ls: d.line(T(l.coords),fill='magenta',width=2)
d.rectangle([N/2-210,N/2-244,N/2+210,N/2+244],outline='red')
for v in range(-200,201,50): d.text((v*k+N/2,2),str(v),fill='yellow');d.text((2,v*k+N/2),str(v),fill='yellow')
im.save('/tmp/faxe2.png')
