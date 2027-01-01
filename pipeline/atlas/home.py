"""Make the Atlas the site's home page (Jan 2027). Run after the site build, which writes the classic page as index.html:
moves that page to s/classic.html (with <base href="../"> so its s/, map/ and export/ paths still resolve from the
site root) and writes index.html from atlas/index.html with its paths pointed at atlas/. Idempotent: if index.html is
already the Atlas, only the Atlas copy is refreshed. /atlas/ keeps working as before."""
import os, re, sys
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
idx, atl, cls = (os.path.join(REPO, p) for p in ("index.html", os.path.join("atlas", "index.html"), os.path.join("s", "classic.html")))
page = open(idx).read()
if 'id="v-guide"' not in page:                       # the classic page, just built: keep it at s/classic.html
    assert 'id="list"' in page and "</head>" in page, "index.html is neither the classic page nor the Atlas"
    head = re.search(r"<head[^>]*>", page)
    page = page[:head.end()] + '<base href="../">' + page[head.end():]
    open(cls, "w").write(page)
a = open(atl).read()
a = a.replace('href="app.css', 'href="atlas/app.css').replace('src="app.js', 'src="atlas/app.js').replace('src="../map-config.js', 'src="map-config.js')
assert "../" not in re.sub(r"https?://\S+", "", a), "atlas/index.html has a path this copy doesn't handle"
open(idx, "w").write(a)
print(f"home: index.html is the Atlas; classic page at s/classic.html ({os.path.getsize(cls) // 1024} KB)")
