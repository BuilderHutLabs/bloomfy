const cacheName='bloomfy-v1'
const files=['./','./index.html','./style.css','./flowers.js','./app.js','./192.png','./512.png','./app.webmanifest']
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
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
