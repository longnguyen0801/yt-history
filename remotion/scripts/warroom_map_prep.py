# Data prep for components/battle3d/map/warRoomMap.tsx (shared war-room map, b02 and later).
#
# Run (no accounts needed; numpy etc. come from uv):
#   uv run -q --with numpy --with tifffile --with imagecodecs --with pillow --with pyshp \
#     python -I remotion/scripts/warroom_map_prep.py --src <download dir> --out remotion/public/battle3d/map/warroom
#
# <download dir> must hold (all open licences, see episodes/b02-hanoi-1972/assets.csv):
#   dem/N{20,21,22}E{104..107}.tif   Copernicus DEM GLO-90 tiles
#       https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_N21_00_E105_00_DEM/Copernicus_DSM_COG_30_N21_00_E105_00_DEM.tif
#   ne/ne_10m_railroads/*.shp, ne/ne_10m_roads/*.shp, ne/GRAY_50M_SR_OB/GRAY_50M_SR_OB.tif, ne/ne_50m_land/*.shp   Natural Earth (public domain)
#   osm/rivers.json (optional)        Overpass `out geom` of named main rivers in N. Vietnam, © OpenStreetMap contributors (ODbL)
# and reads the already-prepared Natural Earth files in remotion/public/battle3d/map/ (land, lakes, borders, relief_indochina_2x).
#
# Writes: relief_hires.webp (Copernicus hillshade, 104.0–107.4E 20.0–22.6N, 3″), relief_indochina.webp (NE 1:10m relief,
# 98–112E 8–24N), relief_wpacific.webp + coast_50m.json (NE 1:50m, 86–166E 8S–42N), vectors.json (rail, roads, rivers), rasters.json.
# All rasters are colour-mapped to the war-room palette here, so the component only places images.
import argparse, json, math, os, sys

import numpy as np
import shapefile
import tifffile
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
MAPDIR = os.path.join(HERE, "..", "public", "battle3d", "map")

# ---------------------------------------------------------------- palette (war room, lifted for readability: median luma ≥ 60)
SEA_DEEP = np.array([38, 58, 80], np.float32)      # #263A50
SEA_SHALLOW = np.array([58, 86, 112], np.float32)  # #3A5670
LAND_LOW = np.array([104, 112, 106], np.float32)   # delta / lowland: grey with a faint olive
LAND_HIGH = np.array([118, 132, 146], np.float32)  # mountains: lighter slate
COAST = np.array([196, 206, 206], np.float32)


def box_blur(a, r):
    """Separable box blur (radius r px) with edge clamping; three passes ≈ gaussian."""
    for _ in range(3):
        for ax in (0, 1):
            p = np.pad(a, [(r + 1, r)] if False else [(r + 1, r) if i == ax else (0, 0) for i in range(2)], mode="edge")
            c = np.cumsum(p, axis=ax, dtype=np.float64)
            if ax == 0:
                a = (c[2 * r + 1:, :] - c[:-2 * r - 1, :]) / (2 * r + 1)
            else:
                a = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    return a.astype(np.float32)


def hillshade(z, dx, dy, az=315.0, alt=45.0, exag=1.0):
    zp = np.pad(z, 1, mode="edge") * exag
    # Horn
    a, b, c = zp[:-2, :-2], zp[:-2, 1:-1], zp[:-2, 2:]
    d, f = zp[1:-1, :-2], zp[1:-1, 2:]
    g, h, i = zp[2:, :-2], zp[2:, 1:-1], zp[2:, 2:]
    gx = ((c + 2 * f + i) - (a + 2 * d + g)) / (8 * dx)
    gy = ((g + 2 * h + i) - (a + 2 * b + c)) / (8 * dy)  # rows go south
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(gy, -gx)
    zen = math.radians(90 - alt)
    azr = math.radians(360 - az + 90)
    hs = np.cos(zen) * np.cos(slope) + np.sin(zen) * np.sin(slope) * np.cos(azr - aspect)
    return np.clip(hs, 0, 1).astype(np.float32)


def rasterize(polys, bbox, w, h, scale=1):
    """polys: list of rings [[lon,lat],...]; returns float mask 0..1 (supersampled by `scale`)."""
    W0, S0, E0, N0 = bbox
    im = Image.new("L", (w * scale, h * scale), 0)
    dr = ImageDraw.Draw(im)
    for ring in polys:
        pts = [((lo - W0) / (E0 - W0) * w * scale, (N0 - la) / (N0 - S0) * h * scale) for lo, la in ring]
        if len(pts) >= 3:
            dr.polygon(pts, fill=255)
    if scale > 1:
        im = im.resize((w, h), Image.BILINEAR)
    return np.asarray(im, np.float32) / 255.0


