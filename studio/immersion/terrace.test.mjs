import assert from 'node:assert/strict'
import {poolSpec,basin} from './pool.js'
import {rooms} from './architecture.js'
import {allowed,route} from './path.js'
import {terrace,poolView,channel,step,slab} from './terrace.js'

function bounds(x,y,z,w,h,d){
 assert.ok(Math.min(w,h,d)>0)
 return [x-w/2,x+w/2,z-d/2,z+d/2]
}
const pavers=[],blocked=[[step,10,-8,6],[...channel,-8,6]]
const {left,right,back,front}=poolSpec
blocked.push([left,right,back,front])
basin((...p)=>{if(p[6]==='stone')blocked.push(bounds(...p))})
let area=0
terrace((...p)=>{
 const [a,b,c,d]=bounds(...p)
 for(const [l,r,u,v] of [...blocked,...pavers]){
  assert.ok(a>=r||b<=l||c>=v||d<=u,'overlap at '+[a,c])
 }
 area+=(b-a)*(d-c)
 pavers.push([a,b,c,d])
})
assert.equal(pavers.length,130)
assert.ok(step<slab)
const [x,,z]=poolView
assert.ok(allowed(x,z))
for(const [tx,tz] of [[-.68,-2.35],[2.44,1.02],[7.99,2.95],[7,-6.78]]){
 const target={x:tx,z:tz}
 assert.deepEqual(route({x,z},target).at(-1),target)
}
let door=false
rooms((...p)=>{
 if(p[7]!=='Store')return
 const [l,r,b,f]=bounds(...p)
 if(p[6]==='oak'&&p[4]>2)door=true
 if(p[1]-p[4]/2<2.237&&f>=-6.2&&b<=-5.8)assert.ok(l>=6.08+.17||r<=5.73-.17)
})
assert.ok(door)
console.log('PASS: 130 terrace pieces, clear coping and channel, open store, pool routes',area.toFixed(3))
