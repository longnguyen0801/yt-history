"""Explosion VFX plates for the battle3d scenes (Blender 5.x, built-ins only).

Builds a Mantaflow fire/smoke sim + debris particles, bakes it, saves a .blend,
and (optionally) renders a transparent RGBA PNG sequence. The ground is a
physics-only collider (hidden in render), so only fire, smoke, dust and debris
end up in the image.

Usage (headless):
  blender -b --python tools/blender/explosion_vfx.py -- --preset bomb  --out <dir> --cache <dir> [--render] [--res 128]
  blender -b --python tools/blender/explosion_vfx.py -- --preset shell --out <dir> --cache <dir> [--render]
Flags: --test-frames 30,60 renders only those frames (look-dev).
Writes <out>/meta.json with the projected ground point (groundPx) for the compositor.
"""
import bpy, sys, os, json, math, argparse, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--preset", choices=["bomb", "shell"], required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--cache", required=True)
ap.add_argument("--res", type=int, default=0)
ap.add_argument("--render", action="store_true")
ap.add_argument("--no-bake", action="store_true")
ap.add_argument("--test-frames", default="")
ap.add_argument("--engine", default="eevee", choices=["eevee", "cycles"])
A = ap.parse_args(argv)

# ---- presets: everything in Blender units (BU); M_PER_BU converts for the README ----
P = {
    # fire_r: fireball emitter radius when fully grown; grow over fire_frames (fast-growing emitter =
    # explosive expansion, since the incompressible solver removes pure radial velocity)
    "bomb": dict(frames=120, res=128, fire_type="BOTH", size=(12, 12, 16), m_per_bu=2.5,
                 fire_r=1.7, fire_up=10.0, fire_frames=6, fuel=1.8, temp=3.0,
                 smoke_col=(0.30, 0.26, 0.21), dust_col=(0.47, 0.39, 0.29),
                 dust_ring=3.4, dirt_cone=0, debris=350, debris_vel=13.0, debris_size=0.08,
                 flash_r=2.4, flash_frames=4, light_power=2.0e5, wind=0.3,
                 alpha=0.0, beta=6.0, vort=0.35, burn=0.55, flame_smoke=1.4, dissolve=0, dmul=7.0, vent=(4.0, 2.0, 5)),
    "shell": dict(frames=90, res=80, fire_type="SMOKE",  # shell: flash + hot dirt, no lingering flame
                  size=(6, 6, 8), m_per_bu=1.5,
                  fire_r=0.45, fire_up=1.5, fire_frames=2, fuel=0.12, temp=0.3,
                  smoke_col=(0.15, 0.13, 0.11), dust_col=(0.52, 0.39, 0.25),
                  dust_ring=0, dirt_cone=0, trail_density=0.18, trail_vel=0.05, trail_frames=10, debris=650, debris_vel=5.5, debris_size=0.04,
                  flash_r=0.7, flash_frames=2, light_power=2.0e4, wind=0.6,
                  alpha=-1.0, beta=0.35, vort=0.2, burn=1.5, flame_smoke=1.0, dissolve=60, dmul=18.0, vent=(0.8, 0.7, 5),
                  light_end=4),
}[A.preset]
res = A.res or P["res"]
F = P["frames"]
os.makedirs(A.out, exist_ok=True); os.makedirs(A.cache, exist_ok=True)
os.chdir(A.cache)  # mantaflow writes waveletNoiseTile.bin (24 MB) into the cwd

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, F
sc.render.fps = 30
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1280, 720, 100
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.image_settings.color_depth = "8"
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Punchy"
sc.gravity = (0, 0, -9.81)

def mesh(op, **kw):
    op(**kw); return bpy.context.active_object

