"""Upscale houses (Nov 29, 2026): houses only, $750,000-$1,250,000, on the clearest waters:
  - lakes with a Secchi depth of 22 ft or more (the Great Lakes shorelines count: about 28 ft in the open lake),
  - rivers with a median turbidity under 1.5 NTU (spring-fed rivers included; springs themselves are not),
  - the Wild Lakes (montane, subalpine and alpine lakes in the West, and the other blue or wild-shored lakes of wild/lakes.json).
Waters: the same props.json entries, search boxes, shorelines and on-the-water test as the Property tab (run.py: tier 0 the lot
reaches the shore, tier 1 an MLS-waterfront house within 600 m more, tier 2 MLS waterfront on a water with no mapped shore),
searched again on Redfin at $750k-1.25M, houses only (prefetch.py, into up/wcsv; four parallel GitHub jobs: SHARD).
Wild Lakes: the Wild Lakes search has no upper price limit, so its houses at $750k-1.25M come straight from wild/ml.json ("H");
tier 0 on the shore, tier 1 within 250 m beyond the lot's reach. Run after wild/run_wild.py.
Writes up/up.json, up/seen_up.json and refreshes the page's Upscale tab (up_tab.py).
Usage: run_up.py page.html   (PULL_ONLY=1 SHARD=k/N: only save this slice of the water searches)"""
import json, os, re, sys, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT)
import shard
MINP, MAXP, UIPT = 750000, 1250000, "1"
LAKE_FT, RIVER_NTU = 22.0, 1.5
TODAY = datetime.date.today().isoformat()
P = json.load(open(os.path.join(ROOT, "props.json")))
def val(e):
    m = re.search(r"([\d.]+)\s*(ft|NTU)", str(e.get("v") or "")); return (float(m.group(1)), m.group(2)) if m else (None, None)
def qualifies(e):
    if e.get("skip") or e.get("sat"): return False      # satellite estimates aren't measured clarity
    x, u = val(e)
    return (e.get("t") == "lake" and u == "ft" and x >= LAKE_FT) or (e.get("t") == "river" and u == "NTU" and x < RIVER_NTU)
PU = {g: [e if qualifies(e) else {"skip": True} for e in v] for g, v in P.items()}
PU = {g: v for g, v in PU.items() if any(not e.get("skip") for e in v)}
CSV = os.path.join(HERE, "wcsv")
import prefetch
n, nf = prefetch.run(PU, CSV, minp=MINP, maxp=MAXP, uipt=UIPT)     # saved searches are kept, so the final job only fills gaps
if shard.pull_only(): print("PULL ONLY: searches saved", flush=True); sys.exit(0)
if nf > 0.03 * n: raise RuntimeError(f"Redfin unreachable: {nf} of {n} searches failed")
page = sys.argv[1] if len(sys.argv) > 1 else None
# ---- waters: run.py's on-the-water test on the saved searches
os.environ["LOCAL_CSV"] = CSV
import run as R
R.P = PU; R.LOCAL = CSV
rows = []
for g in PU:
    df = R.run_state(g)
    for r in (df.itertuples() if not df.empty else []):
        if str(r.type).startswith("Vacant") or not (MINP <= r.price <= MAXP): continue
        e = P[g][int(r.wi)]; x, u = val(e)
        kind = "g" if e.get("gl") else ("l" if e["t"] == "lake" else "r")
        st = e.get("st") or ("FL" if g == "FS" else g)
        wv = (f"{x:g} NTU turbidity" if u == "NTU" else (f"about {x:g} ft visibility (open lake)" if e.get("gl") else f"{x:g} ft visibility"))
        rows.append(dict(kind=kind, water=e["n"], st=st, wv=wv, price=int(r.price), beds=R.pd.notna(r.beds) and float(r.beds) or None,
                         baths=R.pd.notna(r.baths) and float(r.baths) or None, sqft=R.pd.notna(r.sqft) and int(r.sqft) or None,
                         acres=None if R.pd.isna(r.lot) else round(float(r.lot) / 43560, 2), addr=str(r.addr), city=str(r.city),
                         dom=R.pd.notna(r.dom) and int(r.dom) or None, dist=None if R.pd.isna(r.dist) else int(r.dist), path=str(r.url).replace("https://www.redfin.com", ""),
                         lat=None if R.pd.isna(r.lat) else round(float(r.lat), 5), lon=None if R.pd.isna(r.lon) else round(float(r.lon), 5),
                         tier=int(r.tier), year=R.pd.notna(r.year) and int(r.year) or None, county=e.get("c", ""), flag=bool(r.flag)))
