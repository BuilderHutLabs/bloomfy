// The lanterns: their own one, the near ones with paper bodies, the far ones and the sky full of them as points,
// and fireflies over the water near the shore.
import * as T from './three.js'
import {NOISE,U,rnd,ease} from './lamp-shared.js'

// ---------- lanterns ----------
// A sky lantern: a paper bag with rounded corners, wider at the top, open at the bottom.
function lanternGeometry(){
 const curve=new T.SplineCurve([[.335,0],[.345,.06],[.37,.25],[.41,.52],[.445,.78],[.455,.92],[.43,1.02],[.36,1.10],[.22,1.15],[.0,1.165]].map(([r,y])=>new T.Vector2(r,y)))
 const prof=curve.getPoints(30)
 const NS=40,n=3.2,H=1.165
 const P=[],UV=[],I=[]
 for(let j=0;j<prof.length;j++){
  for(let k=0;k<=NS;k++){
   const a=k/NS*Math.PI*2+Math.PI/4,c=Math.cos(a),s=Math.sin(a)
   const e=Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(s),n),-1/n)
   P.push(prof[j].x*c*e,prof[j].y,prof[j].x*s*e)
   UV.push(k/NS,prof[j].y/H)
  }
 }
 for(let j=0;j<prof.length-1;j++)for(let k=0;k<NS;k++){
  const a=j*(NS+1)+k,b=a+NS+1
  I.push(a,b,a+1,b,b+1,a+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(UV,2))
 g.setIndex(I);g.computeVertexNormals()
 return g
}

export const NEAR=64,FAR=560,COUNT=NEAR+FAR
// on a slow phone thin() leaves this many far lanterns and lanterns far off in the sky (of FAR and SKYL), fading the
// rest out over THIN seconds
const FAR_LOW=280,SKYL_LOW=160
const SKYL=320,THIN=2.5
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5
// lanterns go up in groups, as if from boats and from the far shore
const GROUPS=[[-30,-70,8.4],[25,-110,8.9],[-5,-130,9.4],[45,-138,9.9],[-55,-125,10.4],[10,-142,10.9],[-40,-100,11.4],[40,-60,11.9]]
function plan(i,shift=0){
 const near=i<NEAR
 if(near){
  return {near,x:rnd(-14,14),z:rnd(-36,3),y0:.3,t0:8.6+rnd(0,9)+shift,v:rnd(.7,1.6),seed:Math.random(),scale:rnd(.8,1.15),tx:rnd(-.09,.09),tz:rnd(-.09,.09),boost:0,lift:0,glow:0}
 }
 const g=GROUPS[Math.random()<.75?Math.floor(Math.random()*GROUPS.length):0]
 const loose=Math.random()<.3
 const z=Math.max(-147,Math.min(-36,loose?rnd(-147,-40):g[1]+gauss()*18))
 const spread=14+(-z)*.5
 const x=loose?rnd(-spread,spread):g[0]+gauss()*(10+(-z)*.08)
 return {near,x,z,y0:rnd(.3,1.2),t0:(loose?rnd(8.5,18):g[2]+rnd(0,7))+shift,v:rnd(1.6,3.8),seed:Math.random(),scale:1,boost:0,lift:0,glow:0}
}
// every lantern leans a little towards its own shade of gold, amber, honey or warm white
const TINTS=[[1,.27,.04],[1,.45,.12],[1,.62,.32],[1,.36,.07]]

