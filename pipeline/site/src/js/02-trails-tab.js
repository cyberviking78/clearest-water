/* ---------- trails tab ---------- */
const TTN={g:"Gravel",m:"Mountain bike",p:"Paved path",u:"Surface not recorded"};
const trTags=t=>{const tg=t[5]||"";return tg?tg.split(""):[t[4]]};
const miTxt=n=>n>=100?Math.round(n).toLocaleString():n.toFixed(1).replace(/\.0$/,"");
function surfTxt(sh){const W={p:"paved",g:"gravel or crushed stone",m:"dirt singletrack",u:"surface not recorded"};
  return Object.entries(sh).sort((a,b)=>b[1]-a[1]).filter(([k,v])=>v>=.03).map(([k,v])=>`${Math.round(v*100)}% ${W[k]}`).join(" · ")}
function trMapUrl(b){const lat=(b[1]+b[3])/2, lon=(b[0]+b[2])/2, span=Math.max(b[2]-b[0],(b[3]-b[1])*1.3);
  const z=Math.max(8,Math.min(15,Math.round(Math.log2(360/Math.max(span,.005)))));
  return `https://www.openstreetmap.org/#map=${z}/${lat.toFixed(4)}/${lon.toFixed(4)}&layers=Y`}
function trFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, ty=document.getElementById("trtype").value,
    dmax=+document.getElementById("trdist").value, pmax=+document.getElementById("trprice").value, nw=document.getElementById("newonly").checked;
  const tOK=t=>!ty||trTags(t).includes(ty);
  const tQ=t=>!q||(t[0]+" "+t[1].join(" ")+" "+t[7].map(k=>NAMES[k]||k).join(" ")).toLowerCase().includes(q)||t[7].some(k=>k.toLowerCase()===q);
  const Ls=TR.L.filter(x=>{const t=TR.trails[x[0]];return (!s||x[8]===s)&&x[10]<=dmax&&x[1]<=pmax&&(!nw||x[14])&&(!document.getElementById("trwat").checked||WT.t[x[11]])&&tOK(t)&&(tQ(t)||(x[6]+" "+x[7]+" "+x[12]).toLowerCase().includes(q))});
  return {q,s,ty,nw,tOK,tQ,Ls}}
function trItem(x){
  const [ti,price,beds,baths,sqft,ac,addr,city,st,dom,dist,path,seg,first,isNew,lat,lon,yr]=x;
  const facts=[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  const seen=first&&first!==TR.date?` · on our list since ${fmtD(first)}`:"";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}${seen}</small></span><span><span class="tier tr" title="Straight-line distance from the house's map point">${dist} m to ${esc(seg)}</span> <a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a></span>${WT.t[path]?`<div class="xtra"><span><span class="tt wat">Also on the water</span>${esc(WT.t[path][0])}</span></div>`:""}</li>`}
function trailRow(ti,L,open){const t=TR.trails[ti], [n,also,mi,rmi,typ,tg,sh,sts,bb]=t;
  const tags=trTags(t).map(k=>`<span class="tt">${TTN[k]}</span>`).join("");
  const len=`${miTxt(mi)} mi of trail`+(rmi?` · ${miTxt(rmi)} mi end to end (${miTxt(rmi*2)} out and back)`:"");
  const nn=L?L.filter(x=>x[14]).length:0;
  return `<li class="row"><span class="rk tr">${miTxt(mi)} mi</span><div class="nm">${esc(n)}${sts.map(k=>`<span class="st-tag">${k}</span>`).join("")}<small>${tags}${len}${also.length?` · also ${also.map(esc).join(", ")}`:""}</small><small>${surfTxt(sh)}</small></div><span></span>
    ${L&&L.length?`<details class="lst"${open?" open":""}><summary>${L.length} house${L.length===1?"":"s"} ${nn?`<span class="cnt new">${nn} new</span>`:""}</summary><ul class="lsts">${L.map(trItem).join("")}</ul></details>`:`<div class="none-l">No houses for sale within 400 m right now that match the filters.</div>`}
    <div class="links"><a href="${trMapUrl(bb)}" target="_blank" rel="noopener">Trail map (CyclOSM)</a></div></li>`}
function renderTrails(){
  const F=trFilter(), all=document.getElementById("trall").checked;
  const byS=new Map();
  F.Ls.forEach(x=>{const k=x[8];if(!byS.has(k))byS.set(k,new Map());const m=byS.get(k);if(!m.has(x[0]))m.set(x[0],[]);m.get(x[0]).push(x)});
  let html="";
  keys.forEach(k=>{if(F.s&&F.s!==k)return; const m=byS.get(k)||new Map();
    let extra=[];
    if(all&&(F.s||F.q)){const has=new Set(m.keys());extra=TR.trails.map((t,i)=>[t,i]).filter(([t,i])=>t[7].includes(k)&&!has.has(i)&&F.tOK(t)&&F.tQ(t)).sort((a,b)=>b[0][2]-a[0][2]).map(([t,i])=>i)}
    if(!m.size&&!extra.length)return;
    const tot=[...m.values()].reduce((a,L)=>a+L.length,0), nn=[...m.values()].reduce((a,L)=>a+L.filter(x=>x[14]).length,0);
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${tot} house${tot===1?"":"s"} · ${m.size} trail${m.size===1?"":"s"}${nn&&!F.nw?` · ${nn} new`:""}</span></div><ol>`;
    [...m.entries()].sort((a,b)=>b[1].length-a[1].length||TR.trails[b[0]][2]-TR.trails[a[0]][2]).forEach(([ti,L])=>{html+=trailRow(ti,L.sort((a,b)=>a[10]-b[10]),F.nw||!!F.s&&m.size<=3)});
    extra.slice(0,LIMIT).forEach(ti=>{html+=trailRow(ti,null,false)});
    html+="</ol></article>"});
  if(!F.s&&!F.q&&all)html=`<p class="empty">Pick a state or search for a trail to list trails with no houses for sale.</p>`+html;
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.nw?"No new houses match.":"No houses near a trail match those filters."}</p>`;
}
function trPopup(x){
  const [ti,price,beds,baths,sqft,ac,addr,city,st,dom,dist,path,seg,first,isNew]=x, t=TR.trails[ti];
  const size=[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${size.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water">${dist} m to <b>${esc(seg)}</b> <span class="pp-sub">(${esc(t[0])} network, ${miTxt(t[2])} mi · ${trTags(t).map(k=>TTN[k].toLowerCase()).join(", ")})</span></div>
    ${WT.t[path]?`<div class="pp-water"><span class="tt wat">Also on the water</span>${esc(WT.t[path][0])}</div>`:""}<div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a></div>`;
}


