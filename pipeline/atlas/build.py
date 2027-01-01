"""Atlas (Jan 1, 2027): one list of every home on the site, each tagged with the settings it qualifies for and its tier in each,
for the redesigned site in atlas/ (map and list, Field Guide, Waters). Reads the web copy's data files (s/data/*.json, written by
the site build), details.json and the frontage files; writes s/atlas/homes.json, s/atlas/waters.json and s/atlas/meta.json.
Runs after the web copy is built. Usage: python3 pipeline/atlas/build.py

Every listing in the Explore table (all tabs plus Landscape) is kept. Settings and tiers:
  water   LS state groups, Upscale, Wild Lakes, and spring-fed rivers. Tier 1 pristine: a ranked lake with a measured Secchi depth of
          20 ft or more, or a ranked river (spring-fed included) under 1.5 NTU. Tier 2 clear: other measured lakes and rivers, the
          Great Lakes shore, known-clear waters. Tier 3 wild: lakes clear by satellite, the wild and alpine lakes, unnamed ponds.
          Access: 3 frontage confirmed (parcel map), 2 on the water, 1 near.
  spring  a clear spring by water (LS groups FS and SP; details.json B routes) or a springhead on the lot (SH).
  trail   the Trails and Cities tabs: metres to the trail, the trail's surfaces, and whether it is in a city of 200k+.
  forest  Old Growth (metres to the stand) and Rainforest.
  sky     Dark Sky: zone 0-4 and build quality 2 custom / 1 well built / 0 other, barndominium flag.
  ocean   Oceanfront.
  land    Landscape score out of 10 and its top features.
"""
import glob, json, os, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE); REPO = os.path.dirname(PL)
DATA = os.path.join(REPO, "s", "data"); OUT = os.path.join(REPO, "s", "atlas")
os.makedirs(OUT, exist_ok=True)


def load(name):
    rx = re.compile(re.escape(name) + r"\.[0-9a-f]{10}\.json$")
    fs = [f for f in glob.glob(os.path.join(DATA, name + ".*.json")) if rx.search(os.path.basename(f))]
    if not fs:
        return None
    return json.load(open(max(fs, key=os.path.getmtime)))


PID = re.compile(r"/home/(\d+)")
pid = lambda path: (PID.search(str(path or "")) or [None, None])[1]

EX = load("EX"); PR = load("PR") or {}; LS = load("LS") or {}; FSD = load("FSD") or {"springs": [], "rivers": []}
FSB = load("FSB") or []; UP = load("UP") or {"L": []}; ML = load("ML") or {"L": [], "K": []}; SH = load("SH") or {"L": [], "heads": []}
TR = load("TR") or {"trails": []}; TRL = load("TR.L") or []; CT = load("CT") or {"L": [], "cities": []}
OG = load("OG") or {"L": [], "S": []}; RF = load("RF") or {"L": [], "kinds": []}; DS = load("DS") or {"L": []}
OC = load("OC") or {"L": []}; LAND = load("LAND") or {"L": []}
DX = json.load(open(os.path.join(REPO, "details.json")))
W, B = DX.get("W", {}), DX.get("B", {})

# ---- the water index, as the site builds it (17-map-tab.js waterIndex)
WIDX = {}
for g, rows in PR.items():
    for wi, r in enumerate(rows):
        WIDX.setdefault(g, {})[wi] = dict(n=r[1], t={"l": "lake", "g": "gl"}.get(r[0], "river"), st=g, rank=r[2], v=r[3])
for i, r in enumerate(FSD.get("springs", [])):
    WIDX.setdefault(r[17], {})[r[0]] = dict(n=r[1], t="spring", st=r[16], rank=i + 1)
for r in FSB:
    WIDX.setdefault(r[17], {})[r[0]] = dict(n=r[1], t="spring", st=r[16], rank=0)
