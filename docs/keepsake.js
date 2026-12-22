/* Each page is a local JPEG of the same canvas used for the letter.
   Only image bytes enter the PDF. Private text never becomes PDF syntax. */
export async function giftPDF(size,color,visitPages,portrait){
 const flowers=portrait?.()||new Image()
 if(!portrait){
   flowers.src='./rose'+size+color+'.webp'
   await flowers.decode()
 }
 const canvas=document.createElement('canvas')
 canvas.width=900
 canvas.height=1200
 const g=canvas.getContext('2d')
 const chunks=[],offsets=[0],kids=[]
 let position=0
 function emit(part){
   chunks.push(part)
   position+=typeof part==='string'?part.length:part.byteLength
 }
 function object(id,body,stream){
   offsets[id]=position
   emit(id+' 0 obj\n<< '+body)
   if(stream){
     emit(' /Length '+(stream.byteLength||stream.length)+' >>\nstream\n')
     emit(stream)
     emit('\nendstream\n')
   }else emit(' >>\n')
   emit('endobj\n')
 }
 function appendPage(){
   const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.95).split(',')[1]),ch=>ch.charCodeAt(0))
   const id=3+kids.length*3
   kids.push(id+' 0 R')
   object(id,'/Type /Page /Parent 2 0 R /MediaBox [0 0 450 600] /Resources << /XObject << /Pic '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R')
   object(id+1,'/Type /XObject /Subtype /Image /Width 900 /Height 1200 /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode',jpeg)
   object(id+2,'','q 450 0 0 600 0 0 cm /Pic Do Q')
 }
 emit('%PDF-1.4\n')
 object(1,'/Type /Catalog /Pages 2 0 R')
 const gradient=g.createRadialGradient(450,480,100,450,480,800)
 gradient.addColorStop(0,'#fffcf8')
 gradient.addColorStop(1,'#eee0d3')
 g.fillStyle=gradient
 g.fillRect(0,0,900,1200)
 g.drawImage(flowers,40,47,820,980)
 g.textAlign='center'
 g.fillStyle='#65343e'
 g.font='italic 58px Georgia, serif'
 g.fillText('Kwiaty dla Ciebie',450,1100)
 appendPage()
 visitPages(sheet=>{
   g.fillStyle='#efe4d5'
   g.fillRect(0,0,900,1200)
   g.drawImage(sheet,0,0)
   appendPage()
 })
 object(2,'/Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+']')
 const xref=position
 emit('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const offset of offsets.slice(1))emit(String(offset).padStart(10,'0')+' 00000 n \n')
 emit('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
 return new Blob(chunks,{type:'application/pdf'})
}
export async function downloadGift(...args){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(await giftPDF(...args))
 a.download='Dla-Ciebie.pdf'
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),120000)
}
