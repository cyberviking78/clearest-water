/* ---- Water frontage (Dec 2026): does a water listing's own lot reach the water? From public parcel maps, by
   pipeline/frontage/frontage.py: details.json "W" {property id: [code, gap m, lot acres, state]}, lot outlines in
   pipeline/frontage/lots.json. Codes: 3 frontage confirmed, 2 likely (no parcel map; the agent marks it waterfront, the house is
   close and nothing says the access is shared), 1 no frontage (the lot stops short of the water), 0 not confirmed. */
function wfRec(p){return DX&&DX.W?DX.W[p]:null}
function wfFt(m){const f=m*3.281; return f<1000?Math.max(5,Math.round(f/5)*5)+" ft":(m/1609.34).toFixed(1)+" mi"}
function wfSrc(w){return (DX&&DX.Wsrc&&DX.Wsrc[w[3]])||"the state's parcel map"}
function wfChip(p){const w=wfRec(p); if(!w)return"";
  if(w[0]===3)return `<button type="button" class="dxc wf3" data-lot="${p}" title="The lot reaches the water (lot outline: ${esc(wfSrc(w))}${w[2]?`, ${w[2]} acres`:""}). Tap to see it on satellite.">Frontage ✓</button>`;
  if(w[0]===1)return `<button type="button" class="dxc wf1" data-lot="${p}" title="The lot stops about ${wfFt(w[1])} short of the water (lot outline: ${esc(wfSrc(w))}). Something lies between: a road, a neighbour's lot, or a public or association strip. On Army Corps lakes and many state lakes the shore itself is public land. Tap to see it on satellite.">No frontage · ${wfFt(w[1])} short</button>`;
  if(w[0]===2)return `<span class="dxc wf2" title="No public parcel map here to check the lot, but the agent marks it waterfront, the house is close to the shore and the description doesn't say the access is shared or deeded.">Likely frontage</span>`;
  return `<span class="dxc wf0" title="${w[3]?"The listing's map point fell on a lot whose address doesn't match the listing's, so the lot couldn't be checked.":"No public parcel map for this state, and the listing doesn't say enough to tell."}">Frontage not confirmed</span>`}
/* springs by water (pipeline/frontage/bywater.py): details.json "B" {property id: [[spring, metres by water, metres against the
   current, straight-line metres], ...]}, routes in pipeline/frontage/routes.json */
function wbMi(m){return m<1609?Math.round(m*3.281/50)*50+" ft":(m/1609.34).toFixed(m<16093?1:0)+" mi"}
function wbDir(r){const f=r[1]?r[2]/r[1]:0; return f>=.8?"upstream":f<=.2?"downstream":"up and down the network"}
function wbChip(p){const B=DX&&DX.B&&DX.B[p]; if(!B||!B.length)return""; const r=B[0];
  return `<button type="button" class="dxc wb" data-lot="${p}" data-spr="${esc(r[0])}" title="${esc(B.map(x=>`${x[0]}: ${wbMi(x[1])} by water, ${wbDir(x)} (${wbMi(x[3])} in a straight line)`).join("; "))}. Along USGS high-resolution flowlines; it doesn't know dams, shallows or closures. Tap to see the route.">${esc(r[0])} · ${wbMi(r[1])} by water${wbDir(r)==="upstream"?" ↑":wbDir(r)==="downstream"?" ↓":""}</button>`}
