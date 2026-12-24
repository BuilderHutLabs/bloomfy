// The far plan: castle, shores and mountains rendered in Blender, a sky with live stars, the Milky Way and the moon.
import * as T from './three.js'
import {NOISE,U} from './lamp-shared.js'

// Plates are cropped equirectangular panoramas seen from the viewer: longitude -70..70, latitude -15..75 degrees.
const PLATE={lon0:-70*Math.PI/180,lonSpan:140*Math.PI/180,lat0:-15*Math.PI/180,latSpan:90*Math.PI/180}
// The scenery plate is a narrower, sharper crop (longitude -32..32, latitude -6..28) shown through a long lens:
// magnified about the horizon and turned a little, so the castle, the falls and the bridge fill the frame.
const SCN={lon0:-32*Math.PI/180,lonSpan:64*Math.PI/180,lat0:-6*Math.PI/180,latSpan:34*Math.PI/180,mag:1.3,shift:3.0*Math.PI/180}
// where the waterfall sits in the plates (from castle2.py: the falls at x 25, y 405 in Blender, lip and pool heights)
const FALLS=(()=>{const dist=421,lip=102.9,pool=58.2
 return {lon:Math.atan2(25,dist).toFixed(5),halfW:(6.5/dist).toFixed(5),lat0:Math.atan2(pool-2.2,dist).toFixed(5)*1,lat1:Math.atan2(lip-2.2,dist).toFixed(5)*1,lum0:'mix(.05,.012,uNight)',lum1:'mix(.16,.04,uNight)'}})()
const PLATES=['plates/sky_dusk.jpg','plates/sky_night.jpg','plates/scenery_dusk.webp','plates/scenery_night.webp']

export async function loadPlates(){
 const loader=new T.TextureLoader()
 const plates=await Promise.all(PLATES.map(u=>loader.loadAsync(u)))
 for(const t of plates){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}
 return plates
}

