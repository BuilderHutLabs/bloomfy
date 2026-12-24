// The recipient's page of a galaxy gift (v10 link): reads the link, plays the flight in the sender's look and shows
// their words. Whatever cannot be played ends in a still of the finished flower with the same words.
// Diagnostics: those of gx-flight.js, and ?nogl acts as a device without WebGL.
import {parseV10,STYLE} from './galaxylink.js'
import {LOOK,chooseLook} from './gx-look.js'
import {showStill} from './gx-still.js'
const $=id=>document.getElementById(id)
const Q=new URLSearchParams(location.search)
if(Q.has('nogl')){
 const get=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/i.test(type)?null:get.call(this,type,...rest)}
}
addEventListener('hashchange',()=>location.reload())
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)

let link=null
try{link=parseV10(location.hash)}catch{}
if(link)play(link)
else{$('broken').hidden=false;$('loading').hidden=true}

async function play({style,words}){
 const rose=style===STYLE.ROSE
 document.body.classList.add(rose?'gx--rose':'gx--glass')
 if(rose){$('loading').firstChild.textContent='Zapalam gwiazdy…';$('star').textContent='Dotknij gwiazdy';$('again').textContent='Obejrzyj jeszcze raz'}
 let over=false
 const still=()=>{
  if(over)return
  over=true
  for(const id of ['stage','star','again','loading'])$(id).hidden=true
  $('hint').textContent=''
  showStill($('still'),$('words'),style,words)
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return still()
 chooseLook(style)
 try{
  const [{startFlight},ending]=await Promise.all([import('./gx-flight.js'),rose?import('./gx-rose.js'):import('./gx-glass.js')])
  const flight=await startFlight({words,ending,on:{
   hint:text=>{if(text)$('hint').textContent=text;$('hint').classList.toggle('on',!!text)},
   star:ready=>{$('star').hidden=!ready},
   // the words are in the page only once they are to be read, so a screen reader says them then
   words:shown=>{$('words').textContent=shown?words:'';$('words').classList.toggle('on',shown&&!!words)},
   again:shown=>{$('again').hidden=!shown},
   lost:still,
  }})
  $('star').onclick=flight.open
  $('again').onclick=flight.replay
  $('loading').classList.add('gone')
 }catch(err){console.error(err);still()}
}
