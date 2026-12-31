"""Draws a 1:50,000 style army map sheet of one battlefield from data/maps, so the paper map always matches the ground you fight on.
Usage, from the repo root: python3 tools/briefing/topo.py <map id> <out.png> <folder with fonts>
Fonts (Google Fonts, OFL): Sofia Sans Extra Condensed as sofia600.ttf, sofiax.ttf (800) and sofiai.ttf (italic). tools/briefing/pictures.py turns the PNGs into assets/briefing/."""
import sys, json, math, numpy as np, skia
from skimage import measure
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from pyproj import Transformer
import mgrs
mid,out,F=sys.argv[1:4]; R='data/maps/'; K=5.; HX,HZ=210,230; W,H=int(2*HX*K),int(2*HZ*K); F=F.rstrip('/')+'/'
d=json.load(open(R+mid+'.json')); n=d['size']; sp=d['spacing']
hm=np.fromfile(R+mid+'_h.bin','<u2').reshape(n,n)*.1+d['base_m']; hm[hm>3000]=d['base_m']; hm+=d['sea_m'] if d.get('sea_m',0)>1000 else 0
wd=np.fromfile(R+mid+'_f.bin','u1').reshape(460,420)
P=lambda x,z:((x+HX)*K,(z+HZ)*K)
sf=skia.Surface(W,H); c=sf.getCanvas()
def col(h,a=255): h=h.lstrip('#'); return skia.Color(int(h[:2],16),int(h[2:4],16),int(h[4:],16),a)
def pen(h,w,dash=None,a=255,cap=skia.Paint.kRound_Cap):
    p=skia.Paint(AntiAlias=True,Color=col(h,a),Style=skia.Paint.kStroke_Style,StrokeWidth=w,StrokeCap=cap,StrokeJoin=skia.Paint.kRound_Join)
    if dash: p.setPathEffect(skia.DashPathEffect.Make(dash,0)); p.setStrokeCap(skia.Paint.kButt_Cap)
    return p
fill=lambda h,a=255: skia.Paint(AntiAlias=True,Color=col(h,a))
def path(pts,close=False):
    q=skia.Path(); q.moveTo(*P(*pts[0][:2]))
    for p in pts[1:]: q.lineTo(*P(*p[:2]))
    if close: q.close()
    return q
c.clear(col('f3efe2'))
# woods as clean areas
wf=wd.astype('f4')/255
if mid=='saale':      # the first map keeps its woods in the hexes, not in the picture
    zz,xx=np.mgrid[-HZ:HZ,-HX:HX].astype('f4')+.5; hexes=json.load(open('tools/terr_cache.json'))
    for t in hexes:
        if t['k']=='woods': wf=np.maximum(wf,((xx-(t['c']+(.5 if t['r']%2 else 0))*10)**2+(zz-t['r']*8.660254)**2<5.9**2).astype('f4'))
w=np.pad(gaussian_filter(wf,1.6 if mid!='saale' else 2.2),1); wp=skia.Path()
for ct in measure.find_contours(w,.46):
    if len(ct)<26: continue
    q=skia.Path(); s=[((p[1]-1+.5-HX),(p[0]-1+.5-HZ)) for p in ct[::2]]; wp.addPath(path(s,True))
