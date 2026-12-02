"""Map checks for the Landscape homes view (Dec 2, 2026): what the land around each listing's map point looks like.
  Streams    USGS National Hydrography Dataset, high-resolution flowlines (hydro.nationalmap.gov, nhd MapServer layer 6): the nearest
             natural stream within 300 m (FCODE 460xx; artificial paths through lakes, canals, ditches, pipelines and connectors
             are left out), whether it runs year-round, and its name. Streams named "... River" are kept apart from creeks.
  Ponds      NHD waterbodies (layer 12): the nearest lake or pond under 10 acres within 150 m (bigger waters are the other tabs' job).
  Waterfalls and springs  every NHD waterfall (FCODE 48700) and spring or seep (45800) in the country (src/, nhd_points.py):
             the nearest within 3 km and 1 km.
  Rock       USDA soil survey (SSURGO, through Soil Data Access): the soil map units at the point and within about 100 m, the
             share of rock outcrop (or rock land, rubble land) in each, and whether the unit is mapped as bouldery or stony.
  Terrain    AWS Terrain Tiles (Terrarium PNGs built from USGS 3DEP, about 7-10 m a pixel at zoom 14): the elevation at the point
             and the rise and fall of the ground within 50 m and 100 m.
Every listing is checked once and cached by Redfin property id in checks.json (rechecked only if its map point moves). The soil
survey and terrain tiles answer only from GitHub's runners (they refuse this workspace), so a part that fails stays empty and is
retried on the next refresh. Usage: checks.py cands.json   (SHARD=k/N to split a first pass across runners)"""
import io, json, math, os, sys, time, threading, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import shard
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
NHD = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer"
SDA = "https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest"
TT = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/{x}/{y}.png"
CACHE = os.environ.get("CHECKS_CACHE") or os.path.join(HERE, "checks.json"); MU = os.path.join(HERE, "mukeys.json")
TODAY = time.strftime("%Y-%m-%d")
Z = 14

def http(url, data=None, ctype=None, timeout=120, tries=4, raw=False):
    for a in range(tries):
        try:
            h = {"User-Agent": UA}
            if ctype: h["Content-Type"] = ctype
            with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=timeout) as r:
                b = r.read()
            return b if raw else json.loads(b)
        except Exception as ex:
            if a == tries - 1: raise
            time.sleep(4 * (a + 1))

def tile_of(lat, lon, z=Z):
    n = 2 ** z; x = (lon + 180) / 360 * n; y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y
def tile_bounds(tx, ty, z=Z):
    n = 2 ** z; lon0 = tx / n * 360 - 180; lon1 = (tx + 1) / n * 360 - 180
    lat0 = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (ty + 1) / n)))); lat1 = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * ty / n))))
    return lon0, lat0, lon1, lat1

# ---------------------------------------------------------------- streams and ponds (NHD, by zoom-14 tile)
STREAM = {46000, 46003, 46006, 46007}
def seg_dist(px, py, segs):
    """distance from (px, py) to each segment in segs (N x 4 array x0 y0 x1 y1), metres"""
    if not len(segs): return np.array([])
    x0, y0, x1, y1 = segs.T; dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy
    t = np.clip(((px - x0) * dx + (py - y0) * dy) / np.where(L == 0, 1, L), 0, 1)
    return np.hypot(x0 + t * dx - px, y0 + t * dy - py)
def nhd_query(layer, box, fields, where="1=1"):
    feats, off = [], 0
    while True:
        d = http(f"{NHD}/{layer}/query", urllib.parse.urlencode({"where": where,
            "geometry": ",".join(f"{v:.6f}" for v in box), "geometryType": "esriGeometryEnvelope", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects",
            "outFields": fields, "returnGeometry": "true", "outSR": 4326, "geometryPrecision": 6, "resultOffset": off, "resultRecordCount": 1000,
            "f": "json"}).encode(), "application/x-www-form-urlencoded")
        if "error" in d: raise RuntimeError(str(d["error"])[:200])
        feats += d.get("features", []); off += 1000
        if not d.get("exceededTransferLimit") or off > 20000: return feats
