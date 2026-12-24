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

export function giftPage(hash){
  if(/^#v[1-8]\./.test(hash))return 'dlaciebie.html'
  if(/^#v9\./.test(hash))return 'lampiony.html'
  return null
}
