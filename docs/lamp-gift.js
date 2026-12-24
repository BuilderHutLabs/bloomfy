// What their lantern brings, hung from giftPivot (which swings under it like a pendulum and faces the viewer).
// The letter is an envelope on two ribbons; it fades in as the lantern comes back and glows in its light.
// The bouquet is the sender's own, built from the link's recipe by the bouquet page's builder and hung by two
// ribbons; with both, a smaller envelope is tucked at a slant into the side of its paper.
import * as T from './three.js'
import {GLTFLoader} from './loader.js'
import {createBouquetBuilder} from './bouquetbuild.js'
import {GIFT} from './lanternlink.js'
import {ease,petalU} from './lamp-shared.js'

// the envelope: laid paper with fibres, a thin gold border, a shaded flap and a wax seal with an embossed heart
function envelopeTexture(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=680
 const c=canvas.getContext('2d'),W=1024,H=680
 const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)}
 // paper
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#F7ECDA');g.addColorStop(1,'#EBDAC0')
 rr(8,8,W-16,H-16,14);c.fillStyle=g;c.fill()
 c.save();rr(8,8,W-16,H-16,14);c.clip()
 for(let i=0;i<5200;i++){                         // fibres and specks
  const x=Math.random()*W,y=Math.random()*H,l=2+Math.random()*9,a=Math.random()*Math.PI
  c.strokeStyle=`rgba(${120+Math.random()*60|0},${95+Math.random()*40|0},${60+Math.random()*30|0},${.04+Math.random()*.06})`
  c.lineWidth=.6+Math.random()*.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
 }
 for(let y=12;y<H;y+=7){c.fillStyle='rgba(255,255,255,.035)';c.fillRect(0,y,W,1.2)}   // laid lines
 g=c.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(90,55,25,.20)')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 // the lower folds
 c.strokeStyle='rgba(150,115,80,.35)';c.lineWidth=3
 c.beginPath();c.moveTo(16,H-14);c.lineTo(W*.42,H*.50);c.moveTo(W-16,H-14);c.lineTo(W*.58,H*.50);c.stroke()
 // the flap, a touch lighter, casting a soft shadow
 c.save();c.shadowColor='rgba(80,45,20,.35)';c.shadowBlur=22;c.shadowOffsetY=8
 c.beginPath();c.moveTo(10,12);c.lineTo(W/2,H*.60);c.lineTo(W-10,12);c.closePath()
 g=c.createLinearGradient(0,0,0,H*.6);g.addColorStop(0,'#FAF1E2');g.addColorStop(1,'#EFE0C8');c.fillStyle=g;c.fill();c.restore()
 c.strokeStyle='rgba(140,105,70,.45)';c.lineWidth=2.5;c.beginPath();c.moveTo(12,14);c.lineTo(W/2,H*.60);c.lineTo(W-12,14);c.stroke()
 c.restore()
 // thin double gold border
 for(const [inset,wd] of [[26,3.2],[36,1.4]]){
  g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#B88A3E');g.addColorStop(.35,'#F2D48B');g.addColorStop(.6,'#C29546');g.addColorStop(1,'#EBC873')
  c.strokeStyle=g;c.lineWidth=wd;rr(inset,inset,W-inset*2,H-inset*2,10);c.stroke()
 }
 // wax seal: an uneven blob with drips, a raised rim and an embossed heart
 const cx=W/2,cy=H*.60,R=74
 c.save();c.shadowColor='rgba(40,10,10,.45)';c.shadowBlur=16;c.shadowOffsetY=6
 c.beginPath()
 for(let k=0;k<=72;k++){const a=k/72*Math.PI*2,r=R*(1+.06*Math.sin(a*5+1)+.04*Math.sin(a*9+2)+(Math.random()-.5)*.02);c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}
 g=c.createRadialGradient(cx-24,cy-26,6,cx,cy,R*1.1);g.addColorStop(0,'#B53A52');g.addColorStop(.55,'#8A1E36');g.addColorStop(1,'#5C0E22')
 c.fillStyle=g;c.fill();c.restore()
 c.lineWidth=7;c.strokeStyle='rgba(60,8,20,.55)';c.beginPath();c.arc(cx,cy,R*.72,0,7);c.stroke()
 c.lineWidth=2.5;c.strokeStyle='rgba(230,140,150,.35)';c.beginPath();c.arc(cx-1.5,cy-2,R*.72,Math.PI*.95,Math.PI*1.75);c.stroke()
 const heartPath=(x,y,s)=>{c.beginPath();c.moveTo(x,y+s*.95);c.bezierCurveTo(x-s*1.25,y+s*.15,x-s*.85,y-s*.85,x,y-s*.3);c.bezierCurveTo(x+s*.85,y-s*.85,x+s*1.25,y+s*.15,x,y+s*.95)}
 heartPath(cx+2.5,cy+3,34);c.fillStyle='rgba(50,5,15,.65)';c.fill()           // shadow of the relief
 heartPath(cx,cy,34);g=c.createLinearGradient(cx-30,cy-30,cx+30,cy+30);g.addColorStop(0,'#C9506A');g.addColorStop(1,'#7B1830');c.fillStyle=g;c.fill()
 heartPath(cx-1,cy-1.5,34);c.lineWidth=2;c.strokeStyle='rgba(255,190,200,.35)';c.stroke()
 // little gold eyelets where the ribbons hold the envelope
 for(const x of [W*.12,W*.88]){g=c.createRadialGradient(x-3,30,1,x,34,13);g.addColorStop(0,'#FBE7A8');g.addColorStop(1,'#A67A2E');c.fillStyle=g;c.beginPath();c.arc(x,34,12,0,7);c.fill();c.fillStyle='#3a2410';c.beginPath();c.arc(x,34,5,0,7);c.fill()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}

