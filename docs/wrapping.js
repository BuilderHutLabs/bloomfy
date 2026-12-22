import {aroundBouquet} from './letterplace.js'
// A shared folded cone. Vary the cut of each sheet along the cone, never
// the slope of the sheet independently of its neighbours.
const {sin,cos,PI}=Math,tau=2*PI
export function paperSheets(R,surface,polar,paper,gold){
 for(let layer=0;layer<3;layer++){
   const n=layer===1?6:5
   for(let j=0;j<n;j++){
     const phase=j*2.39+layer*1.72
     const sheet=(t,v)=>{
       const u=2*t-1
       const corner=.5-Math.abs(u-.065*sin(phase))
       const q=v*(1+.064*corner+.011*sin(phase)+.006*sin(4*PI*t))
       const a=tau*(j+.5)/n+layer*.57+u*(PI/n+.15)+.17*q
       const front=Math.max(0,cos(a))
       const height=4.61-1.1*cos(a)+(R-2.85)*1.12*front**3
       const fold=.08*sin(11*a-.8*q)+.047*cos(7*a+.5)+.034*sin(19*a+.6)
       // The left edge of each sheet lies outside its neighbour's right
       // edge, including the last-to-first overlap across the angle seam.
       const offset=layer-.20*u
       const radius=.465+.063*offset+(R-.78+.19*offset)*q**1.95
         +fold*(.19+q)
       const y=-4.42+height*q-offset*(.46-.11*front**4)*q**1.4+.30*corner*q**2
       return polar(a,radius,y)
     }
     surface(32,16,sheet,paper[layer])
     surface(32,1,(t,v)=>sheet(t,1+.005*v),gold)
   }
 }
}

export function ribbonTail(side,t,v,V){
 const w=v-.5,twist=.84*sin(t*6.2+side*.8)+side*.22
 const width=.36+.31*sin(PI*t*.75)
 const notch=t**14*(.25-.69*Math.abs(w)+side*.09*w)
 return V(side*(.075+(1.07+.15*side)*t+.19*sin(7*t)+w*width*cos(twist)),
   -4.45-t*(2.22+.25*side)+notch+.12*w*sin(6*t),
   1.02+.86*t+.23*sin(7*t+.4*side)+w*width*sin(twist)+.27*w*w)
}
// The tails are static. Project their vertices onto the card normal once
// per placement. Keeping every vertex behind the back also clears every face.
const tails=[]
for(const side of [-1,1])for(let i=0;i<=52;i++)for(let j=0;j<=16;j++){
 tails.push(ribbonTail(side,i/52,j/16,(x,y,z)=>({x,y,z})))
}
export function clearRibbon(card){
 const normal=card.position.clone().set(0,0,1).applyQuaternion(card.quaternion)
 let front=-Infinity
 for(const point of tails)front=Math.max(front,normal.dot(point))
 // Includes the envelope's half thickness (.0225) plus a small air gap.
 card.translateZ(Math.max(0,front+.055-normal.dot(card.position)))
}

export function envelopePose(card,angle){
 // Turn slightly towards the viewer without cutting into the paper at the sides.
 const [x,y,z]=aroundBouquet(angle+4,2.15,-6.25)
 const yaw=Math.atan2(x,z)
 card.position.set(x,y,z)
 card.rotation.set(-.3,yaw-Math.sign(yaw)*Math.min(Math.abs(yaw)/2,PI/9,PI-Math.abs(yaw)),0,'YXZ')
 clearRibbon(card)
}
