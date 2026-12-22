import {leafAngles,sprayAngles} from './spacing.js'
import * as T from './three.js'

const {sin,cos,PI}=Math,tau=2*PI
const V=(...a)=>new T.Vector3(...a)
const radial=(a,r,y)=>V(r*sin(a),y,r*cos(a))
const up=V(0,1,0)

// The leaf's UV axes run across the blade and from petiole to tip.
// The painted central vein follows the crease in the geometry.
function leafMaterial(){
 const tile=document.createElement('canvas')
 tile.width=256;tile.height=384
 const g=tile.getContext('2d')
 const wash=g.createLinearGradient(0,0,45,384)
 for(const [at,color] of [[0,'#616951'],[.32,'#a5ad8f'],[.75,'#d7dbc5'],[1,'#eee8c2']])wash.addColorStop(at,color)
 g.fillStyle=wash
 g.fillRect(0,0,256,384)
 let seed=279
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<5800;i++){
   const x=random()*256,y=random()*384,r=1+random()**6*16
   g.fillStyle=random()>.48?'#36432a12':'#fffad918'
   g.beginPath();g.ellipse(x,y,r,r*.75,0,0,tau);g.fill()
 }
 function vein(x,y,cx,cy,ex,ey,width,ink){
   g.beginPath()
   g.moveTo(x,y);g.quadraticCurveTo(cx,cy,ex,ey)
   g.lineWidth=width;g.strokeStyle=ink;g.stroke()
 }
 for(const s of [-1,1]){
   for(let j=0;j<10;j++){
     const y=8+j*36+random()*11
     const rise=(50+random()*25)*(1-y/470)
     const end=128+s*(113+random()*13)
     for(let k=1;k<7;k++){
       const t=k/8,x=128+(end-128)*t,base=y+rise*(.42*t+.58*t*t)
       vein(x,base,x+7*s,base+11,x+10*s,base+25,.95,'#fffada64')
       vein(x,base,x+11*s,base+1,x+20*s,base+4,.85,'#fffad958')
     }
     vein(128,y,128+62*s,y+rise*.21,end,y+rise,4,'#40502948')
     vein(128,y+1,128+62*s,y+rise*.21+1,end,y+rise+1,1.9,'#fcffceaa')
   }
   vein(128+s*119,0,128+s*125,240,128+s*119,384,2,'#f3fdc758')
 }
 g.fillStyle='#32452c38';g.fillRect(122,0,9,384)
 g.fillStyle='#f9ffc8ed'
 g.beginPath();g.moveTo(122,0);g.lineTo(134,0);g.lineTo(129,384);g.lineTo(127,384);g.fill()
 const map=new T.CanvasTexture(tile)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.64})
}
const leaves=leafMaterial()
// One shared petal surface for the whole bouquet, also embedded in the GLB.
function petalMaterial(){
 const tile=document.createElement('canvas')
 tile.width=tile.height=192
 const ctx=tile.getContext('2d')
 ctx.fillStyle='#fffefc'
 ctx.fillRect(0,0,192,192)
 for(let i=-21;i<=21;i++){
   const x=96+i*4.6
   ctx.beginPath()
   ctx.moveTo(96+i*2.7,0)
   ctx.bezierCurveTo(x+6*sin(i),52,x+4*cos(i*3),118,x,192)
   ctx.strokeStyle=i%4?'#976e6210':'#a9847624'
   ctx.lineWidth=i%4?.7:1.55
   ctx.stroke()
 }
 const map=new T.CanvasTexture(tile)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.72})
}
const petals=petalMaterial()
// Fine lengthwise fibres, shared by stems and sepals in the scene and GLB.
function stalkMaterial(){
 const tile=document.createElement('canvas')
 tile.width=tile.height=128
 const ctx=tile.getContext('2d')
 ctx.fillStyle='#fffef9'
 ctx.fillRect(0,0,128,128)
 for(let i=0;i<32;i++){
   const x=i*4+sin(i*13)
   ctx.beginPath()
   ctx.moveTo(x,0)
   ctx.quadraticCurveTo(x+2*sin(i*7),64,x+sin(i),128)
   ctx.strokeStyle=i%3?'#29380522':'#49662a49'
   ctx.lineWidth=i%3?.8:1.6
   ctx.stroke()
 }
 const map=new T.CanvasTexture(tile)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.76})
}
const stalks=stalkMaterial()

