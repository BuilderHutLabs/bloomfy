// Sending a finished gift: #send shares its link (or copies it), #copy copies it, #inspect opens it as the recipient
// will see it, and #url shows it when the clipboard refuses. Shared by the bouquet's and the galaxy's creators.
// url() and title() are asked at the moment of the click. reset() puts away what the last copy left on the page.
const $=s=>document.querySelector(s)
export function bindSend({url,title}){
 const say=text=>{$('[role=status]').textContent=text}
 async function copyLink(){
  const link=url()
  try{
   await navigator.clipboard.writeText(link.href)
   say('Link skopiowany. Możesz go teraz wkleić do wiadomości.')
  }catch{
   const input=$('#url')
   input.hidden=false
   input.value=link.href
   input.select()
   say('Skopiuj zaznaczony link.')
  }
 }
 async function share(){
  if(!navigator.share)return copyLink()
  try{
   await navigator.share({title:title(),url:url().href})
  }catch(error){
   if(error?.name!=='AbortError')await copyLink()
  }
 }
 $('#inspect').onclick=()=>window.open(url().href,'_blank','noopener,noreferrer')
 $('#copy').onclick=copyLink
 $('#send').onclick=share
 return {reset(){$('#url').hidden=true;say('')}}
}
