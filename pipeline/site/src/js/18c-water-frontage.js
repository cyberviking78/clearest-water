/* ---- Water frontage (Dec 2026): does a water listing's own lot reach the water? From public parcel maps, by
   pipeline/frontage/frontage.py: details.json "W" {property id: [code, gap m, lot acres, state]}, lot outlines in
   pipeline/frontage/lots.json. Codes: 3 frontage confirmed, 2 likely (no parcel map; the agent marks it waterfront, the house is
   close and nothing says the access is shared), 1 no frontage (the lot stops short of the water), 0 not confirmed. */
function wfRec(p){return DX&&DX.W?DX.W[p]:null}
function wfFt(m){const f=m*3.281; return f<1000?Math.max(5,Math.round(f/5)*5)+" ft":(m/1609.34).toFixed(1)+" mi"}
/* how far short a lot stops: the frontage check measures in bands against USGS's high-resolution water (40-100 m, over 100 m) */
function wfShort(m){return m>=101?"330+ ft":m>=100?"130–330 ft":"about "+wfFt(m)}
function wfSrc(w){return (DX&&DX.Wsrc&&DX.Wsrc[w[3]])||"the state's parcel map"}
function wfChip(p){const w=wfRec(p); if(!w)return"";
  if(w[0]===3)return `<button type="button" class="dxc wf3" data-lot="${p}" title="The lot reaches the water (lot outline: ${esc(wfSrc(w))}${w[2]?`, ${w[2]} acres`:""}). Tap to see it on satellite.">Frontage ✓</button>`;
  if(w[0]===1)return `<button type="button" class="dxc wf1" data-lot="${p}" title="The lot stops ${wfShort(w[1])} short of the water (lot outline: ${esc(wfSrc(w))}). Something lies between: a road, a neighbour's lot, or a public or association strip. On Army Corps lakes and many state lakes the shore itself is public land. Tap to see it on satellite.">No frontage · ${wfShort(w[1])} short</button>`;
  if(w[0]===2)return w[1]!=null?`<button type="button" class="dxc wf2" data-lot="${p}" title="The lot ends within about 130 ft of the mapped water (lot outline: ${esc(wfSrc(w))}): close enough that it may well reach it, given how parcel maps and shorelines line up. Tap to see it on satellite.">Likely frontage</button>`
    :`<span class="dxc wf2" title="No public parcel map here to check the lot, but the agent marks it waterfront, the house is close to the shore and the description doesn't say the access is shared or deeded.">Likely frontage</span>`;
  return `<span class="dxc wf0" title="${w[3]?"The listing's map point fell on a lot whose address doesn't match the listing's, so the lot couldn't be checked.":"No public parcel map for this state, and the listing doesn't say enough to tell."}">Frontage not confirmed</span>`}
/* springs by water (pipeline/frontage/bywater.py): details.json "B" {property id: [[spring, metres by water, metres against the
   current, straight-line metres], ...]}, routes in pipeline/frontage/routes.json */
function wbMi(m){return m<400?Math.round(m*3.281/10)*10+" ft":(m/1609.34).toFixed(m<16093?1:0)+" mi"}
function wbDir(r){const f=r[1]?r[2]/r[1]:0; return f>=.8?"upstream":f<=.2?"downstream":"up and down the network"}
function wbChip(p){const B=DX&&DX.B&&DX.B[p]; if(!B||!B.length)return""; const r=B[0], others=B.filter(x=>x!==r&&x[1]!=null);
  const also=others.length?` Also by water: ${others.map(x=>`${x[0]} ${wbMi(x[1])} ${wbDir(x)}`).join("; ")}.`:"";
  if(r[1]==null)return `<span class="dxc wb0" title="USGS's mapped streams and rivers don't connect this lot's water to ${esc(r[0])} within 15 miles: canals, tidal marsh and small spring runs are often unmapped, so check the satellite view. ${wbMi(r[3])} in a straight line.${esc(also)}">${esc(r[0])} · no water route mapped</span>`;
  return `<button type="button" class="dxc wb" data-lot="${p}" data-spr="${esc(r[0])}" title="${esc(r[0])}: ${wbMi(r[1])} by water, ${wbDir(r)} (${wbMi(r[3])} in a straight line), along USGS high-resolution flowlines; it doesn't know dams, shallows or closures.${esc(also)} Tap to see the route.">${esc(r[0])} · ${wbMi(r[1])} by water${wbDir(r)==="upstream"?" ↑":wbDir(r)==="downstream"?" ↓":""}</button>`}