def rings_of(geojson_path):
    d = json.load(open(geojson_path))
    out = []
    for ft in d["features"]:
        g = ft["geometry"]
        if not g:
            continue
        if g["type"] == "Polygon":
            out.append(g["coordinates"][0])
        elif g["type"] == "MultiPolygon":
            out += [p[0] for p in g["coordinates"]]
    return out


def colourise(shade, land, depth01, elev01=None, coast=None, flat=0.70, k=1.0):
    """shade: 0..1 hillshade; land: 0..1 mask; depth01: 0 shallow..1 deep; elev01: 0 low..1 high."""
    if elev01 is None:
        elev01 = np.zeros_like(shade)
    t = elev01[..., None]
    base = LAND_LOW * (1 - t) + LAND_HIGH * t
    f = np.clip(1 + k * (shade - flat), 0.45, 1.45)[..., None]
    landc = base * f
    sea = SEA_SHALLOW * (1 - depth01[..., None]) + SEA_DEEP * depth01[..., None]
    m = land[..., None]
    rgb = landc * m + sea * (1 - m)
    if coast is not None:
        c = coast[..., None]
        rgb = rgb * (1 - c) + COAST * c
    return np.clip(rgb, 0, 255).astype(np.uint8)


def feather_alpha(h, w, px):
    y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    x = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    a = np.clip(np.minimum(x, y) / px, 0, 1)
    return (a * a * (3 - 2 * a) * 255).astype(np.uint8)


def edge_of(mask):
    m = mask > 0.5
    e = np.zeros_like(m)
    e[1:, :] |= m[1:, :] != m[:-1, :]
    e[:, 1:] |= m[:, 1:] != m[:, :-1]
    return e.astype(np.float32)


# ---------------------------------------------------------------- 1. hi-res Copernicus relief around the Red River delta
def build_hires(src, out):
    W0, S0, E0, N0 = 104.0, 20.0, 107.4, 22.6
    n = 1200
    lats, lons = range(20, 23), range(104, 108)
    big = np.zeros((len(lats) * n, len(lons) * n), np.float32)
    for i, la in enumerate(sorted(lats, reverse=True)):
        for j, lo in enumerate(lons):
            p = os.path.join(src, "dem", f"N{la}E{lo}.tif")
            if not os.path.exists(p):
                continue
            a = tifffile.imread(p).astype(np.float32)
            if a.shape != (n, n):
                a = np.asarray(Image.fromarray(a).resize((n, n), Image.BILINEAR))
            big[i * n:(i + 1) * n, j * n:(j + 1) * n] = a
    # crop: mosaic spans 104–108E, 20–23N
    x0, x1 = int(round((W0 - 104) * n)), int(round((E0 - 104) * n))
    y0, y1 = int(round((23 - N0) * n)), int(round((23 - S0) * n))
    z = big[y0:y1, x0:x1]
    h, w = z.shape
    print("hires", w, h, "elev", float(z.min()), float(z.max()), "zeros", float((z <= 0).mean()))
    latc = (N0 + S0) / 2
    dy = 110574 / n
    dx = 111320 * math.cos(math.radians(latc)) / n
    zs = box_blur(z, 1)  # tame 90 m DSM speckle (canopy, buildings)
    hs = hillshade(zs, dx, dy, exag=1.6)
    # sea: Copernicus flattens the ocean to ~0 m. Take the large connected ≤0.5 m area touching the SE edge as sea,
    # then keep NE 1:10m land as a second opinion (lagoons/delta flats at 0 m stay land if NE says land).
    ne_land = rasterize(rings_of(os.path.join(MAPDIR, "land.geojson")), (W0, S0, E0, N0), w, h, scale=2)
    low = z <= 0.5
    sea = low & (box_blur(ne_land, 6) < 0.5)
    sea |= ne_land < 0.02
    land = 1.0 - box_blur(sea.astype(np.float32), 1)
    depth = np.clip(1 - box_blur(land, 40) * 2.2, 0, 1)  # soft: shallow near the coast, deeper offshore (tone only)
    elev01 = np.clip(zs / 1600, 0, 1) ** 0.6
    coast = edge_of(land) * 0.55
    coast = box_blur(coast, 1) * 1.6
    rgb = colourise(hs, land, depth, elev01, np.clip(coast, 0, 0.6), flat=float(np.cos(np.radians(45))), k=1.05)
    alpha = feather_alpha(h, w, 90)
    Image.fromarray(np.dstack([rgb, alpha]), "RGBA").save(os.path.join(out, "relief_hires.webp"), quality=86, method=5)
    return {"file": "relief_hires.webp", "bbox": [W0, S0, E0, N0], "width": w, "height": h,
            "source": "Copernicus DEM GLO-90 (tiles N20-22 E104-107), hillshade NW 45°, exag 1.6, colour-mapped",
            "notice": "produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved"}


