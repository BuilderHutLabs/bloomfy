import * as T from './three.js'
import {GLTFLoader} from './loader.js'
import {OrbitControls} from './orbit.js'
import {GLTFExporter} from './exporter.js'
import {createLetterObjects,SIZE} from './letter3d.js'
import {aroundBouquet} from './letterplace.js'
const $=s=>document.querySelector(s)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.1,120)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.transmissionResolutionScale=.5
const controls=new OrbitControls(camera,renderer.domElement)
controls.enablePan=false
controls.minDistance=5
renderer.shadowMap.enabled=true
// Filter moments once per arrangement where floating-point targets work.
const soft=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
renderer.shadowMap.type=soft?T.VSMShadowMap:T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
// A broad window, cool sky fill and a warmer edge light. Only the key
// casts a shadow; the arrangement is static, so its map can be reused.
const sky=new T.HemisphereLight()
const windowLight=new T.DirectionalLight()
const rim=new T.DirectionalLight()
const bounce=new T.DirectionalLight()
const candle=new T.PointLight(0xffb45c,48,15)
candle.position.set(5.2,4.7,.35)
windowLight.position.set(-6,9,5)
rim.position.set(3,6,-7)
bounce.position.set(4,1,6)
scene.add(sky,windowLight,rim,bounce,candle)
windowLight.castShadow=true
const shadow=windowLight.shadow
shadow.mapSize.set(1024,1024)
Object.assign(shadow.camera,{left:-8,right:8,bottom:-9,top:8,near:.1,far:28})
shadow.camera.updateProjectionMatrix()
shadow.bias=soft ? -.00165 : -.00065
shadow.normalBias=.018
shadow.radius=soft ? 2.65 : 2.3
shadow.blurSamples=8
shadow.intensity=.79

