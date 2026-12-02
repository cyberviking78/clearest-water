"""Add the lakes that look clear by satellite to the property search, in Chad's chosen states (Dec 2, 2026).
States: MI, MN, WI, VT, NH, ME, NY, NC (Chad, Dec 2: everywhere else the Lakes tab's "Zillow waterfront nearby" links are enough).
For each lake in sat_lakes.json in those states (4,664 lakes, none measured):
  - its outline: the USGS NHD medium-resolution waterbody under its deepest point (hydro.nationalmap.gov nhd layer 10), saved as the
    shoreline the on-the-water test uses (shore/<ST>.json, key "<ST>_<index>", method "nhd-medium");
  - a props.json entry like the measured lakes', with "sat": true and the estimate as its value ("about 16-22 ft by satellite"),
    "rk": null (not ranked), "on_only": true (only listings whose lot reaches the shore; there's no "near" tier), and a search box
    around the outline plus 150 m;
  - the matching Property-tab row in the page's PR table (same index), so the tab and the map show it.
prefetch.py makes one Redfin search per satellite lake (all listings, no waterfront-filter search: "near" needs the MLS flag, and
these lakes keep only listings on the shore), and up/run_up.py leaves them out (the Upscale tab is for measured clarity).
Idempotent: lakes already added (same NHD outline or deepest point) are skipped. Usage: sat_search.py page.html"""
import json, math, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from shapely.geometry import shape, Point, mapping
from shapely import STRtree
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
STATES = ["MI", "MN", "WI", "VT", "NH", "ME", "NY", "NC"]
page = sys.argv[1]
S = json.load(open(os.path.join(HERE, "sat_lakes.json")))
P = json.load(open(os.path.join(PL, "props.json")))
h = open(page).read()
m = re.search(r"const PR=(\{.*?\});\n", h, re.S); PR = json.loads(m.group(1))
for st in STATES: assert len(PR.get(st, [])) == len(P.get(st, [])), f"{st}: PR and props.json differ in length"
# ---- counties, for the row's county name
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
CG, CN = [], []
for g in T["objects"]["counties"]["geometries"]:
    if not g.get("arcs"): continue
    polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
    try: CG.append(shape({"type": "MultiPolygon", "coordinates": [[ring(r) for r in p] for p in polys]}).buffer(0)); CN.append((g.get("properties") or {}).get("name", ""))
    except Exception: pass
CT = STRtree(CG)
def county(lon, lat):
    for j in CT.query(Point(lon, lat), predicate="intersects"): return CN[j]
    return ""
# ---- outlines from NHD (cached)
OC = os.path.join(HERE, "src", "sat_outlines.json"); outl = json.load(open(OC)) if os.path.exists(OC) else {}
URL = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/10/query"
def outline(x):
    k = f"{x[2]:.5f},{x[3]:.5f}"
    if k in outl: return
    for a in range(3):
        try:
            q = urllib.parse.urlencode({"geometry": f"{x[3]},{x[2]}", "geometryType": "esriGeometryPoint", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects",
                                        "outFields": "COMID,GNIS_NAME,AREASQKM", "returnGeometry": "true", "outSR": 4326, "geometryPrecision": 5,
                                        "maxAllowableOffset": 0.00005, "f": "json"}).encode()
            d = json.load(urllib.request.urlopen(urllib.request.Request(URL, data=q), timeout=60))
            f = sorted(d.get("features", []), key=lambda f: -(f["attributes"].get("AREASQKM") or 0))
            if not f: outl[k] = None; return
            g = f[0]["geometry"]; outl[k] = [f[0]["attributes"].get("COMID"), {"type": "Polygon", "coordinates": g["rings"]}]; return
        except Exception: time.sleep(3 * (a + 1))
todo = [x for x in S["L"] if x[0] in STATES]
with ThreadPoolExecutor(12) as ex: list(ex.map(outline, todo))
json.dump(outl, open(OC, "w"), separators=(",", ":"))
print(f"outlines: {sum(1 for x in todo if outl.get(f'{x[2]:.5f},{x[3]:.5f}'))} of {len(todo)}", flush=True)
# ---- entries
def zurl(b, kw):
    fs = {"sort": {"value": "globalrelevanceex"}, "price": {"min": 100000, "max": 750000}, "tow": {"value": False}, "mf": {"value": False}, "con": {"value": False},
          "apa": {"value": False}, "apco": {"value": False}, "manu": {"value": False}}
    if kw: fs["att"] = {"value": kw}
    return "https://www.zillow.com/homes/for_sale/?searchQueryState=" + urllib.parse.quote(json.dumps(
        {"pagination": {}, "isMapVisible": True, "isListVisible": True, "mapBounds": {"west": b[0], "east": b[1], "south": b[2], "north": b[3]}, "filterState": fs},
        separators=(",", ":")))
