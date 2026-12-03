"""Google Earth / Google My Maps export (Dec 1, 2026). Run after every refresh (assemble step "maps export"); the files are
published with the site at https://cyberviking78.github.io/clearest-water/export/.
  clearest-water.kmz      everything, in folders, for Google Earth (web, phone or Earth Pro); not for My Maps, which turns
                          each folder into a layer and stops at 10 layers
  mymaps/1-waters.kml     ranked clear lakes, rivers and springs (one point each)
  mymaps/2-springheads.kml  springheads of magnitude 1-3 (magnitude 4 is in the Earth file only: My Maps takes 2,000 points a layer)
  mymaps/3-listings.kml   houses and land on the water up to $750k, plus springhead listings
  mymaps/4-upscale.kml    houses $750k-1.25M on the water
  mymaps/5-spring-looks.kml  Florida and Missouri springs rated clear blue or clear, with photo links
  mymaps/6-landscape.kml  Landscape homes: a stream, waterfall, spring, rock or steep ground on or by the lot (score 7+ for My Maps)
Each point carries its facts and links (Redfin, Google Maps, satellite) in its description.
Usage: make_kml.py <page.html> <out dir>"""
import json, os, re, sys, zipfile, html
from xml.sax.saxutils import escape as X
page, out = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h = open(page).read()
def obj(n):
    i = h.find("const " + n + "=")
    if i < 0: return None
    o, _ = json.JSONDecoder().raw_decode(h[i + len("const " + n + "="):]); return o
P = json.load(open(ROOT + "/props.json")); LS = json.load(open(ROOT + "/listings.json"))
SH = json.load(open(ROOT + "/heads/sh.json")); UP = json.load(open(ROOT + "/up/up.json"))
FSI = obj("FSI") or []; MOS = obj("MOS") or []
FSIU = "https://floridaspringsinstitute.org/wp-content/uploads/"
# "New": first seen by any search in the last week (land/first_seen.json, kept by land/run_land.py)
import datetime
try:
    REG = json.load(open(ROOT + "/land/first_seen.json")); RMETA = json.load(open(ROOT + "/land/first_seen_meta.json"))
except Exception: REG, RMETA = {}, {}
CUT = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
def is_new(path):
    m = re.search(r"/home/(\d+)", path or ""); v = REG.get(m.group(1)) if m else None
    return bool(v) and v[0] > CUT and v[0] > RMETA.get("first_run_date", "9999")
LANDJ = json.load(open(ROOT + "/land/land.json")) if os.path.exists(ROOT + "/land/land.json") else {"L": []}
money = lambda p: f"${p:,.0f}"
gm = lambda la, lo: f"https://www.google.com/maps/search/?api=1&query={la:.5f},{lo:.5f}"
sat = lambda la, lo: f"https://www.google.com/maps/@?api=1&map_action=map&center={la:.5f},{lo:.5f}&zoom=18&basemap=satellite"
def a(url, t): return f'<a href="{html.escape(url)}">{html.escape(t)}</a>'
def pm(name, la, lo, style, lines, links):
    d = "<br>".join(html.escape(x) for x in lines if x) + "<br>" + " · ".join(links + [a(gm(la, lo), "Google Maps"), a(sat(la, lo), "Satellite")])
    return (f"<Placemark><name>{X(name)}</name><styleUrl>#{style}</styleUrl><description><![CDATA[{d}]]></description>"
            f"<Point><coordinates>{lo:.5f},{la:.5f},0</coordinates></Point></Placemark>")
STYLES = {  # KML colours are aabbggrr
    "lake": ("ff8a5a0f", "http://maps.google.com/mapfiles/kml/paddle/blu-circle.png"),
    "river": ("ff3c9a00", "http://maps.google.com/mapfiles/kml/paddle/grn-circle.png"),
    "spring": ("ffb06c8e", "http://maps.google.com/mapfiles/kml/paddle/purple-circle.png"),
    "head": ("ffb06c8e", "http://maps.google.com/mapfiles/kml/paddle/purple-diamond.png"),
    "listing": ("ff2020d0", "http://maps.google.com/mapfiles/kml/paddle/red-circle.png"),
    "land": ("ff2080d0", "http://maps.google.com/mapfiles/kml/paddle/orange-circle.png"),
    "shl": ("ff2020d0", "http://maps.google.com/mapfiles/kml/paddle/red-diamond.png"),
    "up": ("ff00b4f0", "http://maps.google.com/mapfiles/kml/paddle/ylw-stars.png"),
    "blue": ("ffe08a1e", "http://maps.google.com/mapfiles/kml/paddle/ltblu-stars.png"),
    "clear": ("ffa0c026", "http://maps.google.com/mapfiles/kml/paddle/ltblu-circle.png"),
    "land": ("ff2a8a7a", "http://maps.google.com/mapfiles/kml/paddle/grn-blank.png"),
    "landh": ("ff2a8a7a", "http://maps.google.com/mapfiles/kml/paddle/grn-stars.png"),
}
def doc(name, desc, body):
    # names stay hidden (thousands of labels bury the map); hovering or selecting a point shows its name
    st = "".join(f'<Style id="{k}-n"><IconStyle><scale>0.8</scale><Icon><href>{u}</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style>'
                 f'<Style id="{k}-h"><IconStyle><scale>1.0</scale><Icon><href>{u}</href></Icon></IconStyle><LabelStyle><scale>0.9</scale></LabelStyle></Style>'
                 f'<StyleMap id="{k}"><Pair><key>normal</key><styleUrl>#{k}-n</styleUrl></Pair><Pair><key>highlight</key><styleUrl>#{k}-h</styleUrl></Pair></StyleMap>'
                 for k, (c, u) in STYLES.items())
    return (f'<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>{X(name)}</name>'
            f"<description>{X(desc)}</description>{st}{body}</Document></kml>\n")
