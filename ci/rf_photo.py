"""One-off: Redfin photo URL format and property-type codes (manufactured homes)."""
import json, re, urllib.request, urllib.parse, collections, itertools
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
def get(u, head=False):
    r = urllib.request.Request(u, headers={"User-Agent": UA}, method="HEAD" if head else "GET")
    with urllib.request.urlopen(r, timeout=60) as x: return x.status, x.headers.get("Content-Type"), (b"" if head else x.read())
boxes = [(-84.82, -84.62, 44.40, 44.55), (-86.3, -85.9, 39.8, 40.1), (-82.9, -82.5, 29.7, 30.1), (-91.6, -91.2, 36.9, 37.2), (-120.2, -119.9, 38.9, 39.3)]
homes = []
for w, e, s, n in boxes:
    poly = urllib.parse.quote(f"{w} {s},{e} {s},{e} {n},{w} {n},{w} {s}")
    u = (f"https://www.redfin.com/stingray/api/gis?al=1&min_price=50000&max_price=900000&num_homes=350&ord=redfin-recommended-asc"
         f"&page_number=1&poly={poly}&sf=1,2,3,5,6,7&status=9&uipt=1,2,3,4,5,6,7,8&v=8&mpt=99")
    st, ct, b = get(u); d = json.loads(b.decode().split("&&", 1)[1]); homes += d["payload"]["homes"]
print(len(homes), "homes")
V = lambda x: x.get("value") if isinstance(x, dict) else x
c = collections.Counter((h.get("propertyType"), h.get("uiPropertyType")) for h in homes); print("propertyType, uiPropertyType:", c.most_common())
man = collections.Counter((h.get("propertyType"), h.get("uiPropertyType")) for h in homes if re.search(r"manufactured|mobile home|double ?wide|single ?wide|modular", (h.get("listingRemarks") or ""), re.I))
print("remarks say manufactured/mobile/modular:", man.most_common())
print("keys seen:", sorted({k for h in homes for k in h})[:200])
# photo URL candidates
tried = 0
for h in homes[:6]:
    mls = str(V(h.get("mlsId"))); ds = h.get("dataSourceId"); ph = h.get("photos"); ver = V(ph) if ph else None
    print("home", h.get("url"), "mls", mls, "ds", ds, "photos", ph, "fmt", h.get("photoFormat"), "primary", h.get("primaryPhotoDisplayLevel"), "add", h.get("additionalPhotosInfo"))
    m3 = mls[-3:]
    vv = (str(ver).split(":")[-1] if ver else "0")
    cands = []
    for kind, pre in [("bigphoto", ""), ("islphoto", "genIslnoResize."), ("mbphotov3", "genMid."), ("mbphoto", "genMid.")]:
        for suf in ["_0", "_1_0", f"_0_{vv}", f"_1_{vv}"]:
            for ext in ["jpg", "webp"]:
                cands.append(f"https://ssl.cdn-redfin.com/photo/{ds}/{kind}/{m3}/{pre}{mls}{suf}.{ext}")
    for u in cands:
        try:
            st, ct, _ = get(u, head=True)
            if st == 200: print("   OK", ct, u)
        except Exception as ex: pass
