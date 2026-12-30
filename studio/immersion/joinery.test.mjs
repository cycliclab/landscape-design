import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {joinery,detailNames} from './joinery.js'
import {rooms} from './architecture.js'
import {roundedBox,edgeRadius} from './edges.js'
import {quantities} from './quantities.js'

const items=[]
function add(group,finish,x,y,z,w,h,d,family=''){
 assert.ok(Math.min(w,h,d)>0)
 items.push({group,finish,x,y,z,w,h,d,family})
}
joinery(add)
assert.ok(items.every(p=>detailNames[p.group]))
assert.equal(items.filter(p=>p.group==='Chair').length,24)
assert.ok(items.filter(p=>p.group==='Chair').every(p=>p.family.startsWith('chair-')))
const plan={offsets:{sofa:[-.05,0],'chair-6-0.3':[0,.05]},surfaces:{}}
const moved=quantities({schedule:items,current:plan})
assert.equal(moved.find(p=>p.group==='Sofa').x,6.4-.05)
assert.equal(moved.filter(p=>p.family==='chair-6-0.3'&&p.z===.35).length,3)
rooms((x,y,z,w,h,d,finish,group,family)=>add(group,finish,x,y,z,w,h,d,family))
for(const p of items){
 const {x,y,z,w,h,d,group}=p
 if(['Track','Glazing','Latch'].includes(group)&&x<5.1)assert.ok(z+d/2<=0)
 if(Math.abs(x-6.79)<w/2+.29&&Math.abs(z+5.43)<d/2+.17){
  assert.ok(y+h/2<=.96||y-h/2>=1.14,'obstruction in sink '+JSON.stringify(p))
 }
}
for(const finish of ['linen','oak','brushed']){
 const dims=[.67,.55,.22],r=edgeRadius(8,finish,...dims)
 const g=roundedBox(...dims,r)
 g.computeBoundingBox()
 const sizes=g.boundingBox.getSize(new Vector3()).toArray()
 assert.ok(sizes.every((n,i)=>Math.abs(n-dims[i])<1e-6))
 const {normal,position}=g.attributes
 for(let i=0;i<normal.count;i++){
  const n=new Vector3().fromBufferAttribute(normal,i)
  assert.ok(Math.abs(n.length()-1)<1e-6)
  assert.ok(n.dot(new Vector3().fromBufferAttribute(position,i))>0)
 }
}
console.log('PASS: opening, sink clearance, furniture offsets, edge dimensions and normals')
