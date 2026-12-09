import json, sys, time, urllib.request, urllib.parse, random
SRC = {
 "FL": "https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer/0",
 "WI": "https://services3.arcgis.com/n6uYoouQZW75n5WI/arcgis/rest/services/Wisconsin_Statewide_Parcels/FeatureServer/0",
 "ME": "https://services1.arcgis.com/RbMX0mRVOFNTdLzd/ArcGIS/rest/services/Parcels/FeatureServer/38",
 "ME2": "https://gis.maine.gov/mapservices/rest/services/mrs/Maine_Parcels_Unorganized_Territory/MapServer/0",
 "NC": "https://services.nconemap.gov/secure/rest/services/NC1Map_Parcels/FeatureServer/1",
 "VT": "https://services1.arcgis.com/BkFxaEFNwHqX3tAw/ArcGIS/rest/services/VTPARCELS_Stacked_Polygons/FeatureServer/3",
 "NY": "https://gisservices.its.ny.gov/arcgis/rest/services/NYS_Tax_Parcels_Public/FeatureServer/1",
 "NY2": "https://nysgeohub.ny.gov/arcgis/rest/services/Parcels/NYS_Tax_Parcels_Public/FeatureServer/1",
 "MN": "https://enterprise.gisdata.mn.gov/aghost/rest/services/us_mn_state_mngeo/plan_parcels_open/FeatureServer/1",
 "MA": "https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Property_Tax_Parcels/FeatureServer/0",
 "OR": "https://gis.odf.oregon.gov/ags1/rest/services/WebMercator/StatewideTaxLots/MapServer/0",
 "NH": "https://nhgeodata.unh.edu/nhgeodata/rest/services/CAD/ParcelMosaic/MapServer/1",
 "IN": "https://gisdata.in.gov/server/rest/services/Hosted/Parcel_Boundaries_of_Indiana_Current/FeatureServer/0",
 "MT": "https://gis.dnrc.mt.gov/arcgis/rest/services/DNRALL/Cadastral/FeatureServer/0",
 "AR": "https://gis.arkansas.gov/arcgis/rest/services/FEATURESERVICES/Planning_Cadastre/FeatureServer/6",
 "TX": "https://feature.geographic.texas.gov/arcgis/rest/services/Parcels/stratmap_land_parcels_48_most_recent/MapServer/0",
}
L = json.load(open(sys.argv[1])); out = {}
for k, url in SRC.items():
    st = k[:2]; rows = [r for g in ([st] + (["FS", "SP"] if st == "FL" else [])) for r in L.get(g, []) if r[1] == 0 and r[16]]
    random.seed(1); pts = random.sample(rows, min(6, len(rows)))
    res = []
    for r in pts:
        q = dict(f="json", geometry=f"{r[17]},{r[16]}", geometryType="esriGeometryPoint", inSR=4326, spatialRel="esriSpatialRelIntersects",
                 outFields="*", returnGeometry="true", outSR=4326)
        t = time.time()
        try:
            d = json.load(urllib.request.urlopen(url + "/query?" + urllib.parse.urlencode(q), timeout=60))
            if "error" in d: res.append(("err", str(d["error"])[:150])); continue
            fs = d.get("features", [])
            res.append(("ok", len(fs), round(time.time() - t, 1), list(fs[0]["attributes"])[:10] if fs else None))
        except Exception as e: res.append(("fail", str(e)[:150]))
    out[k] = res; print(k, res, flush=True)
N = "https://api.water.usgs.gov/nldi/linked-data"
nl = []
for r in [r for r in L["FS"] if r[1] == 0][:3]:
    try:
        u = N + "/comid/position?f=json&coords=" + urllib.parse.quote(f"POINT({r[17]} {r[16]})")
        d = json.load(urllib.request.urlopen(u, timeout=60)); c = d["features"][0]["properties"]["comid"]
        um = json.load(urllib.request.urlopen(f"{N}/comid/{c}/navigation/UM/flowlines?f=json&distance=20", timeout=60))
        dm = json.load(urllib.request.urlopen(f"{N}/comid/{c}/navigation/DM/flowlines?f=json&distance=20", timeout=60))
        nl.append(("ok", c, len(um.get("features", [])), len(dm.get("features", [])), list(um["features"][0]["properties"]) if um.get("features") else None))
    except Exception as e: nl.append(("fail", str(e)[:150]))
print("NLDI", nl, flush=True)
json.dump(dict(parcels=out, nldi=nl), open("probe_out.json", "w"), indent=1)
