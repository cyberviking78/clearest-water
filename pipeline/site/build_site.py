"""Build the GitHub Pages copy as a small page, its code and its data files (Dec 2, 2026).
The refresh steps still assemble one self-contained page (pipeline/page.html, which is also the claude.ai artifact). For the web
copy, this splits it:
  index.html             the page's HTML and styles, the core data the first screen needs (lake and river rankings, sources)
                         and a small loader (loader.js)
  s/lib.<hash>.js        Leaflet, MarkerCluster and TopoJSON (unchanged between refreshes, so the browser keeps it)
  s/app.<hash>.js        the page's code, with each big data table declared but not filled
  s/data/<name>.<hash>.json  one file per data table (listings for each tab, map layers, night-sky grid); TR, the trail
                         table, is split into its trail list (TR) and its listings (TR.L) because several tabs need only the list
The loader fetches only what the opening tab needs and loads the rest as tabs and map layers are opened (see loader.js), keeps
the filters in the address, draws long lists as you scroll, and gives phones the map-first layout (site.css). File names carry
a hash of their content, so a browser never mixes an old file with a new page.
If anything here doesn't match the page (a pattern the split relies on has changed), build() raises and make_site.py writes the
classic one-file page instead, so the site never breaks because of this step.
Usage: imported by make_site.py: build(html, repo_dir)"""
import glob, hashlib, json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
LAZY = ["LS", "FSD", "PR", "NL", "NR", "SH", "TR", "WT", "CT", "OG", "RF", "RFZ", "ML", "OC", "FSI", "FSB", "MOS", "UP", "DS", "LAND", "SKY", "SAT", "EX"]
def _h(b): return hashlib.sha1(b if isinstance(b, bytes) else b.encode()).hexdigest()[:10]
def _skel(o):
    """what a table looks like before its file arrives: same top-level keys, lists and maps empty, small values kept"""
    if isinstance(o, list): return []
    if isinstance(o, dict):
        return {k: ([] if isinstance(v, list) else {} if isinstance(v, dict) else ("" if isinstance(v, str) and len(v) > 300 else v)) for k, v in o.items()}
    return o
def build(h, repo):
    scripts = [(m.start(), m.end(), m.group(1)) for m in re.finditer(r"<script>(.*?)</script>", h, re.S)]
    main = [s for s in scripts if "function setMode(" in s[2]]
    assert len(main) == 1, "main script not found"
    ms, me, code = main[0]
    libs = [s for s in scripts if s is not main[0] and ("leaflet" in s[2][:400].lower() or "markercluster" in s[2][:400].lower() or "topojson" in s[2][:400].lower())]
    assert len(libs) == 3, f"expected 3 library scripts, found {len(libs)}"
    assert all(s[1] < ms for s in libs), "libraries must come before the page's code"
    # ---- pull the data tables out of the code
    data, out, i = {}, [], 0
    for n in LAZY:
        if n == "SAT" and "const SAT=" not in code: continue          # added by water/sat_tab.py
        ms_ = list(re.finditer(r"(?m)^const " + n + r"=", code))
        assert len(ms_) == 1, f"table {n} found {len(ms_)} times"; m = ms_[0]
        s = m.end(); o, e = json.JSONDecoder().raw_decode(code[s:])
        assert code[s + e] == ";", f"table {n} isn't followed by ;"
        if isinstance(o, dict) and o.get("src") and not o.get("L"):          # a stub whose rows live in their own file (explore/ex.json)
            o = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), o["src"].replace("pipeline/", "", 1))))
        data[n] = (m.start(), s + e + 1, o)
    spans = sorted((a, b, n) for n, (a, b, o) in data.items())
    for a, b, n in spans:
        assert a >= i, "overlapping tables"; out.append(code[i:a]); out.append(f"var {n};"); i = b
    out.append(code[i:]); app = "".join(out)
    # ---- code changes the split needs (each must match exactly once)
    def rep(s, old, new):
        assert s.count(old) == 1, f"{s.count(old)}x: {old[:80]}"; return s.replace(old, new)
    a = app.index('document.querySelectorAll(".shdate")'); b = app.rindex("\nsetMode(mode);")
    assert a < b and "rundate" not in app[a:b] and "\nconst " not in app[a:b] and "\nlet " not in app[a:b] and "\nfunction " not in app[a:b]
    app = app[:a] + "function __fills(){\n" + app[a:b] + "\n}\n__fills();\n__install();" + app[b:]
    assert app.count("__install();") == 1
    # scripts after the page's code (the web copy's basemaps) run after it, as before: they go at the end of app.js
    after = [sc for sc in scripts if sc[0] > me]
    for sc in after: app += "\n;\n" + sc[2]
    # ---- files
    os.makedirs(os.path.join(repo, "s", "data"), exist_ok=True)
    keep, DF, SK = set(), {}, {}
    def write(rel, text):
        p = os.path.join(repo, "s", rel); open(p, "w").write(text); keep.add(os.path.abspath(p)); return "s/" + rel
    for n, (_, _, o) in data.items():
        if n == "TR":
            rows = o["L"]; meta = {k: v for k, v in o.items() if k != "L"}; meta["L"] = []
            t = json.dumps(meta, separators=(",", ":"), ensure_ascii=False); DF["TR"] = write(f"data/TR.{_h(t)}.json", t)
            t = json.dumps(rows, separators=(",", ":"), ensure_ascii=False); DF["TR.L"] = write(f"data/TR.L.{_h(t)}.json", t)
        else:
            t = json.dumps(o, separators=(",", ":"), ensure_ascii=False); DF[n] = write(f"data/{n}.{_h(t)}.json", t)
        SK[n] = _skel(o)
    lib = "\n;\n".join(s[2] for s in sorted(libs))
    libf = write(f"lib.{_h(lib)}.js", lib)
    appf = write(f"app.{_h(app)}.js", app)
    loader = open(os.path.join(HERE, "loader.js")).read()
    loader = (loader.replace("__DF__", json.dumps(DF)).replace("__SK__", json.dumps(SK, separators=(",", ":"), ensure_ascii=False))
                    .replace("__APP__", json.dumps(appf)))
    css = open(os.path.join(HERE, "site.css")).read()
    # ---- the page: libraries by reference, the main script replaced by the loader
    parts, i = [], 0
    for a, b, _ in sorted(libs):
        parts.append(h[i:a]); parts.append(""); i = b
    parts.append(h[i:ms]); parts.append(f"<style>{css}</style><script>{loader}</script>"); i = me
    for a, b, _ in after:
        parts.append(h[i:a]); i = b
    parts.append(h[i:])
    page = "".join(parts)
    assert page.count("</head>") >= 1
    page = page.replace("</head>", f'<script src="{libf}"></script></head>', 1)
    assert f'src="{libf}"' in page and "__install" in page and 'id="list"' in page
    open(os.path.join(repo, "index.html"), "w").write(page)
    # ---- drop files from earlier builds
    for f in glob.glob(os.path.join(repo, "s", "*.js")) + glob.glob(os.path.join(repo, "s", "data", "*.json")):
        if os.path.abspath(f) not in keep: os.remove(f)
    sz = lambda f: os.path.getsize(os.path.join(repo, f))
    print(f"web copy: index.html {sz('index.html') // 1024} KB, code {sz(appf) // 1024} KB, libraries {sz(libf) // 1024} KB, "
          f"{len(DF)} data files {sum(sz(f) for f in DF.values()) // 1024 // 1024} MB", flush=True)
    return True
