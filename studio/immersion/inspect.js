import {detailNames} from './joinery.js'
import * as T from 'three'
const $=s=>document.querySelector(s)
const labels={...detailNames,Roof:'屋顶',Kitchen:'厨房',Lounge:'休息区',Store:'储物间',Pool:'泳池',Water:'水面',Glass:'玻璃',
 oak:'木板',sandstone:'砂岩',powder:'金属板',brushed:'金属件',soil:'地块',concrete:'混凝土',linen:'织物',
 Planter:'花盆',Lomandra:'丛生草',Bollard:'庭院灯',Boulder:'景石',Eucalyptus:'桉树',Correa:'澳洲倒挂金钟',
 Westringia:'澳洲迷迭香',Dianella:'蓝亚麻百合',Anigozanthos:'袋鼠爪花',Structure:'构件',Tree:'树干',Grass:'草丛'}

// Retain batch offsets instead of adding a draw call per architectural piece.
export function ranges(list){
 let offset=0
 return list.map(g=>{
  const start=offset
  offset+=g.index?g.index.count:g.attributes.position.count
  return {start,end:offset,label:g.name,...g.userData}
 })
}

export function component(hit){
 const o=hit.object,g=o.geometry,group=o.userData.ranges?.find(r=>r.end>hit.faceIndex*3)
 const box=new T.Box3(),p=g.attributes.position
 let hide,label=o.name||o.material.name||'Structure'
 if(group){
  const {start,end}=group
  label=group.label||label
  for(let i=start;i<end;i++)box.expandByPoint(new T.Vector3().fromBufferAttribute(p,i))
  hide=()=>{
   const saved=p.array.slice(3*start,3*end)
   // Collapse just this part into degenerate triangles.
   p.array.fill(0,3*start,3*end);p.needsUpdate=true
   return ()=>{p.array.set(saved,3*start);p.needsUpdate=true}
  }
 }else if(o.isInstancedMesh){
  const m=new T.Matrix4(),id=hit.instanceId
  o.getMatrixAt(id,m)
  if(!g.boundingBox)g.computeBoundingBox()
  box.copy(g.boundingBox).applyMatrix4(m)
  const put=matrix=>{o.setMatrixAt(id,matrix);o.instanceMatrix.needsUpdate=true}
  hide=()=>{put(new T.Matrix4().makeScale(0,0,0));return ()=>put(m)}
 }else{
  if(!g.boundingBox)g.computeBoundingBox()
  box.copy(g.boundingBox)
  hide=()=>{o.visible=false;return ()=>{o.visible=true}}
 }
 box.applyMatrix4(o.matrixWorld)
 const id=group?.id||o.userData.id||(o.isInstancedMesh?o.name+'-'+hit.instanceId:null)
 return {id,family:group?.family||o.userData.family,box,point:hit.point.clone(),label,hide}
}

