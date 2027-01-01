/* Clearest Water: the Atlas redesign (Jan 2027). One search over every home on the site (s/atlas/homes.json, built daily by
   pipeline/atlas/build.py), seven settings with one control each, a map and list together, a Field Guide of collections and a
   Waters view. Base maps: CARTO Dark Matter and Voyager (key in ../map-config.js), Mapbox satellite with Esri as the fallback. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const CFG=window.MAP_CONFIG||{}, CKEY=CFG.cartoKey||"";
const MBX="pk.eyJ1IjoiY2hhZC1jb25uZWxsIiwiYSI6ImNteGdrNWZyeDA1dW8zMG9kNDZ5c2xneXAifQ.qD_5RDf72z7uBKsmJGrmQw";
const OSM='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const mobile=()=>matchMedia("(max-width:900px)").matches;
const mi=m=>m==null?"":m<400?Math.round(m*3.281/10)*10+" ft":(m/1609.344).toFixed(m<16093?1:0)+" mi";
const dl=m=>m===400?"¼ mi":m===100||m===200?m+" m":mi(m);
const money=p=>p==null?"":"$"+Math.round(p).toLocaleString();
const moneyK=p=>p>=1e6?"$"+(p/1e6).toFixed(2).replace(/\.?0+$/,"")+"M":"$"+Math.round(p/1e3)+"k";
const NAMES={AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming"};
const SKYN=["0","1a","1b","2a","2b"], SKYW=["Pristine","Near-pristine","Near-pristine","Excellent","Excellent"], QW=["Other","Well built","Custom"];

/* ---------- icons ---------- */
const G={
 w:'<path d="M3 9.5c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0M3 15c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
 s:'<path d="M12 2.8c3.3 4.2 6.2 7.6 6.2 11.2a6.2 6.2 0 0 1-12.4 0c0-3.6 2.9-7 6.2-11.2z" fill="currentColor"/><path d="M9.3 14.6a2.8 2.8 0 0 0 2.7 2.8" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.8" stroke-linecap="round"/>',
 t:'<circle cx="6" cy="16" r="3.6" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="18" cy="16" r="3.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M6 16l4.2-7h6M10.2 9l2.6 7M15 9l3 7M13.5 6h3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
 f:'<path d="M12 2.5l5.2 7.2h-3l4.3 6.3H5.5l4.3-6.3h-3z" fill="currentColor"/><path d="M12 15.5V21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
 k:'<path d="M16.2 3.6a8 8 0 1 0 4.4 12.3 6.6 6.6 0 0 1-4.4-12.3z" fill="currentColor"/><path d="M6.5 3.2l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z" fill="currentColor"/>',
 o:'<path d="M2.5 17c2.4 0 2.6-1.8 5-1.8s2.6 1.8 5 1.8 2.6-1.8 5-1.8 2.6 1.8 4 1.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 12.5c1.6-5.6 9.4-7.4 12.6-2.2-2.4-.9-4.9.2-5.2 2.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
 l:'<path d="M2.5 19.5l6.2-10.2 4 6.3 2.4-3.6 6.4 7.5z" fill="currentColor"/><circle cx="17.5" cy="6" r="2.2" fill="currentColor"/>',
 ck:'<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#0c1315" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
 heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${G[k]}</svg>`;
const COL={w1:"#2fe0e3",w2:"#3aa6a8",w3:"#2a6e70",s:"#4d9bff",t:"#6d7b80",f:"#4fb35e",k:"#9b7cff",o:"#22b8d8",l:"#c88a52"};
const SURF={p:["#6f9bff","Paved"],g:["#e0a040","Gravel"],m:["#5cc46c","Mountain bike"],u:["#8d9a98","Surface not recorded"]};

/* ---------- settings ---------- */
const SETS=[
 {k:"water",f:"w",name:"Water",dot:COL.w1,def:{c:1,a:1}},
 {k:"spring",f:"s",name:"Springs",dot:COL.s,def:{k:1}},
 {k:"trail",f:"t",name:"Trails",dot:"#e0a040",def:{d:400,c:0}},
 {k:"forest",f:"f",name:"Forest",dot:COL.f,def:{d:8047,rf:1}},
 {k:"sky",f:"ks",name:"Dark sky",dot:COL.k,def:{z:4,q:0}},
 {k:"ocean",f:"o",name:"Ocean",dot:COL.o,def:{}},
 {k:"land",f:"l",name:"Landscape",dot:COL.l,def:{m:5}}
];
const TEST={
 water:(h,t)=>!!h.w&&h.w[0]<=t.c&&h.w[1]>=t.a,
 spring:(h,t)=>!!h.s&&(t.k===1||h.s[0]===2),
 trail:(h,t)=>!!h.t&&h.t[0]<=t.d&&(t.c===0||(t.c===1?h.t[3]===1:h.t[3]!==1)),
 forest:(h,t)=>!!h.f&&(h.f[0]===2?!!t.rf:h.f[1]<=t.d),
 sky:(h,t)=>!!h.ks&&h.ks[0]<=t.z&&h.ks[1]>=t.q,
 ocean:h=>!!h.o,
 land:(h,t)=>!!h.l&&h.l[0]>=t.m
};
const DEF={on:{water:true,spring:true},tier:Object.fromEntries(SETS.map(s=>[s.k,{...s.def}])),match:"any",pmin:0,pmax:0,home:"both",acmin:0,
  newd:0,st:"",mf:false,fl:false,cu:false,bn:false,up:false,sort:"best",base:"dark",move:true,ov:{tr:true,wt:true,sp:true,sky:true},view:"map",listMin:false};
let S=Object.assign(JSON.parse(JSON.stringify(DEF)),store.get("atlas.state",{}));
S.tier=Object.assign(JSON.parse(JSON.stringify(DEF.tier)),S.tier||{}); S.ov=Object.assign({...DEF.ov},S.ov||{});
let WF=null, SAVEDONLY=false, Q="";
const SAVED=new Set(store.get("atlas.saved",[]));
const save=()=>store.set("atlas.state",S);

/* ---------- data ---------- */
const ROOT=new URL("..",document.currentScript?document.currentScript.src:location.href).href;   // the site root: app.js lives in atlas/
let H=[], BYID=new Map(), DATE="", TRAILS=[], WAT=[], STB={};
async function fetchJSON(url,onp){
  const r=await fetch(url); if(!r.ok)throw new Error(url+" "+r.status);
  if(!r.body||!onp)return r.json();
  const rd=r.body.getReader(), parts=[]; let n=0;
  for(;;){const {done,value}=await rd.read(); if(done)break; parts.push(value); n+=value.length; onp(n)}
  const all=new Uint8Array(n); let o=0; parts.forEach(p=>{all.set(p,o);o+=p.length});
  return JSON.parse(new TextDecoder().decode(all))}
function decode(d){
  const C=d.cols; DATE=d.date; TRAILS=d.trails||[];
  H=d.rows.map(r=>{const h={};C.forEach((c,i)=>{if(r[i]!=null)h[c]=r[i]});h.u=(h.u||"")+"/home/"+h.id;return h});
  H.forEach(h=>{BYID.set(h.id,h); const b=STB[h.st]||(STB[h.st]=[90,180,-90,-180]); b[0]=Math.min(b[0],h.la);b[1]=Math.min(b[1],h.lo);b[2]=Math.max(b[2],h.la);b[3]=Math.max(b[3],h.lo)});
}
const daysOld=h=>{if(!h.d||!DATE)return 999; return Math.round((Date.parse(DATE)-Date.parse(h.d))/864e5)};

/* ---------- filtering ---------- */
function baseOK(h){
  if(S.pmin&&(h.p||0)<S.pmin)return false; if(S.pmax&&(h.p||0)>S.pmax)return false;
  if(S.home==="house"&&h.k!=="h")return false; if(S.home==="land"&&h.k==="h")return false;
  if(S.acmin&&(h.ac||0)<S.acmin)return false;
  if(S.newd===1&&!h.nw)return false; if(S.newd>1&&daysOld(h)>S.newd)return false;
  if(S.st&&h.st!==S.st)return false;
  if(S.mf&&h.mf)return false; if(S.fl&&((h.fz&&h.fz[0]>=4)||(h.fz&&h.fz[1]>=4)))return false;
  if(S.cu&&!(h.ks&&h.ks[1]===2))return false; if(S.bn&&!(h.ks&&h.ks[2]))return false; if(S.up&&!h.up)return false;
  if(SAVEDONLY&&!SAVED.has(h.id))return false;
  if(Q&&!qOK(h))return false;
  return true}
let QST="";
function qOK(h){
  if(QST)return h.st===QST;
  const hay=(h.a+" "+h.c+" "+h.st+" "+(h.w?h.w[2]:"")+" "+(h.s?h.s[1]:"")+" "+(h.t?h.t[1]:"")+" "+(h.cy||"")+" "+h.u).toLowerCase();
  return Q.split(/\s+/).every(w=>hay.includes(w))}
const activeSets=()=>SETS.filter(s=>S.on[s.k]);
function setOK(h,act){
  if(WF)return (h.w&&h.w[2]===WF.n&&h.st===WF.st)||(h.s&&h.s[1]===WF.n&&h.st===WF.st);
  if(!act.length)return true;
  return S.match==="all"?act.every(s=>TEST[s.k](h,S.tier[s.k])):act.some(s=>TEST[s.k](h,S.tier[s.k]))}
function primary(h,act){
  const order=["water","spring","ocean","forest","sky","land","trail"];
  const a=new Set(act.map(s=>s.k));
  for(const k of order){const s=SETS.find(x=>x.k===k); if(a.has(k)&&TEST[k](h,S.tier[k]))return k}
  for(const k of order){const s=SETS.find(x=>x.k===k); if(h[s.f])return k}
  return "trail"}
const iconKey=(h,k)=>k==="water"?"w"+h.w[0]:{spring:"s",trail:"t",forest:"f",sky:"k",ocean:"o",land:"l"}[k];
function score(h,act){
  let s=0; const sc=h.sc||[0,0,0,0,0,0];
  s+=(3*sc[0]+sc[1]+2*sc[2]+2*sc[3]+sc[4]+sc[5])/10*0.25;
  act.forEach(x=>{if(!TEST[x.k](h,S.tier[x.k]))return;
    if(x.k==="water")s+=(4-h.w[0])*20+(h.w[1]===3?16:h.w[1]===2?6:0);
    else if(x.k==="spring")s+=h.s[0]===2?60:45+(h.s[2]!=null?Math.max(0,15-h.s[2]/400):0);
    else if(x.k==="trail")s+=10+40*(1-Math.min(h.t[0],400)/400);
    else if(x.k==="forest")s+=h.f[0]===1?10+40*(1-Math.min(h.f[1],8047)/8047):30;
    else if(x.k==="sky")s+=(4-h.ks[0])*8+h.ks[1]*12;
    else if(x.k==="ocean")s+=50; else if(x.k==="land")s+=h.l[0]*5});
  return s}
let CUR=[];        // homes passing the filters, sorted
function compute(){
  const act=activeSets();
  const out=[]; for(const h of H){if(baseOK(h)&&setOK(h,act))out.push(h)}
  const so=S.sort;
  if(so==="best"){out.forEach(h=>h._s=score(h,act)); out.sort((a,b)=>b._s-a._s)}
  else if(so==="new")out.sort((a,b)=>(b.nw||0)-(a.nw||0)||String(b.d).localeCompare(String(a.d)));
  else if(so==="plo")out.sort((a,b)=>(a.p||0)-(b.p||0)); else if(so==="phi")out.sort((a,b)=>(b.p||0)-(a.p||0));
  else if(so==="ac")out.sort((a,b)=>(b.ac||0)-(a.ac||0));
  CUR=out; return out}

/* ---------- cards ---------- */
function thumb(h,w,hh){const lat=h.la,lon=h.lo,k=Math.cos(lat*Math.PI/180),r=Math.max(110,Math.min(420,Math.sqrt((h.ac||0.5)*4047)*1.3));
  const dy=r/111320*(hh/w)*1.0, dx=r/111320/k; const b=[lon-dx,lat-dy,lon+dx,lat+dy].map(v=>v.toFixed(6)).join(",");
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${b}&bboxSR=4326&imageSR=3857&size=${w},${hh}&format=jpg&f=image`}
function tagsOf(h){
  const t=[];
  if(h.w)t.push(`<span class="tag t-w${h.w[0]}">${["","Pristine","Clear","Wild"][h.w[0]]} ${h.w[3]==="gl"?"Great Lake":h.w[3]==="wild"?"water":h.w[3]||"water"}</span>`);
  if(h.w&&h.w[1]===3)t.push('<span class="tag t-fr">Frontage ✓</span>');
  if(h.s)t.push(`<span class="tag t-s">${h.s[0]===2?"Spring on the lot":"Spring by water"}</span>`);
  if(h.t)t.push(`<span class="tag t-t">${mi(h.t[0])} to a trail</span>`);
  if(h.f)t.push(`<span class="tag t-f">${h.f[0]===2?"Rainforest":h.f[1]<=400?"Borders old growth":"Old growth "+mi(h.f[1])}</span>`);
  if(h.ks)t.push(`<span class="tag t-k">${SKYW[h.ks[0]]} sky${h.ks[1]?" · "+QW[h.ks[1]]:""}${h.ks[2]?" · barndo":""}</span>`);
  if(h.o)t.push('<span class="tag t-o">Oceanfront</span>');
  if(h.l)t.push(`<span class="tag t-l">Landscape ${h.l[0]}</span>`);
  if(h.up)t.push('<span class="tag t-up">Upscale</span>');
  return t.join("")}
