"""Draws a 1:50,000 style army map sheet of one battlefield from data/maps, so the paper map always matches the ground you fight on.
Usage, from the repo root: python3 tools/briefing/topo.py <map id> <out.png> <folder with fonts> [su]
With "su" at the end: the Soviet General Staff sheet of the same ground, for missions with nation 'SU'. Name the file <map id>_su.png.
Fonts (Google Fonts, OFL): Sofia Sans Extra Condensed as sofia600.ttf, sofiax.ttf (800) and sofiai.ttf (italic); for "su" also Old Standard TT as old.ttf, oldb.ttf (bold), oldi.ttf (italic). tools/briefing/pictures.py turns the PNGs into assets/briefing/."""
import sys, json, math, numpy as np, skia
from skimage import measure
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from pyproj import Transformer
import mgrs
mid,out,F=sys.argv[1:4]; R='data/maps/'; K=5.; SU=sys.argv[4:5]==['su']; GX,GZ=210,230; HX,HZ=(228,258) if SU else (GX,GZ); W,H=int(2*HX*K),int(2*HZ*K); F=F.rstrip('/')+'/'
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
PAPER,WOOD,BROWN,BLUE,WATER,BROOK,INK,LINE=('f7f2e0','a9cf86','b4571f','1f6f9e','86c9dd','2c86b0','14110f','2a2420') if SU else ('f3efe2','bfd3a0','b9803f','2f7fae','9cc7e0','3f8fbd','1f1c19','1d4d7a')
c.clear(col('efe9d6' if SU else PAPER)); c.save(); c.clipRect(skia.Rect.MakeLTRB(*P(-GX,-GZ),*P(GX,GZ))); c.clear(col(PAPER))      # the Soviet sheet has a margin with a frame
# woods as clean areas
wf=wd.astype('f4')/255
if mid=='saale':      # the first map keeps its woods in the hexes, not in the picture
    zz,xx=np.mgrid[-GZ:GZ,-GX:GX].astype('f4')+.5; hexes=json.load(open('tools/terr_cache.json'))
    for t in hexes:
        if t['k']=='woods': wf=np.maximum(wf,((xx-(t['c']+(.5 if t['r']%2 else 0))*10)**2+(zz-t['r']*8.660254)**2<5.9**2).astype('f4'))
w=np.pad(gaussian_filter(wf,1.6 if mid!='saale' else 2.2),1); wp=skia.Path()
for ct in measure.find_contours(w,.46):
    if len(ct)<26: continue
    q=skia.Path(); s=[((p[1]-1+.5-GX),(p[0]-1+.5-GZ)) for p in ct[::2]]; wp.addPath(path(s,True))
