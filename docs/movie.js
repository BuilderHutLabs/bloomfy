// Capture a private canvas only. No microphone, screen capture or network.
export const formats=window.MediaRecorder?.isTypeSupported&&HTMLCanvasElement.prototype.captureStream?
 ['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp8','video/webm'].filter(m=>MediaRecorder.isTypeSupported(m)):[]
const unit=t=>Math.max(0,Math.min(1,t))
function ease(t){t=unit(t);return t*t*(3-2*t)}
function envelope(g,t,theme){
 const lift=ease((t-5.3)/1.1),open=ease((t-6.5)/.95)
 const [front,back]=[['#f8ead1','#d5b38f'],['#edca91','#b77e49'],['#fbe1da','#dca899'],['#e3ead7','#afbca1']][theme]
 g.save()
 g.translate(540,2320-1200*lift)
 g.rotate(-.08)
 g.shadowColor='#22091055';g.shadowBlur=34;g.shadowOffsetY=18
 g.fillStyle=back;g.fillRect(-375,-230,750,460)
 g.shadowColor='transparent'
 function triangle(y1,y2,fill){
   g.beginPath();g.moveTo(-375,y1);g.lineTo(375,y1);g.lineTo(0,y2);g.closePath()
   g.fillStyle=fill;g.fill()
   g.strokeStyle='#bc8e5e';g.lineWidth=3;g.stroke()
 }
 triangle(230,-40,front)
 triangle(-230,-230+290*Math.cos(open*Math.PI),front)
 if(open<.15){
   g.fillStyle='#821834';g.beginPath();g.arc(0,0,85,0,7);g.fill()
   g.strokeStyle='#ecba8a';g.lineWidth=4;g.beginPath();g.arc(0,0,69,0,7);g.stroke()
   const initials=document.querySelector('#envelope .seal').textContent.trim()
   g.fillStyle='#ffe2ad';g.font='italic 54px Georgia';g.textAlign='center'
   g.fillText(initials||'♥',0,18)
 }
 g.restore()
}
export async function recordGift({scene,sheets,size,color,theme,evening,text,signal,progress}){
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1920
 const g=canvas.getContext('2d',{alpha:false})
 const stream=canvas.captureStream(24)
 let recorder,frame,finish,stop,completed
 const pageTime=Math.max(5,2+text.length/(15*sheets.length))
 const end=7.3+pageTime*sheets.length,total=end+3.1
 const bg=g.createRadialGradient(660,700,60,510,960,1260)
 bg.addColorStop(0,evening?'#925739':'#fffcf8')
 bg.addColorStop(1,evening?'#260f16':'#eadbca')
 let table
 const poster=document.createElement('canvas')
 poster.width=820;poster.height=980
 const brush=poster.getContext('2d')
 function paint(t){
   const reading=ease((t-5.2)/2.3)*(1-ease((t-end)/1.1))
   if(frame&&(t<6.4||t>end)){
     brush.clearRect(0,0,820,980)
     brush.drawImage(frame(.47*Math.sin((Math.min(t,6.4)/6.4-.5)*Math.PI),t),0,0,820,980)
   }
   g.fillStyle=bg;g.fillRect(0,0,1080,1920)
   if(table){
     table.flicker(t)
     g.drawImage(table,0,0)
     g.fillStyle='rgba(20,6,10,'+(.34*reading)+')'
     g.fillRect(0,0,1080,1920)
   }
   g.save()
   g.translate(540,955)
   const scale=1.2+.11*ease(t/5)-.26*reading
   g.scale(scale,scale)
   g.globalAlpha=ease(t/.85)*(1-.84*reading)*(1-ease((t-total+1)/1))
   if(table)scene.castShadow(g,t)
   g.drawImage(poster,-410,-490)
   g.restore()
   if(t<7.5){
     g.save()
     g.globalAlpha=.7*(1-ease((t-4)/2))
     g.fillStyle=['#a42241','#e99da6','#edcd97','#fff','#ee8867','#a57bc2'][color]
     for(let i=0;i<15;i++){
       g.save()
       g.translate((i*457)%1080+64*Math.sin(t+i),((i*317+t*255)%2200)-160)
       g.rotate(i+t*1.6);g.scale(.6+.4*Math.cos(3*t+i),1)
       g.beginPath();g.ellipse(0,0,16,24,0,0,7);g.fill()
       g.restore()
     }
     g.restore()
   }
   if(t>5.3&&t<8.4){
     g.save();g.globalAlpha=1-ease((t-7.5)/.9);envelope(g,t,theme);g.restore()
   }
   if(t>=7.3&&t<end+.65){
     const index=Math.min(sheets.length-1,Math.floor((t-7.3)/pageTime))
     const local=t-7.3-index*pageTime
     const rise=ease(local/.84),leave=ease((local-pageTime+.43)/.43)
     g.save()
     g.translate(540,960+(1-rise)*260)
     g.rotate(-.055*(1-rise))
     g.scale(.47+.6*rise,.06+1.01*rise)
     g.globalAlpha=rise*(1-leave)
     g.shadowColor='#1c09154d';g.shadowBlur=35;g.shadowOffsetY=14
     g.drawImage(sheets[index],-450,-600,900,1200)
     g.restore()
   }
 }
 try{
   table=await scene.tablePhoto?.(1080,1920)
   signal.throwIfAborted()
   if(scene.filmCamera){
     const camera=scene.filmCamera()
     frame=camera.frame
     finish=camera.finish
   }else{
     const image=new Image()
     image.src='./rose'+size+color+'.webp'
     await image.decode()
     brush.drawImage(image,0,0,820,980)
   }
   signal.throwIfAborted()
   for(const mimeType of formats){
     try{
       recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:6500000})
       recorder.start()
       break
     }catch{recorder=null}
   }
   if(!recorder)throw Error('Brak kodera wideo')
   const chunks=[]
   return await new Promise((resolve,reject)=>{
     recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
     recorder.onerror=e=>reject(e.error)
     recorder.onstop=()=>{
       if(!chunks.length||!completed)return reject(Error('Nagrywanie przerwane'))
       resolve(new Blob(chunks,{type:(chunks[0].type||recorder.mimeType).split(';')[0]}))
     }
     stop=()=>reject(Error('Nagrywanie przerwane'))
     signal.addEventListener('abort',stop)
     document.addEventListener('visibilitychange',stop)
     let last=-1,request
     const start=performance.now()
     function tick(){
       try{
         const t=(performance.now()-start)/1000
         if(t>=total){completed=true;recorder.stop();return}
         if(t-last>=1/25){paint(t);progress(t/total);last=t}
         request=requestAnimationFrame(tick)
       }catch(e){reject(e)}
     }
     const restore=finish
     finish=()=>{cancelAnimationFrame(request);restore?.()}
     tick()
   })
 }finally{
   if(stop)signal.removeEventListener('abort',stop)
   if(stop)document.removeEventListener('visibilitychange',stop)
   if(recorder?.state==='recording')recorder.stop()
   stream.getTracks().forEach(track=>track.stop())
   finish?.()
 }
}
