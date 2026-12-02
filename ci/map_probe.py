import json, time, urllib.request, urllib.parse
UA = "Mozilla/5.0"
def get(url, params):
    url += "?" + urllib.parse.urlencode(params)
    try: return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90).read())
    except Exception as ex: return {"err": str(ex)}
PTS = [("Payson AZ forest", 34.2410, -111.3075), ("Indian River MI", 45.4100, -84.6200), ("Pinetop AZ", 34.1200, -109.9600), ("Crested Butte", 38.8697, -106.9878), ("Ozarks MO", 37.03072, -90.66873)]
pt = lambda la, lo: {"geometry": f"{lo},{la}", "geometryType": "esriGeometryPoint", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects", "returnGeometry": "false", "f": "json"}
B = "https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/"
for svc in ("Public_Access", "Fee_Manager", "Manager_Type_PADUS"):
    d = get(B + svc + "/FeatureServer/0", {"f": "json"}); print(svc, "fields", [f["name"] for f in d.get("fields", [])], d.get("err"), "maxRecords", d.get("maxRecordCount"))
    for nm, la, lo in PTS:
        d = get(B + svc + "/FeatureServer/0/query", {**pt(la, lo), "distance": 300, "units": "esriSRUnit_Meter", "outFields": "*"})
        print(" ", svc, nm, json.dumps([{k: v for k, v in f["attributes"].items() if not k.startswith("Shape") and k not in ("GlobalID", "OBJECTID")} for f in d.get("features", [])])[:700], d.get("error") or d.get("err") or "")
d = get("https://services.arcgis.com/P3ePLMYs2RVChkJx/ArcGIS/rest/services/USA_Flood_Hazard_Reduced_Set_gdb/FeatureServer/0/query",
        {"where": "1=1", "outFields": "esri_symbology,FLD_ZONE", "returnDistinctValues": "true", "returnGeometry": "false", "f": "json"})
print("flood symbology", [f["attributes"] for f in d.get("features", [])][:40], d.get("error"))
