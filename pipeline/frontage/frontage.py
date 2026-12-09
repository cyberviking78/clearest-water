"""Water frontage: does a listing's own lot touch the lake, river or spring it is listed on?

For every listing on the Property, Springs and Upscale tabs that is on or near the water, and every Wild Lakes listing on the
shore, look up the lot (the parcel polygon at the listing's map point) in the state's public parcel map and measure the gap
between the lot and the water's mapped outline (the same shorelines the on-the-water test uses):

  3  frontage confirmed   the lot reaches the water (gap 25 m or less: parcel maps, shorelines and reedy margins don't line up
                          exactly); 25-40 m counts as likely
  1  no frontage          the lot stops short of the water (the gap is kept, e.g. a road, a neighbour's lot or a common
                          strip between it and the shore)
  2  likely frontage      no parcel map here, but the agent marks it waterfront, the house is close to the shore and the
                          description doesn't say the access is shared or deeded
  0  not confirmed        no parcel map and too little evidence, or the map point fell on a different lot (the parcel's
                          address doesn't match the listing's)

Results are cached per listing (frontage/fr.json) and only new listings are looked up each day; a listing is looked up again
after 60 days. Writes details.json "W" {property id: [code, gap m or null, lot acres or null, state]} and frontage/lots.json {property
id: lot outline rings} for the site's lot view (served from the repository like the rest of pipeline/). Parcel services only answer from GitHub's runners, not from the Claude sandbox.
Usage: python3 frontage/frontage.py [page.html]   (the page argument is ignored; kept for the refresh's step runner)"""
import json, math, os, re, sys, time, threading, urllib.parse, urllib.request, warnings
warnings.filterwarnings("ignore", category=DeprecationWarning)
from concurrent.futures import ThreadPoolExecutor
from shapely.geometry import Point, Polygon, MultiPolygon, shape, box
from shapely.ops import transform, unary_union
from shapely.validation import make_valid
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
TODAY = time.strftime("%Y-%m-%d", time.gmtime()); t0 = time.time()
TOUCH = 25.0            # metres: a lot this close to the mapped shore reaches the water (parcel maps, shorelines and reedy margins don't line up exactly)
NEAR = 40.0             # 25-40 m: likely frontage; beyond, the lot stops short
RECHECK = 60            # days before a listing is looked up again
MAXAC = 5000            # ignore parcels larger than this (whole townships, public forest blocks)

# ---- public statewide parcel maps (ArcGIS query endpoints). A state with two entries is tried in order.
SRC = {
    "FL": ["https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer/0"],
    "AR": ["https://gis.arkansas.gov/arcgis/rest/services/FEATURESERVICES/Planning_Cadastre/FeatureServer/6"],
    "WI": ["https://services3.arcgis.com/n6uYoouQZW75n5WI/ArcGIS/rest/services/Wisconsin_Statewide_Parcels_DB/FeatureServer/0",
           "https://services3.arcgis.com/n6uYoouQZW75n5WI/arcgis/rest/services/Wisconsin_Statewide_Parcels/FeatureServer/0"],
    "ME": ["https://services1.arcgis.com/RbMX0mRVOFNTdLzd/ArcGIS/rest/services/Parcels/FeatureServer/38",
           "https://gis.maine.gov/mapservices/rest/services/mrs/Maine_Parcels_Unorganized_Territory/MapServer/0"],
    "VT": ["https://services1.arcgis.com/BkFxaEFNwHqX3tAw/arcgis/rest/services/FS_VCGI_VTPARCELS_WM_NOCACHE_v2/FeatureServer/1"],
    "NY": ["https://nysgeohub.ny.gov/arcgis/rest/services/Parcels/NYS_Tax_Parcels_Public/FeatureServer/1"],
    "MN": ["https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_mngeo/plan_parcels_open/FeatureServer/0"],
    "MA": ["https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Property_Tax_Parcels/FeatureServer/0"],
    "NH": ["https://granit24a.sr.unh.edu/hosting/rest/services/Hosted/CAD_ParcelMosaic/FeatureServer/1",
           "https://granit24a.sr.unh.edu/hosting/rest/services/Hosted/CAD_ParcelMosaic/FeatureServer/0"],
    "IN": ["https://gisdata.in.gov/server/rest/services/Hosted/Parcel_Boundaries_of_Indiana_Current/FeatureServer/0"],
    "MT": ["https://gis.dnrc.mt.gov/arcgis/rest/services/DNRALL/Cadastral/FeatureServer/0"],
}
SRC = {k: v for k, v in SRC.items() if not os.environ.get("FR_STATES") or k in os.environ["FR_STATES"].split(",")}
NAME = {"FL": "Florida statewide cadastral (FDOR)", "AR": "Arkansas GIS Office parcels",
        "WI": "Wisconsin statewide parcels (SCO)", "ME": "Maine GeoLibrary parcels", "NC": "NC OneMap parcels", "VT": "VCGI parcels",
        "NY": "NYS tax parcels (public counties)", "MN": "MnGeo open parcels (opt-in counties)", "MA": "MassGIS property tax parcels",
        "NH": "NH parcel mosaic (GRANIT)", "IN": "IndianaMap parcels (IGIO)", "MT": "Montana cadastral (MSL/DOR)"}

