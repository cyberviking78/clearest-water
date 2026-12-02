# Monthly waterfront-listing refresh

All Redfin searches go through `rfjson.py`, which runs the usual gis-csv query against Redfin's map-data endpoint and returns the same CSV layout.
The CSV export itself leaves out listings from MLSs that bar downloads (central Indiana, Minneapolis, Charlotte, Seattle and many more).

This folder travels with the "Clearest Water by State" artifact so a scheduled run can rebuild the Property tab.

Steps for a run:
1. Read every file under `pipeline/` from the artifact into a local folder `pipeline/` (keep the `shore/` subfolder), and read the page itself (`index.html`) to `page.html`.
2. `pip install --break-system-packages -q pandas shapely`
3. `python3 -W ignore pipeline/run.py page.html` (about 1.5 hours; four searches at a time, with pauses between Redfin requests).
   Needs network access to www.redfin.com.
4. Republish `page.html` to the same artifact URL, together with the updated
   `pipeline/seen.json`, `pipeline/meta.json` and `pipeline/listings.json`.
5. Report: the last line of output gives total listings, how many are new since the previous run, and how many are gone.
   New listings are in `pipeline/listings.json` (index 15 is true); index 0 is the water index into `props.json[state]`; indices 16–17 are latitude and longitude, which the Map tab plots.
   The Map tab also needs `map/counties-10m.json` (state and county outlines); it is already published and does not change between runs.

Springheads tab (run after step 3, before republishing):
- `python3 -W ignore pipeline/heads/run_heads.py page.html` (about 40 minutes; about 2,100 Redfin searches for houses and land from $100k with no upper price limit). Needs network access to www.redfin.com,
  services9.arcgis.com and services1.arcgis.com (Florida and Utah parcels), feature.geographic.texas.gov, gis.arkansas.gov,
  permitting.sjrwmd.com, www25.swfwmd.state.fl.us and gisweb.tceq.texas.gov. Its last line reads "HEADS DONE <date>: N springhead listings, X new since <date>".
- Republish `pipeline/heads/seen_heads.json`, `pipeline/heads/meta_heads.json`, `pipeline/heads/sh.json` and `pipeline/heads/matches.json` with the page.
- `pipeline/heads/heads.json` is the springhead inventory (name, state, magnitude, flow, vent points); `boxes.json` holds the Redfin search boxes.
  In `sh.json`, `L` rows are [spring index into `heads`, tier (0 vent on the lot, 1 at the lot's edge, 2 adjoining parcel same owner,
  3 estimated from lot size, 4 parent parcel), price, "h"/"l", beds, baths, sqft, acres, address, city, days listed, metres from lot,
  redfin path, parcel acres, first seen, is new, lat, lon, note, permits, groundwater district]; `heads` rows start [name, state, county, magnitude, cfs, last measured year].

Files:
- `props.json`: the 476 lakes and rivers on the state lists (keyed by state), plus group `FS`: 192 Florida springs and 12 Florida spring-fed rivers, and group `SP`: 95 springs in 20 other states and 6 more spring-fed rivers (Current, Jacks Fork, Snake, Suwannee, Withlacoochee, Steinhatchee). Each entry has map areas and county links; `SP` entries also carry `st` (state).
- `shore/<ST>.json`: USGS National Hydrography Dataset shorelines for each water (simplified to ~10 m). Rivers use the named channel plus at most ~200 m of wider river area; springs use the spring run traced ~5 km downstream (`shore/FS.json`, `shore/SP.json`).
- `seen.json`: every listing URL ever matched, with first-seen and last-seen dates.
- `meta.json`: date of the last run and the listing URLs it found.

Trails tab (run after the Springheads step, before republishing):
- `pip install --break-system-packages -q pyproj scipy` (in addition to pandas and shapely).
- `python3 -W ignore pipeline/trails/run_trails.py page.html` (about 1.5 hours; about 5,700 Redfin searches for single-family houses
  $100k–$750k along the trails). Needs network access to www.redfin.com only. Its last line reads
  "TRAILS DONE <date>: N trail-side houses, X new since <date>, Y gone".
- Republish `pipeline/trails/seen_trails.json`, `pipeline/trails/meta_trails.json`, `pipeline/trails/tr.json` and `pipeline/trails/matches.json` with the page.
- The trail network is fixed between runs: `trails.json` (one row per qualifying network: name, other names, miles, end-to-end miles,
  main type p/g/m/u, tags, surface shares, states, bbox), `geom/g*.json` (named segment lines, lon/lat), `boxes.json` (search cells),
  `bigcities.json` (Census 2024 places over 200,000 people). To rebuild the network from a newer Overture release (needs
  overturemaps-us-west-2.s3.us-west-2.amazonaws.com, carto.nationalmap.gov, www2.census.gov): overture_pull.py <release>, usgs_pull.py,
  build_trails.py, make_boxes.py; build_tr.py then adds each trail's states back to trails.json.
- In `tr.json`, `L` rows are [trail index, price, beds, baths, sqft, acres, address, city, state, days listed, metres to the trail,
  redfin path, nearest trail segment name, first seen, is new, lat, lon, year built]; `trails` rows are
  [name, other names, miles, end-to-end miles or null, main type, tags, surface shares, states, bbox]. Types: g gravel, m mountain bike, p paved path, u surface not recorded.

Water + trails (run last, after the Trails step; takes seconds, no network):
- `python3 -W ignore pipeline/trails/water_trails.py page.html` measures each water and springhead listing (listings.json, heads/sh.json)
  to the nearest named segment of a qualifying trail (trails.json, geom/), keeps those within 1 mile and outside cities over 200k,
  and marks Trails-tab houses that are also water listings. It writes `pipeline/trails/wt.json` and the page's `const WT=` data:
  `w` maps a Redfin path to [trail index, metres, segment name]; `t` maps a Trails-tab house's path to [water name, "on"/"near"/"spring", group].
- The page code that uses it was added once by `wt_tab.py`; `patch_page.py`'s listing template calls `wtOK()` and `wtLine()` from that code.

Cities tab (run last, after the Water + trails step; about 30 minutes, about 400 Redfin searches; needs www.redfin.com):
- `python3 -W ignore pipeline/cities/run_cities.py page.html`. Its last line reads
  "CITIES DONE <date>: N city trail-side houses, X new since <date>, Y gone, Z with water and trail access".
- Republish `pipeline/cities/seen_cities.json`, `pipeline/cities/meta_cities.json`, `pipeline/cities/ct.json` and `pipeline/cities/matches.json` with the page.
- The city counterpart of the Trails tab: single-family houses $100k–$750k inside the 128 cities over 200,000 (trails/bigcities.json) within
  400 m of a qualifying trail, plus water and springhead listings in those cities within 1 mile of a trail. `boxes.json` (built once by
  make_city_boxes.py) holds the trail cells that touch those cities.
- In `ct.json`, `cities` rows are [name, state, population]; `L` rows are [city index, trail index, price, beds, baths, sqft, acres, address,
  city, state, days listed, metres to the trail, redfin path, segment name, first seen, is new, lat, lon, year built, water name or null,
  "on"/"near"/"spring" or null]; `W` rows (water listings in cities near a trail, not already in L) are [city index, trail index, metres,
  segment name, redfin path, water name, tier, price, "h"/"l", beds, baths, sqft, acres, address, city, state, days listed, is new, lat, lon].


