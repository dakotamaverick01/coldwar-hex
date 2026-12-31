"""Bakes the sea battle's map "faxebay" (Faxe Bay between Stevns and Møn) into data/maps/. 200 m per unit, 2 km per hex, turned so east (the sea) is on the enemy side (-z).
Raw data in RAW: heights N54/N55, E011-E013 .hgt from https://s3.amazonaws.com/elevation-tiles-prod/skadi/N55/N55E012.hgt.gz (AWS Terrain Tiles).
mpu stays 12.5: that is the drawing scale of houses and hills, not of the sea.
The chalk cliffs are drawn higher than they are; woods, fields and houses are invented. The sand file marks chalk here ("bay" in the json, see tools/world_coast.js)."""
import json,math,numpy as np,sys
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt,label
RAW='/tmp/raw/';D='data/maps/'
T=lambda n:np.fromfile(RAW+n+'.hgt','>i2').reshape(3601,3601)[:3600,:3600].astype('f4')
DEM=np.vstack([np.hstack([T(f'N{a}E0{o}') for o in(11,12,13)]) for a in(55,54)])      # 56..54 N, 11..14 E
LON,LAT=12.50,55.125;KM=0.2;kx=111.32*math.cos(math.radians(LAT));ky=111.3
def LL(X,Z): return LON-Z*KM/kx, LAT-X*KM/ky      # east is up (-z), south is right (+x)
XZ=lambda lo,la:((LAT-la)*ky/KM,-(lo-LON)*kx/KM)
land0=DEM>0.5
lb,n=label(land0);sz=np.bincount(lb.ravel());land0&=sz[lb]>400
DS=gaussian_filter(np.where(land0,np.maximum(DEM,1),0),2);LS=gaussian_filter(land0.astype('f4'),2.5)
def S(a,X,Z): lo,la=LL(X,Z);return map_coordinates(a,[(56-la)*3600,(lo-11)*3600],order=1,mode='nearest')
ax=np.linspace(-250,250,251);GX,GZ=np.meshgrid(ax,ax)
fine=np.linspace(-250,250,1001);FX,FZ=np.meshgrid(fine,fine);L=S(LS,FX,FZ)>0.5
sd=(distance_transform_edt(L)-distance_transform_edt(~L))*0.5
sdg=sd[::4,::4];hm=S(DS,GX,GZ)
cl=[XZ(12.4530,55.3050),XZ(12.4300,55.2500),XZ(12.5560,54.9900),XZ(12.5420,54.9550)]
def near(X,Z,a,b,w):
    a,b=np.array(a),np.array(b);d=b-a;t=np.clip(((X-a[0])*d[0]+(Z-a[1])*d[1])/(d@d),0,1);return np.clip(1.4-np.hypot(X-a[0]-t*d[0],Z-a[1]-t*d[1])/w,0,1)
cS=lambda X,Z:near(X,Z,XZ(12.455,55.325),XZ(12.36,55.25),14);cM=lambda X,Z:near(X,Z,XZ(12.55,55.005),XZ(12.535,54.945),14)
low=np.clip(hm*0.30,0,60)+4.5*np.clip(sdg/3,0,1)
hi=np.maximum(low,(22*cS(GX,GZ)+42*cM(GX,GZ))*np.clip(sdg/1.2,0,1)*np.clip(1.25-sdg/45,0.2,1))
rg=np.random.default_rng(2);nz=gaussian_filter(rg.normal(size=GX.shape),1.1);nz/=nz.std();cc=np.maximum(cS(GX,GZ),cM(GX,GZ));hi=np.maximum(hi*(1+0.16*nz*cc),low)
h=np.where(sdg>0,hi+0.6,np.maximum(sdg*0.9,-13)-0.6)
base=-20.0;np.round((h-base)*10).astype('<u2').tofile(D+'faxebay_h.bin')
fx,fz=np.meshgrid(-210+np.arange(420)+.5,-230+np.arange(460)+.5)
s2=lambda a:map_coordinates(a,[(fz+250)*2,(fx+250)*2],order=1);SD=s2(sd)
rng=np.random.default_rng(4);N=gaussian_filter(rng.normal(size=fx.shape),5);N/=N.std()
wood=((N>1.05)|(cM(fx,fz)>.5))&(SD>2.6)
np.clip(gaussian_filter(wood.astype('f4'),.8)*255,0,255).astype('u1').tofile(D+'faxebay_f.bin')
chalk=np.maximum(cS(fx,fz),cM(fx,fz))*(SD>-1.2)*(SD<2.4);np.uint8(np.clip(gaussian_filter(np.clip(chalk*2,0,1),.5),0,1)*255).tofile(D+'faxebay_s.bin')
towns={'Faxe Ladeplads':(12.163,55.222),'Rødvig':(12.373,55.257),'Præstø':(12.045,55.125),'Stege':(12.285,54.985),'Store Heddinge':(12.388,55.31),'Borre':(12.45,54.998)}
lots=[];tw=[]
for k,(lo,la) in towns.items():
    x,z=XZ(lo,la)
    if abs(x)>195 or abs(z)>215: continue
    # nearest dry ground
    m=(SD>4);d=np.hypot(fx-x,fz-z)+1e4*(~m);i=np.unravel_index(d.argmin(),d.shape);x,z=float(fx[i]),float(fz[i]);tw.append(dict(name=k,x=x,z=z));n=0
    for _ in range(4000):
        a,b=x+rng.normal()*5,z+rng.normal()*4
        if abs(a)>190 or s2(sd) is None: break
        iy,ix=int(b+230),int(a+210)
        if not(0<=iy<460 and 0<=ix<420) or SD[iy,ix]<2.5 or any(math.hypot(a-q[0],b-q[1])<2 for q in lots): continue
        lots.append([round(a,2),round(b,2),round(float(rng.uniform(0,3.1)),2),15,9,'church' if n==0 else 'house']);n+=1
        if n>16: break
J=json.load(open(D+'faxe.json'))
J.update(id='faxebay',name='Faxe Bay',bay=True,credit='AWS Terrain Tiles',rail=[],main=[],side=[],streams=[],lots=lots,front=[],coast=[],harbor=[],towns=tw,centre=[LON,LAT])
json.dump(J,open(D+'faxebay.json','w'),ensure_ascii=False,separators=(',',':'));print(tw,len(lots))
