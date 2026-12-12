/* ---------- detailed map layers (map/nat.json, map/st/<ST>.json, map/hy/<ST>.json) ---------- */
const GEO={nat:null,natG:null,S:{},H:{},sb:null,labels:null,lastLab:""};
function geoDec(a,sc){const o=new Array(a.length/2);let x=0,y=0;for(let i=0,j=0;i<a.length;i+=2,j++){x+=a[i];y+=a[i+1];o[j]=[y/sc,x/sc]}return o}
const geoRings=(p,sc)=>p.map(r=>geoDec(r,sc));
const geoOn=id=>{const e=document.getElementById(id);return !e||e.checked};
function geoBandW(){const m=MAPV.map,z=m.getZoom();return Math.max(4,800/(40075016.686*Math.cos(m.getCenter().lat*Math.PI/180)/(256*Math.pow(2,z))))}
function geoTW(z){return z<6?1.1:z<8?1.6:z<10?2.4:z<12?3:z<14?3.6:4.2}
function geoTrailStyle(ty,z){const c=tok("--trail");return {color:c,weight:geoTW(z),opacity:ty==="u"?.8:1,dashArray:ty==="g"||ty==="m"?(ty==="m"?"2 5":"7 5"):null,lineCap:"round"}}
const GEO_CASE=2.4;
function geoCasing(ll,z){return L.polyline(ll,{renderer:GEO.top,interactive:false,casing:1,color:tok("--trail-case"),weight:geoTW(z)+GEO_CASE,opacity:.85,lineCap:"round",lineJoin:"round"})}
function geoTrailTip(l){const t=TR.trails[l.options.tid];if(!t)return"";const seg=l.options.seg;
  return `<b>${esc(seg||t[0])}</b>${seg&&seg!==t[0]?`<br>${esc(t[0])} network`:""}<br>${miTxt(t[2])} mi · ${trTags(t).map(k=>TTN[k]).join(", ")||"Surface not recorded"}`}
function geoTrailPop(l){const tid=l.options.tid,t=TR.trails[tid];if(!t)return"";
  const n=TR.L.filter(x=>x[0]===tid).length, nc=CT.L.filter(x=>x[1]===tid).length;
  return `<div class="pp-trail"><div class="pp-price">${esc(l.options.seg||t[0])}</div>${l.options.seg&&l.options.seg!==t[0]?`<span class="pp-sub">Part of ${esc(t[0])}</span>`:""}
    <div class="pp-sub">${miTxt(t[2])} miles · ${trTags(t).map(k=>TTN[k]).join(", ")||"Surface not recorded"}</div>
    <div>${n?`<b>${n.toLocaleString()}</b> house${n===1?"":"s"} for sale within 400 m`:"No houses for sale within 400 m outside big cities"}${nc?` · <b>${nc.toLocaleString()}</b> in city limits`:""}</div><div class="pp-links"></div></div>`}
function geoWaterTip(l){const o=l.options;let w=null;try{if(!WIDX)allListings();w=(WIDX[o.grp]||{})[o.wi]}catch(e){}
  const k={l:"lake",r:"river",s:"spring",f:"spring-fed river"}[o.kind];
  return w?`<b>${esc(w.n)}</b><br>${w.t==="gl"?"Great Lakes shoreline in "+esc(NAMES[w.st]):`${w.rank?`#${w.rank} `:w.fsb?"Clear blue by field survey · ":"Known clear, not measured · "}${w.t}${w.t==="lake"||w.t==="river"?" in "+esc(NAMES[w.st]):""}`}`:`<b>${esc(o.nm||"Ranked "+k)}</b>`}
/*@data SKY@*/
const SKYN=["0","1a","1b","2a","2b","3a","3b","4a","4b","5a","5b","6a","6b","7a","7b"],
  SKYW=["pristine","near-pristine","near-pristine","excellent","excellent","rural, some glow","rural, some glow","rural-suburban","rural-suburban","suburban","suburban","bright suburban","bright suburban","city","city"],
  SKYM=["darker than 21.99","21.93–21.99","21.89–21.93","21.81–21.89","21.69–21.81","21.51–21.69","21.25–21.51","20.91–21.25","20.49–20.91","20.02–20.49","19.50–20.02","18.95–19.50","18.38–18.95","17.80–18.38","brighter than 17.80"];
const SKYD={};
function skyLoad(){
  if(!SKYD.p)SKYD.p=(async()=>{for(const [k,g] of Object.entries(SKY)){const s=atob(g.b), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
    SKYD[k]=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())}})();
  return SKYD.p}
function skyAt(lat,lon){for(const k in SKY){const g=SKY[k],a=SKYD[k]; if(!a)continue; const c=Math.floor((lon-g.w)*g.res), r=Math.floor((g.n-lat)*g.res);
  if(c>=0&&c<g.cols&&r>=0&&r<g.rows){const v=a[r*g.cols+c]; if(v<15)return v}} return null}
function skyCanvas(k,rgb){   // the zone grid redrawn in web-mercator rows, so it lines up with the map at every latitude
  const g=SKY[k],a=SKYD[k],s=g.n-g.rows/g.res,e=g.w+g.cols/g.res,my=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360)),y0=my(g.n),y1=my(s);
  const W=g.cols,H=Math.round(W*(y0-y1)/((e-g.w)*Math.PI/180)),cv=document.createElement("canvas"); cv.width=W; cv.height=H;
  const ctx=cv.getContext("2d"),im=ctx.createImageData(W,H),d=im.data,AL=[158,108,108,52,52];
  for(let y=0;y<H;y++){const lat=(2*Math.atan(Math.exp(y0-(y+.5)/H*(y0-y1)))-Math.PI/2)*180/Math.PI, r=Math.min(g.rows-1,Math.max(0,Math.floor((g.n-lat)*g.res)));
    for(let x=0;x<W;x++){const v=a[r*W+x]; if(v<5){const o=(y*W+x)*4; d[o]=rgb[0];d[o+1]=rgb[1];d[o+2]=rgb[2];d[o+3]=AL[v]}}}
  ctx.putImageData(im,0,0); return [cv,[[s,g.w],[g.n,e]]]}
function skyUpdate(){
  const m=MAPV.map, on=document.getElementById("geosky").checked; document.querySelector(".skyleg").hidden=!on;
  if(MAPV.sky){MAPV.sky.forEach(l=>m.removeLayer(l)); MAPV.sky=null}
  if(!on||!m)return;
  skyLoad().then(()=>{if(!document.getElementById("geosky").checked||MAPV.sky)return;
    const c=document.createElement("canvas").getContext("2d"); c.fillStyle=tok("--sky")||"#4b1a8c"; const hx=c.fillStyle, rgb=[1,3,5].map(i=>parseInt(hx.substr(i,2),16));
    MAPV.sky=Object.keys(SKY).map((k,i)=>{const [cv,b]=skyCanvas(k,rgb); return L.svgOverlay(cv,b,{pane:"geoSky",interactive:false,attribution:i?"":"Night sky: Light Pollution Atlas 2025, D. Lorenz"}).addTo(m)})
  }).catch(()=>{document.querySelector(".skyleg").innerHTML="<span class='hint'>This browser can't draw the night-sky layer. Try a current Chrome, Safari, Edge or Firefox.</span>"})}
