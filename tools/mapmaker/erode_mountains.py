"""Second step for the mountain map "salang": python3 -I tools/mapmaker/erode_mountains.py  (after make_mountain_map.py, once per bake; a second run is refused)
The survey is 30 m coarse, so the slopes come out like dunes. Here rain runs down them and cuts branching gullies with sharp ribs between them, as in the Hindu Kush
(stream power: the more water passes and the steeper it falls, the deeper it cuts). Invented detail; none near the road, the stream or a house.
Then: node tools/dump_terrain.cjs salang"""
import json,sys,numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
D='data/maps/salang';J=json.load(open(D+'.json'))
if J.get('eroded'): sys.exit('already eroded')
n,S,R=J['size'],J['spacing'],J['half'];h0=np.fromfile(D+'_h.bin','<u2').reshape(n,n)/10+J['base_m'];ax=np.linspace(-R,R,n);X,Z=np.meshgrid(ax,ax)
far=lambda P:cKDTree(np.array(P)).query(np.column_stack([X.ravel(),Z.ravel()]))[0].reshape(n,n)
free=np.clip((np.minimum(far([p[:2] for l in J['main']+J['streams'] for p in l])-4,far([l[:2] for l in J['lots']])-3))/9,0,1);free=free*free*(3-2*free)
nz=lambda s,l:(lambda q:q/q.std())(gaussian_filter(np.random.default_rng(s).normal(size=(n,n)),l/S/2.6))
DX=S*J['mpu'];NB=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)];LN=np.array([1,1,1,1,2**.5,2**.5,2**.5,2**.5])*DX
slope0=np.hypot(*np.gradient(gaussian_filter(h0,1.5),DX));steep=np.clip((slope0-.20)/.25,0,1)
h=h0+(nz(21,5)*3+nz(22,10)*4)*free*steep
hard=np.clip(1+nz(23,22)*.35,.45,1.6)      # soft and hard rock, so the gullies are not all alike
def flow(h):
    P=np.pad(h,1,mode='edge');dr=np.stack([(h-P[1+a:n+1+a,1+b:n+1+b])/l for (a,b),l in zip(NB,LN)]);dr[:,0,:]=dr[:,-1,:]=0;dr[:,:,0]=dr[:,:,-1]=0
    W=np.maximum(dr,0)**2.2;W/=W.sum(0)+1e-12;A=np.ones(n*n);o=np.argsort(-h,axis=None);w=W.reshape(8,-1);off=np.array([a*n+b for a,b in NB])
    for i in o:
        q=w[:,i]
        if q[0]+q[1]+q[2]+q[3]+q[4]+q[5]+q[6]+q[7]>0:
            for k in np.nonzero(q)[0]: A[i+off[k]]+=A[i]*q[k]
    return A.reshape(n,n),np.maximum(dr.max(0),0)
for it in range(14):
    A,s=flow(h);cut=1.9*hard*np.minimum(A-1,60)**.5*s;h=h-np.minimum(cut,6)*free*np.clip(steep+.25,0,1)
    L=gaussian_filter(h,.8)-h;h=h+np.clip(L,0,3)*.22*free      # a little falls in from the sides, the ribs stay sharp
h=h+gaussian_filter(h0-h,16)*.8*free       # the mountain as a whole keeps its height
h=np.maximum(h,h0-48);h=np.minimum(h,h0+26)
print('change: deepest',(h-h0).min().round(),'highest',(h-h0).max().round(),'typical',abs(h-h0)[steep>.5].mean().round(1),'m')
np.round((h-J['base_m'])*10).clip(0,65535).astype('<u2').tofile(D+'_h.bin');J['eroded']=1
open(D+'.json','w').write(json.dumps(J,separators=(',',':'),ensure_ascii=False))
from PIL import Image
gy,gx=np.gradient(h,DX);gy0,gx0=np.gradient(h0,DX);sh=lambda a,b:np.uint8(np.clip((.55+a*.5+b*.5)*230,0,255))
Image.fromarray(np.hstack([sh(gx0,gy0)[30:221,40:211],sh(gx,gy)[30:221,40:211]])).resize((1368,764),3).save('/tmp/s/er.png')
