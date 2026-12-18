import json, sys, os, subprocess
# download a Poly Haven model's 1k glTF and its files into /tmp/ph/<id>/ (curl: the API refuses Python's agent)
get = lambda u: subprocess.run(['curl', '-sfL', u], check=True, capture_output=True).stdout
for a in sys.argv[1:]:
    f = json.loads(get(f"https://api.polyhaven.com/files/{a}"))
    if "gltf" not in f: print(a, "no gltf"); continue
    g = f["gltf"]["1k"]["gltf"]
    d = f"/tmp/ph/{a}"; os.makedirs(d, exist_ok=True)
    open(f"{d}/{os.path.basename(g['url'])}", 'wb').write(get(g['url']))
    for rel, v in g['include'].items():
        p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, 'wb').write(get(v['url']))
    info = json.loads(get(f"https://api.polyhaven.com/info/{a}"))
    print(a, info.get('polycount'), list(info.get('authors', {}).keys()))
