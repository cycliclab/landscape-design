// Instrument only the offline modelling build. The public bundle has no exporter.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {build} from 'esbuild'
const source=read('immersion/garden.js','utf8')
 .replace('if(!batches.has(m))batches.set(m,[])',`
  window.parts.push({x,y,z,w,h,d,group:group||'Structure',color:m.color.getHexString()})
  if(!batches.has(m))batches.set(m,[])`)
 .replace('const plants=planting(scene,grove.crowns)',`
  const plants=planting(scene,grove.crowns)
  const pack=(name,g,ms=[new T.Matrix4().toArray()])=>{
   const a=g.index?g.toNonIndexed().attributes:g.attributes
   const values=attr=>Array.from(attr.array,x=>Math.round(x*100000)/100000)
   return {name,points:values(a.position),colors:a.color?values(a.color):null,ms}
  }
  const vegetation=plants.beds.map(({mesh,near})=>pack(mesh.name,near,
   Array.from({length:mesh.count},(_,i)=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m.toArray()})))
  vegetation.push(pack('Grass',grove.blades),...grove.trunks.map((g,i)=>pack('Bark.'+i,g)))
  window.layout=JSON.stringify({vegetation,parts:window.parts, placements:placements.map((ms,i)=>({
    name:names[i],height:models[i].h,matrices:ms.map(m=>m.toArray())
  }))})
  return
  `)
if(!source.includes('window.layout=')||!source.includes('window.parts.push('))throw Error('Capture hooks missing')
const {outputFiles}=await build({stdin:{contents:source,resolveDir:'immersion'},bundle:true,write:false,format:'iife'})
const assets=read('release/zh/showroom.html','utf8').split('<script>const files=')[1].split(';/*!')[0]
JSON.parse(assets)
write(process.argv[2],read('immersion/index.html','utf8').replace('/*APP*/',()=> 'window.parts=[];const files='+assets+';'+outputFiles[0].text))