/* first among the listing's badges, in the lists and the map popups */
{const c0=dxChips; dxChips=function(p,wl){const c=c0(p,wl), f=wfChip(p)+wbChip(p); return f?(c?c.replace('<span class="dxt">',`<span class="dxt">${f}`):`<span class="dxt">${f}</span>`):c}}
/* the lot view: the lot's outline over satellite imagery */
const WFF={};
function wfFile(n){if(!WFF[n])WFF[n]=(typeof fetch==="function"?fetch(`pipeline/frontage/${n}.json`,{cache:"no-cache"}).then(r=>r.ok?r.json():{}):Promise.resolve({})).catch(()=>({})); return WFF[n]}
const WLV={map:null,layer:null};
function wfOpen(p,spr,blank){if(typeof L==="undefined")return; const w=wfRec(p), B=(DX&&DX.B&&DX.B[p])||[];
  let bx=document.getElementById("lotbox");
  if(!bx){document.body.insertAdjacentHTML("beforeend",`<div id="lotbox" hidden><div class="bg"></div><div class="lotw" role="dialog" aria-label="The lot on satellite"><div class="lothd"><b id="lotti"></b><button type="button" class="cl" aria-label="Close">×</button></div><div id="lotmap"></div><p id="lotcap"></p></div></div>`);
    bx=document.getElementById("lotbox"); bx.addEventListener("click",e=>{if(e.target.closest(".cl")||e.target.matches(".bg"))bx.hidden=true})}
  const a=document.querySelector(`a[href*="/home/${p}"]`), li=a&&a.closest("li,article,.leaflet-popup-content"), ad=li&&li.querySelector(".ad,.lad,.pp-addr,b"),
    addr=ad?(ad.firstChild&&ad.firstChild.nodeType===3?ad.firstChild.textContent:ad.textContent||"").trim():"", r=spr?B.find(x=>x[0]===spr):null;
  document.getElementById("lotti").textContent=r?`${r[0]}: ${wbMi(r[1])} by water, ${wbDir(r)}`:w&&w[0]===3?"Frontage: the lot reaches the water":w&&w[0]===2?"Likely frontage: the lot ends within about 130 ft of the water":w&&w[0]===1?`No frontage: the lot stops ${wfShort(w[1])} short`:"The lot";
  const cap=[];
  if(w&&w[1]!=null&&(w[0]===3||w[0]===2||w[0]===1))cap.push(`Yellow: the lot, from ${esc(wfSrc(w))}${w[2]?` (${w[2]} acres)`:""}. Parcel maps aren't surveys and can sit a few metres off the imagery.`);
  if(r)cap.push(`Blue: the way by water along USGS flowlines${r[2]?`, ${wbMi(r[2])} of it against the current`:""}. It doesn't know dams, shallows, private runs or closures.`);
  document.getElementById("lotcap").innerHTML=`${addr?esc(addr)+" · ":""}${cap.join(" ")}${a?` <a href="${esc(a.getAttribute("href"))}" target="_blank" rel="noopener">Open the listing on Redfin</a>`:""}`;
  bx.hidden=false;
  Promise.all([blank?Promise.resolve({}):wfFile("lots"),r?wfFile("routes"):Promise.resolve({})]).then(([LT,RT])=>{const rings=LT[p], rt=r&&RT[p]&&RT[p][r[0]];
    if(!WLV.map){WLV.map=L.map("lotmap",{zoomControl:true,attributionControl:true});
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:19,attribution:"Imagery: Esri, Maxar, Earthstar Geographics"}).addTo(WLV.map)}
    if(WLV.layer)WLV.layer.remove(); WLV.layer=L.featureGroup().addTo(WLV.map);
    setTimeout(()=>{WLV.map.invalidateSize();
      if(rings&&rings.length)L.polygon(rings.map(q=>q.map(([x,y])=>[y,x])),{color:"#ffd400",weight:3,fill:true,fillOpacity:.08}).addTo(WLV.layer);
      if(rt&&rt.length){L.polyline(rt.map(([x,y])=>[y,x]),{color:"#29b6f6",weight:4,opacity:.95}).addTo(WLV.layer);
        const e=rt[rt.length-1]; L.circleMarker([e[1],e[0]],{radius:7,color:"#fff",weight:2,fillColor:"#29b6f6",fillOpacity:1}).bindTooltip(r[0],{permanent:true,direction:"right"}).addTo(WLV.layer)}
      if(WLV.layer.getLayers().length)WLV.map.fitBounds(WLV.layer.getBounds(),{padding:[40,40],maxZoom:19});
      else if(!blank)document.getElementById("lotcap").insertAdjacentText("afterbegin","Nothing to draw for this listing yet. ")},30)})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-lot]"); if(b){e.preventDefault();e.stopPropagation();wfOpen(b.dataset.lot,b.dataset.spr||"")}},true);
