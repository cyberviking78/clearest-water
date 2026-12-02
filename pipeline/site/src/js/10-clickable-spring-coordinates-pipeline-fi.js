/* ---------- clickable spring coordinates (pipeline/fixes/coords_links.py) ---------- */
const gmF=v=>(+v).toFixed(5);
function gmLink(lat,lon,label){if(lat==null||lon==null)return "";const ll=gmF(lat)+","+gmF(lon);
  return `<span class="gm">${label?label+" ":""}<a href="https://www.google.com/maps/search/?api=1&query=${ll}" target="_blank" rel="noopener" title="Open this point in Google Maps">${gmF(lat)}, ${gmF(lon)}</a> <a class="gm-sat" href="https://www.google.com/maps/@?api=1&map_action=map&center=${ll}&zoom=19&basemap=satellite" target="_blank" rel="noopener" title="Same spot in satellite view">satellite</a></span>`}
function gmBoth(vlat,vlon,lat,lon){if(vlat==null||lat==null)return "";
  return `<a href="https://www.google.com/maps/dir/?api=1&origin=${gmF(lat)},${gmF(lon)}&destination=${gmF(vlat)},${gmF(vlon)}&travelmode=walking" target="_blank" rel="noopener" title="Google Maps with the listing and the vent both pinned">vent and listing on Google Maps</a>`}
function gmSpring(r){const ll=springLL(r); return ` · ${gmLink(ll[0],ll[1],"vent")}`}
