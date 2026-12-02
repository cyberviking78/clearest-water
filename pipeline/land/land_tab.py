"""Page patch (Dec 2, 2026): the Landscape tab and map layer, and listing details on every tab.
  - Landscape tab: listings scoring 5+ on landscape.py's scale, as photo cards with what was found (stream, waterfall, spring,
    rock, terrain, design), filters by feature, price and score, and a map layer.
  - Every tab and the map's popups: the listing's main photo (tap for the whole set), the features its description names, and
    a Manufactured flag; "Hide manufactured homes" drops them everywhere. Photos and tags come from details.json, which the page
    loads after it opens (so the page itself stays the same size).
Idempotent: re-running only refreshes the LAND data. Usage: land_tab.py page.html land.json"""
import json, re, sys
page, lp = sys.argv[1], sys.argv[2]
h = open(page).read()
LAND = json.load(open(lp))
data = "const LAND=" + json.dumps(LAND, separators=(",", ":"), ensure_ascii=False) + ";\n"
MF_OLD = """function mfApply(){if(!DX)return; const on=document.getElementById("hidemf").checked, A=DXA();
  if(!DXO){DXO={LS:{...LS}}; Object.keys(A).forEach(n=>DXO[n]=A[n].L)}
  const keep=pi=>x=>{const d=dxRec(pidOf(x[pi])); return !(on&&d&&d[5]===1)};
  Object.keys(DXO.LS).forEach(k=>LS[k]=DXO.LS[k].filter(keep(12)));
  Object.keys(A).forEach(n=>A[n].L=DXO[n].filter(keep(DXT[n])));
  ALLL=null}"""
MF_MID = """  let r=DXO.LS; if(!r||r.obj!==LS){r=DXO.LS={obj:LS,G:{...LS}}} Object.keys(r.G).forEach(k=>LS[k]=on?r.G[k].filter(keep(12)):r.G[k]);
  Object.keys(A).forEach(n=>{const o=A[n]; if(!o||!Array.isArray(o.L))return; let q=DXO[n]; if(!q||q.obj!==o){q=DXO[n]={obj:o,L:o.L}} o.L=on?q.L.filter(keep(DXT[n])):q.L});"""
NEWNEW_JS = """  let r=DXO.LS; if(!r||r.obj!==LS){r=DXO.LS={obj:LS,G:{},F:{}}}
  Object.keys(LS).forEach(k=>{if(LS[k]!==r.F[k])r.G[k]=LS[k]; r.F[k]=LS[k]=on?r.G[k].filter(keep(12)):r.G[k]});
  Object.keys(A).forEach(n=>{const o=A[n]; if(!o||!Array.isArray(o.L))return; let q=DXO[n]; if(!q||q.obj!==o||o.L!==q.F){q=DXO[n]={obj:o,L:o.L}} q.F=o.L=on?q.L.filter(keep(DXT[n])):q.L});"""
MF_NEW = """function mfApply(){if(!DX)return; const on=document.getElementById("hidemf").checked, A=DXA(); DXO=DXO||{};
  /* each table's full list is kept the first time it's filtered, and again if the table is replaced (the web copy loads tables later) */
  const keep=pi=>x=>{const d=dxRec(pidOf(x[pi])); return !(on&&d&&d[5]===1)};
  let r=DXO.LS; if(!r||r.obj!==LS){r=DXO.LS={obj:LS,G:{},F:{}}}
  Object.keys(LS).forEach(k=>{if(LS[k]!==r.F[k])r.G[k]=LS[k]; r.F[k]=LS[k]=on?r.G[k].filter(keep(12)):r.G[k]});
  Object.keys(A).forEach(n=>{const o=A[n]; if(!o||!Array.isArray(o.L))return; let q=DXO[n]; if(!q||q.obj!==o||o.L!==q.F){q=DXO[n]={obj:o,L:o.L}} q.F=o.L=on?q.L.filter(keep(DXT[n])):q.L});
  ALLL=null}"""
if 'id="t-land"' in h:
    h = re.sub(r"const LAND=\{.*?\};\n", lambda m: data, h, count=1, flags=re.S)
    if MF_OLD in h: h = h.replace(MF_OLD, MF_NEW); print("manufactured-home filter updated")
    if MF_MID in h: h = h.replace(MF_MID, NEWNEW_JS); print("manufactured-home filter updated")
    open(page, "w").write(h); print("landscape data refreshed"); sys.exit()
