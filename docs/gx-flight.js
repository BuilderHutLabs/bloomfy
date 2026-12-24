// "Galaktyka": the flight from a night meadow through the Milky Way to the star that opens into a flower. The look
// (gx-look.js) must be chosen before this module is imported. It draws on #stage and tells the page the rest.
// Diagnostics: ?t=N starts N seconds in, &open=N the star was touched N seconds ago, &freeze holds that moment;
// ?bake makes the sky's pictures anew (window.baked).
import * as T from './three.js'
import {makeFilm} from './gx-film.js'
import {U as FILM} from './lamp-shared.js'
import {LOOK} from './gx-look.js'
import {makeTouch} from './gx-touch.js'
import {V,U,preload,baked,path,progress,speed,smooth,clamp,mix,LAND} from './gx-shared.js'
import {makeSky,makeStars,makeGalaxy,makeMeteors,GALAXY} from './gx-sky.js'
import {makeNebula} from './gx-nebula.js'
import {makeMeadow} from './gx-meadow.js'
const Q=new URLSearchParams(location.search),FREEZE=Q.has('freeze')

// words: the sender's, or ''. on: hint(text), star(ready) the star may be touched, words(shown), again(shown) the
// flight may be watched again, lost() the picture is gone for good. ending: gx-glass.js or gx-rose.js.
// Settles once the first frame is drawn; the clock starts then.
export async function startFlight({words,on,ending}){
const canvas=document.getElementById('stage')
const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
renderer.toneMapping=T.NoToneMapping
let gone=false
canvas.addEventListener('webglcontextlost',()=>{if(gone)return;gone=true;renderer.setAnimationLoop(null);on.lost()})
let ratio=Math.min(2,devicePixelRatio||1)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.1,9000)
// one after the other: they share the seeded rand(), and only a fixed order gives everyone the same sky
preload('gx-sky','gx-galaxy','gx-clouds')
const {far,dome}=await makeSky(renderer,scene),galaxy=await makeGalaxy(renderer,scene),nebula=await makeNebula(renderer);window.baked=baked
makeStars(scene)
const meadow=makeMeadow(scene);scene.add(nebula.lay)
const END=path.getPointAt(1),toGalaxy=GALAXY.clone().sub(END).normalize()
// at the end the star hangs in the middle, with the galaxy spread out below it
const endLook=new T.Quaternion(),M=new T.Matrix4(),UP=V(0,1,0)
const facing=(q,dir,up=UP)=>q.setFromRotationMatrix(M.lookAt(V(0,0,0),dir,up))
facing(endLook,toGalaxy.clone().add(V(0,.36,0)).normalize())
const starAt=END.clone().add(V(0,.75,-8.6).applyQuaternion(endLook))
const flower=await ending.makeEnding({scene,camera,starAt,endLook,words})
const meteors=LOOK.meteors?makeMeteors(camera,scene):null
// on the way there the gaze holds the star where it will hang at the end
const q3=new T.Quaternion(),q4=new T.Quaternion(),SIDE=V(1,0,0),HANG=Math.atan2(.75,8.6),toStar=V(0,0,0)
// (from afar the galaxy lies further below it: the star then rides higher, so that both stay in the picture)
const toCore=V(0,0,0),apart=from=>toStar.copy(starAt).sub(from).angleTo(toCore.copy(GALAXY).sub(from)),APART=apart(END)
const starLook=(from,lift=HANG+clamp(.85*(apart(from)-APART),0,.34))=>facing(q3,toStar.copy(starAt).sub(from).normalize()).multiply(q4.setFromAxisAngle(SIDE,-lift))
const film=makeFilm(renderer),fm=film.finalMat.uniforms
fm.uExposure.value=1.12;fm.uFocus.value=0

function size(){
 renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
 const db=renderer.getDrawingBufferSize(new T.Vector2())
 camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?68:54;camera.updateProjectionMatrix()
 film.setSize(db);nebula.setSize(db.x,db.y)
 U.ratio.value=ratio;U.px.value=db.y/(2*Math.tan(camera.fov*Math.PI/360))
}
size();addEventListener('resize',()=>{if(!gone)size()})

// looking around: the finger or the mouse, eased, and it springs back
const look={x:0,y:0,tx:0,ty:0,down:null,moved:0}
const touch=makeTouch({land:LAND,tapFrom:LOOK.tapFrom})
let clock=+Q.get('t')||0
if(Q.has('open'))touch.reset(clock-(+Q.get('open')))
canvas.addEventListener('pointerdown',e=>{look.down=[e.clientX,e.clientY,look.tx,look.ty];look.moved=0;canvas.setPointerCapture(e.pointerId)})
canvas.addEventListener('pointermove',e=>{if(!look.down)return;const k=1.1/Math.min(innerWidth,innerHeight),dx=e.clientX-look.down[0],dy=e.clientY-look.down[1]
 look.moved=Math.max(look.moved,Math.hypot(dx,dy));look.tx=clamp(look.down[2]+dx*k,-.6,.6);look.ty=clamp(look.down[3]+dy*k,-.35,.35)})
canvas.addEventListener('pointerup',e=>{if(!look.down)return;look.down=null;if(look.moved<9)tap(e.clientX,e.clientY);look.tx=look.ty=0})
canvas.addEventListener('pointercancel',()=>{look.down=null;look.tx=look.ty=0})
function tap(x,y){
 const p=starAt.clone().project(camera),d=Math.hypot((p.x*.5+.5)*innerWidth-x,(-p.y*.5+.5)*innerHeight-y)
 if(d<Math.min(innerWidth,innerHeight)*.24)touch.open(clock)
}
// tells the page something only when it changes
const told={},tell=(name,value)=>{if(told[name]!==value){told[name]=value;on[name](value)}}