function skyInit(m){
  const p=m.createPane("geoSky"); p.style.zIndex=310; p.style.pointerEvents="none";
  document.getElementById("geosky").addEventListener("change",skyUpdate);
  const re=()=>{if(document.getElementById("geosky").checked)skyUpdate()};
  try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",re)}catch(e){}
  try{new MutationObserver(re).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]})}catch(e){}
  m.on("popupopen",e=>{const ll=e.popup.getLatLng(), pp=e.popup;
    skyLoad().then(()=>{const el=pp.getElement(), c=el&&el.querySelector(".leaflet-popup-content"); if(!c||c.querySelector(".sky-ln"))return;
      const v=skyAt(ll.lat,ll.lng); if(v==null)return;
      const html=`<div class="sky-ln">Night sky: <b>zone ${SKYN[v]}</b>, ${SKYW[v]} · ${SKYM[v]} mag/arcsec²</div>`, box=c.querySelector(".pp-links");
      box?box.insertAdjacentHTML("beforebegin",html):c.insertAdjacentHTML("beforeend",html)}).catch(()=>{})});
  if(document.getElementById("geosky").checked)skyUpdate();
}
function geoInit(m){
  if(!L.Canvas.prototype._cwFix){L.Canvas.prototype._cwFix=1;
    // size each drawing layer for the map's real size and the screen's real sharpness (see pipeline/fixes/map_speed3.py)
    L.Canvas.prototype._update=function(){if(this._map._animatingZoom&&this._bounds)return;
      if(this._padBase==null)this._padBase=this.options.padding; const ms=this._map.getSize(), a=Math.max(1,ms.x*ms.y);
      this.options.padding=Math.max(.1,Math.min(this._padBase,(Math.sqrt(5.2e6/a)-1)/2));
      L.Renderer.prototype._update.call(this);
      const b=this._bounds,c=this._container,s=b.getSize(),r=Math.max(1,Math.min(window.devicePixelRatio||1,Math.sqrt(9e6/Math.max(1,s.x*s.y))));
      L.DomUtil.setPosition(c,b.min); c.width=Math.round(r*s.x); c.height=Math.round(r*s.y); c.style.width=s.x+"px"; c.style.height=s.y+"px";
      this._ctx.scale(c.width/s.x,c.height/s.y); this._ctx.translate(-b.min.x,-b.min.y); this.fire("update")}}
  [["geoBase",200],["geoStates",300],["geoWater",320],["geoRanked",340],["geoRoad",350],["geoCity",355],["geoBand",360],["geoTrail",370],["geoVent",380],["geoLabel",390]].forEach(([p,z])=>{const e=m.createPane(p);e.style.zIndex=z;if(p==="geoLabel"||p==="geoBand"||p==="geoBase"||p==="geoStates")e.style.pointerEvents="none"; if(p==="geoBand")e.style.opacity=".2"});
  GEO.R={};["geoBase","geoWater","geoRanked","geoRoad","geoCity","geoBand","geoTrail","geoVent"].forEach(p=>GEO.R[p]=L.canvas({pane:p,padding:.4,tolerance:p==="geoTrail"?6:p==="geoRanked"||p==="geoWater"?3:0}));
  GEO.labels=L.layerGroup().addTo(m); GEO.top=m.getRenderer(L.circleMarker([0,0])); GEO.top.options.tolerance=5;
  m.on("zoomend",geoZoomStyle); m.on("moveend",geoUpdate);
  m.on("popupopen",e=>{const el=e.popup.getElement(), box=el&&el.querySelector(".pp-links"); if(!box||box.querySelector(".sat,.sv"))return; const ll=e.popup.getLatLng(), hs=box.querySelector('a[href*="basemap=satellite"]');
    const la=ll.lat.toFixed(6),lo=ll.lng.toFixed(6); box.insertAdjacentHTML("beforeend",`${hs?"":`<a class="alt sat" href="https://www.google.com/maps/@?api=1&map_action=map&center=${la},${lo}&zoom=18&basemap=satellite" target="_blank" rel="noopener">Satellite view</a>`}<a class="alt sv" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la},${lo}" target="_blank" rel="noopener">Street View</a><a class="alt" href="https://earth.google.com/web/@${la},${lo},250a,700d,35y,0h,60t,0r" target="_blank" rel="noopener">3D view</a>`)});
  ["geotr","geowt","georoad"].forEach(id=>document.getElementById(id).addEventListener("change",geoUpdate));
  if(typeof fetch==="function")fetch("map/nat.json").then(r=>r.json()).then(d=>{GEO.nat=d;GEO.sb=d.sb;geoBuildNat();geoUpdate()}).catch(()=>{});
}
function geoGroup(){return L.featureGroup()}
function geoSimp(ll,tol){if(ll.length<3)return ll; return L.LineUtil.simplify(ll.map(p=>L.point(p[1],p[0])),tol).map(p=>[p.y,p.x])}
function geoJoin(parts){const key=p=>p[0]+','+p[1], out=[], used=new Array(parts.length).fill(false), byStart=new Map();parts.forEach((ll,i)=>{const k=key(ll[0]); if(!byStart.has(k))byStart.set(k,[]); byStart.get(k).push(i)});parts.forEach((ll,i)=>{if(used[i])return; used[i]=true; let cur=ll.slice();for(;;){const nx=(byStart.get(key(cur[cur.length-1]))||[]).find(j=>!used[j]); if(nx==null)break; used[nx]=true; cur=cur.concat(parts[nx].slice(1))}out.push(cur)}); return out}
function geoBuildNat(){const d=GEO.nat,R=GEO.R,z=MAPV.map.getZoom(),G=GEO.natG={tr:geoGroup(),rd:geoGroup(),rv:geoGroup(),lk:geoGroup()};
  const ng=new Map(); d.tr.forEach(([tid,ty,e])=>{const k=tid+"|"+ty; if(!ng.has(k))ng.set(k,{tid,ty,ll:[]}); ng.get(k).ll.push(geoDec(e,1e4))});
  ng.forEach(g=>{g.ll=geoJoin(g.ll).map(ll=>geoSimp(ll,.0014))});
  ng.forEach(g=>G.tr.addLayer(geoCasing(g.ll,z)));
  ng.forEach(g=>G.tr.addLayer(L.polyline(g.ll,{renderer:GEO.top,tid:g.tid,ty:g.ty,...geoTrailStyle(g.ty,z)})));
  G.tr.bindTooltip(geoTrailTip,{sticky:true,className:"gt"}).bindPopup(geoTrailPop,{maxWidth:300});
  d.rd.forEach(([nm,rt,e])=>G.rd.addLayer(L.polyline(geoDec(e,1e4),{renderer:R.geoRoad,interactive:false,color:tok("--map-road-major"),weight:1.1,opacity:.85})));
  d.rv.forEach(([nm,sr,e])=>G.rv.addLayer(L.polyline(geoDec(e,1e4),{renderer:R.geoWater,interactive:false,color:tok("--map-hydro-line"),weight:sr<=4?1.6:sr<=6?1.1:.8})));
  d.lk.forEach(([nm,ps])=>G.lk.addLayer(L.polygon(ps.map(p=>geoRings(p,1e4)),{renderer:R.geoWater,interactive:false,color:tok("--map-hydro-line"),weight:.6,fillColor:tok("--map-hydro"),fillOpacity:1})));
}
function geoBuildState(s,d){["tr","wt","hd","cl","rd","rv","lk","pl"].forEach(k=>d[k]=d[k]||[]);const R=GEO.R,z=MAPV.map.getZoom(),G={tr:geoGroup(),band:geoGroup(),wt:geoGroup(),hd:geoGroup(),cl:geoGroup(),rdM:geoGroup(),rdm:geoGroup(),rv:geoGroup(),lk:geoGroup(),pl:d.pl};
  const hy=tok("--map-hydro"),hyl=tok("--map-hydro-line"),lk=tok("--lake"),sp=tok("--spring"),surf=tok("--surface"),cc=tok("--city"),rM=tok("--map-road-major"),rm=tok("--map-road"),tc=tok("--trail"),bw=geoBandW();
  const sg=new Map(); d.tr.forEach(([tid,ty,seg,e])=>{const k=tid+"|"+ty+"|"+(seg||""); if(!sg.has(k))sg.set(k,{tid,ty,seg:seg||null,ll:[]}); sg.get(k).ll.push(geoDec(e,1e5))});
  sg.forEach(g=>G.tr.addLayer(geoCasing(g.ll,z)));
  sg.forEach(g=>{G.tr.addLayer(L.polyline(g.ll,{renderer:GEO.top,tid:g.tid,ty:g.ty,seg:g.seg,...geoTrailStyle(g.ty,z)}));
    G.band.addLayer(L.polyline(g.ll,{renderer:R.geoBand,interactive:false,color:tc,opacity:1,weight:bw,lineCap:"round",lineJoin:"round"}))});
  G.tr.bindTooltip(geoTrailTip,{sticky:true,className:"gt"}).bindPopup(geoTrailPop,{maxWidth:300});
  d.wt.forEach(([grp,wi,kind,nm,ps,ls])=>{const o={renderer:GEO.top,grp,wi,kind,nm,color:lk};
    ps.forEach(p=>G.wt.addLayer(L.polygon(geoRings(p,1e5),{...o,weight:1.4,fillColor:lk,fillOpacity:.32})));
    ls.forEach(e=>G.wt.addLayer(L.polyline(geoDec(e,1e5),{...o,weight:kind==="f"||kind==="s"?3:3.2,opacity:.85})))});
  G.wt.bindTooltip(geoWaterTip,{sticky:true,className:"gt"}).bindPopup(l=>`<div class="pp-sub" style="font-size:14px">${geoWaterTip(l)}</div><div class="pp-links"></div>`,{maxWidth:300});
  d.hd.forEach(([nm,mag,lat,lon,q])=>G.hd.addLayer(L.circleMarker([lat,lon],{renderer:GEO.top,radius:[0,8,6.5,5,4][mag]||4,color:sp,weight:2,fillColor:surf,fillOpacity:.9,nm,mag,q})));
  G.hd.bindTooltip(l=>`<b>${esc(l.options.nm)}</b><br>Springhead, magnitude ${l.options.mag}${l.options.q!=null?` · about ${geoCfs(l.options.q)} cfs`:""}`,{direction:"top",className:"gt"}).bindPopup(l=>`<div class="pp-price">${esc(l.options.nm)}</div><div class="pp-sub">Magnitude ${l.options.mag} springhead (${GEO_MAG[l.options.mag]||"unknown"} cubic feet per second)${l.options.q!=null?`; last measured at about ${geoCfs(l.options.q)} cfs`:""}</div>${fsiPop(fsiFind(l.getLatLng().lat,l.getLatLng().lng,l.options.nm))}<div class="pp-gm">${gmLink(l.getLatLng().lat,l.getLatLng().lng,"Vent:")}</div><div class="pp-links"></div>`,{maxWidth:300});
  d.cl.forEach(([nm,ps])=>ps.forEach(p=>G.cl.addLayer(L.polygon(geoRings(p,1e5),{renderer:R.geoCity,interactive:false,color:cc,weight:1.3,dashArray:"5 4",opacity:.7,fill:false}))));
  d.rd.forEach(([nm,rt,e])=>(rt==="s"?G.rdm:G.rdM).addLayer(L.polyline(geoDec(e,1e5),{renderer:R.geoRoad,interactive:false,rt,color:rt==="s"?rm:rM,weight:(rt==="i"?1.8:rt==="u"?1.3:1)*(z>=12&&rt!=="s"?1.4:1),opacity:.8})));
  d.rv.forEach(([nm,sr,e])=>G.rv.addLayer(L.polyline(geoDec(e,1e5),{renderer:R.geoWater,interactive:false,color:hyl,weight:sr<=4?1.8:sr<=6?1.3:1})));
  d.lk.forEach(([nm,ps])=>G.lk.addLayer(L.polygon(ps.map(p=>geoRings(p,1e5)),{renderer:R.geoWater,interactive:false,color:hyl,weight:.6,fillColor:hy,fillOpacity:1})));
  return G;
}
function geoBuildHydro(s,d){d.a=d.a||[];d.l=d.l||[];const R=GEO.R,G={a:geoGroup(),l:geoGroup()},hy=tok("--map-hydro"),hyl=tok("--map-hydro-line");
  d.a.forEach(([nm,ps])=>G.a.addLayer(L.polygon(ps.map(p=>geoRings(p,1e5)),{renderer:R.geoWater,interactive:false,color:hyl,weight:.6,fillColor:hy,fillOpacity:1})));
  d.l.forEach(([nm,cn,e])=>G.l.addLayer(L.polyline(geoDec(e,1e5),{renderer:nm?GEO.top:R.geoWater,interactive:!!nm,nm,color:hyl,weight:nm?1.4:.9,opacity:nm?1:.8,dashArray:cn?"4 3":null})));
  G.l.bindTooltip(l=>esc(l.options.nm),{sticky:true,className:"gt"});
  return G;
}
function geoLoad(kind,s){const C=kind==="st"?GEO.S:GEO.H; if(C[s])return; C[s]={loading:true};
  fetch(`map/${kind}/${s}.json`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{C[s]=kind==="st"?geoBuildState(s,d):geoBuildHydro(s,d);geoUpdate()}).catch(()=>{C[s]={none:true}})}
