// The boat with the two of them, and the willow branches framing the first shot.
import * as T from './three.js'
import {GLTFLoader} from './loader.js'
import {SHE,HE,POSE,drawFigure,drawParts,posed} from './people.js'
import {SKYCOL,NOISE,U,lampU,petalU,rnd} from './lamp-shared.js'

// ---------- the boat with the two of them ----------
export const BOAT=new T.Vector3(0,0,8.8)
const PU=.0105*.86   // one unit of the storyboard drawings, in metres (people)

// the clinker rowboat modelled in Blender, ambient occlusion baked into its vertex colours
export const loadBoat=()=>new GLTFLoader().loadAsync('boat.glb')
const boatMat=(base,kind)=>new T.ShaderMaterial({
 side:T.DoubleSide,vertexColors:true,
 uniforms:{...lampU,uNight:U.night,uTime:U.time,uBase:{value:base},uGrain:{value:kind==='paint'?0:kind==='cloth'?.2:1},uGloss:{value:kind==='paint'?1:kind==='cloth'?0:.55}},
 vertexShader:`varying vec3 vW,vN,vL;varying float vAO;void main(){vL=position;vAO=1.;
  #ifdef USE_COLOR
  vAO=color.r;
  #endif
  vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform vec3 uLamp,uBase;uniform float uLampGlow,uNight,uTime,uGrain,uGloss;varying vec3 vW,vN,vL;varying float vAO;${NOISE}${SKYCOL}
 void main(){
  vec3 n=length(vN)>1e-5?normalize(vN):vec3(0.,1.,0.);vec3 v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;
  vec3 L=uLamp-vW;float d=length(L);
  float flick=.9+.1*sin(uTime*11.)*sin(uTime*6.3);
  float diff=max(dot(n,L/d),0.);
  vec3 h=normalize(L/d+v);
  float spec=(pow(max(dot(n,h),0.),90.)*.9+pow(max(dot(n,h),0.),12.)*.12)*uGloss;
  float rimSky=pow(1.-max(dot(n,v),0.),4.)*.35*uGloss;
  vec3 lamp=vec3(1.,.52,.20)*uLampGlow*flick*(diff+spec)*3.4/(1.+d*d*2.2);
  vec3 sky=horizonCol(uNight)*(.06+.09*max(n.y,0.))+vec3(.004,.005,.01);
  // wood grain runs along the boat
  float grain=mix(1.,.72+.28*noise(vec2(vL.x*14.,(vL.y+vL.z)*160.))*noise(vec2(vL.x*3.,(vL.y-vL.z)*40.)+3.),uGrain);
  float ao=mix(.35,1.,vAO);
  vec3 col=uBase*grain*ao*(lamp+sky)+horizonCol(uNight)*rimSky*ao*.25;
  if(!(col.r>=0.&&col.r<1e4))col=vec3(0.);
  gl_FragColor=vec4(col,1.);
 }`
})

