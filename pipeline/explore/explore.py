"""Explore (Dec 2, 2026): every listing on the site in one list and map, scored on each thing Chad looks for, so the property that
ticks several boxes at once rises to the top. Runs after the landscape step (needs its map checks) and before the web copy is built.

For each listing on any tab (and each Landscape listing) it works out six scores from 0 to 1:
  water      the best water it's on or near: a measured clear lake or river (by its clarity: 15 ft or 3 NTU 0.55, 35 ft or 0.5 NTU
             1.0; "near" 55% of that), a clear spring or springhead (vent on the lot 1.0), a Great Lakes shore 0.85, a wild lake
             (0.7, blue water 0.8), a lake that looks clear by satellite (90% of its estimate's score), clear ocean (0.6-1.0), and
             otherwise the stream, waterfall, spring or pond the map checks found on or by the lot (up to 0.55)
  trail      distance from the listing to the nearest major bike trail (pipeline/trails/geom): 200 m or less 1.0, 1 mile 0.4, 5 miles 0
  forest     distance to the nearest old-growth forest (pipeline/og/geom.json): inside or 400 m 1.0, 2 km 0.75, 10 km 0.45,
             25 km 0.2; bordering large public land (PAD-US, 1,000+ acres) 0.8, within 1 km 0.5; rainforest country 0.75; 25+ acres
             of your own adds 0.1
  landscape  the Landscape score (pipeline/land/landscape.py) out of 10
  quiet      60% distance from an interstate or freeway (US Census TIGER primary roads: 300 m 0, 5 km 1) and 40% night-sky
             darkness (the site's light-pollution layer: zone 1-2 1.0 ... zone 7 0)
  low risk   1 minus FEMA flood zone at the house (1%-a-year zone or floodway 0.6, only part of the lot 0.15, 0.2% zone 0.15)
             minus wildfire hazard (USFS WHP 2023: very high 0.6, high 0.4, moderate 0.15)
The page combines them with weights you set (defaults: water 3, forest 2, landscape 2, trail 1, quiet 1, low risk 1).
Writes `const EX=...;` into the page (a table the web copy loads only for the Explore tab), adds each listing's flood zone, public
land, wildfire and freeway distance to ../../details.json (field G) for the badges on every tab, and installs the Explore tab
(explore.html, explore.css, explore.js beside this file; re-installed from those files on every run, so they are the source).
Usage: explore.py page.html"""
import base64, gzip, io, json, math, os, re, sys, time, urllib.request, zipfile
import numpy as np
from shapely.geometry import LineString, Point, shape
from shapely import STRtree
from pyproj import Transformer
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
sys.path.insert(0, os.path.join(PL, "land")); sys.path.insert(0, PL)
import details as D, landscape as LSC, checks as CK
TODAY = D.TODAY
page = sys.argv[1]; h = open(page).read(); t0 = time.time()
_OBJ = {}
def obj(n):
    """each table parsed once, so rows can be matched by identity"""
    if n not in _OBJ: _OBJ[n] = D.page_obj(h, n)[0]
    return _OBJ[n]
P = json.load(open(os.path.join(PL, "props.json")))
C = json.load(open(CK.CACHE)) if os.path.exists(CK.CACHE) else {}
DJ = os.path.join(REPO, "details.json"); DX = json.load(open(DJ)) if os.path.exists(DJ) else {"D": {}, "S": {}}
clamp = lambda v: max(0.0, min(1.0, v))
# ---------------------------------------------------------------- projection (contiguous US, Alaska, Hawaii)
T = {"L48": Transformer.from_crs(4326, 5070, always_xy=True), "AK": Transformer.from_crs(4326, 3338, always_xy=True),
     "HI": Transformer.from_crs(4326, 26904, always_xy=True)}
OFF = {"L48": 0.0, "AK": 1e8, "HI": 2e8}
def region(lon, lat): return "AK" if (lat > 50.5 and lon < -129) else "HI" if (lon < -154 and lat < 23) else "L48"
def proj(lon, lat):
    r = region(lon, lat); x, y = T[r].transform(lon, lat); return x + OFF[r], y