for i, r in enumerate(FSD.get("rivers", [])):
    WIDX.setdefault(r[14], {})[r[0]] = dict(n=r[1], t="spring-fed river", st=r[13], rank=i + 1, v=f"{r[3]} NTU")


def vnum(v):
    m = re.match(r"^([\d.]+)\s*(ft|NTU)$", str(v or "").strip())
    return (float(m.group(1)), m.group(2)) if m else None


def tier_of(w):
    """1 pristine, 2 clear, 3 wild"""
    v = str(w.get("v") or "")
    if "satellite" in v:
        return 3
    m = vnum(v)
    if w["t"] == "lake":
        if w.get("rank") is not None and m and m[1] == "ft" and m[0] >= 20:
            return 1
        return 2
    if w["t"] in ("river", "spring-fed river"):
        if w.get("rank") is not None and (v.startswith("<") or (m and m[1] == "NTU" and m[0] < 1.5)):
            return 1
        return 2
    if w["t"] == "gl":
        return 2
    return 2


H = {}          # pid -> record
for x in EX["L"]:
    H[x[0]] = dict(id=x[0], u=x[1], la=x[2], lo=x[3], p=x[4], k=x[5], bd=x[6], ba=x[7], sf=x[8], ac=x[9], yr=x[10], a=x[11],
                   c=x[12], st=x[13], d=x[14], nw=1 if x[15] else 0,
                   sc=[x[17], x[19], x[22], x[24], x[26], x[28]], wl=x[18] or "", fl=x[23] or "", ll=x[25] or "",
                   fz=[x[30], x[31]], wh=x[33], mf=x[34], sky=x[36])
lost = []
for h in H.values():          # the spring groups (FS, SP) stand in for a state on those rows: take the state from the Redfin path
    m = re.match(r"^/([A-Z]{2})/", h.get("u") or "")
    if m and h.get("st") != m.group(1):
        h["st"] = m.group(1)


def rec(path):
    p = pid(path)
    if p and p in H:
        return H[p]
    if p:
        lost.append(p)
    return None


def acc(p, on):
    w = W.get(p)
    if w and w[0] == 3:
        return 3
    return 2 if on else 1


def put_water(h, t, acc_, name, kind, clar, rank):
    cur = h.get("w")
    cand = [t, acc_, name, kind, clar, rank]
    if cur is None or (t, -acc_) < (cur[0], -cur[1]):
        h["w"] = cand


def put_spring(h, kind, name):
    cur = h.get("s")
    if cur is None or kind > cur[0]:
        h["s"] = [kind, name, None, None]


# LS: every state group plus the spring groups
for g, rows in LS.items():
    for x in rows:
        h = rec(x[12])
        if not h:
            continue
        w = (WIDX.get(g) or {}).get(x[0])
        if not w:
            continue
        on = x[1] == 0
        if w["t"] == "spring":
            put_spring(h, 1, w["n"])
            continue
        put_water(h, tier_of(w), acc(h["id"], on), w["n"], w["t"], str(w.get("v") or ""), w.get("rank"))
# Upscale
VKEY = {}
for g, d in WIDX.items():
    for i, w in d.items():
        VKEY[(w["st"], w["n"])] = w
for x in UP.get("L", []):
    h = rec(x[13])
    if not h:
        continue
    h["up"] = 1
    kind, name, st, wv = x[0], x[1], x[2], x[3]
    on = x[18] == 0
    if kind in ("l", "r"):
        w = VKEY.get((st, name))
        t = tier_of(w) if w else 2
        put_water(h, t, acc(h["id"], on), name, "lake" if kind == "l" else "river", str(wv or ""), w.get("rank") if w else None)
    elif kind == "g":
        put_water(h, 2, acc(h["id"], on), name, "gl", str(wv or ""), None)
    else:
        put_water(h, 3, acc(h["id"], on), name, "wild", str(wv or ""), None)
