"""Match the site's lakes to EPA CyAN lakes by location (Dec 2, 2026): each lake's map dot (props.json "dot", on the water) inside a
CyAN lake outline (EnviroAtlas CyanLakes_poly_public FGDB). Writes src/cyan_match.json {"match": {"ST|lake name": COMID},
"centroid": {COMID: [lat, lon]}}, which water_notes.py reads. Needs pyogrio, geopandas, shapely and the enviroatlas.epa.gov
download, so it runs on a GitHub runner (the Claude workspace can't reach that host); re-run when lakes are added to props.json.
Usage (from the repository root): python3 pipeline/water/cyan_match.py"""
import urllib.request, io, zipfile, os, json, sys
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "src")
b = urllib.request.urlopen(urllib.request.Request("https://enviroatlas.epa.gov/download/CyanLakes_poly_public_FGDB.zip", headers={"User-Agent": "Mozilla/5.0"}), timeout=600).read()
zipfile.ZipFile(io.BytesIO(b)).extractall("fgdb"); print(os.listdir("fgdb"))
import pyogrio, shapely
from shapely import Point
gdb = [r for r, ds, fs in os.walk("fgdb") if r.endswith(".gdb")] or [os.path.join("fgdb", d) for d in os.listdir("fgdb")]
gdb = gdb[0]; print("gdb", gdb, os.listdir(gdb)[:8])
print(pyogrio.list_layers(gdb))
lay = pyogrio.list_layers(gdb)[0][0]
df = pyogrio.read_dataframe(gdb, layer=lay).to_crs(4326)
print(df.columns.tolist()[:12], len(df))
P = json.load(open("pipeline/props.json"))
pts = []
for g, v in P.items():
    for i, e in enumerate(v):
        if e.get("t") != "lake" or not e.get("dot"): continue
        st = e.get("st") or ("FL" if g == "FS" else g)
        pts.append((f"{st}|{e['n']}", Point(e["dot"][1], e["dot"][0])))
tree = shapely.STRtree(df.geometry.values)
match = {}
for k, p in pts:
    for j in tree.query(p, predicate="within"):
        match[k] = int(df.iloc[j]["COMID"]); break
cent = {int(r.COMID): [round(r.geometry.representative_point().y, 4), round(r.geometry.representative_point().x, 4)] for r in df.itertuples()}
json.dump({"match": match, "centroid": cent}, open(os.path.join(OUT, "cyan_match.json"), "w"))
print("site lakes", len(pts), "inside a CyAN lake", len(match))