def proj_coords(cs): return [proj(x, y) for x, y in cs]
def proj_geom(g):
    import shapely
    lon, lat = g.representative_point().coords[0]; r = region(lon, lat)
    def f(c):
        x, y = T[r].transform(c[:, 0], c[:, 1]); return np.c_[np.asarray(x) + OFF[r], y]
    return shapely.transform(g, f)
# ---------------------------------------------------------------- the listings: every tab's rows
FIELDS = {"LS": dict(price=2, ty=3, beds=4, baths=5, sqft=6, ac=7, addr=8, city=9, lat=16),
          "SH": dict(price=2, ty=3, beds=4, baths=5, sqft=6, ac=7, addr=8, city=9, lat=16),
          "TR": dict(price=1, beds=2, baths=3, sqft=4, ac=5, addr=6, city=7, st=8, lat=15, yr=17),
          "CT": dict(price=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=16, yr=18),
          "OG": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=15, yr=17),
          "RF": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=16, yr=18),
          "ML": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=15, yr=17),
          "OC": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=15, yr=17),
          "UP": dict(st=2, price=4, beds=5, baths=6, sqft=7, ac=8, addr=9, city=10, lat=16, yr=19),
          "DS": dict(price=1, beds=2, baths=3, sqft=4, ac=5, addr=6, city=7, st=8, lat=15, yr=11)}
LSG = {}
for g, rows in (obj("LS") or {}).items():
    for x in rows: LSG[id(x)] = g
SHH = (obj("SH") or {}).get("heads", [])
site = {}
for n_ in D.TABLES:
    o_ = obj(n_)
    if o_ is None: continue
    for x in D.rows_of(n_, o_):
        m_ = D.PIDRX.search(str(x[D.TABLES[n_][0]]))
        if m_: site.setdefault(m_.group(1), []).append((n_, x))
info, lens = {}, {}
def put(p, n, x):
    g = FIELDS[n]; f = {k: (x[i] if i < len(x) else None) for k, i in g.items()}
    f["lon"] = x[g["lat"] + 1]; f.setdefault("ty", "h"); f.setdefault("yr", None); f.setdefault("st", None)
    if n == "LS": f["st"] = LSG.get(id(x)) if len(LSG.get(id(x), "")) == 2 else None
    if n == "SH" and x[0] < len(SHH): f["st"] = SHH[x[0]][1]
    f["path"] = x[D.TABLES[n][0]]; f["first"] = x[D.TABLES[n][1]]; f["new"] = x[D.TABLES[n][2]]
    o = info.get(p)
    if o is None: info[p] = f
    else:
        for k, v in f.items():
            if o.get(k) in (None, "") and v not in (None, ""): o[k] = v
for p, refs in site.items():
    for n, x in refs: put(p, n, x); lens.setdefault(p, []).append((n, x))
LAND = obj("LAND") or {"L": []}
LANDI = {x[0]: x for x in LAND["L"]}
for x in LAND["L"]:
    p = x[0]
    if p not in info:
        info[p] = dict(price=x[4], ty=x[5], beds=x[6], baths=x[7], sqft=x[8], ac=x[9], yr=x[10], addr=x[11], city=x[12], st=x[13], lat=x[2], lon=x[3],
                       path=x[1], first=x[20], new=x[21])
info = {p: f for p, f in info.items() if f.get("lat") is not None and f.get("lon") is not None}
print(f"explore: {len(info):,} listings", flush=True)
# ---------------------------------------------------------------- water
def fig(v):
    """'32.9 ft' / '0.57 NTU' / 'about 16–22 ft by satellite' / 'about 49 ft open lake' -> (kind, value)"""
    v = v or ""; m = re.search(r"([\d.]+)\s*(?:–|-)\s*([\d.]+)\s*ft", v)
    if m: return "ft", (float(m.group(1)) + float(m.group(2))) / 2
    m = re.search(r"([\d.]+)\s*ft", v)
    if m: return "ft", float(m.group(1))
    m = re.search(r"([\d.]+)\s*NTU", v)
    if m: return "ntu", float(m.group(1))
    return None, None
