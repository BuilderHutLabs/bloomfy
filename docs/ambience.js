

const dialog=document.querySelector('#reading')

const garden=document.querySelector('#garden')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const tilt=document.createElement('button')
tilt.id='tilt'
tilt.textContent='Włącz przechylanie'
tilt.setAttribute('aria-pressed','false')
const status=document.createElement('small')
status.id='sensorStatus'
status.setAttribute('role','status')
const tools=dialog.querySelector('.letter-tools')
const toggle=tools.querySelector('[aria-controls]')
const options=tools.querySelector('#letterOptions')
toggle.onclick=()=>{
 options.hidden=!options.hidden
 toggle.setAttribute('aria-expanded',String(!options.hidden))
}
// The tilt switch goes above the PDF button; the lantern page has no PDF, so it ends the list there.
{const pdf=tools.querySelector('[data-pdf]');if(pdf)pdf.before(tilt);else options.append(tilt)}
dialog.append(status)
function closeTools(focus=false){
 if(options.hidden)return
 options.hidden=true
 toggle.setAttribute('aria-expanded','false')
 if(focus)toggle.focus({preventScroll:true})
}
dialog.addEventListener('pointerdown',e=>{
 if(!tools.contains(e.target))closeTools()
})
options.addEventListener('click',e=>{
 if(e.target.closest('button'))closeTools(true)
})
dialog.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!options.hidden){
   e.preventDefault()
   closeTools(true)
 }
})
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
   if(!options.hidden||dialog.querySelector(':focus-visible:not(dialog)')||dialog.querySelector('[data-pdf]:disabled')){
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

export function enterLetter(color){
 returning=false
 dialog.classList.remove('quiet','returning')
 dialog.focus({preventScroll:true})
 tilt.hidden=motion.matches||!window.isSecureContext||!window.DeviceOrientationEvent||!navigator.maxTouchPoints
 if(!motion.matches)ambience(color)
 wake()
}
function cleanup(){
 closeTools()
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
 if(event.type==='cancel'&&!options.hidden){closeTools(true);return}
 if(returning)return
 returning=true
 clearTimeout(hideTimer)
 disableTilt()
 if(!motion.matches){
   const page=dialog.classList.contains('sheetMode')?dialog.querySelector('#surface'):dialog.querySelector('article')
   const fold=page.animate([
     {transform:'perspective(900px) rotateX(0)',opacity:1},
     {transform:'perspective(900px) rotateX(42deg) scale(.8)',opacity:.95,offset:.46},
     {transform:'perspective(900px) translateY(36vh) rotateX(78deg) scale(.35)',opacity:0}
   ],{duration:560,easing:'ease-in',fill:'forwards'})
   await fold.finished.catch(()=>{})
   fold.cancel()
 }
 dialog.close()
}
dialog.querySelector('form').addEventListener('submit',putDown)
dialog.addEventListener('cancel',putDown)
