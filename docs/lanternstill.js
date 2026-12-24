// The creator's still of a lantern gift (bukiet.html?lampiony): lantern-<gift>.webp, a frame of lampiony.html as
// their lantern comes back with that gift. lantern-3.webp is the words gift's frame with the written band left blank:
// the sender's own words are written on it here, as they type, by paintWords, the painter the lantern itself uses
// (wordsTexture in lamp-gift.js), so the still shows what the recipient will read, laid out the same way.
import {GIFT,paintWords} from './lanternlink.js'

// Where the lantern's 512x384 words canvas lies in lantern-3.webp (640x563 px), measured from the same frame with a
// grid written on it: the band's left and right edges (x at its top and its bottom), its top and bottom edges (y at
// its left, middle and right: the side bulges towards you) and how its rows bunch up towards the top (bend)
const BAND={left:[219.4,235],right:[408.8,400.3],top:[124.3,114.9,119.7],bottom:[295.1,288.4,290.6],bend:-.04}
// the ink darkens the lit paper to a deep warm brown, as the lantern's shader does (lamp-swarm.js)
const INK='#7a561a'
// the still is composed at this many times the image's size, so the words stay clear on a phone
const SCALE=2
const lerp=(a,b,t)=>a+(b-a)*t
// the value at u of the curve through three values at 0, .5 and 1
const curve=([a,m,b],u)=>a*(1-u)*(1-2*u)+4*m*u*(1-u)+b*u*(2*u-1)
// how far down the band (0-1) the canvas row at v (0-1) is written
const down=v=>v+BAND.bend*v*(1-v)

let base=null
function blank(){
 base??=new Promise((done,fail)=>{const image=new Image();image.onload=()=>done(image);image.onerror=fail;image.src='./lantern-3.webp'})
 base.catch(()=>{base=null})
 return base
}

// The words written on the blank lantern: a canvas SCALE times the image's size.
function compose(image,words){
 const W=image.naturalWidth*SCALE,H=image.naturalHeight*SCALE
 const still=document.createElement('canvas');still.width=W;still.height=H
 const c=still.getContext('2d')
 c.drawImage(image,0,0,W,H)
 const flat=document.createElement('canvas');flat.width=512;flat.height=384
 const f=flat.getContext('2d')
 paintWords(f,words)
 // the lantern's shader reads the canvas's red, whatever its alpha (an emoji is ink where it is red, a letter's
 // soft edge is full ink): the same here
 const data=f.getImageData(0,0,512,384),p=data.data
 for(let i=0;i<p.length;i+=4){const red=p[i+3]?p[i]:0;p[i]=p[i+1]=p[i+2]=255;p[i+3]=red}
 f.putImageData(data,0,0)
 // 1. each row of the words goes between the band's left and right edges at its height, and down as the band bends
 const rows=document.createElement('canvas');rows.width=W;rows.height=384
 const r=rows.getContext('2d')
 for(let y=0;y<384;y++){
  const v=(y+.5)/384,left=lerp(...BAND.left,v)*SCALE,right=lerp(...BAND.right,v)*SCALE
  const top=384*down(y/384),bottom=384*down((y+1)/384)
  r.drawImage(flat,0,y,512,1,left,top,right-left,bottom-top)
 }
 // 2. each column of that goes between the band's top and bottom edges where it stands
 const ink=document.createElement('canvas');ink.width=W;ink.height=H
 const k=ink.getContext('2d')
 const from=lerp(...BAND.left,.5),across=lerp(...BAND.right,.5)-from
 for(let x=Math.floor(Math.min(...BAND.left)*SCALE);x<Math.ceil(Math.max(...BAND.right)*SCALE);x++){
  const u=Math.max(0,Math.min(1,((x+.5)/SCALE-from)/across))
  const top=curve(BAND.top,u)*SCALE,bottom=curve(BAND.bottom,u)*SCALE
  k.drawImage(rows,x,0,1,384,x,top,1,bottom-top)
 }
 // 3. in ink, darkening the paper beneath
 k.globalCompositeOperation='source-in'
 k.fillStyle=INK;k.fillRect(0,0,W,H)
 c.globalCompositeOperation='multiply'
 c.drawImage(ink,0,0)
 return still
}

// Shows gift's still in img, with words (as they travel: cleanWords) written on it for the words gift; without
// words the lantern is blank. A still being written when the words change again is dropped.
const shown=new WeakMap()
export function paintStill(img,gift,words=''){
 const state=shown.get(img)||{job:0,url:''}
 shown.set(img,state)
 const job=++state.job
 const show=src=>{
  if(state.url&&state.url!==src)URL.revokeObjectURL(state.url)
  state.url=src.startsWith('blob:')?src:''
  if(img.getAttribute('src')!==src)img.src=src
 }
 const plain='./lantern-'+gift+'.webp'
 if(gift!==GIFT.WORDS||!words)return show(plain)
 // the blank lantern until the words are on it
 if(!state.url)show(plain)
 Promise.all([blank(),document.fonts.load('700 60px Caveat').catch(()=>{})]).then(([image])=>{
  if(job!==state.job)return
  compose(image,words).toBlob(blob=>{if(blob&&job===state.job)show(URL.createObjectURL(blob))},'image/jpeg',.92)
 }).catch(err=>console.warn(err))
}