def clar(kind, v):
    if kind == "ft": return 0.55 + 0.45 * clamp((v - 15) / 20)
    if kind == "ntu": return 0.55 + 0.45 * clamp((3 - v) / 2.5)
    return 0.6
def water(p):
    best = (0.0, "")
    def take(s, lab):
        nonlocal best
        if s > best[0]: best = (s, lab)
    for n, x in lens.get(p, []):
        if n == "LS":
            g = LSG.get(id(x)); e = (P.get(g) or [None] * (x[0] + 1))[x[0]] if g else None
            if not e: continue
            k, v = fig(e.get("v")); on = x[1] == 0 or x[1] == 2
            s = 0.85 if e.get("gl") else 0.95 if e.get("t") == "spring" and on else clar(k, v) * (0.9 if e.get("sat") else 1)
            if not on: s *= 0.55
            what = e.get("v") or "clear, not measured"
            rk = f"#{e['rk']} clearest {'river' if e.get('t') == 'river' else 'lake'} · " if e.get("rk") and not e.get("sat") and e.get("t") in ("lake", "river") else ""
            take(s, f"{'On' if on else 'Near'} {e['n']} · {rk}{what}")
        elif n == "SH":
            hd = SHH[x[0]] if x[0] < len(SHH) else None
            s = {0: 1.0, 1: 0.9, 2: 0.7, 3: 0.6, 4: 0.5}.get(x[1], 0.5)
            if hd: take(s, f"Springhead: {hd[0]} (magnitude {hd[3]}), {['vent on the lot', 'vent at the lot edge', 'vent on adjoining land', 'vent likely on the lot', 'vent on the parent parcel'][min(x[1], 4)]}")
        elif n == "ML":
            K = (obj("ML") or {}).get("K", []); k = K[x[0]] if x[0] < len(K) else None
            if not k: continue
            on = x[18] == 0 if len(x) > 18 else True
            s = (clar("ft", k[7]) if k[7] else 0.8 if k[10] == "colour" else 0.7) * (1 if on else 0.55)
            take(s, f"{'On' if on else 'Near'} {k[0] or 'an unnamed lake'} ({round(k[2])} acres{', ' + str(k[7]) + ' ft' if k[7] else ', blue by satellite' if k[10] == 'colour' else ', wild shore'})")
        elif n == "OC":
            O = obj("OC") or {}; pc = O.get("P", []); pi = pc[x[0]] if x[0] < len(pc) else None
            ft = round(O.get("k", 1.7) / pi[1] * 3.28) if pi and pi[1] else None
            take(0.6 + 0.4 * clamp(((ft or 15) - 15) / 35), f"Oceanfront{', about ' + str(ft) + ' ft clarity' if ft else ''}")
        elif n == "UP":
            k = x[0]; on = x[18] in (0, 2)
            kind, v = fig(x[3]); s = 0.85 if k == "g" else 0.75 if k == "m" else clar(kind, v)
            take(s * (1 if on else 0.55), f"{'On' if on else 'Near'} {x[1]} · {x[3]}")
    # the lot's own water, from the map checks
    c = C.get(p) or {}; n_ = c.get("n"); R = LSC.reach(info[p].get("ac"))
    if n_ and n_[0] is not None:
        d = n_[0]; b = c.get("b")
        if b and b[0] == 1 and b[2] is not None: d = b[2]
        if d <= 12: take(0.5, f"Stream at the house{' (' + n_[2] + ')' if n_[2] else ''}")
        elif d <= R: take(0.4, f"Stream on the lot{' (' + n_[2] + ')' if n_[2] else ''}")
    if n_ and n_[5] is not None and n_[5] <= R: take(0.35, f"Pond on the lot ({n_[6]:g} acres)")
    return best
