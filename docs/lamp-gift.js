// What their lantern brings, hung from giftPivot (which swings under it like a pendulum and faces the viewer).
// The letter is an envelope on two ribbons; it fades in as the lantern comes back and glows in its light.
// The bouquet is the sender's own, built from the link's recipe by the bouquet page's builder and hung by two
// ribbons; with both, a smaller envelope is tucked at a slant into the side of its paper. The bouquet can be
// turned in the close-up (lampiony.js). Words are not hung: they are written on the lantern (wordsTexture).
import * as T from './three.js'
import {GLTFLoader} from './loader.js'
import {createBouquetBuilder} from './bouquetbuild.js'
import {bouquetRadius} from './arrangement.js'
import {GIFT,fitWords} from './lanternlink.js'
import {ease,petalU} from './lamp-shared.js'

// The sender's words in the handwriting Bloomfy uses for letters, white on a 512x384 canvas, with a flourish
// under them; the lantern's shader turns them into brown ink on each of its flat sides (lamp-swarm.js).
// fitWords gives two lines; a long text may also go on three, whichever lets the letters be bigger, so they can be
// read on a phone. Each layout's size is measured: the widest line fills the side, and the lines fit its height.
// Caveat must already be loaded (the story's start waits for it).
const WORDS_W=480,WORDS_H=330,WORDS_MAX_PX=172
export function wordsTexture(text){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384
 const c=canvas.getContext('2d'),{lines:two,size}=fitWords(text)
 const sized=lines=>{
  c.font=`700 ${size}px Caveat, cursive`
  const widest=Math.max(1,...lines.map(l=>c.measureText(l).width))
  return {lines,px:Math.floor(Math.min(WORDS_MAX_PX,size*WORDS_W/widest,WORDS_H/((lines.length-1)*.85+.95)))}
 }
 let best=sized(two)
 const three=threeLines(text)
 if(three){const alt=sized(three);if(alt.px>best.px)best=alt}
 const {lines,px}=best
 c.fillStyle=c.strokeStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.lineJoin=c.lineCap='round'
 c.lineWidth=9
 c.font=`700 ${px}px Caveat, cursive`
 const step=px*.85,top=178-(lines.length-1)*step/2
 lines.forEach((line,i)=>{c.strokeText(line,256,top+i*step);c.fillText(line,256,top+i*step)})
 const fy=Math.min(368,top+(lines.length-1)*step+px*.5+22)
 c.beginPath();c.moveTo(150,fy);c.bezierCurveTo(220,fy-20,300,fy+22,362,fy-8);c.stroke()
 return new T.CanvasTexture(canvas)
}
// the words on three lines broken at spaces, the longest line as short as it can be (null for fewer than 3 words)
function threeLines(text){
 const w=String(text||'').trim().split(/\s+/).filter(Boolean),len=l=>[...l].length
 if(w.length<3)return null
 let best=null
 for(let i=1;i<w.length-1;i++)for(let j=i+1;j<w.length;j++){
  const lines=[w.slice(0,i).join(' '),w.slice(i,j).join(' '),w.slice(j).join(' ')]
  const longest=Math.max(...lines.map(len))
  if(!best||longest<best.longest)best={longest,lines}
 }
 return best.lines
}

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
  // radius: about how far the envelope reaches from its centre, in metres
  target:{kind:'envelope',object:envelope,open,radius:Math.hypot(.20,.133)*envelope.scale.x},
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
// the ribbons hold the bouquet at the back of its paper rim, clear of the roses (in the builder's units): just
// outside the rim, which grows with the bouquet's radius, at the same height for every size
const posyHold=count=>{
 const out=bouquetRadius(count)+.31
 return [new T.Vector3(-.846*out,1.2,-.533*out),new T.Vector3(.846*out,1.2,-.533*out)]
}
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
// open() is what a tap on it does (the close-up); turn(yaw, pitch) turns it in the close-up about its own centre,
// and focus is that centre at rest in pivot space, where the close-up looks.
// it hangs from the pivot this far down, a bigger bouquet a little lower so its roses stay clear of the lantern's rim
const hangAt=count=>new T.Vector3(0,-.48-(bouquetRadius(count)-bouquetRadius(3))*.04,0),TILT=.62
const turnQ=new T.Quaternion(),turnE=new T.Euler(0,0,0,'YXZ'),before=new T.Vector3(),after=new T.Vector3()
// For fitting the bouquet on screen: the points of the model (around centre, as it hangs: x right, y up, z towards
// you) that stick out furthest for a view whose half-width is 1/k of the distance, for a spread of k from a wide
// landscape view to a narrow portrait one, on all four sides. A view between two of those k is fitted to within a
// hair; the close-up's margin covers it.
const FIT_K=[.8,1,1.25,1.5,1.8,2.1,2.5,3,3.6,4.3,5.2,6.4]
function outline(model,centre,tilt){
 model.updateMatrixWorld(true)          // no parent yet: its world is posy's space
 const best=new Float32Array(FIT_K.length*4).fill(-Infinity),points=new Float32Array(FIT_K.length*4*3)
 const v=new T.Vector3()
 model.traverse(o=>{
  if(!o.isMesh)return
  const pos=o.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).sub(centre).applyEuler(tilt)
   for(let j=0;j<FIT_K.length;j++)for(let side=0;side<4;side++){
    const n=j*4+side,score=v.z+FIT_K[j]*(side===0?v.x:side===1?-v.x:side===2?v.y:-v.y)
    if(score>best[n]){best[n]=score;v.toArray(points,n*3)}
   }
  }
 })
 return points
}
function hangPosy(pivot,{heads,recipe,world,anisotropy,open}){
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
 const hold=posyHold(recipe.count),hang=hangAt(recipe.count)
 // the bouquet's middle and size, in posy space (the model has no parent yet, so its box is in posy's units)
 const box=new T.Box3().setFromObject(model),sphere=box.getBoundingSphere(new T.Sphere())
 const posy=new T.Group()
 posy.position.copy(hang)
 posy.visible=false
 posy.add(model)
 const middle=new T.Object3D()                  // what a tap aims at
 middle.position.copy(sphere.center)
 posy.add(middle)
 pivot.add(posy)
 const tilt=new T.Euler(TILT,0,0),focus=sphere.center.clone().applyEuler(tilt).add(hang)
 const corners=outline(model,sphere.center,tilt)
 const {lamp:L,lake:W,sky:S}=POSY_LIGHT
 const lamp=new T.PointLight(L.color,0,4,2),lake=new T.DirectionalLight(W.color,0),sky=new T.HemisphereLight(S.color,S.ground,S.k)
 world.add(lamp,lake,lake.target,sky)
 const frame=pivot.parent,toYou=new T.Vector3()
 let yaw=0,pitch=0
 return {
  target:{kind:'bouquet',object:middle,open,radius:sphere.radius*.8},
  focus,corners,
  drop:hang.y-hangAt(3).y,                       // how much lower than 3 roses it hangs
  turn(y,p){yaw=y;pitch=p},
  // where the ribbons hold it now, in pivot space
  ends(l,r){
   posy.updateMatrix()
   l.copy(hold[0]).applyMatrix4(model.matrix).applyMatrix4(posy.matrix)
   r.copy(hold[1]).applyMatrix4(model.matrix).applyMatrix4(posy.matrix)
  },
  update(t,show,ignite){
   posy.visible=show>.01
   posy.rotation.set(TILT+Math.sin(t*.7)*.03,Math.sin(t*.45)*.05,Math.sin(t*.9)*.04)
   posy.position.copy(hang)
   if(yaw||pitch){
    // turned about its middle: the middle stays where it hung
    before.copy(sphere.center).applyQuaternion(posy.quaternion)
    posy.quaternion.premultiply(turnQ.setFromEuler(turnE.set(pitch,yaw,0)))
    after.copy(sphere.center).applyQuaternion(posy.quaternion)
    posy.position.add(before).sub(after)
   }
   lamp.position.copy(frame.position).y+=.12
   lamp.intensity=ignite*L.k
   lake.position.copy(frame.position).addScaledVector(toYou.set(0,0,1).applyQuaternion(frame.quaternion),2).y-=1.5
   lake.target.position.copy(frame.position)
   lake.intensity=W.k*petalU.uSwarm.value
   glowThrough.value=ignite*.10
  },
 }
}