export function makeBoat(world,boatGltf){
 const boatGroup=new T.Group()
 boatGroup.position.copy(BOAT)
 boatGltf.scene.traverse(o=>{
  if(!o.isMesh)return
  const c=o.material.color?o.material.color.clone():new T.Color(.3,.18,.1)
  const name=o.material.name||''
  o.material=boatMat(c,name.startsWith('paint')?'paint':name.startsWith('cloth')?'cloth':'wood')
 })
 boatGroup.add(boatGltf.scene)
 world.add(boatGroup)

 // The couple: a card in the boat, redrawn every frame so their arms can move
 // and the lantern can paint a warm edge on whichever side faces it.
 const PCAN=document.createElement('canvas');PCAN.width=640;PCAN.height=704
 const pctx=PCAN.getContext('2d')
 const ptex=new T.CanvasTexture(PCAN)
 const mixPose=(a,b,k)=>a.map((arm,i)=>arm.map((p,j)=>[p[0]+(b[i][j][0]-p[0])*k,p[1]+(b[i][j][1]-p[1])*k]))
 // colours: her in a burgundy coat with dark auburn hair, him in a deep navy jacket; and a height map
 // (blue): the body rounded, hair a little proud of it, arms and hands standing in front
 const ACAN=document.createElement('canvas');ACAN.width=640;ACAN.height=704
 const actx=ACAN.getContext('2d')
 const atex=new T.CanvasTexture(ACAN);atex.colorSpace=T.SRGBColorSpace
 const HCAN=document.createElement('canvas');HCAN.width=640;HCAN.height=704
 const hctx=HCAN.getContext('2d')
 const PAINT=[{coat:'#5a1a24',skin:'#a8735c',hair:'#3a1d14',sleeve:'#5f1c27',hand:'#b07a62'},
              {coat:'#1d2738',skin:'#a06c55',hair:'#22170f',sleeve:'#202b3e',hand:'#a8735c'}]
 const HEIGHT={coat:'rgb(0,0,150)',skin:'rgb(0,0,150)',hair:'rgb(0,0,175)',sleeve:'rgb(0,0,255)',hand:'rgb(0,0,255)'}
 function drawCouple(arms,lx,ly,lean,breath){
  for(const c of [pctx,actx,hctx]){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,640,704);c.setTransform(3.2,0,0,3.2,320,640)}
  const figs=[[SHE,arms[0],0],[HE,arms[1],1]]
  // red: a thin warm edge on the side facing the lantern
  pctx.fillStyle=pctx.strokeStyle='rgb(255,0,0)'
  for(const [f,a,i] of figs)posed(pctx,f,lean[i],breath[i],()=>drawFigure(pctx,f,a,1.12))
  pctx.globalCompositeOperation='destination-in'
  const g=pctx.createRadialGradient(lx,ly,0,lx,ly,170)
  g.addColorStop(0,'#000');g.addColorStop(.5,'rgba(0,0,0,.65)');g.addColorStop(1,'rgba(0,0,0,0)')
  pctx.fillStyle=g;pctx.fillRect(-100,-200,200,220)
  pctx.globalCompositeOperation='source-over'
  pctx.fillStyle=pctx.strokeStyle='rgb(0,0,0)'
  for(const [f,a,i] of figs){
   const dx=lx-f.head[0],dy=ly-f.head[1],len=Math.hypot(dx,dy)||1
   pctx.save();pctx.translate(-dx/len*.9,-dy/len*.9);posed(pctx,f,lean[i],breath[i],()=>drawFigure(pctx,f,a,1.05));pctx.restore()
  }
  for(const [f,a,i] of figs){
   posed(actx,f,lean[i],breath[i],()=>drawParts(actx,f,a,PAINT[i]))
   posed(hctx,f,lean[i],breath[i],()=>drawParts(hctx,f,a,HEIGHT))
  }
  pctx.setTransform(1,0,0,1,0,0);pctx.globalCompositeOperation='lighter';pctx.drawImage(HCAN,0,0)
  pctx.globalCompositeOperation='source-over'
  ptex.needsUpdate=true;atex.needsUpdate=true
 }
 // light on the couple: the height map is blurred through the texture's mip levels and turned into normals,
 // so the lantern wraps round faces, shoulders and sleeves; the sky lights them from above, the moon from behind
 const peopleMat=new T.ShaderMaterial({
  transparent:true,
  uniforms:{tMap:{value:ptex},tAlb:{value:atex},uRim:{value:0},uLight:U.light,uNight:U.night,uMoonDir:U.moonDir,uMoon:U.moon,...lampU,...petalU,
   uTexel:{value:new T.Vector2(1/640,1/704)}},
  vertexShader:`varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D tMap,tAlb;uniform float uRim,uNight,uLampGlow,uMoon,uSwarm;uniform vec3 uLight,uLamp,uMoonDir;uniform vec2 uTexel;varying vec2 vUv;varying vec3 vW;${NOISE}${SKYCOL}
  float hgt(vec2 uv){return texture2D(tMap,uv,1.).b*.22+texture2D(tMap,uv,2.2).b*.38+texture2D(tMap,uv,3.6).b*.40;}
  void main(){vec4 t=texture2D(tMap,vUv);if(t.a<.03)discard;
   vec3 alb=texture2D(tAlb,vUv).rgb;
   float h=hgt(vUv);
   vec2 e=uTexel*5.;
   float hx=hgt(vUv+vec2(e.x,0.))-hgt(vUv-vec2(e.x,0.)),hy=hgt(vUv+vec2(0.,e.y))-hgt(vUv-vec2(0.,e.y));
   vec3 n=normalize(vec3(-hx*5.5,-hy*5.5,1.));
   // a little texture: folds running down the coats, strands in the hair
   alb*=.88+.12*noise(vUv*vec2(90.,9.))+.05*noise(vUv*vec2(300.,40.));
   vec3 L=uLamp-vW;float d=length(L);L/=d;
   // light from between them falls across their profiles: the side towards it glows, the far side stays dark
   float wrap=max(0.,(dot(n,L)+.08)/1.08);
   float flick=.92+.08*sin(vW.x*3.+uLampGlow*40.);
   vec3 warm=mix(uLight,vec3(1.,.78,.52),.45);
   vec3 lamp=warm*wrap*wrap*uLampGlow*2.4/(1.+d*d*2.6)*flick;
   // later the whole lake of lanterns behind them outlines both edges, and the glowing water lights them from below
   float edge=pow(1.-n.z,1.6);
   float sw=min(1.,uSwarm*3.5);     // the couple see the lake fill with lanterns sooner than the sky does
   vec3 swarm=vec3(1.,.56,.24)*sw*(edge*.55+max(-n.y,0.)*.10+.035);
   float ao=mix(.55,1.,smoothstep(.05,.45,h));
   vec3 sky=(mix(vec3(.30,.22,.40),vec3(.035,.045,.085),uNight)*.22)*(.35+.65*max(n.y,0.));
   vec2 md=normalize(vec2(uMoonDir.x,uMoonDir.y)+1e-4);
   float moonRim=pow(1.-n.z,2.)*max(0.,dot(normalize(n.xy+1e-4),md))*uMoon*uNight;
   vec3 col=alb*(lamp+sky+swarm)*ao+vec3(1.,.6,.3)*edge*edge*sw*.05+vec3(.55,.62,.85)*moonRim*.05+mix(vec3(.010,.006,.009),vec3(.003,.003,.006),uNight);
   vec3 rim=warm*.55*uRim*t.r;
   col=col+rim*.75;
   gl_FragColor=vec4(col,t.a);}`
 })
 const people=new T.Mesh(new T.PlaneGeometry(200*PU,220*PU),peopleMat)
 people.position.set(0,90*PU,0)
 boatGroup.add(people)
 const p3=new T.Vector3()
 let drawn=false
 return {
  group:boatGroup,
  // the boat rocks a little
  rock(t){
   boatGroup.position.set(BOAT.x,Math.sin(t*.9)*.018,BOAT.z)
   boatGroup.rotation.set(Math.sin(t*.7)*.012,0,Math.sin(t*.8+1)*.02)
   boatGroup.updateMatrixWorld(true)
  },
  // the couple breathe, lean towards the flame, lean back to watch it go, then turn to each other and hold hands;
  // lamp is the flame in world space, raise and hold how far the lantern has been lifted and let go
  couple(t,lamp,ignite,raise,hold){
   const lampLocal=boatGroup.worldToLocal(p3.copy(lamp))
   const lx=lampLocal.x/PU,ly=-lampLocal.y/PU
   if(t<14||!drawn){
    drawn=true
    const lean=[(2-4*raise)*(1-hold)+7*hold,(2-4*raise)*(1-hold)+5.5*hold]
    const breath=[.007*Math.sin(t*1.5),.008*Math.sin(t*1.3+1.7)]
    drawCouple(mixPose(mixPose(POSE.light,POSE.raise,raise),POSE.hold,hold),lx,ly,lean,breath)
   }
   peopleMat.uniforms.uRim.value=ignite/(1+Math.max(0,lampLocal.distanceTo(people.position)-.4)**2*.6)
  },
 }
}

