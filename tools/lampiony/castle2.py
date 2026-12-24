# Far plan for the lantern scene, detailed version: a castle on a rocky wooded hill across the lake,
# a lakeside village with lit windows, a lamp-lit path, forested shores, ground mist and mountains
# under a physical dusk/night sky. Rendered as a cropped equirectangular panorama from the viewer.
#
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python tools/lampiony/castle2.py -- <dusk|night> <scenery|sky|full> <out.png> [scale] [samples]
# Normally driven by render_scenery2.sh (sky: scale 0.25, 16 samples; scenery: 0.85, 40), then pack.py.
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix, noise

argv = sys.argv[sys.argv.index('--') + 1:]
MODE, PASS, OUT = argv[0], argv[1], argv[2]
SCALE = float(argv[3]) if len(argv) > 3 else 1.0
SAMPLES = int(argv[4]) if len(argv) > 4 else 64
NIGHT = MODE == 'night'
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
except Exception:
    prefs.compute_device_type = 'CUDA'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type != 'CPU'
cy = scene.cycles
cy.device = 'GPU'; cy.samples = SAMPLES; cy.use_denoising = True
cy.max_bounces = 4; cy.volume_bounces = 0; cy.volume_step_rate = 4; cy.volume_max_steps = 256
scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'
scene.view_settings.exposure = -0.2 if NIGHT else 0.0

# ---------- sky ----------
world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True
wn = world.node_tree.nodes; wl = world.node_tree.links; wn.clear()
sky = wn.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'
sky.sun_elevation = math.radians(-9.5 if NIGHT else -.35); sky.sun_rotation = math.radians(-28)
sky.sun_disc = False; sky.altitude = 300
sky.air_density = 1.0; sky.aerosol_density = 1.0 if NIGHT else 2.2; sky.ozone_density = 1.0
gain = wn.new('ShaderNodeMixRGB'); gain.blend_type = 'MULTIPLY'; gain.inputs[0].default_value = 1
gain.inputs[2].default_value = (3, 3, 3, 1) if NIGHT else (1, 1, 1, 1)
floor = wn.new('ShaderNodeRGB'); floor.outputs[0].default_value = (.0035, .005, .0125, 1) if NIGHT else (.002, .002, .004, 1)
add = wn.new('ShaderNodeMixRGB'); add.blend_type = 'ADD'; add.inputs[0].default_value = 1
bg = wn.new('ShaderNodeBackground'); out = wn.new('ShaderNodeOutputWorld')
wl.new(sky.outputs[0], gain.inputs[1]); wl.new(gain.outputs[0], add.inputs[1]); wl.new(floor.outputs[0], add.inputs[2])
wl.new(add.outputs[0], bg.inputs['Color']); wl.new(bg.outputs[0], out.inputs[0])

HAZE = (.010, .012, .026) if NIGHT else (.30, .16, .20)

# ---------- materials ----------
def nodes(m):
    return m.node_tree.nodes, m.node_tree.links

def haze(m, shader_socket, near, far, top):
    n, l = nodes(m)
    cam = n.new('ShaderNodeCameraData')
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = near; mr.inputs['From Max'].default_value = far
    mr.inputs['To Max'].default_value = top
    l.new(cam.outputs['View Distance'], mr.inputs['Value'])
    em = n.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*HAZE, 1)
    mx = n.new('ShaderNodeMixShader')
    l.new(mr.outputs['Result'], mx.inputs[0]); l.new(shader_socket, mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n['Material Output'].inputs['Surface'])

def wallvec(m, sx=1.0, sz=1.0):
    # brick-friendly coordinates on vertical walls: (x + y, z)
    n, l = nodes(m)
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], sep.inputs[0])
    addxy = n.new('ShaderNodeMath'); addxy.operation = 'ADD'; l.new(sep.outputs['X'], addxy.inputs[0]); l.new(sep.outputs['Y'], addxy.inputs[1])
    comb = n.new('ShaderNodeCombineXYZ'); l.new(addxy.outputs[0], comb.inputs['X']); l.new(sep.outputs['Z'], comb.inputs['Y'])
    return comb.outputs[0], sep

def stone(name, base, block=(1.1, .45), rough=.88, near=300, far=2600, top=.55):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = nodes(m); p = n['Principled BSDF']
    vec, sep = wallvec(m)
    brick = n.new('ShaderNodeTexBrick')
    brick.inputs['Scale'].default_value = 1.0; brick.inputs['Brick Width'].default_value = block[0]; brick.inputs['Row Height'].default_value = block[1]
    brick.inputs['Mortar Size'].default_value = .03
    brick.inputs['Color1'].default_value = (*base, 1)
    brick.inputs['Color2'].default_value = (base[0] * .78, base[1] * .76, base[2] * .74, 1)
    brick.inputs['Mortar'].default_value = (base[0] * .45, base[1] * .45, base[2] * .45, 1)
    l.new(vec, brick.inputs['Vector'])
    # weathering: darker streaks running down, darker near the ground
    streak = n.new('ShaderNodeTexNoise'); streak.inputs['Scale'].default_value = .6; streak.inputs['Detail'].default_value = 6
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3, 3, .25)
    geo = n.new('ShaderNodeNewGeometry'); l.new(geo.outputs['Position'], mp.inputs['Vector']); l.new(mp.outputs[0], streak.inputs['Vector'])
    dirt = n.new('ShaderNodeMixRGB'); dirt.blend_type = 'MULTIPLY'
    ramp = n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .35; ramp.color_ramp.elements[0].color = (.55, .55, .55, 1)
    ramp.color_ramp.elements[1].position = .7; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    l.new(streak.outputs['Fac'], ramp.inputs['Fac'])
    l.new(brick.outputs['Color'], dirt.inputs[1]); l.new(ramp.outputs['Color'], dirt.inputs[2]); dirt.inputs[0].default_value = 1
    l.new(dirt.outputs[0], p.inputs['Base Color'])
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .4
    l.new(brick.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough
    haze(m, p.outputs[0], near, far, top)
    return m

def plain(name, color, rough=.9, near=300, far=2600, top=.55, noise_scale=0, spec=.5, random_tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = nodes(m); p = n['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = spec
    src = None
    if random_tint:
        info = n.new('ShaderNodeObjectInfo'); ramp = n.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*random_tint[0], 1); ramp.color_ramp.elements[1].color = (*random_tint[1], 1)
        l.new(info.outputs['Random'], ramp.inputs['Fac']); src = ramp.outputs['Color']
    if noise_scale:
        tex = n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = noise_scale; tex.inputs['Detail'].default_value = 8
        mix = n.new('ShaderNodeMixRGB'); mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = .6
        if src:
            l.new(src, mix.inputs[1])
        else:
            mix.inputs[1].default_value = (*color, 1)
        l.new(tex.outputs['Color'], mix.inputs[2]); src = mix.outputs[0]
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .5
        l.new(tex.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    if src:
        l.new(src, p.inputs['Base Color'])
    haze(m, p.outputs[0], near, far, top)
    return m

def glow(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = nodes(m); n.remove(n['Principled BSDF'])
    e = n.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*color, 1); e.inputs['Strength'].default_value = strength
    l.new(e.outputs[0], n['Material Output'].inputs['Surface'])
    return m

STONE = stone('stone', (.47, .42, .36))
STONE_LIGHT = stone('trim', (.62, .57, .50), block=(.8, .5))
SLATE = stone('slate', (.07, .085, .11), block=(.35, .22), rough=.38)
COPPER = stone('copper', (.06, .14, .12), block=(.35, .22), rough=.45)
FLAG = plain('flag', (.36, .025, .07), .7)
GOLD = plain('gold', (.6, .42, .12), .3)
GLASS_DARK = plain('glass', (.006, .006, .008), .15)
WINDOW = glow('window', (1.0, .55, .22), 16 if NIGHT else 9)
LAMP = glow('lamp', (1.0, .62, .30), 60 if NIGHT else 30)
PLASTER = plain('plaster', (.26, .23, .19), .9, near=150, far=2200, top=.6, noise_scale=.4)
TIMBER = plain('timber', (.10, .06, .04), .8, near=150, far=2200, top=.6)
TILES = stone('tiles', (.24, .09, .06), block=(.3, .18), rough=.7, near=150, far=2200, top=.6)
GROUND = plain('ground', (.025, .038, .022), .95, near=150, far=2200, top=.72, noise_scale=420)
ROCK = plain('rock', (.22, .20, .18), .9, near=150, far=2400, top=.6, noise_scale=.6)
CONIFER = plain('conifer', (.02, .04, .025), .9, near=150, far=2200, top=.72, random_tint=((.010, .024, .014), (.030, .050, .028)))
LEAFY = plain('leafy', (.04, .05, .025), .9, near=150, far=2200, top=.72, random_tint=((.025, .035, .015), (.06, .065, .03)))
TRUNK = plain('trunk', (.05, .035, .025), .9)
BLOSSOM = plain('blossom', (.74, .44, .54), .8, near=150, far=2200, top=.6, noise_scale=14, random_tint=((.60, .30, .42), (.86, .56, .64)))
_bp = BLOSSOM.node_tree.nodes['Principled BSDF']
_bp.inputs['Emission Color'].default_value = (.95, .55, .70, 1); _bp.inputs['Emission Strength'].default_value = .0025 if NIGHT else 0.0

def mountain_mat():
    m = bpy.data.materials.new('mountain'); m.use_nodes = True
    n, l = nodes(m); p = n['Principled BSDF']; p.inputs['Roughness'].default_value = .9
    tex = n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = .012; tex.inputs['Detail'].default_value = 10
    ramp = n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (.09, .085, .085, 1); ramp.color_ramp.elements[1].color = (.20, .18, .17, 1)
    l.new(tex.outputs['Fac'], ramp.inputs['Fac'])
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], sep.inputs[0])
    # snow on the tops, kept off steep faces
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 560; mr.inputs['From Max'].default_value = 720
    l.new(sep.outputs['Z'], mr.inputs['Value'])
    nz = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Normal'], nz.inputs[0])
    flat = n.new('ShaderNodeMapRange'); flat.inputs['From Min'].default_value = .55; flat.inputs['From Max'].default_value = .8
    l.new(nz.outputs['Z'], flat.inputs['Value'])
    snowk = n.new('ShaderNodeMath'); snowk.operation = 'MULTIPLY'; l.new(mr.outputs['Result'], snowk.inputs[0]); l.new(flat.outputs['Result'], snowk.inputs[1])
    mix = n.new('ShaderNodeMixRGB'); l.new(snowk.outputs[0], mix.inputs[0]); l.new(ramp.outputs['Color'], mix.inputs[1]); mix.inputs[2].default_value = (.8, .82, .88, 1)
    l.new(mix.outputs[0], p.inputs['Base Color'])
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .6; l.new(tex.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    haze(m, p.outputs[0], 900, 7500, .86)
    return m
MOUNTAIN = mountain_mat()

# ---------- helpers ----------
COLL = scene.collection
def link(ob, mat=None, coll=None):
    for c in ob.users_collection:
        c.objects.unlink(ob)
    (coll or COLL).objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    return ob

def cube(loc, size, mat, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot))
    ob = bpy.context.object; ob.scale = size; return link(ob, mat)

def cyl(loc, r, h, mat, verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc)
    return link(bpy.context.object, mat)

def cone(loc, r1, h, mat, verts=32, r2=0):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=h, location=loc)
    return link(bpy.context.object, mat)