// points: a soft halo around every lantern, a bright core for distant ones, the flame inside near ones
function pointsLayer(world,count,fn,frag,order,tints){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('aGlow',new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage))
 g.setAttribute('aSize',new T.BufferAttribute(new Float32Array(count).map(fn),1))
 g.setAttribute('aSeed',new T.BufferAttribute(new Float32Array(count).map(()=>Math.random()),1))
 g.setAttribute('aTint',new T.BufferAttribute(tints||new Float32Array(count*4),4))
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{uLight:U.light,uScale:{value:600},uTime:U.time},
  vertexShader:`attribute float aGlow,aSize,aSeed;attribute vec4 aTint;uniform float uScale,uTime;uniform vec3 uLight;varying float vGlow,vSeed;varying vec3 vLight;
  void main(){vLight=mix(uLight,aTint.rgb,aTint.w);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
   float dist=-mv.z;
   gl_PointSize=clamp(aSize*uScale/dist,1.5,512.);
   float flick=.9+.1*sin(uTime*9.+aSeed*40.)*sin(uTime*5.3+aSeed*11.);
   vGlow=aGlow*flick*(1.-smoothstep(160.,600.,dist)*.5);vSeed=aSeed;
   if(aGlow<.002)gl_PointSize=0.;}`,
  fragmentShader:`uniform float uTime;varying float vGlow,vSeed;varying vec3 vLight;${frag}`
 })
 const p=new T.Points(g,m)
 p.frustumCulled=false;p.renderOrder=order
 world.add(p)
 return {g,m,pos:g.attributes.position.array,glow:g.attributes.aGlow.array}
}

