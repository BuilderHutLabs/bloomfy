import {giftPage} from './lanternlink.js'
// Start screen: only the install guide and offline cache, no 3D.
const guide=document.getElementById('guide')
document.getElementById('install').onclick=()=>guide.showModal()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
// A gift link pasted while this page is open changes only the hash, so forward it too.
addEventListener('hashchange',()=>{const p=giftPage(location.hash);if(p)location.replace(p+location.hash)})
