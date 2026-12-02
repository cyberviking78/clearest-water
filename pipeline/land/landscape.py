"""Landscape score (Dec 2, 2026): how much a listing's own ground has the things that make a house sit in its landscape rather
than on a lot: water running through or past it, rock, a real rise and fall of the land, and a house designed for that.
Points (from the map checks in checks.py and the description tags in details.py):
  Water (up to 6)    a stream at the house point (12 m or less) 3, or 4 if it runs year-round; where FEMA's building outline
                     for the house is found (checks.py, part b), the outline is used instead: the stream running under it 4 (5
                     year-round), within 8 m of its walls 3 (4); a stream on the lot (within the
                     lot's reach of the point) 2, or 3 year-round; within 100 m 1. The description says the house is built over a
                     creek 4; names a creek or stream 1 when the map found none on the lot. A waterfall within 400 m 3, within a
                     mile 2; named in the description 2. A spring on the lot 2, within 250 m 1; "spring-fed" 1. A small pond on the
                     lot or named in the description 1. A river at the lot 1.
  Rock and terrain (up to 6)  rock outcrop soil (15% or more of the soil map unit) at the point 3, within about 100 m 2; a
                     bouldery or rubbly soil 1; the description names boulders, outcrops or ledges 2, a bluff, cliff or ravine 1,
                     built into the hillside 2. The ground rises and falls 15 m (50 ft) or more within 100 m 1, 30 m 2, 50 m 3.
  Design (up to 4)   Frank Lloyd Wright or organic architecture 3, cantilevered 2, architect-designed, walls of glass, stone or
                     timber frame 1 each.
A listing joins the Landscape tab with 5 points or more, at least 2 of them for water or for rock itself (steep ground alone
isn't enough). Usage: imported by run_land.py"""
import math
def reach(acres):
    """how far from the map point the lot plausibly reaches (m): half the side of a square of the lot's area, plus 10 m"""
    return max(30.0, math.sqrt(max(acres or 0, 0) * 4046.86) / 2 + 10)