wp.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(wp,fill('bfd3a0')); c.drawPath(wp,pen('8fae74',1.4))
# contours, 10 m, every fifth heavy with its height
CI=50 if np.ptp(hm)>900 else 20 if np.ptp(hm)>420 else 10; hs=gaussian_filter(zoom(hm,2,order=1),2.2); f=(n-1)*sp/(hs.shape[0]-1); lab=[]
for lv in range(max(int(hm.min()//CI*CI),CI if d.get('sea')==0 else -99),int(hm.max())+CI,CI):
    big=lv%(CI*5)==0
    for ct in measure.find_contours(hs,lv):
        if len(ct)<30: continue
        s=[(p[1]*f-d['half'],p[0]*f-d['half']) for p in ct]; c.drawPath(path(s),pen('b9803f',3 if big else 1.5,a=235 if big else 190))
        if big and len(s)>160: lab.append((s[len(s)//3],s[len(s)//3+6],lv))
# steep ground
def line(ls,*pens):
    for p in pens:
        for l in ls:
            if len(l)>1: c.drawPath(path(l),p)
for y in d.get('ponds',[]): c.drawPath(path(y,True),fill('9cc7e0')); c.drawPath(path(y,True),pen('2f7fae',2))
if d.get('sea')==0:
    pp=skia.Path(); g0=np.pad(gaussian_filter((hs>.4).astype('f4'),1.2)-.5,1,constant_values=1.)
    for ct in measure.find_contours(-g0,0): pp.addPath(path([((p[1]-1)*f-d['half'],(p[0]-1)*f-d['half']) for p in ct],True))
    pp.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(pp,fill('a9cfe2')); c.drawPath(pp,pen('2f7fae',3))
line(d['streams'],pen('3f8fbd',2.6))
for r in d['rivers']: line([r['pts']],pen('2f7fae',r['half']*2*K+5),pen('9cc7e0',r['half']*2*K-1))

line(d['side'],pen('5b5650',2.6,a=230))
line(d['main'],pen('4a3a30',9),pen('e9b64e',5.6))
line(d['rail'],pen('26241f',4.4)); line(d['rail'],pen('26241f',11,[2.4,26]))
line(d['autobahn'],pen('4a3a30',17),pen('d9583c',12.4),pen('f7e9d0',2.2))
for b in d['bridges']:
    a,e=b['a'],b['b']; L=math.hypot(e[0]-a[0],e[1]-a[1]); nx,nz=-(e[1]-a[1])/L*2.6,(e[0]-a[0])/L*2.6
    for s in(1,-1): line([[(a[0]+nx*s,a[1]+nz*s),(e[0]+nx*s,e[1]+nz*s)]],pen('1c1a17',4))
if d.get('runway'):      # aprons, taxiways, then the runway itself, 45 m wide
    for y in d.get('apron') or []: c.drawPath(path(y,True),fill('b9b5ad')); c.drawPath(path(y,True),pen('4a4640',1.6))
    line(d.get('taxi') or [],pen('4a4640',9),pen('b9b5ad',6)); line(d['runway'],pen('1f1c19',24,cap=skia.Paint.kButt_Cap),pen('8d8a84',19,cap=skia.Paint.kButt_Cap),pen('f3efe2',1.6,[14,12]))
# buildings
for x,z,yaw,L,B,k,*_ in d['lots']:
    if k=='shed' and 0<L*B<40: continue
    L,B=L or 1.2,B or .75
    c.save(); c.translate(*P(x,z)); c.rotate(-math.degrees(yaw)); s=K/d['mpu']*1.55; c.drawRect(skia.Rect.MakeXYWH(-L*s/2,-B*s/2,L*s,B*s),fill('1f1c19')); c.restore()
    if k=='church':
        X,Y=P(x,z); c.drawLine(X,Y-8,X,Y-24,pen('1f1c19',3)); c.drawLine(X-6,Y-18,X+6,Y-18,pen('1f1c19',3))
# border: real line = the fence line kept in the data
bl=[r['pts'] for r in d['rivers']] if mid.startswith('rudolphstein') else [d['border']]      # at Rudolphstein the border ran down the middle of the Saale; the fence stood behind it
if d.get('border'):
    line(bl,pen('c8447a',30,a=62)); line(bl,pen('2a2320',4.6,[26,9,4,9,4,9]))
if d.get('wall'): line([d['wall']],pen('1c1a17',8,cap=skia.Paint.kButt_Cap))
# UTM grid, real numbers
NOGRID='centre' not in d or mid=='faxebay';      # the bay is drawn at another scale
lon,lat=d.get('centre',[11.9,50.33]); Z=32600+int((lon+180)//6)+1; mx,my=111320*math.cos(math.radians(lat)),111250; T=Transformer.from_crs(4326,Z,always_xy=True); I=Transformer.from_crs(Z,4326,always_xy=True)
TU=-1 if d.get('turned') else 1      # a map turned by 180 degrees: south is up
def un(e,nn): lo,la=I.transform(e,nn); return (TU*(lo-lon)*mx/d['mpu'],-TU*(la-lat)*my/d['mpu'])
E0,N0=T.transform(lon,lat); tf=lambda f:skia.Typeface.MakeFromFile(F+f); g=pen('1d4d7a',1.7,a=190)
fnt=skia.Font(tf('sofia600.ttf'),40); fs=skia.Font(tf('sofia600.ttf'),20)
def text(s,x,y,font,ink,halo='f3efe2',hw=7,mid=True):
    w=font.measureText(s); x-=w/2 if mid else 0
    if halo: 
        p=pen(halo,hw,a=215); c.drawString(s,x,y,font,p)
    c.drawString(s,x,y,font,fill(ink))
for k in range(-4,5) if not NOGRID else ():
    e=round(E0/1000)*1000+k*1000; a=[un(e,N0+t) for t in range(-3600,3601,400)]; line([a],g)
    m=round(N0/1000)*1000+k*1000; b=[un(E0+t,m) for t in range(-3600,3601,400)]; line([b],g)
    for zz in(-215,0,215):
        q=un(e,N0-TU*zz*d['mpu']); 
        if abs(q[0])<205 and not(q[0]<-195 and zz<0): text(f'{int(e/1000)%100:02d}',*P(q[0]+4,q[1]+3),fnt,'1d4d7a')
    for xx in(-198,12,198):
        q=un(E0+TU*xx*d['mpu'],m)
        if abs(q[1])<222: text(f'{int(m/1000)%100:02d}',*P(q[0],q[1]-1.4),fnt,'1d4d7a')
for (a,b,lv) in lab[:26]:
    X,Y=P(*a); X2,Y2=P(*b); an=math.degrees(math.atan2(Y2-Y,X2-X)); an=an-180 if an>90 else an+180 if an<-90 else an
    if 40<X<W-40 and 40<Y<H-40: c.save(); c.translate(X,Y); c.rotate(an); text(str(lv),0,7,fs,'96612a',hw=6); c.restore()
# spot heights
from scipy.ndimage import maximum_filter
mxm=(hs==maximum_filter(hs,61))
for i,j in zip(*np.nonzero(mxm)):
    x,z=j*f-d['half'],i*f-d['half']
    if abs(x)<198 and abs(z)<218 and hs[i,j]>3 and np.ptp(hs[max(i-9,0):i+10,max(j-9,0):j+10])>1: X,Y=P(x,z); c.drawCircle(X,Y,3.6,fill('1f1c19')); text(str(round(hs[i,j])),X+8,Y+7,fs,'1f1c19',mid=False,hw=5)
big=skia.Font(tf('sofiax.ttf'),50); it=skia.Font(tf('sofiai.ttf'),34)
for t in d['towns']:
    X,Y=P(t['x'],t['z']); m=len([1 for l in d['lots'] if math.hypot(l[0]-t['x'],l[1]-t['z'])<26]); big.setSize(54 if m>90 else 44 if m>30 else 36); w=big.measureText(t['name'])
    text(t['name'],min(max(X,w/2+16),W-w/2-16),min(max(Y-44,50),H-20),big,'1f1c19',hw=9)
z,l=mgrs.MGRS().toMGRS(lat,lon,MGRSPrecision=2)[:5],0; 0 and print(mid,'MGRS',mgrs.MGRS().toMGRS(lat,lon,MGRSPrecision=3),'E0',E0,'N0',N0,'h',hm.min(),hm.max())
from PIL import Image
im=sf.makeImageSnapshot().toarray(colorType=skia.kRGB_888x_ColorType)[...,:3].astype('f4')/255
rs=np.random.default_rng(4); yy,xx=np.mgrid[0:H,0:W].astype('f4')
low=lambda s,k:zoom(gaussian_filter(rs.standard_normal((H//s+2,W//s+2)).astype('f4'),k),s,order=1)[:H,:W]
mott=low(20,3); mott/=mott.std(); fib=gaussian_filter(rs.standard_normal((H,W)).astype('f4'),.7); fib/=fib.std()
sh=1+.012*mott+.014*fib; wear=np.zeros((H,W),'f4')
def fold(t,wob,amp):      # one crease: a light edge, a dark edge, ink worn off along the ridge
    global sh,wear
    q=t+wob; sh+=amp*(np.exp(-((q-7)/7)**2)*.6-np.exp(-((q+7)/9)**2)); sh+=np.sign(q)*amp*.28*np.exp(-np.abs(q)/150); wear=np.maximum(wear,np.exp(-(q/2.6)**2))
wx=gaussian_filter(rs.standard_normal(H).astype('f4'),30)*14; wy=gaussian_filter(rs.standard_normal(W).astype('f4'),30)*14
for i,k in enumerate((.25,.5,.75)): fold(xx-W*k,wx[:,None],.075*(1 if i%2 else -1))
for i,k in enumerate((.333,.667)): fold(yy-H*k,wy[None],.075*(1 if i%2 else -1))
g2=low(3,1.2); g2=(g2-g2.min())/(np.ptp(g2)); wear=np.clip(wear*(g2*1.9-.35),0,1)[...,None]
im=im*(1-wear)+np.array([.93,.91,.86])*wear; im*=sh[...,None]; im*=np.array([1,.985,.95])
Image.fromarray((np.clip(im,0,1)*255).astype('u1')).save(out)
