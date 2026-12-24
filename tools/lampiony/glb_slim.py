# Thins an exported Bloomfy bouquet for use as a small prop: the dense greenery and petals are decimated,
# the wrap and ribbon keep their shape, materials and images are kept as they are.
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python tools/lampiony/glb_slim.py -- <in.glb> <out.glb>
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
RATIO = {'Gypsophila': .07, 'Leaves': .14, 'Sprigs': .12, 'Petal': .30}
tot = 0
for o in bpy.context.scene.objects:
    if o.type != 'MESH':
        continue
    r = next((v for k, v in RATIO.items() if o.name.startswith(k) and not o.name.endswith('_1')), None)
    if r:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = r
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier='d')
    tot += len(o.data.vertices)
print('TOTAL', tot)
bpy.ops.export_scene.gltf(filepath=a[1], export_format='GLB', export_image_format='WEBP')
print('DONE')
