"""One-off: test the new map-check services from a GitHub runner (round 2)."""
import json, time, urllib.request, urllib.parse, zipfile, io
from concurrent.futures import ThreadPoolExecutor
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
def get(url, params=None, timeout=90):
    if params: url += "?" + urllib.parse.urlencode(params)
    t = time.time()
    try:
        b = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=timeout).read(); return round(time.time() - t, 2), b
    except Exception as ex: return round(time.time() - t, 2), ("ERR " + str(ex)).encode()
def js(b):
    try: return json.loads(b)
    except Exception: return {"raw": b[:200].decode("utf-8", "replace")}
PTS = [("Sebago lakefront", 43.86027, -70.57011), ("Withlacoochee FL river", 28.4290, -82.1690), ("Payson AZ forest", 34.2410, -111.3075),
       ("Crested Butte CO", 38.8697, -106.9878), ("Heber City UT", 40.5366, -111.4102), ("Indian River MI", 45.4100, -84.6200), ("Pinetop AZ", 34.1200, -109.9600)]
pt = lambda la, lo: {"geometry": f"{lo},{la}", "geometryType": "esriGeometryPoint", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects", "returnGeometry": "false", "f": "json"}
EF = "https://services.arcgis.com/P3ePLMYs2RVChkJx/ArcGIS/rest/services/USA_Flood_Hazard_Reduced_Set_gdb/FeatureServer"
s, b = get(EF, {"f": "json"}); print("ESRI flood layers", [(l["id"], l["name"]) for l in js(b).get("layers", [])])
for nm, la, lo in PTS:
    s, b = get(EF + "/0/query", {**pt(la, lo), "outFields": "*"}); d = js(b); print("[ESRIflood]", nm, s, [f["attributes"] for f in d.get("features", [])][:2] or d.get("error") or d.get("raw"))
NF = "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer"
s, b = get(NF, {"f": "json"}); print("NFHL layers", [(l["id"], l["name"]) for l in js(b).get("layers", [])][:40], js(b).get("raw"))
# NFHL load test: 60 points, 4 threads
import random; random.seed(1)
P60 = [(random.uniform(30, 47), random.uniform(-120, -72)) for _ in range(60)]
def nf(p):
    for a in range(4):
        s, b = get(NF + "/28/query", {**pt(*p), "outFields": "FLD_ZONE,ZONE_SUBTY"}, timeout=60)
        if not b.startswith(b"ERR"): return s, a, len(js(b).get("features", []))
        time.sleep(2 * (a + 1))
    return s, 9, -1
t = time.time()
with ThreadPoolExecutor(4) as ex: R = list(ex.map(nf, P60))
print("NFHL 60 pts 4 threads", round(time.time() - t, 1), "s; retries", sum(r[1] for r in R if r[1] < 9), "failed", sum(1 for r in R if r[1] == 9), "with zone", sum(1 for r in R if r[2] > 0), "none", sum(1 for r in R if r[2] == 0))
# NFHL availability layer
for lid in (0, 1):
    s, b = get(NF + f"/{lid}/query", {**pt(43.86027, -70.57011), "outFields": "*"}); print("NFHL layer", lid, s, json.dumps([f["attributes"] for f in js(b).get("features", [])])[:400], js(b).get("raw"))
PA = "https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/Public_Access/FeatureServer/0/query"
for nm, la, lo in PTS:
    s, b = get(PA, {**pt(la, lo), "distance": 300, "units": "esriSRUnit_Meter", "outFields": "Mang_Type,Mang_Name,Des_Tp,Unit_Nm,Pub_Access,GAP_Sts,GIS_Acres,Category"})
    d = js(b); print("[PADUS]", nm, s, json.dumps([f["attributes"] for f in d.get("features", [])])[:500], d.get("error"))
s, b = get("https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services", {"f": "json"})
print("PADUS-like services", [x["name"] for x in js(b).get("services", []) if any(k in x["name"].lower() for k in ("pad", "fee", "manager", "public", "protect", "designation", "easement", "wildfire", "hazard"))])
GP = "https://imagery.geoplatform.gov/iipp/rest/services/Fire_Aviation/USFS_EDW_RMRS_WildfireHazardPotentialClassified/ImageServer"
for nm, la, lo in PTS:
    s, b = get(GP + "/identify", {"geometry": json.dumps({"x": lo, "y": la, "spatialReference": {"wkid": 4326}}), "geometryType": "esriGeometryPoint", "returnGeometry": "false", "returnCatalogItems": "false", "f": "json"})
    print("[WHP geoplatform]", nm, s, b[:250])
s, b = get("https://www.fs.usda.gov/rds/archive/products/RDS-2015-0047-4/RDS-2015-0047-4_Data.zip", timeout=600)
print("RDS zip", s, "s", len(b))
if len(b) > 1e6:
    z = zipfile.ZipFile(io.BytesIO(b)); print([(i.filename, i.file_size) for i in z.infolist()][:40])
ST = "https://services2.arcgis.com/FiaPA4ga0iQKduv3/ArcGIS/rest/services/USA_Structures_View/FeatureServer/0/query"
for nm, la, lo in PTS:
    s, b = get(ST, {**pt(la, lo), "distance": 120, "units": "esriSRUnit_Meter", "outFields": "OCC_CLS,PRIM_OCC,SQFEET,HEIGHT", "returnGeometry": "true", "outSR": 4326, "geometryPrecision": 6})
    d = js(b); fs = d.get("features", []); print("[STRUCT]", nm, s, len(fs), [f["attributes"] for f in fs][:3], len(json.dumps(fs[0]["geometry"])) if fs else 0, d.get("error"))
