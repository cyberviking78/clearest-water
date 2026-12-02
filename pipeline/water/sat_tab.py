"""Page patch (Dec 2, 2026): lakes that look clear from space, on the Lakes tab and the map (data: sat_lakes.json, sat_lakes.py).
Each state's lake list ends with "N more lakes look clear from space": unmeasured lakes whose summer satellite colour is 500 nm or
bluer, with the clarity that colour usually means on measured lakes, their size, and links to the satellite view and to Zillow's
waterfront listings around them. On the map, "Show lakes clear by satellite" marks them. The lake table (SAT) is the page's
largest after the listings, so the web copy loads it only when one of those lists is opened or the map layer is switched on.
Idempotent: re-running refreshes SAT and SATC. Usage: sat_tab.py page.html [sat_lakes.json]"""
import json, re, sys, collections
import os
page = sys.argv[1]; sp = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "sat_lakes.json")
h = open(page).read(); S = json.load(open(sp))
C = collections.Counter(x[0] for x in S["L"])
data = ("const SAT=" + json.dumps(S, separators=(",", ":"), ensure_ascii=False) + ";\n" +
        "const SATC=" + json.dumps(dict(C), separators=(",", ":")) + ";\n")
if "function satList(" in h:
    h = re.sub(r"const SAT=\{.*?\};\nconst SATC=\{.*?\};\n", lambda m: data, h, count=1, flags=re.S)
    open(page, "w").write(h); print("satellite lakes refreshed:", len(S["L"])); sys.exit()
def rep(old, new, count=1):
    global h
    assert h.count(old) == count, f"{h.count(old)}x: {old[:100]}"
    h = h.replace(old, new)
CSS = """
/* lakes clear by satellite (pipeline/water/sat_tab.py) */
details.sat{margin:8px 16px 12px}
details.sat summary{cursor:pointer;font-weight:600;font-size:14px;color:var(--lake)}
.satl{display:grid;gap:6px;margin-top:8px}
.satr{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:baseline;padding:7px 10px;border:1px solid var(--rule);border-radius:7px;background:var(--bg);font-size:13.5px}
.satr small{display:block;color:var(--muted);font-size:12px}
.satr .v{font-family:var(--mono);font-size:14px;text-align:right;white-space:nowrap}
.satr .lk{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;font-weight:600}
.satr .lk a{color:var(--lake)}
.satnote{font-size:12.5px;color:var(--muted);margin:4px 0 0}
"""
rep(".upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}", ".upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}" + CSS)
rep("const SRC=[", data + "const SRC=[")
JS = r'''
/* ---------- lakes clear by satellite (pipeline/water/sat_tab.py) ---------- */
function satBlock(k){const n=SATC[k]; if(!n)return "";
  return `<details class="sat" data-st="${k}"><summary>${n.toLocaleString()} more lake${n===1?"":"s"} look clear from space <span class="cnt">not measured</span></summary><div class="satl" data-st="${k}">Loading…</div></details>`}
function satList(k){const R=(SAT.L||[]).filter(x=>x[0]===k); if(!R.length)return '<p class="satnote">Loading…</p>';
  return `<p class="satnote">No one has measured these lakes' clarity, but in Landsat images (2013–2020, June–September) their water reads blue. On the site's measured lakes, that colour usually means the clarity shown (the middle half of measured lakes with the same colour). Large lakes first within each colour.</p>`+
    R.slice().sort((a,b)=>a[4]-b[4]||(b[8]||0)-(a[8]||0)).map(x=>{const [st,n,lat,lon,d,a,m,b,ac,ni]=x;
      const bb=[lat-.025,lat+.025,lon-.035,lon+.035];
      return `<div class="satr"><div>${n?esc(n):"Unnamed lake"}<small>${ac?ac.toLocaleString()+" acres · ":""}summer colour ${d} nm · ${ni} satellite images</small></div><div class="v">≈${a}–${b} ft<small>est.</small></div>
        <div class="lk"><a href="${satUrl(lat,lon,15)}" target="_blank" rel="noopener">Satellite</a><a href="${zUrl(bb,"waterfront")}" target="_blank" rel="noopener">Zillow waterfront nearby</a><a href="https://www.google.com/maps/search/?api=1&query=${lat},${lon}" target="_blank" rel="noopener">Google Maps</a></div></div>`}).join("")}
document.addEventListener("toggle",e=>{const d=e.target; if(!d.open||!d.classList||!d.classList.contains("sat"))return;
  const fill=()=>{const el=d.querySelector(".satl"); if(el)el.innerHTML=satList(d.dataset.st)};
  (window.__need?__need(["SAT"]):Promise.resolve()).then(fill,fill)},true);
'''
rep("/* ---------- map tab ---------- */", JS + "\n/* ---------- map tab ---------- */")
# Lakes tab: the list at the end of each state's lakes
rep('''  h+="</ol>"; const gaps=[];
  if(L.q<5)''', '''  h+="</ol>"+satBlock(k); const gaps=[];
  if(L.q<5)''')
# map layer
rep('<label class="toggle" data-mode="map" hidden><input id="showwat" type="checkbox" checked> Show the ranked lakes, rivers and springs</label>',
    '<label class="toggle" data-mode="map" hidden><input id="showwat" type="checkbox" checked> Show the ranked lakes, rivers and springs</label>\n'
    '  <label class="toggle" data-mode="map" hidden><input id="showsat" type="checkbox"> Show lakes clear by satellite (not measured)</label>')
rep("MAPV.waters.clearLayers();", '''MAPV.waters.clearLayers();
  if(document.getElementById("showsat").checked&&SAT.L&&SAT.L.length){const lc=tok("--lake");
    SAT.L.forEach(x=>{if(s&&x[0]!==s)return; L.circleMarker([x[2],x[3]],{radius:4,color:lc,weight:1,fillColor:lc,fillOpacity:.35})
      .bindTooltip(`${x[1]?esc(x[1]):"Unnamed lake"} · clear by satellite, about ${x[5]}–${x[7]} ft (not measured)${x[8]?` · ${x[8].toLocaleString()} acres`:""}`,{direction:"top"})
      .bindPopup(()=>`<div class="pp-price">${x[1]?esc(x[1]):"Unnamed lake"}</div><div class="pp-sub">Clear by satellite · about ${x[5]}–${x[7]} ft · not measured</div><div>${x[8]?x[8].toLocaleString()+" acres · ":""}summer colour ${x[4]} nm</div><div class="pp-links"><a href="${satUrl(x[2],x[3],15)}" target="_blank" rel="noopener">Satellite view</a><a class="alt" href="${zUrl([x[2]-.025,x[2]+.025,x[3]-.035,x[3]+.035],"waterfront")}" target="_blank" rel="noopener">Zillow waterfront nearby</a></div>`,{maxWidth:280}).addTo(MAPV.waters)})}''')
rep('"lfeat","lmin","lprice","lsort","showland"]', '"lfeat","lmin","lprice","lsort","showland","showsat"]')
SRCL = ' ["LimnoSat-US (Topp, Pavelsky and others, 2020), Landsat colour of US lakes, Zenodo 4139695: lakes clear by satellite","https://zenodo.org/records/4139695"],\n'
i = h.index("const SRC=[") + len("const SRC=["); assert h[i] == "\n"; h = h[:i + 1] + SRCL + h[i + 1:]
open(page, "w").write(h)
print("satellite lakes added:", len(S["L"]), "lakes in", len(C), "states")