function waterLine(h){
  if(h.w){const w=h.w, on=w[1]===3?"On":w[1]===2?"On":"Near"; return `${on} ${esc(w[2])}${w[4]?" · "+esc(w[4]):""}${w[5]?" · #"+w[5]+" in "+esc(NAMES[h.st]||h.st):""}`}
  if(h.s)return h.s[0]===2?`Springhead on the lot: ${esc(h.s[1])}`:`${esc(h.s[1])}${h.s[2]!=null?" · "+mi(h.s[2])+" by water":""}`;
  if(h.t)return `${mi(h.t[0])} to ${esc(h.t[1]||"a trail")}${h.cy?" · "+esc(h.cy):""}`;
  if(h.f)return h.f[0]===2?esc(h.f[2]):`${esc(h.f[2])} · ${h.f[1]<=400?"borders it":mi(h.f[1])}`;
  if(h.ks)return `Zone ${SKYN[h.ks[0]]} sky · ${QW[h.ks[1]]}`;
  if(h.l)return esc(h.l[1]||"");
  return ""}
function facts(h){return (h.k==="h"?[h.bd!=null?h.bd+" bd":null,h.ba!=null?h.ba+" ba":null,h.sf?h.sf.toLocaleString()+" sq ft":null,h.ac?(+h.ac).toLocaleString()+" ac":null]:["Land",h.ac?(+h.ac).toLocaleString()+" ac":null]).filter(Boolean).join(" · ")}
function acts(h){
  const a=[`<a class="act" href="https://www.redfin.com${esc(h.u)}" target="_blank" rel="noopener">Redfin</a>`,
    `<a class="act" href="https://www.zillow.com/homes/${encodeURIComponent(h.a+", "+h.c+", "+h.st).replace(/%20/g,"-")}_rb/" target="_blank" rel="noopener">Zillow</a>`];
  if(h.s&&h.s[0]===1&&h.s[2]!=null)a.unshift(`<button class="act paddle" data-paddle="${h.id}">${svg("s")}Paddle ${mi(h.s[2])} to the spring</button>`);
  if(h.t)a.unshift(`<button class="act ride" data-ride="${h.id}">${svg("t")}Ride to the trail</button>`);
  return a.join("")}
function cardHTML(h,opt){opt=opt||{};const k=primary(h,activeSets()),ik=iconKey(h,k);
  return `<div class="ph"><img loading="lazy" alt="" src="${thumb(h,opt.pw||256,opt.ph||256)}" onerror="this.remove()">${mkHTML(ik,h.w&&h.w[1]===3)}</div>
  <div class="cb"><div class="pr"><b>${money(h.p)}</b>${h.nw?'<span class="nwb">New</span>':""}<button class="sv" data-save="${h.id}" aria-pressed="${SAVED.has(h.id)}" aria-label="Save">${svg("heart")}</button></div>
  <div class="fx">${facts(h)}</div><div class="ad">${esc(h.a)}, ${esc(h.c)}, ${esc(h.st)}</div>
  <div class="ad" style="color:#8fe5e6">${waterLine(h)}</div><div class="tags">${tagsOf(h)}</div>${opt.acts!==false?`<div class="acts">${acts(h)}</div>`:""}</div>`}
const mkHTML=(ik,fr,sel)=>`<div class="mk ${ik}${sel?" sel":""}">${svg(ik[0])}${fr?`<span class="ck">${svg("ck")}</span>`:""}</div>`;
function pillHTML(h,ik,sel){const bg=COL[ik],fg=ik==="w1"?"#04292a":"#fff";
  return `<span class="pill${h.w&&h.w[1]===3?" fr":""}${sel?" sel":""}"><i style="background:${bg};color:${fg}">${svg(ik[0])}</i>${moneyK(h.p||0)}</span>`}

/* ---------- list ---------- */
let LISTED=[], SHOWN=0, SELID=null;
const PAGE=40;
function renderList(reset){
  const el=$("cards");
  if(reset){el.innerHTML="";SHOWN=0;el.scrollTop=0}
  const next=LISTED.slice(SHOWN,SHOWN+PAGE);
  el.insertAdjacentHTML("beforeend",next.map(h=>`<li class="card${h.id===SELID?" sel":""}" data-id="${h.id}">${cardHTML(h)}</li>`).join(""));
  SHOWN+=next.length;
  $("more").textContent=SHOWN<LISTED.length?`Showing ${SHOWN.toLocaleString()} of ${LISTED.length.toLocaleString()}`:LISTED.length?"That's all of them":"No homes match. Try turning a setting off, or Any instead of All."}
