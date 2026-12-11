"""Listing details, Landscape homes and new-listing alerts (Dec 2, 2026). The last step of the refresh (ci/assemble.py), after
every search has run:
  1. details.py: every home the searches saw, with its photos, description tags and manufactured-home flag; the shared
     first-seen record; every tab's "New" set to first seen in the last 7 days.
  2. checks.py: streams, ponds, waterfalls, springs, rock and terrain around each listing on the site, and around every other
     house whose description names a creek, waterfall, spring, rock, bluff, hillside or notable architecture (cached; only
     new listings are checked, within a time budget, LAND_BUDGET minutes, default 75).
  3. landscape.py: the landscape score; the Landscape tab (land_tab.py) lists every listing with 5 points or more.
  4. Writes ../../details.json (photos and tags the page loads for every tab), ../../alerts.json (standout listings first seen
     today, for the daily report) and land.json (the Landscape rows, for the Google Earth export).
Usage: run_land.py page.html"""
import json, os, re, sys, time, datetime, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
sys.path.insert(0, HERE); sys.path.insert(0, PL)
import details as D, landscape as LSC, checks as CK
TODAY = D.TODAY
page = sys.argv[1]; h = open(page).read()
t0 = time.time()
H = D.enrich(D.collect())
site = D.site_listings(h)
reg, meta = D.registry({**{p: 1 for p in site}, **H}, seed=D.seed_from_page(h))
h, counts = D.rewrite_new(h, reg, meta)
print("new in the last week by tab:", counts, flush=True)
# ---- basic facts for each listing: from the searches, else from the tab that lists it
def fields(n, x):
    g = {"LS": dict(price=2, ty=3, beds=4, baths=5, sqft=6, ac=7, addr=8, city=9, lat=16),
         "SH": dict(price=2, ty=3, beds=4, baths=5, sqft=6, ac=7, addr=8, city=9, lat=16),
         "TR": dict(price=1, beds=2, baths=3, sqft=4, ac=5, addr=6, city=7, st=8, lat=15, yr=17),
         "CT": dict(price=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=16, yr=18),
         "OG": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=15, yr=17),
         "RF": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=16, yr=18),
         "ML": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=15, yr=17),
         "OC": dict(price=1, ty=2, beds=3, baths=4, sqft=5, ac=6, addr=7, city=8, st=9, lat=15, yr=17),
         "UP": dict(st=2, price=4, beds=5, baths=6, sqft=7, ac=8, addr=9, city=10, lat=16, yr=19),
         "DS": dict(price=1, beds=2, baths=3, sqft=4, ac=5, addr=6, city=7, st=8, lat=15, yr=11)}[n]
    f = {k: (x[i] if i < len(x) else None) for k, i in g.items()}
    f["lon"] = x[g["lat"] + 1]; f.setdefault("ty", "h"); f.setdefault("yr", None); f.setdefault("st", None)
    return f
SHH = (D.page_obj(h, "SH")[0] or {}).get("heads", [])
LSKEY = {}
o, _, _ = D.page_obj(h, "LS")
for g, rows in (o or {}).items():
    for x in rows: LSKEY[id(x)] = g
info = {}
for p, refs in site.items():
    n, x = refs[0]; f = fields(n, x)
    if not f["st"]:
        f["st"] = SHH[x[0]][1] if n == "SH" and x[0] < len(SHH) else None
    info[p] = f
for p, hm in H.items():
    if hm["lat"] is None: continue
    f = info.get(p, {})
    info[p] = dict(price=hm["price"] or f.get("price"), ty="l" if hm["kind"] == "l" else "h", beds=hm["beds"], baths=hm["baths"], sqft=hm["sqft"],
                   ac=round(hm["lot"] / 43560, 2) if hm["lot"] else f.get("ac"), addr=hm["addr"], city=hm["city"], st=hm["st"] or f.get("st"),
                   lat=hm["lat"], lon=hm["lon"], yr=hm["year"], path=hm["path"])
for p, refs in site.items():
    n, x = refs[0]; info[p]["path"] = x[D.TABLES[n][0]]
# ---- which listings get the map checks
STRONG = {"ov", "cr", "wf", "sp", "rk", "bl", "fl", "ct", "hs"}
cands = []
for p, f in info.items():
    if f.get("lat") is None or f.get("lon") is None: continue
    hm = H.get(p)
    if p in site or (hm and hm["kind"] == "h" and not hm["mf"] and STRONG & set(hm["feat"])): cands.append([p, f["lat"], f["lon"], f.get("ac")])
