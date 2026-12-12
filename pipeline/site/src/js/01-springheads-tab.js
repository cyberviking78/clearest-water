/* ---------- springheads tab ---------- */
const SHT=[["vh","Vent on the lot"],["vh","Vent at the lot's edge"],["near","Vent on adjoining land, same owner"],["near","Likely on the lot · estimated"],["un","Vent on the parent parcel"]];
const cfs=q=>q==null?null:q>=100?Math.round(q).toLocaleString():q>=10?q.toFixed(0):q>=1?q.toFixed(1):q.toFixed(2);
const gpm=q=>{const g=q*448.83;return g>=10000?Math.round(g/1000).toLocaleString()+"k":Math.round(g).toLocaleString()};
function flowTxt(hd){const [n,st,cty,mag,q,last,lastq]=hd;
  let t=q!=null?`${cfs(q)} cfs (≈${gpm(q)} gpm)`:"flow per state survey";
  if(last)t+=` · last measured ${last}`;
  if(lastq!=null&&q&&lastq<q*.4)t+=` at ${cfs(lastq)} cfs`;
  return t}
const recentOK=hd=>(hd[5]&&hd[5]>="2000")||(!hd[5]&&/fl|mo/.test(hd[7]));
function shFilter(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, pt=document.getElementById("ptype").value,
    nw=document.getElementById("newonly").checked, mx=+document.getElementById("shmag").value, rc=document.getElementById("shrecent").checked, mp=+document.getElementById("shprice").value||Infinity;
  const headOK=hd=>(!s||hd[1]===s)&&hd[3]<=mx&&(!rc||recentOK(hd))&&fsiOKh(hd);
  const qH=hd=>!q||(hd[0]+" "+(hd[2]||"")+" "+NAMES[hd[1]]).toLowerCase().includes(q)||hd[1].toLowerCase()===q;
  const Ls=SH.L.filter(x=>{const hd=SH.heads[x[0]];return headOK(hd)&&x[2]<=mp&&(!pt||x[3]===pt)&&(!nw||x[15])&&wtOK(x[12])&&(qH(hd)||(x[8]+" "+x[9]).toLowerCase().includes(q))});
  return {q,s,pt,nw,headOK,qH,Ls}}
