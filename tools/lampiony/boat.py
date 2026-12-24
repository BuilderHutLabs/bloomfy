# A clinker-built wooden rowboat for the lantern scene, exported as glTF with ambient occlusion
# baked into vertex colours (the page lights it with the lantern itself).
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python tools/lampiony/boat.py -- [out.glb]
# Without an argument it writes docs/boat.glb in the repo.
import bpy, bmesh, math, sys, pathlib
from mathutils import Vector

_a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = _a[0] if _a else str(pathlib.Path(__file__).resolve().parent.parent.parent / 'docs' / 'boat.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
COLL = scene.collection
L = 3.3
# u runs from the transom (0) to the bow (1)
def width(u):
    if u < .45:
        return .40 + .22 * math.sin(math.pi / 2 * u / .45) ** .8
    return .62 * max(0.0, math.cos(math.pi / 2 * (u - .45) / .55)) ** .9 + .004

def top(u):
    # the sheer: lowest amidships, a little higher at the transom, sweeping up to the bow
    if u < .45:
        return .42 + .10 * (1 - u / .45) ** 2
    return .42 + .21 * ((u - .45) / .55) ** 2.2

def keel(u):
    # flat run aft, the forefoot curving up into the stem
    if u > .5:
        return -.10 + .36 * ((u - .5) / .5) ** 3.2
    return -.10 + .12 * ((.5 - u) / .5) ** 2

def hull_point(u, s):
    # s in [-1, 1] across the hull, |s| = 1 at the gunwale
    x = (u - .5) * L
    return Vector((x, width(u) * s, keel(u) + (top(u) - keel(u)) * abs(s) ** 1.7))

def half_width_at(u, z, inset=.022):
    # inside half-width of the hull at height z (0 where z is below the bottom)
    k, t = keel(u), top(u)
    if z <= k:
        return 0.0
    s = min(1.0, ((z - k) / (t - k)) ** (1 / 1.7))
    return max(0.0, width(u) * s - inset)

def fit(x0, x1, z, inset=.022):
    # the widest a flat piece between x0 and x1 at height z can be without leaving the hull
    return min(half_width_at(x / L + .5, z, inset) for x in [x0 + (x1 - x0) * k / 12 for k in range(13)])

def mat(name, color, rough=.7):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough
    return m

PAINT = [mat('paint_dark', (.030, .095, .105), .35), mat('paint_red', (.36, .045, .055), .35), mat('paint_cream', (.60, .53, .40), .35)]
INNER = mat('wood_inner', (.40, .24, .13), .4)
TRIM = mat('wood_trim', (.36, .21, .11), .35)
OAR = mat('wood_oar', (.55, .38, .20), .45)
ROPE = mat('rope', (.45, .38, .26), .9)
BLANKET = mat('cloth_blanket', (.34, .05, .07), .95)
ROSE = mat('cloth_rose', (.46, .025, .05), .6)
LEAF = mat('cloth_leaf', (.035, .09, .03), .7)
PAPER = mat('cloth_paper', (.62, .50, .36), .9)

def link(ob, m):
    for c in ob.users_collection:
        c.objects.unlink(ob)
    COLL.objects.link(ob); ob.data.materials.append(m); return ob

# strakes: overlapping planks, each lower edge lapped outside the one below
NU = 60
bands = [(.0, .30), (.26, .50), (.46, .66), (.62, .80), (.76, .91), (.87, 1.0)]
for side in (-1, 1):
    for bi, (s0, s1) in enumerate(bands):
        bm = bmesh.new(); rows = []
        for i in range(NU + 1):
            u = i / NU
            row = []
            for j in range(5):
                s = s0 + (s1 - s0) * j / 4
                p = hull_point(u, s * side)
                lap = .012 * (1 - j / 4)           # the lower edge stands a little proud
                n = Vector((0, side * math.cos(.6), -.4)).normalized()
                row.append(bm.verts.new(p + n * lap))
            rows.append(row)
        for i in range(NU):
            for j in range(4):
                f = (rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1])
                bm.faces.new(f if side > 0 else f[::-1])
        me = bpy.data.meshes.new('strake'); bm.to_mesh(me); bm.free()
        for poly in me.polygons:
            poly.use_smooth = True
        ob = bpy.data.objects.new('strake', me)
        sol = ob.modifiers.new('s', 'SOLIDIFY'); sol.thickness = .018; sol.offset = -1; sol.material_offset = 1
        paint = PAINT[0] if bi < 4 else PAINT[1] if bi == 4 else PAINT[2]
        link(ob, INNER); ob.data.materials.append(paint)