# ---------------------------------------------------------------- distances: trails, old growth, freeways
def tree_of(geoms):
    return STRtree(geoms), geoms
def nearest(tr, pts):
    tree, geoms = tr
    idx, dist = tree.query_nearest([Point(x, y) for x, y in pts], return_distance=True, all_matches=False)
    out = [None] * len(pts)
    for (i, j), d in zip(idx.T, dist): out[i] = (float(d), int(j))
    return out
pids = sorted(info); XY = [proj(info[p]["lon"], info[p]["lat"]) for p in pids]
# trails
TRM = (obj("TR") or {}).get("trails", [])
segs, segi = [], []
for f in sorted(os.listdir(os.path.join(PL, "trails", "geom"))):
    for ti, parts in json.load(open(os.path.join(PL, "trails", "geom", f))).items():
        for nm, cs in parts:
            if len(cs) > 1: segs.append(LineString(proj_coords(cs))); segi.append((int(ti), nm))
TRD = nearest(tree_of(segs), XY) if segs else [None] * len(XY)
print(f"trails: {len(segs):,} segments", flush=True)
# old growth
OGS = (obj("OG") or {}).get("S", [])
og_geoms, og_i = [], []
for i, g in enumerate(json.load(open(os.path.join(PL, "og", "geom.json")))):
    try: og_geoms.append(proj_geom(shape(g).buffer(0))); og_i.append(i)
    except Exception: pass
OGD = nearest(tree_of(og_geoms), XY)
print(f"old growth: {len(og_geoms)} forests", flush=True)
# freeways: Census TIGER primary roads (interstates and other limited-access highways)
def freeways():
    cache = os.path.join(HERE, "src", "primaryroads.json")
    if os.path.exists(cache) and time.time() - os.path.getmtime(cache) < 180 * 86400: return json.load(open(cache))
    import shapefile
    b = urllib.request.urlopen(urllib.request.Request("https://www2.census.gov/geo/tiger/TIGER2024/PRIMARYROADS/tl_2024_us_primaryroads.zip",
                               headers={"User-Agent": "Mozilla/5.0"}), timeout=300).read()
    z = zipfile.ZipFile(io.BytesIO(b)); nm = [n for n in z.namelist() if n.endswith(".shp")][0][:-4]
    r = shapefile.Reader(shp=io.BytesIO(z.read(nm + ".shp")), shx=io.BytesIO(z.read(nm + ".shx")), dbf=io.BytesIO(z.read(nm + ".dbf")))
    out = []
    for s, rec in zip(r.iterShapes(), r.iterRecords()):
        pts = s.points; parts = list(s.parts) + [len(pts)]
        for a, b_ in zip(parts[:-1], parts[1:]):
            line = pts[a:b_]
            if len(line) > 1: out.append([rec["FULLNAME"] or "", [[round(x, 4), round(y, 4)] for x, y in line[::2] + ([line[-1]] if len(line) % 2 == 0 else [])]])
    os.makedirs(os.path.dirname(cache), exist_ok=True); json.dump(out, open(cache, "w"), separators=(",", ":"))
    return out
try:
    FW = freeways(); fw_geoms = [LineString(proj_coords(cs)) for _, cs in FW if len(cs) > 1]; fw_nm = [n for n, cs in FW if len(cs) > 1]
    FWD = nearest(tree_of(fw_geoms), XY); print(f"freeways: {len(fw_geoms):,} lines", flush=True)
except Exception as ex:
    print("::warning::freeway lines unavailable:", str(ex)[:160], flush=True); FWD = [None] * len(XY); fw_nm = []
