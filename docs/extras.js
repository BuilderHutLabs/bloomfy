import {icon} from './icons.js'
const $=s=>document.querySelector(s)
const pad=$('#pad')
let strokes=[],photo=null,sprig=0,initials=''
const letter=/^[A-ZĄĆĘŁŃÓŚŹŻ]{0,2}$/
export const extras={
 get photo(){return photo},
 get signed(){return strokes.length>0},
 serialize(){
   if(!photo&&!strokes.length&&!sprig&&!initials)return ''
   const packed=strokes.map(line=>btoa(String.fromCharCode(...line))).join('-')
   return [sprig,initials,packed,photo?.src.split(',')[1]||'',photo?.src.startsWith('data:image/webp')?'w':'j'].join('.')
 },
 async restore(data){
   const [flowers,seal,packed,picture,format,...rest]=data.split('.')
   if(rest.length||!['w','j'].includes(format)||!['0','1','2'].includes(flowers)||!letter.test(seal)||packed.length>16000||picture.length>60000)throw Error()
   const paths=packed?packed.split('-').map(s=>Array.from(atob(s),x=>x.charCodeAt(0))):[]
   if(paths.some(p=>!p.length||p.length%2))throw Error()
   const image=picture?await decode('data:image/'+(format==='w'?'webp':'jpeg')+';base64,'+picture):null
   if(image&&(image.width>480||image.height>480))throw Error()
   photo=image;strokes=paths;sprig=Number(flowers);initials=seal
   stamp()
 }
}
export function paintSeal(el,text){
 if(!el)return
 if(text)el.textContent=text
 else el.innerHTML=icon('spiral')
}
function stamp(){
 paintSeal($('#envelope .seal'),initials)
 paintSeal($('#sealPreview'),initials)
 document.querySelectorAll('#sprig button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sprig)))
 const badge=$('#extrasBadge')
 if(badge){
   const used=[photo,sprig,initials,strokes.length].filter(Boolean).length
   badge.textContent=used
   badge.hidden=!used
 }
 if($('#longLink'))$('#longLink').hidden=!photo&&!strokes.length
}
async function decode(src){
 const image=new Image()
 image.src=src
 await image.decode()
 return image
}
export function signature(g,x,y,w,color){
 g.save();g.translate(x,y);g.scale(w/255,w/255*200/640)
 g.strokeStyle=color;g.lineJoin=g.lineCap='round'
 for(const points of strokes){
   g.lineWidth=1.65
   for(let i=0;i<points.length;i+=2){
     const x1=points[i],y1=points[i+1],x0=i?points[i-2]:x1-.2,y0=i?points[i-1]:y1
     g.lineWidth=Math.max(1.05,2.4-Math.hypot(x1-x0,y1-y0)*.05)
     g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()
   }
 }
 g.restore()
}
export function showAttachments(ink){
 const memory=$('#memory')
 memory.hidden=!photo
 if(photo)memory.src=photo.src
 const sign=$('#autograph')
 sign.hidden=!strokes.length
 const g=sign.getContext('2d')
 g.clearRect(0,0,640,200)
 signature(g,0,0,640,ink)
}
export function bindExtras(refresh){
 let pen=null,version=0
 stamp()
 const g=pad.getContext('2d')
 function redraw(){
   g.clearRect(0,0,640,200)
   signature(g,0,0,640,'#302c32')
   $('#undo').disabled=$('#clear').disabled=!strokes.length
 }
 function changed(){stamp();redraw();refresh()}
 function point(e){
   if(pen!==e.pointerId)return
   const box=pad.getBoundingClientRect()
   const scale=n=>Math.round(Math.min(1,Math.max(0,n))*255)
   const x=scale((e.clientX-box.left)/box.width),y=scale((e.clientY-box.top)/box.height)
   const p=strokes.at(-1)
   if(p.length&&Math.hypot(x-p.at(-2),y-p.at(-1))<2)return
   if(strokes.reduce((n,line)=>n+line.length,0)>=9600)return
   p.push(x,y);redraw()
 }
 pad.onpointerdown=e=>{
   if(pen!==null||strokes.length>=100||strokes.reduce((n,line)=>n+line.length,0)>=9600)return
   pen=e.pointerId;pad.setPointerCapture(pen);strokes.push([]);point(e)
 }
 pad.onpointermove=point
 pad.onlostpointercapture=e=>{if(pen===e.pointerId){pen=null;changed()}}
 $('#undo').onclick=()=>{strokes.pop();changed()}
 $('#clear').onclick=()=>{strokes=[];changed()}
 document.querySelectorAll('#sprig button').forEach((b,i)=>b.onclick=()=>{sprig=i;changed()})
 $('#initials').oninput=e=>{
   initials=e.target.value.toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g,'').slice(0,2)
   e.target.value=initials;changed()
 }
 const file=$('#photo'),info=$('#photoInfo'),remove=$('#removePhoto'),next=$('[data-go=preview]')
 remove.onclick=()=>{version++;photo=null;file.value='';remove.hidden=true;next.disabled=false;info.textContent='Zdjęcie usunięte.';changed()}
 file.onchange=async()=>{
   const selection=file.files[0]
   if(!selection)return
   const key=++version
   const url=URL.createObjectURL(selection)
   next.disabled=true;info.textContent='Przygotowuję zdjęcie…'
   try{
     if(!['image/jpeg','image/webp','image/png'].includes(selection.type))throw Error()
     const source=await decode(url)
     const c=document.createElement('canvas'),g=c.getContext('2d')
     let size=420,src
     do{
       const scale=Math.min(1,size/Math.max(source.width,source.height))
       c.width=Math.max(1,Math.round(source.width*scale));c.height=Math.max(1,Math.round(source.height*scale))
       g.fillStyle='white';g.fillRect(0,0,c.width,c.height)
       g.drawImage(source,0,0,c.width,c.height)
       src=c.toDataURL('image/webp',.74)
       if(!src.startsWith('data:image/webp'))src=c.toDataURL('image/jpeg',.72)
       size=Math.floor(size*.8)
     }while(src.length>22000)
     const img=await decode(src)
     if(key!==version)return
     photo=img;remove.hidden=false;info.textContent='Zdjęcie dodane do pierwszej strony.';changed()
   }catch{if(key===version)info.textContent='Nie udało się dodać zdjęcia. Wybierz JPG, PNG lub WebP.'}
   finally{URL.revokeObjectURL(url);if(key===version){next.disabled=false;file.value=''}}
 }
 redraw()
}
export function embellish(g,last){
 g.save()
 g.globalCompositeOperation='source-atop'
 if(sprig){
   g.save();g.translate(121,1080);g.rotate(-.27)
   g.shadowColor='#43271352';g.shadowBlur=4;g.shadowOffsetY=3
   const oval=(x,y,w,h,a,c)=>{
     g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
   }
   for(let i=0;i<3;i++){
     g.save();g.rotate(i*.245-.12)
     const len=[178,225,147][i]
     g.strokeStyle='#7d7237';g.lineWidth=3
     g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-9,-len/2,0,-len);g.stroke()
     for(let k=1;k<5;k++)oval(k%2?5:-14,-22-k*23,5,21,k%2?.55:-.58,'#858353')
     if(sprig===1){
       for(let j=0;j<21;j++)oval((j%2?1:-1)*(3+j*.31),-len+3*j,4.6,8,j%2?.54:-.6,['#9875a2','#705379','#b19aba'][j%3])
     }else{
       for(let j=0;j<13;j++)oval(16*Math.cos(j*.483),-len+16*Math.sin(j*.483),13,5,j*.483,'#fff5ce')
       oval(0,-len,10,9,0,'#c38b28')
     }
     g.restore()
   }
   g.fillStyle='#e7c585b0';g.fillRect(-28,-46,64,28);g.restore()
 }
 if(last&&initials){
   g.translate(462,1082);g.shadowColor='#48110e77';g.shadowBlur=7;g.shadowOffsetY=6
   const wax=g.createRadialGradient(-23,-24,0,0,0,63)
   wax.addColorStop(0,'#e27766');wax.addColorStop(.58,'#a82539');wax.addColorStop(.8,'#741128');wax.addColorStop(.93,'#c74743');wax.addColorStop(1,'#691425')
   g.fillStyle=wax;g.beginPath()
   for(let k=0;k<120;k++){
     const a=k*Math.PI/60,r=62+2*Math.sin(5*a)+2*Math.cos(9*a)
     g.lineTo(r*Math.cos(a),r*Math.sin(a))
   }
   g.closePath();g.fill()
   g.shadowBlur=2;g.shadowOffsetY=2;g.textAlign='center';g.fillStyle='#ffdf99';g.font='italic bold 42px Georgia';g.fillText(initials,0,14,80)
 }
 g.restore()
}
