import {copySheet} from './paper.js'

const dialog=document.querySelector('#reading')
const envelope=document.querySelector('#envelope')
const garden=document.querySelector('#garden')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const tilt=document.createElement('button')
tilt.id='tilt'
tilt.className='pill-btn';tilt.textContent='Włącz przechylanie'
tilt.setAttribute('aria-pressed','false')
const status=document.createElement('small')
status.id='sensorStatus'
status.setAttribute('role','status')
dialog.append(tilt,status)
const note=document.createElement('canvas')
note.id='kept'
note.hidden=true
note.setAttribute('aria-hidden','true')
envelope.append(note)
let hideTimer,permissionTimer,session=0,origin,tracking=false,returning=false
let frame=0,x=0,y=0,targetX=0,targetY=0
const clamp=n=>Math.min(1,Math.max(-1,n))

function wake(){
 if(!dialog.open||returning)return
 dialog.classList.remove('quiet')
 clearTimeout(hideTimer)
 if(motion.matches)return
 hideTimer=setTimeout(()=>{
   if(!dialog.open)return
   if(!dialog.querySelector('#finish').hidden||dialog.querySelector('button:focus-visible')||dialog.querySelector('[data-pdf]:disabled')){
     wake()
     return
   }
   dialog.classList.add('quiet')
 },3800)
}
function shift(){
 x+=(targetX-x)*.12
 y+=(targetY-y)*.12
 dialog.style.setProperty('--shift-x',x.toFixed(3))
 dialog.style.setProperty('--shift-y',y.toFixed(3))
 frame=Math.abs(x-targetX)+Math.abs(y-targetY)>.004?requestAnimationFrame(shift):0
}
function aim(dx,dy){
 targetX=clamp(dx);targetY=clamp(dy)
 if(!frame)frame=requestAnimationFrame(shift)
}
function orientation(event){
 if(!tracking||!Number.isFinite(event.beta)||!Number.isFinite(event.gamma))return
 clearTimeout(permissionTimer)
 const angle=screen.orientation?.angle??window.orientation??0
 if(!origin||origin.angle!==angle)origin={angle,b:event.beta,g:event.gamma}
 const a=angle*Math.PI/180
 const dx=(event.gamma-origin.g)/19,dy=(event.beta-origin.b)/19
 aim(dx*Math.cos(a)+dy*Math.sin(a),dy*Math.cos(a)-dx*Math.sin(a))
}
function disableTilt(){
 session++
 tracking=false
 origin=null
 clearTimeout(permissionTimer)
 window.removeEventListener('deviceorientation',orientation)
 tilt.setAttribute('aria-pressed','false')
 tilt.textContent='Włącz przechylanie'
 status.textContent=''
 cancelAnimationFrame(frame)
 frame=x=y=targetX=targetY=0
 dialog.style.removeProperty('--shift-x')
 dialog.style.removeProperty('--shift-y')
}
tilt.onclick=async()=>{
 if(tracking){disableTilt();return}
 const request=++session
 try{
   if(typeof DeviceOrientationEvent.requestPermission==='function'){
     const choice=await DeviceOrientationEvent.requestPermission()
     if(choice!=='granted')throw Error()
   }
   if(request!==session||!dialog.open||motion.matches)return
   tracking=true
   tilt.textContent='Wyłącz przechylanie'
   tilt.setAttribute('aria-pressed','true')
   window.addEventListener('deviceorientation',orientation)
   permissionTimer=setTimeout(()=>{
     disableTilt()
     status.textContent='Brak odczytu czujnika. Przeciągnij kartkę palcem.'
   },3000)
 }catch{
   if(request===session)status.textContent='Przechylanie niedostępne. Przeciągnij kartkę palcem.'
 }
 wake()
}
dialog.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||e.buttons||returning)return
 wake()
 if(!motion.matches&&!tracking)aim(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1)
})
for(const type of ['pointerdown','keydown','focusin'])dialog.addEventListener(type,wake)
function ambience(color){
 const tint=['#ad2443','#e495a7','#e8c999','#fff6ed','#ff9464','#c398e5'][color]
 const petals=document.createElement('div')
 petals.className='falling'
 for(let i=0;i<8;i++){
   const petal=document.createElement('b')
   petal.style.cssText='left:'+((i*37+4)%100)+'%;--size:'+(13+i%4*4)+'px;--tint:'+tint+';animation-duration:'+(9+i%4)+'s;animation-delay:'+(-1.6*i)+'s'
   petals.append(petal)
 }
 garden.append(petals)
}
export function clearNote(){note.hidden=true}
export function enterLetter(color){
 returning=false
 dialog.classList.remove('quiet','returning')
 dialog.focus({preventScroll:true})
 tilt.hidden=motion.matches||!window.isSecureContext||!window.DeviceOrientationEvent||!navigator.maxTouchPoints
 if(!motion.matches)ambience(color)
 wake()
}
function cleanup(){
 clearTimeout(hideTimer)
 disableTilt()
 dialog.classList.remove('quiet','returning')
 returning=false
}
dialog.addEventListener('close',cleanup)
motion.addEventListener('change',()=>{
 disableTilt()
 tilt.hidden=true
 garden.querySelector('.falling')?.remove()
 wake()
})
window.addEventListener('pagehide',disableTilt)
async function putDown(event){
 event.preventDefault()
 if(returning)return
 returning=true
 clearTimeout(hideTimer)
 disableTilt()
 copySheet(note)
 note.hidden=false
 if(!motion.matches&&note.animate){
   const page=dialog.classList.contains('sheetMode')?dialog.querySelector('#surface'):dialog.querySelector('article')
   const box=page.getBoundingClientRect(),to=note.getBoundingClientRect()
   const width=Math.min(box.width*.86,box.height*.67)
   const flying=note.cloneNode()
   note.style.visibility='hidden'
   copySheet(flying)
   flying.removeAttribute('id')
   flying.className='flying'
   flying.style.width=width+'px'
   flying.style.left=box.left+(box.width-width)/2+'px'
   flying.style.top=box.top+(box.height-width*4/3)/2+'px'
   dialog.append(flying)
   const dx=to.left+to.width/2-box.left-box.width/2
   const dy=to.top+to.height/2-box.top-box.height/2
   const scale=note.offsetWidth/width
   dialog.classList.add('returning')
   const flight=flying.animate([
     {transform:'rotate(1deg)'},
     {transform:'translate(0,-2vh) rotate(-5deg) scale(.93)',offset:.22},
     {transform:'translate('+dx+'px,'+dy+'px) rotate(9deg) scale('+scale+')'}
   ],{duration:860,easing:'cubic-bezier(.36,.03,.21,1)',fill:'forwards'})
   await flight.finished.catch(()=>{})
   flying.remove()
   note.style.visibility=''
 }
 dialog.close()
}
dialog.querySelector('form').addEventListener('submit',putDown)
dialog.addEventListener('cancel',putDown)
