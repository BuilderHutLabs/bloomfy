// parseGift reads a v1-v8 gift link the way the recipient pages always have (gift.js before it moved here),
// so dlaciebie.html and the lantern page decode the same text, look and attachments.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseGift} from '../docs/letterplace.js'
import {parseV9} from '../docs/lanternlink.js'
import {parseV10} from '../docs/galaxylink.js'

const links=JSON.parse(readFileSync(new URL('../specs/fixtures/links.json',import.meta.url),'utf8'))
const v2=data=>'#v2.'+Buffer.from(JSON.stringify(data)).toString('base64')

test('a v1 link is a legacy letter with the default look',()=>{
  const gift=parseGift(links.v1)
  assert.equal(gift.legacy,true)
  assert.deepEqual(gift.settings,[0,0,0])
  assert.deepEqual(gift.text,['Dla Ciebie','Stary link v1','Ola'])
  assert.deepEqual([gift.size,gift.color,gift.wrap,gift.ribbon,gift.evening],[7,0,0,0,0])
  assert.equal(gift.letter,null)
  assert.equal(gift.attachments,null)
})

test('a v2 link carries text and look; the ribbon follows the rose colour',()=>{
  const gift=parseGift(links.v2_plain)
  assert.equal(gift.legacy,false)
  assert.deepEqual([gift.size,gift.color,gift.wrap,gift.ribbon],[3,1,0,1])
  assert.equal(gift.text[0],'Dla Ciebie')
  assert.deepEqual(gift.settings,[0,0,0])
  assert.deepEqual(parseGift(links.v2_styled).settings.length,3)
})

test('v3 attachments are handed on still encoded, with their version',()=>{
  const gift=parseGift(links.v3_extras)
  assert.equal(gift.version,'v3')
  assert.equal(gift.attachments,links.v3_extras.split('.').slice(2).join('.'))
  assert.equal(gift.position,null)
})

test('v7 places the letter; a table without candlelight falls back to the bouquet',()=>{
  assert.deepEqual(parseGift(links.v7_tag).letter,{mode:2,open:0,angle:0})
  const table=parseGift(links.v7_table)
  assert.equal(table.evening,1)
  assert.deepEqual(table.letter,{mode:3,open:1,angle:5})
  const day=parseGift('#v7.00003105.'+links.v7_table.split('.').slice(2).join('.'))
  assert.deepEqual(day.letter,{mode:1,open:1,angle:5})
  assert.deepEqual(parseGift(links.v7_none).letter.mode,0)
})

test('v6 and v5.1 set the scene around a standard gift',()=>{
  const plain=links.v2_plain.slice(1)
  assert.deepEqual((({evening,color,wrap,ribbon})=>[evening,color,wrap,ribbon])(parseGift('#v6.1324.'+plain)),[1,3,2,4])
  const candle=parseGift('#v5.1.'+plain)
  assert.deepEqual([candle.evening,candle.color,candle.ribbon],[1,1,1])
})

test('v8 adds the photo position to a v3/v4 gift',()=>{
  const gift=parseGift('#v8.270.'+links.v3_extras.slice(1))
  assert.deepEqual(gift.position,{align:2,height:70})
  assert.equal(gift.version,'v3')
})

test('the gift inside a v9 lantern link reads the same as on its own',()=>{
  const link=parseV9('#v9.00000..'+links.v3_extras.slice(1))
  assert.deepEqual(parseGift(link.rest),parseGift(links.v3_extras))
})

test('malformed gifts throw',()=>{
  const plain=links.v2_plain.slice(1)
  for(const hash of ['','#','#v9.00000..'+plain,'#v2.!!!','#v5.0.'+plain,'#v8.170.'+plain,
    '#v8.170.v7.00002000.'+plain,v2([5,0,'','','',0,0,0]),v2([7,3,'','','',0,0,0]),v2([7,0,'','','',4,0,0]),
    v2([7,0,'x'.repeat(61),'','',0,0,0]),v2([7,0,'','',''])])
    assert.throws(()=>parseGift(hash),Error,hash)
})

// Golden v9 lantern links, made the way the creator makes them (lanternURL in gift.js: v9Prefix around the v2/v3
// gift, a v8 photo prefix when the letter has a photo). Once main publishes v9 these must keep opening as they do.
test('golden v9 links open with exactly the gift they were sent with',()=>{
  const read=hash=>{const link=parseV9(hash),gift=parseGift(link.rest);return {link,gift}}
  const empty=['','','']
  const cases={
    v9_letter:{link:{gift:0,color:0,wrap:0,ribbon:0,scene:0,words:''},size:7,
      text:['Kochany Tomku,','Wypuszczam ten lampion dla Ciebie. Wróci z moim listem.','Twoja Ola'],settings:[2,1,0],version:null,position:null},
    v9_bouquet:{link:{gift:1,color:4,wrap:2,ribbon:3,scene:0,words:''},size:12,text:empty,settings:[0,0,0],version:null,position:null},
    v9_both:{link:{gift:2,color:5,wrap:1,ribbon:2,scene:0,words:''},size:3,
      text:['Kochana Mamo,','Na święta róże i list.','Ola'],settings:[1,0,1],version:null,position:null},
    v9_both_photo:{link:{gift:2,color:0,wrap:3,ribbon:4,scene:0,words:''},size:7,
      text:['Kochana Aniu,','Te róże są za wszystkie nasze niedzielne kawy.','Z miłością, Ola'],settings:[1,0,1],version:'v3',position:{align:1,height:70}},
    v9_words:{link:{gift:3,color:0,wrap:0,ribbon:0,scene:0,words:'Wesołych Świąt, Mamo 🎄'},size:7,text:empty,settings:[0,0,0],version:null,position:null},
  }
  for(const [name,want] of Object.entries(cases)){
    assert.ok(links[name],name+' is in links.json')
    const {link,gift}=read(links[name])
    const {rest,...prefix}=link
    assert.deepEqual(prefix,want.link,name)
    assert.equal(gift.size,want.size,name)
    assert.deepEqual(gift.text,want.text,name)
    assert.deepEqual(gift.settings,want.settings,name)
    assert.equal(gift.legacy,false,name)
    assert.equal(gift.version,want.version,name)
    assert.deepEqual(gift.position,want.position,name)
    assert.equal(gift.letter,null,name)
    assert.equal(gift.evening,0,name)
  }
  // the photo letter carries the creator's own attachments (signature, initials, photo), untouched
  assert.equal(read(links.v9_both_photo).gift.attachments,links.v3_extras.split('.').slice(2).join('.'))
  // the inner v2 keeps only the fallback rose colour (0-2); the bouquet's own colour is the prefix's
  assert.deepEqual([read(links.v9_bouquet).gift.color,read(links.v9_both).gift.color],[1,1])
})

// Golden v10 galaxy links: once main publishes v10 these must keep opening as they do.
test('golden v10 links open with exactly the look and words they were sent with',()=>{
  const cases={v10_glass:{style:0,words:''},v10_glass_words:{style:0,words:'hej, myślę o tobie'},v10_rose:{style:1,words:'Jesteś moją gwiazdą 🌟'}}
  for(const [name,want] of Object.entries(cases)){
    assert.ok(links[name],name+' is in links.json')
    assert.deepEqual(parseV10(links[name]),{...want,color:0},name)
  }
})
