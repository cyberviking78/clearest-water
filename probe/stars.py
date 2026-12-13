"""Star-photo scan (Dec 13, 2026): every photo of the custom and well-built Dark Sky listings (plus ten that dropped off since
Dec 10), scored for a night sky full of stars: a dark photo whose upper part holds many small, isolated bright points, counted
on a 480 px copy (pixels well above their neighbourhood, the brightest in their 3x3 block, in a dark region).
Usage: stars.py <shard> <shards> -> stars_<shard>.json and top/<score>_<pid>_<n>.jpg for the best photos."""
import io, json, os, re, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
sh, n = int(sys.argv[1]), int(sys.argv[2])
DS = json.load(open("pipeline/sky/dark.json"))
D = json.load(open("details.json"))["D"]
pid = lambda p: re.search(r"/home/(\d+)", p).group(1)
GONE = ["116089058", "76445121", "194971508", "128822914", "121573286", "161678343", "131107420", "198861382", "77467425", "183387942"]
want = [(pid(x[12]), x[12]) for x in DS["L"] if x[10] >= 1] + [(p, "") for p in GONE]
def names(d):
    out = []
    for r in (d[2] or "0-0:0").split(","):
        a, _, v = r.partition(":"); s, _, e = a.partition("-"); s = int(s); e = int(e) if e else s
        for i in range(s, e + 1): out.append(f"{d[1]}_0" if i == 0 else f"{d[1]}_{i}_{v or 0}")
    return out or [f"{d[1]}_0"]
url = lambda d, nm: f"https://ssl.cdn-redfin.com/photo/{d[0]}/mbphotov3/{d[1][-3:]}/genMid.{nm}.jpg"
jobs = []
for k, (p, path) in enumerate(want):
    if k % n != sh: continue
    d = D.get(p)
    if not d or not d[0]: print("no photo record", p, flush=True); continue
    for i, nm in enumerate(names(d)): jobs.append((p, path, i, url(d, nm)))
print(len(jobs), "photos in shard", sh, flush=True)
def score(b):
    im = Image.open(io.BytesIO(b)).convert("L"); w, hh = im.size
    if w > 480: im = im.resize((480, max(1, round(hh * 480 / w))))
    g = np.asarray(im, np.float32); H = g.shape[0]; top = g[: int(H * 0.6)]
    if g.mean() > 85 or top.mean() > 70: return 0, 0
    bg = np.asarray(im.filter(ImageFilter.BoxBlur(4)), np.float32); mx = np.asarray(im.filter(ImageFilter.MaxFilter(3)), np.float32)
    pk = (g - bg > 22) & (g >= mx) & (g > 55) & (bg < 90)
    return int(pk[: int(H * 0.6)].sum()), round(float(top.mean()), 1)
res, lock, done = [], threading.Lock(), [0]
def run(j):
    p, path, i, u = j
    for a in range(3):
        try: b = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read(); break
        except Exception:
            if a == 2: return
            time.sleep(2 + 3 * a)
    try: s, tm = score(b)
    except Exception: return
    with lock:
        done[0] += 1
        if s >= 20: res.append(dict(pid=p, path=path, i=i, url=u, stars=s, topmean=tm, b=b))
with ThreadPoolExecutor(16) as ex: list(ex.map(run, jobs))
res.sort(key=lambda r: -r["stars"]); os.makedirs("top", exist_ok=True)
for r in res[:60]: open(f"top/{r['stars']:05d}_{r['pid']}_{r['i']}.jpg", "wb").write(r["b"])
for r in res: r.pop("b", None)
json.dump(res, open(f"stars_{sh}.json", "w"))
print("scored", done[0], "of", len(jobs), "photos;", len(res), "with 20+ star points; best", [(r["stars"], r["pid"]) for r in res[:10]], flush=True)