def nhd_tile(key, homes):
    tx, ty = key; w, s, e, n = tile_bounds(tx, ty); pad = 0.004
    box = (w - pad, s - pad, e + pad, n + pad)
    fl = nhd_query(6, box, "gnis_name,fcode"); wb = nhd_query(12, box, "GNIS_NAME,FCODE,AREASQKM", "AREASQKM<=0.05")   # small ponds only: a big lake's outline can fail the query
    lat0 = (s + n) / 2; kx = 111320 * math.cos(math.radians(lat0)); ky = 110540
    P = lambda pts: np.array([((x - w) * kx, (y - s) * ky) for x, y in pts], dtype=float)
    lines = []   # (segments, fcode, name, river?)
    for f in fl:
        a = f["attributes"]; fc = a.get("fcode")
        if fc not in STREAM: continue
        nm = (a.get("gnis_name") or "").strip()
        for path in (f.get("geometry") or {}).get("paths", []):
            p = P(path)
            if len(p) > 1: lines.append((np.hstack([p[:-1], p[1:]]), fc, nm, " River" in " " + nm))
    ponds = []
    for f in wb:
        a = {k.upper(): v for k, v in f["attributes"].items()}; fc = a.get("FCODE") or 0; ar = a.get("AREASQKM") or 0
        if not (39000 <= fc < 40000 or 43600 <= fc < 43700) or ar > 0.0405: continue
        rings = [P(r) for r in (f.get("geometry") or {}).get("rings", []) if len(r) > 2]
        if rings: ponds.append((rings, (a.get("GNIS_NAME") or "").strip(), round(ar * 247.105, 1)))
    out = {}
    for pid, lat, lon in homes:
        px, py = (lon - w) * kx, (lat - s) * ky
        best = {"c": None, "r": None}
        for segs, fc, nm, river in lines:
            d = float(seg_dist(px, py, segs).min())
            k = "r" if river else "c"
            if d <= 300 and (best[k] is None or d < best[k][0]): best[k] = (d, fc, nm)
        pd = None
        for rings, nm, acres in ponds:
            inside = False
            for r in rings[:1]:   # outer ring: is the point inside the pond (a point on the water)?
                x, y = r[:, 0], r[:, 1]; j = np.roll(np.arange(len(r)), 1)
                inside = bool(np.sum(((y > py) != (y[j] > py)) & (px < (x[j] - x) * (py - y) / np.where(y[j] - y == 0, 1e-9, y[j] - y) + x)) % 2)
            d = 0.0 if inside else min(float(seg_dist(px, py, np.hstack([r[:-1], r[1:]])).min()) for r in rings)
            if d <= 150 and (pd is None or d < pd[0]): pd = (d, nm, acres)
        c, r = best["c"], best["r"]
        out[pid] = [round(c[0]) if c else None, c[1] if c else None, c[2] if c else "", round(r[0]) if r else None, r[2] if r else "",
                    round(pd[0]) if pd else None, pd[2] if pd else None, pd[1] if pd else ""]
    return out

# ---------------------------------------------------------------- rock (USDA soil survey)
ROCKY = ("Rock outcrop", "Rock land", "Rubble land")
def sda(q):
    d = http(SDA, json.dumps({"query": q, "format": "JSON+COLUMNNAME"}).encode(), "application/json", timeout=180)
    t = d.get("Table") or []; return [dict(zip(t[0], r)) for r in t[1:]] if t else []
def sda_points(pts):
    vals = ",".join(f"({i},{lon:.6f},{lat:.6f})" for i, (pid, lat, lon) in enumerate(pts))
    rows = sda(f"""SELECT p.id, mp.mukey, mp.mupolygongeo.STDistance(p.g) AS d
FROM (SELECT v.id, geometry::Point(v.x, v.y, 4326) AS g FROM (VALUES {vals}) AS v(id,x,y)) AS p
JOIN mupolygon mp ON mp.mupolygongeo.STIntersects(p.g.STBuffer(0.0012))=1""")
    res = {pid: {} for pid, _, _ in pts}
    for r in rows:
        pid = pts[int(r["id"])][0]; k = str(r["mukey"]); d = float(r["d"] or 0)
        res[pid][k] = min(d, res[pid].get(k, 9))
    return res
