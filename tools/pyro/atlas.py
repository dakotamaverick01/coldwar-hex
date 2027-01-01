import numpy as np, sys
from ren import tile
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
L=lambda d,i: (lambda z:(z['d'].astype(np.float32),z['f'].astype(np.float32)))(np.load(f'{d}/{i:03d}.npz'))
def job(a):
    kind,i=a
    if kind=='fire':
        P,S=72,74; f=S+i*2; d,g=L('F',f); k=max(0,1-i/7)
        if k>0: d2,g2=L('F',min(150,f+P)); d=d*(1-k)+d2*k; g=g*(1-k)+g2*k
        n=d.shape[2]; d=d*np.clip((n-np.arange(n))/(n*.35),0,1)**1.3; return tile(d,g,136,204,.75,.8)
    sh,n,p,sz,kd,kl={'boom':('B',84,1.35,204,.9,.8),'puff':('P',76,1.0,136,1.1,.8),'dirt':('D',60,1.2,136,1.0,.9)}[kind]
    f=1+(n-1)*(i/35)**p; lo=int(f); w=f-lo; d,g=L(sh,lo)
    if w>.05 and lo<n: d2,g2=L(sh,lo+1); d=d*(1-w)+d2*w; g=g*(1-w)+g2*w
    cr={'boom':.80,'puff':1,'dirt':.68}[kind]; n=d.shape; q=int(n[0]*(1-cr)/2); H=int(n[0]*cr)
    if kind!='puff': d=d[q:n[0]-q,:,:H]; g=g[q:n[0]-q,:,:H]
    return tile(d,g,sz,sz,kd,kl)
if __name__=='__main__':
    A=np.zeros((2048,2048,7),np.float32); LAY={'boom':(0,0,6,204,204),'puff':(1224,0,6,136,136),'dirt':(1224,816,6,136,136),'fire':(0,1224,9,136,204)}
    with ProcessPoolExecutor(4) as ex:
        js=[(k,i) for k in LAY for i in range(36)]
        for (k,i),t in zip(js,ex.map(job,js)): x0,y0,c,w,h=LAY[k]; x=x0+i%c*w; y=y0+i//c*h; b=3; m=np.zeros((h,w,1)); m[b:-b,b:-b]=1; yy,xx=np.mgrid[0:h,0:w]; u=abs(xx/w*2-1); v=1-yy/h; m2=(1-np.clip((np.hypot(u,v*2-1)-.62)/.36,0,1) if k=='puff' else np.clip((1-u)/(.5 if k=='fire' else .12),0,1)*np.clip((1-v)/.12,0,1)); m2=(m2*m2*(3-2*m2))[...,None]; t=t*m2; t[:b]*=0; A[y:y+h,x:x+w]=t
    a=A[...,6:7]; np.save('A.npy',A.astype(np.float16))
    lit=A[...,:5]/np.maximum(a,.02)
    from scipy.ndimage import gaussian_filter
    for s in (2,6):      # colour bleeds past the edge so that no dark rim shows
        bl=np.stack([gaussian_filter(A[...,c],s) for c in range(5)],-1)/np.maximum(gaussian_filter(a[...,0],s)[...,None],1e-3); lit=np.where(a>.04,lit,bl) if s==2 else np.where(gaussian_filter(a[...,0],2)[...,None]>.01,lit,bl)
    pl=dict(r=lit[...,0],l=lit[...,1],t=lit[...,2],f=lit[...,3],h=np.sqrt(np.clip(A[...,5]/1.6,0,1)),a=a[...,0])
    import os; os.makedirs('out',exist_ok=True)
    for n,p in pl.items(): Image.fromarray((np.clip(p,0,1)*255).astype(np.uint8)).save(f'out/pyro_{n}.webp',quality=82 if n in 'ah' else 72,method=5)
    print({n:(round(float(p.max()),2),os.path.getsize(f'out/pyro_{n}.webp')//1024) for n,p in pl.items()})
    g=A; c=(g[...,0:1]*1.5*np.array([1,.93,.8])+g[...,2:3]*.5+g[...,3:4]*.3)*.17; h=g[...,5:6]; c=c+np.concatenate([h*3.2,h*h*1.5,h**3*.5],-1)+np.array([.42,.5,.56])*(1-a); Image.fromarray((np.clip(1-np.exp(-c*1.6),0,1)**.4545*255).astype(np.uint8)).resize((1400,1400)).save('sheet.jpg',quality=85)