export function inspect(scene,renderer,canvas,rig,t){
 const {orbit,fit}=rig,ray=new T.Raycaster(),hidden=[]
 const mark=new T.Box3Helper(new T.Box3(),0xffbd56)
 mark.material.depthTest=false;mark.material.transparent=true;mark.material.depthWrite=false
 mark.renderOrder=99;mark.visible=false;scene.add(mark)
 const bar=$('#inspection'),cube=$('#cube'),project=$('#projection')
 const focus=$('#focus'),hide=$('#hide'),restore=$('#restore')
 let selection=null,version=0,lastTap=null,press=null
 const faces=[['front','Front','前','rotateY(0deg)'],['side','Left','左','rotateY(-90deg)'],
  ['right','Right','右','rotateY(90deg)'],['back','Back','后','rotateY(180deg)'],['plan','Top','顶','rotateX(90deg)']]
 for(const [view,en,zh,turn] of faces){
  const b=document.createElement('button')
  b.textContent=t(en,zh);b.dataset.face=view
  b.style.transform=turn+' translateZ(var(--half))'
  b.onclick=()=>fit(view);cube.append(b)
 }
 const flip=new T.Matrix4().makeScale(1,-1,1)
 function update(){
  const m=new T.Matrix4().makeRotationFromQuaternion(orbit.object.quaternion).transpose()
  cube.style.transform='matrix3d('+m.premultiply(flip).multiply(flip).elements.join(',')+')'
 }
 function projection(value){
  rig.projection(value)
  project.textContent=value?t('Perspective','透视图'):t('Orthographic','正交图')
  project.setAttribute('aria-pressed',String(value))
  project.title=t('Switch projection','切换投影方式')
  version++
 }
 project.onclick=()=>projection(!rig.flat())
 projection(false)
 function show(part){
  selection=part
  mark.visible=!!part
  if(part)mark.box.copy(part.box)
  bar.hidden=!part&&!hidden.length
  for(const el of [focus,hide,$('#picked')])el.hidden=!part
  if(part)$('#picked').textContent=t(part.label,labels[part.label]||'构件')
  restore.hidden=!hidden.length
  restore.textContent=t('Restore','恢复')+' '+hidden.length
  version++
 }
 focus.textContent=t('Focus','聚焦');hide.textContent=t('Hide','隐藏')
 focus.title='F';hide.title='H'
 focus.onclick=()=>{
  if(!selection)return
  const size=selection.box.getSize(new T.Vector3()).length()
  rig.focus(size>6?selection.point:selection.box.getCenter(new T.Vector3()),size>6?3.4:size)
 }
 hide.onclick=()=>{
  if(!selection)return
  hidden.push(selection.hide())
  renderer.shadowMap.needsUpdate=true;show(null)
 }
 restore.onclick=()=>{
  for(const undo of hidden.splice(0).reverse())undo()
  renderer.shadowMap.needsUpdate=true;show(null)
 }
 function select(e){
  const camera=orbit.object
  camera.updateMatrixWorld()
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
  const objects=scene.children.filter(o=>o.visible&&o.isMesh&&(o.userData.ranges||o.isInstancedMesh||o.name||!o.material.transparent))
  const hits=ray.intersectObjects(objects,false)
  if(api.enginePick)return api.enginePick(hits)
  const hit=hits[0]
  const part=hit?component(hit):null
  if(part)part.title=t(part.label,labels[part.label]||'构件')
  show(part)
  api.onpick?.(part)
 }
 canvas.addEventListener('pointerdown',e=>{
  press=orbit.enabled&&e.button===0&&e.isPrimary?e:null
  if(!press)lastTap=null
 })
 canvas.addEventListener('pointercancel',()=>{press=lastTap=null})
 canvas.addEventListener('pointerup',e=>{
  if(!press||!orbit.enabled||press.pointerId!==e.pointerId||Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>6)return
  press=null
  const twice=e.pointerType==='touch'&&lastTap&&e.timeStamp-lastTap.timeStamp<400&&Math.hypot(e.clientX-lastTap.clientX,e.clientY-lastTap.clientY)<16
  lastTap=twice?null:e
  select(e)
  if(twice){if(selection)focus.onclick();else fit()}
 })
 // The browser knows the desktop double-click interval, including accessibility settings.
 canvas.addEventListener('dblclick',e=>{
  if(!orbit.enabled||e.sourceCapabilities?.firesTouchEvents)return
  select(e)
  if(selection)focus.onclick();else fit()
 })
 addEventListener('keydown',e=>{
  if(api.enginePick||!orbit.enabled||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('#climate,#designer'))return
  if(e.key==='Escape'){rig.stop();show(null)}
  if(e.repeat)return
  if(e.key.toLowerCase()==='f')focus.onclick()
  if(e.key.toLowerCase()==='h')hide.onclick()
 })
 const api={mark,update,clear:restore.onclick,get selected(){return selection},get version(){return version},reset(){
  lastTap=press=null;rig.stop();restore.onclick();projection(false)
 }}
 return api
}
