// The creator's steps in the lantern mode (bukiet.html?lampiony): "Lampion" first, then only the steps the chosen
// gift needs (GIFT in lanternlink.js: 0 letter, 1 bouquet, 2 both, 3 words), then sending.
import {GIFT,WORDS_MAX} from './lanternlink.js'
import {cleanWords as clean} from './wordscode.js'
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

// Where a reload of the creator resumes. Only the gift, its words and the step outlive it; the bouquet and the letter
// start over, so it goes no further than the first step that composes them (the lantern for words), and a step the
// gift does not have falls back first (nearestStep).
export function resumeStep(gift,step){
 const steps=lanternSteps(gift),first=steps.length>2?steps[1]:'lantern'
 const near=nearestStep(gift,step)
 return steps.indexOf(near)>steps.indexOf(first)?first:near
}

// Where going from one step to another lands: a hidden step is passed by in the direction of travel.
export function skipStep(gift,from,to){
 const steps=lanternSteps(gift)
 if(steps.includes(to))return to
 if(ALL.indexOf(to)>ALL.indexOf(from))return ALL.slice(ALL.indexOf(to)).find(step=>steps.includes(step))
 return nearestStep(gift,to)
}

// The lantern's words as they travel: at most WORDS_MAX characters (see cleanWords in wordscode.js).
export const cleanWords=text=>clean(text,WORDS_MAX)