folder = lambda n, items: f"<Folder><name>{X(n)}</name>{''.join(items)}</Folder>"
def state_of(g, e): return e.get("st") or ("FL" if g == "FS" else g)
# ---- waters
W = {"lake": [], "river": [], "spring": []}
for g, v in P.items():
    for i, e in enumerate(v):
        if e.get("skip") or e.get("dot") is None or e.get("sat"): continue      # satellite-clear lakes: thousands, not measured
        la, lo = e["dot"]; st = state_of(g, e)
        rank = f"#{e['rk']} clearest {e['t']} in {st}" if e.get("rk") else ("Great Lakes shoreline" if e.get("gl") else "known for clear water")
        W[e["t"]].append(pm(e["n"], la, lo, e["t"], [f"{rank} · {e['v']}", f"{e.get('c', '')} Co., {st}" if e.get("c") else st], []))
# ---- springheads
H = {1: [], 2: [], 3: [], 4: []}
for hd in SH["heads"]:
    nm, st, cty, mag, cfs, yr = hd[:6]; la, lo = hd[8], hd[9]
    if la is None or mag not in H: continue
    H[mag].append(pm(nm, la, lo, "head", [f"Springhead, magnitude {mag}" + (f" · about {cfs:g} cfs ({yr})" if cfs else ""), f"{cty} Co., {st}" if cty else st], []))
# ---- listings on the water (to $750k) and springhead listings
LI = []
LIS = []     # listings on lakes that look clear by satellite (MI, MN, WI, VT, NH, ME, NY, NC): their own My Maps layer
for g, rows in LS.items():
    for x in rows:
        if x[1] == 1 or x[16] is None: continue
        e = P[g][x[0]]; st = state_of(g, e); house = x[3] == "h"
        facts = " · ".join(t for t in ["House" if house else "Land", f"{x[4]:g} bd" if house and x[4] else "", f"{x[5]:g} ba" if house and x[5] else "",
                                         f"{x[6]:,} sq ft" if house and x[6] else "", f"{x[7]:g} acres" if x[7] else ""] if t)
        (LIS if e.get("sat") else LI).append(pm(f"{money(x[2])} · {e['n']}", x[16], x[17], "listing" if house else "land",
                     [facts, f"{x[8]}, {x[9]}, {st}", f"On {e['n']} ({e['v']})" + (f", {x[11]} m from the shore" if x[11] is not None else ""), "New this week" if is_new(x[12]) else ""],
                     [a("https://www.redfin.com" + x[12], "Redfin")]))
SHL = []
TIER = ["vent on the lot", "vent at the lot's edge", "vent on adjoining land, same owner", "vent likely on the lot", "vent on the parent parcel"]
for x in SH["L"]:
    hd = SH["heads"][x[0]]; house = x[3] == "h"
    if x[16] is None: continue
    SHL.append(pm(f"{money(x[2])} · {hd[0]}", x[16], x[17], "shl",
                  [("House" if house else "Land") + (f" · {x[7]:g} acres" if x[7] else ""), f"{x[8]}, {x[9]}, {hd[1]}", f"{hd[0]}, magnitude {hd[3]}: {TIER[x[1]] if x[1] < len(TIER) else ''}",
                   f"Vent at {hd[8]:.5f}, {hd[9]:.5f}" if hd[8] is not None else ""],
                  [a("https://www.redfin.com" + x[12], "Redfin")] + ([a(gm(hd[8], hd[9]), "Vent")] if hd[8] is not None else [])))
# ---- upscale
UPK = {"l": "lake", "g": "Great Lake", "r": "river", "m": "wild lake"}
UL = []
for x in UP["L"]:
    if x[18] == 1 or x[16] is None: continue
    UL.append(pm(f"{money(x[4])} · {x[1]}", x[16], x[17], "up",
                 [" · ".join(t for t in ["House", f"{x[5]:g} bd" if x[5] else "", f"{x[6]:g} ba" if x[6] else "", f"{x[7]:,} sq ft" if x[7] else "", f"{x[8]:g} acres" if x[8] else ""] if t),
                  f"{x[9]}, {x[10]}, {x[2]}", f"On {x[1]} ({UPK[x[0]]}, {x[3]})", "New this week" if is_new(x[13]) else ""],
                 [a("https://www.redfin.com" + x[13], "Redfin")]))
