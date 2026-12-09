"""The nearest point of the trail to each Trails and Cities listing, for the site's "Ride to the trail" button.

The Trails step measures each house's straight-line distance to its nearest trail segment but keeps only the distance; this
finds the point itself (trails/geom/g*.json, the trail outlines by trail index) and writes frontage/trailpts.json {property
id: [lon, lat]}, which the site fetches when the button is tapped. The button asks a bike router for the way there along roads and paths, which can be much longer than the
straight line when a river, a highway or private land lies between. Local data only; runs in a few seconds.
Usage: python3 frontage/trailpts.py [page.html]   (the page argument is ignored)"""
import glob, json, math, os, re, time
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL); t0 = time.time()
G = {}
for f in sorted(glob.glob(os.path.join(PL, "trails", "geom", "g*.json"))): G.update(json.load(open(f)))
def pidOf(p): m = re.search(r"/home/(\d+)", p or ""); return m.group(1) if m else None
def nearest(ti, la, lo):
    best = None; k = 111320 * math.cos(math.radians(la))
    for seg in G.get(str(ti), []):
        pts = seg[1]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            ax, ay, bx, by = (x0 - lo) * k, (y0 - la) * 110540, (x1 - lo) * k, (y1 - la) * 110540
            dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
            t = 0 if L2 == 0 else max(0, min(1, -(ax * dx + ay * dy) / L2))
            px, py = ax + t * dx, ay + t * dy; d = math.hypot(px, py)
            if best is None or d < best[0]: best = (d, lo + px / k, la + py / 110540)
    return best
T = {}; n = bad = 0
TR = json.load(open(os.path.join(PL, "trails", "tr.json")))
rows = [(x[0], x[11], x[15], x[16], x[10]) for x in TR["L"]]
try:
    CT = json.load(open(os.path.join(PL, "cities", "ct.json")))
    rows += [(x[1], x[12], x[16], x[17], x[11]) for x in CT["L"]]
except Exception as e:
    print("cities not read:", e)
for ti, path, la, lo, m in rows:
    p = pidOf(path)
    if not p or la is None or p in T: continue
    b = nearest(ti, la, lo); n += 1
    if not b or (m is not None and abs(b[0] - m) > 150): bad += 1; continue    # not the trail the tab measured: leave it out
    T[p] = [round(b[1], 6), round(b[2], 6)]
json.dump(T, open(os.path.join(HERE, "trailpts.json"), "w"), separators=(",", ":"))
print(f"TRAIL POINTS: {len(T):,} of {n:,} trail-side listings ({bad} didn't match the tab's distance); {round(time.time() - t0)} s", flush=True)
