/* ---------- listing details on every tab, and the Landscape tab (pipeline/land) ---------- */
let DX=null, DXO=null;
const DXCDN="https://ssl.cdn-redfin.com/photo/";
const DXT={LS:12,SH:12,TR:11,CT:12,OG:12,RF:13,ML:12,OC:12,UP:13,DS:12};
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
const DXA=()=>({SH,TR,CT,OG,RF,ML,OC,UP,DS});
function mfApply(){if(!DX)return; const on=document.getElementById("hidemf").checked, off=!!(document.getElementById("hideflood")||{}).checked, wa=!!(document.getElementById("wacc")||{}).value, A=DXA(); DXO=DXO||{};
  /* each table's full list is kept the first time it's filtered, and again if the table is replaced (the web copy loads tables later) */
  const keep=(pi,n)=>x=>{const p=pidOf(x[pi]), d=dxRec(p), g=DX.G&&DX.G[p]; return !(on&&d&&d[5]===1)&&!(off&&g&&g[0]>=4)&&wfKeep(n,p)};
  let r=DXO.LS; if(!r||r.obj!==LS){r=DXO.LS={obj:LS,G:{},F:{}}}
  Object.keys(LS).forEach(k=>{if(LS[k]!==r.F[k])r.G[k]=LS[k]; r.F[k]=LS[k]=(on||off||wa)?r.G[k].filter(keep(12,"LS")):r.G[k]});
  Object.keys(A).forEach(n=>{const o=A[n]; if(!o||!Array.isArray(o.L))return; let q=DXO[n]; if(!q||q.obj!==o||o.L!==q.F){q=DXO[n]={obj:o,L:o.L}} q.F=o.L=(on||off||wa)?q.L.filter(keep(DXT[n],n)):q.L});
  ALLL=null}
document.getElementById("hidemf").addEventListener("input",()=>{try{localStorage.setItem("secchi-hidemf",document.getElementById("hidemf").checked?"1":"")}catch(e){} mfApply(); LIMIT=100; render()});
try{document.getElementById("hidemf").checked=!!localStorage.getItem("secchi-hidemf")}catch(e){}
document.addEventListener("toggle",e=>{if(DX&&e.target.open&&e.target.tagName==="DETAILS")dxDecorate(e.target)},true);
let dxPend=false;
new MutationObserver(()=>{if(DX&&!dxPend){dxPend=true;requestAnimationFrame(()=>{dxPend=false;dxDecorate(document.getElementById("list"))})}}).observe(document.getElementById("list"),{childList:true,subtree:true});
function dxLoad(){if(typeof fetch!=="function")return;
  fetch("details.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{DX=d; if(document.getElementById("hidemf").checked||document.getElementById("hideflood").checked||(document.getElementById("wacc")||{}).value){mfApply(); render()}
    else{dxDecorate(document.getElementById("list")); if(mode==="land"||mode==="explore"||mode==="vw"){if(mode==="vw")vwFacts(); render()}}}).catch(()=>{})}
setTimeout(dxLoad,300);
/* Landscape tab */
const LANDF={creek:["creek","creek-h","over","creek-d"],over:["creek-h","over"],falls:["falls","falls-d"],spring:["spring","spring-d"],rock:["rock","boulders","rock-d","bluff-d","hill-d"],relief:["relief"],design:["fl-d","ct-d","ar-d","gl-d","st-d"]};
const TABN={LS:"Property",SH:"Springheads",TR:"Trails",CT:"Cities",OG:"Old Growth",RF:"Rainforest",ML:"Wild Lakes",OC:"Oceanfront",UP:"Upscale",DS:"Dark Sky"};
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
    <div class="lpr">${price?money(price):""}${newB(isNew)}</div>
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
  return `<div class="pp-price">${price?money(price):""}${newB(x[21])} <span class="tt land">Landscape ${sc}</span></div>
    <div class="pp-sub">${landFacts(x)}</div><div>${esc(addr)}, ${esc(city)}, ${esc(st||"")}</div>
    <div class="pp-water">${F.slice().sort((a,b)=>b[1]-a[1]).slice(0,4).map(f=>esc(f[2][0].toUpperCase()+f[2].slice(1))).join("<br>")}</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(x[1])}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${satUrl(x[2],x[3],18)}" target="_blank" rel="noopener">Satellite</a><a class="alt" href="https://www.google.com/maps/search/?api=1&query=${x[2]},${x[3]}" target="_blank" rel="noopener">Google Maps</a></div>`}


