"""Listing details for every home the refresh's Redfin searches saw (Dec 2, 2026).
Reads every saved search (the map-data feed's extra columns, rfjson.py) and gives each home, by Redfin property id:
  photo      data source, MLS number and photo set: the pictures are at
             https://ssl.cdn-redfin.com/photo/<source>/<mbphotov3|bigphoto>/<last 3 of MLS#>/<genMid.|><MLS#>_<n>[_<version>].jpg
             (n = 0 is the main photo; the others carry the version from the photo set, "0-43:2" -> _1_2 ... _43_2)
  tags       features named in the listing's description and highlights (TAGS below), each with the sentence that names it
  mf         1 a manufactured or mobile home (Redfin's type, or a description that says so), 2 land with a mobile home on it
  first      the first day any search saw it (first_seen.json, kept 60 days after a home was last seen, so a listing that drops
             out of one refresh isn't "new" again the next day)
Usage: imported by run_land.py"""
import csv, glob, json, os, re, sys, datetime
csv.field_size_limit(10 ** 8)
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE)
DIRS = ["wcsv", "heads/rf", "heads/rf_hi", "trails/rf", "cities/rf", "og/csv", "rain/csv", "wild/csv", "ocean/csv", "up/wcsv", "sky/csv"]
TODAY = datetime.date.today().isoformat()
NEW_DAYS = 7          # "New" on the site: first seen in the last week (the refresh runs daily)
KEEP_DAYS = 60        # a home not seen for this long is forgotten

