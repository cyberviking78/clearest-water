/* ---------- Verified Water tab (Dec 12, 2026): only waters whose clarity was measured on site, and only listings with a real claim
   to the water. Waters: lakes with a measured Secchi depth of 20 ft or more, rivers (spring-fed rivers included) with a measured
   median turbidity under 1.5 NTU. Not: lakes estimated by satellite, "known clear" waters with no measurement, the Great Lakes
   shorelines (their clarity is the open lake's), springs (the Springs tab). Listings: every price on the Property tab and the
   Upscale tab ($750k-$1.25M), kept when the parcel map shows frontage (confirmed or likely) or, unless the filter says otherwise,
   when the listing sits on the shore and no parcel check exists yet; a lot the parcel map shows stopping short is left out.
   Built in the page from the existing tables (PR, LS, FSD, UP) and details.json's frontage codes, so it needs no refresh step. */
function vwNum(v){const m=/^([\d.]+)\s*(ft|NTU)$/.exec(String(v==null?"":v).trim()); return m?[+m[1],m[2]]:null}
function vwWater(w){if(!w)return false;
  if(w.t==="lake"){const m=vwNum(w.v); return w.rank!=null&&!!m&&m[1]==="ft"&&m[0]>=20}
  if(w.t==="river"||w.t==="spring-fed river"){if(w.rank==null)return false; if(/^</.test(String(w.v)))return true; const m=vwNum(w.v); return !!m&&m[1]==="NTU"&&m[0]<1.5}
  return false}
let VWK=null;
function vwKeys(){if(VWK)return VWK; if(!WIDX)WIDX=waterIndex(); VWK=new Map();
  Object.keys(WIDX).forEach(g=>Object.entries(WIDX[g]).forEach(([i,w])=>{if(vwWater(w))VWK.set(w.st+"|"+w.n,{g,i:+i,w})})); return VWK}
/* the listing's claim to the water: 3 frontage confirmed, 2 likely, "t" on the shore with no parcel check, 0 left out */
function vwFront(path,tier){const p=pidOf(path), w=wfRec(p), c=w?w[0]:null, f=(document.getElementById("vwfr")||{}).value||"on";
  if(c===1)return 0; if(c===3)return 3; if(c===2)return f==="3"?0:2;
  if(DX&&DX.S&&DX.S[p]&&DX.S[p].ac)return 0;      /* the description says shared or deeded access, not the lot's own frontage */
  return f==="on"&&tier===0?"t":0}
function vwRows(){const K=vwKeys(), out=[], seen=new Set();
  Object.keys(LS).forEach(g=>LS[g].forEach(x=>{const w=(WIDX[g]||{})[x[0]]; if(!vwWater(w))return; const f=vwFront(x[12],x[1]); if(!f)return;
    out.push({x,w,st:w.st,price:x[2],ty:x[3],beds:x[4],baths:x[5],sqft:x[6],ac:x[7],addr:x[8],city:x[9],dom:x[10],dist:x[11],path:x[12],nw:x[15],lat:x[16],lon:x[17],f,up:0})}));
  if(typeof UP!=="undefined"&&UP&&UP.L)UP.L.forEach(x=>{if(x[0]!=="l"&&x[0]!=="r")return; const k=K.get(x[2]+"|"+x[1]); if(!k)return; const f=vwFront(x[13],x[18]===0?0:1); if(!f)return;
    out.push({x,w:k.w,st:x[2],price:x[4],ty:"h",beds:x[5],baths:x[6],sqft:x[7],ac:x[8],addr:x[9],city:x[10],dom:x[11],dist:x[12],path:x[13],nw:x[15],lat:x[16],lon:x[17],f,up:1})});
  return out.filter(o=>{const k=o.w.st+"|"+o.w.n+"|"+o.path; if(seen.has(k))return false; seen.add(k); return true})}
function vwOK(o,F){const k=document.getElementById("vwkind").value, ty=document.getElementById("vwty").value, p=document.getElementById("vwprice").value;
  if(k==="lake"&&o.w.t!=="lake")return false; if(k==="river"&&o.w.t==="lake")return false; if(ty&&o.ty!==ty)return false;
  if(p==="750"&&o.price>750000)return false; if(p==="up"&&o.price<=750000)return false;
  if(F.s&&o.st!==F.s)return false; if(F.nw&&!o.nw)return false;
  if(F.q&&!(o.addr+" "+o.city+" "+o.w.n+" "+(NAMES[o.st]||"")).toLowerCase().includes(F.q)&&o.st.toLowerCase()!==F.q)return false;
  return true}