def get(url, tries=2, timeout=30):
    err = None
    for a in range(tries):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "clearest-water/1.0"}), timeout=timeout))
        except Exception as e:
            err = e; time.sleep(3 * (a + 1))
    raise err

def rings_poly(g):
    """ArcGIS rings -> shapely polygon (outer rings clockwise, holes counter-clockwise)"""
    outs, holes = [], []
    for r in g.get("rings", []):
        if len(r) < 4: continue
        a = sum((r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]) for i in range(len(r) - 1))
        (outs if a < 0 else holes).append(Polygon(r))
    if not outs: return None
    p = unary_union([make_valid(o) for o in outs])
    for h in holes: p = p.difference(make_valid(h))
    return p if not p.is_empty else None

LOCK = threading.Lock(); HOSTFAIL = {}
def parcels(st, lon, lat, tol):
    """parcel polygons (with attributes) at the point, or within tol metres of it"""
    for url in SRC[st]:
        host = urllib.parse.urlparse(url).netloc
        if HOSTFAIL.get(host, 0) >= 6: continue           # a service that keeps failing today is skipped
        d = tol / 111000
        if url.endswith("#identify"):      # a map service that only answers identify quickly (Texas)
            q = dict(geometry=f"{lon},{lat}", geometryType="esriGeometryPoint", sr=4326, layers="all:0", tolerance=max(1, int(tol / 3)) if tol else 0,
                     mapExtent=f"{lon - .01},{lat - .01},{lon + .01},{lat + .01}", imageDisplay="600,600,96", returnGeometry="true", f="json")
            try:
                r = get(url.split("#")[0] + "/identify?" + urllib.parse.urlencode(q))
            except Exception:
                with LOCK: HOSTFAIL[host] = HOSTFAIL.get(host, 0) + 1
                raise
            out = [(rings_poly(x["geometry"]), x.get("attributes") or {}) for x in r.get("results", []) if x.get("geometry")]
            out = [(g, a) for g, a in out if g is not None]
            if out: return out
            continue
        geom = f"{lon},{lat}" if not tol else f"{lon - d / math.cos(math.radians(lat))},{lat - d},{lon + d / math.cos(math.radians(lat))},{lat + d}"
        q = dict(f="json", geometry=geom, geometryType="esriGeometryEnvelope" if tol else "esriGeometryPoint", inSR=4326, outSR=4326,
                 spatialRel="esriSpatialRelIntersects", outFields="*", returnGeometry="true")
        try:
            r = get(url + "/query?" + urllib.parse.urlencode(q))
        except Exception:
            with LOCK: HOSTFAIL[host] = HOSTFAIL.get(host, 0) + 1
            raise
        if "error" in r:
            with LOCK: HOSTFAIL[host] = HOSTFAIL.get(host, 0) + 1
            raise RuntimeError(str(r["error"])[:200])
        out = [(rings_poly(f["geometry"]), f.get("attributes") or {}) for f in r.get("features", []) if f.get("geometry")]
        out = [(g, a) for g, a in out if g is not None]
        if out: return out
    return []

