// Instrument only the offline modelling build. The public bundle has no exporter.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {build} from 'esbuild'
const source=read('immersion/garden.js','utf8')
 .replace('if(!batches.has(m))batches.set(m,[])',`
  window.parts.push({x,y,z,w,h,d,group:group||'Structure',color:m.color.getHexString()})
  if(!batches.has(m))batches.set(m,[])`)
 .replace('const canopy=foliage()',`
  window.layout=JSON.stringify({parts:window.parts, placements:placements.map((ms,i)=>({
    name:names[i],height:models[i].h,matrices:ms.map(m=>m.toArray())
  }))})
  return
  const canopy=foliage()`)
if(!source.includes('window.layout=')||!source.includes('window.parts.push('))throw Error('Capture hooks missing')
const {outputFiles}=await build({stdin:{contents:source,resolveDir:'immersion'},bundle:true,write:false,format:'iife'})
const assets=read('release/zh/showroom.html','utf8').split('<script>const files=')[1].split(';/*!')[0]
JSON.parse(assets)
write(process.argv[2],read('immersion/index.html','utf8').replace('/*APP*/',()=> 'window.parts=[];const files='+assets+';'+outputFiles[0].text))
