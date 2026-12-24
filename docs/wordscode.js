// The sender's words as they travel in a link: base64url of UTF-8, so they never hold a dot. Used by v9 (lanterns)
// and v10 (galaxy) links.
export const encodeWords=text=>{
  const bytes=new TextEncoder().encode(text);let bin=''
  for(const b of bytes)bin+=String.fromCharCode(b)
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
export const decodeWords=s=>{
  const bin=atob(s.replace(/-/g,'+').replace(/_/g,'/'))
  return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))
}

// Trimmed and at most max characters, counted in code points so an emoji is never cut in half; half an emoji left by
// an input's maxlength (it counts UTF-16 units) is dropped.
// (with the u flag a pair is one character, so this finds only halves)
const LONE=/[\uD800-\uDFFF]/gu
export function cleanWords(text,max){
 return [...String(text||'').replace(LONE,'').trim()].slice(0,max).join('').trim()
}
