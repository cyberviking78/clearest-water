"""Clear by satellite (Dec 2, 2026): lakes with no clarity measurements whose satellite colour says they're clear.
Source: LimnoSat-US (Topp, Pavelsky and others, 2020; Zenodo record 4139695): Landsat surface reflectance for about 56,800 US lakes
of roughly 25 acres and up, 1984-2020. ../wild/lake_color.json holds each lake's typical summer colour (median dominant wavelength
of cloud-free June-September images, 2013-2020); src/hydrolakes/HydroLakes_DP.* (same record) places each lake by its deepest point.
Calibration: the site's measured lakes (props.json, long-term Secchi averages from the Water Quality Portal) matched to the deepest
point inside each lake's outline box (the deepest of them, i.e. the main basin): 682 lakes. By summer colour:
   470-490 nm  median 25 ft (middle half 21-32 ft), 96% at 15 ft or clearer
   490-500 nm  median 19 ft (16-22 ft), 96% at 15 ft or clearer
   500-510 nm  median 16 ft (15-17 ft), 77% at 15 ft or clearer
   510+ nm     median about 9 ft, mostly under 15 ft
The measured lakes on the site are mostly clear ones, so colour bands above 505 nm are thinly represented; this step only keeps
lakes of 500 nm or bluer (at least 8 summer images), where the evidence is strongest, and calls the figure an estimate.
Each kept lake is named and sized from the USGS National Hydrography Dataset waterbody under its deepest point (hydro.nationalmap.gov,
layer 10, the medium-resolution waterbodies, which answer a point query in under a second; cached in src/sat_names.json) and placed in a state with the Census state outlines (../../map/counties-10m.json).
Lakes already measured (a measured lake's outline box holding the point) are left out.
Writes sat_lakes.json: {"bands": [...], "L": [[state, name, lat, lon, colour nm, est low ft, est mid ft, est high ft, acres, images]]}.
The deepest points aren't kept in the repository (12 MB); to re-run, download them first:
  for e in shp shx dbf prj cpg; do curl -L -o pipeline/water/src/hydrolakes/HydroLakes_DP.$e \
    https://zenodo.org/api/records/4139695/files/HydroLakes_DP.$e/content; done
Usage: sat_lakes.py   (NAMES_ONLY=1 just fills the name cache)"""
import json, math, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, shapefile
from shapely.geometry import shape, Point
from shapely import STRtree
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
BANDS = [(470, 490, 21, 25, 32), (490, 500, 16, 19, 22)]     # nm low, nm high, est low/mid/high ft (middle half of measured lakes)
def band(d):
    for lo, hi, a, m, b in BANDS:
        if lo <= d <= hi: return a, m, b
    if d < 470: return BANDS[0][2:]
    return None
# ---- state outlines from the site's own topojson
T = json.load(open(os.path.join(REPO, "map", "counties-10m.json")))
sc, tr = T["transform"]["scale"], T["transform"]["translate"]
arcs = []
for a in T["arcs"]:
    x = y = 0; pts = []
    for dx, dy in a: x += dx; y += dy; pts.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
    arcs.append(pts)
def ring(ix):
    out = []
    for i in ix: out += (arcs[i] if i >= 0 else arcs[~i][::-1])[(1 if out else 0):]
    return out
FIPS = {"01": "AL", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE", "11": "DC", "12": "FL", "13": "GA", "16": "ID", "17": "IL", "18": "IN", "19": "IA",
        "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH",
        "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND", "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD", "47": "TN", "48": "TX",
        "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV", "55": "WI", "56": "WY"}
SG, SN = [], []
for g in T["objects"]["states"]["geometries"]:
    st = FIPS.get(g.get("id"))
    if not st: continue
    polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
    geo = {"type": "MultiPolygon", "coordinates": [[ring(r) for r in p] for p in polys]}
    SG.append(shape(geo).buffer(0)); SN.append(st)
