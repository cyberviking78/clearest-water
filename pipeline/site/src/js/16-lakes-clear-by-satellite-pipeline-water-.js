/* ---------- lakes clear by satellite (pipeline/water/sat_tab.py) ---------- */
function satBlock(k){const n=SATC[k]; if(!n)return "";
  return `<details class="sat" data-st="${k}"><summary>${n.toLocaleString()} more lake${n===1?"":"s"} look clear from space <span class="cnt">not measured</span></summary><div class="satl" data-st="${k}">Loading…</div></details>`}
function satList(k){const R=(SAT.L||[]).filter(x=>x[0]===k); if(!R.length)return '<p class="satnote">Loading…</p>';
  return `<p class="satnote">No one has measured these lakes' clarity, but in Landsat images (2013–2020, June–September) their water reads blue. On the site's measured lakes, that colour usually means the clarity shown (the middle half of measured lakes with the same colour). Large lakes first within each colour.</p>`+
    R.slice().sort((a,b)=>a[4]-b[4]||(b[8]||0)-(a[8]||0)).map(x=>{const [st,n,lat,lon,d,a,m,b,ac,ni]=x;
      const bb=[lat-.025,lat+.025,lon-.035,lon+.035];
      return `<div class="satr"><div>${n?esc(n):"Unnamed lake"}<small>${ac?ac.toLocaleString()+" acres · ":""}summer colour ${d} nm · ${ni} satellite images</small></div><div class="v">≈${a}–${b} ft<small>est.</small></div>
        <div class="lk"><a href="${satUrl(lat,lon,15)}" target="_blank" rel="noopener">Satellite</a><a href="${zUrl(bb,"waterfront")}" target="_blank" rel="noopener">Zillow waterfront nearby</a><a href="https://www.google.com/maps/search/?api=1&query=${lat},${lon}" target="_blank" rel="noopener">Google Maps</a></div></div>`}).join("")}
document.addEventListener("toggle",e=>{const d=e.target; if(!d.open||!d.classList||!d.classList.contains("sat"))return;
  const fill=()=>{const el=d.querySelector(".satl"); if(el)el.innerHTML=satList(d.dataset.st)};
  (window.__need?__need(["SAT"]):Promise.resolve()).then(fill,fill)},true);

/*<explore-js>*/
/*@include explore/explore.js@*/
/*</explore-js>*/
