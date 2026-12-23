import sys; sys.argv=[sys.argv[0],'0']+sys.argv[1:]
exec(open('fetch.py').read().split("res=sys.argv[1]")[0])
import json
def t(a,res='2k'):
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))
    if 'hdri' in f: get(f['hdri']['4k']['hdr']['url'],f'ph/h/{a}.hdr');return a
    for k,n in(('Diffuse','d'),('Rough','r'),('nor_gl','n')):
        if k in f: get(f[k][res]['jpg']['url'],f'ph/t/{a}_{n}.jpg')
    return a
def s(a):
    try:return t(a)
    except Exception as e:return a+' FAIL '+str(e)
print(*T(6).map(s,sys.argv[2:]))