# ---- the listings to check: [pid, path, lat, lon, state, water key, mls flag, house metres from shore, tab]
def pidOf(path): m = re.search(r"/home/(\d+)", path or ""); return m.group(1) if m else None
P = json.load(open(os.path.join(PL, "props.json")))
cands = {}
def add(pid, path, lat, lon, st, wkey, mls, dist, tab):
    if not pid or lat is None or lon is None: return
    if pid not in cands: cands[pid] = [pid, path, lat, lon, st, wkey, mls, dist, tab]
LS = json.load(open(os.path.join(PL, "listings.json")))
for g, rows in LS.items():
    for r in rows:
        if r[1] in (0, 1):
            st = (P[g][r[0]].get("st") or "FL") if g in ("FS", "SP") else g
            add(pidOf(r[12]), r[12], r[16], r[17], st, ("shore", g, r[0]), bool(r[13]), r[11], "property")
# Upscale: the same waters as the Property tab, found by state and name
idx = {}
for g, es in P.items():
    for i, e in enumerate(es): idx.setdefault(((e.get("st") or g), e.get("n")), (g, i))
try:
    UP = json.load(open(os.path.join(PL, "up", "up.json")))
    for r in UP["L"]:
        if r[18] in (0, 2) and r[0] in ("l", "g", "r") and (r[2], r[1]) in idx:
            add(pidOf(r[13]), r[13], r[16], r[17], r[2], ("shore",) + idx[(r[2], r[1])], bool(r[21]) if len(r) > 21 else False, r[12], "up")
except Exception as e:
    print("upscale listings not read:", e)
# Wild Lakes: the lake outlines in wild/lakes_geom
try:
    ML = json.load(open(os.path.join(PL, "wild", "ml.json")))
    for r in ML["L"]:
        if r[18] == 0: add(pidOf(r[12]), r[12], r[15], r[16], r[9], ("wild", r[0]), False, r[11], "ml")
except Exception as e:
    print("wild lake listings not read:", e)

# ---- water outlines (each built once; a listing measures against the part within 3 km of it)
SHORE = {}; WCACHE = {}; WLOCK = threading.Lock()
def water(wkey):
    with WLOCK:
        if wkey not in WCACHE: WCACHE[wkey] = water0(wkey)
        return WCACHE[wkey]
def water_near(wkey, lon, lat):
    w = water(wkey)
    if w is None: return None
    import shapely
    d = 3000 / 111000; dx = d / math.cos(math.radians(lat))
    c = shapely.clip_by_rect(w, lon - dx, lat - d, lon + dx, lat + d)
    return None if c.is_empty else c
def water0(wkey):
    if wkey[0] == "shore":
        g, i = wkey[1], wkey[2]
        if g not in SHORE:
            f = os.path.join(PL, "shore", f"{g}.json"); SHORE[g] = json.load(open(f)) if os.path.exists(f) else {}
        e = SHORE[g].get(f"{g}_{i}")
        return make_valid(shape(e["geom"])) if e and e.get("geom") else None
    if wkey[0] == "wild":
        # the lake's outline rides along in ml.json "K" (index 6): per ring, x and y at 1e5 then deltas
        if "wild" not in SHORE: SHORE["wild"] = json.load(open(os.path.join(PL, "wild", "ml.json")))["K"]
        rings = SHORE["wild"][wkey[1]][6] or []
        polys = []
        for r in rings:
            x, y, pts = r[0], r[1], [(r[0] / 1e5, r[1] / 1e5)]
            for j in range(2, len(r) - 1, 2):
                x += r[j]; y += r[j + 1]; pts.append((x / 1e5, y / 1e5))
            if len(pts) >= 4: polys.append(make_valid(Polygon(pts)))
        return unary_union(polys) if polys else None
    return None

