// The letter as an object in the scene: a sealed envelope, a florist's tag
// or a folded note. Faces are painted on canvases so they also show in
// portraits and films rendered from the same scene.
const SPIRAL=new Path2D('M24 21.5a2.5 2.5 0 1 1-2.5 2.5a5 5 0 0 1 5-5a7.5 7.5 0 0 1 7.5 7.5a10 10 0 0 1-10 10a12.5 12.5 0 0 1-12.5-12.5')
// Same stock as the DOM envelope for each letter paper (see #envelope in bloomfy.css).
export const STOCK=[
 {stock:'#f6e8d0',fold:'#dec8a8',lining:'#c2a47e'},
 {stock:'#efd4a3',fold:'#cb9863',lining:'#966038'},
 {stock:'#f6d8d1',fold:'#dfafa2',lining:'#b47c72'},
 {stock:'#e2e8d6',fold:'#b9c3aa',lining:'#899779'}
]
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function grain(g,w,h,alpha){
 let seed=97
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<w*h/90;i++){
   g.fillStyle='rgba(80,48,30,'+rand()*alpha+')'
   g.fillRect(rand()*w,rand()*h,1+rand()*3,1)
 }
}
export function paintSeal(g,x,y,r,initials){
 g.save()
 g.translate(x,y)
 g.shadowColor='#3a0c1599';g.shadowBlur=r*.35;g.shadowOffsetY=r*.12
 const wax=g.createRadialGradient(-r*.3,-r*.35,0,0,0,r)
 wax.addColorStop(0,'#bb4351');wax.addColorStop(.52,'#86192d');wax.addColorStop(.67,'#541022');wax.addColorStop(.78,'#9c2735');wax.addColorStop(1,'#4b0d1e')
 g.fillStyle=wax
 g.beginPath()
 for(let i=0;i<=40;i++){
   const a=i/40*Math.PI*2,k=1+.05*Math.sin(a*5)+.03*Math.cos(a*9)
   g.lineTo(Math.cos(a)*r*k,Math.sin(a)*r*k)
 }
 g.fill()
 g.shadowColor='transparent'
 g.strokeStyle='#ffac8380';g.lineWidth=r*.05
 g.beginPath();g.arc(0,0,r*.78,0,Math.PI*2);g.stroke()
 g.fillStyle=g.strokeStyle='#ffdfa3'
 if(initials){
   g.font='italic 600 '+Math.round(r*(initials.length>1?.72:.9))+'px Fraunces,Georgia,serif'
   g.textAlign='center';g.textBaseline='middle'
   g.fillText(initials,0,r*.04)
 }else{
   g.translate(-r*.62,-r*.62)
   g.scale(r*1.24/48,r*1.24/48)
   g.lineWidth=3.4;g.lineCap='round'
   g.stroke(SPIRAL)
 }
 g.restore()
}
function label(g,text,x,y,size,color,max){
 g.save()
 g.font='600 '+size+'px Caveat,cursive'
 g.fillStyle=color
 g.textBaseline='alphabetic'
 const w=g.measureText(text).width
 if(w>max){g.translate(x,y);g.scale(max/w,1);g.fillText(text,0,0)}
 else g.fillText(text,x,y)
 g.restore()
}
function envelopeFace(text,initials,paper){
 const {stock,fold,lining}=STOCK[paper]||STOCK[0]
 const c=canvas(1024,652),g=c.getContext('2d'),w=c.width,h=c.height
 const body=g.createLinearGradient(0,0,w,h)
 body.addColorStop(0,stock);body.addColorStop(.53,fold);body.addColorStop(1,stock)
 g.fillStyle=body;g.fillRect(0,0,w,h)
 // The lower pocket, folded up from the bottom edge.
 g.fillStyle=fold
 g.beginPath();g.moveTo(0,h);g.lineTo(w/2,h*.4);g.lineTo(w,h);g.fill()
 g.strokeStyle='#56230f33';g.lineWidth=3
 g.beginPath();g.moveTo(0,h);g.lineTo(w/2,h*.4);g.lineTo(w,h);g.stroke()
 // The closed flap with its gilded edge.
 const flap=g.createLinearGradient(0,0,0,h*.6)
 flap.addColorStop(0,stock);flap.addColorStop(1,fold)
 g.fillStyle=flap
 g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w/2,h*.6);g.closePath();g.fill()
 const gilt=g.createLinearGradient(0,0,w,0)
 for(const [at,col] of [[0,'#9a5c2f'],[.24,'#f6d697'],[.48,'#af743f'],[.75,'#ffe4a8'],[1,'#9f6431']])gilt.addColorStop(at,col)
 g.strokeStyle=gilt;g.lineWidth=7
 g.beginPath();g.moveTo(6,4);g.lineTo(w/2,h*.6);g.lineTo(w-6,4);g.stroke()
 grain(g,w,h,.08)
 g.strokeStyle=lining+'55';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6)
 if(text)label(g,text,w*.07,h*.9,150,'#7A1F35',w*.52)
 paintSeal(g,w/2,h*.6,h*.15,initials)
 return c
}
function tagFace(text){
 const c=canvas(768,480),g=c.getContext('2d'),w=c.width,h=c.height
 g.fillStyle='#FFFCF7';g.fillRect(0,0,w,h)
 grain(g,w,h,.05)
 g.fillStyle='#EDE3D6';g.beginPath();g.arc(w*.1,h/2,h*.07,0,Math.PI*2);g.fill()
 g.strokeStyle='#C9A86A';g.lineWidth=4;g.strokeRect(w*.2,h*.12,w*.74,h*.76)
 if(text)label(g,text,w*.25,h*.6,150,'#7A1F35',w*.66)
 g.fillStyle='#E4D6C6';g.fillRect(w*.26,h*.7,w*.34,6)
 return c
}
function noteFace(text,initials){
 const c=canvas(1024,672),g=c.getContext('2d'),w=c.width,h=c.height
 const sheet=g.createLinearGradient(0,0,0,h)
 sheet.addColorStop(0,'#FBF4EA');sheet.addColorStop(.494,'#F3E8D9');sheet.addColorStop(.5,'#E3D3BF');sheet.addColorStop(.506,'#F8EEE2');sheet.addColorStop(1,'#F4EADC')
 g.fillStyle=sheet;g.fillRect(0,0,w,h)
 grain(g,w,h,.05)
 g.strokeStyle='#E8D3C9';g.lineWidth=4;g.strokeRect(24,24,w-48,h-48)
 if(text)label(g,text,w*.08,h*.2,104,'#7A1F35',w*.55)
 paintSeal(g,w/2,h/2,h*.15,initials)
 return c
}

