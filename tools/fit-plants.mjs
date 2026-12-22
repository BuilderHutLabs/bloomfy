// Run node tools/fit-plants.mjs after changing the arrangements or plant geometry.
// Test real triangles once, then ship only the winning angles to mobile clients.
import * as T from '../docs/three.js'
import {GLTFLoader} from '../docs/loader.js'
import {arrangeRoses,bouquetRadius} from '../docs/arrangement.js'
import {paperSheets} from '../docs/wrapping.js'
import {readFileSync,writeFileSync} from 'node:fs'

// No texture pixels needed for a geometry-only pass.
const noop=()=>{}
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
globalThis.document={createElement:()=>({getContext:()=>context})}
const {greenery}=await import('../docs/greenery.js')
const file=readFileSync(new URL('../docs/heads.glb',import.meta.url))
const {scene}=await new GLTFLoader().register(parser=>({
 name:'GeometryOnly',
 beforeRoot(){
   for(const m of parser.json.materials){
     delete m.normalTexture
     delete m.pbrMetallicRoughness.baseColorTexture
   }
 }
})).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')

 function tree(geo,matrix){
  const vertices=new Map(),box=new T.Box3()
  function point(i){
    const j=geo.index.getX(i)
    if(!vertices.has(j)){
     const v=new T.Vector3().fromBufferAttribute(geo.attributes.position,j)
     if(matrix)v.applyMatrix4(matrix)
     vertices.set(j,v)
     box.expandByPoint(v)
    }
    return vertices.get(j)
  }
  const tris=[]
  for(let i=0;i<geo.index.count;i+=3){
   const pts=[point(i),point(i+1),point(i+2)]
   tris.push({pts,box:new T.Box3().setFromPoints(pts)})
  }
  return {box,tris}
 }

 const ray=new T.Ray(),hit=new T.Vector3()
 function cut(a,b){
  for(let i=0;i<3;i++){
   ray.origin.copy(a[i]);ray.direction.subVectors(a[(i+1)%3],a[i])
   const len=ray.direction.length()
   if(ray.intersectTriangle(...b,false,hit)){
    const d=hit.distanceTo(ray.origin)
    if(d>1e-6&&d<len-1e-6)return true
   }
  }
  return false
 }
 function split(g){
  if(g.children)return g.children
  const size=g.box.getSize(new T.Vector3())
  const k=size.x>size.y&&size.x>size.z?'x':size.y>size.z?'y':'z'
  g.tris.sort((a,b)=>a.box.min[k]-b.box.min[k])
  const m=g.tris.length>>1
  return g.children=[g.tris.slice(0,m),g.tris.slice(m)].map(tris=>({tris,box:tris.reduce((b,t)=>b.union(t.box),new T.Box3())}))
 }
 function crosses(a,b){
  if(!a.box.intersectsBox(b.box))return false
  if(a.tris.length<b.tris.length)return crosses(b,a)
  if(a.tris.length>12)return split(a).some(c=>crosses(c,b))
  return a.tris.some(t=>b.tris.some(u=>t.box.intersectsBox(u.box)&&(cut(t.pts,u.pts)||cut(u.pts,t.pts))))
 }


function paperTree(R){
 const vertices=[],faces=[]
 function surface(n,m,point){
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
     const k=vertices.length/3
     vertices.push(...point(i/n,j/m))
     if(i&&j)faces.push(k-m-2,k-1,k,k,k-m-1,k-m-2)
   }
 }
 paperSheets(R,surface,(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)],[],null)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setIndex(faces)
 return tree(geo)
}

const choices=[]
for(const a of [0,.28,-.28,.6,-.6,.96,-.96])
 for(const b of [0,.28,-.28,.62,-.62,-.96])
   for(const c of [0,.56,-.56])choices.push([a,b,c])
const penalty=([a,b,c,slide=0])=>a*a+b*b+c*c*.4+12*slide*slide
choices.sort((a,b)=>penalty(a)-penalty(b))
// Only use a larger bend when every gentle option intersects something.
for(const a of [0,.45,-.45,1.22,-1.22])
 for(const b of [0,.88,-.75])
   for(const c of [-1,1])choices.push([a,b,c])
// Alternative attachment points help when the base itself is inside a rose.
const leafChoices=choices.slice()
for(const slide of [-.04,.04,-.085,-.14,-.205])
 for(const pose of choices.slice(0,32))leafChoices.push([...pose,slide])
leafChoices.sort((a,b)=>penalty(a)-penalty(b))
const result={},sprays={}
for(const count of [3,7,12]){
 const R=bouquetRadius(count),paper=paperTree(R)
 const roses=[],leaves=[],angles=[]
 const crowns=arrangeRoses(count,scene,o=>{
   o.updateMatrixWorld(true)
   o.traverse(child=>{
     if(child.material?.name==='Velvet')roses.push(tree(child.geometry,child.matrixWorld))
   })
 })
 const pairs=[]
 roses.forEach((a,i)=>roses.slice(0,i).forEach((b,j)=>{if(crosses(a,b))pairs.push([j,i])}))
 if(process.argv.includes("--roses")){console.log(count,pairs,"paper",roses.map((r,i)=>crosses(r,paper)?i:null).filter(i=>i!==null));continue}
 const placed=[]
 sprays[count]={}
 let florets
 greenery(R,count,()=>({}),crowns,{
   spray(plant,from,pivot,index){
     const geo=new T.BufferGeometry()
     const faces=plant.faces.slice(from),first=Math.min(...faces)
     geo.setAttribute('position',new T.Float32BufferAttribute(plant.positions.slice(first*3),3))
     geo.setIndex(faces.map(i=>i-first))
     for(const params of choices){
       const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(...params))
       matrix.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(matrix)))
       const candidate=tree(geo,matrix)
       if(roses.some(r=>crosses(candidate,r))||placed.some(f=>crosses(candidate,f))||crosses(candidate,paper))continue
       placed.push(candidate)
       if(penalty(params))sprays[count][index]=params
       return sprays[count][index]
     }
     placed.push(tree(geo))
   },
   flowers(g){florets=tree(g)},
   leaf(build){
     let best=Infinity,selected,candidate
     for(const params of leafChoices){
       const blade=tree(build(params))
       let cost=penalty(params)
       if(crosses(blade,paper))cost+=30
       if(roses.some(r=>crosses(blade,r)))cost+=12
       if(crosses(blade,florets))cost+=9
       for(const other of leaves){
         if(cost>=best)break
         if(crosses(blade,other))cost+=3
       }
       if(cost<best){best=cost;selected=params;candidate=blade}
       if(cost<3)break
     }
     leaves.push(candidate)
     angles.push(penalty(selected)?selected:null)
     return selected
   }
 })
 result[count]=angles
 const collisions=leaves.filter((leaf,i)=>leaves.slice(0,i).some(other=>crosses(leaf,other)))
 console.log('Leaves touching other leaves:',collisions.length,'paper:',leaves.filter(l=>crosses(l,paper)).length)
 console.log(count,angles.length,'leaves, rose overlaps',pairs)
}
if(!process.argv.includes("--roses"))writeFileSync(new URL('../docs/spacing.js',import.meta.url),
 '// Generated with node tools/fit-plants.mjs. Entries are [turn, lift, roll, optional stem offset] or null for unchanged leaves.\nexport const leafAngles='+JSON.stringify(result)+'\nexport const sprayAngles='+JSON.stringify(sprays)+'\n')