/* first among the listing's badges, in the lists and the map popups */
{const c0=dxChips; dxChips=function(p,wl){const c=c0(p,wl), f=wfChip(p)+wbChip(p); return f?(c?c.replace('<span class="dxt">',`<span class="dxt">${f}`):`<span class="dxt">${f}</span>`):c}}
/* the lot view: the lot's outline over satellite imagery */
const WFF={};
function wfFile(n){if(!WFF[n])WFF[n]=(typeof fetch==="function"?fetch(`pipeline/frontage/${n}.json`).then(r=>r.ok?r.json():{}):Promise.resolve({})).catch(()=>({})); return WFF[n]}
const WLV={map:null,layer:null};
function wfOpen(p,spr){if(typeof L==="undefined")return; const w=wfRec(p), B=(DX&&DX.B&&DX.B[p])||[];
  let bx=document.getElementById("lotbox");
  if(!bx){document.body.insertAdjacentHTML("beforeend",`<div id="lotbox" hidden><div class="bg"></div><div class="lotw" role="dialog" aria-label="The lot on satellite"><div class="lothd"><b id="lotti"></b><button type="button" class="cl" aria-label="Close">×</button></div><div id="lotmap"></div><p id="lotcap"></p></div></div>`);
    bx=document.getElementById("lotbox"); bx.addEventListener("click",e=>{if(e.target.closest(".cl")||e.target.matches(".bg"))bx.hidden=true})}
  const a=document.querySelector(`a[href*="/home/${p}"]`), addr=a?(a.textContent||"").trim():"", r=spr?B.find(x=>x[0]===spr):null;
  document.getElementById("lotti").textContent=r?`${r[0]}: ${wbMi(r[1])} by water, ${wbDir(r)}`:w&&w[0]===3?"Frontage: the lot reaches the water":w&&w[0]===1?`No frontage: the lot stops about ${wfFt(w[1])} short`:"The lot";
  const cap=[];
  if(w&&(w[0]===3||w[0]===1))cap.push(`Yellow: the lot, from ${esc(wfSrc(w))}${w[2]?` (${w[2]} acres)`:""}. Parcel maps aren't surveys and can sit a few metres off the imagery.`);
  if(r)cap.push(`Blue: the way by water along USGS flowlines${r[2]?`, ${wbMi(r[2])} of it against the current`:""}. It doesn't know dams, shallows, private runs or closures.`);
  document.getElementById("lotcap").innerHTML=`${addr?esc(addr)+" · ":""}${cap.join(" ")}${a?` <a href="${esc(a.getAttribute("href"))}" target="_blank" rel="noopener">Open the listing on Redfin</a>`:""}`;
  bx.hidden=false;
  Promise.all([wfFile("lots"),r?wfFile("routes"):Promise.resolve({})]).then(([LT,RT])=>{const rings=LT[p], rt=r&&RT[p]&&RT[p][r[0]];
    if(!WLV.map){WLV.map=L.map("lotmap",{zoomControl:true,attributionControl:true});
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:19,attribution:"Imagery: Esri, Maxar, Earthstar Geographics"}).addTo(WLV.map)}
    if(WLV.layer)WLV.layer.remove(); WLV.layer=L.featureGroup().addTo(WLV.map);
    setTimeout(()=>{WLV.map.invalidateSize();
      if(rings&&rings.length)L.polygon(rings.map(q=>q.map(([x,y])=>[y,x])),{color:"#ffd400",weight:3,fill:true,fillOpacity:.08}).addTo(WLV.layer);
      if(rt&&rt.length){L.polyline(rt.map(([x,y])=>[y,x]),{color:"#29b6f6",weight:4,opacity:.95}).addTo(WLV.layer);
        const e=rt[rt.length-1]; L.circleMarker([e[1],e[0]],{radius:7,color:"#fff",weight:2,fillColor:"#29b6f6",fillOpacity:1}).bindTooltip(r[0],{permanent:true,direction:"right"}).addTo(WLV.layer)}
      if(WLV.layer.getLayers().length)WLV.map.fitBounds(WLV.layer.getBounds(),{padding:[40,40],maxZoom:19});
      else document.getElementById("lotcap").insertAdjacentText("afterbegin","Nothing to draw for this listing yet. ")},30)})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-lot]"); if(b){e.preventDefault();e.stopPropagation();wfOpen(b.dataset.lot,b.dataset.spr||"")}},true);
document.addEventListener("keydown",e=>{const bx=document.getElementById("lotbox"); if(bx&&!bx.hidden&&e.key==="Escape")bx.hidden=true});
/* the Water access filter (Property, Springs, Upscale, Wild Lakes and the map): applied with the other listing filters (mfApply) */
function wfWant(){return (document.getElementById("wacc")||{}).value||""}
function wfKeep(n,p){const wa=wfWant(); if(!wa||!(n==="LS"||n==="UP"||n==="ML"))return true; const w=wfRec(p), c=w?w[0]:0;
  return wa==="3"?c===3:wa==="32"?(c===3||c===2):wa==="x1"?c!==1:true}
document.getElementById("wacc").addEventListener("input",()=>{try{localStorage.setItem("secchi-wacc",wfWant())}catch(e){} mfApply(); LIMIT=100; render()});
try{if(!/[?&]wacc=/.test(location.search)){const v=localStorage.getItem("secchi-wacc"); if(v)document.getElementById("wacc").value=v}}catch(e){}