def prism(cx, cy, z, w, d, h, mat, rot=0):
    # gable roof along x
    me = bpy.data.meshes.new('roof'); bm = bmesh.new()
    v = [bm.verts.new(p) for p in [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, 0, h), (w / 2, 0, h)]]
    for f in [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]:
        bm.faces.new([v[i] for i in f])
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('roof', me); ob.location = (cx, cy, z); ob.rotation_euler.z = rot
    return link(ob, mat)

def grid(name, x0, x1, y0, y1, nx, ny, hf, mat):
    bm = bmesh.new()
    verts = [[bm.verts.new((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0)) for i in range(nx + 1)] for j in range(ny + 1)]
    for row in verts:
        for v in row:
            v.co.z = hf(v.co.x, v.co.y)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me); return link(ob, mat)

lights = []
def point(loc, power, color=(1.0, .6, .3), radius=.3):
    ld = bpy.data.lights.new('p', 'POINT'); ld.energy = power; ld.color = color; ld.shadow_soft_size = radius
    ob = bpy.data.objects.new('p', ld); ob.location = loc; COLL.objects.link(ob); lights.append(ob)

# ---------- terrain ----------
CASTLE = Vector((-60, 440))
def hill(x, y):
    d2 = (x - CASTLE.x) ** 2 + (y - CASTLE.y) ** 2
    craggy = 1 + .18 * noise.noise(Vector((x * .03, y * .03, 9.1)))
    return 80 * math.exp(-d2 / (2 * 92 ** 2)) * craggy

def shore_base(x, y):
    t = max(0.0, y - 150)
    base = t * .045 + 18 * (noise.noise(Vector((x * .004, y * .004, 1.3))) + .5) * min(1, t / 60)
    rough = 4 * noise.noise(Vector((x * .03, y * .03, 4.2))) * min(1, t / 40)
    return max(-.5, base + rough + hill(x, y) * min(1, t / 80))

# ---------- a waterfall off a rocky crag, and the stream it feeds down to the lake ----------
WF = Vector((25, 405))           # foot of the falls; the lip is a few metres behind and CRAG_H above
CRAG_H = 46.0
def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a))); return t * t * (3 - 2 * t)
def crag(x, y):
    side = math.exp(-((x - WF.x) / (42 if x > WF.x else 26)) ** 2)
    rise = sstep(WF.y - 2, WF.y + 5, y) * math.exp(-max(0.0, y - WF.y - 160) / 220)
    rocky = 1 + .28 * noise.noise(Vector((x * .05, y * .05, 2.7))) + .08 * noise.noise(Vector((x * .3, y * .3, 5.1)))
    return CRAG_H * side * rise * rocky
def raw_height(x, y):
    return shore_base(x, y) + crag(x, y)
# the stream: from the plateau over the lip, then from the plunge pool down to the lake
UPPER = [Vector((WF.x + 6, WF.y + 70)), Vector((WF.x - 3, WF.y + 32)), Vector((WF.x, WF.y + 5))]
LOWER = [Vector((WF.x, WF.y - 9)), Vector((19, 352)), Vector((7, 305)), Vector((13, 266)),
         Vector((8, 236)), Vector((2, 200)), Vector((-2, 168)), Vector((-4, 138))]
def profile(path, drop_end):
    # water level along a path: never rising downstream, sitting a little below the banks
    pts, acc = [], 0.0
    for a, b in zip(path, path[1:]):
        L = (b - a).length
        for k in range(int(L / 2)):
            pts.append((acc + k * 2, a.lerp(b, k * 2 / L)))
        acc += L
    pts.append((acc, path[-1]))
    lv, out = 1e9, []
    for s, p in pts:
        lv = min(lv, raw_height(p.x, p.y) - .9); out.append((s, lv))
    out[-1] = (out[-1][0], min(out[-1][1], drop_end))
    return out, acc
def nearest(path, x, y):
    best, acc, q = (1e9, 0.0), 0.0, Vector((x, y))
    for a, b in zip(path, path[1:]):
        d = b - a; L = d.length; t = max(0.0, min(1.0, (q - a).dot(d) / (L * L)))
        dist = (q - (a + d * t)).length
        if dist < best[0]:
            best = (dist, acc + t * L)
        acc += L
    return best
def level(prof, s):
    pts = prof[0]
    for (s0, z0), (s1, z1) in zip(pts, pts[1:]):
        if s <= s1:
            return z0 + (z1 - z0) * (s - s0) / max(1e-6, s1 - s0)
    return pts[-1][1]
UP_PROF = profile(UPPER, 1e9)
LOW_PROF = profile(LOWER, -.6)
POOL = Vector((WF.x, WF.y - 9)); POOL_Z = level(LOW_PROF, 0)
def channel(h, path, prof, x, y, half):
    d, s = nearest(path, x, y)
    if d > half * 4:
        return h
    bed = level(prof, s) - .6 + 1.4 * (d / half) ** 2
    return min(h, bed)
def shore_height(x, y):
    h = raw_height(x, y)
    if -60 < x < 130 and 130 < y < 560:
        h = channel(h, UPPER, UP_PROF, x, y, 3.0)
        h = channel(h, LOWER, LOW_PROF, x, y, 3.4)
        pd = (Vector((x, y)) - POOL).length
        if pd < 22:
            h = min(h, POOL_Z - 1.2 + 2.2 * (pd / 9) ** 2)
    return h

# a fine patch carries the crag and the stream; the coarse shore under it is pushed down out of sight
PATCH = (-25, 110, 140, 540)
def coarse(x, y):
    inside = sstep(PATCH[0], PATCH[0] + 25, x) * sstep(PATCH[1], PATCH[1] - 25, x) * sstep(PATCH[2], PATCH[2] + 20, y) * sstep(PATCH[3], PATCH[3] - 25, y)
    return shore_height(x, y) - 12 * inside

