"""Fetch the Poly Haven (CC0) models and textures the scene uses. usage: fetch.py <work folder>"""
import json,sys,os,time,urllib.request as u
W=sys.argv[1]
MODELS='mid_century_lounge_chair potted_plant_02 potted_plant_01 potted_plant_04 boombox side_table_01 Ukulele_01 round_spectacles lemon vintage_telephone_wall_clock bronze_shark_statue plastic_monobloc_chair_01 lifebuoy Megaphone_01 gamepad lambis_shell'.split()
TEX='natural_walnut_veneer walnut_veneer_02 painted_plaster_wall herringbone_parquet curly_teddy_natural black_walnut_veneer_01'.split()
def get(url,p=None):
    if p and os.path.exists(p) and os.path.getsize(p):return
    for k in range(5):
        try:d=u.urlopen(u.Request(url,headers={'User-Agent':'asset-fetch/1.0'}),timeout=180).read();break
        except Exception:
            if k==4:raise
            time.sleep(2)
    if p:os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(d)
    return d
for a in MODELS:
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))['gltf'];g=f['2k' if '2k' in f else sorted(f)[0]]['gltf']
    for k,v in g['include'].items():get(v['url'],f'{W}/ph/{a}/{k}')
    get(g['url'],f'{W}/ph/{a}/{a}.gltf');print(a,flush=True)
for a in TEX:
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))
    for k,n in(('Diffuse','d'),('Rough','r'),('nor_gl','n')):get(f[k]['4k' if n=='d' else '2k']['jpg']['url'],f'{W}/ph/t/{a}_{n}.jpg')
    print(a,flush=True)
