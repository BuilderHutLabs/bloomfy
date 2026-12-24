// What is far away: the Milky Way across the sky, the stars you fly between, and the whole galaxy at the end.
import * as T from './three.js'
import {V,U,N3,LIGHT,picture,points,instanced,rand,rnd,gauss,path,smooth} from './gx-shared.js'
import {LOOK,v3} from './gx-look.js'

// the band runs through the direction of the flight, tilted across the sky
export const HEART=V(.0,.42,-1).normalize()
export const POLE=V(0,0,0).crossVectors(HEART,V(-.62,.78,0)).normalize()
const starColor=()=>LOOK.starColor(rand)

export async function makeSky(renderer,scene){
 const g3=v=>`vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`
 const map=await picture('gx-sky',renderer,4096,2048,()=>`varying vec2 vUv;${N3}
  void main(){
   float a=(vUv.x-.5)*6.2831853,b=(vUv.y-.5)*3.14159265;
   vec3 d=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
   vec3 pole=${g3(POLE)},heart=${g3(HEART)};
   float h=dot(d,pole),along=dot(d,heart);
   h+=(fbm3(d*3.+4.)-.5)*.16;
   float core=smoothstep(.2,1.,along);
   float width=mix(.13,.30,core);
   float band=exp(-h*h/(width*width));
   vec3 wd=d+(vec3(fbm3(d*4.+11.),fbm3(d*4.+23.),fbm3(d*4.+37.))-.5)*.34;float clouds=smoothstep(.22,.78,fbm3(wd*7.+vec3(3.)));
   float fine=fbm3(wd*26.+7.);
   // the great rift: dark dust along the middle, breaking into fingers
   float lane=exp(-pow((h+.02+(fbm3(d*4.+9.)-.5)*.22)/mix(.045,.075,core),2.));
   float dust=smoothstep(.50,.92,ridge3(wd*8.+2.)*.52+ridge3(wd*19.+6.)*.20+fbm3(wd*30.)*.14+lane*.46)*smoothstep(.0,.5,band);
   float glow=band*(.35+1.15*clouds)*(.7+.6*fine)*mix(.42,1.25,core);
   vec3 col=mix(vec3(.20,.29,.56),vec3(1.0,.75,.60),smoothstep(.25,.95,core*band+.25*clouds*core));
   col=mix(col,vec3(.72,.32,.60),smoothstep(.55,.75,fbm3(d*4.+21.))*.45);
   vec3 c=col*(band*.10+glow*.13+glow*glow*.085);
   c*=1.-.90*dust;
   c+=vec3(.16,.05,.035)*dust*band*.12;
   // glowing hydrogen clouds strung along the band
   float hii=smoothstep(.69,.80,fbm3(d*9.+31.))*band;
   c+=vec3(.95,.16,.32)*hii*.32;
   // unresolved star grain
   
   c+=vec3(.008,.013,.034)*(.6+.6*fbm3(d*2.));
   gl_FragColor=vec4(sqrt(c*.5),1.);
  }`)
 map.wrapS=T.RepeatWrapping
 const dome=new T.Mesh(new T.SphereGeometry(5000,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,
  uniforms:{tMap:{value:map},uBand:{value:1},uLow:{value:1}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tMap;uniform float uBand,uLow;varying vec3 vD;${LIGHT}${N3}
  void main(){vec3 d=normalize(vD);vec2 uv=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
   vec3 c=light(textureLod(tMap,uv,0.));
   // the grain of stars too small to tell apart, thickest where the band is bright
   float grain=noise3(d*620.);c*=.80+.34*grain;c+=vec3(.85,.9,1.1)*pow(grain,${LOOK.glitter.power})*max(0.,max(c.r,c.b)-.045)*${LOOK.glitter.gain};
   c*=uBand;
   // air near the meadow: a cold blue lift towards the horizon with the last warmth of dusk in it
   float e=max(0.,d.y);
   vec3 air=${v3(LOOK.air.high)}*exp(-e*3.2)+${v3(LOOK.air.low)}*exp(-e*${LOOK.air.fall})*(.55+.45*dot(normalize(d.xz+1e-4),vec2(.35,-.94)));
   c=c*mix(1.,smoothstep(-.02,.34,d.y),uLow)+air*uLow;
   gl_FragColor=vec4(c,1.);}`}))
 dome.renderOrder=-10;dome.frustumCulled=false
 // the bright stars of that sky, at no distance at all: more of them near the band
 const p=[],c=[],k=[]
 while(p.length<3*LOOK.starCount){
  const d=V(gauss(),gauss(),gauss()).normalize(),h=d.dot(POLE)
  if(rand()>.22+.78*Math.exp(-h*h/.05))continue
  p.push(d.x*4600,d.y*4600,d.z*4600);c.push(...starColor());k.push(Math.pow(rand(),7),rand()*6.28)
 }
 const stars=points({position:[p,3],aColor:[c,3],aK:[k,2]},
  `attribute vec3 aColor;attribute vec2 aK;uniform float uTime,uRatio,uS;varying vec3 vC;
   void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    float tw=1.+${LOOK.twinkle}*sin(uTime*(1.4+aK.y*.5)+aK.y*9.)*(1.-smoothstep(0.,.2,uS));
    vC=aColor*(.20+3.4*aK.x)*tw*smoothstep(-.03,.18,normalize(position).y+step(.08,uS));
    gl_PointSize=(1.35+3.7*aK.x)*uRatio;}`,
  `varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);gl_FragColor=vec4(vC*exp(-r*3.6)*smoothstep(1.,.6,r),1.);}`)
 stars.renderOrder=-9;stars.material.depthTest=false
 const far=new T.Group();far.add(dome,stars);scene.add(far)
 return {far,dome}
}

// the stars you fly between; the nearest smear into streaks with speed
export function makeStars(scene){
 const p=[],c=[],k=[],at=V(0,0,0)
 for(let i=0;i<LOOK.starCount;i++){
  const s=Math.pow(rand(),.85)*1.12+.035
  if(s<=1)path.getPointAt(s,at);else{path.getPointAt(1,at);at.z-=(s-1)*2600}
  // the end of the way is kept clear: nothing may twinkle behind the flower and the words
  const a=rand()*6.283,r=7+Math.pow(rand(),1.7)*420+smooth(.80,1,s)*190
  p.push(at.x+Math.cos(a)*r,at.y+Math.sin(a)*r,at.z+rnd(-60,60))
  c.push(...starColor());k.push(.35+Math.pow(rand(),9)*LOOK.starSize,rand())
 }
 const near=points({position:[p,3],aColor:[c,3],aK:[k,2]},
  `attribute vec3 aColor;attribute vec2 aK;uniform float uPx,uRatio,uS;varying vec3 vC;varying float vBig;
   void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
    float d=-mv.z,size=aK.x*.62*uPx/max(d,1.),least=1.35*uRatio;
    float shown=smoothstep(.05,.17,uS)*smoothstep(900.,240.,d)*smoothstep(1.5,9.,d);
    float px=clamp(size,least,34.*uRatio);
    vC=aColor*shown*min(1.,.25+size/least)*mix(1.5,.75,smoothstep(3.,30.,px/uRatio));
    vBig=smoothstep(7.,16.,px/uRatio);gl_PointSize=px;}`,
  `varying vec3 vC;varying float vBig;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);
    float core=exp(-r*r*mix(4.,42.,vBig))*mix(1.,2.6,vBig),halo=exp(-r*5.)*.32*vBig;
    float spike=(exp(-abs(q.x)*46.)*exp(-abs(q.y)*4.)+exp(-abs(q.y)*46.)*exp(-abs(q.x)*4.))*${LOOK.spike}*vBig;
    gl_FragColor=vec4(vC*(core+halo+spike)*smoothstep(1.,.75,r),1.);}`)
 scene.add(near)
 const sp=[],sc=[]
 for(let i=0;i<1500;i++){
  const s=.05+rand()*.9;path.getPointAt(s,at);const a=rand()*6.283,r=5+Math.pow(rand(),1.4)*95
  sp.push(at.x+Math.cos(a)*r,at.y+Math.sin(a)*r,at.z+rnd(-15,15));sc.push(...starColor())
 }
 const quad=new T.PlaneGeometry(1,1)
 const streaks=instanced(quad,{aP:[sp,3],aC:[sc,3]},1500,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{uSpeed:U.speed,uVel:U.vel,uPx:U.px,uRatio:U.ratio},
  vertexShader:`attribute vec3 aP,aC;uniform float uSpeed,uPx,uRatio;uniform vec3 uVel;varying vec3 vC;varying vec2 vQ;
   void main(){vec3 tail=uVel*uSpeed*${LOOK.streak.length};vec4 a=viewMatrix*vec4(aP-tail*.5,1.),b=viewMatrix*vec4(aP+tail*.5,1.);
    a.z=min(a.z,-.5);b.z=min(b.z,-.5);
    vec2 dir=b.xy/-b.z-a.xy/-a.z;float len=length(dir);dir=len>1e-5?dir/len:vec2(1.,0.);
    vec4 m=mix(a,b,position.x+.5);float w=max(.035,1.3*uRatio/uPx*-m.z);
    m.xy+=vec2(-dir.y,dir.x)*position.y*w*2.;
    gl_Position=projectionMatrix*m;vQ=position.xy*2.;
    vC=aC*smoothstep(${LOOK.streak.from},${LOOK.streak.to},uSpeed)*${LOOK.streak.gain}*smoothstep(4.,22.,-m.z)*smoothstep(230.,90.,-m.z)*1.1;}`,
  fragmentShader:`varying vec3 vC;varying vec2 vQ;void main(){gl_FragColor=vec4(vC*exp(-vQ.y*vQ.y*4.)*(1.-vQ.x*vQ.x),1.);}`}))
 scene.add(streaks)
}

// the galaxy you have flown out of: a disc of baked light under forty thousand stars
export const GALAXY=V(0,-240,-4300),TILT=.42,RADIUS=1150
export async function makeGalaxy(renderer,scene){
 const group=new T.Group();group.position.copy(GALAXY);group.rotation.set(TILT,0,-.20);group.visible=false
 const arms=`float armAt(vec2 p,out float r){r=length(p);float a=atan(p.y,p.x);float w=a-log(max(r,.02))*3.1;return .5+.5*cos(w*2.);}`
 const map=await picture('gx-galaxy',renderer,1024,1024,()=>`varying vec2 vUv;${N3}${arms}
  void main(){vec2 p=(vUv-.5)*2.;vec3 q=vec3(p*4.,1.);
   p+=(vec2(fbm3(q),fbm3(q+9.))-.5)*.13;
   float r,arm=armAt(p,r);float n=fbm3(vec3(p*8.,4.)),f=fbm3(vec3(p*24.,8.));
   float a=pow(arm,1.7);float disc=exp(-r*3.1)*smoothstep(1.,.55,r);
   float light=disc*(.16+1.7*a*(.35+1.1*n))*(.55+.8*f);
   float r2;float lane=pow(armAt(p*mat2(.93,.36,-.36,.93),r2),5.);
   float dust=lane*smoothstep(.07,.22,r)*smoothstep(.95,.5,r)*smoothstep(.32,.62,ridge3(vec3(p*9.,2.)));
   vec3 c=mix(vec3(1.25,.80,.46),vec3(.36,.52,1.15),smoothstep(.05,.48,r))*light*1.5;
   c+=vec3(1.1,.22,.48)*smoothstep(.64,.78,fbm3(vec3(p*17.,3.)))*a*disc*2.1;
   c*=1.-.72*dust;
   c*=.62;c+=vec3(1.3,.86,.50)*(exp(-r*r*420.)*1.1+exp(-r*15.)*.34);
   gl_FragColor=vec4(sqrt(c*.5),1.);}`)
 const mat=(m,body)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{tMap:{value:m},uShow:show},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:body})
 const show={value:0}
 const disc=new T.Mesh(new T.PlaneGeometry(RADIUS*2,RADIUS*2),mat(map,`uniform sampler2D tMap;uniform float uShow;varying vec2 vUv;${LIGHT}void main(){gl_FragColor=vec4(light(texture2D(tMap,vUv))*uShow,1.);}`))
 disc.rotation.x=-Math.PI/2
 const p=[],c=[],k=[]
 for(let i=0;i<36000;i++){
  const bulge=rand()<.16
  if(bulge){const r=Math.abs(gauss())*.07*RADIUS,a=rand()*6.283,h=gauss()*.045*RADIUS;p.push(Math.cos(a)*r,h*Math.exp(-r/140),Math.sin(a)*r);c.push(...LOOK.galaxyBulge);k.push(.5+rand()*.7,rand())}
  else{
   const r=.05+Math.min(1,-Math.log(1-rand()*.97)*.27),arm=(rand()<.5?0:Math.PI),spread=gauss()*(.20+.14*rand())
   const a=Math.log(r)*3.1+arm+spread
   p.push(Math.cos(a)*r*RADIUS,gauss()*13*(1-r*.5),-Math.sin(a)*r*RADIUS)
   const pink=rand()<.07;c.push(...LOOK.galaxyArm(rand,r,pink));k.push(pink?1.5:.4+Math.pow(rand(),6)*2.4,rand())
  }
 }
 const dots=points({position:[p,3],aColor:[c,3],aK:[k,2]},
  `attribute vec3 aColor;attribute vec2 aK;uniform float uTime,uPx,uRatio,uShow;varying vec3 vC;
   void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
    float px=aK.x*4.2*uPx/-mv.z,least=1.2*uRatio;gl_PointSize=max(px,least);
    vC=aColor*uShow*min(1.,px/least)*${LOOK.galaxyTwinkle};}`,
  `varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);gl_FragColor=vec4(vC*exp(-r*3.2)*smoothstep(1.,.6,r)*.55,1.);}`,{uShow:show})
 group.add(disc,dots);scene.add(group)
 group.renderOrder=-5;disc.renderOrder=-5;dots.renderOrder=-4
 return {update(t,s,hush){show.value=smooth(.60,.93,s)*LOOK.galaxyShow*(1-LOOK.galaxyHush*hush);group.visible=show.value>.002;disc.rotation.z=dots.rotation.y=t*.012}}
}

// a falling star now and then: [when, where it starts in the view (x right, y up, as slopes), which way it falls]
export function makeMeteors(camera,scene){
 const u={uGo:{value:0}},m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,
  vertexShader:'varying vec2 vQ;void main(){vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uGo;varying vec2 vQ;void main(){float head=uGo*1.5,back=head-vQ.x;float on=step(0.,back)*exp(-back*5.);float y=vQ.y*2.-1.;
   gl_FragColor=vec4((vec3(.85,.95,1.3)*exp(-y*y*30.)*1.5+vec3(.3,.4,.8)*exp(-abs(y)*5.)*.16)*on*(1.-smoothstep(.55,1.,uGo))*smoothstep(0.,.08,vQ.x)*smoothstep(1.,.86,vQ.x)*(1.-y*y),1.);}`}))
 m.frustumCulled=false;m.renderOrder=-7;m.scale.set(30,1.1,1);const hold=new T.Group();hold.add(m);scene.add(hold)
 return {update(list){hold.visible=false;for(const [age,x,y,a] of list)if(age>0&&age<1.1){hold.visible=true;u.uGo.value=age/1.1;hold.position.copy(camera.position);hold.quaternion.copy(camera.quaternion);m.position.set(x*60,y*60,-60);m.rotation.z=a}}}
}
