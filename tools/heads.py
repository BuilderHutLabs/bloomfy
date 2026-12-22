"""Blender -b --factory-startup -P tools/heads.py generates the three shared blooms."""
import bpy as b, random
import numpy as np
from math import sin, cos, pi, exp
from pathlib import Path
from mathutils import Vector as V

out=Path(__file__).resolve().parents[1]/'docs'
rnd=random.uniform
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene

def petal_normal():
    # Fanning ridges and short folds at the lip, in the same UV space as grid().
    n=384
    y,x=np.mgrid[0:1:384j,-1:1:384j]
    rng=np.random.default_rng(128)
    p=x*(1.15-.23*y)+.018*np.sin(9*x+5*y)+.007*np.sin(21*x-7*y)
    h=.19*np.sin(71*p+np.sin(24*p))+.072*np.sin(176*p+4*y)
    h+=.24*y**6*np.sin(105*x+3*y)+.039*rng.standard_normal((n,n))
    dy,dx=np.gradient(h)
    normal=np.stack([-dx,-dy,np.ones_like(h)],axis=-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    image=b.data.images.new('Petal grain',n,n,alpha=False)
    image.colorspace_settings.name='Non-Color'
    rgba=np.dstack((normal*.5+.5,np.ones_like(h)))
    image.pixels.foreach_set(rgba.astype('f').ravel())
    image.pack()
    return image

def mat(name):
    m=b.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.54 if name=='Velvet' else .42
    if name=='Velvet':
        source=nodes.new('ShaderNodeTexImage')
        source.image=petal_normal()
        source.image.colorspace_settings.name='Non-Color'
        source.image.pack()
        bump=nodes.new('ShaderNodeNormalMap')
        m.node_tree.links.new(source.outputs[0],bump.inputs['Color'])
        m.node_tree.links.new(bump.outputs[0],shader.inputs['Normal'])
    attr=nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Tint'
    m.node_tree.links.new(attr.outputs[0],shader.inputs[0])
    return m

red,green=mat('Velvet'),mat('Foliage')

dew=[]
def grid(name,n,m,fn,material=green):
    pts,colors,faces=[],[],[]
    for i in range(n+1):
        for j in range(m+1):
            t=1-(1-i/n)**1.35
            p,c=fn(t,2*j/m-1)
            pts.append(p)
            colors.append((*c,1))
            if i*j:
                k=len(pts)-1
                faces.append((k-m-2,k-m-1,k,k-1))
    mesh=b.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    uv=mesh.uv_layers.new()
    for loop in mesh.loops:
        i,j=divmod(loop.vertex_index,m+1)
        uv.data[loop.index].uv=(j/m,1-(1-i/n)**1.35)
    attr=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for a,c in zip(attr.data,colors): a.color=c
    for f in mesh.polygons: f.use_smooth=True
    obj=b.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj

def radial(a): return V((cos(a),sin(a),0))
Z=V((0,0,1))
glass=b.data.materials.new('Dew')
glass.use_nodes=True
bs=glass.node_tree.nodes.get('Principled BSDF')
bs.inputs['Transmission Weight'].default_value=.96
bs.inputs['IOR'].default_value=1.333
bs.inputs['Roughness'].default_value=.055


def shade_folds(mesh):
    # Estimate local occlusion from both sides of each thin petal.
    from mathutils.bvhtree import BVHTree
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],
                              [f.vertices[:] for f in mesh.polygons])
    rays=[]
    for i in range(40):
        z=1-(2*i+1)/40
        r=(1-z*z)**.5
        a=i*2.39996323
        rays.append(V((r*cos(a),r*sin(a),z)))
    shade=[]
    for v in mesh.vertices:
        blocked=0
        for direction in rays:
            distance=tree.ray_cast(v.co+direction*.006,direction,.49)[3]
            if distance is not None:
                blocked+=(1-distance/.49)**2*(.35+1.3*abs(direction.dot(v.normal)))
        shade.append(blocked/len(rays))
    # Smooth sampling noise along each petal, never across adjacent petals.
    totals=[3*x for x in shade]
    weights=[3]*len(shade)
    for edge in mesh.edges:
        i,j=edge.vertices
        totals[i]+=shade[j]
        totals[j]+=shade[i]
        weights[i]+=1
        weights[j]+=1
    tint=mesh.color_attributes['Tint']
    for i,total in enumerate(totals):
        factor=1.09-.82*total/weights[i]
        r,g,b,_=tint.data[i].color
        tint.data[i].color=(r*factor,g*factor,b*factor,1)

