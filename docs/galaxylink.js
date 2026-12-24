// Galaxy gifts: v10.SC.<words>. S look (STYLE), C the flower's colour (always 0 for now). The words are optional and
// there is no gift inside: the flower is the gift.
import {encodeWords,decodeWords,cleanWords} from './wordscode.js'
export const STYLE={GLASS:0,ROSE:1}
export const WORDS_MAX=40
const V10=/^#v10\.([01])(0)\.([A-Za-z0-9_-]*)$/

export function v10Hash({style,words}){
  if(style!==STYLE.GLASS&&style!==STYLE.ROSE)throw new Error('bad v10 style')
  return `v10.${style}0.${encodeWords(cleanWords(words,WORDS_MAX))}`
}
// null for any other link; a v10 link that cannot be read throws
export function parseV10(hash){
  if(!/^#v10\./.test(hash))return null
  const m=V10.exec(hash)
  if(!m)throw new Error('bad v10 link')
  let words
  try{words=decodeWords(m[3])}catch{throw new Error('bad v10 words')}
  if([...words].length>WORDS_MAX)throw new Error('words too long')
  return {style:+m[1],color:+m[2],words}
}
// what the creator kept in sessionStorage: {style, words}, or the default when there is nothing usable
export function readDraft(json){
  try{
    const {style,words}=JSON.parse(json)
    if((style===STYLE.GLASS||style===STYLE.ROSE)&&typeof words==='string')return {style,words}
  }catch{}
  return {style:STYLE.GLASS,words:''}
}
