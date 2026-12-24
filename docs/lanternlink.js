// Lantern gifts: v9.GCWRS.<words>.<v2/v3/v4/v8 gift>. G gift (0 letter, 1 bouquet, 2 both, 3 words),
// C rose colour 0-5 (the inner v2 holds only 0-2, as fallbackTone() in gift.js), W wrap, R ribbon,
// S scene (always 0 for now). The words are base64url of UTF-8, so they never hold a dot.
export const GIFT={LETTER:0,BOUQUET:1,BOTH:2,WORDS:3}
export const WORDS_MAX=28
const PREFIX=/^#v9\.([0-3])([0-5])([0-3])([0-4])(0)\.([A-Za-z0-9_-]*)\.(?=v[2348]\.)/

const enc=text=>{
  const bytes=new TextEncoder().encode(text);let bin=''
  for(const b of bytes)bin+=String.fromCharCode(b)
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
const dec=s=>{
  const bin=atob(s.replace(/-/g,'+').replace(/_/g,'/'))
  return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))
}

// each field's highest value; a field outside its range would make a link parseV9 refuses
const MAX={gift:3,color:5,wrap:3,ribbon:4,scene:0}
export function v9Prefix({gift,color,wrap,ribbon,scene},words){
  for(const [field,n] of Object.entries({gift,color,wrap,ribbon,scene}))
    if(!Number.isInteger(n)||n<0||n>MAX[field])throw new Error('bad v9 '+field)
  const text=words||''
  if([...text].length>WORDS_MAX)throw new Error('words too long')
  return `v9.${gift}${color}${wrap}${ribbon}${scene}.${enc(text)}.`
}

export function parseV9(hash){
  if(!/^#v9\./.test(hash))return null
  const m=PREFIX.exec(hash)
  if(!m)throw new Error('bad v9 prefix')
  let words
  try{words=dec(m[6])}catch{throw new Error('bad v9 words')}
  if([...words].length>WORDS_MAX)throw new Error('words too long')
  return {gift:+m[1],color:+m[2],wrap:+m[3],ribbon:+m[4],scene:+m[5],words,rest:'#'+hash.slice(m[0].length)}
}

// At most two lines, broken at spaces; size is the font px for a 512x384 canvas.
export function fitWords(text){
  const words=String(text||'').trim().split(/\s+/).filter(Boolean)
  let lines=words
  if(words.length>2){
    let best=null
    for(let i=1;i<words.length;i++){
      const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ')
      const w=Math.max([...a].length,[...b].length)
      if(!best||w<best.w)best={w,lines:[a,b]}
    }
    lines=best.lines
  }
  const longest=Math.max(0,...lines.map(l=>[...l].length))
  const size=longest<=7?172:Math.max(84,Math.round(172*7/longest))
  return {lines,size}
}

// How the words are written on a 512x384 canvas, in the handwriting Bloomfy uses for letters (Caveat): on the
// recipient's lantern (wordsTexture in lamp-gift.js) and on the creator's still (lanternstill.js), so both say the
// same thing laid out the same way. fitWords gives two lines; a long text may also go on three, whichever lets the
// letters be bigger, so they can be read on a phone. Each layout is measured (measure(line, px): its width at px):
// the widest line fills the side (480 px), and the lines fit its height (330 px). Returns the lines, their font px,
// the step between lines, the first line's middle (top) and the flourish's height under them.
const WORDS_W=480,WORDS_H=330,WORDS_MAX_PX=172
export function wordsLayout(text,measure){
 const {lines:two,size}=fitWords(text)
 const sized=lines=>{
  const widest=Math.max(1,...lines.map(l=>measure(l,size)))
  return {lines,px:Math.floor(Math.min(WORDS_MAX_PX,size*WORDS_W/widest,WORDS_H/((lines.length-1)*.85+.95)))}
 }
 let best=sized(two)
 const three=threeLines(text)
 if(three){const alt=sized(three);if(alt.px>best.px)best=alt}
 const {lines,px}=best,step=px*.85,top=178-(lines.length-1)*step/2
 return {lines,px,step,top,flourish:Math.min(368,top+(lines.length-1)*step+px*.5+22)}
}
// the words on three lines broken at spaces, the longest line as short as it can be (null for fewer than 3 words)
function threeLines(text){
 const w=String(text||'').trim().split(/\s+/).filter(Boolean),len=l=>[...l].length
 if(w.length<3)return null
 let best=null
 for(let i=1;i<w.length-1;i++)for(let j=i+1;j<w.length;j++){
  const lines=[w.slice(0,i).join(' '),w.slice(i,j).join(' '),w.slice(j).join(' ')]
  const longest=Math.max(...lines.map(len))
  if(!best||longest<best.longest)best={longest,lines}
 }
 return best.lines
}
// Writes the words white on c, a 512x384 canvas's 2D context, with a flourish under them (Caveat must be loaded).
export function paintWords(c,text){
 const font=px=>`700 ${px}px Caveat, cursive`
 const {lines,px,step,top,flourish}=wordsLayout(text,(line,size)=>{c.font=font(size);return c.measureText(line).width})
 c.fillStyle=c.strokeStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.lineJoin=c.lineCap='round'
 c.lineWidth=9
 c.font=font(px)
 lines.forEach((line,i)=>{c.strokeText(line,256,top+i*step);c.fillText(line,256,top+i*step)})
 c.beginPath();c.moveTo(150,flourish);c.bezierCurveTo(220,flourish-20,300,flourish+22,362,flourish-8);c.stroke()
}

export function giftPage(hash){
  if(/^#v[1-8]\./.test(hash))return 'dlaciebie.html'
  if(/^#v9\./.test(hash))return 'lampiony.html'
  return null
}