NHD = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer"
def wkind(wkey):
    if wkey[0] == "wild": return "lake"
    try: return P[wkey[1]][wkey[2]].get("t") or "lake"
    except Exception: return "lake"
def hires(g, lat, kind="lake"):
    """the high-resolution NHD water near the lot: waterbodies (layer 12) and river areas (layer 9) as polygons, and streams and
    rivers (layer 6) as lines. The shorelines the on-the-water test uses are medium resolution and can sit tens of metres off the
    real bank. Geometry comes back generalized to about a metre, so a big lake's outline doesn't overwhelm the query."""
    x0, y0, x1, y1 = g.bounds; d = 200 / 111000; dx = d / math.cos(math.radians(lat))
    polys, lines, ok = [], [], 0
    for lyr in {"lake": (12,), "river": (9, 6), "spring": (12, 6)}.get(kind, (12, 9, 6)):
        q = dict(f="json", geometry=f"{x0 - dx},{y0 - d},{x1 + dx},{y1 + d}", geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326,
                 spatialRel="esriSpatialRelIntersects", outFields="fcode", returnGeometry="true", geometryPrecision=6, maxAllowableOffset=0.00001)
        if lyr == 6: q["where"] = "fcode IN (46000,46003,46006,46007,33600,33601,33603)"
        try:
            r = post(f"{NHD}/{lyr}/query", q)
        except Exception:
            continue
        if "error" in r: continue
        ok += 1
        for f in r.get("features", []):
            gm = f.get("geometry") or {}
            if "rings" in gm:
                pg = rings_poly(gm)
                if pg is not None: polys.append(pg)
            elif "paths" in gm:
                from shapely.geometry import LineString
                lines += [LineString(pth) for pth in gm["paths"] if len(pth) > 1]
    return polys, lines, ok
def post(url, q):
    err = None
    for a in range(2):
        try:
            req = urllib.request.Request(url, urllib.parse.urlencode(q).encode(), {"User-Agent": "clearest-water/1.0", "Content-Type": "application/x-www-form-urlencoded"})
            return json.load(urllib.request.urlopen(req, timeout=40))
        except Exception as e:
            err = e; time.sleep(3)
    raise err
def measure(g, wkey, lat, lon):
    """gap in metres between the lot and its water: against the high-resolution NHD water of the same lake or river when the
    service answers (polygons within 250 m of the medium-resolution shore count as the same water; a river line counts as a
    bank 10 m out from it), else against the medium-resolution shore"""
    w = water_near(wkey, lon, lat)
    if w is None: return None
    kx, ky = 111320 * math.cos(math.radians(lat)), 110540
    proj = lambda x, y, z=None: ((x - lon) * kx, (y - lat) * ky)
    gp = transform(proj, g); wp = transform(proj, w); gc = gp.distance(wp)
    out = dict(gc=round(gc, 1), v=2, hr=None)
    if gc > 400: out["gap"] = round(gc, 1); return out
    polys, lines, ok = hires(g, lat, wkind(wkey))
    out["hrok"] = ok
    if not ok: out["v"] = 1          # the high-resolution service didn't answer: measured again next run
    cand = []
    for pg in polys:
        pp = transform(proj, pg)
        if pp.area >= 4000 and pp.distance(wp) <= 250: cand.append(gp.distance(pp))     # an acre or more: not a pool or a garden pond
    for ln in lines:
        lp = transform(proj, ln)
        if lp.distance(wp) <= 150: cand.append(max(0.0, gp.distance(lp) - 10))
    if cand: out["hr"] = round(min(cand), 1); out["gap"] = out["hr"]
    else: out["gap"] = round(gc, 1)
    return out

