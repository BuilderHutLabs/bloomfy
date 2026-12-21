const $=s=>document.querySelector(s)
const fields=['to','message','from'].map(id=>$('#'+id))
const sizes=[3,7,12]
let size=7,color=0,scene
const fallback=['Dla Ciebie','Cieszę się, że jesteś!','']
const values=()=>fields.map((field,i)=>field.value.trim()||fallback[i])
function update(){
 for(const [id,index] of [['sizes',sizes.indexOf(size)],['colors',color]]){
   document.querySelectorAll('#'+id+' button').forEach((button,i)=>{
     button.setAttribute('aria-pressed',String(i===index))
     button.onclick=()=>{
       if(id==='sizes')size=sizes[i]
       else color=i
       update()
     }
   })
 }
 scene?.update(size,color)
}
function show(step){
 document.body.dataset.step=step
 for(const section of document.querySelectorAll('section'))section.hidden=section.id!==step
 $('#url').hidden=true
 $('[role=status]').textContent=''
 window.scrollTo(0,0)
}
function loadGift(){
 if(!location.hash.startsWith('#v1.'))return
 try{
  const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(location.hash.slice(4)),x=>x.charCodeAt(0))))
  if(!Array.isArray(data)||data.length!==5||!sizes.includes(data[0])||![0,1,2].includes(data[1])||
    fields.some((f,i)=>typeof data[i+2]!=='string'||data[i+2].length>f.maxLength))throw Error()
  size=data[0]
  color=data[1]
  fields.forEach((f,i)=>f.value=data[i+2])
  show('gift')
 }catch{
  alert('Link do prezentu jest niepełny lub uszkodzony.')
 }
}
loadGift()
window.addEventListener('hashchange',()=>location.reload())
update()
const envelope=$('#envelope')
let opening=false
function openLetter(){
 if(opening)return
 opening=true
 const [to,body,from]=values()
 $('article h2').textContent=to
 $('article p').textContent=body
 $('article em').textContent=from
 envelope.classList.add('opening')
 setTimeout(()=>{
   $('#reading').showModal()
   $('#reading').scrollTop=0
   envelope.classList.remove('opening')
   opening=false
 },matchMedia('(prefers-reduced-motion: reduce)').matches?0:785)
}
envelope.onclick=openLetter
for(const button of document.querySelectorAll('[data-open]'))button.onclick=openLetter
for(const button of document.querySelectorAll('[data-go]'))button.onclick=()=>{
 if(button.dataset.go==='preview')fields.forEach((field,i)=>field.value=values()[i])
 show(button.dataset.go)
}
$('#install').onclick=()=>$('#guide').showModal()
$('#copy').onclick=async()=>{
 const bytes=new TextEncoder().encode(JSON.stringify([size,color,...values()]))
 const url=new URL('./',location.href)
 url.hash='v1.'+btoa(String.fromCharCode(...bytes))
 try{
   await navigator.clipboard.writeText(url.href)
   $('[role=status]').textContent='Link skopiowany. Możesz go teraz wkleić do wiadomości.'
 }catch{
   const input=$('#url')
   input.hidden=false
   input.value=url.href
   input.select()
   $('[role=status]').textContent='Skopiuj zaznaczony link.'
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
try{
 scene=await import('./bouquet.js')
 update()
 $('#save').hidden=false
}catch(err){
 console.warn(err)
 $('#reset').hidden=true
 $('#hint').textContent='Podgląd 2D'
 const image=new Image()
 image.alt='Bukiet róż'
 $('#stage').replaceChildren(image)
 scene={update:(s,c)=>image.src='./rose'+s+c+'.webp'}
 update()
}
