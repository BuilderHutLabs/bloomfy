// Lampiony, the recipient's page: a couple in a boat on a lake at dusk light a lantern and let it go, the lake answers
// with hundreds of lanterns, and theirs comes back to you. This file runs the story: renderer, sizing, the story
// clock, the camera, touch, calling the lantern back and the frame loop. The scene's layers live in lamp-*.js.
import * as T from './three.js'
import {GIFT,parseV9} from './lanternlink.js'
import {U,lampU,petalU,ease,keys,CALL_FROM,AUTO_CALL} from './lamp-shared.js'
import {loadPlates,makeSky} from './lamp-sky.js'
import {makeMist,makeLake} from './lamp-lake.js'
import {makeSwarm} from './lamp-swarm.js'
import {BOAT,loadBoat,makeBoat,makeWillow} from './lamp-boat.js'
import {makeFilm} from './lamp-film.js'

// The gift hangs from this pivot under their lantern and swings like a pendulum; it faces the viewer.
export const giftPivot=new T.Group()

// seconds after the call when their lantern has arrived in front of you
const ARRIVE=8
const HINT_CALL='Stuknij dwa razy, by przywołać wasz lampion'

// Hidden diagnostics: ?t=N starts the story N seconds in; with &freeze it holds that moment
// (their lantern already called at 14.5 s unless &wait).
const Q=new URLSearchParams(location.search)
const FREEZE=Q.has('freeze'),WAIT=Q.has('wait'),JUMP=+Q.get('t')||0

export function startStory({gift=GIFT.LETTER,words='',letterReady=Promise.resolve()}={}){
 // gift and words are carried for the gift under the lantern (lamp-gift.js); nothing hangs from giftPivot yet
 const story={gift,words,callAt:null,arrived:false,arrivals:[]}
 const sinceCall=t=>story.callAt===null?0:Math.max(0,t-story.callAt)
 run(story,sinceCall,letterReady).catch(err=>{
  console.error(err)
  document.querySelector('#loading p').textContent='Nie udało się zapalić lampionów. Odśwież stronę.'
 })
 return {
  callAt:()=>story.callAt,
  sinceCall,
  onArrive(fn){if(story.arrived)fn();else story.arrivals.push(fn)},
 }
}

