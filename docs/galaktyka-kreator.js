// The creator of a galaxy gift: a look and a few optional words, all on one screen. The link is a v10 link.
import {STYLE,WORDS_MAX,v10Hash,readDraft} from './galaxylink.js'
import {cleanWords,fitWords} from './wordscode.js'
import {showStill} from './gx-still.js'
import {bindSend} from './send.js'
const $=id=>document.getElementById(id)
const SAVED='bloomfy-galaktyka'
let draft=readDraft(null)
try{draft=readDraft(sessionStorage.getItem(SAVED))}catch{}

const send=bindSend({title:()=>'Gwiazda dla Ciebie',url(){
 const url=new URL('./galaktyka.html',location.href)
 url.hash=v10Hash(draft)
 return url
}})
const styles=[...$('styles').children]          // in the order of STYLE
function show(){
 styles.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===draft.style)))
 $('still').classList.toggle('gx-studio--rose',draft.style===STYLE.ROSE)
 showStill($('still'),$('stillWords'),draft.style,cleanWords(draft.words,WORDS_MAX))
 $('wordsCount').textContent=[...draft.words].length+' / '+WORDS_MAX
}
// a change makes the link copied before an old one, so what the page says about it goes away
function change(part){
 draft={...draft,...part}
 try{sessionStorage.setItem(SAVED,JSON.stringify(draft))}catch{}
 send.reset();show()
}
styles.forEach((b,i)=>b.onclick=()=>change({style:i}))
$('words').value=draft.words
$('words').oninput=()=>{
 const input=$('words'),fit=fitWords(input.value,input.selectionStart,WORDS_MAX)
 if(fit.text!==input.value){input.value=fit.text;input.setSelectionRange(fit.caret,fit.caret)}
 change({words:fit.text})
}
show()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
