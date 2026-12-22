import {icon} from './icons.js'
import {giftPDF} from './keepsake.js'
import {formats,recordGift} from './movie.js'

const $=s=>document.querySelector(s)
function idle(){
 const main=$('.gift'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 let timer
 function wake(){
   main.classList.remove('admire')
   clearTimeout(timer)
   if(!motion.matches)timer=setTimeout(()=>{
     if(document.querySelector('dialog[open],.opening,.showing,button:focus-visible')||document.hidden)return wake()
     main.classList.add('admire')
   },6500)
 }
 for(const type of ['pointermove','pointerdown','keydown','focusin','wheel','visibilitychange','close'])
   document.addEventListener(type,wake,true)
 motion.addEventListener('change',wake)
 wake()
}
function png(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'))
}
function copy(sheet){
 const canvas=document.createElement('canvas')
 canvas.width=sheet.width
 canvas.height=sheet.height
 canvas.getContext('2d').drawImage(sheet,0,0)
 return canvas
}
export function bindGallery({scene,values,recipient,finishIntro,options,pages,replay,hasLetter=()=>true}){
 const trigger=$('[data-keep]')
 trigger.disabled=false
 trigger.innerHTML=icon('download')+(recipient?'Zachowaj prezent':'Zachowaj')
 const panel=document.createElement('dialog')
 panel.id='keepsake'
 panel.setAttribute('aria-labelledby','keepTitle')
 panel.innerHTML='<button class="icon-btn close" aria-label="Zamknij">'+icon('close')+'</button>'+
   '<h2 id="keepTitle">Zachowaj prezent</h2><div id="choices"></div><p role="status"></p><progress max="1" hidden></progress><div id="files"></div>'
 document.body.append(panel)
 const choices=$('#choices'),status=panel.querySelector('p'),bar=panel.querySelector('progress'),files=$('#files')
 const urls=[]
 let job
 const button=(host,label,type,action)=>{
   const b=document.createElement('button')
   b.className=type
   b.innerHTML=label
   b.onclick=action
   host.append(b)
   return b
 }
 function clear(){
   urls.splice(0).forEach(url=>URL.revokeObjectURL(url))
   files.replaceChildren()
   status.textContent=''
   bar.hidden=true
 }
 function reset(){
   job?.abort()
   job=null
   clear()
   choices.hidden=false
 }
 panel.onclose=reset
 panel.querySelector('.close').onclick=()=>panel.close()
 panel.onclick=e=>{
   if(e.target!==panel)return
   const r=panel.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
 }
 function ready(blob,name){
   const url=URL.createObjectURL(blob)
   urls.push(url)
   const file=new File([blob],name,{type:blob.type})
   const a=document.createElement('a')
   a.href=url
   a.download=name
   a.className='btn btn--primary'
   a.innerHTML=icon('download')+'Pobierz '+name
   files.append(a)
   if(navigator.canShare?.({files:[file]})){
     button(files,icon('share')+'Udostępnij lub zapisz','btn btn--secondary',async()=>{
       try{await navigator.share({files:[file]})}
       catch(e){if(e.name!=='AbortError')status.textContent='Wybierz pobieranie pliku.'}
     })
   }
 }
 async function make(kind){
   reset()
   job=new AbortController()
   const {signal}=job
   const {size,color,settings,evening}=options()
   choices.hidden=true
   status.textContent='Przygotowuję plik…'
   try{
     await document.fonts.ready
     signal.throwIfAborted()
     let blob,name
     if(kind==='pdf'){
       blob=await giftPDF(size,color,pages,scene.portrait)
       name='Dla-Ciebie.pdf'
     }else if(kind==='glb'){
       blob=await scene.model()
       name='Bukiet.glb'
     }else if(kind==='photo'){
       let image=scene.portrait?.()
       if(!image){
         image=new Image()
         image.src='./rose'+size+color+'.webp'
         await image.decode()
       }
       const photo=document.createElement('canvas')
       photo.width=900;photo.height=1200
       const ctx=photo.getContext('2d')
       ctx.fillStyle='#f6f1e9'
       ctx.fillRect(0,0,900,1200)
       const table=await scene.tablePhoto?.(900,1200)
       if(table){ctx.drawImage(table,0,0);scene.castShadow(ctx)}
       ctx.drawImage(image,0,62,900,1076)
       blob=await png(photo)
       name='Bukiet.png'
     }else{
       const sheets=[]
       pages(sheet=>sheets.push(copy(sheet)))
       if(kind==='letter'){
         status.textContent=sheets.length>1?'Pobierz osobno każdą stronę listu.':'List jest gotowy.'
         for(const [i,sheet] of sheets.entries()){
           const page=await png(sheet)
           signal.throwIfAborted()
           ready(page,'List-'+(i+1)+'.png')
         }
       }else{
         bar.value=0;bar.hidden=false
         status.textContent='Tworzę film. Pozostaw tę kartę otwartą.'
         button(files,'Anuluj','btn btn--secondary',reset)
         blob=await recordGift({scene,sheets,size,color,theme:settings[0],evening,
           text:values().join(' '),signal,progress:t=>bar.value=t})
         signal.throwIfAborted()
         files.replaceChildren()
         name='Dla-Ciebie.'+(blob.type.includes('mp4')?'mp4':'webm')
       }
     }
     signal.throwIfAborted()
     if(blob){
       status.textContent=kind==='glb'?'Model bukietu możesz otworzyć w przeglądarce plików 3D.':'Plik jest gotowy.'
       ready(blob,name)
     }
   }catch(error){
     if(signal.aborted)return
     console.warn(error)
     status.textContent='Nie udało się przygotować pliku. Spróbuj ponownie lub wybierz inny format.'
     files.replaceChildren()
   }
   bar.hidden=true
   button(files,icon('arrowLeft')+'Inne formaty','btn btn--ghost',reset)
 }
 function choice(id,symbol,title,format){
   return button(choices,icon(symbol)+title+'<small>'+format+'</small>','choice',()=>make(id))
 }
 const video=choice('movie','play','Film z prezentem',formats[0]?.includes('mp4')?'MP4':'WebM')
 if(!formats.length){video.disabled=true;video.querySelector('small').textContent='Niedostępny'}
 choice('photo','flower','Zdjęcie bukietu','PNG')
 const letterShot=choice('letter','letter','Zdjęcie listu','PNG')
 choice('pdf','file','Cały prezent','PDF')
 const model=choice('glb','cube','Model 3D bukietu','GLB')
 if(!scene.model){model.disabled=true;model.querySelector('small').textContent='Wymaga 3D'}
 button(choices,icon('replay')+'Odtwórz ponownie','choice',()=>{panel.close();replay()})
 trigger.onclick=()=>{
   if($('.opening'))return
   finishIntro()
   // A gift without a letter has no pages for the film or the letter picture.
   video.hidden=letterShot.hidden=!hasLetter()
   panel.scrollTop=0
   reset()
   panel.showModal()
 }
 if(recipient)idle()
}