for name,opening,count in [('Open',1.,35),('Half',.47,30),('Bud',.035,24)]:
    previous=set(scene.objects)
    random.seed(17+count)
    dew=[]
    for i in range(count):
        q=(i+1)/count
        a=i*2.39996+rnd(-.07,.07)
        phase=rnd(0,6)
        height=1.76+.15*sin(pi*q)-.37*q**3*opening+rnd(-.075,.075)*(.42+q)
        radius=.052+(.68+.74*opening)*q**1.24
        arc=(1.87-(.77+.28*opening)*q)*rnd(.94,1.055)
        flare=.018+.53*opening**1.5*q**2.5
        tilt=rnd(-.19,.19)*(.45+.65*q)
        curl=rnd(.055,.19)*q*(.42+.58*opening)
        notch=rnd(-.56,.56)
        skew=rnd(-.16,.16)
        def petal(t,u):
            edge=1-cos(u*1.83)
            u=sin(u*1.83)
            roll=t**6
            wave=sin(6*u+phase)+.47*sin(12*u+phase)+.22*sin(22*u+phase)
            lip=t**9*(1-.65*edge)
            crease=exp(-92*(u-notch+.08*(1-t))**2)
            r=radius*(.06+1.02*sin(t*(2.64-.86*opening)))*(1+(.09+skew)*u-.13*edge)
            r+=flare*roll*(1-.82*edge)+(.008+.029*q)*t*t*wave
            r+=curl*lip*(1+.45*wave)-.035*q*crease*t**4
            angle=a+arc*u*(.36+.64*sin(t*1.85))+.51*(1-t)
            z=height*t-(.38+.29*q)*edge*t*t+tilt*u*t*t
            z+=roll*((.015+.045*q*opening)*wave-.29*q*q*opening-(.025+.048*q)*crease)
            z+=.12*q*q*sin(pi*t)-curl*lip*(.4+.68*u)
            z+=.012*q*roll*sin(36*u+phase)
            p=radial(angle)*r+Z*z
            light=(.044+.76*t**2.5)*(.53+.47*q)+.115*roll
            light*=1+.055*wave+.026*sin(33*u+phase+t)+.06*cos(phase)-.13*crease*t*t
            return p,(.52*light,.0028*light+.009*t**26,.024*light+.016*roll)
        grid('Petal %02d'%i,13,32,petal,red)
        if q>.57 and i%3!=1:
            local=random.Random(i+count)
            for size in [.042,.014,.021,.009][:local.randint(1,4)]:
                t,u=local.uniform(.89,.97),local.uniform(-.38,.38)
                p=petal(t,u)[0]
                n=(petal(t+.001,u)[0]-p).cross(petal(t,u+.001)[0]-p).normalized()
                dew.append((p,-n if n.dot(radial(a))<0 else n,size*rnd(.65,1.34)))

    for ob in scene.objects: ob.select_set(ob not in previous)
    b.context.view_layer.objects.active=next(ob for ob in scene.objects if ob not in previous)
    b.ops.object.join()
    rose=b.context.object
    rose.name=name
    shade_folds(rose.data)
    for p,n,r in dew:
        b.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=r,location=p+n*r*.25)
        drop=b.context.object
        drop.rotation_euler=n.to_track_quat('Z','Y').to_euler()
        drop.scale=(1,.93,.8)
        drop.data.materials.append(glass)
        for f in drop.data.polygons: f.use_smooth=True
    for ob in scene.objects: ob.select_set(ob not in previous)
    b.context.view_layer.objects.active=rose
    b.ops.object.join()


b.ops.object.select_all(action='SELECT')
b.ops.export_scene.gltf(filepath=str(out/'heads.glb'),export_format='GLB',use_selection=True)
