/* ---------- Explore: every listing in one list and map, scored with weights you set; stars, hidden listings, notes and shared
   shortlists; flood, public-land, wildfire and freeway badges on every tab (pipeline/explore, source files explore.js/.css/.html) ---------- */
const EXK=["w","f","l","t","q","r"], EXN={w:"Water",t:"Trail",f:"Forest",l:"Landscape",q:"Quiet",r:"Low risk"};
const EXC={w:17,t:19,f:22,l:24,q:26,r:28}, EXLB={w:18,t:21,f:23,l:25,q:27,r:29};
const EXV={map:null,lay:null,base:null,shared:null,sharedBy:"",sel:null,fit:false};
const $x=id=>document.getElementById(id);
function exW(){const o={};EXK.forEach(k=>{const e=$x("exw"+k); o[k]=e?+e.value:0});return o}
function exFit(x,w){let s=0,t=0;EXK.forEach(k=>{s+=w[k]*(x[EXC[k]]||0);t+=w[k]});return t?Math.round(s/t):0}
const exLab=(x,k)=>k==="t"?(x[21]!=null&&x[20]!=null?EX.T[x[21]]+", "+exDist(x[20]):""):k==="q"?exQuiet(x):x[EXLB[k]];
const exStrong=x=>[17,19,22,24].filter(i=>(x[i]||0)>=60).length;
/* ---- mine: stars, hidden, notes, kept in this browser */
const MINE=(()=>{let m={};try{m=JSON.parse(localStorage.getItem("cw-mine")||"{}")||{}}catch(e){} return m})();
function mineSave(){try{localStorage.setItem("cw-mine",JSON.stringify(MINE))}catch(e){}}
const mineGet=p=>MINE[p]||{};
function mineSet(p,k,v){const o=Object.assign({},MINE[p]); if(v)o[k]=v; else delete o[k]; o.t=Date.now();
  if(!o.s&&!o.h&&!o.n)delete MINE[p]; else MINE[p]=o; mineSave(); mineRefresh(p)}
function mineInner(p){const m=mineGet(p);
  return `<span class="mine"><button type="button" class="mst${m.s?" on":""}" data-act="s" aria-pressed="${!!m.s}" title="${m.s?"Starred: tap to unstar":"Star: add to my shortlist"}">${m.s?"★ Starred":"☆ Star"}</button><button type="button" class="mhd${m.h?" on":""}" data-act="h" aria-pressed="${!!m.h}" title="${m.h?"Hidden: tap to show it again":"Hide this listing everywhere"}">${m.h?"Hidden":"Hide"}</button><button type="button" class="mnt${m.n?" on":""}" data-act="n" title="${m.n?"Edit my note":"Add a note"}">${m.n?"Edit note":"Note"}</button></span>${m.n?`<span class="mnote">${esc(m.n)}</span>`:""}`}
const mineBtns=p=>`<span class="minew" data-pid="${p}">${mineInner(p)}</span>`;
function mineMark(el,p){if(!el)return; const m=mineGet(p); el.classList.toggle("mine-h",!!m.h); el.classList.toggle("mine-s",!!m.s)}
function mineRefresh(p){document.querySelectorAll(`.minew[data-pid="${p}"]`).forEach(w=>{w.innerHTML=mineInner(p); mineMark(w.closest("li,article"),p)});
  exFacts(); if(mode==="explore")exMarkers()}