wp.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(wp,fill(WOOD)); c.drawPath(wp,pen('4f7f3c',1.8,[2,5]) if SU else pen('8fae74',1.4))
# contours, 10 m, every fifth heavy with its height
CI=50 if np.ptp(hm)>900 else 20 if np.ptp(hm)>420 else 10; hs=gaussian_filter(zoom(hm,2,order=1),2.2); f=(n-1)*sp/(hs.shape[0]-1); lab=[]
for lv in range(max(int(hm.min()//CI*CI),CI if d.get('sea')==0 else -99),int(hm.max())+CI,CI):
    big=lv%(CI*5)==0
    for ct in measure.find_contours(hs,lv):
        if len(ct)<30: continue
        s=[(p[1]*f-d['half'],p[0]*f-d['half']) for p in ct]; c.drawPath(path(s),pen(BROWN,2.8 if big and SU else 3 if big else 1.5,a=235 if big else 190))
        if big and len(s)>160: lab.append((s[len(s)//3],s[len(s)//3+6],lv))
if SU:      # a warm tint under the houses, and a small fir here and there in the woods
    im0=np.zeros((2*GZ,2*GX),'f4')
    for x,z,*_ in d['lots']:
        i,j=int(z+GZ),int(x+GX)
        if 0<=i<2*GZ and 0<=j<2*GX: im0[i,j]+=1
    for ct in measure.find_contours(np.pad(gaussian_filter(np.minimum(im0,2),2.1),1),.035):
        if len(ct)>24: c.drawPath(path([(p[1]-1+.5-GX,p[0]-1+.5-GZ) for p in ct[::2]],True),fill('f2b57a',190))
    rt=np.random.default_rng(5); got=[]; g1=pen('2c5a26',2.2)
    for _ in range(9000):
        x,z=rt.uniform(-200,200),rt.uniform(-220,220); a=w[max(int(z+GZ)-7,0):int(z+GZ)+9,max(int(x+GX)-5,0):int(x+GX)+7]
        if a.size and a.min()>.6 and all((x-u)**2+(z-v)**2>27**2 for u,v in got):
            got.append((x,z)); X,Y=P(x,z); c.drawLine(X,Y+13,X,Y-14,g1)
            for k,l in((-7,4.5),(0,7),(7,9)): c.drawLine(X,Y+k-5,X-l,Y+k+1,g1); c.drawLine(X,Y+k-5,X+l,Y+k+1,g1)
# steep ground
def line(ls,*pens):
    for p in pens:
        for l in ls:
            if len(l)>1: c.drawPath(path(l),p)
for y in d.get('ponds',[]): c.drawPath(path(y,True),fill(WATER)); c.drawPath(path(y,True),pen(BLUE,2))
if d.get('sea')==0:
    pp=skia.Path(); g0=np.pad(gaussian_filter((hs>.4).astype('f4'),1.2)-.5,1,constant_values=1.)
    for ct in measure.find_contours(-g0,0): pp.addPath(path([((p[1]-1)*f-d['half'],(p[0]-1)*f-d['half']) for p in ct],True))
    pp.setFillType(skia.PathFillType.kEvenOdd); c.drawPath(pp,fill('a9cfe2')); c.drawPath(pp,pen(BLUE,3))
line(d['streams'],pen(BROOK,2.6))
for r in d['rivers']: line([r['pts']],pen(BLUE,r['half']*2*K+5),pen(WATER,r['half']*2*K-1))

line(d['side'],pen('5b5650',2.6,a=230))
line(d['main'],*((pen('201a15',9.5),pen('f0912d',6.2)) if SU else (pen('4a3a30',9),pen('e9b64e',5.6))))
line(d['rail'],pen('26241f',4.4)); line(d['rail'],pen('26241f',11,[2.4,26]))
line(d['autobahn'],*((pen('201a15',19),pen('e8701a',14),pen('201a15',2)) if SU else (pen('4a3a30',17),pen('d9583c',12.4),pen('f7e9d0',2.2))))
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
lon,lat=d.get('centre',[11.9,50.33]); Z=28400+int(lon//6)+1 if SU else 32600+int((lon+180)//6)+1      # Soviet sheets: Gauss-Krueger grid, Pulkovo 1942
mx,my=111320*math.cos(math.radians(lat)),111250; T=Transformer.from_crs(4326,Z,always_xy=True); I=Transformer.from_crs(Z,4326,always_xy=True)
TU=-1 if d.get('turned') else 1      # a map turned by 180 degrees: south is up
def un(e,nn): lo,la=I.transform(e,nn); return (TU*(lo-lon)*mx/d['mpu'],-TU*(la-lat)*my/d['mpu'])
E0,N0=T.transform(lon,lat); tf=lambda f:skia.Typeface.MakeFromFile(F+f); g=pen(LINE,1.5 if SU else 1.7,a=170 if SU else 190)
fnt=skia.Font(tf('sofia600.ttf'),40); fs=skia.Font(tf('sofia600.ttf'),20)
def text(s,x,y,font,ink,halo=PAPER,hw=7,mid=True):
    w=font.measureText(s); x-=w/2 if mid else 0
    if halo: 
        p=pen(halo,hw,a=215); c.drawString(s,x,y,font,p)
    c.drawString(s,x,y,font,fill(ink))
for k in range(-4,5) if not NOGRID else ():
    e=round(E0/1000)*1000+k*1000; a=[un(e,N0+t) for t in range(-3600,3601,400)]; line([a],g)
    m=round(N0/1000)*1000+k*1000; b=[un(E0+t,m) for t in range(-3600,3601,400)]; line([b],g)
    for zz in(-215,0,215):
        q=un(e,N0-TU*zz*d['mpu']); 
        if abs(q[0])<205 and not(q[0]<-195 and zz<0): text(f'{int(e/1000)%100:02d}',*P(q[0]+4,q[1]+3),fnt,LINE)
    for xx in(-198,12,198):
        q=un(E0+TU*xx*d['mpu'],m)
        if abs(q[1])<222: text(f'{int(m/1000)%100:02d}',*P(q[0],q[1]-1.4),fnt,LINE)
for (a,b,lv) in lab[:26]:
    X,Y=P(*a); X2,Y2=P(*b); an=math.degrees(math.atan2(Y2-Y,X2-X)); an=an-180 if an>90 else an+180 if an<-90 else an
    if 40<X<W-40 and 40<Y<H-40: c.save(); c.translate(X,Y); c.rotate(an); text(str(lv),0,7,fs,'a04a16' if SU else '96612a',hw=6); c.restore()
# spot heights
from scipy.ndimage import maximum_filter
mxm=(hs==maximum_filter(hs,61))
for i,j in zip(*np.nonzero(mxm)):
    x,z=j*f-d['half'],i*f-d['half']
    if abs(x)<198 and abs(z)<218 and hs[i,j]>3 and np.ptp(hs[max(i-9,0):i+10,max(j-9,0):j+10])>1: X,Y=P(x,z); c.drawCircle(X,Y,3.6,fill('1f1c19')); text(str(round(hs[i,j])),X+8,Y+7,fs,'1f1c19',mid=False,hw=5)
big=skia.Font(tf('sofiax.ttf'),50); it=skia.Font(tf('sofiai.ttf'),34)
RU=json.load(open('tools/briefing/names_ru.json')) if SU else {}
for t in d['towns']:
    X,Y=P(t['x'],t['z']); m=len([1 for l in d['lots'] if math.hypot(l[0]-t['x'],l[1]-t['z'])<26]); big.setSize(54 if m>90 else 44 if m>30 else 36); w=big.measureText(t['name'])
    if not SU: text(t['name'],min(max(X,w/2+16),W-w/2-16),min(max(Y-44,50),H-20),big,'1f1c19',hw=9); continue
    tx,ty=min(max(X,w/2+110),W-w/2-110),min(max(Y-50,170),H-190); text(t['name'],tx,ty,big,INK,hw=10); it.setSize(big.getSize()*.62)      # the name we read, and the Russian print under it
    if t['name'] not in RU: print('no Russian name for',t['name'])
    text(RU.get(t['name'],''),tx,ty+big.getSize()*.6,it,INK,hw=7)
c.restore()
if SU:      # frame, heading and scale
    old=lambda n,s:skia.Font(tf(n+'.ttf'),s); x0,y0=P(-GX,-GZ); x1,y1=P(GX,GZ); D='1b1613'; butt=skia.Paint.kButt_Cap
    for o,t0 in((0,2.2),(13,1.4),(20,6.5)): c.drawRect(skia.Rect.MakeLTRB(x0-o,y0-o,x1+o,y1+o),pen(D,t0))
    for i in range(1,42,2):
        a,b=x0+(x1-x0)*i/42,x0+(x1-x0)*(i+1)/42; e,f0=y0+(y1-y0)*i/42,y0+(y1-y0)*(i+1)/42
        for y in(y0-6.5,y1+6.5): c.drawLine(a,y,b,y,pen(D,6,cap=butt))
        for x in(x0-6.5,x1+6.5): c.drawLine(x,e,x,f0,pen(D,6,cap=butt))
    top=(int(lat//4)+1)*4; i,j=(top-lat)*3,lon%6*2; name=f"{'ABCDEFGHIJKLMNOPQRSTU'[int(lat//4)]}-{int(lon//6)+31}-{int(i)*12+int(j)+1}-{'АБВГ'[2*(i%1>=.5)+(j%1>=.5)]}"      # the number of the 1:50,000 sheet
    text('ГЕНЕРАЛЬНЫЙ ШТАБ',x0,y0-78,old('old',40),D,None,mid=False); text('Для служебного пользования',x0,y0-38,old('oldi',28),D,None,mid=False)
    text(d['name'].split(',')[0].upper(),W/2,y0-60,old('oldb',62),D,None); text(name,x1-old('oldb',48).measureText(name),y0-66,old('oldb',48),D,None,mid=False)
    text('1 : 50 000',W/2,y1+70,old('oldb',44),D,None); km=1000/d['mpu']*K
    for i in range(4): a=skia.Rect.MakeXYWH(x0+i*km/2,y1+50,km/2,9); c.drawRect(a,fill(PAPER if i%2 else D)); c.drawRect(a,pen(D,1.8))
    for i in range(3): text(f'{i} km' if i else '0',x0+i*km,y1+92,old('old',28),D,None,mid=bool(i))
    a=f'Contours every {CI} m'; text(a,x1-old('oldi',30).measureText(a),y1+66,old('oldi',30),D,None,mid=False)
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
AMP=.06 if SU else .075; wx=gaussian_filter(rs.standard_normal(H).astype('f4'),30)*14; wy=gaussian_filter(rs.standard_normal(W).astype('f4'),30)*14
for i,k in enumerate((.25,.5,.75)): fold(xx-W*k,wx[:,None],AMP*(1 if i%2 else -1))
for i,k in enumerate((.333,.667)): fold(yy-H*k,wy[None],AMP*(1 if i%2 else -1))
g2=low(3,1.2); g2=(g2-g2.min())/(np.ptp(g2)); wear=np.clip(wear*(g2*1.9-.35),0,1)[...,None]
im=im*(1-wear)+np.array([.93,.91,.86])*wear; im*=sh[...,None]; im*=np.array([.985,.965,.90] if SU else [1,.985,.95])
Image.fromarray((np.clip(im,0,1)*255).astype('u1')).save(out)