def keys(obj, path, pairs, interp="CONSTANT"):
    """pairs = [(frame, value)], value applied to obj.path then keyframed."""
    for f, v in pairs:
        setattr(obj, path, v); obj.keyframe_insert(path, frame=f)
    ad = getattr(obj, "animation_data", None) or obj.id_data.animation_data
    act = ad.action if ad else None
    if act is None: return
    try: curves = list(act.fcurves)
    except AttributeError:  # Blender 5 layered actions
        curves = [fc for l in act.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
    for fc in curves:
        if fc.data_path.endswith(path):
            for kp in fc.keyframe_points: kp.interpolation = interp

def node_mat(name):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt

sx, sy, sz = P["size"]
# ---- ground: physics only (fluid obstacle + particle killer), never rendered ----
ground = mesh(bpy.ops.mesh.primitive_plane_add, size=sx * 3, location=(0, 0, 0))
ground.name = "Ground"
gm = ground.modifiers.new("Obstacle", "FLUID"); gm.fluid_type = "EFFECTOR"
ground.modifiers.new("Coll", "COLLISION")
ground.collision.use_particle_kill = True
ground.hide_render = True

# ---- domain ----
dom = mesh(bpy.ops.mesh.primitive_cube_add, size=1, location=(0, 0, sz / 2 - 0.3))
dom.name = "Domain"; dom.scale = (sx, sy, sz)
bpy.ops.object.transform_apply(scale=True)
md = dom.modifiers.new("Fluid", "FLUID"); md.fluid_type = "DOMAIN"
ds = md.domain_settings
ds.domain_type = "GAS"
ds.resolution_max = res
ds.cache_directory = A.cache
ds.cache_type = "ALL"
ds.cache_frame_start, ds.cache_frame_end = 1, F
ds.cache_data_format = "OPENVDB"
ds.use_adaptive_domain = True; ds.adapt_margin = 4; ds.adapt_threshold = 0.005
ds.use_noise = True; ds.noise_scale = 2; ds.noise_strength = 1.2; ds.noise_pos_scale = 1.6
ds.vorticity = P["vort"]
ds.alpha = P["alpha"]; ds.beta = P["beta"]
ds.burning_rate = P["burn"]; ds.flame_smoke = P["flame_smoke"]; ds.flame_vorticity = 0.6
ds.flame_smoke_color = P["smoke_col"]
ds.flame_max_temp = 3.0; ds.flame_ignition = 1.25
ds.use_collision_border_bottom = True
ds.timesteps_max = 6; ds.cfl_condition = 3.0
if P["dissolve"]:
    ds.use_dissolve_smoke = True; ds.dissolve_speed = P["dissolve"]; ds.use_dissolve_smoke_log = True

# ---- fireball flow: short burst of fire+smoke with outward velocity ----
def flow_obj(name, obj, ftype, color, density, vel_n, vel_up, on_frames, fuel=1.0, temp=1.0, tex=True,
             grow=None, start=1):
    obj.name = name
    m = obj.modifiers.new("Flow", "FLUID"); m.fluid_type = "FLOW"
    fs = m.flow_settings
    fs.flow_type = ftype; fs.flow_behavior = "INFLOW"; fs.flow_source = "MESH"
    fs.smoke_color = color; fs.density = density; fs.fuel_amount = fuel; fs.temperature = temp
    fs.surface_distance = 0.6; fs.volume_density = 1.0; fs.subframes = 3
    fs.use_initial_velocity = True; fs.velocity_normal = vel_n; fs.velocity_coord = (0, 0, vel_up)
    fs.velocity_random = 0.4
    if tex:  # break up the emission so the fireball is lumpy, not a ball
        t = bpy.data.textures.new(name + "Tex", "CLOUDS"); t.noise_scale = 0.35; t.noise_depth = 3
        fs.use_texture = True; fs.noise_texture = t; fs.texture_map_type = "AUTO"; fs.texture_size = 1.0
    keys(fs, "use_inflow", [(1, start <= 1), (start, True), (start + on_frames, False)])
    if grow:  # animate the emitter scale from grow[0] to grow[1] over the burst
        keys(obj, "scale", [(start, grow[0]), (start + on_frames, grow[1])], "LINEAR")
    obj.hide_render = True
    return obj

fr = P["fire_r"]
ff = P["fire_frames"]
fire = mesh(bpy.ops.mesh.primitive_ico_sphere_add, subdivisions=3, radius=1, location=(0, 0, fr * 0.6))
flow_obj("FireFlow", fire, P["fire_type"], P["smoke_col"], 1.2, 2.0, P["fire_up"], ff, fuel=P["fuel"], temp=P["temp"],
         grow=((fr * 0.2, fr * 0.2, fr * 0.2), (fr, fr, fr)))

# smoke that keeps venting from the crater for a while (feeds the column / the dark puff)
vent = mesh(bpy.ops.mesh.primitive_ico_sphere_add, subdivisions=2, radius=fr * 0.6, location=(0, 0, fr * 0.3))
vup, vtemp, vlen = P["vent"]  # upward speed, heat, duration (x fire_frames)
flow_obj("VentFlow", vent, "SMOKE", P["smoke_col"], 0.7, 0.3, vup, ff * vlen, temp=vtemp, start=ff)

if P["dust_ring"]:  # ground-hugging ring of dust rolling outward (torus grows in x/y)
    ring = mesh(bpy.ops.mesh.primitive_torus_add, major_radius=1.0, minor_radius=0.25, location=(0, 0, 0.3))
    R = P["dust_ring"]  # final ring radius (BU)
    flow_obj("DustRing", ring, "SMOKE", P["dust_col"], 0.25, 1.0, 0.2, 14, temp=0.0,
             grow=((fr * 0.6, fr * 0.6, fr * 0.8), (R, R, fr)))

if P["dirt_cone"]:  # cone of thrown earth: a cone emitter that shoots up from the crater
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.35, radius2=1.5, depth=1, location=(0, 0, 0.5))
    cone = bpy.context.active_object
    bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    h = P["dirt_cone"]
    # low emission speed: the cone's growing shape lays the dirt column down directly; a fast jet
    # would roll up into a mushroom-shaped vortex ring
    flow_obj("DirtCone", cone, "SMOKE", P["dust_col"], 1.0, 0.8, 1.5, 5, temp=0.0,
             grow=((0.6, 0.6, 0.1), (1.0, 1.0, h)))