# ---- features named in the description. Each: code, label, pattern. Street, subdivision and place names are left out where
# they'd otherwise match ("Bear Creek Rd", "Cliffside Estates").
PLACE = r"(?!\s+(?:rd|road|dr|drive|ln|lane|way|ct|court|blvd|ave|avenue|st|street|pkwy|parkway|hwy|highway|trl|trail|cir|circle|pl|place|subdivision|sub|estates|village|ranch|farms?|elementary|middle|high|school|schools|golf|club|country|plaza|shopping|mall|township|twp|landing|crossing|commons|park|hills|heights|pointe?|community|hoa|addition|acres|area|district|trail|trails|nature|preserve|greenway|trout|marina|apartments|condominiums|condos|resort|lodge|church|cemetery|library|center|centre|academy|hospital|dam)\b)"
TAGS = [
    ("ov", "Over the creek", r"\b(?:built|sits?|sitting|perched|cantilevered|suspended|spans?|spanning|straddl\w*)\s+(?:over|above|across)\s+(?:a|the)\s+(?:creek|stream|brook|waterfall|falls)\b"
                             r"|\b(?:creek|stream|brook)\s+(?:runs|flows|passes|meanders)\s+(?:right\s+)?(?:under|beneath|below)\s+(?:the\s+)?(?:house|home|deck|cabin|structure|living)"),
    ("cr", "Creek or stream", r"\b(?:creek|stream|brook|crick)s?\b" + PLACE + r"(?!\s+(?:view|views)\b)"),
    ("wf", "Waterfall", r"\bwater\s?falls?\b|\bcascad(?:e|es|ing)\s+(?:creek|stream|brook|water|falls)\b|\bfalls\s+on\s+(?:the\s+)?property\b"),
    ("sp", "Spring-fed", r"\bspring[- ]fed\b|\b(?:natural|year[- ]round|private|own|flowing|artesian|bubbling|freshwater|live)\s+springs?\b|\bsprings?\s+(?:on|feeds?|feeding)\s+(?:the\s+)?(?:property|land|pond|creek)\b|\bspring\s?house\b|\bspring\s+box\b"),
    ("pd", "Pond", r"\bponds?\b" + PLACE),
    ("rk", "Boulders or rock outcrops", r"\bboulders?\b|\brock\s+outcrop\w*|\boutcrop\w*|\brock\s+formations?\b|\b(?:rock|stone|granite)\s+ledges?\b|\bledges?\b(?=[^.]{0,40}\b(?:rock|stone|granite)\b)|\bmassive\s+(?:rocks?|stones?)\b|\bgranite\s+(?:boulders?|slabs?|outcrop\w*)\b"),
    ("bl", "Bluff, cliff or ravine", r"\b(?:bluffs?|cliffs?|cliffside|cliff[- ]top|gorge|ravine)\b" + PLACE),
    ("st", "Stone or timber frame", r"\btimber[- ]?fram\w*|\bpost[- ](?:and|&|n)[- ]beam\b|\bstone\s+(?:house|home|cottage|exterior|construction|masonry)\b|\b(?:native|field|natural)\s?stone\s+(?:house|home|cottage|exterior)\b|\bbuilt\s+(?:of|from|with)\s+(?:native\s+|natural\s+|local\s+)?(?:stone|fieldstone|timbers?)\b"),
    ("gl", "Walls of glass", r"\bwalls?\s+of\s+(?:glass|windows)\b|\bfloor[- ]to[- ]ceiling\s+(?:windows|glass)\b|\bwindow\s+walls?\b|\bglass\s+walls?\b"),
    ("ar", "Architect-designed", r"\barchitect[- ]designed\b|\bdesigned\s+by\s+(?:the\s+)?(?:renowned|noted|award[- ]winning|acclaimed|famed|famous|celebrated|well[- ]known|local\s+)?\s*architect|\baward[- ]winning\s+(?:architect|design|architecture|home)\b|\barchitecturally\s+significant\b|\barchitectural\s+(?:gem|masterpiece|significance|treasure|landmark)\b"),
    ("mc", "Mid-century modern", r"\bmid[- ]?century\s+modern\b|\bmodernist\b"),
    ("fl", "Frank Lloyd Wright or organic", r"\bfrank\s+lloyd\s+wright\b|\blloyd\s+wright\b|\busonian\b|\bprairie[- ]style\b|\borganic\s+(?:architecture|design|modern\w*)\b|\btaliesin\b|\bwright[- ](?:inspired|influenced|style|esque)\b|\bfay\s+jones\b|\bbruce\s+goff\b|\bjohn\s+lautner\b"),
    ("ct", "Cantilevered", r"\bcantilever\w*"),
    ("hs", "Built into the hillside", r"\bbuilt\s+into\s+(?:the\s+)?(?:hill|hillside|mountain|mountainside|rock|bluff|slope|landscape|earth)\b|\bearth[- ](?:sheltered|bermed|contact)\b|\bnestled\s+into\s+(?:the\s+)?(?:hill|hillside|mountainside|rock)\b|\bunderground\s+home\b"),
    ("og", "Off-grid", r"\boff[- ](?:the[- ])?grid\b"),
    # barn-style homes (Dec 10, 2026; the Dark Sky tab highlights them): barndominium ("barndo"), shop-house ("shouse"), post-frame
    # or pole-barn homes and converted barns. Restrictions ("no barndominiums") and build-one-here pitches are left out (BARN_NOT).
    ("bn", "Barndominium", r"\bbarn[- ]?d[oa]min\w*|\bbarndos?\b|\bshouses?\b|\bshop[- ](?:house|home)\b|\bbarn[- ]style\s+(?:home|house|living)\b"
                           r"|\bpost[- ]frame\s+(?:home|house|construction|building)\b|\bpole[- ]barn\s+(?:home|house)\b|\bbarn\s+(?:home|house)\b"
                           r"|\bconverted\s+(?:\w+\s+)?barn\s+(?:home|house)\b|\bbarn\s+conversion\b"),
    # water access, for the frontage check (frontage/frontage.py): frontage named outright, or access that is shared or deeded only
    ("fw", "Frontage named", r"\b\d[\d,.]*\s*(?:ft|feet|foot|')\.?\s+(?:of\s+)?(?:private\s+|direct\s+|level\s+|sandy\s+|gentle\s+|deep\s+water\s+)?"
                             r"(?:water\s?front(?:age)?|frontage|shore\s?line|shore\s?front|lake\s?front(?:age)?|river\s?front(?:age)?)\b"
                             r"|\bprivate\s+(?:dock|boat\s+(?:dock|slip|house|ramp|launch)|beach|shoreline)\b"
                             r"|\b(?:your|its)\s+own\s+(?:private\s+)?(?:dock|beach|shoreline|boat\s+(?:dock|ramp|slip|launch))\b"),
    ("ac", "Shared or deeded water access", r"\bdeeded\s+(?:lake\s+|river\s+|water\s+|beach\s+|boat\s+|waterfront\s+)?(?:access|rights?|dock|slip|beach|lot)\b"
                             r"|\b(?:shared|community|association|common|neighborhood)\s+(?:boat\s+)?(?:dock|beach|ramp|launch|slip|lake\s+access|waterfront|water\s+access|access\s+to\s+the\s+(?:lake|river))\b"
                             r"|\blake\s+(?:rights|privileges)\b|\bdock\s+rights?\b|\bright\s+of\s+way\s+to\s+the\s+(?:lake|river|water)\b"),
]
TAGRX = [(c, l, re.compile(p, re.I)) for c, l, p in TAGS]
LABEL = {c: l for c, l, _ in TAGS}
BARN_NOT = re.compile(r"\b(?:no|not|nor|prohibit\w*|restrict\w*|without|excludes?|build(?:ing)?|potential|could|would|ideal\s+(?:spot|site|for)|perfect\s+(?:spot|site|for)|room\s+for|future|plans?\s+for|dream(?:ing)?\s+of)\b[^.]{0,45}$", re.I)
MFRX = re.compile(r"\b(?:manufactured|mobile)\s+homes?\b|\b(?:single|double|triple)[- ]?wide\b|\bmanufactured\s+housing\b|\btrailer\s+home\b", re.I)
MF_NOT_BEFORE = re.compile(r"\b(?:no|not|nor|prohibit\w*|restrict\w*|without|never|excludes?|allow\w*|permit\w*|welcome|ok|okay)\b[^.]{0,40}$", re.I)
MF_NOT_AFTER = re.compile(r"^[^.]{0,30}\b(?:allowed|permitted|prohibited|not\s+allowed|ok|okay|welcome|acceptable|restrict\w*|parks?|community|communities|lots?|pads?|sites?|hook[- ]?ups?)\b", re.I)
LAND_MH = re.compile(r"\b(?:with|includes?|including|has|having|features?|offers?|there\s+is|existing|older|old|current|currently|newer)\s+(?:a\s+|an\s+|the\s+)?(?:\d{4}\s+)?(?:older\s+|old\s+|newer\s+|nice\s+|\d+\s*(?:bed|br|bd)\w*\s+)?(?:\d\s*(?:bath|ba)\w*\s+)?(?:single[- ]?wide\s+|double[- ]?wide\s+)?(?:mobile|manufactured)\s+home\b|\b(?:single|double|triple)[- ]?wide\b", re.I)

