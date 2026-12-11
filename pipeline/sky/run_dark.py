"""Dark Sky houses (Dec 10, 2026): houses (not land) of 5 acres or more, $100,000-$750,000, under the darkest night skies --
light-pollution zones 0 (pristine), 1a-1b (near-pristine) and 2a-2b (excellent) of David Lorenz's Light Pollution Atlas 2025
(sky.json, the grid behind the map's "Dark night skies" layer, build_sky.py).
Search: every 1 x 1 degree cell that holds any zone 0-2 ground (the lower 48, Alaska and Hawaii), on Redfin's map-data feed with
Redfin's houses-only and 5-acre lot filters; a cell over Redfin's 350-row cap is split in four, up to three times. A house is kept
when its map point is in zone 0-2 (the grid's cells are about a mile across and show the brightest part of the cell).
Manufactured, mobile and modular homes are left out.
Quality, from the listing's description and facts (the point of the tab is good houses, not every house in the dark):
  2 custom      custom-built, architect-designed, timber frame or post-and-beam, hand-built or full-scribe log, stone, adobe,
                straw-bale or rammed-earth construction, or a barndominium
  1 well built  quality-construction language (well built, quality construction or craftsmanship, meticulous, attention to detail,
                high-end, ...) on a house of 1,400+ sq ft built 1990 or later, or two such phrases on any house of 1,400+ sq ft
  0 the rest
A fixer-upper (needs work, TLC, sold as-is, handyman, investor special) is 0 whatever its description says; a house under 1,000 sq ft
is 1 at most. Barndominiums are flagged with their sentence (details.py's "bn" tag, so the badge shows on every tab).
Usage: run_dark.py page.html   (env DARK_CSV=<dir> builds from saved searches; SHARD/PULL_ONLY as the other searches)
Writes sky/dark.json, sky/seen_dark.json, sky/meta_dark.json and refreshes the page's DS table."""
import base64, csv, gzip, io, json, math, os, re, sys, time, datetime
from concurrent.futures import ThreadPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT); sys.path.insert(0, os.path.join(ROOT, "land"))
import rfjson, shard
import details as D
csv.field_size_limit(10 ** 8)
page = sys.argv[1] if len(sys.argv) > 1 else None
TODAY = datetime.date.today().isoformat()
MINP, MAXP, MINAC, DARK = 100000, 750000, 5, 5          # zone indexes below DARK: 0, 1a, 1b, 2a, 2b
# ---- the zone grid
SKY = {}
for k, g in json.load(open(os.path.join(HERE, "sky.json"))).items():
    SKY[k] = (g, np.frombuffer(gzip.decompress(base64.b64decode(g["b"])), np.uint8).reshape(g["rows"], g["cols"]))
def zone(lat, lon):
    for g, a in SKY.values():
        c = math.floor((lon - g["w"]) * g["res"]); r = math.floor((g["n"] - lat) * g["res"])
        if 0 <= c < g["cols"] and 0 <= r < g["rows"] and a[r, c] < 15: return int(a[r, c])
    return None
cells = set()
for g, a in SKY.values():
    r, c = np.nonzero(a < DARK)
    cells |= set(zip(np.floor(g["w"] + (c + .5) / g["res"]).astype(int).tolist(), np.floor(g["n"] - (r + .5) / g["res"]).astype(int).tolist()))
cells = sorted(cells)
print(len(cells), "search cells", flush=True)
# ---- search
CSVD = os.environ.get("DARK_CSV") or os.path.join(HERE, "csv"); os.makedirs(CSVD, exist_ok=True)
def url(b):
    w, s_, e, n = b; poly = f"{w}+{s_},{e}+{s_},{e}+{n},{w}+{n},{w}+{s_}"
    return (f"https://www.redfin.com/stingray/api/gis-csv?al=1&min_price={MINP}&max_price={MAXP}&num_homes=350&min_parcel_size={MINAC * 43560}"
            f"&ord=redfin-recommended-asc&page_number=1&poly={poly}&sf=1,2,3,5,6,7&status=9&uipt=1&v=8")
def fetch(b, depth=0):
    t = rfjson.fetch_csv(url(b))
    if t.count("\n") >= 351 and depth < 3:
        w, s_, e, n = b; mx, my = (w + e) / 2, (s_ + n) / 2
        parts = [fetch(q, depth + 1) for q in ([w, s_, mx, my], [mx, s_, e, my], [w, my, mx, n], [mx, my, e, n])]
        t = parts[0] + "".join(p.split("\n", 1)[1] if "\n" in p else "" for p in parts[1:])
    return t
fails = []
def get(c):
    x, y = c; f = f"{CSVD}/sky_{x}_{y}.csv"
    if os.path.exists(f): return open(f, encoding="utf-8", errors="replace").read()
    for a in range(4):
        try:
            t = fetch([x, y, x + 1, y + 1]); open(f + ".tmp", "w").write(t); os.replace(f + ".tmp", f); time.sleep(0.6); return t
        except Exception as ex:
            if "Invalid arguments" in str(ex): print("skipped cell", c, flush=True); return ""
            print("retry", c, ex, flush=True); time.sleep(5 * (a + 1))
    fails.append(c); print("FAILED cell", c, flush=True); return ""
