import json, urllib.request, urllib.parse, time
NHD = "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer"
print(json.load(urllib.request.urlopen(NHD + "/12?f=json", timeout=60)).get("advancedQueryCapabilities", {}))
# the Minnesota lot with a dock (frontage) and the Arkansas lot 55 m from Beaver Lake
lots = {"MN dock": [[-96.04363, 46.75972], [-96.04422, 46.75923], [-96.04453, 46.75899], [-96.04459, 46.75925], [-96.04465, 46.7593], [-96.04394, 46.7599], [-96.04363, 46.75972]],
        "AR 55m": [[-93.87532, 36.38014], [-93.87531, 36.38036], [-93.87587, 36.38037], [-93.87383, 36.38204], [-93.8735, 36.3819], [-93.87298, 36.3816], [-93.87257, 36.38133], [-93.87532, 36.38014]]}
for k, r in lots.items():
    for d in (0, 25, 40, 100):
        t = time.time()
        q = dict(f="json", where="areasqkm>=0.02", geometry=json.dumps({"rings": [r], "spatialReference": {"wkid": 4326}}), geometryType="esriGeometryPolygon", inSR=4326,
                 spatialRel="esriSpatialRelIntersects", distance=d, units="esriSRUnit_Meter", returnCountOnly="true")
        try: out = json.load(urllib.request.urlopen(urllib.request.Request(NHD + "/12/query", urllib.parse.urlencode(q).encode()), timeout=60))
        except Exception as e: out = str(e)
        print(k, d, out, round(time.time() - t, 1), flush=True)
