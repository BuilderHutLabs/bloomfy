import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Ray,Vector3} from '../docs/three.js'
import {paperSheets} from '../docs/wrapping.js'

// Use the same grid, diagonal and float precision as surface() in bouquet.js.
function triangles(radius){
 const result=[]
 const polar=(a,r,y)=>new Vector3(Math.fround(r*Math.sin(a)),Math.fround(y),Math.fround(r*Math.cos(a)))
 function surface(n,m,point){
   const vertices=[]
   function add(...v){
     result.push({v,bounds:new Box3().setFromPoints(v)})
   }
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
     const k=vertices.length
     vertices.push(point(i/n,j/m))
     if(!i||!j)continue
     add(vertices[k-m-2],vertices[k-1],vertices[k])
     add(vertices[k],vertices[k-m-1],vertices[k-m-2])
   }
 }
 paperSheets(radius,surface,polar,[],null)
 return result.sort((a,b)=>a.bounds.min.x-b.bounds.min.x)
}

const ray=new Ray(),hit=new Vector3()
function pierces(a,b){
 for(let i=0;i<3;i++){
   ray.origin.copy(a[i])
   ray.direction.subVectors(a[(i+1)%3],a[i])
   const length=ray.direction.length()
   ray.direction.normalize()
   if(ray.intersectTriangle(...b,false,hit)){
     const d=hit.distanceTo(ray.origin)
     if(d>1e-6&&d<length-1e-6)return true
   }
 }
 return false
}

for(const [size,radius] of [[3,2.88],[7,3.57],[12,4.22]]){
 test('Paper and gold trim have no crossing triangles, '+size+' roses',()=>{
   const all=triangles(radius)
   assert.ok(all.length>0)
   for(let i=0;i<all.length;i++){
     const a=all[i]
     for(let j=i+1;j<all.length;j++){
       const b=all[j]
       if(b.bounds.min.x>a.bounds.max.x)break
       if(!a.bounds.intersectsBox(b.bounds)||a.v.some(v=>b.v.includes(v)))continue
       if(pierces(a.v,b.v)||pierces(b.v,a.v))assert.fail('Crossing at '+hit.toArray())
     }
   }
 })
}
