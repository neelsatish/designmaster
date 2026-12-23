import json,sys,os,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
def get(url,p=None):
    r=u.Request(url,headers={'User-Agent':'asset-fetch/1.0'})
    d=u.urlopen(r,timeout=120).read()
    if p: os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(d)
    return d
def model(a,res):
    if os.path.exists(f'ph/{a}/{a}.gltf'): return a
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))['gltf']
    res=res if res in f else sorted(f)[0]; g=f[res]['gltf']
    for k,v in g['include'].items(): get(v['url'],f'ph/{a}/{k}')
    get(g['url'],f'ph/{a}/{a}.gltf'); return a
res=sys.argv[1]
def s(a):
    try: return model(a,res)
    except Exception as e: return f'{a} FAIL {e}'
print(*T(8).map(s,sys.argv[2:]))
