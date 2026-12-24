// Pieces every layer of the flight reads: the path, the clock-to-distance curve, noise and helpers.
import * as T from './three.js'
import {LOOK} from './gx-look.js'
export const V=(x,y,z)=>new T.Vector3(x,y,z)
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const mix=(a,b,t)=>a+(b-a)*t
// seeded, so every visit (and every screenshot) shows the same sky
let seed=20261224
export const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
export const rnd=(a,b)=>a+rand()*(b-a)
export const gauss=()=>{let s=0;for(let i=0;i<6;i++)s+=rand();return (s-3)/1.2}

// from the meadow, up through the Milky Way, and out above it
export const path=new T.CatmullRomCurve3([V(0,1.5,0),V(0,12,-14),V(2,70,-70),V(14,190,-210),V(34,300,-430),V(-22,350,-700),V(20,400,-980),V(-10,470,-1250),V(0,600,-1500),V(0,720,-1700)],false,'centripetal')
export const START=LOOK.start,LAND=LOOK.land         // the seconds when the camera lets go of the meadow and when it arrives
const N=1200,table=[0]
for(let i=1;i<=N;i++)table.push(table[i-1]+LOOK.speedAt(i/N*LAND))
export const progress=t=>{if(t>=LAND)return 1;const x=Math.max(0,t)/LAND*N,i=Math.floor(x);return mix(table[i],table[Math.min(N,i+1)],x-i)/table[N]}
export const LENGTH=path.getLength()
export const speed=t=>(progress(t+.05)-progress(t-.05))*LENGTH/.1

export const U={time:{value:0},s:{value:0},speed:{value:0},vel:{value:V(0,0,-1)},px:{value:800},ratio:{value:1}}

export const N3=`
float hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*noise3(p);p=p*2.03+vec3(17.1,9.2,5.7);a*=.5;}return v;}
float ridge3(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*(1.-abs(noise3(p)*2.-1.));p=p*2.07+vec3(3.1,11.7,7.3);a*=.5;}return v;}
`
// The dear skies and clouds are drawn once, by ?bake (tools/galaktyka/shots.mjs --bake saves them), and shipped as pictures.
// Light is stored as sqrt(light/2), and read back with LIGHT.
export const LIGHT=LOOK.light
export const BAKING=new URLSearchParams(globalThis.location?.search||'').has('bake'),baked={}
// starts loading the pictures, all at once; picture() then waits for its own
const loading={}
const load=name=>loading[name]??=(async()=>{const image=new Image();image.src=name+'.webp';await image.decode();return image})()
export function preload(...names){if(!BAKING)for(const name of names)load(name).catch(()=>{})}
export async function picture(name,renderer,w,h,shader,options={}){
 if(BAKING){
  const texture=bake(renderer,w,h,shader(),options),px=new Uint8Array(w*h*4)
  renderer.readRenderTargetPixels(texture.target,0,0,w,h,px)
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h)
  for(let y=0;y<h;y++)d.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4)
  x.putImageData(d,0,0);baked[name]=c.toDataURL('image/webp',.86)
  return texture
 }
 const texture=new T.Texture(await load(name));texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 Object.assign(texture,options);texture.needsUpdate=true
 return texture
}
const quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
export function bake(renderer,w,h,fragmentShader,options={}){
 const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false,...options})
 const m=new T.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader,depthTest:false,depthWrite:false})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),m),scene=new T.Scene();quad.frustumCulled=false;scene.add(quad)
 renderer.setRenderTarget(target);renderer.render(scene,quadCam);renderer.setRenderTarget(null)
 m.dispose();quad.geometry.dispose()
 target.texture.target=target
 return target.texture
}
export function points(attributes,vertexShader,fragmentShader,uniforms={}){
 const g=new T.BufferGeometry()
 for(const [name,[array,size]] of Object.entries(attributes))g.setAttribute(name,new T.BufferAttribute(new Float32Array(array),size))
 const o=new T.Points(g,new T.ShaderMaterial({uniforms:{uTime:U.time,uS:U.s,uPx:U.px,uRatio:U.ratio,...uniforms},vertexShader,fragmentShader,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 o.frustumCulled=false
 return o
}
export function instanced(base,attributes,count,material){
 const g=new T.InstancedBufferGeometry();g.index=base.index
 for(const k in base.attributes)g.setAttribute(k,base.attributes[k])
 for(const [name,[array,size]] of Object.entries(attributes))g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(array),size))
 g.instanceCount=count
 const o=new T.Mesh(g,material);o.frustumCulled=false
 return o
}
