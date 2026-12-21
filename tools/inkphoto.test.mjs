// Testy wycinania podpisu ze zdjęcia. Uruchom: node --test tools/
import test from 'node:test'
import assert from 'node:assert/strict'
import {extractInk, inkBox, cropRgba, trimToInk, dragCrop, fitBox} from '../docs/inkphoto.js'

// Kartka 200 × 100: jasny papier z cieniem po prawej (jasność 235 → 150) i ciemna kreska 20 × 4 w (60, 48).
function paperWithStroke({stroke = true} = {}) {
  const w = 200, h = 100, d = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4
    const paper = 235 - (85 * x) / w
    const ink = stroke && x >= 60 && x < 80 && y >= 48 && y < 52
    d[i] = ink ? 30 : paper; d[i + 1] = ink ? 40 : paper; d[i + 2] = ink ? 120 : paper; d[i + 3] = 255
  }
  return {d, w, h}
}
const alphaAt = (d, w, x, y) => d[(y * w + x) * 4 + 3]

test('extractInk makes paper transparent even in a shadow', () => {
  const {d, w, h} = paperWithStroke()
  const ink = extractInk(d, w, h)
  assert.equal(alphaAt(ink, w, 10, 10), 0)
  assert.equal(alphaAt(ink, w, 190, 90), 0)
})

test('extractInk keeps the pen line opaque and keeps its blue tint', () => {
  const {d, w, h} = paperWithStroke()
  const ink = extractInk(d, w, h)
  const i = (50 * w + 70) * 4
  assert.equal(ink[i + 3], 255)
  assert.ok(ink[i + 2] > ink[i], 'blue stays blue')
})

test('extractInk does not change the source buffer', () => {
  const {d, w, h} = paperWithStroke()
  const copy = d.slice()
  extractInk(d, w, h)
  assert.deepEqual(d, copy)
})

test('inkBox frames the stroke with a margin', () => {
  const {d, w, h} = paperWithStroke()
  const box = inkBox(extractInk(d, w, h), w, h, 0.03)
  assert.deepEqual(box, {x: 54, y: 42, w: 32, h: 16})
})

test('inkBox and trimToInk return null on a blank page', () => {
  const {d, w, h} = paperWithStroke({stroke: false})
  const ink = extractInk(d, w, h)
  assert.equal(inkBox(ink, w, h, 0.03), null)
  assert.equal(trimToInk(ink, w, h), null)
})

test('cropRgba clamps the frame to the image', () => {
  const {d, w, h} = paperWithStroke()
  const part = cropRgba(d, w, h, {x: 190, y: 90, w: 50, h: 50})
  assert.equal(part.width, 10)
  assert.equal(part.height, 10)
  assert.equal(part.data.length, 10 * 10 * 4)
})

test('trimToInk keeps only the ink plus a small margin', () => {
  const {d, w, h} = paperWithStroke()
  const t = trimToInk(extractInk(d, w, h), w, h)
  assert.equal(t.width, 28)
  assert.equal(t.height, 12)
})

test('dragCrop moves inside the photo and keeps a minimum size', () => {
  const r = {x: 10, y: 10, w: 50, h: 30}
  assert.deepEqual(dragCrop(r, 'move', 500, -500, 200, 100), {x: 150, y: 0, w: 50, h: 30})
  assert.deepEqual(dragCrop(r, 'se', -100, -100, 200, 100, 10), {x: 10, y: 10, w: 10, h: 10})
  assert.deepEqual(dragCrop(r, 'nw', -50, -50, 200, 100), {x: 0, y: 0, w: 60, h: 40})
})

test('fitBox scales the signature into 640 × 200 without stretching', () => {
  assert.deepEqual(fitBox(1000, 200, 600, 188), {width: 600, height: 120})
  assert.deepEqual(fitBox(300, 300, 600, 188), {width: 188, height: 188})
  assert.deepEqual(fitBox(100, 40, 600, 188), {width: 100, height: 40})
})
