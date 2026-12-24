// When the star opens (docs/gx-touch.js): once, only after arrival, and by itself if nobody touches it.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeTouch} from '../docs/gx-touch.js'

test('the star opens once, and only after arrival',()=>{
  const touch=makeTouch({land:15.5,tapFrom:14})
  assert.equal(touch.open(10),false);assert.equal(touch.since(10),-1)
  assert.equal(touch.open(16),true);assert.equal(touch.open(17),false)
  assert.equal(touch.since(18),2)
})
test('it opens by itself 12 seconds after arrival',()=>{
  const touch=makeTouch({land:15.5,tapFrom:14})
  assert.equal(touch.tick(27.4),false);assert.equal(touch.tick(27.5),true);assert.equal(touch.tick(40),false)
  touch.reset();assert.equal(touch.since(40),-1)
})
