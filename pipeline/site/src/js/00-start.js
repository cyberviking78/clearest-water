
/*@data LS@*/
/*@data RUN@*/
/*@data FSD@*/
/*@data PR@*/
/*@data NL@*/
/*@data NR@*/
/*@data LK@*/
/*@data RV@*/
const NAMES={AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming"};
const LAKE_NOTES={"CA|Lake Tahoe":"The portal holds only 56 readings, the last in 2016. UC Davis's official annual average was 69.2 ft in 2025."};
const MISSING={
 OR:"Crater Lake (about 102 ft, Oregon DEQ 1978–2019 average) and Waldo Lake (about 107 ft, 1986–2019) would top this list, but their Park Service and Forest Service readings aren't in the portal.",
 NV:"Lake Tahoe has no Nevada-side readings in the portal. UC Davis's official annual average was 69.2 ft in 2025.",
 ID:"Pend Oreille, Priest, Redfish and Coeur d'Alene lakes have no Secchi readings in the portal.",
 WA:"Lake Chelan and Lake Crescent have no Secchi readings in the portal.",
 MT:"Lake McDonald in Glacier National Park has no readings in the portal.",
 TN:"TVA reservoirs such as Norris and Dale Hollow are sampled under station codes the portal doesn't name, so few Tennessee lakes could be identified.",
 SC:"Lakes Jocassee and Keowee have no named readings in the portal.",
 NC:"Fontana, Santeetlah and other mountain reservoirs are sampled under unnamed state station codes.",
 MA:"Much of Massachusetts' volunteer lake monitoring is published by the state directly rather than through the portal.",
 RI:"Most Rhode Island lake monitoring (URI Watershed Watch) is published outside the portal.",
 HI:"No Secchi readings at Hawaii lakes are in the portal.",
 WV:"Only one-time national survey readings exist, too few to average.",
 AK:"Only a couple of lakes have repeat readings; most Alaska lake data comes from one-time surveys.",
 MI:"The Great Lakes aren't in the ranking; their shorelines are listed above.",WI:"The Great Lakes aren't in the ranking; their shorelines are listed above.",MN:"Lake Superior isn't in the ranking; its shoreline is listed above."
};
/*@data SPRINGS@*/
/*@data SH@*/
/*@data TR@*/
/*@data WT@*/
/*@data CT@*/
/*@data OG@*/
/*@data RF@*/
/*@data RFZ@*/
/*@data ML@*/
/*@data OC@*/
/*@data FSI@*/
/*@data FSB@*/
/*@data MOS@*/
/*@data UP@*/
/*@data DS@*/
/*@data LAND@*/
/*@data CY@*/
/*@data SAT@*/
/*@data SATC@*/
/*@data EX@*/
/*@data SRC@*/

const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const keys=Object.keys(NAMES).sort((a,b)=>NAMES[a].localeCompare(NAMES[b]));
const lstat=k=>{const L=LK[k];if(!L||!L.rows.length)return"none";return L.rows.length>=5&&L.rows.every(r=>!r.lim)?"full":"part"};
const rstat=k=>{const R=RV[k];if(!R)return"none";return R.q>=5?"full":"part"};
const sel=document.getElementById("st");
keys.forEach(k=>sel.insertAdjacentHTML("beforeend",`<option value="${k}">${esc(NAMES[k])}</option>`));
const count=f=>{const c={full:0,part:0,none:0};keys.forEach(k=>c[f(k)]++);return c};
const LC=count(lstat), RC=count(rstat);
const LEDE={
 lakes:"The five clearest lakes in each state, ranked by long-term average Secchi depth: how far down a black-and-white disk stays visible, followed by every other lake in the state that averages 15 ft or clearer (those clearer than 20 ft first), then lakes with thinner records that LakeQuality.org flagged and our own check confirms at 15 ft or clearer, then the state's Great Lakes shoreline, with open-lake clarity from published surveys (water near shore is often less clear). Every value is computed the same way from the national water-quality database, so lakes compare fairly across states.",
 rivers:"The five clearest rivers in each state, ranked by median turbidity: how much suspended sediment and algae scatter light, in nephelometric turbidity units (NTU). Lower is clearer. Every other river in the state with a median at or under 3 NTU follows the top five (those under 2 NTU first), then the clearest monitored stretch of rivers whose whole-length median is higher (judged on the stations along that stretch), then a few rivers well known for clear water that have no turbidity record, marked as not measured. Every value comes from the same national dataset, so rivers compare fairly across states.",
 heads:"Houses and land for sale with a spring vent of magnitude 1–4 (100 gallons a minute or more) on the lot, from USGS and state spring inventories, checked against parcel maps where states publish them, with water-use permits near each vent and each state's water rules.",
 cities:"Houses for sale within a quarter mile (400 m) of a major bike trail inside the 128 cities of more than 200,000 people, priced $100,000 to $750,000, with listings that have both water and trail access brought to the top.",
 trails:"Houses for sale within a quarter mile (400 m) of a long bike trail: gravel rail-trails, mountain bike trail systems and paved multi-use paths with 20 or more miles to ride. Priced $100,000 to $750,000, outside cities of more than 200,000 people.",
 og:"Private land and homes of 25 acres or more, priced $100,000 to $750,000, within 5 miles of an old-growth forest: the Old-Growth Forest Network's dedicated forests and the big public old-growth landscapes such as Tongass, Olympic and the Redwoods. Bordering parcels and inholdings first.",
 rf:"Land and homes of 25 acres or more, priced $100,000 to $750,000, in temperate rainforest country: the misty big-tree forests of the Pacific coast, the redwood fog belt, north Idaho's cedar groves, the southern Appalachians, the Appalachian cloud forests, the Downeast Maine fog coast and Southeast Alaska. Wettest first, with creeks and ponds flagged.",
 ml:"Houses and land on the shore of clear, unspoiled lakes and ponds, named or not, at any elevation, in the West and in Tennessee, West Virginia, North Carolina, Maine, Vermont and New Hampshire: lakes whose water reads blue from satellite, and ponds ringed by forest or wild land. Each has a satellite link to check the water.",
 oc:"Houses and land priced $100,000 to $750,000 with direct frontage on the open Atlantic or Pacific where the water is clear from satellite: no bays, sounds or inlets, and the agent must have marked the listing waterfront. Each has a satellite link.",
 up:"Houses priced $750,000 to $1,250,000 on the clearest water: lakes with 22 ft or more of visibility, the Great Lakes, rivers under 1.5 NTU and the wild and alpine lakes of the West. Each has a satellite link.",
 vw:"Only the waters whose clarity was measured in the water: lakes 20 ft or clearer and rivers under 1.5 NTU, and only the listings on them whose lot reaches the water or sits on the shore. Every price from $100,000 to $1,250,000, Upscale included. No satellite estimates, no near-the-water listings.",
 ds:"Houses (not land) on 5 acres or more, priced $100,000 to $750,000, under pristine, near-pristine or excellent night skies: light-pollution zones 0 to 2, the Milky Way-casting dark of the rural West, the northern woods and the Plains. Rated from each listing's own description: custom-built houses first, with barndominiums flagged. Manufactured and modular homes are left out.",
 explore:"Every listing on the site in one list and map, scored on water, trails, forest, landscape, quiet and risk with weights you set, so the property that ticks several boxes rises to the top. Star, hide and note listings, and share your shortlist.",
 land:"Houses and land whose own ground has something special: a stream at the house or on the lot, a waterfall or spring close by, rock outcrops, steep ground, or architecture made for its setting. Every listing is checked against USGS and USDA maps and its description.",
 map:"Every waterfront, springhead and trail-side listing on one map. Click a marker for details and a link to the listing.",
 springs:"The clearest springs and spring-fed rivers in the country, ranked by median turbidity, with houses and land for sale on their runs and shores. Lower turbidity is clearer; under 0.5 NTU is gin-clear.",
 property:"Houses and land for sale on the shore of every lake and river on the state lists, priced $100,000 to $750,000, each checked against the real shoreline. Only waters clear enough are searched: rivers at or under 3 NTU and lakes 15 ft or clearer, plus rivers known for clear water that have no record. Listings on the water show first; tick Include near-the-water listings for the rest. Live Zillow and LandWatch links under each water show what's been listed since.",
 national:"Every qualifying lake and river ranked against each other across all states. Lakes are ranked by long-term average Secchi depth, where deeper means clearer. Rivers are ranked by median turbidity, where lower means clearer."};
let mode="lakes";
try{const sm=localStorage.getItem("secchi-mode");if(sm==="rivers"||sm==="national"||sm==="property"||sm==="springs"||sm==="map"||sm==="heads"||sm==="trails"||sm==="cities"||sm==="og"||sm==="rf"||sm==="ml"||sm==="oc"||sm==="up"||sm==="ds"||sm==="vw"||sm==="land"||sm==="explore")mode=sm;const sk=localStorage.getItem("secchi-kind");if(sk==="rivers")document.getElementById("kind").value="rivers"}catch(e){}
if(location.hash==="#rivers")mode="rivers";if(location.hash==="#lakes")mode="lakes";if(location.hash==="#national")mode="national";if(location.hash==="#property")mode="property";if(location.hash==="#springs")mode="springs";if(location.hash==="#map")mode="map";if(location.hash==="#springheads")mode="heads";if(location.hash==="#trails")mode="trails";if(location.hash==="#cities")mode="cities";if(location.hash==="#oldgrowth")mode="og";if(location.hash==="#rainforest")mode="rf";if(location.hash==="#mountainlakes")mode="ml";if(location.hash==="#oceanfront")mode="oc";if(location.hash==="#upscale")mode="up";if(location.hash==="#darksky")mode="ds";if(location.hash==="#verified")mode="vw";if(location.hash==="#landscape")mode="land";if(location.hash==="#explore"||/^#short=/.test(location.hash))mode="explore";

const pill=(st,full)=>st==="full"?`<span class="pill p-full">${full}</span>`:st==="part"?'<span class="pill p-part">Partial</span>':'<span class="pill p-none">No data</span>';
function hit(q,name,k,items){const s=!q||name.toLowerCase().includes(q)||k.toLowerCase()===q;return s?items:items.filter(r=>r.n.toLowerCase().includes(q))}

function lakeBlock(k,q){
  const L=LK[k]||{q:0,rows:[]}; const rows=L.rows; const st=lstat(k);
  const shown=hit(q,NAMES[k],k,rows); const stateHit=!q||NAMES[k].toLowerCase().includes(q)||k.toLowerCase()===q;
  if(!stateHit&&!shown.length)return"";
  const nx=rows.filter(r=>r.x&&!r.gl).length; let sep="";
  let h=`<article class="state"><div class="shead"><h2>${esc(NAMES[k])}<span class="ab">${k}</span></h2>${pill(st,nx?`5 ranked + ${nx} more`:"5 ranked")}</div><ol>`;
  shown.forEach(r=>{const rank=rows.indexOf(r)+1; const notes=[]; const g=r.x?(r.g||"x"):"";
    if(g&&g!==sep){sep=g;h+=`<li class="xsep">${{gl:"Great Lakes shoreline",x15:"Also 15 to 20 ft",lq:"Also 15 ft or clearer · found through LakeQuality, thinner records"}[g]||"Also clearer than 20 ft"}</li>`}
    if(r.gl){h+=`<li class="row"><span class="rk">·</span><div class="nm">${esc(r.n)}<small>${esc(r.note)} · <a href="${esc(r.src)}" target="_blank" rel="noopener">${esc(r.srcn)}</a></small></div><div class="val"><b>~${r.ft}</b> <span class="u">ft</span><span class="sub">${r.m} m · open water</span></div>${r.nop?`<div class="nop">No property search · ${esc(r.nop)}</div>`:""}</li>`;return}
    const ln=LAKE_NOTES[k+"|"+r.n]; if(ln)notes.push(ln);
    if(r.lim&&r.g!=="lq")notes.push("Limited record: fewer than 20 readings or 5 years.");
    if(r.px>=50)notes.push("Most readings come from code-labeled stations matched to this lake by location.");
    const recent=r.rft!=null&&Math.abs(r.rft-r.ft)>=2?` · since 2016: ${r.rft.toFixed(1)} ft`:"";
    h+=`<li class="row"><span class="rk">${rank}</span><div class="nm">${esc(r.n)}<small>${r.c?esc(r.c)+(k==="LA"?" Parish":" Co.")+" · ":""}${r.k} readings · ${r.yrs} years, ${r.y}${r.s>1?` · ${r.s} sites`:""}${recent}${r.lq?` · <a href="https://lakequality.org${esc(r.lq)}" target="_blank" rel="noopener">LakeQuality</a>`:""}${cyChip(k,r.n)}</small></div><div class="val"><b>${r.ft.toFixed(1)}</b> <span class="u">ft</span><span class="sub">${r.m.toFixed(1)} m</span></div>${r.nop?`<div class="nop">No property search · ${esc(r.nop)}</div>`:""}${notes.length?`<div class="note">${esc(notes.join(" "))}</div>`:""}</li>`});
  h+="</ol>"+satBlock(k); const gaps=[];
  if(L.q<5)gaps.push(L.q?`Only ${L.q} lake${L.q>1?"s have":" has"} 20+ readings over 5+ years.`:"No lake has 20+ readings over 5+ years.");
  if(MISSING[k])gaps.push(MISSING[k]);
  if(gaps.length)h+=`<div class="snote"><strong>${st==="full"?"Note.":"Gaps."}</strong> ${esc(gaps.join(" "))}</div>`;
  return h+"</article>";
}
function rNotes(m,b,px){const n=[];
  if(b>=50)n.push("Most samples were below the lab's reporting limit, so the median sits below it.");
  else if(m===0)n.push("Most readings were reported as 0, the instrument's lower limit.");
  if(px>=50)n.push("Most samples come from code-labeled state stations matched to this river by location.");
  return n}
const nt=r=>r.b>=50?"&lt; RL":(r.m<1||(r.m>=1.95&&r.m<2)?r.m.toFixed(2):r.m<10?r.m.toFixed(1):Math.round(r.m).toString());
function riverBlock(k,q){
  const R=RV[k]; const rows=R?R.rows:[]; const st=rstat(k);
  const shown=hit(q,NAMES[k],k,rows); const stateHit=!q||NAMES[k].toLowerCase().includes(q)||k.toLowerCase()===q;
  if(!stateHit&&!shown.length)return"";
  const nx=rows.filter(r=>r.x).length; let sep="";
  const XS={x:"Also under 2 NTU",x3:"Also 2 to 3 NTU",reach:"Clear stretches of other rivers",nm:"Known for clear water · not measured"};
  let h=`<article class="state"><div class="shead"><h2>${esc(NAMES[k])}<span class="ab">${k}</span></h2>${pill(st,nx?`5 ranked + ${nx} more`:"5 ranked")}</div><ol>`;
  shown.forEach(r=>{const rank=rows.indexOf(r)+1; const notes=r.nm?[]:rNotes(r.m,r.b,r.px); const g=r.x?(r.g||"x"):"";
    if(g&&g!==sep){sep=g;h+=`<li class="xsep">${XS[g]}</li>`}
    if(r.nm){h+=`<li class="row"><span class="rk">·</span><div class="nm">${esc(r.n)}<small>${esc(r.note)} · <a href="${esc(r.src)}" target="_blank" rel="noopener">${esc(r.srcn)}</a></small></div><div class="val"><b>—</b><span class="sub">not measured</span></div></li>`;return}
    h+=`<li class="row"><span class="rk">${rank}</span><div class="nm">${esc(r.n)}<small>${r.k} samples · ${r.s} site${r.s>1?"s":""} · ${r.y}${r.site?` · mostly ${esc(r.site)}`:""}</small></div><div class="val"><b>${nt(r)}</b> <span class="u">NTU</span><span class="sub">IQR ${r.p25}–${r.p75}</span></div>${r.nop?`<div class="nop">No property search · ${esc(r.nop)}</div>`:""}${notes.length?`<div class="note">${esc(notes.join(" "))}</div>`:""}</li>`});
  h+="</ol>";
  if(!R)h+=`<div class="snote"><strong>Gaps.</strong> ${k==="HI"?"Hawaii's flowing waters are named streams, and none of its few named rivers has enough samples.":"No river met the sample threshold."}</div>`;
  else if(R.q<5)h+=`<div class="snote"><strong>Gaps.</strong> Only ${R.q} river${R.q>1?"s":""} met the threshold of 24 samples over 3+ years.</div>`;
  return h+"</article>";
}
let LIMIT=100;
function zUrl(b,kw){const fs={sort:{value:"globalrelevanceex"},price:{min:100000,max:750000},tow:{value:false},mf:{value:false},con:{value:false},apa:{value:false},apco:{value:false},manu:{value:false}};
  if(kw)fs.att={value:kw};
  return "https://www.zillow.com/homes/for_sale/?searchQueryState="+encodeURIComponent(JSON.stringify({pagination:{},isMapVisible:true,isListVisible:true,mapBounds:{west:b[2],east:b[3],south:b[0],north:b[1]},filterState:fs}))}
const LW="https://www.landwatch.com/";
const TIER=[["on","On the water"],["near","Near · MLS waterfront"],["un","MLS waterfront · shore not mapped"]];
const money=n=>"$"+n.toLocaleString("en-US");
const fmtD=s=>s?new Date(s+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"";
const NEAR=()=>{const e=document.getElementById("incnear");return !e||e.checked};
function listingsFor(k,wi,pt,nw){return (LS[k]||[]).filter(x=>x[0]===wi&&(!pt||x[3]===pt)&&(!nw||x[15])&&wtOK(x[12])&&(NEAR()||x[1]!==1))}
function lItem(x,g){
  const [wi,t,price,ty,beds,baths,sqft,ac,addr,city,dom,dist,path,flag,first,isNew]=x;
  const facts=ty==="h"?[beds!=null?beds+" bd":null,baths!=null?baths+" ba":null,sqft?sqft.toLocaleString()+" sq ft":null,ac?ac+" ac":null]:["Land",ac?ac+" ac":null];
  const d=dist!=null?(t===0&&dist<15?"at the shore":`${dist} m from shore`):"";
  const seen=first&&first!==RUN.date?` · on our list since ${fmtD(first)}`:"";
  return `<li${isNew?' class="is-new"':""}><span class="pr">${money(price)}${newB(isNew)}</span><span class="ad">${esc(addr)}, ${esc(city)}<small>${facts.filter(Boolean).join(" · ")}${dom!=null?` · ${dom} days listed`:""}${d?` · ${d}`:""}${seen}</small></span><span><span class="tier ${TIER[t][0]}">${t===0&&!flag?"On the water · not marked waterfront":TIER[t][1]}</span> <a href="https://www.redfin.com${esc(path)}" target="_blank" rel="noopener">Redfin</a></span>${wtLine(path)}${g?springPair(g,x):""}</li>`}
function renderSprings(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, pt=document.getElementById("ptype").value,
    only=document.getElementById("haslist").checked, nw=document.getElementById("newonly").checked;
  const hitS=r=>(!s||r[16]===s)&&(!q||(r[1]+" "+r[2]+" "+r[11]+" "+NAMES[r[16]]).toLowerCase().includes(q)||r[16].toLowerCase()===q);
  const hitR=r=>(!s||r[13]===s)&&(!q||(r[1]+" "+r[2]+" "+r[10].join(" ")+" "+NAMES[r[13]]).toLowerCase().includes(q)||r[13].toLowerCase()===q);
  const block=(g,wi)=>{const L=listingsFor(g,wi,pt,nw); const c=[0,1,2].map(t=>L.filter(x=>x[1]===t).length), cn=L.filter(x=>x[15]).length;
    const chips=(cn?`<span class="cnt new">${cn} new</span>`:"")+[[0,"on"],[1,"near"],[2,"un"]].filter(([t])=>c[t]).map(([t,cl])=>`<span class="cnt ${cl}">${c[t]} ${["on the water","near","unmapped"][t]}</span>`).join("");
    return L.length?`<details class="lst"${nw?" open":""}><summary>${L.length} listing${L.length===1?"":"s"} ${chips}</summary><ul class="lsts">${L.map(x=>lItem(x,g)).join("")}</ul></details>`:`<div class="none-l">No ${pt==="h"?"houses":pt==="l"?"land":"listings"} on Redfin on this water right now.</div>`};
  const keep=(g,wi)=>!(only||nw||WTD())||listingsFor(g,wi,pt,nw).length;
  const val=(m,a,b)=>`<div class="val"><b>${m<1?m.toFixed(2):m.toFixed(1)}</b> <span class="u">NTU</span><span class="sub">IQR ${a}–${b}</span></div>`;
  const zb=bb=>[bb[1],bb[3],bb[0],bb[2]];
  const S=FSD.springs.map((r,i)=>[r,i+1]).filter(([r])=>hitS(r)&&keep(r[17],r[0])&&fsiOKs(r));
  const R=FSD.rivers.map((r,i)=>[r,i+1]).filter(([r])=>hitR(r)&&keep(r[14],r[0]));
  let h=`<article class="state nat"><div class="shead"><h2>Springs by clarity${s?" · "+esc(NAMES[s]):""}</h2><span class="count">${S.length} of ${FSD.springs.length}</span></div><ol>`;
  S.forEach(([r,rank])=>{const [wi,name,cty,m,a,b,n,yrs,y0,y1,sites,runs,bb,lwp,ploc,meth,st,g]=r;
    h+=`<li class="row"><span class="rk">${rank}</span><div class="nm">${esc(name)}<span class="st-tag">${st}</span><small>${esc(cty)} ${st==="LA"?"Parish":"Co."}, ${esc(NAMES[st])} · ${runs?`flows into ${esc(runs)} · `:""}${n} readings · ${yrs} years, ${y0}–${y1}${sites>1?` · ${sites} sites`:""}${gmSpring(r)}</small></div>${val(m,a,b)}
      ${fsiBox(fsiRow(r))}${block(g,wi)}<div class="links"><a href="${zUrl(zb(bb),"waterfront")}" target="_blank" rel="noopener">Zillow waterfront</a><a class="alt" href="${zUrl(zb(bb),null)}" target="_blank" rel="noopener">Zillow all</a><a class="alt" href="${LW+esc(lwp)}" target="_blank" rel="noopener">LandWatch: ${esc(cty)}</a></div></li>`});
  if(!S.length)h+=`<li class="row"><span></span><div class="nm"><small>No springs match.</small></div></li>`;
  const B=(typeof FSB!=="undefined"?FSB:[]).filter(r=>hitS(r)&&keep(r[17],r[0])&&fsiOKs(r));
  if(B.length){h+=`</ol></article><article class="state nat"><div class="shead"><h2>Also clear and blue · Florida field surveys</h2><span class="count">${B.length} of ${FSB.length}</span></div><p class="fsinote">Florida springs the state's field surveys describe as clear and blue that aren't in the ranking above, most because they have fewer than 6 turbidity readings. Found through the Florida Springs Institute; sorted by size.</p><ol>`;
    B.forEach(r=>{const [wi,name,cty,m,a,b,n,yrs,y0,y1,sites,runs,bb,lwp,ploc,meth,st,g,ll,mag,nv]=r;
      h+=`<li class="row"><span class="rk mg" title="Magnitude ${mag}">M${mag}</span><div class="nm">${esc(name)}<span class="st-tag">${st}</span><small>${esc(cty)} Co., ${esc(NAMES[st])} · magnitude ${mag}${nv>1?` · ${nv} vents`:""} · ${runs?`flows into ${esc(runs)} · `:""}${n?`${n} turbidity reading${n>1?"s":""}, ${y0===y1?y0:`${y0}–${y1}`}`:"no turbidity readings on record"}${gmSpring(r)}</small></div>${m!=null?val(m,a,b):`<div class="val"><span class="sub">no turbidity record</span></div>`}
      ${fsiBox(fsiRow(r))}${block(g,wi)}<div class="links"><a href="${zUrl(zb(bb),"waterfront")}" target="_blank" rel="noopener">Zillow waterfront</a><a class="alt" href="${zUrl(zb(bb),null)}" target="_blank" rel="noopener">Zillow all</a><a class="alt" href="${LW+esc(lwp)}" target="_blank" rel="noopener">LandWatch: ${esc(cty)}</a></div></li>`})}
  h+=`</ol></article><article class="state nat"><div class="shead"><h2>Spring-fed rivers${s?" · "+esc(NAMES[s]):""}</h2><span class="count">${R.length} of ${FSD.rivers.length}</span></div><ol>`;
  R.forEach(([r,rank])=>{const [wi,name,cty,m,a,b,n,sites,y0,y1,srcs,bb,lwps,st,g]=r;
    h+=`<li class="row"><span class="rk">${rank}</span><div class="nm">${esc(name)}<span class="st-tag">${st}</span><small>${esc(cty)} ${st==="LA"?"Parish":"Co."}, ${esc(NAMES[st])} · ranked springs nearby: ${esc(srcs.join(", "))} · ${n} samples · ${y0}–${y1}</small></div>${val(m,a,b)}
      ${block(g,wi)}<div class="links"><a href="${zUrl(zb(bb),"waterfront")}" target="_blank" rel="noopener">Zillow waterfront</a><a class="alt" href="${zUrl(zb(bb),null)}" target="_blank" rel="noopener">Zillow all</a>${lwps.map((p,i)=>`<a class="alt" href="${LW+esc(p)}" target="_blank" rel="noopener">LandWatch: ${esc(cty.split(", ")[i]||"")}</a>`).join("")}</div></li>`});
  if(!R.length)h+=`<li class="row"><span></span><div class="nm"><small>No rivers match.</small></div></li>`;
  document.getElementById("list").innerHTML=h+"</ol></article>";
}
function renderProperty(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value, pt=document.getElementById("ptype").value,
    only=document.getElementById("haslist").checked, nw=document.getElementById("newonly").checked;
  let html="";
  keys.forEach(k=>{if(s&&s!==k)return; const rows=(PR[k]||[]).filter(r=>!r[7]);
    const stateHit=!q||NAMES[k].toLowerCase().includes(q)||k.toLowerCase()===q;
    let shown=(stateHit?rows:rows.filter(r=>(r[1]+" "+r[5].map(c=>c[0]).join(" ")).toLowerCase().includes(q))).map(r=>[r,PR[k].indexOf(r)]);
    shown=shown.filter(([r,wi])=>!/satellite/.test(r[3]||"")||listingsFor(k,wi,pt,nw).length);
    if(only||nw||WTD())shown=shown.filter(([r,wi])=>listingsFor(k,wi,pt,nw).length);
    if(!shown.length&&!(stateHit&&!rows.length&&!only&&!nw))return;
    const all=(LS[k]||[]).filter(x=>(!pt||x[3]===pt)&&(!nw||x[15])&&wtOK(x[12])&&(NEAR()||x[1]!==1)), nOn=all.filter(x=>x[1]===0).length, nNew=all.filter(x=>x[15]).length;
    html+=`<article class="state"><div class="shead"><h2>${esc(NAMES[k])}<span class="ab">${k}</span></h2><span class="count">${all.length} listing${all.length===1?"":"s"}${all.length?` · ${nOn} on the water`:""}${nNew&&!nw?` · ${nNew} new`:""}</span></div><ol>`;
    shown.forEach(([r,wi])=>{const cty=r[5].map(c=>c[0]).join(", ");
      const lw=r[5].map(c=>`<a class="alt" href="${LW+esc(c[1])}" target="_blank" rel="noopener">LandWatch: ${esc(c[0])}</a>`).join("");
      const L=listingsFor(k,wi,pt,nw); const c=[0,1,2].map(t=>L.filter(x=>x[1]===t).length), cn=L.filter(x=>x[15]).length;
      const chips=(cn?`<span class="cnt new">${cn} new</span>`:"")+[[0,"on"],[1,"near"],[2,"un"]].filter(([t])=>c[t]).map(([t,cl])=>`<span class="cnt ${cl}">${c[t]} ${["on the water","near","unmapped"][t]}</span>`).join("");
      html+=`<li class="row"><span class="rk type">${r[0]==="l"?"Lake":r[0]==="g"?"Great Lake":"River"}</span><div class="nm">${esc(r[1])}<small>${r[0]==="g"?`Great Lakes shoreline · ${esc(r[3])} · only listings on the lake`:/satellite/.test(r[3]||"")?`Clear by satellite · ${esc(r[3].replace(" by satellite",""))} · not measured`:r[2]?`#${r[2]} ${r[0]==="l"?"clearest lake":"clearest river"} · ${esc(r[3])}${wAge(k,r[0],r[1])}${r[0]==="l"&&!/satellite/.test(r[3]||"")?cyChip(k,r[1]):""}`:"Known for clear water · not measured"}${cty?` · ${r[0]==="g"&&r[5].length>3?r[5].length+" counties":esc(cty)+" "+(k==="LA"?"Parish":"Co.")}`:""}</small></div><span></span>
        ${L.length?`<details class="lst"${nw?" open":""}><summary>${L.length} listing${L.length===1?"":"s"} ${chips}</summary><ul class="lsts">${L.map(lItem).join("")}</ul></details>`:`<div class="none-l">No ${pt==="h"?"houses":pt==="l"?"land":"listings"} on Redfin on the water right now.</div>`}
        ${r[0]==="g"?(r[5].length>3?"":`<div class="links">${lw}</div>`):`<div class="links"><a href="${zUrl(r[4],"waterfront")}" target="_blank" rel="noopener">Zillow waterfront</a><a class="alt" href="${zUrl(r[4],null)}" target="_blank" rel="noopener">Zillow all</a>${lw}</div>`}</li>`});
    html+="</ol>";
    if(!rows.length)html+=`<div class="snote"><strong>Gaps.</strong> This state has no lakes or rivers on the lists.</div>`;
    html+="</article>"});
  document.getElementById("list").innerHTML=html||`<p class="empty">${nw?"No new listings match.":"No lake, river or state matches that search."}</p>`;
}
function renderNational(){
  const q=document.getElementById("q").value.trim().toLowerCase(), s=sel.value;
  const kind=document.getElementById("kind").value, dir=document.getElementById("dir").value;
  const data=kind==="lakes"?NL:NR;
  let rows=[];
  data.forEach((r,i)=>{if(s&&r[1]!==s)return;
    if(q&&!(r[0]+" "+NAMES[r[1]]+" "+(kind==="lakes"?r[2]:"")).toLowerCase().includes(q)&&r[1].toLowerCase()!==q)return;
    rows.push([i+1,r])});
  if(dir==="murky")rows.reverse();
  const total=rows.length, view=rows.slice(0,LIMIT);
  const noun=kind==="lakes"?(total===1?"lake":"lakes"):(total===1?"river":"rivers");
  let h=`<article class="state nat"><div class="shead"><h2>${kind==="lakes"?"Lakes by clarity":"Rivers by turbidity"}${s?" · "+esc(NAMES[s]):""}</h2><span class="count">${total.toLocaleString()} ${noun}</span></div><ol>`;
  view.forEach(([rank,r])=>{
    if(kind==="lakes"){
      const notes=[];const ln=LAKE_NOTES[r[1]+"|"+r[0]];if(ln)notes.push(ln);
      if(r[9]>=50)notes.push("Most readings come from code-labeled stations matched to this lake by location.");
      h+=`<li class="row"><span class="rk">${rank}</span><div class="nm">${esc(r[0])}<span class="st-tag">${r[1]}</span><small>${r[2]?esc(r[2])+(r[1]==="LA"?" Parish":" Co.")+", ":""}${esc(NAMES[r[1]])} · ${r[5]} readings · ${r[6]} years, ${r[7]}–${r[8]}</small></div><div class="val"><b>${r[3].toFixed(1)}</b> <span class="u">ft</span><span class="sub">${r[4].toFixed(1)} m</span></div>${notes.length?`<div class="note">${esc(notes.join(" "))}</div>`:""}</li>`;
    }else{
      const notes=rNotes(r[2],r[9],r[10]);
      const v=r[9]>=50?"&lt; RL":(r[2]<1?r[2].toFixed(2):r[2]<10?r[2].toFixed(1):Math.round(r[2]).toString());
      h+=`<li class="row"><span class="rk">${rank}</span><div class="nm">${esc(r[0])}<span class="st-tag">${r[1]}</span><small>${esc(NAMES[r[1]])} · ${r[5]} samples · ${r[6]} site${r[6]>1?"s":""} · ${r[7]}–${r[8]}${r[11]?` · mostly ${esc(r[11])}`:""}</small></div><div class="val"><b>${v}</b> <span class="u">NTU</span><span class="sub">IQR ${r[3]}–${r[4]}</span></div>${notes.length?`<div class="note">${esc(notes.join(" "))}</div>`:""}</li>`;
    }});
  h+="</ol>";
  if(total>LIMIT)h+=`<div class="more"><button id="more" type="button">Show ${Math.min(100,total-LIMIT)} more</button></div>`;
  if(!total)h=`<p class="empty">No ${kind==="lakes"?"lake":"river"} or state matches that search.</p>`;
  document.getElementById("list").innerHTML=h+"</article>";
}