def mu_info(keys, MUI):
    need = [k for k in keys if k not in MUI]
    for i in range(0, len(need), 400):
        part = need[i:i + 400]
        for r in sda(f"""SELECT mu.mukey, mu.muname, (SELECT SUM(c.comppct_r) FROM component c WHERE c.mukey=mu.mukey AND
            (c.compname LIKE 'Rock outcrop%' OR c.compname LIKE 'Rock land%' OR c.compname LIKE 'Rubble land%')) AS rock
            FROM mapunit mu WHERE mu.mukey IN ({",".join(part)})"""):
            MUI[str(r["mukey"])] = [r["muname"] or "", int(r["rock"] or 0)]
        for k in part: MUI.setdefault(k, ["", 0])
def rock_summary(units, MUI):
    """units: {mukey: distance in degrees}. -> [rock % at the point, max rock % within ~100 m, name at the point,
    name of the rockiest unit nearby, 2 bouldery/rubbly or 1 very stony nearby, else 0]"""
    if not units: return [0, 0, "", "", 0]
    at = min(units, key=units.get); near = max(units, key=lambda k: (MUI[k][1], -units[k]))
    names = " ".join(MUI[k][0] for k in units).lower()
    st = 2 if ("boulder" in names or "rubbly" in names) else 1 if ("very stony" in names or "extremely stony" in names) else 0
    nm_rock = lambda k: MUI[k][0]
    return [MUI[at][1], MUI[near][1], nm_rock(at), nm_rock(near) if MUI[near][1] else "", st]

# ---------------------------------------------------------------- terrain (AWS Terrain Tiles, Terrarium)
TILES = {}; TLOCK = threading.Lock()
def terr_tile(tx, ty):
    k = (tx, ty)
    with TLOCK:
        if k in TILES: return TILES[k]
    from PIL import Image
    try:
        im = np.asarray(Image.open(io.BytesIO(http(TT.format(x=tx, y=ty), timeout=60, raw=True))).convert("RGB")).astype(np.float32)
        a = im[:, :, 0] * 256 + im[:, :, 1] + im[:, :, 2] / 256 - 32768
    except Exception:
        a = None
    with TLOCK:
        if len(TILES) > 3000: TILES.clear()
        TILES[k] = a
    return a
