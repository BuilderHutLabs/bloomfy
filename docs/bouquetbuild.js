import {arrangeRoses,bouquetRadius} from './arrangement.js'
import {paperSheets,ribbonTail} from './wrapping.js'
import {mergeGeometries} from './geometry.js'
import {greenery} from './greenery.js'
// The bouquet as one group: roses, greenery, paper and ribbon. Scenes hang
// `group` wherever they need it. `heads` is the loaded heads.glb scene and
// `translucent(material,rose,gypsophila)` is the caller's backlight shader.
// `makeCanvas()` draws the paper and satin weave textures; it defaults to the DOM.
export function createBouquetBuilder({T,heads,anisotropy,translucent,makeCanvas=()=>document.createElement('canvas')}){
 const {sin,cos,PI}=Math, tau=2*PI,V=(...a)=>new T.Vector3(...a)
 const group=new T.Group()
 const material=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
 const stem=material(0x435535)
 const paper=[material(0xb88178),material(0xf6dfc7),material(0xe6b8a8)],gold=material(0xdeae66,.34,.45)
 const satin=new T.MeshPhysicalMaterial({color:0x871637,side:T.DoubleSide,roughness:.34,sheen:1,sheenColor:0xff9ca2,sheenRoughness:.44})
 const originals=new Map()
 heads.traverse(o=>{
  // Tiny drops need bright specular highlights without another transmission pass.
  if(o.isMesh&&o.material.name!=='Velvet'){
    o.geometry.deleteAttribute('color')
    o.material=new T.MeshPhysicalMaterial({
      name:'Dew',color:0xfffaff,transparent:true,opacity:.115,depthWrite:false,
      roughness:.16,ior:1.333,clearcoat:1,clearcoatRoughness:.15
    })
    // Transparent centres with a glint that follows the key light.
    o.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        float edge=pow(1.-abs(dot(eye,normal)),2.);
        vec3 halfway=normalize(eye+directionalLights[0].direction);
        float glint=smoothstep(.88,.995,dot(normal,halfway));
        diffuseColor.a=.024+.21*edge+.54*glint;
        outgoingLight=mix(outgoingLight*.63,directionalLights[0].color*.66,glint);
        #include <opaque_fragment>
      `)
    }
  }
  if(o.material?.name==='Velvet'){
    originals.set(o.geometry,o.geometry.attributes.color.array.slice())
    o.material.shadowSide=T.DoubleSide
    o.material.roughness=.77
    o.material.normalScale.set(.62,-.62)
    translucent(o.material,true)
  }
 })
 function mesh(g,m){
  const obj=new T.Mesh(g,m)
  obj.castShadow=obj.receiveShadow=true
  group.add(obj)
  return obj
 }
 function surface(n,m,fn,mat){
  const pos=[],idx=[],uv=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const k=pos.length/3
    pos.push(...fn(i/n,j/m).toArray())
    if(mat.map)uv.push(i/n,j/m)
    if(i*j)idx.push(k-m-2,k-1,k,k,k-m-1,k-m-2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(mat.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(g,mat)
 }
 function roseStem(start,end){
  // Gather the stems under the ribbon, then open out inside the wrapper.
  surface(10,8,(t,v)=>{
    const p=start.clone().lerp(end,t*t*(2-t))
    p.y=start.y+(end.y-start.y)*t
    return p.add(polar(v*tau,.065*(1-.14*t),0))
  },stem)
 }
 function polar(a,r,y){return V(r*sin(a),y,r*cos(a))}
 // A tile of fine fibres in paper, or closely spaced threads in satin.
 // Using a colour map keeps the weave in exported GLBs as well.
 function weave(silk){
  const tile=makeCanvas()
  tile.width=tile.height=256
  const ctx=tile.getContext('2d')
  let seed=185
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,256,256)
  for(let i=0;i<18000;i++){
    const x=rand()*256,y=rand()*256
    ctx.fillStyle='rgba(67,43,33,'+rand()*(silk ? .085 : .15)+')'
    if(silk)ctx.fillRect(x,y,rand()*8,.6)
    else ctx.fillRect(x,y,1+rand()**8*7,1)
  }
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=anisotropy
  return map
 }
 const fibre=weave(false)
 for(const sheet of paper){
  sheet.map=fibre
  sheet.roughness=.85
 }
 satin.map=weave(true)
 satin.sheen=.68
 satin.roughness=.29
 function wrapping(R){
  paperSheets(R,surface,polar,paper,gold)
  surface(160,12,(t,v)=>{
    const a=t*tau+.12*v
    const gather=.15*sin(a*11)+.052*sin(a*22+.6)+.047*cos(a*7)
    return polar(a,.56+.75*v+gather*(.23+v),-4.43-v*(2.2+.22*sin(t*tau*5)+.1*cos(a*8)))
  },paper[2])
  surface(96,10,(t,v)=>polar(t*tau,.705+.035*sin(v*PI)+.015*cos(5*PI*v+t*tau),-4.72+.65*v+.04*sin(t*tau*2)),satin)
  // Both sides of each loop return to the knot. The ribbon narrows and
  // creases where it is pinched, then twists open into two notched tails.
  for(const side of [-1,1]){
    surface(64,16,(t,v)=>{
      const w=v-.5,s=sin(t*PI),fold=sin(t*tau)
      const pinch=.07*sin(5*PI*v+.6*side)*(1-s)**2
      const width=.34+.65*s
      const roll=.26*cos(PI*t)+.13*side-.12
      return V(side*(.06+(1.68+.12*side+.32*w)*s),
        -4.36+(.45+.12*side)*s+.245*fold+w*width*cos(roll)+pinch,
        1.08-.36*fold+.16*s+w*width*sin(roll)+.36*w*w+pinch)
    },satin)
    surface(52,16,(t,v)=>ribbonTail(side,t,v,V),satin)
  }
  // A strip wrapped across the pinched loops, with rolled edges.
  surface(48,18,(t,v)=>{
    const a=t*tau,w=v-.5
    const fullness=1+.09*cos(PI*4*w)+.035*sin(PI*6*w+a)
    return V(.53*w+.074*sin(a),-4.37+.35*cos(a)*fullness+.095*w,
      1.18+.41*sin(a)*fullness+.06*w)
  },satin)
 }
 // Combine static decorations by material so each needs just one draw per pass.
 function batch(){
  const groups=new Map()
  for(const o of group.children){
    const g=o.geometry
    o.updateMatrix()
    g.applyMatrix4(o.matrix)
    if(!o.material.map)g.deleteAttribute('uv')
    if(!groups.has(o.material))groups.set(o.material,[])
    groups.get(o.material).push(g)
  }
  group.clear()
  for(const [m,gs] of groups){
    const g=mergeGeometries(gs)
    mesh(g,m)
    gs.forEach(x=>x.dispose())
  }
 }
 function arrange(count){
  for(const o of group.children)if(o.isMesh)o.geometry.dispose()
  group.clear()
  const R=bouquetRadius(count)
  wrapping(R)
  batch()
  const crowns=arrangeRoses(count,heads,(o,start,end)=>{
    o.traverse(child=>{if(child.isMesh&&child.material.name!=='Dew')child.castShadow=child.receiveShadow=true})
    group.add(o)
    roseStem(start,end)
  })
  greenery(R,count,mesh,crowns)
  translucent(group.getObjectByName("Leaves").material,false)
  translucent(group.getObjectByName("Gypsophila").material,false,true)
 }
 function recolor({tone,wrap,ribbon}){
  const sheets=[
    [0xb88178,0xf6dfc7,0xe6b8a8],[0xb59c83,0xfff8ea,0xf0e3ca],
    [0x47604d,0xc0cfad,0x829783],[0x2a1c29,0x754254,0x392937]
  ]
  paper.forEach((p,i)=>p.color.set(sheets[wrap][i]))
  const tint=[[0],[1.42,.61,.79],[1.46,1.18,.88],[1.52,1.52,1.52],[1.51,.64,.34],[.95,.49,1.32]][tone]
  for(const [geometry,source] of originals){
    const attr=geometry.attributes.color
    for(let k=0;k<attr.count;k++){
      const i=k*attr.itemSize,x=source[i],v=Math.pow(x,.76)
      const depth=1-Math.min(1,x*2.2)
      if(!tone)attr.setXYZ(k,x*(1-.18*depth),source[i+1],source[i+2])
      else{
        const warmth=tone===2 ? .24 : tone===3 ? .09 : .075
        attr.setXYZ(k,tint[0]*v*(1+depth*.09),tint[1]*v*(1-depth*warmth),tint[2]*v*(1-depth*warmth*1.35))
      }
    }
    attr.needsUpdate=true
  }
  satin.color.set([0x871637,0x9a5266,0x38594b,0xc79545,0xf3e7d4][ribbon])
  satin.sheenColor.set([0xff9ca2,0xffbecd,0x97caac,0xffdc87,0xfff6df][ribbon])
 }
 function dispose(){
  for(const o of group.children)if(o.isMesh)o.geometry.dispose()
  group.clear()
  for(const m of [stem,...paper,gold,satin])m.dispose()
  fibre.dispose()
  satin.map.dispose()
 }
 return {group,arrange,recolor,materials:{stem,paper,gold,satin},dispose}
}