export function makeSky(world,[skyD,skyN,sceneD,sceneN]){
 const sky=new T.Mesh(new T.SphereGeometry(800,64,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{uNight:U.night,uStars:U.stars,uTime:U.time,uMoonDir:U.moonDir,uMoon:U.moon,uGain:{value:.62},tSkyD:{value:skyD},tSkyN:{value:skyN},tSceneD:{value:sceneD},tSceneN:{value:sceneN}},
 vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uNight,uStars,uTime,uGain,uMoon;uniform vec3 uMoonDir;uniform sampler2D tSkyD,tSkyN,tSceneD,tSceneN;varying vec3 vDir;${NOISE}
 void main(){
  vec3 d=normalize(vDir);float h=d.y;
  float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));
  vec2 uv=vec2((lon-(${PLATE.lon0}))/${PLATE.lonSpan},(lat-(${PLATE.lat0}))/${PLATE.latSpan});
  vec2 c=clamp(uv,vec2(.001),vec2(.999));
  vec3 sky=mix(texture2D(tSkyD,c).rgb,texture2D(tSkyN,c).rgb,uNight)*uGain;
  // grade the physical sky towards a richer dusk: deeper blue overhead, warmer horizon
  float sl=dot(sky,vec3(.2126,.7152,.0722));
  vec3 graded=max(mix(vec3(sl),sky,1.6),0.)*mix(vec3(1.24,.90,.80),vec3(.55,.62,1.05),smoothstep(.0,.30,h));
  graded*=mix(1.,.38,smoothstep(.06,.55,h));
  graded+=vec3(.30,.13,.10)*exp(-h*h/.0035)*.35;
  sky=mix(graded,sky,uNight*.7);
  sky*=mix(1.,.62,uNight*smoothstep(.02,.3,h));
  float lonB=(lon-(${SCN.shift}))/${SCN.mag},latB=lat/${SCN.mag};
  vec2 su=vec2((lonB-(${SCN.lon0}))/${SCN.lonSpan},(latB-(${SCN.lat0}))/${SCN.latSpan});
  vec2 sc=clamp(su,vec2(.0005),vec2(.9995));
  vec4 far=mix(texture2D(tSceneD,sc),texture2D(tSceneN,sc),uNight);
  far.a*=step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.);
  // the waterfall in the plate keeps falling: bright streaks slide down it, spray breathes at its foot
  {
   vec2 fq=(vec2(lonB,latB)-vec2(${FALLS.lon},${FALLS.lat0}))/vec2(${FALLS.halfW},${FALLS.lat1-FALLS.lat0});
   if(abs(fq.x)<1.3&&fq.y>-.5&&fq.y<1.1){
    float lum=dot(far.rgb,vec3(.3,.5,.2));
    float wm=smoothstep(${FALLS.lum0},${FALLS.lum1},lum)*(1.-smoothstep(1.,1.3,abs(fq.x)));
    float fall=noise(vec2(fq.x*9.,fq.y*3.2+uTime*1.9))*.6+noise(vec2(fq.x*19.,fq.y*7.+uTime*3.3))*.4;
    float spray=noise(vec2(fq.x*3.+uTime*.25,fq.y*4.-uTime*.4));
    float k=fq.y>.08?.62+.75*fall:.80+.40*spray;
    far.rgb*=mix(1.,k,wm*far.a);
   }
  }
  // the Milky Way and stars, only where the sky shows
  float cl=0.;
  vec3 mDir=normalize(uMoonDir);
  float mAng=acos(clamp(dot(d,mDir),-1.,1.));
  if(h>.004){
   vec2 cp=d.xz/(h+.09)*.55;
   vec2 warp=vec2(fbm(cp*.35+vec2(uTime*.004,3.)),fbm(cp*.35+vec2(8.,uTime*.003)));
   float n=fbm(cp*vec2(.32,1.05)+warp*1.8+vec2(uTime*.010,0.));
   cl=smoothstep(.44,.76,n)*smoothstep(.004,.05,h)*smoothstep(.6,.16,h);
   cl*=.55+.45*fbm(cp*2.6+warp*3.);                // feathery inside
  }
  float vis=smoothstep(.015,.22,h)*uStars*(1.-far.a)*(1.-cl*.92);
  float nightK=.25+.75*uNight;
  vec3 bn=normalize(vec3(.62,.30,.72));
  float bd=dot(d,bn);
  float band=exp(-bd*bd/.018);
  float az=atan(d.x,d.z);
  vec2 mw=vec2(az*5.,bd*22.);
  float glowMW=fbm(mw*.6+2.)*band;
  float lanes=smoothstep(.42,.72,fbm(mw*1.7+vec2(4.,1.)))*exp(-bd*bd/.004);   // dark dust lanes along the core
  float core=exp(-pow(az-.9,2.)*.8);                                           // brighter, warmer towards the centre
  vec3 mwCol=mix(vec3(.45,.48,.70),vec3(.80,.66,.52),core*.7);
  vec3 col=sky+mwCol*glowMW*(1.-lanes*.75)*(.22+.25*core)*vis*nightK;
  // faint, dense stars
  vec3 p=d*420.;vec3 cc=floor(p),f=fract(p);
  float r=h3(cc);
  if(r>mix(.955,.90,band)){
   vec3 o=vec3(h3(cc+1.7),h3(cc+3.1),h3(cc+5.9))*.6+.2;
   float b=smoothstep(.12,0.,length(f-o));
   col+=vec3(.85,.88,1.)*b*1.3*vis*nightK*(.6+.4*sin(uTime*(2.+r*5.)+r*80.));
  }
  // brighter stars with colour by temperature, a soft glow and a gentle twinkle
  p=d*150.;cc=floor(p);f=fract(p);
  r=h3(cc);
  if(r>.962){
   vec3 o=vec3(h3(cc+1.7),h3(cc+3.1),h3(cc+5.9))*.5+.25;
   float dist=length(f-o);
   float mag=pow(h3(cc+9.),3.);
   float temp=h3(cc+2.);
   vec3 sc=temp<.3?vec3(.70,.80,1.):temp<.75?vec3(1.,.97,.92):temp<.92?vec3(1.,.83,.60):vec3(1.,.65,.45);
   float tw=.75+.25*sin(uTime*(1.3+r*3.)+r*50.)*sin(uTime*(2.1+r*2.)+r*20.);
   float body=smoothstep(.05+.07*mag,0.,dist);
   float halo=exp(-dist*dist*(260.-200.*mag))*mag;
   col+=sc*(body*(3.+6.*mag)+halo*2.2)*tw*vis*nightK;
  }
  // two shooting stars once night has fallen
  for(int k=0;k<2;k++){
   float t0=k==0?19.2:24.6;
   float u=(uTime-t0)/.9;
   if(u>0.&&u<1.){
    vec3 A=normalize(k==0?vec3(-.35,.62,-.70):vec3(.45,.55,-.70));
    vec3 B=normalize(A+(k==0?vec3(.30,-.16,.02):vec3(-.26,-.18,.0)));
    vec3 head=normalize(mix(A,B,u)),tail=normalize(mix(A,B,max(0.,u-.35)));
    vec3 pa=d-tail,ba=head-tail;
    float hh=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);
    float dl=length(pa-ba*hh);
    float streak=smoothstep(.0022,0.,dl)*hh*hh*sin(u*3.1416);
    col+=vec3(1.,.95,.85)*streak*2.5*vis;
   }
  }
  // a full moon rising beyond the mountains, golden while low, with a soft halo
  float R=.026;
  vec3 mR=normalize(cross(mDir,vec3(0.,1.,0.))),mU=cross(mR,mDir);
  vec2 mq=vec2(dot(d,mR),dot(d,mU))/R;
  float mr=length(mq);
  float lowM=smoothstep(.06,.22,mDir.y);
  vec3 moonTint=mix(vec3(1.,.80,.58),vec3(1.,.96,.90),lowM);
  if(mr<1.03){
   float maria=fbm(mq*1.6+5.3)*.7+fbm(mq*4.+1.7)*.3;
   float limb=pow(max(1.-mr*mr,0.),.25);
   float disc=smoothstep(1.02,.97,mr);
   col=mix(col,moonTint*(.95-.42*smoothstep(.42,.72,maria))*limb*(1.-cl*.6),disc*uMoon);
  }
  vec3 halo=moonTint*(exp(-mAng*mAng/(R*R*12.))*.16+exp(-mAng/(R*8.))*.07)*uMoon;
  col+=halo*(1.-far.a)*(1.-cl*.5);
  vec3 cloudDusk=mix(vec3(.55,.27,.40),vec3(1.0,.52,.44),exp(-h*h/.01))*(.10+.30*(1.-smoothstep(.0,.35,h)));
  vec3 cloudNight=vec3(.028,.034,.062)+moonTint*vec3(.55,.62,.80)*(exp(-mAng/.18)*.55+exp(-mAng/.05)*.9)*uMoon;
  float lining=cl*(1.-cl)*4.*exp(-mAng/.12)*uMoon;
  vec3 cloudCol=mix(cloudDusk,cloudNight,uNight)+moonTint*lining*.6;
  col=mix(col,cloudCol,cl*.82*(1.-far.a));
  col=mix(col,far.rgb*uGain,far.a);
  gl_FragColor=vec4(col,1.);
 }`
}))
 sky.renderOrder=-10
 world.add(sky)
 return sky
}