function shItem(x){
  const [hi,t,price,ty,beds,baths,sqft,ac,addr,city,dom,gap,path,pac,first,isNew,lat,lon,note,perms,gcd]=x, st=SH.heads[hi][1];
  const facts=ty==="h"?[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null]:["Land",ac?ac+" ac":null];
  if(pac&&ac&&Math.abs(pac-ac)>Math.max(.5,ac*.3))facts.push(`tax parcel ${pac} ac`); else if(pac&&!ac)facts.push(`parcel ${pac} ac`);
  const z="https://www.zillow.com/homes/"+encodeURIComponent(`${addr}, ${city}, ${st}`).replace(/%20/g,"-")+"_rb/";
  const seen=first&&first!==SH.date?` · on our list since ${fmtD(first)}`:"";
  const xs=[], hv=SH.heads[hi];
  if(hv[8]!=null)xs.push(`<span>${gmLink(hv[8],hv[9],"Vent:")} · listing point ${gmLink(lat,lon)}</span>`, `<span>${pairLink(hv[8],hv[9],lat,lon,hv[0],addr)}</span>`);
  if(note)xs.push(esc(note[0].toUpperCase()+note.slice(1))+".");
  if(perms&&perms.length)xs.push(`<span><b>${perms.length} permit${perms.length>1?"s":""} or water right${perms.length>1?"s":""} near the vent:</b> `+perms.slice(0,6).map(p=>`<span class="perm">${esc(p[0])} ${esc(p[1]??"")}</span>${p[2]?" "+esc(p[2]):""}${p[3]?" · "+esc(p[3]):""}${p[4]?" · "+esc(String(p[4]).toLowerCase()):""}${p[5]?", expires "+esc(p[5]):""}${p[6]?` · ${Number(p[6]).toLocaleString()} gal/day`:""}`).join("; ")+(perms.length>6?`; and ${perms.length-6} more`:"")+"</span>");
  else if(st==="FL"||st==="TX")xs.push("No permits or water rights on file within "+(st==="TX"?"800":"400")+" m of the vent.");
  if(WT.w[path])xs.push(wtSpan(path));
  if(gcd)xs.push(`Groundwater district: ${gcd[1]?`<a href="${esc(gcd[1])}" target="_blank" rel="noopener">${esc(gcd[0])}</a>`:esc(gcd[0])}.`);
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${newB(isNew)}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}${seen}</small></span><span><span class="tier ${SHT[t][0]}">${SHT[t][1]}</span> <a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a> <a href="${z}" target="_blank" rel="noopener">Zillow</a></span>${xs.length?`<div class="xtra">${xs.map(s=>`<span>${s}</span>`).join("")}</div>`:""}</li>`}
function lawHtml(st){const l=SH.law[st];if(!l)return"";return `<div class="law"><b>${esc(NAMES[st])} water law.</b> ${esc(l[0])}${l[1]?` <a href="${esc(l[1])}" target="_blank" rel="noopener">State water rights</a>`:""}</div>`}
function headRow(hi,body,lw=true){const hd=SH.heads[hi],[n,st,cty,mag,q,last,lastq,src,lat,lon,usgs,pub]=hd;
  const zb=[lat-.012,lat+.012,lon-.015,lon+.015];
  return `<li class="row"><span class="rk mg" title="Magnitude ${mag}">M${mag}</span><div class="nm">${esc(n)}<span class="st-tag">${st}</span><small>${cty?esc(cty)+(st==="LA"?" Parish":" Co.")+", ":""}${esc(NAMES[st])} · <span class="mag">magnitude ${mag}</span> · ${flowTxt(hd)}${pub?" · on public land":""} · ${gmLink(lat,lon,"vent")}</small></div><span></span>
    ${fsiBox(fsiHead(hd))}${body||""}<div class="links"><a href="${zUrl(zb,null)}" target="_blank" rel="noopener">Zillow around the vent</a>${usgs?`<a class="alt" href="https://waterdata.usgs.gov/monitoring-location/${esc(usgs)}/" target="_blank" rel="noopener">USGS site</a>`:""}</div>${lw?lawHtml(st):""}</li>`}
function renderHeads(){
  const F=shFilter(), only=document.getElementById("shlist").checked;
  const by=new Map(); F.Ls.forEach(x=>{if(!by.has(x[0]))by.set(x[0],[]);by.get(x[0]).push(x)});
  const groups=[...by.entries()].sort((a,b)=>Math.min(...a[1].map(x=>x[1]))-Math.min(...b[1].map(x=>x[1]))||SH.heads[a[0]][3]-SH.heads[b[0]][3]||(SH.heads[b[0]][4]||0)-(SH.heads[a[0]][4]||0));
  let h=`<article class="state nat"><div class="shead"><h2>Listings with a springhead${F.s?" · "+esc(NAMES[F.s]):""}</h2><span class="count">${F.Ls.length} listing${F.Ls.length===1?"":"s"} · ${groups.length} spring${groups.length===1?"":"s"}</span></div><ol>`;
  groups.forEach(([hi,L])=>{h+=headRow(hi,`<ul class="lsts" style="grid-column:2/-1">${L.map(shItem).join("")}</ul>`)});
  if(!groups.length)h+=`<li class="row"><span></span><div class="nm"><small>No springhead listings match. Widen the magnitude, state or price filters, or check the inventory below for live Zillow searches around each vent.</small></div></li>`;
  h+="</ol></article>";
  if(!only){
    const withL=new Set(SH.L.map(x=>x[0]));
    const I=SH.heads.map((hd,i)=>[hd,i]).filter(([hd,i])=>F.headOK(hd)&&F.qH(hd)&&!withL.has(i)).sort((a,b)=>a[0][3]-b[0][3]||(b[0][4]||0)-(a[0][4]||0));
    h+=`<article class="state nat"><div class="shead"><h2>Springhead inventory${F.s?" · "+esc(NAMES[F.s]):""}</h2><span class="count">${I.length.toLocaleString()} without a current listing</span></div><ol>`+(F.s?`<li class="row"><span></span>${lawHtml(F.s)}</li>`:"");
    I.slice(0,LIMIT).forEach(([hd,i])=>{h+=headRow(i,"",false)});
    h+="</ol>";
    if(I.length>LIMIT)h+=`<div class="more"><button id="more" type="button">Show ${Math.min(100,I.length-LIMIT)} more</button></div>`;
    h+="</article>";
  }
  document.getElementById("list").innerHTML=h;
}
function render(){
  if(mode==="og"){renderOG();return}
  if(mode==="rf"){renderRF();return}
  if(mode==="ml"){renderML();return}
  if(mode==="oc"){renderOC();return}
  if(mode==="up"){renderUP();return}
  if(mode==="ds"){renderDS();return}
  if(mode==="vw"){renderVW();return}
  if(mode==="land"){renderLand();return}
  if(mode==="explore"){renderExplore();return}
  if(mode==="cities"){renderCities();return}
  if(mode==="trails"){renderTrails();return}
  if(mode==="heads"){renderHeads();return}
  if(mode==="national"){renderNational();return}
  if(mode==="property"){renderProperty();return}
  if(mode==="springs"){renderSprings();return}
  if(mode==="map"){renderMap();return}
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, hide=document.getElementById("hide").checked;
  let html="";
  keys.forEach(k=>{if(s&&s!==k)return; const st=mode==="lakes"?lstat(k):rstat(k); if(hide&&st==="none")return;
    html+=mode==="lakes"?lakeBlock(k,q):riverBlock(k,q)});
  document.getElementById("list").innerHTML=html||`<p class="empty">No ${mode==="lakes"?"lake":"river"} or state matches that search.</p>`;
  try{localStorage.setItem("secchi-st",s)}catch(e){}
}
function setMode(m){mode=m;
  document.getElementById("t-lakes").setAttribute("aria-pressed",m==="lakes");
  document.getElementById("t-rivers").setAttribute("aria-pressed",m==="rivers");
  document.getElementById("t-national").setAttribute("aria-pressed",m==="national");
  document.getElementById("t-property").setAttribute("aria-pressed",m==="property");
  document.getElementById("t-springs").setAttribute("aria-pressed",m==="springs");
  document.getElementById("t-map").setAttribute("aria-pressed",m==="map");
  document.getElementById("t-heads").setAttribute("aria-pressed",m==="heads");
  document.getElementById("t-trails").setAttribute("aria-pressed",m==="trails");
  document.getElementById("t-og").setAttribute("aria-pressed",m==="og");
  document.getElementById("t-rf").setAttribute("aria-pressed",m==="rf");
  document.getElementById("t-ml").setAttribute("aria-pressed",m==="ml");
  document.getElementById("t-oc").setAttribute("aria-pressed",m==="oc");
  document.getElementById("t-up").setAttribute("aria-pressed",m==="up");
  document.getElementById("t-ds").setAttribute("aria-pressed",m==="ds");
  document.getElementById("t-vw").setAttribute("aria-pressed",m==="vw");
  document.getElementById("t-land").setAttribute("aria-pressed",m==="land");
  document.getElementById("t-explore").setAttribute("aria-pressed",m==="explore");
  document.getElementById("t-cities").setAttribute("aria-pressed",m==="cities");
  {const qi=document.getElementById("q"), ph=m==="explore"?"Find a town, county or state":m==="land"?"Find a town, county or state":m==="up"?"Find a lake, river, town or state":m==="ds"?"Find a town, county or state":m==="vw"?"Find a lake, river, town or state":m==="oc"?"Find a town, county or state":m==="ml"?"Find a lake, town or state":m==="rf"?"Find a town, county or state":m==="og"?"Find a forest, town or state":m==="trails"?"Find a trail, town or state":m==="cities"?"Find a city, trail or state":"Find a lake, river or state";qi.placeholder=ph;qi.setAttribute("aria-label",ph)}
  document.getElementById("lede").textContent=LEDE[m];
  document.querySelectorAll("[data-mode]").forEach(el=>el.hidden=!el.dataset.mode.split(" ").includes(m));
  LIMIT=100;
  if(m==="map"){
    const A=allListings(), on=A.filter(o=>o.x[1]===0).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${A.length.toLocaleString()}</b> listings mapped</span><span class="chip"><b>${on.toLocaleString()}</b> on the water</span>`+(SH.L.length?`<span class="chip"><b>${SH.L.length}</b> springhead listings</span>`:"")+(TR.L.length?`<span class="chip"><b>${TR.L.length.toLocaleString()}</b> houses near bike trails</span>`:"")+`<span class="chip">Redfin, ${fmtD(RUN.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="cities"){
    const nn=CT.L.filter(x=>x[15]).length, nc=new Set(CT.L.map(x=>x[0])).size, nb=CT.L.filter(x=>x[19]).length+CT.W.length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${CT.L.length.toLocaleString()}</b> houses within 400 m of a major bike trail in ${nc} of the ${CT.cities.length} cities over 200,000</span><span class="chip trc"><b>${nb}</b> with both water and trail access</span>`+(CT.prev?`<span class="chip"><b>${nn}</b> ${nwSince(CT.prev)}</span>`:`<span class="chip">First check · new houses are flagged from next month</span>`)+`<span class="chip">Redfin, ${fmtD(CT.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="explore"){exFacts(); try{localStorage.setItem("secchi-mode",m)}catch(e){} render(); return;}
  if(m==="land"){
    const A=LAND.L, nh=A.filter(x=>x[5]==="h").length, nn=A.filter(x=>x[21]).length, c=f=>A.filter(x=>landHas(x,f)).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${A.length.toLocaleString()}</b> listings with a landscape score of 5+</span><span class="chip"><b>${nh.toLocaleString()}</b> houses · <b>${(A.length-nh).toLocaleString()}</b> land</span><span class="chip"><b>${c("creek")}</b> with a stream on the lot · <b>${c("falls")}</b> near a waterfall · <b>${c("rock")}</b> rocky</span><span class="chip"><b>${nn}</b> ${nwSince(LAND.prev)}</span><span class="chip">Checked ${fmtD(LAND.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="vw"){vwFacts(); try{localStorage.setItem("secchi-mode",m)}catch(e){} render(); return;}
  if(m==="ds"){dsFacts(); try{localStorage.setItem("secchi-mode",m)}catch(e){} render(); return;}
  if(m==="up"){
    const on=UP.L.filter(x=>x[18]!==1), nn=on.filter(x=>x[15]).length, c=k=>on.filter(x=>x[0]===k).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${on.length}</b> houses at $750k–$1.25M on the clearest water</span><span class="chip"><b>${c("l")}</b> lakes · <b>${c("g")}</b> Great Lakes · <b>${c("r")}</b> rivers · <b>${c("m")}</b> wild lakes</span><span class="chip"><b>${UP.L.length-on.length}</b> more near the water</span>`+(UP.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> ${nwSince(UP.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(UP.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="oc"){
    const nn=OC.L.filter(x=>x[14]).length, km=OC.P.length, kmall=Object.values(OC.kmall).reduce((a,b)=>a+b,0);
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${OC.L.length}</b> oceanfront listings on clear open coast</span><span class="chip"><b>${OC.L.filter(x=>x[2]==="h").length}</b> house${OC.L.filter(x=>x[2]==="h").length===1?"":"s"} · <b>${OC.L.filter(x=>x[2]==="l").length}</b> land</span><span class="chip"><b>${km.toLocaleString()}</b> of ${kmall.toLocaleString()} km of open coast clear enough</span>`+(OC.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> ${nwSince(OC.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(OC.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="ml"){
    const L0=ML.L.filter(x=>x[18]===0), nn=ML.L.filter(x=>x[14]).length, nu=new Set(L0.filter(x=>!ML.K[x[0]][0]).map(x=>x[0])).size;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${L0.length}</b> listings on the shore of ${new Set(L0.map(x=>x[0])).size} wild lakes (${nu} unnamed)</span><span class="chip"><b>${ML.L.length-L0.length}</b> more near a lake</span><span class="chip"><b>${L0.filter(x=>x[2]==="h").length}</b> houses · <b>${L0.filter(x=>x[2]==="l").length}</b> land on the shore</span><span class="chip">${ML.nlakes.toLocaleString()} lakes searched</span>${(()=>{const H=(ML.H||[]).filter(x=>x[18]===0);if(!H.length)return "";const c={};H.forEach(x=>c[x[9]]=(c[x[9]]||0)+1);return `<span class="chip"><b>${H.length}</b> more on the shore above $750k: ${Object.keys(c).sort((a,b)=>c[b]-c[a]).map(s=>`${s} ${c[s]}`).join(" · ")}</span>`})()}`+(ML.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> ${nwSince(ML.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(ML.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="rf"){
    const nn=RF.L.filter(x=>x[15]).length, n50=RF.L.filter(x=>x[6]>=50).length, nc=RF.L.filter(x=>x[21]!=null).length, np=RF.L.filter(x=>x[22]).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${RF.L.length}</b> listings of 25+ acres in rainforest country</span><span class="chip"><b>${n50}</b> of 50+ acres</span><span class="chip"><b>${nc}</b> with a creek</span><span class="chip"><b>${np}</b> with a pond</span>`+(RF.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> ${nwSince(RF.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(RF.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="og"){
    const nn=OG.L.filter(x=>x[14]).length, n50=OG.L.filter(x=>x[6]>=50).length, nb=OG.L.filter(x=>x[11]<=400).length, nf=new Set(OG.L.map(x=>x[0])).size;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${OG.S.length}</b> old-growth forests</span><span class="chip"><b>${OG.L.length}</b> listings of 25+ acres near ${nf} of them</span><span class="chip"><b>${n50}</b> of 50+ acres</span><span class="chip"><b>${nb}</b> bordering or inside</span>`+(OG.first?`<span class="chip">First check · new listings are flagged from the next refresh</span>`:`<span class="chip"><b>${nn}</b> ${nwSince(OG.prev)}</span>`)+`<span class="chip">Redfin, ${fmtD(OG.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="trails"){
    const nn=TR.L.filter(x=>x[14]).length, nt=new Set(TR.L.map(x=>x[0])).size;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${TR.trails.length.toLocaleString()}</b> bike trails of 20+ miles</span><span class="chip"><b>${TR.L.length.toLocaleString()}</b> houses within 400 m of ${nt.toLocaleString()} of them</span>`+(TR.prev?`<span class="chip"><b>${nn}</b> ${nwSince(TR.prev)}</span>`:`<span class="chip">First check · new houses are flagged from next month</span>`)+`<span class="chip">Redfin, ${fmtD(TR.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="heads"){
    const on=SH.L.filter(x=>x[1]<=1).length, ver=SH.L.length-on, nn=SH.L.filter(x=>x[15]).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${SH.heads.length.toLocaleString()}</b> springheads, magnitude 1–4, in ${SH.n_states} states</span><span class="chip"><b>${on}</b> listing${on===1?"":"s"} with the vent on or at the lot</span>`+(ver?`<span class="chip"><b>${ver}</b> more to verify</span>`:"")+(SH.prev&&nn?`<span class="chip"><b>${nn}</b> ${nwSince(SH.prev)}</span>`:"")+`<span class="chip">Redfin, ${fmtD(SH.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="springs"){
    const L=[...new Map([...(LS.FS||[]),...(LS.SP||[])].map(x=>[x[12],x])).values()], nn=L.filter(x=>x[15]).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${FSD.springs.length}</b> springs in 21 states</span><span class="chip"><b>${FSD.rivers.length}</b> spring-fed rivers</span><span class="chip"><b>${FSB.length}</b> more clear-blue Florida springs</span><span class="chip"><b>${L.length}</b> listings on or near the water</span>`+(RUN.prev&&nn?`<span class="chip"><b>${nn}</b> ${nwSince(RUN.prev)}</span>`:"");
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="property"){
    const PL=Object.entries(LS).filter(([k])=>k!=="FS"&&k!=="SP").flatMap(([k,v])=>v), tot=PL.length, nn=PL.filter(x=>x[15]).length;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${tot.toLocaleString()}</b> listings on or near the water</span>`+(RUN.prev?`<span class="chip"><b>${nn}</b> ${nwSince(RUN.prev)}</span><span class="chip">${RUN.gone} sold or removed</span>`:`<span class="chip">First check · new listings are flagged from next month</span>`)+`<span class="chip">Redfin, ${fmtD(RUN.date)}</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  if(m==="national"){
    const ls=new Set(NL.map(r=>r[1])).size, rs=new Set(NR.map(r=>r[1])).size;
    document.getElementById("facts").innerHTML=`<span class="chip"><b>${NL.length.toLocaleString()}</b> lakes from ${ls} states</span><span class="chip"><b>${NR.length.toLocaleString()}</b> rivers from ${rs} states</span><span class="chip">Rank stays national when you filter</span>`;
    try{localStorage.setItem("secchi-mode",m)}catch(e){}
    render();return;}
  const c=m==="lakes"?LC:RC, w=m==="lakes"?"lakes":"rivers";
  const nX=Object.values(m==="lakes"?LK:RV).reduce((a,v)=>a+v.rows.filter(r=>r.x&&!r.nm&&!r.gl).length,0), nG=Object.values(LK).reduce((a,v)=>a+v.rows.filter(r=>r.gl).length,0), nM=Object.values(RV).reduce((a,v)=>a+v.rows.filter(r=>r.nm).length,0);
  document.getElementById("facts").innerHTML=`<span class="chip"><b>${c.full}</b> states with five ranked ${w}</span><span class="chip"><b>${nX}</b> more ${m==="lakes"?"lakes clearer than 15 ft":"rivers or river stretches at or under 3 NTU"}</span>${m==="rivers"&&nM?`<span class="chip"><b>${nM}</b> known clear, not measured</span>`:""}${m==="lakes"&&nG?`<span class="chip"><b>${nG}</b> Great Lakes shorelines</span>`:""}<span class="chip"><b>${c.part}</b> partial</span><span class="chip"><b>${c.none}</b> no usable data</span><span class="chip">${m==="lakes"?"Readings 2000–2026 · feet, meters beside":"Samples 2016–2026"}</span>`;
  try{localStorage.setItem("secchi-mode",m)}catch(e){}
  render();}
document.getElementById("springs").innerHTML=SPRINGS.map((r,i)=>`<li class="row"><span class="rk">${i+1}</span><div class="nm">${esc(r[0])}<small>${esc(r[1])} Co., FL · max horizontal Secchi</small></div><div class="val"><b>${r[2]}</b> <span class="u">m</span><span class="sub">${Math.round(r[2]/.3048)} ft</span></div>${r[3]?`<div class="note">${esc(r[3])}</div>`:""}</li>`).join("");
document.getElementById("sources").innerHTML=SRC.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join("");
try{const p=localStorage.getItem("secchi-st");if(p&&NAMES[p])sel.value=p}catch(e){}
["q","st","hide","kind","dir","ptype","haslist","newonly","incnear","showls","showwat","shmag","shprice","shlist","shrecent","showsh","trtype","trdist","trprice","trall","showtr","trwat","ctboth","showct","ogac","ogdist","ogtype","ogprice","ogall","showog","rfzone","rfac","rfwater","rftype","rfprice","showrf","mlelev","mlnamed","mltype","mlprice","mlnear","showml","octype","ocprice","showoc","fsilook","upkind","upprice","upnear","showup","upsolo","dsq","dszone","dsac","dsprice","dsbarn","showds","vwkind","vwfr","vwty","vwprice","mapwat","lfeat","lmin","lprice","lsort","showland","showsat"].forEach(id=>document.getElementById(id).addEventListener("input",()=>{LIMIT=100;render()}));
document.getElementById("kind").addEventListener("input",()=>{try{localStorage.setItem("secchi-kind",document.getElementById("kind").value)}catch(e){}});
document.getElementById("list").addEventListener("click",e=>{if(e.target.id==="more"){LIMIT+=100;render()}});
document.getElementById("t-national").addEventListener("click",()=>setMode("national"));
document.getElementById("t-property").addEventListener("click",()=>setMode("property"));
document.getElementById("t-springs").addEventListener("click",()=>setMode("springs"));
document.getElementById("t-map").addEventListener("click",()=>setMode("map"));
document.getElementById("t-heads").addEventListener("click",()=>setMode("heads"));
document.getElementById("t-trails").addEventListener("click",()=>setMode("trails"));
document.getElementById("t-og").addEventListener("click",()=>setMode("og"));
document.getElementById("t-rf").addEventListener("click",()=>setMode("rf"));
document.getElementById("t-ml").addEventListener("click",()=>setMode("ml"));
document.getElementById("t-oc").addEventListener("click",()=>setMode("oc"));
document.getElementById("t-up").addEventListener("click",()=>setMode("up"));
document.getElementById("t-ds").addEventListener("click",()=>setMode("ds"));
document.getElementById("t-vw").addEventListener("click",()=>setMode("vw"));
document.getElementById("mapvonly").addEventListener("click",()=>mapOnlyVerified());
document.getElementById("t-land").addEventListener("click",()=>setMode("land"));
document.getElementById("t-explore").addEventListener("click",()=>setMode("explore"));
document.getElementById("t-cities").addEventListener("click",()=>setMode("cities"));
document.getElementById("t-lakes").addEventListener("click",()=>setMode("lakes"));
document.getElementById("t-rivers").addEventListener("click",()=>setMode("rivers"));


