"""One-off: save EPA CyAN lake bloom dataset (EnviroAtlas CyanLakes_poly_public CSV) as an artifact."""
import urllib.request, io, zipfile, os
z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(urllib.request.Request("https://enviroatlas.epa.gov/download/CyanLakes_poly_public_CSV.zip", headers={"User-Agent": "Mozilla/5.0"}), timeout=300).read()))
os.makedirs("out", exist_ok=True); z.extractall("out"); print(os.listdir("out"))
