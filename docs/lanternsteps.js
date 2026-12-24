// The creator's steps in the lantern mode (bukiet.html?lampiony): "Lampion" first, then only the steps the chosen
// gift needs (GIFT in lanternlink.js: 0 letter, 1 bouquet, 2 both, 3 words), then sending.
import {GIFT,WORDS_MAX} from './lanternlink.js'
const ALL=['lantern','flowers','letter','preview']

export function lanternSteps(gift){
 return ALL.filter(step=>step==='lantern'||step==='preview'||
  step==='flowers'&&(gift===GIFT.BOUQUET||gift===GIFT.BOTH)||
  step==='letter'&&(gift===GIFT.LETTER||gift===GIFT.BOTH))
}

// The step itself if the gift has it, else the nearest earlier one it has; anything unknown is the lantern.
export function nearestStep(gift,step){
 const steps=lanternSteps(gift)
 for(let i=ALL.indexOf(step);i>=0;i--)if(steps.includes(ALL[i]))return ALL[i]
 return 'lantern'
}

// Where going from one step to another lands: a hidden step is passed by in the direction of travel.
export function skipStep(gift,from,to){
 const steps=lanternSteps(gift)
 if(steps.includes(to))return to
 if(ALL.indexOf(to)>ALL.indexOf(from))return ALL.slice(ALL.indexOf(to)).find(step=>steps.includes(step))
 return nearestStep(gift,to)
}

// The words as they travel: trimmed and at most WORDS_MAX characters, counted in code points so an emoji is never
// cut in half; half an emoji left by an input's maxlength (it counts UTF-16 units) is dropped.
const LONE=/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g
export function cleanWords(text){
 return [...String(text||'').replace(LONE,'').trim()].slice(0,WORDS_MAX).join('').trim()
}