def rep(old, new, count=1):
    global h
    assert h.count(old) == count, f"{h.count(old)}x: {old[:120]}"
    h = h.replace(old, new)
# ---- colours: light, then each dark-mode block
rep("--up-map:#c99700;", "--up-map:#c99700; --land:#5f6b1f; --land-soft:#eef0dc; --land-map:#7a8a2a;")
for pos in reversed([m.start() for m in re.finditer(r"--up-map:#f0b90b;", h)]):
    end = pos + len("--up-map:#f0b90b;")
    h = h[:end] + " --land:#cdd98a; --land-soft:#2b3013; --land-map:#b5c552;" + h[end:]
CSS = """
/* landscape homes and listing details (pipeline/land) */
.tt.land{color:var(--land);background:var(--land-soft)}
.lg i.land{background:var(--land-map);border:2px solid var(--og-dot);width:0;height:0;border-radius:0;background:none;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:12px solid var(--land-map);border-top:0}
.mc.landc{background:var(--land-map);border-color:var(--og-dot);color:#141a00}
.dx{grid-column:1/-1;order:4;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-top:4px;min-width:0}
.dxph{border:0;padding:0;background:none;position:relative;cursor:zoom-in;flex:none;line-height:0}
.dxph img{width:132px;height:88px;object-fit:cover;border-radius:6px;display:block;background:var(--rule)}
.dxph span{position:absolute;right:4px;bottom:4px;font:600 10.5px/1.5 var(--body);background:rgba(0,0,0,.62);color:#fff;border-radius:3px;padding:0 4px}
.dxt{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.dxc{font-size:11px;font-weight:600;padding:1px 6px;border-radius:4px;background:var(--land-soft);color:var(--land);cursor:help}
.dxc.mf{background:var(--warn-soft);color:var(--warn)}
.dxc.ls{background:var(--land-map);color:#141a00}
.leaflet-popup .dxph img{width:100%;height:150px;margin:2px 0 6px}
.leaflet-popup .dxph{display:block;width:100%}
.leaflet-popup .dxt{margin:0 0 6px}
#dxbox{position:fixed;inset:0;z-index:5000;display:flex;align-items:center;justify-content:center}
#dxbox[hidden]{display:none}
#dxbox .bg{position:absolute;inset:0;background:rgba(0,0,0,.86)}
#dxbox figure{position:relative;margin:0;max-width:min(1100px,96vw);max-height:92vh;display:flex;flex-direction:column;align-items:center;gap:8px}
#dxbox img{max-width:100%;max-height:80vh;object-fit:contain;border-radius:4px;background:#222;min-width:120px;min-height:80px}
#dxbox figcaption{color:#eee;font-size:13px;text-align:center}
#dxbox figcaption a{color:#9fd3ff;font-weight:600}
#dxbox button{position:absolute;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,.14);color:#fff;font-size:28px;width:46px;height:64px;border-radius:6px;cursor:pointer}
#dxbox .pv{left:-54px} #dxbox .nx{right:-54px} #dxbox .cl{top:-8px;right:-8px;transform:none;width:40px;height:40px;font-size:22px}
@media (max-width:760px){#dxbox .pv{left:4px} #dxbox .nx{right:4px} #dxbox .cl{top:4px;right:4px}}
.lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px;width:min(860px,calc(100vw - 32px))}
.lcard{border:1px solid var(--rule);border-radius:10px;background:var(--surface);overflow:hidden;display:flex;flex-direction:column;min-width:0}
.lcard .lph{position:relative;aspect-ratio:3/2;background:var(--rule);line-height:0}
.lcard .lph .dxph{width:100%;height:100%}
.lcard .lph img{width:100%;height:100%;border-radius:0}
.lcard .lsc{position:absolute;left:8px;top:8px;background:var(--land-map);color:#141a00;font:700 13px/1 var(--mono);padding:5px 7px;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.lcard .lnoph{display:flex;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:13px;line-height:1.3}
.lcard .lb{padding:10px 12px 12px;display:flex;flex-direction:column;gap:6px;min-width:0}
.lcard .lpr{font-family:var(--mono);font-weight:500;font-size:16px}
.lcard .lad{font-size:13.5px}
.lcard .lad small{display:block;color:var(--muted);font-size:12px}
.lcard ul{margin:0;padding:0 0 0 16px;font-size:12.5px;display:grid;gap:2px}
.lcard ul li b{font-family:var(--mono);font-weight:600;color:var(--land)}
.lcard .lq{font-size:12px;color:var(--muted);font-style:italic;margin:0}
.lcard .llk{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;font-weight:600}
.lcard .llk a{color:var(--lake)}
.lcard .ltabs{font-size:12px;color:var(--muted)}
"""
rep(".upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}", ".upsub{display:block;color:var(--muted);font-size:12px;margin-top:2px}" + CSS)
# ---- tab, controls, map toggles, legend
rep('<button id="t-up" type="button" aria-pressed="false">Upscale</button>',
    '<button id="t-up" type="button" aria-pressed="false">Upscale</button><button id="t-land" type="button" aria-pressed="false">Landscape</button>')
