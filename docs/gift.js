import {setEvening} from './evening.js'
import {renderLetter,visitPages} from './paper.js'
import {downloadGift} from './keepsake.js'
import {bindGallery} from './gallery.js'
import {readGift,writeLetter,finishWriting} from './reading.js'
import {extras,bindExtras} from './extras.js'
import {icon} from './icons.js'
import {photoPrefix,DEFAULT_LETTER,v7Prefix,isDefaultLetter,normalizeLetter,envelopeLabel,hintFor} from './letterplace.js'
import {GIFT,WORDS_MAX,v9Prefix} from './lanternlink.js'
import {lanternSteps,resumeStep,skipStep,cleanWords} from './lanternsteps.js'
import {paintStill} from './lanternstill.js'
const $=s=>document.querySelector(s)
const recipient=!!$('#gift')
// bukiet.html?lampiony: the creator of a lantern gift (lampiony.html). Its first step "Lampion" picks what the lantern
// brings (GIFT) and its words; only the steps that gift needs are shown, and the link is a v9 link.
const lanterns=!recipient&&new URLSearchParams(location.search).has('lampiony')
const fields=['to','message','from'].map((id,i)=>recipient?{maxLength:[60,500,50][i],value:''}:$('#'+id))
const sizes=[3,7,12]
let size=7,color=0,evening=0,wrap=0,ribbon=0,scene
// Whether the gift has a letter, where it lies and how it opens (see letterplace.js).
let letter={...DEFAULT_LETTER}
const fallbackTone=()=>[0,1,2,2,1,1][color]
const roseNames=['Rubin','Pudrowy','Kremowy','Biel','Brzoskwinia','Bez']
let settings=[0,0,0],legacy=false
const fallback=['Dla Ciebie','Cieszę się, że jesteś!','']
const values=()=>fields.map((field,i)=>field.value.trim()||fallback[i])
const choiceGroups=['papers','typeface','ink']
// In the letter step the preview shows the page; choosing where the letter lies shows the scene.
function peekScene(on){
 if(on)document.body.dataset.peek='scene'
 else delete document.body.dataset.peek
}
function refresh(){
 peekScene(false)
 choiceGroups.forEach((id,group)=>document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===settings[group]))))
 const count=$('#messageCount')
 if(count)count.textContent=fields[1].value.length+' / '+fields[1].maxLength
 renderLetter(values(),settings)
 if(!recipient)placeLetter()
}
function bindTabs(){
 const tabs=[...document.querySelectorAll('[role=tab]')]
 const select=tab=>{
   peekScene(false)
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
bindLetterOptions()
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
     // the lantern page has no candlelit scene
     evening=lanterns?0:light
     settings=style.slice()
     update()
     refresh()
     $('#occasionInfo').textContent='Zestaw „'+name+'” wczytany.'+(lanterns&&!lanternHas('letter')?'':' Treść zmienisz w kroku „List”.')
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
 placeLetter()
}
// The sender's choice is kept as is; the table needs the candlelit scene to show.
function placeLetter(){
 const shown=normalizeLetter(letter,evening)
 scene?.setLetter?.(shown,envelopeLabel(values()[0]),extras.initials,settings[0])
 if(!recipient)return refreshLetterOptions()
 const open=$('[data-open]'),signoff=$('#signoff')
 open.hidden=!letter.mode
 // Without a signature the page heading already says "Dla Ciebie".
 signoff.hidden=!!letter.mode||!fields[2].value.trim()
 signoff.textContent=fields[2].value.trim()
 const label=hintFor(shown,read)
 open.setAttribute('aria-label',label)
 open.title=label
 trackSeal()
}
// Until the letter is first opened its seal glows softly (#beckon).
function trackSeal(){
 const glow=$('#beckon')
 if(!glow)return
 const spot=recipient&&!read&&!opening&&!dialog.open&&!$('.studio').matches('.showing,.ceremony')&&scene?.sealAt?.()
 glow.hidden=!spot
 if(!spot)return
 // Measured against #stage: the glow's layer has the same box and drift.
 const box=$('#stage').getBoundingClientRect(),ring=glow.firstChild
 ring.style.left=spot.x-box.left+'px'
 ring.style.top=spot.y-box.top+'px'
 ring.style.setProperty('--r',Math.max(11,spot.r*1.2)+'px')
}
let lastPlace=DEFAULT_LETTER.mode
const hasLetter=()=>letter.mode>0
function refreshLetterOptions(){
 const on=letter.mode>0
 $('#withLetter').setAttribute('aria-checked',String(on))
 $('#tabText').dataset.letter=$('#tabLook').dataset.letter=on?'1':'0'
 document.querySelectorAll('#places button').forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(letter.mode===i+1))
   b.disabled=i===2&&!evening
 })
 document.querySelectorAll('#opening button').forEach((b,i)=>b.setAttribute('aria-pressed',String(letter.open===i)))
 $('#placeHint').textContent=letter.mode===3&&!evening?'Na stole leży tylko przy świecy. Wybierz sceneria „Przy świecy” w kroku Bukiet.':
   letter.mode===2?'Bilecik wisi przy kokardzie.':'Przeciągnij list na podglądzie, aby go przesunąć.'
}
function bindLetterOptions(){
 $('#withLetter').onclick=()=>{
   if(letter.mode){lastPlace=letter.mode;letter={...letter,mode:0}}
   else letter={...letter,mode:lastPlace}
   peekScene(true)
   placeLetter()
 }
 document.querySelectorAll('#places button').forEach((b,i)=>b.onclick=()=>{letter={...letter,mode:i+1};peekScene(true);placeLetter()})
 document.querySelectorAll('#opening button').forEach((b,i)=>b.onclick=()=>{letter={...letter,open:i};peekScene(true);placeLetter()})
 // Drag the letter on the preview to move it around the bouquet or along the table.
 const stage=$('#stage')
 let drag=null
 stage.addEventListener('pointerdown',e=>{
   const shown=normalizeLetter(letter,evening)
   if(lanterns||!(shown.mode===1||shown.mode===3)||!scene?.letterAt?.(e.clientX,e.clientY))return
   e.stopPropagation()
   e.preventDefault()
   drag={x:e.clientX,angle:letter.angle,id:e.pointerId}
   stage.setPointerCapture(e.pointerId)
 },{capture:true})
 stage.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return
   const step=Math.round((e.clientX-drag.x)/12)
   const angle=normalizeLetter(letter,evening).mode===3?Math.max(0,Math.min(35,drag.angle+step)):((drag.angle+step)%36+36)%36
   if(angle!==letter.angle){letter={...letter,angle};placeLetter()}
 })
 const end=e=>{if(drag&&e.pointerId===drag.id){stage.releasePointerCapture?.(e.pointerId);drag=null}}
 stage.addEventListener('pointerup',end)
 stage.addEventListener('pointercancel',end)
}
const order=()=>lanterns?lanternSteps(lantern.gift):['flowers','letter','preview']
let reached=0
function markSteps(step){
 const steps=order()
 const index=steps.indexOf(step)
 if(index<0)return
 reached=Math.max(reached,index)
 document.querySelectorAll('.stepper li').forEach(li=>{
   const button=li.querySelector('button'),i=steps.indexOf(button.dataset.nav)
   // in the lantern mode the steps the gift does not need are hidden, and the rest numbered 1, 2, 3…
   li.hidden=i<0
   if(i<0){li.removeAttribute('aria-current');li.classList.remove('done');return}
   if(lanterns)li.querySelector('b').textContent=i+1
   if(i===index)li.setAttribute('aria-current','step')
   else li.removeAttribute('aria-current')
   li.classList.toggle('done',i<index)
   button.disabled=i>reached||lanterns&&i>0&&!lanternReady()
 })
}
// ---------- the lantern mode ----------
// gift: GIFT.*, words: as typed (cleanWords() is what travels); both, and the step, outlive a reload of the tab.
const SAVED='bloomfy-lampion'
let lantern={gift:GIFT.BOTH,words:'',step:'lantern'}
if(lanterns)try{
 const saved=JSON.parse(sessionStorage.getItem(SAVED))
 if([0,1,2,3].includes(saved?.gift))lantern={gift:saved.gift,words:String(saved.words||''),step:saved.step}
}catch{}
function saveLantern(){
 try{sessionStorage.setItem(SAVED,JSON.stringify(lantern))}catch{}
}
const lanternHas=step=>lanternSteps(lantern.gift).includes(step)
// the words gift needs words; whitespace alone is none
const lanternReady=()=>lantern.gift!==GIFT.WORDS||!!cleanWords(lantern.words)
const giftNames=['List','Bukiet','Bukiet i list','Napis']
const giftInfo=['Lampion przyniesie list w kopercie.','Lampion przyniesie Twój bukiet. Odbiorca obejrzy go z bliska.',
 'Lampion przyniesie Twój bukiet i list.','Lampion przyniesie Twoje słowa, napisane na nim odręcznie.']
