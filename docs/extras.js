import {defaultPhoto} from './letterplace.js'
import {icon} from './icons.js'
import {extractInk,inkBox,cropRgba,trimToInk,dragCrop,fitBox} from './inkphoto.js'
const $=s=>document.querySelector(s)
const pad=$('#pad')
let position=defaultPhoto
let strokes=[],photo=null,sprig=0,initials='',inked=null
const letter=/^[A-ZĄĆĘŁŃÓŚŹŻ]{0,2}$/
export const extras={
 get photo(){return photo},
 get position(){return position},
 get initials(){return initials},
 get signed(){return strokes.length>0||!!inked},
 get version(){return inked?'v4':'v3'},
 serialize(){
   if(!photo&&!strokes.length&&!sprig&&!initials&&!inked)return ''
   const packed=strokes.map(line=>btoa(String.fromCharCode(...line))).join('-')
   const fields=[sprig,initials,packed,photo?.src.split(',')[1]||'',photo?.src.startsWith('data:image/webp')?'w':'j']
   if(inked)fields.push((inked.src.startsWith('data:image/webp')?'w':'p')+inked.src.split(',')[1])
   return fields.join('.')
 },
 async restore(data,version='v3',placement=null){
   const [flowers,seal,packed,picture,format,...rest]=data.split('.')
   const ink=version==='v4'?rest.shift():''
   if(version==='v4'&&!/^[wp][A-Za-z0-9+/]+=*$/.test(ink||''))throw Error()
   if(rest.length||ink.length>40000||!['w','j'].includes(format)||!['0','1','2'].includes(flowers)||!letter.test(seal)||packed.length>16000||picture.length>60000)throw Error()
   const paths=packed?packed.split('-').map(s=>Array.from(atob(s),x=>x.charCodeAt(0))):[]
   if(paths.some(p=>!p.length||p.length%2))throw Error()
   const image=picture?await decode('data:image/'+(format==='w'?'webp':'jpeg')+';base64,'+picture):null
   if(image&&(image.width>480||image.height>480))throw Error()
   const inkImage=ink?await decode('data:image/'+(ink[0]==='w'?'webp':'png')+';base64,'+ink.slice(1)):null
   if(inkImage&&(inkImage.width>640||inkImage.height>200))throw Error()
   if(placement&&!image)throw Error('Missing photo')
   position=placement
   photo=image;strokes=paths;sprig=Number(flowers);initials=seal;inked=inkImage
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
   const used=[photo,sprig,initials,strokes.length||inked].filter(Boolean).length
   badge.textContent=used
   badge.hidden=!used
 }
 if($('#longLink'))$('#longLink').hidden=!photo&&!strokes.length&&!inked
}
async function decode(src){
 const image=new Image()
 image.src=src
 await image.decode()
 return image
}
export function signature(g,x,y,w,color){
 if(inked){
   // podpis ze zdjęcia: wpasowany w pole 640 × 200, wyśrodkowany, we własnym kolorze długopisu
   const h=w*200/640,k=Math.min(w/inked.width,h/inked.height)
   g.drawImage(inked,x+(w-inked.width*k)/2,y+(h-inked.height*k)/2,inked.width*k,inked.height*k)
   return
 }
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
 sign.hidden=!strokes.length&&!inked
 const g=sign.getContext('2d')
 g.clearRect(0,0,640,200)
 signature(g,0,0,640,ink)
}
let mode='draw'
export function bindExtras(refresh){
 let pen=null,version=0
 stamp()
 const g=pad.getContext('2d')
 function redraw(){
   g.clearRect(0,0,640,200)
   signature(g,0,0,640,'#302c32')
   $('#undo').disabled=!strokes.length
   $('#clear').disabled=!strokes.length&&!inked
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
   if(mode!=='draw'||pen!==null||strokes.length>=100||strokes.reduce((n,line)=>n+line.length,0)>=9600)return
   if(inked){inked=null;stamp()}
   pen=e.pointerId;pad.setPointerCapture(pen);strokes.push([]);point(e)
 }
 pad.onpointermove=point
 pad.onlostpointercapture=e=>{if(pen===e.pointerId){pen=null;changed()}}
 $('#undo').onclick=()=>{strokes.pop();changed()}
 $('#clear').onclick=()=>{strokes=[];inked=null;changed()}
 bindInkPhoto(changed)
 document.querySelectorAll('#sprig button').forEach((b,i)=>b.onclick=()=>{sprig=i;changed()})
 $('#initials').oninput=e=>{
   initials=e.target.value.toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g,'').slice(0,2)
   e.target.value=initials;changed()
 }
 const place=$('#photoPlace'),slider=$('#photoHeight')
 const align=[...document.querySelectorAll('#photoAlign button')]
 function positionPhoto(next){
   position=next
   slider.value=position.height
   align.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===position.align)))
   refresh()
 }
 align.forEach((button,i)=>button.onclick=()=>positionPhoto({...position,align:i}))
 slider.oninput=()=>positionPhoto({...position,height:slider.valueAsNumber})
 const file=$('#photo'),info=$('#photoInfo'),remove=$('#removePhoto'),next=$('[data-go=preview]')
 remove.onclick=()=>{version++;photo=null;place.hidden=true;position=defaultPhoto;file.value='';remove.hidden=true;next.disabled=false;info.textContent='Zdjęcie usunięte.';changed()}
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
     photo=img;remove.hidden=false;place.hidden=false
     info.textContent='Zdjęcie dodane do pierwszej strony.'
     stamp();positionPhoto(position)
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

