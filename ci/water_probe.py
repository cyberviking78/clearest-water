"""One-off: EPA CyAN lake bloom dataset (EnviroAtlas) and the LimnoSat-US / HydroLakes files on Zenodo."""
import json, urllib.request, io, zipfile, csv
UA = {"User-Agent": "Mozilla/5.0"}
def get(u, t=180): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
try:
    d = json.loads(get("https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/CyanLakes_poly_public/FeatureServer/0?f=json"))
    print("CyAN layer:", d.get("name"), d.get("geometryType"), "fields:", [(f["name"], f.get("alias")) for f in d.get("fields", [])])
    c = json.loads(get("https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/CyanLakes_poly_public/FeatureServer/0/query?where=1%3D1&returnCountOnly=true&f=json"))
    print("count", c)
    s = json.loads(get("https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/CyanLakes_poly_public/FeatureServer/0/query?where=1%3D1&outFields=*&returnGeometry=false&resultRecordCount=3&f=json"))
    for f in s.get("features", []): print("  ", json.dumps(f["attributes"])[:900])
except Exception as ex: print("CyAN service failed", ex)
try:
    z = zipfile.ZipFile(io.BytesIO(get("https://enviroatlas.epa.gov/download/CyanLakes_poly_public_CSV.zip", 300)))
    print("CSV zip:", [(i.filename, i.file_size) for i in z.infolist()])
    for i in z.infolist():
        if i.filename.lower().endswith(".csv"):
            r = list(csv.reader(io.TextIOWrapper(z.open(i), encoding="utf-8", errors="replace")))
            print(i.filename, len(r), "rows; header:", r[0]); [print("  ", x) for x in r[1:4]]
except Exception as ex: print("CSV zip failed", ex)
for rec in ("4139695",):
    try:
        d = json.loads(get(f"https://zenodo.org/api/records/{rec}"))
        print("zenodo", rec, d.get("metadata", {}).get("title"), [(f.get("key"), f.get("size"), f.get("links", {}).get("self")) for f in d.get("files", [])])
    except Exception as ex: print("zenodo failed", ex)
