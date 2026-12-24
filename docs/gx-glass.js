// The star you fly to. Touched, it sinks into a drop of molten glass, and a flower is made out of it before your eyes:
// lines of light draw each petal, the great outer ones first, glass runs in between them and cools until it is clear, and then the flower opens
// with the star still burning inside it, the only warm light in the picture.
import * as T from './three.js'
import {V,U,N3,instanced,rand,rnd,smooth,clamp,mix} from './gx-shared.js'

const PETALS=36
// the making, in seconds after the touch: the first petal's lines, how long until the last one's, and for one petal
// how far its glass follows behind the lines and how long each takes to reach the tip
const MAKE={first:.9,spread:3.6,behind:.95,lines:1.9,glass:2.2,open:[4.6,10.5]}
const f1=x=>x.toFixed(3)
function makeFlower(scene,place){
 const frame=new T.Group();frame.position.copy(place);scene.add(frame)
 const flower=new T.Group();frame.add(flower)
 const u={uTime:U.time,uOpen:{value:0},uGlow:{value:0},uHeart:{value:0},uT:{value:-1}}
 // petals: one grid bent in the shader. K: its turn round the heart, which ring it is in (0 heart, 1 outermost), chance
 const k=[]
 for(let i=PETALS-1;i>=0;i--)k.push(i*2.39996+rnd(-.08,.08),i/(PETALS-1),rand())
 const bend=`attribute vec3 aK;uniform float uOpen,uTime;
   vec3 petal(float x,float y){
    float ring=aK.y,late=(1.-ring)*.40;
    float o=smoothstep(late,late+.60,uOpen);
    float len=mix(.95,2.15,ring)*(.94+.12*aK.z);
    float lean=mix(mix(.03,.12,ring),mix(.06,1.16,pow(ring,1.1)),o)+sin(uTime*.45+aK.x)*.014;
    float curl=mix(-.42,mix(-.42,.16,ring),o);
    float r=.03,h=.03-.03*ring;
    for(int i=0;i<5;i++){float s=clamp(y*5.-float(i),0.,1.)*.2*len;float a=lean+curl*(float(i)+.5)*.2;r+=sin(a)*s;h+=cos(a)*s;}
    // a slim waist, full shoulders, and a soft point
    float wide=mix(1.05,.52,ring)*mix(.34,1.,smoothstep(0.,.66,y))*pow(max(.0004,1.-pow(clamp(y,.0001,1.),2.7)),.80)*1.08;
    float a=aK.x+x*wide;
    float full=1.-pow(clamp(y,0.,1.),5.);              // the cupping fades out where the sides meet, or the point would fold
    r=max(.012,r-x*x*.16*ring*y*full);
    h+=(sin(x*3.2+aK.z*20.)*.030+x*x*.10)*full*y*(.4+ring);
    return vec3(sin(a)*r,h-.55,cos(a)*r);
   }`
 const petals=instanced(new T.PlaneGeometry(1,1,28,40),{aK:[k,3]},PETALS,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:u,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`${bend}varying vec3 vN,vP,vO;varying vec2 vQ;varying float vRing,vC;
   void main(){float x=position.x*2.,y=position.y+.5;y=1.-pow(max(0.,1.-y),1.5);
    vec3 p=petal(x,y),dx=petal(x+.03,y)-petal(x-.03,y),dy=petal(x,min(1.,y+.02))-petal(x,max(0.,y-.02));
    vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalMatrix*cross(dx,dy);vP=mv.xyz;vO=p;vQ=vec2(x,y);vRing=aK.y;vC=aK.z;
    gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uGlow,uHeart,uT;varying vec3 vN,vP,vO;varying vec2 vQ;varying float vRing,vC;${N3}
   void main(){
    // where this petal is in its making; the middle runs ahead of the sides, in soft tongues
    float t0=uT-${f1(MAKE.first)}-(1.-vRing)*${f1(MAKE.spread)}-vC*.25,along=vQ.y+vQ.x*vQ.x*.10;
    float drawn=1.12*(1.-pow(1.-clamp(t0/${f1(MAKE.lines)},0.,1.),1.7))-along;
    float tongue=(noise3(vec3(vQ.x*4.5,vC*31.,uT*.5))-.5)*.16;
    float age=t0-${f1(MAKE.behind)}-(along+tongue)*${f1(MAKE.glass)};                // seconds since the glass got here
    if(drawn<0.&&age<0.)discard;
    float poured=smoothstep(0.,.10,age),heat=poured*exp(-max(age,0.)*.95);
    vec3 n=vN/max(length(vN),1e-9),e=normalize(-vP);if(dot(n,e)<0.)n=-n;
    float f=clamp(dot(n,e),0.,1.),rim=pow(1.-f,2.6),up=vQ.y;
    // the lights of a dark studio, mirrored in the glass: a tall window on the left, a thin strip on the right
    vec3 r=reflect(-e,n);
    float window=smoothstep(-.78,-.70,r.x)*smoothstep(-.40,-.48,r.x)*smoothstep(-.35,.1,r.y)*smoothstep(.92,.8,r.y);
    float strip=smoothstep(.58,.62,r.x)*smoothstep(.72,.68,r.x)*smoothstep(-.6,-.2,r.y);
    // a thin film on the surface: barely any colour, and only where the light grazes it
    vec3 film=.5+.5*cos(6.2831*(f*1.15+up*.35+vC*.25+vec3(0.,.33,.62)));
    film=mix(vec3(.72,.86,1.),film,.42);
    // the cut edge of the petal carries light, like the edge of a pane
    float side=1.-abs(vQ.x),edge=exp(-side*26.)+exp(-(1.-up)*34.);
    // veins, as in an X-ray
    float fan=vQ.x*7.+sin(up*5.+vC*9.)*.25*up;float vein=exp(-pow(abs(fract(fan)-.5)/.055,2.))*smoothstep(1.,.35,up)*smoothstep(.02,.2,up);
    vein+=exp(-pow(vQ.x/.028,2.))*smoothstep(.98,.5,up);
    float thick=exp(-up*3.2);
    vec3 c=vec3(.010,.015,.024)+film*rim*.40+vec3(.80,.92,1.1)*(window*mix(.05,.17,smoothstep(-.3,.8,r.y))+strip*.22)+vec3(.55,.72,.95)*(edge*.17+vein*.035)+vec3(.05,.075,.12)*thick;
    // the star inside
    float near=exp(-dot(vO,vO)*2.1);
    c+=vec3(1.25,.46,.14)*near*uHeart*(.05+.35*rim+.25*edge+.25*vein);
    c*=mix(.42,1.,smoothstep(.05,.75,vRing*.55+up*.6));      // dozens of panes lie behind each other at the heart
    c+=vec3(1.0,.34,.09)*exp(-dot(vO,vO)*3.2)*uHeart*.055;
    // hot glass glows by itself, from yellow through orange to a last dull red, and mirrors nothing yet
    vec3 ember=mix(vec3(.85,.07,.012),vec3(1.9,.72,.17),heat*heat);
    c=mix(c,ember*(.10+.30*rim+.34*edge+.10*vein),min(1.,heat*1.25));
    c+=vec3(1.7,.85,.34)*smoothstep(.10,0.,abs(age-.03))*.42;                        // the bright lip of the flow
    // the drawing: fine lines with a spark at the end of each
    float ink=clamp(exp(-side*46.)+exp(-(1.-up)*50.)+vein*.8,0.,1.),tip=exp(-pow(drawn/.035,2.));
    vec3 lines=vec3(1.25,.80,.46)*ink*(.34+2.6*tip)*step(0.,drawn)*(1.-smoothstep(.0,1.6,age));
    c=c*poured+lines;
    float a=clamp(.13+.42*rim+.22*edge+.12*thick+.30*heat,0.,.8)*poured+ink*.12*step(0.,drawn)*(1.-poured);
    gl_FragColor=vec4(clamp(c,0.,6.)*uGlow,a*uGlow);}`}))
 petals.renderOrder=10;flower.add(petals)

 // the drop of molten glass the petals grow out of; it is used up as they do, down to one last ember
 const drop=new T.Mesh(new T.SphereGeometry(1,40,28),new T.ShaderMaterial({uniforms:u,
  vertexShader:`uniform float uTime;varying vec3 vN,vP;void main(){vec3 p=position;p*=1.+.07*sin(uTime*2.3+p.y*3.)+.05*sin(uTime*3.1+p.x*4.+p.z*2.);p.y*=1.16;
   vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalMatrix*normal;vP=mv.xyz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uT;varying vec3 vN,vP;void main(){vec3 n=normalize(vN),e=normalize(-vP);float f=max(0.,dot(n,e));vec3 r=reflect(-e,n);
   vec3 c=mix(vec3(.62,.055,.008),vec3(1.55,.62,.15),pow(f,2.2));c+=vec3(.9,.95,1.)*smoothstep(.80,.90,dot(r,normalize(vec3(-.6,.6,.55))))*.7;gl_FragColor=vec4(c,1.);}`}))
 drop.renderOrder=8;flower.add(drop)

 const glow=(size,body,order)=>{const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
  uniforms:{uA:{value:1},uWarm:{value:0}},vertexShader:'varying vec2 vQ;void main(){vQ=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uA,uWarm;varying vec2 vQ;void main(){float r=length(vQ);vec3 c=vec3(0.);${body}gl_FragColor=vec4(c*uA*smoothstep(1.,.6,r),1.);}`}));m.renderOrder=order;frame.add(m);return m}
 const star=glow(5,'vec3 tint=mix(vec3(.86,.94,1.1),vec3(1.2,.62,.28),uWarm);c=vec3(1.1,1.08,1.04)*smoothstep(.030,.018,r)*3.*(1.-.8*uWarm)+tint*(exp(-r*16.)*.55+exp(-r*5.5)*.10);',9)

 return {frame,
  // since: seconds since the star was touched (-1 before); near: 0-1, how close the flight is to it
  update(t,since,near,camera,spin){
   frame.visible=near>.001;frame.quaternion.copy(camera.quaternion)
   // from far away it keeps a third of its size, a star to steer by
   const far=Math.max(1,frame.position.distanceTo(camera.position)/8.7*.34)
   const warm=smooth(0,1.1,since),[from,to]=MAKE.open,opening=clamp((since-from)/(to-from))
   u.uT.value=since;u.uGlow.value=1
   // it is made as a half-open bud, and opens while the last petals are still cooling
   u.uOpen.value=.30+.70*(1-Math.pow(1-opening,2.4))*smooth(0,.25,opening)
   // the light stays down in the drop while the glass is poured, then rises into the flower
   const risen=smooth(6.2,10.5,since),low=warm*(1-risen)
   u.uHeart.value=(.35+.65*risen)*smooth(1.5,4,since)*(1+.05*Math.sin(t*1.1))
   flower.visible=since>.05
   flower.rotation.set(mix(.70,.98,smooth(4,11,since))+Math.sin(t*.4)*.03+spin.y*1.6,Math.sin(t*.3)*.04,.10)
   petals.rotation.y=-2.2*(1-smooth(0,1,Math.pow(clamp(since/13),.62)))+t*.02+spin.x*2.6
   drop.position.y=-.50
   drop.scale.setScalar(.001+.15*smooth(.15,1.1,since)*(1-.66*smooth(1.8,7.2,since)))
   star.position.set(0,-.50*low,0).applyEuler(flower.rotation)
   star.scale.setScalar(far*(1-.35*warm));star.material.uniforms.uWarm.value=warm
   star.material.uniforms.uA.value=near*(1-.55*warm-.12*low)
  }}
}

// the ending as gx-flight.js plays it: times in seconds after the touch
export async function makeEnding({scene,camera,starAt}){
 const flower=makeFlower(scene,starAt),wordsAt=MAKE.open[1]-.4
 return {wordsAt,doneAt:wordsAt+2,
  hush:since=>smooth(0,3,since),
  bloom:since=>.20+.22*smooth(.2,1.2,since)*(1-smooth(7,10,since)),
  update({t,since,near,spin}){flower.update(t,since,near,camera,spin)}}
}