document.addEventListener("keydown",e=>{const bx=document.getElementById("lotbox"); if(bx&&!bx.hidden&&e.key==="Escape")bx.hidden=true});
/* the Water access filter (Property, Springs, Upscale, Wild Lakes and the map): applied with the other listing filters (mfApply) */
function wfWant(){return (document.getElementById("wacc")||{}).value||""}
function wfKeep(n,p){const wa=wfWant(); if(!wa||!(n==="LS"||n==="UP"||n==="ML"))return true; const w=wfRec(p), c=w?w[0]:0;
  return wa==="3"?c===3:wa==="32"?(c===3||c===2):wa==="x1"?c!==1:true}
document.getElementById("wacc").addEventListener("input",()=>{try{localStorage.setItem("secchi-wacc",wfWant())}catch(e){} mfApply(); LIMIT=100; render()});
try{if(!/[?&]wacc=/.test(location.search)){const v=localStorage.getItem("secchi-wacc"); if(v)document.getElementById("wacc").value=v}}catch(e){}
/* ---- Ride to the trail (Trails and Cities tabs): the bike route from the house to the nearest point of its trail
   (pipeline/frontage/trailpts.json), from Mapbox's cycling directions when a Mapbox token is set below, otherwise Google Maps
   bicycling directions in a new tab. The straight-line distance the tabs show can hide a river, a highway or private land. */
/* Chad's Mapbox public token. The account has no payment method, so it runs on Mapbox's free trial allowance (10,000
   Directions requests a month) and can never be billed; if it runs out, the button falls back to Google Maps. */
/* Chad's Mapbox public token. The account has no payment method, so it runs on Mapbox's free trial allowance (10,000
   Directions requests a month) and can never be billed; if it runs out, the button falls back to Google Maps. */
const MBX_TOKEN="pk.eyJ1IjoiY2hhZC1jb25uZWxsIiwiYSI6ImNteGdrNWZyeDA1dW8zMG9kNDZ5c2xneXAifQ.qD_5RDf72z7uBKsmJGrmQw";
function rtHome(p){const f=(o,pi,la)=>{if(!o||!Array.isArray(o.L))return null; const x=o.L.find(r=>pidOf(r[pi])===p); return x?[x[la],x[la+1]]:null};
  return (typeof TR!=="undefined"&&f(TR,11,15))||(typeof CT!=="undefined"&&f(CT,12,16))||null}
