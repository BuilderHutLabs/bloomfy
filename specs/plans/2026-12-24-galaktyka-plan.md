# Galaktyka Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring both galaxy animations into Bloomfy as one gift: a tile, a one-screen creator, a v10 link and a recipient page in two looks, Szkło and Róża.

**Architecture:** `galaktyka.js` reads the link and handles everything that is not 3D; it then picks the look and imports the engine (`gx-flight.js`) dynamically. The engine is the sketches' shared flight, with every difference between them in one table (`gx-look.js`), and one ending module per look, loaded only when chosen.

**Tech Stack:** Static HTML/CSS, ES modules, Three.js 0.188 from `docs/three.js`, `node --test`, Python 3 with Pillow for frame comparison. No build, no npm.

**Spec:** `specs/2026-12-24-galaktyka-design.md`

**Sources:** the approved sketches, outside the repo and read-only: `C:/Users/Admin/Desktop/dev/galaktyka-nowa` (glass) and `C:/Users/Admin/Desktop/dev/galaktyka-szkic` (rose).

## Global Constraints

- Branch `galaktyka` in the worktree `bloomfy-list`. Commit locally only: no push, no merge. Pushing `main` publishes the site and needs the user's own go-ahead.
- Commit messages carry no `Co-Authored-By: Claude` line.
- v1–v9 links keep opening exactly as today; old parsing is not changed.
- Do not edit `lamp-film.js`, `lamp-shared.js`, `three.js`, `core.js` or any `lamp-*.js`.
- **Old-cache rule:** a returning visitor's old service worker serves the old copy of every file it knows. So `galaktyka.html` and `galaktyka-kreator.html` may import or link only files that are new in this branch, or files that stay byte-identical to `42ed747`. The one exception is `bloomfy.css`: these pages link it, but must look right with its `42ed747` version, so their CSS goes in `galaktyka.css` and only the start screen's tile may change `bloomfy.css`. `cleanWords` is imported from `wordscode.js`, never from `lanternsteps.js`.
- New files lie flat in `docs/`. Every one is added to the list in `sw.js`. `cacheName` becomes `bloomfy-v71` in `sw.js`, `tools/check.py` and `AGENTS.md` (once, in Task 1).
- No external resources. UI text is Polish. Creator UI uses the classes and tokens of `bloomfy.css`.
- Szkło gets no glitter, no glowing handwriting and no colour beyond the sketch.
- After every task: `node --test tools/*.test.mjs` all pass, and `python tools/check.py` prints `OK`.
- Test servers and Chrome: stop only the ones you started, by process id.

## Review Focus

1. A returning visitor whose old service worker is still active opens a v10 link: the page works on that first visit (Task 6).
2. The words are only spaces, or half an emoji cut by the input's limit: treated as empty or cleaned, never a broken link (Task 1).
3. The WebGL context is lost mid-flight, as iPhones do when memory is short: the finished flower and the words appear, not a black screen (Task 4).
4. The viewer taps the star, its button and the star again in quick succession, or taps before arriving: the flower opens once, and only after arrival (Task 4).
5. The sender edits the words after copying: the old link and "Link skopiowany" do not stay on screen as if current (Task 5).

## Files

| File | Responsibility |
|---|---|
| `docs/wordscode.js` | text ↔ base64url and cleaning, shared by v9 and v10 |
| `docs/galaxylink.js` | v10 links and the creator's saved draft |
| `docs/gx-look.js` | the table of differences and the chosen look |
| `docs/gx-shared.js`, `gx-sky.js`, `gx-nebula.js`, `gx-meadow.js` | the flight's layers |
| `docs/gx-film.js` | Bloomfy's film with the look's grade |
| `docs/gx-glass.js`; `docs/gx-rose.js`, `gx-words.js` | the two endings |
| `docs/gx-flight.js` | scene, camera, touch, clock |
| `docs/galaktyka.html`, `galaktyka.js`, `galaktyka.css` | recipient page; the CSS also serves the creator |
| `docs/galaktyka-kreator.html`, `galaktyka-kreator.js` | creator |
| `docs/send.js` | send, copy and inspect, shared with `gift.js` |
| `docs/gx-sky.webp`, `gx-galaxy.webp`, `gx-clouds.webp` | baked pictures |
| `docs/gx-still-0.webp`, `gx-still-0-wide.webp`, `gx-still-1.webp`, `gx-still-1-wide.webp`, `galaxy-tile.webp` | stills (0 glass, 1 rose) and the tile |
| `tools/galaktyka/shots.mjs`, `compare.py` | frames, baking, comparison with the sketches |