// options: {gift, words, recipe, heads, world, anisotropy, openLetter, openBouquet}.
// - GIFT.LETTER hangs the envelope on the ribbons; its tap calls openLetter().
// - GIFT.BOUQUET hangs the bouquet for recipe {count, tone, wrap, ribbon} on the ribbons; its tap calls
//   openBouquet(). It needs heads (the heads.glb scene, from loadHeads()), world (where its lights go) and the
//   renderer's anisotropy.
// - GIFT.BOTH hangs the bouquet with the envelope tucked into it; both can be tapped.
// - GIFT.WORDS hangs nothing: the words are written on the lantern (wordsTexture).
// Without heads nothing of the bouquet hangs (lampiony.js decides what comes instead).
// Everything shows only once their lantern is called back, then fades in.
// Returns targets() (what a tap can reach: {kind, object, open(), radius in metres}), update(t, since, ignite)
// and posy ({focus, corners: points of its outline as in outline(), turn(yaw, pitch)} for the close-up, or null
// without the bouquet).
export function mountGift(pivot,{gift=null,recipe=null,heads=null,world=null,anisotropy=1,openLetter=()=>{},openBouquet=()=>{}}={}){
 const posy=(gift===GIFT.BOUQUET||gift===GIFT.BOTH)&&heads&&recipe?hangPosy(pivot,{heads,recipe,world,anisotropy,open:openBouquet}):null
 const envelope=gift===GIFT.LETTER||gift===GIFT.BOTH?hangEnvelope(pivot,openLetter,!!posy):null
 const ribbons=posy||envelope?hangRibbons(pivot):null
 const parts=[posy,envelope].filter(Boolean),targets=parts.map(p=>p.target)
 // tucked, the envelope goes down with a bigger bouquet; without the bouquet it hangs by its gold eyelets
 if(envelope&&posy)envelope.target.object.position.y+=posy.drop
 if(envelope&&!posy)ribbons.hold(new T.Vector3(-.152,-.497,0),new T.Vector3(.152,-.497,0))
 const l=new T.Vector3(),r=new T.Vector3()
 return {
  targets:()=>targets,
  posy:posy&&{focus:posy.focus,corners:posy.corners,turn:posy.turn},
  update(t,since,ignite){
   const show=ease((since-1)/3)          // nothing until the lantern is called back, then it fades in
   for(const p of parts)p.update(t,show,ignite)
   if(posy){posy.ends(l,r);ribbons.hold(l,r)}
   ribbons?.fade(show)
  },
 }
}