# gentle side wind so the smoke drifts instead of rising perfectly straight
bpy.ops.object.effector_add(type="WIND", location=(-sx, 0, sz * 0.5), rotation=(0, math.radians(90), 0))
wo = bpy.context.active_object; wo.name = "Wind"; wo.field.strength = P["wind"]; wo.field.flow = 0

# ---- debris particles (dark specks / clods), also feed dust trails into the sim ----
em = mesh(bpy.ops.mesh.primitive_uv_sphere_add, segments=16, ring_count=8, radius=fr * 0.5, location=(0, 0, 0.05))
em.name = "DebrisEmitter"
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT")
bpy.ops.object.mode_set(mode="OBJECT")
for v in em.data.vertices: v.select = v.co.z < -0.01
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.delete(type="VERT"); bpy.ops.object.mode_set(mode="OBJECT")
em.scale = (1, 1, 2.2 if A.preset == "shell" else 1.4)  # taller dome -> narrower cone for the shell
em.show_instancer_for_render = False  # hide the emitter mesh, keep its particles
psm = em.modifiers.new("Debris", "PARTICLE_SYSTEM")
pset = em.particle_systems[0].settings
pset.count = P["debris"]; pset.frame_start = 1; pset.frame_end = 3; pset.lifetime = F
em.particle_systems[0].point_cache.frame_end = F
pset.emit_from = "FACE"; pset.use_emit_random = True
pset.normal_factor = P["debris_vel"]; pset.factor_random = P["debris_vel"] * 0.3
pset.object_align_factor = (0, 0, P["debris_vel"] * 0.35)
pset.drag_factor = 0.25; pset.mass = 1.0
pset.use_rotations = True; pset.angular_velocity_mode = "RAND"; pset.angular_velocity_factor = 8
pset.render_type = "OBJECT"; pset.particle_size = P["debris_size"]; pset.size_random = 0.6
clod = mesh(bpy.ops.mesh.primitive_ico_sphere_add, subdivisions=1, radius=1, location=(0, 0, -50))
clod.name = "Clod"; clod.scale = (1, 0.7, 0.55)
cm, nt = node_mat("ClodMat")
b = nt.nodes.new("ShaderNodeBsdfDiffuse"); b.inputs["Color"].default_value = (0.035, 0.028, 0.022, 1)
o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(b.outputs[0], o.inputs["Surface"])
clod.data.materials.append(cm)
pset.instance_object = clod
clod.hide_render = False  # the instance source sits far below camera view

# the debris drags dust trails through the sim (particle-sourced smoke flow on the emitter)
em_m = em.modifiers.new("TrailFlow", "FLUID"); em_m.fluid_type = "FLOW"
efs = em_m.flow_settings
# subframes avoid beaded trails behind fast particles
efs.flow_type = "SMOKE"; efs.flow_behavior = "INFLOW"; efs.subframes = 6; efs.flow_source = "PARTICLES"; efs.particle_system = em.particle_systems[0]
efs.smoke_color = P["dust_col"]; efs.density = P.get("trail_density", 0.35); efs.temperature = 0.0
efs.use_particle_size = True; efs.particle_size = 1.2 if A.preset == "bomb" else 1.5  # in sim cells
# trail velocity: how much of the debris speed is pushed into the gas. High values make the trails
# act as an upward jet that rolls into a mushroom cap (bad for the shell), so the shell keeps it low.
efs.use_initial_velocity = True; efs.velocity_factor = P.get("trail_vel", 0.6)
keys(efs, "use_inflow", [(1, True), (P.get("trail_frames", int(F * 0.45)), False)])

