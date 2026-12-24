// Lampiony, the recipient's page: a couple in a boat on a lake at dusk light a lantern and let it go, the lake answers
// with hundreds of lanterns, and theirs comes back to you. This file runs the story: renderer, sizing, the story
// clock, the camera, touch, calling the lantern back, the bouquet's close-up, the frame loop and its quality steps;
// without WebGL, a still with the gift instead. The scene's layers live in lamp-*.js, and the letter is read in the
// same dialog as on dlaciebie.html (reading.js).
import * as T from './three.js'
import {GIFT,parseV9,fitWords} from './lanternlink.js'
import {parseGift} from './letterplace.js'
import {U,lampU,petalU,ease,keys,CALL_FROM,AUTO_CALL} from './lamp-shared.js'
import {loadPlates,makeSky} from './lamp-sky.js'
import {makeMist,makeLake} from './lamp-lake.js'
import {makeSwarm} from './lamp-swarm.js'
import {BOAT,loadBoat,makeBoat,makeWillow} from './lamp-boat.js'
import {makeFilm} from './lamp-film.js'
import {mountGift,loadHeads,wordsTexture} from './lamp-gift.js'

// The gift hangs from this pivot under their lantern and swings like a pendulum; it faces the viewer.
export const giftPivot=new T.Group()
// The bouquet seen up close, in place: once their lantern has arrived a tap on the bouquet calls enter(), and the
// camera comes to it while the lantern keeps swinging; "Wróć" or a tap beside it calls leave(). active is true from
// enter() until leave(); Escape leaves too. startStory sets it up.
export const closeUp={active:false,enter(){},leave(){}}

// seconds after the call when their lantern has arrived in front of you
const ARRIVE=8
// from this many seconds after the call the gift can be tapped; a tap reaches the nearest one within its reach in px
const TOUCH_FROM=5.5,REACH={envelope:110,bouquet:130}
// up close the camera stops dist metres from the bouquet after time seconds (further back for a bouquet that would
// not fit the screen with room to spare: margin) and the background softens to blur, by distance: from sharp[0]
// metres away (just past the bouquet and its lantern), fully by sharp[1]; a finger turns the bouquet at most yaw
// sideways and pitch up or down
const CLOSE={dist:.9,margin:1.12,time:1.2,blur:1,sharp:[1.4,2.6],yaw:60*Math.PI/180,pitch:15*Math.PI/180}
// a lantern bringing words ends its return this close (metres; others stop at 2.6) and this much lower, so its
// written band sits mid-frame and the words can be read on a phone
const WORDS_AT={dist:1.35,up:-.24}
// "Obejrzyj jeszcze raz" comes this many ms after words arrive, or after the bouquet's close-up is left
const WORDS_SEEN=6000,BOUQUET_SEEN=1200
const HINT_CALL='Stuknij dwa razy, by przywołać wasz lampion'
// by what can be tapped once their lantern is here (the bouquet only after it has arrived)
const HINT_TOUCH={envelope:'Dotknij koperty',bouquet:'Dotknij bukietu','bouquet envelope':'Dotknij bukietu albo listu'}
const HINT_BROKEN='Link do prezentu jest niepełny. Poproś nadawcę o pełny link.'
// with both, a letter that could not be read: the bouquet still comes, and this follows its hint
const HINT_NO_LETTER='Listu nie udało się otworzyć. Poproś nadawcę o pełny link.'
const FAILED='Nie udało się zapalić lampionów. Odśwież stronę.'
// the roses (heads.glb) may hold the start this long; if they have not come by then, their lantern brings what else
// it has: the letter, or for a bouquet on its own these words
const ROSES_WAIT=20000,ROSES_LATE='Twój bukiet czeka w Bloomfy'

