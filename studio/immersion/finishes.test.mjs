import assert from 'node:assert/strict'
import {surface} from './finishes.js'

const large=['oak','sandstone','linen','brushed']
for(const key of [...large,'ceramic','powder','basalt','concrete','soil']){
 for(const compact of large.includes(key)?[true,false]:[false]){
  const {n,height,normal,albedo,orm}=surface(key,compact)
  assert.equal(n,!compact&&large.includes(key)?1024:512)
  let lo=255,hi=0
  for(let i=0;i<n*n;i+=113){
   const k=4*i
   assert(Number.isFinite(height[i]))
   const length=Math.hypot(normal[k]-128,normal[k+1]-128,normal[k+2]-128)
   assert(Math.abs(length-127)<1&&normal[k+2]>128)
   assert(orm[k+3]===255&&normal[k+3]===255&&albedo[k+3]===255)
   assert.equal(orm[k+2],orm[2])
   lo=Math.min(lo,orm[k+1]);hi=Math.max(hi,orm[k+1])
  }
  assert(hi-lo>12,key)
 }
}
console.log('PASS nine finishes, full and compact map sizes, normals, roughness and metallic')
