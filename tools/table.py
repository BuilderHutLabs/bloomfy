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
    n=96
    for i,(r,z) in enumerate(profile):
        for j in range(n):
            t=m.tau*j/n
            lip=warp*r*(m.sin(4*t)+.55*m.sin(7*t)+.32*m.sin(11*t)) if z>1.16 else 0
            bend=.065*max(0,(z-1.15)/.25)**2 if name=='Wick' else 0
            verts.append((r*m.cos(t)+bend,r*m.sin(t),z+lip))
            if i:
                a=(i-1)*n+j
                b=(i-1)*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
    return mesh(name,verts,faces,mat)

brass=material('Brass',(.72,.36,.088),.23,.73)
turn('Saucer',[(.001,.01),(.94,.01),(1,.05),(1.19,.15),(1.235,.21),(1.24,.245),
    (1.222,.265),(1.19,.26),(1.17,.23),(1.15,.2),(1.04,.158),(.94,.13),(.001,.13)],brass)
turn('Rim',[(.89,.13),(.91,.17),(.93,.18),(.95,.17),(.97,.13)],brass)
ivory=material('Ivory',(.9,.68,.44),.43)
turn('Wax',[(.76,.13),(.8,.15),(.81,.22),(.81,.56),(.81,.91),(.813,1.15),(.82,1.28),
    (.804,1.33),(.76,1.35),(.71,1.32),(.64,1.21),(.56,1.16),(.44,1.12),(.001,1.11)],ivory,.072)
# Rounded rivulets merging with the uneven rolled edge.
for k,(angle,length,width) in enumerate([(-2.39,.37,.075),(-1.91,.64,.097),(-1.69,.27,.05),(-.78,.44,.085),(-.21,.2,.05)]):
    verts,faces=[],[]
    for i in range(25):
        u=i/24
        z=1.28-length*u
        r=width*(.63+.62*m.exp(-9*u)+.38*m.exp(-130*(u-.86)**2))*min(1,((1-u)*10)**.5)
        for j in range(17):
            t=angle+.028*m.sin(u*5+k)+r*m.cos(j*m.pi/16)
            d=.797+r*.83*m.sin(j*m.pi/16)
            verts.append((d*m.cos(t),d*m.sin(t),z))
            a=len(verts)-1
            if i*j: faces.append((a-18,a-17,a,a-1))
    mesh('Drip'+str(k),verts,faces,ivory)
turn('Pool',[(.54,1.148),(.51,1.16),(.46,1.145),(.31,1.14),(.1,1.14),(.001,1.14)],material('Honey',(.76,.32,.045),.13))
turn('Wick',[(.038,1.13),(.036,1.22),(.031,1.31),(.026,1.39),(.001,1.4)],material('Carbon',(.022,.008,.003)))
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
h,w=1536,2048
rng=np.random.default_rng(42)
y,x=np.mgrid[:h,:w]
b=y//256
phase=rng.uniform(0,6,6)[b]
def noise(rows,cols):
    # Interpolate along the grain, with independent fibres across the plank.
    grid=rng.standard_normal((rows,cols))
    u=np.linspace(0,w-1,cols)
    lines=np.array([np.interp(np.arange(w),u,row) for row in grid])
    return lines[np.arange(h)*rows//h]
v=y%256-124+10*np.sin(.005*x+phase)+3*np.sin(.014*x+.032*y)+1.2*np.sin(.027*x+.12*y)
d=x-1010-440*np.sin(phase)
v+=17*np.sin(.05*v)*np.exp(-((d/150)**2+(v/55)**2))
rings=np.hypot(v,.062*d)+.8*np.sin(.32*v+.012*x)
f=1+.09*np.sin(phase)+.055*np.sin(.16*rings)+.032*np.sin(.63*rings)
f-=.14*np.exp(-6*(1+np.cos(.69*rings+.5*np.sin(v*.12))))
idx=np.clip((v+124+b*256).astype(int),0,h-1)
f+=.077*noise(h,145)[idx,x]+.038*noise(h,22)[idx,x]+rng.normal(0,.034,(h,w))
f[y%256<2]*=.48
f[y%256==2]*=1.16
img=bpy.data.images.new('Walnut',w,h,alpha=False)
img.pixels.foreach_set(np.stack([.285*f,.137*f**1.25,.078*f**1.36,np.ones_like(f)],axis=-1).astype('f').ravel())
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