document.addEventListener("click",e=>{
  const b=e.target.closest(".minew button[data-act]"); if(!b)return; e.preventDefault(); e.stopPropagation();
  const w=b.closest(".minew"), p=w.dataset.pid, a=b.dataset.act, m=mineGet(p);
  if(a==="s")mineSet(p,"s",m.s?0:1);
  else if(a==="h"){mineSet(p,"h",m.h?0:1); if(mode==="explore"&&!$x("exhid").checked)setTimeout(()=>{LIMIT=Math.max(LIMIT,100);render()},150)}
  else if(a==="n"){if(w.querySelector("textarea"))return;
    w.insertAdjacentHTML("beforeend",`<span class="medit"><textarea rows="3" maxlength="600" aria-label="My note">${esc(m.n||"")}</textarea><span><button type="button" data-act="ns">Save note</button> <button type="button" data-act="nc">Cancel</button></span></span>`);
    w.querySelector("textarea").focus()}
  else if(a==="ns"){mineSet(p,"n",(w.querySelector("textarea").value||"").trim().slice(0,600))}
  else if(a==="nc"){mineRefresh(p)}
},true);
/* ---- badges from the map checks (details.json G): flood zone, public land, wildfire, freeway */
const OWN={FED:"federal",STAT:"state",LOC:"local",DIST:"regional district",TRIB:"tribal",NGO:"conservation group",JNT:"jointly owned",TERR:"territorial"};
const ACC={OA:"open to the public",RA:"restricted access",XA:"closed to the public",UK:"access unknown"};
const pubNm=g=>{const n=(g[5]||"").trim(); return !n||/^(unknown|unnamed( property)?|miscellaneous.*|other|park|l?oth\d*|open space)$/i.test(n)?`${OWN[g[7]]||"public"} land`:n};
function geoChips(p){const g=DX&&DX.G&&DX.G[p]; if(!g)return""; const o=[];
  if(g[0]>=4)o.push(`<span class="dxc fz" title="FEMA flood map: the listing's map point (usually the house) is in ${g[0]===5?"the regulatory floodway":"the 1%-a-year (100-year) flood zone"}, zone ${esc(g[1])}. Flood insurance is usually required with a mortgage.">${g[0]===5?"Floodway":"Flood zone "+esc(g[1])}</span>`);
  else if(g[2]>=4)o.push(`<span class="dxc fzl" title="FEMA flood map: part of the lot (within its reach of the map point) is in the 1%-a-year flood zone ${esc(g[3])}; the house point isn't. Common along a shore.">Flood zone on part of the lot</span>`);
  else if(g[0]>=2||g[2]>=2)o.push(`<span class="dxc fzl" title="FEMA flood map: 0.2%-a-year (500-year) flood zone or a levee-protected area">500-year flood zone</span>`);
  if(g[4]===2)o.push(`<span class="dxc pub" title="${esc(pubNm(g))}: ${OWN[g[7]]||"public"} land, ${(g[6]||0).toLocaleString()} acres, ${ACC[g[8]]||"access unknown"} (USGS PAD-US)">Borders ${esc(pubNm(g))}</span>`);
  else if(g[4]===1&&g[6]>=1000)o.push(`<span class="dxc pubn" title="${esc(pubNm(g))}: ${OWN[g[7]]||"public"} land, ${(g[6]||0).toLocaleString()} acres, within 1 km (USGS PAD-US)">Near ${esc(pubNm(g))}</span>`);
  if(g[9]>=4)o.push(`<span class="dxc fire" title="USDA Forest Service Wildfire Hazard Potential 2023 at the listing">Wildfire hazard ${g[9]===5?"very high":"high"}</span>`);
  if(g[10]!=null&&g[10]<1609)o.push(`<span class="dxc fwy" title="Distance to the nearest interstate or freeway (US Census TIGER primary roads)">Freeway ${g[10]<805?Math.round(g[10]*3.281/50)*50+" ft":(g[10]/1609.34).toFixed(1)+" mi"}</span>`);
  return o.join("")}
/* ---- the Explore tab */
function exFacts(){if(mode!=="explore")return; const f=$x("facts"); if(!f)return;
  if(typeof EX==="undefined"||!EX.L||!EX.L.length){f.innerHTML="";return}
  const ns=Object.values(MINE).filter(m=>m.s).length, n3=EX.L.filter(x=>exStrong(x)>=3).length;
  f.innerHTML=`<span class="chip"><b>${EX.L.length.toLocaleString()}</b> listings from every tab</span><span class="chip"><b>${n3.toLocaleString()}</b> strong on 3+ of water, trail, forest, landscape</span><span class="chip"><b>${ns}</b> starred</span>`}
function exOK(x,o){
  if(o.s&&x[13]!==o.s)return false; if(o.ty&&x[5]!==o.ty)return false; if(o.nw&&!x[15])return false;
  if(o.pr==="a"&&x[4]>750000)return false; if(o.pr==="b"&&(x[4]<=750000||x[4]>1250000))return false;
  if(o.mf&&x[34]===1)return false; if(o.fl&&x[30]>=4)return false; if(o.fi&&x[33]>=4)return false; if(o.pb&&x[32]!==2)return false;
  if(o.ln&&exStrong(x)<o.ln)return false;
  const m=MINE[x[0]]; if(o.st&&!(m&&m.s))return false; if(!o.hid&&m&&m.h)return false;
  if(o.sh&&!(x[0] in o.sh))return false;
  if(o.q&&!(x[11]+" "+x[12]+" "+(NAMES[x[13]]||"")+" "+x[13]).toLowerCase().includes(o.q))return false;
  return true}