def ground_rock():
    # grass on the gentle ground, rock on the steep crag
    m = bpy.data.materials.new('groundrock'); m.use_nodes = True
    n, l = nodes(m); p = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Normal'], sep.inputs[0])
    steep = n.new('ShaderNodeMapRange'); steep.inputs['From Min'].default_value = .82; steep.inputs['From Max'].default_value = .6
    l.new(sep.outputs['Z'], steep.inputs['Value'])
    tex = n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 30; tex.inputs['Detail'].default_value = 10
    rock = n.new('ShaderNodeMixRGB'); rock.blend_type = 'MULTIPLY'; rock.inputs[0].default_value = .7
    rock.inputs[1].default_value = (.20, .19, .18, 1); l.new(tex.outputs['Color'], rock.inputs[2])
    mix = n.new('ShaderNodeMixRGB'); mix.inputs[1].default_value = (.025, .038, .022, 1)
    l.new(steep.outputs['Result'], mix.inputs[0]); l.new(rock.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .92
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .7
    l.new(tex.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    haze(m, p.outputs[0], 150, 2200, .72)
    return m

grid('shore', -2600, 2600, 150, 1700, 340, 170, coarse, GROUND)
grid('crag', PATCH[0], PATCH[1], PATCH[2], PATCH[3], 190, 340, shore_height, ground_rock())

def mountain_height(x, y):
    # domain-warped ridged noise, rising with distance, falling to the plain at its near edge
    wx = x + 400 * noise.noise(Vector((x * .0004, y * .0004, 3.3)))
    wy = y + 400 * noise.noise(Vector((x * .0004, y * .0004, 5.5)))
    ridge, a, f = 0, 1.0, 1.0
    for k in range(7):
        ridge += a * (1 - abs(noise.noise(Vector((wx * .0006 * f, wy * .0006 * f, 7.7 + k))))) ** 2
        a *= .5; f *= 2.05
    t = min(1, max(0, (y - 1700) / 2600))
    edge = min(1, max(0, (y - 1500) / 900)) ** 1.5
    return max(0, 80 + 1050 * ridge / 1.6 * (.4 + .6 * t)) * edge

grid('mountains', -9000, 9000, 1500, 5200, 520, 160, mountain_height, MOUNTAIN)

# ---------- mist lying in the valleys between the ridges ----------
# Soft sheets of light haze, one between each pair of ridges, so every range stands out from the next.
def valley_mist(y, base, height, strength, seed):
    m = bpy.data.materials.new('valleymist'); m.use_nodes = True
    n, l = nodes(m); n.remove(n['Principled BSDF'])
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (14, 2.2, 1); mp.inputs['Location'].default_value = (seed, seed * .7, 0)
    l.new(tc.outputs['Generated'], mp.inputs['Vector'])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 6; nz.inputs['Roughness'].default_value = .55
    l.new(mp.outputs[0], nz.inputs['Vector'])
    wisps = n.new('ShaderNodeMapRange'); wisps.inputs['From Min'].default_value = .30; wisps.inputs['From Max'].default_value = .66
    l.new(nz.outputs['Fac'], wisps.inputs['Value'])
    # thickest at the valley floor, thinning upwards; softened towards the far left and right
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], sep.inputs[0])
    up = n.new('ShaderNodeMapRange'); up.inputs['From Min'].default_value = 0; up.inputs['From Max'].default_value = 1
    up.inputs['To Min'].default_value = 1; up.inputs['To Max'].default_value = 0; up.interpolation_type = 'SMOOTHSTEP'
    l.new(sep.outputs['Z'], up.inputs['Value'])
    m1 = n.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; l.new(wisps.outputs['Result'], m1.inputs[0]); l.new(up.outputs['Result'], m1.inputs[1])
    m2 = n.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = strength; l.new(m1.outputs[0], m2.inputs[0])
    tr = n.new('ShaderNodeBsdfTransparent'); em = n.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = ((.040, .048, .082, 1) if NIGHT else (.66, .42, .48, 1))
    mx = n.new('ShaderNodeMixShader')
    l.new(m2.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n['Material Output'].inputs['Surface'])
    m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in [(-8000, y, base), (8000, y, base), (8000, y, base + height), (-8000, y, base + height)]]
    bm.faces.new(v); me = bpy.data.meshes.new('mist'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('valleymist', me); ob.visible_shadow = False
    return link(ob, m)

for k, y in enumerate((1950, 2550, 3150, 3850, 4600)):
    valley_mist(y, 10 + (y - 1800) * .07, 210 + (y - 1800) * .10, .92 - k * .08, k * 3.1)

# ---------- trees: three conifers and a leafy tree, instanced with varied tint ----------
def conifer(seed):
    rnd = random.Random(seed); parts = []
    h = 0
    for k in range(6):
        r = 3.2 * (1 - k / 7) * rnd.uniform(.85, 1.1); d = 4.2 * rnd.uniform(.9, 1.1)
        bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=r, radius2=r * .15, depth=d, location=(rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 3 + h + d / 2))
        o = bpy.context.object; o.rotation_euler = (rnd.uniform(-.06, .06), rnd.uniform(-.06, .06), rnd.uniform(0, 6))
        parts.append(o); h += d * .55
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=.6, radius2=0, depth=3, location=(0, 0, 3 + h + 1.2)); parts.append(bpy.context.object)
    for o in parts:
        o.data.materials.append(CONIFER)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.35, depth=3.4, location=(0, 0, 1.7)); tr = bpy.context.object; tr.data.materials.append(TRUNK)
    parts.append(tr)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
    ob = parts[0]; ob.hide_render = True; ob.name = f'conifer{seed}'; return ob

def leafy(seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=4.5, location=(0, 0, 7))
    crown = bpy.context.object
    tex = bpy.data.textures.new(f'lump{seed}', 'CLOUDS'); tex.noise_scale = 1.4
    mod = crown.modifiers.new('d', 'DISPLACE'); mod.texture = tex; mod.strength = 1.6
    bpy.ops.object.modifier_apply(modifier='d')
    crown.scale = (1, 1, .85); crown.data.materials.append(LEAFY)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.4, depth=4, location=(0, 0, 2)); tr = bpy.context.object; tr.data.materials.append(TRUNK)
    bpy.ops.object.select_all(action='DESELECT'); crown.select_set(True); tr.select_set(True)
    bpy.context.view_layer.objects.active = crown; bpy.ops.object.join()
    crown.hide_render = True; crown.name = f'leafy{seed}'; return crown

def blossom(seed):
    # a cherry in full bloom: a short leaning trunk, a few spreading limbs and a wide, lumpy pink canopy
    rnd = random.Random(seed); parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=7, radius=.34, depth=3.6, location=(0, 0, 1.8))
    tr = bpy.context.object; tr.rotation_euler = (rnd.uniform(-.12, .12), rnd.uniform(-.12, .12), 0); tr.data.materials.append(TRUNK); parts.append(tr)
    for k in range(4):
        a = k * 1.57 + rnd.uniform(-.4, .4)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.16, depth=3.4, location=(math.cos(a) * 1.2, math.sin(a) * 1.2, 4.0))
        o = bpy.context.object; o.rotation_euler = (0, .9, a); o.data.materials.append(TRUNK); parts.append(o)
    tex = bpy.data.textures.new(f'bloom{seed}', 'CLOUDS'); tex.noise_scale = .45; tex.noise_depth = 3
    for k in range(11):
        a = k * .58 + rnd.uniform(-.3, .3); r = 0 if k == 0 else rnd.uniform(1.6, 3.8)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=rnd.uniform(1.3, 2.3), location=(math.cos(a) * r, math.sin(a) * r, rnd.uniform(4.2, 6.2) + (.9 if k == 0 else 0)))
        o = bpy.context.object; o.scale = (1, 1, .7)
        mod = o.modifiers.new('d', 'DISPLACE'); mod.texture = tex; mod.strength = 1.5
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
        o.data.materials.append(BLOSSOM); parts.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
    ob = parts[0]; ob.hide_render = True; ob.name = f'blossom{seed}'; return ob


# rocks on the castle hill
for _ in range(90):
    a = random.uniform(0, 6.28); r = random.uniform(35, 90)
    x = CASTLE.x + math.cos(a) * r; y = CASTLE.y + math.sin(a) * r * .8
    if y < CASTLE.y - 20 and abs(x - CASTLE.x) < 42:
        continue
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(2.5, 7), location=(x, y, shore_height(x, y) - 1))
    o = bpy.context.object; o.scale = (1, random.uniform(.6, 1.2), random.uniform(.5, .9)); o.rotation_euler = (random.random(), random.random(), random.random())
    tex = bpy.data.textures.get('rocktex') or bpy.data.textures.new('rocktex', 'VORONOI')
    mod = o.modifiers.new('d', 'DISPLACE'); mod.texture = tex; mod.strength = 1.2
    link(o, ROCK)

