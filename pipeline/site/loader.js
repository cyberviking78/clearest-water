/* Clearest Water by State: loader for the web copy (pipeline/site/build_site.py, Dec 2, 2026).
   The page's code lives in app.<hash>.js and its data in data/<name>.<hash>.json. This script loads only the data the tab you
   open needs (and, on the map, the layers that are switched on), then starts the code; other tabs' data loads when you open them.
   It also keeps the open tab, the filters and the map view in the address (so a view can be bookmarked or sent), draws long
   lists a page at a time as you scroll, and on phones opens on the map with a slide-up list of the listings in view, a single
   scrolling row of tabs and the introductions behind an About button. */
(function () {
  const DF = __DF__, SK = __SK__, APP = __APP__;
  const HAS = window.__HAS = {}, LOADING = {};
  for (const n in SK) if (!(n in window)) window[n] = JSON.parse(JSON.stringify(SK[n]));
  const phone = () => window.matchMedia("(max-width:760px)").matches;
  window.__phone = phone;
  /* ---- data on demand */
  function apply(n, d) {
    if (n.endsWith(".L")) { const b = n.slice(0, -2); window[b].L = d; }
    else {
      if (window[n] && Array.isArray(window[n].L) && window[n].L.length && Array.isArray(d.L) && !d.L.length) {   /* rows arrived first: keep them */
        d.L = window[n].L;
        try { if (DXO && DXO[n] && DXO[n].obj === window[n]) DXO[n].obj = d } catch (e) { }   /* and the manufactured-home filter's copy */
      }
      window[n] = d;
    }
    HAS[n] = 1;
    if (window.__afterLoad) try { window.__afterLoad(n) } catch (e) { console.error(e) }
  }
  window.__need = function (names) {
    const todo = [...new Set(names)].filter(n => DF[n] && !HAS[n]);
    return Promise.all(todo.map(n => LOADING[n] || (LOADING[n] = fetch(DF[n]).then(r => { if (!r.ok) throw new Error(n + " " + r.status); return r.json() })
      .then(d => apply(n, d)).catch(e => { delete LOADING[n]; console.error("data", n, e); throw e }))));
  };
  window.__has = names => names.every(n => !DF[n] || HAS[n]);
  const BASE = ["LS", "FSD", "PR", "FSB", "WT", "TR", "FSI", "MOS"];
  window.__MODE = { lakes: [], rivers: [], national: ["NL", "NR"], property: BASE, springs: BASE, heads: ["SH", "WT", "TR", "FSI", "MOS", "FSD"],
    trails: ["TR", "TR.L", "WT"], cities: ["CT", "TR", "TR.L"], og: ["OG"], rf: ["RF", "RFZ"], ml: ["ML"], oc: ["OC"], up: ["UP"], ds: ["DS"], vw: BASE.concat(["UP"]), land: ["LAND"], explore: ["EX"], map: BASE };
  window.__mapNeed = function () {
    const c = id => { const e = document.getElementById(id); return !!(e && e.checked) }, so = c("upsolo"), n = BASE.slice();
    if (!so) {
      if (c("showsh")) n.push("SH"); if (c("showtr")) n.push("TR.L"); if (c("showog")) n.push("OG"); if (c("showrf")) n.push("RF", "RFZ");
      if (c("showml")) n.push("ML"); if (c("showoc")) n.push("OC"); if (c("showland")) n.push("LAND"); if (c("showds")) n.push("DS"); if (c("showct")) n.push("CT", "TR.L");
    }
    if (c("showup")) n.push("UP"); if (c("geosky")) n.push("SKY"); if (c("showsat")) n.push("SAT");
    return n;
  };
  /* ---- the tab to open: the address (?tab=), else the old #hash or the last tab used; phones open on the map */
  const Q = new URLSearchParams(location.search);
  const MODES = ["lakes", "rivers", "national", "property", "springs", "heads", "trails", "cities", "og", "rf", "ml", "oc", "up", "ds", "vw", "land", "explore", "map"];
  const HASH = { "#rivers": "rivers", "#lakes": "lakes", "#national": "national", "#property": "property", "#springs": "springs", "#map": "map",
    "#springheads": "heads", "#trails": "trails", "#cities": "cities", "#oldgrowth": "og", "#rainforest": "rf", "#mountainlakes": "ml",
    "#oceanfront": "oc", "#upscale": "up", "#darksky": "ds", "#verified": "vw", "#landscape": "land", "#explore": "explore" };
  let m0 = Q.get("tab");
  if (!MODES.includes(m0)) {
    m0 = HASH[location.hash] || null;
    if (!m0 && /^#pair=/.test(location.hash)) m0 = "map";
    if (!m0 && /^#short=/.test(location.hash)) m0 = "explore";
    if (!m0 && phone()) m0 = "map";
    if (!m0) { try { const s = localStorage.getItem("secchi-mode"); if (MODES.includes(s)) m0 = s } catch (e) { } }
    m0 = m0 || "lakes";
  }
  window.__startMode = m0;
  const list = document.getElementById("list");
  if (list) list.innerHTML = '<p class="empty">Loading…</p>';
  const first = m0 === "map" ? BASE : (window.__MODE[m0] || []);
  function start() { const s = document.createElement("script"); s.src = APP; s.onerror = () => { if (list) list.innerHTML = '<p class="empty">The page didn\'t load. Check your connection and reload.</p>' }; document.body.appendChild(s) }
  window.__need(first).then(start, start);
  /* ---- after the page's code has run, just before it opens the first tab (called from app.js) */
  window.__install = function () {
    const $ = id => document.getElementById(id);
    /* caches the page builds from data, cleared when that data arrives */
    window.__afterLoad = function (n) {
      try { if (["LS", "FSD", "PR", "FSB"].includes(n)) { ALLL = null; WIDX = null } } catch (e) { }
      try { if (n === "FSD" || n === "FSB") SGW = null } catch (e) { }
      try { if (n === "FSI" || n === "MOS") { SPLC = null; FSIC.clear() } } catch (e) { }
      try { if (n === "LAND") { LANDI.clear(); LAND.L.forEach(x => LANDI.set(x[0], x)) } } catch (e) { }
      try { if (n === "CT") { for (const k in CTW) delete CTW[k]; CT.W.forEach(w => { CTW[w[4]] = [w[1], w[2], w[3]] }); CT.L.forEach(x => { if (x[19]) CTW[x[12]] = [x[1], x[11], x[13]] }) } } catch (e) { }
      try { if (n === "RFZ" && MAPV) MAPV.rfZ = null } catch (e) { }
      try { if (window.__fills) __fills() } catch (e) { }
      try { if (DX && (($("hidemf") && $("hidemf").checked) || ($("hideflood") && $("hideflood").checked))) mfApply() } catch (e) { }
      try { if (n === "EX" && mode === "explore") { const w = $("exwrap"); if (w) w.remove() } } catch (e) { }
    };
    /* tabs: load what the tab needs first */
    const setMode0 = setMode, render0 = render, skyLoad0 = skyLoad;
    let pendingMode = null;
    setMode = function (m) {
      const need = m === "map" ? __mapNeed() : (__MODE[m] || []);
      if (__has(need)) { pendingMode = null; setMode0(m); urlWrite(); return }
      if (m === "map") {                      /* the map opens with what's loaded; render() fills in the other layers as they arrive */
        pendingMode = null;
        __need(__MODE.map).then(() => { setMode0(m); urlWrite() }).catch(() => { });
        return;
      }
      pendingMode = m;
      document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-pressed", b.id === "t-" + m));
      if (list) list.innerHTML = '<p class="empty">Loading…</p>';
      __need(need).then(() => { if (pendingMode === m) { pendingMode = null; setMode0(m); urlWrite() } })
        .catch(() => { if (list) list.innerHTML = '<p class="empty">This tab\'s data didn\'t load. Check your connection and try again.</p>' });
    };
    render = function () {
      const need = mode === "map" ? __mapNeed() : (__MODE[mode] || []);
      urlWrite();
      const done = () => { if (mode === "map" && window.sheetUpdate) sheetUpdate() };
      if (__has(need)) { const r = render0(); done(); return r }
      if (mode === "map") { render0(); __need(need).then(() => { if (mode === "map") { render0(); done() } }).catch(() => { }); return }
      __need(need).then(() => render0()).catch(() => { });
    };
    skyLoad = function () { return __need(["SKY"]).then(() => skyLoad0()) };
    /* long lists: a closed list's entries are drawn when it's opened; the next page loads as you scroll to the end */
    const LZ = [];
    const desc = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
    if (list && desc) Object.defineProperty(list, "innerHTML", {
      configurable: true, get() { return desc.get.call(this) },
      set(v) {
        LZ.length = 0;
        v = String(v).replace(/(<details class="lst"(?![^>]*\bopen\b)[^>]*>\s*<summary>[\s\S]*?<\/summary>\s*<ul class="lsts">)([\s\S]*?)(<\/ul>\s*<\/details>)/g,
          (mm, a, b, c) => { LZ.push(b); return a + '<li class="lz" data-lz="' + (LZ.length - 1) + '" hidden></li>' + c });
        desc.set.call(this, v);
      }
    });
    const lzFill = d => { const z = d && d.querySelector(":scope>ul.lsts>li.lz"); if (z) { const ul = z.parentNode; ul.innerHTML = LZ[+z.dataset.lz] || "" } };
    document.addEventListener("toggle", e => { const d = e.target; if (d.open && d.tagName === "DETAILS") lzFill(d) }, true);
    /* a tap on the summary fills the list too (some browsers send no toggle to the document) */
    document.addEventListener("click", e => { const s = e.target.closest && e.target.closest("details.lst>summary"); if (s) lzFill(s.parentNode) }, true);
    if ("IntersectionObserver" in window && list) {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting && en.target.isConnected) { io.unobserve(en.target); en.target.click() } }), { rootMargin: "600px 0px" });
      new MutationObserver(() => { const b = $("more"); if (b && !b.dataset.io) { b.dataset.io = 1; io.observe(b) } }).observe(list, { childList: true, subtree: true });
    }
    /* the address holds the tab, the filters and the map view */
    const ctrls = [...document.querySelectorAll(".controls input[id], .controls select[id], #mapwrap input[type=checkbox][id]")]
      .filter(e => e.type !== "button" && !["mxf", "mxl", "mxx", "mapmax", "georoad"].includes(e.id));
    const def = e => e.type === "checkbox" ? e.defaultChecked : e.tagName === "SELECT" ? ([...e.options].find(o => o.defaultSelected) || e.options[0] || {}).value : e.defaultValue;
    const val = e => e.type === "checkbox" ? e.checked : e.value;
    let urlAt = null, urlReady = false;
    function urlWrite() {
      if (!urlReady) return;
      const p = new URLSearchParams(); p.set("tab", mode);
      ctrls.forEach(e => { const v = val(e), d = def(e); if (v !== d && !(e.id === "q" && !v)) p.set(e.id, e.type === "checkbox" ? (v ? "1" : "0") : v) });
      if (mode === "map" && MAPV && MAPV.map) { const c = MAPV.map.getCenter(); p.set("at", c.lat.toFixed(4) + "," + c.lng.toFixed(4) + "," + MAPV.map.getZoom()) }
      const h = /^#pair=/.test(location.hash) ? location.hash : "";
      const u = location.pathname + "?" + p.toString().replace(/%2C/g, ",") + h;
      if (u !== location.pathname + location.search + location.hash) try { history.replaceState(null, "", u) } catch (e) { }
    }
    window.__urlWrite = urlWrite;
    ctrls.forEach(e => {
      if (!Q.has(e.id)) return; const v = Q.get(e.id);
      if (e.type === "checkbox") e.checked = v === "1"; else if (e.tagName === "SELECT") { if ([...e.options].some(o => o.value === v)) e.value = v } else e.value = v;
    });
    ctrls.forEach(e => { e.addEventListener("input", urlWrite); e.addEventListener("change", urlWrite) });
    if (/^-?[\d.]+,-?[\d.]+,\d+$/.test(Q.get("at") || "")) urlAt = Q.get("at").split(",").map(Number);
    mode = __startMode;
    setTimeout(() => { urlReady = true; urlWrite() }, 0);
    /* map view from the address, then the address follows the map */
    const mapHook = setInterval(() => {
      if (!(MAPV && MAPV.map)) return; clearInterval(mapHook);
      const m = MAPV.map;
      if (urlAt) { const a = urlAt; urlAt = null; setTimeout(() => m.setView([a[0], a[1]], a[2]), 400); setTimeout(() => m.setView([a[0], a[1]], a[2]), 1500) }
      m.on("moveend", () => { urlWrite(); sheetUpdate() });
      if (phone() || window.matchMedia("(pointer:coarse)").matches) sheetInit();
      new MutationObserver(() => sheetUpdate(true)).observe($("mapwrap"), { attributes: true, attributeFilter: ["class", "hidden"] });
    }, 200);
    /* phones: a single scrolling row of tabs, the introductions behind About, the map first and full screen */
    const hdr = document.querySelector("header .brand");
    if (hdr && !$("aboutbtn")) {
      hdr.insertAdjacentHTML("beforeend", '<button id="aboutbtn" class="aboutbtn" type="button" aria-expanded="false">About</button>');
      $("aboutbtn").onclick = () => { const on = !document.documentElement.classList.contains("about"); document.documentElement.classList.toggle("about", on); $("aboutbtn").setAttribute("aria-expanded", on); if (on) { const l = $("lede"); l && l.scrollIntoView({ block: "nearest" }) } };
    }
    const pressed = () => { const b = document.querySelector('.tabs button[aria-pressed="true"]'); if (b && phone()) b.scrollIntoView({ inline: "center", block: "nearest" }) };
    new MutationObserver(pressed).observe(document.querySelector(".tabs"), { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
    /* (the page's own full-screen button also asks the browser for full screen on the next tap; opening the map this way doesn't) */
    if (phone() && __startMode === "map" && !/^#pair=/.test(location.hash)) setTimeout(() => { try { if (!MAPMAX.on) { const arm = mxArm; mxArm = function () { }; try { mapMaxSet(true) } finally { mxArm = arm } } } catch (e) { } }, 50);
    /* phones: the slide-up list of listings in view */
    let sheetOn = false, sheetT = null;
    function sheetInit() {
      const w = $("mapwrap"); if (!w || $("sheet")) return;
      w.insertAdjacentHTML("beforeend", '<div id="sheet" class="sheet"><button id="shh" class="shh" type="button" aria-expanded="false"><span class="grip"></span><span id="shc">Listings in view</span></button><div id="shl" class="shl"></div></div>');
      $("shh").onclick = () => { sheetOn = !sheetOn; $("sheet").classList.toggle("open", sheetOn); $("shh").setAttribute("aria-expanded", sheetOn); sheetUpdate(true) };
      let y0 = null; $("shh").addEventListener("touchstart", e => { y0 = e.touches[0].clientY }, { passive: true });
      $("shh").addEventListener("touchend", e => { if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; if (Math.abs(dy) > 30 && (dy < 0) !== sheetOn) $("shh").click() }, { passive: true });
      sheetUpdate(true);
    }
    const GROUPS = () => [MAPV.cluster, MAPV.heads, MAPV.trl, MAPV.ct, MAPV.ogl, MAPV.rfl, MAPV.mll, MAPV.ocl, MAPV.upl, MAPV.dsl, MAPV.lndl].filter(Boolean);
    function inView() {
      const m = MAPV.map, b = m.getBounds(), c = m.getCenter(), out = [];
      GROUPS().forEach(g => { if (!m.hasLayer(g)) return; g.eachLayer(l => { if (l.getLatLng && l.getPopup && l.getPopup() && b.contains(l.getLatLng())) out.push([l, g]) }) });
      out.sort((a, b2) => a[0].getLatLng().distanceTo(c) - b2[0].getLatLng().distanceTo(c));
      return out;
    }
    window.sheetUpdate = sheetUpdate;
    function sheetUpdate(now) {
      if (!$("sheet")) return;
      clearTimeout(sheetT); sheetT = setTimeout(() => {
        const vis = mode === "map" && MAPV && MAPV.map && document.getElementById("mapwrap").classList.contains("max");
        $("sheet").hidden = !vis; if (!vis) return;
        const L = inView(), seen = new Set(), rows = [];
        for (const [l, g] of L) {
          if (rows.length >= 120) break;
          let html = l.getPopup().getContent(); if (typeof html === "function") try { html = html(l) } catch (e) { continue }
          const d = document.createElement("div"); d.innerHTML = String(html);
          const a = d.querySelector('a[href^="https://www.redfin.com/"]'); const href = a ? a.getAttribute("href") : "";
          if (href && seen.has(href)) continue; if (href) seen.add(href);
          const pr = d.querySelector(".pp-price"), sub = d.querySelector(".pp-sub"), divs = [...d.children].filter(x => x.tagName === "DIV" && !x.className);
          const pid = (/\/home\/(\d+)/.exec(href) || [])[1];
          rows.push({ l, g, price: pr ? pr.textContent.trim() : "", sub: sub ? sub.textContent.trim() : "", addr: divs[0] ? divs[0].textContent.trim() : "", pid });
        }
        $("shc").textContent = L.length ? `${L.length.toLocaleString()} listing${L.length === 1 ? "" : "s"} in view` + (sheetOn ? "" : " · tap for the list") : "No listings in view: zoom out or move the map";
        if (!sheetOn) return;
        $("shl").innerHTML = rows.map((r, i) => {
          const t = window.dxThumb && r.pid ? dxThumb(r.pid) : "";
          return `<div class="shi" data-i="${i}">${t}<div class="shx"><b>${esc(r.price)}</b><span>${esc(r.sub)}</span><span>${esc(r.addr)}</span></div></div>`
        }).join("") + (L.length > rows.length ? `<p class="shm">Showing the ${rows.length} nearest the center of the map. Zoom in to see the rest.</p>` : "");
        $("shl").querySelectorAll(".shi").forEach(el => el.onclick = e => {
          if (e.target.closest(".dxph")) return; const r = rows[+el.dataset.i];
          sheetOn = false; $("sheet").classList.remove("open"); $("shh").setAttribute("aria-expanded", false);
          if (r.g.zoomToShowLayer) r.g.zoomToShowLayer(r.l, () => r.l.openPopup()); else { MAPV.map.setView(r.l.getLatLng(), Math.max(MAPV.map.getZoom(), 14)); r.l.openPopup() }
        });
      }, now === true ? 0 : 250);
    }
  };
})();