if shard.pull_only(): cells = shard.take(cells)
with ThreadPoolExecutor(4) as ex: texts = list(ex.map(get, cells))
if shard.pull_only(): print("PULL ONLY: searches saved", flush=True); sys.exit(0)
if len(fails) > 0.05 * len(cells): raise RuntimeError(f"Redfin unreachable: {len(fails)} of {len(cells)} searches failed")
# ---- quality
CUSTOM = re.compile(r"\bcustom[- ]?(?:built|build|designed|crafted|home|house|estate|residence|log|stone|timber|cabin|craftsman|ranch|farmhouse)\b"
                    r"|\bbuilt\s+(?:as\s+a\s+)?custom\b|\barchitect(?:urally)?[- ]designed\b|\bdesigned\s+by\s+(?:an?\s+|the\s+)?(?:\w+\s+){0,3}architect"
                    r"|\btimber[- ]?fram\w*|\bpost[- ](?:and|&|n)[- ]beam\b|\bfull[- ]scribe\b"
                    r"|\bhand[- ]?(?:crafted|built|scribed|hewn|peeled)\s+(?:\w+[- ]){0,2}(?:log|home|house|cabin|residence|timber|lodge)\b"
                    r"|\b(?:stone|masonry|adobe|straw[- ]?bale|rammed[- ]earth)\s+(?:home|house|residence|construction)\b|\bfrank\s+lloyd\s+wright\b", re.I)
NOT_HOME = re.compile(r"^[^.]{0,22}\b(?:cabinet\w*|kitchen|closets?|shelv\w*|windows?|tile|showers?|counter\w*|blinds|drapes|lighting|light|decks?|garage|shop|barn|bar|"
                      r"fireplace|doors?|stair\w*|built[- ]ins?|bunks?|features?|trim|wood\s?work|vanit\w*|island|pantry|mantel|cabinetry|gate|fenc\w*|pool|patio|"
                      r"chicken|coop|dog|kennel|shed|greenhouse|playhouse|treehouse|guest|outbuilding)\b", re.I)
NOT_BEFORE = re.compile(r"\b(?:build(?:ing)?\s+(?:your|a|the)|your\s+(?:own|dream)|room\s+for|potential|could|would|ideal\s+(?:spot|site|for)|perfect\s+(?:spot|site|for)|future|plans?\s+for|ready\s+for)\b[^.]{0,30}$", re.I)
GOOD = re.compile(r"\bwell[- ]built\b|\bquality\s+(?:built|construction|craftsmanship|materials|finishes|workmanship)\b|\bbuilt\s+with\s+quality\b|\bcraftsmanship\b"
                  r"|\bmeticulous\w*|\battention\s+to\s+detail\b|\bhigh[- ]end\b|\bluxur\w+|\bsolidly\s+built\b|\bbuilt\s+to\s+last\b|\bexceptional(?:ly)?\s+(?:built|crafted|quality)\b"
                  r"|\bone[- ]of[- ]a[- ]kind\b|\bheirloom\b|\bimmaculate\b|\bhand[- ]?(?:crafted|hewn|scribed|built)\b|\blog\s+(?:home|house)\b", re.I)
FIXER = re.compile(r"\bfixer\b|\bneeds?\s+(?:some\s+|a\s+little\s+|a\s+lot\s+of\s+|major\s+)?(?:work|tlc|love|updat\w*|repairs?|renovation|finishing)\b|\btlc\b|\bhandyman\b"
                   r"|\bsold\s+as[- ]is\b|\bas[- ]is\s+(?:condition|sale|where[- ]is)\b|\binvestor\s+(?:special|opportunity)\b|\bcash\s+(?:only|buyers?\s+only)\b|\bunfinished\s+(?:home|house|interior)\b", re.I)
MODULAR = re.compile(r"\bmodular\s+(?:home|house|construction|built)\b|\b(?:is|a)\s+modular\b|\bpre[- ]?fab(?:ricated)?\s+(?:home|house)\b", re.I)
def custom(t):
    for m in CUSTOM.finditer(t):
        if NOT_HOME.search(t[m.end():m.end() + 40]) or NOT_BEFORE.search(t[max(0, m.start() - 45):m.start()]): continue
        return D.sentence(t, m.start(), m.end(), 170)
    return None
def rate(t, sqft, yr, barn):
    if FIXER.search(t): return 0, ""
    why = custom(t) or barn
    if why: return (2 if (sqft or 0) >= 1000 or not sqft else 1), why
    g = [m for m in GOOD.finditer(t)]
    if g and (sqft or 0) >= 1400 and ((yr or 0) >= 1990 or len({m.group(0).lower() for m in g}) >= 2):
        return 1, D.sentence(t, g[0].start(), g[0].end(), 170)
    return 0, ""