STREE = STRtree(SG)
def state_of(lon, lat):
    p = Point(lon, lat)
    for j in STREE.query(p, predicate="intersects"): return SN[j]
    j = STREE.nearest(p); return SN[j] if SG[j].distance(p) < 0.05 else None
# ---- lakes and colours
COL = json.load(open(os.path.join(PL, "wild", "lake_color.json")))
r = shapefile.Reader(os.path.join(HERE, "src", "hydrolakes", "HydroLakes_DP"))
best = {}
for s, rec in zip(r.iterShapes(), r.iterRecords()):
    if rec[1] != "dp": continue
    hid = str(rec[2]); c = COL.get(hid)
    if not c or c[1] < 8 or c[0] > 500: continue
    lon, lat = s.points[0]
    if hid not in best or rec[0] > best[hid][2]: best[hid] = (lat, lon, rec[0], c[0], c[1])
# measured lakes: drop points inside a measured lake's box
P = json.load(open(os.path.join(PL, "props.json")))
boxes = []
for g, v in P.items():
    for e in v:
        if e.get("t") == "lake" and e.get("z"):
            q = json.loads(urllib.parse.unquote(e["z"].split("=", 1)[1]))["mapBounds"]; boxes.append((q["south"], q["north"], q["west"], q["east"]))
def measured(lat, lon): return any(s <= lat <= n and w <= lon <= e for s, n, w, e in boxes)
cands = [(hid, *v) for hid, v in best.items() if not measured(v[0], v[1])]
print(f"{len(best)} lakes read 500 nm or bluer; {len(cands)} have no measurement on the site", flush=True)
# ---- names and sizes from NHD (cached)
NC = os.path.join(HERE, "src", "sat_names.json"); names = json.load(open(NC)) if os.path.exists(NC) else {}
URL = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/10/query"   # medium resolution (NHDPlus): fast point lookups
def nhd(c):
    hid, lat, lon = c[0], c[1], c[2]
    if hid in names: return
    for a in range(3):
        try:
            q = urllib.parse.urlencode({"geometry": f"{lon},{lat}", "geometryType": "esriGeometryPoint", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects",
                                        "outFields": "GNIS_NAME,AREASQKM,FCODE", "returnGeometry": "false", "f": "json"}).encode()
            d = json.load(urllib.request.urlopen(urllib.request.Request(URL, data=q), timeout=60))
            f = sorted(d.get("features", []), key=lambda f: -(f["attributes"].get("AREASQKM") or 0))
            names[hid] = [(f[0]["attributes"].get("GNIS_NAME") or "") if f else "", round((f[0]["attributes"].get("AREASQKM") or 0) * 247.105) if f else None]; return
        except Exception: time.sleep(3 * (a + 1))
t0 = time.time(); done = [0]
def job(c):
    nhd(c); done[0] += 1
    if done[0] % 500 == 0:
        print(done[0], "of", len(cands), round((time.time() - t0) / 60, 1), "min", flush=True); json.dump(names, open(NC, "w"))
with ThreadPoolExecutor(12) as ex: list(ex.map(job, cands))
json.dump(names, open(NC, "w"))
if os.environ.get("NAMES_ONLY"): sys.exit()
L = []
for hid, lat, lon, dist, d, n in cands:
    st = state_of(lon, lat)
    if not st: continue
    nm, acres = names.get(hid, ["", None]); nm = (nm or "").strip()
    a, m, b = band(d)
    L.append([st, nm, round(lat, 5), round(lon, 5), d, a, m, b, acres, n])
L.sort(key=lambda x: (x[0], x[4], -(x[8] or 0)))
json.dump(dict(bands=BANDS, n_cal=682, L=L), open(os.path.join(HERE, "sat_lakes.json"), "w"), separators=(",", ":"), ensure_ascii=False)
from collections import Counter
print("clear by satellite:", len(L), "lakes;", dict(Counter(x[0] for x in L).most_common(12)), "named", sum(1 for x in L if x[1]))
