// A quiet, original arpeggio. Sound only starts from a button press.
let audio,bus,loop
function silence(){
 clearInterval(loop)
 if(bus){
   const old=bus
   old.gain.setTargetAtTime(0,audio.currentTime,.045)
   setTimeout(()=>old.disconnect(),350)
   bus=null
 }
 for(const button of document.querySelectorAll('[data-music]')){
   button.textContent='♫ Włącz muzykę'
   button.setAttribute('aria-pressed','false')
 }
}
function phrase(){
 const chords=[[50,57,62,66,69,66,64,57],[47,54,59,62,66,69,66,62],
               [43,50,59,62,71,69,66,62],[45,52,61,64,69,64,61,57]]
 const start=audio.currentTime+.04
 chords.flat().forEach((note,i)=>{
   const at=start+i*.5
   for(const [partial,level] of [[1,1],[2.003,.17],[3.008,.055]]){
     const osc=audio.createOscillator(),gain=audio.createGain()
     osc.frequency.value=440*2**((note-69)/12)*partial
     gain.gain.setValueAtTime(0,at)
     gain.gain.linearRampToValueAtTime(level*(i%4===0?.104:.075),at+.024)
     gain.gain.exponentialRampToValueAtTime(.0001,at+3.1/partial)
     osc.connect(gain).connect(bus)
     osc.start(at)
     osc.stop(at+3.2/partial)
   }
 })
}
for(const button of document.querySelectorAll('[data-music]'))button.onclick=async()=>{
 if(bus)return silence()
 try{
   audio??=new AudioContext()
   await audio.resume()
   if(bus)return
   bus=audio.createGain()
   bus.connect(audio.destination)
   phrase()
   loop=setInterval(phrase,16000)
   for(const b of document.querySelectorAll('[data-music]')){
     b.textContent='♫ Wyłącz muzykę'
     b.setAttribute('aria-pressed','true')
   }
 }catch{
   silence()
   button.textContent='Dźwięk niedostępny'
 }
}
window.addEventListener('pagehide',silence)
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
export {silence}