# night sky
SKY = obj("SKY") or {}
SKYG = {k: (g, np.frombuffer(gzip.decompress(base64.b64decode(g["b"])), dtype=np.uint8)) for k, g in SKY.items()}
def sky(lat, lon):
    for k, (g, a) in SKYG.items():
        c = math.floor((lon - g["w"]) * g["res"]); r = math.floor((g["n"] - lat) * g["res"])
        if 0 <= c < g["cols"] and 0 <= r < g["rows"]:
            v = int(a[r * g["cols"] + c])
            if v < 15: return v
    return None
SKYN = ["0", "1a", "1b", "2a", "2b", "3a", "3b", "4a", "4b", "5a", "5b", "6a", "6b", "7a", "7b"]
# ---------------------------------------------------------------- scores
RF_L = {x[13]: x for x in (obj("RF") or {}).get("L", [])}
W, S = CK.points(); WF = CK.nearest(W, [[p, info[p]["lat"], info[p]["lon"]] for p in pids], 3000); SP = CK.nearest(S, [[p, info[p]["lat"], info[p]["lon"]] for p in pids], 1000)
TABSET = ["LS", "SH", "TR", "CT", "OG", "RF", "ML", "OC", "UP", "DS"]
FLOODTXT = {5: "regulatory floodway", 4: "1%-a-year (100-year) flood zone", 3: "future 1% flood zone", 2: "0.2%-a-year (500-year) flood zone", 1: "levee-protected area"}
WHPTXT = {1: "very low", 2: "low", 3: "moderate", 4: "high", 5: "very high"}
L, G, TN = [], {}, {}
tni = lambda nm: TN.setdefault(nm, len(TN)) if nm else None
for i, p in enumerate(pids):
    f = info[p]; c = C.get(p) or {}; feat = (DX.get("S") or {}).get(p) or {}
    cw, wl = water(p)
    # trail
    td = TRD[i]; ct = 0.0; tl = ""
    if td:
        d, j = td; ti, nm = segi[j]; ct = 1.0 if d <= 200 else 0.4 + 0.6 * clamp(1 - (d - 200) / 1409) if d <= 1609 else 0.4 * clamp(1 - (d - 1609) / 6438)
        net = TRM[ti][0] if ti < len(TRM) else ""; tl = f"{nm or net}{' (' + net + ')' if net and nm and net != nm else ''}"
        tm = round(d)
    else: tm = None
    # forest
    cf, fl = 0.0, ""
    od = OGD[i]
    if od:
        d, j = od; s = 1.0 if d <= 400 else 0.75 + 0.25 * clamp(1 - (d - 400) / 1600) if d <= 2000 else 0.45 + 0.3 * clamp(1 - (d - 2000) / 8000) if d <= 10000 else 0.2 * clamp(1 - (d - 10000) / 15000)
        if s > 0: cf = s; nm = OGS[og_i[j]][0] if og_i[j] < len(OGS) else "old-growth forest"; fl = f"{nm}: {'borders it' if d <= 400 else str(round(d / 1609.34, 1)) + ' mi'}"
    pb = c.get("p") or [0]
    if pb[0] and len(pb) > 5 and pb[5] >= 1000:
        s = 0.8 if pb[0] == 2 else 0.5
        nm = pb[1] if pb[1] and not re.match(r"^(unknown|unnamed( property)?|miscellaneous.*|other|park|l?oth\d*|open space)$", pb[1].strip(), re.I) else \
            {"FED": "federal", "STAT": "state", "LOC": "local", "DIST": "regional", "TRIB": "tribal", "NGO": "conservation"}.get(pb[2], "public") + " land"
        if s > cf: cf, fl = s, f"{'Borders' if pb[0] == 2 else 'Near'} {nm} ({pb[5]:,} acres)"
    rf = RF_L.get(f["path"])
    if rf and cf < 0.75: cf, fl = 0.75, "Rainforest country"
    if (f.get("ac") or 0) >= 25: cf = min(1.0, cf + 0.1); fl = (fl + " · " if fl else "") + f"{f['ac']:g} acres"
    # landscape
    tot, w_, k_, g_, F, kr = LSC.score(c if c else None, feat, f.get("ac"), WF.get(p), SP.get(p), f.get("ty") or "h")
    cl = clamp(tot / 10); ll = "; ".join(z[2] for z in sorted(F, key=lambda z: -z[1])[:2 if tot >= 5 else 1]) if tot >= 3 else ""
    # quiet
    fd = FWD[i]; fm = round(fd[0]) if fd else None; sk = sky(f["lat"], f["lon"])
    sf = clamp(((fm if fm is not None else 20000) - 300) / 4700); ss = clamp(1 - ((sk if sk is not None else 8) - 2) / 11) if (sk is None or sk > 2) else 1.0
    cq = 0.6 * sf + 0.4 * ss
    # risk
    fz = c.get("f") or [0, "", 0, ""]; wh = c.get("w") or 0
    rk = 1.0 - (0.6 if fz[0] >= 4 else 0.15 if fz[0] >= 2 or fz[2] >= 4 else 0) - {5: 0.6, 4: 0.4, 3: 0.15}.get(wh, 0)
    cr = clamp(rk)
    rl = "; ".join(filter(None, [f"House in the {FLOODTXT[fz[0]]} ({fz[1]})" if fz[0] >= 2 else (f"Part of the lot in the {FLOODTXT[fz[2]]} ({fz[3]})" if fz[2] >= 2 else ""),
                                 f"Wildfire hazard {WHPTXT[wh]}" if wh in WHPTXT and wh >= 3 else ""]))
    tabs = sorted({n for n, _ in lens.get(p, [])} | ({"LAND"} if p in LANDI else set()))
    mf = ((DX.get("D") or {}).get(p) or [0] * 6)[5] if (DX.get("D") or {}).get(p) else 0
    r2 = lambda v: round(v * 100)
    L.append([p, f["path"], round(f["lat"], 5), round(f["lon"], 5), f.get("price"), f.get("ty") or "h", f.get("beds"), f.get("baths"), f.get("sqft"),
              f.get("ac"), f.get("yr"), f.get("addr") or "", f.get("city") or "", f.get("st") or "", f.get("first"), bool(f.get("new")), ",".join(tabs),
              r2(cw), wl, r2(ct), tm, tni(tl), r2(cf), fl, r2(cl), ll, r2(cq), None, r2(cr), rl, fz[0], fz[2], pb[0] if pb else 0, wh, mf, fm, sk])
    # badges for every tab (details.json G): only what's worth showing
    g = [fz[0], fz[1], fz[2], fz[3], pb[0] if len(pb) > 1 else 0, pb[1] if len(pb) > 1 else "", pb[5] if len(pb) > 5 else 0, pb[2] if len(pb) > 2 else "",
         pb[4] if len(pb) > 4 else "", wh, fm if fm is not None and fm < 3219 else None]
    if g[0] or g[2] or g[4] or (wh and wh >= 3) or g[10] is not None: G[p] = g
