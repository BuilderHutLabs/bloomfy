// Where the letter sits in the scene and how it is written into v7 links.
// v7.<scene><rose><wrap><ribbon><place><opening><angle 00-35>.<v2|v3|v4 gift>
export const DEFAULT_LETTER=Object.freeze({mode:1,open:0,angle:0})
export const NO_LETTER=0,BY_BOUQUET=1,ON_RIBBON=2,ON_TABLE=3
const PREFIX=/^#v7\.([01])([0-5])([0-3])([0-4])([0-3])([01])([0-2]\d|3[0-5])\.(?=v[234]\.)/

export function parseV7(hash){
 if(!hash.startsWith('#v7.'))return null
 const m=hash.match(PREFIX)
 if(!m)throw Error('Bad v7 prefix')
 const [evening,color,wrap,ribbon,mode,open,angle]=m.slice(1).map(Number)
 return {evening,color,wrap,ribbon,letter:{mode,open,angle},rest:'#'+hash.slice(m[0].length)}
}

export function v7Prefix({evening,color,wrap,ribbon},{mode,open,angle}){
 return 'v7.'+evening+color+wrap+ribbon+mode+open+String(angle).padStart(2,'0')+'.'
}

export function isDefaultLetter({mode,open,angle}){
 return mode===DEFAULT_LETTER.mode&&open===DEFAULT_LETTER.open&&angle===DEFAULT_LETTER.angle
}

// The folded note needs the candlelit table to lie on.
export function normalizeLetter(letter,evening){
 return letter.mode===ON_TABLE&&!evening?{...letter,mode:BY_BOUQUET}:{...letter}
}

export function envelopeLabel(greeting){
 const text=[...String(greeting).trim().replace(/[\s,]+$/,'')]
 return text.length>22?text.slice(0,21).join('')+'…':text.join('')
}

// angle counts 10 degree steps clockwise (seen from above) starting at the front (+Z).
export function aroundBouquet(angle,radius,y){
 const a=angle*Math.PI/18
 return [radius*Math.sin(a),y,radius*Math.cos(a)]
}
// The small envelope button by the scene: its name for screen readers.
export function hintFor(_letter,read){
 return read?'Przeczytaj ponownie':'Przeczytaj list'
}

// v8 wraps a photo gift, keeping the scene and attachments in their original format.
export const defaultPhoto=Object.freeze({align:1,height:70})
export function photoPrefix({align,height}){
 return 'v8.'+align+height+'.'
}
export function parsePhoto(hash){
 if(!hash.startsWith('#v8.'))return {position:null,rest:hash}
 const match=hash.match(/^#v8\.([012])(100|[1-9]?\d)\.(?=v[3-7]\.)/)
 if(!match)throw Error('Bad photo position')
 return {position:{align:Number(match[1]),height:Number(match[2])},rest:'#'+hash.slice(match[0].length)}
}

// Coordinates on the 900 x 1200 sheet.
export function photoCenter(position,width,height,top,rowHeight){
 const center=top+rowHeight/2
 if(!position)return [450,center-Math.min(80,Math.max(0,top-180))]
 const x=450+(position.align-1)*(305-width/2)
 const highest=180+height/2+32
 const lowest=center+Math.max(0,(218-height)/2)
 return [x,lowest-Math.max(0,lowest-highest)*position.height/100]
}

// Keep the greeting attached to the bottom of the frame. On a full page
// only use the spare bottom margin, leaving room for the signature.
export function photoLayout(position,width,height,top,rowHeight){
 const [x,y]=photoCenter(position,width,height,top,rowHeight)
 const gap=Math.min(58,44+Math.max(0,top-197))
 const textTop=position?y+height/2+gap:top+rowHeight
 return {x,y,textTop}
}

// The gift inside a v1-v8 link, read without touching the page: its scene, the letter's place, the text,
// the letter's look and its attachments, still encoded for extras.restore(). Throws on anything malformed.
const SIZES=[3,7,12],LIMITS=[60,500,50]
export function parseGift(hash){
 const legacy=hash.startsWith('#v1.')
 let evening=0,letter=null,settings=[0,0,0]
 const {position,rest}=parsePhoto(hash)
 hash=rest
 // v7 adds the letter's place to the v6 scene; the rest is a standard gift.
 const placed=parseV7(hash)
 if(placed){
   evening=placed.evening
   letter=normalizeLetter(placed.letter,evening)
   hash=placed.rest
 }
 // v6 sets the scene of a standard gift; v5.1 is the candlelit scene with a complete standard gift,
 // including any v3/v4 attachments.
 const custom=hash.match(/^#v6\.([01])([0-5])([0-3])([0-4])\.(?=v[234]\.)/)
 if(custom){
   evening=Number(custom[1])
   hash='#'+hash.slice(custom[0].length)
 }
 if(hash.startsWith('#v5.')){
   if(!/^#v5\.1\.v[234]\./.test(hash))throw Error()
   evening=1
   hash='#'+hash.slice(6)
 }
 if(!/^#v[1-4]\./.test(hash))throw Error()
 const [payload,...attachments]=hash.slice(4).split('.')
 const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload),x=>x.charCodeAt(0))))
 if(!Array.isArray(data)||data.length!==(legacy?5:8)||!SIZES.includes(data[0])||![0,1,2].includes(data[1])||
   LIMITS.some((max,i)=>typeof data[i+2]!=='string'||data[i+2].length>max))throw Error()
 if(!legacy){
   if(data.slice(5).some((n,i)=>!Number.isInteger(n)||n<0||n>=[4,3,4][i]))throw Error()
   settings=data.slice(5)
 }
 const extended=/^#v[34]\./.test(hash)
 if(position&&!extended)throw Error()
 const color=placed?placed.color:custom?Number(custom[2]):data[1]
 return {
   legacy,evening,letter,settings,position,
   size:data[0],color,
   wrap:placed?placed.wrap:custom?Number(custom[3]):0,
   ribbon:placed?placed.ribbon:custom?Number(custom[4]):color,
   text:data.slice(2,5),
   // v3/v4: sprig.initials.strokes.photo.format[.ink], for extras.restore(attachments,version,position)
   version:extended?hash.slice(1,3):null,
   attachments:extended?decodeURIComponent(attachments.join('.')):null
 }
}