// the camera's keyframes ([[story seconds, value],...]): pitch in degrees, height and distance in metres
const PITCH=[[0,1],[4.5,1.5],[7,4],[10,9],[15,15],[19,16],[25,15]]
const CAM_Y=[[0,1.55],[7,1.7],[15,2.6],[25,2.8]],CAM_Z=[[0,16],[4.5,15.85],[9.5,15.0],[13.5,13.3],[25,12.7]]
// Quality: after a warm-up of warm frames, the frame rate is averaged over every frames frames; under fps (the
// reference is an iPhone 11 or a mid-range Android from 2021, where under 30 counts as stutter) the scene steps down
// once per window: first the resolution (pixelRatio × ratio, not below 1), then half the far lanterns (swarm.thin()).
// It never steps back up during a visit. A gap longer than gap ms (a hidden tab) is not a frame rate.
const QUALITY={warm:40,frames:160,fps:30,ratio:.7,gap:500}
// with reduced motion the story is its last moment: their lantern has come back with the gift (no call, no flight)
const MOTION=matchMedia('(prefers-reduced-motion: reduce)').matches

// Hidden diagnostics: ?t=N starts the story N seconds in; with &freeze it holds that moment
// (their lantern already called at 14.5 s unless &wait). ?nogl makes the page act as on a device without WebGL.
const Q=new URLSearchParams(location.search)
const FREEZE=Q.has('freeze'),WAIT=Q.has('wait'),JUMP=+Q.get('t')||0
if(Q.has('nogl')){
 const get=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/i.test(type)?null:get.call(this,type,...rest)}
}

// gift (GIFT.*, or null for nothing), words and recipe say what hangs under their lantern (lamp-gift.js);
// openLetter() opens the letter, letterReady settles once it can be read; broken: the link could not be read.
// finished(ms) says the gift has been seen and "watch again" may be offered in ms; looking() says it is being looked
// at up close, so an offer still pending waits.
// Without WebGL (or with reduced motion, or ?freeze) the story cannot be watched again: canReplay() is false.
export function startStory({gift=null,words='',recipe=null,letterReady=Promise.resolve(),openLetter=()=>{},finished=()=>{},looking=()=>{},broken=false}={}){
 const story={gift,words,recipe,openLetter,finished,looking,broken,callAt:null,arrived:false,arrivals:[],replay:()=>{}}
 const sinceCall=t=>story.callAt===null?0:Math.max(0,t-story.callAt)
 const canvas=document.getElementById('stage')
 let renderer=null
 try{renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}
 catch(err){console.warn(err)}
 story.still=!renderer
 // a scene that fails before its first frame was drawn still delivers the gift, on the still; later, the message
 if(renderer)run(story,renderer,sinceCall,letterReady).catch(err=>{
  if(story.shown)return failed(err)
  console.error(err)
  try{renderer.dispose()}catch{}
  stillLife(story,letterReady)
 })
 else stillLife(story,letterReady)
 return {
  canReplay:()=>!story.still&&!MOTION&&!FREEZE,
  callAt:()=>story.callAt,
  sinceCall,
  // fn runs every time their lantern arrives, also after the story starts over
  onArrive(fn){story.arrivals.push(fn);if(story.arrived)fn()},
  // "watch again": the scene fades out and the story starts over, without loading anything again
  replay:()=>story.replay(),
  closeUp,
 }
}

// the loading screen fades out once the story starts, and is hidden when the fade ends (this timer)
let unveil=0
// a frame failed once the story was showing: the loading screen comes back with the message, and stays
function failed(err){
 console.error(err)
 clearTimeout(unveil)
 const loading=document.getElementById('loading')
 loading.querySelector('p').textContent=FAILED
 loading.classList.remove('gone');loading.hidden=false
}