EX = dict(date=TODAY, n=len(L), T=list(TN), sky=SKYN, L=L)
# the rows go in their own file (7+ MB): the web copy turns it into the Explore tab's data file, and the one-file page (the
# claude.ai copy) fetches it when Explore opens, so the page stays under 16 MB
json.dump(EX, open(os.path.join(HERE, "ex.json"), "w"), separators=(",", ":"), ensure_ascii=False)
data = "const EX=" + json.dumps(dict(date=TODAY, n=len(L), T=[], sky=SKYN, L=[], src="pipeline/explore/ex.json"), separators=(",", ":")) + ";\n"
# ---------------------------------------------------------------- details.json gains G
DX["G"] = G; json.dump(DX, open(DJ, "w"), separators=(",", ":"), ensure_ascii=False)
# ---------------------------------------------------------------- the page: data, then the tab (from the files beside this script)
if "const EX=" in h: h = re.sub(r"const EX=\{.*?\};\n", lambda m: data, h, count=1, flags=re.S)
else: h = h.replace("const SRC=[", data + "const SRC=[", 1)
def block(tag, body):
    """put body between /*<tag>*/ ... /*</tag>*/ markers (or <!--tag--> for HTML), replacing what was there"""
    global h
    a, b = (f"/*<{tag}>*/", f"/*</{tag}>*/") if not tag.endswith("-html") else (f"<!--<{tag}>-->", f"<!--</{tag}>-->")
    new = a + "\n" + body + "\n" + b
    if a in h: i = h.index(a); j = h.index(b, i) + len(b); h = h[:i] + new + h[j:]; return False
    return new