function listVisible(){
  if(!MAP)return CUR;
  if(!S.move)return CUR;
  const b=MAP.getBounds().pad(0.02); return CUR.filter(h=>b.contains([h.la,h.lo]))}
function updateList(){
  LISTED=listVisible();
  const n=LISTED.length, tot=CUR.length;
  $("count").textContent=`${n.toLocaleString()} home${n===1?"":"s"}${S.move&&MAP&&n!==tot?" in view":""}`;
  const act=activeSets(), fr=LISTED.filter(h=>h.w&&h.w[1]===3).length;
  $("countsub").textContent=WF?`On ${WF.n}`:(act.length?act.map(s=>chipLabel(s)).join(S.match==="all"?" and ":" or "):"Every setting, nothing filtered")+(S.move&&MAP&&n!==tot?` · ${tot.toLocaleString()} in all`:"")+(fr?` · ${fr.toLocaleString()} with frontage ✓`:"");
  $("listn").textContent=n.toLocaleString();
  renderList(true)}

/* ---------- chips and popovers ---------- */
function chipLabel(s){const t=S.tier[s.k];
  switch(s.k){
   case "water":return `Water ${["","pristine","clear+","any clarity"][t.c]}${t.a===3?", frontage ✓":t.a===2?", on it":""}`;
   case "spring":return t.k===2?"Spring on the lot":"Springs";
   case "trail":return `Trail within ${dl(t.d)}${t.c===1?", cities":t.c===2?", outside cities":""}`;
   case "forest":return t.d<=400?"Bordering old growth":`Old growth within ${mi(t.d)}${t.rf?" or rainforest":""}`;
   case "sky":return `Sky zone 0${t.z?"–"+SKYN[t.z]:""}${t.q?", "+QW[t.q].toLowerCase()+"+":""}`;
   case "ocean":return "Oceanfront";
   case "land":return `Landscape ${t.m}+`}}
function chipSub(s){const t=S.tier[s.k];
  return {water:["","Pristine","Clear+","Any"][t.c],spring:t.k===2?"On the lot":"By water",trail:dl(t.d),forest:t.d<=400?"Bordering":mi(t.d),
    sky:"0–"+SKYN[t.z],ocean:"",land:t.m+"+"}[s.k]}
function renderChips(){
  const base=H.filter(baseOK);
  $("chips").innerHTML=SETS.map(s=>{const n=base.reduce((a,h)=>a+(TEST[s.k](h,S.tier[s.k])?1:0),0);
    return `<button class="chip" data-set="${s.k}" aria-pressed="${!!S.on[s.k]}" title="${esc(chipLabel(s))}"><span class="dot" style="background:${s.dot}"></span>${s.name}${S.on[s.k]&&chipSub(s)?` <small>${chipSub(s)}</small>`:""} <span class="n">${n.toLocaleString()}</span></button>`}).join("");
  document.querySelectorAll("[data-match]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.match===S.match)));
  const pset=S.pmin||S.pmax, hset=S.home!=="both"||S.acmin, mset=S.st||S.mf||S.fl||S.cu||S.bn||S.up;
  $("b-price").textContent=pset?`${S.pmin?moneyK(S.pmin):"Any"} – ${S.pmax?moneyK(S.pmax):"any"}`:"Price"; $("b-price").classList.toggle("set",!!pset);
  $("b-home").textContent=hset?`${{both:"Homes & land",house:"Houses",land:"Land"}[S.home]}${S.acmin?", "+S.acmin+"+ ac":""}`:"Home"; $("b-home").classList.toggle("set",!!hset);
  $("b-new").textContent=S.newd?{1:"New today",3:"Last 3 days",7:"This week"}[S.newd]:"New"; $("b-new").classList.toggle("set",!!S.newd);
  const mc=[S.st,S.mf,S.fl,S.cu,S.bn,S.up].filter(Boolean).length; $("b-more").textContent=mc?`More · ${mc}`:"More"; $("b-more").classList.toggle("set",!!mc);
  $("newtoday").setAttribute("aria-pressed",String(S.newd===1));
  const nt=H.filter(h=>h.nw).length; $("newtoday").querySelector("span").textContent=`${nt.toLocaleString()} new today`;
  $("savedn").textContent=SAVED.size||""; $("saved").setAttribute("aria-pressed",String(SAVEDONLY))}
const segs=(key,opts,cur)=>`<div class="segs" role="radiogroup">${opts.map(([v,l,s])=>`<button role="radio" data-k="${key}" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${l}${s!=null?`<small>${s}</small>`:""}</button>`).join("")}</div>`;
function cnt(k,t){return H.reduce((a,h)=>a+(baseOK(h)&&TEST[k](h,t)?1:0),0).toLocaleString()}
function popHTML(kind){
  const s=SETS.find(x=>x.k===kind);
  if(s){const t=S.tier[kind], on=!!S.on[kind];
    let body="";
    if(kind==="water")body=`<div class="lbl">Clarity</div>${segs("c",[[1,"Pristine",cnt("water",{...t,c:1})],[2,"Clear",cnt("water",{...t,c:2})],[3,"Wild",cnt("water",{...t,c:3})]],t.c)}
      <div class="help">Pristine: ranked lakes measured 20 ft or clearer and rivers under 1.5 NTU. Clear adds lakes of 15–20 ft, rivers to 3 NTU and the Great Lakes shore. Wild adds lakes clear by satellite, wild and alpine lakes and unnamed ponds.</div>
      <div class="lbl">Access</div>${segs("a",[[3,"Frontage ✓",cnt("water",{...t,a:3})],[2,"On the water",cnt("water",{...t,a:2})],[1,"Near",cnt("water",{...t,a:1})]],t.a)}
      <div class="help">Frontage ✓: the county parcel map shows the lot reaching the water.</div>`;
    if(kind==="spring")body=`<div class="lbl">Spring</div>${segs("k",[[1,"By water",cnt("spring",{k:1})],[2,"On the lot",cnt("spring",{k:2})]],t.k)}<div class="help">By water: a clear spring you can reach from the house along a mapped stream or river, with the paddle route on the map. On the lot: a springhead on the property.</div>`;
    if(kind==="trail")body=`<div class="lbl">Within</div>${segs("d",[[100,"100 m"],[200,"200 m"],[400,"¼ mile"]],t.d)}<div class="lbl">Where</div>${segs("c",[[0,"Anywhere"],[1,"Cities 200k+"],[2,"Outside"]],t.c)}
      <div class="swl">${Object.values(SURF).map(([c,l])=>`<span><i style="border-color:${c}"></i>${l}</span>`).join("")}</div><div class="help">Surface is shown by colour on the map, not filtered.</div>`;
    if(kind==="forest")body=`<div class="lbl">Old growth</div>${segs("d",[[8047,"Within 5 mi"],[1609,"Within 1 mi"],[400,"Bordering"]],t.d)}<label class="ck"><input type="checkbox" data-kc="rf"${t.rf?" checked":""}> Include rainforest country</label>`;
    if(kind==="sky")body=`<div class="lbl">Sky</div>${segs("z",[[0,"Zone 0"],[2,"0–1b"],[4,"0–2b"]],t.z)}<div class="lbl">Build quality</div>${segs("q",[[0,"Any"],[1,"Well built+"],[2,"Custom"]],t.q)}<div class="help">Houses on 5+ acres. Zone 0 is a pristine sky; 2b is still excellent.</div>`;
    if(kind==="ocean")body=`<div class="help">Direct frontage on the open Atlantic or Pacific where the water reads clear from satellite.</div>`;
    if(kind==="land")body=`<div class="lbl">Landscape score</div>${segs("m",[[5,"5 and up"],[7,"7 and up"],[9,"9 and up"]],t.m)}<div class="help">Creeks, waterfalls, springs, rock, relief and architecture found on or by the lot, scored out of 10.</div>`;
    return `<h3><span class="dot" style="background:${s.dot}"></span>${s.name}</h3><p class="psub">${esc(chipLabel(s))}</p>${body}
      <div class="row2"><button data-act="toggle">${on?"Turn off":"Cancel"}</button><button class="go" data-act="on">${on?"Done":"Turn on"}</button></div>`}
  if(kind==="price"){const P=[0,100000,150000,200000,250000,300000,400000,500000,600000,750000,1000000,1250000];
    const o=(sel,z)=>P.map(v=>`<option value="${v}"${v===sel?" selected":""}>${v?moneyK(v):z}</option>`).join("");
    return `<h3>Price</h3><p class="psub">Every listing on the site is $100k to $1.25M.</p><div class="two"><label style="flex:1"><span class="lbl">Min</span><select data-f="pmin">${o(S.pmin,"No min")}</select></label><label style="flex:1"><span class="lbl">Max</span><select data-f="pmax">${o(S.pmax,"No max")}</select></label></div><div class="row2"><button class="go" data-act="close">Done</button></div>`}
  if(kind==="home")return `<h3>Home</h3><div class="lbl">Type</div>${segs("home",[["both","Both"],["house","Houses"],["land","Land"]],S.home)}<div class="lbl">Land</div><select data-f="acmin">${[0,1,2,5,10,20,40].map(v=>`<option value="${v}"${v===S.acmin?" selected":""}>${v?v+"+ acres":"Any size"}</option>`).join("")}</select><div class="row2"><button class="go" data-act="close">Done</button></div>`;
  if(kind==="new")return `<h3>New listings</h3>${segs("newd",[[0,"All"],[1,"Today"],[3,"3 days"],[7,"Week"]],S.newd)}<div class="help">Today means new since the last daily refresh (${esc(DATE)}).</div><div class="row2"><button class="go" data-act="close">Done</button></div>`;
  if(kind==="more"){const sts=[...new Set(H.map(h=>h.st))].sort();
    return `<h3>More</h3><div class="lbl">State</div><select data-f="st"><option value="">All states</option>${sts.map(s=>`<option value="${s}"${s===S.st?" selected":""}>${esc(NAMES[s]||s)}</option>`).join("")}</select>
    <label class="ck"><input type="checkbox" data-c="mf"${S.mf?" checked":""}> Hide manufactured and mobile homes</label>
    <label class="ck"><input type="checkbox" data-c="fl"${S.fl?" checked":""}> Hide homes in a 100-year flood zone</label>
    <label class="ck"><input type="checkbox" data-c="cu"${S.cu?" checked":""}> Custom-built only (dark sky houses)</label>
    <label class="ck"><input type="checkbox" data-c="bn"${S.bn?" checked":""}> Barndominiums only</label>
    <label class="ck"><input type="checkbox" data-c="up"${S.up?" checked":""}> Upscale only ($750k+ on the clearest water)</label>
    <div class="row2"><button class="go" data-act="close">Done</button></div>`}
  return ""}
let POP=null, POPBTN=null;
function openPop(kind,btn){
  const p=$("pop"); POP=kind; POPBTN=btn; p.innerHTML=popHTML(kind); p.hidden=false;
  if(!mobile()){const r=btn.getBoundingClientRect(); const w=p.offsetWidth; p.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left))+"px"; p.style.top=(r.bottom+8)+"px"; p.style.bottom="auto"; p.style.right="auto"}
  else{p.style.left=p.style.right=p.style.bottom="";p.style.top=""}
  const f=p.querySelector("button[aria-pressed=true],select,button.go"); if(f)f.focus({preventScroll:true})}
