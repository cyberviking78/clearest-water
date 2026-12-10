"""Springs by water: from a water listing's shore, how far is it by water to the clear springs nearby, and is it upstream or down?

For every listing on the Property, Springs, Upscale or Wild Lakes tabs whose lot reaches the water or likely does (frontage.py,
details.json "W" codes 3 and 2), and every listing on a spring's own shore, within 15 km in a straight line of one of the
site's clear springs (props.json, the Florida springs and the other clear-blue springs): take the USGS high-resolution NHD
flowlines around them (hydro.nationalmap.gov, nhd MapServer layer 6: streams, rivers, spring runs and the artificial paths that
run through lakes), join them into a network, and find the shortest way along the water from the listing to each spring.
The flowlines are drawn in the direction the water flows, so the route says how much of it is against the current.

Kept when the route is 25 km or less and the listing is within 800 m of a mapped flowline (a lake's path runs through its
middle). Writes details.json "B" {property id: [[spring name, metres by water, metres against the current, straight-line
metres], ...]} (nearest first, up to three) and frontage/routes.json {property id: {spring name: [[lon, lat], ...]}} for the
map. Results are cached in frontage/bywater.json and only new listings are routed each day.
NHD answers only from GitHub's runners. Usage: python3 frontage/bywater.py [page.html]   (the page argument is ignored)"""
import heapq, json, math, os, re, sys, time, threading, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
TODAY = time.strftime("%Y-%m-%d", time.gmtime()); t0 = time.time()
NHD = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer"
NEAR = 15000; MAXR = 25000; SNAP = 1000; RECHECK = 120
SKIP = {56600, 56700, 42800, 42801, 42802, 42803, 42804, 42805, 42806, 42807, 42808, 42809, 42810, 42811, 42812, 42813, 42814, 42815, 42816}   # coastline, shoreline, pipelines

def get(url, data):
    err = None
    for a in range(3):
        try:
            req = urllib.request.Request(url, data, {"User-Agent": "clearest-water/1.0", "Content-Type": "application/x-www-form-urlencoded"})
            return json.load(urllib.request.urlopen(req, timeout=120))
        except Exception as e:
            err = e; time.sleep(4 * (a + 1))
    raise err
def flowlines(box):
    feats, off = [], 0
    while True:
        d = get(f"{NHD}/6/query", urllib.parse.urlencode({"where": "1=1", "geometry": ",".join(f"{v:.6f}" for v in box), "geometryType": "esriGeometryEnvelope",
                "inSR": 4326, "spatialRel": "esriSpatialRelIntersects", "outFields": "gnis_name,fcode", "returnGeometry": "true", "outSR": 4326,
                "geometryPrecision": 6, "resultOffset": off, "resultRecordCount": 2000, "f": "json"}).encode())
        if "error" in d: raise RuntimeError(str(d["error"])[:200])
        feats += d.get("features", []); off += 2000
        if not d.get("exceededTransferLimit") or off > 60000: return feats
def tiles(box, step=0.08):
    """a big box in pieces, so no one query gets too large"""
    w, s, e, n = box; out = []; y = s
    while y < n:
        x = w
        while x < e: out.append((x, y, min(e, x + step), min(n, y + step))); x += step
        y += step
    return out

# ---- the springs and the listings
P = json.load(open(os.path.join(PL, "props.json")))
SPR = []
for g, es in P.items():
    for i, e in enumerate(es):
        if e.get("t") == "spring" and e.get("lat") is not None: SPR.append((e["n"], e["lat"], e["lon"], g, i))
SPK = {(s[3], s[4]): k for k, s in enumerate(SPR)}
PRIM = {}        # property id -> the spring the listing is filed under on the Springs tab (routed first, and shown first)
def pidOf(p): m = re.search(r"/home/(\d+)", p or ""); return m.group(1) if m else None
DJ = os.path.join(REPO, "details.json"); DX = json.load(open(DJ))
W = DX.get("W") or {}
L = {}
LS = json.load(open(os.path.join(PL, "listings.json")))
for g, rows in LS.items():
    for r in rows:
        p = pidOf(r[12])
        c = W.get(p, [0])[0]     # frontage confirmed or likely; on a spring's own shore only when no parcel map could say (not "no frontage")
        if p and (g, r[0]) in SPK: PRIM[p] = SPK[(g, r[0])]
        if p and r[16] is not None and (c in (2, 3) or (c == 0 and g in ("FS", "SP") and r[1] == 0)): L[p] = (r[16], r[17])
