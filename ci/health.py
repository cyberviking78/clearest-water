"""Health check after each refresh (Dec 2, 2026): is Redfin still answering in the format the pipeline reads, did every step
run, did the map services answer? Writes ci/health.json, which the daily Claude report reads and passes on to Chad, and prints
GitHub warnings. Keeps 30 days of numbers in ci/health_history.json to compare against. Exits 0 always (a warning, not a stop).
Problems it looks for:
  - Redfin's feed changed shape: far fewer homes than usual (under 60% of the last week's median), or the extra columns
    went blank (photos, descriptions, prices or house sizes missing for more than 20% of homes)
  - a refresh step failed (its tab kept the previous day's data), or any Redfin searches failed
  - landscape map checks piling up (a map service has been down for a while)
  - a measured lake or river dropped off the Lakes, Rivers or Property tab since the last refresh (ci/waters_baseline.json)
Usage (from the repository root): python3 ci/health.py"""
import json, os, re, statistics, datetime
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TODAY = datetime.date.today().isoformat()
run = json.load(open(os.path.join(REPO, "ci", "last_run.json")))
m = {}
try: m = json.load(open(os.path.join(REPO, "pipeline", "land", "metrics.json")))
except Exception: pass
hp = os.path.join(REPO, "ci", "health_history.json")
hist = json.load(open(hp)) if os.path.exists(hp) else []
problems, notes = [], []
for name, st in run.get("steps", {}).items():
    if not st.get("ok"): problems.append(f"The {name} step failed ({(st.get('error') or '')[:160]}); its tab kept the previous data.")
    for line in st.get("last") or []:
        f = re.search(r"failed (\d+)", line)
        if "PREFETCH DONE" in line and f and int(f.group(1)) > 0: notes.append(f"{name}: {f.group(1)} Redfin searches failed and were skipped.")
if run.get("maps export", {}).get("ok") is False: notes.append("The Google Earth / My Maps export failed.")
if run.get("template", {}).get("ok") is False: notes.append("A refresh step changed the page's code, not just its data; the change isn't in the source files (pipeline/site/src) and will be lost on the next refresh.")
if not m or m.get("date") != TODAY:
    problems.append("The listing-details step didn't record today's numbers, so the Redfin format couldn't be checked.")
else:
    prev = [h["homes"] for h in hist if h.get("date") != TODAY and h.get("homes")][-7:]
    if prev and m["homes"] < 0.6 * statistics.median(prev):
        problems.append(f"Redfin returned {m['homes']:,} homes, far fewer than the recent median of {int(statistics.median(prev)):,}: its feed may have changed or be blocking the searches.")
    for k, label, lo in (("photos", "photos", .8), ("descriptions", "descriptions", .8), ("prices", "prices", .95), ("sizes", "house sizes", .6)):
        if m.get(k) is not None and m[k] < lo:
            problems.append(f"Only {round(m[k] * 100)}% of Redfin homes came with {label} (normally nearly all): the feed's format may have changed (pipeline/rfjson.py).")
    if m.get("rows_without_details"): notes.append(f"{m['rows_without_details']:,} saved search rows had no detail columns (older downloads).")
    cp = m.get("checks_pending") or {}
    names = {"n": "stream and pond (USGS NHD)", "r": "soil survey (USDA)", "e": "terrain (AWS Terrain Tiles)", "f": "flood zone (FEMA)",
             "p": "public land (USGS PAD-US)", "w": "wildfire hazard (USFS)", "b": "house outline (FEMA USA Structures)"}
    for k, v in cp.items():
        if k not in names: continue
        if v > 2000: notes.append(f"{v:,} listings are still waiting for the {names[k]} check; that map service may be down (they're retried daily).")
# ---- measured waters (Chad, Dec 2: never lose a lake with Secchi readings or a river with turbidity readings): every lake and
# river on the Lakes and Rivers tabs and every measured water the Property tab searches, compared with the last refresh
WB = os.path.join(REPO, "ci", "waters_baseline.json")
try:
    page = open(os.path.join(REPO, "pipeline", "page.html")).read()
    grab = lambda n: json.loads(re.search(r"const " + n + r"=(\{.*?\});\n", page, re.S).group(1))
    LK, RV, PR = grab("LK"), grab("RV"), grab("PR")
    now = sorted({f"lake|{st}|{r['n']}" for st, v in LK.items() for r in v["rows"]} | {f"river|{st}|{r['n']}" for st, v in RV.items() for r in v["rows"]} |
                 {f"property|{st}|{r[1]}" for st, v in PR.items() for r in v if "satellite" not in (r[3] or "")})
    base = json.load(open(WB)) if os.path.exists(WB) else None
    if base:
        gone = sorted(set(base["waters"]) - set(now))
        if gone:
            problems.append(f"{len(gone)} measured water(s) dropped off the site since {base['date']}: " + "; ".join(g.replace("|", " ", 2) for g in gone[:12])
                            + (" …" if len(gone) > 12 else "") + ". They should stay listed; check the water steps.")
    m["waters"] = dict(lakes=sum(len(v["rows"]) for v in LK.values()), rivers=sum(len(v["rows"]) for v in RV.values()),
                       property=sum(1 for v in PR.values() for r in v if "satellite" not in (r[3] or "")))
    if not base or not problems or not any("dropped off" in p for p in problems):
        json.dump(dict(date=TODAY, waters=now), open(WB, "w"), separators=(",", ":"), ensure_ascii=False)
except Exception as ex:
    notes.append(f"The measured-waters check couldn't run ({str(ex)[:120]}).")
hist = [h for h in hist if h.get("date") != TODAY] + ([{k: m.get(k) for k in ("date", "homes", "photos", "descriptions", "prices", "sizes", "waters")}] if m else [])
json.dump(hist[-30:], open(hp, "w"), indent=0)
out = dict(date=TODAY, ok=not problems, problems=problems, notes=notes, metrics=m)
json.dump(out, open(os.path.join(REPO, "ci", "health.json"), "w"), indent=1)
for p in problems: print("::warning::" + p)
print("HEALTH", "OK" if not problems else f"{len(problems)} problem(s)", "|", len(notes), "note(s)")