def sentence(text, a, b, n=200):
    s = max(text.rfind(". ", 0, a), text.rfind("! ", 0, a), text.rfind("? ", 0, a)); s = 0 if s < 0 else s + 2
    e = min([i for i in (text.find(". ", b), text.find("! ", b), text.find("? ", b)) if i >= 0] or [len(text)]) + 1
    t = text[s:e].strip()
    if len(t) > n:     # keep the match in view
        c = (a + b) // 2 - s; lo = max(0, min(len(t) - n, c - n // 2)); t = ("…" if lo else "") + t[lo:lo + n].strip() + ("…" if lo + n < len(t) else "")
    return t
# a "waterfall" that is a kitchen island, a shower head or a pool feature isn't one; Boulder, Colorado isn't a boulder
NOT_FALLS = re.compile(r"island|counter|quartz|granite|marble|shower|faucet|rainfall|pool|\bspa\b|hot\s?tub|koi|fountain|kitchen|bath|vanity|edge|tile|sink", re.I)
def mine(text):
    """{code: sentence} for the features a description names"""
    out = {}
    for c, _, rx in TAGRX:
        for m in rx.finditer(text):
            if c == "cr" and re.search(r"\b(?:no|not|nor)\b[^.]{0,20}$", text[max(0, m.start() - 25):m.start()], re.I): continue
            if c == "wf" and NOT_FALLS.search(text[max(0, m.start() - 40):m.end() + 40]): continue
            if c == "rk" and m.group(0) == "Boulder" and not re.search(r"(?:^|[.!?|]\s*)$", text[:m.start()]): continue
            if c == "cr" and re.match(r"brook\s+trout", text[m.start():m.end() + 7], re.I): continue
            if c == "bn" and (BARN_NOT.search(text[max(0, m.start() - 50):m.start()]) or MF_NOT_AFTER.search(text[m.end():m.end() + 32])): continue
            out[c] = sentence(text, m.start(), m.end()); break
    if "ov" in out: out.pop("cr", None)
    return out
