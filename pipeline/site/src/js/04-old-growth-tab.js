/* ---------- old growth tab ---------- */
const ogMi=m=>m<=400?"Borders the forest or inside it":`${(m/1609.34).toFixed(m<1609?2:1)} mi from the forest's edge`;
const ogAc=a=>a>=100?Math.round(a).toLocaleString():a.toFixed(1).replace(/\.0$/,"");
function ogFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, amin=+document.getElementById("ogac").value,
    dmax=+document.getElementById("ogdist").value, ty=document.getElementById("ogtype").value, pmax=+document.getElementById("ogprice").value,
    nw=document.getElementById("newonly").checked;
  const fQ=f=>!q||(f[0]+" "+f[2]+" "+(NAMES[f[1]]||"")+" "+(f[11]||"")).toLowerCase().includes(q)||f[1].toLowerCase()===q;
  const Ls=OG.L.filter(x=>{const f=OG.S[x[0]];return (!s||f[1]===s)&&x[6]>=amin&&x[11]<=dmax&&(!ty||x[2]===ty)&&x[1]<=pmax&&(!nw||x[14])&&(fQ(f)||(x[7]+" "+x[8]).toLowerCase().includes(q))});
  return {q,s,nw,fQ,Ls}}
function ogItem(x){
  const [fi,price,ty,beds,baths,sqft,ac,addr,city,st,dom,dist,path,first,isNew,lat,lon,yr]=x;
  const facts=[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,baths!=null&&ty!=="l"?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad"><span class="${ac>=50?"ac50":""}">${ogAc(ac)} acres</span> · ${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small>${wildBadges(x[18],x[19])}</span><span><span class="tier og${dist<=400?" b":""}" title="Straight-line distance from the listing's map point to the forest's edge">${ogMi(dist)}</span> <a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(lat,lon)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
function ogRow(fi,L,open){const f=OG.S[fi], [n,st,cty,ac,fut,src,pg,web,lat,lon,kind,bname]=f;
  const tags=(src==="ogfn"?'<span class="tt og">Network forest</span>':'<span class="tt og">Old-growth landscape</span>')+(fut?'<span class="tt fut">Future old growth</span>':"");
  const where=[cty?`${esc(cty)} Co.`:null, ac?`about ${ogAc(ac)} acres`:null, kind==="boundary"?`area: ${esc(bname)} boundary`:"area approximate"].filter(Boolean).join(" · ");
  const n50=L?L.filter(x=>x[6]>=50).length:0, nb=L?L.filter(x=>x[11]<=400).length:0, nn=L?L.filter(x=>x[14]).length:0;
  const links=[pg?`<a href="${esc(pg)}" target="_blank" rel="noopener">${src==="ogfn"?"Old-Growth Forest Network page":"Wikipedia list"}</a>`:"",web?`<a class="alt" href="${esc(web)}" target="_blank" rel="noopener">Forest's website</a>`:"",
    `<a class="alt" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=13/${lat}/${lon}" target="_blank" rel="noopener">Map</a>`].join("");
  return `<li class="row"><span class="rk og">${L&&L.length?L.length:"·"}</span><div class="nm">${esc(n)}<small>${tags}${where}</small>${f[14]?`<span class="ogdesc">${esc(f[14].length>260?f[14].slice(0,257)+"…":f[14])}</span>`:""}</div><span></span>
    ${L&&L.length?`<details class="lst"${open?" open":""}><summary>${L.length} listing${L.length===1?"":"s"} of 25+ acres${n50?` · <b>${n50}</b> of 50+`:""}${nb?` · ${nb} bordering`:""} ${nn?`<span class="cnt new">${nn} new</span>`:""}</summary><ul class="lsts">${L.map(ogItem).join("")}</ul></details>`:`<div class="none-l">Nothing of 25+ acres for sale nearby right now that matches the filters.</div>`}
    <div class="links">${links}</div></li>`}
function renderOG(){
  const F=ogFilter(), all=document.getElementById("ogall").checked;
  const byS=new Map();
  F.Ls.forEach(x=>{const k=OG.S[x[0]][1];if(!byS.has(k))byS.set(k,new Map());const m=byS.get(k);if(!m.has(x[0]))m.set(x[0],[]);m.get(x[0]).push(x)});
  let html="";
  keys.forEach(k=>{if(F.s&&F.s!==k)return; const m=byS.get(k)||new Map();
    let extra=[];
    if(all){const has=new Set(m.keys());extra=OG.S.map((f,i)=>[f,i]).filter(([f,i])=>f[1]===k&&!has.has(i)&&F.fQ(f)).map(([f,i])=>i)}
    if(!m.size&&!extra.length)return;
    const tot=[...m.values()].reduce((a,L)=>a+L.length,0), nn=[...m.values()].reduce((a,L)=>a+L.filter(x=>x[14]).length,0);
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${tot} listing${tot===1?"":"s"} · ${m.size} forest${m.size===1?"":"s"}${nn&&!F.nw?` · ${nn} new`:""}</span></div><ol>`;
    [...m.entries()].sort((a,b)=>b[1].filter(x=>x[11]<=400).length-a[1].filter(x=>x[11]<=400).length||b[1].length-a[1].length)
      .forEach(([fi,L])=>{html+=ogRow(fi,L.sort((a,b)=>a[11]-b[11]||b[6]-a[6]),F.nw||!!F.s&&m.size<=4)});
    extra.forEach(fi=>{html+=ogRow(fi,null,false)});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${F.nw?"No new listings match.":"No listings of that size near an old-growth forest match those filters."}</p>`;
}
function ogPopup(x){
  const [fi,price,ty,beds,baths,sqft,ac,addr,city,st,dom,dist,path,first,isNew]=x, f=OG.S[fi];
  const size=[ty==="l"?"Land":"House",beds!=null&&ty!=="l"?beds+" bd":null,sqft?sqft.toLocaleString()+" sq ft":null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub"><b>${ogAc(ac)} acres</b> · ${size.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water">${ogMi(dist)}: <b>${esc(f[0])}</b>${f[4]?' <span class="pp-sub">(future old growth)</span>':""}</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a></div>`;
}
function ogAreaTip(f){return `<b>${esc(f[0])}</b><br>${f[5]==="ogfn"?"Old-Growth Forest Network forest":"Old-growth landscape"}${f[3]?` · about ${ogAc(f[3])} acres`:""}${f[10]==="approx"?"<br>Area approximate":""}`}


