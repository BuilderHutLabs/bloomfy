import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULT_LETTER,parseV7,v7Prefix,isDefaultLetter,normalizeLetter,envelopeLabel,aroundBouquet} from '../docs/letterplace.js'

test('parseV7 reads scene and letter settings and returns the standard gift',()=>{
  assert.deepEqual(parseV7('#v7.10302105.v2.AAA'),{
    evening:1,color:0,wrap:3,ribbon:0,letter:{mode:2,open:1,angle:5},rest:'#v2.AAA'
  })
})

test('parseV7 ignores other versions',()=>{
  assert.equal(parseV7('#v6.1030.v2.AAA'),null)
  assert.equal(parseV7('#v2.AAA'),null)
})

test('parseV7 rejects malformed prefixes',()=>{
  for(const hash of ['#v7.16302100.v2.A','#v7.10302136.v2.A','#v7.10302100.v5.A','#v7.1030210.v2.A','#v7.10402100.v2.A'])
    assert.throws(()=>parseV7(hash),Error,hash)
})

test('v7Prefix round-trips through parseV7',()=>{
  const scene={evening:1,color:5,wrap:2,ribbon:4},letter={mode:3,open:0,angle:35}
  const parsed=parseV7('#'+v7Prefix(scene,letter)+'v2.X')
  assert.deepEqual(parsed,{...scene,letter,rest:'#v2.X'})
  assert.equal(v7Prefix({evening:1,color:0,wrap:3,ribbon:0},{mode:2,open:1,angle:5}),'v7.10302105.')
})

test('isDefaultLetter is true only for an envelope by the bouquet with a seal',()=>{
  assert.equal(isDefaultLetter(DEFAULT_LETTER),true)
  assert.equal(isDefaultLetter({mode:0,open:0,angle:0}),false)
  assert.equal(isDefaultLetter({mode:1,open:1,angle:0}),false)
  assert.equal(isDefaultLetter({mode:1,open:0,angle:3}),false)
})

test('normalizeLetter moves a table letter next to the bouquet without the candlelit table',()=>{
  assert.deepEqual(normalizeLetter({mode:3,open:1,angle:4},0),{mode:1,open:1,angle:4})
  assert.deepEqual(normalizeLetter({mode:3,open:1,angle:4},1),{mode:3,open:1,angle:4})
})

test('envelopeLabel trims the greeting and shortens long ones',()=>{
  assert.equal(envelopeLabel('Kochana Aniu,'),'Kochana Aniu')
  assert.equal(envelopeLabel('  Mamo ,  '),'Mamo')
  const long=envelopeLabel('a'.repeat(30))
  assert.equal([...long].length,22)
  assert.ok(long.endsWith('…'))
})

test('aroundBouquet turns clockwise from the front in 10 degree steps',()=>{
  const close=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9,a+' vs '+b))
  close(aroundBouquet(0,2,1),[0,1,2])
  close(aroundBouquet(9,2,1),[2,1,0])
})

test('hintFor names what to tap and stays quiet once the letter was read',async()=>{
  const {hintFor,HINT_DELAY}=await import('../docs/letterplace.js')
  assert.equal(HINT_DELAY,10000)
  assert.deepEqual(hintFor({mode:1,open:0},false),{label:'Przeczytaj list',text:'Dotknij pieczęci'})
  assert.deepEqual(hintFor({mode:3,open:0},false),{label:'Przeczytaj list',text:'Dotknij pieczęci'})
  assert.deepEqual(hintFor({mode:2,open:0},false),{label:'Przeczytaj list',text:'Dotknij bilecika'})
  assert.deepEqual(hintFor({mode:1,open:1},false),{label:'Przeczytaj list',text:'Dotknij listu'})
  assert.deepEqual(hintFor({mode:1,open:0},true),{label:'Przeczytaj ponownie',text:''})
})
