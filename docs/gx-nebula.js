// The nebulae you fly through: a few hundred soft clouds sharing four baked shapes, drawn at half size from back to
// front (their order along the path) into their own target, and laid over the sky in the main frame.
import * as T from './three.js'
import {V,U,N3,picture,instanced,rand,rnd,gauss,path,smooth} from './gx-shared.js'
import {LOOK} from './gx-look.js'

export async function makeNebula(renderer){
 const shapes=await picture('gx-clouds',renderer,1024,1024,()=>`varying vec2 vUv;${N3}
  float cloud(vec2 p,float id){
   vec3 q=vec3(p*1.7,id*7.3);
   vec3 w=vec3(fbm3(q),fbm3(q+5.2),0.)-.5;
   float body=fbm3(q*1.5+w*2.6),veil=ridge3(q*1.3+w*2.2+3.);
   float edge=1.-smoothstep(.12,.98,length(p*vec2(1.,1.12)+w.xy*.75));
   return edge*smoothstep(.30,.92,body*.86+veil*.46-.20+edge*.16);
  }
  void main(){vec2 cell=floor(vUv*2.),p=fract(vUv*2.)*2.-1.;float id=cell.x+cell.y*2.;
   float d=cloud(p,id);
   // how much of the light coming from the upper left gets here
   float shade=0.;for(int i=1;i<=4;i++)shade+=cloud(p+vec2(-.055,.07)*float(i),id);
   float fine=ridge3(vec3(p*5.,id+2.));
   float keep=1.-smoothstep(.55,.98,length(p));
   gl_FragColor=vec4(vec3(d,exp(-shade*.95),fine)*keep,1.);
  }`,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 // from s=.70 on they keep above the way: below it the galaxy comes into view, and nothing may cover it
 const items=[],at=V(0,0,0)
 for(const R of LOOK.clouds)for(let i=0;i<R.n;i++){
  const s=rnd(R.a,R.b);path.getPointAt(s,at)
  const a=rand()*6.283,r=rnd(R.r[0],R.r[1]),dust=!R.air&&rand()<.24&&s<.68
  const m=.65+rand()*.7,tint=rand()
  const lit=R.lit.map((x,k)=>x*m*(1+(tint-.5)*LOOK.cloudTint[k]))
  items.push({s,p:[at.x+Math.cos(a)*r,at.y+(s>.70?Math.abs(Math.sin(a))+.15:Math.sin(a))*r*.8,at.z+rnd(-20,20)],size:rnd(...R.size)*(dust?.72:1),
   lit:dust?R.lit.map(x=>x*LOOK.dustLit):lit,deep:dust?LOOK.dustDeep:R.deep,k:[Math.floor(rand()*4),rand()*6.283,dust?.95:R.air?.42:.66,R.air?1:0]})
 }
 // young stars burning inside the clouds: a wide soft glow each, close to the way
 for(const [s,c] of LOOK.embers){
  path.getPointAt(s,at);const a=rand()*6.283,r=rnd(34,80)
  items.push({s,p:[at.x+Math.cos(a)*r,at.y+Math.sin(a)*r,at.z],size:rnd(...LOOK.emberSize),lit:c,deep:c,k:[0,0,.85,2]})
 }
 items.sort((x,y)=>y.s-x.s)
 const get=f=>items.flatMap(f)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{tMap:{value:shapes},uTime:U.time,uS:U.s},
  vertexShader:`attribute vec3 aP,aLit,aDeep;attribute float aSize;attribute vec4 aK;uniform float uTime,uS;
   varying vec2 vUv,vP;varying vec3 vLit,vDeep;varying float vA,vR,vGlow;
   void main(){vec4 mv=viewMatrix*vec4(aP,1.);float d=-mv.z,a=aK.y+uTime*.011*(aK.x-1.5);
    vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;mv.xy+=q*aSize;
    gl_Position=projectionMatrix*mv;
    vP=position.xy;vR=a;vUv=(vec2(mod(aK.x,2.),floor(aK.x/2.))+position.xy+.5)*.5;
    float air=step(.5,aK.w)*step(aK.w,1.5);vGlow=step(1.5,aK.w);float reach=mix(620.,190.,air);
    vA=aK.z*smoothstep(aSize*.10,aSize*.62,d)*smoothstep(reach,reach*.45,d)*mix(smoothstep(.06,.12,uS),smoothstep(.003,.014,uS),air);
    if(vA<.002)gl_Position=vec4(2.,2.,2.,1.);
    vLit=aLit;vDeep=aDeep;}`,
  fragmentShader:`uniform sampler2D tMap;varying vec2 vUv,vP;varying vec3 vLit,vDeep;varying float vA,vR,vGlow;
   void main(){
    if(vGlow>.5){float r=length(vP)*2.;vec3 g=vLit*(exp(-r*r*7.)*.34+exp(-r*r*60.)*.7)+vec3(1.)*exp(-r*r*900.)*2.;gl_FragColor=vec4(g*vA*smoothstep(1.,.6,r),0.);return;}
    vec4 m=texture2D(tMap,vUv);float d=m.r;if(d*vA<.003)discard;
    float light=m.g*m.g*(.55+.6*m.b);
    vec3 c=mix(vDeep,vLit,light*(.40+.75*m.b))+vLit*vec3(1.25,1.1,1.)*pow(light,3.)*m.b*.55*smoothstep(.9,.25,d);
    float a=min(1.,d*1.25)*vA;
    gl_FragColor=vec4(c*a,a);}`})
 const mesh=instanced(new T.PlaneGeometry(1,1),{aP:[get(x=>x.p),3],aLit:[get(x=>x.lit),3],aDeep:[get(x=>x.deep),3],aSize:[get(x=>[x.size]),1],aK:[get(x=>x.k),4]},items.length,mat)
 const scene=new T.Scene();scene.add(mesh)
 const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false})
 // laid over the sky inside the main frame
 const lay=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  uniforms:{tMap:{value:target.texture}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D tMap;varying vec2 vUv;void main(){gl_FragColor=texture2D(tMap,vUv);}'}))
 lay.frustumCulled=false;lay.renderOrder=-3
 return {lay,setSize:(w,h)=>target.setSize(Math.ceil(w/2),Math.ceil(h/2)),
  render(camera,s){lay.visible=s>.004&&s<.97;if(!lay.visible)return
   renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera)}}
}
