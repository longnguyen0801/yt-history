"""Measure rendered explosion plates and write remotion/public/battle3d/vfx/README.json.

Run with Blender's Python (has numpy):
  blender -b --python tools/blender/measure_plates.py -- <vfx_dir>
For each plate dir with meta.json (written by explosion_vfx.py): counts frames, finds the alpha
bounding box over the whole sequence (to check edge clipping) and the plume top on the last
frame, then converts that top to metres on the vertical plane through the impact point.
"""
import bpy, sys, os, json, glob, math
import numpy as np

root = sys.argv[sys.argv.index("--") + 1]
TH = 0.25  # alpha threshold for "solid" plume (faint haze and lone debris specks are ignored)
BAND = 0.05  # a row counts if >= 5% of the centre band is solid

def alpha(path):
    im = bpy.data.images.load(path)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return np.flipud(a.reshape(h, w, 4)[:, :, 3])  # row 0 = top

readme = {}
for name in ("bomb_blast", "shell_burst"):
    d = os.path.join(root, name)
    meta = json.load(open(os.path.join(d, "meta.json")))
    files = sorted(glob.glob(os.path.join(d, "frame_*.png")))
    union = None; tops = []
    for f in files:
        m = alpha(f) > TH
        union = m if union is None else (union | m)
        band = m[:, 480:800]  # centre band = the plume itself
        rows = np.where(band.mean(axis=1) >= BAND)[0]
        tops.append(int(rows.min()) if len(rows) else None)
    ys, xs = np.where(union)
    gx, gy = meta["ground_px"]
    seen = [t for t in tops if t is not None]
    last_top = seen[-1]  # last frame where the plume is still solid (shell dust dissolves by the end)
    last_f = max(i for i, t in enumerate(tops) if t is not None) + 1
    max_top = min(seen)
    # pixel row -> height on the plane through the impact point facing the camera
    cam = meta["cam"]; D = -cam["loc"][1]; ch = cam["loc"][2]
    pitch = cam["rot"][0] - math.pi / 2
    vh = math.atan(36 / 2 * 720 / 1280 / cam["lens"])
    def h_bu(row): return ch + D * math.tan(pitch + math.atan((360 - row) / 360 * math.tan(vh)))
    mpb = meta["m_per_bu"]
    readme[name] = {
        "dir": f"battle3d/vfx/{name}", "frames": len(files), "fps": 30, "width": 1280, "height": 720,
        "pattern": "frame_%04d.png", "firstFrame": 1, "groundPx": [gx, gy],
        "plumeHeightPx": int(round(gy - last_top)),
        "worldHeightMeters": round(h_bu(last_top) * mpb, 1),
        "plumeHeightFrame": last_f,
        "maxPlumeHeightPx": int(round(gy - max_top)),
        "maxWorldHeightMeters": round(h_bu(max_top) * mpb, 1),
        "metersPerPxAtImpact": round((h_bu(gy - 100) - h_bu(gy)) * mpb / 100, 4),
        "alphaBBoxAllFramesSolid": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
        "alpha": "straight",
        "notes": "Ground hidden (transparent film). Scale assumption: 1 Blender unit = %.1f m." % mpb,
    }
    print(name, json.dumps(readme[name]))
json.dump(readme, open(os.path.join(root, "README.json"), "w"), indent=2)
print("wrote", os.path.join(root, "README.json"))
