import * as T from 'three'
import assert from 'node:assert/strict'
import {planting,islands} from './botany.js'
const scene=new T.Scene()
const plants=planting(scene,[[0,5,0,1,0]])
assert.equal(plants.beds.length,5)
let nearCount=0,farCount=0
for(const {mesh,near,far} of plants.beds){
 assert.ok(mesh.isInstancedMesh)
 assert.ok(near.attributes.position.count>far.attributes.position.count)
 for(const g of [near,far]){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  assert.equal(g.attributes.flex.count,g.attributes.position.count)
 }
 const count=mesh.name==='Eucalyptus'?24:mesh.count
 nearCount+=near.attributes.position.count*count/3
 farCount+=far.attributes.position.count*count/3
}
for(const [d,level] of [[32,'far'],[26,'far'],[20,'near'],[26,'near']]){
 plants.update(0,{position:new T.Vector3(0,0,d)})
 for(const b of plants.beds)assert.equal(b.mesh.geometry,b[level])
}
for(const [x,z,r] of islands)assert.ok(z+r<9||x+r<1.21||x-r>3.19)
console.log('PASS: instancing, attributes, LOD hysteresis and entry path', {nearCount,farCount})

// An orthographic camera keeps a fixed orbit distance even at leaf scale.
const ortho=new T.OrthographicCamera(-20,20,20,-20,.01,250)
ortho.position.z=65
for(const [zoom,level] of [[1,'far'],[4,'near'],[2.8,'near'],[1,'far']]){
 ortho.zoom=zoom
 plants.update(1,ortho)
 for(const b of plants.beds)assert.equal(b.mesh.geometry,b[level])
}
assert.ok(farCount<nearCount*.27&&nearCount<330000)
const {woodland}=await import('./woodland.js')
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}
const materials=new Map()
const grove=woodland(materials)
assert.equal([...materials.keys()][0].map.wrapT,T.RepeatWrapping)
assert.deepEqual(grove.crowns,woodland(new Map()).crowns)
assert.equal(grove.crowns.length,24)
assert.equal(grove.trunks.length,57)
const layout=planting(new T.Scene(),grove.crowns)
for(const {mesh,near,far} of layout.beds){
 for(const g of [near,far]){
  mesh.geometry=g
  mesh.computeBoundingBox()
  const {min,max}=mesh.boundingBox
  assert.ok(min.x>=-9&&max.x<=11&&min.z>=-12&&max.z<=12,mesh.name)
 }
}
for(const g of [...grove.trunks,grove.blades]){
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
}
console.log('PASS: orthographic zoom, deterministic branching and plant bounds')