function exList(){
  const w=exW(), o={s:sel.value, ty:$x("exty").value, nw:$x("newonly").checked, pr:$x("exprice").value, mf:$x("hidemf").checked, fl:$x("hideflood").checked,
    fi:$x("exnofire").checked, pb:$x("expub").checked, ln:+$x("exlens").value, st:$x("exstar").checked, hid:$x("exhid").checked, sh:EXV.shared,
    q:$x("q").value.trim().toLowerCase()};
  const F=EX.L.filter(x=>exOK(x,o)).map(x=>[x,exFit(x,w)]), so=$x("exsort").value;
  F.sort(so==="p"?(a,b)=>(a[0][4]||0)-(b[0][4]||0):so==="n"?(a,b)=>(b[0][14]||"").localeCompare(a[0][14]||"")||b[1]-a[1]:so==="a"?(a,b)=>(b[0][9]||0)-(a[0][9]||0):(a,b)=>b[1]-a[1]||(a[0][4]||0)-(b[0][4]||0));
  return F}
const TABW={LS:"Property",SH:"Springheads",TR:"Trails",CT:"Cities",OG:"Old Growth",RF:"Rainforest",ML:"Wild Lakes",OC:"Oceanfront",UP:"Upscale",LAND:"Landscape"};
function exFacts1(x){const [,,,,,ty,beds,baths,sqft,ac,yr]=x;
  return (ty==="l"?["Land",ac?ac+" acres":null]:["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null]).filter(Boolean).join(" · ")}
const exDist=m=>m<805?Math.round(m*3.281/50)*50+" ft":(m/1609.34).toFixed(1)+" mi";
const exQuiet=x=>`${x[35]!=null?"Freeway "+exDist(x[35]):"No freeway within 12 mi"}${x[36]!=null?` · night sky zone ${EX.sky[x[36]]} (${SKYW[x[36]]})`:""}`;
function exWhy(x){const L=[];
  if(x[18])L.push(["w",x[18]]);
  const tn=x[21]!=null?EX.T[x[21]]:""; if(tn&&x[20]!=null&&x[19]>0)L.push(["t",`${tn}, ${exDist(x[20])}`]);
  if(x[23])L.push(["f",x[23]]); if(x[25])L.push(["l",x[25]]); L.push(["q",exQuiet(x)]); if(x[29])L.push(["r",x[29]]);
  return L}
function exCard(it){const [x,fit]=it, p=x[0], d=dxRec(p), m=mineGet(p), sh=EXV.shared&&EXV.shared[p];
  const ph=d&&d[0]?dxThumb(p):`<div class="lnoph">${DX?"No photos":"Loading photos…"}</div>`;
  const bars=EXK.map(k=>`<div class="exbar ${k}" title="${EXN[k]} ${x[EXC[k]]}/100${exLab(x,k)?": "+esc(exLab(x,k)):""}"><span>${EXN[k]}</span><i><b style="width:${x[EXC[k]]}%"></b></i></div>`).join("");
  const why=exWhy(x).map(([k,t])=>`<li class="${k}"><b>${EXN[k]}</b> ${esc(t)}</li>`).join("");
  const tabs=(x[16]||"").split(",").filter(Boolean).map(t=>TABW[t]).filter(Boolean);
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${x[11]}, ${x[12]}, ${x[13]}`).replace(/%20/g,"-")+"_rb/";
  return `<article class="lcard excard${x[15]?" is-new":""}${m.h?" mine-h":""}${m.s?" mine-s":""}" data-pid="${p}"><div class="lph">${ph}<span class="exfit" title="Overall fit with your weights">${fit}</span></div><div class="lb">
    <div class="lpr">${x[4]?money(x[4]):""}${x[15]?' <span class="newb">New</span>':""}</div>
    <div class="lad">${esc(x[11])}, ${esc(x[12])}, ${esc(x[13]||"")}<small>${exFacts1(x)}${x[14]?` · first seen ${fmtD(x[14])}`:""}</small></div>
    ${sh&&sh.n?`<p class="exshn"><b>${esc(EXV.sharedBy||"Shared")} note:</b> ${esc(sh.n)}</p>`:""}
    <div class="exbars">${bars}</div><ul class="exwhy">${why}</ul>${dxChips(p,false)}${geoChipsWrap(p)}
    ${tabs.length?`<div class="ltabs">On the ${tabs.join(", ")} tab${tabs.length>1?"s":""}</div>`:""}
    <div class="llk"><a href="https://www.redfin.com${esc(x[1])}" target="_blank" rel="noopener">Redfin</a><a href="${z}" target="_blank" rel="noopener">Zillow</a><a href="${satUrl(x[2],x[3],18)}" target="_blank" rel="noopener">Satellite</a><a href="#" class="exon" data-pid="${p}">On the map</a></div>
    ${mineBtns(p)}</div></article>`}
const geoChipsWrap=p=>{const g=geoChips(p); return g?`<span class="dxt">${g}</span>`:""};
function renderExplore(){
  const list=$x("list");
  if(typeof EX==="undefined"||!EX.L||!EX.L.length){list.innerHTML='<p class="empty">Loading…</p>';
    if(typeof EX!=="undefined"&&EX.src&&!EXV.fetching&&!window.__need){EXV.fetching=1;   /* the one-file page: rows in their own file */
      fetch(EX.src).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{Object.assign(EX,d); if(mode==="explore")render()}).catch(()=>{list.innerHTML='<p class="empty">Explore couldn\'t load its data.</p>'})}
    return}
  if(!$x("exwrap")){
    if(EXV.map){try{EXV.map.remove()}catch(e){} EXV.map=null; EXV.lay=null}
    list.innerHTML=`<div id="exwrap"><div id="exban"></div><div class="exgrid"><div id="exlist"></div><div id="exmapbox"><div id="exmap"></div></div></div></div>`}
  exBanner(); exFacts();
  const F=exList(), view=F.slice(0,LIMIT); EXV.F=F;
  let html=`<p class="count">${F.length.toLocaleString()} listing${F.length===1?"":"s"}${F.length?" · best fit first with your weights":""}</p><div class="lgrid exlg">${view.map(exCard).join("")}</div>`;
  if(F.length>LIMIT)html+=`<div class="more"><button id="more" type="button">Show ${Math.min(100,F.length-LIMIT)} more of ${F.length.toLocaleString()}</button></div>`;
  if(!F.length)html=`<p class="empty">${$x("exstar").checked?"No starred listings match. Star listings with ☆ on any tab.":"No listings match those filters."}</p>`;
  $x("exlist").innerHTML=html;
  exMarkers()}
function exMapInit(){
  if(EXV.map||typeof L==="undefined"||!$x("exmap"))return;
  const m=EXV.map=L.map("exmap",{zoomControl:true,preferCanvas:true,worldCopyJump:true}).setView([39.5,-96],4);
  const streets=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"});
  const sat=L.layerGroup([L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"Imagery: Esri, Maxar, Earthstar Geographics"}),
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,opacity:.9})]);
  let b="Streets"; try{b=localStorage.getItem("cw-exbase")||b}catch(e){}
  (b==="Satellite"?sat:streets).addTo(m); L.control.layers({Streets:streets,Satellite:sat},null,{collapsed:false}).addTo(m);
  m.on("baselayerchange",e=>{try{localStorage.setItem("cw-exbase",e.name)}catch(_){}});
  EXV.lay=L.layerGroup().addTo(m); EXV.fit=true
  if(window.ResizeObserver){const box=$x("exmapbox"); new ResizeObserver(()=>{try{m.invalidateSize()}catch(e){}}).observe(box)}}
function exColor(f){return f>=70?"#0d6b78":f>=55?"#2f8f6f":f>=40?"#c99700":"#9aa3a5"}
function exMarkers(){if(mode!=="explore"||!EXV.F)return; exMapInit(); if(!EXV.map)return;
  const m=EXV.map; EXV.lay.clearLayers();
  const top=EXV.F.slice(0,Math.max(LIMIT,400));
  top.slice().reverse().forEach(([x,fit])=>{const st=mineGet(x[0]).s;
    L.circleMarker([x[2],x[3]],{radius:st?8:6,weight:st?3:1.5,color:st?"#e8590c":"#ffffff",fillColor:exColor(fit),fillOpacity:.92})
      .bindPopup(()=>`<div class="pp-price">${x[4]?money(x[4]):""} <span class="tt">Fit ${fit}</span></div><div class="pp-sub">${exFacts1(x)}</div><div>${esc(x[11])}, ${esc(x[12])}, ${esc(x[13]||"")}</div><div class="pp-water">${exWhy(x).slice(0,3).map(([k,t])=>`<b>${EXN[k]}</b> ${esc(t)}`).join("<br>")}</div><div class="pp-links"><a href="https://www.redfin.com${esc(x[1])}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="#" onclick="exGoCard('${x[0]}');return false">Show in the list</a></div>`,{maxWidth:300})
      .addTo(EXV.lay)});
  const fit=EXV.fit&&top.length; EXV.fit=false;
  setTimeout(()=>{try{m.invalidateSize(); if(fit){const b=L.latLngBounds(top.slice(0,200).map(([x])=>[x[2],x[3]])); m.fitBounds(b.pad(0.08),{maxZoom:11})}}catch(e){}},60)}
function exGoCard(p){let el=document.querySelector(`.excard[data-pid="${p}"]`);
  if(!el){const i=(EXV.F||[]).findIndex(([x])=>x[0]===p); if(i>=LIMIT){LIMIT=Math.ceil((i+1)/100)*100; render(); el=document.querySelector(`.excard[data-pid="${p}"]`)}}
  if(el){el.scrollIntoView({behavior:"smooth",block:"center"}); el.classList.add("exhl"); setTimeout(()=>el.classList.remove("exhl"),1800)}}
document.addEventListener("click",e=>{const a=e.target.closest(".exon"); if(!a)return; e.preventDefault();
  const x=EX.L.find(r=>r[0]===a.dataset.pid); if(!x||!EXV.map)return;
  const box=$x("exmapbox"); if(box&&window.__phone&&__phone())box.scrollIntoView({behavior:"smooth",block:"start"});
  EXV.map.setView([x[2],x[3]],15); EXV.lay.eachLayer(l=>{const ll=l.getLatLng&&l.getLatLng(); if(ll&&Math.abs(ll.lat-x[2])<1e-6&&Math.abs(ll.lng-x[3])<1e-6)l.openPopup()})});
["exww","exwf","exwl","exwt","exwq","exwr"].forEach(id=>{const e=$x(id); if(!e)return; const out=e.nextElementSibling;
  const sync=()=>{if(out)out.textContent=e.value}; sync(); e.addEventListener("input",()=>{sync(); LIMIT=100; if(mode==="explore")render()})});
$x("exhid")&&$x("exhid").addEventListener("input",()=>document.documentElement.classList.toggle("showhid",$x("exhid").checked));
["exsort","exty","exprice","exlens","exnofire","expub","exstar","exhid"].forEach(id=>{const e=$x(id); if(e)e.addEventListener("input",()=>{LIMIT=100; EXV.fit=true; if(mode==="explore")render()})});
document.getElementById("st").addEventListener("input",()=>{EXV.fit=true});
/* ---- sharing a shortlist: a link carrying the starred listings and notes */
const b64u={enc:s=>{const b=new TextEncoder().encode(s); let t=""; b.forEach(c=>t+=String.fromCharCode(c)); return btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")},
  dec:s=>{const t=atob(s.replace(/-/g,"+").replace(/_/g,"/")); return new TextDecoder().decode(Uint8Array.from(t,c=>c.charCodeAt(0)))}};
function exShareLink(){const L=Object.entries(MINE).filter(([,m])=>m.s).map(([p,m])=>m.n?[p,m.n]:[p]);
  if(!L.length)return null;
  let by=""; try{by=localStorage.getItem("cw-name")||""}catch(e){}
  return location.origin+location.pathname+"?tab=explore#short="+b64u.enc(JSON.stringify({v:1,by,L}))}
$x("exshare")&&$x("exshare").addEventListener("click",async()=>{
  let by=""; try{by=localStorage.getItem("cw-name")||""}catch(e){}
  const u=exShareLink(); const ban=$x("exban");
  if(!u){if(ban)ban.innerHTML=`<div class="exnote">Star some listings first (☆ Star on any listing, on any tab), then share them.</div>`; return}
  const n=Object.values(MINE).filter(m=>m.s).length;
  try{if(navigator.share&&window.__phone&&__phone()){await navigator.share({title:"Shortlist: Clearest Water by State",text:`${n} listing${n>1?"s":""} I've starred`,url:u});return}}catch(e){if(e&&e.name==="AbortError")return}
  let ok=false; try{await navigator.clipboard.writeText(u); ok=true}catch(e){}
  if(ban)ban.innerHTML=`<div class="exnote"><b>${ok?"Link copied.":"Your shortlist link:"}</b> It carries your ${n} starred listing${n>1?"s":""} and notes; whoever opens it sees them here and can add them to their own stars.
    <input class="exlink" readonly value="${esc(u)}" onclick="this.select()"> <label>Sign it as <input id="exby" value="${esc(by)}" placeholder="your name" maxlength="30"></label></div>`;
  const nm=$x("exby"); nm&&nm.addEventListener("change",()=>{try{localStorage.setItem("cw-name",nm.value.trim())}catch(e){} $x("exshare").click()})});
function exReadShared(){const m=/^#short=([A-Za-z0-9_-]+)/.exec(location.hash); if(!m)return;
  try{const o=JSON.parse(b64u.dec(m[1])); EXV.shared={}; (o.L||[]).forEach(([p,n])=>EXV.shared[p]={n:n||""}); EXV.sharedBy=o.by?o.by+"'s":"Their"; EXV.sharedName=o.by||""}catch(e){EXV.shared=null}}
exReadShared();
function exBanner(){const ban=$x("exban"); if(!ban||!EXV.shared){if(ban&&!ban.querySelector(".exnote"))ban.innerHTML="";return}
  const ids=Object.keys(EXV.shared), have=ids.filter(p=>EX.L.some(x=>x[0]===p)).length;
  ban.innerHTML=`<div class="exnote exshared"><b>${EXV.sharedName?esc(EXV.sharedName)+"'s shortlist":"A shared shortlist"}</b>: ${ids.length} listing${ids.length>1?"s":""}${have<ids.length?` (${ids.length-have} no longer listed)`:""}.
    <button type="button" class="exbtn" id="exadd">Add them to my stars</button> <button type="button" class="exbtn" id="exclose">Show all listings</button></div>`;
  $x("exadd").onclick=()=>{ids.forEach(p=>{const o=Object.assign({},MINE[p]); o.s=1; if(EXV.shared[p].n&&!o.n)o.n=(EXV.sharedName?EXV.sharedName+": ":"")+EXV.shared[p].n; o.t=Date.now(); MINE[p]=o}); mineSave(); $x("exadd").textContent="Added ✓"; exFacts(); render()};
  $x("exclose").onclick=()=>{EXV.shared=null; try{history.replaceState(null,"",location.pathname+location.search)}catch(e){} EXV.fit=true; render()}}
/* ---- every tab: stars/hide/notes and the map-check badges on each listing; hidden listings dimmed away */
{const d0=dxDecorate; dxDecorate=function(root){d0(root); if(!root)return;
  root.querySelectorAll('ul.lsts>li[data-dx="1"]:not([data-mine])').forEach(li=>{const a=li.querySelector('a[href^="https://www.redfin.com/"]'), p=a&&pidOf(a.getAttribute("href")); li.dataset.mine="1"; if(!p)return;
    let dx=li.querySelector(":scope>.dx"); if(!dx){li.insertAdjacentHTML("beforeend",'<div class="dx"></div>'); dx=li.querySelector(":scope>.dx")}
    const g=geoChips(p); if(g){const t=dx.querySelector(".dxt"); t?t.insertAdjacentHTML("beforeend",g):dx.insertAdjacentHTML("beforeend",`<span class="dxt">${g}</span>`)}
    dx.insertAdjacentHTML("beforeend",mineBtns(p)); mineMark(li,p);
    const ph=dx.querySelector(":scope>.dxph"); if(ph){li.prepend(ph); li.classList.add("phc")}})}}   /* photo cards: the photo beside the listing */
{const lc=landCard; landCard=function(x){return lc(x).replace('<div class="llk">',`${geoChipsWrap(x[0])}<div class="llk">`).replace(/<\/div><\/div><\/article>$/,`</div>${mineBtns(x[0])}</div></article>`)}}
{const lo=landOK; landOK=function(x,o){if(!lo(x,o))return false; const g=DX&&DX.G&&DX.G[x[0]]; if($x("hideflood").checked&&g&&g[0]>=4)return false; const m=MINE[x[0]]; return !(m&&m.h)}}
$x("hideflood").addEventListener("input",()=>{try{localStorage.setItem("secchi-hideflood",$x("hideflood").checked?"1":"")}catch(e){} mfApply(); LIMIT=100; render()});
try{if(!/[?&]hideflood=/.test(location.search))$x("hideflood").checked=!!localStorage.getItem("secchi-hideflood")}catch(e){}