// two ribbons from the lantern's rim down to what it carries; hold(l,r) moves their lower ends (pivot space)
function hangRibbons(pivot){
 const mat=new T.LineBasicMaterial({color:new T.Color(1.,.72,.45),transparent:true,opacity:0})
 const geometry=new T.BufferGeometry().setFromPoints([new T.Vector3(-.14,0,0),new T.Vector3(),new T.Vector3(.14,0,0),new T.Vector3()])
 const ribbons=new T.LineSegments(geometry,mat)
 ribbons.renderOrder=15
 ribbons.frustumCulled=false            // the ends move after the bounds would be measured
 pivot.add(ribbons)
 const pos=geometry.attributes.position
 return {
  hold(l,r){pos.setXYZ(1,l.x,l.y,l.z);pos.setXYZ(3,r.x,r.y,r.z);pos.needsUpdate=true},
  fade(show){mat.opacity=show*.8},
 }
}

// the envelope; open() is what a tap on it does. On its own it hangs from the ribbons by its gold eyelets;
// tucked, a smaller one sits at a slant in the side of the bouquet's paper.
function hangEnvelope(pivot,open,tucked){
 const mat=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,
  uniforms:{tMap:{value:envelopeTexture()},uGlow:{value:0},uFade:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tMap;uniform float uGlow,uFade;varying vec2 vUv;
  void main(){vec4 t=texture2D(tMap,vUv);
   float top=smoothstep(.0,1.,vUv.y);
   float light=.04+uGlow*(.14+.42*top*top);
   vec3 warm=mix(vec3(1.,.74,.50),vec3(1.,.86,.66),top);
   gl_FragColor=vec4(t.rgb*light*warm,t.a*uFade);}`
 })
 const envelope=new T.Mesh(new T.PlaneGeometry(.40,.266),mat)
 if(tucked){envelope.scale.setScalar(.40);envelope.position.set(.13,-.585,.10)}
 else envelope.position.set(0,-.62,0)
 const slant=tucked?-.42:0
 envelope.renderOrder=15
 pivot.add(envelope)
 return {
  target:{kind:'envelope',object:envelope,open},
  update(t,show,ignite){
   mat.uniforms.uFade.value=show;mat.uniforms.uGlow.value=ignite
   envelope.rotation.z=slant+Math.sin(t*1.1)*.025
  },
 }
}

// ---------- the bouquet ----------
// The builder changes the roses it is given, so this page loads heads.glb for itself.
export const loadHeads=()=>new GLTFLoader().loadAsync('heads.glb').then(gltf=>gltf.scene)

const POSY_SCALE=.055
// The bouquet's own light, kept close to white so the sender's roses, paper and ribbon read as they do in the
// creator; the film's grade and the lanterns' bloom still warm it. Their lantern above is the key (k times
// ignite), the lake of lanterns below and in front adds a warmer light (k times the swarm), and a cool night sky
// lifts the shadows enough that light roses do not turn brown in them.
const POSY_LIGHT={
 lamp:{color:0xffefe0,k:.8},
 lake:{color:0xffd6b4,k:1.1},
 sky:{color:0xc0c4e0,ground:0x3c3028,k:1.3},
 paper:.86,                              // the paper a touch darker at night
}
// the ribbons hold the bouquet at the back of its paper rim, clear of the roses (in the builder's units)
const POSY_HOLD=[new T.Vector3(-2.7,1.2,-1.7),new T.Vector3(2.7,1.2,-1.7)]
// The lantern's warmth through thin petals, leaves and gypsophila, strongest where the lantern is behind the
// surface as you see it. The lantern is the only point light in the scene, so pointLights[0] is its direction.
const glowThrough={value:0}
function translucent(mat,rose,gyps=false){
 mat.customProgramCacheKey=()=>rose?'lamp-velvet':gyps?'lamp-petal':'lamp-leaf'
 const tint=rose?'diffuseColor.rgb*diffuseColor.rgb':gyps?'diffuseColor.rgb*.35':'diffuseColor.rgb*vec3(.62,.85,.23)*.5'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uBack=glowThrough
  shader.fragmentShader='uniform float uBack;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float through=1.;
   #if NUM_POINT_LIGHTS > 0
    through=.4+.6*max(0.,dot(-normal,normalize(pointLights[0].position+vViewPosition)));
   #endif
   totalEmissiveRadiance+=${tint}*uBack*through;`)
 }
}
// rose petals keep their colours and folds and gain a velvet sheen at grazing angles
function velvetPetals(heads){
 const made=new Map()
 heads.traverse(o=>{
  if(!o.isMesh||o.material.name!=='Velvet')return
  const m=o.material
  if(!made.has(m))made.set(m,new T.MeshPhysicalMaterial({name:'Velvet',vertexColors:m.vertexColors,color:m.color,normalMap:m.normalMap,
   metalness:0,side:T.DoubleSide,sheen:1,sheenRoughness:.42}))
  o.material=made.get(m)
 })
 return [...made.values()]
}
// the sheen takes the petals' own hue (their average colour once recoloured), so it lifts their edges without
// turning them pink
function sheenFromPetals(heads,petals){
 let r=0,g=0,b=0
 heads.traverse(o=>{
  if(!o.isMesh||o.material.name!=='Velvet')return
  const c=o.geometry.attributes.color
  for(let i=0;i<c.count;i++){r+=c.getX(i);g+=c.getY(i);b+=c.getZ(i)}
 })
 const top=Math.max(r,g,b)||1
 for(const m of petals)m.sheenColor.setRGB(r/top,g/top,b/top)
}