// Card sizes in scene units: width, height.
export const SIZE={envelope:[2.9,1.84],tag:[2.0,1.25],note:[3.6,2.35]}
export function createLetterObjects(T){
 const plain=color=>new T.MeshStandardMaterial({color,roughness:.82})
 // Start each face at its final size: WebGL keeps the first allocation.
 const faced=(w,h)=>{
   const map=new T.CanvasTexture(canvas(w,h))
   map.colorSpace=T.SRGBColorSpace
   map.anisotropy=4
   return new T.MeshStandardMaterial({map,roughness:.78})
 }
 function card(w,h,d,face,edge,back){
   // BoxGeometry faces: +x,-x,+y,-y,+z (front),-z (back).
   const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),[edge,edge,edge,edge,face,back])
   mesh.castShadow=mesh.receiveShadow=true
   mesh.userData.letter=true
   return mesh
 }
 const envFace=faced(1024,652),tagMat=faced(768,480),noteMat=faced(1024,672)
 const envEdge=plain(0xdec8a8),paperEdge=plain(0xf3eadf)
 const envelope=new T.Group()
 envelope.add(card(...SIZE.envelope,.045,envFace,envEdge,envEdge))
 const tag=new T.Group()
 const tagCard=card(...SIZE.tag,.025,tagMat,paperEdge,paperEdge)
 const thread=new T.Mesh(new T.CylinderGeometry(.008,.008,1,5),new T.MeshStandardMaterial({color:0xa8834f,roughness:.6}))
 thread.userData.letter=true
 tag.add(tagCard,thread)
 const note=new T.Group()
 note.add(card(...SIZE.note,.04,noteMat,paperEdge,paperEdge))
 for(const o of [envelope,tag,note])o.visible=false
 function setFace(mat,source){
   mat.map.image=source
   mat.map.needsUpdate=true
 }
 return {
   envelope,tag,tagCard,thread,note,
   async paint(text,initials,paper){
     try{await document.fonts.load('600 60px Caveat')}catch{}
     setFace(envFace,envelopeFace(text,initials,paper))
     setFace(tagMat,tagFace(text))
     setFace(noteMat,noteFace(text,initials))
     envEdge.color.set(STOCK[paper]?.fold||STOCK[0].fold)
   }
 }
}