export function makeSwarm(world){
 // their lantern is first, and smaller than the others; reset() plans every lantern's flight anew
 const L=[]
 function reset(){
  L.length=0
  L.push({...plan(0),scale:.45})
  for(let i=1;i<COUNT;i++)L.push(plan(i))
 }
 reset()
 const tint=new Float32Array(COUNT*4)
 for(let i=0;i<COUNT;i++){const c=TINTS[Math.floor(Math.random()*TINTS.length)];tint.set([...c,i===0?0:Math.random()*.75],i*4)}
 const bodyGeo=lanternGeometry()
 bodyGeo.setAttribute('aTint',new T.InstancedBufferAttribute(tint.slice(0,NEAR*4),4))
 bodyGeo.setAttribute('aHero',new T.InstancedBufferAttribute(new Float32Array(NEAR).map((_,i)=>i===0?1:0),1))
 bodyGeo.setAttribute('aGlow',new T.InstancedBufferAttribute(new Float32Array(NEAR),1))
 bodyGeo.setAttribute('aSeed',new T.InstancedBufferAttribute(new Float32Array(NEAR).map(()=>Math.random()),1))
 const bodyMat=new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{uLight:U.light,uTime:U.time,tWords:{value:null},uWords:{value:0}},
  vertexShader:`attribute float aGlow,aSeed,aHero;attribute vec4 aTint;uniform vec3 uLight;varying vec2 vUv;varying vec3 vLocal,vN,vV,vLight;varying float vGlow,vSeed,vHero;
  void main(){vUv=uv;vLocal=position;vGlow=aGlow;vSeed=aSeed;vHero=aHero;vLight=mix(uLight,aTint.rgb,aTint.w);
   mat4 m=modelMatrix*instanceMatrix;
   vec4 w=m*vec4(position,1.);
   vN=mat3(m)*normal;vV=cameraPosition-w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uTime,uWords;uniform sampler2D tWords;varying vec2 vUv;varying vec3 vLocal,vN,vV,vLight;varying float vGlow,vSeed,vHero;${NOISE}
  float heart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-sqrt(2.)/4.;
   return sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
  void main(){
   float v=vUv.y;
   float amp=.06+.08*fract(vSeed*7.3);
   float flick=.9+amp*sin(uTime*(10.+vSeed*5.)+vSeed*31.)*sin(uTime*7.1+vSeed*13.)+.03*sin(uTime*23.+vSeed*7.);
   vec3 uLight=vLight;
   float d=length(vLocal-vec3(0.,.17,0.));
   float hot=1./(1.+d*d*10.);
   float facing=abs(dot(normalize(vN),normalize(vV)));
   float through=.38+.62*pow(facing,.9);
   vec3 col=mix(uLight,vec3(1.,.70,.38),hot*.55)*(hot*1.55+.24)*through;
   float fib=.88+.12*noise(vUv*vec2(70.,46.)+vSeed*13.);
   float crease=.93+.07*sin(v*64.+noise(vUv*vec2(9.,3.)+vSeed)*7.);
   col*=fib*crease;
   col*=mix(1.,.45,smoothstep(.72,1.,v));
   float corner=smoothstep(.035,.0,abs(fract(vUv.x*4.)-.5));
   col*=1.-corner*.6*(1.-uWords*vHero);
   col*=1.-smoothstep(.03,.0,v)*.7;
   // their lantern: gold ink on the paper, a heart on every face (or the words), borders and a chain of little scrolls
   if(vHero>.5){
    float fu=fract(vUv.x*4.+.5)-.5;
    float ink=0.;
    for(int k=0;k<2;k++){float c=k==0?.13:.84;ink=max(ink,smoothstep(.007,.002,abs(v-c))+smoothstep(.004,.0015,abs(v-c-.022)));}
    vec2 sp=vec2(fract(fu*7.)-.5,(v-.235)*7.);
    ink=max(ink,smoothstep(.06,.0,abs(length(sp)-.32))*step(abs(v-.235),.06));
    sp=vec2(fract(fu*7.)-.5,(v-.745)*7.);
    ink=max(ink,smoothstep(.06,.0,abs(length(sp)-.32))*step(abs(v-.745),.06));
    float hd=heart(vec2(fu*1.9,(v-.38)*1.55)/.32);
    float heartInk=max(smoothstep(.13,.03,abs(hd)),smoothstep(.0,-.25,hd)*.28);
    // or the sender's words instead of the hearts and the vine, written across every face
    // centred on a flat side, in the band between the scroll borders (a little taller than the canvas is, so the
    // letters stand taller); u runs right to left as you look at the paper, so x is turned round
    vec2 wq=vec2(.5-(fract(vUv.x*4.)-.5)/.92,(v-.27)/.44);
    float words=texture2D(tWords,wq).r*step(0.,wq.x)*step(wq.x,1.)*step(0.,wq.y)*step(wq.y,1.);
    ink=max(ink,mix(heartInk,words,uWords));
    float vine=abs(v-.62-.014*sin(fu*34.));
    ink=max(ink,smoothstep(.005,.0015,vine)*step(abs(fu),.44)*(1.-uWords));
    // the words in a deep warm brown, dark against the lit paper so they read from afar
    col=mix(col,col*mix(.30,.04,uWords)+mix(vec3(.95,.70,.30)*.14,vec3(.10,.035,.01),uWords)*vGlow,ink*.95);
   }
   if(!gl_FrontFacing)col*=1.45;
   col=col*vGlow*flick+vec3(.035,.03,.032)*(1.-min(vGlow,1.));
   gl_FragColor=vec4(col,1.);
  }`
 })
 const bodies=new T.InstancedMesh(bodyGeo,bodyMat,NEAR)
 bodies.instanceMatrix.setUsage(T.DynamicDrawUsage)
 bodies.frustumCulled=false
 world.add(bodies)

 const halos=pointsLayer(world,COUNT,(_,i)=>i<NEAR?4.2:rnd(3.4,4.6),`
  void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;if(d>1.)discard;
   float halo=exp(-d*d*5.)*.06+exp(-d*d*24.)*.09;
   gl_FragColor=vec4(vLight*halo*vGlow,1.);}`,10,tint)
 const cores=pointsLayer(world,FAR,()=>rnd(1.3,1.7),`
  void main(){vec2 q=gl_PointCoord-.5;q.x*=1.35;
   float d=length(q-vec2(0.,.05))*2.;
   float body=smoothstep(.62,.35,d);
   float bottom=smoothstep(.0,.5,-q.y+.1);
   vec3 c=mix(vLight,vec3(1.,.66,.34),.15+.3*bottom)*(.85+.6*bottom);
   gl_FragColor=vec4(c*body*vGlow,1.);}`,11,tint.slice(NEAR*4))
 const flames=pointsLayer(world,NEAR,()=>.32,`
  void main(){vec2 q=gl_PointCoord-.5;float d=length(q*vec2(1.,.7))*2.;
   float f=exp(-d*d*7.);
   gl_FragColor=vec4(vec3(1.,.82,.55)*f*vGlow*5.,1.);}`,12)
 flames.m.depthTest=true
 const skyTint=new Float32Array(SKYL*4)
 for(let i=0;i<SKYL;i++){const c=TINTS[Math.floor(Math.random()*TINTS.length)];skyTint.set([...c,Math.random()*.7],i*4)}
 const distant=pointsLayer(world,SKYL,()=>rnd(4,7),`
  void main(){vec2 q=gl_PointCoord-.5;q.x*=1.3;float d=length(q)*2.;
   float body=smoothstep(.55,.2,d);
   gl_FragColor=vec4(mix(vLight,vec3(1.,.7,.4),.25)*body*vGlow*1.1,1.);}`,11,skyTint)
 const skyData=Array.from({length:SKYL},()=>{
  const dist=rnd(380,1400),az=rnd(-.75,.75),el=rnd(.20,.75)
  return {x:Math.sin(az)*dist,z:16-Math.cos(az)*dist,y:Math.tan(el)*dist*.8+40,v:rnd(.6,1.6),t0:rnd(10,19),seed:Math.random()}
 })
 // their lantern is smaller than the others
 halos.g.attributes.aSize.array[0]=2.2;flames.g.attributes.aSize.array[0]=.15

 // fireflies over the water near the shore
 const FF=70
 const fireflies=pointsLayer(world,FF,()=>.09,`
  void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float f=exp(-d*d*6.);
   gl_FragColor=vec4(vec3(.95,1.,.55)*f*vGlow*3.,1.);}`,13)
 const ffData=Array.from({length:FF},()=>({x:rnd(-20,20),y:rnd(.3,3.5),z:rnd(-45,2),s:Math.random()}))
 const layers=[halos,cores,flames,fireflies,distant]
 const m4=new T.Matrix4(),q=new T.Quaternion(),e3=new T.Euler(),s3=new T.Vector3(),p3=new T.Vector3()
 // a point's position, written straight into its layer's array (no array per point per frame)
 const put=(a,i,x,y,z)=>{const j=i*3;a[j]=x;a[j+1]=y;a[j+2]=z}
 // how many far lanterns and sky lanterns are drawn; thin() fades the ones past FAR_LOW and SKYL_LOW out (fade goes
 // from 1 to 0), then they are no longer drawn or moved, for the rest of the visit
 let farN=FAR,skyN=SKYL,fade=1,thinning=false
 function thin(){if(farN===FAR)thinning=true}

 // every frame: their lantern sits where the story puts it (ours), turned by yaw; the rest rise on their own
 function update(t,dt,ours,ignite,yaw,motion){
  if(thinning){
   fade=Math.max(0,fade-dt/THIN)
   if(fade===0){
    thinning=false;farN=FAR_LOW;skyN=SKYL_LOW
    halos.g.setDrawRange(0,NEAR+farN);cores.g.setDrawRange(0,farN);distant.g.setDrawRange(0,skyN)
   }
  }
  const count=NEAR+farN
  for(let i=0;i<count;i++){
   const l=L[i]
   if(i===0){
    l.glow=ignite
    halos.glow[0]=ignite;put(halos.pos,0,ours.x,ours.y+.27,ours.z)
    e3.set(Math.sin(t*.7)*.04,yaw,Math.sin(t*.55)*.04);q.setFromEuler(e3)
    m4.compose(p3.copy(ours),q,s3.set(.45,.45,.45));bodies.setMatrixAt(0,m4)
    bodyGeo.attributes.aGlow.array[0]=ignite
    put(flames.pos,0,ours.x,ours.y+.08,ours.z);flames.glow[0]=ignite
    continue
   }
   const tau=t-l.t0
   const lit=ease((tau+1.6)/1.6)
   l.boost=Math.max(0,l.boost-dt*.3)
   l.lift+=l.boost*dt*2.4
   const up=tau>0?l.v*(tau-1.8*(1-Math.exp(-tau/1.8))):0
   const y=l.y0+up+l.lift
   const k=Math.min(1,up*.25)
   const x=l.x+(tau>0?tau*.22*Math.min(1,up*.06):0)+Math.sin(t*.5+l.seed*30)*.4*k
   const z=l.z-(tau>0?tau*.05:0)+Math.cos(t*.4+l.seed*17)*.3*k
   l.glow=lit*(1+l.boost*.8)*(i>=NEAR+FAR_LOW?fade:1)
   if(!motion&&t>26&&y>170)Object.assign(L[i],plan(i,t-6))
   halos.glow[i]=l.glow
   const cy=y+(l.near?.6*l.scale:.5)
   put(halos.pos,i,x,cy,z)
   if(i<NEAR){
    e3.set(l.tx*k+Math.sin(t*.7+l.seed*20)*.05*k,l.seed*6.28+t*(.03+.05*l.seed),l.tz*k+Math.sin(t*.55+l.seed*9)*.05*k)
    q.setFromEuler(e3)
    const s=lit>.35?l.scale*(.75+.25*Math.min(1,lit*1.5)):1e-4
    m4.compose(p3.set(x,y,z),q,s3.set(s,s,s))
    bodies.setMatrixAt(i,m4)
    bodyGeo.attributes.aGlow.array[i]=l.glow
    put(flames.pos,i,x,y+.17*l.scale,z)
    flames.glow[i]=l.glow
   }else{
    put(cores.pos,i-NEAR,x,cy,z)
    cores.glow[i-NEAR]=l.glow
   }
  }
  for(let i=0;i<skyN;i++){
   const d=skyData[i],tau=t-d.t0
   put(distant.pos,i,d.x+Math.sin(t*.2+d.seed*9)*3,d.y+Math.max(0,tau)*d.v,d.z)
   distant.glow[i]=ease(tau/3)*(.6+.4*d.seed)*(i>=SKYL_LOW?fade:1)
  }
  for(let i=0;i<FF;i++){
   const f=ffData[i]
   put(fireflies.pos,i,f.x+Math.sin(t*.3+f.s*20)*1.5,f.y+Math.sin(t*.7+f.s*9)*.4,f.z+Math.cos(t*.25+f.s*13)*1.5)
   fireflies.glow[i]=Math.max(0,Math.sin(t*(.8+f.s)+f.s*40))**3*ease((t-2)/4)*(1-ease((t-14)/6))
  }
  bodies.instanceMatrix.needsUpdate=true
  bodyGeo.attributes.aGlow.needsUpdate=true
  for(const l of layers){l.g.attributes.position.needsUpdate=true;l.g.attributes.aGlow.needsUpdate=true}
 }

 // a tap near a lit lantern (not theirs) gives it a little lift and makes it glow brighter
 function boost(cx,cy,camera){
  let best=-1,bd=80*80
  for(let i=1;i<NEAR+farN;i++){
   if(L[i].glow<.5)continue
   p3.set(halos.pos[i*3],halos.pos[i*3+1],halos.pos[i*3+2]).project(camera)
   if(p3.z>1)continue
   const dx=(p3.x*.5+.5)*innerWidth-cx,dy=(-p3.y*.5+.5)*innerHeight-cy
   const d=dx*dx+dy*dy;if(d<bd){bd=d;best=i}
  }
  if(best>=0)L[best].boost=1
 }

 // the points are sized in pixels: scale is the drawing buffer's height over the view's tangent
 const setScale=scale=>{for(const l of layers)l.m.uniforms.uScale.value=scale}
 // their lantern carries words (a texture from wordsTexture() in lamp-gift.js) instead of its hearts
 const write=map=>{bodyMat.uniforms.tWords.value=map;bodyMat.uniforms.uWords.value=map?1:0}
 // on a slow phone: half the far lanterns and half the sky's fade out and are not drawn any more (never back)
 return {update,boost,setScale,reset,write,thin}
}
