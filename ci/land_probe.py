"""One-off: soil survey (SDA) and 3DEP sample queries, and the new Redfin feed columns."""
import json, time, urllib.request, urllib.parse, csv, io, sys
sys.path.insert(0, "ci"); import rfjson
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
def post(u, data, ct="application/json"):
    r = urllib.request.Request(u, data=data.encode(), headers={"User-Agent": UA, "Content-Type": ct}, method="POST")
    with urllib.request.urlopen(r, timeout=120) as x: return x.read().decode()
# Ozark bluff country, Shenandoah, Adirondacks, Michigan flat, Sierra granite
pts = [(1, 37.0, -91.51), (2, 38.55, -78.37), (3, 44.15, -73.9), (4, 44.46, -84.74), (5, 39.1, -120.03), (6, 36.95, -91.48), (7, 35.6, -83.5)]
vals = ",".join(f"({i},{lon:.6f},{lat:.6f})" for i, lat, lon in pts)
q = f"""SELECT p.id, m.mukey, mu.muname, m.d,
 (SELECT SUM(c.comppct_r) FROM component c WHERE c.mukey=m.mukey AND (c.compname LIKE 'Rock outcrop%' OR c.compname LIKE 'Rock land%' OR c.compname LIKE 'Rubble land%')) AS rock
FROM (VALUES {vals}) AS p(id,x,y)
CROSS APPLY (SELECT mp.mukey, MIN(mp.mupolygongeo.STDistance(geometry::Point(p.x,p.y,4326))) AS d FROM mupolygon mp
   WHERE mp.mupolygongeo.STIntersects(geometry::Point(p.x,p.y,4326).STBuffer(0.0012))=1 GROUP BY mp.mukey) m
JOIN mapunit mu ON mu.mukey=m.mukey ORDER BY p.id, m.d"""
t = time.time()
try:
    r = post("https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest", json.dumps({"query": q, "format": "JSON+COLUMNNAME"}))
    print("SDA", round(time.time() - t, 1), "s"); print(r[:3000])
except Exception as ex:
    print("SDA failed", ex, getattr(ex, "read", lambda: b"")()[:1500])
# 3DEP: 13 samples around each point
import math
P = []
for i, lat, lon in pts:
    for dx, dy in [(0, 0), (50, 0), (-50, 0), (0, 50), (0, -50)] + [(100 * math.cos(a * math.pi / 4), 100 * math.sin(a * math.pi / 4)) for a in range(8)]:
        P.append([round(lon + dx / (111320 * math.cos(math.radians(lat))), 6), round(lat + dy / 110540, 6)])
g = json.dumps({"points": P, "spatialReference": {"wkid": 4326}})
t = time.time()
for url in ["https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples"]:
    try:
        r = post(url, urllib.parse.urlencode({"geometry": g, "geometryType": "esriGeometryMultipoint", "returnFirstValueOnly": "true", "outFields": "", "f": "json"}),
                 "application/x-www-form-urlencoded")
        d = json.loads(r); s = d.get("samples")
        print("3DEP", round(time.time() - t, 1), "s", len(s or []), "samples;", r[:400] if not s else [(x.get("locationId"), x.get("value"), x.get("resolution")) for x in s[:15]])
    except Exception as ex:
        print("3DEP failed", ex, getattr(ex, "read", lambda: b"")()[:800])
# Redfin feed columns
w, e, s_, n = -91.6, -91.4, 36.9, 37.1
poly = urllib.parse.quote(f"{w} {s_},{e} {s_},{e} {n},{w} {n},{w} {s_}")
u = (f"https://www.redfin.com/stingray/api/gis-csv?al=1&min_price=100000&max_price=750000&num_homes=350&ord=redfin-recommended-asc"
     f"&page_number=1&poly={poly}&sf=1,2,3,5,6,7&status=9&uipt=1,5&v=8")
body = rfjson.fetch_csv(u)
rows = list(csv.reader(io.StringIO(body)))
print("feed rows", len(rows) - 1, "lines", body.count("\n"), "cols", set(len(r) for r in rows))
for r in rows[1:6]:
    print(json.dumps(dict(zip(rows[0][20:], r[20:])))[:900])
print("with remarks", sum(1 for r in rows[1:] if r[36]), "with photos", sum(1 for r in rows[1:] if r[32]))