def tube(points, r, m, res=6):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for k, p in enumerate(points):
        sp.points[k].co = (*p, 1)
    ob = bpy.data.objects.new('tube', cu); COLL.objects.link(ob); ob.data.materials.append(m)
    return ob

# the transom: a flat stern board closing the planking, cream with a dark rim
sec = [hull_point(0, k / 12) for k in range(-12, 13)]
bm = bmesh.new()
f = bm.faces.new([bm.verts.new(p + Vector((-.004, 0, 0))) for p in sec])
ext = bmesh.ops.extrude_face_region(bm, geom=[f])
bmesh.ops.translate(bm, vec=(.03, 0, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('transom'); bm.to_mesh(me); bm.free()
link(bpy.data.objects.new('transom', me), PAINT[2])
tube([p + Vector((-.012, 0, 0)) for p in sec], .016, TRIM)
# gunwales and an inner rubbing strake
for side in (-1, 1):
    tube([hull_point(i / 60, side) + Vector((0, 0, .015)) for i in range(61)], .028, TRIM)
    tube([hull_point(i / 60, side * .93) + Vector((0, -side * .02, 0)) for i in range(3, 55)], .016, TRIM)
# keel, and the stem rising out of the forefoot above the sheer
tube([hull_point(i / 60, 0) - Vector((0, 0, .02)) for i in range(61)], .03, TRIM)
tube([Vector((L / 2 + .012, 0, keel(1) - .02 + (top(1) + .07 - keel(1)) * k / 6)) for k in range(7)], .032, TRIM)
# breasthook at the bow and quarter knees at the transom, tying the gunwales together
for x0, x1, z in ((L / 2 - .34, L / 2 - .05, top(.96) - .02), (-L / 2 + .03, -L / 2 + .2, top(.02) - .03)):
    w = fit(x0, x1, z, .01)
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, 0, z))
    o = bpy.context.object; o.scale = (x1 - x0, 2 * w, .03); link(o, TRIM)
# ribs inside
for k in range(1, 13):
    u = .05 + .86 * k / 13
    pts = [hull_point(u, s / 10 * .965) + Vector((0, 0, .012)) for s in range(-10, 11)]
    tube(pts, .013, INNER)
# floor boards, each cut to the hull
for k in (-2, -1, 0, 1, 2):
    y = k * .085; z = keel(.5) + .11
    xs = [x for x in [(-L / 2) + L * i / 200 for i in range(201)] if half_width_at(x / L + .5, z, .03) > abs(y) + .04]
    if len(xs) < 30:
        continue
    x0, x1 = min(xs), max(xs)
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, y, z))
    o = bpy.context.object; o.scale = (x1 - x0, .075, .02); link(o, INNER)
# thwarts: two amidships, a stern seat and a small bow seat, all cut to the hull at their height
for x, d, z in ((-.55, .24, .26), (.55, .24, .26), (-1.2, .42, .32), (1.05, .2, .36)):
    w = fit(x - d / 2, x + d / 2, z)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, z))
    o = bpy.context.object; o.scale = (d, 2 * w, .035); link(o, TRIM)
    # a knee under each end, tucked inside the planking below the seat
    for side in (-1, 1):
        wk = fit(x - .03, x + .03, z - .13, .03)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, side * (wk - .02), z - .07))
        o = bpy.context.object; o.scale = (.05, .04, .12); link(o, TRIM)