// ---------- willow branches framing the first shot ----------
// Hanging strands just in front of the lens, dark against the dusk, softly out of focus and swaying.
// As the camera glides forward under them they slide out of the frame on their own.
export function makeWillow(scene){
 const inst=[]
 const add=(base,t,len,phase,angle,sl,sw,kind)=>inst.push([...base,t,len,phase,angle,sl,sw,kind])
 const strands=(cx,cz,count,spread)=>{
  for(let k=0;k<count;k++){
   const base=[cx+rnd(-spread,spread),2.9+rnd(0,.35),cz+rnd(-.6,.5)],len=rnd(.35,1.35),phase=rnd(0,6.28)
   for(let j=0;j<12;j++)add(base,(j+.5)/12,len,phase,0,len/12*1.15,.007,1)
   const n=Math.floor(len/.018)
   for(let j=0;j<n;j++){
    const t=.03+.97*(j+.5)/n,side=j%2?1:-1
    add(base,t,len,phase,side*rnd(.10,.34),rnd(.08,.12)*(1-.2*t),rnd(.011,.016),0)
   }
  }
 }
 strands(-.84,14.15,46,.42)
 strands(.8,13.95,24,.34)
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0, 1,-1,0, 1,1,0, 0,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 const col=(i,n)=>new T.InstancedBufferAttribute(new Float32Array(inst.flatMap(r=>r.slice(i,i+n))),n)
 g.setAttribute('aBase',col(0,3));g.setAttribute('aT',col(3,1));g.setAttribute('aLen',col(4,1));g.setAttribute('aPhase',col(5,1))
 g.setAttribute('aAngle',col(6,1));g.setAttribute('aSize',col(7,2));g.setAttribute('aKind',col(9,1))
 g.instanceCount=inst.length
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uTime:U.time,uNight:U.night,uLampGlow:lampU.uLampGlow},
  vertexShader:`attribute vec3 aBase;attribute float aT,aLen,aPhase,aAngle,aKind;attribute vec2 aSize;
  uniform float uTime;varying vec2 vQ;varying float vKind,vT;
  vec3 strand(float t){
   float sway=sin(uTime*.55+aPhase)*.07+sin(uTime*1.4+aPhase*2.3)*.025;
   float bend=pow(t,1.6);
   return aBase+vec3((sway+.06*sin(aPhase))*bend*aLen,-t*aLen,.06*bend*aLen*cos(aPhase*1.3));
  }
  void main(){
   vec3 c=strand(aT);
   vec3 dirW=strand(min(aT+.03,1.))-strand(max(aT-.03,0.));
   vec4 cv=viewMatrix*vec4(c,1.);
   vec2 dv=(viewMatrix*vec4(dirW,0.)).xy;dv=length(dv)>1e-5?normalize(dv):vec2(0.,-1.);
   float a=aAngle*(1.+.25*sin(uTime*1.1+aPhase+aT*7.));
   vec2 ax=vec2(dv.x*cos(a)-dv.y*sin(a),dv.x*sin(a)+dv.y*cos(a)),ay=vec2(-ax.y,ax.x);
   float along=aKind>.5?position.x-.5:position.x;
   cv.xy+=ax*along*aSize.x+ay*position.y*aSize.y*.5;
   gl_Position=projectionMatrix*cv;
   vQ=vec2(position.x,position.y);vKind=aKind;vT=aT;
  }`,
  fragmentShader:`uniform float uNight,uLampGlow;varying vec2 vQ;varying float vKind,vT;${SKYCOL}
  void main(){
   float w=vKind>.5?1.:pow(max(sin(3.1416*vQ.x),0.),.75);
   float soft=vKind>.5?.7:.75;                       // close to the lens: soft, out-of-focus edges
   float a=smoothstep(w,w*(1.-soft)-.05,abs(vQ.y));
   if(a<.01)discard;
   vec3 c=vec3(.004,.007,.005)+horizonCol(uNight)*.035*(1.-vT*.5)+vec3(1.,.55,.25)*.012*uLampGlow;
   gl_FragColor=vec4(c,a*.92);
  }`
 })
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=25
 scene.add(mesh)
}
