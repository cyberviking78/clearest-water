/* ---------- Florida Springs Institute: how each Florida spring looks (pipeline/fsi_2026_11) ---------- */
const FSIU="https://floridaspringsinstitute.org/wp-content/uploads/";
const FSIL={blue:["Clear blue","fl-blue"],clear:["Clear","fl-clear"],tint:["Tannic or murky","fl-tint"]};
const FSISTOP=new Set(["spring","springs","main","head","the","upper","lower","rise","seep","sink","vent","boil","run","complex","group","of","st","saint"]);
const FSIC=new Map(); let SPLC=null; const SPL=()=>SPLC||(SPLC=typeof MOS!=="undefined"?FSI.concat(MOS):FSI);
const FSST=new Set(["FL","MO"]);
const B44="https://digital.library.missouri.edu/sites/default/files/2025-02/mu_417688.pdf", B82="https://share.mo.gov/nr/mgs/MGSData/Books/Water%20Resources/Springs%20of%20Missouri/WR29revised.pdf";
function fsiTok(n){const w=(String(n||"").toLowerCase().replace(/\(.*?\)|#\s*\w+|\d+/g," ").match(/[a-z]+/g)||[]).filter(x=>!FSISTOP.has(x));return w[0]||""}
function fsiFind(lat,lon,name){
  if(lat==null||lon==null||typeof FSI==="undefined")return null;
  const key=lat.toFixed(5)+","+lon.toFixed(5)+","+name; if(FSIC.has(key))return FSIC.get(key);
  const t=fsiTok(name), cl=Math.cos(lat*Math.PI/180); let best=null, bs=null;
  for(const r of SPL()){const d=Math.hypot((r[0]-lat)*111200,(r[1]-lon)*111200*cl); if(d>1500)continue;
    const nm=!!t&&fsiTok(r[2])===t; if(!nm&&d>300)continue;
    const s=[nm?0:1,r[5]?0:1,r[6]?0:1,d]; if(!bs||s[0]<bs[0]||(s[0]===bs[0]&&(s[1]<bs[1]||(s[1]===bs[1]&&(s[2]<bs[2]||(s[2]===bs[2]&&s[3]<bs[3]))))))bs=s,best=r}
  FSIC.set(key,best); return best}
function fsiRow(r){if(!FSST.has(r[16]))return null; const d=r[18]||[(r[12][1]+r[12][3])/2,(r[12][0]+r[12][2])/2]; return fsiFind(d[0],d[1],r[1])}
function fsiHead(hd){return FSST.has(hd[1])?fsiFind(hd[8],hd[9],hd[0]):null}
function fsiWant(){const e=document.getElementById("fsilook");return e?e.value:""}
function fsiPass(f){const v=fsiWant(); if(!v)return true; if(!f)return false;
  return v==="blue"?f[5]==="blue":v==="clear"?(f[5]==="blue"||f[5]==="clear"):v==="photo"?!!(f[6]||f[12]||f[14]):true}
const fsiOKs=r=>!fsiWant()||fsiPass(fsiRow(r)), fsiOKh=hd=>!fsiWant()||fsiPass(fsiHead(hd));
const fsiUrl=p=>p?(/^https?:/.test(p)?p:FSIU+p):"";
function fsiBadge(f){const l=f&&FSIL[f[5]]; return l?`<span class="fl ${l[1]}">${l[0]}</span>`:""}
function fsiBox(f){if(f&&f[9]==="mo")return moBox(f); if(!f||!(f[5]||f[6]||f[7]))return "";
  const img=fsiUrl(f[6]), pdf=fsiUrl(f[7]);
  return `<div class="fsi">${img?`<a class="fsi-ph" href="${esc(img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>`:""}<div>${fsiBadge(f)||`<span class="fl">Look not described</span>`} <span class="fsi-src">Florida Springs Institute${f[2]?`: ${esc(f[2])}`:""}</span>${f[8]?`<q>${esc(f[8])}</q>`:""}<span class="fsi-l">${img?`<a href="${esc(img)}" target="_blank" rel="noopener">Photo</a>`:""}${pdf?`<a href="${esc(pdf)}" target="_blank" rel="noopener">Water-quality report</a>`:""}</span></div></div>`}
function fsiPop(f){if(f&&f[9]==="mo")return moPop(f); if(!f||!(f[5]||f[6]))return "";const img=fsiUrl(f[6]);
  return `<div class="pp-sub">${fsiBadge(f)||"Florida Springs Institute"}${f[8]?` <i>${esc(f[8].length>160?f[8].slice(0,157)+"…":f[8])}</i>`:""}${img?` <a href="${esc(img)}" target="_blank" rel="noopener">Photo</a>`:""}</div>`}
function fsiWord(f){const l=f&&FSIL[f[5]];return l?" · "+l[0].toLowerCase():""}
