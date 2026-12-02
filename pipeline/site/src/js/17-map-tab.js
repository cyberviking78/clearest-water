/* ---------- map tab ---------- */
const MAPV={map:null,base:null,counties:null,cluster:null,waters:null,topo:null,ready:false,fitted:false};
const tok=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const STBOX={};
function waterIndex(){
  const W={};
  Object.keys(PR).forEach(k=>PR[k].forEach((r,wi)=>{(W[k]=W[k]||{})[wi]={n:r[1],t:r[0]==="l"?"lake":r[0]==="g"?"gl":"river",st:k,rank:r[2],v:r[3]}}));
  FSD.springs.forEach((r,i)=>{(W[r[17]]=W[r[17]]||{})[r[0]]={n:r[1],t:"spring",st:r[16],rank:i+1,fr:r}});
  (typeof FSB!=="undefined"?FSB:[]).forEach(r=>{(W[r[17]]=W[r[17]]||{})[r[0]]={n:r[1],t:"spring",st:r[16],rank:0,fsb:1,fr:r}});
  FSD.rivers.forEach((r,i)=>{(W[r[14]]=W[r[14]]||{})[r[0]]={n:r[1],t:"spring-fed river",st:r[13],rank:i+1}});
  return W;
}
let WIDX=null, ALLL=null;
function allListings(){
  if(ALLL)return ALLL;
  WIDX=waterIndex(); const byPath=new Map();
  Object.keys(LS).forEach(g=>LS[g].forEach(x=>{
    if(x[16]==null||x[17]==null)return;
    const w=(WIDX[g]||{})[x[0]]; if(!w)return;
    const cur=byPath.get(x[12]);
    if(!cur)byPath.set(x[12],{x,waters:[{...w,tier:x[1],dist:x[11]}],st:w.st});
    else{cur.waters.push({...w,tier:x[1],dist:x[11]}); if(x[1]<cur.x[1])cur.x=x;}
  }));
  ALLL=[...byPath.values()];
  ALLL.forEach(o=>{const b=STBOX[o.st]=STBOX[o.st]||[90,180,-90,-180];b[0]=Math.min(b[0],o.x[16]);b[1]=Math.min(b[1],o.x[17]);b[2]=Math.max(b[2],o.x[16]);b[3]=Math.max(b[3],o.x[17])});
  return ALLL;
}
function popupHtml(o){
  const x=o.x, [wi,t,price,ty,beds,baths,sqft,ac,addr,city,dom,dist,path,flag,first,isNew]=x;
  const size=ty==="h"?[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null]:["Land",ac?ac+" ac":null];
  const ws=o.waters.map(w=>`${w.tier===0?"On":"Near"} <b>${esc(w.n)}</b> <span class="pp-sub">(${w.t==="gl"?"Great Lakes shoreline in "+esc(NAMES[w.st]):`${w.rank?`#${w.rank} `:w.fsb?"clear blue ":/satellite/.test(w.v||"")?`clear by satellite (${esc(w.v.replace(" by satellite",""))}) `:"clear, unmeasured "}${w.t}${w.t==="lake"||w.t==="river"?" in "+esc(NAMES[w.st]):""}`}${w.dist!=null?`, ${w.dist} m from shore`:""}${w.fr?fsiWord(fsiRow(w.fr)):""}${w.t==="lake"||w.t==="river"?wAge(w.st,w.t,w.n):""})</span>${w.t==="lake"&&!/satellite/.test(w.v||"")?cyChip(w.st,w.n):""}`).join("<br>");
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${o.st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${size.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${o.st}</div>
    <div class="pp-water">${ws}${t===0&&!flag?'<br><span class="pp-sub">Not marked waterfront by the agent; confirm frontage.</span>':""}</div>
    ${o.waters.filter(w=>w.t==="spring"&&w.fr&&x[16]!=null).slice(0,1).map(w=>{const v=springLL(w.fr);return `<div class="pp-gm">${pairLink(v[0],v[1],x[16],x[17],w.n,addr)}</div>`}).join("")}
    ${wtPop(path)}<div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a></div>`;
}
function shPopup(x){
  const hd=SH.heads[x[0]], [hi,t,price,ty,beds,baths,sqft,ac,addr,city,dom,gap,path]=x;
  const size=ty==="h"?[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null]:["Land",ac?ac+" ac":null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${hd[1]}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${x[15]?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${size.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${hd[1]}</div>
    <div class="pp-water">${SHT[t][1]}: <b>${esc(hd[0])}</b> <span class="pp-sub">(magnitude ${hd[3]}${hd[4]!=null?`, ${cfs(hd[4])} cfs`:""}${hd[5]?`, measured ${hd[5]}`:""})</span>${x[19]&&x[19].length?`<br><span class="pp-sub">${x[19].length} permit${x[19].length>1?"s":""} or water right${x[19].length>1?"s":""} near the vent</span>`:""}</div>${fsiPop(fsiHead(hd))}${hd[8]!=null?`<div class="pp-gm">${gmLink(hd[8],hd[9],"Vent:")}<br>${pairLink(hd[8],hd[9],x[16],x[17],hd[0],addr)}</div>`:""}
    ${wtPop(path)}<div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a></div>`;
}
// state outlines: their own layer above any basemap
function stLineStyle(){const b=GEO.tiles?(GEO.baseName||"Streets"):"";
  if(b==="Satellite")return {color:"#ffffff",weight:2,opacity:.9,fill:false};
  if(b)return {color:"#2a2e4a",weight:2.4,opacity:.8,fill:false};
  return {color:tok("--map-state"),weight:1.4,opacity:1,fill:false}}
function styleStates(){if(MAPV.stl)MAPV.stl.setStyle(stLineStyle())}
function styleBase(){
  if(!MAPV.base)return;
  MAPV.base.setStyle({color:tok("--map-line"),weight:1,fillColor:tok("--map-land"),fillOpacity:1});
  if(MAPV.counties)MAPV.counties.setStyle({color:tok("--map-line"),weight:.5,opacity:.8,fill:false});
  styleStates();
}