// Without WebGL there is no scene: a frame of it fills the screen, and the gift is there at once, under its lantern.
// The letter opens in the same dialog as in the scene ("Przeczytaj list" opens it again once it is put down), the
// bouquet is its 2D portrait (as on dlaciebie.html without WebGL), and words are written there in Caveat.
function stillLife(story,letterReady){
 const $=id=>document.getElementById(id)
 story.still=true
 $('again')?.remove()       // nothing to watch again (also when the scene gave up before its first frame)
 $('stage').hidden=true;$('loading').hidden=true
 const box=$('still')
 // set only here, so the scene never loads them
 box.querySelector('source').srcset='still-landscape.webp'
 box.querySelector('img').src='still-portrait.webp'
 box.hidden=false
 const {gift,recipe}=story
 const say=text=>{$('hint').textContent=text;$('hint').style.opacity=text?'.8':'0'}
 if((gift===GIFT.BOUQUET||gift===GIFT.BOTH)&&recipe){
  const posy=$('posy')
  posy.src=portrait(recipe);posy.hidden=false
 }
 const words=gift===GIFT.WORDS?story.words.trim():''
 if(words){
  const {lines,size}=fitWords(words),el=$('words')
  el.replaceChildren(...lines.map(line=>{const span=document.createElement('span');span.textContent=line;return span}))
  el.style.setProperty('--size',size/512)
  // shown once the handwriting is ready, so it never flashes in another font
  document.fonts.load('700 60px Caveat').catch(()=>{}).then(()=>{el.hidden=false})
 }
 if(story.broken)say(HINT_BROKEN)
 if(gift===GIFT.LETTER||gift===GIFT.BOTH){
  const reopen=$('open'),reading=$('reading')
  Promise.resolve(letterReady).then(()=>{
   story.openLetter()
   reading.addEventListener('close',()=>{reopen.hidden=false})
   reopen.onclick=()=>{reopen.hidden=true;story.openLetter()}
  },err=>{console.warn(err);say(gift===GIFT.BOTH?HINT_NO_LETTER:HINT_BROKEN)})
 }
}
// the bouquet's portrait nearest to the recipe: 3, 7 or 12 roses in its colour (the paper and ribbon are the
// portrait's own)
function portrait({count,tone}){
 const size=[3,7,12].reduce((a,b)=>Math.abs(b-count)<Math.abs(a-count)?b:a)
 return `rose${size}${Math.max(0,Math.min(5,tone|0))}.webp`
}