// The bouquet for recipe {count, tone, wrap, ribbon}, its roses turned towards you. Its lights go into world:
// their lantern from just above, the lake full of lanterns from below and in front, a little night sky from
// overhead (the rest of the scene draws its own light, so they touch only the bouquet). The roses' dew glints
// in directionalLights[0], the lake's light. pivot's parent is the frame that follows their lantern.
function hangPosy(pivot,{heads,recipe,world,anisotropy}){
 const petals=velvetPetals(heads)
 const builder=createBouquetBuilder({T,heads,anisotropy,translucent})
 builder.recolor(recipe)
 builder.arrange(recipe.count)
 for(const m of petals)m.roughness=.6
 sheenFromPetals(heads,petals)
 for(const m of builder.materials.paper){m.color.multiplyScalar(POSY_LIGHT.paper);m.roughness=.92}
 const model=builder.group
 model.scale.setScalar(POSY_SCALE)
 model.position.set(0,3.2*POSY_SCALE,0)
 model.updateMatrix()
 model.traverse(o=>{if(o.isMesh)o.renderOrder=14})
 const posy=new T.Group()
 posy.position.set(0,-.48,0)
 posy.visible=false
 posy.add(model)
 pivot.add(posy)
 const {lamp:L,lake:W,sky:S}=POSY_LIGHT
 const lamp=new T.PointLight(L.color,0,4,2),lake=new T.DirectionalLight(W.color,0),sky=new T.HemisphereLight(S.color,S.ground,S.k)
 world.add(lamp,lake,lake.target,sky)
 const frame=pivot.parent,toYou=new T.Vector3()
 return {
  // where the ribbons hold it now, in pivot space
  ends(l,r){
   posy.updateMatrix()
   l.copy(POSY_HOLD[0]).applyMatrix4(model.matrix).applyMatrix4(posy.matrix)
   r.copy(POSY_HOLD[1]).applyMatrix4(model.matrix).applyMatrix4(posy.matrix)
  },
  update(t,show,ignite){
   posy.visible=show>.01
   posy.rotation.set(.62+Math.sin(t*.7)*.03,Math.sin(t*.45)*.05,Math.sin(t*.9)*.04)
   lamp.position.copy(frame.position).y+=.12
   lamp.intensity=ignite*L.k
   lake.position.copy(frame.position).addScaledVector(toYou.set(0,0,1).applyQuaternion(frame.quaternion),2).y-=1.5
   lake.target.position.copy(frame.position)
   lake.intensity=W.k*petalU.uSwarm.value
   glowThrough.value=ignite*.10
  },
 }
}