function illuminate(evening){
 candle.visible=!!evening
 sky.color.set(evening?0xffede5:0xfffbf7)
 sky.groundColor.set(evening?0xae6150:0xe9c5b7)
 sky.intensity=evening ? 1.03 : 1.22
 windowLight.color.set(evening?0xffeddb:0xfff6ed)
 windowLight.intensity=evening ? 1.55 : 2.55
 rim.color.set(evening?0xffb66b:0xffefd7)
 rim.intensity=evening ? 1.54 : 1.76
 bounce.color.set(evening?0xffc7a2:0xe9f3ff)
 bounce.intensity=evening ? .5 : .68
}
// Scatter light through the back of thin surfaces. Use the actual lights
// in view space, so rotating the camera doesn't rotate the light source.
function translucent(mat,rose,gyps=false){
 mat.customProgramCacheKey=()=>rose?'rose-velvet':gyps?'ivory-petal':'leaf-blade'
 mat.onBeforeCompile=shader=>{
   const scatter=gyps?`
     float edge=smoothstep(.22,1.,vMapUv.y);
     outgoingLight+=diffuseColor.rgb*backlight*(.12+.26*edge);
     outgoingLight+=vec3(.045,.044,.042)*edge;
   `:rose?`
     float lip=1.-smoothstep(.0,.28,vNormalMapUv.y);
     float velvet=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight-=totalSpecular*.32;
     outgoingLight+=diffuseColor.rgb*backlight*vec3(1.,.61,.48)*(.045+.12*lip);
     outgoingLight+=sqrt(diffuseColor.rgb)*(.014+.09*lip)*velvet;
   `:`
     float rib=abs(vMapUv.x-.5);
     float thin=smoothstep(.0,.12,rib)*(.48+.52*vMapUv.y);
     outgoingLight+=diffuseColor.rgb*backlight*vec3(.62,.85,.23)*(.1+.34*thin);
   `
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 backlight=vec3(0.);
     #if NUM_DIR_LIGHTS > 0
       for(int i=0;i<NUM_DIR_LIGHTS;i++){
         float wrap=max(0.,dot(-normal,directionalLights[i].direction));
         backlight+=directionalLights[i].color*wrap;
       }
     #endif
     #if NUM_POINT_LIGHTS > 0
       vec3 toFlame=pointLights[0].position+vViewPosition;
       float flame=max(0.,dot(-normal,normalize(toFlame)));
       backlight+=pointLights[0].color*flame/max(1.,dot(toFlame,toFlame));
     #endif
     ${scatter}
     // Roll off bright edges without losing the green and blue in darker petals.
     float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
     float excess=max(peak-.67,0.);
     outgoingLight*=1.-(excess*excess)/((.33+excess)*max(.001,peak));
     #include <opaque_fragment>
   `)
 }
}
const gltf=await new GLTFLoader().loadAsync('./heads.glb')
const {sin,cos,PI}=Math, tau=2*PI,V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
const bouquet=new T.Group()
scene.add(bouquet)
// The letter lives beside the arrangement, so rebuilding the bouquet keeps it.
const keepsake=new T.Group(),letterObjects=createLetterObjects(T)
keepsake.add(letterObjects.envelope,letterObjects.tag)
scene.add(keepsake)

let count=7,tone=0
const material=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const stem=material(0x435535)
const paper=[material(0xb88178),material(0xf6dfc7),material(0xe6b8a8)],gold=material(0xdeae66,.34,.45)
const satin=new T.MeshPhysicalMaterial({color:0x871637,side:T.DoubleSide,roughness:.34,sheen:1,sheenColor:0xff9ca2,sheenRoughness:.44})
const originals=new Map()
gltf.scene.traverse(o=>{
 // Tiny drops need bright specular highlights without another transmission pass.
 if(o.isMesh&&o.material.name!=='Velvet'){
   o.geometry.deleteAttribute('color')
   o.material=new T.MeshPhysicalMaterial({
     name:'Dew',color:0xfffaff,transparent:true,opacity:.115,depthWrite:false,
     roughness:.16,ior:1.333,clearcoat:1,clearcoatRoughness:.15
   })
   // Transparent centres with a glint that follows the key light.
   o.material.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 eye=normalize(vViewPosition);
       float edge=pow(1.-abs(dot(eye,normal)),2.);
       vec3 halfway=normalize(eye+directionalLights[0].direction);
       float glint=smoothstep(.88,.995,dot(normal,halfway));
       diffuseColor.a=.024+.21*edge+.54*glint;
       outgoingLight=mix(outgoingLight*.63,directionalLights[0].color*.66,glint);
       #include <opaque_fragment>
     `)
   }
 }
 if(o.material?.name==='Velvet'){
   originals.set(o.geometry,o.geometry.attributes.color.array.slice())
   o.material.shadowSide=T.DoubleSide
   o.material.roughness=.77
   o.material.normalScale.set(.62,-.62)
   translucent(o.material,true)
 }
})
function mesh(g,m){
 const obj=new T.Mesh(g,m)
 obj.castShadow=obj.receiveShadow=true
 bouquet.add(obj)
 return obj
}
function surface(n,m,fn,mat){
 const pos=[],idx=[],uv=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=pos.length/3
   pos.push(...fn(i/n,j/m).toArray())
   if(mat.map)uv.push(i/n,j/m)
   if(i*j)idx.push(k-m-2,k-1,k,k,k-m-1,k-m-2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 if(mat.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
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
// A tile of fine fibres in paper, or closely spaced threads in satin.
// Using a colour map keeps the weave in exported GLBs as well.
function weave(silk){
 const tile=document.createElement('canvas')
 tile.width=tile.height=256
 const ctx=tile.getContext('2d')
 let seed=185
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,256,256)
 for(let i=0;i<18000;i++){
   const x=rand()*256,y=rand()*256
   ctx.fillStyle='rgba(67,43,33,'+rand()*(silk ? .085 : .15)+')'
   if(silk)ctx.fillRect(x,y,rand()*8,.6)
   else ctx.fillRect(x,y,1+rand()**8*7,1)
 }
 const map=new T.CanvasTexture(tile)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 return map
}
const fibre=weave(false)
for(const sheet of paper){
 sheet.map=fibre
 sheet.roughness=.85
}
satin.map=weave(true)
satin.sheen=.68
satin.roughness=.29
function wrapping(R){
 // Stagger the corners of overlapping sheets, gathered at the waist.
 for(let layer=0;layer<3;layer++){
   const n=layer===1?6:5
   for(let j=0;j<n;j++){
     const phase=j*2.39+layer*1.72
     const sheet=(t,v)=>{
       const u=2*t-1
       const a=tau*(j+.5)/n+layer*.57+u*(PI/n+.115)+(.17+.08*sin(phase))*v
       const corner=1-Math.abs(u-.19*sin(phase))
       const crease=.093*sin(3*PI*t+phase)+.042*sin(7*PI*t+.6*phase)
       const h=4.18-layer*.44-1.1*cos(a)+Math.max(0,R-2.85)*1.12*Math.max(0,cos(a))**3
       const height=h+.14*layer*Math.max(0,cos(a))**4+.91*corner+.19*sin(phase)+.14*u+.06*sin(4*PI*t)
       const radius=.49+layer*.042+(R+.225*layer-.8)*v**1.95
         +crease*(.44+.74*v)+(.19*corner+.15*u)*v**4
       return polar(a,radius,-4.42+height*v)
     }
     surface(32,16,sheet,paper[layer])
     surface(32,1,(t,v)=>sheet(t,1+.005*v),gold)
   }
 }
 surface(160,12,(t,v)=>{
   const a=t*tau+.12*v
   const gather=.15*sin(a*11)+.052*sin(a*22+.6)+.047*cos(a*7)
   return polar(a,.56+.75*v+gather*(.23+v),-4.4-v*(2.2+.22*sin(t*tau*5)+.1*cos(a*8)))
 },paper[2])
 surface(96,10,(t,v)=>polar(t*tau,.705+.035*sin(v*PI)+.015*cos(5*PI*v+t*tau),-4.72+.65*v+.04*sin(t*tau*2)),satin)
 // Both sides of each loop return to the knot. The ribbon narrows and
 // creases where it is pinched, then twists open into two notched tails.
 for(const side of [-1,1]){
   surface(64,16,(t,v)=>{
     const w=v-.5,s=sin(t*PI),fold=sin(t*tau)
     const pinch=.07*sin(5*PI*v+.6*side)*(1-s)**2
     const width=.34+.65*s
     const roll=.26*cos(PI*t)+.13*side-.12
     return V(side*(.06+(1.68+.12*side+.32*w)*s),
       -4.36+(.45+.12*side)*s+.245*fold+w*width*cos(roll)+pinch,
       1.08-.36*fold+.16*s+w*width*sin(roll)+.36*w*w+pinch)
   },satin)
   surface(52,16,(t,v)=>{
     const w=v-.5,twist=.84*sin(t*6.2+side*.8)+side*.22
     const width=.36+.31*sin(PI*t*.75)
     const notch=t**14*(.25-.69*Math.abs(w)+side*.09*w)
     return V(side*(.075+(1.07+.15*side)*t+.19*sin(7*t)+w*width*cos(twist)),
       -4.45-t*(2.22+.25*side)+notch+.12*w*sin(6*t),
       1.02+.86*t+.23*sin(7*t+.4*side)+w*width*sin(twist)+.27*w*w)
   },satin)
 }
 // A strip wrapped across the pinched loops, with rolled edges.
 surface(48,18,(t,v)=>{
   const a=t*tau,w=v-.5
   const fullness=1+.09*cos(PI*4*w)+.035*sin(PI*6*w+a)
   return V(.53*w+.074*sin(a),-4.37+.35*cos(a)*fullness+.095*w,
     1.18+.41*sin(a)*fullness+.06*w)
 },satin)
}
import {mergeGeometries} from './geometry.js'
import {greenery} from './greenery.js'
// Combine static decorations by material so each needs just one draw per pass.
function batch(){
 const groups=new Map()
 for(const o of bouquet.children){
   const g=o.geometry
   o.updateMatrix()
   g.applyMatrix4(o.matrix)
   if(!o.material.map)g.deleteAttribute('uv')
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
 batch()
 const crowns=[]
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
   // Reserve space around the petals before placing the sprays.
   const radius={Bud:.77,Half:1.04,Open:1.44}[type]*scale
   const center=V(0,1.12*scale,0).applyQuaternion(o.quaternion).add(p)
   crowns.push({center,radius})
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
 greenery(R,count,mesh,crowns)
 translucent(bouquet.getObjectByName("Leaves").material,false)
 translucent(bouquet.getObjectByName("Gypsophila").material,false,true)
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
     if(!tone)attr.setXYZ(k,x*(1-.18*depth),source[i+1],source[i+2])
     else{
       const warmth=tone===2 ? .24 : tone===3 ? .09 : .075
       attr.setXYZ(k,tint[0]*v*(1+depth*.09),tint[1]*v*(1-depth*warmth),tint[2]*v*(1-depth*warmth*1.35))
     }
   }
   attr.needsUpdate=true
 }
 satin.color.set([0x871637,0x9a5266,0x38594b,0xc79545,0xf3e7d4][ribbon])
 satin.sheenColor.set([0xff9ca2,0xffbecd,0x97caac,0xffdc87,0xfff6df][ribbon])
}
// Orthographic background pass keeps the table still while the bouquet orbits.
function makeTable(root){
 const room=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 lens.position.set(0,22,20)
 lens.lookAt(0,0,0)
 const board=root.getObjectByName('Table'),petal=root.getObjectByName('Petal')
 const light=new T.PointLight(0xffac54,3.8,13)
 light.position.set(0,2.4,0)
 const key=new T.DirectionalLight(0xffe6cc,1.2)
 key.position.set(-5,8,2)
 room.add(board,key,new T.HemisphereLight(0xffe7d4,0x522927,.85))
 board.rotation.y=.18
 // Bake soft wax transmission and reflected light into the fixed camera view.
 root.traverse(obj=>{
   if(!obj.isMesh||! /^(Wax|Drip|Saucer|Rim)/.test(obj.name))return
   const metal=/^(Saucer|Rim)/.test(obj.name)
   const pos=obj.geometry.attributes.position
   const colors=[]
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
     const angle=Math.atan2(z,x)
     if(metal){
       const band=Math.pow(.5+.5*cos(angle*5+.6),5)+.6*Math.pow(.5+.5*sin(angle*11),8)
       const glint=(.28+band*2.7)*(y>.23?1.5:1)
       colors.push(glint,glint*.79,glint*.51)
     }else{
       const warm=Math.min(1,Math.max(0,y-.21))
       const value=(.32+.76*warm)*(obj.name.startsWith('Drip')?1.28:1)
       colors.push(value,value*(.94-.36*warm),value*(.86-.65*warm))
     }
   }
   obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   obj.material.vertexColors=true
 })
 const wax=root.getObjectByName('Wax').material
 wax.emissive.set(0x562005)
 wax.color.multiplyScalar(.78)
 root.getObjectByName('Pool').material.emissive.set(0xa34b08)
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
 shade(root,-.18,.2,3.8,3.4)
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
 // The folded note lies on the table, so it stays still while the bouquet turns.
 const note=letterObjects.note,noteShade=new T.Group()
 shade(noteShade,0,0,4.8,3.6)
 room.add(note,noteShade)
 return function render(aspect=camera.aspect){
   const w=13*Math.max(aspect,1),h=13*Math.max(1/aspect,1)
   Object.assign(lens,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
   lens.updateProjectionMatrix()
   board.scale.set(Math.max(16,w*.65+h*.18),.2,Math.max(16,h*.8+w*.15))
   root.position.set(.365*w,0,-Math.max(.255*h,.38*h-1.6)/.8)
   petal.material.color.set([0xb80934,0xee9bad,0xffe3ba,0xfffaf4,0xff9675,0xb384da][tone])
   points.forEach(([a,b],i)=>{
     petals[i].position.set((a-.5)*w,0,(b-.5)*h/.8)
     petals[i].scale.setScalar(.68+i%3*.13)
   })
   noteShade.visible=note.visible
   if(note.visible){
     note.position.set((.3+letter.angle*.012-.5)*w,.035,(.8-.5)*h/.8)
     note.rotation.set(-PI/2,0,.32)
     noteShade.position.set(note.position.x-.12,0,note.position.z+.14)
     noteShade.rotation.y=.32
   }
   renderer.render(room,lens)
   noteRect=note.visible?screenBox(note,...SIZE.note,lens):null
   const tip=root.localToWorld(V(.058,1.37,0)).project(lens)
   return {x:(1+tip.x)/2,y:(1-tip.y)/2,unit:1/w}
 }
}
let tablePass,loadingTable
const backdropLayer=document.createElement('canvas')
backdropLayer.className='walnut'
backdropLayer.hidden=true
const still=matchMedia('(prefers-reduced-motion: reduce)')
let visible=false,timer,background
// Smooth deterministic gusts at independent time scales, also sampled by the movie.
function breeze(t,seed){
 const i=Math.floor(t),f=t-i
 const noise=n=>{
   const v=sin(n*127.1+seed*311.7)*43758.5453
   return 2*(v-Math.floor(v))-1
 }
 const a=noise(i)
 return a+(noise(i+1)-a)*f*f*(3-2*f)
}
function flameAt(t){
 const gust=breeze(t*.83,1)
 const flutter=breeze(t*4.6,2)
 const sway=.21*gust+.092*flutter+.046*breeze(t*8,3)
 const pulse=.47*breeze(t*1.7,4)+.26*flutter+.15*breeze(t*7,5)-.38*Math.abs(gust)
 return {sway,pulse,level:Math.max(-1,Math.min(1,pulse+.15))}
}
function lightBouquet(level){
 candle.intensity=48*(1+.58*level)
 // Warm fill reflected by the tabletop reaches the lower ribbon.
 bounce.intensity=.5+.19*level
}
function shadowAt(t){
 const {sway,pulse}=flameAt(t)
 return {x:-.028-.013*sway,y:.036+.004*pulse}
}
// Cache the defocused table. Only repaint a small square around the wick.
function captureTable(canvas){
 const {width:w,height:h}=canvas
 const pose=tablePass(w/h)
 const ctx=canvas.getContext('2d')
 const u=w*pose.unit,x=w*pose.x,y=h*pose.y
 const blur=Math.max(.6,u*.016),edge=Math.ceil(blur*3)
 ctx.filter='blur('+blur+'px)'
 ctx.drawImage(renderer.domElement,-edge,-edge,w+2*edge,h+2*edge)
 ctx.filter='none'
 // Keep the central band of wood in focus.
 const sharp=document.createElement('canvas')
 sharp.width=w;sharp.height=h
 const mask=sharp.getContext('2d')
 mask.drawImage(renderer.domElement,-edge,-edge,w+2*edge,h+2*edge)
 mask.globalCompositeOperation='destination-in'
 const focus=mask.createLinearGradient(0,0,0,h)
 for(const [at,color] of [[0,'transparent'],[.2,'#0002'],[.52,'black'],[.73,'black'],[1,'transparent']])focus.addColorStop(at,color)
 mask.fillStyle=focus
 mask.fillRect(0,0,w,h)
 ctx.drawImage(sharp,0,0)
 const patch=document.createElement('canvas')
 const left=Math.floor(x-u*3.4),top=Math.floor(y-u*3.8)
 patch.width=patch.height=Math.ceil(u*6.8)
 const base=patch.getContext('2d')
 base.drawImage(canvas,-left,-top)
 const cx=x+(1-2*pose.x)*edge,cy=y+(1-2*pose.y)*edge
 // Preserve fine details around the wick and brass despite the distant blur.
 mask.globalCompositeOperation='source-over'
 mask.drawImage(renderer.domElement,-edge,-edge,w+2*edge,h+2*edge)
 mask.globalCompositeOperation='destination-in'
 const detail=mask.createRadialGradient(cx,cy,1.36*u,cx,cy,1.95*u)
 detail.addColorStop(0,'black')
 detail.addColorStop(1,'transparent')
 mask.fillStyle=detail
 mask.fillRect(0,0,w,h)
 base.drawImage(sharp,-left,-top)
 return t=>{
   ctx.drawImage(patch,left,top)
   ctx.save()
   ctx.translate(cx,cy)
   ctx.scale(u,u)
   const {sway,pulse}=flameAt(t)
   ctx.globalCompositeOperation='lighter'
   function glow(dx,dy,r,color,amount){
     const gradient=ctx.createRadialGradient(dx,dy,0,dx,dy,r)
     gradient.addColorStop(0,color)
     gradient.addColorStop(1,'#ff760000')
     ctx.globalAlpha=amount
     ctx.fillStyle=gradient
     ctx.fillRect(dx-r,dy-r,2*r,2*r)
   }
   glow(sway*.5,-.22,2.95,'#ff8018',.22+.15*pulse)
   glow(sway,-.46,1.13,'#ffab3a',.51+.28*pulse)
   glow(sway*.4,.26,.68,'#ffb239',.41+.24*pulse)
   ctx.globalAlpha=1
   ctx.globalCompositeOperation='source-over'
   ctx.scale(1-.09*pulse,1+.16*pulse)
   const fire=ctx.createLinearGradient(0,0,0,-.96)
   fire.addColorStop(0,'#614aaa99')
   fire.addColorStop(.12,'#ffc252')
   fire.addColorStop(.28,'#ffffee')
   fire.addColorStop(.65,'#fffac9')
   fire.addColorStop(1,'#ff982d88')
   ctx.fillStyle=fire
   ctx.beginPath()
   ctx.moveTo(0,0)
   ctx.bezierCurveTo(-.29,-.19,-.085+sway*.47,-.54,sway,-.96)
   ctx.bezierCurveTo(.06+sway*.88,-.65,.29,-.19,0,0)
   ctx.fill()
   ctx.restore()
 }
}
// Once the camera settles, cache two exposures with identical geometry.
const lit=document.createElement('canvas')
lit.style.pointerEvents='none'
lit.hidden=true
let settle,filming=false
function cacheLight(){
 if(backdropLayer.hidden||filming||still.matches||document.hidden||!visible)return
 const src=renderer.domElement
 lit.width=src.width
 lit.height=src.height
 try{
   lightBouquet(1)
   renderer.render(scene,camera)
   lit.getContext('2d').drawImage(src,0,0)
   lightBouquet(-1)
   renderer.render(scene,camera)
   lit.hidden=false
 }finally{lightBouquet(0)}
 flicker()
}
function flicker(){
 clearTimeout(timer);timer=0
 if(!background||!visible||document.hidden||backdropLayer.hidden||filming)return
 const t=still.matches?0:performance.now()/1000
 background(t)
 const {x,y}=shadowAt(t)
 const style=renderer.domElement.style
 style.setProperty('--cast-x',100*x+'cqw')
 style.setProperty('--cast-y',100*y+'cqw')
 if(!lit.hidden)lit.style.opacity=(1+flameAt(t).level)/2
 if(!still.matches)timer=setTimeout(flicker,50)
}
function resume(){
 if(visible&&!document.hidden&&!filming&&!backdropLayer.hidden)draw()
 else flicker()
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe($('#stage'))
document.addEventListener('visibilitychange',resume)
still.addEventListener('change',resume)
let lastTone
function draw(){
 clearTimeout(settle)
 lit.hidden=true
 const src=renderer.domElement
 backdropLayer.hidden=!candle.visible||!tablePass
 if(!backdropLayer.hidden&&(lastTone!==tone||backdropLayer.width!==src.width||backdropLayer.height!==src.height)){
   backdropLayer.width=src.width
   backdropLayer.height=src.height
   const pending=renderer.shadowMap.needsUpdate
   renderer.shadowMap.needsUpdate=false
   try{background=captureTable(backdropLayer)}
   finally{renderer.shadowMap.needsUpdate=pending}
   lastTone=tone
   background(0)
 }
 if(!backdropLayer.hidden&&!filming){
   if(!timer)flicker()
   if(!still.matches){
     settle=setTimeout(cacheLight,160)
     lightBouquet(flameAt(performance.now()/1000).level)
   }
 }else if(lit.width)lit.width=0
 renderer.render(scene,camera)
 if(candle.visible)lightBouquet(0)
}
// ---------- The letter in the scene ----------
// letter.mode: 0 none, 1 envelope by the bouquet, 2 tag on the ribbon, 3 note on the table.
let letter={mode:0,open:0,angle:0},noteRect=null,lifted=null,letterHidden=false
// Step 0 sits beside the ribbon tails rather than behind them.
const LEAN_OFFSET=4,KNOT=V(0,-4.37,1.2)
const ray=new T.Raycaster()
function poseLetter(){
 const {envelope,tag,tagCard,thread,note}=letterObjects
 envelope.visible=letter.mode===1&&!letterHidden
 tag.visible=letter.mode===2&&!letterHidden
 note.visible=letter.mode===3&&!letterHidden
 if(letter.mode===1&&!lifted){
   const [x,y,z]=aroundBouquet(letter.angle+LEAN_OFFSET,2.15,-6.25)
   envelope.position.set(x,y,z)
   // Face outwards, turned towards the front so its address stays readable.
   envelope.lookAt(x+x/2.15,y,z+z/2.15+.9)
   envelope.rotateX(-.3)
 }
 if(letter.mode===2&&!lifted){
   tagCard.position.set(.82,-5.85,1.95)
   tagCard.rotation.set(-.08,.1,-.14)
   tagCard.updateMatrixWorld()
   const hole=tagCard.localToWorld(V(-.86,.04,0))
   thread.position.lerpVectors(KNOT,hole,.5)
   thread.scale.y=KNOT.distanceTo(hole)
   thread.quaternion.setFromUnitVectors(up,hole.clone().sub(KNOT).normalize())
 }
 renderer.shadowMap.needsUpdate=true
}
// The box of a flat card on screen, as fractions of the canvas.
function screenBox(obj,w,h,lens){
 obj.updateWorldMatrix(true,true)
 const at=(x,y)=>{const p=obj.localToWorld(V(x,y,0)).project(lens);return [(1+p.x)/2,(1-p.y)/2]}
 const corners=[at(-w/2,-h/2),at(w/2,-h/2),at(w/2,h/2),at(-w/2,h/2)]
 const left=at(-w/2,0),right=at(w/2,0),mid=at(0,0)
 const xs=corners.map(c=>c[0]),ys=corners.map(c=>c[1])
 return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys),cx:mid[0],cy:mid[1],dx:right[0]-left[0],dy:right[1]-left[1]}
}
function toClient(box){
 const r=renderer.domElement.getBoundingClientRect()
 const dx=box.dx*r.width,dy=box.dy*r.height
 return {x:r.left+box.cx*r.width,y:r.top+box.cy*r.height,width:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)}
}
// resetLetter() bumps the epoch, which stops any tween still running.
let epoch=0
function tween(ms,step){
 return new Promise(done=>{
   if(ms<=0||still.matches){step(1);draw();return done()}
   const start=performance.now(),mine=epoch
   function tick(now){
     if(mine!==epoch)return done()
     const t=Math.min(1,(now-start)/ms)
     step(t*t*(3-2*t))
     draw()
     if(t<1)requestAnimationFrame(tick)
     else done()
   }
   requestAnimationFrame(tick)
 })
}
let painted=''
export async function setLetter(next,text='',initials='',paper=0){
 letter={mode:next.mode,open:next.open,angle:next.angle}
 const key=JSON.stringify([text,initials,paper])
 if(key!==painted){painted=key;await letterObjects.paint(text,initials,paper)}
 poseLetter()
 draw()
}
export function letterAt(clientX,clientY){
 if(!letter.mode||letterHidden||lifted)return false
 const r=renderer.domElement.getBoundingClientRect()
 const fx=(clientX-r.left)/r.width,fy=(clientY-r.top)/r.height
 ray.setFromCamera(new T.Vector2(fx*2-1,1-fy*2),camera)
 if(letter.mode===3){
   // The note lies under the bouquet's layer, so flowers in front of it win.
   const n=noteRect,pad=.02
   const covered=ray.intersectObject(bouquet,true).some(h=>h.object.visible&&!h.object.material?.transparent)
   return !covered&&!!n&&fx>n.left-pad&&fx<n.right+pad&&fy>n.top-pad&&fy<n.bottom+pad
 }
 const hit=ray.intersectObjects([bouquet,keepsake],true).find(h=>h.object.visible&&!h.object.material?.transparent)
 return !!hit?.object.userData.letter
}
// Bring the letter in front of the camera; the page dims it from there (bloomfy.css).
// Resolves with the letter's place on screen so the DOM can take over.
export async function liftLetter(){
 if(lifted||letterHidden)return null
 stop()
 controls.enabled=false
 if(letter.mode===3){
   const box=noteRect
   letterHidden=true
   poseLetter()
   draw()
   return box?toClient(box):null
 }
 const card=letter.mode===1?letterObjects.envelope:letterObjects.tagCard
 const [w,h]=letter.mode===1?SIZE.envelope:SIZE.tag
 lifted={card,position:card.position.clone(),quaternion:card.quaternion.clone()}
 letterObjects.thread.visible=false
 const forward=camera.getWorldDirection(V())
 const liftDistance=w/(.55*2*Math.tan(PI*camera.fov/360)*Math.min(camera.aspect,1.25))
 const pose=new T.Object3D()
 pose.position.copy(camera.position).addScaledVector(forward,liftDistance)
 pose.quaternion.copy(camera.quaternion)
 pose.rotateZ(.05)
 await tween(800,t=>{
   card.position.lerpVectors(lifted.position,pose.position,t)
   card.quaternion.slerpQuaternions(lifted.quaternion,pose.quaternion,t)
 })
 return toClient(screenBox(card,w,h,camera))
}
// Put the letter back at once, e.g. when the presentation is cancelled mid-way.
export function resetLetter(){
 epoch++
 if(lifted){
   lifted.card.position.copy(lifted.position)
   lifted.card.quaternion.copy(lifted.quaternion)
   lifted.card.visible=true
   lifted=null
 }
 letterHidden=false
 letterObjects.thread.visible=true
 poseLetter()
 controls.enabled=true
 draw()
}
// While the DOM shows the opened letter, the object waits out of sight.
export function hideLetter(){
 if(lifted){lifted.card.visible=false;draw()}
}
export async function restLetter(){
 if(lifted){
   const {card,position,quaternion}=lifted
   card.visible=true
   const p=card.position.clone(),q=card.quaternion.clone()
   await tween(700,t=>{
     card.position.lerpVectors(p,position,t)
     card.quaternion.slerpQuaternions(q,quaternion,t)
   })
   lifted=null
   letterObjects.thread.visible=true
 }else{
   letterHidden=false
   poseLetter()
 }
 controls.enabled=true
 renderer.shadowMap.needsUpdate=true
 draw()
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
// Render the fixed background once per export, independent of the screen aspect.
export async function tablePhoto(width,height){
 if(!candle.visible)return null
 await loadingTable
 if(!tablePass)return null
 const photo=document.createElement('canvas')
 photo.width=width;photo.height=height
 const size=renderer.getSize(new T.Vector2())
 const ratio=renderer.getPixelRatio()
 try{
   renderer.setSize(width/ratio,height/ratio,false)
   photo.flicker=captureTable(photo)
   photo.flicker(0)
   return photo
 }finally{
   renderer.setSize(size.x,size.y,false)
   draw()
 }
}
export function castShadow(ctx,t=0){
 const {x,y}=shadowAt(t)
 const width=ctx.canvas.width
 ctx.shadowColor='#110303cf'
 ctx.shadowOffsetX=x*width
 ctx.shadowOffsetY=y*width
 ctx.shadowBlur=.046*width
}
export function filmCamera(){
 filming=true
 lit.hidden=true
 clearTimeout(settle)
 clearTimeout(timer);timer=0
 const lens=new T.PerspectiveCamera(29,820/980,.1,120)
 const target=V(0,-1.23,0)
 const distance=count===12?30:26
 renderer.setSize(820/renderer.getPixelRatio(),980/renderer.getPixelRatio(),false)
 return {
   frame(angle,t=0){
     if(candle.visible)lightBouquet(flameAt(t).level)
     lens.position.set(.03,.68,1).normalize().multiplyScalar(distance).applyAxisAngle(up,angle).add(target)
     lens.lookAt(target)
     renderer.render(scene,lens)
     return renderer.domElement
   },
   finish(){
     filming=false
     if(candle.visible)lightBouquet(0)
     fit()
   }
 }
}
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
 if(candle.visible&&tablePass)camera.setViewOffset(w,h,.032*w,0,w,h)
 camera.updateProjectionMatrix()
 const distance=Math.max(candle.visible&&tablePass?14.8:12.9,({3:9.2,7:10.7,12:12.8}[count])/camera.aspect)/(2*Math.tan(Math.PI*29/360))
 controls.maxDistance=distance*2
 controls.target.set(0,-1.23,0)
 camera.position.set(.03,.68,1).normalize().multiplyScalar(distance).add(controls.target)
 controls.update()
 draw()
}
$('#reset').onclick=fit
export async function model(){
 const data=await new GLTFExporter().parseAsync(bouquet,{binary:true})
 return new Blob([data],{type:'model/gltf-binary'})
}
if($('#save'))$('#save').onclick=async()=>{
 const b=$('#save')
 b.disabled=true
 try{
  const result=await model()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(result)
  a.download='Bloomfy-'+count+'-'+['Rubin','Puder','Krem','Biel','Brzoskwinia','Bez'][tone]+'.glb'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(err){console.error(err);alert('Nie udało się zapisać modelu.')}
 finally{b.disabled=false}
}

$('#stage').replaceChildren(renderer.domElement,backdropLayer,lit)
export function update(size,color,evening,wrap,ribbon){
  const changed=candle.visible!==!!evening
  if(evening)prepareTable()
  illuminate(evening)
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