src = lambda n: open(os.path.join(HERE, n)).read()
first = "const EX=" not in open(page).read() or "/*<explore-js>*/" not in h
NEWONLY = '  <label class="toggle" data-mode="property springs heads trails cities og rf ml oc up land map" hidden><input id="newonly" type="checkbox">'
NEWONLY2 = NEWONLY.replace("land map", "land explore map")
for tag, body, anchor in (("explore-css", src("explore.css"), "</style>"), ("explore-js", src("explore.js"), "/* ---------- map tab ---------- */"),
                          ("explore-html", src("explore.html"), '<section class="extra" data-mode="land" hidden>'),
                          ("explore-ctl-html", src("explore-ctl.html"), NEWONLY2 if NEWONLY2 in h else NEWONLY if NEWONLY in h else '  <div class="toggle newwin"')):
    new = block(tag, body)
    if new:
        assert h.count(anchor) >= 1, f"anchor for {tag} not found"
        h = h.replace(anchor, new + "\n" + anchor, 1)
# one-time wiring: the tab button, the state list, the modes, the site-wide flood filter
TEMPLATE = os.path.exists(os.path.join(os.path.dirname(HERE), "site", "src", "page.html"))
def once(old, new):
    """one-time wiring of a page built before the template source (site/src) existed; with the source, the wiring is in it already"""
    global h
    if TEMPLATE or new in h: return
    assert h.count(old) == 1, f"{h.count(old)}x: {old[:90]}"
    h = h.replace(old, new)
if NEWONLY in h: once(NEWONLY, NEWONLY2)   # the old week-only tick box; since Dec 8 the page has the New listings buttons instead
once('<label class="toggle" data-mode="property springs heads trails cities og rf ml oc up land map" hidden><input id="hidemf" type="checkbox"> Hide manufactured homes</label>',
     '<label class="toggle" data-mode="property springs heads trails cities og rf ml oc up land explore map" hidden><input id="hidemf" type="checkbox"> Hide manufactured homes</label>\n'
     '  <label class="toggle" data-mode="property springs heads trails cities og rf ml oc up land explore map" hidden title="Hides listings whose house point is in FEMA\'s 1%-a-year flood zone or floodway"><input id="hideflood" type="checkbox"> Hide flood zones</label>')
once('const on=document.getElementById("hidemf").checked, A=DXA(); DXO=DXO||{};', 'const on=document.getElementById("hidemf").checked, off=!!(document.getElementById("hideflood")||{}).checked, A=DXA(); DXO=DXO||{};')
once('const keep=pi=>x=>{const d=dxRec(pidOf(x[pi])); return !(on&&d&&d[5]===1)};', 'const keep=pi=>x=>{const p=pidOf(x[pi]), d=dxRec(p), g=DX.G&&DX.G[p]; return !(on&&d&&d[5]===1)&&!(off&&g&&g[0]>=4)};')
once('r.F[k]=LS[k]=on?r.G[k]', 'r.F[k]=LS[k]=(on||off)?r.G[k]')
once('q.F=o.L=on?q.L', 'q.F=o.L=(on||off)?q.L')
once('else{dxDecorate(document.getElementById("list")); if(mode==="land")render()}}', 'else{dxDecorate(document.getElementById("list")); if(mode==="land"||mode==="explore")render()}}')
once('if(document.getElementById("hidemf").checked){mfApply(); render()}', 'if(document.getElementById("hidemf").checked||document.getElementById("hideflood").checked){mfApply(); render()}')
once('<button id="t-map" type="button" aria-pressed="false">Map</button>', '<button id="t-explore" type="button" aria-pressed="false">Explore</button><button id="t-map" type="button" aria-pressed="false">Map</button>')
once('data-mode="lakes rivers national property springs heads trails cities og rf ml oc up land map"><option value="">All states</option>',
     'data-mode="lakes rivers national property springs heads trails cities og rf ml oc up land explore map"><option value="">All states</option>')
