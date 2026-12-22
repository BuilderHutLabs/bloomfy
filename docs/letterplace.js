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
// The small button by the scene: its name for screen readers, and the short
// text it shows once the recipient has not found the letter for a while.
export const HINT_DELAY=10000
export function hintFor({mode,open},read){
 if(read)return {label:'Przeczytaj ponownie',text:''}
 return {label:'Przeczytaj list',text:open?'Dotknij listu':mode===2?'Dotknij bilecika':'Dotknij pieczęci'}
}
