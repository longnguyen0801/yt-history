# b03 Part 3: DEM crops for the Bến Hải river descent (3D) — Copernicus DEM GLO-30, AWS open data (no sign-in).
#
#   S=<scratch>; curl -o $S/N16_00_E106_00.tif https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N16_00_E106_00_DEM/Copernicus_DSM_COG_10_N16_00_E106_00_DEM.tif
#   (same for N16_00_E107_00)
#   uv run -q --with numpy --with tifffile --with imagecodecs python3 remotion/scripts/b03p3_dem_prep.py $S remotion/public/battle3d/dem/b03p3
#
# Writes float32 LE row-major north-row-first bins + json in the DemInfo shape of components/battle3d/dem.tsx:
#   benhai_hi  : 106.93–107.16E × 16.93–17.08N (the river from Cửa Tùng to above Hiền Lương), ~30 m cells, full res
#   benhai_wide: 106.55–107.35E × 16.70–17.25N (to the Trường Sơn foothills), area-averaged to ~90 m
# Licence: Copernicus DEM notice (Art. 6b) in the video description; assets-p3.csv rows.
import json, os, sys
import numpy as np
import tifffile

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
tiles = {}
for lo in (106, 107):
    a = tifffile.imread(os.path.join(src, f"N16_00_E{lo}_00.tif")).astype(np.float32)
    tiles[lo] = a
# GLO-30 at 16°N: 3600 x 3600 per tile (1 arc-second); pixel-centre registration, row 0 = north edge (17°N)
h = tiles[106].shape[0]
w6, w7 = tiles[106].shape[1], tiles[107].shape[1]
assert tiles[107].shape[0] == h
mosaic = np.concatenate([tiles[106], tiles[107]], axis=1)  # 106E .. 108E, 17N .. 16N
# the tiles end at 17°N: the river mouth is at 17.03N, so also read N17 tiles if present
extra = {}
for lo in (106, 107):
    p = os.path.join(src, f"N17_00_E{lo}_00.tif")
    if os.path.exists(p):
        extra[lo] = tifffile.imread(p).astype(np.float32)
if extra:
    top = np.concatenate([extra[106], extra[107]], axis=1)
    mosaic = np.concatenate([top, mosaic], axis=0)  # 18N .. 16N
    lat_n = 18.0
    rows = mosaic.shape[0]
else:
    lat_n = 17.0
    rows = mosaic.shape[0]
deg_r = 1.0 / h
deg_c6 = 1.0 / w6


def crop(bbox, step, name):
    lonW, latS, lonE, latN = bbox
    c0, c1 = int(round((lonW - 106) / deg_c6)), int(round((lonE - 106) / deg_c6))
    r0, r1 = int(round((lat_n - latN) / deg_r)), int(round((lat_n - latS) / deg_r))
    assert r0 >= 0 and r1 <= rows, (r0, r1, rows)
    a = mosaic[r0:r1, c0:c1]
    if step > 1:
        H, W = (a.shape[0] // step) * step, (a.shape[1] // step) * step
        a = a[:H, :W].reshape(H // step, step, W // step, step).mean(axis=(1, 3))
    a = np.where(a < -50, 0, a).astype("<f4")
    a.tofile(os.path.join(out, f"{name}.bin"))
    info = {
        "source": "Copernicus DEM GLO-30 (DSM, 1 arc-second), tiles N16/N17 E106/E107, AWS open data" + (f"; area-averaged {step}x{step}" if step > 1 else ""),
        "bbox": [lonW, latS, lonE, latN],
        "width": int(a.shape[1]),
        "height": int(a.shape[0]),
        "minElev": float(a.min()),
        "maxElev": float(a.max()),
        "bin512": {"file": f"{name}.bin", "width": int(a.shape[1]), "height": int(a.shape[0]), "format": "float32 little-endian, row-major, north row first, metres"},
    }
    json.dump(info, open(os.path.join(out, f"{name}.json"), "w"), indent=1)
    print(name, a.shape, info["minElev"], info["maxElev"])


crop([106.93, 16.93, 107.16, 17.08] if lat_n > 17.05 else [106.93, 16.93, 107.16, 17.0], 1, "benhai_hi")
crop([106.55, 16.70, 107.35, 17.25] if lat_n > 17.25 else [106.55, 16.70, 107.35, 17.0], 3, "benhai_wide")


# ---- map relief for the war-room close-up of the line (same colour mapping as warroom_map_prep.py build_hires)
def relief(bbox, step, outfile):
    import math
    from PIL import Image
    sys.path.insert(0, os.path.dirname(__file__))
    import warroom_map_prep as W
    lonW, latS, lonE, latN = bbox
    c0, c1 = int(round((lonW - 106) / deg_c6)), int(round((lonE - 106) / deg_c6))
    r0, r1 = int(round((lat_n - latN) / deg_r)), int(round((lat_n - latS) / deg_r))
    z = mosaic[r0:r1, c0:c1]
    H, Wd = (z.shape[0] // step) * step, (z.shape[1] // step) * step
    z = z[:H, :Wd].reshape(H // step, step, Wd // step, step).mean(axis=(1, 3)).astype(np.float32)
    h, w = z.shape
    dy = 110574 * (latN - latS) / h
    dx = 111320 * math.cos(math.radians((latN + latS) / 2)) * (lonE - lonW) / w
    zs = W.box_blur(z, 1)
    hs = W.hillshade(zs, dx, dy, exag=1.6)
    # sea: ≤ 0.5 m and east of the coast (lagoons inland stay land)
    lon = lonW + (np.arange(w) + 0.5) / w * (lonE - lonW)
    # sea = the ≤ 0.6 m area connected to the east edge (flood fill by repeated dilation on a 4x coarser grid)
    low = z <= 0.6
    lc = low[: h // 4 * 4, : w // 4 * 4].reshape(h // 4, 4, w // 4, 4).mean(axis=(1, 3)) > 0.9
    m = np.zeros_like(lc)
    m[:, -1] = lc[:, -1]
    while True:
        g = m.copy()
        g[1:, :] |= m[:-1, :]; g[:-1, :] |= m[1:, :]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        g &= lc
        if (g == m).all():
            break
        m = g
    sea = np.zeros_like(low)
    sea[: h // 4 * 4, : w // 4 * 4] = np.repeat(np.repeat(m, 4, 0), 4, 1)
    sea &= low
    del lon
    land = 1.0 - W.box_blur(sea.astype(np.float32), 1)
    depth = np.clip(1 - W.box_blur(land, 30) * 2.2, 0, 1)
    elev01 = np.clip(zs / 1600, 0, 1) ** 0.6
    coast = np.clip(W.box_blur(W.edge_of(land) * 0.55, 1) * 1.6, 0, 0.6)
    rgb = W.colourise(hs, land, depth, elev01, coast, flat=float(np.cos(np.radians(45))), k=1.05)
    alpha = W.feather_alpha(h, w, 70)
    Image.fromarray(np.dstack([rgb, alpha]), "RGBA").save(outfile, quality=86, method=5)
    print("relief", w, h)


if len(sys.argv) > 3:
    relief([106.3, 16.6, 107.45, 17.35], 2, sys.argv[3])
