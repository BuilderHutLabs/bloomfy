// Podpis ze zdjęcia białej kartki: wyrównanie światła, usunięcie papieru, ramka przycinania.
// Ta sama metoda co w DuckFix (signature/extract.ts, scan/enhance.ts „whiten”).

// Jasność papieru w każdym punkcie: maksima bloków, wygładzone 3×3, interpolowane dwuliniowo.
function paperLevel(d,w,h){
 const B=Math.max(8,Math.round(Math.max(w,h)/40)),bw=Math.ceil(w/B),bh=Math.ceil(h/B)
 const raw=new Float32Array(bw*bh)
 for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){
   let m=0
   for(let y=by*B;y<Math.min(h,(by+1)*B);y++)for(let x=bx*B;x<Math.min(w,(bx+1)*B);x++){
     const i=(y*w+x)*4,v=(d[i]+d[i+1]+d[i+2])/3
     if(v>m)m=v
   }
   raw[by*bw+bx]=m
 }
 const smooth=new Float32Array(bw*bh)
 for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){
   let s=0,n=0
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const yy=by+dy,xx=bx+dx
     if(yy>=0&&yy<bh&&xx>=0&&xx<bw){s+=raw[yy*bw+xx];n++}
   }
   // blok pełen atramentu nie może zaniżyć poziomu papieru poniżej średniej sąsiadów
   smooth[by*bw+bx]=Math.max(raw[by*bw+bx],s/n)
 }
 return(x,y)=>{
   const fx=Math.min(bw-1,Math.max(0,x/B-.5)),fy=Math.min(bh-1,Math.max(0,y/B-.5))
   const x0=Math.floor(fx),y0=Math.floor(fy),x1=Math.min(bw-1,x0+1),y1=Math.min(bh-1,y0+1),ax=fx-x0,ay=fy-y0
   const top=smooth[y0*bw+x0]*(1-ax)+smooth[y0*bw+x1]*ax
   const bot=smooth[y1*bw+x0]*(1-ax)+smooth[y1*bw+x1]*ax
   return top*(1-ay)+bot*ay
 }
}
const levels=v=>Math.max(0,Math.min(255,(v-25)*255/200))

// Zdjęcie podpisu (RGBA) → atrament na przezroczystym tle (nowy bufor). Kolor długopisu zostaje.
export function extractInk(src,w,h){
 const d=src.slice()
 if(!w||!h)return d
 const bg=paperLevel(d,w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,k=255/Math.max(24,bg(x,y))
   for(let c=0;c<3;c++)d[i+c]=levels(d[i+c]*k)
   const lum=(d[i]+d[i+1]+d[i+2])/3
   // papier (≥ 200) przezroczysty, atrament (≤ 110) kryjący, miękkie brzegi pomiędzy
   const a=Math.max(0,Math.min(255,(200-lum)*255/90))
   if(a>0){d[i]*=.75;d[i+1]*=.75;d[i+2]*=.75}
   d[i+3]=a
 }
 return d
}

function inkBounds(d,w,h){
 let x0=w,y0=h,x1=-1,y1=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>60){
   if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y
 }
 return x1<0?null:{x0,y0,x1,y1}
}

// Początkowa ramka: tam, gdzie jest atrament, z marginesem (ułamek dłuższego boku zdjęcia).
export function inkBox(d,w,h,margin){
 const b=inkBounds(d,w,h)
 if(!b)return null
 const m=Math.round(margin*Math.max(w,h))
 const x0=Math.max(0,b.x0-m),y0=Math.max(0,b.y0-m),x1=Math.min(w-1,b.x1+m),y1=Math.min(h-1,b.y1+m)
 return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}
}

// Kopia prostokąta pikseli RGBA (prostokąt przycięty do obrazu).
export function cropRgba(d,w,h,r){
 const x0=Math.max(0,Math.min(w-1,Math.round(r.x))),y0=Math.max(0,Math.min(h-1,Math.round(r.y)))
 const x1=Math.max(x0+1,Math.min(w,Math.round(r.x+r.w))),y1=Math.max(y0+1,Math.min(h,Math.round(r.y+r.h)))
 const cw=x1-x0,ch=y1-y0,out=new Uint8ClampedArray(cw*ch*4)
 for(let y=0;y<ch;y++)out.set(d.subarray(((y0+y)*w+x0)*4,((y0+y)*w+x1)*4),y*cw*4)
 return {data:out,width:cw,height:ch}
}

// Przycina przezroczysty obraz do atramentu z małym marginesem; null, gdy nic nie napisano.
export function trimToInk(d,w,h){
 const b=inkBounds(d,w,h)
 if(!b)return null
 const m=Math.max(4,Math.round(Math.max(b.x1-b.x0,b.y1-b.y0)*.04))
 const x0=Math.max(0,b.x0-m),y0=Math.max(0,b.y0-m),x1=Math.min(w-1,b.x1+m),y1=Math.min(h-1,b.y1+m)
 return cropRgba(d,w,h,{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1})
}

// Ramka po przeciągnięciu rogu (albo środka) o dx, dy pikseli zdjęcia.
export function dragCrop(r,handle,dx,dy,w,h,min=10){
 if(handle==='move')return {x:Math.max(0,Math.min(w-r.w,r.x+dx)),y:Math.max(0,Math.min(h-r.h,r.y+dy)),w:r.w,h:r.h}
 let x0=r.x,y0=r.y,x1=r.x+r.w,y1=r.y+r.h
 if(handle==='nw'||handle==='sw')x0=Math.max(0,Math.min(x1-min,x0+dx))
 else x1=Math.min(w,Math.max(x0+min,x1+dx))
 if(handle==='nw'||handle==='ne')y0=Math.max(0,Math.min(y1-min,y0+dy))
 else y1=Math.min(h,Math.max(y0+min,y1+dy))
 return {x:x0,y:y0,w:x1-x0,h:y1-y0}
}

// Rozmiar podpisu wpasowanego w pole bez rozciągania i bez powiększania.
export function fitBox(w,h,maxW,maxH){
 const k=Math.min(1,maxW/w,maxH/h)
 return {width:Math.round(w*k),height:Math.round(h*k)}
}
