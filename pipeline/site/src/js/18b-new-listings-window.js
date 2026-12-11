/* ---- New listings: which ones count as new (Dec 8, 2026). The refresh runs daily, so "New" can mean the latest refresh alone,
   the last 3 days or the last week (the pipeline's own flag, details.py NEW_DAYS). Each table row keeps the pipeline's flag
   (x.n0) and its first-seen date; the flag the tabs read is rewritten here: 2 = first seen in the latest refresh, 1 = new in the
   chosen window, 0 = not new. Every tab's "Only new" filter, its "N new" counts and the New badges then follow the choice. */
/* [table, first-seen index, new-flag index, Redfin path index] */
const NWT=[["LS",14,15,12],["SH",14,15,12],["TR",13,14,11],["CT",14,15,12],["OG",13,14,12],["RF",14,15,13],["ML",13,14,12],["OC",13,14,12],["UP",14,15,13],["DS",13,14,12],["LAND",20,21,1],["EX",14,15,1]];
function nwTable(n){try{switch(n){case"LS":return typeof LS!=="undefined"?LS:null;case"SH":return typeof SH!=="undefined"?SH:null;case"TR":return typeof TR!=="undefined"?TR:null;
  case"CT":return typeof CT!=="undefined"?CT:null;case"OG":return typeof OG!=="undefined"?OG:null;case"RF":return typeof RF!=="undefined"?RF:null;case"ML":return typeof ML!=="undefined"?ML:null;
  case"OC":return typeof OC!=="undefined"?OC:null;case"UP":return typeof UP!=="undefined"?UP:null;case"DS":return typeof DS!=="undefined"?DS:null;case"LAND":return typeof LAND!=="undefined"?LAND:null;case"EX":return typeof EX!=="undefined"?EX:null}}catch(e){}return null}
/* every row array of a table, the manufactured/flood filter's full copies included */
function nwArrays(n){const o=nwTable(n), out=[]; if(!o)return out;
  if(n==="LS"){Object.values(o).forEach(a=>Array.isArray(a)&&out.push(a)); try{if(DXO&&DXO.LS)Object.values(DXO.LS.G).forEach(a=>Array.isArray(a)&&out.push(a))}catch(e){}}
  else{if(Array.isArray(o.L))out.push(o.L); try{if(DXO&&DXO[n]&&Array.isArray(DXO[n].L))out.push(DXO[n].L)}catch(e){}}
  return out}
const NWS={win:"",D:""};
function nwLatest(){let D=""; try{if(typeof RUN!=="undefined"&&RUN&&RUN.date)D=RUN.date}catch(e){}
  NWT.forEach(([n,fi])=>nwArrays(n).forEach(a=>a.forEach(x=>{const f=x[fi]; if(typeof f==="string"&&f>D&&/^\d{4}-\d\d-\d\d$/.test(f))D=f})));
  return D}
function nwShift(d,k){const t=new Date(d+"T12:00:00Z"); t.setUTCDate(t.getUTCDate()-k); return t.toISOString().slice(0,10)}
function newApply(){
  const win=(document.getElementById("newwin")||{}).value||"", D=nwLatest(); NWS.win=win; NWS.D=D;
  const start=win==="1"?D:win==="3"?nwShift(D,2):"", PF={};
  NWT.forEach(([n,fi,ni,pi])=>nwArrays(n).forEach(a=>a.forEach(x=>{
    if(x.n0===undefined)x.n0=x[ni]?1:0;
    const f=x[fi]; x[ni]=x.n0&&(!start||(f&&f>=start))?(f===D?2:1):0;
    if(typeof x[pi]==="string"&&f)PF[x[pi]]=f})));
  /* the Cities tab's water listings (CT.W) carry no date of their own: take it from the same listing on another tab */
  const ct=nwTable("CT"); if(ct&&Array.isArray(ct.W))ct.W.forEach(w=>{if(w.n0===undefined)w.n0=w[17]?1:0; const f=PF[w[4]]; w[17]=w.n0&&(!start||(f&&f>=start))?(f===D?2:1):0});
  try{ALLL=null}catch(e){}
  const nb=document.getElementById("newonly"); if(nb)nb.checked=!!win;
  nwButtons()}
function nwDay(D){if(!D)return"Latest refresh"; const t=new Date(), loc=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");
  const md=new Date(D+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
  return D===loc?`Today (${md})`:`Latest refresh (${md})`}
function nwButtons(){document.querySelectorAll(".newseg button").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.nw===NWS.win)); if(b.dataset.nw==="1")b.textContent=nwDay(NWS.D)})}
/* the stats line under the tabs: what the "N new" count covers */
function nwSince(prev){if(NWS.win==="1"){const d=nwDay(NWS.D); return /^Today/.test(d)?"new today":"new in the "+d.replace(/^Latest refresh \((.*)\)$/,"$1")+" refresh"}
  if(NWS.win==="3")return "new in the last 3 days"; return "new since "+fmtD(prev)}
/* the New badge: "New today" for the latest refresh, "New" for the rest of the window */
function newB(v){if(v===2){const D=NWS.D, t=new Date(), loc=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");
    return ` <span class="newb td" title="First seen in the latest daily refresh${D?" ("+D+")":""}">${D===loc?"New today":"Newest"}</span>`}
  return v?' <span class="newb" title="First seen by the searches in the last few days">New</span>':""}
function nwSet(v){const s=document.getElementById("newwin"); if(!s)return; s.value=v; try{localStorage.setItem("secchi-newwin",v)}catch(e){}
  newApply(); try{if(window.__urlWrite)__urlWrite()}catch(e){} LIMIT=100;
  if(mode!=="map"&&mode!=="lakes"&&mode!=="rivers"&&mode!=="national")setMode(mode); else render()}   /* setMode redraws the tab's stats line too */
document.querySelectorAll(".newseg button").forEach(b=>b.addEventListener("click",()=>nwSet(b.dataset.nw)));
document.getElementById("newwin").addEventListener("input",()=>nwSet(document.getElementById("newwin").value));
/* the starting choice: the address (newwin=, or the old newonly=1 meaning this week), else the last one used */
function nwStart(){const s=document.getElementById("newwin"), Q=new URLSearchParams(location.search);
  if(!Q.has("newwin")){if(Q.get("newonly")==="1")s.value="7"; else{try{const v=localStorage.getItem("secchi-newwin"); if(v!==null&&[...s.options].some(o=>o.value===v))s.value=v}catch(e){}}}
  newApply()}
if(window.__install){const i0=window.__install; window.__install=function(){i0(); nwStart();
  const a0=window.__afterLoad; window.__afterLoad=function(n){try{newApply()}catch(e){console.error(e)} if(a0)a0(n)}}}
else nwStart();