function closePop(){$("pop").hidden=true; if(POPBTN)POPBTN.focus({preventScroll:true}); POP=null}
$("pop").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b)return; const s=SETS.find(x=>x.k===POP);
  if(b.dataset.k!=null){const k=b.dataset.k, v=isNaN(+b.dataset.v)?b.dataset.v:+b.dataset.v;
    if(s){S.tier[POP][k]=v; S.on[POP]=true} else S[k]=v;
    apply(); $("pop").innerHTML=popHTML(POP); const nb=document.querySelector(`[data-set="${POP}"]`); if(nb)POPBTN=nb; return}
  const a=b.dataset.act;
  if(a==="toggle"){if(s)S.on[POP]=false; apply(); closePop()}
  if(a==="on"){if(s)S.on[POP]=true; apply(); closePop()}
  if(a==="close")closePop()});
$("pop").addEventListener("change",e=>{const t=e.target;
  if(t.dataset.f){S[t.dataset.f]=t.dataset.f==="st"?t.value:+t.value; if(t.dataset.f==="st"&&t.value)fitState(t.value)}
  if(t.dataset.c)S[t.dataset.c]=t.checked;
  if(t.dataset.kc){S.tier[POP][t.dataset.kc]=t.checked?1:0; S.on[POP]=true}
  apply()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("pop").hidden)closePop()});
document.addEventListener("pointerdown",e=>{if(!$("pop").hidden&&!e.target.closest("#pop")&&!e.target.closest("[data-pop],[data-set]"))closePop()});
$("bar").addEventListener("click",e=>{
  const c=e.target.closest("[data-set]"); if(c){const k=c.dataset.set; if(!S.on[k]&&!mobile()){S.on[k]=true; WF=null; apply()} openPop(k,document.querySelector(`[data-set="${k}"]`)||c); return}
  const m=e.target.closest("[data-match]"); if(m){S.match=m.dataset.match; apply(); return}
  const p=e.target.closest("[data-pop]"); if(p){openPop(p.dataset.pop,p); return}
  if(e.target.closest("#reset")){const keep={base:S.base,ov:S.ov,view:S.view,move:S.move,listMin:S.listMin};S=Object.assign(JSON.parse(JSON.stringify(DEF)),keep);WF=null;SAVEDONLY=false;$("q").value="";Q="";QST="";apply()}});
$("newtoday").onclick=()=>{S.newd=S.newd===1?0:1; if(S.newd===1)Object.keys(S.on).forEach(k=>S.on[k]=false); apply()};
$("saved").onclick=()=>{SAVEDONLY=!SAVEDONLY; apply()};
$("sort").onchange=()=>{S.sort=$("sort").value; apply()};
let qT=null;
$("q").addEventListener("input",()=>{clearTimeout(qT); qT=setTimeout(()=>{
  const v=$("q").value.trim().toLowerCase(); Q=v; QST="";
  const code=Object.keys(NAMES).find(k=>k.toLowerCase()===v||NAMES[k].toLowerCase()===v); if(code){QST=code; fitState(code)}
  apply(); if(Q&&!QST&&CUR.length&&CUR.length<800&&MAP)fitHomes(CUR)},250)});

/* ---------- apply ---------- */
function apply(){save(); compute(); renderChips(); if(MAP)drawMarkers(); if(MAP&&Q&&CUR.length&&CUR.length<3000&&S.move&&!CUR.some(h=>MAP.getBounds().contains([h.la,h.lo])))fitHomes(CUR); updateList(); if(S.view==="guide")renderGuide(); $("sort").value=S.sort;
  const wf=$("wfilter"); if(WF){wf.hidden=false; wf.innerHTML=`On ${esc(WF.n)}, ${esc(NAMES[WF.st]||WF.st)} <button aria-label="Clear">×</button>`} else wf.hidden=true}
$("wfilter").addEventListener("click",e=>{if(e.target.closest("button")){WF=null;apply()}});

/* ---------- map ---------- */
let MAP=null, GRP=null, MK=new Map(), BASE=[], LAB=null, OV=null, REND=null;
function carto(style,labels){return L.tileLayer(`https://basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png${CKEY?"?key="+encodeURIComponent(CKEY):""}`,
  labels?{maxZoom:20,pane:"labels"}:{maxZoom:20,attribution:`${OSM}, © <a href="https://carto.com/attributions">CARTO</a>`})}
function mbx(id){return L.tileLayer(`https://api.mapbox.com/styles/v1/mapbox/${id}/tiles/512/{z}/{x}/{y}@2x?access_token=${MBX}`,{tileSize:512,zoomOffset:-1,maxZoom:20,attribution:'© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> '+OSM})}
const esriSat=()=>L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"Imagery: Esri, Maxar, Earthstar Geographics"});
const esriRef=()=>L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,pane:"labels",opacity:.9});
const BASES={dark:{name:"Dark",dark:1},light:{name:"Light"},sat:{name:"Satellite",dark:1,sat:1},topo:{name:"Topo"}};
function setBase(id){
  if(!BASES[id])id="dark"; S.base=id; save(); BASE.forEach(l=>MAP.removeLayer(l)); BASE=[];
  if(id==="dark")BASE=[carto("dark_nolabels"),carto("dark_only_labels",1)];
  if(id==="light")BASE=[carto("rastertiles/voyager_nolabels"),carto("rastertiles/voyager_only_labels",1)];
  if(id==="topo")BASE=[L.tileLayer("https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}",{maxNativeZoom:16,maxZoom:19,attribution:"USGS The National Map"})];
  if(id==="sat"){const m=mbx("satellite-streets-v12"); let bad=0;
    m.on("tileerror",()=>{if(++bad===6&&S.base==="sat"){MAP.removeLayer(m); BASE=[esriSat(),esriRef()]; BASE.forEach(l=>l.addTo(MAP))}}); BASE=[m]}
  BASE.forEach(l=>l.addTo(MAP)); drawOverlays(true); drawSky(); renderLayers()}
function renderLayers(){
  $("layers").innerHTML=`<h3>Map</h3><div class="bases">${Object.entries(BASES).map(([k,b])=>`<button data-base="${k}" aria-pressed="${k===S.base}">${b.name}</button>`).join("")}</div>
   <h3>Show</h3><label><input type="checkbox" data-ov="tr"${S.ov.tr?" checked":""}> Bike trails, by surface</label><label><input type="checkbox" data-ov="wt"${S.ov.wt?" checked":""}> Ranked clear water</label><label><input type="checkbox" data-ov="sp"${S.ov.sp?" checked":""}> Springs</label><label title="${S.base==="dark"?"":"Shown on the dark map only"}"${S.base==="dark"?"":' class="off"'}><input type="checkbox" data-ov="sky"${S.ov.sky?" checked":""}${S.base==="dark"?"":" disabled"}> Dark sky shading${S.base==="dark"?"":" <small>(dark map)</small>"}</label><a class="classic" href="${ROOT}s/classic.html">Classic site, with the old tabs →</a>`;
  renderLegend()}
