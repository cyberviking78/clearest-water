"""Standout listings first seen today (Dec 2, 2026), for the daily report: alerts.json at the top of the site.
A listing first seen by any search today is a standout when it is
  - a house on the water (not just near it) on one of the clearest waters: a lake of 25 ft or more, a river of 1 NTU or less,
    a top-3 water in its state, a clear-blue spring, or any Upscale water;
  - a springhead listing with the vent on the lot or at its edge;
  - an oceanfront house on the clear open ocean;
  - a Landscape listing scoring 7 or more;
  - described as built over a creek, Frank Lloyd Wright or organic, or cantilevered, on any tab.
Manufactured homes are left out. Usage: imported by run_land.py"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE)
SHT = ["vent on the lot", "vent at the lot's edge"]
def val(e):
    m = re.search(r"([\d.]+)\s*(ft|NTU)", str(e.get("v") or "")); return (float(m.group(1)), m.group(2)) if m else (None, None)
def photo(hm):
    if not hm or not (hm["ds"] and hm["mls"] and hm["np"]): return ""
    return f"https://ssl.cdn-redfin.com/photo/{hm['ds']}/mbphotov3/{hm['mls'][-3:]}/genMid.{hm['mls']}_0.jpg"
def build(h, H, site, reg, meta, LAND, info, out):
    import details as D
    P = json.load(open(os.path.join(PL, "props.json")))
    SH = D.page_obj(h, "SH")[0] or {}
    LSG = {}
    o = D.page_obj(h, "LS")[0] or {}
    for g, rows in o.items():
        for x in rows: LSG[x[12]] = (g, x)
    LR = {r[0]: r for r in LAND}
    first_run = meta.get("first_run_date") == D.TODAY
    quiet = set((meta.get("quiet") or {}).get(D.TODAY, []))     # a new tab's first search: homes never searched before, not new listings
    today = [p for p in set(site) | set(LR) if reg.get(p, [""])[0] == D.TODAY and p not in quiet] if not first_run else []
    items = []
    for p in today:
        hm = H.get(p); f = info.get(p, {})
        if hm and hm["mf"] == 1: continue
        why = []
        for n, x in site.get(p, []):
            if n == "LS" and x[1] == 0 and x[3] == "h":
                g, _ = LSG.get(x[12], (None, None))
                e = P.get(g, [])[x[0]] if g and x[0] < len(P.get(g, [])) else {}
                v, u = val(e); st = e.get("st") or ("FL" if g == "FS" else g)
                if (u == "ft" and v >= 25) or (u == "NTU" and v <= 1.0) or (e.get("rk") and e["rk"] <= 3) or e.get("src") == "fsi":
                    why.append(f"On {e.get('n')}: {e.get('v')}" + (f", #{e['rk']} clearest {e.get('t')} in {st}" if e.get("rk") else ""))
            elif n == "SH" and x[1] <= 1:
                hd = SH.get("heads", [])[x[0]]; why.append(f"Springhead {hd[0]} (magnitude {hd[3]}): {SHT[x[1]]}")
            elif n == "UP" and x[18] == 0:
                why.append(f"Upscale: on {x[1]} ({x[3]})")
            elif n == "DS" and x[10] == 2:
                why.append(f"Custom-built house on {x[5]:g} acres under a {['pristine', 'near-pristine', 'near-pristine', 'excellent', 'excellent'][x[0]]} night sky"
                           + (" (barndominium)" if x[18] else ""))
            elif n == "OC" and x[2] == "h":
                why.append("Oceanfront house on the clear open ocean")
        r = LR.get(p)
        if r and r[14] >= 7:
            why.append(f"Landscape score {r[14]}: " + "; ".join(t for _, _, t in sorted(r[18], key=lambda z: -z[1])[:3]))
        feat = hm["feat"] if hm else {}
        for c, t in (("ov", "built over a creek"), ("fl", "Frank Lloyd Wright or organic architecture"), ("ct", "cantilevered")):
            if c in feat: why.append(f"Described as {t}: “{feat[c]}”")
        if not why: continue
        items.append(dict(pid=p, url="https://www.redfin.com" + (f.get("path") or ""), price=f.get("price"), type="land" if f.get("ty") == "l" else "house",
                          beds=f.get("beds"), baths=f.get("baths"), sqft=f.get("sqft"), acres=f.get("ac"), addr=f.get("addr"), city=f.get("city"),
                          st=f.get("st"), lat=f.get("lat"), lon=f.get("lon"), why=why, landscape=r[14] if r else None, photo=photo(hm),
                          tabs=sorted({n for n, _ in site.get(p, [])}) + (["LAND"] if r else [])))
    items.sort(key=lambda a: (-len(a["why"]), -(a["landscape"] or 0), a["price"] or 0))
    json.dump(dict(date=D.TODAY, first_run=first_run, new_today=len(today), n=len(items), items=items), open(out, "w"), indent=1, ensure_ascii=False)
    print(f"alerts.json: {len(items)} standout listings of {len(today)} first seen today" + (" (first run: nothing is new yet)" if first_run else ""), flush=True)
