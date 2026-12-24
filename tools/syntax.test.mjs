// Every script in docs/ is loaded by the browser as an ES module. A syntax error
// there (for example a duplicate const left by a merge) silently drops the page
// to its 2D fallback, so parse each one as a module. `node --check file.js`
// is not enough: without a package.json it may not parse the file as a module.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const docs = new URL('../docs/', import.meta.url)
const scripts = readdirSync(docs).filter(name => name.endsWith('.js'))

for (const name of scripts) {
  test(`${name} parses as an ES module`, () => {
    const run = spawnSync(process.execPath, ['--input-type=module', '--check'], {
      input: readFileSync(new URL(name, docs)),
      encoding: 'utf8'
    })
    assert.equal(run.status, 0, run.stderr.split('\n').slice(0, 5).join('\n'))
  })
}

// iPhones before iOS 16.4 cannot parse a regex lookbehind: the whole module fails to load there.
test('no script uses a regex lookbehind',()=>{
  const uses=scripts.filter(name=>/\(\?<[!=]/.test(readFileSync(new URL(name,docs),'utf8')))
  assert.deepEqual(uses,[])
})
// iPhones before iOS 15.4 have no Array.at: a galaxy that uses it falls back to the still picture.
test('no galaxy script uses .at()',()=>{
  const galaxy=scripts.filter(name=>/^(gx-|galaktyka|galaxylink|wordscode|send)/.test(name))
  assert.ok(galaxy.length>10)
  assert.deepEqual(galaxy.filter(name=>/\.at\(/.test(readFileSync(new URL(name,docs),'utf8'))),[])
})
