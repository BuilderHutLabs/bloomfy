import test from 'node:test'
import assert from 'node:assert/strict'
import {photoLayout,photoCenter,parsePhoto,photoPrefix} from '../docs/letterplace.js'

test('v8 preserves placement and nested gift including attachments',()=>{
 for(const align of [0,1,2])for(const height of [0,5,70,100]){
   const position={align,height}
   for(const gift of ['v3.DATA.1...PHOTO.w','v5.1.v3.DATA','v6.1034.v3.DATA','v7.10342100.v4.DATA']){
     assert.deepEqual(parsePhoto('#'+photoPrefix(position)+gift),{position,rest:'#'+gift})
   }
 }
 for(const bad of ['#v8.310.v3.A','#v8.1101.v3.A','#v8.170.v8.A','#v8.110.v1.A']){
   assert.throws(()=>parsePhoto(bad))
 }
})

test('old gifts keep their original offset and new photos start higher',()=>{
 assert.equal(parsePhoto('#v3.A').position,null)
 assert.deepEqual(photoCenter(null,218,218,370,277),[450,428.5])
 assert.ok(photoCenter({align:1,height:70},218,218,370,277)[1]<428.5)
})

test('frame and tape stay within the page above the greeting',()=>{
 for(const top of [197,240,370])for(const [w,h] of [[218,218],[354,100],[80,218],[354,218]]){
   for(const align of [0,1,2])for(const height of [0,70,100]){
     const [x,y]=photoCenter({align,height},w,h,top,277)
     assert.ok(x-w/2-20>=100&&x+w/2+20<=800)
     assert.ok(y-h/2-32>=180)
     assert.ok(y+h/2+22+(w/2+12)*.05<top+277+5)
   }
 }
})

test('photo, greeting and remaining rows move together without clipping the signature',()=>{
 for(const top of [197,204,240,370])for(const [w,h] of [[218,218],[354,100],[80,218],[354,218]]){
   const rows=1200-2*top-277
   for(const align of [0,1,2]){
     const low=photoLayout({align,height:0},w,h,top,277)
     for(const height of [20,70,100]){
       const high=photoLayout({align,height},w,h,top,277)
       assert.ok(high.y<low.y)
       assert.ok(Math.abs((low.textTop-high.textTop)-(low.y-high.y))<1e-6)
       assert.ok(high.textTop>high.y+h/2+22+(w/2+12)*.05)
     }
     assert.ok(low.textTop+rows<=1020)
   }
   assert.equal(photoLayout(null,w,h,top,277).textTop,top+277)
 }
})