def addr_ok(addr, attrs):
    """True: an address in the parcel's attributes matches the listing's; False: it has addresses and none match; None: no address"""
    m = re.match(r"\s*(\d+)\s+(.*)", addr or "")
    if not m: return None
    num, rest = m.group(1), [w for w in re.findall(r"[a-z]+", m.group(2).lower()) if w not in ("n", "s", "e", "w", "rd", "road", "dr", "ln", "st", "ave", "way", "ct", "hwy", "trl", "cir", "pl", "drive", "lane", "street")]
    seen = False
    for k, v in attrs.items():
        if not isinstance(v, str) or not re.search(r"(addr|adr|site|situs|loc|prop|street|phy|address)", k, re.I): continue
        if not re.match(r"\s*\d+\s+\w", v): continue
        seen = True
        if re.match(rf"\s*0*{num}\b", v) and (not rest or rest[0] in v.lower()): return True
    return False if seen else None

def acres(g, lat):
    kx, ky = 111320 * math.cos(math.radians(lat)), 110540
    return round(transform(lambda x, y, z=None: (x * kx, y * ky), g).area / 4046.86, 2)

def check(c):
    pid, path, lat, lon, st, wkey, mls, dist, tab = c
    if st not in SRC: return None
    try:
        fs = parcels(st, lon, lat, 0); near = False
        if not fs: fs = parcels(st, lon, lat, 25); near = True
    except Exception as e:
        return dict(err=str(e)[:120])
    pt = Point(lon, lat)
    kx, ky = 111320 * math.cos(math.radians(lat)), 110540
    proj = lambda x, y, z=None: ((x - lon) * kx, (y - lat) * ky)
    cand = []
    for g, a in fs:
        ac = acres(g, lat)
        if ac > MAXAC: continue
        cand.append((0 if g.contains(pt) else transform(proj, g).distance(Point(0, 0)), ac, g, a))
    if not cand: return dict(none=1)
    cand.sort(key=lambda x: (x[0], x[1]))
    dpt, ac, g, a = cand[0]
    if dpt > 25: return dict(none=1)
    m = measure(g, wkey, lat, lon)
    if m is None: return dict(nowater=1)
    adr = None
    try:
        adr = addr_ok(path.split("/")[3].replace("-", " "), a)
    except Exception:
        pass
    gs = g.simplify(0.00001)
    poly = [[[round(x, 6), round(y, 6)] for x, y in ring.exterior.coords] for ring in (gs.geoms if hasattr(gs, "geoms") else [gs]) if hasattr(ring, "exterior")]
    m.update(acres=ac, addr=adr, near=near or dpt > 0, poly=poly); return m

# ---- cache
CF = os.path.join(HERE, "fr.json")
C = json.load(open(CF)) if os.path.exists(CF) else {}
def stale(pid):
    e = C.get(pid)
    if not e or "err" in e: return True
    return (time.mktime(time.strptime(TODAY, "%Y-%m-%d")) - time.mktime(time.strptime(e["d"], "%Y-%m-%d"))) / 86400 > RECHECK
todo = [c for c in cands.values() if c[4] in SRC and stale(c[0])]
lim = int(os.environ.get("FR_LIMIT", "0") or 0)
if lim: todo = todo[:lim]
print(f"frontage: {len(cands):,} water listings, {sum(1 for c in cands.values() if c[4] in SRC):,} in states with parcel maps; looking up {len(todo):,}", flush=True)
done = [0]
BUDGET = float(os.environ.get("FR_BUDGET", "900"))    # seconds a day; what is left waits for the next run
def over(): return time.time() - t0 > BUDGET
def work(c):
    if over(): return
    r = check(c)
    with LOCK:
        done[0] += 1
        if r is not None: r["d"] = TODAY; C[c[0]] = r
        if done[0] % 200 == 0: print(f"  {done[0]:,}/{len(todo):,} {round(time.time() - t0)} s", flush=True)
