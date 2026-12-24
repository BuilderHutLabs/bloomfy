// The lantern scene's shared pieces: GLSL snippets, the uniforms every layer reads, story timing and easing.
import * as T from './three.js'

// from CALL_FROM seconds a double tap calls their lantern back; if nobody does, it comes back on its own at AUTO_CALL
export const CALL_FROM=15,AUTO_CALL=45

// ---------- shared GLSL ----------
export const NOISE=`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.5;}return v;}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float h1(float x){return fract(sin(x*91.7)*43758.5453);}
`
// colours shared by sky, hills, mist and water
export const SKYCOL=`
vec3 horizonCol(float n){return mix(vec3(.80,.28,.13),vec3(.050,.055,.115),n);}
vec3 midCol(float n){return mix(vec3(.075,.035,.125),vec3(.013,.018,.055),n);}
vec3 zenithCol(float n){return mix(vec3(.010,.014,.055),vec3(.002,.004,.018),n);}
`
// the lantern light is always gold
export const U={
 night:{value:0},stars:{value:0},time:{value:0},
 light:{value:new T.Color(1,.36,.07)},
 moonDir:{value:new T.Vector3(.4,.12,-.9).normalize()},moon:{value:0},
}
export const lampU={uLamp:{value:new T.Vector3()},uLampGlow:{value:0}}
export const petalU={uSwarm:{value:0}}    // how much the swarm of lanterns lights the lake and the boat

export const rnd=(a,b)=>a+Math.random()*(b-a)
export const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
// smooth keyframes: [[time,value],...]
export function keys(t,k){if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0]){const a=k[i-1],b=k[i],e=(t-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*e*e*(3-2*e)}return k.at(-1)[1]}
export const RT=o=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,...o})