---

### Task 1: The v10 link

**Files:**
- Create: `docs/wordscode.js`, `docs/galaxylink.js`, `tools/galaxylink.test.mjs`
- Modify: `docs/lanternlink.js`, `docs/lanternsteps.js`, `docs/index.html:8`, `docs/bukiet.html` (head redirect), `docs/sw.js`, `tools/check.py`, `tools/lanternlink.test.mjs`, `tools/giftlink.test.mjs`, `specs/fixtures/links.json`, `AGENTS.md`

**Interfaces:**
- Produces, `wordscode.js`: `encodeWords(text): string`, `decodeWords(code): string` (throws on bad input), `cleanWords(text, max): string`.
- Produces, `galaxylink.js`: `STYLE={GLASS:0,ROSE:1}`, `WORDS_MAX=40`, `v10Hash({style, words}): string` (`v10.<style>0.<code>`, without `#`; cleans the words), `parseV10(hash): {style, color, words} | null` (null when not v10, throws when malformed), `readDraft(json): {style, words}`.
- Unchanged for callers: `cleanWords(text)` exported by `lanternsteps.js` (28 characters), everything in `lanternlink.js`.

- [ ] **Step 1: Write the failing tests** in `tools/galaxylink.test.mjs`

```js
test('v10 round-trips both styles, Polish letters, dots and emoji',()=>{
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
```

In `tools/lanternlink.test.mjs` add `assert.equal(giftPage('#v10.00.'),'galaktyka.html')`, `giftPage('#v1.x')` → `dlaciebie.html`, `giftPage('#v11.x')` → `null`. Extend its existing test of the `<head>` copies so `#v10.00.` is run through the script of `index.html` and of `bukiet.html`.

In `tools/giftlink.test.mjs` add a golden test over new `links.json` entries: `v10_glass` `{style:0,words:''}`, `v10_glass_words` `{style:0,words:'hej, myślę o tobie'}`, `v10_rose` `{style:1,words:'Jesteś moją gwiazdą 🌟'}`.

- [ ] **Step 2: Run** `node --test tools/*.test.mjs`. Expected: FAIL, `galaxylink.js` not found.
- [ ] **Step 3: Move `enc`, `dec` and the cleaning into `wordscode.js`** unchanged apart from the `max` parameter; `lanternlink.js` and `lanternsteps.js` import them.
- [ ] **Step 4: Write `galaxylink.js`** and generate the three fixtures with `v10Hash`.
- [ ] **Step 5: Add the redirect** `/^#v10\./` → `galaktyka.html` to `giftPage` and to both head scripts. The expression in both heads becomes exactly:

```js
/^#v[1-8]\./.test(h)?'dlaciebie.html':/^#v9\./.test(h)?'lampiony.html':/^#v10\./.test(h)?'galaktyka.html':''
```

- [ ] **Step 6: Update** `check.py` (that expression in both places, cache name), `sw.js` (`bloomfy-v71`, two new files) and `AGENTS.md` (cache name, v10 in the list of formats).
- [ ] **Step 7: Run** both checks. Expected: all pass, `OK`. The existing v9 golden tests pass without being edited.
- [ ] **Step 8: Commit** `Add v10 galaxy links`

---

### Task 2: The flight and the glass flower