with ThreadPoolExecutor(int(os.environ.get("FR_THREADS", "10"))) as ex: list(ex.map(work, todo))
def remeasure(pid):
    if over(): return
    e = C[pid]; c = cands[pid]
    try:
        g = unary_union([Polygon(r) for r in e["poly"] if len(r) >= 4])
        m = measure(g, c[5], c[2], c[3])
    except Exception:
        return
    if m:
        with LOCK: e.update(m)
redo = [p for p in cands if p in C and C[p].get("poly") and (C[p].get("v") != 2 or (C[p].get("hrok") == 0 and C[p].get("gc", 0) <= 400))]
if lim: redo = redo[:lim]
if redo:
    print(f"  measuring {len(redo):,} earlier lots against the high-resolution shore", flush=True)
    with ThreadPoolExecutor(int(os.environ.get("FR_THREADS", "10"))) as ex: list(ex.map(remeasure, redo))
json.dump(C, open(CF, "w"), separators=(",", ":"))

# ---- description evidence (details.json tags: "fw" frontage named, "ac" shared or deeded access only)
DJ = os.path.join(REPO, "details.json")
DX = json.load(open(DJ)) if os.path.exists(DJ) else {}
def tags(pid):
    d = (DX.get("D") or {}).get(pid)
    return set((d[4] or "").split(",")) if d and len(d) > 4 else set()

W = {}; LOTS = {}; stat = {}
for pid, c in cands.items():
    pid_, path, lat, lon, st, wkey, mls, dist, tab = c
    e = C.get(pid); tg = tags(pid)
    if e and "gap" in e:
        if e.get("addr") is False: code = 0
        elif e.get("v") != 2 and e["gap"] > TOUCH: code = 0      # not yet measured against the high-resolution shore: no verdict
        else: code = 3 if e["gap"] <= TOUCH else 2 if e["gap"] <= NEAR else 1
        W[pid] = [code, round(e["gap"]), e.get("acres"), st]
        if e.get("poly"): LOTS[pid] = e["poly"]
    else:
        likely = ("fw" in tg) or (mls and dist is not None and dist <= 75)
        code = 2 if likely and "ac" not in tg else 0
        W[pid] = [code, None, None, st if st in SRC else ""]
    stat[W[pid][0]] = stat.get(W[pid][0], 0) + 1
DX["W"] = W; DX["Wsrc"] = {k: NAME[k] for k in SRC}
json.dump(DX, open(DJ, "w"), separators=(",", ":"), ensure_ascii=False)
json.dump(LOTS, open(os.path.join(HERE, "lots.json"), "w"), separators=(",", ":"))
errs = sum(1 for c in cands.values() if "err" in (C.get(c[0]) or {}))
bys = {}
for pid, c in cands.items():
    e = C.get(pid) or {}; k = "gap" if "gap" in e else "err" if "err" in e else "none" if ("none" in e or "nowater" in e) else "skip"
    bys.setdefault(c[4], {}).setdefault(k, 0); bys[c[4]][k] += 1
print("by state (looked up / errors / no parcel):", {k: (v.get("gap", 0), v.get("err", 0), v.get("none", 0)) for k, v in sorted(bys.items()) if k in SRC})
left = sum(1 for p in cands if p in C and C[p].get("poly") and C[p].get("v") != 2)
hrn = sum(1 for p in cands if p in C and C[p].get("hr") is not None)
print(f"  high-resolution shore: {hrn:,} lots measured against it; {left:,} still to measure (next run)", flush=True)
print(f"FRONTAGE {TODAY}: {len(W):,} water listings; frontage confirmed {stat.get(3, 0):,}, likely {stat.get(2, 0):,}, "
      f"no frontage {stat.get(1, 0):,}, not confirmed {stat.get(0, 0):,}; lookups failed {errs:,}; failing services {[h for h, n in HOSTFAIL.items() if n >= 6]}; "
      f"{round(time.time() - t0)} s", flush=True)
