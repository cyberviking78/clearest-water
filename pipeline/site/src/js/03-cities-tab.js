/* ---------- cities tab ---------- */
const CTW={}; CT.W.forEach(w=>{CTW[w[4]]=[w[1],w[2],w[3]]}); CT.L.forEach(x=>{if(x[19])CTW[x[12]]=[x[1],x[11],x[13]]});
const ctCity=ci=>{const c=CT.cities[ci];return c?`${c[0]}, ${c[1]}`:""};
const ctZ=(addr,city,st)=>"https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
const ctWaterTier=t=>t==="on"?"on the water":t==="near"?"near the water · MLS waterfront":"springhead";
function ctTrailTxt(ti,seg,dist){const t=TR.trails[ti]; if(!t)return esc(seg||"");
  const net=wtGood(t[0])?t[0]:(t[1].find(wtGood)||null), sg=wtGood(seg)?seg:(net||"an unnamed trail");
  const kinds=trTags(t).map(k=>TTN[k].toLowerCase()).join(", ");
  return `${wtDist(dist)} to ${esc(sg)} · ${net&&net!==sg?esc(net)+" network, ":""}${miTxt(t[2])} mi${kinds?" · "+kinds:""}`}
function ctFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, ty=document.getElementById("trtype").value,
    dmax=+document.getElementById("trdist").value, pmax=+document.getElementById("trprice").value, nw=document.getElementById("newonly").checked,
    both=document.getElementById("ctboth").checked;
  const tOK=ti=>!ty||(TR.trails[ti]&&trTags(TR.trails[ti]).includes(ty));
  const qOK=(ci,extra)=>{if(!q)return true;const c=CT.cities[ci];return (c[0]+" "+NAMES[c[1]]+" "+extra).toLowerCase().includes(q)||c[1].toLowerCase()===q};
  const Ls=CT.L.filter(x=>(!s||CT.cities[x[0]][1]===s||x[9]===s)&&x[11]<=dmax&&x[2]<=pmax&&(!nw||x[15])&&(!both||x[19])&&tOK(x[1])&&qOK(x[0],x[7]+" "+x[8]+" "+x[13]+" "+(TR.trails[x[1]]||[""])[0]));
  const Ws=CT.W.filter(w=>(!s||CT.cities[w[0]][1]===s)&&w[7]<=pmax&&(!nw||w[17])&&tOK(w[1])&&qOK(w[0],w[13]+" "+w[14]+" "+w[5]+" "+w[3]));
  return {q,s,both,Ls,Ws}}
function ctItem(x){
  const [ci,ti,price,beds,baths,sqft,ac,addr,city,st,dom,dist,path,seg,first,isNew,lat,lon,yr,wat,wt]=x;
  const facts=[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null,yr?"built "+yr:null];
  const seen=first&&first!==CT.date?` · on our list since ${fmtD(first)}`:"";
  return `<li class="${wat?"both":""}${isNew?" is-new":""}"><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}${seen}</small></span><span><span class="tier tr" title="Straight-line distance from the house's map point">${dist} m to ${esc(wtGood(seg)?seg:"the trail")}</span> <a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${ctZ(addr,city,st)}" target="_blank" rel="noopener">Zillow</a></span>${wat?`<div class="xtra"><span><span class="tt wat">On the water</span>${esc(wat)} · ${ctWaterTier(wt)}</span><span><span class="tt">Bike trail</span>${ctTrailTxt(ti,seg,dist)}</span></div>`:""}</li>`}
function ctWItem(w){
  const [ci,ti,dist,seg,path,wat,wt,price,ty,beds,baths,sqft,ac,addr,city,st,dom,isNew]=w;
  const facts=ty==="h"?[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null]:["Land",ac?ac+" ac":null];
  return `<li class="both${isNew?" is-new":""}"><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small></span><span><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${ctZ(addr,city,st)}" target="_blank" rel="noopener">Zillow</a></span><div class="xtra"><span><span class="tt wat">On the water</span>${esc(wat)} · ${ctWaterTier(wt)}</span><span><span class="tt">Bike trail</span>${ctTrailTxt(ti,seg,dist)}</span></div></li>`}
