import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from '../docs/three.js'
import {clearRibbon,envelopePose,ribbonTail} from '../docs/wrapping.js'

function checkBack(card,depth){
 card.updateMatrixWorld()
 const inverse=card.matrixWorld.clone().invert()
 for(const side of [-1,1])for(let i=0;i<=52;i++)for(let j=0;j<=16;j++){
   const point=ribbonTail(side,i/52,j/16,(...xyz)=>new Vector3(...xyz))
   assert.ok(point.applyMatrix4(inverse).z < -depth/2-.03)
 }
}

test('Both tails stay behind the envelope at all 36 positions',()=>{
 const card=new Object3D()
 for(let angle=0;angle<36;angle++){
   envelopePose(card,angle)
   checkBack(card,.045)
 }
})

test('The small tag clears both ribbon tails',()=>{
 const tag=new Object3D()
 tag.position.set(.82,-5.85,1.95)
 tag.rotation.set(-.08,.1,-.14)
 clearRibbon(tag)
 checkBack(tag,.025)
})
