// What their lantern brings, hung from giftPivot (which swings under it like a pendulum and faces the viewer).
// The letter is an envelope on two ribbons; it fades in as the lantern comes back and glows in its light.
import * as T from './three.js'
import {GIFT} from './lanternlink.js'
import {ease} from './lamp-shared.js'

// the envelope: laid paper with fibres, a thin gold border, a shaded flap and a wax seal with an embossed heart
function envelopeTexture(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=680
 const c=canvas.getContext('2d'),W=1024,H=680
 const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)}
 // paper
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#F7ECDA');g.addColorStop(1,'#EBDAC0')
 rr(8,8,W-16,H-16,14);c.fillStyle=g;c.fill()
 c.save();rr(8,8,W-16,H-16,14);c.clip()
 for(let i=0;i<5200;i++){                         // fibres and specks
  const x=Math.random()*W,y=Math.random()*H,l=2+Math.random()*9,a=Math.random()*Math.PI
  c.strokeStyle=`rgba(${120+Math.random()*60|0},${95+Math.random()*40|0},${60+Math.random()*30|0},${.04+Math.random()*.06})`
  c.lineWidth=.6+Math.random()*.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
 }
 for(let y=12;y<H;y+=7){c.fillStyle='rgba(255,255,255,.035)';c.fillRect(0,y,W,1.2)}   // laid lines
 g=c.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(90,55,25,.20)')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 // the lower folds
 c.strokeStyle='rgba(150,115,80,.35)';c.lineWidth=3
 c.beginPath();c.moveTo(16,H-14);c.lineTo(W*.42,H*.50);c.moveTo(W-16,H-14);c.lineTo(W*.58,H*.50);c.stroke()
 // the flap, a touch lighter, casting a soft shadow
 c.save();c.shadowColor='rgba(80,45,20,.35)';c.shadowBlur=22;c.shadowOffsetY=8
 c.beginPath();c.moveTo(10,12);c.lineTo(W/2,H*.60);c.lineTo(W-10,12);c.closePath()
 g=c.createLinearGradient(0,0,0,H*.6);g.addColorStop(0,'#FAF1E2');g.addColorStop(1,'#EFE0C8');c.fillStyle=g;c.fill();c.restore()
 c.strokeStyle='rgba(140,105,70,.45)';c.lineWidth=2.5;c.beginPath();c.moveTo(12,14);c.lineTo(W/2,H*.60);c.lineTo(W-12,14);c.stroke()
 c.restore()
 // thin double gold border
 for(const [inset,wd] of [[26,3.2],[36,1.4]]){
  g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#B88A3E');g.addColorStop(.35,'#F2D48B');g.addColorStop(.6,'#C29546');g.addColorStop(1,'#EBC873')
  c.strokeStyle=g;c.lineWidth=wd;rr(inset,inset,W-inset*2,H-inset*2,10);c.stroke()
 }
 // wax seal: an uneven blob with drips, a raised rim and an embossed heart
 const cx=W/2,cy=H*.60,R=74
 c.save();c.shadowColor='rgba(40,10,10,.45)';c.shadowBlur=16;c.shadowOffsetY=6
 c.beginPath()
 for(let k=0;k<=72;k++){const a=k/72*Math.PI*2,r=R*(1+.06*Math.sin(a*5+1)+.04*Math.sin(a*9+2)+(Math.random()-.5)*.02);c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}
 g=c.createRadialGradient(cx-24,cy-26,6,cx,cy,R*1.1);g.addColorStop(0,'#B53A52');g.addColorStop(.55,'#8A1E36');g.addColorStop(1,'#5C0E22')
 c.fillStyle=g;c.fill();c.restore()
 c.lineWidth=7;c.strokeStyle='rgba(60,8,20,.55)';c.beginPath();c.arc(cx,cy,R*.72,0,7);c.stroke()
 c.lineWidth=2.5;c.strokeStyle='rgba(230,140,150,.35)';c.beginPath();c.arc(cx-1.5,cy-2,R*.72,Math.PI*.95,Math.PI*1.75);c.stroke()
 const heartPath=(x,y,s)=>{c.beginPath();c.moveTo(x,y+s*.95);c.bezierCurveTo(x-s*1.25,y+s*.15,x-s*.85,y-s*.85,x,y-s*.3);c.bezierCurveTo(x+s*.85,y-s*.85,x+s*1.25,y+s*.15,x,y+s*.95)}
 heartPath(cx+2.5,cy+3,34);c.fillStyle='rgba(50,5,15,.65)';c.fill()           // shadow of the relief
 heartPath(cx,cy,34);g=c.createLinearGradient(cx-30,cy-30,cx+30,cy+30);g.addColorStop(0,'#C9506A');g.addColorStop(1,'#7B1830');c.fillStyle=g;c.fill()
 heartPath(cx-1,cy-1.5,34);c.lineWidth=2;c.strokeStyle='rgba(255,190,200,.35)';c.stroke()
 // little gold eyelets where the ribbons hold the envelope
 for(const x of [W*.12,W*.88]){g=c.createRadialGradient(x-3,30,1,x,34,13);g.addColorStop(0,'#FBE7A8');g.addColorStop(1,'#A67A2E');c.fillStyle=g;c.beginPath();c.arc(x,34,12,0,7);c.fill();c.fillStyle='#3a2410';c.beginPath();c.arc(x,34,5,0,7);c.fill()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}