// Three shared buffers keep the fine details inexpensive to draw and export.
class PlantMesh{
 positions=[]
 colors=[]
 uv=[]
 faces=[]
 point(p,c,tint=1){
   this.positions.push(p.x,p.y,p.z)
   this.colors.push(c.r*tint,c.g*tint,c.b*tint)
 }
 quad(a,b,c,d){this.faces.push(a,b,c,a,c,d)}
 get next(){return this.positions.length/3}
 build(compact=false){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   // Stems and small petals need only eight bits per tint and UV component.
   const attribute=(values,n)=>compact
     ? new T.BufferAttribute(Uint8Array.from(values,v=>Math.round(255*Math.min(1,v))),n,true)
     : new T.Float32BufferAttribute(values,n)
   g.setAttribute('color',attribute(this.colors,3))
   if(this.uv.length)g.setAttribute('uv',attribute(this.uv,2))
   g.setIndex(this.faces)
   g.computeVertexNormals()
   return g
 }
}
const palette=colors=>colors.map(hex=>new T.Color(hex))
const greens=[
 palette([0x397040,0x446a32,0x2d6038,0x416038]),
 palette([0x73957d,0x749581,0x5c866f,0x87a17d]),
 palette([0x738b42,0x769958,0x5e803a,0x839951])
]
const [bark,sage,herb,calyx,ivory,cream,pollen]=palette([0x466039,0x7d9161,0x809047,0x81994e,0xfffcf1,0xffefcf,0xc79738])
export function greenery(R,count,mesh,crowns,fit){
 const pending=[]
 const blades=new PlantMesh(),sprigs=new PlantMesh(),flowers=new PlantMesh()
 // Approximate the fraction of sky blocked by nearby flower heads.
 // Sample once per leaf or floret instead of evaluating it every frame.
 function exposure(p){
   let cover=0
   for(const {center,radius} of crowns){
     const u=Math.max(0,center.y-p.y)
     const r2=radius*radius
     const d2=p.distanceToSquared(center)+r2
     cover+=u*r2/(d2*Math.sqrt(d2))
   }
   return .55+.57/(1+cover)
 }
 // Stable variations: a gift keeps its composition across redraws and devices.
 let seed=875+count
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function branch(start,end,r0,r1,color,bend,steps=4){
   const first=sprigs.next
   const delta=end.clone().sub(start)
   const normal=delta.clone().cross(bend).normalize()
   const at=t=>start.clone().lerp(end,t).addScaledVector(bend,t*(1-t)*4)
   const sides=8
   const rings=steps+3
   for(let j=0;j<=rings;j++){
     const t=j/rings,p=at(t)
     // Keep every cross section perpendicular to the local tangent.
     const tangent=delta.clone().addScaledVector(bend,4-8*t).normalize()
     const across=tangent.cross(normal)
     const radius=(r0+(r1-r0)*t)*(1+.17*(1-t)**10+.23*t**9)
     const base=sprigs.next
     for(let i=0;i<sides;i++){
       const a=i*tau/sides
       const q=p.clone().addScaledVector(normal,radius*cos(a)).addScaledVector(across,radius*sin(a))
       sprigs.point(q,color,(.68+.36*t)*(1+.095*cos(3*a+.6*t)))
       sprigs.uv.push(.5+.5*cos(a),t)
       const k=base+i,l=base+(i+1)%sides
       if(j)sprigs.quad(k-sides,l-sides,l,k)
     }
   }
   at.tangent=delta.addScaledVector(bend,-4).normalize()
   at.first=first
   at.radius=1.23*r1
   return at
 }
 // Serrated rose leaflets, waxy oval eucalyptus and narrow paired spray leaves.
 function blade(kind,at,anchor,a,length,width,lift){
   const color=greens[kind][Math.floor(rand()*4)]
   const roll=rand()*1.45-.72,bend=(rand()-.5)*.38,phase=rand()*tau
   const droop=length*(.13+.2*rand())
   const tint=.84+.32*rand()
   pending.push((target,turn=0,tilt=0,twist=0,slide=0)=>{
     // Move a crowded leaf along its own stem without detaching its base.
     const base=at(Math.min(1,anchor+slide))
     drawBlade(target,kind,base,a+turn,length,width,lift+tilt*length,color,roll+twist,bend,phase,droop,tint)
   })
 }
 function drawBlade(blades,kind,base,a,length,width,lift,color,roll,bend,phase,droop,tint){
   const rows=[22,13,9][kind],cols=kind===2?4:8
   const axis=radial(a,length,lift)
   const lateral=radial(a+PI/2,1,0)
   const normal=axis.clone().cross(lateral).normalize()
   const bright=tint*exposure(base.clone().addScaledVector(axis,.6))
   for(let i=0;i<=rows;i++){
     const t=kind===1 ? .5-.5*cos(PI*i/rows) : i/rows
     const arch=Math.max(0,sin(PI*t))
     const p=base.clone().addScaledVector(axis,t).addScaledVector(lateral,bend*arch*length)
       .addScaledVector(up,droop*(.62*sin(t*PI)-t*t))
     const twist=roll*(.3+t)+.17*sin(t*5+phase)
     const edge=kind===0?(i%2 ? .91:1):1
     const radius=width*(.013+arch**[.74,.56,.91][kind]*edge)*(kind===1 ? .79+.42*t:1)
     for(let j=0;j<=cols;j++){
       const v=j/cols,u=2*v-1
       const ripple=.045*sin(t*16+phase+u)*u*u
       const fold=.17*Math.abs(u)-.068*u*u+.035*sin(14*t+phase)*Math.abs(u)
       const q=p.clone().addScaledVector(lateral,u*radius*cos(twist))
         .addScaledVector(normal,radius*(u*sin(twist)+fold+ripple))
       const k=blades.next
       blades.point(q,color,bright*(1+.08*u+.07*cos(t*6+phase)))
       blades.uv.push(v,t)
       if(i&&j)blades.quad(k-cols-2,k-1,k,k-cols-1)
     }
   }
 }
 // Pull crowded stems down and inward beneath the lowered flower heads.
 // The falloff leaves the taller sprays in the gaps between roses intact.
 function settle(tip,outer=false){
   let depth=0
   for(const c of crowns){
     const x=tip.x-c.center.x,z=tip.z-c.center.z
     const weight=T.MathUtils.smoothstep(Math.hypot(x,z)/c.radius,.95,1.68)
     depth=Math.max(depth,c.drop*(1-weight))
   }
   const shift=V(-tip.x,0,-tip.z).normalize().multiplyScalar((outer ? .88 : .25)*depth)
   shift.y=-(outer ? .94 : .62)*depth
   return shift
 }
 // Lower the front collar where a full bloom leans over the paper.
 const lower=a=>count===3 ? .59*Math.max(0,cos(a))**3 : 0
 for(let i=0;i<18;i++){
   const a=tau*(i+.22)/18
   const top=radial(a,R*(.68+.09*sin(i*7)),.82-.58*cos(a)+.21*sin(i*4)-lower(a))
   top.add(settle(top))
   const at=branch(radial(a,.41,-2.4),top,.037,.014,bark,radial(a+PI/2,.12,0))
   for(let j=0;j<3;j++)blade(0,at,.56+.22*j,a+[1.24,-1.21,.42][j],.7+.26*rand(),.32+.12*rand(),.58+.42*rand())
 }
 for(let i=0;i<19;i++){
   const a=tau*(i+.56)/19
   // Keep the front eucalyptus inside the tall fold of the large wrapper.
   const inset=count===12&&i===18 ? .49 : 0
   const tip=radial(a,R-.34-inset-(i%2)*.98+.15*sin(i*7),1.36-.9*cos(a)-(i%2)*.5+.34*sin(i*2)-lower(a))
   if(!inset)tip.add(settle(tip,i%2===0))
   const at=branch(radial(a,.48,-2.5),tip,.031,.011,sage,radial(a+PI,.16,.17))
   for(let j=0;j<3;j++){
     for(const side of [-1,1]){
       const dir=a+side*(1.12+.32*rand())+.34*sin(j*3+i)
       blade(1,at,.58+.18*j+side*.009,dir,.57+.22*rand(),.19+rand()*.1,.28+.36*rand())
     }
   }
   blade(1,at,1,a+.51,.39,.17,.48)
 }
 // Preserve the original draws from rand() so added folds and stamens
 // cannot move later branches in a previously shared arrangement.
 let flowerIndex=0
 function floret(p,direction,r,bud,stem,pivot=p){
   const start=flowers.next,firstFace=flowers.faces.length
   const firstStem=pivot===p?sprigs.next:stem.first
   bloom(p,direction,r,bud,stem)
   const index=flowerIndex++
   const angles=fit?fit.spray(flowers,firstFace,pivot,index):sprayAngles[count][index]
   if(!angles)return
   // Bend the complete twig at its fork so the calyx stays attached.
   const rotation=new T.Euler(...angles),v=V()
   for(const [plant,first] of [[sprigs,firstStem],[flowers,start]]){
     for(let i=first*3;i<plant.positions.length;i+=3){
       v.fromArray(plant.positions,i).sub(pivot).applyEuler(rotation).add(pivot).toArray(plant.positions,i)
     }
   }
 }
 function bloom(p,direction,r,bud,stem){
   const light=exposure(p)
   const axis=direction.normalize()
   const x=axis.clone().cross(V(0,0,1)).normalize()
   const y=axis.clone().cross(x)
   const phase=rand()*tau
   function point(a,rho,offset,h,color,tint,u=.5,v=.5){
     const u1=r*(rho*cos(a)-offset*sin(a)),v1=r*(rho*sin(a)+offset*cos(a))
     const pos=p.clone().addScaledVector(x,u1).addScaledVector(y,v1).addScaledVector(axis,r*h)
     flowers.point(pos,color,light*tint)
     flowers.uv.push(u,v)
   }
   // Five fused sepals taper into separate tips below the corolla.
   // Their shared base wraps around the end of the pedicel.
   const joint=new T.Quaternion().setFromUnitVectors(axis,stem.tangent)
   const neck=stem.radius/r
   function sepal(a,rho,h,u,v,tint){
     const offset=axis.clone().multiplyScalar(r*h)
       .addScaledVector(x,r*rho*cos(a)).addScaledVector(y,r*rho*sin(a))
     if(h<0)offset.applyQuaternion(joint)
     sprigs.point(offset.add(p),calyx,tint*light)
     sprigs.uv.push(u,v)
   }
   const cup=sprigs.next
   const profile=[[neck*.78,-.19],[neck+.055,-.085],[.225,.025],[.29,.135]]
   for(let row=0;row<profile.length;row++){
     const [radius,h]=profile[row]
     for(let i=0;i<20;i++){
       const a=phase+i*tau/20
       const rib=cos(5*(a-phase))
       const k=cup+20*row+i,l=cup+20*row+(i+1)%20
       sepal(a,radius*(1+.075*rib),h,.5+.5*rib,row*.14,.78+.032*row+.12*rib)
       if(row)sprigs.quad(k-20,l-20,l,k)
     }
   }
   for(let j=0;j<5;j++){
     const angle=phase+j*tau/5
     const length=(bud ? .44:.25)+.052*sin(angle*3)
     for(let row=1;row<=3;row++){
       const t=row/3
       for(let col=0;col<=4;col++){
         const w=col*.5-1
         const a=angle+PI/5*w*(1-.96*t**1.55)+.095*t*sin(angle)
         const radius=.29+(bud? .112:.225)*t+.038*sin(PI*t)+.024*(1-w*w)
         const k=sprigs.next
         sepal(a,radius,.135+length*t-.035*w*w*t,1-Math.abs(w),.42+.58*t,
           .79+.14*t+.32*(1-Math.abs(w))+.06*sin(angle))
         if(col){
           const prev=i=>row===1?cup+20*(profile.length-1)+(4*j+i+18)%20:k-5-col+i
           sprigs.quad(prev(col-1),prev(col),k,k-1)
         }
       }
     }
   }
   const opening=.5+.5*sin(phase*3)
   for(let j=0;j<(bud?5:14);j++){
     const inner=j>=5,heart=j>=10
     const a=phase+(heart?(j-10)*tau/4+.28:j*tau/5+(inner ? .62:0))+.14*sin(j*8+phase)
     const spread=(bud ? .015:heart ? .34:inner ? .64:1)*(heart?1:.9+.2*rand())
     const height=(bud?1.15:heart ? .92:inner ? .63:.36)+(heart ? .13*cos(j+phase):.18*rand())+.2*opening
     // Double the sampling at the rim, where the outline is most visible.
     const rows=4,baseCols=bud?2:inner?3:4
     const twist=.17*sin(a*3+j)
     for(let row=0;row<=rows;row++){
       const cols=baseCols*(row<2?1:row<4?2:4)
       const t=row/rows,arch=sin(PI*t),lip=t**4
       for(let col=0;col<=cols;col++){
         const w=2*col/cols-1
         const fold=sin(8*w+j*2+phase)+.44*sin(13*w-phase)
         const notch=bud?0:.095*Math.exp(-32*w*w)
         const reach=t-lip*(.38*w**4+notch+.029*fold)
         const len=.054+spread*reach+(bud ? .33:.08)*arch+(inner&&!bud ? .1*arch:0)
         const width=w*(.061+.52*t+.235*arch)*(bud ? .55:heart ? .49:inner ? .8:1)
         const h=.14+height*reach+.13*arch+.13*w*w*t+twist*w*t+.059*fold*t*t
         const tint=.34+.61*t+.059*fold*t+(inner?-.035:0)
         const k=flowers.next
         point(a+twist*t,len,width,h,row<2?cream:ivory,tint,col/cols,t)
         if(!row||!col)continue
         if(row===2||row===4){
           if(col%2)continue
           const prev=k-col-cols/2-1+col/2
           flowers.faces.push(prev-1,k-2,k-1, prev-1,k-1,prev, prev,k-1,k)
         }else flowers.quad(k-cols-2,k-1,k,k-cols-1)
       }
     }
   }
   if(bud)return
   // A small receptacle closes the throat. Each filament ends in a pollen sac.
   const center=flowers.next
   point(0,0,0,.68,cream,.72)
   for(let j=0;j<8;j++)point(j*tau/8,.29,0,.42,cream,.48)
   for(let j=0;j<8;j++)flowers.faces.push(center,center+1+j,center+1+(j+1)%8)
   for(let j=0;j<7;j++){
     const a=phase+j*tau/7,tip=.94+.09*sin(3*j+phase)
     const dist=.14+.052*cos(2*j+phase)
     const start=flowers.next
     for(let k=0;k<4;k++){
       const radius=[.014,.011,.036,.03][k]
       for(let l=0;l<5;l++){
         const theta=l*tau/5
         point(a,(k?dist:.07)+radius*cos(theta),1.25*radius*sin(theta),
           k?tip+(k-2)*.032:.54,k<2?cream:pollen,k===3?1:.78)
         if(k){
           const n=start+(k-1)*5+l,m=start+(k-1)*5+(l+1)%5
           flowers.quad(n,m,m+5,n+5)
         }
       }
     }
     point(a,dist,0,tip+.048,pollen,1.08)
     for(let k=0;k<5;k++)flowers.faces.push(start+15+k,start+15+(k+1)%5,start+20)
   }
 }
 const sprays=count===3?10:count===7?13:16
 for(let i=0;i<sprays;i++){
   const a=tau*(i+.22)/sprays+.045*sin(i*4)
   if(count===3&&cos(a)>.74)continue
   const tip=radial(a,R-.2-.28*(i%2),1.69-1.28*cos(a)+.32*sin(i*5))
   const base=radial(a,R*.22,-2.36)
   // Shorten individual sprays that would emerge through a rose.
   for(let j=0;j<7&&crowns.some(c=>tip.distanceTo(c.center)<c.radius+.13);j++)tip.lerp(base,.075)
   const shift=settle(tip,true)
   tip.add(shift)
   base.add(shift)
   const at=branch(base,tip,.025,.009,herb,radial(a+2.42,.26,.18),7)
   for(let j=0;j<4;j++){
     const p=at(.62+j*.115),s=j%2?1:-1
     const dir=a+s*(1.08+rand()*.45)
     for(const sign of [-1,1])blade(2,at,.62+j*.115+sign*.009,a+sign*1.35,.49-.063*j,.077-.01*j,.49-.07*j)
     const end=p.clone().add(radial(dir,.46-.07*j,.29+.16*rand()))
     const fork=branch(p,end,.012,.006,herb,radial(dir,.06,-.035),3)
     for(let k=0;k<3;k++){
       const q=fork(.52+.24*k)
       const toward=radial(dir+(k-1)*1.75,.13+.14*rand(),.13+.19*rand())
       const head=q.clone().add(toward)
       const bud=rand()<.22
       // Test the original anchor to preserve floret counts and random draws.
       const anchor=head.clone().sub(shift)
       if(crowns.some(c=>anchor.distanceTo(c.center)<c.radius+.095))continue
       const stem=branch(q,head,.007,.004,sage,radial(dir,.024,-.016),2)
       floret(head,toward.addScaledVector(up,.04),bud ? .061:.092+.044*rand(),bud,stem,q)
     }
   }
   floret(tip,radial(a,.4,.68),.075,true,at)
 }
 // Fill the low opening between the two front roses, behind the spray.
 if(count===7){
   for(const side of [-1,1]){
     const at=branch(V(.27*side,-2.8,.47),V(.18*side,1.53,2.29),.033,.012,bark,V(.14*side,.06,.18))
     for(let j=0;j<4;j++){
       const p=at(.62+j*.12)
       blade(0,at,.62+j*.12,side*(j%2?1.67:-1.17),.66,.33,.51)
       blade(1,at,.62+j*.12,side*.37,.51,.22,.33)
       if(j===3&&side===1){
         for(let k=0;k<4;k++){
           const tip=p.clone().add(V(side*(.135*cos(k*2)-.058),.07+.097*k,.23+.14*sin(k*2)))
           const stem=branch(p,tip,.011,.005,herb,V(.03*side,0,.03),3)
           floret(tip,V(.52*cos(k*2),.85,.67),k===3 ? .058 : .106,k===3,stem,p)
         }
       }
     }
   }
 }
 // The layout is fixed per size. Only the offline fitter tries alternative
 // directions; mobile clients build each blade once at the saved angle.
 if(fit)fit.flowers(flowers.build(true))
 pending.forEach((draw,i)=>{
   const angles=fit?fit.leaf(params=>{
     const sample=new PlantMesh()
     draw(sample,...params)
     return sample.build()
   }):leafAngles[count][i]
   draw(blades,...(angles||[]))
 })
 mesh(sprigs.build(true),stalks).name='Sprigs'
 mesh(blades.build(),leaves).name='Leaves'
 mesh(flowers.build(true),petals).name='Gypsophila'
}