**Files:**
- Create: `docs/gx-look.js`, `gx-shared.js`, `gx-sky.js`, `gx-nebula.js`, `gx-meadow.js`, `gx-film.js`, `gx-glass.js`, `gx-flight.js`, `galaktyka.html`, `galaktyka.js`, `galaktyka.css`, the three baked pictures, `tools/galaktyka/shots.mjs`, `tools/galaktyka/compare.py`, `tools/galaxylook.test.mjs`
- Modify: `docs/sw.js`, `tools/check.py`

**Interfaces:**
- Consumes: `STYLE`, `parseV10` (Task 1).
- Produces, `gx-look.js`: `LOOKS=[glass, rose]` indexed by `STYLE`; `LOOK` (live binding, null at first); `chooseLook(style): void`; `v3(a): string` (a GLSL `vec3(...)` literal). It must not import Three.js.
- Produces, `gx-flight.js`: `startFlight({words, on}): Promise<{open(), replay()}>`. `on` holds the callbacks `hint(text)`, `star(ready)`, `words(shown)`, `again(shown)`, `lost()`. The module never touches DOM other than `#stage`, and `chooseLook` must have been called before it is imported.
- Produces, the ending contract, for both looks: `makeEnding({scene, camera, starAt, endLook, words}): Promise<{wordsAt, doneAt, hush(since): 0-1, bloom(since): number, update({t, since, near, spin})}>`, times in seconds after the touch.

The rule for the port: copy the glass sketch's file, then replace each literal that differs in the rose sketch with `LOOK.<key>`. Glass takes its value from `galaktyka-nowa`, rose from `galaktyka-szkic`. The keys:

| Key | Where it differs |
|---|---|
| `start`, `land`, `speedAt` | `shared.js:15-16` |
| `light` | `shared.js`, `LIGHT` |
| `starColor`, `starCount`, `starSize`, `twinkle`, `spike` | `sky.js:8, 59, 79, 85, 67, 97` |
| `glitter` (power, gain), `air` (two colours, second falloff) | `sky.js:49, 53` |
| `streak` (length, two speeds, gain) | `sky.js:109, 115` |
| `galaxyBulge`, `galaxyArm(rand, r, pink)`, `galaxyTwinkle`, `galaxyShow`, `galaxyHush` | `sky.js:146, 151, 158, 162` |
| `clouds` (the five rows), `cloudTint`, `dustLit`, `dustDeep`, `embers`, `emberSize` | `nebula.js:7-11, 36, 38, 41, 43` |
| `hills`, `trees`, `mist`, `ground`, `grass`, `meadowLife` | `meadow.js:21, 50-51, 58, 61, 77-78, 87 and 99` (`meadowLife`: flowers and fireflies are added) |
| `grade` | film, below |
| `fadeIn`, `pitch`, `rush`, `band(s, since)`, `tapFrom`, `hintFrom`, `meteors` | `main.js` |

`rand()` is seeded, so the calls to it must stay in each sketch's order or every star moves.

- [ ] **Step 1: Write `tools/galaktyka/shots.mjs` and `compare.py`.**
  - `node tools/galaktyka/shots.mjs <out-dir> <base-url> <w>x<h> <frame>…`, where a frame is `t` or `t:open`. It opens `<base-url>&t=…&open=…&freeze` in headless Chrome over CDP, waits for `#loading.gone`, hides everything except `#stage`, and saves `<t>-<open>.png`. Console errors make it exit 1. `--bake` saves `window.baked` as WebP instead.
  - `python tools/galaktyka/compare.py <dir-a> <dir-b>` prints the mean absolute difference (0–255) for each pair and exits 1 above `1.0`.
  - Prove the comparison: the glass sketch against itself exits 0; glass against rose exits 1.
- [ ] **Step 2: Write the failing tests** in `tools/galaxylook.test.mjs`

```js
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
test('the glass grade changes the film, the rose keeps the film of Lampiony',async()=>{
  const plain=makeLampFilm(fake).finalMat.fragmentShader
  chooseLook(1);assert.equal(makeFilm(fake).finalMat.fragmentShader,plain)
  chooseLook(0);const glass=makeFilm(fake).finalMat.fragmentShader
  for(const [from,to] of LOOKS[0].grade){assert.equal(plain.split(from).length,2,from);assert.ok(glass.includes(to))}
})
```