# ---- smoke/fire shader ----
vm, nt = node_mat("ExplosionVolume")
N = nt.nodes; L = nt.links
out = N.new("ShaderNodeOutputMaterial")
pv = N.new("ShaderNodeVolumePrincipled")
a_den = N.new("ShaderNodeAttribute"); a_den.attribute_name = "density"; a_den.attribute_type = "GEOMETRY"
a_fl = N.new("ShaderNodeAttribute"); a_fl.attribute_name = "flame"
a_col = N.new("ShaderNodeAttribute"); a_col.attribute_name = "color"
dmul = N.new("ShaderNodeMath"); dmul.operation = "MULTIPLY"; dmul.inputs[1].default_value = P["dmul"]
L.new(a_den.outputs["Fac"], dmul.inputs[0]); L.new(dmul.outputs[0], pv.inputs["Density"])
L.new(a_col.outputs["Color"], pv.inputs["Color"])
ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
cr.elements[0].position = 0.0; cr.elements[0].color = (0, 0, 0, 1)
cr.elements[1].position = 0.9; cr.elements[1].color = (1.0, 0.55, 0.18, 1)
for pos, col in ((0.12, (0.25, 0.015, 0.0, 1)), (0.35, (0.75, 0.07, 0.005, 1)), (0.65, (1.0, 0.26, 0.02, 1))):
    e = cr.elements.new(pos); e.color = col
L.new(a_fl.outputs["Fac"], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], pv.inputs["Emission Color"])
emul = N.new("ShaderNodeMath"); emul.operation = "MULTIPLY"; emul.inputs[1].default_value = 4.5
L.new(a_fl.outputs["Fac"], emul.inputs[0]); L.new(emul.outputs[0], pv.inputs["Emission Strength"])
pv.inputs["Anisotropy"].default_value = 0.25
pv.inputs["Absorption Color"].default_value = (0.3, 0.26, 0.22, 1)  # dark but not ink-black cores
L.new(pv.outputs[0], out.inputs["Volume"])
dom.data.materials.append(vm)

# ---- initial flash: soft emissive ball, a few frames ----
fl = mesh(bpy.ops.mesh.primitive_uv_sphere_add, segments=32, ring_count=16, radius=1, location=(0, 0, P["fire_r"] * 0.7))
fl.name = "Flash"; bpy.ops.object.shade_smooth()
fm, nt = node_mat("FlashMat")
N = nt.nodes; L = nt.links
lw = N.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.8
inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1.0
L.new(lw.outputs["Facing"], inv.inputs[1])
pw = N.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 3.5
L.new(inv.outputs[0], pw.inputs[0])
em_s = N.new("ShaderNodeEmission"); em_s.inputs["Color"].default_value = (1.0, 0.82, 0.55, 1); em_s.inputs["Strength"].default_value = 40
tr = N.new("ShaderNodeBsdfTransparent")
mix = N.new("ShaderNodeMixShader")
L.new(pw.outputs[0], mix.inputs["Fac"]); L.new(tr.outputs[0], mix.inputs[1]); L.new(em_s.outputs[0], mix.inputs[2])
o = N.new("ShaderNodeOutputMaterial"); L.new(mix.outputs[0], o.inputs["Surface"])
try: fm.surface_render_method = "BLENDED"
except Exception: fm.blend_method = "BLEND"
fl.data.materials.append(fm)
r0, nf = P["flash_r"], P["flash_frames"]
keys(fl, "scale", [(1, (r0 * 0.6,) * 3), (2, (r0,) * 3), (nf, (r0 * 1.15,) * 3), (nf + 1, (0.0001,) * 3)], "LINEAR")
keys(fl, "hide_render", [(1, False), (nf + 1, True)])