rep('trails cities og rf ml oc up map"><option value="">All states', 'trails cities og rf ml oc up land map"><option value="">All states')
rep('<select id="ptype" aria-label="Property type" data-mode="property springs heads map" hidden>', '<select id="ptype" aria-label="Property type" data-mode="property springs heads land map" hidden>')
rep('<label class="toggle" data-mode="property springs heads trails cities og rf ml oc up map" hidden><input id="newonly" type="checkbox"> Only new listings</label>',
    '<select id="lfeat" aria-label="Landscape feature" data-mode="land map" hidden><option value="">Landscape: any feature</option><option value="creek">A stream on the lot or at the house</option><option value="over">A stream at the house, or built over one</option><option value="falls">A waterfall within a mile</option><option value="spring">A spring</option><option value="rock">Rock outcrops or boulders</option><option value="relief">Steep ground (50+ ft of rise within 330 ft)</option><option value="design">Notable architecture</option></select>'
    '<select id="lmin" aria-label="Landscape score" data-mode="land map" hidden><option value="5">Landscape score 5+</option><option value="7">Score 7+</option><option value="9">Score 9+</option></select>'
    '<select id="lprice" aria-label="Price" data-mode="land map" hidden><option value="">Any price</option><option value="a">Up to $750k</option><option value="b">$750k–$1.25M</option></select>'
    '<select id="lsort" aria-label="Sort" data-mode="land" hidden><option value="">Highest score first</option><option value="p">Lowest price first</option><option value="n">Newest first</option></select>\n'
    '  <label class="toggle" data-mode="property springs heads trails cities og rf ml oc up land map" hidden><input id="newonly" type="checkbox"> Only new listings (first seen this week)</label>\n'
    '  <label class="toggle" data-mode="property springs heads trails cities og rf ml oc up land map" hidden><input id="hidemf" type="checkbox"> Hide manufactured homes</label>')
rep('<label class="toggle" data-mode="map" hidden><input id="showup" type="checkbox" checked> Show upscale houses ($750k–$1.25M)</label>',
    '<label class="toggle" data-mode="map" hidden><input id="showup" type="checkbox" checked> Show upscale houses ($750k–$1.25M)</label>\n'
    '  <label class="toggle" data-mode="map" hidden><input id="showland" type="checkbox" checked> Show landscape homes (streams, waterfalls, rock, steep ground)</label>')