async function run(story,renderer,sinceCall,letterReady){
 const canvas=renderer.domElement
 const loading=document.getElementById('loading')
 const hint=document.getElementById('hint')
 renderer.toneMapping=T.NoToneMapping
 renderer.autoClear=true
 let pixelRatio=Math.min(2,devicePixelRatio||1)

 // the story clock starts only once the backdrops, the boat, the handwriting, the letter and the roses are ready,
 // so the 15 s and 45 s windows never open before the gift can come
 const font=document.fonts.load('700 60px Caveat').catch(()=>{})
 const letterOk=Promise.resolve(letterReady).then(()=>true,err=>{console.warn(err);return false})
 const wantsRoses=story.gift===GIFT.BOUQUET||story.gift===GIFT.BOTH
 let heads=null
 const roses=wantsRoses?loadHeads().then(scene=>{heads=scene},err=>console.warn(err)):null
 const rosesOrLate=roses&&Promise.race([roses,new Promise(done=>setTimeout(done,ROSES_WAIT))])
 const [plates,boatGltf,,hasLetter]=await Promise.all([loadPlates(),loadBoat(),font,letterOk,rosesOrLate])
 // what has come by now is what their lantern brings: roses that arrive later never pop up mid-story
 const roseScene=heads
 let gift=story.gift,words=story.words
 if(wantsRoses&&!roseScene){
  gift=story.gift===GIFT.BOTH?GIFT.LETTER:GIFT.WORDS
  if(gift===GIFT.WORDS)words=ROSES_LATE
 }
 // a letter that could not be read stays behind; the rest of the gift still comes
 if(!hasLetter)gift=gift===GIFT.BOTH?GIFT.BOUQUET:gift===GIFT.LETTER?null:gift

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
 const present=mountGift(giftPivot,{gift,words,recipe:story.recipe,heads:roseScene,world,
  anisotropy:Math.min(4,renderer.capabilities.getMaxAnisotropy()),openLetter:story.openLetter,openBouquet:()=>closeUp.enter()})
 // a letter that could not be read is told about even when the bouquet still came
 const lostLetter=!hasLetter&&story.gift===GIFT.BOTH&&gift===GIFT.BOUQUET
 const touchHint=(HINT_TOUCH[present.targets().map(target=>target.kind).join(' ')]||(story.broken||!hasLetter?HINT_BROKEN:''))+(lostLetter?'. '+HINT_NO_LETTER:'')
 // words are written on their lantern, which turns them towards you as it comes back
 const written=gift===GIFT.WORDS&&words.trim()?wordsTexture(words):null
 swarm.write(written)
 const reading=document.getElementById('reading')
 makeWillow(scene)
 const lake=makeLake(scene)
 const film=makeFilm(renderer)
 film.setClip(camera)
 film.finalMat.uniforms.uFocusFar.value.fromArray(CLOSE.sharp)     // words set theirs every frame

 // ---------- sizing & quality ----------
 // the drawing buffer follows the window, but only when its size really changed, and only once a burst of resizes
 // (a phone's address bar sliding away) has settled; the targets are made again only then. A still frame is drawn
 // again at once, as nothing else would draw it.
 let sized=''
 function resize(){
  const w=innerWidth,h=innerHeight
  if(sized===w+'x'+h+'@'+pixelRatio)return
  sized=w+'x'+h+'@'+pixelRatio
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
 let resizing=0
 addEventListener('resize',()=>{clearTimeout(resizing);resizing=setTimeout(()=>{resize();kick()},150)})
 resize()
 // the gift stays hidden until their lantern is called back: build its shaders and send its textures now,
 // behind the loading screen, so its first frame does not stall the story
 renderer.setRenderTarget(film.frame)
 renderer.compile(scene,camera)
 renderer.setRenderTarget(null)
 giftPivot.traverse(o=>{const m=o.material;if(m)for(const map of [m.map,m.normalMap])if(map)renderer.initTexture(map)})
 if(written)renderer.initTexture(written)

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
 // up close the same finger turns the bouquet instead (zoom: how far in, the turn and where it is going)
 const zoom={k:0,yaw:0,pitch:0,ty:0,tp:0,by:0,bp:0}
 const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
 canvas.addEventListener('pointerdown',e=>{
  if(drag.id!==null)return
  drag.id=e.pointerId;drag.sx=e.clientX;drag.sy=e.clientY;drag.bx=drag.tx;drag.by=drag.ty;drag.moved=false
  zoom.by=zoom.ty;zoom.bp=zoom.tp
  try{canvas.setPointerCapture(e.pointerId)}catch(_){}
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag.id)return
  const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy
  if(!drag.moved&&Math.hypot(dx,dy)>10)drag.moved=true
  if(drag.moved&&closeUp.active){
   zoom.ty=clamp(zoom.by+dx/innerWidth*2.2,CLOSE.yaw);zoom.tp=clamp(zoom.bp+dy/innerHeight*1.2,CLOSE.pitch)
   kick()
  }else if(drag.moved){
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
 // from CALL_FROM a double tap calls their lantern back; once it is near, a tap on the gift opens it;
 // any other tap lifts the lantern nearest the finger. Up close, the envelope still opens the letter, the bouquet
 // stays, and a tap anywhere else goes back.
 let lastTap={t:-1,x:0,y:0}
 function tap(e){
  if(fadeOut!==null)return             // going dark to start over: nothing opens now
  const now=performance.now()
  if(now-lastTap.t<380&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<50&&story.callAt===null&&U.time.value>=CALL_FROM){
   story.callAt=U.time.value;lastTap.t=-1;return
  }
  lastTap={t:now,x:e.clientX,y:e.clientY}
  const since=sinceCall(U.time.value)
  if(closeUp.active){
   const hit=nearestGift(e.clientX,e.clientY,since,true)
   if(hit?.kind==='envelope')hit.open()
   else if(!hit)closeUp.leave()
   return
  }
  if(since>TOUCH_FROM){
   const hit=nearestGift(e.clientX,e.clientY,since,false)
   if(hit){hit.open();return}
  }
  swarm.boost(e.clientX,e.clientY,camera)
 }
 // the gift nearest the finger within its reach: REACH px in the shot, up close as far as it looks on screen
 // (the envelope first there, as it sits in the bouquet's paper); the bouquet only once their lantern has arrived
 const onScreen=new T.Vector3()
 function nearestGift(x,y,since,close){
  const perMetre=innerHeight/(2*Math.tan(camera.fov*Math.PI/360))
  let best=null,bd=Infinity
  for(const target of present.targets()){
   if(target.kind==='bouquet'&&since<=ARRIVE)continue
   target.object.getWorldPosition(onScreen)
   const reach=close?target.radius*perMetre/onScreen.distanceTo(camera.position):REACH[target.kind]
   onScreen.project(camera)
   const d=Math.hypot((onScreen.x*.5+.5)*innerWidth-x,(-onScreen.y*.5+.5)*innerHeight-y)
   if(d>=reach)continue
   if(close&&target.kind==='envelope')return target
   if(d<bd){bd=d;best=target}
  }
  return best
 }
 // the close-up: only with the bouquet, once their lantern has arrived, and not while the letter is open or the
 // story is starting over
 const backButton=document.getElementById('back')
 closeUp.enter=()=>{
  if(!present.posy||closeUp.active||fadeOut!==null||reading?.open||sinceCall(U.time.value)<=ARRIVE)return
  // from the keyboard, focus moves on to "Wróć" as "Obejrzyj bukiet z bliska" goes
  const keyed=document.activeElement===nearButton
  closeUp.active=true;backButton.hidden=false;nearButton.hidden=true
  if(keyed)backButton.focus()
  story.looking()
  kick()
 }
 closeUp.leave=()=>{
  if(!closeUp.active)return
  const keyed=document.activeElement===backButton
  closeUp.active=false;backButton.hidden=true;zoom.ty=zoom.tp=0
  nearButton.hidden=false
  if(keyed)nearButton.focus()
  story.finished(BOUQUET_SEEN)
  kick()
 }
 backButton.onclick=()=>closeUp.leave()
 addEventListener('keydown',e=>{if(e.key==='Escape'&&closeUp.active&&!reading?.open)closeUp.leave()})
 // The gift without a finger: once their lantern has arrived, "Przeczytaj list" opens the letter (when it brought
 // one) and "Obejrzyj bukiet z bliska" (seen only when focused from the keyboard) comes to the bouquet. Both go
 // while the story starts over, and come back when their lantern does.
 const openButton=document.getElementById('open'),nearButton=document.getElementById('near')
 const brought=present.targets().some(target=>target.kind==='envelope')
 openButton.onclick=()=>story.openLetter()
 nearButton.onclick=()=>closeUp.enter()
 story.arrivals.push(()=>{openButton.hidden=!brought;nearButton.hidden=!present.posy})
 // with reduced motion the scene is one still frame: the close-up jumps, and every change draws one frame
 let kicked=false
 function kick(){if(motion&&!kicked){kicked=true;requestAnimationFrame(now=>{kicked=false;draw(now)})}}
 // how far back the close-up must stand for the whole bouquet (the outermost points of its outline, seen from the
 // front, toward you as +z) to fit the screen with CLOSE.margin to spare; never nearer than CLOSE.dist
 function closeDistance(){
  const tv=Math.tan(camera.fov*Math.PI/360)/CLOSE.margin,th=tv*camera.aspect,c=present.posy.corners
  let d=CLOSE.dist
  for(let i=0;i<c.length;i+=3)d=Math.max(d,c[i+2]+Math.abs(c[i])/th,c[i+2]+Math.abs(c[i+1])/tv)
  return d
 }

 // ---------- animation ----------
 const motion=MOTION
 let start=0,last=0
 const pend={x:0,z:0,wx:0,wz:0,last:new T.Vector3(),vel:new T.Vector3(),ready:false}
 const ours=new T.Vector3(),target=new T.Vector3(),fwd=new T.Vector3(),up3=new T.Vector3(),p3=new T.Vector3(),tmp=new T.Vector3(),mid=new T.Vector3()
 // "watch again": half a second to black (a close-up pulls back meanwhile), then the story starts over and fades in
 // as it did the first time
 let fadeOut=null
 story.replay=()=>{
  if(fadeOut!==null||motion||FREEZE)return     // nothing moves, so there is nothing to watch again
  fadeOut=performance.now()
  closeUp.active=false;backButton.hidden=true;zoom.ty=zoom.tp=0
  openButton.hidden=nearButton.hidden=true
 }
 function startOver(now){
  start=now;meter.skip=QUALITY.warm;meter.n=meter.ms=0
  story.callAt=null;story.arrived=false;lastTap.t=-1
  zoom.k=zoom.yaw=zoom.pitch=zoom.ty=zoom.tp=0;present.posy?.turn(0,0)
  pend.ready=false;pend.vel.set(0,0,0);pend.x=pend.z=pend.wx=pend.wz=0
  swarm.reset()
 }
 function render(now){
  const dt=Math.min(.05,(now-last)/1000);last=now
  let veil=1
  if(fadeOut!==null){
   const k=(now-fadeOut)/520
   if(k<1)veil=1-ease(k)
   else{fadeOut=null;startOver(now)}
  }
  const t=motion?23.5:FREEZE?JUMP:(now-start)/1000
  if(motion||FREEZE){if(!WAIT)story.callAt=14.5}
  else if(story.callAt===null&&t>=AUTO_CALL)story.callAt=t
  const back=sinceCall(t)
  U.time.value=t
  U.night.value=.92*ease((t-11)/11)
  U.stars.value=ease((t-1)/6)
  {const el=(15.5+9*ease((t-4)/16))*Math.PI/180,az=11*Math.PI/180
   U.moonDir.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));U.moon.value=ease((t-4)/6)}
  film.finalMat.uniforms.uFade.value=ease(t/2.6)*veil

  look.x+=(look.tx-look.x)*Math.min(1,dt*2.5);look.y+=(look.ty-look.y)*Math.min(1,dt*2.5)
  if(drag.id===null){const k=Math.exp(-dt/1.6);drag.tx*=k;drag.ty*=k}
  drag.x+=(drag.tx-drag.x)*Math.min(1,dt*5);drag.y+=(drag.ty-drag.y)*Math.min(1,dt*5)
  // the close-up: how far in (near), and the bouquet's turn following the finger; looking around fades out
  {const goal=closeUp.active?1:0,follow=motion?1:Math.min(1,dt*8)
   zoom.k=motion?goal:Math.max(0,Math.min(1,zoom.k+(goal?dt:-dt)/CLOSE.time))
   zoom.yaw+=(zoom.ty-zoom.yaw)*follow;zoom.pitch+=(zoom.tp-zoom.pitch)*follow
   present.posy?.turn(zoom.yaw,zoom.pitch)}
  const near=ease(zoom.k),far=1-near
  // depth tells what is out of focus up close, and for words once the lantern turns back to you
  film.focusByDepth(written?(back>4.5?1:0):near)
  const lx=look.x*far,ly=look.y*far,dx=drag.x*far,dy=drag.y*far
  const yaw=dx*8*Math.PI/180,tiltUp=dy*4*Math.PI/180
  // camera: low by the boat, then up after their lantern, then waiting for it to come back
  const pitch=keys(t,PITCH)*Math.PI/180
  camera.position.set(lx*.8-dx*.45,keys(t,CAM_Y)-ly*.3+dy*.12,keys(t,CAM_Z))
  fwd.set(lx*.05,Math.sin(pitch+tiltUp)-ly*.03,-Math.cos(pitch+tiltUp)).normalize()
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
   target.copy(camera.position).addScaledVector(fwd,written?WORDS_AT.dist:2.6).addScaledVector(up3,written?WORDS_AT.up:.02)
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
  present.update(t,back,ignite)
  // up close the camera comes to the bouquet's middle (its swing left out), still looking the same way
  if(near>0&&present.posy){
   mid.copy(present.posy.focus).applyQuaternion(giftFrame.quaternion).add(giftFrame.position)
   camera.getWorldDirection(fwd)
   camera.position.lerp(tmp.copy(mid).addScaledVector(fwd,-closeDistance()),near)
   camera.updateMatrixWorld()
  }
  // focus on their lantern as it comes close, or on the bouquet up close
  tmp.copy(ours).addScaledVector(up3.set(0,1,0).applyQuaternion(camera.quaternion),-.12).project(camera)
  if(near>0&&present.posy)tmp.lerp(mid.project(camera),near)
  film.finalMat.uniforms.uFocusPos.value.set(tmp.x*.5+.5,tmp.y*.5+.5)
  // it turns slowly as it flies; bringing words, it turns a written side towards you as it comes back
  let turn=t*.08
  if(written){
   const face=Math.PI/2-Math.atan2(camera.position.z-ours.z,camera.position.x-ours.x)
   turn+=Math.atan2(Math.sin(face-turn),Math.cos(face-turn))*ease((back-2)/4)
  }
  swarm.update(t,dt,ours,ignite,turn,motion)
  {const calling=story.callAt===null&&t>CALL_FROM+1,arrived=story.callAt!==null&&back>ARRIVE&&!reading?.open&&!closeUp.active&&zoom.k===0
   const text=calling?HINT_CALL:arrived?touchHint:''
   if(text&&hint.textContent!==text)hint.textContent=text
   hint.style.opacity=text?'.8':'0'}
  if(!story.arrived&&story.callAt!==null&&back>=ARRIVE){
   story.arrived=true
   for(const fn of story.arrivals)fn()
   if(written)story.finished(WORDS_SEEN)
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
  fm.uFocus.value=.85*ease((sinceCall(U.time.value)-4.5)/4)*far+CLOSE.blur*near
  // words: sharp just past their lantern, wherever it is now
  if(written){const d=camera.position.distanceTo(ours);fm.uFocusFar.value.set(d+.6,d+2.6)}
  fm.tSoft.value=fm.uFocus.value>.01?film.soften():film.frame.texture
  film.pass(film.finalMat,null)
 }
 // a frame that throws stops the story with the message, instead of leaving it frozen or still loading
 let broke=false
 function draw(now){
  if(broke)return false
  try{render(now);return true}
  catch(err){broke=true;failed(err);return false}
 }

 // the frame rate over the last window of frames (skip: frames still to leave out after a start or a step down)
 const meter={skip:QUALITY.warm,n:0,ms:0,tier:0}
 function measure(ms){
  if(meter.tier>1||ms>QUALITY.gap)return
  if(meter.skip>0){meter.skip--;return}
  meter.n++;meter.ms+=ms
  if(meter.n<QUALITY.frames)return
  const fps=meter.n*1000/meter.ms
  meter.n=meter.ms=0
  if(fps>=QUALITY.fps)return
  meter.skip=QUALITY.warm
  if(meter.tier===0&&pixelRatio>1){
   meter.tier=1
   pixelRatio=Math.max(1,pixelRatio*QUALITY.ratio)
   resize()
   console.info(`Lampiony: ${fps.toFixed(1)} fps, pixel ratio ${pixelRatio.toFixed(2)}`)
  }else{
   meter.tier=2
   swarm.thin()
   console.info(`Lampiony: ${fps.toFixed(1)} fps, fewer far lanterns`)
  }
 }
 let prev=0
 function loop(now){
  if(!draw(now))return
  measure(now-prev);prev=now
  requestAnimationFrame(loop)
 }
 // The first frame is drawn behind the loading screen and before the clock starts: any shader the scene still has
 // to build is built then, so that wait never eats into the story; the clock starts on the next frame.
 requestAnimationFrame(now=>{
  start=now-JUMP*1000;last=now
  // a scene that cannot draw even its first frame gives way to the still, which still brings the gift
  try{render(now)}catch(err){broke=true;console.error(err);try{renderer.dispose()}catch{};return stillLife(story,letterReady)}
  story.shown=true
  if(motion){loading.hidden=true;return}         // the last moment, drawn once (and again by kick())
  requestAnimationFrame(now=>{
   start=now-JUMP*1000;last=prev=now
   if(FREEZE)loading.hidden=true
   else{loading.classList.add('gone');unveil=setTimeout(()=>{loading.hidden=true},2800)}   // fades with the scene's own fade-in
   loop(now)
  })
 })
}

// the page: what their lantern brings comes from the link; opened bare it brings nothing
let link=null,inner=null
try{link=parseV9(location.hash);inner=link&&parseGift(link.rest)}catch{}
const withLetter=!!inner&&(link.gift===GIFT.LETTER||link.gift===GIFT.BOTH)
// "Obejrzyj jeszcze raz" waits on the scene once the gift has been seen; starting over drops an offer still pending
const replay=document.getElementById('replay')
let offer=0
function offerReplay(ms){if(story.canReplay()){clearTimeout(offer);offer=setTimeout(()=>{replay.hidden=false},ms)}}
// opening the letter or the bouquet's close-up puts the offer away until it is put down again
function holdReplay(){clearTimeout(offer);replay.hidden=true}
const letter=withLetter?prepareLetter(link.rest):null
const story=startStory({
 gift:inner?link.gift:null,
 words:inner?link.words:'',
 // the rose count travels in the inner gift, the bouquet's colour, paper and ribbon in the v9 prefix
 recipe:inner&&{count:inner.size,tone:link.color,wrap:link.wrap,ribbon:link.ribbon},
 letterReady:letter,
 openLetter:()=>letter?.then(l=>l.open()),
 finished:offerReplay,
 looking:holdReplay,
 broken:!!location.hash&&!inner,
})
function watchAgain(){clearTimeout(offer);replay.hidden=true;story.replay()}
replay.onclick=watchAgain
// where the story cannot start over, the letter does not offer it either
if(!story.canReplay())document.getElementById('again')?.remove()

// The letter is read as on dlaciebie.html: the same dialog, sheet and handwriting, over the dimmed scene.
// Once it is put down, "Obejrzyj jeszcze raz" waits on the scene; the same line under the letter starts over at once.
async function prepareLetter(hash){
 const {readGift,writeLetter,finishWriting}=await import('./reading.js')
 const gift=await readGift(hash)
 const dialog=document.getElementById('reading'),garden=document.getElementById('garden')
 let replaying=false
 const again=document.getElementById('again')
 if(again)again.onclick=()=>{replaying=true;dialog.close()}
 dialog.onclose=()=>{
  finishWriting()
  garden.replaceChildren()
  dialog.classList.remove('fade')
  if(replaying){replaying=false;return watchAgain()}
  // put down up close, the offer waits until the close-up is left (leave() makes it)
  if(!closeUp.active)offerReplay(1200)
 }
 return {
  open(){
   if(dialog.open)return
   holdReplay()
   // the dialog's backdrop dims the lantern scene, which stays behind the letter
   dialog.classList.add('inScene','fade')
   garden.replaceChildren()
   writeLetter(gift.text,gift.settings,{legacy:gift.legacy,color:gift.color})
  },
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