once('||sm==="up"||sm==="land")mode=sm', '||sm==="up"||sm==="land"||sm==="explore")mode=sm')
once('  if(mode==="land"){renderLand();return}', '  if(mode==="land"){renderLand();return}\n  if(mode==="explore"){renderExplore();return}')
once('document.getElementById("t-land").setAttribute("aria-pressed",m==="land");', 'document.getElementById("t-land").setAttribute("aria-pressed",m==="land");\n  document.getElementById("t-explore").setAttribute("aria-pressed",m==="explore");')
once('  if(m==="land"){\n', '  if(m==="explore"){exFacts(); try{localStorage.setItem("secchi-mode",m)}catch(e){} render(); return;}\n  if(m==="land"){\n')
once('document.getElementById("t-land").addEventListener("click",()=>setMode("land"));', 'document.getElementById("t-land").addEventListener("click",()=>setMode("land"));\ndocument.getElementById("t-explore").addEventListener("click",()=>setMode("explore"));')
once('if(location.hash==="#landscape")mode="land";', 'if(location.hash==="#landscape")mode="land";if(location.hash==="#explore"||/^#short=/.test(location.hash))mode="explore";')
once('ph=m==="land"?', 'ph=m==="explore"?"Find a town, county or state":m==="land"?')
once(' land:"Houses and land whose own ground', ' explore:"Every listing on the site in one list and map, scored on water, trails, forest, landscape, quiet and risk with weights you set, so the property that ticks several boxes rises to the top. Star, hide and note listings, and share your shortlist.",\n land:"Houses and land whose own ground')
SRCL = (' ["FEMA National Flood Hazard Layer (through Esri\'s USA Flood Hazard Areas): flood zones at each listing","https://www.fema.gov/flood-maps/national-flood-hazard-layer"],\n'
        ' ["USGS Protected Areas Database (PAD-US 4.1): public and conservation land next to each listing","https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview"],\n'
        ' ["USDA Forest Service Wildfire Hazard Potential 2023 (through the federal GeoPlatform)","https://research.fs.usda.gov/firelab/products/dataandtools/wildfire-hazard-potential"],\n'
        ' ["FEMA USA Structures: building outlines, for streams that run under or beside a house","https://gis-fema.hub.arcgis.com/pages/usa-structures"],\n'
        ' ["US Census Bureau TIGER/Line primary roads: distance to interstates and freeways","https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html"],\n')
if "FEMA National Flood Hazard Layer" not in h:
    i = h.index("const SRC=[") + len("const SRC=["); h = h[:i + 1] + SRCL + h[i + 1:]
open(page, "w").write(h)
from collections import Counter
print(f"EXPLORE {TODAY}: {len(L):,} listings; flood zone at the house {sum(1 for x in L if x[30] >= 4):,}, on part of the lot {sum(1 for x in L if x[31] >= 4 and x[30] < 4):,}; "
      f"borders public land {sum(1 for x in L if x[32] == 2):,}; wildfire high or very high {sum(1 for x in L if x[33] in (4, 5)):,}; "
      f"freeway within 1 mile {sum(1 for x in L if x[35] is not None and x[35] < 1609):,}; strong on 3+ lenses {sum(1 for x in L if sum(v >= 60 for v in (x[17], x[19], x[22], x[24])) >= 3):,}; "
      f"{round(os.path.getsize(os.path.join(HERE, 'ex.json')) / 1e6, 1)} MB; {round(time.time() - t0)} s", flush=True)
