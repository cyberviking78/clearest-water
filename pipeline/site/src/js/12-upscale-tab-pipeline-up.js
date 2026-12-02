/* ---------- upscale tab (pipeline/up) ---------- */
const UPK={l:"Lake",g:"Great Lake",r:"River",m:"Wild lake"};
function upOK(x,o){o=o||{}; const k=document.getElementById("upkind").value, p=document.getElementById("upprice").value, nr=document.getElementById("upnear").checked;
  if(k&&x[0]!==k)return false; if(p==="a"&&x[4]>1000000)return false; if(p==="b"&&x[4]<=1000000)return false;
  if(!nr&&x[18]===1)return false; if(o.s&&x[2]!==o.s)return false; if(o.nw&&!x[15])return false;
  if(o.q&&!(x[1]+" "+x[9]+" "+x[10]+" "+(x[20]||"")+" "+(NAMES[x[2]]||"")).toLowerCase().includes(o.q)&&x[2].toLowerCase()!==o.q)return false;
  return true}
function upWhere(x){return x[18]===1?`near the water${x[12]!=null?`, shore ${x[12]} m from the house's map point`:""}`:x[18]===2?"agent-marked waterfront (shore not mapped)":`on the water${x[12]!=null?` · ${x[12]} m from the shore`:""}`}
function upItem(x){
  const [kind,water,st,wv,price,beds,baths,sqft,ac,addr,city,dom,dist,path,first,isNew,lat,lon,tier,yr]=x;
  const facts=["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null];
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${isNew?' <span class="newb">New</span>':""}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</small><span class="upsub"><span class="tt up">${tier===1?"Near":"On the water"}</span> ${upWhere(x)}</span></span><span><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a> <a href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a></span></li>`}
function renderUP(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, nw=document.getElementById("newonly").checked;
  const Ls=UP.L.filter(x=>upOK(x,{s,nw,q})), byS=new Map();
  Ls.forEach(x=>{if(!byS.has(x[2]))byS.set(x[2],[]);byS.get(x[2]).push(x)});
  let html="";
  keys.forEach(k=>{const L=byS.get(k); if(!L)return;
    const nn=L.filter(x=>x[15]).length;
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k]||k)}<span class="ab">${k}</span></h2><span class="count">${L.length} house${L.length===1?"":"s"}${nn&&!nw?` · ${nn} new`:""}</span></div><ol>`;
    const byW=new Map(); L.forEach(x=>{const w=x[0]+"|"+x[1]+"|"+x[3];if(!byW.has(w))byW.set(w,[]);byW.get(w).push(x)});
    [...byW.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).forEach(([w,T])=>{
      const x0=T[0], zn=T.filter(x=>x[15]).length;
      html+=`<li class="row"><span class="rk up">${T.length}</span><div class="nm">${esc(x0[1])}<span class="tt up">${UPK[x0[0]]}</span><small>${esc(x0[3])}${x0[0]==="l"||x0[0]==="r"?wAge(x0[2],x0[0],x0[1]):""}${x0[20]?` · ${esc(x0[20])} Co.`:""}${x0[0]==="l"||x0[0]==="m"?cyChip(x0[2],x0[1]):""}</small></div><span></span>
      <details class="lst"${nw||s?" open":""}><summary>${T.length} house${T.length===1?"":"s"} ${zn?`<span class="cnt new">${zn} new</span>`:""}</summary><ul class="lsts">${T.sort((a,b)=>a[4]-b[4]).map(upItem).join("")}</ul></details></li>`});
    html+="</ol></article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${nw?"No new upscale houses match.":"No upscale houses match those filters."}</p>`;
}
function upPopup(x){
  const [kind,water,st,wv,price,beds,baths,sqft,ac,addr,city,dom,dist,path,first,isNew,lat,lon,tier,yr]=x;
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  return `<div class="pp-price">${money(price)}${isNew?' <span class="newb">New</span>':""}</div>
    <div class="pp-sub">${["House",beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" acres":null,yr?"built "+yr:null].filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}</div>
    <div>${esc(addr)}, ${esc(city)}, ${st}</div>
    <div class="pp-water"><b>${esc(water)}</b> · ${UPK[kind].toLowerCase()} · ${esc(wv)}${kind==="l"||kind==="r"?wAge(st,kind,water):""}${kind==="l"||kind==="m"?cyChip(st,water):""}<br>${upWhere(x)}</div>
    <div class="pp-links"><a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">View listing on Redfin</a><a class="alt" href="${z}" target="_blank" rel="noopener">Find on Zillow</a><a class="alt" href="${satUrl(lat,lon,18)}" target="_blank" rel="noopener">Satellite</a></div>`;
}

