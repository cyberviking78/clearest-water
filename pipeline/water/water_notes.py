"""Water notes (Dec 2, 2026): how old each clarity measurement is, and each lake's algae-bloom history.
  - Measured when: the Lakes and Rivers tabs already give each water's years of readings; this carries them to where you pick a
    property: the Property tab's water rows, the map's listing popups and the Upscale tab, as "measured 2000-2023". Readings whose
    last year is ten or more years back are marked "last measured <year>" in amber.
  - Algae blooms: EPA's Cyanobacteria Assessment Network (CyAN; NASA, NOAA, USGS and EPA), EnviroAtlas "Cyanobacteria Index for the
    Continental United States" (src/cyan_lakes.csv, from https://enviroatlas.epa.gov/download/CyanLakes_poly_public_CSV.zip):
    for 2,196 large lakes and reservoirs, the share of weekly satellite images (300 m pixels, OLCI 2017-2021 and MERIS 2008-2011)
    in which cyanobacteria were detected, averaged over the lake. Matched to the site's lakes by location (cyan_match.py: the lake's
    map dot inside the CyAN outline; src/cyan_match.json), not by name, since names like Bear Lake repeat within a state. Shown on the Lakes tab, the Property tab, Upscale and the map popups:
    under 5% "rare", 5-20% "some", 20% or more "frequent" (amber). Small lakes are too small for the satellite and have no entry.
Idempotent: re-running refreshes the CY data. Usage: water_notes.py page.html"""
import csv, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
page = sys.argv[1]; h = open(page).read()
def norm(n): return re.sub(r"[^a-z0-9]", "", re.sub(r"^the\s+", "", (n or "").lower().replace("&", "and")))
rows = list(csv.DictReader(open(os.path.join(HERE, "src", "cyan_lakes.csv"), encoding="utf-8-sig")))
def num(v):
    try: return float(v)
    except (TypeError, ValueError): return None
BYID = {r["COMID"].strip(): r for r in rows}
M = json.load(open(os.path.join(HERE, "src", "cyan_match.json")))["match"]     # cyan_match.py: the site's lake dot inside the CyAN outline
CY = {}
for key, comid in M.items():
    r = BYID.get(str(comid))
    if not r: continue
    st, name = key.split("|", 1); n = norm(name)
    new = [num(r[f"{y} Average Bloom Frequency"]) for y in range(2017, 2022)]; old = [num(r[f"{y} Average Bloom Frequency"]) for y in range(2008, 2012)]
    new = [v for v in new if v is not None]; old = [v for v in old if v is not None]
    if not new and not old: continue
    CY[f"{st}|{n}"] = [round(sum(new) / len(new), 1) if new else None, round(max(new), 1) if new else None, round(sum(old) / len(old), 1) if old else None]
# the page finds a lake's record by state and name, so a name the state's lake list holds twice gets none (it could be the other lake)
try:
    PR = json.loads(re.search(r"const PR=(\{.*?\});\n", h, re.S).group(1))
    from collections import Counter
    dup = {f"{st}|{n}" for st, v in PR.items() for n, c in Counter(norm(e[1]) for e in v if e[0] == "l" and "satellite" not in (e[3] or "")).items() if c > 1}
    CY = {k: v for k, v in CY.items() if k not in dup}
except AttributeError: pass
data = "const CY=" + json.dumps(CY, separators=(",", ":")) + ";\n"
UPGRADE = [('''${r[0]==="l"?cyChip(k,r[1]):""}''', '''${r[0]==="l"&&!/satellite/.test(r[3]||"")?cyChip(k,r[1]):""}'''),     # satellite lakes (sat_search.py)
           ('''${w.t==="lake"?cyChip(w.st,w.n):""}''', '''${w.t==="lake"&&!/satellite/.test(w.v||"")?cyChip(w.st,w.n):""}''')]
if "function cyFor(" in h:
    h = re.sub(r"const CY=\{.*?\};\n", lambda m: data, h, count=1, flags=re.S)
    for a, b in UPGRADE:
        if a in h: h = h.replace(a, b)
    open(page, "w").write(h); print("water notes data refreshed:", len(CY), "lakes"); sys.exit()
def rep(old, new, count=1):
    global h
    assert h.count(old) == count, f"{h.count(old)}x: {old[:100]}"
    h = h.replace(old, new)
