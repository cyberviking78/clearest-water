/* ---------- water notes: measurement years and algae-bloom history (pipeline/water/water_notes.py) ---------- */
const CYN=n=>String(n||"").toLowerCase().replace(/&/g,"and").replace(/^the\s+/,"").replace(/[^a-z0-9]/g,"");
function cyFor(st,n){return CY[st+"|"+CYN(n)]||null}
function cyChip(st,n){const c=cyFor(st,n); if(!c||c[0]==null)return"";
  const v=c[0], cl=v>=20?"freq":v>=5?"some":"", w=v>=20?"Frequent algae blooms":v>=5?"Some algae blooms":"Rare algae blooms";
  return ` <span class="cy ${cl}" title="EPA CyAN satellite record: cyanobacteria detected in ${v}% of weekly images on average in 2017–2021 (worst year ${c[1]}%)${c[2]!=null?`; ${c[2]}% in 2008–2011`:""}. Large lakes only.">${w} · ${v}%</span>`}
function wYears(st,kind,n){const T=kind==="river"||kind==="r"?(RV[st]||{rows:[]}).rows:(LK[st]||{rows:[]}).rows; const r=T.find(r=>r.n===n); return r&&r.y?r.y:null}
function wAge(st,kind,n){const y=wYears(st,kind,n); if(!y)return""; const last=+String(y).slice(-4), old=last&&last<=new Date().getFullYear()-10;
  return ` · <span class="wage${old?" old":""}" title="Years of the clarity readings behind this figure">${old?`last measured ${last}`:`measured ${esc(y)}`}</span>`}