# ---- listings in the dark zones
seenp, metap = HERE + "/seen_dark.json", HERE + "/meta_dark.json"
seen = json.load(open(seenp)) if os.path.exists(seenp) else {}; meta = json.load(open(metap)) if os.path.exists(metap) else {}
prev = meta.get("date") if meta.get("date") != TODAY else meta.get("prev"); first_run = not seen
num = lambda r, k, f=float: (f(float(r[k])) if r.get(k) not in ("", None) else None)
rows, nmf, nout = {}, 0, 0
for t in texts:
    for r in csv.DictReader(io.StringIO(t or "")):
        try: lat, lon = float(r["LATITUDE"]), float(r["LONGITUDE"]); price = int(float(r["PRICE"]))
        except Exception: continue
        lot = (num(r, "LOT SIZE") or 0) / 43560; path = r["URL"].replace("https://www.redfin.com", "")
        if path in rows or lot < MINAC or not (MINP <= price <= MAXP) or r["PROPERTY TYPE"] == "Vacant Land": continue
        if price / lot < 300 or lot > 1000: continue          # a subdivision's acreage on a town lot
        z = zone(lat, lon)
        if z is None or z >= DARK: nout += 1; continue
        text = (r.get("REMARKS") or "") + " | " + (r.get("TAGS") or "").replace(" | ", ". ")
        if D.manufactured("h", r.get("UI PROPERTY TYPE", ""), r.get("REDFIN PROPERTY TYPE", ""), r.get("REMARKS") or "", r.get("TAGS") or "") or MODULAR.search(text):
            nmf += 1; continue
        sqft = int(num(r, "SQUARE FEET") or 0) or None; yr = int(num(r, "YEAR BUILT") or 0) or None
        barn = D.mine(text).get("bn") or ""
        q, why = rate(text, sqft, yr, barn)
        first = seen.get(path) or TODAY
        rows[path] = [z, price, num(r, "BEDS"), num(r, "BATHS"), sqft, round(lot, 1), r["ADDRESS"], r["CITY"], r["STATE OR PROVINCE"],
                      int(num(r, "DAYS ON MARKET")) if r.get("DAYS ON MARKET") not in ("", None) else None, q, yr, path, first,
                      (not first_run) and first > (prev or ""), round(lat, 5), round(lon, 5), why, barn]
L = sorted(rows.values(), key=lambda x: (x[8], -x[10], x[0], -x[5]))
gone = len([k for k in seen if k not in rows]) if not first_run else 0
seen = {x[12]: x[13] for x in L}
json.dump(seen, open(seenp, "w"), separators=(",", ":")); json.dump(dict(date=TODAY, prev=prev, n=len(L)), open(metap, "w"))
# the first search finds hundreds of homes no other tab ever searched: tell details.py they're not all new today. Houses Redfin
# shows as listed 2 days ago or less really are new, so they keep their New flag (Dec 11, 2026)
if first_run:
    REG = os.path.join(ROOT, "land", "first_seen.json"); MP = REG.replace(".json", "_meta.json")
    reg = json.load(open(REG)) if os.path.exists(REG) else {}
    if os.path.exists(MP):
        m = json.load(open(MP)); q = m.setdefault("quiet", {})
        q[TODAY] = sorted(set(q.get(TODAY, [])) | {p for p in (D.PIDRX.search(x[12]).group(1) for x in L if D.PIDRX.search(x[12]) and not (x[9] is not None and x[9] <= 2)) if p not in reg})
        json.dump(m, open(MP, "w"))
DS = dict(date=TODAY, prev=prev, first=first_run, minp=MINP, maxp=MAXP, minac=MINAC, cells=len(cells), L=L)
json.dump(DS, open(HERE + "/dark.json", "w"), separators=(",", ":"), ensure_ascii=False)
from collections import Counter
qc = Counter(x[10] for x in L); zc = Counter(x[0] for x in L)
print(f"DARK DONE {TODAY}: {len(L)} houses of 5+ acres in sky zones 0-2: {qc[2]} custom, {qc[1]} well built, {qc[0]} other; "
      f"{sum(1 for x in L if x[18])} barndominiums; zone 0 {zc[0]}, 1 {zc[1] + zc[2]}, 2 {zc[3] + zc[4]}; {nmf} manufactured or modular left out, "
      f"{nout} outside the dark zones; {sum(1 for x in L if x[14])} new since {prev}; {gone} gone", flush=True)
if page:
    h = open(page).read(); data = "const DS=" + json.dumps(DS, separators=(",", ":"), ensure_ascii=False) + ";"
    m = re.search(r"(?m)^const DS=", h)
    if m:
        s = m.end(); _, e = json.JSONDecoder().raw_decode(h[s:]); assert h[s + e] == ";"
        h = h[:m.start()] + data + h[s + e + 1:]; open(page, "w").write(h); print("page: DS table refreshed", flush=True)
    else: print("::warning::page has no DS table (the Dark Sky tab's code is missing)", flush=True)
