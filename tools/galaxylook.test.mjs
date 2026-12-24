// The galaxy's two looks (docs/gx-look.js), the flight's clock and the film's grade: what can be checked without WebGL.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {LOOKS,chooseLook} from '../docs/gx-look.js'
import {makeFilm} from '../docs/gx-film.js'
import {makeFilm as makeLampFilm} from '../docs/lamp-film.js'
const fake={capabilities:{isWebGL2:true}}

test('both looks define the same settings',()=>{
  assert.deepEqual(Object.keys(LOOKS[0]).sort(),Object.keys(LOOKS[1]).sort())
})
for(const [style,start,land] of [[0,2,15.5],[1,5.5,36]])
  test(`the flight of look ${style} starts, lands and never goes back`,async()=>{
    chooseLook(style)
    const {progress,START,LAND}=await import('../docs/gx-shared.js?look='+style)
    assert.deepEqual([START,LAND],[start,land])
    assert.equal(progress(0),0);assert.equal(progress(land),1)
    let last=0;for(let t=0;t<=land;t+=.1){const p=progress(t);assert.ok(p>=last);last=p}
  })
test('the glass grade changes the film, the rose keeps the film of Lampiony',()=>{
  const plain=makeLampFilm(fake).finalMat.fragmentShader
  chooseLook(1);assert.equal(makeFilm(fake).finalMat.fragmentShader,plain)
  chooseLook(0);const glass=makeFilm(fake).finalMat.fragmentShader
  assert.equal(LOOKS[0].grade.length,4)
  for(const [from,to] of LOOKS[0].grade){assert.equal(plain.split(from).length,2,from);assert.ok(glass.includes(to))}
})
