import json, urllib.request, urllib.parse
def g(u, data=None):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(u, data, {"User-Agent": "x"}), timeout=60))
    except Exception as e: return {"exc": str(e)[:200]}
for u in ["https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_mngeo/plan_parcels_open/FeatureServer?f=json",
          "https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_mngeo/plan_parcels_open/MapServer?f=json",
          "https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_mngeo?f=json"]:
    d = g(u); print("MN", u[-60:], [(l.get("id"), l.get("name"), l.get("geometryType")) for l in d.get("layers", [])] or [s.get("name") for s in d.get("services", [])][:30] or d)
L = json.load(open("listings.json"))
mn = [r for r in L["MN"] if r[1] == 0][:3]
for lyr in ["FeatureServer/0", "FeatureServer/1", "FeatureServer/2", "MapServer/0", "MapServer/1", "MapServer/2"]:
    for r in mn[:2]:
        q = dict(f="json", geometry=f"{r[17]},{r[16]}", geometryType="esriGeometryPoint", inSR=4326, spatialRel="esriSpatialRelIntersects", outFields="*", returnGeometry="false")
        d = g(f"https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_mngeo/plan_parcels_open/{lyr}/query?" + urllib.parse.urlencode(q))
        print("MN", lyr, len(d.get("features", [])), str(d.get("error") or d.get("exc") or (d["features"][0]["attributes"] if d.get("features") else ""))[:200])
tx = [r for r in L["TX"] if r[1] == 0][:3]
for r in tx:
    q = dict(geometry=f"{r[17]},{r[16]}", geometryType="esriGeometryPoint", sr=4326, layers="all:0", tolerance=0, mapExtent=f"{r[17]-.01},{r[16]-.01},{r[17]+.01},{r[16]+.01}", imageDisplay="600,600,96", returnGeometry="false", f="json")
    d = g("https://feature.geographic.texas.gov/arcgis/rest/services/Parcels/stratmap_land_parcels_48_most_recent/MapServer/identify?" + urllib.parse.urlencode(q))
    print("TX identify", len(d.get("results", [])), str(d.get("error") or d.get("exc") or "")[:200])
    d = g("https://feature.geographic.texas.gov/arcgis/rest/services/Parcels/stratmap_land_parcels_48_most_recent/MapServer?f=json")
    print("TX layers", [(l.get("id"), l.get("name")) for l in d.get("layers", [])][:6], d.get("exc"))
    break
