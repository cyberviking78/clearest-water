"""One-off: test the new map-check services from a GitHub runner."""
import json, time, urllib.request, urllib.parse
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
def get(url, params=None, data=None, timeout=60):
    if params: url += "?" + urllib.parse.urlencode(params)
    t = time.time()
    try:
        b = urllib.request.urlopen(urllib.request.Request(url, data=data, headers={"User-Agent": UA}), timeout=timeout).read()
        return round(time.time() - t, 2), b
    except Exception as ex: return round(time.time() - t, 2), str(ex).encode()
PTS = [("Sebago lakefront", 43.86027, -70.57011), ("Withlacoochee FL river", 28.4290, -82.1690), ("Payson AZ forest", 34.2410, -111.3075),
       ("Crested Butte CO", 38.8697, -106.9878), ("Heber City UT", 40.5366, -111.4102), ("Indian River MI", 45.4100, -84.6200)]
def show(name, url, params, keep=600):
    for nm, la, lo in PTS:
        p = {k: (v.format(lat=la, lon=lo) if isinstance(v, str) else v) for k, v in params.items()}
        s, b = get(url, p); print(f"[{name}] {nm} {s}s {b[:keep].decode('utf-8', 'replace')}", flush=True)
pt = {"geometry": "{lon},{lat}", "geometryType": "esriGeometryPoint", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects", "returnGeometry": "false", "f": "json"}
show("NFHL28", "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query", {**pt, "outFields": "FLD_ZONE,ZONE_SUBTY,SFHA_TF"})
s, b = get("https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer", {"f": "json"}); print("NFHL layers", s, b[:1500])
s, b = get("https://services.arcgis.com/P3ePLMYs2RVChkJx/ArcGIS/rest/services/USA_Flood_Hazard_Reduced_Set_gdb/FeatureServer", {"f": "json"}); print("ESRI flood", s, b[:800])
show("ESRIflood0", "https://services.arcgis.com/P3ePLMYs2RVChkJx/ArcGIS/rest/services/USA_Flood_Hazard_Reduced_Set_gdb/FeatureServer/0/query", {**pt, "outFields": "*"})
show("PADUS_PA", "https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/Public_Access/FeatureServer/0/query", {**pt, "distance": 150, "units": "esriSRUnit_Meter", "outFields": "*"}, 900)
s, b = get("https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services", {"f": "json"}); print("PADUS services", s, b[:2500])
show("WHP23", "https://apps.fs.usda.gov/fsgisx01/rest/services/RDW_Wildfire/RMRS_WildfireHazardPotential_Classified_2023/ImageServer/identify",
     {"geometry": '{{"x":{lon},"y":{lat},"spatialReference":{{"wkid":4326}}}}', "geometryType": "esriGeometryPoint", "returnGeometry": "false", "returnCatalogItems": "false", "f": "json"})
s, b = get("https://apps.fs.usda.gov/fsgisx01/rest/services/RDW_Wildfire/RMRS_WildfireHazardPotential_Classified_2023/ImageServer", {"f": "json"}); print("WHP info", s, b[:1500])
show("STRUCT", "https://services2.arcgis.com/FiaPA4ga0iQKduv3/ArcGIS/rest/services/USA_Structures_View/FeatureServer/0/query",
     {**pt, "distance": 60, "units": "esriSRUnit_Meter", "outFields": "OCC_CLS,PRIM_OCC,SQFEET,HEIGHT", "returnGeometry": "true", "outSR": 4326, "geometryPrecision": 6}, 700)
s, b = get("https://www2.census.gov/geo/tiger/TIGER2024/PRIMARYROADS/tl_2024_us_primaryroads.zip", timeout=120); print("TIGER primary roads", s, len(b))