// „Z kartki”: zdjęcie podpisu → atrament bez tła → ramka przycinania → podpis w linku (v4).
function bindInkPhoto(changed){
 const modes=[...document.querySelectorAll('#sigMode button')],crop=$('#sigCrop'),frame=crop.querySelector('.sig-crop__frame')
 const input=$('#sigPhoto'),apply=$('#sigApply'),recrop=$('#sigRecrop'),info=$('#sigInfo'),next=$('[data-go=preview]')
 const hint=info.textContent
 let shot=null,box=null
 const setMode=m=>{
   mode=m
   modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(['draw','scan'][i]===m)))
   $('#sigDraw').hidden=m!=='draw';$('#sigScan').hidden=m!=='scan'
   pad.classList.toggle('pad--view',m!=='draw')
   if(m==='draw')cropping(false)
 }
 const cropping=on=>{
   crop.hidden=!on;pad.hidden=on;apply.hidden=!on
   recrop.hidden=on||!shot||!inked
   next.disabled=on
 }
 const place=()=>{
   const pct=(v,of)=>v/of*100+'%'
   Object.assign(frame.style,{left:pct(box.x,shot.w),top:pct(box.y,shot.h),width:pct(box.w,shot.w),height:pct(box.h,shot.h)})
 }
 modes.forEach((b,i)=>b.onclick=()=>setMode(['draw','scan'][i]))
 frame.onpointerdown=e=>{
   const stage=crop.getBoundingClientRect()
   if(!stage.width)return
   e.preventDefault()
   const handle=e.target.dataset.handle||'move',k=shot.w/stage.width,x0=e.clientX,y0=e.clientY,from=box
   frame.setPointerCapture(e.pointerId)
   frame.onpointermove=ev=>{box=dragCrop(from,handle,(ev.clientX-x0)*k,(ev.clientY-y0)*k,shot.w,shot.h,Math.max(shot.w,shot.h)*.04);place()}
   frame.onpointerup=frame.onpointercancel=()=>{frame.onpointermove=null}
 }
 input.onchange=async()=>{
   const file=input.files[0]
   if(!file)return
   const url=URL.createObjectURL(file)
   info.textContent='Szukam podpisu…'
   try{
     const source=await decode(url)
     const k=Math.min(1,1600/Math.max(source.width,source.height))
     const w=Math.max(1,Math.round(source.width*k)),h=Math.max(1,Math.round(source.height*k))
     const c=Object.assign(document.createElement('canvas'),{width:w,height:h}),g=c.getContext('2d',{willReadFrequently:true})
     g.drawImage(source,0,0,w,h)
     const ink=extractInk(g.getImageData(0,0,w,h).data,w,h)
     const s=Math.min(1,1000/Math.max(w,h)),small=Object.assign(document.createElement('canvas'),{width:Math.round(w*s),height:Math.round(h*s)})
     small.getContext('2d').drawImage(source,0,0,small.width,small.height)
     shot={w,h,ink,url:small.toDataURL('image/jpeg',.8)}
     box=inkBox(ink,w,h,.03)||{x:0,y:0,w,h}
     crop.querySelector('img').src=shot.url
     crop.style.aspectRatio=w+' / '+h
     place();cropping(true)
     info.textContent='Przesuń rogi ramki tak, żeby objęła sam podpis, i naciśnij „Przytnij”.'
   }catch{info.textContent='Nie udało się otworzyć zdjęcia. Spróbuj JPG albo PNG.'}
   finally{URL.revokeObjectURL(url);input.value=''}
 }
 apply.onclick=async()=>{
   const part=cropRgba(shot.ink,shot.w,shot.h,box),t=trimToInk(part.data,part.width,part.height)
   if(!t){info.textContent='Nie znaleziono podpisu. Spróbuj na białej kartce, ciemnym długopisem.';return}
   const raw=Object.assign(document.createElement('canvas'),{width:t.width,height:t.height})
   raw.getContext('2d').putImageData(new ImageData(t.data,t.width,t.height),0,0)
   let size=fitBox(t.width,t.height,600,188),src
   for(let i=0;i<6;i++){
     const out=Object.assign(document.createElement('canvas'),size)
     out.getContext('2d').drawImage(raw,0,0,size.width,size.height)
     src=out.toDataURL('image/webp',.82)
     if(!src.startsWith('data:image/webp'))src=out.toDataURL('image/png')
     if(src.length<40000)break
     size={width:Math.round(size.width*.8),height:Math.round(size.height*.8)}
   }
   if(src.length>=40000){info.textContent='Podpis jest zbyt szczegółowy. Przytnij ciaśniej albo zrób zdjęcie z bliższej odległości.';return}
   inked=await decode(src);strokes=[]
   cropping(false);info.textContent='Podpis gotowy. Pojawi się na ostatniej stronie listu.'
   changed()
 }
 recrop.onclick=()=>{if(shot){cropping(true);info.textContent=hint}}
 setMode('draw')
}