async function run(story,sinceCall,letterReady){
 const canvas=document.getElementById('stage')
 const loading=document.getElementById('loading')
 const hint=document.getElementById('hint')
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 renderer.toneMapping=T.NoToneMapping
 renderer.autoClear=true
 let pixelRatio=Math.min(2,devicePixelRatio||1)

 // the story clock starts only once the backdrops, the boat, the handwriting and the letter are ready,
 // so the 15 s and 45 s windows never open before the gift can come
 const font=document.fonts.load('700 60px Caveat').catch(()=>{})
 const [plates,boatGltf]=await Promise.all([loadPlates(),loadBoat(),font,Promise.resolve(letterReady).catch(()=>{})])

 const scene=new T.Scene()
 const world=new T.Group()   // everything the lake mirrors
 scene.add(world)
 const camera=new T.PerspectiveCamera(60,1,.1,1600)
 makeSky(world,plates)
 makeMist(world)
 const swarm=makeSwarm(world)
 const boat=makeBoat(world,boatGltf)
 // the gift's frame: follows their lantern and turns to face you; giftPivot swings inside it
 const giftFrame=new T.Group()
 giftFrame.add(giftPivot)
 world.add(giftFrame)
 makeWillow(scene)
 const lake=makeLake(scene)
 const film=makeFilm(renderer)

 // ---------- sizing & quality ----------
 function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(pixelRatio)
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.fov=w<h?62:44
  camera.updateProjectionMatrix()
  const db=renderer.getDrawingBufferSize(new T.Vector2())
  film.setSize(db)
  lake.reflection.setSize(Math.ceil(db.x*.5),Math.ceil(db.y*.5))
  lake.waterMat.uniforms.uRes.value.copy(db)
  swarm.setScale(db.y/(2*Math.tan(camera.fov*Math.PI/360)))
 }
 addEventListener('resize',resize)
 resize()

 // ---------- interaction ----------
 const look={x:0,y:0,tx:0,ty:0}
 // dragging a finger looks around a little; let go and the view drifts gently back to the shot
 const drag={id:null,sx:0,sy:0,bx:0,by:0,moved:false,x:0,y:0,tx:0,ty:0}
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&drag.id===null){look.tx=(e.clientX/innerWidth-.5)*2;look.ty=(e.clientY/innerHeight-.5)*2}})
 // tilting the phone nudges the view, measured from how it is being held; that rest position follows slowly
 const tilt={b:null,g:null}
 addEventListener('deviceorientation',e=>{
  if(e.gamma==null||e.beta==null)return
  if(tilt.b===null){tilt.b=e.beta;tilt.g=e.gamma}
  tilt.b+=(e.beta-tilt.b)*.004;tilt.g+=(e.gamma-tilt.g)*.004
  look.tx=Math.max(-1,Math.min(1,(e.gamma-tilt.g)/18));look.ty=Math.max(-1,Math.min(1,(e.beta-tilt.b)/18))
 })
 // iPhone asks the person before a page may read the motion sensor: ask once, on their first touch
 let askedTilt=false
 function askTilt(){
  if(askedTilt)return;askedTilt=true
  const D=window.DeviceOrientationEvent
  if(D&&typeof D.requestPermission==='function')D.requestPermission().catch(()=>{})
 }
 const soft=v=>Math.tanh(v)            // the further you pull, the more it resists
 canvas.addEventListener('pointerdown',e=>{
  if(drag.id!==null)return
  drag.id=e.pointerId;drag.sx=e.clientX;drag.sy=e.clientY;drag.bx=drag.tx;drag.by=drag.ty;drag.moved=false
  try{canvas.setPointerCapture(e.pointerId)}catch(_){}
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag.id)return
  const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy
  if(!drag.moved&&Math.hypot(dx,dy)>10)drag.moved=true
  if(drag.moved){
   const k=Math.min(innerWidth,innerHeight)*.55
   drag.tx=soft(drag.bx+dx/k);drag.ty=soft(drag.by+dy/k)
  }
 })
 const endDrag=e=>{
  if(e.pointerId!==drag.id)return
  drag.id=null
  if(e.type==='pointerup'){if(e.pointerType!=='mouse')askTilt();if(!drag.moved)tap(e)}
 }
 canvas.addEventListener('pointerup',endDrag)
 canvas.addEventListener('pointercancel',endDrag)
 // from CALL_FROM a double tap calls their lantern back; any other tap lifts the lantern nearest the finger
 let lastTap={t:-1,x:0,y:0}
 function tap(e){
  const now=performance.now()
  if(now-lastTap.t<380&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<50&&story.callAt===null&&U.time.value>=CALL_FROM){
   story.callAt=U.time.value;lastTap.t=-1;return
  }
  lastTap={t:now,x:e.clientX,y:e.clientY}
  swarm.boost(e.clientX,e.clientY,camera)
 }

 // ---------- animation ----------
 const motion=matchMedia('(prefers-reduced-motion: reduce)').matches
 let start=0,last=0,frames=0,slow=0
 const pend={x:0,z:0,wx:0,wz:0,last:new T.Vector3(),vel:new T.Vector3(),ready:false}
 const ours=new T.Vector3(),target=new T.Vector3(),fwd=new T.Vector3(),up3=new T.Vector3(),p3=new T.Vector3(),tmp=new T.Vector3()
 function render(now){
  const dt=Math.min(.05,(now-last)/1000);last=now
  const t=motion?23.5:FREEZE?JUMP:(now-start)/1000
  if(motion||FREEZE){if(!WAIT)story.callAt=14.5}
  else if(story.callAt===null&&t>=AUTO_CALL)story.callAt=t
  const back=sinceCall(t)
  U.time.value=t
  U.night.value=.92*ease((t-11)/11)
  U.stars.value=ease((t-1)/6)
  {const el=(15.5+9*ease((t-4)/16))*Math.PI/180,az=11*Math.PI/180
   U.moonDir.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));U.moon.value=ease((t-4)/6)}
  film.finalMat.uniforms.uFade.value=ease(t/2.6)

  look.x+=(look.tx-look.x)*Math.min(1,dt*2.5);look.y+=(look.ty-look.y)*Math.min(1,dt*2.5)
  if(drag.id===null){const k=Math.exp(-dt/1.6);drag.tx*=k;drag.ty*=k}
  drag.x+=(drag.tx-drag.x)*Math.min(1,dt*5);drag.y+=(drag.ty-drag.y)*Math.min(1,dt*5)
  const yaw=drag.x*8*Math.PI/180,tiltUp=drag.y*4*Math.PI/180
  // camera: low by the boat, then up after their lantern, then waiting for it to come back
  const pitch=keys(t,[[0,1],[4.5,1.5],[7,4],[10,9],[15,15],[19,16],[25,15]])*Math.PI/180
  camera.position.set(look.x*.8-drag.x*.45,keys(t,[[0,1.55],[7,1.7],[15,2.6],[25,2.8]])-look.y*.3+drag.y*.12,keys(t,[[0,16],[4.5,15.85],[9.5,15.0],[13.5,13.3],[25,12.7]]))
  fwd.set(look.x*.05,Math.sin(pitch+tiltUp)-look.y*.03,-Math.cos(pitch+tiltUp)).normalize()
  fwd.set(fwd.x*Math.cos(yaw)+fwd.z*Math.sin(yaw),fwd.y,-fwd.x*Math.sin(yaw)+fwd.z*Math.cos(yaw))
  camera.lookAt(p3.copy(camera.position).add(fwd))
  camera.updateMatrixWorld()
  boat.rock(t)
  petalU.uSwarm.value=ease((t-9)/6)
  lake.waterMat.uniforms.uBoat.value.copy(boat.group.position);lake.waterMat.uniforms.uBoatMove.value=ease((t-5)/2)*(1-ease((t-14)/4))
  // their lantern: lit in their hands, raised, let go, then it comes back to you
  const raise=ease((t-4.8)/2.2),rest=ease((t-7.4)/1.6)
  if(t<7.2){
   ours.set(0,.49+.75*raise,0).applyMatrix4(boat.group.matrixWorld)
  }else{
   const tau=t-7.2
   ours.set(BOAT.x+Math.sin(tau*.4)*.25+tau*.05,1.24+.85*(tau-1.6*(1-Math.exp(-tau/1.6))),BOAT.z-tau*.06)
   camera.getWorldDirection(fwd)
   up3.copy(camera.up).applyQuaternion(camera.quaternion)
   target.copy(camera.position).addScaledVector(fwd,2.6).addScaledVector(up3,.02)
   ours.lerp(target,ease(back/8))
   ours.y+=Math.sin(t*1.1)*.04*ease((back-6.5)/2)
  }
  const ignite=ease((t-1.2)/2.2)*(1+.3*Math.sin(t*23)*(1-ease((t-1.2)/2.6)))
  lampU.uLamp.value.copy(ours).y+=.26
  lampU.uLampGlow.value=ignite
  boat.couple(t,lampU.uLamp.value,ignite,raise,rest)
  // the gift under their lantern, turned to face you
  giftFrame.position.copy(ours)
  giftFrame.quaternion.copy(camera.quaternion)
  // pendulum: the lantern's sideways and forward accelerations, as seen by the viewer, push the gift
  if(!pend.ready){pend.last.copy(ours);pend.ready=true}
  if(dt>0){
   const vel=p3.copy(ours).sub(pend.last).divideScalar(dt)
   const acc=tmp.copy(vel).sub(pend.vel).divideScalar(dt)
   pend.vel.copy(vel);pend.last.copy(ours)
   const right=up3.set(1,0,0).applyQuaternion(camera.quaternion),ax=Math.max(-6,Math.min(6,acc.dot(right)))
   camera.getWorldDirection(fwd);const az=Math.max(-6,Math.min(6,acc.dot(fwd)))
   const k=9.81/.55,breeze=.18*Math.sin(t*.7)+.1*Math.sin(t*1.9+1)
   for(let n=0;n<4;n++){                    // a few small steps keep it stable on slow phones
    const h=dt/4
    pend.wz+=(-k*Math.sin(pend.z)-1.6*pend.wz+(ax+breeze)/.55)*h;pend.z+=pend.wz*h
    pend.wx+=(-k*Math.sin(pend.x)-1.6*pend.wx-az/.55)*h;pend.x+=pend.wx*h
   }
  }
  giftPivot.rotation.set(pend.x*.6,0,pend.z)
  // focus on their lantern as it comes close
  tmp.copy(ours).addScaledVector(up3.set(0,1,0).applyQuaternion(camera.quaternion),-.12).project(camera)
  film.finalMat.uniforms.uFocusPos.value.set(tmp.x*.5+.5,tmp.y*.5+.5)
  // it turns slowly as it flies
  swarm.update(t,dt,ours,ignite,t*.08,motion)
  {const calling=story.callAt===null&&t>CALL_FROM+1
   if(calling&&hint.textContent!==HINT_CALL)hint.textContent=HINT_CALL
   hint.style.opacity=calling?'.8':'0'}
  if(!story.arrived&&story.callAt!==null&&back>=ARRIVE){
   story.arrived=true
   for(const fn of story.arrivals)fn()
  }

  // 1. the lake's reflection: the world mirrored about the water line
  lake.water.visible=false
  world.scale.y=-1
  lampU.uLamp.value.y*=-1
  renderer.setRenderTarget(lake.reflection);renderer.render(scene,camera)
  lampU.uLamp.value.y*=-1
  world.scale.y=1
  lake.water.visible=true
  // 2. the scene, in HDR
  renderer.setRenderTarget(film.frame);renderer.render(scene,camera)
  // 3. glow and grade
  const fm=film.finalMat.uniforms
  fm.tBloom.value=film.bloom()
  fm.uFocus.value=.85*ease((sinceCall(U.time.value)-4.5)/4)
  fm.tSoft.value=fm.uFocus.value>.01?film.soften():film.frame.texture
  film.pass(film.finalMat,null)

  if(!motion){
   frames++
   if(frames>40&&frames<160&&dt>.024)slow++
   if(frames===160&&slow>60&&pixelRatio>1){pixelRatio=Math.max(1,pixelRatio*.7);resize()}
   requestAnimationFrame(render)
  }
 }
 requestAnimationFrame(now=>{
  start=now-JUMP*1000;last=now
  render(now)
  if(FREEZE||motion)loading.hidden=true
  else{loading.classList.add('gone');setTimeout(()=>{loading.hidden=true},2800)}   // fades with the scene's own fade-in
 })
}

// the page: what their lantern brings comes from the link; opened bare it brings nothing yet
let link=null
try{link=parseV9(location.hash)}catch{}
startStory({gift:link?link.gift:GIFT.LETTER,words:link?link.words:'',letterReady:Promise.resolve()})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
