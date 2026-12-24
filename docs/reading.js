// Reading the letter in the #reading dialog: the page writes itself by hand, then the quiet "watch again" line.
// Shared by the bouquet pages (gift.js) and the lantern page (lampiony.js); each page decides what opening and
// closing the dialog does to its own scene.
import {renderLetter,startInk,stopInk} from './paper.js'
import {enterLetter} from './ambience.js'
import {extras} from './extras.js'
import {parseGift} from './letterplace.js'

const $=s=>document.querySelector(s)
const dialog=$('#reading')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let writingTimer

// The gift inside a v1-v8 link, with its photo and signature decoded and ready to draw.
export async function readGift(hash){
 const gift=parseGift(hash)
 if(gift.attachments!==null)await extras.restore(gift.attachments,gift.version,gift.position)
 return gift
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
export function finishWriting(){
 stopInk()
 clearTimeout(writingTimer)
 dialog.classList.remove('writing')
 $('#finish').hidden=true
 showAgain()
}
// The recipient's quiet "watch again" line: once the writing ends, on the last page.
const again=$('#again')
function showAgain(){
 if(!again)return
 const next=$('#next')
 const last=!dialog.classList.contains('sheetMode')||!next||next.hidden||next.disabled
 again.hidden=!$('#finish').hidden||!last
}
for(const id of ['prev','next'])$('#'+id)?.addEventListener('click',showAgain)
// Opens the dialog and writes parts ([greeting, message, signature]) by hand in the sender's look;
// legacy (v1) letters are written in the text view, the rest on the 3D sheet.
export function writeLetter(parts,settings,{legacy=false,color=0}={}){
 if(again)again.hidden=true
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
$('#finish').onclick=finishWriting
// A tap skips handwriting without adding a permanent control over the page.
dialog.addEventListener('click',e=>{
 if(!$('#finish').hidden&&e.target.closest('#surface,article,.pagebar'))finishWriting()
})
