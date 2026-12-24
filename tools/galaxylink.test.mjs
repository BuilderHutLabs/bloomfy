// v10 galaxy links (docs/galaxylink.js): a look and the sender's optional words, nothing else.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {STYLE,WORDS_MAX,v10Hash,parseV10,readDraft} from '../docs/galaxylink.js'
import {encodeWords,fitWords} from '../docs/wordscode.js'

test('v10 round-trips both styles, Polish letters, dots and emoji',()=>{
  assert.deepEqual([STYLE,WORDS_MAX],[{GLASS:0,ROSE:1},40])
  for(const style of [0,1])for(const words of ['','Zażółć gęślą. Jaźń','myślę o tobie 🌌'])
    assert.deepEqual(parseV10('#'+v10Hash({style,words})),{style,color:0,words})
  assert.equal(v10Hash({style:0,words:''}),'v10.00.')
})
test('blank words are empty and half an emoji is dropped',()=>{
  assert.equal(v10Hash({style:0,words:'   '}),'v10.00.')
  assert.equal(parseV10('#'+v10Hash({style:1,words:'hej \uD83C'})).words,'hej')
})
test('words are cut to 40 characters, an emoji counting as one',()=>{
  assert.equal(parseV10('#'+v10Hash({style:0,words:'🌌'.repeat(50)})).words,'🌌'.repeat(40))
})
test('malformed v10 links throw, other links are null',()=>{
  const long=encodeWords('x'.repeat(41))
  for(const h of ['#v10.','#v10.20.','#v10.01.','#v10.00','#v10.00.a.b','#v10.00.a!','#v10.00._w','#v10.00.'+long])
    assert.throws(()=>parseV10(h),Error,h)
  for(const h of ['','#','#v1.x','#v9.00000..v2.A'])assert.equal(parseV10(h),null)
})
test('v10Hash refuses an unknown style',()=>{assert.throws(()=>v10Hash({style:2,words:''}))})
test('a saved draft survives, a broken one is the default',()=>{
  assert.deepEqual(readDraft('{"style":1,"words":"hej"}'),{style:1,words:'hej'})
  for(const bad of [null,'','{','null','[]','{"style":7}','{"style":0,"words":5}'])
    assert.deepEqual(readDraft(bad),{style:0,words:''},String(bad))
})
// the field's own limit: whole characters, as the counter shows them, and what is too much goes from where it was typed
test('a field takes 40 whole emoji, and typing in the middle never eats the end',()=>{
  const sky='🌌'.repeat(40)
  assert.deepEqual(fitWords(sky,80,40),{text:sky,caret:80})
  assert.deepEqual(fitWords(sky+'🌌',82,40),{text:sky,caret:80})
  assert.deepEqual(fitWords('abXcd',3,4),{text:'abcd',caret:2})
  assert.deepEqual(fitWords('a🌌🌌cd',5,4),{text:'a🌌cd',caret:3})
  assert.deepEqual(fitWords('hej ',4,40),{text:'hej ',caret:4})
})