function renderLegend(){
  const act=activeSets(), rows=[];
  const mini=ik=>`<span class="mini">${mkHTML(ik,false)}</span>`;
  if(S.on.water)rows.push(`<div class="r">${mini("w1")}Pristine ${mini("w2")}Clear ${mini("w3")}Wild</div>`);
  act.filter(s=>s.k!=="water").forEach(s=>rows.push(`<div class="r">${mini(iconKey({w:[1]},s.k))}${esc(s.name)}</div>`));
  if(S.ov.tr&&(S.on.trail||MAP&&MAP.getZoom()>=9))rows.push(`<div class="r">${Object.values(SURF).slice(0,3).map(([c,l],i)=>`<span class="ln${i===2?" d":""}" style="border-color:${c}"></span>${l}`).join(" ")}</div>`);
  if(skyOn())rows.push(`<div class="r sk"><span class="skbar"></span><span class="skl"><i>Darkest sky</i><i>City glow</i></span></div>`);
  $("legend").innerHTML=`<button class="lh" aria-expanded="${!S.legMin}">Key <span>${S.legMin?"▸":"▾"}</span></button>`+(S.legMin?"":rows.join("")||`<div class="r">Tap a setting above to choose what to show</div>`)}
$("legend").addEventListener("click",e=>{if(e.target.closest(".lh")){S.legMin=!S.legMin; save(); renderLegend()}});
$("layersbtn").onclick=()=>{const L_=$("layers"),o=L_.hidden; L_.hidden=!o; $("layersbtn").setAttribute("aria-expanded",String(o))};
$("layers").addEventListener("click",e=>{const b=e.target.closest("[data-base]"); if(b)setBase(b.dataset.base)});
$("layers").addEventListener("change",e=>{const k=e.target.dataset.ov; if(k){S.ov[k]=e.target.checked; save(); if(k==="sky")drawSky(); else drawOverlays(true); renderLegend()}});
$("moveck").checked=!!S.move; $("moveck").onchange=()=>{S.move=$("moveck").checked; save(); updateList()};
$("locbtn").onclick=()=>{if(!navigator.geolocation)return; navigator.geolocation.getCurrentPosition(p=>{MAP.setView([p.coords.latitude,p.coords.longitude],10)},()=>{},{timeout:8000})};

function iconFor(h,z,sel){const ik=iconKey(h,primary(h,ACT));
  return z>=13?L.divIcon({className:"",html:pillHTML(h,ik,sel),iconSize:[0,0]}):L.divIcon({className:"",html:mkHTML(ik,h.w&&h.w[1]===3,sel),iconSize:[28,28]})}
let ACT=[], ZL=null;
function marker(h){let m=MK.get(h.id); if(m)return m;
  m=L.marker([h.la,h.lo],{keyboard:false,riseOnHover:true}); m.h=h; MK.set(h.id,m);
  m.on("click",()=>select(h.id,true)); return m}
function drawMarkers(){
  ACT=activeSets(); const z=MAP.getZoom(); ZL=z>=13;
  GRP.clearLayers(); const ms=CUR.map(h=>{const m=marker(h); m.setIcon(iconFor(h,z,h.id===SELID)); return m}); GRP.addLayers(ms); renderLegend()}
function refreshIcons(){const z=MAP.getZoom(), pill=z>=13; if(pill===ZL)return; ZL=pill; CUR.forEach(h=>{const m=MK.get(h.id); if(m)m.setIcon(iconFor(h,z,h.id===SELID))})}
function initMap(){
  setTimeout(()=>{MAP.on("popupopen",()=>$("mapbox").classList.add("popopen")); MAP.on("popupclose",()=>$("mapbox").classList.remove("popopen"))},0);
  MAP=L.map("map",{zoomControl:false,preferCanvas:false,zoomSnap:.5,worldCopyJump:true,minZoom:3,maxZoom:20}).setView(store.get("atlas.view",[39.5,-96,4.5]).slice(0,2),store.get("atlas.view",[39.5,-96,4.5])[2]);
  L.control.zoom({position:"bottomright"}).addTo(MAP);
  MAP.createPane("labels"); MAP.getPane("labels").style.zIndex=450; MAP.getPane("labels").style.pointerEvents="none";
  REND=L.canvas({padding:.5,tolerance:5}); OV=L.layerGroup().addTo(MAP);
  GRP=L.markerClusterGroup({chunkedLoading:true,showCoverageOnHover:false,spiderfyOnMaxZoom:true,disableClusteringAtZoom:17,
    maxClusterRadius:z=>z<12?50:z<13?36:70,
    iconCreateFunction:c=>{const ms=c.getAllChildMarkers(),cnt={};ms.forEach(m=>{const k=iconKey(m.h,primary(m.h,ACT));cnt[k]=(cnt[k]||0)+1});
      const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0], n=ms.length, s=n<10?34:n<100?40:n<1000?46:52;
      return L.divIcon({className:"",html:`<div class="cl" style="--ring:${COL[top]};width:${s}px;height:${s}px">${n>=1000?(n/1000).toFixed(n<10000?1:0)+"k":n}</div>`,iconSize:[s,s]})}});
  MAP.addLayer(GRP);
  setBase(S.base);
  let mT=null;
  MAP.on("moveend",()=>{const c=MAP.getCenter(); store.set("atlas.view",[+c.lat.toFixed(4),+c.lng.toFixed(4),MAP.getZoom()]);
    refreshIcons(); clearTimeout(mT); mT=setTimeout(()=>{if(S.move)updateList(); drawOverlays(false); renderLegend()},120)});
  MAP.on("click",()=>{if(!$("layers").hidden){$("layers").hidden=true;$("layersbtn").setAttribute("aria-expanded","false")}})}
function fitHomes(list){if(!list.length)return; const b=L.latLngBounds(list.map(h=>[h.la,h.lo])); MAP.fitBounds(b,{padding:[40,40],maxZoom:14})}
function fitState(st){const b=STB[st]; if(b&&MAP)MAP.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:[30,30]})}

/* selection */
function select(id,fromMap){
  const h=BYID.get(id); if(!h)return; const prev=SELID; SELID=id;
  [prev,id].forEach(x=>{const m=MK.get(x),hh=BYID.get(x); if(m&&hh&&GRP.hasLayer(m))m.setIcon(iconFor(hh,MAP.getZoom(),x===SELID))});
  document.querySelectorAll(".card.sel").forEach(c=>c.classList.remove("sel"));
  const c=document.querySelector(`.card[data-id="${id}"]`); if(c){c.classList.add("sel"); if(fromMap&&!mobile())c.scrollIntoView({block:"nearest",behavior:"smooth"})}
  const m=MK.get(id); if(!m)return;
  const open=()=>{const p=L.popup({maxWidth:320,minWidth:300,autoPanPadding:[30,80],offset:[0,-10]}).setLatLng([h.la,h.lo]).setContent(`<div class="card">${cardHTML(h,{pw:600,ph:280})}</div>`).openOn(MAP); skyLine(p,h)};
  if(fromMap)open(); else{GRP.zoomToShowLayer(m,()=>{open()})}}
$("cards").addEventListener("click",e=>{
  if(e.target.closest("a,button"))return; const c=e.target.closest(".card"); if(!c)return;
  const h=BYID.get(c.dataset.id); if(mobile())$("list").className="peek";
    addEventListener("resize",()=>{const l=$("list"); if(mobile()&&!l.className)l.className="peek"; if(!mobile())l.className=""; MAP&&MAP.invalidateSize()}); if(MAP.getZoom()<13)MAP.setView([h.la,h.lo],14); select(c.dataset.id,false)});
$("cards").addEventListener("scroll",()=>{const el=$("cards"); if(el.scrollTop+el.clientHeight>el.scrollHeight-400&&SHOWN<LISTED.length)renderList(false)});
function setListMin(v){S.listMin=v; save(); $("v-map").classList.toggle("nolist",v); $("listopen").hidden=!v; if(MAP)setTimeout(()=>MAP.invalidateSize({pan:false}),260)}
$("listhide").onclick=()=>setListMin(true); $("listopen").onclick=()=>setListMin(false);
$("sheetbtn").onclick=()=>{const l=$("list"); l.className=l.classList.contains("peek")?"":l.classList.contains("full")?"peek":"full"};
document.addEventListener("click",e=>{
  const sv=e.target.closest("[data-save]"); if(sv){e.preventDefault(); const id=sv.dataset.save; SAVED.has(id)?SAVED.delete(id):SAVED.add(id); store.set("atlas.saved",[...SAVED]);
    document.querySelectorAll(`[data-save="${id}"]`).forEach(b=>b.setAttribute("aria-pressed",String(SAVED.has(id)))); $("savedn").textContent=SAVED.size||""; return}
  const pd=e.target.closest("[data-paddle]"); if(pd){e.preventDefault(); paddle(pd.dataset.paddle); return}
  const rd=e.target.closest("[data-ride]"); if(rd){e.preventDefault(); ride(rd.dataset.ride); return}});

