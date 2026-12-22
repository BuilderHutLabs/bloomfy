import {Vector3} from './three.js'

const V=(...args)=>new Vector3(...args)
const {sin,cos,PI}=Math,tau=2*PI,up=V(0,1,0)
const polar=(a,r,y)=>V(r*sin(a),y,r*cos(a))
const offsets={
 7:[[0,.49,.35],[0,0,0],[.15,0,0],[.38,.05,-.55],[-.16,-.02,-.52],[-.16,0,.12]],
 12:[[.15,.54,.08],[0,.28,.05],[-.22,.72,-.18],[.22,0,.31],[0,0,0],[.27,-.11,.22],[.18,.27,-.68],[-.36,-.09,-.36],[-.38,-.16,-.63],[-.39,-.15,.05],[0,0,0],[-.14,0,.22]]
}
// Seat the heads below the spray tips, allowing extra clearance at the front rim.
const drop={
 3:[.32,.49,.59],
 7:[.6,.47,.47,.57,.58,.5,.61],
 12:[.6,.6,.62,0,.36,.4,.53,.52,.56,.62,.4,.29]
}
export const bouquetRadius=count=>({3:2.88,7:3.57,12:4.22}[count])
export function arrangeRoses(count,heads,add){
 const R=bouquetRadius(count)
 const crowns=[]
 function flower(type,a,r,y,scale,twist){
   const o=heads.getObjectByName(type).clone()
   const p=polar(a,r,y)
   o.position.copy(p)
   const shrink=count===12 ? .96 : count===7 ? .98 : 1
   o.scale.set(scale*(1+.045*sin(twist*3)),scale,scale*(1-.04*sin(twist*3))).multiplyScalar(shrink)
   o.quaternion.setFromUnitVectors(up,polar(a,r*.16,1).normalize())
   o.rotateOnWorldAxis(V(1,0,0),.41-.19*cos(a)+.075*sin(twist*5))
   o.rotateOnWorldAxis(V(0,0,1),.09*cos(twist*3))
   o.rotateY(twist)
   // Reserve space around the petals before placing the sprays.
   const radius={Bud:.77,Half:1.04,Open:1.44}[type]*scale
   const center=V(0,1.12*scale,0).applyQuaternion(o.quaternion).add(p)
   const index=crowns.length
   crowns.push({center,radius,drop:drop[count][index]})
   // Keep the original spray anchors and seed sequence when spacing roses.
   const shift=offsets[count]?.[index]
   if(shift)o.position.add(V(...shift))
   o.position.y-=drop[count][index]
   add(o,polar(a,.07,-4.58),o.position.clone().add(V(0,.13,0)))
 }
 if(count===3){
   flower('Open',0,1.12,.54,.91,.2)
   flower('Half',-2.12,1.76,1.16,1.04,-.2)
   flower('Bud',2.08,1.93,1.58,1.22,.7)
 }else{
   if(count===7)flower('Open',0,0,1.36,.89,1)
   else for(let j=0;j<3;j++)flower(j===1?'Half':'Open',j*tau/3+.12,1.39,1.24+.12*j,.77,j)
   const n=count===7?6:9
   for(let j=0;j<n;j++){
     const a=tau*(j+.43)/n+.058*sin(j*4.3)+(count===7?.24:0)
     flower(['Half','Bud','Half','Open','Bud','Half','Bud','Half','Bud'][j],a,R-1.23+.14*cos(j*2.7),1.24-.67*cos(a)+.24*sin(j*4),(1.04+.05*sin(j*3.4))*(count===12?.93:1),j*1.97)
   }
 }
 return crowns
}