def manufactured(kind, uipt, ptype, text, tags):
    if uipt == "7" or ptype == "10": return 1
    t = text + " | " + tags
    if kind == "h":
        for m in MFRX.finditer(t):
            if MF_NOT_BEFORE.search(t[max(0, m.start() - 45):m.start()]) or MF_NOT_AFTER.search(t[m.end():m.end() + 32]): continue
            return 1
    elif kind == "l":
        for m in LAND_MH.finditer(t):
            if MF_NOT_BEFORE.search(t[max(0, m.start() - 45):m.start()]) or MF_NOT_AFTER.search(t[m.end():m.end() + 32]): continue
            return 2
    return 0

KIND = {"Single Family Residential": "h", "Vacant Land": "l", "Mobile/Manufactured Home": "h", "Ranch": "h"}
def num(x, f=float):
    try: return f(float(x))
    except (TypeError, ValueError): return None
def collect():
    """every home in the saved searches with the extra columns -> {pid: record}"""
    H = {}; files = 0; short = 0
    for d in DIRS:
        for f in glob.glob(os.path.join(PL, d, "**", "*.csv"), recursive=True):
            files += 1
            try: rows = list(csv.reader(open(f, encoding="utf-8", errors="replace")))
            except Exception: continue
            for r in rows[1:]:
                if len(r) < 37: short += 1; continue
                m = re.search(r"/home/(\d+)", r[20])
                if not m or not r[25]: continue
                pid = m.group(1)
                if pid in H: H[pid]["src"].add(d.split("/")[0]); continue
                H[pid] = dict(pid=pid, path=r[20].replace("https://www.redfin.com", ""), kind=KIND.get(r[2], "o"), uipt=r[30], ptype=r[29],
                              addr=r[3], city=r[4], st=r[5], price=num(r[7], int), beds=num(r[8]), baths=num(r[9]), sqft=num(r[11], int),
                              lot=num(r[12]), year=num(r[13], int), dom=num(r[14], int), lat=num(r[25]), lon=num(r[26]), mls=r[22], ds=r[31],
                              ph=r[32], np=num(r[33], int) or 0, stories=num(r[34]), tags=r[35], text=r[36], src={d.split("/")[0]})
    print(f"details: {len(H)} homes from {files} saved searches", flush=True)
    global STATS
    n = max(len(H), 1)
    STATS = dict(homes=len(H), searches=files, rows_without_details=short,
                 photos=round(sum(1 for h in H.values() if h["ds"] and h["mls"] and h["np"]) / n, 3),
                 descriptions=round(sum(1 for h in H.values() if len(h["text"]) > 40) / n, 3),
                 prices=round(sum(1 for h in H.values() if h["price"]) / n, 3),
                 sizes=round(sum(1 for h in H.values() if h["kind"] != "h" or h["sqft"]) / n, 3))
    return H
STATS = {}
def enrich(H):
    for h in H.values():
        h["feat"] = mine(h["text"] + " | " + h["tags"].replace(" | ", ". "))
        h["mf"] = manufactured(h["kind"], h["uipt"], h["ptype"], h["text"], h["tags"])
    return H

# ---- first seen, across every search and refresh
REG = os.path.join(HERE, "first_seen.json")
def registry(H, seed=None):
    """seed: {pid: first date} from the tabs' own records, used the first time. Returns (reg, first_run)."""
    reg = json.load(open(REG)) if os.path.exists(REG) else None
    first_run = reg is None
    if first_run: reg = {p: [d, TODAY] for p, d in (seed or {}).items() if d}
    for p in H:
        if p in reg: reg[p][1] = TODAY
        else: reg[p] = [TODAY, TODAY]
    cut = (datetime.date.today() - datetime.timedelta(days=KEEP_DAYS)).isoformat()
    reg = {p: v for p, v in reg.items() if v[1] >= cut}
    # first run: every home the searches saw that day gets that date, so only the tabs' own records say which were really new that day
    meta = {"first_run_date": TODAY, "seed_today": sorted(p for p, d in (seed or {}).items() if d == TODAY)} if first_run else \
        (json.load(open(REG.replace(".json", "_meta.json"))) if os.path.exists(REG.replace(".json", "_meta.json")) else {"first_run_date": "2026-12-02"})
    json.dump(reg, open(REG, "w"), separators=(",", ":")); json.dump(meta, open(REG.replace(".json", "_meta.json"), "w"))
    return reg, meta
