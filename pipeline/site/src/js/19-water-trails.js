/* ---------- water + trails ---------- */
const WTD=()=>{const e=document.getElementById("wtd"), b=document.getElementById("wtboth");return (e&&+e.value)||(b&&b.checked?1609:0)};
const wtGet=path=>WT.w[path]||(mode==="map"&&document.getElementById("showct").checked?CTW[path]:null)||null;
const wtNear=(path,d)=>{const w=wtGet(path);return !!w&&w[1]<=d};
const wtOK=path=>{const d=WTD();return !d||wtNear(path,d)};
const wtGood=n=>!!n&&!/^(n\/?a|none|null|unnamed|unknown|trail)$/i.test(String(n).trim());
const wtDist=m=>m<400?`${m} m`:`${m.toLocaleString()} m (${(m/1609.344).toFixed(1)} mi)`;
function wtText(path){const w=wtGet(path); if(!w)return""; const t=TR.trails[w[0]]; if(!t)return"";
  const net=wtGood(t[0])?t[0]:(t[1].find(wtGood)||null), seg=wtGood(w[2])?w[2]:(net||"an unnamed trail");
  const kinds=trTags(t).map(k=>TTN[k].toLowerCase()).join(", ");
  return `${wtDist(w[1])} to ${esc(seg)} · ${net&&net!==seg?esc(net)+" network, ":""}${miTxt(t[2])} mi${kinds?" · "+kinds:""}`}
const wtSpan=path=>`<span><span class="tt">Bike trail</span>${wtText(path)}</span>`;
const wtLine=path=>wtGet(path)?`<div class="xtra">${wtSpan(path)}</div>`:"";
const wtPop=path=>wtGet(path)?`<div class="pp-water"><span class="tt">Bike trail</span>${wtText(path)}</div>`:"";
function wtFacts(m){
  const d=WTD()||1609, dl=d===400?"¼ mile":d===800?"½ mile":"1 mile";
  const cnt=paths=>new Set(paths.filter(p=>wtNear(p,d))).size;
  let n=null, txt="";
  if(m==="property")n=cnt(Object.entries(LS).filter(([k])=>k!=="FS"&&k!=="SP").flatMap(([k,v])=>v.map(x=>x[12])));
  else if(m==="springs")n=cnt([...(LS.FS||[]),...(LS.SP||[])].map(x=>x[12]));
  else if(m==="heads")n=cnt(SH.L.map(x=>x[12]));
  else if(m==="map")n=cnt([...Object.values(LS).flatMap(v=>v.map(x=>x[12])),...SH.L.map(x=>x[12])]);
  if(n!=null)txt=`<span class="chip trc"><b>${n}</b> within ${dl} of a major bike trail</span>`;
  if(m==="trails"){const k=TR.L.filter(x=>WT.t[x[11]]).length; if(k)txt=`<span class="chip"><b>${k}</b> also on the water</span>`}
  if(txt)document.getElementById("facts").insertAdjacentHTML("beforeend",txt);
}
setMode=(f=>function(m){f(m);wtFacts(m)})(setMode);
document.getElementById("wtd").addEventListener("change",()=>setMode(mode));
document.getElementById("wtboth").addEventListener("change",()=>setMode(mode));
document.querySelectorAll(".rundate").forEach(e=>e.textContent=fmtD(e.textContent));
document.querySelectorAll(".shdate").forEach(e=>e.textContent=fmtD(SH.date));
document.querySelectorAll(".trdate").forEach(e=>e.textContent=fmtD(TR.date));
document.querySelectorAll(".ogdate").forEach(e=>e.textContent=fmtD(OG.date));
document.querySelectorAll(".rfdate").forEach(e=>e.textContent=fmtD(RF.date));
document.querySelectorAll(".mldate").forEach(e=>e.textContent=fmtD(ML.date));
document.querySelectorAll(".landdate").forEach(e=>e.textContent=fmtD(LAND.date));
document.querySelectorAll(".update").forEach(e=>e.textContent=fmtD(UP.date));
document.querySelectorAll(".upft").forEach(e=>e.textContent=UP.lake_ft);
document.querySelectorAll(".upntu").forEach(e=>e.textContent=UP.river_ntu);
document.querySelectorAll(".upwaters").forEach(e=>e.textContent=UP.waters.toLocaleString());
document.querySelectorAll(".ocdate").forEach(e=>e.textContent=fmtD(OC.date));
document.querySelectorAll(".ockd").forEach(e=>e.textContent=OC.kdmax);
document.querySelectorAll(".ock").forEach(e=>e.textContent=OC.k);
document.querySelectorAll(".mlnl").forEach(e=>e.textContent=ML.nlakes.toLocaleString());
document.querySelectorAll(".mlhi").forEach(e=>{const H=(ML.H||[]).filter(x=>x[18]===0), c={}; H.forEach(x=>c[x[9]]=(c[x[9]]||0)+1);
  const L0=ML.L.filter(x=>x[18]===0), c0={}; L0.forEach(x=>c0[x[9]]=(c0[x[9]]||0)+1);
  const st=Object.keys(c).sort((a,b)=>c[b]-c[a]);
  e.textContent=H.length?`The search also looks above your price range: ${H.length.toLocaleString()} more listings reach a wild lake's shore at over $750,000 (${st.map(s=>`${s} ${c[s]}`).join(", ")}), against ${L0.length.toLocaleString()} at $750,000 or less. ${["WY","OR"].map(s=>`${NAMES[s]||s}: ${c0[s]||0} in range, ${c[s]||0} above`).join("; ")}.`:""});
document.querySelectorAll(".ctdate").forEach(e=>e.textContent=fmtD(CT.date));
setMode(mode);

try{mapMaxInit()}catch(e){}
{const pm=/^#pair=(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/.exec(location.hash); if(pm)setTimeout(()=>pairShow(+pm[1],+pm[2],+pm[3],+pm[4]),300)}
