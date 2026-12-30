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
