import {blank,history,onSoil,species,finishes,within} from './plan.js'
const $=id=>document.getElementById(id)
export function designer({catalog,inspection,renderer,t,rig}){
 const store=history(catalog),panel=$('designer'),open=$('designOpen')
 const button=(id,en,zh)=>'<button id="'+id+'">'+t(en,zh)+'</button>'
 const choices=(values,zh)=>values.map((x,i)=>'<option value="'+x+'">'+t(x[0].toUpperCase()+x.slice(1),zh[i])+'</option>').join('')
 const active=()=>!panel.hidden
 let compare=false,selected=null,placing=false
 const key=()=> 'red-hill/24/'+$('slot').value
 open.textContent=t('Design','设计')
 panel.innerHTML=`
 <div class="row"><strong>${t('Garden design','庭院设计')}</strong><button id="endDesign" aria-label="${t('Close','关闭')}">×</button></div>
 <div class="row">${button('undo','Undo','撤销')}${button('redo','Redo','重做')}${button('original','Show original','查看原版')}</div>
 <div id="tools24">
 <p id="pick24"></p>
 <section id="surface24">
 <div class="row"><select id="finish24" aria-label="${t('Finish','材质')}">${choices(finishes,['橡木','砂岩','玄武岩','混凝土','拉丝金属','喷粉金属','织物','陶瓷','土壤'])}</select><input type="color" id="color24" aria-label="${t('Colour','颜色')}">${button('paint24','Apply','应用')}</div>
 <div class="row" id="palette24">${['#dec9ac','#af8463','#68432e','#35483e','#3c454e','#ece8dd'].map(c=>'<button style="background:'+c+'" data-tint="'+c+'" aria-label="'+c+'"></button>').join('')}</div>
 </section>
 <section id="move24"><div class="row"><span id="piece24"></span><output id="offset24"></output></div>
 <div class="row">${['←','↑','↓','→'].map((x,i)=>'<button data-shift="'+i+'">'+x+'</button>').join('')}${button('home24','Reset','归位')}</div></section>
 <section><div class="row"><select id="kind24" aria-label="${t('Plant','植物')}">${choices(species,['澳洲迷迭香','澳洲倒挂金钟','蓝亚麻百合','袋鼠爪花'])}</select>${button('add24','Plant','种植')}</div>
 <div class="row" id="plant24">${button('swap24','Replace','更换')}${button('remove24','Remove','移除')}</div></section>
 <section><div class="row"><select id="slot" aria-label="${t('Local slot','本地存档')}"><option value="A">${t('Design A','方案 A')}</option><option value="B">${t('Design B','方案 B')}</option></select>
 ${button('save24','Save','保存')}${button('load24','Load','读取')}</div>
 <div class="row">${button('export24','Export','导出')}${button('import24','Import','导入')}${button('reset24','Clear edits','清空修改')}</div>
 <input id="file24" hidden type="file" accept=".json,application/json"></section></div>
 <output id="notice24" role="status"></output>`
 const msg=(en,zh)=>$('notice24').textContent=t(en,zh)
 function describe(part){
  selected=part
  const id=part?.id,entry=catalog.panels.get(id)
  const plant=catalog.stock.has(id)||id?.startsWith('new-')
  $('surface24').hidden=!entry
  $('plant24').hidden=!plant
  $('move24').hidden=!part?.family
  $('pick24').textContent=entry||plant?part.title:t('Select a panel, chair or plant in the model.','点击模型中的板材、座椅或花草。')
  if(entry){
   const item=store.current.surfaces[id],mat=entry.o.material
   $('finish24').value=item?.finish||mat.name
   $('color24').value=item?.color||'#'+mat.color.getHexString()
  }
  if(plant){
   const v=store.current.plants[id]
   const name=v?.kind||v||catalog.stock.get(id)?.o.name
   if(species.includes(name))$('kind24').value=name
  }
  if(part?.family){
   const name=part.family
   $('piece24').textContent=name==='coffee'?t('Coffee table','茶几'):name==='sofa'?t('Sofa','沙发'):t('Dining chair','餐椅')
   $('offset24').value=(store.current.offsets[name]||[0,0]).map(n=>Math.round(n*100)).join(' / ')+' cm'
  }
 }
 function arm(value){
  placing=value
  $('add24').textContent=value?t('Cancel','取消'):t('Plant','种植')
  $('add24').setAttribute('aria-pressed',String(value))
  document.body.classList.toggle('planting',value)
  if(value){panel.scrollTop=0;msg('Tap a lawn outside the paths.','点击步道外的草地种植。')}
  else msg('','')
 }
 function redraw(keep=null){
  arm(false)
  inspection.clear()
  catalog.render(compare?blank():store.current)
  renderer.shadowMap.needsUpdate=true
  describe(keep)
  $('undo').disabled=compare||!store.undoable
  $('redo').disabled=compare||!store.redoable
  $('tools24').hidden=compare
  $('original').textContent=compare?t('Back to edits','返回修改'):t('Show original','查看原版')
  $('original').setAttribute('aria-pressed',String(compare))
  if(compare)msg('Original design · read only','原始设计 · 仅供对比')
 }
 function edit(change,keep=selected){
  const next=structuredClone(store.current)
  change(next)
  store.push(next);redraw(keep)
 }
 function undo(){if(!compare&&store.undoable){store.undo();redraw()}}
 function redo(){if(!compare&&store.redoable){store.redo();redraw()}}
 $('undo').onclick=undo;$('redo').onclick=redo
 $('original').onclick=()=>{compare=!compare;redraw()}
 $('paint24').onclick=()=>{
  edit(p=>p.surfaces[selected.id]={finish:$('finish24').value,color:$('color24').value})
  msg('Applied to this part','已应用到选中构件')
 }
 panel.querySelectorAll('[data-tint]').forEach(b=>b.onclick=()=>{$('color24').value=b.dataset.tint})
 function move(dx,dz){
  const id=selected.family,[x,z]=store.current.offsets[id]||[0,0]
  const next=[x+dx,z+dz].map(n=>Math.round(n*100)/100)
  if(!within(id,...next))return msg('Limit reached. Keep the aisle clear.','已到移动边界，请留出通道。')
  edit(p=>p.offsets[id]=next)
 }
 panel.querySelectorAll('[data-shift]').forEach((b,i)=>b.onclick=()=>move(...[[-.05,0],[0,-.05],[0,.05],[.05,0]][i]))
 $('home24').onclick=()=>edit(p=>delete p.offsets[selected.family])
 $('add24').onclick=()=>arm(!placing)
 $('swap24').onclick=()=>edit(p=>{
  const id=selected.id,kind=$('kind24').value
  if(id.startsWith('new-'))p.plants[id].kind=kind
  else p.plants[id]=kind
 },null)
 $('remove24').onclick=()=>edit(p=>{
  const id=selected.id
  if(id.startsWith('new-'))delete p.plants[id]
  else p.plants[id]=null
 },null)
 $('reset24').onclick=()=>{store.push(blank());redraw()}
 $('save24').onclick=()=>{
  try{localStorage.setItem(key(),JSON.stringify(store.current));msg('Saved in this browser','已保存在当前浏览器')}
  catch{msg('Storage unavailable. Export instead.','浏览器无法保存，请导出文件。')}
 }
 function load(s){
  if(!s)return msg('Empty slot','该存档为空')
  store.push(JSON.parse(s));redraw();msg('Design loaded','已载入方案')
 }
 $('load24').onclick=()=>{try{load(localStorage.getItem(key()))}catch{msg('Cannot load design','无法读取方案')}}
 $('export24').onclick=()=>{
  const a=document.createElement('a')
  a.download='Red-Hill-'+$('slot').value+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(store.current,null,2)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 $('import24').onclick=()=>$('file24').click()
 $('file24').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{if(file.size>300000)throw Error();load(await file.text())}
  catch{msg('Invalid Red Hill design','文件无效，当前方案已保留')}
 }
 const close=()=>{
  if(compare){compare=false;redraw()}
  arm(false);panel.hidden=true;open.setAttribute('aria-expanded','false')
 }
 open.onclick=()=>{
  if(active())return close()
  $('dismiss').click()
  panel.hidden=false;open.setAttribute('aria-expanded','true')
  describe(inspection.selected||selected)
 }
 $('endDesign').onclick=close
 $('climateOpen').addEventListener('click',close)
 addEventListener('keydown',e=>{
  if(!active())return
  if(e.key==='Escape'){if(placing)arm(false);else close()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
 })
 inspection.onpick=part=>{
  if(!active()||compare)return
  if(!placing){msg('','');describe(part);return}
  if(!part||part.label!=='soil'||!onSoil(part.point.x,part.point.z))return msg('Choose open lawn away from paving.','请选空旷草地，避开铺装和步道。')
  const {x,z}=part.point
  let n=1
  while(store.current.plants['new-'+n])n++
  if(n>80){arm(false);return msg('Plant limit reached','新增植物已达上限')}
  const kind=$('kind24').value
  edit(p=>p.plants['new-'+n]={kind,x,z},null)
  msg('Plant added','已种植')
 }
 redraw()
 return {close}
}
