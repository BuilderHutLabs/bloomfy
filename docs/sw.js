const cacheName='bloomfy-v71'
const files=['./','./ambience.js','./evening.js','./extras.js','./paper.js','./dlaciebie.html','./keepsake.js','./caveat.ttf','./cards.html','./gift.js','./gallery.js','./movie.js','./bouquet.js','./bouquetbuild.js','./wrapping.js','./greenery.js','./arrangement.js','./spacing.js','./heads.glb','./table.glb','./core.js','./three.js','./loader.js','./geometry.js','./skeleton.js','./orbit.js','./exporter.js','./index.html','./bukiet.html','./start.js','./cardmode.js','./lanterns.webp','./still-portrait.webp','./still-landscape.webp','./flowers.js','./app.js','./192.png','./512.png','./app.webmanifest','./bloomfy.css','./icons.js','./inkphoto.js','./letter3d.js','./lanternlink.js','./wordscode.js','./galaxylink.js','./lanternsteps.js','./lanternstill.js','./lantern-0.webp','./lantern-1.webp','./lantern-2.webp','./lantern-3.webp','./letterplace.js','./logo.svg','./fibres.svg','./favicon.svg','./fraunces.woff2','./fraunces-italic.woff2','./inter.woff2','./maskable-512.png','./lampiony.html','./lampiony.js','./lamp-shared.js','./lamp-sky.js','./lamp-lake.js','./lamp-swarm.js','./lamp-boat.js','./lamp-film.js','./lamp-gift.js','./reading.js','./people.js','./boat.glb','./plates/sky_dusk.jpg','./plates/sky_night.jpg','./plates/scenery_dusk.webp','./plates/scenery_night.webp','./galaktyka.html','./galaktyka-kreator.html','./galaktyka-kreator.js','./send.js','./galaxy-tile.webp','./galaktyka.js','./galaktyka.css','./gx-look.js','./gx-touch.js','./gx-shared.js','./gx-sky.js','./gx-nebula.js','./gx-meadow.js','./gx-film.js','./gx-flight.js','./gx-glass.js','./gx-rose.js','./gx-words.js','./gx-still.js','./gx-still-0.webp','./gx-still-0-wide.webp','./gx-still-1.webp','./gx-still-1-wide.webp','./gx-sky.webp','./gx-galaxy.webp','./gx-clouds.webp']
for(const size of [3,7,12])for(const tone of [0,1,2,3,4,5])files.push('./rose'+size+tone+'.webp')
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName).then(cache=>cache.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('bloomfy-') && key!==cacheName) await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  url.search=''
  url.hash=''
  if(event.request.method==='GET' && files.some(file=>new URL(file,self.registration.scope).href===url.href)){
    event.respondWith(caches.open(cacheName).then(async cache=>
      (await cache.match(url.href)) || fetch(event.request)))
  }
})
