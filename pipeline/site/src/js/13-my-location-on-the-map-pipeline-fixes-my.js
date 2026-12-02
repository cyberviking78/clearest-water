/* ---------- "My location" on the map (pipeline/fixes/my_location.py) ---------- */
function locCtl(m){
  if(MAPV.locCtl||!navigator.geolocation)return;
  const C=L.Control.extend({onAdd(){const b=L.DomUtil.create("button","loc-btn");b.type="button";b.textContent="My location";b.title="Show where you are and follow as you move";
    L.DomEvent.disableClickPropagation(b);
    b.onclick=()=>{
      if(MAPV.locWatch!=null){navigator.geolocation.clearWatch(MAPV.locWatch);MAPV.locWatch=null;if(MAPV.locLayer)m.removeLayer(MAPV.locLayer);MAPV.locLayer=null;b.classList.remove("on");b.textContent="My location";return}
      b.textContent="Finding you…"; let first=true;
      MAPV.locWatch=navigator.geolocation.watchPosition(p=>{
        const ll=[p.coords.latitude,p.coords.longitude], acc=Math.min(p.coords.accuracy||50,5000);
        if(!MAPV.locLayer){MAPV.locLayer=L.layerGroup([L.circle(ll,{radius:acc,color:"#1a73e8",weight:1,fillColor:"#1a73e8",fillOpacity:.12,interactive:false}),
            L.circleMarker(ll,{radius:8,color:"#fff",weight:3,fillColor:"#1a73e8",fillOpacity:1}).bindTooltip("You are here",{direction:"top"})]).addTo(m)}
        else{const [c,d]=MAPV.locLayer.getLayers();c.setLatLng(ll).setRadius(acc);d.setLatLng(ll)}
        if(first){first=false;m.setView(ll,Math.max(m.getZoom(),9));b.classList.add("on");b.textContent="Stop following"}
      },e=>{b.textContent="My location";MAPV.locWatch=null;alertLite(e.code===1?"Location is turned off for this site. Allow it in the browser's site settings, then try again.":"Couldn't get your location right now.")},
      {enableHighAccuracy:true,maximumAge:15000,timeout:20000});
    };return b}});
  MAPV.locCtl=new C({position:"topleft"}).addTo(m)}
function alertLite(t){const d=document.getElementById("mapcount");if(d){const s=document.createElement("div");s.className="loc-msg";s.textContent=t;d.prepend(s);setTimeout(()=>s.remove(),8000)}}

