/* ---------- oceanfront tab ---------- */
const ocFt=kd=>Math.round(OC.k/kd*3.28084);
function ocFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, ty=document.getElementById("octype").value,
    pmax=+document.getElementById("ocprice").value, nw=document.getElementById("newonly").checked;
  const Ls=OC.L.filter(x=>(!s||x[9]===s)&&(!ty||x[2]===ty)&&x[1]<=pmax&&(!nw||x[14])&&
    (!q||(x[7]+" "+x[8]+" "+(NAMES[x[9]]||"")).toLowerCase().includes(q)||x[9].toLowerCase()===q));
  return {s,nw,Ls}}
function ocItem(x){
  const [pi,price,ty,beds,baths,sqft,ac,addr,city,st,dom,dist,path,first,isNew,lat,lon,yr]=x, kd=OC.P[pi][1];
  const facts=[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,baths!=null&&ty!=="l"?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small><span class="ocsub"><span class="tt oc">Oceanfront</span>${dist} m from the coastline · water about ${ocFt(kd)} ft clear (satellite)</span></span><span><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
function renderOC(){
  const F=ocFilter(), byS=new Map();
  F.Ls.forEach(x=>{if(!byS.has(x[9]))byS.set(x[9],[]);byS.get(x[9]).push(x)});
  let html="";
  keys.forEach(k=>{const L=byS.get(k); if(!L)return;
    const nn=L.filter(x=>x[14]).length, km=OC.km[k]||0, kmall=OC.kmall[k]||0;
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${L.length} listing${L.length===1?"":"s"} · ${km} of ${kmall} km of open coast clear${nn&&!F.nw?` · ${nn} new`:""}</span></div><ol>`;
    const byT=new Map(); L.forEach(x=>{const t=x[8]||"";if(!byT.has(t))byT.set(t,[]);byT.get(t).push(x)});
    [...byT.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).forEach(([t,T])=>{
      const kds=T.map(x=>OC.P[x[0]][1]), zn=T.filter(x=>x[14]).length;
      html+=`<li class="row"><span class="rk oc">${T.length}</span><div class="nm">${esc(t||"Unnamed place")}<small>Water about ${ocFt(Math.max(...kds))}${Math.max(...kds)!==Math.min(...kds)?"–"+ocFt(Math.min(...kds)):""} ft clear · ${T.filter(x=>x[2]==="h").length} house${T.filter(x=>x[2]==="h").length===1?"":"s"}, ${T.filter(x=>x[2]==="l").length} land</small></div><span></span>
      <details class="lst"${F.nw||F.s?" open":""}><summary>${T.length} oceanfront listing${T.length===1?"":"s"} ${zn?`<span class="cnt new">${zn} new</span>`:""}</summary><ul class="lsts">${T.sort((a,b)=>a[1]-b[1]).map(ocItem).join("")}</ul></details></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.nw?"No new oceanfront listings match.":"No oceanfront listings on clear open coast match those filters."}</p>`;
}
function ocPopup(x){
  const [pi,price,ty,beds,baths,sqft,ac,addr,city,st,dom,dist,path,first,isNew,lat,lon,yr]=x, kd=OC.P[pi][1];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null].filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water"><b>Oceanfront</b> · ${dist} m from the coastline · water about ${ocFt(kd)} ft clear (satellite)</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a><a class="alt" href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a></div>`;
}

