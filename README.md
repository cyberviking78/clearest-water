# Clearest Water by State

A web copy of the "Clearest Water by State" page: the clearest lakes, rivers and springs by state, and homes and land for sale
on or near them, near springheads, and along long bike trails, with live street, topo and satellite maps.

- `index.html` is the web copy of the page. GitHub rebuilds and publishes it itself every morning: the
  "Refresh listings" workflow (`.github/workflows/refresh.yml`) searches Redfin in parallel jobs, runs every refresh step in
  `pipeline/` (see `pipeline/README.md`), commits the result here and asks GitHub Pages to publish it. It can also be started by
  hand from the Actions tab.
- `pipeline/page.html` is the same page as published on claude.ai; `ci/last_run.json` records how the last refresh went.
- `details.json` holds every listing's photos, description tags and manufactured-home flag (the page loads it after it opens);
  `alerts.json` lists the standout listings first seen in the latest refresh, for the daily report.
- `map/` holds the map's own layers (trails, ranked waters, springheads, city limits, roads, towns, creeks and ponds), built once.

Map data: trails © OpenStreetMap contributors and USGS; water from the USGS National Hydrography Dataset via US Census TIGER, and
Natural Earth; roads, towns and outlines from the US Census Bureau. Basemaps: OpenStreetMap, USGS The National Map, Esri.
Satellite water clarity for the oceanfront search: NOAA CoastWatch (VIIRS Kd490). Landscape checks: USGS National Hydrography
Dataset, USDA NRCS soil survey (SSURGO), USGS 3DEP elevation via AWS Terrain Tiles. Listings and listing photos: Redfin.