/* ---------- overlays: trails by surface, ranked water, springs (map/st/<state>.json) ---------- */
const STC={}, STL={};
function dec(a,sc){const o=new Array(a.length/2);let x=0,y=0;for(let i=0,j=0;i<a.length;i+=2,j++){x+=a[i];y+=a[i+1];o[j]=[y/sc,x/sc]}return o}
function loadState(st){if(STC[st])return STC[st];
  STC[st]=fetch(`${ROOT}map/st/${st}.json`).then(r=>r.ok?r.json():null).then(d=>{if(!d)return null;
    const o={tr:[],wt:[],hd:d.hd||[]};
    (d.tr||[]).forEach(([tid,ty,seg,e])=>o.tr.push([ty,dec(e,1e5)]));
    (d.wt||[]).forEach(([grp,wi,kind,nm,ps,ls])=>{(ps||[]).forEach(p=>o.wt.push([nm,p.map(r=>dec(r,1e5))]))});
    return o}).catch(()=>null);
  return STC[st]}
let OVKEY="";

/* ---------- dark sky shading: David Lorenz's Light Pollution Atlas 2025 (the Dark Sky tab's grid, 1/60 degree,
   zones 0 = pristine … 14 = brightest city, 15 = outside the US). Drawn on the dark map only: the darkest skies get a
   violet wash, rural skies fade to nothing, and suburbs and cities a faint amber glow. Approximate by design: each
   tile is painted from a coarse grid and smoothed, so zone edges blur the way sky brightness does. */
let SKYURL="", SKYG=null, SKYL=null;
const skyOn=()=>S.ov.sky&&S.base==="dark"&&!!SKYURL;
const SKYC=[[132,96,255,.30],[127,99,255,.27],[122,103,255,.24],[110,112,255,.19],[100,120,250,.14],[92,128,236,.08],[88,130,226,.04],
  [0,0,0,0],[0,0,0,0],[255,176,70,.05],[255,170,64,.08],[255,160,58,.11],[255,150,52,.14],[255,140,48,.17],[255,132,44,.20],[0,0,0,0]];
function skyData(){
  if(!SKYG)SKYG=fetch(SKYURL).then(r=>r.json()).then(async d=>{const o={};
    for(const [k,g] of Object.entries(d)){const bin=atob(g.b), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
      o[k]=Object.assign({},g,{z:new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())})}
    return o}).catch(()=>null);
  return SKYG}
function skyGrid(D,lat,lon){for(const g of Object.values(D)){const c=(lon-g.w)*g.res, r=(g.n-lat)*g.res;
  if(c>=0&&r>=0&&c<g.cols&&r<g.rows)return g} return null}
// bilinear blend of the four nearest cells' colours, so the wash is a smooth gradient rather than grid squares
function skyRGBA(g,lat,lon,out){const c=(lon-g.w)*g.res-.5, r=(g.n-lat)*g.res-.5, c0=Math.floor(c), r0=Math.floor(r), fx=c-c0, fy=r-r0;
  let R=0,G=0,B=0,A=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const cc=Math.min(g.cols-1,Math.max(0,c0+i)), rr=Math.min(g.rows-1,Math.max(0,r0+j));
    const k=SKYC[g.z[rr*g.cols+cc]], w=(i?fx:1-fx)*(j?fy:1-fy)*k[3]; R+=k[0]*w; G+=k[1]*w; B+=k[2]*w; A+=w}
  if(A>0){out[0]=R/A;out[1]=G/A;out[2]=B/A} out[3]=A*255}
const skyFade=z=>z<=6?1:z>=13?.45:1-(z-6)*.55/7;
// the night sky at the listing, as the classic site showed it: the atlas zone, what it means, and the modelled sky brightness
const SKYZN=["0","1a","1b","2a","2b","3a","3b","4a","4b","5a","5b","6a","6b","7a","7b"],
  SKYZW=["pristine","near-pristine","near-pristine","excellent","excellent","rural, some glow","rural, some glow","rural-suburban","rural-suburban","suburban","suburban","bright suburban","bright suburban","city","city"],
  SKYZM=["darker than 21.99","21.93–21.99","21.89–21.93","21.81–21.89","21.69–21.81","21.51–21.69","21.25–21.51","20.91–21.25","20.49–20.91","20.02–20.49","19.50–20.02","18.95–19.50","18.38–18.95","17.80–18.38","brighter than 17.80"];
function skyAt(D,lat,lon){const g=skyGrid(D,lat,lon); if(!g)return null; const v=g.z[Math.floor((g.n-lat)*g.res)*g.cols+Math.floor((lon-g.w)*g.res)]; return v<15?v:null}
function skyLine(p,h){if(!SKYURL)return;
  skyData().then(D=>{if(!D||!p.isOpen())return; const c=p.getContent(); if(typeof c!=="string"||c.includes("skyln"))return;
    const v=skyAt(D,h.la,h.lo); if(v==null)return;
    const html=`<div class="skyln"><span class="skd" style="background:${v<5?"#8a63ff":v<7?"#5b7fd6":v<9?"#5a6770":"#ff9a3c"}"></span>Night sky: <b>zone ${SKYZN[v]}</b>, ${SKYZW[v]} · ${SKYZM[v]} mag/arcsec²</div>`;
    // into the pop-up's own content (Leaflet redraws a pop-up from its content, so a line added to the page alone is lost)
    const i=c.indexOf('<div class="acts">'), k=i>=0?i:c.lastIndexOf("</div></div>");
    p.setContent(c.slice(0,k)+html+c.slice(k))}).catch(e=>console.warn("night sky line:",e))}
function drawSky(){
  if(!MAP)return;
  if(!skyOn()){if(SKYL){MAP.removeLayer(SKYL);SKYL=null} return}
  if(SKYL)return;
  if(!MAP.getPane("sky")){const p=MAP.createPane("sky"); p.style.zIndex=350; p.style.pointerEvents="none"}
  skyData().then(D=>{if(!D||!skyOn()||SKYL)return;
    const Sky=L.GridLayer.extend({createTile(co){
      const N=co.z>=9?128:64, t=document.createElement("canvas"); t.width=t.height=256;
      const sm=document.createElement("canvas"); sm.width=sm.height=N; const cx=sm.getContext("2d"), im=cx.createImageData(N,N);
      const n=2**co.z, lon=x=>(co.x+x/N)/n*360-180, lat=y=>{const m=Math.PI*(1-2*(co.y+y/N)/n); return Math.atan(Math.sinh(m))*180/Math.PI};
      const px=[0,0,0,0], f=skyFade(co.z);
      for(let y=0;y<N;y++){const la=lat(y+.5); for(let x=0;x<N;x++){const lo=lon(x+.5), g=skyGrid(D,la,lo); if(!g)continue; skyRGBA(g,la,lo,px); const i=(y*N+x)*4;
        im.data[i]=px[0];im.data[i+1]=px[1];im.data[i+2]=px[2];im.data[i+3]=Math.round(px[3]*f)}}
      cx.putImageData(im,0,0); const tc=t.getContext("2d"); tc.imageSmoothingEnabled=true; tc.imageSmoothingQuality="high"; tc.drawImage(sm,0,0,256,256);
      return t}});
    SKYL=new Sky({pane:"sky",minZoom:3,maxNativeZoom:12,maxZoom:20,opacity:1,attribution:'Sky: <a href="https://djlorenz.github.io/astronomy/lp/" target="_blank" rel="noopener">Light Pollution Atlas 2025, D. Lorenz</a>'}).addTo(MAP);
    renderLegend()})}
function drawOverlays(force){
  if(!MAP)return; const z=MAP.getZoom(), b=MAP.getBounds();
  if(z<9){if(OVKEY){OV.clearLayers();OVKEY=""}return}
  const sts=Object.entries(STB).filter(([s,bb])=>b.intersects([[bb[0]-.4,bb[1]-.4],[bb[2]+.4,bb[3]+.4]])).map(([s])=>s).sort();
  const key=sts.join(",")+"|"+S.base+"|"+JSON.stringify(S.ov)+"|"+(z>=12?1:0);
  if(!force&&key===OVKEY)return; OVKEY=key;
  Promise.all(sts.map(loadState)).then(ds=>{if(OVKEY!==key)return; OV.clearLayers(); const dark=!!BASES[S.base].dark, sat=!!BASES[S.base].sat, w=z>=12?3.6:2.6;
    ds.forEach(d=>{if(!d)return;
      if(S.ov.wt)d.wt.forEach(([nm,rings])=>L.polygon(rings,{renderer:REND,color:"#2fe0e3",weight:sat?2:1.4,fillColor:"#2fe0e3",fillOpacity:sat?0:dark?.1:.14,interactive:true}).bindTooltip(esc(nm),{sticky:true}).addTo(OV));
      if(S.ov.tr){["u","p","g","m"].forEach(ty=>d.tr.forEach(([t,ll])=>{if(t!==ty)return;
        L.polyline(ll,{renderer:REND,color:dark?"#05090a":"#ffffff",weight:w+3,opacity:dark?.7:.9,interactive:false}).addTo(OV);
        L.polyline(ll,{renderer:REND,color:(SURF[t]||SURF.u)[0],weight:w,opacity:t==="u"?.7:1,dashArray:t==="m"?"5 6":null,lineCap:"round"}).bindTooltip((SURF[t]||SURF.u)[1]+" trail",{sticky:true}).addTo(OV)}))}
      if(S.ov.sp)d.hd.forEach(s=>{if(s[2]!=null&&b.pad(.5).contains([s[2],s[3]]))L.circleMarker([s[2],s[3]],{renderer:REND,radius:5,color:"#4d9bff",weight:3,fillColor:"#fff",fillOpacity:1}).bindTooltip(esc(s[0])).addTo(OV)})})})}

