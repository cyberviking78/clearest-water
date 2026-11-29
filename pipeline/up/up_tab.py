"""Add the Upscale tab (houses $750,000-$1,250,000 on lakes with 22 ft+ visibility, rivers under 1.5 NTU and the Wild Lakes) and
its map layer, after the Oceanfront tab. Idempotent: re-running only refreshes the UP data. Usage: up_tab.py page.html up.json"""
import json, re, sys
page, upp = sys.argv[1], sys.argv[2]
h = open(page).read()
UP = json.load(open(upp))
data = "const UP=" + json.dumps(UP, separators=(",", ":"), ensure_ascii=False) + ";\n"
if 'id="t-up"' in h:
    h = re.sub(r"const UP=\{.*?\};\n", lambda m: data, h, count=1, flags=re.S)
    open(page, "w").write(h); print("upscale data refreshed"); sys.exit()
def rep(old, new, count=1):
    global h
    assert h.count(old) == count, f"{h.count(old)}x: {old[:120]}"
    h = h.replace(old, new)
# ---- colours (light, then the dark-mode blocks)
rep("--oc-line:#00a6c8;", "--oc-line:#00a6c8; --up:#8a5a00; --up-soft:#fbf0d9; --up-map:#c99700;")
for pos in reversed([m.start() for m in re.finditer(r"--oc-line:#3fd0f0;", h)]):
    end = h.index(";", pos) + 1
    h = h[:end] + " --up:#f2c76b; --up-soft:#3a2c10; --up-map:#f0b90b;" + h[end:]
CSS = """
/* upscale */
.tt.up{color:var(--up);background:var(--up-soft)}
.rk.up{font-family:var(--mono);font-size:12px;color:var(--up);font-weight:500;padding-top:3px}
.lg i.up{background:var(--up-map);border:2px solid var(--og-dot);box-shadow:0 0 0 1px var(--up-map);border-radius:3px;transform:rotate(45deg)}
.mc.upc{background:var(--up-map);border-color:var(--og-dot);color:#1d1600}
.upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}
"""
rep(".ocsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}", ".ocsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}" + CSS)
# ---- tab and controls
rep('<button id="t-oc" type="button" aria-pressed="false">Oceanfront</button>',
    '<button id="t-oc" type="button" aria-pressed="false">Oceanfront</button><button id="t-up" type="button" aria-pressed="false">Upscale</button>')
rep('trails cities og rf ml oc map"><option value="">All states', 'trails cities og rf ml oc up map"><option value="">All states')
rep('<label class="toggle" data-mode="property springs heads trails cities og rf ml oc map" hidden><input id="newonly"',
    '<select id="upkind" aria-label="Upscale: which waters" data-mode="up map" hidden><option value="">Upscale: all waters</option><option value="l">Upscale: lakes 22 ft+</option><option value="g">Upscale: Great Lakes</option><option value="r">Upscale: rivers under 1.5 NTU</option><option value="m">Upscale: wild and alpine lakes</option></select>'
    '<select id="upprice" aria-label="Upscale price" data-mode="up map" hidden><option value="">$750k–$1.25M</option><option value="a">$750k–$1M</option><option value="b">$1M–$1.25M</option></select>\n'
    '  <label class="toggle" data-mode="up map" hidden><input id="upnear" type="checkbox"> Upscale: include houses near the water, not on it</label>\n'
    '  <label class="toggle" data-mode="property springs heads trails cities og rf ml oc up map" hidden><input id="newonly"')
rep('<label class="toggle" data-mode="map" hidden><input id="showoc" type="checkbox" checked> Show clear open-ocean coast and oceanfront listings</label>',
    '<label class="toggle" data-mode="map" hidden><input id="showoc" type="checkbox" checked> Show clear open-ocean coast and oceanfront listings</label>\n'
    '  <label class="toggle" data-mode="map" hidden><input id="showup" type="checkbox" checked> Show upscale houses ($750k–$1.25M)</label>\n'
    '  <label class="toggle" data-mode="map" hidden><input id="upsolo" type="checkbox"> Show only the upscale houses (hide everything else)</label>')