rep('<span class="lg"><i class="up"></i>Upscale house</span>', '<span class="lg"><i class="up"></i>Upscale house</span><span class="lg"><i class="land"></i>Landscape home</span>')
SECTION = """<section class="extra" data-mode="land" hidden>
  <h2>How the landscape search works</h2>
  <p><b>Every listing on the site, and every other house our searches saw whose description names a creek, waterfall, spring, boulders, a bluff, a hillside or notable architecture,</b> is checked against the map: the USGS National Hydrography Dataset for streams, ponds, waterfalls and springs; the USDA soil survey for rock outcrops and bouldery ground; USGS 3DEP elevation (AWS Terrain Tiles) for how much the ground rises and falls within 330 ft (100 m). The description adds what the map can't see: a house built over a creek, boulders, a hillside, a Frank Lloyd Wright or organic design, walls of glass. Checked <span class="landdate"></span>.</p>
  <p><b>Score.</b> Water up to 6 points (a stream at the house 3, or 4 if it runs year-round; on the lot 2 or 3; a waterfall within 400 m 3, within a mile 2; a spring on the lot 2; a pond or river 1), rock and terrain up to 6 (rock outcrop soil at the house 3, nearby 2; boulders in the description 2; 50 ft of rise and fall within 330 ft of the house 1, 100 ft 2, 165 ft 3), design up to 4. A listing shows here with 5 points or more, at least 2 of them for water or rock.</p>
  <p><b>What the map point means.</b> Redfin's point is usually the house itself, so "a stream at the house" (within 12 m, about 40 ft) is worth a look at the satellite view: it may run beside the house, under a deck or, now and then, under the house. "On the lot" uses the lot's size to judge how far the land reaches. The soil survey maps rock in areas a few acres across, so it marks rocky ground, not a particular boulder.</p>
  <p><b>Photos</b> on every tab come from Redfin's listing photos; tap one for the whole set. <b>Manufactured homes</b> are flagged (by Redfin's type or the description) and can be hidden on every tab.</p>
</section>

<section class="extra" data-mode="map" hidden>"""
rep('<section class="extra" data-mode="map" hidden>', SECTION)
rep("</main>", '</main>\n<div id="dxbox" hidden><div class="bg"></div><figure><img id="dximg" alt="" referrerpolicy="no-referrer"><figcaption id="dxcap"></figcaption><button class="pv" type="button" aria-label="Previous photo">‹</button><button class="nx" type="button" aria-label="Next photo">›</button><button class="cl" type="button" aria-label="Close">✕</button></figure></div>')
# ---- JS: data, mode wiring
rep("const SRC=[", data + "const SRC=[")
rep(' map:"Every', ' land:"Houses and land whose own ground has something special: a stream at the house or on the lot, a waterfall or spring close by, rock outcrops, steep ground, or architecture made for its setting. Every listing is checked against USGS and USDA maps and its description.",\n map:"Every')
rep('||sm==="up")mode=sm', '||sm==="up"||sm==="land")mode=sm')
rep('if(location.hash==="#upscale")mode="up";', 'if(location.hash==="#upscale")mode="up";if(location.hash==="#landscape")mode="land";')
rep('  if(mode==="up"){renderUP();return}', '  if(mode==="up"){renderUP();return}\n  if(mode==="land"){renderLand();return}')
rep('document.getElementById("t-up").setAttribute("aria-pressed",m==="up");',
    'document.getElementById("t-up").setAttribute("aria-pressed",m==="up");\n  document.getElementById("t-land").setAttribute("aria-pressed",m==="land");')
rep('ph=m==="up"?', 'ph=m==="land"?"Find a town, county or state":m==="up"?')
rep('  if(m==="up"){\n', '''  if(m==="land"){
    const A=LAND.L, nh=A.filter(x=>x[5]==="h").length, nn=A.filter(x=>x[21]).length, c=f=>A.filter(x=>landHas(x,f)).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${A.length.toLocaleString()}</b> listings with a landscape score of 5+</span><span class="chip"><b>${nh.toLocaleString()}</b> houses · <b>${(A.length-nh).toLocaleString()}</b> land</span><span class="chip"><b>${c("creek")}</b> with a stream on the lot · <b>${c("falls")}</b> near a waterfall · <b>${c("rock")}</b> rocky</span><span class="chip"><b>${nn}</b> new since ${fmtD(LAND.prev)}</span><span class="chip">Checked ${fmtD(LAND.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="up"){
''')
rep('"upkind","upprice","upnear","showup","upsolo"]', '"upkind","upprice","upnear","showup","upsolo","lfeat","lmin","lprice","lsort","showland"]')
rep('document.getElementById("t-up").addEventListener("click",()=>setMode("up"));',
    'document.getElementById("t-up").addEventListener("click",()=>setMode("up"));\ndocument.getElementById("t-land").addEventListener("click",()=>setMode("land"));')
