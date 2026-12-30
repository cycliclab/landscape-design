import {detailNames} from './joinery.js'
import * as T from 'three'
import {quantities,area,csv} from './quantities.js'

const $=id=>document.getElementById(id)
const axes=['x','y','z']
const vec=()=>new T.Vector3()
const labels={...detailNames,oak:'木板',sandstone:'砂岩',powder:'喷涂金属',brushed:'拉丝金属',soil:'土层',concrete:'混凝土',linen:'织物',basalt:'玄武岩',ceramic:'瓷砖',water:'水面',glass:'玻璃',filter:'过滤设备',drain:'排水管',return:'循环管',conduit:'电线管',Tree:'树干组',Grass:'草丛组',Bollard:'庭院灯',Boulder:'景石',Lounge:'躺椅',Planter:'花盆',Pendant:'吊灯'}

export function engineering({catalog,inspection,renderer,scene,t,rig,editor}){
 const open=$('engineOpen'),panel=$('engineering')
 const layers=t('Terrain|Foundations|Drainage|Pool|Building|Paving & floor|Planting|Lighting|Furnishings',
 '地形及土壤|地基与结构|排水与管线|泳池系统|建筑主体|铺装与道路|植物景观|灯光与电气|家具及装饰').split('|')
 open.textContent=t('Layers','工程')
 panel.innerHTML=`
 <div><b>${t('Concept study','工程示意 · 仅供概念参考')}</b><button id="fold25">−</button><button id="end25">${t('Close','关闭')}</button></div>
 <output id="stats25"></output>
 <div><button id="reset25">${t('Restore all','全部恢复')}</button><button id="csv25">${t('Full CSV','完整清单 CSV')}</button><button id="png25">PNG</button></div>
 <section><div><button id="below25">${t('Below grade','地下剖面')}</button><label>${t('Explode','分解')}<input id="spread25" type="range" min="0" max="100" value="0"></label><button id="explode25">${t('Exploded','爆炸图')}</button></div>
 <div><select id="axis25" aria-label="${t('Section','剖切')}"><option value="">${t('No cut','不剖切')}</option>${axes.map(a=>'<option value="'+a+'">'+a.toUpperCase()+t(' cut',' 剖面')+'</option>').join('')}</select>
 <input id="cut25" aria-label="${t('Cut position','剖切位置')}" type="range" min="0" max="100" value="50"><button id="flip25">${t('Flip','反向')}</button></div>
 <output id="depth25"></output><output id="select25" aria-live="polite"></output>
 <div><button id="focus25">${t('Focus','聚焦')}</button><button id="hide25">${t('Hide','隐藏')}</button><button id="solo25">${t('Isolate','隔离构件')}</button></div></section>
 <section>${layers.map((name,i)=>`<div><label><input type="checkbox" checked id="layer${i}">${name}</label><i id="count${i}"></i><button id="only${i}" aria-label="${t('Only ','只看')+name}">${t('Solo','只看')}</button></div>`).join('')}</section>
 ${t('Counts include grouped meshes. Service routes and footings are indicative. Not for construction.','按构件或模型组计数。地下管线和基础为补充示意，不可用于施工。')}`
 const checks=layers.map((_,i)=>$('layer'+i))
 const cube=new T.BoxGeometry(),pipe=new T.CylinderGeometry(.5,.5,1,16)
 const solid=new T.MeshStandardMaterial({roughness:.73})
 const clear=new T.MeshStandardMaterial({transparent:true,opacity:.54,depthWrite:false})
 const saved=new Map(),batches=[],hidden=new Set()
 let rows=[],selected,solo,sign=1,plane,previous
 function batch(geo,mat,items){
  if(!items.length)return
  const mesh=new T.InstancedMesh(geo,mat,items.length)
  mesh.userData.records=items
  mesh.frustumCulled=false
  if(geo===cube||geo===pipe)items.forEach((p,i)=>mesh.setColorAt(i,new T.Color(p.color)))
  batches.push(mesh);scene.add(mesh)
 }
 function build(){
  rows=quantities(catalog)
  scene.updateMatrixWorld()
  let pendant=0
  for(const o of [...scene.children]){
   if(o.isLight||o===inspection.mark)continue
   saved.set(o,o.visible);o.visible=false
   const name=o.geometry?.type==='CylinderGeometry'&&o.position.y===2.31?'Pendant':o.name
   if(!o.isInstancedMesh&&!['Tree','Grass','Pendant'].includes(name))continue
   const layer=['Pendant','Bollard'].includes(name)?7:['Lounge','Planter'].includes(name)?8:6
   const items=[],g=o.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   for(let i=0;i<(o.count??1);i++){
    const matrix=new T.Matrix4()
    if(o.isInstancedMesh)o.getMatrixAt(i,matrix)
    if(!matrix.determinant())continue
    matrix.premultiply(o.matrixWorld)
    const box=g.boundingBox.clone().applyMatrix4(matrix),[w,h,d]=box.getSize(vec()).toArray()
    const {x,y,z}=box.getCenter(vec())
    const id=o.userData.id||name+'-'+(name==='Pendant'?pendant++:i)
    items.push({id,layer,finish:name,color:'#'+o.material.color.getHexString(),matrix,x,y,z,w,h,d})
   }
   batch(g,o.material,items)
   rows.push(...items)
  }
  batch(cube,solid,rows.filter(p=>!p.matrix&&p.axis==null&&p.source!=='proxy'))
  batch(cube,clear,rows.filter(p=>p.source==='proxy'))
  batch(pipe,solid,rows.filter(p=>p.axis!=null))
  checks.forEach((_,i)=>$('count'+i).textContent=rows.filter(p=>p.layer===i).length)
  const total=layer=>rows.reduce((n,p)=>n+(p.layer===layer?area(p):0),0).toFixed(2)
  $('stats25').textContent=t('Paving + floor ','铺装及地板 ')+total(5)+' m² · '+t('Water ','水面 ')+total(3)+' m²'
 }
 function pick(p){
  inspection.clear()
  selected=p
  for(const id of ['focus25','hide25','solo25'])$(id).disabled=!p
  if(p){inspection.mark.visible=true;inspection.mark.box.copy(p.bounds)}
  $('select25').textContent=p?[p.id,detailNames[p.group]?t(p.group,detailNames[p.group]):null,t(p.finish,labels[p.finish]||p.finish),p.source?t('indicative','示意'):'',p.id==='water'?area(p)+' m²':p.axis==null?[p.w,p.h,p.d].map(v=>Math.round(v*1000)).join(' × ')+' mm':'Ø '+Math.round(Math.min(p.w,p.h,p.d)*1000)+' mm · '+Math.max(p.w,p.h,p.d).toFixed(2)+' m'].filter(Boolean).join(' · '):t('Select a part for original dimensions','点选构件查看原始尺寸（宽 × 高 × 深）')
 }
 function refresh(){
  pick(null)
  const a=$('axis25').value,f=+$('spread25').value/100
  $('cut25').disabled=$('flip25').disabled=!a
  const [low,high]=({x:[-9,11],y:[-1.58-9*f,10+10*f],z:[-12,12]})[a]||[0,0]
  const cut=low+(high-low)*$('cut25').value/100
  $('depth25').textContent=a?a.toUpperCase()+(sign>0?' ≥ ':' ≤ ')+cut.toFixed(2)+' m':''
  plane=a?new T.Plane(vec().setComponent(axes.indexOf(a),sign),-cut*sign):null
  renderer.clippingPlanes=plane?[plane]:[]
  const m=new T.Matrix4()
  for(const mesh of batches){
   let n=0
   mesh.userData.drawn=[]
   for(const p of mesh.userData.records){
    if(!checks[p.layer].checked||hidden.has(p)||solo&&p!==solo)continue
    const dy=[-9,-6,-3,0,5,2,8,11,14][p.layer]*f
    const center=new T.Vector3(p.x,p.y+dy,p.z),size=new T.Vector3(p.w,p.h,p.d)
    const box=new T.Box3().setFromCenterAndSize(center,size)
    if(a){
     if(sign>0)box.min[a]=Math.max(box.min[a],cut)
     else box.max[a]=Math.min(box.max[a],cut)
     if(box.max[a]<=box.min[a])continue
     box.getCenter(center);box.getSize(size)
    }
    p.bounds=box
    if(p.matrix){m.copy(p.matrix);m.elements[13]+=dy}
    else if(p.axis!=null){
     const d=Math.min(p.w,p.h,p.d)
     m.makeRotationZ(p.axis===0?-Math.PI/2:0)
     if(p.axis===2)m.makeRotationX(Math.PI/2)
     m.scale(new T.Vector3(d,size.getComponent(p.axis),d)).setPosition(center)
    }else m.makeScale(...size.toArray()).setPosition(center)
    mesh.setMatrixAt(n,m)
    if(mesh.instanceColor)mesh.setColorAt(n,new T.Color(p.color))
    mesh.userData.drawn.push(p);n++
   }
   mesh.count=n;mesh.visible=n>0;mesh.boundingSphere=null
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 function reset(){
  hidden.clear();solo=null;sign=1
  checks.forEach(c=>c.checked=true)
  $('axis25').value='';$('cut25').value=50;$('spread25').value=0
  refresh()
 }
 function close(){
  if(panel.hidden)return
  panel.hidden=true;document.body.classList.remove('engine')
  open.setAttribute('aria-expanded','false')
  inspection.enginePick=null;pick(null)
  renderer.clippingPlanes=previous
  for(const mesh of batches.splice(0)){scene.remove(mesh);mesh.dispose()}
  for(const [o,v] of saved)o.visible=v
  saved.clear();hidden.clear();rows=[];solo=null
 }
 open.onclick=()=>{
  if(!panel.hidden)return close()
  editor.close();$('dismiss').click();inspection.clear()
  previous=renderer.clippingPlanes
  build();reset()
  inspection.enginePick=hits=>{
   const hit=hits.find(h=>h.object.userData.drawn&&(!plane||plane.distanceToPoint(h.point)>=-1e-5))
   pick(hit?.object.userData.drawn[hit.instanceId])
  }
  fold(false);panel.hidden=false;panel.scrollTop=0;document.body.classList.add('engine')
  open.setAttribute('aria-expanded','true');open.focus()
 }
 for(const id of ['designOpen','climateOpen'])$(id).addEventListener('click',close,true)
 function fold(value){
  panel.classList.toggle('folded',value)
  $('fold25').textContent=value?'+':'−'
  $('fold25').setAttribute('aria-label',value?t('Expand','展开'):t('Collapse','收起'))
 }
 $('fold25').onclick=()=>fold(!panel.classList.contains('folded'))
 $('below25').onclick=()=>{
  reset()
  checks.forEach((c,i)=>c.checked=[1,2,3,7].includes(i))
  sign=-1;$('axis25').value='y';$('cut25').value=12
  refresh();rig.fit('iso',true);rig.zoom(.8)
 }
 $('end25').onclick=close
 $('reset25').onclick=()=>{reset();rig.fit()}
 $('focus25').onclick=()=>rig.focus(selected.bounds.getCenter(vec()),selected.bounds.getSize(vec()).length())
 $('hide25').onclick=()=>{hidden.add(selected);solo=null;refresh()}
 $('solo25').onclick=()=>{solo=selected;refresh()}
 $('axis25').onchange=$('cut25').oninput=$('spread25').oninput=refresh
 $('flip25').onclick=()=>{sign*=-1;refresh()}
 $('explode25').onclick=()=>{const on=+$('spread25').value===0;$('spread25').value=on?85:0;refresh();rig.fit('iso',true);if(on)rig.zoom(1.35)}
 checks.forEach((c,i)=>{
  c.onchange=()=>{solo=null;refresh()}
  $('only'+i).onclick=()=>{checks.forEach((v,j)=>v.checked=i===j);solo=null;hidden.clear();refresh()}
 })
 $('png25').onclick=()=>$('png').click()
 $('csv25').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([csv(rows,layers,t)],{type:'text/csv;charset=utf-8'}))
  link.download='Red-Hill-V25.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),15000)
 }
 addEventListener('keydown',e=>{
  if(panel.hidden)return
  if(e.key==='Escape')close()
  if(selected&&!e.repeat&&e.key.toLowerCase()==='h')$('hide25').click()
  if(selected&&!e.repeat&&e.key.toLowerCase()==='f')$('focus25').click()
 })
 return {close}
}