# ---------------------------------------------------------------- 2/3. Natural Earth relief, colour-mapped
def build_ne(gray, bbox, rings, name, out, feather=0):
    h, w = gray.shape
    land = rasterize(rings, bbox, w, h, scale=2)
    g = gray.astype(np.float32) / 255.0
    # land: NE gray relief is ~0.6–0.8 on flats, darker in shade; treat as a hillshade
    shade = g
    flat = float(np.median(g[land > 0.9])) if (land > 0.9).any() else 0.7
    # sea: NE ocean-bottom shading darkens with depth; normalise within the sea
    seav = g[land < 0.1]
    lo, hi = (np.percentile(seav, 5), np.percentile(seav, 95)) if seav.size else (0, 1)
    depth = np.clip((hi - g) / max(1e-3, hi - lo), 0, 1) ** 0.8
    near = box_blur(land, max(2, w // 300))
    depth = np.clip(depth * 0.6 + (1 - np.clip(near * 3, 0, 1)) * 0.4, 0, 1)
    rgb = colourise(shade, land, depth, None, None, flat=flat, k=1.1)
    img = Image.fromarray(rgb, "RGB")
    if feather:
        img = Image.fromarray(np.dstack([rgb, feather_alpha(h, w, feather)]), "RGBA")
    img.save(os.path.join(out, name), quality=88, method=5)
    return {"file": name, "bbox": list(bbox), "width": w, "height": h}


def build_indochina(out):
    im = Image.open(os.path.join(MAPDIR, "relief_indochina_2x.jpg")).convert("L")
    rings = rings_of(os.path.join(MAPDIR, "land.geojson"))
    r = build_ne(np.asarray(im), (98, 8, 112, 24), rings, "relief_indochina.webp", out, feather=60)
    r["source"] = "Natural Earth 1:10m GRAY_HR_SR_OB_DR (public domain), colour-mapped"
    return r


def ne50_land_rings(src, box):
    r = shapefile.Reader(os.path.join(src, "ne", "ne_50m_land", "ne_50m_land.shp"))
    rings = []
    for sh in r.shapes():
        if not in_box(sh.bbox, box):
            continue
        parts = list(sh.parts) + [len(sh.points)]
        for k in range(len(parts) - 1):
            rings.append([tuple(p) for p in sh.points[parts[k]:parts[k + 1]]])
    return rings


def build_wpacific(src, out):
    t = tifffile.imread(os.path.join(src, "ne", "GRAY_50M_SR_OB", "GRAY_50M_SR_OB.tif"))
    if t.ndim == 3:
        t = t[..., 0]
    H, W = t.shape  # global, 180W..180E, 90N..90S
    W0, S0, E0, N0 = 86, -8, 166, 42
    x0, x1 = int((W0 + 180) / 360 * W), int((E0 + 180) / 360 * W)
    y0, y1 = int((90 - N0) / 180 * H), int((90 - S0) / 180 * H)
    g = t[y0:y1, x0:x1]
    g = np.asarray(Image.fromarray(g).resize((g.shape[1] * 2, g.shape[0] * 2), Image.LANCZOS))
    rings = ne50_land_rings(src, (W0, S0, E0, N0))
    r = build_ne(g, (W0, S0, E0, N0), rings, "relief_wpacific.webp", out)
    r["source"] = "Natural Earth 1:50m GRAY_50M_SR_OB + ne_50m_land mask (public domain), colour-mapped"
    # coastline for the wide view (rings in the box, simplified)
    def simp_ring(rg):  # closed ring: simplify the two halves (Douglas–Peucker needs distinct end points)
        m = len(rg) // 2
        return simplify(rg[:m + 1], 0.02)[:-1] + simplify(rg[m:], 0.02) if len(rg) > 8 else rg
    coast = [r4(simp_ring(rg)) for rg in rings]
    json.dump({"bbox": [W0, S0, E0, N0], "source": "Natural Earth 1:50m land (public domain)", "coast": [c for c in coast if len(c) > 2]},
              open(os.path.join(out, "coast_50m.json"), "w"), separators=(",", ":"))
    return r


# ---------------------------------------------------------------- 4. vectors
def simplify(pts, tol):
    """Douglas–Peucker in degrees."""
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    ab = b - a
    L = np.hypot(*ab) or 1e-12
    P = np.array(pts)
    d = np.abs(ab[0] * (P[:, 1] - a[1]) - ab[1] * (P[:, 0] - a[0])) / L
    i = int(np.argmax(d))
    if d[i] > tol:
        return simplify(pts[:i + 1], tol)[:-1] + simplify(pts[i:], tol)
    return [pts[0], pts[-1]]


def r4(pts):
    return [[round(x, 4), round(y, 4)] for x, y in pts]


def in_box(bb, box):
    return bb[2] > box[0] and bb[0] < box[2] and bb[3] > box[1] and bb[1] < box[3]


def build_vectors(src, out):
    box = (100, 16, 110, 24)
    res = {"rail": [], "roads": [], "rivers": []}
    r = shapefile.Reader(os.path.join(src, "ne", "ne_10m_railroads", "ne_10m_railroads.shp"))
    for sr in r.iterShapeRecords():
        if not in_box(sr.shape.bbox, box):
            continue
        parts = list(sr.shape.parts) + [len(sr.shape.points)]
        for k in range(len(parts) - 1):
            res["rail"].append(r4(simplify([tuple(p) for p in sr.shape.points[parts[k]:parts[k + 1]]], 0.002)))
    r = shapefile.Reader(os.path.join(src, "ne", "ne_10m_roads", "ne_10m_roads.shp"))
    for sr in r.iterShapeRecords():
        rec = sr.record.as_dict()
        if not in_box(sr.shape.bbox, box) or rec.get("scalerank", 99) > 6:
            continue
        parts = list(sr.shape.parts) + [len(sr.shape.points)]
        for k in range(len(parts) - 1):
            res["roads"].append({"rank": rec["scalerank"], "pts": r4(simplify([tuple(p) for p in sr.shape.points[parts[k]:parts[k + 1]]], 0.003))})
    osm = os.path.join(src, "osm", "rivers.json")
    major = {"Sông Hồng", "Sông Đà", "Sông Lô", "Sông Đuống", "Sông Thái Bình", "Sông Cầu", "Sông Thao", "Sông Chảy", "Sông Đáy", "Sông Thương", "Sông Mã", "Sông Luộc", "Sông Kinh Thầy"}
    if os.path.exists(osm):
        d = json.load(open(osm))
        for e in d.get("elements", []):
            if e.get("type") != "way" or "geometry" not in e:
                continue
            nm = e["tags"].get("name", "")
            pts = simplify([(g["lon"], g["lat"]) for g in e["geometry"]], 0.0012)
            res["rivers"].append({"name": nm, "major": nm in major, "pts": r4(pts)})
        res["riversSource"] = "OpenStreetMap contributors (ODbL)"
    else:
        d = json.load(open(os.path.join(MAPDIR, "rivers.geojson")))
        for ft in d["features"]:
            g = ft["geometry"]
            lines = g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]
            for ln in lines:
                res["rivers"].append({"name": ft["properties"].get("name", ""), "major": bool(ft["properties"].get("major")), "pts": ln})
        res["riversSource"] = "Natural Earth 1:10m (public domain)"
    # lakes: Hồ Tây comes from components/battle3d/air/hanoi.tsx (OSM); NE lakes kept for the wide extents.
    res["railSource"] = "Natural Earth 1:10m railroads (public domain), modern lines"
    res["roadsSource"] = "Natural Earth 1:10m roads, scalerank ≤ 6 (public domain), modern roads"
    json.dump(res, open(os.path.join(out, "vectors.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print("vectors", {k: len(v) for k, v in res.items() if isinstance(v, list)})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    meta_p = os.path.join(a.out, "rasters.json")
    meta = json.load(open(meta_p)) if os.path.exists(meta_p) else {}
    todo = a.only.split(",") if a.only else ["hires", "indochina", "wpacific", "vectors"]
    if "hires" in todo:
        meta["hires"] = build_hires(a.src, a.out)
    if "indochina" in todo:
        meta["indochina"] = build_indochina(a.out)
    if "wpacific" in todo:
        meta["wpacific"] = build_wpacific(a.src, a.out)
    if "vectors" in todo:
        build_vectors(a.src, a.out)
    json.dump(meta, open(meta_p, "w"), indent=1, ensure_ascii=False)
    print("ok", list(meta))


if __name__ == "__main__":
    sys.exit(main())
