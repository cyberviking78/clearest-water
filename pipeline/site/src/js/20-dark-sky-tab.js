/* ---------- Dark Sky tab (pipeline/sky/run_dark.py): houses of 5+ acres under zone 0-2 skies, rated custom / well built / other.
   DS.L rows: [zone 0-4, price, beds, baths, sqft, acres, addr, city, st, days listed, quality 2/1/0, year built, Redfin path,
   first seen, new, lat, lon, the sentence the rating came from, the barndominium sentence or ""] */
const DSZ=["Pristine","Near-pristine","Near-pristine","Excellent","Excellent"], DSQ=["Other","Well built","Custom"];
function dsZone(z){return `${DSZ[z]} sky · zone ${SKYN[z]} (${SKYM[z]} mag/arcsec²)`}
function dsOK(x,o){o=o||{}; const qm=+(document.getElementById("dsq").value||0), z=document.getElementById("dszone").value, ac=+document.getElementById("dsac").value||5,
    pm=+document.getElementById("dsprice").value||750000, bn=document.getElementById("dsbarn").checked;
  if(x[10]<qm&&!(bn&&x[18]))return false; if(z!==""&&x[0]>+z)return false; if(x[5]<ac||x[1]>pm)return false; if(bn&&!x[18])return false;
  if(o.s&&x[8]!==o.s)return false; if(o.nw&&!x[14])return false;
  if(o.q&&!(x[6]+" "+x[7]+" "+(NAMES[x[8]]||"")+" "+x[17]).toLowerCase().includes(o.q)&&x[8].toLowerCase()!==o.q)return false;
  return true}
function dsBadges(x){return `<span class="tt ds">${DSZ[x[0]]} sky</span>${x[10]?`<span class="tt dsq${x[10]}">${DSQ[x[10]]}</span>`:""}${x[18]?`<span class="tt dsb" title="${esc(x[18])}">Barndominium</span>`:""}`}
function dsWhy(x){const t=x[17]&&x[17]!==x[18]?x[17]:x[18]; return t?`<span class="dswhy">“${esc(t)}”</span>`:""}
function dsItem(x){
  const [z,price,beds,baths,sqft,ac,addr,city,st,dom,q,yr,path,first,isNew,lat,lon]=x;
  const facts=["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,yr?"built "+yr:null];
  const zl="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${newB(isNew)}</span><span class="ad"><span class="${ac>=20?"ac20d":""}">${ac>=10?Math.round(ac):ac} acres</span> · ${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small><span class="dssub">${dsBadges(x)} zone ${SKYN[z]}</span>${dsWhy(x)}</span><span><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${zl}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(lat,lon,17)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
const dsSort=(a,b)=>(b[18]?1:0)-(a[18]?1:0)||b[10]-a[10]||b[5]-a[5]||a[1]-b[1];
function renderDS(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, nw=document.getElementById("newonly").checked;
  const Ls=DS.L.filter(x=>dsOK(x,{s,nw,q})), byS=new Map();
  Ls.forEach(x=>{if(!byS.has(x[8]))byS.set(x[8],[]);byS.get(x[8]).push(x)});
  let html="";
  keys.forEach(k=>{const L=byS.get(k); if(!L)return;
    const nn=L.filter(x=>x[14]).length, nc=L.filter(x=>x[10]===2).length, nb=L.filter(x=>x[18]).length;
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${L.length} house${L.length===1?"":"s"}${nc&&nc<L.length?` · ${nc} custom`:""}${nb?` · ${nb} barndominium${nb===1?"":"s"}`:""}${nn&&!nw?` · ${nn} new`:""}</span></div><ol>`;
    [[0,0,"Pristine sky","zone 0: no artificial glow overhead"],[1,2,"Near-pristine sky","zones 1a–1b"],[3,4,"Excellent sky","zones 2a–2b"]].forEach(([a,b,nm,sub])=>{
      const Z=L.filter(x=>x[0]>=a&&x[0]<=b).sort(dsSort); if(!Z.length)return;
      const zn=Z.filter(x=>x[14]).length, zc=Z.filter(x=>x[10]===2).length, zb=Z.filter(x=>x[18]).length;
      html+=`<li class="row"><span class="rk ds">${Z.length}</span><div class="nm">${nm}<small>${sub} · ${zc} custom${zb?` · ${zb} barndominium${zb===1?"":"s"}`:""} · barn homes and custom houses first, then the largest lots</small></div><span></span>
      <details class="lst"${nw||s?" open":""}><summary>${Z.length} house${Z.length===1?"":"s"} of 5+ acres ${zn?`<span class="cnt new">${zn} new</span>`:""}</summary><ul class="lsts">${Z.map(dsItem).join("")}</ul></details></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${nw?"No new dark-sky houses match.":"No dark-sky houses match those filters. Try Custom or well built, or All dark-sky houses."}</p>`;
}
function dsPopup(x){
  const [z,price,beds,baths,sqft,ac,addr,city,st,dom,q,yr,path,first,isNew,lat,lon]=x;
  const zl="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${newB(isNew)}</div>
    <div class="pp-sub"><b>${ac>=10?Math.round(ac):ac} acres</b> · ${["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,yr?"built "+yr:null].filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water dssub">${dsBadges(x)}</div>${dsWhy(x)}
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${zl}" target="_blank" rel="noopener">Find on Zillow</a><a class="alt" href="${satUrl(lat,lon,17)}" target="_blank" rel="noopener">Satellite</a></div>`;
}
function dsFacts(){
  const A=DS.L, c=q=>A.filter(x=>x[10]===q).length, nn=A.filter(x=>x[14]).length;
  document.getElementById("facts").innerHTML=`<span class="chip"><b>${c(2)}</b> custom-built houses of 5+ acres under pristine to excellent skies</span><span class="chip"><b>${c(1)}</b> more well built · <b>${c(0)}</b> others</span><span class="chip"><b>${A.filter(x=>x[18]).length}</b> barndominiums and barn homes</span><span class="chip"><b>${A.filter(x=>x[0]===0).length}</b> under zone 0 skies</span>`+(DS.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> ${nwSince(DS.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(DS.date)}</span>`;
  document.querySelectorAll(".dsdate").forEach(e=>e.textContent=fmtD(DS.date));
  document.querySelectorAll(".dscells").forEach(e=>e.textContent=(DS.cells||0).toLocaleString())}