# ---------- the castle ----------
top_z = shore_height(CASTLE.x, CASTLE.y) - 6
C = lambda x, y, z: (CASTLE.x + x, CASTLE.y + y, top_z + z)

def merlons_ring(x, y, z, r, n, h=1.6):
    for k in range(n):
        a = k / n * 6.2832
        cube(C(x + math.cos(a) * r, y + math.sin(a) * r, z + h / 2), (1.2, 1.0, h), STONE, rot=a)

def merlons_line(x0, y0, x1, y1, z, n, h=1.7):
    for k in range(n):
        if k % 2:
            continue
        t = (k + .5) / n
        ang = math.atan2(y1 - y0, x1 - x0)
        cube(C(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + h / 2), (math.hypot(x1 - x0, y1 - y0) / n, 2.4, h), STONE, rot=ang)

def window(x, y, z, face=0.0, w=1.2, h=2.4, lit=True, spill=True):
    # stone surround, recessed glass, mullion cross; face = angle the window looks towards (0 = -Y)
    dx, dy = math.sin(face), -math.cos(face)
    rot = face
    cube(C(x + dx * .15, y + dy * .15, z), (w + .7, .4, h + .8), STONE_LIGHT, rot=rot)
    cube(C(x + dx * .36, y + dy * .36, z), (w, .1, h), WINDOW if lit else GLASS_DARK, rot=rot)
    cube(C(x + dx * .44, y + dy * .44, z), (.12, .06, h), TIMBER, rot=rot)
    cube(C(x + dx * .44, y + dy * .44, z + h * .12), (w, .06, .12), TIMBER, rot=rot)
    cube(C(x + dx * .2, y + dy * .2, z + h / 2 + .55), (w + 1.0, .7, .25), STONE_LIGHT, rot=rot)   # little hood moulding
    if lit and spill and random.random() < .5:
        point(C(x + dx * 1.2, y + dy * 1.2, z), 220 if NIGHT else 90)

def tower(x, y, r, h, roof_h, z0=0, roof=SLATE, flag=False, windows=4, slits=3):
    cyl(C(x, y, z0 + h / 2), r, h, STONE)
    cyl(C(x, y, z0 + .8), r * 1.08, 1.6, STONE_LIGHT)                       # plinth
    for k in range(1, 3):
        cyl(C(x, y, z0 + h * k / 3), r * 1.03, .35, STONE_LIGHT)            # string courses
    cyl(C(x, y, z0 + h + .7), r * 1.18, 1.4, STONE_LIGHT)                   # machicolation band
    for k in range(18):                                                     # corbels under it
        a = k / 18 * 6.2832
        cube(C(x + math.cos(a) * r * 1.1, y + math.sin(a) * r * 1.1, z0 + h - .3), (.5, .5, .9), STONE, rot=a)
    merlons_ring(x, y, z0 + h + 1.4, r * 1.12, 12)
    cone(C(x, y, z0 + h + 1.6 + roof_h / 2), r * .95, roof_h, roof, verts=28)
    cyl(C(x, y, z0 + h + 1.6 + roof_h + .9), .12, 1.8, GOLD, verts=6)        # finial
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.35, location=C(x, y, z0 + h + 1.6 + roof_h + .25)); link(bpy.context.object, GOLD)
    if flag:
        cyl(C(x, y, z0 + h + 1.6 + roof_h + 3.5), .08, 5, TIMBER, verts=6)
        bpy.ops.mesh.primitive_plane_add(size=1, location=C(x + 1.7, y, z0 + h + 1.6 + roof_h + 5.1), rotation=(math.radians(90), 0, math.radians(8)))
        f = bpy.context.object; f.scale = (3.2, 1.6, 1)
        sub = f.modifiers.new('s', 'SUBSURF'); sub.levels = 3; sub.subdivision_type = 'SIMPLE'
        wave = f.modifiers.new('w', 'WAVE'); wave.height = .35; wave.width = 1.4; wave.use_normal = True; wave.start_position_x = -2
        link(f, FLAG)
    # windows and arrow slits on the side facing the lake
    for k in range(windows):
        a = random.uniform(-.55, .55)
        window(x + math.sin(a) * r, y - math.cos(a) * r, z0 + 6 + k * (h - 10) / max(1, windows - 1), face=a, lit=random.random() < .75)
    for k in range(slits):
        a = random.uniform(-.9, .9)
        cube(C(x + math.sin(a) * (r + .02), y - math.cos(a) * (r + .02), z0 + 4 + k * (h - 6) / max(1, slits)), (.35, .2, 1.8), GLASS_DARK, rot=a)

def bartizan(x, y, z):
    cyl(C(x, y, z), 1.7, 5, STONE); cone(C(x, y, z - 3.5), 1.7, 2.5, STONE, r2=.3)
    cyl(C(x, y, z + 2.9), 1.9, .5, STONE_LIGHT); cone(C(x, y, z + 2.5 + 2.6), 2.0, 5, SLATE, verts=20)

W, D = 64, 44
corners = [(-W / 2, -D / 2), (W / 2, -D / 2), (-W / 2, D / 2), (W / 2, D / 2)]
# curtain walls with wall walk and crenellations, bartizans midway
for (x0, y0), (x1, y1) in [(corners[0], corners[1]), (corners[2], corners[3]), (corners[0], corners[2]), (corners[1], corners[3])]:
    cx_, cy_ = (x0 + x1) / 2, (y0 + y1) / 2; L = math.hypot(x1 - x0, y1 - y0); ang = math.atan2(y1 - y0, x1 - x0)
    cube(C(cx_, cy_, 9), (L, 3.2, 18), STONE, rot=ang)
    cube(C(cx_, cy_, 1), (L, 4.0, 2), STONE_LIGHT, rot=ang)
    merlons_line(x0, y0, x1, y1, 18, int(L / 2.2))
for (x, y) in [(0, -D / 2 - 1.6), (-W / 2 - 1.6, 0), (W / 2 + 1.6, 0)]:
    bartizan(x - 14 if x == 0 else x, y, 15)
    bartizan(x + 14 if x == 0 else x, y if x == 0 else y + 10, 15)
for (x, y) in corners:
    tower(x, y, 5.8, 34, 15, flag=(x < 0 and y < 0), windows=4)
# keep: tall hall with a steep slate roof, dormers and a chimney
cube(C(4, 8, 19), (26, 18, 38), STONE)
cube(C(4, 8, 1), (27, 19, 2), STONE_LIGHT)
for k in range(1, 4):
    cube(C(4, 8 - 9.05, k * 9.5), (26.2, .3, .35), STONE_LIGHT)
prism(CASTLE.x + 4, CASTLE.y + 8, top_z + 38, 27, 19.5, 13, SLATE)
for k in (-7, 0, 7):
    cube(C(4 + k, 8 - 7.2, 42), (2.6, 2.4, 3.2), STONE_LIGHT)
    prism(CASTLE.x + 4 + k, CASTLE.y + 8 - 7.2, top_z + 43.6, 3.0, 2.8, 1.8, SLATE, rot=math.pi / 2)
    window(4 + k, 8 - 8.45, 42, w=1.0, h=1.6, spill=False)
cube(C(14, 12, 53), (1.8, 1.8, 6), STONE)
for row in range(4):
    for col in range(6):
        window(4 - 11.25 + col * 4.5, 8 - 9.05, 7 + row * 8, lit=random.random() < .62)
# tall slender tower with a copper spire and the second flag
tower(-14, 2, 4.3, 60, 24, roof=COPPER, flag=True, windows=7, slits=5)
tower(20, -4, 3.5, 46, 15, z0=4, windows=5)
# gatehouse with an arched gate and two drum towers
cube(C(0, -D / 2 - 4, 12), (14, 9, 24), STONE)
merlons_line(-7, -D / 2 - 8.6, 7, -D / 2 - 8.6, 24, 7)
cube(C(0, -D / 2 - 8.55, 4.5), (5, .4, 9), GLASS_DARK)
cyl(C(0, -D / 2 - 8.6, 9), 2.5, .4, GLASS_DARK).rotation_euler = (math.radians(90), 0, 0)
for sx in (-8.5, 8.5):
    tower(sx, -D / 2 - 6, 3.2, 26, 9, windows=2, slits=2)
window(0, -D / 2 - 8.6, 15, w=1.6, h=3.0)
point(C(0, -D / 2 - 11, 5), 900 if NIGHT else 300, radius=1)

# warm floodlights from below
def flood(x, y, power, target_z):
    ld = bpy.data.lights.new('flood', 'SPOT'); ld.energy = power; ld.spot_size = math.radians(70); ld.spot_blend = .9
    ld.color = (1.0, .72, .45); ld.shadow_soft_size = 3
    ob = bpy.data.objects.new('flood', ld); COLL.objects.link(ob)
    ob.location = C(x, y, -4)
    d = Vector(C(x * .3, 2, target_z)) - ob.location
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
for x in (-36, -12, 12, 36):
    flood(x, -D / 2 - 26, 1.2e5 if NIGHT else 3.5e4, 26)

