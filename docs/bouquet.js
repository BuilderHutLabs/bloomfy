import * as T from './three.js'
import {GLTFLoader} from './loader.js'
import {OrbitControls} from './orbit.js'
import {GLTFExporter} from './exporter.js'
const $=s=>document.querySelector(s)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.1,120)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.transmissionResolutionScale=.5
const controls=new OrbitControls(camera,renderer.domElement)
controls.enablePan=false
controls.minDistance=5
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const candle=new T.PointLight(0xffa04b,26,16)
candle.position.set(4,4,4)
scene.add(candle)
scene.add(new T.HemisphereLight(0xfff8f3,0xecccb5,1.14))
for(const [x,y,z,p] of [[-6,9,6,3],[3,7,-6,2.1],[5,1,3,.54]]){
 const light=new T.DirectionalLight(0xfff8f4,p)
 light.position.set(x,y,z)
 if(p===3){
   light.castShadow=true
   light.shadow.mapSize.set(1536,1536)
   Object.assign(light.shadow.camera,{left:-8,right:8,bottom:-9,top:8,near:.1,far:28})
   light.shadow.camera.updateProjectionMatrix()
   light.shadow.bias=-.001
   light.shadow.radius=2
 }
 scene.add(light)
}
const gltf=await new GLTFLoader().loadAsync('./heads.glb')
const {sin,cos,PI}=Math, tau=2*PI,V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
const bouquet=new T.Group()
scene.add(bouquet)
let count=7,tone=0
const material=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const sage=material(0x456750),mint=material(0x78966c),stem=material(0x50623a),white=material(0xfff9ea)
const paper=[material(0xb88178),material(0xf6dfc7),material(0xe6b8a8)],gold=material(0xdeae66,.34,.45)
const satin=new T.MeshPhysicalMaterial({color:0x871637,side:T.DoubleSide,roughness:.34,sheen:1,sheenColor:0xff9ca2,sheenRoughness:.44})
const originals=new Map()
gltf.scene.traverse(o=>{
 // Tiny drops need bright specular highlights without another transmission pass.
 if(o.isMesh&&o.material.name!=='Velvet'){
   o.geometry.deleteAttribute('color')
   o.material=new T.MeshPhysicalMaterial({
     name:'Dew',color:0xfffaff,transparent:true,opacity:.115,depthWrite:false,
     roughness:.125,ior:1.333,clearcoat:1,clearcoatRoughness:.1
   })
 }
 if(o.material?.name==='Velvet'){
   originals.set(o.geometry,o.geometry.attributes.color.array.slice())
   o.material.shadowSide=T.DoubleSide
   o.material.roughness=.68
   o.material.normalScale.set(.62,-.62)
   // Thin petals scatter light at the rim. Use the existing normal-map UVs
   // and the back light in view space, without a second transmission pass.
   o.material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       float lip = 1.0 - smoothstep(0.0, .32, vNormalMapUv.y);
       float facing = abs(dot(normal, normalize(vViewPosition)));
       vec3 sun = normalize(mat3(viewMatrix)*vec3(3.,7.,-6.));
       float through = max(0.,dot(-normal,sun));
       float velvet = pow(1.0-facing,3.0);
       vec3 pigment = diffuseColor.rgb;
       outgoingLight += pigment * vec3(1.,.72,.59) * through * (.11+.26*lip);
       outgoingLight += sqrt(pigment) * (.023+.15*lip) * velvet;
       outgoingLight *= 1.0 + .022*sin(211.*vNormalMapUv.x+4.*vNormalMapUv.y);
       #include <opaque_fragment>
     `)
   }
 }
})
function mesh(g,m){
 const obj=new T.Mesh(g,m)
 obj.castShadow=obj.receiveShadow=true
 bouquet.add(obj)
 return obj
}
function surface(n,m,fn,mat){
 const pos=[],idx=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=pos.length/3
   pos.push(...fn(i/n,j/m).toArray())
   if(i*j)idx.push(k-m-2,k-1,k,k,k-m-1,k-m-2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 return mesh(g,mat)
}
function line(a,b,r,mat=stem){
 const obj=mesh(new T.CylinderGeometry(r*.86,r,a.distanceTo(b),7),mat)
 obj.position.lerpVectors(a,b,.5)
 obj.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
 return obj
}
function polar(a,r,y){return V(r*sin(a),y,r*cos(a))}
function wrapping(R){
 for(let layer=0;layer<3;layer++){
   const sheet=(t,v)=>{
     const a=t*tau+layer*1.6+.32*v
     const fold=.07*sin(18*a+layer)+.044*cos(27*a)
     const peak=1-2*Math.abs((t*6)%1-.5)
     const h=4.18-layer*.44-1.1*cos(a)+Math.max(0,R-2.85)*1.12*Math.max(0,cos(a))**3+peak*.87
     const r=.51+layer*.03+(R+layer*.19-.8)*v**1.85+fold*(.5+v)+.15*peak*v**4
     return polar(a,r,-4.42+h*v)
   }
   surface(192,15,sheet,paper[layer])
   surface(192,1,(t,v)=>sheet(t,1+.006*v),gold)
 }
 surface(120,12,(t,v)=>polar(t*tau,.59+.72*v+.11*sin(t*tau*12)*v,-4.4-v*(2.25+.29*sin(t*tau*5))),paper[2])
 surface(80,8,(t,v)=>polar(t*tau,.685+.026*sin(v*PI),-4.68+.54*v),satin)
 for(const side of [-1,1]){
   surface(48,10,(t,v)=>{
     const w=v-.5
     return V(side*(.04+(1.61+.28*w)*sin(t*PI)**.94),-4.35+.32*sin(PI*t)+.31*sin(t*tau)+w*(.21+.53*sin(t*PI))+.13*w*sin(3*PI*t),1.03+.35*sin(t*tau)+.17*sin(t*PI)+.38*w*sin(t*tau)+.32*w*w)
   },satin)
   surface(38,10,(t,v)=>{
     const w=v-.5
     return V(side*(.11+1.07*t+.14*sin(6*t)+w*.46),-4.42-t*(2.48+.23*side)+t**9*(.22-.45*Math.abs(w)),.88+.91*t+.21*sin(7*t)+.28*w*cos(6*t)+.1*w*w)
   },satin)
 }
 const knot=mesh(new T.SphereGeometry(1,24,16),satin)
 knot.scale.set(.28,.29,.49);knot.position.set(0,-4.35,1.17)
}
import {mergeGeometries} from './geometry.js'
const forest=material(0x264930),olive=material(0x436132)
// Folded, toothed rose leaflets between the stems and the outer eucalyptus.
function leaflets(R){
 for(let i=0;i<18;i++){
   const a=tau*(i+.22)/18
   const base=polar(a,.52,-2.4)
   const top=polar(a,R*(.69+.11*sin(i*7)),.74-.55*cos(a)+.21*sin(i*4))
   line(base,top,.032)
   for(let j=0;j<3;j++){
     const p=base.clone().lerp(top,.54+.185*j)
     const dir=a+(j===2?.72:(j?1.18:-1.18))
     const d=polar(dir,.81+.28*sin(i+j),.76+.18*cos(i*3))
     const span=polar(dir+PI/2,.45,.12*sin(i+j))
     const shape=(t,v)=>{
       const u=2*v-1, arch=sin(PI*t)
       const width=(1+.044*cos(18*PI*t))*arch**.72
       return p.clone().addScaledVector(d,t).addScaledVector(span,u*width)
         .add(V(0,arch*(.18+.16*Math.abs(u))-.24*t*t,0))
     }
     surface(18,6,shape,(i+j)%3?forest:olive)
     for(let k=0;k<4;k++)line(shape(k/4,.5),shape((k+1)/4,.5),.012-.002*k,sage)
   }
 }
}
function foliage(R){
 leaflets(R)
 for(let i=0;i<22;i++){
   const a=tau*(i+.54)/22
   const base=polar(a,R*.25,-2.5),end=polar(a,R+.29-(i%2)*1.46+.25*sin(i*7),1.25-1.22*cos(a)-(i%2)*.57+.32*sin(i*2))
   line(base,end,.025)
   for(let j=0;j<7;j++){
     const p=base.clone().lerp(end,.49+.083*j),s=j%2?1:-1
     const d=polar(a+s*1.23,.69,.34+.21*sin(j+i))
     const span=polar(a+s*1.23+PI/2,.27,.15*cos(i+j))
     const at=(t,v)=>p.clone().addScaledVector(d,t).addScaledVector(span,(2*v-1)*Math.pow(sin(PI*t),.55)).add(V(0,.1*sin(PI*t)+.07*Math.abs(2*v-1)*sin(PI*t),0))
     surface(10,6,at,(i+j)%3?sage:mint)
     line(p,at(.74,.5),.008,mint)
   }
 }
 for(let i=0;i<13;i++){
   const a=tau*(i+.09)/13+.08*sin(4*i)
   if(count===3&&cos(a)>.74)continue
   const base=polar(a,R*.33,-2),tip=polar(a,R-.17-(i%2)*.38,1.65-1.27*cos(a)+.31*sin(5*i))
   line(base,tip,.018)
   for(let j=0;j<9;j++){
     const p=base.clone().lerp(tip,.69+.035*j)
     const e=p.clone().add(polar(j*2.4+i,.36+.17*sin(j),.25+.28*cos(i+j)))
     if(count===3&&e.z>.65&&Math.abs(e.x)<1.9)continue
     line(p,e,.009)
     for(let k=0;k<4;k++){
       const floret=mesh(new T.IcosahedronGeometry(.058+.016*sin(i*j+k),0),white)
       floret.position.copy(e).add(polar(k*2,.056,.04*sin(k*3.6)))
     }
   }
 }
}
// Combine static decorations by material so each needs just one draw per pass.
function batch(){
 const groups=new Map()
 for(const o of bouquet.children){
   const g=o.geometry
   o.updateMatrix()
   g.applyMatrix4(o.matrix)
   g.deleteAttribute('uv')
   if(!groups.has(o.material))groups.set(o.material,[])
   groups.get(o.material).push(g)
 }
 bouquet.clear()
 for(const [m,gs] of groups){
   const g=mergeGeometries(gs)
   mesh(g,m)
   gs.forEach(x=>x.dispose())
 }
}
function arrange(){
 for(const o of bouquet.children)if(o.isMesh)o.geometry.dispose()
 bouquet.clear()
 const R={3:2.88,7:3.57,12:4.22}[count]
 wrapping(R)
 foliage(R)
 batch()
 function flower(type,a,r,y,scale,twist){
   const o=gltf.scene.getObjectByName(type).clone()
   const p=polar(a,r,y)
   o.position.copy(p)
   o.scale.set(scale*(1+.045*sin(twist*3)),scale,scale*(1-.04*sin(twist*3)))
   o.quaternion.setFromUnitVectors(up,polar(a,r*.16,1).normalize())
   o.rotateOnWorldAxis(V(1,0,0),.41-.19*cos(a)+.075*sin(twist*5))
   o.rotateOnWorldAxis(V(0,0,1),.09*cos(twist*3))
   o.rotateY(twist)
   o.traverse(child=>{if(child.isMesh&&child.material.name!=='Dew')child.castShadow=child.receiveShadow=true})
   bouquet.add(o)
   line(polar(a,.07,-4.58),p.clone().add(V(0,.13,0)),.065)
 }
 if(count===3){
   flower('Open',0,1.12,.54,.91,.2)
   flower('Half',-2.12,1.76,1.16,1.04,-.2)
   flower('Bud',2.08,1.93,1.58,1.22,.7)
 }else{
   if(count===7)flower('Open',0,0,1.36,.89,1)
   else for(let j=0;j<3;j++)flower(j===1?'Half':'Open',j*tau/3+.12,1.39,1.24+.12*j,.77,j)
   const n=count===7?6:9
   for(let j=0;j<n;j++){
     const a=tau*(j+.43)/n+.058*sin(j*4.3)+(count===7?.24:0)
     flower(['Half','Bud','Half','Open','Bud','Half','Bud','Half','Bud'][j],a,R-1.23+.14*cos(j*2.7),1.24-.67*cos(a)+.24*sin(j*4),(1.04+.05*sin(j*3.4))*(count===12?.93:1),j*1.97)
   }
 }
 renderer.shadowMap.needsUpdate=true
}
function recolor(wrap,ribbon){
 const sheets=[
   [0xb88178,0xf6dfc7,0xe6b8a8],[0xb59c83,0xfff8ea,0xf0e3ca],
   [0x47604d,0xc0cfad,0x829783],[0x2a1c29,0x754254,0x392937]
 ]
 paper.forEach((p,i)=>p.color.set(sheets[wrap][i]))
 const tint=[[0],[1.42,.61,.79],[1.46,1.18,.88],[1.52,1.52,1.52],[1.51,.64,.34],[.95,.49,1.32]][tone]
 for(const [geometry,source] of originals){
   const attr=geometry.attributes.color
   for(let k=0;k<attr.count;k++){
     const i=k*attr.itemSize,x=source[i],v=Math.pow(x,.76)
     const depth=1-Math.min(1,x*2.2)
     if(!tone)attr.setXYZ(k,x*(1-.28*depth),source[i+1],source[i+2])
     else{
       const warmth=tone===2 ? .24 : tone===3 ? .09 : .075
       attr.setXYZ(k,tint[0]*v*(1+depth*.09),tint[1]*v*(1-depth*warmth),tint[2]*v*(1-depth*warmth*1.35))
     }
   }
   attr.needsUpdate=true
 }
 satin.color.set([0x871637,0x9a5266,0x38594b,0xc79545,0xf3e7d4][ribbon])
}
// Orthographic background pass keeps the table still while the bouquet orbits.
function makeTable(root){
 const room=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 lens.position.set(0,22,20)
 lens.lookAt(0,0,0)
 const board=root.getObjectByName('Table'),petal=root.getObjectByName('Petal')
 const light=new T.PointLight(0xffad54,6,13)
 light.position.set(0,2.4,0)
 const key=new T.DirectionalLight(0xffe6cc,1.2)
 key.position.set(-5,8,2)
 room.add(board,key,new T.HemisphereLight(0xffe7d4,0x522927,.85))
 board.rotation.y=.18
 const flame=root.getObjectByName('Flame')
 flame.scale.y=1.48
 flame.position.y=-.63
 flame.material=new T.MeshBasicMaterial({color:0xffffdc})
 root.getObjectByName('Wax').material.emissive.set(0x9a5019)
 room.add(root)
 root.add(light)
 const texture=document.createElement('canvas')
 texture.width=texture.height=128
 const ctx=texture.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
 fade.addColorStop(0,'white')
 fade.addColorStop(.52,'#ffffffaa')
 fade.addColorStop(1,'#ffffff00')
 ctx.fillStyle=fade
 ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(texture)
 function shade(parent,x,z,w,h){
   const shadow=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
     map,transparent:true,color:0x100304,opacity:.85,depthWrite:false
   }))
   shadow.rotation.x=-PI/2
   shadow.position.set(x,.012,z)
   parent.add(shadow)
 }
 const halo=new T.Sprite(new T.SpriteMaterial({map,color:0xff9a22,opacity:.52,blending:T.AdditiveBlending,depthWrite:false}))
 halo.position.set(0,2.05,0)
 halo.scale.setScalar(2.6)
 root.add(halo)
 shade(root,-.18,.2,3.8,3.4)
 shade(room,-.7,-1,10,12)
 shade(room,-.2,4.6,4,8)
 const points=[[.12,.33],[.25,.12],[.14,.69],[.2,.77],[.85,.56],[.79,.65],[.86,.83],[.33,.92]]
 const petals=points.map((_,i)=>{
   const group=new T.Group()
   const leaf=petal.clone()
   leaf.rotation.y=i*2.39
   leaf.position.y=.045
   group.add(leaf)
   shade(group,-.06,.08,1.45,1.3)
   room.add(group)
   return group
 })
 petal.removeFromParent()
 return function render(){
   const w=13*Math.max(camera.aspect,1),h=13*Math.max(1/camera.aspect,1)
   Object.assign(lens,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
   lens.updateProjectionMatrix()
   board.scale.set(Math.max(16,w*.65+h*.18),.2,Math.max(16,h*.8+w*.15))
   root.position.set(.365*w,0,-Math.max(.255*h,.38*h-1.6)/.8)
   petal.material.color.set([0xb80934,0xee9bad,0xffe3ba,0xfffaf4,0xff9675,0xb384da][tone])
   points.forEach(([a,b],i)=>{
     petals[i].position.set((a-.5)*w,0,(b-.5)*h/.8)
     petals[i].scale.setScalar(.68+i%3*.13)
   })
   renderer.render(room,lens)
 }
}
let tablePass,loadingTable
function draw(){
 if(!candle.visible||!tablePass)return renderer.render(scene,camera)
 const pending=renderer.shadowMap.needsUpdate
 renderer.shadowMap.needsUpdate=false
 tablePass()
 renderer.shadowMap.needsUpdate=pending
 renderer.autoClear=false
 renderer.clearDepth()
 renderer.render(scene,camera)
 renderer.autoClear=true
}
function prepareTable(){
 if(loadingTable)return
 loadingTable=new GLTFLoader().loadAsync('./table.glb').then(({scene:root})=>{
   tablePass=makeTable(root)
   $('#stage').classList.add('modeled')
   if(frame)reveal()
   else fit()
 }).catch(console.warn)
}
// Take the bouquet alone for the PDF, independent of screen shape and zoom.
export function portrait(){
 const lens=new T.PerspectiveCamera(29,820/980,.1,120)
 const target=V(0,-1.23,0)
 lens.position.set(.03,.68,1).normalize().multiplyScalar(count===12?30:26).add(target)
 lens.lookAt(target)
 const canvas=document.createElement('canvas')
 canvas.width=820
 canvas.height=980
 const size=renderer.getSize(new T.Vector2())
 try{
   renderer.setSize(820/renderer.getPixelRatio(),980/renderer.getPixelRatio(),false)
   renderer.render(scene,lens)
   canvas.getContext('2d').drawImage(renderer.domElement,0,0,820,980)
 }finally{
   renderer.setSize(size.x,size.y,false)
   draw()
 }
 return canvas
}
// Photograph the selected arrangement from above without moving the user's camera.
export function backdrop(canvas){
 const src=renderer.domElement
 const aspect=src.width/src.height
 const width={3:7.8,7:9.1,12:10.45}[count]
 const half=width/2*Math.max(1,aspect)
 const lens=new T.OrthographicCamera(-half,half,half/aspect,-half/aspect,.1,80)
 lens.position.set(-1.6,18,5)
 lens.lookAt(0,1.3,0)
 lens.rotateZ(.19)
 const side=Math.min(src.width,src.height)
 canvas.width=canvas.height=Math.min(1440,side)
 renderer.render(scene,lens)
 canvas.getContext('2d').drawImage(src,(src.width-side)/2,(src.height-side)/2,side,side,0,0,canvas.width,canvas.height)
 draw()
}
controls.addEventListener('change',draw)
function fit(){
 const {clientWidth:w,clientHeight:h}=$('#stage')
 if(!w||!h)return
 renderer.setSize(w,h)
 camera.clearViewOffset()
 camera.aspect=w/h
 if(candle.visible&&tablePass)camera.setViewOffset(w,h,.032*w,Math.min(.075,Math.max(0,.14*(1-camera.aspect)))*h,w,h)
 camera.updateProjectionMatrix()
 const distance=Math.max(candle.visible&&tablePass?14.8:12.9,({3:9.2,7:10.7,12:12.8}[count])/camera.aspect)/(2*Math.tan(Math.PI*29/360))
 controls.maxDistance=distance*2
 controls.target.set(0,-1.23,0)
 camera.position.set(.03,.68,1).normalize().multiplyScalar(distance).add(controls.target)
 controls.update()
 draw()
}
$('#reset').onclick=fit
if($('#save'))$('#save').onclick=async()=>{
 const b=$('#save')
 b.disabled=true
 try{
  const result=await new GLTFExporter().parseAsync(bouquet,{binary:true})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([result],{type:'model/gltf-binary'}))
  a.download='Bloomfy-'+count+'-'+['Rubin','Puder','Krem','Biel','Brzoskwinia','Bez'][tone]+'.glb'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(err){console.error(err);alert('Nie udało się zapisać modelu.')}
 finally{b.disabled=false}
}

$('#stage').replaceChildren(renderer.domElement)
export function update(size,color,evening,wrap,ribbon){
  const changed=candle.visible!==!!evening
  if(evening)prepareTable()
  candle.visible=!!evening
  const rebuild=count!==size || !bouquet.children.length
  count=size
  tone=color
  recolor(wrap,ribbon)
  if(rebuild)arrange()
  if(rebuild||changed)fit()
  else draw()
}
let frame=0
export function stop(){
 if(!frame)return
 cancelAnimationFrame(frame)
 frame=0
 fit()
}
export function reveal(){
 stop()
 fit()
 const offset=camera.position.clone().sub(controls.target)
 const start=performance.now()
 function move(now){
   const t=Math.min(1,(now-start)/2450), left=(1-t)**3
   camera.position.copy(offset).multiplyScalar(1+.26*left)
     .applyAxisAngle(up,-.68*left).add(controls.target)
   camera.lookAt(controls.target)
   draw()
   frame=t<1?requestAnimationFrame(move):0
 }
 move(start)
}
controls.addEventListener('start',stop)
$('#reset').onclick=()=>{stop();fit()}
new ResizeObserver(()=>{if(!frame)fit()}).observe($('#stage'))

