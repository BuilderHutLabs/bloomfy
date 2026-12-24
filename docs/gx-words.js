// The sender's words, written in stardust: it streams out of the opening rose and settles into handwriting below it.
import * as T from './three.js'
import {V,U,points,rand,rnd,gauss,smooth} from './gx-shared.js'
const N=6500,LINE=.86
function layout(text){
 const c=document.createElement('canvas').getContext('2d');c.font='700 100px Caveat'
 const words=text.trim().split(/\s+/);let best=null
 for(const limit of [420,560,720,900]){
  const lines=[''];for(const w of words){const last=lines[lines.length-1],next=(last+' '+w).trim();if(last&&c.measureText(next).width>limit)lines.push(w);else lines[lines.length-1]=next}
  const width=Math.max(...lines.map(l=>c.measureText(l).width));best={lines,width}
  if(lines.length<=2)break
 }
 return best
}
export function makeWords(frame,text){
 const {lines,width}=layout(text),pad=40,W=Math.ceil(width+pad*2),H=Math.ceil(lines.length*100*LINE+pad*2)
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d',{willReadFrequently:true});c.font='700 100px Caveat';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff'
 lines.forEach((l,i)=>c.fillText(l,W/2,pad+(i+.5)*100*LINE))
 const px=c.getImageData(0,0,W,H).data,ink=[]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[(y*W+x)*4+3]>120)ink.push(x,y)
 const S=.0074,at=[],from=[],k=[]
 for(let i=0;i<N;i++){const j=Math.floor(rand()*ink.length/2)*2,x=(ink[j]+rand()-W/2)*S,y=(H/2-ink[j+1]-rand())*S
  const stray=rand()<.05?.09:.004
  at.push(x+gauss()*stray,y+gauss()*stray,gauss()*.03);const a=rand()*6.283,r=rnd(.3,1.5);from.push(Math.cos(a)*r,Math.sin(a)*r*.8,rnd(-.2,.7));k.push(ink[j]/W,rand(),rand())}
 const group=new T.Group(),since={value:-1},rise={value:0}
 const dust=points({position:[at,3],aFrom:[from,3],aK:[k,3]},
  `attribute vec3 aFrom,aK;uniform float uTime,uSince,uPx,uRatio,uRise;varying float vA;varying vec3 vC;
   void main(){float p=clamp((uSince-aK.x*2.3-aK.y*1.1)/2.5,0.,1.);float e=p*p*(3.-2.*p);
    vec3 a=aFrom+vec3(0.,uRise,0.),q=mix(a,position,e);
    float w=sin(e*3.14159);q+=vec3(sin(aK.z*40.+e*5.)*.55,cos(aK.y*40.+e*4.)*.38,.7*aK.z)*w;
    q.xy+=vec2(sin(uTime*.7+aK.y*50.),cos(uTime*.6+aK.z*50.))*.006;
    vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
    float big=pow(aK.z,18.),tw=.62+.38*sin(uTime*(1.+aK.y*3.)+aK.z*80.);
    vA=smoothstep(0.,.12,p)*mix(.75,1.,e)*mix(tw,1.5*tw,big);
    vC=mix(vec3(1.35,.62,.55),mix(vec3(1.25,1.02,.86),vec3(1.2,.72,.80),aK.y*aK.y),e);
    gl_PointSize=clamp(mix(.023,.13,big)*uPx/-mv.z,1.5*uRatio,30.*uRatio);}`,
  `varying float vA;varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vC*(exp(-r*r*9.)*.52+exp(-r*4.5)*.12)*vA*smoothstep(1.,.7,r),1.);}`,{uSince:since,uRise:rise})
 // a breath of light under the dust, so the handwriting reads at a glance
 const map=new T.CanvasTexture(canvas);map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
 const under=new T.Mesh(new T.PlaneGeometry(W*S,H*S),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tMap:{value:map},uSince:since},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tMap;uniform float uSince;varying vec2 vUv;void main(){float on=smoothstep(0.,1.3,uSince-2.6-vUv.x*2.3);
   float line=texture2D(tMap,vUv).a,soft=textureLod(tMap,vUv,3.6).a;gl_FragColor=vec4((vec3(.62,.44,.39)*line+vec3(.13,.022,.04)*soft)*on,1.);}`}))
 under.renderOrder=23;dust.renderOrder=24;group.add(under,dust);frame.add(group)
 return {width:W*S,height:H*S,done:7.2,
  update(s,x,y,scale){since.value=s;group.visible=s>0;group.position.set(0,y,.6);group.scale.setScalar(scale);rise.value=-y/scale}}
}