function geoShow(m,g,on){if(!g)return; if(on){if(!m.hasLayer(g)){m.addLayer(g);GEO.dirty=true}}else if(m.hasLayer(g))m.removeLayer(g)}
function geoZoomStyle(){const m=MAPV.map,z=m.getZoom(),w=geoTW(z);
  const set=g=>g&&g.eachLayer(l=>l.setStyle({weight:l.options.casing?w+GEO_CASE:w}));
  if(GEO.natG)set(GEO.natG.tr);
  Object.values(GEO.S).forEach(G=>{if(!G.tr)return;set(G.tr);
    if(z>=12){const bw=geoBandW();G.band.eachLayer(l=>l.setStyle({weight:bw}))}
    if(G.zr!==(z>=12)){G.zr=z>=12;G.rdM.eachLayer(l=>l.setStyle({weight:(l.options.rt==="i"?1.8:1.3)*(z>=12?1.4:1)}))}});
}
function geoUpdate(){const m=MAPV.map; if(!m||!GEO.nat)return;
  const z=m.getZoom(), b=m.getBounds().pad(.15), det=z>=8, tr=geoOn("geotr"), wt=geoOn("geowt"), rd=geoOn("georoad");
  const N=GEO.natG; geoShow(m,N.tr,tr&&!det); geoShow(m,N.rd,rd&&!det&&z>=5); geoShow(m,N.rv,wt&&!det); geoShow(m,N.lk,wt&&!det);
  const vis=new Set(); if(det)Object.entries(GEO.sb).forEach(([s,bb])=>{if(b.intersects(L.latLngBounds([bb[1],bb[0]],[bb[3],bb[2]])))vis.add(s)});
  vis.forEach(s=>{geoLoad("st",s); if(z>=11&&wt)geoLoad("hy",s)});
  Object.entries(GEO.S).forEach(([s,G])=>{if(!G.tr)return; const v=vis.has(s);
    geoShow(m,G.tr,v&&tr); geoShow(m,G.band,v&&tr&&z>=12); geoShow(m,G.wt,v&&wt); geoShow(m,G.hd,v&&wt&&z>=8);
    geoShow(m,G.cl,v&&rd); geoShow(m,G.rdM,v&&rd); geoShow(m,G.rdm,v&&rd&&z>=10);
    const hyOn=z>=11&&GEO.H[s]&&GEO.H[s].a; geoShow(m,G.rv,v&&wt&&!hyOn); geoShow(m,G.lk,v&&wt&&!hyOn)});
  Object.entries(GEO.H).forEach(([s,G])=>{if(!G.a)return; const v=vis.has(s)&&z>=11&&wt; geoShow(m,G.a,v); geoShow(m,G.l,v)});
  if(GEO.dirty){GEO.dirty=false;geoOrder()}
  geoLabels(vis);
}