# ---------- balconies, terraces and lanterns ----------
def lantern_at(x, y, z, power, lit_radius=.12):
    # a small iron lantern: dark cap, glowing glass, warm light around it (local castle coordinates)
    cube(C(x, y, z + .55), (.5, .5, .12), TIMBER)
    cube(C(x, y, z + .2), (.36, .36, .55), LAMP)
    if power:
        point(C(x, y - .5, z + .2), power, radius=lit_radius)

def balustrade(x0, y0, x1, y1, z, posts_every=.7, h=1.05):
    L = math.hypot(x1 - x0, y1 - y0); ang = math.atan2(y1 - y0, x1 - x0)
    n = max(2, int(L / posts_every))
    for k in range(n + 1):
        t = k / n
        cube(C(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + h / 2), (.16, .16, h), STONE_LIGHT, rot=ang)
    cube(C((x0 + x1) / 2, (y0 + y1) / 2, z + h + .07), (L + .2, .3, .16), STONE_LIGHT, rot=ang)
    cube(C((x0 + x1) / 2, (y0 + y1) / 2, z + .08), (L + .2, .3, .16), STONE_LIGHT, rot=ang)

def balcony(x, y, z, w, depth, door=True, face=0.0):
    # a stone slab on corbels with a balustrade and a lit doorway behind
    dx, dy = math.sin(face), -math.cos(face)
    cx, cy = x + dx * depth / 2, y + dy * depth / 2
    cube(C(cx, cy, z), (w, depth, .45), STONE_LIGHT, rot=face)
    for k in (-1, 0, 1):
        ox, oy = math.cos(face) * k * w * .35, math.sin(face) * k * w * .35
        cube(C(cx + ox, cy + oy, z - .7), (.4, depth * .8, 1.0), STONE, rot=face)
    fx, fy = x + dx * depth, y + dy * depth
    lx, ly = math.cos(face) * w / 2, math.sin(face) * w / 2
    balustrade(fx - lx, fy - ly, fx + lx, fy + ly, z + .22)
    balustrade(x - lx, y - ly, fx - lx, fy - ly, z + .22)
    balustrade(x + lx, y + ly, fx + lx, fy + ly, z + .22)
    if door:
        cube(C(x + dx * .06, y + dy * .06, z + 1.9), (1.7, .12, 3.2), WINDOW, rot=face)
        cube(C(x + dx * .1, y + dy * .1, z + 3.7), (2.4, .3, .4), STONE_LIGHT, rot=face)
        point(C(x + dx * 1.2, y + dy * 1.2, z + 1.6), 260 if NIGHT else 110, radius=.4)
    lantern_at(fx - lx * .92, fy - ly * .92, z + 1.35, 0)
    lantern_at(fx + lx * .92, fy + ly * .92, z + 1.35, 0)

balcony(4, 8 - 9.0, 21, 8, 2.4)                                        # the keep, above the hall windows
balcony(4, 8 - 9.0, 9.5, 5, 1.8, door=False)
balcony(-14 + math.sin(-.3) * 4.3, 2 - math.cos(-.3) * 4.3, 41, 3.4, 1.6, face=-.3)    # the tall tower
balcony(-32 + math.sin(.35) * 5.8, -22 - math.cos(.35) * 5.8, 22, 3.6, 1.6, face=.35)  # front corner towers
balcony(32 + math.sin(-.35) * 5.8, -22 - math.cos(-.35) * 5.8, 22, 3.6, 1.6, face=-.35)

# lanterns along the front curtain wall and on the gatehouse
for k in range(-6, 7):
    if abs(k) < 2:
        continue
    x = k * 4.4
    cube(C(x, -D / 2 - 1.75, 12.4), (.12, .9, .12), TIMBER)
    lantern_at(x, -D / 2 - 2.2, 11.6, (90 if NIGHT else 40) if k % 2 else 0)
for x in (-5, 5):
    lantern_at(x, -D / 2 - 9.1, 8.5, 160 if NIGHT else 70)

# two terraces stepping down in front of the gate, with balustrades, stairs and lamp posts
def ground_at(y):
    # the hill's surface under the middle of a terrace, in the castle's local heights
    return max(shore_height(CASTLE.x + x, CASTLE.y + y) for x in (-20, 0, 20)) - top_z
TER = [(-34, 64, 11), (-47, 46, 10)]           # (centre y, width, depth)
STEPS = []
for yc, w, d in TER:
    zt = ground_at(yc - d / 2) + 1.6
    STEPS.append((yc, zt)
)
    cube(C(0, yc, zt - 9), (w, d, 18), STONE)                         # retaining wall and fill
    cube(C(0, yc, zt + .05), (w - .4, d - .4, .1), STONE_LIGHT)       # paving
    balustrade(-w / 2, yc - d / 2, -3, yc - d / 2, zt)
    balustrade(3, yc - d / 2, w / 2, yc - d / 2, zt)
    for k in range(5):
        x = -w / 2 + 2 + k * (w - 4) / 4
        cyl(C(x, yc - d / 2 + .6, zt + 1.4), .1, 2.8, TIMBER, verts=6)
        lantern_at(x, yc - d / 2 + .6, zt + 2.8, 120 if NIGHT else 50)
    # small clipped trees in stone pots along the back of each terrace
    for k in range(4):
        x = -w / 2 + 6 + k * (w - 12) / 3
        cyl(C(x, yc + d / 2 - 1.5, zt + .45), .7, .9, STONE_LIGHT, verts=10)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.2, location=C(x, yc + d / 2 - 1.5, zt + 1.9)); link(bpy.context.object, LEAFY)
# stairs down the middle, from the gate to the lower terrace and on to the path
(y0, z0), (y1, z1) = STEPS
for k in range(18):
    t = k / 17
    cube(C(0, y0 - 5.5 + (y1 - y0 + 5.5) * t * .9, z0 + (z1 - z0) * t - .2), (5, .7, .4), STONE_LIGHT)

# ---------- the village on the shore below the castle, and the lamp-lit path up ----------
houses = 0
WALLS = [plain('wall%d' % i, c, .9, near=150, far=2200, top=.6, noise_scale=.5) for i, c in
         enumerate([(.34, .30, .24), (.36, .27, .15), (.33, .24, .22), (.30, .30, .28)])]
SHUTTER = [plain('shutter%d' % i, c, .7, near=150, far=2200, top=.6) for i, c in enumerate([(.05, .12, .08), (.05, .08, .14), (.16, .05, .04)])]
FLOWERS = plain('flowers', (.40, .04, .08), .9, near=150, far=2200, top=.6)
DOOR = plain('door', (.07, .04, .03), .7, near=150, far=2200, top=.6)

def beam(a, b, t, m):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cube_add(size=1, location=(a + b) / 2)
    o = bpy.context.object; o.scale = (d.length + t * .5, t, t)
    o.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
    return link(o, m)

