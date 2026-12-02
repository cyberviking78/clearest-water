"""One-off: locate the CyAN lakes (EnviroAtlas FGDB polygons) and match them to the site's lakes by point-in-polygon."""
import urllib.request, io, zipfile, os, json, sys
os.makedirs("out", exist_ok=True)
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
json.dump({"match": match, "centroid": cent}, open("out/cyan_match.json", "w"))
print("site lakes", len(pts), "inside a CyAN lake", len(match))
