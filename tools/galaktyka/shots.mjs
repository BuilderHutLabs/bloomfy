// Frames of the galaxy flight, taken in headless Chrome (Windows path below, or CHROME=…). Chrome must have a GPU.
//   node tools/galaktyka/shots.mjs <out-dir> <base-url> <w>x<h> <t>[:<seconds since the touch>] …
//   node tools/galaktyka/shots.mjs --bake <out-dir> <base-url>     the sky's pictures, drawn anew
// base-url is the page with its link, e.g. "http://127.0.0.1:8081/galaktyka.html#v10.00."; only #stage is taken.
import {spawn} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const CHROME=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const args=process.argv.slice(2),BAKE=args[0]==='--bake'&&!!args.shift()
const [out,base,size='400x300',...frames]=args
const [w,h]=size.split('x').map(Number),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const at=query=>{const u=new URL(base);for(const [k,v] of Object.entries(query))u.searchParams.set(k,v);return u.href}
mkdirSync(out,{recursive:true})
const dir=mkdtempSync(join(tmpdir(),'gx-shots-'))
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--hide-scrollbars','--mute-audio','--ignore-gpu-blocklist','--use-angle=d3d11','about:blank'],{stdio:'ignore'})
let port,path
for(let i=0;i<100&&!path;i++){await sleep(100);try{[port,path]=readFileSync(join(dir,'DevToolsActivePort'),'utf8').trim().split('\n')}catch{}}
const ws=new WebSocket(`ws://127.0.0.1:${port}${path}`);await new Promise(r=>ws.onopen=r)
let id=0,bad=0;const waiting=new Map()
ws.onmessage=e=>{const m=JSON.parse(e.data)
 if(m.id){const [ok,no]=waiting.get(m.id);waiting.delete(m.id);m.error?no(new Error(m.error.message)):ok(m.result)}
 else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error'||m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'){bad++;console.error(JSON.stringify(m.params).slice(0,600))}}
const send=(method,params={},sessionId)=>new Promise((ok,no)=>{waiting.set(++id,[ok,no]);ws.send(JSON.stringify({id,method,params,sessionId}))})
async function open(url){
 const {browserContextId}=await send('Target.createBrowserContext')
 const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId})
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),to=(m,p)=>send(m,p,sessionId)
 await to('Page.enable');await to('Runtime.enable');await to('Log.enable')
 await to('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:w<1000&&h<1000?2:1,mobile:false})
 await to('Emulation.setFocusEmulationEnabled',{enabled:true})     // or a page behind another draws nothing
 await to('Page.navigate',{url})
 const run=async expression=>(await to('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result.value
 for(let i=0;;i++){await sleep(150);if(await run('!!document.querySelector("#loading.gone")'))break;if(i>130)throw new Error('never ready: '+url)}
 return {to,run,close:()=>send('Target.disposeBrowserContext',{browserContextId})}
}
try{
 if(BAKE){
  const page=await open(at({bake:'',freeze:'',t:60}))
  for(const [name,data] of Object.entries(JSON.parse(await page.run('JSON.stringify(window.baked)'))))writeFileSync(join(out,name+'.webp'),Buffer.from(data.split(',')[1],'base64'))
 }else{
  const jobs=[...frames]
  const work=async()=>{for(let job;job=jobs.shift();){
   const [t,since]=job.split(':'),page=await open(at({t,freeze:'',...since!==undefined&&{open:since}}))
   await page.run('for(const e of document.body.querySelectorAll("*"))if(e.id!=="stage")e.style.setProperty("visibility","hidden","important");0')
   await page.run('new Promise(done=>{let n=0;const next=()=>++n>12?done(0):requestAnimationFrame(next);next()})')     // faded in
   const {data}=await page.to('Page.captureScreenshot',{format:'png'})
   writeFileSync(join(out,`${t.padStart(5,'0')}-${since??'x'}.png`),Buffer.from(data,'base64'));await page.close()}}
  await Promise.all([work(),work(),work()])
 }
}finally{try{await send('Browser.close')}catch{}await sleep(600);chrome.kill();try{rmSync(dir,{recursive:true,force:true,maxRetries:5})}catch{}}
process.exit(bad?1:0)