def house(x, y, w, d, floors):
    z = min(shore_height(x + dx, y + dy) for dx in (-w / 2, w / 2) for dy in (-d / 2, d / 2)) - .2
    base = shore_height(x, y) - z + 1.2
    h = 3.0 * floors + .6
    wall = random.choice(WALLS); shutter = random.choice(SHUTTER)
    fy = y - d / 2 - .06                     # the front, facing the lake
    cube((x, y, z + 1 - base / 2), (w + .3, d + .3, base + 1), STONE)
    cube((x, y, z + 1 + (h - 1) / 2), (w, d, h - 1), wall)
    # half-timbering on the front: sill, floor and eaves beams, posts, braces
    for zz in [z + 1.0] + [z + 1 + 3.0 * f for f in range(1, floors)] + [z + h - .15]:
        beam((x - w / 2, fy, zz), (x + w / 2, fy, zz), .22, TIMBER)
    posts = [x - w / 2 + .1, x - w / 6, x + w / 6, x + w / 2 - .1]
    for px in posts:
        beam((px, fy, z + 1), (px, fy, z + h - .1), .2, TIMBER)
    for f in range(floors):
        z0, z1 = z + 1 + 3.0 * f, z + 1 + 3.0 * (f + 1) - .1
        beam((posts[0], fy, z0), (posts[1], fy, z1), .14, TIMBER)
        beam((posts[3], fy, z0), (posts[2], fy, z1), .14, TIMBER)
    # windows with shutters, sills and the odd flower box; a door with a lamp
    for f in range(floors):
        zc = z + 1 + 3.0 * f + 1.6
        for wx in ((x - w / 3, x + w / 3) if f else (x - w / 3,)):
            lit = random.random() < .7
            cube((wx, fy - .02, zc), (1.0, .12, 1.25), WINDOW if lit else GLASS_DARK)
            beam((wx, fy - .04, zc - .1), (wx, fy - .04, zc + .6), .07, TIMBER)
            beam((wx - .5, fy - .04, zc + .15), (wx + .5, fy - .04, zc + .15), .07, TIMBER)
            for sx in (-.78, .78):
                cube((wx + sx, fy - .1, zc), (.5, .08, 1.3), shutter)
            cube((wx, fy - .14, zc - .72), (1.3, .25, .12), STONE_LIGHT)
            if random.random() < .4:
                cube((wx, fy - .24, zc - .62), (1.1, .25, .22), FLOWERS)
            if lit and random.random() < .45:
                point((wx, fy - 1.2, zc), 150 if NIGHT else 55)
    door_x = x + w / 4
    cube((door_x, fy - .02, z + 1 + 1.05), (1.05, .14, 2.1), DOOR)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.16, location=(door_x + .8, fy - .35, z + 1 + 2.4)); link(bpy.context.object, LAMP)
    point((door_x + .8, fy - .6, z + 1 + 2.4), 70 if NIGHT else 30, radius=.1)
    # roof with overhang, a chimney, and a dormer on the bigger houses
    prism(x, y, z + h, w + 1.2, d + 1.4, h * .55 + 1.2, TILES)
    cube((x + w * .28, y + d * .15, z + h + h * .45), (.9, .9, 2.6), STONE)
    cube((x + w * .28, y + d * .15, z + h + h * .45 + 1.35), (1.1, 1.1, .2), STONE_LIGHT)
    if floors > 1 and w > 7.5:
        cube((x - w * .15, y - d * .22, z + h + .9), (1.6, 1.4, 1.6), wall)
        prism(x - w * .15, y - d * .22, z + h + 1.7, 2.0, 1.9, 1.0, TILES, rot=math.pi / 2)
        cube((x - w * .15, y - d * .22 - .72, z + h + .95), (.8, .08, .9), WINDOW)

def rotated(build, cx, cy, angle):
    # build something facing the lake, then turn all of it about its centre
    before = set(bpy.data.objects.keys())
    build()
    m = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(angle, 4, 'Z') @ Matrix.Translation((-cx, -cy, 0))
    for name in set(bpy.data.objects.keys()) - before:
        ob = bpy.data.objects[name]; ob.matrix_world = m @ ob.matrix_world

def church(x, y):
    z = shore_height(x, y) - 1.5
    cube((x, y + 4, z + 6), (9, 18, 12), WALLS[3])
    prism(x, y + 4, z + 12, 18.6, 9.6, 6.5, SLATE, rot=math.pi / 2)
    cube((x, y - 6.5, z + 13), (5.4, 5.4, 26), STONE)
    for zz in (8, 15):
        cube((x, y - 9.3, z + zz), (1.2, .15, 2.6), WINDOW)
    cube((x, y - 9.25, z + 22), (1.8, .1, 1.8), STONE_LIGHT)                 # clock face
    cone((x, y - 6.5, z + 26 + 7), 4.0, 14, SLATE, verts=4).rotation_euler.z = math.pi / 4
    cyl((x, y - 6.5, z + 26 + 15), .12, 2.4, GOLD, verts=6)
    point((x, y - 12, z + 9), 260 if NIGHT else 90)

VILLAGE = []
# a terraced cluster climbing the slope below the castle, each house turned a little differently
for row, (y0, n, x0, x1) in enumerate([(176, 7, -215, -20), (205, 6, -190, -30), (238, 5, -165, -45), (272, 4, -140, -60), (305, 3, -120, -75)]):
    for k in range(n):
        x = x0 + (x1 - x0) * (k + random.uniform(.15, .85)) / n
        y = y0 + random.uniform(-6, 6)
        w, d = random.uniform(6.5, 9.5), random.uniform(6, 8)
        VILLAGE.append((x, y))
        rotated(lambda: house(x, y, w, d, 2 if random.random() < .6 else 1), x, y, random.uniform(-.35, .35))
        houses += 1
# a few cottages along the shore further right
for x in (60, 95, 150, 210):
    y = 172 + random.uniform(0, 14); VILLAGE.append((x, y))
    rotated(lambda: house(x, y, random.uniform(6, 8), random.uniform(6, 7), 1), x, y, random.uniform(-.3, .3))
    houses += 1
church(-38, 250); VILLAGE.append((-38, 250))
# a boathouse by the jetty
bx, by = -132, 156
cube((bx, by, 1.6), (7, 9, 4.4), TIMBER)
prism(bx, by, 3.8, 7.8, 9.8, 3.2, TILES, rot=math.pi / 2)
cube((bx, by - 4.55, 1.2), (4.2, .1, 2.6), GLASS_DARK)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.18, location=(bx + 2.6, by - 4.8, 3.2)); link(bpy.context.object, LAMP)
point((bx + 2.6, by - 5.2, 3.2), 80 if NIGHT else 35, radius=.1)
# a small jetty
for k in range(10):
    cube((-118, 150 - k * 2.2, .35), (3, 2, .25), TIMBER)
    cyl((-119.6, 150 - k * 2.2, -.4), .15, 2, TIMBER, verts=6); cyl((-116.4, 150 - k * 2.2, -.4), .15, 2, TIMBER, verts=6)
lamp_count = 0
gate = Vector(C(0, -D / 2 - 14, 0))
for k in range(26):
    t = k / 25
    # zig-zag from the village up to the gate
    x = -95 + (gate.x + 95) * t + 18 * math.sin(t * 9.4)
    y = 312 + (gate.y - 312) * t
    z = shore_height(x, y) + 1.4
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.32, location=(x, y, z)); link(bpy.context.object, LAMP)
    if k % 3 == 0:
        point((x, y, z), 90 if NIGHT else 40, radius=.2)
    lamp_count += 1

# ---------- the waterfall, its plunge pool, the stream and an arched stone bridge ----------
def water_mat():
    m = bpy.data.materials.new('water'); m.use_nodes = True
    n, l = nodes(m); p = n['Principled BSDF']
    p.inputs['Base Color'].default_value = (.006, .010, .016, 1); p.inputs['Roughness'].default_value = .05
    p.inputs['Specular IOR Level'].default_value = 1.0
    haze(m, p.outputs[0], 150, 2200, .6)
    return m
WATER = water_mat()

def falls_mat(seed, strength):
    # white water: streaks running down, ragged edges, lit by the sky and glowing faintly at night
    m = bpy.data.materials.new('falls'); m.use_nodes = True
    n, l = nodes(m); n.remove(n['Principled BSDF'])
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (30, 1, 2.2); mp.inputs['Location'].default_value = (seed, 0, seed)
    l.new(tc.outputs['Generated'], mp.inputs['Vector'])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.0; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = .62
    l.new(mp.outputs[0], nz.inputs['Vector'])
    streak = n.new('ShaderNodeMapRange'); streak.inputs['From Min'].default_value = .40; streak.inputs['From Max'].default_value = .64
    l.new(nz.outputs['Fac'], streak.inputs['Value'])
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], sep.inputs[0])
    e1 = n.new('ShaderNodeMath'); e1.operation = 'MULTIPLY_ADD'; e1.inputs[1].default_value = 2; e1.inputs[2].default_value = -1
    l.new(sep.outputs['X'], e1.inputs[0])
    e2 = n.new('ShaderNodeMath'); e2.operation = 'ABSOLUTE'; l.new(e1.outputs[0], e2.inputs[0])
    edge = n.new('ShaderNodeMapRange'); edge.inputs['From Min'].default_value = 1.0; edge.inputs['From Max'].default_value = .55
    l.new(e2.outputs[0], edge.inputs['Value'])
    mp2 = n.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (5, 0, .3); mp2.inputs['Location'].default_value = (seed * 1.7, 0, 0)
    l.new(tc.outputs['Generated'], mp2.inputs['Vector'])
    st = n.new('ShaderNodeTexNoise'); st.inputs['Scale'].default_value = 1.0; st.inputs['Detail'].default_value = 2; l.new(mp2.outputs[0], st.inputs['Vector'])
    strands = n.new('ShaderNodeMapRange'); strands.inputs['From Min'].default_value = .32; strands.inputs['From Max'].default_value = .55
    strands.inputs['To Min'].default_value = .15; l.new(st.outputs['Fac'], strands.inputs['Value'])
    e3 = n.new('ShaderNodeMath'); e3.operation = 'MULTIPLY'; l.new(edge.outputs['Result'], e3.inputs[0]); l.new(strands.outputs['Result'], e3.inputs[1])
    a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; l.new(streak.outputs['Result'], a.inputs[0]); l.new(e3.outputs[0], a.inputs[1])
    a2 = n.new('ShaderNodeMath'); a2.operation = 'MULTIPLY'; a2.inputs[1].default_value = strength; l.new(a.outputs[0], a2.inputs[0])
    dif = n.new('ShaderNodeBsdfDiffuse'); dif.inputs['Color'].default_value = (.80, .82, .86, 1)
    em = n.new('ShaderNodeEmission'); em.inputs['Color'].default_value = ((.050, .064, .095, 1) if NIGHT else (.10, .085, .10, 1))
    ad = n.new('ShaderNodeAddShader'); l.new(dif.outputs[0], ad.inputs[0]); l.new(em.outputs[0], ad.inputs[1])
    tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader')
    l.new(a2.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(ad.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n['Material Output'].inputs['Surface'])
    return m

def soft_mat(name, color, strength, sx=1.0):
    # a soft glowing cloud of spray: radial falloff broken up by noise
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = nodes(m); n.remove(n['Principled BSDF'])
    tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-.5, -.5, -.5); mp.inputs['Scale'].default_value = (2 * sx, 2, 2)
    l.new(tc.outputs['Generated'], mp.inputs['Vector'])
    gr = n.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'; l.new(mp.outputs[0], gr.inputs['Vector'])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 4; nz.inputs['Detail'].default_value = 5
    l.new(tc.outputs['Generated'], nz.inputs['Vector'])
    m1 = n.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; l.new(gr.outputs['Fac'], m1.inputs[0]); l.new(nz.outputs['Fac'], m1.inputs[1])
    m2 = n.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = strength; l.new(m1.outputs[0], m2.inputs[0])
    em = n.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*color, 1)
    tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader')
    l.new(m2.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n['Material Output'].inputs['Surface'])
    return m