rep('<span class="lg"><i class="ocl"></i>Clear open-ocean coast</span>', '<span class="lg"><i class="ocl"></i>Clear open-ocean coast</span><span class="lg"><i class="up"></i>Upscale house</span>')
SECTION = """<section class="extra" data-mode="up" hidden>
  <h2>How the upscale search works</h2>
  <p><b>Houses only, $750,000 to $1,250,000,</b> collected from Redfin on <span class="update"></span>. The other tabs stop at $750,000 and include land; this one is a separate search above that, for houses alone.</p>
  <p><b>Only the clearest water.</b> Lakes whose median Secchi depth is <span class="upft"></span> ft or more (including the Great Lakes shorelines, about 28 ft in the open lake), rivers whose median turbidity is under <span class="upntu"></span> NTU (spring-fed rivers included), and the Wild Lakes: the montane, subalpine and alpine lakes of the western mountains and the other blue or wild-shored lakes on the Wild Lakes tab, named or not. That is <span class="upwaters"></span> lakes and rivers plus the wild lakes. Clarity figures are the same as on the Lakes and Rivers tabs.</p>
  <p><b>On the water.</b> The same test as the Property and Wild Lakes tabs: the house counts as on the water when the shore is within its lot's reach of its map point (the side of a square of the lot's area plus 60 m on lakes and rivers, plus 30 m on wild lakes). On a lake or river with no mapped shoreline, the listing agent's waterfront flag decides. <b>Near the water</b> (shown only with the box ticked): an agent-marked waterfront house up to 600 m beyond that on lakes and rivers, or the shore within 250 m beyond it on wild lakes. The Great Lakes keep only houses on the lake.</p>
</section>

<section class="extra" data-mode="map" hidden>"""
rep('<section class="extra" data-mode="map" hidden>', SECTION)
# ---- JS
rep("const SRC=[", data + "const SRC=[")
rep(' map:"Every', ' up:"Houses priced $750,000 to $1,250,000 on the clearest water: lakes with 22 ft or more of visibility, the Great Lakes, rivers under 1.5 NTU and the wild and alpine lakes of the West. Each has a satellite link.",\n map:"Every')
rep('||sm==="oc")mode=sm', '||sm==="oc"||sm==="up")mode=sm')
rep('if(location.hash==="#oceanfront")mode="oc";', 'if(location.hash==="#oceanfront")mode="oc";if(location.hash==="#upscale")mode="up";')
rep('  if(mode==="oc"){renderOC();return}', '  if(mode==="oc"){renderOC();return}\n  if(mode==="up"){renderUP();return}')
rep('document.getElementById("t-oc").setAttribute("aria-pressed",m==="oc");',
    'document.getElementById("t-oc").setAttribute("aria-pressed",m==="oc");\n  document.getElementById("t-up").setAttribute("aria-pressed",m==="up");')
rep('ph=m==="oc"?', 'ph=m==="up"?"Find a lake, river, town or state":m==="oc"?')
rep('  if(m==="oc"){\n', '''  if(m==="up"){
    const on=UP.L.filter(x=>x[18]!==1), nn=on.filter(x=>x[15]).length, c=k=>on.filter(x=>x[0]===k).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${on.length}</b> houses at $750k–$1.25M on the clearest water</span><span class="chip"><b>${c("l")}</b> lakes · <b>${c("g")}</b> Great Lakes · <b>${c("r")}</b> rivers · <b>${c("m")}</b> wild lakes</span><span class="chip"><b>${UP.L.length-on.length}</b> more near the water</span>`+(UP.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> new since ${fmtD(UP.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(UP.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="oc"){
''')
rep('"octype","ocprice","showoc","fsilook"]', '"octype","ocprice","showoc","fsilook","upkind","upprice","upnear","showup","upsolo"]')
rep('document.getElementById("t-oc").addEventListener("click",()=>setMode("oc"));',
    'document.getElementById("t-oc").addEventListener("click",()=>setMode("oc"));\ndocument.getElementById("t-up").addEventListener("click",()=>setMode("up"));')
rep('document.querySelectorAll(".ocdate")', 'document.querySelectorAll(".update").forEach(e=>e.textContent=fmtD(UP.date));\n'
    'document.querySelectorAll(".upft").forEach(e=>e.textContent=UP.lake_ft);\ndocument.querySelectorAll(".upntu").forEach(e=>e.textContent=UP.river_ntu);\n'
    'document.querySelectorAll(".upwaters").forEach(e=>e.textContent=UP.waters.toLocaleString());\ndocument.querySelectorAll(".ocdate")')