def terrain(lat, lon):
    fx, fy = tile_of(lat, lon); X, Y = fx * 256, fy * 256
    mpp = 156543.03392 * math.cos(math.radians(lat)) / 2 ** Z
    r = 100 / mpp; x0, x1, y0, y1 = int(X - r), int(X + r) + 1, int(Y - r), int(Y + r) + 1
    win = np.full((y1 - y0 + 1, x1 - x0 + 1), np.nan, dtype=np.float32)
    for ty in range(y0 // 256, y1 // 256 + 1):
        for tx in range(x0 // 256, x1 // 256 + 1):
            a = terr_tile(tx, ty)
            if a is None: return None
            gx0, gy0 = max(x0, tx * 256), max(y0, ty * 256); gx1, gy1 = min(x1, tx * 256 + 255), min(y1, ty * 256 + 255)
            win[gy0 - y0:gy1 - y0 + 1, gx0 - x0:gx1 - x0 + 1] = a[gy0 - ty * 256:gy1 - ty * 256 + 1, gx0 - tx * 256:gx1 - tx * 256 + 1]
    yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; dist = np.hypot(xx + .5 - X, yy + .5 - Y) * mpp
    e0 = float(win[int(Y) - y0, int(X) - x0])
    in50, in100 = win[dist <= 50], win[dist <= 100]
    if not np.isfinite(in100).all(): return None
    return [round(e0, 1), round(float(in50.max() - in50.min()), 1), round(float(in100.max() - in100.min()), 1), round(float(e0 - in100.min()), 1)]

# ---------------------------------------------------------------- waterfalls and springs (national point files)
def nearest(points, cands, maxd):
    from scipy.spatial import cKDTree
    if not points or not cands: return {}
    def xyz(lat, lon):
        la, lo = np.radians(lat), np.radians(lon); return np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]
    P = np.array([[p[0], p[1]] for p in points]); T = cKDTree(xyz(P[:, 0], P[:, 1]))
    C = np.array([[c[1], c[2]] for c in cands]); d, i = T.query(xyz(C[:, 0], C[:, 1]), distance_upper_bound=maxd / 6371000)
    return {c[0]: [round(float(dd) * 6371000), points[ii][2]] for c, dd, ii in zip(cands, d, i) if np.isfinite(dd)}

# ---------------------------------------------------------------- run
def run(cands, threads=8, budget_min=None, parts="nre"):
    """cands: [[pid, lat, lon], ...]; parts: which checks to run (n streams and ponds, r rock, e terrain). Fills checks.json."""
    t0 = time.time()
    C = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    MUI = json.load(open(MU)) if os.path.exists(MU) else {}
    moved = lambda c, lat, lon: abs(c["ll"][0] - lat) > 3e-4 or abs(c["ll"][1] - lon) > 3e-4
    for pid, lat, lon in cands:
        c = C.get(pid)
        if c is None or moved(c, lat, lon): C[pid] = {"ll": [round(lat, 5), round(lon, 5)], "n": None, "r": None, "e": None, "d": TODAY}
    lock = threading.Lock(); saved = [time.time()]
    def save(force=False):
        with lock:
            if force or time.time() - saved[0] > 120:
                json.dump(C, open(CACHE + ".tmp", "w"), separators=(",", ":")); os.replace(CACHE + ".tmp", CACHE)
                json.dump(MUI, open(MU, "w"), separators=(",", ":")); saved[0] = time.time()
    over = lambda: budget_min and time.time() - t0 > budget_min * 60
    todo = lambda part: shard.take(sorted(p for p, _, _ in cands if C[p][part] is None))
    LL = {p: (la, lo) for p, la, lo in cands}
    # streams and ponds
    tiles = {}
    for p in (todo("n") if "n" in parts else []):
        la, lo = LL[p]; fx, fy = tile_of(la, lo); tiles.setdefault((int(fx), int(fy)), []).append((p, la, lo))
    fails = [0]
    def one_tile(item):
        if over(): return
        k, homes = item
        try: res = nhd_tile(k, homes)
        except Exception as ex:
            fails[0] += 1; print("NHD tile failed", k, str(ex)[:120], flush=True); return
        with lock:
            for p, v in res.items(): C[p]["n"] = v
        save()
    with ThreadPoolExecutor(threads) as ex: list(ex.map(one_tile, tiles.items()))
    print(f"streams and ponds: {len(tiles)} map tiles for {sum(len(v) for v in tiles.values())} listings, {fails[0]} failed, {round((time.time() - t0) / 60, 1)} min", flush=True)
    # rock
    rk = todo("r") if "r" in parts else []; batches = [[(p, *LL[p]) for p in rk[i:i + 40]] for i in range(0, len(rk), 40)]; rf = [0]; t1 = time.time()
    def one_batch(b):
        if over(): return
        try:
            res = sda_points(b)
            with lock: mu_info({k for u in res.values() for k in u}, MUI)
        except Exception as ex:
            rf[0] += 1; print("soil survey batch failed:", str(ex)[:160], flush=True); return
        with lock:
            for p, units in res.items(): C[p]["r"] = rock_summary(units, MUI)
        save()
    with ThreadPoolExecutor(6) as ex: list(ex.map(one_batch, batches))
    print(f"rock: {len(rk)} listings in {len(batches)} soil-survey queries, {rf[0]} failed, {round((time.time() - t1) / 60, 1)} min", flush=True)
    # terrain
    el = todo("e") if "e" in parts else []; ef = [0]; t1 = time.time()
    def one_el(p):
        if over(): return
        v = terrain(*LL[p])
        if v is None: ef[0] += 1; return
        C[p]["e"] = v
    with ThreadPoolExecutor(threads) as ex: list(ex.map(one_el, el))
    print(f"terrain: {len(el)} listings, {ef[0]} failed, {round((time.time() - t1) / 60, 1)} min", flush=True)
    save(True)
    return C

def points():
    W = json.load(open(os.path.join(HERE, "src", "waterfalls.json"))); S = json.load(open(os.path.join(HERE, "src", "springs.json")))
    return W, S

if __name__ == "__main__":
    cands = json.load(open(sys.argv[1]))
    C = run([c[:3] for c in cands], threads=int(os.environ.get("CHECK_THREADS", 8)), parts=os.environ.get("CHECK_PARTS", "nre"))
    done = {k: sum(1 for c in cands if C[c[0]][k] is not None) for k in "nre"}
    print("CHECKS DONE", len(cands), "listings:", done, flush=True)
