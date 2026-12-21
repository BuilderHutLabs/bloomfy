import * as T from './three.js'

const $=s=>document.querySelector(s)
const fonts=['Caveat, cursive','Georgia, serif','Arial, sans-serif']
const inks=['#302c32','#82233e','#193869','#214f3a']
const colors=['#fffefa','#efd4a1','#fff2ef','#faf8e9']
const {sin,cos,PI}=Math
function canvas(){
 const c=document.createElement('canvas')
 c.width=900;c.height=1200
 return c
}
function stationery(theme){
 const c=canvas(),g=c.getContext('2d')
 let seed=298
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle=colors[theme]
 g.fillRect(0,0,900,1200)
 const burned=theme===1
 if(burned){
   const image=g.getImageData(0,0,900,1200),pixels=image.data
   function damage(i){
     return Array.from({length:1200},(_,x)=>{
       const t=x+i
       return 13+5*sin(t*.06)+6*sin(t*.022)+2*sin(t*.31)+rand()*3+41*Math.max(0,cos(t*.018))**12
     })
   }
   const [l,r,t,b]=[0,231,498,175].map(damage)
   for(let y=0;y<1200;y++)for(let x=0;x<900;x++){
     const k=4*(y*900+x)
     const d=Math.min(x-l[y],899-x-r[y],y-t[x],1199-y-b[x],
       Math.hypot(x,1200-y)-93+7*sin(x*.32),Math.hypot(900-x,y)-103+4*cos(y*.36))
     if(d<0){pixels[k+3]=0;continue}
     const grain=rand()*11+5*sin(.06*x+sin(y*.04))*sin(y*.03)
     for(let j=0;j<3;j++){
       const base=[242,215,164][j]
       pixels[k+j]=base-(base-16)*Math.exp(-Math.max(0,d-4)/[17,32,49][j])-grain
     }
   }
   g.putImageData(image,0,0)
 }
 g.globalCompositeOperation='source-atop'
 for(let i=0;i<32000;i++){
   g.fillStyle=i%2?'#ffffff30':'#754e3211'
   g.fillRect(rand()*900,rand()*1200,rand()*5,.8)
 }
 for(const y of [400,800]){
   const shade=g.createLinearGradient(0,y-18,0,y+18)
   for(const [x,v] of [[0,'#0000'],[.47,'#4e290c13'],[.53,'#ffffff8a'],[1,'#fff0']])shade.addColorStop(x,v)
   g.fillStyle=shade;g.fillRect(0,y-18,900,36)
 }
 if(theme<2)return c
 const love=theme===2
 g.strokeStyle=love?'#bf8563':'#839772'
 g.lineWidth=2;g.strokeRect(39,39,822,1122)
 g.lineWidth=.8;g.strokeRect(47,47,806,1106)
 function leaf(x,y,angle,length){
   g.save();g.translate(x,y);g.rotate(angle)
   g.beginPath();g.moveTo(0,0)
   g.bezierCurveTo(length*.25,-24,length*.78,-16,length,0)
   g.bezierCurveTo(length*.63,19,length*.24,19,0,0)
   g.fillStyle=rand()<.5?'#628474':'#91a687';g.fill()
   g.strokeStyle='#e2d9ad';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(length*.9,0);g.stroke()
   g.restore()
 }
 function rose(x,y,r){
   g.save();g.translate(x,y)
   for(let i=0;i<30;i++){
     g.rotate(2.4)
     const a=r*(1-i/33)
     const shade=g.createRadialGradient(0,0,0,0,0,a)
     shade.addColorStop(0,'#832139');shade.addColorStop(.85,i<10?'#df8491':'#ba415c');shade.addColorStop(1,'#ffc4c1')
     g.fillStyle=shade
     g.beginPath();g.ellipse(a*.57,0,a*.45,a*.63,.24,0,2*PI);g.fill()
   }
   g.restore()
 }
 for(let side=0;side<2;side++){
   g.save()
   if(side){g.translate(900,1200);g.rotate(PI)}
   for(let n=0;n<2;n++){
     g.save()
     if(n)g.transform(0,1,1,0,0,0)
     g.strokeStyle='#597360';g.lineWidth=2
     g.beginPath();g.moveTo(44,55);g.quadraticCurveTo(160,105,326,37);g.stroke()
     for(let i=0;i<11;i++){
       const x=52+i*23,y=64+10*sin(i*.36)-i*i*.11
       leaf(x,y,(i%2?.58:-.9)-i*.035,73-i*1.6)
     }
     g.restore()
   }
   if(love){rose(77,81,66);rose(157,58,39);rose(55,164,30)}
   else for(let j=0;j<10;j++){
     g.fillStyle='#be9151';g.beginPath();g.arc(34+rand()*105,32+rand()*86,4+rand()*4,0,7);g.fill()
   }
   g.restore()
 }
 if(love){g.textAlign='center';g.fillStyle='#ab3751';g.font='46px Georgia';g.fillText('♥',450,115)}
 return c
}

