// Instrument only the offline modelling build. The public bundle has no exporter.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {build} from 'esbuild'
const source="import {quantities} from './quantities.js'\n"+read('immersion/garden.js','utf8')
 .replace(/=palette\(.*\)/,'=palette(false)')
 .replace('if(!batches.has(m))batches.set(m,[])',`
  const geo=panel(x,y,z,w,h,d,m)
  const points=Array.from(geo.attributes.position.array),uv=Array.from(geo.attributes.uv.array)
  const quads=[],idx=geo.index.array
  for(let j=0;j<idx.length;j+=6)quads.push(idx[j],idx[j+1],idx[j+4],idx[j+2])
  window.parts.push({radius,id:schedule.at(-1).id,layer:schedule.at(-1).layer,x,y,z,w,h,d,points,uv,quads,finish:m.name,group:group||'Structure',color:m.color.getHexString()})
  if(!batches.has(m))batches.set(m,[])`)
 .replace('const plants=planting(scene,grove.crowns)',`
  const plants=planting(scene,grove.crowns)
  const pack=(name,g,ms=[new T.Matrix4().toArray()])=>{
   const a=g.index?g.toNonIndexed().attributes:g.attributes
   const values=attr=>Array.from(attr.array,x=>Math.round(x*100000)/100000)
   return {name,points:values(a.position),uv:a.uv?values(a.uv):null,colors:a.color?values(a.color):null,ms}
  }
  const vegetation=plants.beds.map(({mesh,near})=>pack(mesh.name,near,
   Array.from({length:mesh.count},(_,i)=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m.toArray()})))
  vegetation.push(pack('Grass',grove.blades),...grove.trunks.map((g,i)=>pack('Bark.'+i,g)))
  window.atlas={'bark-base':Array.from(batches.keys()).find(m=>batches.get(m)===grove.trunks).map.image.toDataURL().split(',')[1]}
  for(const [name,set] of maps)for(const key of ['map','normalMap','orm']){
   const tex=set[key]
   window.atlas[tex.name]=tex.image.toDataURL().split(',')[1]
  }
  const services=quantities({schedule:[],current:{}}).filter(p=>p.source==="concept")
  window.layout=JSON.stringify({services,vegetation,parts:window.parts, placements:placements.map((ms,i)=>({
    name:names[i],height:models[i].h,matrices:ms.map(m=>m.toArray())
  }))})
  return
  `)
if(!source.includes('window.layout=')||!source.includes('window.parts.push('))throw Error('Capture hooks missing')
const {outputFiles}=await build({stdin:{contents:source,resolveDir:'immersion'},bundle:true,write:false,format:'iife'})
const assets=read('release/zh/showroom.html','utf8').split('<script>const files=')[1].split(';/*!')[0]
JSON.parse(assets)
write(process.argv[2],read('immersion/index.html','utf8').replace('/*APP*/',()=> 'window.parts=[];const files='+assets+';'+outputFiles[0].text))
