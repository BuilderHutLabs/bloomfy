import {setEvening} from './evening.js'
import {renderLetter,startInk,stopInk,visitPages} from './paper.js'
import {downloadGift} from './keepsake.js'
import {bindGallery} from './gallery.js'
import {enterLetter} from './ambience.js'
import {extras,bindExtras} from './extras.js'
import {icon} from './icons.js'
const $=s=>document.querySelector(s)
const recipient=!!$('#gift')
const fields=['to','message','from'].map((id,i)=>recipient?{maxLength:[60,500,50][i],value:''}:$('#'+id))
const sizes=[3,7,12]
let size=7,color=0,evening=0,wrap=0,ribbon=0,scene
const fallbackTone=()=>[0,1,2,2,1,1][color]
const roseNames=['Rubin','Pudrowy','Kremowy','Biel','Brzoskwinia','Bez']
let settings=[0,0,0],legacy=false
const fallback=['Dla Ciebie','Cieszę się, że jesteś!','']
const values=()=>fields.map((field,i)=>field.value.trim()||fallback[i])
const choiceGroups=['papers','typeface','ink']
function refresh(){
 choiceGroups.forEach((id,group)=>document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===settings[group]))))
 const count=$('#messageCount')
 if(count)count.textContent=fields[1].value.length+' / '+fields[1].maxLength
 renderLetter(values(),settings)
}
function bindTabs(){
 const tabs=[...document.querySelectorAll('[role=tab]')]
 const select=tab=>{
   for(const t of tabs){
     const on=t===tab
     t.setAttribute('aria-selected',String(on))
     t.tabIndex=on?0:-1
     $('#'+t.getAttribute('aria-controls')).hidden=!on
   }
   tab.focus()
 }
 tabs.forEach((tab,i)=>{
   tab.onclick=()=>select(tab)
   tab.onkeydown=e=>{
     const step={ArrowRight:1,ArrowLeft:-1}[e.key]
     const edge={Home:0,End:tabs.length-1}[e.key]
     if(step){e.preventDefault();select(tabs[(i+step+tabs.length)%tabs.length])}
     else if(edge!==undefined){e.preventDefault();select(tabs[edge])}
   }
 })
}
if(!recipient){
choiceGroups.forEach((id,group)=>document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.onclick=()=>{settings[group]=i;refresh()}))
bindTabs()
for(const field of fields)field.addEventListener('input',refresh)
bindExtras(refresh)
}
const occasions=[
 ['Urodziny',7,1,0,[3,0,3],'W dniu Twoich urodzin','Życzę Ci poranków bez pośpiechu, długich rozmów z bliskimi i odwagi do spełnienia tego jednego marzenia, o którym wciąż myślisz. Sto lat!'],
 ['Rocznica',12,0,1,[2,0,1],'Kochanie,','Z naszych wspólnych dni najbardziej lubię te zwyczajne. Kiedy robimy kawę, opowiadamy sobie sny i jeszcze przez chwilę nigdzie się nie spieszymy. Chcę z Tobą wielu takich poranków.'],
 ['Przepraszam',3,2,0,[0,1,0],'Dla Ciebie','Przepraszam za moje słowa. Wiem, że sprawiły Ci ból. Chcę Cię wysłuchać i zrozumieć, co mogę naprawić. Odezwij się, kiedy poczujesz, że to dobry moment.'],
 ['Dzień Matki',7,2,0,[3,0,3],'Kochana Mamo,','Dziękuję za każde „zadzwoń, jak dojedziesz” i za to, że po głosie wiesz, kiedy potrzebuję rozmowy. Dziś te kwiaty są dla Ciebie. Kocham Cię!'],
 ['Walentynki',12,1,1,[2,0,1],'Moja Miłości,','Kiedy przydarza mi się coś dobrego, od razu myślę o tym, jak Ci to opowiem. Uwielbiam ten moment, kiedy zaczynasz się uśmiechać. Kocham Cię.']
]
function bindOccasions(){
 occasions.forEach(([name,n,c,light,style,to,message],index)=>{
   const button=document.createElement('button')
   button.className='chip'
   button.textContent=name
   $('#occasion').append(button)
   button.onclick=()=>{
     const written=fields[1].value.trim()
     if(written&&written!==fallback[1]&&!occasions.some(o=>o[6]===written)&&
        !confirm('Zestaw „'+name+'” zastąpi Twoją wiadomość. Kontynuować?'))return
     if(!fields[0].value.trim()||fields[0].value===fallback[0]||occasions.some(o=>o[5]===fields[0].value))fields[0].value=to
     fields[1].value=message
     size=n
     color=c
     wrap=[1,3,1,2,0][index]
     ribbon=c
     evening=light
     settings=style.slice()
     update()
     refresh()
     $('#occasionInfo').textContent='Zestaw „'+name+'” wczytany. Treść zmienisz w kroku „List”.'
   }
 })
}
function update(){
 for(const [id,index] of [['sizes',sizes.indexOf(size)],['colors',color],['scenes',evening],['wraps',wrap],['ribbons',ribbon]]){
   document.querySelectorAll('#'+id+' button').forEach((button,i)=>{
     button.setAttribute('aria-pressed',String(i===index))
     button.onclick=()=>{
       if(id==='sizes')size=sizes[i]
       else if(id==='colors')color=i
       else if(id==='wraps')wrap=i
       else if(id==='ribbons')ribbon=i
       else evening=i
       update()
     }
   })
 }
 setEvening(evening,color)
 scene?.update(size,color,evening,wrap,ribbon)
}
const order=['flowers','letter','preview']
let reached=0
function markSteps(step){
 const index=order.indexOf(step)
 if(index<0)return
 reached=Math.max(reached,index)
 document.querySelectorAll('.stepper li').forEach((li,i)=>{
   if(i===index)li.setAttribute('aria-current','step')
   else li.removeAttribute('aria-current')
   li.classList.toggle('done',i<index)
   li.querySelector('button').disabled=i>reached
 })
}
function show(step){
 document.body.dataset.paper=settings[0]
 document.body.dataset.step=step
 markSteps(step)
 if(step==='letter')refresh()
 for(const section of document.querySelectorAll('section'))section.hidden=section.id!==step
 if(!recipient){
   if(step==='preview')$('#summary').textContent=size+' '+(size===3?'róże':'róż')+' · '+roseNames[color]+(evening?' · Przy świecy':'')
   $('#url').hidden=true
   $('[role=status]').textContent=''
 }
 window.scrollTo(0,0)
 cancelPresentation()
 if(step==='preview'||step==='gift')present()
}
async function loadGift(){
 if(!recipient)return true
 let hash=location.hash
 legacy=hash.startsWith('#v1.')
 try{
  // v5.1 carries a complete standard gift, including any v3/v4 attachments.
  const custom=hash.match(/^#v6\.([01])([0-5])([0-3])([0-4])\.(?=v[234]\.)/)
  if(custom){
    evening=Number(custom[1])
    hash='#'+hash.slice(custom[0].length)
  }
  if(hash.startsWith('#v5.')){
    if(!/^#v5\.1\.v[234]\./.test(hash))throw Error()
    evening=1
    hash='#'+hash.slice(6)
  }
  if(!/^#v[1-4]\./.test(hash))throw Error()
  const [payload,...attachments]=hash.slice(4).split('.')
  const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload),x=>x.charCodeAt(0))))
  if(!Array.isArray(data)||data.length!==(legacy?5:8)||!sizes.includes(data[0])||![0,1,2].includes(data[1])||
    fields.some((f,i)=>typeof data[i+2]!=='string'||data[i+2].length>f.maxLength))throw Error()
  if(!legacy){
    if(data.slice(5).some((n,i)=>!Number.isInteger(n)||n<0||n>=[4,3,4][i]))throw Error()
    settings=data.slice(5)
  }
  if(/^#v[34]\./.test(hash))await extras.restore(decodeURIComponent(attachments.join('.')),hash.slice(1,3))
  size=data[0]
  color=custom?Number(custom[2]):data[1]
  wrap=custom?Number(custom[3]):0
  ribbon=custom?Number(custom[4]):color
  fields.forEach((f,i)=>f.value=data[i+2])
  show('gift')
  return true
 }catch{
  $('main').textContent='Link do prezentu jest niepełny. Poproś nadawcę o pełny link lub PDF.'
  return false
 }
}
const envelope=$('#envelope')
const dialog=$('#reading')
const garden=$('#garden')
function frameBouquet(){
 const canvas=document.createElement('canvas')
 if(scene?.backdrop){
   scene.backdrop(canvas)
   garden.replaceChildren(canvas)
 }else{
   const image=new Image()
   image.src='./rose'+size+color+'.webp'
   garden.replaceChildren(image)
 }
}
function sheetMode(enabled){
 dialog.classList.toggle('sheetMode',enabled)
 $('#savePage').hidden=!enabled
 $('#switchView').textContent=enabled?'Tryb czytania':'Widok kartki'
 dialog.scrollTop=0
}
$('#switchView').onclick=()=>{
 finishWriting()
 sheetMode(!dialog.classList.contains('sheetMode'))
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let introTimer,openTimer,writingTimer,waiting=false,read=false
function finishIntro(){
 waiting=false
 $('.studio').classList.remove('waiting')
 clearTimeout(introTimer)
 scene?.stop?.()
 $('.studio').classList.remove('showing')
 $('#petals').replaceChildren()
 $('#skip').hidden=true
}
function present(){
 read=false
 if(recipient)$('#openLabel').textContent='Otwórz list'
 finishIntro()
 if(motion.matches)return
 if(!scene){waiting=true;$('.studio').classList.add('waiting');return}
 const palette=[['#ff8992','#b00738'],['#ffded9','#df748e'],['#fffdf3','#dfb67c'],['#ffffff','#eee1d4'],['#ffdbc3','#f48252'],['#e9ccff','#985abd']][color]
 const studio=$('.studio')
 studio.classList.add('showing')
 $('#skip').hidden=false
 scene.reveal?.()
 const height=studio.clientHeight
 for(let i=0;i<19;i++){
   const petal=document.createElement('b')
   const phase=Math.random()*6.28
   const scale=10+Math.random()*15
   Object.assign(petal.style,{
     left:Math.random()*99+'%',width:scale+'px',height:scale*1.22+'px',
     background:'radial-gradient(ellipse at 70% 20%,'+palette.join(',')+')'
   })
   $('#petals').append(petal)
   const frames=Array.from({length:41},(_,j)=>{
     const t=j/40,w=phase+t*8
     const x=38*Math.sin(w)+t*35
     const y=height*(1.4*t-.13*(1-Math.exp(-7*t)))+9*Math.sin(w*2)
     return {transform:'translate3d('+x+'px,'+y+'px,0) rotateZ('+(phase+t*5)+'rad) rotateX('+(w*1.6)+'rad) rotateY('+Math.sin(w)+'rad)',opacity:Math.min(1,9*(1-t))}
   })
   petal.animate?.(frames,{duration:3100+Math.random()*1600,delay:Math.random()*1300,fill:'both'})
 }
 introTimer=setTimeout(finishIntro,6100)
}
function finishWriting(){
 stopInk()
 clearTimeout(writingTimer)
 dialog.classList.remove('writing')
 $('#finish').hidden=true
}
function displayLetter(){
 clearTimeout(openTimer)
 openTimer=null
 envelope.classList.remove('opening')
 $('#skip').hidden=true
 const parts=values()
 frameBouquet()
 renderLetter(parts,settings,true)
 sheetMode(!legacy)
 const length=parts.join('').length
 const interval=Math.min(48,4800/length)
 const splitter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('pl'):null
 let delay=820
 for(const [index,tag] of ['h2','p','em'].entries()){
   const node=$('article '+tag)
   const text=parts[index]
   node.setAttribute('aria-label',text)
   node.replaceChildren()
   if(motion.matches){node.textContent=text;continue}
   const chars=splitter?Array.from(splitter.segment(text),s=>s.segment):Array.from(text)
   for(const char of chars){
     const span=document.createElement('span')
     span.textContent=char
     span.style.setProperty('--delay',delay+'ms')
     node.append(span)
     delay+=interval
   }
   delay+=160
 }
 if(!motion.matches){
   if(legacy)dialog.classList.add('writing')
   else startInk(delay-820)
   $('#finish').hidden=false
   writingTimer=setTimeout(finishWriting,delay)
 }else finishWriting()
 dialog.showModal()
 enterLetter(color)
 dialog.scrollTop=0
 $('article').scrollTop=0
}
function openLetter(){
 if(openTimer||dialog.open)return
 finishIntro()
 if(read)return displayLetter()
 if(motion.matches)return displayLetter()
 envelope.classList.add('opening')
 $('#skip').hidden=false
 openTimer=setTimeout(displayLetter,1480)
}
function cancelPresentation(){
 finishIntro()
 clearTimeout(openTimer)
 openTimer=null
 envelope.classList.remove('opening')
}
$('#skip').onclick=()=>{
 if(!openTimer)return finishIntro()
 displayLetter()
 finishWriting()
 dialog.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).forEach(a=>a.finish())
}
$('#finish').onclick=finishWriting
dialog.onclose=()=>{
 read=true
 if(recipient)$('#openLabel').textContent='Przeczytaj ponownie'
 finishWriting()
 garden.replaceChildren()
}
for(const button of document.querySelectorAll('[data-replay]'))button.onclick=()=>{
 cancelPresentation()
 window.scrollTo(0,0)
 present()
}
motion.onchange=()=>{
 if(!motion.matches)return
 finishIntro()
 if(openTimer)displayLetter()
 finishWriting()
}
window.addEventListener('hashchange',()=>location.reload())
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
if(await loadGift()){
update()

envelope.tabIndex=-1
envelope.setAttribute('aria-hidden','true')
for(const button of document.querySelectorAll('[data-open]'))button.onclick=openLetter
function go(step){
 if(step==='preview'){
   if($('#letter [data-go=preview]')?.disabled)return
   fields.forEach((field,i)=>field.value=values()[i])
 }
 show(step)
}
for(const button of document.querySelectorAll('[data-go]'))button.onclick=()=>go(button.dataset.go)
for(const button of document.querySelectorAll('[data-nav]'))button.onclick=()=>go(button.dataset.nav)
function giftURL(){
 const bytes=new TextEncoder().encode(JSON.stringify([size,fallbackTone(),...values(),...settings]))
 const url=new URL('./dlaciebie.html',location.href)
 const attachments=extras.serialize()
 const payload=btoa(String.fromCharCode(...bytes))
 url.hash=attachments?extras.version+'.'+payload+'.'+attachments:'v2.'+payload
 if(color>2||wrap||ribbon!==color)url.hash='v6.'+evening+color+wrap+ribbon+'.'+url.hash.slice(1)
 else if(evening)url.hash="v5.1."+url.hash.slice(1)
 return url
}
if(recipient){
 const full=$('#full')
 full.hidden=!document.fullscreenEnabled
 full.onclick=async()=>{
   try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else await document.documentElement.requestFullscreen()
   }catch{full.hidden=true}
 }
 const label=()=>{full.innerHTML=document.fullscreenElement?icon('collapse')+'Zmniejsz':icon('expand')+'Pełny ekran'}
 label()
 document.onfullscreenchange=label
}else{
bindOccasions()
$('#install').onclick=()=>$('#guide').showModal()
$('#inspect').onclick=()=>window.open(giftURL().href,'_blank','noopener,noreferrer')
async function copyLink(){
 const url=giftURL()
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
async function shareGift(){
 if(!navigator.share)return copyLink()
 try{
   await navigator.share({title:'Kwiaty dla Ciebie',url:giftURL().href})
 }catch(error){
   if(error?.name!=='AbortError')await copyLink()
 }
}
$('#copy').onclick=copyLink
$('#send').onclick=shareGift
}
for(const button of document.querySelectorAll('[data-pdf]'))button.onclick=async()=>{
 const title=button.innerHTML
 button.disabled=true
 button.textContent='Zapisuję…'
 try{
   await document.fonts.ready
   await downloadGift(size,color,visit=>{
     finishWriting()
     if(!dialog.open)renderLetter(values(),settings,true)
     visitPages(visit)
   },scene?.portrait)
 }catch(error){
   console.warn(error)
   alert('Nie udało się zapisać PDF. Otwórz list i pobierz strony jako PNG.')
 }finally{button.disabled=false;button.innerHTML=title}
}
try{
 scene=await import('./bouquet.js')
 update()
 if(!recipient)$('#save').hidden=false
}catch(err){
 console.warn(err)
 $('#reset').hidden=true
 $('#hint').textContent='Podgląd 2D · opakowanie jest przykładowe'
 const image=new Image()
 image.alt='Bukiet róż'
 $('#stage').replaceChildren(image)
 scene={update:(s,c)=>image.src='./rose'+s+c+'.webp'}
 update()
}

bindGallery({
 scene,values,recipient,finishIntro,options:()=>({size,color,evening,settings}),
 pages(visit){
   renderLetter(values(),settings,true)
   visitPages(visit)
 },
 replay(){cancelPresentation();present()}
})
if(waiting)present()
}