print(f"map checks for {len(cands)} listings ({sum(1 for c in cands if c[0] in site)} on the site)", flush=True)
try:
    C = CK.run(cands, threads=8, budget_min=float(os.environ.get("LAND_BUDGET", 75)), parts=os.environ.get("CHECK_PARTS", CK.PARTS_ALL))
except Exception as ex:
    print("::warning::map checks failed:", ex, flush=True); C = json.load(open(CK.CACHE)) if os.path.exists(CK.CACHE) else {}
W, S = CK.points()
WF = CK.nearest(W, [c[:3] for c in cands], 3000); SP = CK.nearest(S, [c[:3] for c in cands], 1000)
# ---- landscape score and the tab
LAND = []
for p, la, lo, _ac in cands:
    f = info[p]; hm = H.get(p); feat = hm["feat"] if hm else {}
    if (f.get("price") or 0) > 1250000: continue          # the site's ceiling (the Upscale tab's top); springhead searches have none
    tot, w, k, g, F, kr = LSC.score(C.get(p), feat, f.get("ac"), WF.get(p), SP.get(p), f.get("ty") or "h")
    if not LSC.qualifies(tot, w, kr): continue
    tabs = sorted({n for n, _ in site.get(p, [])})
    LAND.append([p, f["path"], round(la, 5), round(lo, 5), f["price"], f["ty"], f["beds"], f["baths"], f["sqft"], f["ac"], f["yr"], f["addr"], f["city"],
                 f["st"], tot, w, k, g, F, tabs, reg.get(p, [TODAY])[0], D.is_new(reg, meta, p), hm["mf"] if hm else 0])
LAND.sort(key=lambda r: (-r[14], r[4] or 0))
json.dump(dict(date=TODAY, prev=D.cutoff(), L=LAND), open(os.path.join(HERE, "land.json"), "w"), separators=(",", ":"), ensure_ascii=False)
from collections import Counter
print(f"LANDSCAPE {TODAY}: {len(LAND)} listings score 5 or more ({sum(1 for r in LAND if r[5] == 'h')} houses); scores",
      dict(sorted(Counter(min(r[14], 12) for r in LAND).items())), "; checked so far: streams", sum(1 for c in C.values() if c.get("n") is not None),
      "rock", sum(1 for c in C.values() if c.get("r") is not None), "terrain", sum(1 for c in C.values() if c.get("e") is not None), flush=True)
open(page, "w").write(h)
subprocess.run([sys.executable, os.path.join(HERE, "land_tab.py"), page, os.path.join(HERE, "land.json")], check=True)
# ---- details.json: photos and tags for every listing on the page
want = set(site) | {r[0] for r in LAND}
DD = {p: D.site_record(H[p]) for p in want if p in H}
SN = {p: H[p]["feat"] for p in want if p in H and H[p]["feat"]}
json.dump(dict(date=TODAY, prev=D.cutoff(), labels=D.LABEL, D=DD, S=SN), open(os.path.join(REPO, "details.json"), "w"), separators=(",", ":"), ensure_ascii=False)
print(f"details.json: {len(DD)} listings, {sum(1 for v in DD.values() if v[0])} with photos, {len(SN)} with tags, "
      f"{sum(1 for v in DD.values() if v[5] == 1)} manufactured, {sum(1 for v in DD.values() if v[5] == 2)} land with a mobile home; "
      f"{round(os.path.getsize(os.path.join(REPO, 'details.json')) / 1e6, 1)} MB", flush=True)
# ---- alerts: standout listings first seen today
import alerts
alerts.build(h, H, site, reg, meta, LAND, info, os.path.join(REPO, "alerts.json"))
# ---- numbers for the health check (ci/health.py)
json.dump(dict(date=TODAY, **D.STATS, landscape=len(LAND), checks_pending={k: sum(1 for c in cands if (C.get(c[0]) or {}).get(k) is None) for k in CK.PARTS_ALL}),
          open(os.path.join(HERE, "metrics.json"), "w"), indent=1)
print(f"LAND DONE in {round((time.time() - t0) / 60, 1)} min", flush=True)
