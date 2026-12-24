// Where it starts: a summer meadow at night, grass, dark trees and fireflies that rise with you and become stars.
import * as T from './three.js'
import {V,U,N3,points,instanced,rand,rnd} from './gx-shared.js'
import {LOOK,v3} from './gx-look.js'
export function makeMeadow(scene){
 const group=new T.Group()
 // layered hills and a treeline, each a strip with its own cut-out edge
 const strip=(z,h,color,seed)=>{
  const n=500,w=z*4.4,pos=[],idx=[]
  const wave=x=>Math.sin(x*3.1+seed)*.5+Math.sin(x*7.3+seed*2.)*.24+Math.sin(x*17+seed*3)*.08
  for(let i=0;i<=n;i++){
   const u=i/n-.5;let y=h*(.55+.28*wave(u*3))
   const a=u*2.5;pos.push(Math.sin(a)*z,-6,-Math.cos(a)*z,Math.sin(a)*z,y,-Math.cos(a)*z)
   if(i)idx.push(i*2-2,i*2,i*2-1,i*2-1,i*2,i*2+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
  const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uC:{value:new T.Color(...color)},uH:{value:h}},
   vertexShader:'varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 uC;uniform float uH;varying float vY;void main(){gl_FragColor=vec4(uC*(1.+1.6*exp(-max(vY,0.)/uH*2.2)),1.);}'}))
  group.add(m)
 }
 const [h0,h1,h2,h3]=LOOK.hills;strip(330,62,h0,5.2);strip(210,30,h1,1.3);strip(118,7,h2,4.1);strip(66,2.6,h3,7.7)
 // the forest: firs drawn branch by branch, four of them, planted from far to near and paler with distance
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512
 const x=sheet.getContext('2d');x.strokeStyle=x.fillStyle='#fff';x.lineCap='round'
 for(let n=0;n<4;n++){
  const cx=128+n*256,lean=rnd(-5,5),slim=rnd(.72,1.05)
  x.beginPath();x.moveTo(cx-5,512);x.lineTo(cx+lean-.6,14);x.lineTo(cx+lean+.6,14);x.lineTo(cx+5,512);x.fill()
  for(let y=20;y<488;y+=rnd(3.2,6.4)){
   const v=(y-14)/498,reach=(5+104*Math.pow(v,.86)*slim)*rnd(.62,1.06),at=cx+lean*(1-v)
   for(const side of [-1,1]){if(rand()<.07)continue
    const r=reach*rnd(.78,1.08),drop=r*rnd(.20,.42),ex=at+side*r,ey=y+drop
    x.lineWidth=1.1+v*1.9;x.beginPath();x.moveTo(at,y);x.quadraticCurveTo(at+side*r*.55,y+drop*.45,ex,ey-r*.06);x.stroke()
    // needles hanging from the branch
    x.lineWidth=1;for(let q=.12;q<1;q+=2.6/Math.max(8,r)){const bx=at+side*r*q,by=y+drop*q*.92,l=(3+9*v)*(1.1-q*.6)*rnd(.5,1.1);x.beginPath();x.moveTo(bx,by);x.lineTo(bx+side*l*.55,by+l);x.stroke()}
   }
  }
 }
 const firs=new T.CanvasTexture(sheet);firs.generateMipmaps=true;firs.minFilter=T.LinearMipmapLinearFilter;firs.anisotropy=4
 const trees=[];for(let i=0;i<330;i++){const near=rand()<.34,r=near?rnd(50,68):rnd(82,135),a=(rand()-.5)*2.7,clump=.55+.45*Math.sin(a*11+(near?2:0))
  trees.push({r,a,h:(near?rnd(6,13):rnd(9,19))*(.62+.5*clump),n:Math.floor(rand()*4),flip:rand()<.5?-1:1})}
 trees.sort((p,q)=>q.r-p.r)
 const plane=new T.PlaneGeometry(1,1);plane.translate(0,.5,0)
 const forest=instanced(plane,{aP:[trees.flatMap(o=>[Math.sin(o.a)*o.r,-.4,-Math.cos(o.a)*o.r]),3],aK:[trees.flatMap(o=>[o.h,o.n,o.flip,o.r]),4]},trees.length,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{tMap:{value:firs},uTime:U.time},
  vertexShader:`attribute vec3 aP;attribute vec4 aK;uniform float uTime;varying vec2 vUv;varying float vR,vY;
   void main(){vec2 side=normalize(vec2(-aP.z,aP.x));float sway=sin(uTime*.6+aP.x)*.006*position.y*position.y*aK.x;
    vec3 q=aP+vec3(side.x,0.,side.y)*(position.x*aK.x*.5*aK.z+sway);q.y+=position.y*aK.x;
    vUv=vec2((aK.y+position.x+.5)*.25,uv.y);vR=aK.w;vY=q.y;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
  fragmentShader:`uniform sampler2D tMap;varying vec2 vUv;varying float vR,vY;
   void main(){float a=smoothstep(.18,.62,texture2D(tMap,vUv).a);if(a<.01)discard;float far=smoothstep(48.,135.,vR);
    vec3 c=mix(${v3(LOOK.trees.near)},${v3(LOOK.trees.far)},far);
    c+=${v3(LOOK.trees.mist)}*exp(-max(vY,0.)*.42)*(.35+far);            // mist round their feet
    gl_FragColor=vec4(c,a);}`}))
 forest.renderOrder=-2;group.add(forest)
 // low mist drifting over the grass in front of the trees
 const mistG=new T.CylinderGeometry(44,44,7,64,1,true,Math.PI-1.45,2.9);mistG.translate(0,2.9,0)
 const mist=new T.Mesh(mistG,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:U.time},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime;varying vec2 vUv;${N3}void main(){float n=fbm3(vec3(vUv.x*16.+uTime*.035,vUv.y*2.2-uTime*.012,uTime*.02));
   float a=smoothstep(.0,.16,vUv.y)*smoothstep(.95,.10,vUv.y)*smoothstep(.30,.72,n)*smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);gl_FragColor=vec4(${v3(LOOK.mist)},a*.62);}`}))
 mist.renderOrder=-1;group.add(mist)
 const ground=new T.Mesh(new T.CircleGeometry(345,64),new T.ShaderMaterial({vertexShader:'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;${N3}void main(){float d=length(vP.xz);gl_FragColor=vec4(mix(vec3(.004,.008,.010),${v3(LOOK.ground.far)},smoothstep(12.,62.,d))*(.6+.8*fbm3(vP*.35))+${v3(LOOK.ground.haze)}*smoothstep(60.,320.,d)*(.7+.6*fbm3(vP*.02)),1.);}`}))
 ground.rotation.x=-Math.PI/2;group.add(ground)
 // grass: tapered blades leaning in the wind, their tips catching the sky; a few carry a pale flower
 const blade=new T.PlaneGeometry(1,1,1,5);blade.translate(0,.5,0)
 const p=[],k=[],N=15000
 for(let i=0;i<N;i++){const r=1.1+Math.pow(rand(),1.6)*32,a=(rand()-.5)*2.5;p.push(Math.sin(a)*r,0,-Math.cos(a)*r);k.push(rnd(.28,.78),rand()*6.283,rand(),rand()<.035?1:0)}
 const grass=instanced(blade,{aP:[p,3],aK:[k,4]},N,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uTime:U.time},
  vertexShader:`attribute vec3 aP;attribute vec4 aK;uniform float uTime;varying float vY,vK,vF,vD;varying vec2 vQ;
   void main(){float y=position.y,h=aK.x;float w=mix(.017,.012,aK.z)*(1.-y*.86);
    float bloom=0.;
    vec2 side=vec2(cos(aK.y),sin(aK.y));
    float wind=.13*sin(uTime*1.1+aP.x*.35+aP.z*.22)+.05*sin(uTime*2.7+aP.x*1.7);
    vec3 q=aP+vec3(side.x*position.x*w,y*h,side.y*position.x*w);
    q.xz+=(vec2(cos(aK.y*3.),sin(aK.y*3.))*.24+vec2(wind,wind*.4))*y*y*h;
    vec4 mv=viewMatrix*vec4(q,1.);vD=-mv.z;vY=y;vK=aK.z;vF=bloom;vQ=position.xy;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying float vY,vK,vF,vD;varying vec2 vQ;
   void main(){vec3 c=mix(vec3(.002,.005,.006),mix(${v3(LOOK.grass.a)},${v3(LOOK.grass.b)},vK),vY*vY*vY);
    c=mix(c,vec3(.30,.32,.46),vF);c=mix(c,${v3(LOOK.grass.far)},smoothstep(6.,32.,vD)*.8);gl_FragColor=vec4(c,1.);}`}))
 group.add(grass);scene.add(group)
 // small pale flowers, scattered in drifts
 const wp=[],wk=[]
 for(let i=0;i<420;i++){const r=2+Math.pow(rand(),1.4)*24,a=(rand()-.5)*2.4;if(Math.sin(a*9+r*.5)+rand()<.2)continue;wp.push(Math.sin(a)*r,rnd(.3,.62),-Math.cos(a)*r);wk.push(rand(),rand())}
 const flowers=points({position:[wp,3],aK:[wk,2]},`attribute vec2 aK;uniform float uTime,uPx,uRatio;varying vec2 vK;varying float vD;
   void main(){vec3 q=position;q.x+=.05*sin(uTime*1.1+q.x*.35+q.z*.22);vec4 mv=viewMatrix*vec4(q,1.);vD=-mv.z;vK=aK;gl_Position=projectionMatrix*mv;gl_PointSize=max(1.5*uRatio,mix(.05,.085,aK.x)*uPx/vD);}`,
  `varying vec2 vK;varying float vD;void main(){vec2 q=gl_PointCoord*2.-1.;q.y*=1.35;float r=length(q),a=atan(q.y,q.x)+vK.y*6.;float edge=.62+.34*abs(cos(a*2.5));if(r>edge)discard;
   vec3 c=mix(vec3(.17,.18,.30),vec3(.26,.17,.27),step(.6,vK.x))*(.55+.6*r);c=mix(vec3(.34,.24,.09),c,smoothstep(.16,.24,r));gl_FragColor=vec4(c*smoothstep(26.,5.,vD),1.);}`)
 flowers.material.blending=T.NormalBlending;if(LOOK.meadowLife)group.add(flowers)
 const fp=[],fk=[]
 for(let i=0;i<170;i++){const r=2.4+rand()*20,a=(rand()-.5)*2;fp.push(Math.sin(a)*r,rnd(.3,3.4),-Math.cos(a)*r);fk.push(rand()*6.283,rnd(.5,1.4),rand())}
 const flies=points({position:[fp,3],aK:[fk,3]},
  `attribute vec3 aK;uniform float uTime,uPx,uRatio,uS;uniform vec3 uLift;varying float vA;varying float vT;
   void main(){vec3 q=position+vec3(sin(uTime*.5*aK.y+aK.x)*.7,sin(uTime*.8*aK.y+aK.x*2.)*.35,cos(uTime*.42*aK.y+aK.x)*.7);
    q+=uLift*(.55+.62*aK.z);
    vec4 mv=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
    float lit=smoothstep(.1,.9,sin(uTime*(.7+aK.z)+aK.x*3.));vT=smoothstep(.02,.10,uS);
    vA=mix(lit,1.,vT)*smoothstep(.6,2.,-mv.z)*(1.-smoothstep(.10,.18,uS));
    gl_PointSize=clamp(.16*uPx/-mv.z,3.*uRatio,30.*uRatio);}`,
  `varying float vA,vT;void main(){float r=length(gl_PointCoord*2.-1.);vec3 c=mix(vec3(1.5,1.15,.32),vec3(1.05,1.1,1.4),vT);gl_FragColor=vec4(c*(exp(-r*r*26.)*2.6+exp(-r*4.2)*.26)*vA*smoothstep(1.,.7,r),1.);}`,{uLift:{value:V(0,0,0)}})
 if(LOOK.meadowLife)scene.add(flies)
 return {update(s,eye){group.visible=s<.14;flies.visible=s<.19
  flies.material.uniforms.uLift.value.set(eye.x,eye.y-1.5,eye.z)}}
}