rep('document.querySelectorAll(".update")', 'document.querySelectorAll(".landdate").forEach(e=>e.textContent=fmtD(LAND.date));\ndocument.querySelectorAll(".update")')
JS = r'''
/* ---------- listing details on every tab, and the Landscape tab (pipeline/land) ---------- */
let DX=null, DXO=null;
const DXCDN="https://ssl.cdn-redfin.com/photo/";
const DXT={LS:12,SH:12,TR:11,CT:12,OG:12,RF:13,ML:12,OC:12,UP:13};
const LANDI=new Map(LAND.L.map(x=>[x[0],x]));
const pidOf=s=>{const m=/\/home\/(\d+)/.exec(s||"");return m?m[1]:null};
function dxRec(pid){return DX&&pid?DX.D[pid]:null}
function dxPhotos(d){ /* d=[source, MLS#, photo set "0-43:2,44-50:3", count] -> photo file names */
  if(!d||!d[0])return[]; const out=[];
  (d[2]||"0-0:0").split(",").forEach(r=>{const [a,v]=r.split(":"), [s,e]=a.split("-").map(Number);
    for(let i=s;i<=(isNaN(e)?s:e)&&out.length<120;i++)out.push(i===0?`${d[1]}_0`:`${d[1]}_${i}_${v||0}`)});
  return out.length?out:[`${d[1]}_0`]}
function dxUrl(d,name,big){return `${DXCDN}${encodeURIComponent(d[0])}/${big?"bigphoto":"mbphotov3"}/${encodeURIComponent(d[1].slice(-3))}/${big?"":"genMid."}${encodeURIComponent(name)}.jpg`}
function dxThumb(pid,cls){const d=dxRec(pid); if(!d||!d[0])return"";
  return `<button class="dxph${cls?" "+cls:""}" type="button" data-pid="${pid}" aria-label="Photos (${d[3]})"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${dxUrl(d,dxPhotos(d)[0])}" onerror="this.closest('.dxph').remove()"><span>${d[3]} photo${d[3]===1?"":"s"}</span></button>`}
function dxChips(pid,withLand){const d=dxRec(pid), S=(DX&&DX.S[pid])||{}, out=[];
  if(d&&d[5]===1)out.push(`<span class="dxc mf" title="Redfin lists it as manufactured or mobile, or the description says so">Manufactured</span>`);
  if(d&&d[5]===2)out.push(`<span class="dxc mf" title="The description mentions a mobile or manufactured home on the land">Mobile home on the land</span>`);
  const x=withLand?LANDI.get(pid):null;
  if(x)out.push(`<span class="dxc ls" title="${esc(x[18].slice().sort((a,b)=>b[1]-a[1]).map(f=>f[2]).join("; "))}">Landscape ${x[14]}</span>`);
  if(d&&d[4])d[4].split(",").forEach(c=>{if(DX.labels[c])out.push(`<span class="dxc" title="${esc(S[c]||"")}">${esc(DX.labels[c])}</span>`)});
  return out.length?`<span class="dxt">${out.join("")}</span>`:""}
function dxDecorate(root){if(!DX||!root)return;
  root.querySelectorAll('ul.lsts>li:not([data-dx]),ul.lsts>li[data-dx="0"]').forEach(li=>{
    const dt=li.closest("details"); if(dt&&!dt.open)return;   /* closed lists are done when they open */
    const a=li.querySelector('a[href^="https://www.redfin.com/"]'), pid=a&&pidOf(a.getAttribute("href"));
    li.dataset.dx="1"; if(!pid)return; const t=dxThumb(pid), c=dxChips(pid,true);
    if(t||c)li.insertAdjacentHTML("beforeend",`<div class="dx">${t}${c}</div>`)})}
function dxPopup(e){const el=e.popup.getElement(); if(!DX||!el||el.querySelector(".dxph,.dxt"))return;
  const a=el.querySelector('a[href^="https://www.redfin.com/"]'), pid=a&&pidOf(a.getAttribute("href")); if(!pid)return;
  const box=el.querySelector(".leaflet-popup-content"); if(!box)return;
  const t=dxThumb(pid), c=dxChips(pid,true); if(t)box.insertAdjacentHTML("afterbegin",t);
  const pr=box.querySelector(".pp-sub"); if(c)(pr||box.firstElementChild).insertAdjacentHTML("afterend",c);
  try{e.popup._adjustPan&&e.popup._adjustPan()}catch(_){}}   /* not update(): that would rebuild the popup and drop what other handlers added */
/* photo viewer */
const DXV={d:null,P:[],i:0,pid:null};
function dxOpen(pid,i){const d=dxRec(pid); if(!d)return; DXV.d=d; DXV.P=dxPhotos(d); DXV.i=i||0; DXV.pid=pid; dxShow(); document.getElementById("dxbox").hidden=false}
function dxShow(){const im=document.getElementById("dximg"), n=DXV.P.length, x=LANDI.get(DXV.pid);
  im.src=dxUrl(DXV.d,DXV.P[DXV.i],true);
  const a=document.querySelector(`a[href*="/home/${DXV.pid}"]`), href=a?a.getAttribute("href"):(x?"https://www.redfin.com"+x[1]:null);
  document.getElementById("dxcap").innerHTML=`${DXV.i+1} of ${n}${href?` · <a href="${esc(href)}" target="_blank" rel="noopener">Open the listing on Redfin</a>`:""}`;
  [new Image(),new Image()].forEach((p,k)=>{const j=(DXV.i+(k?-1:1)+n)%n; p.referrerPolicy="no-referrer"; p.src=dxUrl(DXV.d,DXV.P[j],true)})}
function dxStep(k){if(!DXV.P.length)return; DXV.i=(DXV.i+k+DXV.P.length)%DXV.P.length; dxShow()}
function dxClose(){document.getElementById("dxbox").hidden=true; document.getElementById("dximg").removeAttribute("src")}
document.addEventListener("click",e=>{const b=e.target.closest(".dxph"); if(b){e.preventDefault();e.stopPropagation();dxOpen(b.dataset.pid,0);return}
  if(e.target.closest("#dxbox .pv"))dxStep(-1); else if(e.target.closest("#dxbox .nx"))dxStep(1); else if(e.target.closest("#dxbox .cl")||e.target.matches("#dxbox .bg"))dxClose()},true);
document.addEventListener("keydown",e=>{if(document.getElementById("dxbox").hidden)return; if(e.key==="Escape")dxClose(); else if(e.key==="ArrowLeft")dxStep(-1); else if(e.key==="ArrowRight")dxStep(1)});
{let x0=null; const bx=document.getElementById("dxbox");
  bx.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true});
  bx.addEventListener("touchend",e=>{if(x0==null)return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>40)dxStep(dx<0?1:-1)},{passive:true})}
/* manufactured homes: drop them from every tab's list (and the map) while the box is ticked */
const DXA=()=>({SH,TR,CT,OG,RF,ML,OC,UP});
function mfApply(){if(!DX)return; const on=document.getElementById("hidemf").checked, A=DXA(); DXO=DXO||{};
  /* each table's full list is kept the first time it's filtered, and again if the table is replaced (the web copy loads tables later) */
  const keep=pi=>x=>{const d=dxRec(pidOf(x[pi])); return !(on&&d&&d[5]===1)};
  let r=DXO.LS; if(!r||r.obj!==LS){r=DXO.LS={obj:LS,G:{},F:{}}}
  Object.keys(LS).forEach(k=>{if(LS[k]!==r.F[k])r.G[k]=LS[k]; r.F[k]=LS[k]=on?r.G[k].filter(keep(12)):r.G[k]});
  Object.keys(A).forEach(n=>{const o=A[n]; if(!o||!Array.isArray(o.L))return; let q=DXO[n]; if(!q||q.obj!==o||o.L!==q.F){q=DXO[n]={obj:o,L:o.L}} q.F=o.L=on?q.L.filter(keep(DXT[n])):q.L});
  ALLL=null}
document.getElementById("hidemf").addEventListener("input",()=>{try{localStorage.setItem("secchi-hidemf",document.getElementById("hidemf").checked?"1":"")}catch(e){} mfApply(); LIMIT=100; render()});
try{document.getElementById("hidemf").checked=!!localStorage.getItem("secchi-hidemf")}catch(e){}
document.addEventListener("toggle",e=>{if(DX&&e.target.open&&e.target.tagName==="DETAILS")dxDecorate(e.target)},true);
let dxPend=false;
new MutationObserver(()=>{if(DX&&!dxPend){dxPend=true;requestAnimationFrame(()=>{dxPend=false;dxDecorate(document.getElementById("list"))})}}).observe(document.getElementById("list"),{childList:true,subtree:true});
function dxLoad(){if(typeof fetch!=="function")return;
  fetch("details.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{DX=d; if(document.getElementById("hidemf").checked){mfApply(); render()}
    else{dxDecorate(document.getElementById("list")); if(mode==="land")render()}}).catch(()=>{})}
setTimeout(dxLoad,300);
/* Landscape tab */
const LANDF={creek:["creek","creek-h","over","creek-d"],over:["creek-h","over"],falls:["falls","falls-d"],spring:["spring","spring-d"],rock:["rock","boulders","rock-d","bluff-d","hill-d"],relief:["relief"],design:["fl-d","ct-d","ar-d","gl-d","st-d"]};
const TABN={LS:"Property",SH:"Springheads",TR:"Trails",CT:"Cities",OG:"Old Growth",RF:"Rainforest",ML:"Wild Lakes",OC:"Oceanfront",UP:"Upscale"};
function landHas(x,f){if(!f)return true; if(f==="creek")return x[18].some(z=>(z[0]==="creek"&&z[1]>=2)||z[0]==="creek-h"||z[0]==="over"); if(f==="over")return x[18].some(z=>z[0]==="creek-h"||z[0]==="over");
  if(f==="falls")return x[18].some(z=>z[0]==="falls"||z[0]==="falls-d"); if(f==="relief")return x[18].some(z=>z[0]==="relief"&&z[1]>=1);
  return x[18].some(z=>LANDF[f].includes(z[0]))}
function landOK(x,o){o=o||{}; const f=document.getElementById("lfeat").value, mn=+document.getElementById("lmin").value||5, p=document.getElementById("lprice").value, pt=document.getElementById("ptype").value;
  if(x[14]<mn||!landHas(x,f))return false; if(pt&&x[5]!==pt)return false;
  if(p==="a"&&x[4]>750000)return false; if(p==="b"&&(x[4]<=750000||x[4]>1250000))return false;
  if(o.s&&x[13]!==o.s)return false; if(o.nw&&!x[21])return false;
  if(document.getElementById("hidemf").checked&&(x[22]===1||(dxRec(x[0])||[])[5]===1))return false;
  if(o.q&&!(x[11]+" "+x[12]+" "+(NAMES[x[13]]||"")+" "+x[13]).toLowerCase().includes(o.q))return false;
  return true}
function landFacts(x){const [,,lat,lon,price,ty,beds,baths,sqft,ac,yr]=x;
  return (ty==="l"?["Land",ac?ac+" acres":null]:["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null]).filter(Boolean).join(" · ")}
function landLinks(x){const [pid,path,lat,lon,,,,,,,,addr,city,st]=x;
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a><a href="${z}" target="_blank" rel="noopener">Zillow</a><a href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a><a href="https://www.google.com/maps/search/?api=1&query=${lat},${lon}" target="_blank" rel="noopener">Google Maps</a>`}
function landCard(x){
  const [pid,path,lat,lon,price,ty,,,,,,addr,city,st,sc,w,k,g,F,tabs,first,isNew]=x;
  const S=(DX&&DX.S[pid])||{}, d=dxRec(pid);
  const ph=d&&d[0]?dxThumb(pid):`<div class="lnoph">${DX?"No photos":"Loading photos…"}</div>`;
  const feats=F.slice().sort((a,b)=>b[1]-a[1]).map(f=>`<li><b>+${f[1]}</b> ${esc(f[2][0].toUpperCase()+f[2].slice(1))}</li>`).join("");
  const qs=["ov","wf","cr","sp","rk","bl","hs","fl","ct"].filter(c=>S[c]).slice(0,2).map(c=>`<p class="lq">“${esc(S[c])}”</p>`).join("");
  return `<article class="lcard${isNew?" is-new":""}"><div class="lph">${ph}<span class="lsc" title="Landscape score: water ${w}, rock and terrain ${k}, design ${g}">${sc}</span></div><div class="lb">
    <div class="lpr">${price?money(price):""}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="lad">${esc(addr)}, ${esc(city)}, ${esc(st||"")}<small>${landFacts(x)}${first?` · first seen ${fmtD(first)}`:""}</small></div>
    ${dxChips(pid,false)}<ul>${feats}</ul>${qs}
    ${tabs.length?`<div class="ltabs">Also on the ${tabs.map(t=>TABN[t]).join(", ")} tab${tabs.length>1?"s":""}</div>`:""}
    <div class="llk">${landLinks(x)}</div></div></article>`}
function landSorted(L){const s=document.getElementById("lsort").value;
  return L.slice().sort(s==="p"?(a,b)=>(a[4]||0)-(b[4]||0):s==="n"?(a,b)=>(b[20]||"").localeCompare(a[20]||"")||b[14]-a[14]:(a,b)=>b[14]-a[14]||(a[4]||0)-(b[4]||0))}
function renderLand(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, nw=document.getElementById("newonly").checked;
  const L=landSorted(LAND.L.filter(x=>landOK(x,{s,nw,q}))), view=L.slice(0,LIMIT);
  let html=`<div class="lgrid">${view.map(landCard).join("")}</div>`;
  if(L.length>LIMIT)html+=`<div class="more"><button id="more" type="button">Show ${Math.min(100,L.length-LIMIT)} more of ${L.length.toLocaleString()}</button></div>`;
  document.getElementById("list").innerHTML=L.length?`<p class="count" style="margin:0">${L.length.toLocaleString()} listing${L.length===1?"":"s"}</p>`+html:`<p class="empty">${nw?"No new landscape listings match.":"No landscape listings match those filters."}</p>`}
function landPopup(x){const [pid,,,,price,,,,,,,addr,city,st,sc,,,,F]=x;
  return `<div class="pp-price">${price?money(price):""}${x[21]?' <span class="newb">New</span>':""} <span class="tt land">Landscape ${sc}</span></div>
    <div class="pp-sub">${landFacts(x)}</div><div>${esc(addr)}, ${esc(city)}, ${esc(st||"")}</div>
    <div class="pp-water">${F.slice().sort((a,b)=>b[1]-a[1]).slice(0,4).map(f=>esc(f[2][0].toUpperCase()+f[2].slice(1))).join("<br>")}</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(x[1])}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${satUrl(x[2],x[3],18)}" target="_blank" rel="noopener">Satellite</a><a class="alt" href="https://www.google.com/maps/search/?api=1&query=${x[2]},${x[3]}" target="_blank" rel="noopener">Google Maps</a></div>`}
'''
rep("/* ---------- map tab ---------- */", JS + "\n/* ---------- map tab ---------- */")
# ---- map layer
i = h.index("MAPV.upl=L.markerClusterGroup("); j = h.index("});", h.index('class="mc upc"', i)) + 3
h = h[:j] + ('\n  MAPV.lndl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,\n'
             '    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc landc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});') + h[j:]