def cylinder_between(a, b, r, m, verts=8):
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return link(o, m)
# rowlocks on the gunwales amidships
for side in (-1, 1):
    lock = hull_point(.5, side) + Vector((0, 0, .055))
    bpy.ops.mesh.primitive_torus_add(major_radius=.034, minor_radius=.008, location=lock, rotation=(0, math.radians(90), math.radians(90)))
    link(bpy.context.object, TRIM)
    cylinder_between(lock - Vector((0, 0, .07)), lock - Vector((0, 0, .015)), .008, TRIM)
# the oars shipped: laid along the seats, wholly inside the boat
for side in (-1, 1):
    a = Vector((.92, side * .2, .3)); b = Vector((-.95, side * .27, .43))
    cylinder_between(a, b, .019, OAR)
    cylinder_between(a, a + (a - b).normalized() * .16, .024, OAR)                   # grip
    d = (b - a).normalized()
    bpy.ops.mesh.primitive_cube_add(size=1, location=b + d * .22)
    blade = bpy.context.object; blade.scale = (.44, .13, .014)
    blade.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
    bev = blade.modifiers.new('b', 'BEVEL'); bev.width = .02; bev.segments = 2
    link(blade, OAR)
# a folded blanket on the stern seat, inside the hull
w = fit(-1.38, -1.0, .37, .05)
bpy.ops.mesh.primitive_cube_add(size=1, location=(-1.19, 0, .37))
bl = bpy.context.object; bl.scale = (.36, min(.62, 2 * w), .06)
bev = bl.modifiers.new('b', 'BEVEL'); bev.width = .025; bev.segments = 3
link(bl, BLANKET)
# a small bouquet of roses in paper, lying on the bow seat
bx, bz = 1.05, .39
bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=.085, radius2=.012, depth=.36, location=(bx - .02, 0, bz + .02), rotation=(0, math.radians(90), 0))
cone_ = bpy.context.object; cone_.scale = (1, 1, 1); link(cone_, PAPER)
rnd = __import__('random').Random(4)
for k in range(7):
    a = k * .9; r = 0 if k == 0 else .045
    loc = Vector((bx + .17 + rnd.uniform(-.015, .02), math.cos(a) * r, bz + .03 + math.sin(a) * r * .7))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.034, location=loc)
    o = bpy.context.object; o.scale = (.85, 1, 1)
    tex = bpy.data.textures.get('petals') or bpy.data.textures.new('petals', 'CLOUDS'); tex.noise_scale = .02
    mod = o.modifiers.new('d', 'DISPLACE'); mod.texture = tex; mod.strength = .012
    link(o, ROSE)
for k in range(5):
    a = k * 1.3
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=4, radius=.03, location=(bx + .12, math.cos(a) * .07, bz + .03 + math.sin(a) * .05))
    o = bpy.context.object; o.scale = (1.6, .5, .25); o.rotation_euler = (a, 0, 0); link(o, LEAF)
# a coil of rope on the floor in the bow
for k in range(3):
    bpy.ops.mesh.primitive_torus_add(major_radius=.07 - k * .01, minor_radius=.010, location=(1.16, 0, keel(.85) + .12 + k * .02))
    link(bpy.context.object, ROPE)

# convert curves, apply modifiers, join into one mesh
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = scene.objects[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
boat = bpy.context.object; boat.name = 'boat'

# bake ambient occlusion into a colour attribute
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
except Exception:
    prefs.compute_device_type = 'CUDA'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type != 'CPU'
scene.cycles.device = 'CPU'; scene.cycles.samples = 48
attr = boat.data.color_attributes.new('ao', 'BYTE_COLOR', 'POINT')
boat.data.color_attributes.active_color = attr
scene.render.bake.target = 'VERTEX_COLORS'
bpy.ops.object.select_all(action='DESELECT'); boat.select_set(True); bpy.context.view_layer.objects.active = boat
bpy.ops.object.bake(type='AO')
print('faces', len(boat.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False)
print('DONE', OUT)