// options: {gift, words, recipe, heads, world, anisotropy, openLetter}.
// - GIFT.LETTER hangs the envelope on the ribbons; its tap calls openLetter().
// - GIFT.BOUQUET hangs the bouquet for recipe {count, tone, wrap, ribbon} on the ribbons. It needs heads (the
//   heads.glb scene, from loadHeads()), world (where its lights go) and the renderer's anisotropy.
// - GIFT.BOTH hangs the bouquet with the envelope tucked into it.
// Without heads nothing of the bouquet hangs (lampiony.js decides what comes instead).
// Nothing is tappable but the envelope for now, and the words are not drawn yet.
// Everything shows only once their lantern is called back, then fades in.
export function mountGift(pivot,{gift=null,recipe=null,heads=null,world=null,anisotropy=1,openLetter=()=>{}}={}){
 const posy=(gift===GIFT.BOUQUET||gift===GIFT.BOTH)&&heads&&recipe?hangPosy(pivot,{heads,recipe,world,anisotropy}):null
 const envelope=gift===GIFT.LETTER||gift===GIFT.BOTH?hangEnvelope(pivot,openLetter,!!posy):null
 const ribbons=posy||envelope?hangRibbons(pivot):null
 const parts=[posy,envelope].filter(Boolean),targets=envelope?[envelope.target]:[]
 // without the bouquet the envelope hangs by its gold eyelets
 if(envelope&&!posy)ribbons.hold(new T.Vector3(-.152,-.497,0),new T.Vector3(.152,-.497,0))
 const l=new T.Vector3(),r=new T.Vector3()
 return {
  // what a tap can reach: {kind, object, open()}
  targets:()=>targets,
  update(t,since,ignite){
   const show=ease((since-1)/3)          // nothing until the lantern is called back, then it fades in
   for(const p of parts)p.update(t,show,ignite)
   if(posy){posy.ends(l,r);ribbons.hold(l,r)}
   ribbons?.fade(show)
  },
 }
}