// full-screen map
const MAPMAX={on:false,ph:null,fs:false,away:false,armed:false,saved:null};
function mxSS(k,v){try{if(v===undefined)return sessionStorage.getItem(k); sessionStorage.setItem(k,v)}catch(e){return null}}
function mxFS(){const w=document.getElementById("mapwrap"), d=document, fs=w.requestFullscreen||w.webkitRequestFullscreen;
  if(!fs||d.fullscreenElement||d.webkitFullscreenElement)return;
  try{const r=fs.call(w,{navigationUI:"hide"}); if(r&&r.catch)r.catch(()=>{})}catch(e){}}
// after the browser drops full screen (another tab, app switch, reload), the next tap on the map goes back to it
function mxArm(){if(MAPMAX.armed)return; const w=document.getElementById("mapwrap"); MAPMAX.armed=true;
  const f=e=>{if(e.type==="pointerdown"&&e.pointerType!=="mouse")return; if(e.type==="pointerup"&&e.pointerType==="mouse")return;
    w.removeEventListener("pointerdown",f,true); w.removeEventListener("pointerup",f,true); MAPMAX.armed=false;
    if(MAPMAX.on&&!MAPMAX.away)mxFS()};
  w.addEventListener("pointerdown",f,true); w.addEventListener("pointerup",f,true)}
function mxPanel(which){const w=document.getElementById("mapwrap");
  ["filt","leg"].forEach(k=>w.classList.toggle(k,which===k&&!w.classList.contains(k)));
  document.getElementById("mxf").setAttribute("aria-expanded",w.classList.contains("filt"));
  document.getElementById("mxl").setAttribute("aria-expanded",w.classList.contains("leg"));
  w.style.setProperty("--mxtop",(w.querySelector(".mxbar").offsetHeight+6)+"px")}
function mapMaxSet(on){const w=document.getElementById("mapwrap"), c=document.querySelector(".controls"), d=document;
  if(on===MAPMAX.on)return; MAPMAX.on=on;
  if(on){MAPMAX.ph=d.createComment("controls"); c.parentNode.insertBefore(MAPMAX.ph,c); document.getElementById("mxfilt").appendChild(c);
    w.classList.add("max"); d.documentElement.classList.add("mapmax"); mxSS("secchi-mapmax","1");
    if(navigator.userActivation&&!navigator.userActivation.isActive)mxArm(); else mxFS()}
  else{if(MAPMAX.ph){MAPMAX.ph.parentNode.insertBefore(c,MAPMAX.ph); MAPMAX.ph.remove(); MAPMAX.ph=null}
    w.classList.remove("max","filt","leg"); d.documentElement.classList.remove("mapmax"); mxSS("secchi-mapmax","0");
    if(d.fullscreenElement||d.webkitFullscreenElement){try{const r=(d.exitFullscreen||d.webkitExitFullscreen).call(d); if(r&&r.catch)r.catch(()=>{})}catch(e){}}
    w.scrollIntoView({block:"start"})}
  document.getElementById("mapmax").setAttribute("aria-pressed",on);
  document.querySelectorAll(".mxctl a").forEach(a=>{a.textContent=on?"✕":"⤢";a.title=on?"Exit full screen":"Full screen map"});
  [50,300,700].forEach(t=>setTimeout(()=>MAPV.map&&MAPV.map.invalidateSize(),t))}
function mapMaxInit(){
  document.getElementById("mapmax").onclick=()=>mapMaxSet(true);
  document.getElementById("mxx").onclick=()=>mapMaxSet(false);
  document.getElementById("mxf").onclick=()=>mxPanel("filt");
  document.getElementById("mxl").onclick=()=>mxPanel("leg");
  const fsc=()=>{const d=document, w=document.getElementById("mapwrap"), el=d.fullscreenElement||d.webkitFullscreenElement;
    if(el===w)MAPMAX.fs=true; else if(MAPMAX.fs){MAPMAX.fs=false; if(MAPMAX.on){if(MAPMAX.away||d.hidden)mxArm(); else mapMaxSet(false)}}
    [50,300].forEach(t=>setTimeout(()=>MAPV.map&&MAPV.map.invalidateSize(),t))};
  // a listing link or an app switch takes the page away: mark it so the browser leaving full screen doesn't shrink the map
  document.getElementById("mapwrap").addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");
    if(a&&MAPMAX.on&&(a.target==="_blank"||/^https?:/.test(a.getAttribute("href")||""))){MAPMAX.away=true; setTimeout(()=>{if(!document.hidden)MAPMAX.away=false},2500)}},true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){if(MAPMAX.on)MAPMAX.away=true}
    else if(MAPMAX.on){setTimeout(()=>{MAPMAX.away=false; if(MAPMAX.on&&!(document.fullscreenElement||document.webkitFullscreenElement))mxArm()},600)}});
  document.addEventListener("fullscreenchange",fsc); document.addEventListener("webkitfullscreenchange",fsc);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&MAPMAX.on){const w=document.getElementById("mapwrap");
    if(w.classList.contains("filt")||w.classList.contains("leg"))mxPanel(null); else mapMaxSet(false)}});
  window.addEventListener("resize",()=>{if(MAPMAX.on&&MAPV.map)MAPV.map.invalidateSize()});
  // the map's tab buttons hide the map; leave full screen first
  document.querySelectorAll('[id^="t-"]').forEach(b=>b.addEventListener("click",()=>{if(MAPMAX.on)mapMaxSet(false)},true))}
