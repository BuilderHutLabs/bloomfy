import test from 'node:test'
import assert from 'node:assert/strict'
import {modeFromHash} from '../docs/cardmode.js'

const names = ['Bukiet', 'Życzenia', 'List', 'Zaproszenie']

test('#zaproszenie opens the invitation template', () => {
  assert.equal(modeFromHash('#zaproszenie', names), 'Zaproszenie')
})

test('the hash is matched regardless of case', () => {
  assert.equal(modeFromHash('#ZAPROSZENIE', names), 'Zaproszenie')
})

test('no hash keeps the first template', () => {
  assert.equal(modeFromHash('', names), 'Bukiet')
})

test('an unknown hash keeps the first template', () => {
  assert.equal(modeFromHash('#cos', names), 'Bukiet')
})