`fake` is `{capabilities:{isWebGL2:true}}`; `makeLampFilm` is `makeFilm` of `lamp-film.js`.

- [ ] **Step 3: Run** them. Expected: FAIL, modules not found.
- [ ] **Step 4: Port the layers** by the table. `gx-shared.js` must import in Node: guard `location`. Pictures are named `gx-sky`, `gx-galaxy`, `gx-clouds`; copy the three files from the sketch.
- [ ] **Step 5: Write `gx-film.js`:** `makeFilm(renderer)` calls Bloomfy's and applies `LOOK.grade`, a list of `[from, to]` replacements in `finalMat.fragmentShader`. For rose the list is empty. For glass:

| From | To |
|---|---|
| `vec3(.86,.96,1.18)` | `vec3(.94,.99,1.07)` |
| `vec3(.004,.006,.014)` | `vec3(.002,.0028,.004)` |
| `mix(vec3(l2),c,1.18)` | `mix(vec3(l2),c,1.)` |
| `c+=(hash(vUv*uRes+fract(uTime*7.)*91.)-.5)*.035;` | the grain lines of `galaktyka-nowa/lamp-film.js:71-74` |

- [ ] **Step 6: Port `flower.js` to `gx-glass.js`** under the ending contract. `wordsAt` is `MAKE.open[1]-.4`, `doneAt` is `wordsAt+2`, `hush` is `smooth(0,3,since)`, `bloom` is `.20+.22*smooth(.2,1.2,since)*(1-smooth(7,10,since))`. The camera's approach and turn during the making stay in `gx-flight.js` behind a `LOOK.circle` flag (true for glass).
- [ ] **Step 7: Port `main.js` to `gx-flight.js`**, with the ending imported dynamically by look. Keep the warm-up draw, the fall in resolution below 34 frames a second, and the diagnostics `t`, `open`, `freeze`, `bake`, `window.stats`.
- [ ] **Step 8: Write the page.** `<title>Gwiazda dla Ciebie</title>`, the same `noindex` and `no-referrer` metas as `lampiony.html`, `body.gx`, ids `stage hint star words again loading still broken`. `galaktyka.js` parses the link, adds `gx--glass` or `gx--rose` to the body, calls `chooseLook`, imports the flight, registers the service worker and reloads on `hashchange`. Styles for glass come from the sketch's `<style>`, with Inter from `bloomfy.css`.
- [ ] **Step 9: Add the files** to `sw.js`, and `galaktyka.html` with its ids to `REQUIRED_IDS`.
- [ ] **Step 10: Run** both checks. Expected: all pass, `OK`.
- [ ] **Step 11: Compare frames** with `galaktyka-nowa` at 412x892 and 892x412: `0 3 6 9 12 15.5 17:0.5 18:1.5 20:3 22:5 25:8 30:13`. Expected: `compare.py` exits 0 for both sizes. Look at the contact sheet too.
- [ ] **Step 12: Commit** `Add the galaxy flight with the glass flower`

---

### Task 3: The rose

**Files:**
- Create: `docs/gx-rose.js`, `docs/gx-words.js`
- Modify: `docs/gx-flight.js` (meteors), `docs/galaktyka.css`, `docs/sw.js`

**Interfaces:**
- Consumes: the ending contract, `LOOK` (Task 2).
- Produces: `makeEnding` in `gx-rose.js`.

