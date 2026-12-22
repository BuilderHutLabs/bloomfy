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
const petals=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78})
const stalks=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86})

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
 build(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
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
const [bark,sage,herb,calyx,ivory,cream,pollen]=palette([0x466039,0x7d9161,0x809047,0x758635,0xfffcf1,0xffefcf,0xc79738])
export function greenery(R,count,mesh,crowns){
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
   const axis=end.clone().sub(start).normalize()
   const x=axis.clone().cross(V(0,0,1)).normalize()
   const z=axis.clone().cross(x)
   const at=t=>start.clone().lerp(end,t).addScaledVector(bend,t*(1-t)*4)
   for(let j=0;j<=steps;j++){
     const t=j/steps,r=r0+(r1-r0)*t,p=at(t)
     const base=sprigs.next
     for(let i=0;i<5;i++){
       const a=i*tau/5
       sprigs.point(p.clone().addScaledVector(x,r*cos(a)).addScaledVector(z,r*sin(a)),color,.58+.42*t)
       const k=base+i,l=base+(i+1)%5
       if(j)sprigs.quad(k-5,l-5,l,k)
     }
   }
   return at
 }
 // Serrated rose leaflets, waxy oval eucalyptus and narrow paired spray leaves.
 function blade(kind,base,a,length,width,lift){
   const rows=[22,13,9][kind],cols=kind===2?4:8
   const color=greens[kind][Math.floor(rand()*4)]
   const roll=rand()*1.45-.72,bend=(rand()-.5)*.38,phase=rand()*tau
   const droop=length*(.13+.2*rand())
   const axis=radial(a,length,lift)
   const tip=base.clone().add(axis)
   if(crowns.some(c=>tip.distanceTo(c.center)<c.radius*.95))axis.y-=.3
   const lateral=radial(a+PI/2,1,0)
   const normal=axis.clone().cross(lateral).normalize()
   const bright=(.84+.32*rand())*exposure(base.clone().addScaledVector(axis,.6))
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
 // Lower the front collar where a full bloom leans over the paper.
 const lower=a=>count===3 ? .59*Math.max(0,cos(a))**3 : 0
 for(let i=0;i<18;i++){
   const a=tau*(i+.22)/18
   const top=radial(a,R*(.68+.09*sin(i*7)),.82-.58*cos(a)+.21*sin(i*4)-lower(a))
   const at=branch(radial(a,.41,-2.4),top,.037,.014,bark,radial(a+PI/2,.12,0))
   for(let j=0;j<3;j++)blade(0,at(.56+.22*j),a+[1.24,-1.21,.42][j],.7+.26*rand(),.32+.12*rand(),.58+.42*rand())
 }
 for(let i=0;i<19;i++){
   const a=tau*(i+.56)/19
   const tip=radial(a,R-.34-(i%2)*.98+.15*sin(i*7),1.36-.9*cos(a)-(i%2)*.5+.34*sin(i*2)-lower(a))
   const at=branch(radial(a,.48,-2.5),tip,.031,.011,sage,radial(a+PI,.16,.17))
   for(let j=0;j<3;j++){
     const p=at(.58+.18*j)
     for(const side of [-1,1]){
       const dir=a+side*(1.12+.32*rand())+.34*sin(j*3+i)
       blade(1,p,dir,.57+.22*rand(),.19+rand()*.1,.28+.36*rand())
     }
   }
   blade(1,tip,a+.51,.39,.17,.48)
 }
 // A bud has a green cup and folded ivory tips. Open flowers have two
 // staggered whorls, individually cupped petals and a warm central disc.
 function floret(p,direction,r,bud){
   const light=exposure(p)
   const axis=direction.normalize()
   const x=axis.clone().cross(V(0,0,1)).normalize()
   const y=axis.clone().cross(x)
   const phase=rand()*tau
   const local=(u,v,h)=>p.clone().addScaledVector(x,r*u).addScaledVector(y,r*v).addScaledVector(axis,r*h)
   const start=flowers.next
   flowers.point(local(0,0,-.09),calyx,.63)
   for(let j=0;j<5;j++){
     const a=phase+j*tau/5
     flowers.point(local(.42*cos(a),.42*sin(a),.32),calyx)
   }
   for(let j=0;j<5;j++)flowers.faces.push(start,start+1+(j+1)%5,start+1+j)
   for(let j=0;j<(bud?5:10);j++){
     const inner=j>=5,a=phase+j*tau/5+(inner ? .62 : 0)+.16*sin(j*8+phase)
     const spread=(bud ? .27:inner ? .64:1)*(.89+.22*rand())
     const height=(bud?1.32:inner ? .93:.56)+.24*rand()
     for(let row=0;row<3;row++){
       const t=row/2
       for(let col=0;col<=4;col++){
         const w=col*.5-1
         const len=.09+spread*t*(1-.27*w**4)+.14*sin(t*PI)
         const width=w*(.055+(.49*t+.24*sin(t*PI))*(bud ? .48:inner ? .8:1))
         const h=.16+height*t*(1-.13*w**4)+.075*w*w*t-.08*sin(PI*t)
         const k=flowers.next
         flowers.point(local(len*cos(a)-width*sin(a),len*sin(a)+width*cos(a),h),row?ivory:cream,light*(.43+.5*t))
         if(row&&col)flowers.quad(k-6,k-1,k,k-5)
       }
     }
   }
   if(!bud){
     const center=flowers.next
     flowers.point(local(0,0,.98),cream)
     for(let j=0;j<6;j++)flowers.point(local(.18*cos(j*tau/6),.18*sin(j*tau/6),.74),pollen)
     for(let j=0;j<6;j++)flowers.faces.push(center,center+1+j,center+1+(j+1)%6)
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
   const at=branch(base,tip,.025,.009,herb,radial(a+2.42,.26,.18),7)
   for(let j=0;j<4;j++){
     const p=at(.62+j*.115),s=j%2?1:-1
     const dir=a+s*(1.08+rand()*.45)
     for(const sign of [-1,1])blade(2,p,a+sign*1.35,.49-.063*j,.077-.01*j,.49-.07*j)
     const end=p.clone().add(radial(dir,.46-.07*j,.29+.16*rand()))
     const fork=branch(p,end,.012,.006,herb,radial(dir,.06,-.035),3)
     for(let k=0;k<3;k++){
       const q=fork(.52+.24*k)
       const toward=radial(dir+(k-1)*1.75,.13+.14*rand(),.13+.19*rand())
       const head=q.clone().add(toward)
       const bud=rand()<.22
       if(crowns.some(c=>head.distanceTo(c.center)<c.radius+.095))continue
       branch(q,head,.007,.004,sage,radial(dir,.024,-.016),2)
       floret(head,toward.addScaledVector(up,.04),bud ? .061:.092+.044*rand(),bud)
     }
   }
   floret(tip,radial(a,.4,.68),.075,true)
 }
 // Fill the low opening between the two front roses, behind the spray.
 if(count===7){
   for(const side of [-1,1]){
     const at=branch(V(.27*side,-2.8,.47),V(.18*side,1.53,2.29),.033,.012,bark,V(.14*side,.06,.18))
     for(let j=0;j<4;j++){
       const p=at(.62+j*.12)
       blade(0,p,side*(j%2?1.67:-1.17),.66,.33,.51)
       blade(1,p,side*.37,.51,.22,.33)
       if(j===3&&side===1){
         for(let k=0;k<4;k++){
           const tip=p.clone().add(V(side*(.135*cos(k*2)-.058),.07+.097*k,.23+.14*sin(k*2)))
           branch(p,tip,.011,.005,herb,V(.03*side,0,.03),3)
           floret(tip,V(.52*cos(k*2),.85,.67),k===3 ? .058 : .106,k===3)
         }
       }
     }
   }
 }
 mesh(sprigs.build(),stalks).name='Sprigs'
 mesh(blades.build(),leaves).name='Leaves'
 mesh(flowers.build(),petals).name='Gypsophila'
}