rep(" m.addLayer(MAPV.upl);", " m.addLayer(MAPV.upl); m.addLayer(MAPV.lndl); m.on(\"popupopen\",dxPopup);")
rep("  const shownStates=new Set(L0.map(o=>o.st));",
    """  MAPV.lndl.clearLayers(); let nLD=0;
  if(!SO&&document.getElementById("showland").checked){const lc=tok("--land-map"), od=tok("--og-dot");
    const LL=LAND.L.filter(x=>landOK(x,{s,nw,q}));
    nLD=LL.length;
    MAPV.lndl.addLayers(LL.map(x=>L.marker([x[2],x[3]],{icon:L.divIcon({className:"",iconSize:[18,16],iconAnchor:[9,11],html:`<div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:14px solid ${lc};filter:drop-shadow(0 0 1px ${od}) drop-shadow(0 0 1px ${od})"></div>`}),title:`${x[4]?money(x[4]):""} · landscape ${x[14]}`}).bindPopup(()=>landPopup(x),{maxWidth:300})));
    if(s)LL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[2]);b[1]=Math.min(b[1],x[3]);b[2]=Math.max(b[2],x[2]);b[3]=Math.max(b[3],x[3])});
  }
  const shownStates=new Set(L0.map(o=>o.st));""")
rep('(nUP?` · ${nUP} upscale`:"")', '(nUP?` · ${nUP} upscale`:"")+(nLD?` · ${nLD.toLocaleString()} landscape`:"")')
SRCL = (' ["USGS National Hydrography Dataset (streams, ponds, waterfalls, springs) for the Landscape tab","https://www.usgs.gov/national-hydrography"],\n'
        ' ["USDA NRCS Soil Survey (SSURGO) through Soil Data Access: rock outcrop soils","https://sdmdataaccess.sc.egov.usda.gov/"],\n'
        ' ["AWS Terrain Tiles from USGS 3DEP elevation: relief around each listing","https://registry.opendata.aws/terrain-tiles/"],\n'
        ' ["Redfin: listing photos, descriptions and property types","https://www.redfin.com/"],\n')
i = h.index("const SRC=[") + len("const SRC=["); assert h[i] == "\n"; h = h[:i + 1] + SRCL + h[i + 1:]
open(page, "w").write(h)
print("landscape tab added")
