import assert from 'node:assert/strict'
import {budget} from './quality.js'
for(const [w,h,d] of [[390,780,3],[1440,900,1],[3840,2160,2],[7680,4320,3]]){
 for(const mode of ['auto','eco','standard','high','ultra']){
  const b=budget(mode,w,h,d,2048,w<650)
  assert.ok(Math.floor(w*b.ratio)*Math.floor(h*b.ratio)<=b.pixels)
  assert.ok(b.shadow<=2048&&w*b.ratio<=2048)
  if(mode==='auto')assert.ok(b.reflect<=1&&b.ratio<=d)
 }
}
assert.equal(budget('auto',390,780,3,4096,true).ratio,1)
assert.equal(budget('ultra',390,780,3,4096,true).shadow,4096)
console.log('PASS: automatic, manual and hardware drawing limits')