function mapMaxCtl(m){if(MAPMAX.ctl)return; MAPMAX.ctl=1;
  m.on("moveend",()=>{if(!MAPMAX.restored)return; const c=m.getCenter(); mxSS("secchi-mapview",JSON.stringify({s:MAPV.lastS||"",lat:+c.lat.toFixed(5),lng:+c.lng.toFixed(5),z:m.getZoom()}))});
  if(mxSS("secchi-mapmax")==="1")setTimeout(()=>{if(!MAPMAX.on&&!document.getElementById("mapwrap").hidden)mapMaxSet(true)},0);
  const C=L.Control.extend({options:{position:"topleft"},onAdd(){const d=L.DomUtil.create("div","leaflet-bar leaflet-control mxctl"),a=L.DomUtil.create("a","",d);
  a.href="#";a.role="button";a.textContent="⤢";a.title="Full screen map";L.DomEvent.disableClickPropagation(d);
  L.DomEvent.on(a,"click",e=>{L.DomEvent.preventDefault(e);mapMaxSet(!MAPMAX.on)});return d}}); new C().addTo(m)}
function geoOrder(){const m=MAPV.map,gs=[]; // map lines under the listings, springheads above the lines
  Object.values(GEO.S).forEach(G=>{if(G.hd)gs.push(G.hd)}); if(GEO.natG)gs.push(GEO.natG.tr);
  Object.values(GEO.S).forEach(G=>{if(G.tr)gs.push(G.tr)}); Object.values(GEO.H).forEach(G=>{if(G.l)gs.push(G.l)});
  Object.values(GEO.S).forEach(G=>{if(G.wt)gs.push(G.wt)});
  gs.forEach(g=>{if(!m.hasLayer(g))return; const ls=[]; g.eachLayer(l=>ls.push(l)); ls.reverse().forEach(l=>l.bringToBack&&l.bringToBack())})}  // reverse so each group keeps its own drawing order (trail casings under the trails)