/* ---------- routes ---------- */
let RT=null, TP=null, RL=null;
const getJSON=(u)=>fetch(u).then(r=>r.ok?r.json():{}).catch(()=>({}));
function lenOf(cs){let m=0;for(let i=1;i<cs.length;i++){const a=cs[i-1],b=cs[i],k=Math.cos((a[1]+b[1])/2*Math.PI/180)*111320;m+=Math.hypot((a[0]-b[0])*k,(a[1]-b[1])*110540)}return m}
function routeCard(html){const c=$("route"); c.innerHTML=`<button class="x" aria-label="Close">×</button>${html}`; c.hidden=false; $("legend").style.visibility="hidden"}
$("route").addEventListener("click",e=>{if(e.target.closest(".x")){$("route").hidden=true; $("legend").style.visibility=""; if(RL){MAP.removeLayer(RL);RL=null}}
  const o=e.target.closest("[data-other]"); if(o)paddle(o.dataset.pid,o.dataset.other)});
function showMapView(){if(S.view!=="map")setView("map"); if(mobile())$("list").className="peek"}
async function paddle(pid,which){
  const h=BYID.get(pid); if(!h)return; showMapView(); MAP.closePopup();
  if(!RT)RT=await getJSON(ROOT+"pipeline/frontage/routes.json");
  const all=RT[pid]||{}, names=Object.keys(all); const nm=which||h.s[1]||names[0], cs=all[nm];
  if(RL){MAP.removeLayer(RL);RL=null}
  if(!cs){routeCard(`<h4>${esc(h.s[1])}</h4><p>The route by water isn't mapped for this home yet.</p>`);return}
  const ll=cs.map(([x,y])=>[y,x]); RL=L.layerGroup([
    L.polyline(ll,{color:"#1d5fc4",weight:9,opacity:.9}),L.polyline(ll,{color:"#ffffff",weight:4,opacity:1,dashArray:"1 8",lineCap:"round"}),L.polyline(ll,{color:"#ffffff",weight:3.5}),
    L.circleMarker(ll[0],{radius:7,color:"#fff",weight:2,fillColor:"#2fe0e3",fillOpacity:1}).bindTooltip("House",{permanent:true,direction:"left"}),
    L.circleMarker(ll[ll.length-1],{radius:8,color:"#fff",weight:3,fillColor:"#4d9bff",fillOpacity:1}).bindTooltip(esc(nm),{permanent:true,direction:"right"})]).addTo(MAP);
  MAP.fitBounds(L.latLngBounds(ll),{padding:[60,60],maxZoom:16});
  const first=nm===h.s[1]&&h.s[2]!=null, d=first?h.s[2]:lenOf(cs), up=first?h.s[3]:null;
  const others=names.filter(n=>n!==nm);
  routeCard(`<h4>Paddle to ${esc(nm)}</h4><p>${mi(d)} by water${up?` · ${mi(up)} of it against the current`:""}.</p><p style="color:var(--sub)">Along USGS mapped streams and rivers. Small spring runs and canals can be missing, so check the satellite view.</p>${others.length?`<p>Also by water: ${others.map(n=>`<a href="#" data-pid="${pid}" data-other="${esc(n)}">${esc(n)}</a> (${mi(lenOf(all[n]))})`).join(", ")}</p>`:""}`)}
async function ride(pid){
  const h=BYID.get(pid); if(!h)return; showMapView(); MAP.closePopup();
  if(!TP)TP=await getJSON(ROOT+"pipeline/frontage/trailpts.json");
  const t=TP[pid]; if(RL){MAP.removeLayer(RL);RL=null}
  const gurl=t?`https://www.google.com/maps/dir/?api=1&origin=${h.la},${h.lo}&destination=${t[1]},${t[0]}&travelmode=bicycling`:"";
  if(!t){routeCard(`<h4>Ride to the trail</h4><p>The nearest trail point isn't recorded for this home yet.</p>`);return}
  const tp=[t[1],t[0]], k=Math.cos(h.la*Math.PI/180)*111320, sl=Math.hypot((h.lo-t[0])*k,(h.la-t[1])*110540);
  routeCard(`<h4>Ride to the trail</h4><p>Finding the way by bike…</p>`);
  try{const d=await fetch(`https://api.mapbox.com/directions/v5/mapbox/cycling/${h.lo},${h.la};${t[0]},${t[1]}?geometries=geojson&overview=full&access_token=${MBX}`).then(r=>r.json());
    const r=d.routes&&d.routes[0]; if(!r)throw 0; const ll=r.geometry.coordinates.map(([x,y])=>[y,x]), ratio=r.distance/Math.max(sl,30);
    RL=L.layerGroup([L.polyline(ll,{color:"#2a0a1a",weight:9,opacity:.6}),L.polyline(ll,{color:"#ff4fa3",weight:5}),
      L.circleMarker([h.la,h.lo],{radius:7,color:"#fff",weight:2,fillColor:"#ff4fa3",fillOpacity:1}).bindTooltip("House",{permanent:true,direction:"left"}),
      L.circleMarker(tp,{radius:8,color:"#fff",weight:3,fillColor:"#5cc46c",fillOpacity:1}).bindTooltip(esc(h.t[1]||"Trail"),{permanent:true,direction:"right"})]).addTo(MAP);
    MAP.fitBounds(L.latLngBounds(ll),{padding:[60,60],maxZoom:17});
    routeCard(`<h4>Ride to ${esc(h.t[1]||"the trail")}</h4><p>${mi(r.distance)}, about ${Math.max(1,Math.round(r.duration/60))} min by bike.</p>${ratio>=3&&r.distance>800?`<p class="warn">No direct access: the trail is ${mi(sl)} away in a straight line, but the ride is ${Math.round(ratio)} times that. Something lies between, such as a river, a highway or private land.</p>`:`<p style="color:var(--sub)">Straight line ${mi(sl)}.</p>`}<p style="color:var(--sub)">Mapbox cycling directions on mapped roads and paths. <a href="${gurl}" target="_blank" rel="noopener">Google Maps</a></p>`)}
  catch(e){routeCard(`<h4>Ride to the trail</h4><p>Mapbox didn't return a route (no path found, or this month's free allowance is used up).</p><p><a href="${gurl}" target="_blank" rel="noopener">Open it in Google Maps</a></p>`)}}

