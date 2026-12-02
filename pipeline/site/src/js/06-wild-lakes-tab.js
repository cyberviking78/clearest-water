/* ---------- wild lakes tab ---------- */
const mlName=k=>k[0]?k[0].replace(/\bLk\b/g,"Lake").replace(/\bLks\b/g,"Lakes"):"Unnamed lake";
function mlFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, how=document.getElementById("mlelev").value, nm=document.getElementById("mlnamed").value,
    ty=document.getElementById("mltype").value, pmax=+document.getElementById("mlprice").value, nw=document.getElementById("newonly").checked, nr=document.getElementById("mlnear").checked;
  const Ls=ML.L.filter(x=>{const k=ML.K[x[0]];return (nr||x[18]===0)&&(!s||k[1]===s)&&(how!=="colour"&&how!=="shore"||k[10]===how)&&(!nm||(nm==="n"?!!k[0]:!k[0]))&&(!ty||x[2]===ty)&&x[1]<=pmax&&(!nw||x[14])&&
    (!q||(mlName(k)+" "+x[7]+" "+x[8]+" "+(NAMES[k[1]]||"")).toLowerCase().includes(q)||k[1].toLowerCase()===q)});
  return {s,nw,Ls}}
function mlItem(x){
  const [ki,price,ty,beds,baths,sqft,ac,addr,city,st,dom,dist,path,first,isNew,lat,lon,yr]=x;
  const facts=[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,baths!=null&&ty!=="l"?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small></span><span>${x[18]===0?`<span class="tier on" title="The listing's map point is ${dist} m from the shore; the lot reaches it">On the lake</span>`:`<span class="tier near" title="The listing's map point is ${dist} m from the shore">Near the lake · ${dist} m</span>`} <a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a></span></li>`}
function renderML(){
  const F=mlFilter(), byS=new Map();
  F.Ls.forEach(x=>{const k=ML.K[x[0]][1];if(!byS.has(k))byS.set(k,new Map());const m=byS.get(k);if(!m.has(x[0]))m.set(x[0],[]);m.get(x[0]).push(x)});
  let html="";
  keys.forEach(st=>{const m=byS.get(st); if(!m)return;
    const tot=[...m.values()].reduce((a,L)=>a+L.length,0), nn=[...m.values()].reduce((a,L)=>a+L.filter(x=>x[14]).length,0);
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[st]||st)}<span class="ab">${st}</span></h2><span class="count">${tot} listing${tot===1?"":"s"} · ${m.size} lake${m.size===1?"":"s"}${nn&&!F.nw?` · ${nn} new`:""}</span></div><ol>`;
    [...m.entries()].sort((a,b)=>ML.K[b[0]][3]-ML.K[a[0]][3]).forEach(([ki,L])=>{const k=ML.K[ki], nnl=L.filter(x=>x[14]).length, z=k[2]>500?13:k[2]>60?15:17;
      html+=`<li class="row"><span class="rk ml">${k[3].toLocaleString()}<br><small>ft</small></span><div class="nm">${esc(mlName(k))}<small>${k[0]?"":'<span class="tt ml">No name on the map</span>'}${k[2]>=10?Math.round(k[2]).toLocaleString():k[2]} acres · ${k[3].toLocaleString()} ft${k[7]?` · <b>${k[7]} ft clear</b> (measured)`:""}${k[8]?` · <b>blue water</b> from satellite (${k[8]} nm)`:k[9]!=null?` · <b>wild shore</b>, ${k[9]}% forest or wild land`:""} · near ${esc(L[0][8])}</small></div><span></span>
        <details class="lst"${F.nw||(F.s&&m.size<=6)?" open":""}><summary>${L.length} listing${L.length===1?"":"s"}${L.some(x=>x[18])?` · ${L.filter(x=>x[18]===0).length} on the shore`:" on the shore"} ${nnl?`<span class="cnt new">${nnl} new</span>`:""}</summary><ul class="lsts">${L.sort((a,b)=>a[18]-b[18]||a[1]-b[1]).map(mlItem).join("")}</ul></details>
        <div class="links"><a href="${satUrl(k[4],k[5],z)}" target="_blank" rel="noopener">Satellite view of the water</a><a class="alt" href="https://www.openstreetmap.org/?mlat=${k[4]}&mlon=${k[5]}#map=${z}/${k[4]}/${k[5]}" target="_blank" rel="noopener">Map</a></div></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.nw?"No new listings match.":"No mountain-lake listings match those filters."}</p>`;
}
function mlPopup(x){
  const [ki,price,ty,beds,baths,sqft,ac,addr,city,st,dom,dist,path,first,isNew,lat,lon]=x, k=ML.K[ki];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null].filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water">On <b>${esc(mlName(k))}</b> · ${k[3].toLocaleString()} ft · ${k[2]>=10?Math.round(k[2]):k[2]} acres${k[7]?` · ${k[7]} ft clear (measured)`:""}${k[8]?` · blue water from satellite`:k[9]!=null?` · wild shore (${k[9]}%)`:""}</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a><a class="alt" href="${satUrl(k[4],k[5],k[2]>500?13:k[2]>60?15:17)}" target="_blank" rel="noopener">Satellite</a></div>`;
}


