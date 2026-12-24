// The lake: mist drifting low over it, the water with the world's reflection, and cherry petals on and above it.
import * as T from './three.js'
import {NOISE,SKYCOL,U,lampU,petalU,rnd,RT} from './lamp-shared.js'
import {BOAT} from './lamp-boat.js'

// ---------- mist drifting low over the lake ----------
// sheets at several distances, each its own pattern and speed; warmed by the village on the left,
// silvered by the moon at night, thinning out near the boat so the couple stays clear
function mistSheet(world,z,height,width,seed,speed,strength){
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uNight:U.night,uTime:U.time,uMoon:U.moon,uSeed:{value:seed},uSpeed:{value:speed},uStrength:{value:strength}},
  vertexShader:`varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uNight,uTime,uMoon,uSeed,uSpeed,uStrength;varying vec2 vUv;varying vec3 vW;${NOISE}${SKYCOL}
  void main(){
   vec2 p=vec2(vW.x*.018,vUv.y*1.4)+vec2(uTime*uSpeed,uSeed);
   float n=fbm(p+vec2(fbm(p*.7+uSeed)*1.2,0.));
   float wisps=smoothstep(.40,.82,n)*(.6+.4*fbm(p*3.1-vec2(uTime*uSpeed*1.7,0.)));
   float a=wisps*smoothstep(0.,.35,vUv.y)*smoothstep(1.,.25,vUv.y)*smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x);
   a*=uStrength;
   vec3 c=horizonCol(uNight)*.55+vec3(.012,.014,.02);
   c+=vec3(1.,.62,.34)*.10*smoothstep(40.,-60.,vW.x)*smoothstep(-200.,-110.,vW.z);   // the village's warm light
   c+=vec3(.55,.62,.82)*.07*uMoon*uNight;
   gl_FragColor=vec4(c,a);
  }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(width,height),m)
 mesh.position.set(0,height*.38,z);mesh.renderOrder=3;world.add(mesh)
}
export function makeMist(world){
 for(const [z,h,w,seed,speed,str] of [[-146,12,1600,1.3,.010,.55],[-125,8,1300,4.1,.014,.5],[-100,6,1000,7.7,.018,.45],[-75,4.5,700,2.2,.022,.40],[-52,3.2,480,9.9,.028,.32],[-32,2.2,300,5.5,.034,.22]]){
  mistSheet(world,z,h,w,seed,speed,str)
 }
}

// ---------- cherry petals: rafts of them floating on the lake, and a few drifting down through the air ----------
// Pale pink, lit by the dusk sky, by the moon, by the whole swarm of lanterns overhead and warmly by their own.

const PETAL_LIGHT=`uniform float uNight,uLampGlow,uMoon,uSwarm;uniform vec3 uLamp,uLight;${SKYCOL}
 vec3 petalLight(vec3 albedo,vec3 p,float up){
  vec3 L=uLamp-p;float ld2=dot(L,L);
  // cool, soft light from the violet sky overhead, only a touch of the orange horizon
  vec3 c=albedo*(mix(vec3(.30,.24,.42),vec3(.040,.048,.090),uNight)*(.35+.4*up)+horizonCol(uNight)*.05);
  c+=albedo*vec3(.55,.62,.85)*.05*uMoon*uNight;
  c+=albedo*vec3(1.,.55,.22)*.07*uSwarm;
  c+=albedo*mix(uLight,vec3(1.,.72,.45),.5)*uLampGlow*1.3/(1.+ld2*.55);
  return c;
 }`
function petalGeometry(rows){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 const col=(i,n)=>new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r.slice(i,i+n))),n)
 g.setAttribute('aP',col(0,3));g.setAttribute('aSeed',col(3,1));g.setAttribute('aSize',col(4,1))
 g.instanceCount=rows.length
 return g
}
// the petal itself: an oval with a little notch at its tip, deeper pink at the base, faint veins
const PETAL_SHAPE=`varying vec2 vQ;varying float vSeed;
 float petal(vec2 q,float soft){
  float d=length(vec2(q.x*1.45,q.y*1.02+.08))-.86;
  d=max(d,-(length(q-vec2(0.,1.02))-.24));
  return 1.-smoothstep(-soft,soft,d);
 }
 vec3 petalAlbedo(vec2 q){
  vec3 a=mix(vec3(.98,.84,.88),vec3(.97,.68,.77),h1(vSeed*7.3));
  a=mix(a,vec3(.90,.46,.60),(1.-smoothstep(-.9,.1,q.y))*.5);
  a*=.93+.07*sin(q.x*26.+q.y*3.);
  return a;
 }`

// ---------- the lake: the world mirrored in rippling water ----------
export function makeLake(scene){
 const reflection=RT()
 const waterMat=new T.ShaderMaterial({
 uniforms:{uRefl:{value:reflection.texture},uRes:{value:new T.Vector2(1,1)},uTime:U.time,uNight:U.night,uLight:U.light,
  uLamp:lampU.uLamp,uLampGlow:lampU.uLampGlow,uBoat:{value:new T.Vector3()},uBoatMove:{value:0},uMoonDir:U.moonDir,uMoon:U.moon},
 vertexShader:`varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D uRefl;uniform vec2 uRes;uniform float uTime,uNight,uLampGlow,uBoatMove,uMoon;uniform vec3 uLamp,uLight,uBoat,uMoonDir;varying vec3 vWorld;${NOISE}
 // height of the lake: a few long swells, finer wind ripples, and rings around the boat
 float waves(vec2 p,float fade){
  float t=uTime;
  float h=.050*sin(dot(p,vec2(.10,.995))*1.15-t*1.05)
         +.032*sin(dot(p,vec2(-.38,.92))*1.9-t*1.55)
         +.020*sin(dot(p,vec2(.62,.78))*3.1-t*2.1)
         +.012*sin(dot(p,vec2(-.8,.6))*5.3-t*2.9);
  float patchy=.35+.95*noise(p*.03+vec2(t*.012,-t*.008));
  h*=.7+.5*noise(p*.06-vec2(t*.01,0.));
  h+=.022*(noise(p*vec2(1.6,4.8)+vec2(t*.35,t*.9))-.5)*fade*patchy;
  h+=.012*(noise(p*vec2(4.,11.)-vec2(t*.6,t*1.6))-.5)*fade*patchy;
  float r=length(p-uBoat.xz);
  h+=.022*sin(r*5.5-t*3.2)*exp(-r*.35)*smoothstep(1.4,2.2,r)*(.6+.4*uBoatMove);
  return h;
 }
 void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 v=normalize(cameraPosition-vWorld);
  float dist=length(vWorld.xz-cameraPosition.xz);
  float fade=1./(1.+dist*.02);
  float e=.04+dist*.004;
  float h0=waves(vWorld.xz,fade);
  vec3 n=normalize(vec3(-(waves(vWorld.xz+vec2(e,0.),fade)-h0)/e,1.,-(waves(vWorld.xz+vec2(0.,e),fade)-h0)/e));
  n=normalize(mix(vec3(0.,1.,0.),n,clamp(fade*1.6,.25,1.)));
  // reflection, bent by the surface; light smears into vertical streaks on the ripples
  vec2 off=vec2(n.x,n.z)*(.11*fade+.015);
  vec3 r=vec3(0.);
  for(int i=-4;i<=4;i++){float w=1.-abs(float(i))/5.;r+=texture2D(uRefl,uv+off+vec2(0.,float(i)*.0045*(1.+abs(n.z)*6.))).rgb*w;}
  r/=5.;
  float ndv=max(dot(n,v),0.);
  float fres=.02+.98*pow(1.-ndv,5.);
  fres=mix(.22,1.,fres);
  vec3 deep=mix(vec3(.006,.010,.026),vec3(.0012,.0022,.009),uNight);
  vec3 col=mix(deep,r*.95,fres);
  // the hull darkens the water right under and around it
  vec2 q=(vWorld.xz-uBoat.xz)/vec2(1.85,.72);
  col*=mix(.45,1.,smoothstep(.75,1.5,length(q)));
  // the flame catches every ripple near the boat: glitter on the water
  vec3 L=uLamp-vWorld;float ld=length(L);L/=ld;
  vec3 hv=normalize(L+v);
  float spec=pow(max(dot(n,hv),0.),220.)*1.8+pow(max(dot(n,hv),0.),24.)*.06;
  col+=mix(uLight,vec3(1.,.78,.5),.5)*spec*uLampGlow*4./(1.+ld*ld*.08);
  // the moon lays a silver path of glints across the ripples
  vec3 mh=normalize(normalize(uMoonDir)+v);
  float mg=max(dot(n,mh),0.);
  col+=vec3(.78,.84,1.)*(pow(mg,700.)*3.2+pow(mg,90.)*.10)*uMoon*smoothstep(.0,.05,uMoonDir.y);
  // a soft warm pool under the lantern while it is low
  col+=mix(uLight,vec3(1.,.7,.4),.4)*uLampGlow*.05/(1.+ld*ld*.6);
  gl_FragColor=vec4(col,1.);
 }`
})
 const water=new T.Mesh(new T.PlaneGeometry(4000,4000),waterMat)
 water.rotation.x=-Math.PI/2
 scene.add(water)
 floatingPetals(scene)
 fallingPetals(scene)
 return {water,waterMat,reflection}
}

function floatingPetals(scene){
 const rows=[]
 const free=(x,z)=>!(Math.abs(x-BOAT.x)<2.1&&Math.abs(z-BOAT.z)<1.0)
 // rafts strung out along the drift, and loose ones in between
 for(let r=0;r<44;r++){
  const cz=13.6-Math.pow(Math.random(),1.6)*12,cx=rnd(-1,1)*(2.2+(14-cz)*.55),ang=rnd(-.4,.4)+.3,len=rnd(1,4.2),n=Math.floor(rnd(50,170))
  for(let k=0;k<n;k++){
   const a=rnd(-.5,.5)*len,b=(Math.random()+Math.random()-1)*rnd(.05,.28)
   const x=cx+Math.cos(ang)*a-Math.sin(ang)*b,z=cz+Math.sin(ang)*a+Math.cos(ang)*b
   if(free(x,z))rows.push([x,0,z,Math.random(),rnd(.026,.040)])
  }
 }
 for(let k=0;k<700;k++){const z=rnd(-2,13.6),x=rnd(-1,1)*(2.5+(14-z)*.55);if(free(x,z))rows.push([x,0,z,Math.random(),rnd(.024,.036)])}
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{uTime:U.time,uNight:U.night,uMoon:U.moon,uLight:U.light,...lampU,...petalU},
  vertexShader:`attribute vec3 aP;attribute float aSeed,aSize;uniform float uTime;varying vec2 vQ;varying float vSeed;varying vec3 vW;
  void main(){
   float t=uTime;
   vec2 p=aP.xz+vec2(.030,.010)*t+.05*vec2(sin(t*.21+aSeed*40.),cos(t*.17+aSeed*31.));
   float a=aSeed*6.283+t*.05*(aSeed-.5);
   vec2 c=vec2(cos(a),sin(a));
   vec2 o=vec2(position.x*c.x-position.y*c.y,position.x*c.y+position.y*c.x)*aSize;
   float bob=.012*sin(dot(p,vec2(.10,.995))*1.15-t*1.05)+.008*sin(dot(p,vec2(-.38,.92))*1.9-t*1.55);
   vec3 w=vec3(p.x+o.x,.014+bob+.004*(1.-dot(position.xy,position.xy)),p.y+o.y);
   vW=w;vQ=position.xy;vSeed=aSeed;
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }`,
  fragmentShader:`${NOISE}${PETAL_LIGHT}${PETAL_SHAPE}varying vec3 vW;
  void main(){
   float dist=length(vW-cameraPosition);
   float a=petal(vQ,.06+dist*.012);
   if(a<.02)discard;
   vec3 c=petalLight(petalAlbedo(vQ),vW,.6);
   gl_FragColor=vec4(c,a*.95*(1.-smoothstep(25.,60.,dist)));
  }`
 })
 m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2
 const mesh=new T.Mesh(petalGeometry(rows),m);mesh.frustumCulled=false;mesh.renderOrder=6
 scene.add(mesh)
}

function fallingPetals(scene){
 const rows=[]
 for(let k=0;k<70;k++){const z=rnd(9.5,14.8);rows.push([rnd(-1.6,1.6)*(1+(15-z)*.35),Math.random(),z,Math.random(),rnd(.018,.026)])}
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uTime:U.time,uNight:U.night,uMoon:U.moon,uLight:U.light,...lampU,...petalU},
  vertexShader:`${NOISE}attribute vec3 aP;attribute float aSeed,aSize;uniform float uTime;varying vec2 vQ;varying float vSeed,vLife;varying vec3 vW;
  void main(){
   float t=uTime,H=3.6,cyc=(t*(.16+.10*aSeed)+aP.y*H)/H;
   float life=fract(cyc),k=floor(cyc);
   // each pass starts a little elsewhere, drifts with the breeze, flutters and tumbles
   vec3 w=vec3(aP.x+1.2*(h1(k+aSeed*17.)-.5)+.5*life+.18*sin(t*1.3+aSeed*20.),4.2-life*H,aP.z+.4*sin(t*.7+aSeed*9.));
   vec4 v=viewMatrix*vec4(w,1.);
   float spin=t*(1.6+2.*aSeed)+aSeed*30.;
   vec2 q=position.xy*vec2(abs(cos(spin))*.85+.15,1.);
   float r=t*.9*(aSeed-.5)+aSeed*6.;
   v.xy+=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r))*aSize;
   vW=w;vQ=position.xy;vSeed=aSeed;vLife=life;
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`${NOISE}${PETAL_LIGHT}${PETAL_SHAPE}varying vec3 vW;varying float vLife;
  void main(){
   float dist=length(vW-cameraPosition);
   float blur=.07+.35*(1.-smoothstep(1.,2.6,dist));            // the ones right in front of the lens are out of focus
   float a=petal(vQ,blur);
   if(a<.02)discard;
   vec3 c=petalLight(petalAlbedo(vQ),vW,1.);
   gl_FragColor=vec4(c,a*.9*smoothstep(0.,.12,vLife)*(1.-smoothstep(.86,1.,vLife))*(1.-.45*(1.-smoothstep(1.,2.6,dist))));
  }`
 })
 const mesh=new T.Mesh(petalGeometry(rows),m);mesh.frustumCulled=false;mesh.renderOrder=24
 scene.add(mesh)
}
