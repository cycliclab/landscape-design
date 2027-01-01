import {groundLighting} from './sky.js'
import {layoutBounds} from './path.js'
import * as T from 'three'
import {species} from './plan.js'

// Index the original draw batches. Unchanged objects retain their original draw calls.
export function variants(scene,finish,maps,roofParts,moveShade=()=>{}){
 const panels=new Map(),stock=new Map(),furniture=new Set(),sources=new Map()
 const undo=[],overlays=[]
 for(const o of scene.children){
  if(o.material?.isMeshStandardMaterial)for(const range of o.userData.ranges||[]){
   if(!range.id)continue
   panels.set(range.id,{o,range})
   if(range.family)furniture.add(range.family)
  }
  if(o.isInstancedMesh&&(species.includes(o.name)||o.name==='Lomandra')){
   sources.set(o.name,o)
   for(let i=0;i<o.count;i++){
    const m=new T.Matrix4()
    o.getMatrixAt(i,m)
    stock.set(o.name+'-'+i,{o,i,m})
   }
  }
 }
 function changePanel({o,range},surface,offset){
  const {start,end,id,family}=range,p=o.geometry.attributes.position
  const base=p.array.slice(3*start,3*end)
  undo.push(()=>{p.array.set(base,start*3);p.needsUpdate=true})
  if(offset)for(let i=start;i<end;i++){
   p.setX(i,p.getX(i)+offset[0]);p.setZ(i,p.getZ(i)+offset[1])
  }
  if(surface){
   // Only the edited range leaves the material batch.
   const geo=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(o.geometry.attributes)){
    const n=attr.itemSize
    geo.setAttribute(name,new T.BufferAttribute(attr.array.slice(n*start,n*end),n))
   }
   const mat=finish(surface.color,surface.finish)
   const uv=geo.attributes.uv,scale=maps.get(o.material.name).scale/maps.get(mat.name).scale
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*scale,uv.getY(i)*scale)
   if(o.material.lightMap){
    groundLighting(mat,geo,o.material.lightMap)
    mat.lightMapIntensity=o.material.lightMapIntensity
    if(o.material.userData.exposed){
     mat.userData.exposed=true
     mat.userData.dry=mat.color.clone()
     mat.roughness=o.material.roughness
     if(mat.roughness<1)mat.color.multiplyScalar(.68)
    }
   }
   if(o.material.userData.submerged)mat.onBeforeCompile=o.material.onBeforeCompile
   const mesh=new T.Mesh(geo,mat)
   mesh.name=range.label;mesh.userData={id,family}
   mesh.castShadow=o.castShadow;mesh.receiveShadow=true
   mesh.visible=o.visible
   scene.add(mesh)
   if(roofParts.includes(o))roofParts.push(mesh)
   undo.push(()=>{
    const idx=roofParts.indexOf(mesh)
    if(idx>=0)roofParts.splice(idx,1)
    scene.remove(mesh);geo.dispose();mat.dispose()
   })
   p.array.fill(0,3*start,3*end)
  }
  p.needsUpdate=true
 }
 function plant(id,kind,m){
  const source=sources.get(kind)
  const item=new T.InstancedMesh(source.geometry,source.material,1)
  item.name=kind;item.userData.id=id
  item.castShadow=item.receiveShadow=true
  item.setMatrixAt(0,m)
  scene.add(item);overlays.push({item,source})
  undo.push(()=>{scene.remove(item);item.dispose()})
 }
 let current
 function render(plan){
  current=plan
  moveShade(plan.offsets)
  layoutBounds(plan.offsets)
  while(undo.length)undo.pop()()
  overlays.length=0
  for(const [id,entry] of panels){
   const offset=plan.offsets[entry.range.family]
   if(offset||plan.surfaces[id])changePanel(entry,plan.surfaces[id],offset)
  }
  for(const [id,v] of Object.entries(plan.plants)){
   const original=stock.get(id)
   if(original){
    const {o,i,m}=original
    o.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));o.instanceMatrix.needsUpdate=true
    undo.push(()=>{o.setMatrixAt(i,m);o.instanceMatrix.needsUpdate=true})
    if(v){
     const pos=new T.Vector3().setFromMatrixPosition(m)
     const size=o.name==='Lomandra'?.85:new T.Vector3().setFromMatrixScale(m).x
     plant(id,v,new T.Matrix4().makeRotationY(i*2.4).scale(new T.Vector3().setScalar(size)).setPosition(pos))
    }
   }else plant(id,v.kind,new T.Matrix4().makeRotationY(v.x*3+v.z).scale(new T.Vector3().setScalar(.86)).setPosition(v.x,-.16,v.z))
  }
 }
 return {get current(){return current},panels,stock,furniture,render,update(){
  for(const {item,source} of overlays)item.geometry=source.geometry
 }}
}