// the envelope on its two ribbons; open() is what a tap on it does
function hangEnvelope(pivot,open){
 const mat=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,
  uniforms:{tMap:{value:envelopeTexture()},uGlow:{value:0},uFade:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tMap;uniform float uGlow,uFade;varying vec2 vUv;
  void main(){vec4 t=texture2D(tMap,vUv);
   float top=smoothstep(.0,1.,vUv.y);
   float light=.04+uGlow*(.14+.42*top*top);
   vec3 warm=mix(vec3(1.,.74,.50),vec3(1.,.86,.66),top);
   gl_FragColor=vec4(t.rgb*light*warm,t.a*uFade);}`
 })
 const envelope=new T.Mesh(new T.PlaneGeometry(.40,.266),mat)
 envelope.position.set(0,-.62,0)
 envelope.renderOrder=15
 pivot.add(envelope)
 // the ribbons run from the lantern's rim down to the gold eyelets
 const ribbonMat=new T.LineBasicMaterial({color:new T.Color(1.,.72,.45),transparent:true,opacity:0})
 const ribbons=new T.LineSegments(new T.BufferGeometry().setFromPoints([new T.Vector3(-.14,0,0),new T.Vector3(-.152,-.497,0),new T.Vector3(.14,0,0),new T.Vector3(.152,-.497,0)]),ribbonMat)
 ribbons.renderOrder=15
 pivot.add(ribbons)
 return {
  target:{kind:'envelope',object:envelope,open},
  update(t,since,ignite){
   const show=ease((since-1)/3)          // nothing until the lantern is called back, then it fades in
   mat.uniforms.uFade.value=show;mat.uniforms.uGlow.value=ignite
   ribbonMat.opacity=show*.8
   envelope.rotation.z=Math.sin(t*1.1)*.025
  },
 }
}

// options: {gift, words, recipe, openLetter}. GIFT.LETTER and GIFT.BOTH hang the envelope, whose tap calls
// openLetter(); the bouquet (recipe) and the words are not hung yet, so other gifts hang nothing.
export function mountGift(pivot,{gift=null,openLetter=()=>{}}={}){
 const parts=[]
 if(gift===GIFT.LETTER||gift===GIFT.BOTH)parts.push(hangEnvelope(pivot,openLetter))
 const targets=parts.map(p=>p.target)
 return {
  // what a tap can reach: {kind, object, open()}
  targets:()=>targets,
  update(t,since,ignite){for(const p of parts)p.update(t,since,ignite)},
 }
}