// labels of the buttons that move between the steps, by the step they lead to
const backLabels={lantern:'Lampion',flowers:'Bukiet',letter:'Edytuj list'}
const nextLabels={flowers:'Dalej: wybierz róże',letter:'Dalej: napisz list'}
function relabel(button,text){
 const node=[...button.childNodes].find(n=>n.nodeType===3)
 if(node)node.data=text
}
const notice=$('#preview .notice p')
const noticeText=notice?.textContent
function refreshLantern(){
 const gift=lantern.gift
 document.querySelectorAll('#lanternGift button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===gift)))
 $('#lanternInfo').textContent=giftInfo[gift]
 $('#wordsField').hidden=gift!==GIFT.WORDS
 const words=cleanWords(lantern.words)
 $('#wordsCount').textContent=[...lantern.words].length+' / '+WORDS_MAX
 // the words in the lantern's handwriting (Caveat); the lantern breaks them into lines to fit its band
 const look=$('#wordsLook')
 look.textContent=words
 look.hidden=!words
 $('#lantern [data-go]').disabled=!lanternReady()
 const step=document.body.dataset.step
 for(const section of document.querySelectorAll('.panel section')){
   const id=section.id
   for(const button of section.querySelectorAll(':scope>[data-go]')){
     const to=skipStep(gift,id,button.dataset.go)
     relabel(button,button.classList.contains('link--back')?backLabels[to]:
       to==='preview'?(id==='letter'?'Dalej: zaklej kopertę':'Dalej: wyślij lampion'):nextLabels[to])
   }
 }
 // without a letter there is nothing to read, and without a bouquet nothing of the scene to keep
 $('#preview [data-open]').hidden=!lanternHas('letter')
 $('[data-keep]').hidden=!lanternHas('flowers')
 if(notice)notice.textContent=lanternHas('letter')?noticeText:'Prezent jest zapisany tylko w linku. Nie trzymamy go na serwerze, więc wyślij go tylko adresatowi.'
 markSteps(step)
}
function chooseGift(gift){
 if(gift===lantern.gift)return
 lantern={...lantern,gift}
 // the letter goes with the gift; it lies by the bouquet in the preview, as under the lantern
 letter={...DEFAULT_LETTER,mode:lanternHas('letter')?DEFAULT_LETTER.mode:0}
 // a new gift is walked through again from here
 reached=0
 $('#occasionInfo').textContent=lanternHas('letter')?'Bukiet i list do własnej edycji':'Bukiet do własnej edycji'
 saveLantern()
 refreshLantern()
 placeLetter()
 showStill(document.body.dataset.step)
}
// The lantern step, and sending a gift without a bouquet, show a still of the lantern with that gift; the words gift's
// lantern has the sender's words written on it, as they will read on lampiony.html.
function showStill(step){
 // only the creator in the lantern mode has the still (dlaciebie.html has none)
 if(!lanterns)return false
 const still=step==='lantern'||step==='preview'&&!lanternHas('flowers')
 const image=$('#lanternStill')
 if(still)paintStill(image,lantern.gift,cleanWords(lantern.words))
 image.hidden=!still
 if(still)document.body.dataset.still=''
 else delete document.body.dataset.still
 return still
}
function bindLantern(){
 document.title='Bloomfy — lampion z prezentem'
 // the lantern page has no scene of its own (no candle), no letter place and no way to open it, and the lantern
 // gift says itself whether a letter comes
 $('#scenes').closest('fieldset').hidden=true
 $('#withLetter').closest('.switch-row').hidden=true
 document.querySelectorAll('#tabLook .letter-only').forEach(f=>f.hidden=true)
 $('#flowers .link--back').hidden=false
 $('#occasionInfo').textContent=lanternHas('letter')?'Bukiet i list do własnej edycji':'Bukiet do własnej edycji'
 document.querySelectorAll('#lanternGift button').forEach((b,i)=>b.onclick=()=>chooseGift(i))
 const input=$('#lanternWords')
 // maxlength counts UTF-16 units: room for WORDS_MAX emoji, and the limit itself is kept in characters below
 input.maxLength=2*WORDS_MAX
 input.value=lantern.words
 input.oninput=()=>{
   const chars=[...input.value]
   if(chars.length>WORDS_MAX)input.value=chars.slice(0,WORDS_MAX).join('')
   lantern={...lantern,words:input.value}
   saveLantern()
   refreshLantern()
   showStill(document.body.dataset.step)
 }
 letter={...DEFAULT_LETTER,mode:lanternHas('letter')?DEFAULT_LETTER.mode:0}
 refreshLantern()
}
function show(step){
 document.body.dataset.paper=settings[0]
 document.body.dataset.step=step
 if(lanterns){
   lantern={...lantern,step}
   saveLantern()
   refreshLantern()
 }
 markSteps(step)
 if(step==='letter')refresh()
 for(const section of document.querySelectorAll('section'))section.hidden=section.id!==step
 if(!recipient){
   const roses=size+' '+(size===3?'róże':'róż')+' · '+roseNames[color]
   if(step==='preview')$('#summary').textContent=!lanterns?roses+(evening?' · Przy świecy':''):
     'Lampion · '+(lantern.gift===GIFT.WORDS?'Napis „'+cleanWords(lantern.words)+'”':giftNames[lantern.gift]+(lanternHas('flowers')?' · '+roses:''))
   $('#url').hidden=true
   $('[role=status]').textContent=''
 }
 window.scrollTo(0,0)
 cancelPresentation()
 const still=showStill(step)
 if((step==='preview'||step==='gift')&&!still)present()
}
async function loadGift(){
 if(!recipient)return true
 try{
  const gift=await readGift(location.hash)
  legacy=gift.legacy
  evening=gift.evening
  if(gift.letter)letter=gift.letter
  settings=gift.settings
  size=gift.size
  color=gift.color
  wrap=gift.wrap
  ribbon=gift.ribbon
  fields.forEach((f,i)=>f.value=gift.text[i])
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
 // a lantern gift without a bouquet is read over its lantern, as on lampiony.html
 if(lanterns&&!lanternHas('flowers')){
   const image=new Image()
   paintStill(image,lantern.gift,cleanWords(lantern.words))
   garden.replaceChildren(image)
 }else if(scene?.backdrop){
   scene.backdrop(canvas)
   garden.replaceChildren(canvas)
 }else{
   const image=new Image()
   image.src='./rose'+size+color+'.webp'
   garden.replaceChildren(image)
 }
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let introTimer,openTimer,waiting=false,read=false
// Only the creator's preview has a skip button; elsewhere a stand-in keeps the calls simple.
const skipButton=$('#skip')||{hidden:true}
function finishIntro(){
 waiting=false
 $('.studio').classList.remove('waiting')
 clearTimeout(introTimer)
 scene?.stop?.()
 $('.studio').classList.remove('showing')
 $('#petals').replaceChildren()
 skipButton.hidden=true
 if(recipient)trackSeal()
}
function present(){
 read=false
 if(recipient)placeLetter()
 finishIntro()
 if(motion.matches)return
 if(!scene){waiting=true;$('.studio').classList.add('waiting');return}
 const palette=[['#ff8992','#b00738'],['#ffded9','#df748e'],['#fffdf3','#dfb67c'],['#ffffff','#eee1d4'],['#ffdbc3','#f48252'],['#e9ccff','#985abd']][color]
 const studio=$('.studio')
 studio.classList.add('showing')
 skipButton.hidden=false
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
// The recipient's quiet "watch again" line (shown by reading.js) goes back to the bouquet's entrance.
const again=$('#again')
let replaying=false
if(again)again.onclick=()=>{replaying=true;dialog.close()}
function displayLetter(){
 clearTimeout(openTimer)
 openTimer=null
 envelope.classList.remove('opening','from-scene','note')
 skipButton.hidden=true
 const parts=values()
 // With the 3D scene the dimmed bouquet stays visible behind the letter.
 const inScene=recipient&&!!scene?.liftLetter
 dialog.classList.toggle('inScene',inScene)
 // The dialog's backdrop takes over the dimming from the stage.
 $('.studio').classList.remove('ceremony','leaving')
 if(inScene)garden.replaceChildren()
 else frameBouquet()
 writeLetter(parts,settings,{legacy,color})
}
// opening: lifting the letter; putting: returning it. generation: bumped on cancel.
let opening=false,putting=false,generation=0
async function openLetter(){
 if(opening||putting||openTimer||dialog.open||!letter.mode)return
 finishIntro()
 if(!scene?.liftLetter){
   // 2D fallback: the DOM envelope opens over the picture, as before.
   if(read||motion.matches)return displayLetter()
   envelope.classList.add('opening')
   skipButton.hidden=false
   openTimer=setTimeout(displayLetter,1480)
   return
 }
 opening=true
 trackSeal()
 const mine=++generation
 try{
   const spot=await scene.liftLetter()
   if(mine!==generation)return
   // A sealed envelope or note breaks its seal; a tag or an open letter goes straight to reading.
   if(spot&&!read&&!motion.matches&&!letter.open&&letter.mode!==2){
     const studio=$('.studio').getBoundingClientRect()
     envelope.style.setProperty('--x',spot.x-studio.left+'px')
     envelope.style.setProperty('--y',spot.y-studio.top+'px')
     envelope.style.setProperty('--w',spot.width+'px')
     envelope.style.setProperty('--a',spot.angle+'rad')
     envelope.classList.toggle('note',letter.mode===3)
     envelope.classList.add('opening','from-scene')
     $('.studio').classList.add('ceremony')
     scene.hideLetter()
     skipButton.hidden=false
     openTimer=setTimeout(displayLetter,1480)
   }else{
     scene.hideLetter()
     dialog.classList.add('fade')
     displayLetter()
   }
 }finally{opening=false}
}
function cancelPresentation(){
 generation++
 scene?.resetLetter?.()
 $('.studio')?.classList.remove('ceremony','leaving')
 finishIntro()
 clearTimeout(openTimer)
 openTimer=null
 envelope.classList.remove('opening','from-scene','note')
}
function skipAnimation(){
 if(!openTimer)return finishIntro()
 displayLetter()
 finishWriting()
 dialog.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).forEach(a=>a.finish())
}
skipButton.onclick=skipAnimation
// A tap on the scene, or Escape, ends the bouquet's entrance or the seal breaking.
const animating=()=>!!openTimer||$('.studio').classList.contains('showing')
$('.studio').addEventListener('pointerdown',()=>{if(animating())skipAnimation()},true)
addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&animating())skipAnimation()})
dialog.onclose=async()=>{
 read=true
 finishWriting()
 garden.replaceChildren()
 if(replaying){
   // Straight back to the bouquet's entrance, without putting the letter down first.
   replaying=false
   dialog.classList.remove('fade')
   return replayGift()
 }
 placeLetter()
 dialog.classList.remove('fade')
 if(scene?.restLetter){
   const studio=$('.studio')
   studio.classList.add('ceremony','leaving')
   putting=true
   try{await scene.restLetter()}
   finally{putting=false}
   studio.classList.remove('ceremony','leaving')
   $('[data-open]')?.focus({preventScroll:true})
 }
}
function replayGift(){
 cancelPresentation()
 window.scrollTo(0,0)
 present()
}
for(const button of document.querySelectorAll('[data-replay]'))button.onclick=replayGift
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
// Tapping the letter in the scene opens it; dragging still turns the bouquet.
{
 const stage=$('#stage')
 stage.addEventListener('drawn',trackSeal)
 addEventListener('resize',trackSeal)
 let down=null
 stage.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
 stage.addEventListener('pointerup',e=>{
   if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return
   down=null
   if(recipient&&scene?.letterAt?.(e.clientX,e.clientY))openLetter()
 })
 stage.addEventListener('pointermove',e=>{
   if(e.buttons||!scene?.letterAt)return
   stage.style.cursor=recipient&&scene.letterAt(e.clientX,e.clientY)?'pointer':''
 })
}
function go(step){
 if(lanterns){
   // the words gift goes no further without words; a step the gift does not need is passed by
   if(step!=='lantern'&&!lanternReady())return
   step=skipStep(lantern.gift,document.body.dataset.step,step)
 }
 if(step==='preview'){
   if($('#letter [data-go=preview]')?.disabled)return
   fields.forEach((field,i)=>field.value=values()[i])
 }
 show(step)
}
for(const button of document.querySelectorAll('[data-go]'))button.onclick=()=>go(button.dataset.go)
for(const button of document.querySelectorAll('[data-nav]'))button.onclick=()=>go(button.dataset.nav)
// A reload lands on the step it left, but no further than the first step that composes the gift: the bouquet and the
// letter start over (resumeStep). Without words it is the lantern.
if(lanterns){
 bindLantern()
 const step=lanternReady()?resumeStep(lantern.gift,lantern.step):'lantern'
 reached=order().indexOf(step)
 show(step)
}
// The lantern gift: the v9 prefix (gift, rose colour, paper, ribbon, scene, words) around the same v2/v3/v4 gift
// (and v8 photo) as below, never in v5/v6/v7: the lantern page has no scene, candle or letter place to set. The rose
// count and fallback tone always travel in the v2; without a letter its text is empty and nothing is attached.
function lanternURL(){
 const withLetter=lanternHas('letter')
 const text=withLetter?values():['','','']
 const bytes=new TextEncoder().encode(JSON.stringify([size,fallbackTone(),...text,...settings]))
 const attachments=withLetter?extras.serialize():''
 const payload=btoa(String.fromCharCode(...bytes))
 let gift=attachments?extras.version+'.'+payload+'.'+attachments:'v2.'+payload
 if(withLetter&&extras.photo)gift=photoPrefix(extras.position)+gift
 const words=lantern.gift===GIFT.WORDS?cleanWords(lantern.words):''
 const url=new URL('./lampiony.html',location.href)
 url.hash=v9Prefix({gift:lantern.gift,color,wrap,ribbon,scene:0},words)+gift
 return url
}
function giftURL(){
 if(lanterns)return lanternURL()
 const shown=normalizeLetter(letter,evening)
 // Without a letter only the signature travels.
 const text=shown.mode?values():['','',values()[2]]
 const bytes=new TextEncoder().encode(JSON.stringify([size,fallbackTone(),...text,...settings]))
 const url=new URL('./dlaciebie.html',location.href)
 const attachments=extras.serialize()
 const payload=btoa(String.fromCharCode(...bytes))
 url.hash=attachments?extras.version+'.'+payload+'.'+attachments:'v2.'+payload
 if(!isDefaultLetter(shown))url.hash=v7Prefix({evening,color,wrap,ribbon},shown)+url.hash.slice(1)
 else if(color>2||wrap||ribbon!==color)url.hash='v6.'+evening+color+wrap+ribbon+'.'+url.hash.slice(1)
 else if(evening)url.hash="v5.1."+url.hash.slice(1)
 if(shown.mode&&extras.photo)url.hash=photoPrefix(extras.position)+url.hash.slice(1)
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
   await navigator.share({title:lanterns?'Lampion dla Ciebie':'Kwiaty dla Ciebie',url:giftURL().href})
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
     if(!hasLetter())return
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
 // Without WebGL the envelope rests in a corner of the picture and opens as before.
 if(recipient){
   $('.studio').classList.toggle('flat-letter',letter.mode>0)
   envelope.onclick=openLetter
 }
}

bindGallery({
 scene,values,recipient,finishIntro,options:()=>({size,color,evening,settings}),
 pages(visit){
   if(!hasLetter())return
   renderLetter(values(),settings,true)
   visitPages(visit)
 },
 hasLetter,
 replay(){cancelPresentation();present()}
})
if(waiting)present()
}