/* ---------- views ---------- */
function setView(v){S.view=v; save();
  document.querySelectorAll("[data-view]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.view===v)));
  ["map","guide","waters"].forEach(k=>$("v-"+k).classList.toggle("on",k===v));
  $("bar").style.visibility=v==="waters"?"hidden":"visible";
  if(v==="map"&&MAP)setTimeout(()=>MAP.invalidateSize(),30);
  if(v==="guide")renderGuide(); if(v==="waters")renderWaters()}
document.querySelector(".views").addEventListener("click",e=>{const b=e.target.closest("[data-view]"); if(b)setView(b.dataset.view)});

/* Field Guide: collections, sharing price, home, new and More filters */
const COLLS=[
 {id:"new",t:"New today",s:"Listed since the last refresh",test:h=>h.nw,preset:{newd:1,on:{}},why:h=>waterLine(h)},
 {id:"pristine",t:"Pristine water, frontage confirmed",s:"Ranked lakes 20 ft+ and rivers under 1.5 NTU, lot reaching the water",test:h=>h.w&&h.w[0]===1&&h.w[1]===3,preset:{on:{water:true},tier:{water:{c:1,a:3}}},why:h=>waterLine(h)},
 {id:"paddle",t:"Springs you can paddle to",s:"A clear spring along the water from the house",test:h=>h.s&&h.s[0]===1&&h.s[2]!=null,sort:(a,b)=>a.s[2]-b.s[2],preset:{on:{spring:true},tier:{spring:{k:1}}},why:h=>`Paddle ${mi(h.s[2])} to ${esc(h.s[1])}`},
 {id:"head",t:"A spring of your own",s:"A springhead on the lot",test:h=>h.s&&h.s[0]===2,preset:{on:{spring:true},tier:{spring:{k:2}}},why:h=>esc(h.s[1])},
 {id:"trail",t:"Trailside, away from the big cities",s:"100 m or less to a bike trail, outside cities of 200k+",test:h=>h.t&&h.t[0]<=100&&h.t[3]!==1,sort:(a,b)=>a.t[0]-b.t[0],preset:{on:{trail:true},tier:{trail:{d:100,c:2}}},why:h=>`${mi(h.t[0])} to ${esc(h.t[1]||"the trail")}`},
 {id:"trees",t:"Big trees",s:"Bordering old growth, or in rainforest country",test:h=>h.f&&(h.f[0]===2||h.f[1]<=400),preset:{on:{forest:true},tier:{forest:{d:400,rf:1}}},why:h=>waterLine(h)},
 {id:"sky",t:"Dark skies, custom built",s:"Custom houses on 5+ acres under zone 0–1b skies",test:h=>h.ks&&h.ks[1]===2&&h.ks[0]<=2,preset:{on:{sky:true},tier:{sky:{z:2,q:2}}},why:h=>`Zone ${SKYN[h.ks[0]]} sky · custom${h.ks[2]?" barndominium":""}`},
 {id:"land",t:"Land worth the drive",s:"Landscape score 7 and up",test:h=>h.l&&h.l[0]>=7,sort:(a,b)=>b.l[0]-a.l[0],preset:{on:{land:true},tier:{land:{m:7}}},why:h=>esc(h.l[1]||"")},
 {id:"ocean",t:"Oceanfront",s:"Clear open coast",test:h=>h.o,preset:{on:{ocean:true}},why:h=>esc(h.wl||"Oceanfront")},
 {id:"up",t:"Upscale on the clearest water",s:"$750k to $1.25M",test:h=>h.up&&h.w&&h.w[0]===1,preset:{on:{water:true},tier:{water:{c:1,a:1}},up:true},why:h=>waterLine(h)}];
function renderGuide(){
  const base=H.filter(h=>{const sv=S.newd;return baseOK(h)});
  const el=$("v-guide");
  el.innerHTML=`<div class="gwrap"><div class="ghero"><h2>A house on water you can see the bottom of.</h2><p>${H.length.toLocaleString()} homes, sorted by what's outside. Filters for price, home and More apply here too. The <a class="classic" href="${ROOT}s/classic.html">classic site</a> keeps the old tabs.</p></div>
   ${COLLS.map(c=>{let L_=base.filter(c.test); if(c.sort)L_.sort(c.sort); else{const act=SETS.filter(s=>c.preset.on&&c.preset.on[s.k]); L_.forEach(h=>h._g=score(h,act.length?act:SETS)); L_.sort((a,b)=>b._g-a._g)}
     return `<section class="coll"><div class="chead"><h3>${c.t}</h3><span>${L_.length.toLocaleString()} · ${c.s}</span>${L_.length?`<button data-coll="${c.id}">See all on the map →</button>`:""}</div>
     ${L_.length?`<div class="rowx">${L_.slice(0,14).map(h=>`<article class="gcard" data-gid="${h.id}"><div class="ph"><img loading="lazy" alt="" src="${thumb(h,480,300)}" onerror="this.remove()">${mkHTML(iconKey(h,primary(h,SETS.filter(s=>c.preset.on&&c.preset.on[s.k]))),h.w&&h.w[1]===3)}</div><div class="cb"><div class="pr"><b>${money(h.p)}</b>${h.nw?'<span class="nwb">New</span>':""}<button class="sv" data-save="${h.id}" aria-pressed="${SAVED.has(h.id)}" aria-label="Save">${svg("heart")}</button></div><div class="fx">${facts(h)}</div><div class="ad">${esc(h.c)}, ${esc(h.st)}</div><div class="why">${c.why(h)}</div></div></article>`).join("")}</div>`:`<div class="gempty">None with the current price, home and More filters.</div>`}</section>`}).join("")}</div>`}
$("v-guide").addEventListener("click",e=>{
  if(e.target.closest("[data-save]"))return;
  const b=e.target.closest("[data-coll]"); if(b){const c=COLLS.find(x=>x.id===b.dataset.coll); applyPreset(c.preset); setView("map"); afterShow(()=>fitHomes(CUR.slice(0,3000))); return}
  const g=e.target.closest("[data-gid]"); if(g){const h=BYID.get(g.dataset.gid); setView("map"); afterShow(()=>{MAP.setView([h.la,h.lo],15); setTimeout(()=>select(h.id,false),200)})}});
function applyPreset(p){WF=null; Object.keys(S.on).forEach(k=>S.on[k]=false); Object.assign(S.on,p.on||{});
  if(p.tier)Object.entries(p.tier).forEach(([k,v])=>Object.assign(S.tier[k],v)); if(p.newd!=null)S.newd=p.newd; if(p.up)S.up=true; S.match="any"; apply()}

/* Waters */
let WST="", WKIND="", WTIER="";
function renderWaters(){
  const rows=WAT.filter(r=>(!WST||r[1]===WST)&&(!WKIND||r[2]===WKIND||(WKIND==="river"&&r[2]==="spring-fed river"))&&(!WTIER||r[3]===+WTIER));
  const sts=[...new Set(WAT.map(r=>r[1]))].sort();
  const kind=r=>({lake:"Lake",river:"River","spring-fed river":"Spring-fed river",gl:"Great Lakes shore",wild:"Wild lake",spring:"Spring"}[r[2]]||r[2]);
  const tb=r=>r[2]==="spring"?'<span class="tag t-s">Spring</span>':`<span class="tag t-w${r[3]}">${["","Pristine","Clear","Wild"][r[3]]}</span>`;
  $("v-waters").innerHTML=`<div class="wwrap"><h2>The waters</h2><p>${WAT.length.toLocaleString()} lakes, rivers and springs with homes on or near them. Choose one to see its homes on the map.</p>
   <div class="wtools"><select id="wst" aria-label="State"><option value="">All states</option>${sts.map(s=>`<option value="${s}"${s===WST?" selected":""}>${esc(NAMES[s]||s)}</option>`).join("")}</select>
   <select id="wkind" aria-label="Kind"><option value="">Every kind</option>${[["lake","Lakes"],["river","Rivers"],["spring","Springs"],["gl","Great Lakes"],["wild","Wild lakes"]].map(([v,l])=>`<option value="${v}"${v===WKIND?" selected":""}>${l}</option>`).join("")}</select>
   <select id="wtier" aria-label="Clarity"><option value="">Any clarity</option>${[[1,"Pristine"],[2,"Clear"],[3,"Wild"]].map(([v,l])=>`<option value="${v}"${String(v)===WTIER?" selected":""}>${l}</option>`).join("")}</select></div>
   <table class="wtab"><thead><tr><th>Water</th><th class="hide-s">Kind</th><th>Clarity</th><th class="num hide-s">Rank</th><th class="num">Homes</th><th class="num hide-s">Frontage ✓</th></tr></thead>
   <tbody>${rows.slice(0,600).map((r,i)=>`<tr data-w="${i}"><td class="nm"><b>${esc(r[0])}</b><small>${esc(NAMES[r[1]]||r[1])}</small></td><td class="hide-s">${kind(r)}</td><td>${tb(r)} <small style="color:var(--sub)">${esc(r[4]||"")}</small></td><td class="num hide-s">${r[5]!=null&&r[5]?"#"+r[5]:""}</td><td class="num">${r[6]}</td><td class="num hide-s">${r[7]||""}</td></tr>`).join("")}</tbody></table>
   ${rows.length>600?`<p style="color:var(--sub)">Showing the first 600 of ${rows.length.toLocaleString()}. Choose a state to see the rest.</p>`:""}</div>`;
  $("v-waters")._rows=rows}
$("v-waters").addEventListener("change",e=>{if(e.target.id==="wst")WST=e.target.value; if(e.target.id==="wkind")WKIND=e.target.value; if(e.target.id==="wtier")WTIER=e.target.value; renderWaters()});
$("v-waters").addEventListener("click",e=>{const tr=e.target.closest("[data-w]"); if(!tr)return; const r=$("v-waters")._rows[+tr.dataset.w];
  WF={n:r[0],st:r[1]}; setView("map"); apply(); afterShow(()=>fitHomes(CUR))});
// the map was hidden while another view was open: let it measure itself before framing homes
function afterShow(f){setTimeout(()=>{MAP.invalidateSize(); f()},80)}

/* ---------- start ---------- */
(async function start(){
  try{
    const m=await fetch(ROOT+"s/atlas/meta.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{}).catch(()=>({}));
    const B=encodeURIComponent(m.built||Date.now()); SKYURL=m.sky?`${ROOT}s/${m.sky}`:"";   // a new daily build gets new URLs, so no browser keeps yesterday's data
    const d=await fetchJSON(`${ROOT}s/atlas/homes.json?b=${B}`,n=>{$("lprog").style.width=Math.min(100,n/72000)+"%"; $("ltext").textContent=`Loading homes… ${(n/1e6).toFixed(1)} MB`});
    decode(d);
    getJSON(`${ROOT}s/atlas/waters.json?b=${B}`).then(w=>{WAT=w.rows||[]; if(S.view==="waters")renderWaters()});
    initMap(); drawSky(); if(!mobile()&&S.listMin)setListMin(true); $("sort").value=S.sort; apply(); setView(S.view||"map");
    if(mobile())$("list").className="peek";
    $("loading").remove();
  }catch(e){$("ltext").textContent="Couldn't load the homes. Reload the page to try again."; console.error(e)}
})();
})();