function geoCfs(q){q=+q;return q.toLocaleString(undefined,{maximumFractionDigits:q<10?1:0})}
const GEO_MAG=["","more than 100","10 to 100","1 to 10","0.1 to 1"];
function geoLabels(vis){const m=MAPV.map,z=m.getZoom(),g=GEO.labels; g.clearLayers(); if(!geoOn("georoad"))return;
  const th=z<4.5?2e6:z<5.5?6e5:z<6.5?2e5:z<7.5?7e4:z<8.5?2.5e4:z<9.5?1e4:z<10.5?4e3:z<11.5?1500:300;
  const b=m.getBounds(), sz=m.getSize(), boxes=[]; let cand=[];
  if(z<8)cand=GEO.nat.pl.map(p=>[p[0],p[2],p[3],p[4]]); else vis.forEach(s=>{const G=GEO.S[s];if(G&&G.pl)cand=cand.concat(G.pl)});
  cand=cand.filter(p=>p[3]>=th&&b.contains([p[1],p[2]])).sort((a,c)=>c[3]-a[3]);
  let n=0; for(const [nm,lat,lon,pop] of cand){ if(n>=110)break;
    const pt=m.latLngToContainerPoint([lat,lon]), big=pop>=th*8, w=nm.length*(big?7.4:6.4)+8, h=big?17:15, bx=[pt.x-w/2,pt.y-h/2,pt.x+w/2,pt.y+h/2];
    if(bx[0]<0||bx[1]<0||bx[2]>sz.x||bx[3]>sz.y)continue;
    if(boxes.some(o=>!(bx[2]<o[0]||bx[0]>o[2]||bx[3]<o[1]||bx[1]>o[3])))continue;
    boxes.push(bx); n++;
    L.marker([lat,lon],{pane:"geoLabel",interactive:false,keyboard:false,icon:L.divIcon({className:"plab"+(pop>=5e5?" c":big?" big":""),html:`<span>${esc(nm)}</span>`,iconSize:null})}).addTo(g)}
}
function geoRestyle(){ // theme change: rebuild with new colours
  const m=MAPV.map; if(!m||!GEO.nat)return;
  const drop=G=>G&&Object.values(G).forEach(l=>{if(l&&l.eachLayer&&m.hasLayer(l))m.removeLayer(l)});
  drop(GEO.natG); geoBuildNat();
  Object.keys(GEO.S).forEach(s=>{drop(GEO.S[s]); delete GEO.S[s]}); Object.keys(GEO.H).forEach(s=>{drop(GEO.H[s]); delete GEO.H[s]});
  geoUpdate();
}
function initMap(){
  if(MAPV.map||typeof L==="undefined")return;
  const m=MAPV.map=L.map("leafmap",{preferCanvas:true,zoomSnap:.5,minZoom:3,maxZoom:17,worldCopyJump:false,attributionControl:true}).fitBounds([[24.5,-124.8],[49.4,-66.9]],{padding:[10,10]});
  m.attributionControl.setPrefix(false);
  m.attributionControl.addAttribution('Outlines, roads, towns: US Census TIGER · Water: USGS NHD via TIGER, Natural Earth · Trails: © OpenStreetMap contributors, USGS · Listings: Redfin');
  geoInit(m); skyInit(m);
  MAPV.cluster=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.waters=L.layerGroup(); MAPV.heads=L.layerGroup(); MAPV.ogA=L.layerGroup(); MAPV.rfA=L.layerGroup(); MAPV.mlA=L.layerGroup(); MAPV.ocA=L.layerGroup();
  MAPV.ogl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc ogc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.rfl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc rfc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.mll=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc mlc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.ocl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc occ" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.upl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc upc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.dsl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc dsc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.lndl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc landc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.trl=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc trc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  MAPV.ct=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,chunkedLoading:true,
    iconCreateFunction:c=>{const n=c.getChildCount(), s=n<10?30:n<50?36:44; return L.divIcon({html:`<div class="mc ctc" style="width:${s}px;height:${s}px">${n}</div>`,className:"",iconSize:[s,s]})}});
  m.addLayer(MAPV.waters); m.addLayer(MAPV.cluster); m.addLayer(MAPV.rfA); m.addLayer(MAPV.ogA); m.addLayer(MAPV.heads); m.addLayer(MAPV.trl); m.addLayer(MAPV.mlA); m.addLayer(MAPV.ogl); m.addLayer(MAPV.rfl); m.addLayer(MAPV.mll); m.addLayer(MAPV.ocA);
  const mlGate=()=>{const on=m.getZoom()>=8; if(on&&!m.hasLayer(MAPV.mlA))m.addLayer(MAPV.mlA); else if(!on&&m.hasLayer(MAPV.mlA))m.removeLayer(MAPV.mlA)}; m.on("zoomend",mlGate); mlGate(); m.addLayer(MAPV.ocl); m.addLayer(MAPV.upl); m.addLayer(MAPV.dsl); m.addLayer(MAPV.lndl); m.on("popupopen",dxPopup); m.addLayer(MAPV.ct);
  m.on("zoomend",()=>{if(!MAPV.counties)return; if(m.getZoom()>=7){if(!m.hasLayer(MAPV.counties))MAPV.counties.addTo(m).bringToBack(),MAPV.base.bringToBack()}else if(m.hasLayer(MAPV.counties))m.removeLayer(MAPV.counties)});
  if(typeof fetch==="function"&&typeof topojson!=="undefined"){
    fetch("map/counties-10m.json").then(r=>r.json()).then(t=>{
      MAPV.topo=t;
      MAPV.base=L.geoJSON(topojson.feature(t,t.objects.states),{interactive:false,pane:"geoBase"}).addTo(m);
      MAPV.counties=L.geoJSON(topojson.feature(t,t.objects.counties),{interactive:false,pane:"geoBase"});
      MAPV.stl=L.geoJSON(topojson.mesh(t,t.objects.states),{interactive:false,pane:"geoStates",style:stLineStyle}).addTo(m);
      styleBase(); MAPV.base.bringToBack();
    }).catch(()=>{});
  }
  const re=()=>{styleBase(); geoRestyle(); if(mode==="map")renderMap()};
  try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",re)}catch(e){}
  try{new MutationObserver(re).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]})}catch(e){}
}
function renderMap(){
  document.getElementById("list").innerHTML="";
  if(typeof L==="undefined"){document.getElementById("mapcount").textContent="The map library didn't load. Check your connection and reload the page.";return}
  initMap(); const m=MAPV.map; const SO=document.getElementById("upsolo").checked; locCtl(m);
  setTimeout(()=>m.invalidateSize(),0); mapMaxCtl(m);
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, pt=document.getElementById("ptype").value,
    nw=document.getElementById("newonly").checked, near=document.getElementById("incnear").checked, sw=(!SO&&document.getElementById("showwat").checked)&&!document.getElementById("wtboth").checked;
  const LSON=document.getElementById("showls").checked;
  const L0=allListings().filter(o=>!SO&&LSON&&(!s||o.st===s)&&(!pt||o.x[3]===pt)&&(!nw||o.x[15])&&(near||o.x[1]===0||mapWat()==="v")&&wtOK(o.x[12])&&mapListOK(o)&&
    (!q||(o.x[8]+" "+o.x[9]+" "+NAMES[o.st]+" "+o.waters.map(w=>w.n).join(" ")).toLowerCase().includes(q)||o.st.toLowerCase()===q));
  const on=tok("--lake"), nr=tok("--warn"), surf=tok("--surface"), trc=tok("--trail");
  MAPV.cluster.clearLayers();
  MAPV.cluster.addLayers(L0.map(o=>{const c=o.x[1]===0?on:nr, land=o.x[3]==="l";
    const tw=wtNear(o.x[12],1609); return L.circleMarker([o.x[16],o.x[17]],{radius:tw?8:7,color:tw?trc:(land?c:surf),weight:tw?3:(land?2.5:1.5),fillColor:c,fillOpacity:land?.18:.95})
      .bindPopup(()=>popupHtml(o),{maxWidth:300})}));
  MAPV.waters.clearLayers();
  if(document.getElementById("showsat").checked&&SAT.L&&SAT.L.length){const lc=tok("--lake");
    SAT.L.forEach(x=>{if(s&&x[0]!==s)return; L.circleMarker([x[2],x[3]],{radius:4,color:lc,weight:1,fillColor:lc,fillOpacity:.35})
      .bindTooltip(`${x[1]?esc(x[1]):"Unnamed lake"} · clear by satellite, about ${x[5]}–${x[7]} ft (not measured)${x[8]?` · ${x[8].toLocaleString()} acres`:""}`,{direction:"top"})
      .bindPopup(()=>`<div class="pp-price">${x[1]?esc(x[1]):"Unnamed lake"}</div><div class="pp-sub">Clear by satellite · about ${x[5]}–${x[7]} ft · not measured</div><div>${x[8]?x[8].toLocaleString()+" acres · ":""}summer colour ${x[4]} nm</div><div class="pp-links"><a href="${satUrl(x[2],x[3],15)}" target="_blank" rel="noopener">Satellite view</a><a class="alt" href="${zUrl([x[2]-.025,x[2]+.025,x[3]-.035,x[3]+.035],"waterfront")}" target="_blank" rel="noopener">Zillow waterfront nearby</a></div>`,{maxWidth:280}).addTo(MAPV.waters)})}
  if(sw){const mu=tok("--muted");
    const add=(lat,lon,label)=>L.circleMarker([lat,lon],{radius:4,color:mu,weight:1.5,fillColor:surf,fillOpacity:1}).bindTooltip(label,{direction:"top"}).addTo(MAPV.waters);
    if(!WIDX)WIDX=waterIndex();
    Object.keys(PR).forEach(k=>{if(s&&s!==k)return;PR[k].forEach((r,wi)=>{if(!mapWaterOK((WIDX[k]||{})[wi]))return;const b=r[4],d=r[6];add(d?d[0]:(b[0]+b[1])/2,d?d[1]:(b[2]+b[3])/2,`${r[1]} · ${r[0]==="g"?"Great Lakes shoreline":`${r[2]?`#${r[2]} `:"known clear "}${r[0]==="l"?"lake":"river"}`} in ${NAMES[k]} · ${r[3]}`)})});
    FSD.springs.forEach((r,i)=>{if(s&&s!==r[16])return;if(!fsiOKs(r))return;const b=r[12],d=r[18];add(d?d[0]:(b[1]+b[3])/2,d?d[1]:(b[0]+b[2])/2,`${r[1]} · #${i+1} spring · ${r[3]} NTU${fsiWord(fsiRow(r))}`)});
    (typeof FSB!=="undefined"?FSB:[]).forEach(r=>{if(s&&s!==r[16])return;if(!fsiOKs(r))return;add(r[18][0],r[18][1],`${r[1]} · clear blue spring (field survey)${r[3]!=null?` · ${r[3]} NTU`:""}`)});
    FSD.rivers.forEach((r,i)=>{if(s&&s!==r[13])return;if(mapWat()==="v"&&!(r[3]<1.5))return;const b=r[11],d=r[15];add(d?d[0]:(b[1]+b[3])/2,d?d[1]:(b[0]+b[2])/2,`${r[1]} · #${i+1} spring-fed river · ${r[3]} NTU`)});
  }
  MAPV.heads.clearLayers(); let nH=0;
  if((!SO&&document.getElementById("showsh").checked)){const sp=tok("--spring");
    SH.L.forEach(x=>{const hd=SH.heads[x[0]];
      if((s&&hd[1]!==s)||(pt&&x[3]!==pt)||(nw&&!x[15])||!wtOK(x[12])||!fsiOKh(hd))return;
      if(q&&!(x[8]+" "+x[9]+" "+hd[0]+" "+NAMES[hd[1]]).toLowerCase().includes(q))return;
      nH++; const land=x[3]==="l";
      L.circleMarker([x[16],x[17]],{radius:8,color:wtNear(x[12],1609)?tok("--trail"):(land?sp:surf),weight:wtNear(x[12],1609)?3:(land?2.5:1.5),fillColor:sp,fillOpacity:land?.2:.95})
        .bindPopup(()=>shPopup(x),{maxWidth:300}).addTo(MAPV.heads);
      if(hd[8]!=null&&(Math.abs(hd[8]-x[16])>2e-5||Math.abs(hd[9]-x[17])>2e-5))L.polyline([[x[16],x[17]],[hd[8],hd[9]]],{color:sp,weight:1.6,dashArray:"4 4",opacity:.9,interactive:false}).addTo(MAPV.heads);
      if(s){const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[16]);b[1]=Math.min(b[1],x[17]);b[2]=Math.max(b[2],x[16]);b[3]=Math.max(b[3],x[17])}});
  }
  MAPV.trl.clearLayers(); let nT=0;
  if((!SO&&document.getElementById("showtr").checked)&&pt!=="l"){const tc=tok("--trail");
    const TL=TR.L.filter(x=>{if((s&&x[8]!==s)||(nw&&!x[14])||(WTD()&&!WT.t[x[11]]))return false;
      if(q&&!(x[6]+" "+x[7]+" "+x[12]+" "+TR.trails[x[0]][0]+" "+NAMES[x[8]]).toLowerCase().includes(q)&&x[8].toLowerCase()!==q)return false;return true});
    nT=TL.length;
    MAPV.trl.addLayers(TL.map(x=>L.circleMarker([x[15],x[16]],{radius:7,color:surf,weight:1.5,fillColor:tc,fillOpacity:.95}).bindPopup(()=>trPopup(x),{maxWidth:300})));
    if(s)TL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[15]);b[1]=Math.min(b[1],x[16]);b[2]=Math.max(b[2],x[15]);b[3]=Math.max(b[3],x[16])});
  }
  MAPV.ct.clearLayers(); let nC=0;
  if((!SO&&document.getElementById("showct").checked)&&pt!=="l"){const cc=tok("--city"), tg=tok("--trail");
    const CL=CT.L.filter(x=>{const c=CT.cities[x[0]];if((s&&x[9]!==s&&c[1]!==s)||(nw&&!x[15])||(WTD()&&!x[19]))return false;
      if(q&&!(c[0]+" "+x[7]+" "+x[8]+" "+x[13]+" "+NAMES[c[1]]).toLowerCase().includes(q)&&c[1].toLowerCase()!==q)return false;return true});
    nC=CL.length;
    MAPV.ct.addLayers(CL.map(x=>L.circleMarker([x[16],x[17]],{radius:x[19]?8:7,color:x[19]?tg:surf,weight:x[19]?3:1.5,fillColor:cc,fillOpacity:.95}).bindPopup(()=>ctPopup(x),{maxWidth:300})));
    if(s)CL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[16]);b[1]=Math.min(b[1],x[17]);b[2]=Math.max(b[2],x[16]);b[3]=Math.max(b[3],x[17])});
  }
  MAPV.ogl.clearLayers(); MAPV.ogA.clearLayers(); let nO=0;
  if((!SO&&document.getElementById("showog").checked)){const oc=tok("--og-map"), od=tok("--og-dot");
    OG.S.forEach((f,i)=>{if(s&&f[1]!==s)return; if(q&&!(f[0]+" "+NAMES[f[1]]).toLowerCase().includes(q)&&f[1].toLowerCase()!==q)return;
      const st={color:oc,weight:2.5,opacity:1,fillColor:oc,fillOpacity:.26,dashArray:f[10]==="approx"?"6 4":null};
      const lyr=f[12]?L.polygon(f[12].map(r=>geoDec(r,1e4)),st):L.circle([f[8],f[9]],Object.assign({radius:f[13]||150},st));
      lyr.bindTooltip(()=>ogAreaTip(f),{sticky:true}).addTo(MAPV.ogA)});
    const OL=OG.L.filter(x=>{const f=OG.S[x[0]];if((s&&f[1]!==s)||(nw&&!x[14])||(pt&&x[2]!==pt))return false;
      if(q&&!(x[7]+" "+x[8]+" "+f[0]+" "+NAMES[f[1]]).toLowerCase().includes(q)&&f[1].toLowerCase()!==q)return false;return true});
    nO=OL.length;
    MAPV.ogl.addLayers(OL.map(x=>L.circleMarker([x[15],x[16]],{radius:x[6]>=50?10:8,color:x[2]==="l"?oc:od,weight:x[2]==="l"?3.5:2.5,fillColor:x[2]==="l"?od:oc,fillOpacity:x[2]==="l"?.9:1}).bindPopup(()=>ogPopup(x),{maxWidth:300})));
    if(s)OL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[15]);b[1]=Math.min(b[1],x[16]);b[2]=Math.max(b[2],x[15]);b[3]=Math.max(b[3],x[16])});
  }
  MAPV.rfl.clearLayers(); MAPV.rfA.clearLayers(); let nR=0;
  if((!SO&&document.getElementById("showrf").checked)){const rc=tok("--rf-map"), od=tok("--og-dot");
    if(!MAPV.rfZ){MAPV.rfZ=Object.entries(RFZ).map(([k,rs])=>[k,rs.map(r=>geoDec(r,1e3))])}
    MAPV.rfZ.forEach(([k,rs])=>L.polygon(rs,{color:rc,weight:1.5,opacity:.9,dashArray:"5 4",fillColor:rc,fillOpacity:.14,interactive:false}).addTo(MAPV.rfA));
    const RL=RF.L.filter(x=>{if((s&&x[9]!==s)||(nw&&!x[15])||(pt&&x[2]!==pt))return false;
      if(q&&!(x[7]+" "+x[8]+" "+NAMES[x[9]]).toLowerCase().includes(q)&&x[9].toLowerCase()!==q)return false;return true});
    nR=RL.length;
    MAPV.rfl.addLayers(RL.map(x=>L.circleMarker([x[16],x[17]],{radius:x[6]>=50?10:8,color:x[2]==="l"?rc:od,weight:x[2]==="l"?3.5:2.5,fillColor:x[2]==="l"?od:rc,fillOpacity:x[2]==="l"?.9:1}).bindPopup(()=>rfPopup(x),{maxWidth:300})));
    if(s)RL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[16]);b[1]=Math.min(b[1],x[17]);b[2]=Math.max(b[2],x[16]);b[3]=Math.max(b[3],x[17])});
  }
  MAPV.mll.clearLayers(); MAPV.mlA.clearLayers(); let nM=0;
  if((!SO&&document.getElementById("showml").checked)){const mc=tok("--ml-map"), mw=tok("--ml-water"), od=tok("--og-dot");
    const ML2=ML.L.filter(x=>{const k=ML.K[x[0]];if(x[18]!==0)return false;if((s&&k[1]!==s)||(nw&&!x[14])||(pt&&x[2]!==pt))return false;
      if(q&&!(mlName(k)+" "+x[7]+" "+x[8]+" "+NAMES[k[1]]).toLowerCase().includes(q)&&k[1].toLowerCase()!==q)return false;return true});
    nM=ML2.length;
    [...new Set(ML2.map(x=>x[0]))].forEach(ki=>{const k=ML.K[ki];
      L.polygon(k[6].map(r=>geoDec(r,1e5)),{color:mw,weight:2,opacity:1,fillColor:mw,fillOpacity:.6}).bindTooltip(`<b>${esc(mlName(k))}</b><br>${k[3].toLocaleString()} ft · ${k[2]} acres`,{sticky:true}).addTo(MAPV.mlA)});
    MAPV.mll.addLayers(ML2.map(x=>L.circleMarker([x[15],x[16]],{radius:8,color:x[2]==="l"?mc:od,weight:x[2]==="l"?3.5:2.5,fillColor:x[2]==="l"?od:mc,fillOpacity:x[2]==="l"?.9:1}).bindPopup(()=>mlPopup(x),{maxWidth:300})));
    if(s)ML2.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[15]);b[1]=Math.min(b[1],x[16]);b[2]=Math.max(b[2],x[15]);b[3]=Math.max(b[3],x[16])});
  }
  MAPV.ocl.clearLayers(); MAPV.ocA.clearLayers(); let nOC=0;
  if((!SO&&document.getElementById("showoc").checked)){const oc=tok("--oc-map"), ol=tok("--oc-line"), od=tok("--og-dot");
    if(!MAPV.ocP)MAPV.ocP=OC.M?OC.M.map(([st,ls])=>[st,ls.map(e=>geoDec(e,1e4))]):OC.P.map(p=>[p[0],[geoDec(p[2],1e4)]]);
    MAPV.ocP.forEach(([st,ll])=>{if(!s||st===s)L.polyline(ll,{color:ol,weight:4,opacity:.85,interactive:false}).addTo(MAPV.ocA)});
    const OL=OC.L.filter(x=>{if((s&&x[9]!==s)||(nw&&!x[14])||(pt&&x[2]!==pt))return false;
      if(q&&!(x[7]+" "+x[8]+" "+NAMES[x[9]]).toLowerCase().includes(q)&&x[9].toLowerCase()!==q)return false;return true});
    nOC=OL.length;
    MAPV.ocl.addLayers(OL.map(x=>L.circleMarker([x[15],x[16]],{radius:8,color:x[2]==="l"?oc:od,weight:x[2]==="l"?3.5:2.5,fillColor:x[2]==="l"?od:oc,fillOpacity:x[2]==="l"?.9:1}).bindPopup(()=>ocPopup(x),{maxWidth:300})));
    if(s)OL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[15]);b[1]=Math.min(b[1],x[16]);b[2]=Math.max(b[2],x[15]);b[3]=Math.max(b[3],x[16])});
  }
  MAPV.upl.clearLayers(); let nUP=0;
  if(document.getElementById("showup").checked){const uc=tok("--up-map"), od=tok("--og-dot");
    const UL=UP.L.filter(x=>x[16]!=null&&upOK(x,{s,nw,q})&&mapUpOK(x));
    nUP=UL.length;
    MAPV.upl.addLayers(UL.map(x=>L.marker([x[16],x[17]],{icon:L.divIcon({className:"",iconSize:[16,16],html:`<div style="width:12px;height:12px;margin:2px;background:${uc};border:2px solid ${od};transform:rotate(45deg);box-shadow:0 0 0 1px ${uc}"></div>`}),title:`${money(x[4])} · ${x[1]}`}).bindPopup(()=>upPopup(x),{maxWidth:300})));
    if(s)UL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[16]);b[1]=Math.min(b[1],x[17]);b[2]=Math.max(b[2],x[16]);b[3]=Math.max(b[3],x[17])});
  }
  MAPV.dsl.clearLayers(); let nDS=0;
  if(!SO&&document.getElementById("showds").checked&&pt!=="l"&&typeof DS!=="undefined"&&DS.L){const dc=tok("--sky"), od=tok("--og-dot");
    const DL=DS.L.filter(x=>dsOK(x,{s,nw,q}));
    nDS=DL.length;
    MAPV.dsl.addLayers(DL.map(x=>L.marker([x[15],x[16]],{icon:L.divIcon({className:"",iconSize:[18,18],html:`<div class="dsm${x[18]?" b":""}" style="background:${dc};border-color:${od}">${x[18]?"B":x[10]===2?"★":""}</div>`}),title:`${money(x[1])} · ${x[5]} acres · ${DSZ[x[0]].toLowerCase()} sky`}).bindPopup(()=>dsPopup(x),{maxWidth:300})));
    if(s)DL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[15]);b[1]=Math.min(b[1],x[16]);b[2]=Math.max(b[2],x[15]);b[3]=Math.max(b[3],x[16])});
  }
  MAPV.lndl.clearLayers(); let nLD=0;
  if(!SO&&document.getElementById("showland").checked){const lc=tok("--land-map"), od=tok("--og-dot");
    const LL=LAND.L.filter(x=>landOK(x,{s,nw,q}));
    nLD=LL.length;
    MAPV.lndl.addLayers(LL.map(x=>L.marker([x[2],x[3]],{icon:L.divIcon({className:"",iconSize:[18,16],iconAnchor:[9,11],html:`<div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:14px solid ${lc};filter:drop-shadow(0 0 1px ${od}) drop-shadow(0 0 1px ${od})"></div>`}),title:`${x[4]?money(x[4]):""} · landscape ${x[14]}`}).bindPopup(()=>landPopup(x),{maxWidth:300})));
    if(s)LL.forEach(x=>{const b=STBOX[s]=STBOX[s]||[90,180,-90,-180];b[0]=Math.min(b[0],x[2]);b[1]=Math.min(b[1],x[3]);b[2]=Math.max(b[2],x[2]);b[3]=Math.max(b[3],x[3])});
  }
  const shownStates=new Set(L0.map(o=>o.st));
  document.getElementById("mapcount").textContent=`${L0.length.toLocaleString()} waterfront listing${L0.length===1?"":"s"} in ${shownStates.size} state${shownStates.size===1?"":"s"}`+(nH?` · ${nH} springhead listing${nH===1?"":"s"}`:"")+(nT?` · ${nT.toLocaleString()} house${nT===1?"":"s"} near bike trails`:"")+(nC?` · ${nC.toLocaleString()} city house${nC===1?"":"s"} near bike trails`:"")+(nO?` · ${nO} listing${nO===1?"":"s"} of 25+ acres near old growth`:"")+(nR?` · ${nR} of 25+ acres in rainforest country`:"")+(nM?` · ${nM} on wild lakes`:"")+(nOC?` · ${nOC} oceanfront`:"")+(nUP?` · ${nUP} upscale`:"")+(nDS?` · ${nDS} dark-sky house${nDS===1?"":"s"}`:"")+(nLD?` · ${nLD.toLocaleString()} landscape`:"");
  if(WTD()&&!L0.length&&!nH&&!nC){const d=WTD(), n=new Set([...Object.values(LS).flatMap(v=>v.map(x=>x[12])),...SH.L.map(x=>x[12])].filter(p=>wtNear(p,d))).size;
    document.getElementById("mapcount").textContent=`No water listings within ${d===400?"¼ mile":d===800?"½ mile":"1 mile"} of a major bike trail${s?" in "+NAMES[s]:""}`+(s&&n?` · ${n} nationwide; set the state menu to All states to see them`:"");}
  if(s&&STBOX[s]){const b=STBOX[s];m.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:[30,30],maxZoom:10})}
  else if(!MAPV.fitted||MAPV.lastS!==s){m.fitBounds([[24.5,-124.8],[49.4,-66.9]],{padding:[10,10]})}
  MAPV.fitted=true; MAPV.lastS=s;
  try{localStorage.setItem("secchi-st",s||"")}catch(e){}
  // after a reload, put the map back where it was (the page refreshes the map a few times while it loads)
  if(!MAPMAX.restored){MAPMAX.restored=1; let v=null; try{v=JSON.parse(mxSS("secchi-mapview")||"null")}catch(e){} if(v&&isFinite(v.lat))MAPMAX.hold={v,until:Date.now()+3000}}
  const hv=MAPMAX.hold; if(hv&&Date.now()<hv.until&&(hv.v.s||"")===(s||"")){const go=()=>m.setView([hv.v.lat,hv.v.lng],hv.v.z,{animate:false}); go(); setTimeout(go,450)} else MAPMAX.hold=null;   // again once the state zoom animation ends
  geoUpdate();
}

