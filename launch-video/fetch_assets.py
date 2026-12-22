# Downloads the CC0 Poly Haven models, sky and plywood used in the film: python3 fetch_assets.py assets
import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
A=sys.argv[1]
def get(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    subprocess.run(['curl','-sf','-A','asset-fetch/1.0',u,'-o',p],check=True)
jobs=[]
for m in "Camera_01 boombox alarm_clock_01 Television_01 vintage_electric_kettle gaming_console cassette_player Drill_01 vintage_telephone_wall_clock".split():
    get(f'https://api.polyhaven.com/files/{m}',f'{A}/{m}/files.json')
    g=json.load(open(f'{A}/{m}/files.json'))['gltf']['1k']['gltf']
    jobs.append((g['url'],f'{A}/{m}/{m}.gltf'))
    for k,v in g['include'].items():
        assert '..' not in k; jobs.append((v['url'],f'{A}/{m}/{k}'))
for h in ['studio_small_08']:
    jobs.append((f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/{h}_1k.hdr',f'{A}/hdri/{h}.hdr'))
for u in ['diff','nor_gl']:
    jobs.append((f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/plywood/plywood_{u}_1k.jpg',f'{A}/plywood/{u}.jpg'))
with ThreadPoolExecutor(8) as e: list(e.map(lambda j:get(*j),jobs))