Detailed map (built once, Nov 2026; the monthly refresh doesn't rebuild it):
- `map/nat.json` (national view), `map/st/<ST>.json` (state detail, loaded at zoom 8+) and `map/hy/<ST>.json` (ponds, lakes, rivers and creeks
  near trails, ranked waters and springheads, loaded at zoom 11+) were built by `pipeline/mapbuild/build_map.py` and `build_hydro.py` from the trail
  geometry, the ranked-water shapes, heads.json, bigcities.json, Natural Earth, and Census TIGER 2024 roads and water. Lines are delta-encoded integers.
- The page code that draws them was added once by `pipeline/mapbuild/map_detail.py` (idempotent). It sits outside the block `patch_page.py`
  regenerates, so data refreshes leave it alone.
- File copy with basemaps: `python3 pipeline/mapbuild/make_local.py page.html map "Clearest Water by State - satellite map.html"` packs the page and the map
  data into one file with street, topo and satellite basemaps (OpenStreetMap, USGS, Esri). Artifact pages cannot load outside images, so the
  basemaps only work when this file is opened directly in a browser. It needs map/counties-10m.json, map/nat.json and map/st/ locally.
- (make_private.py writes the same page for an artifact; the claude.ai viewer blocks its basemap images, so only its plain map works.)
  basemaps (OpenStreetMap, USGS, Esri). Those load from outside servers, so that copy is published as a separate artifact that can't be shared
  publicly; it needs the same `map/` files.
- Web copy (GitHub Pages, https://cyberviking78.github.io/clearest-water/): `python3 pipeline/mapbuild/make_site.py page.html <clone of
  cyberviking78/clearest-water>` rewrites that repository's index.html (the page with live street, topo and satellite basemaps, marked noindex).
  The repository's map/ folder holds a copy of this artifact's map/ files and doesn't change; commit and push index.html after each refresh.

Trail network additions (Nov 10, 2026; one-time, scripts in pipeline/trails/rebuild_2026_11/):
- The original build dropped unnamed bike paths longer than 400 m and footways open to bikes, and threw away USGS trail names that ran along
  unnamed Overture lines, so trails such as Fort Worth's Trinity Trails and Milwaukee's Hank Aaron State Trail were missing.
- A second Overture pull kept those paths; unnamed paths running along a public road (60%+ of points within 22 m of a Census TIGER road) were
  dropped as sidepaths. Networks that qualify under the original rules, have 10+ named miles making up half their length, lie mostly in the US
  and are less than 15% covered by an existing trail were added as trails 1760-1943 ("added": "2026-11-10" in trails.json; geometry in
  geom/g2.json, which also includes their unnamed paved bike paths). The 1,760 original trails, their ids and geometry are unchanged.

More waters per state (Nov 10, 2026; one-time, scripts in pipeline/morewater_2026_11/):
- Beyond each state's top 5, every lake averaging clearer than 20 ft (20+ readings over 5+ years) and every river with a median under 2 NTU
  (24+ samples over 3+ years) from the national lists was added: 112 lakes and 79 rivers on the Lakes and Rivers tabs (rows with "x": true).
- 170 of them have a mapped shore (US Census TIGER 2024 area/linear water, which carries USGS NHD names and shapes; river reaches are placed
  from Water Quality Portal station locations) and were appended to props.json after each state's existing entries ("added": "2026-11-10"),
  with shorelines in shore/<ST>.json, so the property search covers them. Existing water indexes are unchanged.

Whole-shoreline searches (Nov 10, 2026; scripts widen.py and pr_widen.py in pipeline/morewater_2026_11/):
- Many waters were searched only in a box around their sampling station (Sebago Lake: about 2.5 x 3 miles of a 9 x 13 mile lake).
  The 249 waters whose mapped shore runs past that box now carry "boxes" in props.json: the station box first, then 0.15 x 0.12 degree
  grid cells along the shore (shrunk to ~1.5 km from it), 1,502 cells in all; their Zillow links cover the whole shoreline.
- run.py searches every box, four at a time through prefetch.py (saved under pipeline/wcsv/, resumable), so step 3 takes about 1.5 hours.

Clear river stretches and known-clear unmeasured rivers (Nov 10, 2026; one-time, scripts in pipeline/reach_2026_11/):
- Whole-river medians hide clear reaches (the Frio's monitored sites are mostly far downstream of Concan), and several famous clear
  rivers have no turbidity record in the Water Quality Portal (Texas state monitoring results aren't published there).
- reach.py: station-level stream turbidity (WQP, 2016+; plus USGS continuous sensors in TX, ID and WY sampled weekly; Idaho has none
  active) grouped by river name from the station name and chained within 15 km. A stretch counts at a median under 2 NTU on 24+ samples
  over 3+ years when the river isn't already listed; one stretch (the clearest) per river.
- curated.json: 12 rivers in TX and ID known for clear water, each with a published source. A measured stretch inside a curated reach of
  the same river takes the curated name and extent (Frio, San Marcos); the rest show "not measured" (rows "g": "nm", rk null).
- addwaters2.py: maps them onto TIGER channels (drops names under 25 km of mapped channel), appends props entries ("added":
  "2026-11-10b"), shore shapes, Rivers-tab rows ("g": "reach" / "nm") and Property-list rows. page_edit2.py adds the tab dividers
  and makes every rank display handle a missing rank (also applied to patch_page.py).
- 23 measured stretches and 10 not-measured rivers were added (33 searchable waters). The price cap stays at $750k everywhere.

Great Lakes shorelines (Nov 11, 2026; one-time, scripts in pipeline/greatlakes_2026_11/):
- build.py: one water per state and Great Lake (13: Superior in MN, WI, MI; Michigan in WI, IL, IN, MI; Huron in MI; Erie in MI, OH,
  PA, NY; Ontario in NY). The shoreline is the edge of the TIGER 2024 AREAWATER polygons named for the lake, plus the bays joined to
  it (Green Bay, Saginaw Bay, Grand Traverse Bay, Sandusky Bay...), where it meets land. Search cells: a 0.1 x 0.08 deg grid clipped
  to the shoreline buffered ~800 m (963 cells, each searched with and without Redfin's waterfront filter).
- add.py: props entries with "gl": true, "on_only": true, "rk": null, "added": "2026-11-11"; run.py keeps only listings on the lake
  for these (no "near" tier). Clarity shown is open-lake clarity from published surveys (EPA Great Lakes Biology Monitoring Program;
  Dobiesz & Lester 2009 for Huron and Erie); water near shore is often less clear. Page rows: Lakes tab "g": "gl"; Property list
  rows with type "g".
- page_edit3.py adds them to the page (also patch_page.py). trail_color.py switched the trails to royal blue with a thin casing.
- mapmax.py (Nov 11, 2026) added the full-screen map: a "Full screen" button above the map and a button on the map. It uses the
  browser's full-screen mode where allowed and otherwise fills the window; Filters and Legend & layers open as panels over the map.
- mapmax2.py (Nov 11, 2026): full-screen mode survives opening a listing in another tab or switching apps (the next tap on the map
  goes back to true full screen), and after a reload the page comes back in full screen at the same state, centre and zoom
  (remembered for the browser tab, sessionStorage).
- states.py (Nov 11, 2026): state outlines get their own layer above the basemap (they used to sit under the tiles): dark on
  Streets and Topo, white on Satellite, mid-grey on the plain map. make_private.py tells it which basemap is showing.

Clarity cut-off, more qualifying water, accurate dots (Nov 12, 2026; scripts in pipeline/criteria_2026_11/):
- cutoff.py: no property search on rivers over 3 NTU or lakes under 15 ft (props "skip": true, "skipwhy"); run.py and prefetch.py
  skip them, the Property list leaves them out (PR row index 7 holds the reason), and the Lakes/Rivers tabs mark them "No property
  search". Michigan's Lake Erie shore is skipped; Ohio's is cut back to the central basin (east of Marblehead). Springs unchanged.
  The "Include near-the-water listings" box now applies to the Property tab too and starts unchecked (frontage first).
- newwaters15.py: every lake averaging 15-20 ft and river with a median of 2-3 NTU (same record bar) beyond the top five; tab rows
  "g": "x15" / "x3", props "added": "2026-11-12". page_edit4.py puts them on the page.
- reach3.py: the clearest-stretch finder re-run at 3 NTU. cands.py: rivers and creeks known for clear water in 22 states checked
  against station data (measured at or under 3 NTU -> measured rows; over 3 -> left out; no record -> curated2.json, a published
  source each). addwaters3.py maps and adds them.
- dots.py: river shapes trimmed to the stretches their monitoring stations sit on (plus pieces within 2 km, split by dams or lakes),
  so a second river of the same name in the search box drops out; every water's map dot now sits on the water (PR row index 6,
  FSD springs index 18, FSD rivers index 15; props "dot").

Old Growth tab (Nov 12, 2026; scripts in pipeline/og/):
- Chad's ask: land or homes of at least 25 acres (ideally 50) near old-growth forests, $100k-$750k, with the forests shaded on the
  map. The forests are public or protected, so they serve as anchors and the search looks for private parcels around them.
- build_sites.py (run once; no need to rerun): forests = the Old-Growth Forest Network's dedicated forests (ogfn.json, from the
  network's Google My Maps export Chad supplied: name, state, county, description, coordinates; "future old growth" when the
  description says so) plus big public old-growth landscapes from Wikipedia's List of old-growth forests that the network doesn't
  already cover. Area: the official boundary of the park, wilderness, refuge or preserve the forest is in (USGS National Map
  govunits, Census TIGER 2024 area landmarks) when every distinctive word of the boundary's name is in the forest's name and the
  boundary isn't vastly bigger; otherwise a circle sized to the stated acreage, marked approximate. Writes sites.json, geom.json.
- run_og.py page.html: each forest buffered 5 miles, gridded into search cells, searched on Redfin's map-data feed (houses and land,
  Redfin's 25-acre minimum lot filter, $100k-$750k); lots of 25+ acres matched to the nearest forest edge (straight-line distance
  from the listing point; <= 400 m reads "borders the forest or inside it", which includes inholdings). Writes og.json,
  seen_og.json, meta_og.json and refreshes the page's OG data via og_tab.py (idempotent; first run adds the tab). Its last line
  reads "OG DONE <date>: N listings of 25+ acres near F of S old-growth forests; ...". OG_CSV=<dir> builds from saved searches.
- og.json: S rows [name, st, county, acres, future(0/1), src "ogfn"/"wiki", page, website, lat, lon, kind "boundary"/"approx",
  boundary name, area rings (delta-encoded lon/lat at 1e4) or null, circle radius m (approx) or null, description];
  L rows [forest_index, price, "h"/"l", beds, baths, sqft, acres, address, city, state, days_listed, metres_to_forest_edge,
  redfin_path, first_seen, is_new, lat, lon, year_built, creek (name, "" unnamed, or null), pond acres or null].
- Nov 13, 2026: map colors made stronger (og_style.py: dark green outlines on forest areas, dark green dots with white rings),
  and each Old Growth listing now carries creek and pond flags (index 18, 19; see wildflags.py) and a satellite link.

wildflags.py (Nov 13, 2026): creek and pond flags for acreage listings. The lot is a circle of its acreage around the listing's map
point; "creek" = a TIGER/Line stream or river (LINEARWATER H3010, or AREAWATER H3010) crosses it (its name, "" if unnamed; the
Census stream lines include seasonal creeks); "pond" = a lake, pond or small reservoir of 1/4 acre or more (AREAWATER H2030/H2040)
touches it (largest acres). County TIGER files are downloaded from www2.census.gov as needed and cached in pipeline/.tiger
(not published).

Rainforest tab (Nov 13, 2026; pipeline/rain/):
- Chad's ask: property in misty, big-tree forests with ferns and flowers. Those are temperate rainforests and cloud forests, which
  follow the climate. build_zones.py (run once) draws "rainforest country" from PRISM 30-year normals (annual precipitation
  1991-2020 800 m, mean temperature 1981-2010 4 km, 800 m elevation; files came from GitHub mirrors of PRISM's downloads):
  core = 70+ in of rain and 5-15 C mean (Pacific coast ranges, Olympics, west-slope Cascades, Klamath-Siskiyou, north Sierra,
  southern Blue Ridge escarpment, Smokies); fog = coast redwood fog belt, 36.4-42 N within 40 km of the Pacific, 40+ in, 8-16 C;
  inland = cedar-hemlock wet belt of north Idaho / NE Washington / NW Montana, 40+ in, 3-9.5 C; cloud = Appalachian cloud forest,
  50+ in and above 1,370 m at 35.5 N falling 70 m per degree north; maine = Downeast Maine fog coast within 15 km of the sea east
  of Penobscot Bay; alaska = the Tongass boundary plus a margin. Writes zones.geojson and rainpts.json (rain inches and elevation m
  for each zone cell, key row*7025+col of the PRISM 30" grid).
- run_rain.py page.html: zones gridded (0.25 x 0.2 deg; Alaska 0.5 x 0.4) and searched on Redfin (25+ acres, $100k-$750k,
  houses and land); listings inside a zone kept. Last line "RAIN DONE <date>: N listings ...; X new since <date>; Y gone".
  Then rf_tab.py refreshes the page's RF data (first run adds the tab and the zone shapes, RFZ). RAIN_CSV=<dir> uses saved searches.
- rain.json: kinds, og {forest index: [name, st]}, L rows [zone (0 core, 1 fog, 2 inland, 3 cloud, 4 maine, 5 alaska), price,
  "h"/"l", beds, baths, sqft, acres, address, city, state, days_listed, rain_in, elev_ft, redfin_path, first_seen, is_new, lat, lon,
  year_built, nearest old-growth forest index (og/sites.json) within 10 miles or null, metres to it, creek, pond acres].

Mountain Lakes tab (Nov 13, 2026; pipeline/mlake/):
- Chad's ask: sapphire-blue, clear water, alpine lakes even unnamed, ponds. Satellite imagery and lake-color datasets can't be
  reached from the build machine, so color isn't measured; the search uses setting: cold, high mountain lakes are almost all clear.
  build_lakes.py (run once): every TIGER/Line AREAWATER lake/pond (H2030) of 1+ acre in WA OR CA NV ID MT WY UT CO AZ NM, named or
  not, whose elevation (lowest PRISM 800 m cell touching it) is no more than 1,300 m below a regional treeline (3,500 m at 39 N,
  minus 130 m per degree north, capped at 3,600; 350 m lower west of 120.3 W) and with 350+ m of rise within ~4 km; reservoirs,
  dams, tailings, treatment ponds and lakes wholly inside a national park or wilderness area left out. Writes lakes.json
  ([name, st, county fips, acres, elev_m, lat, lon, threshold_m]) and lakes_geom.json.
- run_lakes.py page.html: lakes gridded (0.15 x 0.12 deg cells cut to 400 m around the lakes), Redfin houses and land
  $100k-$750k; kept when the shore is within the lot's reach of the map point (side of a square of the lot area + 30 m, max 570;
  land with no lot size 120 m, a house 60 m). Last line "ML DONE <date>: N listings on M of 7,193 mountain lakes ...".
  Then ml_tab.py refreshes the page's ML data. ML_CSV=<dir> uses saved searches.
- ml.json: nlakes, K rows (only lakes with listings) [name or "", st, acres, elev_ft, lat, lon, rings delta-encoded at 1e5],
  L rows [lake index in K, price, "h"/"l", beds, baths, sqft, acres, address, city, state, days_listed, metres_to_shore,
  redfin_path, first_seen, is_new, lat, lon, year_built].
- Mountain lakes: lakes the Census map leaves unnamed get their USGS GNIS name (The National Map geonames service, layer 7
  "Other Hydrographic Features", Lake or Reservoir points inside the lake) when one exists, cached in mlake/gnis.json; lakes whose
  GNIS name is "... Reservoir" are dropped. Natural lakes raised by small dams that TIGER codes as reservoirs (H2040) are kept when
  named Lake. The Sierra Nevada gets the wetter-range treeline adjustment.

## Dark night skies (map overlay, added Nov 15, 2026) -- pipeline/sky/
Static overlay, not part of the refresh: the zones live in the page itself (const SKY), so refreshes keep them. Rebuild about
once a year when David Lorenz publishes a new atlas (https://djlorenz.github.io/astronomy/lp/; the images are also on
raw.githubusercontent.com/djlorenz/djlorenz.github.io/master/astronomy/lp<year>/NorthAmerica<year>.png).
- build_sky.py NorthAmerica2025.png state500k.zip: maps the atlas colours to light-pollution zones (0, 1a, 1b, 2a, 2b ... 7b
  = 0..14), keeps the brighter of each 2x2 block (1/60 degree cells), masks to the US (Census cartographic state boundaries
  + ~2 km), and writes sky.json: {conus, ak, hi: {w, n, res, cols, rows, b (gzip + base64 of one byte per cell, 15 = outside)}}.
- sky_tab.py page.html sky.json: adds the "Dark night skies" switch to the map's Map detail bar (zones 0, 1 and 2 shaded in
  violet, redrawn in web-mercator rows in the browser), a "Night sky: zone ..." line in every map popup, the note under the
  map and the source. Idempotent: re-running only replaces the SKY data.

## Mountain Lakes, second version (Nov 18, 2026) -- pipeline/mlake/
The lake list is now built in three steps (run once, or when the lake rules change; the refresh only runs run_lakes.py):
1. build_lakes.py -> lakes_tiger.json / lakes_geom_tiger.json: Census TIGER lakes and ponds of 1+ acre at montane-to-alpine height
   (as before), river/creek/fork/slough-named features dropped, plus a big-lake rule: 50+ acres, at least 300 m up and within 600 m
   of the height cut, with 600 m of rise within ~8 km (Priest, Pend Oreille, Coeur d'Alene, Chelan, Wenatchee, Wallowa, Bear Lake).
2. nhd_lakes.py -> lakes_nhd.json / lakes_geom_nhd.json: each candidate must be at least half covered by USGS NHD (hydro.nationalmap.gov
   Waterbody layer) lake/pond polygons that hold water all year (FCode 39000/39004/39009-39012) or an NHD reservoir named Lake;
   river-shaped outlines (mean width < 40 m and compactness < 0.03) dropped; NHD "Reservoir/Tank/Pit" names dropped; official
   GNIS names from NHD; touching pieces of one named lake joined; Lakes-tab lakes measured under 15 ft (same state) dropped.
   Index 8: 1 when NHD maps the lake as dam-controlled. NHD responses cached in nhd_cache/.
3. clarity.py -> lakes.json / lakes_geom.json: Secchi depths since 2000 from the Water Quality Portal for lakes of 100+ acres and
   dam-controlled lakes (stations within ~300 m of the outline); median under 15 ft (2+ readings) dropped; six large unmeasured dam
   reservoirs dropped by name (Almanor, Big Bear, Ennis, Hebgen, Alder, Lake Roosevelt). Index 9: median clarity ft or null.
run_lakes.py now searches with no upper price: listings over $750,000 go to ml.json "H" (rows as L, but index 0 is
[lake name, state, acres, elevation ft]); the page shows only L and a live count of H by state. K rows gained index 7: measured
clarity ft or null. gnis.json is keyed by "lat,lon" of the lake. ml_v2.py applies the new explanation and clarity display to a
page that already has the tab (idempotent).

## Wild Lakes (Nov 19, 2026; replaces the Mountain Lakes lake list) -- pipeline/wild/
Chad: not "mountain" lakes by elevation, but the beautiful clear lakes and ponds, in the West and in TN, WV, NC, ME, VT, NH.
Built once (re-run to change the rules); the refresh only runs run_wild.py.
1. limnosat_color.py (streams the 3.5 GB LimnoSat-US csv from Zenodo record 4139695) -> lake_color.json {Hylak_id: [median summer
   dominant wavelength nm 2013-2020, n]}; src/HydroLakes_DP.* are the lakes' deepest points from the same record.
2. build_wild.py -> lakes.json / lakes_geom.json. Census TIGER 2024 area water (H2030 lake/pond, H2040 reservoir), 1+ acre, all
   counties of the 17 states (/home/claude/geo_src/aw); touching pieces of a named lake joined; river channels, river/creek/ditch and
   tailings/sewage/quarry names, lakes wholly in national parks or wilderness dropped. NLCD 2021 land cover (MRLC WCS, coverage
   mrlc_download__NLCD_2021_Land_Cover_L48, fetched per 0.5-degree block; results cached in nlcd_blocks/): the outline must be at least
   40% open water (20% under 2 acres). Kept when the satellite colour is 505 nm or less (the lake's own HydroLakes point: lowest id),
   or, with no colour record, when the 200 m ring around it is 75%+ natural cover (classes 12 31 41 42 43 51 52 71 72 90 95), at most
   5% developed (21-24) and 10% farmland (81 82). Lakes-tab lakes measured under 15 ft (same state) dropped.
   Lake row: [name, st, county fips, acres, elev_m, lat, lon, 0, 0, measured ft or null, colour nm or null, natural %, "colour"|"shore"].
3. run_wild.py page.html (the refresh step): Redfin searches over 0.3 x 0.24 degree areas cut to 400 m around the lakes, split into
   quarters up to 6 times where Redfin returns a full page; no upper price (over $750k -> ml.json "H"); same shore test and GNIS
   naming as before; writes wild/ml.json, seen_wl.json, meta_wl.json, gnis.json and refreshes the page's ML data through
   mlake/ml_tab.py. K rows: [name, st, acres, elev ft, lat, lon, rings, measured ft, colour nm, natural %, "colour"|"shore"].
4. wl_tab.py page.html: renames the tab to Wild Lakes and adds the colour / wild-shore display and filter (idempotent).
The mlake/ folder (Mountain Lakes, Nov 13-18) is kept for reference; its run_lakes.py is no longer part of the refresh.

## LakeQuality checklist (Nov 20, 2026) -- pipeline/lakequality_2026_11/
LakeQuality.org (ColdPress LLC) publishes clearest-lake rankings for 24 states (AL AR CO FL GA IA IL KS MI MN MO MT NC ND NE NM NY
OK TX UT VA VT WI WY) at /ranking/clearest/<st>. Only those 24 ranking pages were read (its terms bar bulk downloading; it is
credited and linked on the page). It is a checklist, not a data source: every lake it ranks at 15 ft or clearer that we did not
already search (115) was checked against the Water Quality Portal by us.
1. WQP Result + Station CSVs ("Depth, Secchi disk depth", site type Lake/Reservoir/Impoundment, since 2000) for the 65 counties
   involved; stations matched by the lake's name words (match.py, with per-lake regex overrides). Value = each year's median
   reading averaged across years, after dropping readings over 148 ft or over 3x the lake's median (same as the main list).
   Kept: that average AND the median of all readings both 15 ft+, from 6+ readings or readings in 3+ years. Dropped: no WQP
   readings (satellite-only; all four CO lakes), lakes already searched, national park / recreation area stations
   (Yellowstone, Jackson Lake, Lake Powell), and values WQP doesn't support (Adams Lake WI, Meade Lake KS, Loch Lomond IL...).
2. build_lq.py <scratch dir> page.html: 49 lakes pass (tab group "lq", with a link to each lake's LakeQuality page; 2 shown with
   "No property search": Deer Lake FL has no mapped outline, Big Therriault MT is national forest). Also adds a property search
   for 41 Lakes-tab lakes at 15 ft+ whose shapes earlier passes never found (Chancellor, Smoky, Little McDonald, Elligo...).
   Shapes: Census TIGER 2024 area water named for the lake near its stations; else the water body its stations sit in (TIGER
   names some lakes for their stream, e.g. Boulder Lake WY = "Boulder Crk"); else USGS NHD waterbody (3 pit lakes). Lac du
   Flambeau's Long Interlaken and Flambeau lakes are cut to 2.5 km around their stations (one TIGER polygon spans the chain).
   Props entries carry added "2026-11-20" (and "lq": the LakeQuality path for the 47 searched new lakes).
3. page_edit_lq.py page.html out/extra.json (idempotent): LK rows, PR rows (index-aligned with props), method paragraph, source.
4. map_add_lq.py out/: outlines into map/st/<ST>.json "wt". run_new.py page.html: Redfin search for just these 88 waters,
   merged into listings.json with nothing marked new. From here on the regular refresh (run.py) covers them like any other lake.

## The refresh runs on GitHub (since Nov 23, 2026) -- .github/workflows/refresh.yml, ci/assemble.py, shard.py
The repository cyberviking78/clearest-water holds this pipeline folder, the claude.ai page (pipeline/page.html) and the web copy
(index.html, served by GitHub Pages). The workflow "Refresh listings" runs at 11:23 UTC on the 1st and 15th (6:23 am in
Indianapolis in winter, 7:23 in summer), and can be started by hand from the Actions tab (Run workflow; tick "Test run" to keep
the results as a downloadable artifact instead of committing them).
1. pull (20 parallel jobs): each runner does one slice of one search family, four requests at a time, with SHARD="k/N" and
   PULL_ONLY=1 (shard.py): waters 4 slices (run.py -> prefetch.py, wcsv/), springheads 2 (heads/pull_rf.py, heads/rf/),
   trails 8 (trails/pull_trails.py, trails/rf/), cities 1, old growth 1 (og/run_og.py, og/csv/), rainforest 1 (rain/csv/),
   wild lakes 2 (wild/csv/), oceanfront 1 (ocean/csv/). Every slice is uploaded as a short-lived workflow artifact.
2. assemble: downloads every slice into place and runs ci/assemble.py: run.py, heads/run_heads.py, trails/run_trails.py,
   trails/water_trails.py, cities/run_cities.py, og/run_og.py, rain/run_rain.py, wild/run_wild.py, ocean/run_ocean.py, in that
   order, each with KEEP_RF=1 (reuse the downloads; anything missing is searched there and then). A failed step leaves the page
   as it was and the rest carry on; a failed water step stops the run with nothing committed. Then the full-screen styles are
   checked (fixes/restore_css.py), mapbuild/make_site.py rebuilds index.html, and everything is committed to main, which
   GitHub Pages publishes. ci/last_run.json records each step's result and last lines.
The Claude scheduled task no longer searches or pushes: it waits for this run, publishes pipeline/page.html and the data files
to the claude.ai artifact, sends the satellite-map file (mapbuild/make_local.py) and writes the report.
The whole refresh takes about 35 minutes (it was 8 to 9 hours as one sequential run).

## Oceanfront (Nov 23, 2026) -- pipeline/ocean/
Houses and land, $100k-$750k, with direct frontage on clear, open Atlantic (ME-FL) or Pacific (CA, OR, WA) coast.
1. build_coast.py (one-time): Census TIGER 2024 coastline (Atlantic, Pacific) cut into ~1 km pieces; a piece is open ocean when
   rays every 5 degrees from 300 m offshore run 40 km without touching land (Census state outlines 1:500k + Natural Earth 10m
   land) over an arc of 90 degrees or more. coast.json (kept), coast_all.json (all, with arc and sea bearing).
2. kd_coast.py (one-time, run on GitHub because NOAA's ERDDAP isn't reachable from every network): NOAA CoastWatch S-NPP VIIRS
   Kd490, Atlantic from the U.S. East Coast 750 m annual product (2015-2025), Pacific from the global 4 km monthly product
   (2021-2025); per-pixel median over the years; each piece takes the median of pixels seaward of it (1-3 km out on the
   Atlantic, 4-8 km on the Pacific, along its sea bearing and 25 degrees either side). kd.json.
3. run_ocean.py (each refresh): clear pieces (Kd490 <= KD_MAX), grid cells 0.15 x 0.12 degrees around them cut to 300 m, Redfin
   searched with its waterfront filter; a listing is kept when its map point is within 60 m + sqrt(lot area) (max 250 m; 90 m
   house / 150 m land without a lot size) of a clear piece and no bay or sound piece is closer. oc.json, seen_oc.json,
   meta_oc.json; oc_tab.py adds/refreshes the Oceanfront tab and map layer. OC.L rows: [piece index into OC.P, price, "h"/"l",
   beds, baths, sqft, acres, address, city, state, days listed, metres from the coastline, redfin path, first seen, is new,
   lat, lon, year built]; OC.P rows: [state, Kd490, delta-encoded coords at 1e4].

## Lighter map drawing (Nov 23, 2026) -- pipeline/fixes/map_speed.py
The clear open-ocean coast is drawn from oc.json "M" (each state's clear coast joined with shapely.line_merge and simplified at
0.0008 degrees, one multi-line per state) instead of 4,808 one-kilometre pieces, and the wild-lake outlines are drawn only from
zoom 8 in. At the national view the map now redraws about 2,000 shapes (35,000 points) instead of 7,200 (167,000).

## Map speed, part 2 (Nov 23, 2026) -- pipeline/fixes/map_speed2.py
The real cause of the sluggish map: the bike-trail layers drew every trail piece as its own line, twice (white casing + blue
line), so the national view handled about 95,000 separate lines and restyled each one on every zoom (it had grown from ~47,000
when the casing was added on Nov 11). Each trail network's pieces are now one multi-part line (per network and surface type;
per named segment at state level so tooltips still name the segment), and national pieces are joined end to end and thinned to
~150 m. National view: ~6,000 shapes instead of ~97,000. In a scripted zoom-and-pan test, time spent in long browser tasks fell
from about 3.5 s to 1.6 s and frame rate rose from about 45 to 55 fps, back to the Nov 10 level.

## Map speed, part 3: full screen (Nov 23, 2026) -- pipeline/fixes/map_speed3.py
The lag Chad saw was in full screen on a 2560 x 1440 screen at 150% scaling (a 4K monitor), not in the smaller map. Leaflet draws
the map's lines on see-through canvases that extend past the map on every side (padding; 0.4 = 40% each side on the geo panes)
and, on any screen scaled above 100%, doubles their resolution. Full screen made each canvas about 6,100 x 3,300 pixels or more
(9,200 x 5,000 with the 0.4 padding), and every drag and zoom moved and repainted several of them. L.Canvas._update is now
replaced (in geoInit) so that the padding shrinks as the map grows (sqrt(5.2M / map area), between 0.1 and the layer's own
setting, so the small map keeps its wide margin) and the resolution follows the real screen scale (1.5, not 2), capped at
about 9 million pixels per canvas. Scripted full-screen test at 2560 x 1440, scale 1.5: long browser tasks fell from about
8.2 s to 0.3-0.6 s and frame rate rose from about 21 to 40-44 fps; lines and markers still line up.

## Florida Springs Institute pass (Nov 25, 2026) -- pipeline/fsi_2026_11/
Source: the Howard T. Odum Florida Springs Institute's Interactive Florida Springs Map (floridaspringsinstitute.org/springs-map-2-0/,
short link arcg.is/HTyrO -> ArcGIS web app c2e58c707d2945abb1aa7dbe81013573 -> layer "Florida Spring Locations 2020",
services2.arcgis.com/euPm04SdnsvTecYy/arcgis/rest/services/Florida_Spring_Locations_2020/FeatureServer/0). arcgis.com isn't
reachable from the Claude workspace, so the layer was read once by a GitHub Actions job (fsi_probe.py, run on the ci-probe branch);
the saved copy is src/layer_Spring_Inventory_2020.json (1,011 springs: name, county, magnitude, Florida Geological Survey field
description, photo link for 441, water-quality report PDF for 158).
1. looks.py: rates each spring's water from its description -- blue / clear / tint / "" (rules in the file's docstring; sentences
   about the river, lake or creek the spring runs into are skipped). 150 blue, 111 clear, 127 tannic or murky, 623 not described (after the Nov 27 fix below).
   -> fsi.json rows [lat, lon, name, county, magnitude (4 = 4th or smaller), look, photo url, report url, survey words].
2. cands.py: blue springs farther than 1.5 km from every Florida spring already ranked, vents within 1.5 km combined (28).
   fetch_wqp.py + turb.py: Water Quality Portal turbidity within 600 m of the vents since 2000 (cache/, not committed);
   trace.py: each run traced ~5 km downstream on NHD large-scale flowlines plus pools within 150 m (runs.json).
3. build_fsi.py: drops medians over 2 NTU (Natural Bridge Rise 3.35, Sandbag Spring 3.1) and appends the others (19 after the Nov 27 fix) to
   props.json "FS" (indices 204-222, "added": "2026-11-25", "src": "fsi"), shore/FS.json and map/st/FL.json; fsb.json holds
   their page rows (FSD.springs layout + [19] magnitude, [20] vents). run.py searches them like every other spring.
4. page_edit_fsi.py: const FSI and FSB; fsiFind() matches any Florida spring or springhead to the Institute's spring at runtime
   (same first name word within 1.5 km, else nearest within 300 m), so it survives refreshes; look badge, survey words, photo
   and report on the Springs and Springheads tabs and in map popups; "Spring look" menu (#fsilook: blue / clear / photo);
   "Also clear and blue" section on the Springs tab. renderSprings is in patch_page.py's RENDER, so it is edited there too.
   Matches: Springs tab 192 Florida springs -> 68 clear blue, 35 clear, 37 tannic or murky, 47 not described, 5 no match;
   409 Florida springheads -> 84 clear blue, 66 clear, 80 tannic or murky (after the Nov 27 fix).

## Clickable spring coordinates (Nov 25, 2026) -- pipeline/fixes/coords_links.py
Every spring (Springs tab) and springhead (Springheads tab) shows its vent's coordinates: the numbers open Google Maps with a pin
on that point, "satellite" opens the same spot in satellite view at zoom 19. Each springhead listing also shows the vent, the
listing's map point and "vent and listing on Google Maps" (a walking route with both pinned), and the map's springhead popups
carry the same links. Florida springs use the Florida Springs Institute survey vent when it matches by name within 300 m.
Also: fsiFind/match_check treat "big" and "little" as name words (Little King Spring no longer takes Big King's survey), and
page_edit_fsi.py only refreshes FSI/FSB data once its edits are on the page, since this fix builds on them.

## Straight line from a listing to its spring (Nov 26, 2026) -- pipeline/fixes/spring_line.py
Google Maps can only pin two points as a driving or walking route. Every listing tied to a spring (Springs tab listings,
Springheads tab listings, and their map popups) now has "Straight line to the spring · <distance>": it opens the site's map full
screen on satellite (the saved default basemap is kept), draws a dashed straight line from the listing's map point (Redfin's point
for the address) to the vent, labels both ends, and shows the straight-line distance. "Back to the list" or Esc returns to the
tab with the clicked link back at the same height on screen (its listing lists reopened, re-checked as photos above it load). The link is also an address (#pair=vent lat,lon,listing lat,lon) that opens straight to
the line in a new tab. It replaces coords_links.py's "vent and listing on Google Maps" walking-route link. The vent is the same
point as the coordinates link (springLL). lItem and renderSprings edits are made to patch_page.py's RENDER too.

## Missouri springs (Nov 27, 2026) -- pipeline/mo_2026_11/
Missouri has nothing like the Florida Springs Institute's map, so Missouri springs and springheads draw on:
- src/modnr_springs.json: Missouri DNR spring inventory, gis.dnr.mo.gov/host/rest/services/water/water_springs/MapServer/0
  (4,457 springs; reachable from the workspace). Its LATITUDE/LONGITUDE fields are rounded to 0.1 degree, so the points come
  from the layer's geometry (outSR=4326).
- src/V029_pages.json: "The Large Springs of Missouri" (Beckman & Hinchey, 1944), text by PDF page from the University of
  Missouri Digital Library scan (read by a GitHub Actions job; that host is blocked here). book1944.py -> book1944.json: 118
  entries (name, county, description page, photo plate page, text; OCR-split words joined with wordfreq).
- wr29_notes.txt: "Springs of Missouri" (Vineyard & Feder, 1982). share.mo.gov refuses GitHub runners and this workspace, so the
  table (page as printed, words for the water, setting, photo y/n) was read through a summarising web reader.
- src/commons.json, src/commons_pts.json: Wikimedia Commons files within 450 m of each spring (GitHub Actions job); kept only when
  the title names the spring and the file is about a spring. src/commons_named.json: 4 photos found by name and checked by hand.
build_mo.py -> mos.json (581 springs: inventory magnitude 1-4 plus every book spring), rated with fsi_2026_11/looks.py
(13 clear blue, 7 clear), 12 with a Commons photo. page_edit_mo.py: const MOS; fsiFind searches FSI + MOS; Missouri springs and
springheads show the rating, book words, Commons photo with credit, and links to the 1944 description/photo pages and the 1982
book page; the Spring look menu covers FL and MO; springLL uses the inventory point for Missouri springs matched by name within
300 m. match_mo.py checks matches (Springs tab: 18 of 23 Missouri springs matched; springheads: 106 of 109).
Also fixed in fsi_2026_11/looks.py (Nov 27): "aqua\w*" matched "aquifer" and "aquatic", which had rated about 30 Florida springs
blue that the survey never called blue; capitalised colour words mid-sentence are names, not colours; the spring's side of a
"contrasts with" sentence counts. Florida was re-rated, and the added springs rebuilt (Siphon Creek Rise and six others dropped:
19 remain, FS indices 204-222).

## Refresh runs and a moving main (Nov 27, 2026)
A "Re-run" of the Nov 23 manual run (attempt 2, Nov 27) searched fine but used that run's old commit, so it rebuilt the site with
the code from before the springs work, and its commit clashed with the newer main (conflicts in trails/wt.json, wild/*.json...)
and was refused, which kept the old code off the site. refresh.yml now: (1) checks out the newest main for every main run, including
re-runs of old runs (GitHub still uses the old run's workflow file for a re-run, so "Run workflow" is the way to start a fresh one);
(2) if main moves during a run and the rebase clashes, resets to the newest main and rebuilds from the same downloads, then commits.

## Upscale tab (Nov 29, 2026) -- pipeline/up/
Houses only, $750,000-$1,250,000, on lakes with a median Secchi depth of 22 ft or more (Great Lakes shorelines included, "about
28 ft open lake"), rivers with median turbidity under 1.5 NTU (spring-fed rivers included, springs not) and the Wild Lakes.
- run_up.py: picks the qualifying props.json waters (251: 134 lakes incl. 9 Great Lakes shorelines, 117 rivers), searches their
  usual boxes on Redfin at min_price=750000, max_price=1250000, uipt=1 (prefetch.run(..., minp, maxp, uipt); 2,698 searches into
  up/wcsv, four parallel GitHub jobs "up-0..3"), then applies run.py's run_state on-the-water test unchanged. Wild Lakes houses
  come from wild/ml.json "H" (that search has no upper price limit), so run_up runs after wild/run_wild.py (assemble step "upscale").
  Writes up.json (rows: kind l/g/r/m, water, st, water value, price, beds, baths, sqft, acres, addr, city, dom, dist, path, first,
  new, lat, lon, tier, year, county, flag), seen_up.json, meta_up.json.
- up_tab.py: the Upscale tab (#upscale; filters: which waters, $750k-1M / $1M-1.25M, include near the water, state, search, new
  only) and the map layer (gold diamonds, cluster "upc"; the same filters show on the Map tab, plus "Show upscale houses" and
  "Show only the upscale houses", which turns every other map layer off without changing their boxes). Re-running only refreshes UP.
First run (Nov 29): 530 houses, 290 on the water (lakes 31, Great Lakes 82, rivers 52, wild lakes 125) and 240 near it.

## Back-up start (Dec 1, 2026)
GitHub didn't start the 11:23 UTC scheduled refresh on Dec 1 (scheduled starts can be late or dropped under load); it was started
by hand at 12:39 UTC. refresh.yml now has a second schedule at 15:17 UTC on the 1st and 15th and a "check" job: a scheduled start
is skipped when another refresh on main was created that day and is running or succeeded (Run workflow always goes ahead).

## Google Earth and Google My Maps files; "My location" (Dec 1, 2026)
pipeline/export/make_kml.py (run by ci/assemble.py after the site is rebuilt, so the files are current after every refresh) writes
export/clearest-water.kmz (everything in folders, for Google Earth) and export/mymaps/1-waters.kml ... 5-spring-looks.kml (one
layer each, under My Maps' 2,000-points-a-layer import limit; magnitude-4 springheads are in the Earth file only). Published at
https://cyberviking78.github.io/clearest-water/export/. pipeline/fixes/my_location.py adds a "My location" button on the map
(browser geolocation, follows as you move; nothing leaves the browser).

## Listing details, Landscape homes and daily refresh with alerts (Dec 2, 2026) -- pipeline/land/
- rfjson.py keeps ten more columns from Redfin's map-data feed after the CSV's 27 (property and listing ids, Redfin's property-type
  codes, data source, photo set, photo count, stories, tags/key facts, the description, flattened to one line). The positional
  parsers read only columns 0-26, so nothing else changed. Photos: https://ssl.cdn-redfin.com/photo/<data source>/<mbphotov3 with
  "genMid." | bigphoto>/<last 3 of MLS#>/<MLS#>_<n>[_<version>].jpg; n = 0 is the main photo, the others take the version from the
  photo set ("0-43:2" -> _1_2 ... _43_2; "0-50:3,51-57:2" has two ranges). The page asks for them with no referrer.
- land/run_land.py is the last refresh step (ci/assemble.py "landscape"):
  1. details.py reads every saved search (wcsv, heads/rf, trails/rf, cities/rf, og/csv, rain/csv, wild/csv, ocean/csv, up/wcsv),
     mines each description for features (TAGS: over the creek, creek or stream, waterfall, spring-fed, pond, boulders or rock
     outcrops, bluff/cliff/ravine, stone or timber frame, walls of glass, architect-designed, Frank Lloyd Wright or organic,
     cantilevered, built into the hillside, off-grid; street and subdivision names are left out) and flags manufactured homes (1:
     Redfin type 10 / UI type 7, or a house whose description says manufactured, mobile, single-wide or double-wide, skipping "no
     mobile homes allowed" and the like; 2: land with a mobile home on it).
     first_seen.json is the shared first-seen record by property id (kept 60 days after a home was last seen, so a listing that
     drops out of one refresh isn't new again; seeded from the tabs' own first-seen dates on its first run). Every tab's "New"
     is rewritten to "first seen in the last 7 days", and each tab's "prev" to that cutoff, so the chips read "N new since <date>".
  2. checks.py: streams and ponds from the NHD map service (hydro.nationalmap.gov, layers 6 and 12, by zoom-14 tile), waterfalls
     and springs from src/waterfalls.json and src/springs.json (every NHD point of FCODE 48700 and 45800; nhd_points.py, run once),
     rock from the soil survey (Soil Data Access, 40 points a query: map units within about 100 m, their rock-outcrop share, and
     bouldery/stony names; mukeys.json caches the map-unit names), terrain from AWS Terrain Tiles (zoom-14 Terrarium PNGs from
     3DEP, about 7-10 m a pixel: elevation, relief within 50 and 100 m, drop below the house). The soil survey and the tiles answer
     only GitHub's runners, not the Claude workspace. Results are cached by property id in checks.json; a part that fails is
     retried on the next run; LAND_BUDGET (minutes, default 75) caps one run. Checked: every listing on the site, plus every other
     house in the searches whose description names a creek, waterfall, spring, rock, bluff, hillside or notable architecture.
     The first pass for the site's 24,121 listings ran on Dec 2: streams and ponds from the workspace, rock and terrain on four
     runners (a one-off workflow on the ci-probe branch).
  3. landscape.py scores each one (water up to 6, rock and terrain up to 6, design up to 4; the docstring has the points) and
     land_tab.py adds the Landscape tab (photo cards, filters by feature, score, price and sort) and map layer for scores of 5+,
     with at least 2 points for water or rock. land.json keeps the rows (the Google Earth export reads it).
  4. ../../details.json (photos, tag codes, the sentence each tag came from, manufactured flag; for every listing on the site and
     the Landscape tab) and ../../alerts.json (alerts.py: standout listings first seen today).
- land_tab.py also gives every tab's listings and the map popups a photo (tap for the set, with arrows, swipe and Esc), the tag
  chips (hover for the sentence) and a Landscape score chip, and the "Hide manufactured homes" box, which filters every tab's
  table in place (and the map) while ticked and is remembered in the browser.
- The refresh now runs every day (refresh.yml: 11:23 UTC, back-up 15:17 UTC; the "check" job skips a scheduled start when a run
  already succeeded or is running). The Claude scheduled task runs every morning at 8:53 Indianapolis: it starts "Run workflow"
  if no refresh has started, waits for it, and sends a short alert when alerts.json has standouts; on the 1st and 15th it also
  syncs the claude.ai artifact, sends the satellite file and the full report.
- export/make_kml.py: a "Landscape homes" folder in the Google Earth file and a sixth My Maps layer (score 7+); "New this week"
  in the descriptions comes from first_seen.json.

## Freshness, the web copy's new build, and better water data (Dec 2, 2026)
- GitHub's actions moved to their Node 24 versions (checkout v7, setup-python v7, upload-artifact v7, download-artifact v8);
  GitHub had begun warning that the Node 20 ones would stop working.
- ci/health.py runs after every refresh and writes ci/health.json (and a 30-day ci/health_history.json): it flags Redfin
  answering with far fewer homes than usual (under 60% of the last week's median) or with photos, descriptions, prices or house
  sizes missing (the feed's format changed: pipeline/rfjson.py), failed steps, failed searches, and map checks piling up. The
  daily Claude task passes problems on to Chad.
- heads/match.py: a permit-service timeout (TCEQ, the Florida water districts) no longer stops the Springheads step; the listing
  keeps the last refresh's permits.
- The web copy (mapbuild/make_site.py -> site/build_site.py) is now a small page plus files in s/: s/lib.<hash>.js (Leaflet,
  MarkerCluster, TopoJSON), s/app.<hash>.js (the page's code with its data tables declared but empty) and s/data/<table>.<hash>.json
  (one file per table; the trail table is split into its trail list TR and listings TR.L). site/loader.js loads only what the
  opening tab needs (the Lakes tab: nothing beyond the page; the map: the water listings first, then the layers that are switched
  on), loads other tabs' tables when they're opened, and clears the page's caches when a table arrives (__afterLoad). The tables
  it needs per tab come from instrumenting every tab and map layer (Dec 2). It also
    - keeps the tab, every filter and the map view in the address (?tab=land&st=CO&lfeat=creek, &at=lat,lon,zoom), so a view can
      be bookmarked or sent; the old #map, #landscape and similar links still work;
    - draws a closed list's entries only when it's opened, and loads the next 100 rows as you scroll to the end;
    - on phones (760 px or narrower): opens on the map, full screen, with a slide-up list of the listings in view (nearest the
      centre first, up to 120, tap one to open it on the map); one scrolling row of tabs; the introductions and "How it works"
      sections behind an About button.
  The look is unchanged (site/site.css adds only the phone pieces). If the split can't match the page (a pattern it relies on
  changed), make_site.py publishes the old one-file page and the run log says so. The claude.ai artifact stays one file.
- water/water_notes.py: the years behind each clarity figure on the Property tab, the map popups and Upscale ("measured
  2000-2023"; amber "last measured 2012" when the newest reading is ten or more years old), and each large lake's algae-bloom
  history from EPA CyAN (EnviroAtlas Cyanobacteria Index, 2,196 lakes; share of weekly satellite images with cyanobacteria,
  2017-2021 average, and 2008-2011): rare under 5%, some 5-20%, frequent 20%+. Matched by location (water/cyan_match.py, run on a
  GitHub runner: the lake's map dot inside the CyAN outline), not by name; 175 of the Lakes tab's lakes have a record.
- water/sat_lakes.py and water/sat_tab.py: lakes clear by satellite. LimnoSat-US summer colour (wild/lake_color.json) for every
  lake placed by its HydroLakes deepest point (water/src/hydrolakes/, Zenodo 4139695), calibrated on the 682 measured lakes it
  could be matched to: 470-490 nm reads about 21-32 ft (median 25), 490-500 nm about 16-22 ft (median 19); 96% of measured lakes
  in those bands are 15 ft or clearer. Every unmeasured lake of 500 nm or bluer (8+ summer images) is listed under its state on the
  Lakes tab ("N more lakes look clear from space") with the estimate, size and name from NHD medium-resolution waterbodies (layer
  10; src/sat_names.json), and links to the satellite view and Zillow's waterfront listings around it; a map layer shows them too.
  water/sat_search.py (Chad, Dec 2: MI, MN, WI, VT, NH, ME, NY and NC only; Zillow links elsewhere) put 4,264 of them into the
  property search: props.json entries with "sat": true, "rk": null, "on_only": true and the estimate as "v" ("about 16-22 ft by
  satellite"); NHD medium-resolution outlines as their shorelines (shore/<ST>.json, method "nhd-medium"); the matching PR rows. Each
  gets one Redfin search a day (prefetch.py skips the waterfront-filter search for them, since they keep only listings on the
  shore), the Property tab lists one only once it has a listing, the map popups say "clear by satellite (about 16-22 ft)", and
  Upscale leaves them out. The waters search went from 4 to 6 parallel jobs for the extra searches.

## Map checks, Explore, stars and shortlists (Dec 2, 2026, evening)
- `land/checks.py` gained four checks, cached per listing in `land/checks.json` like the stream, rock and terrain checks:
  **f** FEMA flood zone at the map point and across the lot (Esri's copy of the National Flood Hazard Layer), **p** public or
  conservation land bordering the lot or within 1 km (USGS PAD-US 4.1 fee ownership), **w** USFS Wildfire Hazard Potential 2023
  (through the federal GeoPlatform; the Forest Service's own server refuses scripts), and **b** where a stream runs within 60 m of
  the map point, the house's own outline (FEMA USA Structures) against the stream. `land/landscape.py` uses the outline when it
  has one: "stream runs under the house" or "within 8 m of its walls" instead of the map-point estimate.
- `explore/explore.py` (step "explore", after "landscape"): scores every listing on water, trail, forest, landscape, quiet and
  low risk; writes the Explore table (`const EX`, loaded only for that tab), adds badges data to `details.json` (field G: flood
  zone, public land, wildfire, freeway distance), and installs the Explore tab from `explore.html`, `explore-ctl.html`,
  `explore.css` and `explore.js` (those files are the source; edit them, not page.html). Freeway lines are the Census TIGER
  primary roads, downloaded each run (cached in `explore/src/`, not committed).
- Stars, hidden listings and notes are per browser (localStorage `cw-mine`); "Share shortlist" makes a link (`#short=...`) with the
  starred listings and notes. "Hide flood zones" works on every tab (house point in a 1% zone or floodway).
- Listing rows with a photo show as photo cards on every tab.

## The page's source (Dec 2, 2026): template, code and data files
`pipeline/page.html` is now built, not edited. Its source:
- `site/src/page.html`: the markup, with `<!--@include path@-->` lines; `site/src/css/*.css` the styles; `site/src/js/*.js` the code,
  one file per section in page order; `site/src/vendor/*.js` Leaflet, MarkerCluster and TopoJSON; `explore/explore.*` the Explore tab.
- `site/data/<NAME>.json`: the data tables (`/*@data NAME@*/` in the code becomes `const NAME=...;`).
- `site/template.py build` writes page.html from these; `save` writes each table in page.html back to `site/data/` and checks the
  source still builds the page exactly; `check` only compares.
The refresh (`ci/assemble.py`) builds the page first, runs the steps (which refresh data in page.html as before), then saves.
If a step changes code rather than data, `save` reports it (ci/last_run.json "template", and a note in the health check):
**code changes go in the source files**, then `template.py build`. The old patch scripts' first-run branches no longer run,
because the code they would add is already in the source.
The Explore rows live in `explore/ex.json` (7+ MB); the page holds a stub that points at it, the web copy turns it into the
Explore tab's data file, and the one-file page fetches it when Explore opens (so the claude.ai copy stays under 16 MB).