const panel=document.createElement('div')
panel.id='sheet'
panel.innerHTML='<div id="surface"></div><div class="pagebar"><button id="prev" aria-label="Poprzednia strona">←</button><small id="number"></small><button id="next" aria-label="Następna strona">→</button></div>'
$('#desk').append(panel)
const paper=canvas(),ctx=paper.getContext('2d')
let renderer,mesh,map,scene,camera,paint=()=>{}
const clean={value:null},cursor={value:new T.Vector3(2,2,2)}
let animation=0,lines=[]
export function stopInk(){
 cancelAnimationFrame(animation)
 cursor.value.set(2,2,2)
 if(animation)paint()
 animation=0
}
export function startInk(duration){
 if(!renderer)return
 const start=performance.now()+800
 function tick(now){
   const progress=Math.max(0,(now-start)/duration)*lines.length
   if(progress>=lines.length)return stopInk()
   const line=lines[Math.floor(progress)]
   const x=line.x+line.width*(progress%1)
   cursor.value.set(x/900,line.top/1200,line.bottom/1200)
   paint()
   animation=requestAnimationFrame(tick)
 }
 tick(performance.now())
}
let theme=-1,base,pages=[],page=0,style=[0,0,0],parts=[]
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(32,1,.1,30)
 map=new T.CanvasTexture(paper)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 mesh=new T.Mesh(new T.PlaneGeometry(3,4,96,120),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.92,side:T.DoubleSide}))
 mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.blank=clean
   shader.uniforms.cursor=cursor
   shader.fragmentShader='uniform sampler2D blank; uniform vec3 cursor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     float row=1.0-vMapUv.y;
     float reveal=row<cursor.y ? 1.0 : (row>cursor.z ? 0.0 : 1.0-smoothstep(cursor.x-.01,cursor.x+.01,vMapUv.x));
     diffuseColor*=mix(texture2D(blank,vMapUv),texture2D(map,vMapUv),reveal);
   `)
 }
 scene.add(mesh,new T.HemisphereLight(0xfffaff,0xffedde,1.67))
 const light=new T.DirectionalLight(0xfffaf1,1.62)
 light.position.set(-2,3,5);scene.add(light)
 paint=()=>renderer.render(scene,camera)
 const el=renderer.domElement
 $('#surface').append(el)
 new ResizeObserver(()=>{
   const {clientWidth:w,clientHeight:h}=$('#surface')
   if(!w||!h)return
   renderer.setSize(w,h)
   camera.aspect=w/h
   camera.position.z=Math.max(2.24,1.74/camera.aspect)/Math.tan(16*PI/180)
   camera.updateProjectionMatrix()
   paint()
 }).observe($('#surface'))
 let pointer
 el.onpointerdown=e=>{
   el.setPointerCapture(e.pointerId)
   pointer=[e.clientX,e.clientY,mesh.rotation.y,mesh.rotation.x]
 }
 el.onpointermove=e=>{
   if(!el.hasPointerCapture(e.pointerId))return
   const bound=n=>Math.max(-1.28,Math.min(1.28,n))
   mesh.rotation.y=bound(pointer[2]+(e.clientX-pointer[0])*.009)
   mesh.rotation.x=bound(pointer[3]+(e.clientY-pointer[1])*.009)
   paint()
 }
 el.ondblclick=()=>{mesh.rotation.set(0,0,0);paint()}
 el.setAttribute('aria-label','Kartka 3D. Przeciągnij, aby przechylić. Kliknij dwukrotnie, aby wyprostować.')
}catch{
 renderer=null
 $('#surface').replaceChildren(paper)
}
function shape(){
 if(!renderer)return
 const g=mesh.geometry,pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i)
   const edge=Math.max(Math.abs(x)/1.5,Math.abs(y)/2)
   const curl=.19*Math.pow(Math.max(0,(x-y-2.28)),2)
   const crinkle=theme===1?.11*edge**7*(sin(8*x+6*y)+.38*sin(27*y-5*x)):0
   pos.setZ(i,.042*sin(2.7*x+y)+.04*Math.abs(Math.abs(y)-.666)+curl+crinkle)
 }
 pos.needsUpdate=true
 g.computeVertexNormals()
 mesh.rotation.set(.035,-.09,-.02)
}
function draw(){
 stopInk()
 lines=[]
 ctx.clearRect(0,0,900,1200)
 ctx.drawImage(base,0,0)
 ctx.fillStyle=inks[style[2]]
 const rows=pages[page]
 let y=600-rows.reduce((total,row)=>total+row.height,0)/2
 for(const row of rows){
   ctx.font=row.font
   ctx.textAlign=row.end?'right':'left'
   const width=ctx.measureText(row.text).width
   if(width)lines.push({top:y,bottom:y+row.height,x:row.end?768-width:132,width:width+15})
   ctx.fillText(row.text,row.end?768:132,y+row.height*.77)
   y+=row.height
 }
 if(renderer){map.needsUpdate=true;paint()}
 $('#number').textContent=(pages.length>1?(page+1)+' / '+pages.length+' · ':'')+(renderer?'Przeciągnij, aby przechylić':'Podgląd listu')
 $('#prev').disabled=page===0
 $('#next').disabled=page===pages.length-1
 $('#prev').hidden=$('#next').hidden=pages.length===1
}
$('#prev').onclick=()=>{page--;draw()}
$('#next').onclick=()=>{page++;draw()}
function layout(){
 pages=[[]]
 let used=0
 function line(text,font,height,end){
   if(used+height>806){pages.push([]);used=0}
   if(!used&&!text&&height===26)return
   pages.at(-1).push({text,font,height,end})
   used+=height
 }
 const face=style[1]
 parts.forEach((value,i)=>{
   if(!value)return
   const size=(face?44:62)+(i===1?0:8)
   const font=(i===1?'500 ':'600 ')+size+'px '+fonts[face]
   ctx.font=font
   if(used)line('',font,26,false)
   for(const paragraph of value.split('\n')){
     let row=''
     for(const word of paragraph.split(/\s+/)){
       const next=row?row+' '+word:word
       if(ctx.measureText(next).width<632){row=next;continue}
       if(row)line(row,font,size*1.35,i===2)
       row=''
       for(const ch of word){
         if(ctx.measureText(row+ch).width>632){line(row,font,size*1.35,i===2);row=''}
         row+=ch
       }
     }
     line(row,font,size*1.35,i===2)
   }
 })
 page=Math.min(page,pages.length-1)
 draw()
}
export function renderLetter(text,settings,reading=false){
 parts=text;style=settings;page=0
 const host=reading?$('#sheetSlot'):$('#desk')
 if(panel.parentNode!==host){
   host.append(panel)
   if(renderer)mesh.rotation.set(.035,-.09,-.02)
 }
 if(theme!==style[0]){
   theme=style[0]
   base=stationery(theme)
   if(renderer){
     clean.value?.dispose()
     clean.value=new T.CanvasTexture(base)
     clean.value.colorSpace=T.SRGBColorSpace
   }
   shape()
 }
 document.body.dataset.paper=theme
 $('#reading').style.setProperty('--pen',inks[style[2]])
 $('#reading').style.setProperty('--face',fonts[style[1]])
 $('#reading').dataset.font=style[1]
 layout()
}
document.fonts.load('500 50px Caveat').then(()=>{if(base&&!animation)layout()}).catch(()=>{})