YR = {46006: "year-round", 46003: "seasonal", 46007: "seasonal", 46000: ""}
def score(chk, feat, acres, wf=None, sp=None, ty="h"):
    """chk: the checks.json entry (or None); feat: {tag: sentence}; wf, sp: [distance m, name] of the nearest waterfall and spring.
    -> (total, water, rock and terrain, design, F, rock alone) with F the features found, each [code, points, text]"""
    F = []; R = reach(acres); at = "the house" if ty == "h" else "the lot's map point"
    n = (chk or {}).get("n"); r = (chk or {}).get("r"); e = (chk or {}).get("e")
    w = 0
    # streams
    cs = 0
    if n and n[0] is not None:
        d, fc, nm = n[0], n[1], n[2]; yr = fc == 46006; nmt = (nm + ", " if nm else "") + (YR.get(fc) + " " if YR.get(fc) else "")
        b = (chk or {}).get("b")
        if ty == "h" and b and b[0] == 1 and b[2] is not None and b[2] <= 60:
            # the house's own outline (FEMA USA Structures): the stream under it, against it, or further off than the map point suggested
            d = round(b[2])
            if d == 0: cs = 5 if yr else 4; F.append(["creek-h", cs, f"{nmt}stream runs under the house (its building outline)"])
            elif d <= 8: cs = 4 if yr else 3; F.append(["creek-h", cs, f"{nmt}stream beside the house, {d} m from its walls"])
            elif d <= R: cs = 3 if yr else 2; F.append(["creek", cs, f"{nmt}stream on the lot, {d} m from the house"])
            elif d <= 100: cs = 1; F.append(["creek", 1, f"{nmt}stream {d} m from the house"])
        elif d <= 12: cs = 4 if yr else 3; F.append(["creek-h", cs, f"{nmt}stream at {at} ({d} m from its map point)" if ty == "h" else f"{nmt}stream at the lot's map point ({d} m)"])
        elif d <= R: cs = 3 if yr else 2; F.append(["creek", cs, f"{nmt}stream on the lot, {d} m from {at}"])
        elif d <= 100: cs = 1; F.append(["creek", 1, f"{nmt}stream {d} m away"])
    if "ov" in feat: F.append(["over", max(0, 4 - cs), "described as built over a creek or stream"]); cs = max(cs, 4)
    elif "cr" in feat and cs < 2: cs += 1; F.append(["creek-d", 1, "the description names a creek or stream"])
    w += cs
    # waterfalls
    fs = 0
    if wf and wf[0] <= 1609:
        fs = 3 if wf[0] <= 400 else 2; F.append(["falls", fs, f"{wf[1] or 'a waterfall'} {round(wf[0] / 1609.34, 1) if wf[0] > 400 else wf[0]} {'mi' if wf[0] > 400 else 'm'} away"])
    if "wf" in feat and fs < 2: fs = 2; F.append(["falls-d", 2, "the description names a waterfall"])
    w += fs
    # springs
    ss = 0
    if sp and sp[0] <= max(60, R): ss = 2; F.append(["spring", 2, f"{sp[1] or 'a spring'} on the lot ({sp[0]} m)"])
    elif sp and sp[0] <= 250: ss = 1; F.append(["spring", 1, f"{sp[1] or 'a spring'} {sp[0]} m away"])
    if "sp" in feat and ss < 2: ss += 1; F.append(["spring-d", 1, "spring-fed, by the description"])
    w += ss
    # ponds, rivers
    if (n and n[5] is not None and n[5] <= R) or "pd" in feat:
        w += 1; F.append(["pond", 1, (f"a {n[6]:g}-acre pond{' (' + n[7] + ')' if n[7] else ''} on the lot" if n and n[5] is not None and n[5] <= R else "a pond, by the description")])
    if n and n[3] is not None and n[3] <= R: w += 1; F.append(["river", 1, f"{n[4] or 'a river'} at the lot ({n[3]} m)"])
    w = min(w, 6)
    # rock and terrain
    k = 0
    if r:
        rat, near, nm_at, nm_near, stony = r
        nm_at, nm_near = nm_at.split(",")[0], nm_near.split(",")[0]     # "Catoctin-Rock outcrop complex", without the slope class
        if rat >= 15: k += 3; F.append(["rock", 3, f"rock outcrop soil at {at}: {nm_at} ({rat}% rock outcrop)"])
        elif near >= 15: k += 2; F.append(["rock", 2, f"rock outcrop soil within about 330 ft: {nm_near} ({near}% rock outcrop)"])
        if stony == 2: k += 1; F.append(["boulders", 1, "bouldery or rubbly soil mapped here"])
    if "rk" in feat: k += 2; F.append(["rock-d", 2, "boulders, outcrops or ledges, by the description"])
    if "bl" in feat: k += 1; F.append(["bluff-d", 1, "a bluff, cliff or ravine, by the description"])
    if "hs" in feat: k += 2; F.append(["hill-d", 2, "built into the hillside, by the description"])
    kr = k     # rock itself, before the terrain points
    if e:
        rel = e[2]; ft = round(rel * 3.281)
        t = 3 if rel >= 50 else 2 if rel >= 30 else 1 if rel >= 15 else 0
        if t: k += t; F.append(["relief", t, f"the ground rises and falls {ft} ft within 330 ft of {at}"])
    k = min(k, 6)
    # design
    g = 0
    for c, pts, txt in (("fl", 3, "Frank Lloyd Wright or organic architecture"), ("ct", 2, "cantilevered"), ("ar", 1, "architect-designed"),
                        ("gl", 1, "walls of glass"), ("st", 1, "stone or timber frame")):
        if c in feat: g += pts; F.append([c + "-d", pts, txt + ", by the description"])
    g = min(g, 4)
    return w + k + g, w, k, g, F, min(kr, 6)
def qualifies(total, w, kr): return total >= 5 and (w >= 2 or kr >= 2)
