"""Final job of the GitHub refresh: with every shard's Redfin downloads already in place, build the page from its source
(pipeline/site/template.py), run the refresh steps in their usual order (each reuses the downloads and only searches what's
missing, and refreshes its data in the page), save the data back to pipeline/site/data, then rebuild the web copy.
Writes ci/last_run.json, which the Claude report task reads. Exits non-zero only if the main water step fails, in which case
nothing should be committed. Usage (from the repository root): python3 ci/assemble.py"""
import json, os, shutil, subprocess, sys, time, datetime
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PL = os.path.join(REPO, "pipeline"); PAGE = os.path.join(PL, "page.html")
os.environ["KEEP_RF"] = "1"; os.environ.pop("SHARD", None); os.environ.pop("PULL_ONLY", None)
STEPS = [("waters", "run.py"), ("springheads", "heads/run_heads.py"), ("trails", "trails/run_trails.py"),
         ("water_trails", "trails/water_trails.py"), ("cities", "cities/run_cities.py"), ("old_growth", "og/run_og.py"),
         ("rainforest", "rain/run_rain.py"), ("wild_lakes", "wild/run_wild.py"), ("oceanfront", "ocean/run_ocean.py"),
         ("upscale", "up/run_up.py"), ("dark_sky", "sky/run_dark.py"), ("water_notes", "water/water_notes.py"), ("satellite_lakes", "water/sat_tab.py"),
         ("landscape", "land/run_land.py"),   # landscape after every tab: it reads them all and sets "New"
         ("explore", "explore/explore.py"),   # then Explore, which scores every listing (and adds map-check badges to details.json)
         ("frontage", "frontage/frontage.py"),   # whether each water listing's lot reaches the water (details.json "W")
         ("springs_by_water", "frontage/bywater.py"),   # how far those lots are from the clear springs by water ("B")
         ("trail_points", "frontage/trailpts.py")]   # and the nearest trail point to each trail-side house (Ride to the trail)
out = dict(date=datetime.date.today().isoformat(), run=os.environ.get("GITHUB_RUN_ID"), steps={})
def save(): json.dump(out, open(os.path.join(REPO, "ci", "last_run.json"), "w"), indent=1)
# the page is built from its source files (pipeline/site/src, explore/, and the data in site/data); see site/template.py
TPL = os.path.join(PL, "site", "template.py")
if os.path.exists(os.path.join(PL, "site", "src", "page.html")):
    subprocess.run([sys.executable, TPL, "build"], cwd=PL, check=True)
for name, script in STEPS:
    if not os.path.exists(os.path.join(PL, script)): continue
    shutil.copy(PAGE, PAGE + ".bak"); t = time.time()
    print(f"::group::{name}", flush=True)
    p = subprocess.run([sys.executable, "-W", "ignore", os.path.join(PL, script), PAGE], cwd=PL, capture_output=True, text=True)
    sys.stdout.write(p.stdout[-20000:]); sys.stderr.write(p.stderr[-8000:]); print("::endgroup::", flush=True)
    lines = [l for l in p.stdout.splitlines() if l.strip()]
    out["steps"][name] = dict(ok=p.returncode == 0, minutes=round((time.time() - t) / 60, 1), last=lines[-3:] if lines else [],
                              error=None if p.returncode == 0 else (p.stderr.strip().splitlines() or ["exit %d" % p.returncode])[-1][:400])
    if p.returncode != 0:
        shutil.copy(PAGE + ".bak", PAGE)          # a failed step leaves the page as it was
        print(f"::warning::{name} failed: {out['steps'][name]['error']}", flush=True)
        if name == "waters": save(); sys.exit(1)
    save()
os.remove(PAGE + ".bak")
if os.path.exists(os.path.join(PL, "site", "src", "page.html")):
    r = subprocess.run([sys.executable, TPL, "save"], cwd=PL, capture_output=True, text=True); sys.stdout.write(r.stdout[-3000:])
    out["template"] = {"ok": r.returncode == 0, "last": (r.stdout.strip().splitlines() or [r.stderr.strip()[-300:]])[-1][:400]}
    save()
h = open(PAGE).read()
if "#mapwrap.max{" not in h:
    subprocess.run([sys.executable, os.path.join(PL, "fixes", "restore_css.py"), PAGE], check=True); h = open(PAGE).read()
out["checks"] = {k: (k in h) for k in ("#mapwrap.max{", 'id="geosky"', "How the wild lake search works", "found through LakeQuality")}
subprocess.run([sys.executable, os.path.join(PL, "mapbuild", "make_site.py"), PAGE, REPO], check=True)
# the Atlas is the home page (Jan 2027): the classic page just written as index.html moves to s/classic.html. If this
# fails, index.html stays the classic page and the refresh goes on.
r = subprocess.run([sys.executable, os.path.join(PL, "atlas", "home.py")], capture_output=True, text=True)
out["home"] = {"ok": r.returncode == 0, "last": (r.stdout.strip().splitlines() or [r.stderr.strip()[-300:]])[-1]}
# Google Earth / My Maps files, published with the site under export/ (a failure here doesn't stop the refresh)
r = subprocess.run([sys.executable, os.path.join(PL, "export", "make_kml.py"), PAGE, os.path.join(REPO, "export")], capture_output=True, text=True)
out["maps export"] = {"ok": r.returncode == 0, "last": (r.stdout.strip().splitlines() or [r.stderr.strip()[-300:]])[-1]}
# the redesigned site (atlas/): every home in one list with its settings and tiers, from the data files just written (s/atlas;
# a failure here doesn't stop the refresh, and the current site doesn't use these files)
r = subprocess.run([sys.executable, os.path.join(PL, "atlas", "build.py")], capture_output=True, text=True)
out["atlas"] = {"ok": r.returncode == 0, "last": (r.stdout.strip().splitlines() or [r.stderr.strip()[-300:]])[-1]}
save()
# health check: Redfin's format, failed steps, map services (ci/health.json, read by the daily report)
r = subprocess.run([sys.executable, os.path.join(REPO, "ci", "health.py")], capture_output=True, text=True)
sys.stdout.write(r.stdout[-3000:]); out["health"] = (r.stdout.strip().splitlines() or [r.stderr.strip()[-300:]])[-1]
save(); print(json.dumps(out, indent=1))