- [ ] **Step 1: Port `rose.js` and `words.js`.** `wordsAt` is `4.6`. With words `doneAt` is `wordsAt+8.2`, `hush` is `smooth(4.6,8.6,since)`, and the rose rises by `.95*hush`. Without words `doneAt` is `9`, `hush` is `0`, the rose stays in the middle and `gx-words.js` is not loaded. `bloom` is `.55`. Caveat is awaited only when there are words.
- [ ] **Step 2: Add the meteors** for `LOOK.meteors`, with the sketch's timing, and the `Popatrz w górę` hint from 1.5 to 5.2 s.
- [ ] **Step 3: Style `gx--rose`:** the sketch's loading gradient with `Zapalam gwiazdy…`, hint and replay button (`Obejrzyj jeszcze raz`; glass keeps `jeszcze raz`), in `var(--serif)`.
- [ ] **Step 4: Compare frames** with `galaktyka-szkic` at both sizes, words `Jesteś moją gwiazdą`: `0 3 8 14 20 26 32 36 38:0.5 40:2 43:5 47:9 52:14`. Expected: `compare.py` exits 0. Run the glass comparison from Task 2 again. Expected: exits 0.
- [ ] **Step 5: Look at the rose without words and with 40 characters** (`Dziękuję, że jesteś zawsze blisko, Mamo!`), portrait at 320x568 and landscape. Expected: no gap waiting for words; all 40 characters inside the frame.
- [ ] **Step 6: Run** both checks, then **commit** `Add the rose of light and its stardust words`

---

### Task 4: The recipient is never stuck

**Files:**
- Create: the four stills, `tools/galaxytouch.test.mjs`, `docs/gx-touch.js`
- Modify: `docs/gx-flight.js`, `docs/galaktyka.html`, `galaktyka.js`, `galaktyka.css`, `docs/sw.js`, `tools/check.py`

**Interfaces:**
- Produces, `gx-touch.js`: `makeTouch({land, tapFrom, autoAfter=12})` returning `{open(clock): boolean, tick(clock): boolean, since(clock): number, reset()}`. `tick` opens the star by itself; both return true only on the call that opened it; `since` is -1 before.

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run** them. Expected: FAIL. **Write `gx-touch.js`** and use it in `gx-flight.js`. Run again. Expected: PASS.
- [ ] **Step 3: Make the prompt a button.** `#star` is a `<button hidden>` reading `dotknij` (glass) or `Dotknij gwiazdy` (rose), shown at `land+hintFrom`, at least 44 px high; it calls `open()`. `#hint` keeps `Popatrz w górę`.
- [ ] **Step 4: Put the words in the page.** `#words` has `aria-live="polite"` and is empty until `on.words(true)`. In the rose it is visually hidden, since the dust draws it.
- [ ] **Step 5: Make the stills** with a new diagnostic `&blank`: the rose rises as if it had words, but none are drawn. Final frames, 1080x1920 and 1920x1080, WebP, at most 90 KB each.
- [ ] **Step 6: Write `showStill(style, words)` in `galaktyka.js`:** the picture, the words as text (Inter for glass, Caveat for rose), no replay button. Use it when WebGL is missing, the engine fails to load or throws on its first frame, `prefers-reduced-motion` is set, or `on.lost()` fires. The flight calls `on.lost()` on `webglcontextlost` and stops its loop. Add the diagnostic `?nogl` as in `lampiony.js`.
- [ ] **Step 7: Show `#broken`** for a missing or malformed link: `Ten link jest niepełny. Poproś nadawcę o wysłanie go jeszcze raz.` The engine is not loaded.
- [ ] **Step 8: Check in Chrome,** both looks: `?nogl`; reduced motion emulated; `WEBGL_lose_context` called mid-flight; `#v10.99.x`; no hash; opening with the keyboard alone (Tab, Enter); no touch at all; replay. Expected: every case ends in a flower or the message, with no console errors other than the deliberate ones.
- [ ] **Step 9: Run** both checks, then **commit** `Give every recipient the flower: self-opening star, keyboard, stills`

---

### Task 5: The creator and the tile

**Files:**
- Create: `docs/galaktyka-kreator.html`, `docs/galaktyka-kreator.js`, `docs/send.js`, `docs/galaxy-tile.webp`
- Modify: `docs/gift.js:619-655`, `docs/index.html`, `docs/bloomfy.css:636,654`, `docs/galaktyka.css`, `docs/sw.js`, `tools/check.py`

