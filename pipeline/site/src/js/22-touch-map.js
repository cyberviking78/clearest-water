/* ---------- the map on phones and tablets (Dec 12, 2026) ----------
   On a touch screen the Map tab is a full-screen map app: a slim top bar with three buttons, Filters, Layers and Key, each opening a
   panel (a bottom sheet on phones, a side drawer on tablets) with a Done button; tapping the map closes it. Filters are grouped by
   what they filter, the layer switches, the water choice, the map detail and the base map sit together under Layers, and the
   legend alone under Key. Zoom buttons and the full-screen control give way to pinch and the bar; Close returns to the tab you
   came from. A mouse-and-keyboard screen keeps the page layout as it was. Everything moved is put back when the map closes. */
const TOUCHUI=()=>matchMedia("(pointer:coarse)").matches||matchMedia("(max-width:760px)").matches;
const TM={moved:[],prev:null,on:false};
function tmMark(){document.documentElement.classList.toggle("touchui",TOUCHUI())}
tmMark(); try{matchMedia("(pointer:coarse)").addEventListener("change",tmMark); matchMedia("(max-width:760px)").addEventListener("change",tmMark)}catch(e){}
function tmMove(node,dest){if(!node||!dest)return; const ph=document.createComment("tm"); node.parentNode.insertBefore(ph,node); TM.moved.push([node,ph]); dest.appendChild(node)}
function tmRestore(){TM.moved.reverse().forEach(([n,ph])=>{if(ph.parentNode){ph.parentNode.insertBefore(n,ph); ph.remove()}}); TM.moved=[]}
const TMF=[["Find",["q","st","newwin"],true],["Listings",["ptype","wtd","wtboth","haslist","hidemf","hideflood","wacc","incnear"]],
  ["Springs",["fsilook","shmag","shprice","shlist","shrecent"]],["Upscale",["upkind","upprice","upnear"]],["Dark Sky",["dsq"]],["Landscape",["lfeat","lmin","lprice","lsort"]]];
const TML=["showls","showwat","showsat","showsh","showtr","showog","showrf","showml","showoc","showup","showland","showds","showct","upsolo"];
function tmKey(el){if(el.classList&&el.classList.contains("newwin"))return "newwin"; if(el.id)return el.id; const i=el.querySelector&&el.querySelector("input[id],select[id]"); return i?i.id:""}
function tmSec(panel,title,open){const d=document.createElement("details"); d.className="tmsec"; if(open)d.open=true; d.innerHTML=`<summary>${title}</summary><div class="tmbody"></div>`; panel.appendChild(d); return d.querySelector(".tmbody")}
function tmHead(panel,title){if(panel.querySelector(".mxhd"))return; panel.insertAdjacentHTML("afterbegin",`<div class="mxhd"><b>${title}</b><button type="button" class="mxdone">Done</button></div>`);
  panel.querySelector(".mxdone").onclick=()=>tmPanel(null)}
function tmPanel(which){const w=document.getElementById("mapwrap"); ["filt","lay","leg"].forEach(k=>w.classList.toggle(k,which===k&&!w.classList.contains(k)));
  [["mxf","filt"],["mxly","lay"],["mxl","leg"]].forEach(([id,k])=>{const b=document.getElementById(id); if(b)b.setAttribute("aria-expanded",w.classList.contains(k))});
  w.style.setProperty("--mxtop",(w.querySelector(".mxbar").offsetHeight)+"px")}
function tmBuild(){const w=document.getElementById("mapwrap"), c=document.querySelector(".controls"), F=document.getElementById("mxfilt"), Y=document.getElementById("mxlay"), K=w.querySelector(".mxleg");
  tmHead(F,"Filters"); tmHead(Y,"Layers"); tmHead(K,"Key");
  const top=[...c.children], byKey=new Map(top.map(el=>[tmKey(el),el]));
  // the search box sits outside .controls' list of data-mode items on some builds; take it wherever it is
  TMF.forEach(([t,ids,open])=>{const els=ids.map(id=>byKey.get(id)||(id==="q"?document.getElementById("q"):null)).filter(el=>el&&(!el.dataset.mode||el.dataset.mode.split(" ").includes("map")));
    if(!els.length)return; const b=tmSec(F,t,open); els.forEach(el=>tmMove(el,b))});
  const mw=byKey.get("mapwat"); if(mw){const b=tmSec(Y,"Waters",true); tmMove(mw,b)}
  const lb=tmSec(Y,"Show on the map",true);
  lb.insertAdjacentHTML("beforeend",'<div class="tmpre"><button type="button" class="mini" data-p="all">Everything</button><button type="button" class="mini" data-p="none">Nothing</button></div>');
  lb.querySelectorAll(".tmpre button").forEach(bt=>bt.onclick=()=>{const on=bt.dataset.p==="all"; TML.forEach(id=>{const e=document.getElementById(id); if(e&&id!=="upsolo")e.checked=on});
    const u=document.getElementById("upsolo"); if(u)u.checked=false; if(on){const s=document.getElementById("showsat"); if(s)s.checked=false}
    LIMIT=100; render(); try{window.__urlWrite&&__urlWrite()}catch(e){}});
  TML.forEach(id=>{const el=byKey.get(id); if(el)tmMove(el,lb)});
  // "Show houses near bike trails" reads as "Houses near bike trails" in a list of switches; put the words back on close
  TM.texts=[]; lb.querySelectorAll("label.toggle").forEach(l=>{const t=[...l.childNodes].find(n=>n.nodeType===3&&/^\s*Show (the )?/.test(n.nodeValue));
    if(t){TM.texts.push([t,t.nodeValue]); const v=t.nodeValue.replace(/^(\s*)Show (the )?/,"$1"); t.nodeValue=v.replace(/^(\s*)(\w)/,(m,a,b)=>a+b.toUpperCase())}});
  const gb=K.querySelector(".geobar"); if(gb){const b=tmSec(Y,"Map detail",false); tmMove(gb,b)}
  if(MAPV.bases){const b=tmSec(Y,"Base map",false); const d=document.createElement("div"); d.className="tmbase"; b.appendChild(d); TM.baseBox=d; tmBases()}
  tmDot()}
