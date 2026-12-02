/* ---------- Missouri springs: inventory, 1944 and 1982 spring books, Commons photos (pipeline/mo_2026_11) ---------- */
function moLinks(f){const L=[];
  if(f[6])L.push(`<a href="${esc(f[15]||f[6])}" target="_blank" rel="noopener" title="${esc(f[16]||"")}">Photo</a>`);
  if(f[12])L.push(`<a href="${B44}#page=${f[12]}" target="_blank" rel="noopener">1944 photo</a>`);
  if(f[11])L.push(`<a href="${B44}#page=${f[11]}" target="_blank" rel="noopener">1944 description</a>`);
  if(f[10])L.push(`<a href="${B82}" target="_blank" rel="noopener" title="Springs of Missouri (1982), page ${f[10]} as printed">Springs of Missouri, p. ${f[10]}${f[14]?" (photo)":""}</a>`);
  return L.join("")}
function moBox(f){if(!(f[5]||f[6]||f[8]||f[10]||f[11]))return "";
  const img=f[6];
  return `<div class="fsi">${img?`<a class="fsi-ph" href="${esc(f[15]||img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>`:""}<div>${fsiBadge(f)||`<span class="fl">Look not described</span>`} <span class="fsi-src">Missouri spring inventory: ${esc(f[2])}${f[4]<9?`, magnitude ${f[4]}`:""}${f[13]?" · public land":""}</span>${f[8]?`<q>${esc(f[8])}</q>`:""}<span class="fsi-l">${moLinks(f)}</span>${f[16]?`<span class="fsi-cr">Photo: ${esc(f[16])}</span>`:""}</div></div>`}
function moPop(f){if(!(f[5]||f[6]||f[8]||f[12]))return "";
  return `<div class="pp-sub">${fsiBadge(f)||"Missouri spring inventory"}${f[8]?` <i>${esc(f[8].length>160?f[8].slice(0,157)+"…":f[8])}</i>`:""} ${moLinks(f).replace(/<a /g,'<a style="margin-right:8px" ')}</div>`}
