# Renders the exported boat from several sides with flat studio light, to check it for parts poking through.
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python tools/lampiony/boat_views.py -- <boat.glb> <out_dir>
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = True; sh.show_object_outline = True
sc.render.resolution_x = 1400; sc.render.resolution_y = 800
world = bpy.data.worlds.new('w'); sc.world = world
cd = bpy.data.cameras.new('c'); cd.lens = 50; cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
views = {'side_viewer': (0, -6.5, 1.0), 'top': (0, -.01, 7), 'bow34': (3.6, -3.6, 1.8), 'stern34': (-3.6, -3.4, 2.2), 'inside': (1.6, -1.6, 2.6), 'other_side': (0, 6.5, 1.2)}
for name, p in views.items():
    cam.location = p
    d = Vector((0, 0, .2)) - Vector(p)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{a[1]}/{name}.png'
    bpy.ops.render.render(write_still=True)
print('DONE')
