// A fixed tabletop behind the orbiting bouquet, shared by WebGL and the still view.
let table,observer,tone
export function setEvening(enabled,color){
 const studio=document.querySelector('.studio')
 studio.classList.toggle('evening',!!enabled)
 if(!enabled){
   observer?.disconnect()
   table?.remove()
   observer=null
   table=null
   return
 }
 if(!table){
   table=document.createElement('canvas')
   table.className='tabletop'
   table.setAttribute('aria-hidden','true')
   studio.prepend(table)
   observer=new ResizeObserver(paint)
   observer.observe(studio)
 }else if(tone!==color){
   tone=color
   paint()
 }
 tone=color
}
function paint(){
 if(!table)return
 const w=table.clientWidth,h=table.clientHeight
 if(!w||!h)return
 const ratio=Math.min(2,devicePixelRatio,1440/Math.max(w,h))
 table.width=w*ratio
 table.height=h*ratio
 const g=table.getContext('2d')
 g.scale(ratio,ratio)
 let seed=127
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const unit=Math.min(w,h),x=w*.861,y=Math.max(unit*.15,h*.156),r=unit*.082
 g.fillStyle='#653a2c'
 g.fillRect(0,0,w,h)
 // Fine grain follows each board, with a different phase across the joints.
 g.save()
 g.translate(w/2,h/2)
 g.rotate(-.19)
 const d=Math.hypot(w,h)/2
 for(let b=-d;b<d;b+=118){
   const phase=random()*7
   g.fillStyle='rgba(20,4,0,'+random()*.2+')'
   g.fillRect(-d,b,2*d,118)
   for(let j=0;j<320;j++){
     const v=random()*118,start=random()*2*d-d
     g.strokeStyle=random()<.45?'#f6bb8420':'#18050132'
     g.lineWidth=.2+random()*.95
     g.beginPath()
     for(let u=start,end=Math.min(d,start+random()*d);u<=end;u+=6){
       g.lineTo(u,b+v+Math.sin(u*.017+phase)*Math.sin(v*.04)*4+random()*.65)
     }
     g.stroke()
   }
   g.fillStyle='#1f09089c'
   g.fillRect(-d,b,2*d,1.3)
   g.fillStyle='#f7b47840'
   g.fillRect(-d,b+1.3,2*d,.8)
 }
 g.restore()
 function glow(cx,cy,radius,colors){
   const gradient=g.createRadialGradient(cx,cy,0,cx,cy,radius)
   colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c))
   g.fillStyle=gradient
   g.fillRect(0,0,w,h)
 }
 glow(w*.52,h*.46,d,['#17041033','#16031066','#0f0208ed'])
 glow(x,y,r*6,['#ffb443b0','#ec671129','#ff9e3500'])
 const shades=[['#65031b','#cf2641','#ff8994'],['#9b4057','#e8909b','#ffdad2'],['#a06742','#e2b786','#ffefd7'],['#b69f92','#faf3ec','#fff'],['#c96037','#ff9e7a','#ffdab0'],['#6f4689','#b68ad8','#f2dfff']][tone]
 for(const [a,b] of [[.13,.34],[.24,.15],[.175,.76],[.8,.61],[.88,.69],[.68,.88],[.11,.69],[.76,.43]]){
   g.save()
   g.translate(w*a,h*b)
   g.rotate(random()*6.28)
   g.scale(unit/450,unit/450)
   const fill=g.createLinearGradient(-9,-12,6,14)
   shades.forEach((c,i)=>fill.addColorStop(i/2,c))
   g.fillStyle=fill
   g.shadowColor='#160004cc'
   g.shadowBlur=6
   g.shadowOffsetY=4
   g.fill(new Path2D('M0 13 Q-20 1 -11 -10 Q-6 -15 0 -11 C18 -16 17 2 0 13'))
   g.restore()
 }
 // Brass saucer, translucent wax, wick and flame.
 g.translate(x,y)
 g.scale(r,r)
 function oval(radius,cy,color){
   g.fillStyle=color
   g.beginPath()
   g.ellipse(0,cy,radius,radius*.72,0,0,2*Math.PI)
   g.fill()
 }
 const gold=g.createLinearGradient(-1,0,1,0)
 ;['#683419','#ffd17a','#995126','#ffdf93','#6a3017'].forEach((c,i)=>gold.addColorStop(i/4,c))
 oval(1.18,.34,'#1c0705aa')
 oval(1.14,.24,gold)
 oval(1.07,.23,'#713314')
 const wax=g.createLinearGradient(-.84,0,.84,0)
 ;['#9c4725','#ffbd5b','#ffd881','#b96427'].forEach((c,i)=>wax.addColorStop(i/3,c))
 oval(.84,.18,wax)
 g.fillStyle=wax
 g.fillRect(-.84,-.38,1.68,.56)
 oval(.84,-.38,'#fff0a4')
 oval(.72,-.38,'#ffb43d')
 oval(.56,-.39,'#ffdc62')
 g.fillStyle='#481908'
 g.fillRect(-.035,-.66,.07,.29)
 g.shadowColor='#ffad21'
 g.shadowBlur=18*ratio
 g.fillStyle='#ffffe8'
 g.fill(new Path2D('M0 -.54 C-.38 -.57 -.07 -1.02 .06 -1.45 C.1 -.99 .41 -.61 0 -.54'))
}
