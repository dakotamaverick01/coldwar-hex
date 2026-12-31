import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq, os, sys, time
t,k=sys.argv[1].split('/'); cols=sys.argv[2].split(',')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'),tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt'))
t0=time.time()
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={t}/type={k}/',filesystem=s3,format='parquet')
W,S,E,N=map(float,sys.argv[3].split(',')) if len(sys.argv)>3 else (11.50,50.12,12.12,50.52)      # third argument: another box, west,south,east,north
f=(pc.field('bbox','xmin')<E)&(pc.field('bbox','xmax')>W)&(pc.field('bbox','ymin')<N)&(pc.field('bbox','ymax')>S)
have=[c for c in cols if c in d.schema.names]
tb=d.to_table(columns=have,filter=f)
pq.write_table(tb,f'{k}.parquet'); print(k,len(tb),round(time.time()-t0),have)
