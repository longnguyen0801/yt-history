# b03 (Điện Biên Phủ 1954): extra Copernicus relief rasters for the shared war-room map, same colour mapping as
# warroom_map_prep.py (whose hires raster only covers 104.0–107.4E).
#
#   uv run -q --with numpy --with tifffile --with imagecodecs --with pillow --with pyshp \
#     python -I remotion/scripts/b03_relief_prep.py --src <dir> --out remotion/public/battle3d/map/warroom
#
# <dir> holds (Copernicus DEM, AWS open data, no account; licence notice in assets-p1.csv / video description):
#   N{20,21,22}E{102,103,104}.tif  GLO-90  https://copernicus-dem-90m.s3.amazonaws.com/Copernicus_DSM_COG_30_N21_00_E103_00_DEM/...tif
#   ne/GRAY_50M_SR_OB/GRAY_50M_SR_OB.tif, ne/ne_50m_land/*.shp   Natural Earth 1:50m (public domain, naciscdn.org)
#   g30_N21E{102,103}.tif          GLO-30  https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N21_00_E103_00_DEM/...tif
# Writes relief_nw.webp (102.0–104.5E 20.0–22.6N, GLO-90), relief_dbp.webp (102.86–103.17E 21.24–21.52N, GLO-30) and adds
# rasters_b03.json (the component reads them only through the optional `rasters` prop).
import argparse, json, math, os, sys

import numpy as np
import tifffile
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warroom_map_prep as W  # noqa: E402

NOTICE = ("produced using Copernicus WorldDEM-90 / WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH "
          "2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved")


def mosaic(paths, n):
    rows = []
    for row in paths:
        tiles = []
        for p in row:
            a = tifffile.imread(p).astype(np.float32)
            if a.shape != (n, n):
                a = np.asarray(Image.fromarray(a).resize((n, n), Image.BILINEAR))
            tiles.append(a)
        rows.append(np.concatenate(tiles, axis=1))
    return np.concatenate(rows, axis=0)


def render(z, bbox, n, exag, blur, up=1):
    W0, S0, E0, N0 = bbox
    latc = (N0 + S0) / 2
    zs = W.box_blur(z, blur) if blur else z
    if up > 1:
        h, w = zs.shape
        zs = np.asarray(Image.fromarray(zs).resize((w * up, h * up), Image.BICUBIC))
        n *= up
    dy = 110574 / n
    dx = 111320 * math.cos(math.radians(latc)) / n
    hs = W.hillshade(zs, dx, dy, exag=exag)
    land = np.ones_like(zs)
    depth = np.zeros_like(zs)
    elev01 = np.clip((zs - 200) / 1700, 0, 1) ** 0.6
    rgb = W.colourise(hs, land, depth, elev01, None, flat=float(np.cos(np.radians(45))), k=1.05)
    return rgb


def crop(big, origin_lon, origin_lat_top, n, bbox):
    W0, S0, E0, N0 = bbox
    x0, x1 = int(round((W0 - origin_lon) * n)), int(round((E0 - origin_lon) * n))
    y0, y1 = int(round((origin_lat_top - N0) * n)), int(round((origin_lat_top - S0) * n))
    return big[y0:y1, x0:x1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    meta = {}
    # northwest, GLO-90 (1200 px/deg)
    n = 1200
    big = mosaic([[os.path.join(a.src, f"N{la}E{lo}.tif") for lo in (102, 103, 104)] for la in (22, 21, 20)], n)
    bb = (102.0, 20.0, 104.5, 22.6)  # overlaps the shared hires raster by 0.5° so its right edge can feather into it
    z = crop(big, 102, 23, n, bb)
    rgb = render(z, bb, n, 1.6, 1)
    Image.fromarray(rgb).save(os.path.join(a.out, "relief_nw.webp"), quality=88)
    meta["nw"] = {"file": "relief_nw.webp", "bbox": list(bb), "width": rgb.shape[1], "height": rgb.shape[0],
                  "source": "Copernicus DEM GLO-90 (N20-22 E102-104), hillshade NW 45°, exag 1.6, colour-mapped", "notice": NOTICE}
    print("nw", rgb.shape)
    # Điện Biên Phủ valley, GLO-30 (3600 px/deg), upsampled ×2 for the close siege map
    n = 3600
    big = mosaic([[os.path.join(a.src, f"g30_N21E{lo}.tif") for lo in (102, 103)]], n)
    bb = (102.86, 21.24, 103.17, 21.52)
    z = crop(big, 102, 22, n, bb)
    rgb = render(z, bb, n, 1.3, 1, up=2)
    Image.fromarray(rgb).save(os.path.join(a.out, "relief_dbp.webp"), quality=88)
    meta["dbp"] = {"file": "relief_dbp.webp", "bbox": list(bb), "width": rgb.shape[1], "height": rgb.shape[0],
                   "source": "Copernicus DEM GLO-30 (N21 E102-103), hillshade NW 45°, exag 1.3, colour-mapped", "notice": NOTICE}
    print("dbp", rgb.shape)
    # Eurasia (Natural Earth 1:50m relief + land mask, public domain), for the DBP → Geneva / Paris maps
    if os.path.exists(os.path.join(a.src, "ne", "GRAY_50M_SR_OB", "GRAY_50M_SR_OB.tif")):
        t = tifffile.imread(os.path.join(a.src, "ne", "GRAY_50M_SR_OB", "GRAY_50M_SR_OB.tif"))
        if t.ndim == 3:
            t = t[..., 0]
        H, Wd = t.shape
        bb = (-15, 0, 115, 62)
        x0, x1 = int((bb[0] + 180) / 360 * Wd), int((bb[2] + 180) / 360 * Wd)
        y0, y1 = int((90 - bb[3]) / 180 * H), int((90 - bb[1]) / 180 * H)
        g = t[y0:y1, x0:x1]
        rings = W.ne50_land_rings(a.src, bb)
        r = W.build_ne(g, bb, rings, "relief_eurasia.webp", a.out)
        r["source"] = "Natural Earth 1:50m GRAY_50M_SR_OB + ne_50m_land mask (public domain), colour-mapped"
        meta["eurasia"] = r
        print("eurasia", g.shape)
    with open(os.path.join(a.out, "rasters_b03.json"), "w") as f:
        json.dump(meta, f, indent=1)


if __name__ == "__main__":
    main()
