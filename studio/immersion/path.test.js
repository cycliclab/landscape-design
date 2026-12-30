import assert from 'node:assert/strict'
import {route,allowed} from './path.js'
const start={x:1.87,z:8.6}
for(const [x,z] of [[0,1],[4,2.82],[2.75,6.6],[-3.4,3],[5,-1],[7,0],[8.6,2],[7.97,3.96],[0,-5],[-2.32,7.6],[7,-5.3],[6.4,3],[6,4.1],[7,-5.95]]){
 assert.deepEqual(route(start,{x,z}),[])
}
assert.equal(route(start,{x:3.07,z:4.32}).length,2)
assert.equal(route(start,{x:3.07,z:8.55}).length,1)
for(const [x,z] of [[2.41,4],[-3,-3.4],[-.68,-2.35],[2.44,1.02],[7.99,2.95],[7,-4.2],[6.67,-3.39],[8.04,1.56],[7,-6.78]]){
 const path=route(start,{x,z})
 assert.deepEqual(path.at(-1),{x,z})
 assert.ok(path.length>1)
 let a=start
 for(const b of path){
  for(let i=0;i<=1000;i++){
   assert.ok(allowed(a.x+(b.x-a.x)*i/1000,a.z+(b.z-a.z)*i/1000))
  }
  a=b
 }
}
console.log('PASS: blocked targets, direct route, pool detours')

const inside={x:7.99,z:2.95}
assert.deepEqual(route(inside,start).at(-1),start)
for(const z of [-5,-2,0,2,3,4])assert.ok(!allowed(4.94,z))
assert.ok(allowed(4.94,1))
console.log('PASS: dining room entry and exit, glass, furniture and planters')
// The Pavilion preset faces the opening. Forward should clear the last chair.
for(let i=0;i<=100;i++){
 const t=i/100
 assert.ok(allowed(2.44+4.44*t,1.02+.48*t))
}