const VWF={3:["wf3","Frontage ✓"],2:["wf2","Likely frontage"],t:["wf0","On the shore · no parcel map"]};
function vwClar(w){const m=vwNum(w.v); return w.t==="lake"?`${w.v} clear (Secchi)`:m?`${w.v} turbidity`:"below the lab's reporting limit"}
function vwItem(o){
  const size=o.ty==="h"?[o.beds!=null?o.beds+" bd":null,o.baths!=null?o.baths+" ba":null,o.sqft?o.sqft.toLocaleString()+" sq ft":null,o.ac?o.ac+" ac":null]:["Land",o.ac?o.ac+" ac":null];
  const zl="https://www.zillow.com/homes/"+encodeURIComponent(`${o.addr}, ${o.city}, ${o.st}`).replace(/%20/g,"-")+"_rb/", fr=VWF[o.f];
  return `<li${o.nw?' class="is-new"':""}><span class="pr">${money(o.price)}${newB(o.nw)}</span><span class="ad">${esc(o.addr)}, ${esc(o.city)}<small>${size.filter(Boolean).join(" · ")}${o.dom!=null?` · ${o.dom} days listed`:""}</small><span class="dssub">${o.up?'<span class="tt vwup">Upscale</span>':""}${o.f==="t"&&!wfRec(pidOf(o.path))?`<span class="tt vwt" title="The listing's point is on the mapped shore; no parcel map has been checked for this lot yet.">${fr[1]}</span>`:""}</span></span><span><a href="https://www.redfin.com${esc(o.path)}" target="_blank" rel="noopener">Redfin</a> <a href="${zl}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(o.lat,o.lon,18)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
function renderVW(){
  const F={q:document.getElementById("q").value.trim().toLowerCase(), s:sel.value, nw:document.getElementById("newonly").checked};
  const R=vwRows().filter(o=>vwOK(o,F)), byS=new Map();
  R.forEach(o=>{if(!byS.has(o.st))byS.set(o.st,new Map()); const m=byS.get(o.st), k=o.w.n+"|"+o.w.t; if(!m.has(k))m.set(k,{w:o.w,L:[]}); m.get(k).L.push(o)});
  const clar=w=>{const m=vwNum(w.v); return w.t==="lake"?-(m?m[0]:0):100+(m?m[0]:0)};
  let html="";
  keys.forEach(st=>{const m=byS.get(st); if(!m)return; const W=[...m.values()].sort((a,b)=>clar(a.w)-clar(b.w)), n=W.reduce((a,b)=>a+b.L.length,0);
    const nn=W.reduce((a,b)=>a+b.L.filter(o=>o.nw).length,0);
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[st]||st)}<span class="ab">${st}</span></h2><span class="count">${n} listing${n===1?"":"s"} on ${W.length} verified water${W.length===1?"":"s"}${nn&&!F.nw?` · ${nn} new`:""}</span></div><ol>`;
    W.forEach(({w,L})=>{L.sort((a,b)=>(b.f===3)-(a.f===3)||(b.f===2)-(a.f===2)||a.price-b.price);
      const zn=L.filter(o=>o.nw).length, c3=L.filter(o=>o.f===3).length;
      html+=`<li class="row"><span class="rk vw">${w.t==="lake"?"L":"R"}</span><div class="nm">${esc(w.n)}<small>${vwClar(w)} · ${w.t==="spring-fed river"?"spring-fed river":w.t}${w.rank?` · #${w.rank} ${w.t==="spring-fed river"?"of the clearest spring-fed rivers":w.t==="lake"?"clearest lake in "+(NAMES[w.st]||w.st):"clearest river in "+(NAMES[w.st]||w.st)}`:""}${c3?` · ${c3} with frontage confirmed`:""}</small></div><span></span>
        <details class="lst"${F.nw||F.s?" open":""}><summary>${L.length} listing${L.length===1?"":"s"} ${zn?`<span class="cnt new">${zn} new</span>`:""}</summary><ul class="lsts">${L.map(vwItem).join("")}</ul></details></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.nw?"No new listings on the verified waters match.":"No listings on the verified waters match those filters."}</p>`;
}
function vwFacts(){const K=vwKeys(), R=vwRows(), ws=new Set(R.map(o=>o.w.st+"|"+o.w.n)), nl=[...K.values()].filter(k=>k.w.t==="lake").length;
  document.getElementById("facts").innerHTML=`<span class="chip"><b>${K.size}</b> waters with measured clarity: <b>${nl}</b> lakes 20 ft+, <b>${K.size-nl}</b> rivers under 1.5 NTU</span><span class="chip"><b>${ws.size}</b> of them with listings</span><span class="chip"><b>${R.length}</b> listings · <b>${R.filter(o=>o.f===3).length}</b> frontage confirmed · <b>${R.filter(o=>o.up).length}</b> upscale</span><span class="chip"><b>${R.filter(o=>o.nw).length}</b> ${nwSince(typeof RUN!=="undefined"&&RUN?RUN.prev:"")}</span>`}
/* the map: which waters and waterfront listings it plots */
function mapWat(){return (document.getElementById("mapwat")||{}).value||"v"}
function mapWaterOK(w){const m=mapWat(); return m==="a"?true:m==="m"?!/satellite/.test(String(w&&w.v)):vwWater(w)}
function mapListOK(o){const m=mapWat(); if(m==="a")return true; if(m==="m")return o.waters.some(w=>!/satellite/.test(String(w.v)));
  return o.waters.some(w=>w.t==="spring"||(vwWater(w)&&vwFront(o.x[12],w.tier)))}
function mapUpOK(x){if(mapWat()!=="v")return true; if(x[0]!=="l"&&x[0]!=="r")return false; return vwKeys().has(x[2]+"|"+x[1])&&!!vwFront(x[13],x[18]===0?0:1)}
function mapOnlyVerified(){document.getElementById("mapwat").value="v";
  ["showls","showwat","showup"].forEach(id=>{const e=document.getElementById(id); if(e)e.checked=true});
  ["showsat","showtr","showog","showrf","showml","showoc","showland","showds","showct"].forEach(id=>{const e=document.getElementById(id); if(e)e.checked=false});
  try{if(window.__urlWrite)__urlWrite()}catch(e){} const e=document.getElementById("mapwat"); e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true}))}