# ---- spring looks (Florida and Missouri)
SL = {"blue": [], "clear": []}
for r in list(FSI) + list(MOS):
    if r[5] not in SL: continue
    mo = len(r) > 9 and r[9] == "mo"; img = r[6] if (mo or not r[6] or r[6].startswith("http")) else FSIU + r[6]
    links = [a(img, "Photo")] if img else []
    if mo and r[12]: links.append(a(f"https://digital.library.missouri.edu/sites/default/files/2025-02/mu_417688.pdf#page={r[12]}", "1944 photo"))
    SL[r[5]].append(pm(r[2], r[0], r[1], r[5], [("Clear blue" if r[5] == "blue" else "Clear") + (f" · magnitude {r[4]}" if r[4] and r[4] < 9 else ""),
                                               f"{r[3]} Co., {'MO' if mo else 'FL'}", (r[8] or "")[:300]], links))
# ---- landscape homes
LH = []
for x in LANDJ["L"]:
    pid, path, la, lo, price, ty = x[:6]; sc, F = x[14], x[18]
    facts = " · ".join(t for t in ["Land" if ty == "l" else "House", f"{x[6]:g} bd" if ty == "h" and x[6] else "", f"{x[7]:g} ba" if ty == "h" and x[7] else "",
                                     f"{x[8]:,} sq ft" if ty == "h" and x[8] else "", f"{x[9]:g} acres" if x[9] else ""] if t)
    LH.append((sc, pm(f"{money(price) if price else ''} · landscape {sc}", la, lo, "landh" if sc >= 9 else "land",
                      [facts, f"{x[11]}, {x[12]}, {x[13]}"] + [f[2][0].upper() + f[2][1:] for f in sorted(F, key=lambda f: -f[1])[:4]] + ["New this week" if x[21] else ""],
                      [a("https://www.redfin.com" + path, "Redfin")])))
date = UP.get("date", "")
os.makedirs(out + "/mymaps", exist_ok=True)
ABOUT = f"Clearest Water by State, refreshed {date}. https://cyberviking78.github.io/clearest-water/"
earth = doc("Clearest Water by State (for Google Earth, not My Maps)", ABOUT, "".join([
    folder("Clear lakes", W["lake"]), folder("Clear rivers", W["river"]), folder("Clear springs", W["spring"]),
    folder("Springheads", [folder(f"Magnitude {m}", H[m]) for m in (1, 2, 3, 4)]),
    folder("Spring looks (Florida and Missouri)", [folder("Clear blue", SL["blue"]), folder("Clear", SL["clear"])]),
    folder("Listings on the water (to $750k)", LI), folder("Listings on lakes clear by satellite (not measured)", LIS), folder("Springhead listings", SHL), folder("Upscale houses ($750k-1.25M)", UL),
    folder("Landscape homes (streams, waterfalls, springs, rock, steep ground)", [folder("Score 9 and up", [p for sc, p in LH if sc >= 9]),
                                                                                 folder("Score 7-8", [p for sc, p in LH if 7 <= sc < 9]),
                                                                                 folder("Score 5-6", [p for sc, p in LH if sc < 7])])]))
with zipfile.ZipFile(out + "/clearest-water.kmz", "w", zipfile.ZIP_DEFLATED) as z: z.writestr("doc.kml", earth)
layers = [("1-waters", "Clear lakes, rivers and springs", W["lake"] + W["river"] + W["spring"]),
          ("2-springheads", "Springheads, magnitude 1-3", H[1] + H[2] + H[3]),
          ("3-listings", "Listings on the water to $750k and springhead listings", LI + SHL),
          ("4-upscale", "Upscale houses $750k-1.25M on the water", UL),
          ("5-spring-looks", "Clear blue and clear springs (FL, MO)", SL["blue"] + SL["clear"]),
          ("6-landscape", "Landscape homes, score 7 and up", [p for sc, p in sorted(LH, key=lambda t: -t[0]) if sc >= 7][:2000]),
          ("7-satellite-lakes", "Listings on lakes that look clear by satellite (not measured)", LIS[:2000])]
for fn, name, items in layers:
    assert len(items) <= 2000, (fn, len(items))
    open(f"{out}/mymaps/{fn}.kml", "w").write(doc(f"My Maps layer {fn[0]} of {len(layers)}: {name}", ABOUT, "".join(items)))
print("maps export:", ", ".join(f"{fn} {len(items)}" for fn, _, items in layers), "| Earth file:", round(os.path.getsize(out + "/clearest-water.kmz") / 1e6, 1), "MB")
