# Prints what an exported model is made of: meshes with their vertex counts, materials and images.
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python tools/lampiony/glb_stats.py -- <model.glb>
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
tot = 0
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        n = len(o.data.vertices); tot += n
        print('MESH', o.name, n, [m.name for m in o.data.materials][:3], tuple(round(v, 2) for v in o.dimensions))
print('TOTAL', tot)
for im in bpy.data.images:
    print('IMAGE', im.name, im.size[:])
import mathutils
mn = [1e9] * 3; mx = [-1e9] * 3
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            for i in range(3): mn[i] = min(mn[i], w[i]); mx[i] = max(mx[i], w[i])
print('BOUNDS', [round(v, 2) for v in mn], [round(v, 2) for v in mx])