CSS = """
/* water notes (pipeline/water/water_notes.py) */
.wage{color:var(--muted)} .wage.old{color:var(--warn);font-weight:600}
.cy{font-size:11px;font-weight:600;border-radius:4px;padding:0 5px;white-space:nowrap;background:var(--lake-soft);color:var(--lake)}
.cy.some{background:var(--warn-soft);color:var(--warn)} .cy.freq{background:var(--warn);color:var(--surface)}
"""
rep(".upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}", ".upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}" + CSS)
JS = r'''
/* ---------- water notes: measurement years and algae-bloom history (pipeline/water/water_notes.py) ---------- */
const CYN=n=>String(n||"").toLowerCase().replace(/&/g,"and").replace(/^the\s+/,"").replace(/[^a-z0-9]/g,"");
function cyFor(st,n){return CY[st+"|"+CYN(n)]||null}
function cyChip(st,n){const c=cyFor(st,n); if(!c||c[0]==null)return"";
  const v=c[0], cl=v>=20?"freq":v>=5?"some":"", w=v>=20?"Frequent algae blooms":v>=5?"Some algae blooms":"Rare algae blooms";
  return ` <span class="cy ${cl}" title="EPA CyAN satellite record: cyanobacteria detected in ${v}% of weekly images on average in 2017–2021 (worst year ${c[1]}%)${c[2]!=null?`; ${c[2]}% in 2008–2011`:""}. Large lakes only.">${w} · ${v}%</span>`}
function wYears(st,kind,n){const T=kind==="river"||kind==="r"?(RV[st]||{rows:[]}).rows:(LK[st]||{rows:[]}).rows; const r=T.find(r=>r.n===n); return r&&r.y?r.y:null}
function wAge(st,kind,n){const y=wYears(st,kind,n); if(!y)return""; const last=+String(y).slice(-4), old=last&&last<=new Date().getFullYear()-10;
  return ` · <span class="wage${old?" old":""}" title="Years of the clarity readings behind this figure">${old?`last measured ${last}`:`measured ${esc(y)}`}</span>`}
'''
rep("/* ---------- map tab ---------- */", JS + "\n/* ---------- map tab ---------- */")
rep("const SRC=[", data + "const SRC=[")
# Lakes tab: algae note on each measured lake
rep('''${r.lq?` · <a href="https://lakequality.org${esc(r.lq)}" target="_blank" rel="noopener">LakeQuality</a>`:""}</small></div><div class="val"><b>${r.ft.toFixed(1)}</b>''',
    '''${r.lq?` · <a href="https://lakequality.org${esc(r.lq)}" target="_blank" rel="noopener">LakeQuality</a>`:""}${cyChip(k,r.n)}</small></div><div class="val"><b>${r.ft.toFixed(1)}</b>''')
# Property tab: years and algae beside the clarity figure
rep('''r[2]?`#${r[2]} ${r[0]==="l"?"clearest lake":"clearest river"} · ${esc(r[3])}`:"Known for clear water · not measured"}''',
    '''r[2]?`#${r[2]} ${r[0]==="l"?"clearest lake":"clearest river"} · ${esc(r[3])}${wAge(k,r[0],r[1])}${r[0]==="l"&&!/satellite/.test(r[3]||"")?cyChip(k,r[1]):""}`:"Known for clear water · not measured"}''')
# map popups
rep('''${w.dist!=null?`, ${w.dist} m from shore`:""}${w.fr?fsiWord(fsiRow(w.fr)):""})</span>`).join("<br>");''',
    '''${w.dist!=null?`, ${w.dist} m from shore`:""}${w.fr?fsiWord(fsiRow(w.fr)):""}${w.t==="lake"||w.t==="river"?wAge(w.st,w.t,w.n):""})</span>${w.t==="lake"&&!/satellite/.test(w.v||"")?cyChip(w.st,w.n):""}`).join("<br>");''')
# Upscale: water rows and popups
rep('''<small>${esc(x0[3])}${x0[20]?` · ${esc(x0[20])} Co.`:""}</small>''',
    '''<small>${esc(x0[3])}${x0[0]==="l"||x0[0]==="r"?wAge(x0[2],x0[0],x0[1]):""}${x0[20]?` · ${esc(x0[20])} Co.`:""}${x0[0]==="l"||x0[0]==="m"?cyChip(x0[2],x0[1]):""}</small>''')
rep('''<div class="pp-water"><b>${esc(water)}</b> · ${UPK[kind].toLowerCase()} · ${esc(wv)}<br>${upWhere(x)}</div>''',
    '''<div class="pp-water"><b>${esc(water)}</b> · ${UPK[kind].toLowerCase()} · ${esc(wv)}${kind==="l"||kind==="r"?wAge(st,kind,water):""}${kind==="l"||kind==="m"?cyChip(st,water):""}<br>${upWhere(x)}</div>''')
SRCL = ' ["EPA Cyanobacteria Assessment Network (CyAN), EnviroAtlas: algae-bloom frequency of large lakes, 2008-2011 and 2017-2021","https://www.epa.gov/water-research/cyanobacteria-assessment-network-cyan"],\n'
i = h.index("const SRC=[") + len("const SRC=["); assert h[i] == "\n"; h = h[:i + 1] + SRCL + h[i + 1:]
open(page, "w").write(h)
# how many of the site's lakes found a match
LK = json.loads(re.search(r"const LK=(\{.*?\});\n", h, re.S).group(1))
m = sum(1 for st, v in LK.items() for r in v["rows"] if f"{st}|{norm(r['n'])}" in CY)
print("water notes added:", len(CY), "CyAN lakes;", m, "of the Lakes tab's", sum(len(v["rows"]) for v in LK.values()), "lakes have a bloom record")
