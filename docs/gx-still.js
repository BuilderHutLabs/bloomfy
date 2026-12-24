// The finished flower as a picture, with the sender's words on it: what the recipient sees when the flight cannot be
// played, and what the creator shows. box holds a <picture>; words is the element the words go into.
export function showStill(box,words,style,text){
 const source=box.querySelector('source')
 if(source)source.srcset=`gx-still-${style}-wide.webp`
 box.querySelector('img').src=`gx-still-${style}.webp`
 box.hidden=false
 words.textContent=text
 words.classList.add('still')
 words.classList.toggle('on',!!text)
}
