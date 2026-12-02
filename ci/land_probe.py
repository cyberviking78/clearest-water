"""One-off: AWS terrain tiles (terrarium) and a larger soil-survey batch."""
import json, time, urllib.request, urllib.parse, math, io, random
from concurrent.futures import ThreadPoolExecutor
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
from PIL import Image
def tile(lat, lon, z):
    n = 2 ** z; x = (lon + 180) / 360 * n; y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return int(x), int(y), x, y
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=60) as r: return r.read()
for lat, lon in [(37.0, -91.51), (39.1, -120.03), (44.46, -84.74), (35.6, -83.5)]:
    for z in (13, 14):
        tx, ty, fx, fy = tile(lat, lon, z); t = time.time()
        b = get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png")
        im = Image.open(io.BytesIO(b)).convert("RGB"); px = im.load()
        i, j = int((fx - tx) * 256), int((fy - ty) * 256)
        r, g, bb = px[i, j]; e = r * 256 + g + bb / 256 - 32768
        vals = [px[a, c][0] * 256 + px[a, c][1] + px[a, c][2] / 256 - 32768 for a in range(max(0, i - 7), min(256, i + 8)) for c in range(max(0, j - 7), min(256, j + 8))]
        print("terrarium", z, lat, lon, round(time.time() - t, 2), "s", len(b), "bytes; elev", round(e, 1), "relief in window", round(max(vals) - min(vals), 1))
# throughput: 60 random z13 tiles over the eastern US, 8 at a time
random.seed(2); T = {tile(35 + random.random() * 9, -95 + random.random() * 20, 13)[:2] for _ in range(60)}
t = time.time()
with ThreadPoolExecutor(8) as ex: sizes = list(ex.map(lambda k: len(get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{k[0]}/{k[1]}.png")), T))
print("60 tiles", round(time.time() - t, 1), "s", sum(sizes) // 1024, "KB")
# soil survey: 80 points per query, 3 queries at once
def sda(pts):
    vals = ",".join(f"({i},{lon:.6f},{lat:.6f})" for i, lat, lon in pts)
    q = f"""SELECT p.id, mp.mukey, mp.mupolygongeo.STDistance(p.g) AS d
FROM (SELECT v.id, geometry::Point(v.x, v.y, 4326) AS g FROM (VALUES {vals}) AS v(id,x,y)) AS p
JOIN mupolygon mp ON mp.mupolygongeo.STIntersects(p.g.STBuffer(0.0012))=1"""
    t = time.time()
    r = urllib.request.Request("https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest", data=json.dumps({"query": q, "format": "JSON+COLUMNNAME"}).encode(),
                               headers={"User-Agent": UA, "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=180) as x: d = json.load(x)
    return round(time.time() - t, 1), len(d.get("Table", [])) - 1
batches = [[(k * 1000 + i, 33 + random.random() * 12, -100 + random.random() * 25) for i in range(80)] for k in range(3)]
t = time.time()
with ThreadPoolExecutor(3) as ex: print("SDA 3x80 points", list(ex.map(sda, batches)), "wall", round(time.time() - t, 1), "s")
