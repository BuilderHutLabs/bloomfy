// The film look: the scene in HDR, bloom, a soft blur for the depth of field, grade, vignette and grain.
// The frame keeps its depth, so up close everything beyond what you look at can soften by distance.
import * as T from './three.js'
import {NOISE,U,RT} from './lamp-shared.js'

export function makeFilm(renderer){
 const frame=RT({samples:renderer.capabilities.isWebGL2?4:0,depthTexture:new T.DepthTexture()})
 // how far (in drawing-buffer pixels) soften() smears the frame: half, then quarter size, then two passes there
 const DEPTH_REACH=20
 const fsCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const fsGeo=new T.BufferGeometry()
 fsGeo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 fsGeo.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
 const fs=new T.Mesh(fsGeo);fs.frustumCulled=false
 const fsScene=new T.Scene();fsScene.add(fs)
 const VS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
 const pass=(m,target)=>{fs.material=m;renderer.setRenderTarget(target);renderer.render(fsScene,fsCam)}
 const brightMat=new T.ShaderMaterial({uniforms:{tMap:{value:null},uTexel:{value:new T.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D tMap;uniform vec2 uTexel;varying vec2 vUv;
  void main(){vec3 c=(texture2D(tMap,vUv+uTexel*vec2(-.5,-.5)).rgb+texture2D(tMap,vUv+uTexel*vec2(.5,-.5)).rgb+texture2D(tMap,vUv+uTexel*vec2(-.5,.5)).rgb+texture2D(tMap,vUv+uTexel*vec2(.5,.5)).rgb)*.25;
   float l=max(c.r,max(c.g,c.b));
   float knee=.3,thr=.85;
   float s=clamp(l-thr+knee,0.,2.*knee);s=s*s/(4.*knee+1e-4);
   gl_FragColor=vec4(c*max(s,l-thr)/max(l,1e-4),1.);}`})
 const downMat=new T.ShaderMaterial({uniforms:{tMap:{value:null},uTexel:{value:new T.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D tMap;uniform vec2 uTexel;varying vec2 vUv;
  void main(){vec3 s=texture2D(tMap,vUv).rgb*4.;
   s+=texture2D(tMap,vUv+uTexel*vec2(-1,-1)).rgb+texture2D(tMap,vUv+uTexel*vec2(1,-1)).rgb+texture2D(tMap,vUv+uTexel*vec2(-1,1)).rgb+texture2D(tMap,vUv+uTexel*vec2(1,1)).rgb;
   gl_FragColor=vec4(s/8.,1.);}`})
 const upMat=new T.ShaderMaterial({uniforms:{tLow:{value:null},tHigh:{value:null},uTexel:{value:new T.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D tLow,tHigh;uniform vec2 uTexel;varying vec2 vUv;
  void main(){vec2 t=uTexel;
   vec3 u=texture2D(tLow,vUv+t*vec2(-1,-1)).rgb+texture2D(tLow,vUv+t*vec2(0,-1)).rgb*2.+texture2D(tLow,vUv+t*vec2(1,-1)).rgb
    +texture2D(tLow,vUv+t*vec2(-1,0)).rgb*2.+texture2D(tLow,vUv).rgb*4.+texture2D(tLow,vUv+t*vec2(1,0)).rgb*2.
    +texture2D(tLow,vUv+t*vec2(-1,1)).rgb+texture2D(tLow,vUv+t*vec2(0,1)).rgb*2.+texture2D(tLow,vUv+t*vec2(1,1)).rgb;
   gl_FragColor=vec4(texture2D(tHigh,vUv).rgb+u/16.,1.);}`})
 const finalMat=new T.ShaderMaterial({uniforms:{tScene:{value:frame.texture},tBloom:{value:null},tSoft:{value:null},uFocus:{value:0},uFocusPos:{value:new T.Vector2(.5,.5)},tDepth:{value:frame.depthTexture},uClip:{value:new T.Vector2(.1,1600)},uFocusDepth:{value:0},uFocusFar:{value:new T.Vector2(1.4,2.6)},uBloom:{value:.65},uExposure:{value:1.},uTime:U.time,uRes:{value:new T.Vector2(1,1)},uFade:{value:0}},vertexShader:VS,depthTest:false,depthWrite:false,
  fragmentShader:`#include <packing>
  uniform sampler2D tScene,tBloom,tSoft,tDepth;uniform float uBloom,uExposure,uTime,uFade,uFocus,uFocusDepth;uniform vec2 uRes,uFocusPos,uClip,uFocusFar;varying vec2 vUv;${NOISE}
  // how far beyond the sharp distance the scene at uv lies: 0 sharp, 1 fully soft
  float farAt(vec2 uv){return smoothstep(uFocusFar.x,uFocusFar.y,-perspectiveDepthToViewZ(texture2D(tDepth,uv).x,uClip.x,uClip.y));}
  vec3 aces(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
  void main(){
   // as their lantern comes close, everything but it and the letter softens out of focus (around uFocusPos on
   // screen); with uFocusDepth, by distance instead: what lies beyond uFocusFar.x metres softens, fully by .y
   vec2 fd=vec2((vUv.x-uFocusPos.x)*uRes.x/uRes.y*1.45,(vUv.y-uFocusPos.y)*.82);
   float defocus=smoothstep(.11,.34,length(fd));
   if(uFocusDepth>0.){
    // By depth, looking around too: the soft image smears whatever is close outward by about DEPTH_REACH pixels,
    // so the background stays sharp that near to a close edge (no bright halo of smeared paper), and the depth's
    // hard, unsmoothed steps turn into a gradual fade.
    vec2 r=${DEPTH_REACH.toFixed(1)}/uRes;
    float ring=0.;
    for(int i=0;i<8;i++){float a=float(i)*.7853982;ring+=farAt(vUv+vec2(cos(a),sin(a))*r);}
    for(int i=0;i<4;i++){float a=float(i)*1.5707963+.3926991;ring+=farAt(vUv+vec2(cos(a),sin(a))*r*.5);}
    float byDepth=min(farAt(vUv),smoothstep(.5,1.,ring/12.));
    defocus=mix(defocus,byDepth,uFocusDepth);
   }
   defocus*=uFocus;
   vec3 c=mix(texture2D(tScene,vUv).rgb,texture2D(tSoft,vUv).rgb,defocus)+texture2D(tBloom,vUv).rgb*uBloom;
   c*=uExposure;
   float lum=dot(c,vec3(.2126,.7152,.0722));
   c=mix(c,c*vec3(.86,.96,1.18),smoothstep(.2,0.,lum)*.7);   // cool shadows
   c+=vec3(.004,.006,.014)*(1.-smoothstep(0.,.1,lum));        // lifted blacks
   c=aces(c);
   float l2=dot(c,vec3(.2126,.7152,.0722));
   c=max(mix(vec3(l2),c,1.18),0.);
   vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
   c*=mix(1.,.55,smoothstep(.3,.95,length(p)*1.15));
   c=pow(c,vec3(1./2.2));
   c+=(hash(vUv*uRes+fract(uTime*7.)*91.)-.5)*.035;
   gl_FragColor=vec4(c*uFade,1.);
  }`})
 const LEVELS=6
 // the bloom's levels, made once and resized with the frame (resizing a target to its own size costs nothing)
 const downs=Array.from({length:LEVELS},()=>RT()),ups=Array.from({length:LEVELS},()=>RT())
 function sizeBloom(w,h){
  for(let i=0;i<LEVELS;i++){
   const s=Math.pow(2,i+1),x=Math.max(1,Math.ceil(w/s)),y=Math.max(1,Math.ceil(h/s))
   downs[i].setSize(x,y);ups[i].setSize(x,y)
  }
 }
 const softA=RT(),softB=RT(),softC=RT()
 const SOFT=[[frame,softA],[softA,softB],[softB,softC],[softC,softB]]
 function soften(){
  // a cheap blur of the whole frame: half size, quarter size, then two more passes at quarter size
  for(const [src,dst] of SOFT){
   downMat.uniforms.tMap.value=src.texture
   downMat.uniforms.uTexel.value.set(1/src.width,1/src.height)
   pass(downMat,dst)
  }
  return softB.texture
 }
 function bloom(){
  brightMat.uniforms.tMap.value=frame.texture
  brightMat.uniforms.uTexel.value.set(1/frame.width,1/frame.height)
  pass(brightMat,downs[0])
  for(let i=1;i<LEVELS;i++){
   downMat.uniforms.tMap.value=downs[i-1].texture
   downMat.uniforms.uTexel.value.set(1/downs[i-1].width,1/downs[i-1].height)
   pass(downMat,downs[i])
  }
  let low=downs[LEVELS-1]
  for(let i=LEVELS-2;i>=0;i--){
   upMat.uniforms.tLow.value=low.texture
   upMat.uniforms.tHigh.value=downs[i].texture
   upMat.uniforms.uTexel.value.set(1/low.width,1/low.height)
   pass(upMat,ups[i]);low=ups[i]
  }
  return ups[0].texture
 }
 // sizes every target to the drawing buffer
 function setSize(db){
  frame.setSize(db.x,db.y)
  finalMat.uniforms.uRes.value.copy(db)
  sizeBloom(db.x,db.y)
  softA.setSize(Math.ceil(db.x/2),Math.ceil(db.y/2));softB.setSize(Math.ceil(db.x/4),Math.ceil(db.y/4));softC.setSize(Math.ceil(db.x/4),Math.ceil(db.y/4))
 }
 // the camera's near and far planes, for reading distances from the depth
 const setClip=camera=>finalMat.uniforms.uClip.value.set(camera.near,camera.far)
 // focus by depth (0 by screen position, 1 by distance); the multisampled depth is resolved only when it is read
 function focusByDepth(k){finalMat.uniforms.uFocusDepth.value=k;frame.resolveDepthBuffer=k>0}
 focusByDepth(0)
 return {frame,finalMat,pass,bloom,soften,setSize,setClip,focusByDepth}
}
