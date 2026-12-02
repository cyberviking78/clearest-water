"""One-off: soil survey (SDA) point query and 3DEP exportImage tiles."""
import json, time, urllib.request, urllib.parse, sys, struct
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
def post(u, data, ct="application/json"):
    r = urllib.request.Request(u, data=data.encode(), headers={"User-Agent": UA, "Content-Type": ct}, method="POST")
    with urllib.request.urlopen(r, timeout=180) as x: return x.read()
pts = [(1, 37.0, -91.51), (2, 38.55, -78.37), (3, 44.15, -73.9), (4, 44.46, -84.74), (5, 39.1, -120.03), (6, 36.95, -91.48), (7, 35.6, -83.5)]
import random; random.seed(1)
pts += [(100 + i, 35 + random.random() * 8, -110 + random.random() * 30) for i in range(33)]
vals = ",".join(f"({i},{lon:.6f},{lat:.6f})" for i, lat, lon in pts)
q = f"""SELECT p.id, mp.mukey, mp.mupolygongeo.STDistance(p.g) AS d
FROM (SELECT v.id, geometry::Point(v.x, v.y, 4326) AS g FROM (VALUES {vals}) AS v(id,x,y)) AS p
JOIN mupolygon mp ON mp.mupolygongeo.STIntersects(p.g.STBuffer(0.0012))=1"""
t = time.time()
try:
    r = json.loads(post("https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest", json.dumps({"query": q, "format": "JSON+COLUMNNAME"})))
    tab = r.get("Table", []); print("SDA points", round(time.time() - t, 1), "s", len(tab) - 1, "rows", tab[:12])
    keys = sorted({x[1] for x in tab[1:]})
    q2 = f"""SELECT mu.mukey, mu.muname, (SELECT SUM(c.comppct_r) FROM component c WHERE c.mukey=mu.mukey AND (c.compname LIKE 'Rock outcrop%' OR c.compname LIKE 'Rock land%' OR c.compname LIKE 'Rubble land%')) AS rock
FROM mapunit mu WHERE mu.mukey IN ({",".join(keys)})"""
    t = time.time(); r2 = json.loads(post("https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest", json.dumps({"query": q2, "format": "JSON+COLUMNNAME"})))
    print("SDA names", round(time.time() - t, 1), "s", r2.get("Table", [])[:25])
except Exception as ex:
    print("SDA failed", ex, getattr(ex, "read", lambda: b"")()[:1500])
# 3DEP exportImage: a 0.02-degree tile at about 10 m
E = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
for (lat, lon) in [(37.0, -91.51), (39.1, -120.03), (44.46, -84.74)]:
    for fmt in ["bsq", "tiff", "lerc"]:
        p = {"bbox": f"{lon - 0.012},{lat - 0.012},{lon + 0.012},{lat + 0.012}", "bboxSR": 4326, "imageSR": 4326, "size": "240,240",
             "format": fmt, "pixelType": "F32", "noData": "-9999", "interpolation": "RSP_BilinearInterpolation", "f": "image"}
        t = time.time()
        try:
            b = post(E, urllib.parse.urlencode(p), "application/x-www-form-urlencoded")
            msg = ""
            if fmt == "bsq" and len(b) == 240 * 240 * 4:
                import array
                a = array.array("f"); a.frombytes(b); v = [x for x in a if x > -9000]
                msg = f"min {min(v):.1f} max {max(v):.1f} first {a[0]:.2f} {a[1]:.2f}"
                a2 = array.array("f"); a2.frombytes(b); a2.byteswap(); msg += f" | byteswapped first {a2[0]:.2f}"
            print("3DEP", fmt, lat, lon, round(time.time() - t, 2), "s", len(b), "bytes", b[:8], msg)
        except Exception as ex:
            print("3DEP", fmt, "failed", ex, getattr(ex, "read", lambda: b"")()[:500])
