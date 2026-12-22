import {modeFromHash} from './cardmode.js'
const get = id => document.getElementById(id)
const canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d')
const fields=['title','body','from'].map(get)
const templates={
  'Bukiet':['Dla Ciebie','Kilka kwiatów na dobry dzień.\nCieszę się, że jesteś!','Z miłością, Ola'],
  'Życzenia':['Sto lat, Aniu!','Niech każdy dzień przynosi Ci\nchoć jeden powód do uśmiechu.','Ściskam, Julia'],
  'List':['Kochana Mamo,','Dziękuję za nasze długie rozmowy i za to, że zawsze masz dla mnie czas.\n\nJuż nie mogę się doczekać wspólnej kawy w niedzielę!','Twoja Zosia'],
  'Zaproszenie':['Anna i Jan','Zapraszamy na nasz ślub\n\n12 czerwca 2027, godz. 16:00\nOgród Różany w Krakowie','Do zobaczenia!']
}
let mode='Bukiet', palette='Piwonia'
const statusLine=document.querySelector('[role=status]')
function choices(parent,options,select,initial) {
  for(const name of Object.keys(options)){
    const b=document.createElement('button')
    b.setAttribute('aria-label',name)
    b.title=name
    b.className=options===palettes?'palette':'tile'
    if(options===palettes) {
      const [a,d,e]=options[name]
      b.style.background='linear-gradient(120deg,'+a+' 44%,'+d+' 44% 72%,'+e+' 72%)'
    } else b.textContent=name
    b.onclick=()=>{
      for(const item of parent.children) item.setAttribute('aria-pressed',String(item===b))
      select(name)
      render()
    }
    parent.append(b)
  }
  ;([...parent.children].find(b=>b.title===initial)||parent.firstChild).click()
}

function wrap(value,width){
  const lines=[]
  for(const paragraph of value.split('\n')){
    let row=''
    for(const word of paragraph.split(/\s+/)){
      const next=row?row+' '+word:word
      if(ctx.measureText(next).width<=width) {row=next;continue}
      if(row) lines.push(row)
      row=''
      for(const char of word){
        if(ctx.measureText(row+char).width>width){lines.push(row);row=''}
        row+=char
      }
    }
    lines.push(row)
  }
  return lines
}

function render(){
  const p=palettes[palette]
  ctx.fillStyle=p[3]
  ctx.fillRect(0,0,1200,1560)
  ctx.strokeStyle=p[0]+'72'
  ctx.lineWidth=2
  ctx.strokeRect(45,45,1110,1470)
  const flowers=(...args)=>bouquet(ctx,...args,p)
  const letter=mode==='List'
  let top=370,bottom=1190
  switch(mode){
    case 'Bukiet': flowers(600,415,1.08,-.06); top=941; bottom=1460; break
    case 'Życzenia': flowers(150,90,.93,2.38); flowers(1050,1470,.93,-.76); break
    case 'List': flowers(978,105,.55,-2.5); top=315; bottom=1430; break
    case 'Zaproszenie': flowers(600,116,.55,Math.PI); flowers(600,1444,.55,0); break
  }
  ctx.textAlign=letter?'left':'center'
  ctx.textBaseline='middle'
  let blocks,height
  for(let size=54;size>=28;size-=2){
    height=0
    blocks=[]
    fields.forEach((field,i)=>{
      if(!field.value.trim()) return
      const fontSize=size*[letter?1.45:1.88,1,1.04][i]
      const font=(i===1?'':'italic ')+fontSize+'px Fraunces, Georgia, serif'
      ctx.font=font
      const lines=wrap(field.value.trim(),946)
      const step=fontSize*1.27
      height+=step*lines.length+(blocks.length?34:0)
      blocks.push({font,lines,step,color:i===1?'#293d34':p[4]})
    })
    if(height<=bottom-top) break
  }
  const overflow=height>bottom-top
  statusLine.textContent=overflow?'Tekst jest za długi. Skróć go lub wybierz format List i wklej tam treść.':''
  get('save').disabled=get('share').disabled=overflow
  let y=top+Math.max(0,(bottom-top-height)/2)
  for(const block of blocks){
    ctx.font=block.font
    ctx.fillStyle=block.color
    for(const line of block.lines){
      if(y+block.step<=bottom+1) ctx.fillText(line,letter?127:600,y+block.step/2)
      y+=block.step
    }
    y+=34
  }
}
fields.forEach((field,i)=>field.oninput=()=>{
  templates[mode][i]=field.value
  render()
})
choices(document.querySelector('nav[aria-label="Rodzaj projektu"]'),templates,name=>{
  mode=name
  fields.forEach((field,i)=>field.value=templates[mode][i])
},modeFromHash(location.hash,Object.keys(templates)))
choices(get('colors'),palettes,name=>palette=name)
get('install').onclick=()=>document.querySelector('dialog').showModal()
get('save').onclick=()=>{
  const a=document.createElement('a')
  a.download='Bloomfy-'+mode+'.png'
  a.href=canvas.toDataURL()
  a.click()
}
get('share').hidden=!navigator.canShare?.({files:[new File(['test'],'test.png',{type:'image/png'})]})
get('share').onclick=()=>canvas.toBlob(async blob=>{
  try {
    await navigator.share({files:[new File([blob],'Bloomfy.png',{type:'image/png'})]})
  } catch(e) {
    if(e.name!=='AbortError') statusLine.textContent='Pobierz PNG i udostępnij obraz z telefonu.'
  }
})
Promise.all(['40px Fraunces','italic 40px Fraunces'].map(f=>document.fonts.load(f))).then(render,()=>{})
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn)
