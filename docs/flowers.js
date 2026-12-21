const palettes = {
  'Piwonia': ['#c74360','#ffac9f','#ffca68','#fff7ed','#803248'],
  'Lawenda': ['#76579d','#c398d9','#ffc699','#faf6ff','#4e396d'],
  'Słonecznik': ['#ec8743','#ffd266','#f8aa84','#fff9e7','#894520'],
  'Chaber': ['#426cad','#8dbedb','#fad2b0','#f3f9ff','#284975'],
  'Szałwia': ['#327768','#a7c591','#ffd193','#f4f9ee','#235346']
}

function bouquet(c, x, y, scale, angle, colors) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(scale,scale)
  function oval(x,y,w,h,angle,color) {
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  function line(path,color,width) {
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke(new Path2D(path))
  }
  const blooms = [
    [-252,88,56,2], [302,103,54,0], [65,110,93,1], [-120,0,101,0],
    [215,-80,91,1], [-330,-75,73,1], [-214,-180,46,2],
    [10,-218,68,1], [70,-67,116,0], [-71,157,49,2], [200,58,43,2]
  ]
  for (const [bx,by] of blooms) {
    line('M'+(-bx*.31)+' 455 Q0 325 '+bx+' '+by,'#426754',7)
  }
  for(const [bx,by] of [[-386,135],[370,6],[-125,-280],[120,-268],[-335,-185],[322,-165],[285,225],[-244,242]]) {
    c.save()
    c.translate(0,320)
    c.rotate(Math.atan2(bx,320-by))
    const len=Math.hypot(bx,320-by)
    line('M0 0 V-'+len,'#426754',5)
    for(let i=0;i<6;i++) {
      const side=i%2?1:-1
      oval(side*32,-len+i*52,22,68,side*.57,i%3?'#46755f':'#88a77c')
    }
    c.restore()
  }
  for(const [bx,by,r,k] of blooms) {
    c.save()
    c.translate(bx,by)
    const n=[7,5,12][k]
    for(let i=0;i<n;i++){
      c.rotate(Math.PI*2/n)
      oval(0,-r*.55,r*(k===2?.146:.37),r*.52,.14,colors[k])
      oval(0,-r*.43,r*.035,r*.24,.15,'#752d352b')
    }
    oval(0,0,r*.3,r*.3,0,k===2?colors[4]:'#ffce62')
    for(let i=0;i<10;i++){
      c.rotate(Math.PI/5)
      oval(0,r*.21,3,4,0,colors[4])
    }
    c.restore()
  }
  line('M-100 434 Q-22 380 0 337 C-196 204 -168 438 0 337 C174 188 193 426 0 337 Q53 413 136 436',colors[0],17)
  c.restore()
}