**Interfaces:**
- Consumes: `v10Hash`, `readDraft`, `WORDS_MAX` (`galaxylink.js`), `cleanWords` (`wordscode.js`), the stills.
- Produces, `send.js`: `bindSend({url: () => URL, title: () => string}): {reset()}`. It wires `#send`, `#copy`, `#inspect`, `#url` and `[role=status]` exactly as `gift.js` does today; `reset()` hides `#url` and clears the status.

- [ ] **Step 1: Extract `send.js`** from `gift.js` without changing any text or behaviour; `gift.js` uses it.
- [ ] **Step 2: Add the failing checks** to `check.py`: `REQUIRED_IDS['galaktyka-kreator.html']` = `still stillWords styles words wordsCount wordsHint send copy inspect url`; a galaxy tile check like `check_lanterns_tile` (`href="galaktyka-kreator.html"`, `kind__go`, `galaxy-tile.webp`); `Galaktyka` and `Lot przez gwiazdy, który kończy się kwiatem` in `START_TEXT`; the lead replaced by `Wysyłasz linkiem, bez konta.`, and the old sentence absent. Run. Expected: FAIL lines for each.
- [ ] **Step 3: Write the creator page** after the sketch in the spec. `<title>Bloomfy — galaktyka</title>`, `<h1>Gwiazda, która zakwitnie</h1>`. Two `.tile` buttons, `Szkło` and `Róża`, with `aria-pressed`. Input `maxlength="40"`, placeholder `hej, myślę o tobie`, counter `0 / 40`, and the hint `Pojawią się na końcu, pod kwiatem. Bez nich odbiorca nie zobaczy, od kogo jest prezent.` The `.notice`: `Prezent jest zapisany tylko w linku. Nie trzymamy go na serwerze, więc wyślij go tylko adresatowi.`
- [ ] **Step 4: Write `galaktyka-kreator.js`.** Style and words are kept in `sessionStorage` under `bloomfy-galaktyka` and read with `readDraft`. A change of style swaps the still; the words are drawn on it as `showStill` draws them, sharing its CSS. Any change calls `reset()`. Share title: `Gwiazda dla Ciebie`.
- [ ] **Step 5: Add the tile** after Lampiony, `data-kind="galaxy"`, art 272x272 WebP from the glass still. A last odd tile spans both columns from the two-column breakpoint up.
- [ ] **Step 6: Run** both checks. Expected: all pass, `OK`.
- [ ] **Step 7: Check in Chrome** at 320x568, 412x892 and 1280x800: tile → creator → copy → recipient page, for both styles, without words, with words and with 40 characters; reload keeps the draft; editing after copying clears the status; the clipboard refused shows the link field. Then send, copy and inspect in `bukiet.html` and `bukiet.html?lampiony` behave as at `42ed747`.
- [ ] **Step 8: Commit** `Add the galaxy creator and its tile`

---

### Task 6: The whole thing, on real devices

**Files:**
- Modify: `AGENTS.md`, `tools/galaktyka/` as needed

- [ ] **Step 1: Old cache.** Serve `42ed747` on one port, let its service worker take over, then serve this branch on the same port and open each `v10_*` fixture. Expected: the first visit plays through with the right look. Then reload `index.html` twice. Expected: the new tile is there, and with the network off both galaxy pages still open.
- [ ] **Step 2: Nothing else moved.** `git diff --stat 42ed747 -- 'docs/lamp-*.js' docs/three.js docs/core.js` prints nothing. Lampiony, a bouquet and a letter, opened from the v1–v9 fixtures, show no console errors.
- [ ] **Step 3: Smoothness** at 412x892, played through in both looks. Expected: no gap over 50 ms after the loading screen; loading time noted.
- [ ] **Step 4: Document** the galaxy in `AGENTS.md` in the style of point 6 (Lampiony), including the old-cache rule. **Commit** `Document the galaxy gift for agents`
- [ ] **Step 5: Real phones.** With the user: an iPhone and an Android, both looks, over the local network. Copying and sharing need https, so those two wait for the published site. This step needs the user and is reported as open until done.
- [ ] **Step 6: Ask the user** before any push to `main`.