nw = len(rows)
# ---- Wild Lakes: houses at $750k-1.25M from the Wild Lakes search
ml = json.load(open(os.path.join(ROOT, "wild", "ml.json")))
for x in ml.get("H", []):
    if x[2] != "h" or not (MINP <= x[1] <= MAXP): continue
    lk = x[0]; nm = lk[0] or "Unnamed lake"
    rows.append(dict(kind="m", water=nm, st=lk[1], wv=f"{(round(lk[2]) if lk[2] >= 10 else lk[2]):,} acres, {lk[3]:,} ft up",
                     price=x[1], beds=x[3], baths=x[4], sqft=x[5], acres=x[6], addr=x[7], city=x[8], dom=x[10], dist=x[11], path=x[12],
                     lat=x[15], lon=x[16], tier=x[18], year=x[17], county="", flag=False))
# ---- new since the last run
sp, mp = HERE + "/seen_up.json", HERE + "/meta_up.json"
seen = json.load(open(sp)) if os.path.exists(sp) else {}; meta = json.load(open(mp)) if os.path.exists(mp) else {}
prev = meta.get("date") if meta.get("date") != TODAY else meta.get("prev"); first_run = not seen
by = {}
for r in rows:
    if r["path"] in by and by[r["path"]]["tier"] <= r["tier"]: continue
    by[r["path"]] = r
rows = sorted(by.values(), key=lambda r: (r["st"], r["water"], r["tier"], r["price"]))
for r in rows:
    first = seen.get(r["path"], TODAY); r["first"] = first; r["new"] = (not first_run) and r["path"] not in seen
gone = len([k for k in seen if k not in by]) if not first_run else 0
seen = {r["path"]: r["first"] for r in rows}
json.dump(seen, open(sp, "w"), separators=(",", ":"))
json.dump(dict(date=TODAY, prev=prev, n=len(rows), new=sum(r["new"] for r in rows), gone=gone), open(mp, "w"))
K = ["kind", "water", "st", "wv", "price", "beds", "baths", "sqft", "acres", "addr", "city", "dom", "dist", "path", "first", "new", "lat", "lon", "tier", "year", "county", "flag"]
UP = dict(date=TODAY, prev=prev, first=first_run, minp=MINP, maxp=MAXP, lake_ft=LAKE_FT, river_ntu=RIVER_NTU,
          waters=sum(1 for v in PU.values() for e in v if not e.get("skip")), L=[[r[k] for k in K] for r in rows])
json.dump(UP, open(HERE + "/up.json", "w"), separators=(",", ":"), ensure_ascii=False)
c = lambda k: sum(1 for r in rows if r["kind"] == k)
print(f"UP DONE {TODAY}: {len(rows)} houses at $750k-1.25M ({sum(1 for r in rows if r['tier'] == 0)} on the water): lakes {c('l')}, Great Lakes {c('g')}, "
      f"rivers {c('r')}, wild lakes {c('m')}; {sum(r['new'] for r in rows)} new since {prev}; {gone} gone", flush=True)
if page:
    import subprocess
    subprocess.run([sys.executable, HERE + "/up_tab.py", page, HERE + "/up.json"], check=True)