const up3=V(0,1,0),q1=new T.Quaternion(),q2=new T.Quaternion(),e1=new T.Euler(0,0,0,'YXZ'),dir=V(0,0,0),ahead=V(0,0,0)
let fade=0
function frame(dt){
 const t=clock,s=progress(t),since=touch.since(t)
 fade=Math.min(1,fade+dt/LOOK.fadeIn)
 U.time.value=FILM.time.value=t;U.s.value=s;U.speed.value=speed(t)
 path.getPointAt(s,camera.position)
 path.getTangentAt(s,U.vel.value)
 // the gaze: over the meadow, slowly up to the stars, then along the flight, and at last to the star
 q1.setFromEuler(e1.set(LOOK.pitch(t),0,0))
 path.getPointAt(Math.min(1,s+.045),ahead);dir.copy(ahead).sub(camera.position)
 if(dir.lengthSq()<1)dir.copy(U.vel.value);dir.normalize()
 facing(q2,dir)
 q1.slerp(q2,smooth(.03,.15,s)).slerp(starLook(camera.position),smooth(.58,.86,s))
 camera.quaternion.copy(q1)
 // once the star has opened, the finger turns the flower rather than the view
 const hold=1-.88*smooth(1,4,since)
 if(LOOK.circle&&since>=0){// the making is watched from close by; then the camera draws back round the opening flower
  const near=1-.38*smooth(.2,2.2,since)+.25*smooth(3.4,9.5,since),turn=q2.setFromAxisAngle(up3.set(0,1,0).applyQuaternion(endLook),.16*smooth(1,12,since))
  camera.position.sub(starAt).multiplyScalar(near).applyQuaternion(turn).add(starAt);camera.quaternion.premultiply(turn)
 }
 // speed widens the view a little, as if the sky were rushing in
 const wide=(camera.aspect<1?68:54)+9*smooth(...LOOK.rush,U.speed.value);if(Math.abs(wide-camera.fov)>.01){camera.fov=wide;camera.updateProjectionMatrix();U.px.value=film.frame.height/(2*Math.tan(wide*Math.PI/360))}
 const fly=smooth(.05,.2,s)*(1-smooth(.8,.98,s))
 look.x+=(look.tx-look.x)*Math.min(1,dt*5);look.y+=(look.ty-look.y)*Math.min(1,dt*5)
 camera.quaternion.multiply(q2.setFromEuler(e1.set(look.y*hold+Math.sin(t*.31)*.008,look.x*hold+Math.sin(t*.23)*.011,Math.sin(t*.34)*.10*fly)))
 camera.position.y+=Math.sin(t*.8)*.02
 camera.updateMatrixWorld()
 far.position.copy(camera.position)
 dome.material.uniforms.uLow.value=1-smooth(.035,.15,s)
 dome.material.uniforms.uBand.value=LOOK.band(s,since)
 galaxy.update(t,s,flower.hush(since));meadow.update(s,camera.position)
 flower.update({t,since,near:smooth(.70,.84,s),spin:{x:look.x*(1-hold),y:look.y*(1-hold)}})
 if(meteors){const past=since-13,every=9;meteors.update([[t-3.1,-.05,.62,-.62],[past>0?past%every:-1,[-.2,.25,.02][Math.floor(past/every)%3]||0,.42,-.5]])}
 fm.uBloom.value=flower.bloom(since)
 nebula.render(camera,s)
 renderer.setClearColor(0,1)
 renderer.setRenderTarget(film.frame);renderer.render(scene,camera)
 fm.tBloom.value=film.bloom();fm.tSoft.value=film.frame.texture;fm.uFade.value=fade*fade
 film.pass(film.finalMat,null)
 tell('hint',LOOK.lookUp&&t>LOOK.lookUp[0]&&t<LOOK.lookUp[1]?'Popatrz w górę':'')
 tell('star',since<0&&t>LOOK.starFrom)
 tell('words',since>flower.wordsAt)
 tell('again',since>flower.doneAt&&!FREEZE)
}
{// draw everything once behind the loading screen, or the flower would stutter into being at the touch
 const hidden=[];scene.traverse(o=>{if(!o.visible){hidden.push(o);o.visible=true}})
 renderer.setRenderTarget(film.frame);renderer.render(scene,camera);for(const o of hidden)o.visible=false
}
frame(0);renderer.getContext().finish()
if(gone)throw new Error('the WebGL context was lost')
// a slow device: fewer pixels, once or twice, never back up. The first frames (n<0) are the browser warming up, or
// the picture settling after a change, and say nothing about the device.
const WARM=-40
let last=performance.now(),n=WARM,sum=0
const stats=window.stats={fps:0,ratio}
renderer.setAnimationLoop(now=>{
 const gap=now-last;last=now;const dt=Math.min(.05,Math.max(0,gap/1000))
 if(!FREEZE){clock+=dt;touch.tick(clock)}
 frame(FREEZE?1:dt)
 if(gap<500&&n++>=0)sum+=gap
 if(n===90){
  stats.fps=90000/sum;n=sum=0
  if(stats.fps<34&&ratio>.8&&!FREEZE){ratio*=.75;stats.ratio=ratio;n=WARM;size()}
 }
})
return {open:()=>touch.open(clock),replay(){fade=0;clock=0;touch.reset()}}
}
