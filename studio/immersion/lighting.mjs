// Export the exact web sky and design clock for the editable Blender scene.
import {writeFileSync} from 'node:fs'
import {DataUtils} from 'three'
import {skyProbe,conditions} from './sky.js'
import assert from 'node:assert/strict'
const {width,height,data}=skyProbe(false).image
const pixels=Array.from(data,x=>DataUtils.fromHalfFloat(x))
assert.ok(pixels.every(Number.isFinite)&&pixels.some(v=>v>1))
const frames=[]
for(let minute=0;minute<=1440;minute+=15){
 const {day,lamps,sunset,sun}=conditions(minute/60,'clear')
 const [x,y,z]=sun.toArray()
 frames.push({minute,day,lamps,sunset,dir:[x,-z,y]})
}
assert.ok(frames[0].lamps===1&&frames[48].lamps===0)
assert.ok(frames[0].dir.every((v,i)=>Math.abs(v-frames.at(-1).dir[i])<1e-12))
writeFileSync(process.argv[2],JSON.stringify({width,height,pixels,frames}))