for f, li, la, lo, ok in (("up/up.json", 13, 16, 17, lambda r: r[18] in (0, 2)), ("wild/ml.json", 12, 15, 16, lambda r: r[18] == 0)):
    try:
        for r in json.load(open(os.path.join(PL, f)))["L"]:
            p = pidOf(r[li])
            if p and ok(r) and W.get(p, [0])[0] in (2, 3): L[p] = (r[la], r[lo])
    except Exception as e:
        print(f, "not read:", e)
def dist(a, b, c, d):
    k = 111320 * math.cos(math.radians((a + c) / 2)); return math.hypot((b - d) * k, (a - c) * 110540)

CF = os.path.join(HERE, "bywater.json"); C = json.load(open(CF)) if os.path.exists(CF) else {}
def fresh(p):
    e = C.get(p); return e and "r" in e and e.get("v") == 2 and (time.mktime(time.strptime(TODAY, "%Y-%m-%d")) - time.mktime(time.strptime(e["d"], "%Y-%m-%d"))) / 86400 <= RECHECK
todo = {p: v for p, v in L.items() if not fresh(p) and (p in PRIM or any(dist(v[0], v[1], s[1], s[2]) <= NEAR for s in SPR))}
lim = int(os.environ.get("BW_LIMIT", "0") or 0)
if lim: todo = dict(list(todo.items())[:lim])
# each listing with its nearest springs (up to three within 15 km); the flowlines are fetched by 0.05-degree tile, once
TS = 0.05
pairs = {}
for p, (la, lo) in todo.items():
    near = sorted((dist(la, lo, s[1], s[2]), k) for k, s in enumerate(SPR))
    ks = [k for d, k in near[:3] if d <= NEAR]
    if p in PRIM: ks = [PRIM[p]] + [k for k in ks if k != PRIM[p]][:2]      # the listing's own spring first, whatever its distance
    pairs[p] = ks
need = set()
for p, ks in pairs.items():
    la, lo = L[p]
    for k in ks:
        s = SPR[k]; pad = 0.02
        for tx in range(math.floor((min(lo, s[2]) - pad) / TS), math.floor((max(lo, s[2]) + pad) / TS) + 1):
            for ty in range(math.floor((min(la, s[1]) - pad) / TS), math.floor((max(la, s[1]) + pad) / TS) + 1): need.add((tx, ty))
print(f"bywater: {len(L):,} listings with frontage or on a spring; {len(todo):,} to route near {len({k for v in pairs.values() for k in v})} springs; {len(need):,} flowline tiles", flush=True)
TILE = {}; LOCK = threading.Lock(); fails = [0]
def fetch(t):
    try:
        f = flowlines((t[0] * TS, t[1] * TS, (t[0] + 1) * TS, (t[1] + 1) * TS))
    except Exception as e:
        with LOCK: fails[0] += 1
        return
    paths = [pth for x in f if (x["attributes"].get("fcode") or 0) not in SKIP for pth in (x.get("geometry") or {}).get("paths", [])]
    with LOCK: TILE[t] = paths
with ThreadPoolExecutor(int(os.environ.get("BW_THREADS", "8"))) as ex: list(ex.map(fetch, sorted(need)))
print(f"  tiles fetched {len(TILE):,} (failed {fails[0]}) {round(time.time() - t0)} s", flush=True)
# one network of every fetched flowline; edge lengths in metres; walking against the digitized direction is upstream
key = lambda x, y: (round(x, 6), round(y, 6))
adj = {}; seen = set()
for paths in TILE.values():
    for path in paths:
        for (x0, y0), (x1, y1) in zip(path, path[1:]):
            a, b = key(x0, y0), key(x1, y1)
            if a == b or (a, b) in seen: continue
            seen.add((a, b)); m = dist(y0, x0, y1, x1)
            adj.setdefault(a, []).append((b, m, 0)); adj.setdefault(b, []).append((a, m, m))
