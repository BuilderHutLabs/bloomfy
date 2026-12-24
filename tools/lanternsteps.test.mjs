import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lanternSteps,nearestStep,skipStep,cleanWords,resumeStep} from '../docs/lanternsteps.js'
import {WORDS_MAX} from '../docs/lanternlink.js'

test('lanternSteps shows only the steps each gift needs',()=>{
  assert.deepEqual(lanternSteps(0),['lantern','letter','preview'])
  assert.deepEqual(lanternSteps(1),['lantern','flowers','preview'])
  assert.deepEqual(lanternSteps(2),['lantern','flowers','letter','preview'])
  assert.deepEqual(lanternSteps(3),['lantern','preview'])
})
test('a step the gift does not have falls back to the nearest earlier one',()=>{
  assert.equal(nearestStep(1,'letter'),'flowers')
  assert.equal(nearestStep(3,'flowers'),'lantern')
  assert.equal(nearestStep(3,'letter'),'lantern')
  assert.equal(nearestStep(0,'flowers'),'lantern')
  assert.equal(nearestStep(2,'letter'),'letter')
  assert.equal(nearestStep(1,'preview'),'preview')
  // anything unknown (an old or edited saved step) starts at the lantern
  assert.equal(nearestStep(2,'gift'),'lantern')
  assert.equal(nearestStep(2,undefined),'lantern')
})
test('going to a hidden step skips on in the direction of travel',()=>{
  // forward: "Dalej" from the bouquet goes past the missing letter to sending
  assert.equal(skipStep(1,'flowers','letter'),'preview')
  assert.equal(skipStep(0,'lantern','flowers'),'letter')
  assert.equal(skipStep(3,'lantern','flowers'),'preview')
  // back: "Edytuj list" from sending lands on the step before it
  assert.equal(skipStep(1,'preview','letter'),'flowers')
  assert.equal(skipStep(0,'letter','flowers'),'lantern')
  assert.equal(skipStep(3,'preview','letter'),'lantern')
  // steps the gift has are kept
  assert.equal(skipStep(2,'flowers','letter'),'letter')
  assert.equal(skipStep(2,'preview','lantern'),'lantern')
})
test('the words travel trimmed, whole emoji only, at most WORDS_MAX characters',()=>{
  assert.equal(cleanWords('  Kocham Cię  '),'Kocham Cię')
  // only spaces is no words at all, so "Dalej" stays blocked
  assert.equal(cleanWords('   \n '),'')
  assert.equal(cleanWords(undefined),'')
  // an emoji is one character, and half of one (cut by maxlength) is dropped
  assert.equal(cleanWords('Kocham 🌹'),'Kocham 🌹')
  assert.equal(cleanWords('Kocham \uD83C'),'Kocham')
  const long='🌹'.repeat(WORDS_MAX+3)
  assert.equal([...cleanWords(long)].length,WORDS_MAX)
  assert.equal(cleanWords(long),'🌹'.repeat(WORDS_MAX))
})
// A reload keeps only the option, the words and the step: the bouquet and the letter start over, so it never lands
// past the first step that composes them (and never on sending what was not composed again).
test('a reload resumes no further than the first step that composes the gift',()=>{
  assert.equal(resumeStep(2,'preview'),'flowers')
  assert.equal(resumeStep(2,'letter'),'flowers')
  assert.equal(resumeStep(2,'flowers'),'flowers')
  assert.equal(resumeStep(1,'preview'),'flowers')
  assert.equal(resumeStep(0,'preview'),'letter')
  assert.equal(resumeStep(0,'letter'),'letter')
  // the words are kept, but the lantern step is where they are written
  assert.equal(resumeStep(3,'preview'),'lantern')
  assert.equal(resumeStep(2,'lantern'),'lantern')
  // Review Focus 5: a step the gift does not have still falls back first
  assert.equal(resumeStep(1,'letter'),'flowers')
  assert.equal(resumeStep(3,'flowers'),'lantern')
  assert.equal(resumeStep(2,undefined),'lantern')
})