function tmBases(){const d=TM.baseBox; if(!d||!MAPV.bases)return; const cur=GEO.baseName||(GEO.tiles?"Streets":"Plain map");
  d.innerHTML=Object.keys(MAPV.bases).map(n=>`<button type="button" class="mini${n===cur?" on":""}" data-b="${esc(n)}">${esc(n)}</button>`).join("");
  d.querySelectorAll("button").forEach(b=>b.onclick=()=>{MAPV.setBase(b.dataset.b); tmBases()})}
/* a dot on Filters when any filter differs from its default */
function tmDot(){const F=document.getElementById("mxfilt"), b=document.getElementById("mxf"); if(!F||!b)return;
  const changed=[...F.querySelectorAll("select,input")].some(e=>e.offsetParent!==null&&(e.tagName==="SELECT"?e.selectedIndex!==[...e.options].findIndex(o=>o.defaultSelected)&&!(e.selectedIndex===0&&![...e.options].some(o=>o.defaultSelected)):e.type==="checkbox"?e.checked!==e.defaultChecked:e.type==="search"?!!e.value:false));
  b.classList.toggle("dot",changed)}
document.addEventListener("input",e=>{if(TM.on&&e.target.closest&&e.target.closest("#mxfilt"))tmDot()},true);
(function(){const _set=mapMaxSet;
  mapMaxSet=function(on){
    // on a touch screen the map stays full screen when the browser drops its own full screen (an app switch, a swipe):
    // only Close, a tab button or Escape close it
    if(!on&&TM.on&&!TM.closing)return;
    if(on&&!MAPMAX.on&&TOUCHUI()){TM.on=true; document.documentElement.classList.add("tmmap"); tmBuild()}
    _set(on);
    if(!on&&TM.on){const how=TM.closing; TM.on=false; TM.closing=null; tmPanel(null); document.documentElement.classList.remove("tmmap"); tmRestore(); TM.baseBox=null; (TM.texts||[]).forEach(([t,v])=>t.nodeValue=v); TM.texts=[];
      document.querySelectorAll("#mxfilt .tmsec,#mxlay .tmsec").forEach(s=>s.remove());
      if(how==="close")setTimeout(()=>{if(mode==="map")setMode(TM.prev&&TM.prev!=="map"?TM.prev:"property")},0)}};
  const _p=mxPanel; mxPanel=function(which){if(TM.on)tmPanel(which); else _p(which)};
})();
document.getElementById("mxx").addEventListener("click",()=>{if(TM.on)TM.closing="close"},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&TM.on){const w=document.getElementById("mapwrap"); if(!w.classList.contains("filt")&&!w.classList.contains("lay")&&!w.classList.contains("leg"))TM.closing="key"}},true);
document.getElementById("mxly").onclick=()=>tmPanel("lay");
/* the tab you came from, so Close goes back there; on a touch screen the Map tab opens full screen */
document.querySelectorAll('.tabs [id^="t-"]').forEach(b=>b.addEventListener("click",()=>{if(TM.on)TM.closing="tab"; if(b.id!=="t-map"&&!MAPMAX.on)TM.prev=b.id.slice(2)},true));
TM.prev=mode!=="map"?mode:null;
(function(){const _sm=setMode; setMode=function(m){if(m==="map"&&mode!=="map")TM.prev=mode; return _sm.apply(this,arguments)}})();
document.getElementById("t-map").addEventListener("click",()=>{if(TOUCHUI())setTimeout(()=>{if(!MAPMAX.on)mapMaxSet(true)},0)});
function tmMapReady(m){if(TM.ready)return; TM.ready=true; m.on("click",()=>{if(TM.on)tmPanel(null)}); if(TM.on&&MAPV.bases&&!TM.baseBox){const Y=document.getElementById("mxlay"); const b=tmSec(Y,"Base map",false); const d=document.createElement("div"); d.className="tmbase"; b.appendChild(d); TM.baseBox=d; tmBases()}}
setTimeout(function tmWait(){if(MAPV.map)tmMapReady(MAPV.map); else setTimeout(tmWait,500)},500);
if(TOUCHUI()&&mode==="map")setTimeout(()=>{if(!MAPMAX.on&&mode==="map"){const arm=mxArm; mxArm=function(){}; try{mapMaxSet(true)}finally{mxArm=arm}}},60);
