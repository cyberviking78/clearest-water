"""The site's source as a template (Dec 2, 2026). Until now the page was one 11 MB file, pipeline/page.html, that about 20 patch
scripts edited in place. Now the source lives in files, and page.html is built from them:
  site/src/page.html        the page's markup, with include lines where its styles and scripts go
  site/src/css/*.css        the styles
  site/src/js/*.js          the page's code, one file per section (map tab, property tab, ...), in page order
  site/src/vendor/*.js      Leaflet, MarkerCluster and TopoJSON (inlined so the page loads nothing from other sites)
  explore/explore.*         the Explore tab (its own folder, included from there)
  site/data/<NAME>.json     the data tables (const NAME=... in the page), refreshed by the pipeline's steps
  site/data/<name>.txt      bits of page text a step writes (<!--@text name@-->: the run date)
Directives: <!--@include path@--> in markup, /*@include path@*/ in styles and code (paths from pipeline/), and /*@data NAME@*/
for a data table (becomes const NAME=<site/data/NAME.json>;).
The refresh (ci/assemble.py) builds page.html from these first, lets each step refresh its data in page.html as before, then saves
the data back to site/data/ and checks that the source still builds the same page; a step that changed code (rather than data)
is reported, because code changes now belong in the source files.
Usage (from pipeline/): template.py build | save | check | init
  build  write page.html from the source
  save   write each data table in page.html back to site/data/, then check
  check  build in memory and compare with page.html
  init   one-time: split page.html into the source files (done Dec 2, 2026)"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); PL = os.path.dirname(HERE)
SRC = os.path.join(HERE, "src"); DATA = os.path.join(HERE, "data"); PAGE = os.path.join(PL, "page.html")
INC = re.compile(r"<!--@include ([\w./-]+)@-->|/\*@include ([\w./-]+)@\*/")
DAT = re.compile(r"/\*@data ([A-Z][A-Z0-9_]*)@\*/")
TXT = re.compile(r"<!--@text ([a-z]+)@-->")
TEXTS = {"rundate": r'<span class="rundate">([^<]*)</span>'}     # bits of page text a step writes (patch_page.py: the run date)
def read(p): return open(p, encoding="utf-8", newline="").read()
def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="") as f: f.write(s)
def expand(s, depth=0):
    assert depth < 8, "includes nested too deep"
    s = INC.sub(lambda m: expand(read(os.path.join(PL, m.group(1) or m.group(2))), depth + 1), s)
    s = TXT.sub(lambda m: read(os.path.join(DATA, m.group(1) + ".txt")), s)
    return DAT.sub(lambda m: "const " + m.group(1) + "=" + read(os.path.join(DATA, m.group(1) + ".json")) + ";", s)
def build(): return expand(read(os.path.join(SRC, "page.html")))
def names():
    out = []
    for root, _, fs in os.walk(SRC):
        for f in fs: out += DAT.findall(read(os.path.join(root, f)))
    return out
def save():
    h = read(PAGE); n = 0
    for name in names():
        ms = list(re.finditer(r"(?m)const " + name + r"=", h))
        assert len(ms) == 1, f"{name} found {len(ms)} times in page.html"
        s = ms[0].end(); _, e = json.JSONDecoder().raw_decode(h[s:]); assert h[s + e] == ";"
        new = h[s:s + e]; p = os.path.join(DATA, name + ".json")
        if not os.path.exists(p) or read(p) != new: write(p, new); n += 1
    for name, rx in TEXTS.items():
        m = re.search(rx, h)
        if m and os.path.exists(os.path.join(DATA, name + ".txt")) and read(os.path.join(DATA, name + ".txt")) != m.group(1):
            write(os.path.join(DATA, name + ".txt"), m.group(1)); n += 1
    print(f"data saved: {n} of {len(names())} tables changed", flush=True)
    return check()
def check():
    a, b = build(), read(PAGE)
    if a == b: print("template check: the source builds page.html exactly", flush=True); return True
    i = next((k for k in range(min(len(a), len(b))) if a[k] != b[k]), min(len(a), len(b)))
    ctx = lambda s: s[max(0, i - 120):i + 120].replace("\n", "\\n")
    print(f"::warning::the page differs from what the source builds, at character {i:,} (a step changed code, not just data; "
          f"put code changes in pipeline/site/src):\n  page:   {ctx(b)}\n  source: {ctx(a)}", flush=True)
    return False

# ---------------------------------------------------------------- one-time split of page.html into source files
def slug(t): return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:40] or "part"
def init():
    h = read(PAGE)
    # Explore's blocks come from explore/ (explore.py writes them between markers)
    for tag, path in (("explore-css", "explore/explore.css"), ("explore-js", "explore/explore.js")):
        a, b = f"/*<{tag}>*/", f"/*</{tag}>*/"; i = h.index(a) + len(a); j = h.index(b, i)
        assert h[i:j] == "\n" + read(os.path.join(PL, path)) + "\n", f"{tag} differs from {path}"
        h = h[:i] + "\n/*@include " + path + "@*/\n" + h[j:]
    for tag, path in (("explore-html", "explore/explore.html"), ("explore-ctl-html", "explore/explore-ctl.html")):
        a, b = f"<!--<{tag}>-->", f"<!--</{tag}>-->"; i = h.index(a) + len(a); j = h.index(b, i)
        assert h[i:j] == "\n" + read(os.path.join(PL, path)) + "\n", f"{tag} differs from {path}"
        h = h[:i] + "\n<!--@include " + path + "@-->\n" + h[j:]
    # data tables: top-level const NAME={...} or [...] of some size
    tables = 0
    for m in reversed(list(re.finditer(r"(?m)^const ([A-Z][A-Z0-9_]*)=(?=[\[{])", h))):
        s = m.end()
        try: o, e = json.JSONDecoder().raw_decode(h[s:])
        except ValueError: continue
        if h[s + e] != ";" or e < 300: continue
        write(os.path.join(DATA, m.group(1) + ".json"), h[s:s + e]); h = h[:m.start()] + f"/*@data {m.group(1)}@*/" + h[s + e + 1:]; tables += 1
    # styles and scripts into files
    out, i, k = [], 0, 0
    for m in re.finditer(r"<(style|script)>(.*?)</\1>", h, re.S):
        out.append(h[i:m.start()]); body = m.group(2); kind = m.group(1); k += 1
        if kind == "style":
            first = re.match(r"/\*\s*([^*]{3,60}?)\s*(?:\(|\*/|,)", body)
            path = f"site/src/css/{k:02d}-{slug(first.group(1)) if first else 'style'}.css"; write(os.path.join(PL, path), body)
            out.append(f"<style>/*@include {path}@*/</style>")
        elif re.match(r"/\* [\w.-]+@[\d.]+/", body):
            path = f"site/src/vendor/{slug(body[3:body.index('@')])}.js"; write(os.path.join(PL, path), body)
            out.append(f"<script>/*@include {path}@*/</script>")
        else:   # the page's code: one file per section, split at its "/* ---------- name ---------- */" headers
            cuts = [0] + [mm.start() for mm in re.finditer(r"(?m)^/\* -{4,} (.+?) -{4,}", body)] + [len(body)]
            parts, used = [], set()
            for n, (a, b) in enumerate(zip(cuts[:-1], cuts[1:])):
                if a == b: continue
                hd = re.match(r"/\* -{4,} (.+?) -{4,}", body[a:b])
                nm = f"{len(parts):02d}-{slug(hd.group(1)) if hd else 'start'}"
                while nm in used: nm += "x"
                used.add(nm); path = f"site/src/js/{nm}.js"; write(os.path.join(PL, path), body[a:b]); parts.append(f"/*@include {path}@*/")
            out.append("<script>" + "".join(parts) + "</script>")
        i = m.end()
    out.append(h[i:]); write(os.path.join(SRC, "page.html"), "".join(out))
    print(f"split page.html: {tables} data tables, {k} style/script blocks", flush=True)
    check()

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "build": write(PAGE, build()); print("page.html built from the source", flush=True)
    elif cmd == "save": sys.exit(0 if save() else 3)
    elif cmd == "init": init()
    else: sys.exit(0 if check() else 3)