function renderCities(){
  const F=ctFilter(); let html="";
  const BH=F.Ls.filter(x=>x[19]), seenP=new Set(BH.map(x=>x[12])), BW=F.Ws.filter(w=>!seenP.has(w[4]));
  const nb=BH.length+BW.length;
  if(nb){
    const byC=new Map(); BH.forEach(x=>{if(!byC.has(x[0]))byC.set(x[0],{h:[],w:[]});byC.get(x[0]).h.push(x)}); BW.forEach(w=>{if(!byC.has(w[0]))byC.set(w[0],{h:[],w:[]});byC.get(w[0]).w.push(w)});
    html+=`<article class="state both"><div class="shead"><h2>Water and trail access</h2><span class="count">${nb} listing${nb===1?"":"s"} · ${byC.size} cit${byC.size===1?"y":"ies"}</span></div><ol>`;
    [...byC.entries()].sort((a,b)=>CT.cities[b[0]][2]-CT.cities[a[0]][2]).forEach(([ci,g])=>{
      html+=`<li class="row"><span class="rk ct">${g.h.length+g.w.length}</span><div class="nm">${esc(ctCity(ci))}<small>${CT.cities[ci][2].toLocaleString()} people</small></div><span></span><ul class="lsts" style="grid-column:2/-1">${[...g.h.sort((a,b)=>a[11]-b[11]).map(ctItem),...g.w.sort((a,b)=>a[2]-b[2]).map(ctWItem)].join("")}</ul></li>`});
    html+="</ol></article>";
  }
  if(!F.both){
    const byC=new Map(); F.Ls.forEach(x=>{if(!byC.has(x[0]))byC.set(x[0],new Map());const m=byC.get(x[0]);if(!m.has(x[1]))m.set(x[1],[]);m.get(x[1]).push(x)});
    [...byC.entries()].sort((a,b)=>[...b[1].values()].reduce((s,L)=>s+L.length,0)-[...a[1].values()].reduce((s,L)=>s+L.length,0)).forEach(([ci,m])=>{
      const c=CT.cities[ci], tot=[...m.values()].reduce((a,L)=>a+L.length,0), nn=[...m.values()].reduce((a,L)=>a+L.filter(x=>x[15]).length,0), nw=[...m.values()].reduce((a,L)=>a+L.filter(x=>x[19]).length,0);
      html+=`<article class="state"><div class="shead"><h2>${esc(c[0])}<span class="ab">${c[1]}</span></h2><span class="count">${tot} house${tot===1?"":"s"} · ${m.size} trail${m.size===1?"":"s"}${nw?` · ${nw} on the water`:""}${nn&&!document.getElementById("newonly").checked?` · ${nn} new`:""}</span></div><ol>`;
      [...m.entries()].sort((a,b)=>b[1].length-a[1].length).forEach(([ti,L])=>{const t=TR.trails[ti]||["Trail",[],0,null,"u","",{},[],[0,0,0,0]];
        const tags=trTags(t).map(k=>`<span class="tt">${TTN[k]}</span>`).join(""), nm=wtGood(t[0])?t[0]:(t[1].find(wtGood)||"Unnamed trail network");
        const n2=L.filter(x=>x[15]).length;
        html+=`<li class="row"><span class="rk tr">${miTxt(t[2])} mi</span><div class="nm">${esc(nm)}<small>${tags}${miTxt(t[2])} mi of trail${t[3]?` · ${miTxt(t[3])} mi end to end`:""}${t[1].filter(wtGood).length?` · also ${t[1].filter(wtGood).slice(0,3).map(esc).join(", ")}`:""}</small></div><span></span>
          <details class="lst"${document.getElementById("newonly").checked||(F.s&&m.size<=2)?" open":""}><summary>${L.length} house${L.length===1?"":"s"} ${n2?`<span class="cnt new">${n2} new</span>`:""}</summary><ul class="lsts">${L.sort((a,b)=>a[11]-b[11]).map(ctItem).join("")}</ul></details>
          <div class="links"><a href="${trMapUrl(t[8])}" target="_blank" rel="noopener">Trail map (CyclOSM)</a></div></li>`});
      html+="</ol></article>"});
  }
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.both?"No city listings with both water and trail access match those filters.":"No city houses near a trail match those filters."}</p>`;
}
function ctPopup(x){
  const [ci,ti,price,beds,baths,sqft,ac,addr,city,st,dom,dist,path,seg,first,isNew,lat,lon,yr,wat,wt]=x;
  const size=[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null];
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${size.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water"><span class="tt ct">City</span>${esc(ctCity(ci))}</div>
    <div class="pp-water"><span class="tt">Bike trail</span>${ctTrailTxt(ti,seg,dist)}</div>
    ${wat?`<div class="pp-water"><span class="tt wat">On the water</span>${esc(wat)}</div>`:""}
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${ctZ(addr,city,st)}" target="_blank" rel="noopener">Find on Zillow</a></div>`;
}