# Wild Lakes
K = ML.get("K", [])
for x in ML.get("L", []):
    h = rec(x[12])
    if not h:
        continue
    k = K[x[0]] if x[0] < len(K) else None
    name = (k[0] if k and k[0] else "Unnamed lake")
    desc = f"{round(k[2]):,} acres, {k[3]:,} ft up" if k else ""
    put_water(h, 3, acc(h["id"], (x[11] or 999) <= 60), name, "wild", desc, None)
# springs by water routes and springheads on the lot
for p, rows in B.items():
    if p in H and rows:
        r = rows[0]
        h = H[p]
        put_spring(h, 1, r[0])
        h["s"][1:] = [r[0], r[1], r[2]]
heads = SH.get("heads", [])
for x in SH.get("L", []):
    h = rec(x[12])
    if h:
        nm = heads[x[0]][0] if x[0] < len(heads) else "Springhead"
        h["s"] = [2, nm, None, None]
# Trails and Cities
trails = TR.get("trails", [])
def tags(ti):
    t = trails[ti] if ti is not None and ti < len(trails) else None
    if not t:
        return ""
    return t[5] or t[4] or "u"
def put_trail(h, dist, name, ti, city):
    cur = h.get("t")
    if cur is None or dist < cur[0]:
        h["t"] = [dist, name, tags(ti), city, ti]
    elif city:
        cur[3] = 1
for x in TRL:
    h = rec(x[11])
    if h:
        put_trail(h, x[10], x[12] or (trails[x[0]][0] if x[0] < len(trails) else ""), x[0], 0)
cities = CT.get("cities", [])
for x in CT.get("L", []):
    h = rec(x[12])
    if h:
        put_trail(h, x[11], x[13] or "", x[1], 1)
        c = cities[x[0]] if x[0] < len(cities) else None
        if c:
            h["cy"] = f"{c[0]}, {c[1]}"
# Forest
S = OG.get("S", [])
for x in OG.get("L", []):
    h = rec(x[12])
    if h:
        nm = S[x[0]][0] if x[0] < len(S) else "old-growth forest"
        cur = h.get("f")
        if cur is None or cur[0] != 1 or x[11] < cur[1]:
            h["f"] = [1, x[11], nm]
kinds = RF.get("kinds", [])
for x in RF.get("L", []):
    h = rec(x[13])
    if h and not h.get("f"):
        h["f"] = [2, None, {"core": "Rainforest core", "fog": "Coastal fog belt", "inland": "Inland rainforest", "cloud": "Cloud forest",
                            "maine": "Maine rainforest", "alaska": "Alaska rainforest"}.get(kinds[x[0]] if x[0] < len(kinds) else "", "Rainforest")]
# Dark sky
for x in DS.get("L", []):
    h = rec(x[12])
    if h:
        h["ks"] = [x[0], x[10], 1 if (len(x) > 18 and x[18]) else 0]
# Ocean
for x in OC.get("L", []):
    h = rec(x[12])
    if h:
        h["o"] = [x[11]]
# Landscape
for x in LAND.get("L", []):
    h = H.get(x[0])
    if h:
        F = x[18] or []
        top = "; ".join(f[2] for f in sorted(F, key=lambda f: -f[1])[:2])
        h["l"] = [x[14], top]

# ---- what each listing qualifies for, and the check that nothing was lost
SET = ["w", "s", "t", "f", "ks", "o", "l"]
none = [p for p, h in H.items() if not any(h.get(k) for k in SET)]
# a listing with no setting (a tab this step doesn't read yet) still shows, under its best Explore score
for p in none:
    H[p]["x"] = 1
