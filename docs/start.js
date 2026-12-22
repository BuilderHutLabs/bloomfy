// Start screen: only the install guide and offline cache, no 3D.
const guide=document.getElementById('guide')
document.getElementById('install').onclick=()=>guide.showModal()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
// A gift link pasted while this page is open changes only the hash, so forward it too.
addEventListener('hashchange',()=>{if(/^#v[1-7]\./.test(location.hash))location.replace('dlaciebie.html'+location.hash)})