def mesh_from(name, rows, mat, smooth=True):
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in row] for row in rows]
    for j in range(len(vs) - 1):
        for i in range(len(vs[0]) - 1):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for poly in me.polygons:
        poly.use_smooth = smooth
    ob = bpy.data.objects.new(name, me); ob.visible_shadow = False
    return link(ob, mat)

def ribbon(path, prof, half, mat, lift=.0):
    pts = prof[0]; rows = []
    for k, (s, z) in enumerate(pts):
        a = max(0, k - 1); b = min(len(pts) - 1, k + 1)
        # position along the path at arc length s
        acc, pos, tan = 0.0, path[-1], path[-1] - path[-2]
        for p0, p1 in zip(path, path[1:]):
            L = (p1 - p0).length
            if s <= acc + L:
                pos = p0.lerp(p1, (s - acc) / L); tan = p1 - p0; break
            acc += L
        nrm = Vector((-tan.y, tan.x)).normalized() * half
        rows.append([(pos.x - nrm.x, pos.y - nrm.y, z + lift), (pos.x + nrm.x, pos.y + nrm.y, z + lift)])
    return mesh_from('stream', rows, mat)

ribbon(UPPER, UP_PROF, 2.4, WATER)
ribbon(LOWER, LOW_PROF, 2.6, WATER)
bpy.ops.mesh.primitive_circle_add(vertices=40, radius=9.5, fill_type='NGON', location=(POOL.x, POOL.y, POOL_Z)); link(bpy.context.object, WATER)

LIP_Z = UP_PROF[0][-1][1] + .3
FALL_H = LIP_Z - POOL_Z
print('FALLS', round(LIP_Z, 2), round(POOL_Z, 2))
def curtain(seed, push, width0, width1, strength):
    rnd = random.Random(seed); rows = []
    wob = [rnd.uniform(-.5, .5) for _ in range(13)]
    for j in range(31):
        sv = j / 30
        z = LIP_Z - FALL_H * sv
        y = WF.y + 3.5 + push - 8.5 * math.sqrt(sv)
        w = width0 + (width1 - width0) * sv
        rows.append([(WF.x + (i / 12 - .5) * w + wob[i] * sv, y + abs(i / 12 - .5) * 1.5, z) for i in range(13)])
    return mesh_from('falls', rows, falls_mat(seed, strength))
curtain(3, .8, 5.5, 8, .55)
curtain(7, 0, 7, 10.5, .9)
# spray rising from the plunge pool, and a thin veil drifting down the stream
spray_col = (.055, .068, .098) if NIGHT else (.42, .34, .40)
for k, (dx, dy, w, h, st) in enumerate([(0, -7, 38, 20, 1.6), (-5, -12, 28, 11, 1.2), (5, -3, 22, 30, .8)]):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(WF.x + dx, WF.y + dy, POOL_Z + h * .32), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object; o.scale = (w, h, 1); o.visible_shadow = False
    link(o, soft_mat('spray%d' % k, spray_col, st * (1.3 if NIGHT else 1.0)))
rocks_tex = bpy.data.textures.get('rocktex') or bpy.data.textures.new('rocktex', 'VORONOI')
for _ in range(26):   # boulders round the pool and along the foot of the crag
    a = random.uniform(-.2, math.pi + .2); r = random.uniform(8, 15)
    x = POOL.x + math.cos(a) * r * 1.3; y = POOL.y + math.sin(a) * r * .5 + 3
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(1.2, 3.4), location=(x, y, shore_height(x, y) - .4))
    o = bpy.context.object; o.scale = (1, random.uniform(.7, 1.1), random.uniform(.5, .8)); o.rotation_euler = (random.random(), random.random(), random.random())
    mod = o.modifiers.new('d', 'DISPLACE'); mod.texture = rocks_tex; mod.strength = .8
    link(o, ROCK)

crag_tex = bpy.data.textures.new('cragtex', 'VORONOI'); crag_tex.noise_scale = .9
CLIFF = plain('cliff', (.22, .21, .20), .9, near=150, far=2400, top=.6, noise_scale=3.0)
for _ in range(90):
    x = WF.x + random.uniform(-34, 40)
    if abs(x - WF.x) < 6:
        continue
    side = math.exp(-((x - WF.x) / (42 if x > WF.x else 26)) ** 2)
    zt = shore_base(x, WF.y) + CRAG_H * side
    z = random.uniform(shore_base(x, WF.y) + 2, zt - 1)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=random.uniform(1.4, 3.4) * (.5 + .5 * side), location=(x, WF.y + random.uniform(.5, 4.5), z))
    o = bpy.context.object; o.scale = (random.uniform(1.0, 1.8), .45, random.uniform(.6, 1.1)); o.rotation_euler = (random.uniform(-.2, .2), random.uniform(-.3, .3), random.uniform(0, 6))
    mod = o.modifiers.new('d', 'DISPLACE'); mod.texture = crag_tex; mod.strength = 1.1
    link(o, CLIFF)

def prism_xz(name, poly, y0, y1, mat):
    # extrude a polygon drawn in the x-z plane between y0 and y1
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y0, z)) for x, z in poly])
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, y1 - y0, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me), mat)

BRIDGE = Vector((8.0, 236))
def bridge():
    d, s = nearest(LOWER, BRIDGE.x, BRIDGE.y); wz = level(LOW_PROF, s)
    half, a, W = 13.0, 6.2, 4.4
    banks = [shore_height(BRIDGE.x + sx * half, BRIDGE.y) for sx in (-1, 1)]
    deck = max(wz + 5.2, max(banks) + .4)
    zb = min(wz - 1.5, min(banks) - 3)
    top = lambda x: deck + 1.1 * (1 - (x / half) ** 2)
    zs = wz + .3; R = deck - .9 - zs
    xs = [-half + 2 * half * k / 16 for k in range(17)]
    arch = [(a * math.cos(t), zs + R * math.sin(t)) for t in [math.pi * k / 20 for k in range(21)]]
    body = [(-half, zb)] + [(x, top(x)) for x in xs] + [(half, zb), (a, zb)] + arch + [(-a, zb)]
    body = [(BRIDGE.x + x, z) for x, z in body]
    y0 = BRIDGE.y - W / 2
    prism_xz('bridge', body, y0, y0 + W, STONE)
    # voussoirs round the arch, in the lighter trim stone, on the face towards the lake
    outer = [(BRIDGE.x + (a + .9) * math.cos(t), zs + (R + .9) * math.sin(t)) for t in [math.pi * k / 20 for k in range(21)]]
    inner = [(BRIDGE.x + x, z) for x, z in arch]
    prism_xz('voussoirs', outer + inner[::-1], y0 - .12, y0 + .05, STONE_LIGHT)
    # parapets with coping, and lamps on posts at the ends and over the keystone
    for py in (y0, y0 + W - .4):
        strip = [(BRIDGE.x + x, top(x)) for x in xs] + [(BRIDGE.x + x, top(x) + 1.05) for x in xs[::-1]]
        prism_xz('parapet', strip, py, py + .4, STONE)
        cap = [(BRIDGE.x + x, top(x) + 1.05) for x in xs] + [(BRIDGE.x + x, top(x) + 1.25) for x in xs[::-1]]
        prism_xz('coping', cap, py - .06, py + .46, STONE_LIGHT)
    for x in (-half + .5, 0, half - .5):
        for py in (y0 + .2, y0 + W - .2):
            z = top(x) + 1.25
            cyl((BRIDGE.x + x, py, z + 1.1), .09, 2.2, TIMBER, verts=6)
            cube((BRIDGE.x + x, py, z + 2.45), (.42, .42, .5), LAMP)
            cube((BRIDGE.x + x, py, z + 2.78), (.55, .55, .12), TIMBER)
        point((BRIDGE.x + x, y0 - 1.2, top(x) + 3.4), 340 if NIGHT else 110, radius=.15)
    return deck
