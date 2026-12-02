"""One-off: what does Redfin's map-search JSON carry per listing (remarks? photos?)"""
import json, urllib.request, urllib.parse
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
w, e, s, n = -84.82, -84.62, 44.40, 44.55     # Higgins Lake, MI
poly = urllib.parse.quote(f"{w} {s},{e} {s},{e} {n},{w} {n},{w} {s}")
u = (f"https://www.redfin.com/stingray/api/gis?al=1&min_price=100000&max_price=750000&num_homes=50&ord=redfin-recommended-asc"
     f"&page_number=1&poly={poly}&sf=1,2,3,5,6,7&status=9&uipt=1,5&v=8")
b = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=60).read().decode()
d = json.loads(b.split("&&", 1)[-1])
homes = d["payload"]["homes"]; print(len(homes), "homes")
h = homes[0]
def show(o, pre=""):
    for k, v in o.items():
        if isinstance(v, dict) and set(v) <= {"value", "level"}: v = v.get("value")
        if isinstance(v, dict): show(v, pre + k + ".")
        else: print(pre + k, "=", str(v)[:160])
show(h)
print("with remarks:", sum(1 for x in homes if x.get("listingRemarks")))
# one listing's detail page API (remarks, photos)
pid = h.get("propertyId"); lid = h.get("listingId")
for path in [f"/stingray/api/home/details/aboveTheFold?propertyId={pid}&listingId={lid}&accessLevel=1",
             f"/stingray/api/home/details/belowTheFold?propertyId={pid}&listingId={lid}&accessLevel=1"]:
    try:
        t = urllib.request.urlopen(urllib.request.Request("https://www.redfin.com" + path, headers={"User-Agent": UA}), timeout=60).read().decode()
        j = json.loads(t.split("&&", 1)[-1]); p = j.get("payload", {})
        print(path.split("?")[0], "keys:", list(p)[:25])
        txt = json.dumps(p)
        for k in ("marketingRemarks", "listingRemarks", "photos", "mediaBrowserInfo", "propertyHistoryInfo", "amenitiesInfo"):
            if k in txt: print("  has", k)
    except Exception as ex: print(path, ex)