del seen
import numpy as np
nodes = list(adj); arr = np.array(nodes) if nodes else np.zeros((0, 2))
print(f"  network {len(nodes):,} points {round(time.time() - t0)} s", flush=True)
def snap(la, lo):
    if not len(arr): return None, 1e9
    m = (np.abs(arr[:, 0] - lo) < 0.02) & (np.abs(arr[:, 1] - la) < 0.02); idx = np.nonzero(m)[0]
    if not len(idx): return None, 1e9
    k = 111320 * math.cos(math.radians(la)); d = np.hypot((arr[idx, 0] - lo) * k, (arr[idx, 1] - la) * 110540); i = int(d.argmin())
    return nodes[idx[i]], float(d[i])
def route1(p):
    la, lo = L[p]; src, sd = snap(la, lo)
    if src is None or sd > SNAP:
        pk = PRIM.get(p); s = SPR[pk] if pk is not None else None
        return {"r": [[s[0], None, None, round(dist(la, lo, s[1], s[2])), []]] if s else [], "snap": round(sd) if sd < 1e8 else None, "v": 2}
    targets = {}
    for k in pairs[p]:
        n, d = snap(SPR[k][1], SPR[k][2])
        if n is not None and d <= SNAP: targets.setdefault(n, []).append((k, d))
    D = {src: 0.0}; U = {src: 0.0}; prev = {}; hq = [(0.0, src)]; found = {}
    while hq and len(found) < len(targets):
        d, u = heapq.heappop(hq)
        if d > D.get(u, 1e18): continue
        if d > MAXR: break
        if u in targets and u not in found: found[u] = d
        for v, m, up in adj.get(u, ()):
            nd = d + m
            if nd < D.get(v, 1e18): D[v] = nd; U[v] = U[u] + up; prev[v] = u; heapq.heappush(hq, (nd, v))
    res = []
    for node in found:
        pth = [node]
        while pth[-1] != src: pth.append(prev[pth[-1]])
        pth = pth[::-1]
        if len(pth) > 80: step = len(pth) / 80; pth = [pth[int(i * step)] for i in range(80)] + [pth[-1]]
        for k, sdist in targets[node]:
            s = SPR[k]; res.append([s[0], round(D[node] + sd + sdist), round(U[node]), round(dist(la, lo, s[1], s[2])), [[x, y] for x, y in pth]])
    res.sort(key=lambda r: r[1])
    pk = PRIM.get(p)
    if pk is not None:
        own = [r for r in res if r[0] == SPR[pk][0]]
        if own: res = own + [r for r in res if r[0] != SPR[pk][0]]
        else:      # no way by water found to the listing's own spring: say so first (null distance), then any others
            s = SPR[pk]; res = [[s[0], None, None, round(dist(la, lo, s[1], s[2])), []]] + res
    return {"r": res[:3], "v": 2}
for p in todo:
    try:
        v = route1(p)
    except Exception as e:
        v = {"r": [], "err": str(e)[:100]}
    v["d"] = TODAY; v["v"] = 2; C[p] = v
json.dump(C, open(CF, "w"), separators=(",", ":"))
B = {}; R = {}
for p in L:
    e = C.get(p)
    if e and e.get("r"):
        B[p] = [r[:4] for r in e["r"]]; R[p] = {r[0]: r[4] for r in e["r"] if r[4]}
DX = json.load(open(DJ)); DX["B"] = B; json.dump(DX, open(DJ, "w"), separators=(",", ":"), ensure_ascii=False)
json.dump(R, open(os.path.join(HERE, "routes.json"), "w"), separators=(",", ":"))
nown = sum(1 for p, b in B.items() if p in PRIM and b and b[0][1] is not None)
print(f"  listings filed under a spring: {sum(1 for p in B if p in PRIM):,}; {nown:,} reach their own spring by water", flush=True)
print(f"BYWATER {TODAY}: {sum(1 for b in B.values() if any(r[1] is not None for r in b)):,} listings reach a clear spring by water within {MAXR // 1000} km; flowline tiles failed {fails[0]}; {round(time.time() - t0)} s", flush=True)