# ---- lights: cool key from above, warm fire light inside the fireball (decays) ----
sun = bpy.data.lights.new("Sun", "SUN"); sun.energy = 5.0; sun.color = (1.0, 0.96, 0.9); sun.angle = 0.2
so = bpy.data.objects.new("Sun", sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(30))
fl_l = bpy.data.lights.new("FireLight", "POINT"); fl_l.color = (1.0, 0.45, 0.15); fl_l.shadow_soft_size = fr
flo = bpy.data.objects.new("FireLight", fl_l); sc.collection.objects.link(flo)
flo.location = (0, -fr * 0.5, fr * 1.5)
Pw = P["light_power"]
le = P.get("light_end", 15)  # light fully off at ff*le
seq = [(1, Pw), (ff + 1, Pw * 0.6), (ff * le * 4 // 15 + 1, Pw * 0.12), (ff * le * 10 // 15 + 2, Pw * 0.02), (ff * le + 3, 0.0)]
keys(fl_l, "energy", seq, "BEZIER")
keys(flo, "location", [(1, (0, -fr * 0.5, fr * 1.2)), (int(F * 0.3), (0, -fr * 0.5, sz * 0.35))], "BEZIER")
world = bpy.data.worlds.new("W"); sc.world = world
try: world.use_nodes = True
except Exception: pass
bg = world.node_tree.nodes.get("Background")
if bg: bg.inputs["Color"].default_value = (0.35, 0.38, 0.42, 1); bg.inputs["Strength"].default_value = 1.4

# ---- camera: slight low angle, ground point near the bottom of frame ----
cam_d = bpy.data.cameras.new("Cam"); cam_d.lens = 24; cam_d.sensor_width = 36; cam_d.sensor_fit = "HORIZONTAL"
cam = bpy.data.objects.new("Cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam
GROUND_ROW, TOP_ROW = 625, 40  # ground point pixel row; domain top must project at/below TOP_ROW
vh = math.atan(cam_d.sensor_width / 2 * 720 / 1280 / cam_d.lens)  # half vertical fov
ch = 0.06 * sz  # camera height: slightly low angle
top = sz - 0.3  # domain top (BU)
D = sz * 0.5
while True:  # move back until the whole domain height fits between TOP_ROW and GROUND_ROW
    pitch = math.atan((GROUND_ROW - 360) / 360 * math.tan(vh)) - math.atan(ch / D)
    top_row = 360 - math.tan(math.atan((top - ch) / D) - pitch) / math.tan(vh) * 360
    if top_row >= TOP_ROW: break
    D += 0.1
cam.location = (0, -D, ch)
cam.rotation_euler = (math.radians(90) + pitch, 0, 0)
bpy.context.view_layer.update()
g = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
ground_px = [round(g.x * 1280, 1), round((1 - g.y) * 720, 1)]

# ---- render engine ----
if A.engine == "eevee":
    sc.render.engine = "BLENDER_EEVEE"
    ee = sc.eevee
    ee.taa_render_samples = 32
    ee.volumetric_tile_size = "2"; ee.volumetric_samples = 96
    ee.volumetric_start = 0.5; ee.volumetric_end = D + sy
    ee.use_volumetric_shadows = True; ee.volumetric_shadow_samples = 16
    ee.volumetric_ray_depth = 8
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.35
else:
    sc.render.engine = "CYCLES"
    cy = sc.cycles; cy.samples = 48; cy.use_denoising = True; cy.device = "GPU"
    cy.volume_bounces = 1; cy.max_bounces = 3
    try:
        pr = bpy.context.preferences.addons["cycles"].preferences
        pr.compute_device_type = "METAL"; pr.get_devices()
        for d in pr.devices: d.use = True
    except Exception as e: print("GPU setup failed", e)

meta = dict(preset=A.preset, frames=F, res=res, ground_px=ground_px, m_per_bu=P["m_per_bu"],
            cam=dict(loc=list(cam.location), rot=list(cam.rotation_euler), lens=cam_d.lens),
            domain_size_bu=P["size"])
json.dump(meta, open(os.path.join(A.out, "meta.json"), "w"), indent=1)
print("META", meta)

blend = os.path.join(A.cache, f"{A.preset}.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend)

def override():
    return dict(object=dom, active_object=dom, selected_objects=[dom], scene=sc)

if not A.no_bake:
    t0 = time.time()
    sc.frame_set(1)
    bpy.ops.ptcache.bake_all(bake=True)
    t1 = time.time(); print(f"PARTICLES baked in {t1 - t0:.1f}s")
    bpy.context.view_layer.objects.active = dom; dom.select_set(True)
    with bpy.context.temp_override(**override()):
        r = bpy.ops.fluid.bake_all()
    print("BAKE result", r, f"FLUID baked in {time.time() - t1:.1f}s")
    bpy.ops.wm.save_as_mainfile(filepath=blend)

if A.render:
    t0 = time.time()
    frames = [int(x) for x in A.test_frames.split(",")] if A.test_frames else list(range(1, F + 1))
    for f in frames:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(A.out, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
    print(f"RENDER {len(frames)} frames in {time.time() - t0:.1f}s")