UPJS = r'''
/* ---------- upscale tab (pipeline/up) ---------- */
const UPK={l:"Lake",g:"Great Lake",r:"River",m:"Wild lake"};
function upOK(x,o){o=o||{}; const k=document.getElementById("upkind").value, p=document.getElementById("upprice").value, nr=document.getElementById("upnear").checked;
  if(k&&x[0]!==k)return false; if(p==="a"&&x[4]>1000000)return false; if(p==="b"&&x[4]<=1000000)return false;
  if(!nr&&x[18]===1)return false; if(o.s&&x[2]!==o.s)return false; if(o.nw&&!x[15])return false;
  if(o.q&&!(x[1]+" "+x[9]+" "+x[10]+" "+(x[20]||"")+" "+(NAMES[x[2]]||"")).toLowerCase().includes(o.q)&&x[2].toLowerCase()!==o.q)return false;
  return true}
function upWhere(x){return x[18]===1?`near the water${x[12]!=null?`, shore ${x[12]} m from the house's map point`:""}`:x[18]===2?"agent-marked waterfront (shore not mapped)":`on the water${x[12]!=null?` · ${x[12]} m from the shore`:""}`}
function upItem(x){
  const [kind,water,st,wv,price,beds,baths,sqft,ac,addr,city,dom,dist,path,first,isNew,lat,lon,tier,yr]=x;
  const facts=["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small><span class="upsub"><span class="tt up">${tier===1?"Near":"On the water"}</span> ${upWhere(x)}</span></span><span><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
function renderUP(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, nw=document.getElementById("newonly").checked;
  const Ls=UP.L.filter(x=>upOK(x,{s,nw,q})), byS=new Map();
  Ls.forEach(x=>{if(!byS.has(x[2]))byS.set(x[2],[]);byS.get(x[2]).push(x)});
  let html="";
  keys.forEach(k=>{const L=byS.get(k); if(!L)return;
    const nn=L.filter(x=>x[15]).length;
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${L.length} house${L.length===1?"":"s"}${nn&&!nw?` · ${nn} new`:""}</span></div><ol>`;
    const byW=new Map(); L.forEach(x=>{const w=x[0]+"|"+x[1]+"|"+x[3];if(!byW.has(w))byW.set(w,[]);byW.get(w).push(x)});
    [...byW.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).forEach(([w,T])=>{
      const x0=T[0], zn=T.filter(x=>x[15]).length;
      html+=`<li class="row"><span class="rk up">${T.length}</span><div class="nm">${esc(x0[1])}<span class="tt up">${UPK[x0[0]]}</span><small>${esc(x0[3])}${x0[20]?` · ${esc(x0[20])} Co.`:""}</small></div><span></span>
      <details class="lst"${nw||s?" open":""}><summary>${T.length} house${T.length===1?"":"s"} ${zn?`<span class="cnt new">${zn} new</span>`:""}</summary><ul class="lsts">${T.sort((a,b)=>a[4]-b[4]).map(upItem).join("")}</ul></details></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${nw?"No new upscale houses match.":"No upscale houses match those filters."}</p>`;
}
function upPopup(x){
  const [kind,water,st,wv,price,beds,baths,sqft,ac,addr,city,dom,dist,path,first,isNew,lat,lon,tier,yr]=x;
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null].filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water"><b>${esc(water)}</b> · ${UPK[kind].toLowerCase()} · ${esc(wv)}<br>${upWhere(x)}</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a><a class="alt" href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a></div>`;
}
'''
rep("/* ---------- map tab ---------- */", UPJS + "\n/* ---------- map tab ---------- */")
# ---- map layer
i = h.index("MAPV.ocl=L.markerClusterGroup("); j = h.index("});", h.index('class="mc occ"', i)) + 3
h = h[:j] + ('\n  MAPV.upl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,\n'
             '    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc upc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});') + h[j:]
rep(" m.addLayer(MAPV.ocl); m.addLayer(MAPV.ct);", " m.addLayer(MAPV.ocl); m.addLayer(MAPV.upl); m.addLayer(MAPV.ct);")
rep("  const shownStates=new Set(L0.map(o=>o.st));",
    """  MAPV.upl.clearLayers(); let nUP=0;
  if(document.getElementById("showup").checked){const uc=tok("--up-map"), od=tok("--og-dot");
    const UL=UP.L.filter(x=>x[16]!=null&&upOK(x,{s,nw,q}));
    nUP=UL.length;
    MAPV.upl.addLayers(UL.map(x=>L.marker([x[16],x[17]],{icon:L.divIcon({className:"",iconSize:[16,16],html:`<div style="width:12px;height:12px;margin:2px;background:${uc};border:2px solid ${od};transform:rotate(45deg);box-shadow:0 0 0 1px ${uc}"></div>`}),title:`${money(x[4])} · ${x[1]}`}).bindPopup(()=>upPopup(x),{maxWidth:300})));
    if(s)UL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[16]);b[1]=Math.min(b[1],x[17]);b[2]=Math.max(b[2],x[16]);b[3]=Math.max(b[3],x[17])});
  }
  const shownStates=new Set(L0.map(o=>o.st));""")
# "only the upscale houses": every other layer of renderMap reads its show-box through SO
a = h.index("function renderMap(){"); b = h.index("\n}\n", a) + 2; body = h[a:b]
body = body.replace("initMap(); const m=MAPV.map;", 'initMap(); const m=MAPV.map; const SO=document.getElementById("upsolo").checked;', 1)
body = re.sub(r'document\.getElementById\("(show(?!up)\w+)"\)\.checked', r'(!SO&&document.getElementById("\1").checked)', body)
body = body.replace("const L0=allListings().filter(o=>(!s||o.st===s)", "const L0=allListings().filter(o=>!SO&&(!s||o.st===s)", 1)
h = h[:a] + body + h[b:]
rep('(nOC?` · ${nOC} oceanfront`:"")', '(nOC?` · ${nOC} oceanfront`:"")+(nUP?` · ${nUP} upscale`:"")')
SRCL = ' ["Redfin: houses $750,000 to $1,250,000 on the clearest waters (Upscale tab)","https://www.redfin.com/"],\n'
i = h.index("const SRC=[") + len("const SRC=["); assert h[i] == "\n"; h = h[:i + 1] + SRCL + h[i + 1:]
open(page, "w").write(h)
print("upscale tab added")