function rtKm(m){return m<400?Math.round(m*3.281/10)*10+" ft":(m/1609.34).toFixed(1)+" mi"}
function rtLine(a,b){const k=Math.cos((a[0]+b[0])/2*Math.PI/180)*111320; return Math.hypot((a[1]-b[1])*k,(a[0]-b[0])*110540)}
{const c0=dxChips; dxChips=function(p,wl){const c=c0(p,wl); if(mode!=="trails"&&mode!=="cities")return c;
  const b=`<button type="button" class="dxc rt" data-ride="${p}" title="The way by bike from the house to the trail, along roads and paths">Ride to the trail</button>`;
  return c?c.replace('<span class="dxt">',`<span class="dxt">${b}`):`<span class="dxt">${b}</span>`}}
function rtOpen(p){const h=rtHome(p);
  wfFile("trailpts").then(T=>{const t=T[p]; if(!h||!t)return;
    const tp=[t[1],t[0]], sl=rtLine(h,tp);
    if(!MBX_TOKEN||typeof L==="undefined"){window.open(`https://www.google.com/maps/dir/?api=1&origin=${h[0]},${h[1]}&destination=${tp[0]},${tp[1]}&travelmode=bicycling`,"_blank","noopener");return}
    wfOpen(p,"",true);
    document.getElementById("lotti").textContent="Ride to the trail: finding the way…";
    fetch(`https://api.mapbox.com/directions/v5/mapbox/cycling/${h[1]},${h[0]};${t[0]},${t[1]}?geometries=geojson&overview=full&access_token=${MBX_TOKEN}`).then(r=>r.json()).then(d=>{
      const r=d.routes&&d.routes[0]; if(!r)throw 0; const ratio=r.distance/Math.max(sl,30);
      document.getElementById("lotti").textContent=`Ride to the trail: ${rtKm(r.distance)}, about ${Math.max(1,Math.round(r.duration/60))} min by bike`;
      document.getElementById("lotcap").innerHTML=`${ratio>=3&&r.distance>800?`<b>No direct access:</b> the trail is ${rtKm(sl)} away in a straight line, but the ride is ${Math.round(ratio)} times that. Something lies between (a river, a highway or private land) unless a path the map doesn't know crosses it. `:`Straight line ${rtKm(sl)}. `}Route: Mapbox cycling directions on mapped roads and paths. <a href="https://www.google.com/maps/dir/?api=1&origin=${h[0]},${h[1]}&destination=${tp[0]},${tp[1]}&travelmode=bicycling" target="_blank" rel="noopener">Open in Google Maps</a>`;
      setTimeout(()=>{WLV.layer.clearLayers();
        L.polyline(r.geometry.coordinates.map(([x,y])=>[y,x]),{color:"#ff7a1a",weight:5,opacity:.95}).addTo(WLV.layer);
        L.circleMarker(h,{radius:7,color:"#fff",weight:2,fillColor:"#ff7a1a",fillOpacity:1}).bindTooltip("House",{permanent:true,direction:"left"}).addTo(WLV.layer);
        L.circleMarker(tp,{radius:7,color:"#fff",weight:2,fillColor:"#2e7d32",fillOpacity:1}).bindTooltip("Trail",{permanent:true,direction:"right"}).addTo(WLV.layer);
        WLV.map.fitBounds(WLV.layer.getBounds(),{padding:[40,40],maxZoom:18})},80)})
    .catch(()=>{document.getElementById("lotti").textContent="Ride to the trail"; document.getElementById("lotcap").innerHTML=`Mapbox didn't return a route (no path found, or this month's free allowance is used up). <a href="https://www.google.com/maps/dir/?api=1&origin=${h[0]},${h[1]}&destination=${tp[0]},${tp[1]}&travelmode=bicycling" target="_blank" rel="noopener">Open it in Google Maps</a>`})})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-ride]"); if(b){e.preventDefault();e.stopPropagation();rtOpen(b.dataset.ride)}},true);
