/* ---------- rainforest tab ---------- */
const RFK=["Pacific and Appalachian rainforest","Redwood fog belt","Inland cedar-hemlock rainforest","Appalachian cloud forest","Downeast Maine fog coast","Southeast Alaska rainforest"];
function satUrl(lat,lon,z){return `https://www.google.com/maps/@?api=1&map_action=map&center=${lat},${lon}&zoom=${z||16}&basemap=satellite`}
function wildBadges(creek,pond){return (creek!=null?`<span class="wb">${creek?esc(creek)+" on the lot":"Creek on the lot"}</span>`:"")+(pond?`<span class="wb">Pond or lake on the lot · ${pond>=10?Math.round(pond):pond} ac</span>`:"")}
function rfFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, z=document.getElementById("rfzone").value, amin=+document.getElementById("rfac").value,
    wt=document.getElementById("rfwater").value, ty=document.getElementById("rftype").value, pmax=+document.getElementById("rfprice").value, nw=document.getElementById("newonly").checked;
  const Ls=RF.L.filter(x=>(!s||x[9]===s)&&(z===""||x[0]===+z)&&x[6]>=amin&&(!ty||x[2]===ty)&&x[1]<=pmax&&(!nw||x[15])&&
    (!wt||(wt==="c"&&x[21]!=null)||(wt==="p"&&x[22])||(wt==="any"&&(x[21]!=null||x[22])))&&
    (!q||(x[7]+" "+x[8]+" "+(NAMES[x[9]]||"")+" "+RFK[x[0]]+" "+(x[19]!=null&&RF.og[x[19]]?RF.og[x[19]][0]:"")).toLowerCase().includes(q)||x[9].toLowerCase()===q));
  return {s,nw,Ls}}
function rfItem(x){
  const [k,price,ty,beds,baths,sqft,ac,addr,city,st,dom,rain,elev,path,first,isNew,lat,lon,yr,ogi,ogd,creek,pond]=x;
  const facts=[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,baths!=null&&ty!=="l"?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  const clim=[rain!=null?`${rain} in of rain a year`:null, elev!=null?`${elev.toLocaleString()} ft`:null].filter(Boolean).join(" · ");
  const og=ogi!=null&&RF.og[ogi]?`${ogd<=400?"Borders":(ogd/1609.34).toFixed(1)+" mi from"} ${esc(RF.og[ogi][0])} (old growth)`:"";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad"><span class="${ac>=50?"ac50r":""}">${ogAc(ac)} acres</span> · ${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small><span class="rfsub"><span class="tt rf">${RFK[k]}</span>${clim}${og?" · "+og:""}</span>${wildBadges(creek,pond)}</span><span><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(lat,lon)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
function renderRF(){
  const F=rfFilter(), byS=new Map();
  F.Ls.forEach(x=>{if(!byS.has(x[9]))byS.set(x[9],[]);byS.get(x[9]).push(x)});
  let html="";
  keys.forEach(k=>{const L=byS.get(k); if(!L)return;
    const nn=L.filter(x=>x[15]).length, n50=L.filter(x=>x[6]>=50).length;
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${L.length} listing${L.length===1?"":"s"}${n50?` · ${n50} of 50+ acres`:""}${nn&&!F.nw?` · ${nn} new`:""}</span></div><ol>`;
    [...new Set(L.map(x=>x[0]))].sort().forEach(zk=>{const Z=L.filter(x=>x[0]===zk).sort((a,b)=>(b[11]||0)-(a[11]||0)||b[6]-a[6]);
      const z50=Z.filter(x=>x[6]>=50).length, zn=Z.filter(x=>x[15]).length, zc=Z.filter(x=>x[21]!=null).length, zp=Z.filter(x=>x[22]).length, rs=Z.map(x=>x[11]).filter(v=>v!=null);
      html+=`<li class="row"><span class="rk rf">${Z.length}</span><div class="nm">${RFK[zk]}<small>${rs.length?`${Math.min(...rs)}–${Math.max(...rs)} in of rain a year · wettest first`:"Largest first"}${zc?` · ${zc} with a creek`:""}${zp?` · ${zp} with a pond`:""}</small></div><span></span>
      <details class="lst"${F.nw||F.s?" open":""}><summary>${Z.length} listing${Z.length===1?"":"s"} of 25+ acres${z50?` · <b>${z50}</b> of 50+`:""} ${zn?`<span class="cnt new">${zn} new</span>`:""}</summary><ul class="lsts">${Z.map(rfItem).join("")}</ul></details></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.nw?"No new listings match.":"No listings of that size in rainforest country match those filters."}</p>`;
}
function rfPopup(x){
  const [k,price,ty,beds,baths,sqft,ac,addr,city,st,dom,rain,elev,path,first,isNew,lat,lon,yr,ogi,ogd,creek,pond]=x;
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub"><b>${ogAc(ac)} acres</b> · ${[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,sqft?sqft.toLocaleString()+" sq ft":null].filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water"><b>${RFK[k]}</b>${rain!=null?` · ${rain} in of rain`:""}${elev!=null?` · ${elev.toLocaleString()} ft`:""}</div>
    ${ogi!=null&&RF.og[ogi]?`<div class="pp-sub">${ogd<=400?"Borders":(ogd/1609.34).toFixed(1)+" mi from"} ${esc(RF.og[ogi][0])} (old growth)</div>`:""}${wildBadges(creek,pond)}
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a><a class="alt" href="${satUrl(lat,lon)}" target="_blank" rel="noopener">Satellite</a></div>`;
}