BRIDGE_DECK = bridge()
# a short lamp-lit lane from the bridge towards the village
for k in range(5):
    x = BRIDGE.x - 16 - k * 9; y = BRIDGE.y - 2 + k * .8
    z = shore_height(x, y)
    cyl((x, y, z + 1.3), .08, 2.6, TIMBER, verts=6)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.28, location=(x, y, z + 2.75)); link(bpy.context.object, LAMP)
    if k % 2 == 0:
        point((x, y - .5, z + 2.75), 80 if NIGHT else 35, radius=.15)

# ---------- ground mist, lit by the floodlights and the village ----------
mist = bpy.data.materials.new('mist'); mist.use_nodes = True
n, l = nodes(mist); n.remove(n['Principled BSDF'])
vol = n.new('ShaderNodeVolumePrincipled'); vol.inputs['Color'].default_value = (.85, .85, .9, 1); vol.inputs['Anisotropy'].default_value = .35
geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], sep.inputs[0])
fall = n.new('ShaderNodeMapRange'); fall.inputs['From Min'].default_value = 0; fall.inputs['From Max'].default_value = 34
fall.inputs['To Min'].default_value = .0045 if NIGHT else .0035; fall.inputs['To Max'].default_value = 0
l.new(sep.outputs['Z'], fall.inputs['Value'])
patch = n.new('ShaderNodeTexNoise'); patch.inputs['Scale'].default_value = .012; patch.inputs['Detail'].default_value = 3
mul = n.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; l.new(fall.outputs['Result'], mul.inputs[0]); l.new(patch.outputs['Fac'], mul.inputs[1])
mul2 = n.new('ShaderNodeMath'); mul2.operation = 'MULTIPLY'; mul2.inputs[1].default_value = 2.0; l.new(mul.outputs[0], mul2.inputs[0])
l.new(mul2.outputs[0], vol.inputs['Density'])
l.new(vol.outputs[0], n['Material Output'].inputs['Volume'])
if '--fog' in sys.argv:       # volumetric mist: beautiful but far too slow on this GPU
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 650, 16)); fog = bpy.context.object; fog.scale = (3200, 1000, 36)
    link(fog, mist)

if NIGHT:
    md = bpy.data.lights.new('moon', 'SUN'); md.energy = .06; md.color = (.7, .8, 1.0); md.angle = math.radians(.6)
    mo = bpy.data.objects.new('moon', md); COLL.objects.link(mo); mo.rotation_euler = (math.radians(55), 0, math.radians(150))

# ---------- trees last: thousands of objects make every later operator slow ----------
variants = [conifer(1), conifer(2), conifer(3), leafy(4)]
blooms = [blossom(5), blossom(6), blossom(7)]
trees = bpy.data.collections.new('trees'); COLL.children.link(trees)
count = 0
def plant(src, x, y, s):
    inst = bpy.data.objects.new('t', src.data)
    inst.scale = (s, s, s * random.uniform(.9, 1.1))
    inst.location = (x, y, shore_height(x, y) - .4); inst.rotation_euler.z = random.uniform(0, 6.28)
    trees.objects.link(inst)
# cherries in bloom placed by hand: between the shore houses, round the bridge, along the stream and by the falls
CHERRIES = [(-228, 160), (-186, 158), (-121, 166), (-72, 160), (-26, 163), (20, 172), (52, 160), (80, 168),
            (-14, 228), (28, 230), (30, 248), (-16, 252), (32, 288), (-10, 300), (36, 340), (2, 372), (50, 392),
            (-4, 395), (52, 410), (-22, 282), (-58, 224), (-150, 214), (-102, 262), (75, 230), (60, 300)]
for x, y in CHERRIES:
    plant(random.choice(blooms), x + random.uniform(-3, 3), y + random.uniform(-3, 3), random.uniform(.72, .95)); count += 1
for _ in range(42000):
    x = random.uniform(-1500, 1500); y = random.uniform(152, 1150)
    hv = hill(x, y)
    if (x - CASTLE.x) ** 2 + ((y - CASTLE.y) * 1.2) ** 2 < 78 ** 2 or any((x - vx) ** 2 + (y - vy) ** 2 < 150 for vx, vy in VILLAGE):       # bare castle rock; around houses
        continue
    if -240 < x < 15 and y < 335 and random.random() > .08:      # keep the view onto the village open
        continue
    if abs(x - WF.x) < 20 and WF.y - 30 < y < WF.y + 9:          # the falls, the pool and the cliff face
        continue
    if abs(x - BRIDGE.x) < 18 and abs(y - BRIDGE.y) < 9:
        continue
    if -60 < x < 130 and 130 < y < 560 and min(nearest(LOWER, x, y)[0], nearest(UPPER, x, y)[0]) < 7:
        continue
    if random.random() > .9 - (y - 150) / 1800:
        continue
    if -135 < x < 5 and 300 < y < 425 and random.random() > .25:      # the lamp-lit way up to the gate
        continue
    if y < 460 and -320 < x < 220 and random.random() < .09:
        src = random.choice(blooms)
    else:
        src = variants[3] if (random.random() < .22 and y < 500) else variants[random.randrange(3)]
    inst = bpy.data.objects.new('t', src.data)
    s = random.uniform(.65, 1.3) * (1 + (y - 150) / 1500)
    inst.scale = (s, s, s * random.uniform(.85, 1.25))
    inst.location = (x, y, shore_height(x, y) - .4); inst.rotation_euler.z = random.uniform(0, 6.28)
    trees.objects.link(inst); count += 1
shrub = variants[3]
for _ in range(9000):
    x = random.uniform(-260, 140); y = random.uniform(160, 520)
    if (x - CASTLE.x) ** 2 + ((y - CASTLE.y) * 1.2) ** 2 < 66 ** 2 or any((x - vx) ** 2 + (y - vy) ** 2 < 90 for vx, vy in VILLAGE):
        continue
    if abs(x - WF.x) < 16 and WF.y - 25 < y < WF.y + 9 or abs(x - BRIDGE.x) < 15 and abs(y - BRIDGE.y) < 7:
        continue
    if -60 < x < 130 and min(nearest(LOWER, x, y)[0], nearest(UPPER, x, y)[0]) < 5:
        continue
    inst = bpy.data.objects.new('s', (random.choice(blooms) if random.random() < .12 else shrub).data)
    k = random.uniform(.18, .38); inst.scale = (k, k, k * random.uniform(.7, 1.0))
    inst.location = (x, y, shore_height(x, y) - .3); inst.rotation_euler.z = random.uniform(0, 6.28)
    trees.objects.link(inst); count += 1
print('trees', count)

# ---------- the viewer ----------
cd = bpy.data.cameras.new('view'); cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'
cd.clip_start = .5; cd.clip_end = 30000
cd.latitude_min = math.radians(-6); cd.latitude_max = math.radians(28)
cd.longitude_min = math.radians(-32); cd.longitude_max = math.radians(32)
cam = bpy.data.objects.new('view', cd); COLL.objects.link(cam)
cam.location = (0, -16, 2.2); cam.rotation_euler = (math.radians(90), 0, 0)
scene.camera = cam
scene.render.resolution_x = int(64 * 54 * SCALE); scene.render.resolution_y = int(34 * 54 * SCALE); scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'

if PASS == 'sky':
    for ob in scene.objects:
        if ob.type in ('MESH', 'LIGHT'):
            ob.hide_render = True
    scene.render.film_transparent = False; scene.render.image_settings.color_mode = 'RGB'
elif PASS == 'full':
    scene.render.film_transparent = False; scene.render.image_settings.color_mode = 'RGB'
else:
    scene.render.film_transparent = True; scene.render.image_settings.color_mode = 'RGBA'
print('lights', len(lights), 'lamps', lamp_count)
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('DONE', OUT)
