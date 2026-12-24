// The one star that shines differently. Touched, it opens into a rose of light, which is the gift.
import * as T from './three.js'
import {V,U,N3,points,instanced,rand,rnd,gauss,smooth,clamp} from './gx-shared.js'

const PETALS=54
// ?blank: the rose makes room for the words, but they are not written (for gx-still-1*.webp)
const BLANK=new URLSearchParams(location.search).has('blank')
function makeRose(scene,place){
 const frame=new T.Group();frame.position.copy(place);scene.add(frame)
 const rose=new T.Group();rose.rotation.set(.95,0,.12);frame.add(rose)
 const u={uTime:U.time,uOpen:{value:0},uGlow:{value:0},uHeat:{value:0}}
 // petals: one grid bent in the shader. K: its turn round the heart, which ring it is in (0 heart, 1 outermost), chance
 const grid=new T.PlaneGeometry(1,1,18,22)
 const k=[]
 for(let i=0;i<PETALS;i++){const q=Math.min(1,i/(PETALS-9));k.push(i*2.39996+rnd(-.12,.12),q,rand())}
 const petals=instanced(grid,{aK:[k,3]},PETALS,new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,
  vertexShader:`attribute vec3 aK;uniform float uOpen,uTime;varying vec3 vN,vP;varying vec2 vQ;varying float vRing,vC;
   // x across the petal (-1..1), y along it (0..1)
   vec3 petal(float x,float y){
    float ring=aK.y,late=(1.-ring)*.42;
    float o=smoothstep(late,late+.58,uOpen);o=o*o*(3.-2.*o);
    float len=mix(.86,1.42,ring)*(.94+.12*aK.z);
    // the petal's lean from upright: tight in the bud, laid open outside
    float lean=mix(mix(.04,.16,ring),mix(.05,1.24,pow(ring,2.1)),o)+sin(uTime*.55+aK.x)*.012;
    float curl=mix(-.55,mix(-.34,.40,ring*ring),o);
    float r=mix(.035,.17,ring),h=.12-.22*ring;
    // walked along in four steps, so it bends like an arc
    for(int i=0;i<4;i++){float s=clamp(y*4.-float(i),0.,1.)*.25*len;float a=lean+curl*(float(i)+.5)*.25;r+=sin(a)*s;h+=cos(a)*s;}
    float wide=mix(1.75,.80,pow(ring,.6))*mix(1.12,1.,o)*mix(.55,1.,smoothstep(0.,.5,y))*sqrt(max(.0006,1.-pow(clamp(y,.0001,1.),4.5)));
    float a=aK.x+x*wide;
    // hugging edges, a rolled lip and a soft ruffle
    r=max(.012,r-x*x*.09*(1.-o*.5)*ring);
    float lip=smoothstep(.72,1.,y)*o;
    r+=lip*(.07+.10*ring)*(1.-.4*x*x);h-=lip*lip*(.05+.15*ring);
    h+=(sin(x*5.+aK.z*20.)*.022+sin(x*11.+aK.z*9.)*.010)*y*y*(.5+ring);
    h-=.10*ring*x*x*y;
    return vec3(sin(a)*r,h-.35,cos(a)*r);
   }
   void main(){float x=position.x*2.,y=position.y+.5;y=1.-pow(max(0.,1.-y),1.7);
    vec3 p=petal(x,y),dx=petal(x+.03,y)-petal(x-.03,y),dy=petal(x,min(1.,y+.02))-petal(x,max(.0,y-.02));
    vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalMatrix*cross(dx,dy);vP=mv.xyz;vQ=vec2(x,y);vRing=aK.y;vC=aK.z;
    gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uGlow,uHeat,uTime;varying vec3 vN,vP;varying vec2 vQ;varying float vRing,vC;${N3}
   void main(){// the normal can vanish at a petal's very tip: never divide by nothing (one bad pixel would spread with the bloom)
    vec3 n=vN/max(length(vN),1e-9),e=normalize(-vP);float face=clamp(abs(dot(n,e)),0.,1.);
    float up=vQ.y,edge=smoothstep(.80,1.,max(abs(vQ.x)*.99,up));
    // light wells up from the heart, through the thin petals, and gathers along their rims
    float heart=exp(-up*mix(1.1,2.5,vRing))*(1.25-.65*vRing);
    float vein=noise3(vec3(vQ.x*9.,up*1.6,vC*30.));
    vec3 deep=vec3(.020,.0005,.006),mid=vec3(.150,.0028,.0165),pale=vec3(.62,.085,.115),gold=vec3(1.5,.25,.13);
    vec3 c=mix(deep,mid,smoothstep(.0,.95,face*.65+up*.42));
    c=mix(c,pale,smoothstep(.55,1.,up)*.20*(.5+.5*vein));
    c*=.40+.62*face+.16*vein;
    c*=mix(.13,1.22,smoothstep(.12,.95,up));
    // fine veins fanning out from the base, and a softer fold down the middle
    c*=.90+.16*smoothstep(.25,.9,sin(vQ.x*34.+sin(up*7.+vC*20.)*1.3)*.5+.5)*(1.-up*.6)-.12*exp(-vQ.x*vQ.x*70.)*(1.-up);c+=gold*exp(-up*8.)*.30+gold*heart*.40*uHeat;
    c+=pale*edge*(.42+.8*pow(1.-face,2.));
    c=max(c,vec3(.034,.0016,.007));      // shadows stay wine red under the film's cool grade
    c+=vec3(.90,.10,.13)*pow(1.-face,3.)*.16;
    // stardust caught on the velvet
    vec2 g=vQ*vec2(mix(13.,22.,vRing),mix(20.,32.,vRing))+vC*40.;vec2 id=floor(g);float s=hash3(vec3(id,vC*9.));
    float spark=step(.93,s)*exp(-dot(fract(g)-.5,fract(g)-.5)*70.)*pow(.5+.5*sin(uTime*(1.+s*3.)+s*90.),4.);
    c+=vec3(1.6,1.35,1.2)*spark*1.2;
    gl_FragColor=vec4(clamp(c*uGlow,0.,12.),1.);}`}))
 rose.add(petals)
 // the heart behind the innermost petals: a dark red cup with an ember in it, so no sky shows through
 const cup=new T.Mesh(new T.SphereGeometry(.40,24,16),new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uGlow,uHeat;varying vec3 vP;void main(){float y=vP.y*2.5;gl_FragColor=vec4((vec3(.055,.002,.010)+vec3(.65,.075,.055)*smoothstep(-.2,1.,y)*(.30+.7*max(0.,uHeat)))*uGlow,1.);}'}))
 cup.position.y=-.36;cup.scale.set(1.25,.62,1.25);rose.add(cup)

 // the star itself, and later the glow behind and within the rose
 const glow=(size,body)=>{const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
  uniforms:{uTime:U.time,uA:{value:1}},vertexShader:'varying vec2 vQ;void main(){vQ=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime,uA;varying vec2 vQ;void main(){float r=length(vQ),a=atan(vQ.y,vQ.x);vec3 c=vec3(0.);${body}gl_FragColor=vec4(c*uA*smoothstep(1.,.72,r),1.);}`}));frame.add(m);return m}
 const halo=glow(9,'c=vec3(1.,.34,.42)*exp(-r*5.2)*.34+vec3(1.,.66,.40)*exp(-r*11.)*.25;')
 halo.material.depthTest=true;halo.renderOrder=-2;halo.position.z=-1.4
 const star=glow(7,`float beat=1.+.10*sin(uTime*2.1);
   c=vec3(1.35,1.1,.98)*exp(-r*r*900.)*7.+vec3(1.25,.72,.62)*exp(-r*17.)*1.5*beat+vec3(.95,.30,.46)*exp(-r*6.)*.42*beat;
   float s=exp(-abs(vQ.x)*150.)*exp(-abs(vQ.y)*5.4)+exp(-abs(vQ.y)*150.)*exp(-abs(vQ.x)*7.6);
   vec2 d=mat2(.7071,.7071,-.7071,.7071)*vQ;s+=.42*(exp(-abs(d.x)*190.)*exp(-abs(d.y)*13.)+exp(-abs(d.y)*190.)*exp(-abs(d.x)*13.));
   c+=vec3(1.3,.92,.84)*s*1.35*beat;`)
 star.renderOrder=20
 // the ring of light thrown off as it opens
 const wave=glow(16,'float w=abs(r-uA*.72);c=vec3(1.2,.55,.62)*exp(-w*w*16000.)*(1.-uA)*1.3+vec3(.5,.4,1.)*exp(-w*w*260.)*(1.-uA)*.16;c/=max(uA,.001);')
 wave.renderOrder=19
 // stardust: thrown out, then drifting round the rose
 const dir=[],dk=[]
 for(let i=0;i<1500;i++){const d=V(gauss(),gauss()*.8,gauss()).normalize();dir.push(d.x,d.y,d.z);dk.push(1.25+Math.pow(rand(),2.2)*3.6,rand(),rand())}
 const dust=points({position:[dir,3],aK:[dk,3]},
  `attribute vec3 aK;uniform float uTime,uSince,uPx,uRatio;varying float vA;varying vec3 vC;
   void main(){float go=1.-exp(-max(uSince,0.)*(.42+.5*aK.y));float a=uTime*(.05+.10*aK.z)/aK.x*2.;
    vec3 q=position;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;q*=aK.x*go;q.y+=sin(uTime*.4+aK.y*30.)*.10;
    vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
    vA=smoothstep(.02,.5,uSince)*(.30+.70*pow(.5+.5*sin(uTime*(1.+aK.y*2.6)+aK.z*70.),3.));
    vC=mix(vec3(1.3,.70,.44),vec3(1.1,.52,.92),aK.z);
    gl_PointSize=clamp(mix(.020,.066,aK.y*aK.y*aK.y)*uPx/-mv.z,1.3*uRatio,26.*uRatio);}`,
  `varying float vA;varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);gl_FragColor=vec4(vC*(exp(-r*r*16.)*1.7+exp(-r*5.)*.2)*vA*smoothstep(1.,.7,r),1.);}`,{uSince:{value:0}})
 frame.add(dust)

 return {frame,
  // since: seconds since the star was touched (-1 before); near: 0-1, how close the flight is to it
  update(t,since,near,camera,spin){
   frame.visible=near>.001
   frame.quaternion.copy(camera.quaternion)
   // from far away it keeps a third of its size, a star to steer by
   const far=Math.max(1,frame.position.distanceTo(camera.position)/8.7*.34);star.scale.setScalar(far);halo.scale.setScalar(far)
   const o=clamp((since-.5)/7.5),bud=smooth(.25,2.2,since)
   u.uOpen.value=since<0?0:1-Math.pow(1-o,1.6)
   u.uGlow.value=bud;u.uHeat.value=1.7*Math.exp(-Math.max(0,since-.4)*.55)+.10*Math.sin(t*1.3)
   rose.visible=since>.25
   rose.scale.setScalar(.12+.88*(1-Math.pow(1-clamp((since-.25)/5.5),3)))
   rose.rotation.set(1.06+Math.sin(t*.5)*.03+spin.y*1.6,Math.sin(t*.33)*.05,.12+Math.sin(t*.41)*.03)
   cup.scale.set(.35+.9*u.uOpen.value,.62,.35+.9*u.uOpen.value)
   petals.rotation.y=-.9*(1-smooth(.3,9,since))+t*.012+spin.x*2.6
   star.material.uniforms.uA.value=near*(since<0?1:(1+2.6*Math.exp(-Math.pow((since-.35)*3.2,2)))*(1-smooth(.4,2.6,since)))
   star.visible=star.material.uniforms.uA.value>.002
   halo.material.uniforms.uA.value=near*(.35+.65*smooth(.4,4,since))
   wave.visible=since>.3&&since<3.2;wave.material.uniforms.uA.value=1-Math.pow(1-clamp((since-.3)/2.9),2.4)
   dust.visible=since>0;dust.material.uniforms.uSince.value=since-.3
  }}
}

// the ending as gx-flight.js plays it: times in seconds after the touch. Without words nothing is written, and the
// rose stays in the middle.
export async function makeEnding({scene,camera,starAt,endLook,words}){
 const rose=makeRose(scene,starAt),wordsAt=4.6,up=V(0,1,0).applyQuaternion(endLook)
 let dust=null
 if(words){
  const [{makeWords}]=await Promise.all([import('./gx-words.js'),document.fonts.load('700 100px Caveat',words).catch(()=>{})])
  dust=makeWords(rose.frame,words)
 }
 const hush=since=>dust?smooth(wordsAt,wordsAt+4,since):0
 return {wordsAt,doneAt:dust?wordsAt+dust.done+1:9,hush,
  bloom:()=>.55,
  update({t,since,near,spin}){
   // the rose rises a little to make room for the words
   rose.frame.position.copy(starAt).addScaledVector(up,.95*hush(since))
   rose.update(t,since,near,camera,spin)
   if(!dust)return
   // the words stand under the rose, as wide as the screen comfortably allows
   const half=Math.tan(camera.fov*Math.PI/360)*8,scale=Math.min(1.15,half*camera.aspect*1.72/dust.width)
   dust.update(BLANK?-1:since-wordsAt,0,-1.72-dust.height*scale*.5,scale)
  }}
}
