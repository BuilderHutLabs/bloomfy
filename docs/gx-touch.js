// When the star opens. Times are seconds on the story's clock: it may be touched from tapFrom, and opens by itself
// autoAfter seconds after landing, so nobody is left without the flower.
export function makeTouch({land,tapFrom,autoAfter=12}){
 let at=null
 const open=clock=>{if(at!==null||clock<tapFrom)return false;at=clock;return true}
 return {open,
  tick:clock=>clock>=land+autoAfter&&open(clock),
  since:clock=>at===null?-1:clock-at,
  // back to untouched, or (for the diagnostics) touched at a given moment
  reset(when=null){at=when}}
}
