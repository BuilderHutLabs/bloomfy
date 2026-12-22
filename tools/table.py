"""Build the mobile tabletop. Run Blender in background with -P tools/table.py."""
from pathlib import Path
import bpy
import math as m
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name, rgb, rough=.48, metal=0):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*rgb,1)
    mat.roughness=rough
    mat.metallic=metal
    return mat

def mesh(name,verts,faces,mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.materials.append(mat)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    for p in data.polygons:
        p.use_smooth=True
    return obj

def turn(name,profile,mat,warp=0):
    verts=[]
    faces=[]
    n=64
    for i,(r,z) in enumerate(profile):
        for j in range(n):
            t=m.tau*j/n
            verts.append((r*m.cos(t)+(max(z-1.6,0)**2*.17 if name=='Flame' else 0),r*m.sin(t),
                          z+warp*r*(m.sin(4*t)+.5*m.sin(7*t)) if z>1 else z))
            if i:
                a=(i-1)*n+j
                b=(i-1)*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
    return mesh(name,verts,faces,mat)

brass=material('Brass',(.71,.34,.085),.26,.62)
turn('Saucer',[(.001,.01),(.94,.01),(1,.05),(1.21,.17),(1.23,.22),(1.22,.25),(1.18,.25),(1.16,.19),(.95,.12),(.001,.12)],brass)
turn('Rim',[(.9,.12),(.91,.16),(.93,.17),(.95,.12)],brass)
turn('Wax',[(.77,.12),(.81,.17),(.81,1.27),(.8,1.31),(.74,1.32),(.69,1.27),(.62,1.18),(.48,1.13),(.001,1.11)],material('Ivory',(.91,.65,.36)),.038)
turn('Pool',[(.5,1.13),(.47,1.14),(.001,1.14)],material('Honey',(1,.54,.12),.15))
turn('Wick',[(.029,1.13),(.026,1.39),(.001,1.4)],material('Carbon',(.022,.008,.003)))
turn('Flame',[(.001,1.31),(.088,1.34),(.154,1.47),(.14,1.61),(.08,1.8),(.037,1.95),(.001,2.13)],material('Light',(1,.78,.26)))
verts=[]
faces=[]
for i in range(17):
    for j in range(15):
        u,v=i/16,j/7-1
        verts.append((v*(.07+.45*m.sin(m.pi*u**1.36)**.56),u-.5-.065*v*v,
                      .025+.17*v*v*(.4+u)+.09*m.cos(5*u)+.1*u+.04*v))
        a=len(verts)-1
        if i*j: faces.append((a-16,a-15,a,a-1))
petal=mesh('Petal',verts,faces,material('Silk',(.5,.015,.04)))
petal.data.materials[0].use_backface_culling=False

# Walnut figure: annular growth bands, fine longitudinal pores and staggered boards.
h,w=1024,1536
rng=np.random.default_rng(42)
y,x=np.mgrid[:h,:w]
b=y//128
phase=rng.uniform(0,6,8)[b]
v=y+7*np.sin(x*.008+phase)+3*np.sin(.021*x+y*.04)+1.2*np.sin(x*.033+y*.11)
rings=np.sqrt((v-128*b-64)**2+(.044*(x-830-350*np.sin(phase)))**2)
f=.92+.07*np.sin(phase)+.055*np.sin(rings*.88)+.026*np.sin(v*2)+.04*np.sin(3*rings)
f+=rng.normal(0,.039,(h,w))+rng.normal(0,.049,(h,96))[np.clip(v.astype(int),0,h-1),x//16]
f[y%128==0]*=.33
f[y%128==1]*=1.19
img=bpy.data.images.new('Walnut',w,h,alpha=False)
img.pixels.foreach_set(np.stack([.21*f**2,.081*f**2,.045*f**2,np.ones_like(f)],axis=-1).astype('f').ravel())
img.file_format='JPEG'
img.pack()
wood=material('Walnut',(.22,.09,.04))
wood.use_nodes=True
nodes=wood.node_tree
tex=nodes.nodes.new('ShaderNodeTexImage')
tex.image=img
nodes.links.new(tex.outputs['Color'],nodes.nodes.get('Principled BSDF').inputs['Base Color'])
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,-.2))
board=bpy.context.object
board.name='Table'
board.scale=(16,16,.2)
board.data.materials.append(wood)
for poly in board.data.polygons:
    for k in poly.loop_indices:
        p=board.data.vertices[board.data.loops[k].vertex_index].co
        board.data.uv_layers.active.data[k].uv=((p.x+1)/2,(p.y+1)/2)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'docs/table.glb'),
    export_format='GLB',export_image_format='JPEG',export_jpeg_quality=86,export_yup=True)
