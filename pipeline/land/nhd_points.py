"""Every NHD waterfall (FCODE 48700) and spring or seep (FCODE 45800) in the country, from the USGS National Hydrography Dataset
map service (hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer, layer 0). The dataset is frozen (NHD was retired in
favor of 3DHP), so this runs once; land/checks.py measures each listing's distance to the nearest of them.
Writes src/waterfalls.json and src/springs.json: [[lat, lon, name], ...]. Usage: nhd_points.py"""
import json, os, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
B = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/0/query"
def get(params, tries=5):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(B, data=urllib.parse.urlencode(params).encode()), timeout=120) as r: return json.load(r)
        except Exception as ex:
            if a == tries - 1: raise
            time.sleep(5 * (a + 1))
def grab(fcode, out):
    ids = sorted(get({"where": f"FCODE={fcode}", "returnIdsOnly": "true", "f": "json"})["objectIds"])
    chunks = [ids[i:i + 1000] for i in range(0, len(ids), 1000)]
    def one(c):
        d = get({"objectIds": ",".join(map(str, c)), "outFields": "GNIS_NAME", "returnGeometry": "true", "outSR": "4326", "f": "json"})
        return [[round(f["geometry"]["y"], 5), round(f["geometry"]["x"], 5), f["attributes"].get("GNIS_NAME") or ""] for f in d["features"] if f.get("geometry")]
    with ThreadPoolExecutor(6) as ex: rows = [r for part in ex.map(one, chunks) for r in part]
    json.dump(rows, open(os.path.join(HERE, "src", out), "w"), separators=(",", ":"))
    print(out, len(rows), "of", len(ids), "named", sum(1 for r in rows if r[2]))
if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "src"), exist_ok=True)
    grab(48700, "waterfalls.json"); grab(45800, "springs.json")