added = {st: 0 for st in STATES}
for st in STATES:
    shore = json.load(open(os.path.join(PL, "shore", f"{st}.json"))) if os.path.exists(os.path.join(PL, "shore", f"{st}.json")) else {}
    have = {e.get("comid") for e in P.get(st, []) if e.get("comid")} | {tuple(e.get("dot") or []) for e in P.get(st, []) if e.get("sat")}
    for x in todo:
        if x[0] != st: continue
        o = outl.get(f"{x[2]:.5f},{x[3]:.5f}")
        if not o: continue
        comid, geom = o
        if comid in have or (x[2], x[3]) in have: continue
        g = shape(geom)
        if g.is_empty or not g.is_valid and g.buffer(0).is_empty: continue
        w, s_, e_, n = g.bounds; pad_y = 150 / 110540; pad_x = 150 / (111320 * math.cos(math.radians(x[2])))
        box = [round(w - pad_x, 5), round(e_ + pad_x, 5), round(s_ - pad_y, 5), round(n + pad_y, 5)]
        name = x[1] or "Unnamed lake"; cty = county(x[3], x[2])
        v = f"about {x[5]}–{x[7]} ft by satellite"
        i = len(P.setdefault(st, []))
        P[st].append({"t": "lake", "n": name, "rk": None, "v": v, "c": cty, "z": zurl(box, "waterfront"), "za": zurl(box, None), "lw": [],
                      "lat": x[2], "lon": x[3], "dot": [x[2], x[3]], "sat": True, "on_only": True, "comid": comid, "est": [x[5], x[6], x[7]],
                      "dwl": x[4], "acres": x[8], "added": "2026-12-02 satellite"})
        shore[f"{st}_{i}"] = {"name": name, "method": "nhd-medium", "matched": [name], "geom": geom}
        PR.setdefault(st, []).append(["l", name, None, v, [box[2], box[3], box[0], box[1]], [[cty, ""]] if cty else [], [x[2], x[3]], None])
        added[st] += 1; have.add(comid)
    json.dump(shore, open(os.path.join(PL, "shore", f"{st}.json"), "w"), separators=(",", ":"))
json.dump(P, open(os.path.join(PL, "props.json"), "w"), ensure_ascii=False)
h = h[:m.start(1)] + json.dumps(PR, separators=(",", ":"), ensure_ascii=False) + h[m.end(1):]
# ---- the Property tab: say what the figure is
old = '''r[2]?`#${r[2]} ${r[0]==="l"?"clearest lake":"clearest river"} · ${esc(r[3])}'''
if "Clear by satellite ·" not in h:
    assert h.count(old) == 1, "Property tab row text not found"
    h = h.replace(old, '''/satellite/.test(r[3]||"")?`Clear by satellite · ${esc(r[3].replace(" by satellite",""))} · not measured`:r[2]?`#${r[2]} ${r[0]==="l"?"clearest lake":"clearest river"} · ${esc(r[3])}''')
    # thousands of satellite lakes: list one only when it has a listing (the Lakes tab lists them all)
    old3 = '''    if(only||nw||WTD())shown=shown.filter(([r,wi])=>listingsFor(k,wi,pt,nw).length);'''
    assert h.count(old3) == 1, "Property tab filter not found"
    h = h.replace(old3, '''    shown=shown.filter(([r,wi])=>!/satellite/.test(r[3]||"")||listingsFor(k,wi,pt,nw).length);\n''' + old3)
# ---- map popups: name the estimate instead of "clear, unmeasured"
old = '''st:k,rank:r[2]}}));'''
if old in h:
    h = h.replace(old, '''st:k,rank:r[2],v:r[3]}}));''')
    old2 = '''w.fsb?"clear blue ":"clear, unmeasured "}'''
    assert h.count(old2) == 1, "popup text not found"
    h = h.replace(old2, '''w.fsb?"clear blue ":/satellite/.test(w.v||"")?`clear by satellite (${esc(w.v.replace(" by satellite",""))}) `:"clear, unmeasured "}''')
open(page, "w").write(h)
print("added to the property search:", added, "total", sum(added.values()))