def cutoff():
    return (datetime.date.today() - datetime.timedelta(days=NEW_DAYS)).isoformat()
_SEED = {}
def is_new(reg, meta, pid):
    """first seen in the last NEW_DAYS days. Dates before the first run come from the tabs' own records; on the first run's date
    only the listings the tabs themselves first saw that day count (the rest were simply first seen because the record began)."""
    v = reg.get(pid)
    if not v or v[0] <= cutoff(): return False
    # a tab's first search (the Dark Sky tab, Dec 10, 2026) finds homes that were simply never searched before: run_dark.py lists
    # them under "quiet" for that day, so they aren't all "new"
    if pid in set((meta.get("quiet") or {}).get(v[0], [])): return False
    frd = meta.get("first_run_date", TODAY)
    if v[0] != frd: return True
    k = id(meta)
    if k not in _SEED: _SEED[k] = set(meta.get("seed_today", []))
    return pid in _SEED[k]

# ---- the site's listing tables: where each keeps its path, first-seen date and "new" flag
TABLES = {"LS": (12, 14, 15), "SH": (12, 14, 15), "TR": (11, 13, 14), "CT": (12, 14, 15), "OG": (12, 13, 14), "RF": (13, 14, 15),
          "ML": (12, 13, 14), "OC": (12, 13, 14), "UP": (13, 14, 15), "DS": (12, 13, 14)}
LATI = {"LS": 16, "SH": 16, "TR": 15, "CT": 16, "OG": 15, "RF": 16, "ML": 15, "OC": 15, "UP": 16, "DS": 15}
PIDRX = re.compile(r"/home/(\d+)")
def page_obj(h, name):
    i = h.find("const " + name + "=")
    if i < 0: return None, None, None
    s = i + len("const " + name + "="); o, e = json.JSONDecoder().raw_decode(h[s:]); return o, s, s + e
def rows_of(name, o): return [x for v in o.values() for x in v] if name == "LS" else o["L"]
def site_listings(h):
    """{pid: [(table, row), ...]} for every listing on the page"""
    out = {}
    for n in TABLES:
        o, _, _ = page_obj(h, n)
        if o is None: continue
        pi = TABLES[n][0]
        for x in rows_of(n, o):
            m = PIDRX.search(str(x[pi]))
            if m: out.setdefault(m.group(1), []).append((n, x))
    return out
def seed_from_page(h):
    seed = {}
    for p, refs in site_listings(h).items():
        ds = [x[TABLES[n][1]] for n, x in refs if isinstance(x[TABLES[n][1]], str) and re.match(r"\d{4}-\d\d-\d\d$", x[TABLES[n][1]])]
        if ds: seed[p] = min(ds)
    return seed
def rewrite_new(h, reg, meta):
    """every tab: "New" = first seen by any search in the last NEW_DAYS days; first-seen dates from the shared record"""
    prev = cutoff(); counts = {}
    for n, (pi, fi, ni) in TABLES.items():
        o, s, e = page_obj(h, n)
        if o is None: continue
        c = 0
        for x in rows_of(n, o):
            m = PIDRX.search(str(x[pi]))
            if not m: continue
            p = m.group(1)
            if p in reg: x[fi] = reg[p][0]
            x[ni] = is_new(reg, meta, p); c += bool(x[ni])
        if isinstance(o, dict) and "prev" in o: o["prev"] = prev
        h = h[:s] + json.dumps(o, separators=(",", ":"), ensure_ascii=False) + h[e:]
        counts[n] = c
    r, rs, re_ = page_obj(h, "RUN")
    if r is not None:
        r["prev"] = prev; r["new"] = counts.get("LS", 0); h = h[:rs] + json.dumps(r, separators=(",", ":"), ensure_ascii=False) + h[re_:]
    return h, counts

# ---- what the site loads (details.json)
def photo_ok(h): return bool(h["ds"] and h["mls"] and h["np"])
def site_record(h):
    """[data source, MLS#, photo set, photo count, tag codes, manufactured flag]"""
    return [h["ds"] if photo_ok(h) else "", h["mls"] if photo_ok(h) else "", h["ph"] if photo_ok(h) else "", h["np"] if photo_ok(h) else 0,
            ",".join(h["feat"]), h["mf"]]