counts = {k: sum(1 for h in H.values() if h.get(k)) for k in SET}
tiers = {
    "water": {t: sum(1 for h in H.values() if h.get("w") and h["w"][0] == t) for t in (1, 2, 3)},
    "frontage": sum(1 for h in H.values() if h.get("w") and h["w"][1] == 3),
    "spring": {t: sum(1 for h in H.values() if h.get("s") and h["s"][0] == t) for t in (1, 2)},
    "trail_cities": sum(1 for h in H.values() if h.get("t") and h["t"][3]),
    "sky_quality": {q: sum(1 for h in H.values() if h.get("ks") and h["ks"][1] == q) for q in (2, 1, 0)},
    "land": {"7+": sum(1 for h in H.values() if h.get("l") and h["l"][0] >= 7), "5-6": sum(1 for h in H.values() if h.get("l") and 5 <= h["l"][0] < 7)},
}

# ---- compact rows: a header and one array per home
COLS = ["id", "u", "la", "lo", "p", "k", "bd", "ba", "sf", "ac", "yr", "a", "c", "st", "d", "nw", "up", "mf", "fz", "wh", "sc",
        "w", "s", "t", "f", "ks", "o", "l", "cy", "wl"]
def short(h):
    u = h.get("u") or ""
    return u[:-len("/home/" + h["id"])] if u.endswith("/home/" + h["id"]) else u
for h in H.values():
    h["u"] = short(h)          # the Redfin path without its /home/<id> tail: the page adds it back
rows = [[h.get(c) for c in COLS] for h in H.values()]
date = EX.get("date")
json.dump({"date": date, "cols": COLS, "rows": rows, "trails": [[t[0], t[2], t[5] or t[4]] for t in trails]},
          open(os.path.join(OUT, "homes.json"), "w"), separators=(",", ":"), ensure_ascii=False)
import glob
sky = sorted(glob.glob(os.path.join(REPO, "s", "data", "SKY.*.json")), key=os.path.getmtime)
meta = {"date": date, "sky": ("data/" + os.path.basename(sky[-1])) if sky else None, "n": len(H), "counts": counts, "tiers": tiers, "no_setting": len(none), "unmatched_rows": len(set(lost)),
        "built": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
json.dump(meta, open(os.path.join(OUT, "meta.json"), "w"), indent=1)
print(f"atlas: {len(H):,} homes ·", counts, "·", tiers, f"· no setting {len(none)} · tab rows not in Explore {len(set(lost))}")

# ---- the Waters view: each named water and spring with homes on or near it
WT = {}
for h in H.values():
    w = h.get("w")
    if w and w[2]:
        k = (h["st"], w[2])
        o = WT.setdefault(k, {"n": w[2], "st": h["st"], "ty": w[3], "ti": w[0], "v": w[4], "r": w[5], "h": 0, "fr": 0, "la": 0.0, "lo": 0.0})
        o["h"] += 1; o["fr"] += 1 if w[1] == 3 else 0; o["la"] += h["la"]; o["lo"] += h["lo"]; o["ti"] = min(o["ti"], w[0])
    s = h.get("s")
    if s and s[1]:
        k = (h["st"], s[1])
        o = WT.setdefault(k, {"n": s[1], "st": h["st"], "ty": "spring", "ti": 0, "v": "on the lot" if s[0] == 2 else "", "r": None, "h": 0, "fr": 0, "la": 0.0, "lo": 0.0})
        o["h"] += 1; o["la"] += h["la"]; o["lo"] += h["lo"]
wl = []
for o in WT.values():
    o["la"] = round(o["la"] / o["h"], 4); o["lo"] = round(o["lo"] / o["h"], 4)
    wl.append([o["n"], o["st"], o["ty"], o["ti"], o["v"], o["r"], o["h"], o["fr"], o["la"], o["lo"]])
# pristine first (by rank), then springs, then clear, then wild; most homes first within each
wl.sort(key=lambda r: (1.5 if r[2] == "spring" else r[3], r[5] if r[5] else 9999, -r[6]))
json.dump({"date": date, "cols": ["n", "st", "ty", "ti", "v", "r", "h", "fr", "la", "lo"], "rows": wl},
          open(os.path.join(OUT, "waters.json"), "w"), separators=(",", ":"), ensure_ascii=False)
print(f"atlas: {len(wl):,} waters and springs with homes")
