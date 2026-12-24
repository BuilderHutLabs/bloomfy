import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GIFT,WORDS_MAX,v9Prefix,parseV9,fitWords,giftPage} from '../docs/lanternlink.js'

test('v9Prefix round-trips every gift through parseV9',()=>{
  for(const gift of [0,1,2,3]){
    const p=parseV9('#'+v9Prefix({gift,wrap:2,ribbon:4,scene:0},gift===3?'Kocham Cię.':'')+'v2.X')
    assert.deepEqual(p,{gift,wrap:2,ribbon:4,scene:0,words:gift===3?'Kocham Cię.':'',rest:'#v2.X'})
  }
})
test('the words never put a dot into the prefix',()=>{
  assert.equal(v9Prefix({gift:3,wrap:0,ribbon:0,scene:0},'a.b.c').split('.').length,4)
})
test('parseV9 keeps a photo gift inside',()=>{
  assert.equal(parseV9('#'+v9Prefix({gift:0,wrap:0,ribbon:0,scene:0},'')+'v8.170.v3.A.B').rest,'#v8.170.v3.A.B')
})
test('parseV9 rejects bad prefixes and scene wrappers inside',()=>{
  for(const h of ['#v9.4000..v2.A','#v9.0050..v2.A','#v9.0001..v2.A','#v9.0000.v2.A','#v9.0000..v6.1030.v2.A','#v9.0000..v7.10302100.v2.A'])
    assert.throws(()=>parseV9(h),Error,h)
  assert.equal(parseV9('#v7.10302100.v2.A'),null)
})
test('v9Prefix refuses words longer than WORDS_MAX',()=>{
  assert.throws(()=>v9Prefix({gift:3,wrap:0,ribbon:0,scene:0},'x'.repeat(WORDS_MAX+1)))
})
test('fitWords splits into at most two lines and shrinks long words',()=>{
  assert.deepEqual(fitWords('Kocham Cię').lines,['Kocham','Cię'])
  assert.equal(fitWords('Kocham Cię').size,172)
  const long=fitWords('Najukochańsza na świecie')
  assert.equal(long.lines.length,2); assert.ok(long.size<172&&long.size>=84)
  assert.deepEqual(fitWords('  💛  ').lines,['💛'])
})
test('giftPage sends old gifts to dlaciebie and lantern gifts to lampiony',()=>{
  for(const h of ['#v1.A','#v2.A','#v5.1.v2.A','#v7.10302100.v2.A'])assert.equal(giftPage(h),'dlaciebie.html')
  assert.equal(giftPage('#v9.0000..v2.A'),'lampiony.html')
  assert.equal(giftPage('#zaproszenie'),null)
})
test('GIFT constants',()=>{
  assert.deepEqual(GIFT,{LETTER:0,BOUQUET:1,BOTH:2,WORDS:3})
})

// index.html and bukiet.html redirect from an inline classic script (it must run before paint
// and cannot import), so pin that copy to giftPage.
test('the inline head redirects behave like giftPage',()=>{
  const hashes=['#v1.A','#v2.A','#v5.1.v2.A','#v7.10302100.v2.A','#v8.170.v2.A','#v9.0000..v2.A','#zaproszenie','','#v10.A']
  const codes=[]
  for(const f of ['index.html','bukiet.html']){
    const html=readFileSync(new URL('../docs/'+f,import.meta.url),'utf8')
    const m=/<script>([^<]*location\.replace[^<]*)<\/script>/.exec(html)
    assert.ok(m,f+' has an inline redirect')
    codes.push(m[1])
    for(const hash of hashes){
      let to=null
      new Function('location',m[1])({hash,replace:u=>{to=u}})
      const page=giftPage(hash)
      assert.equal(to,page?page+hash:null,f+' '+hash)
    }
  }
  assert.equal(codes[0],codes[1])
})
