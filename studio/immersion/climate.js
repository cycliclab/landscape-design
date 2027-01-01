import * as T from 'three'
import {conditions,skyProbe} from './sky.js'

const $=s=>document.querySelector(s)
export function climate({renderer,scene,cam,hemi,sun,water,gl,lamp,warm,pendants,pantry,lights,plants,t,showroom}){
 const panel=$('#climate'),open=$('#climateOpen')
 open.textContent=t('Environment','环境')
 panel.innerHTML=`
  <div class="skyRow"><strong>${t('Light & weather','光照与天气')}</strong><button id="dismiss" aria-label="${t('Close','关闭')}">×</button></div>
  <label for="hour">${t('Time','时间')}<output id="clock"></output></label>
  <input type="range" id="hour" min="0" max="1440" step="1">
  <div id="hours">${[[420,'Morning','清晨'],[720,'Noon','正午'],[1080,'Dusk','黄昏'],[1290,'Night','夜晚']].map(([value,en,cn])=>'<button data-minute="'+value+'">'+t(en,cn)+'</button>').join('')}</div>
  ${[
   ['quality','Quality','画质',[['auto','Auto','自动'],['eco','Eco','节能'],['standard','Standard','标准'],['high','High','高清'],['ultra','Ultra','极致']]],
   ['motion','Water & wind','水面与风',[['live','Animate','动态'],['pause','Still','静止']]],
   ['weather','Weather','天气',[['clear','Clear','晴天'],['cloud','Overcast','阴天'],['mist','Mist','薄雾'],['rain','After rain','雨后']]],
   ['season','Season','季节',[['spring','Spring','春季'],['summer','Summer','夏季'],['autumn','Autumn','秋季'],['winter','Winter','冬季']]],
   ['backdrop','Background','背景',[['auto','Auto','自动'],['light','Light','浅色'],['dark','Dark','深色'],['clear','Transparent','透明']]]
  ].map(([id,en,cn,list])=>'<label>'+t(en,cn)+'<select id="'+id+'">'+list.map(([key,a,b])=>'<option value="'+key+'">'+t(a,b)+'</option>').join('')+'</select></label>').join('')}
  <label for="wind">${t('Wind','风力')}<output id="speed"></output></label>
  <input type="range" id="wind" min="0" max="100" value="32">
  <button id="png">${t('Save transparent PNG','保存透明背景 PNG')}</button>`
 const hour=$('#hour'),wind=$('#wind'),weather=$('#weather'),season=$('#season'),back=$('#backdrop')
 hour.value=showroom?720:1080;season.value='summer'
 const probes=new Map(),earth=[]
 scene.traverse(o=>{
  if(o.material?.name==='soil'&&o.material.color.getHex()===0x738054)earth.push(o.material)
 })
 const pools=new T.Group()
 scene.add(pools)
 const film=new T.MeshPhysicalMaterial({color:0x937d66,transparent:true,opacity:.39,roughness:.045,clearcoat:1,depthWrite:false})
 for(const [x,z,r] of [[-3.14,5.8,.39],[-3.52,1.2,.31],[2.61,4.13,.27],[.35,8.55,.36],[-2.9,-2.8,.29]]){
  const shape=new T.Shape()
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32,s=r*(1+.13*Math.sin(3*a+x)+.055*Math.sin(8*a))
   shape[i?'lineTo':'moveTo'](.66*s*Math.cos(a),s*Math.sin(a))
  }
  const patch=new T.Mesh(new T.ShapeGeometry(shape),film)
  patch.rotation.x=-Math.PI/2;patch.position.set(x,.002,z);pools.add(patch)
 }
 // Depth-tested glows are local to the luminaires. They disappear behind walls.
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#fff8dc');g.addColorStop(.15,'#ffb84d80');g.addColorStop(1,'#ff8f2600')
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 const glow=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 for(const [x,y,z,s] of [[0,.69,-4.8,1.33],...pendants.map(o=>[7,2.17,o.position.z,.91]),...[-6,-1,3,7].map(z=>[-3.4,.57,z,.65]),[2.75,.57,-6.5,.65],[2.75,.57,6.6,.65]]){
  const sprite=new T.Sprite(glow);sprite.position.set(x,y,z);sprite.scale.setScalar(s);scene.add(sprite)
 }
 const color=new T.Color()
 let state,serial=0
 function apply(){
  const minutes=+hour.value
  state=conditions(minutes/60,weather.value)
  const {sun:dir,lamps,day,sunset,cloud,wet}=state
  const dark=day<.4
  $('#clock').value=[Math.floor(minutes/60),minutes%60].map(v=>String(v).padStart(2,'0')).join(':')
  $('#speed').value=wind.value+'%'
  panel.querySelectorAll('[data-minute]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.minute===minutes))
  const soft=cloud>.5
  if(!probes.has(soft))probes.set(soft,skyProbe(soft))
  scene.environment=probes.get(soft)
  scene.environmentRotation.y=-Math.atan2(dir.z,dir.x)
  const night=(1-day)*(1-sunset)
  scene.environmentIntensity=.065+.61*day+.14*sunset+.29*night
  renderer.toneMappingExposure=1.04+.21*lamps
  hemi.color.set(0x8aa8dd).lerp(color.set(0xe3efff),day)
  hemi.intensity=.38+.62*night+1.08*day+.44*sunset+.75*cloud*day
  sun.position.copy(dir).multiplyScalar(23)
  sun.color.set(0x95b8ff).lerp(color.set(0xfff1d8),day).lerp(color.set(0xffac67),sunset*(1-cloud))
  sun.intensity=(.14+.32*night+2.7*day+1.15*sunset)*(1-.89*cloud)
  sun.shadow.radius=2+cloud*3;renderer.shadowMap.needsUpdate=true
  const sky=color.set(0x293851).lerp(new T.Color(0xa3c6e2),day).lerp(new T.Color(0xf4b889),sunset*.4).lerp(new T.Color(0x9eabb9),cloud*day)
  for(const m of [water,gl])m.uniforms.skyTint.value.copy(sky)
  water.uniforms.sunlight.value=(1-lamps)*(1-.29*cloud)
  water.uniforms.beam.value.set(dir.x,day*(1-cloud)**2*dir.y,dir.z)
  scene.fog.color.copy(sky)
  document.body.classList.toggle('dusk',back.value==='dark'||(back.value==='auto'&&dark))
  document.body.classList.toggle('transparent',back.value==='clear')
  lamp.color.set(0xc1b198).lerp(color.set(0xffe6a8),lamps).multiplyScalar(1+lamps)
  warm.color.set(0x9d876d).lerp(color.set(0xffbd62),lamps).multiplyScalar(1+lamps*2)
  pendants.forEach(o=>o.intensity=1.6+4.3*lamps)
  pantry.intensity=2.3+3.3*lamps
  for(const o of lights){
   o.userData.power??=o.intensity
   o.intensity=o.userData.power*lamps
  }
  glow.opacity=.45*lamps
  pools.visible=wet
  for(const o of scene.children){
   const m=o.material
   if(!m?.lightMap)continue
   m.lightMapIntensity=lamps*2.4
   if(!m.userData.exposed)continue
   m.roughness=wet?.33:1
   m.userData.dry??=m.color.clone()
   m.color.copy(m.userData.dry).multiplyScalar(wet?.68:1)
  }
  const tint={spring:0xdbf895,summer:0xffffff,autumn:0xffbe74,winter:0xcddbe1}[season.value]
  for(const {mesh} of plants.beds)mesh.material.color.set(tint)
  for(const m of earth)m.color.set(0x738054).multiply(color.set(tint))
  $('#light').textContent=dark?t('☀ Day','☀ 白天'):t('☾ Dusk','☾ 黄昏')
  serial++
 }
 function close(){panel.hidden=true;open.setAttribute('aria-expanded','false')}
 open.onclick=()=>{if(!panel.hidden)return close();panel.hidden=false;open.setAttribute('aria-expanded','true')}
 $('#dismiss').onclick=()=>{close();open.focus()}
 addEventListener('keydown',e=>{if(e.key==='Escape')close()})
 renderer.domElement.addEventListener('pointerdown',close)
 const motion=$('#motion')
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){motion.value='pause';motion.disabled=true}
 panel.oninput=e=>{
  if(e.target.id==='quality'||e.target===motion)serial++
  else apply()
 }
 panel.querySelectorAll('[data-minute]').forEach(b=>b.onclick=()=>{hour.value=b.dataset.minute;apply()})
 $('#light').onclick=()=>{hour.value=state.day<.4?720:1080;apply()}
 let view=()=>cam,outline
 $('#png').onclick=()=>{
  const visible=outline?.visible
  if(outline)outline.visible=false
  try{renderer.render(scene,view())}finally{if(outline)outline.visible=visible}
  renderer.domElement.toBlob(blob=>{
   if(!blob)return
   const a=document.createElement('a')
   a.download='Red-Hill-'+$('#clock').value.replace(':','')+'.png';a.href=URL.createObjectURL(blob)
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
 }
 apply()
 return {setView(getCamera,mark){view=getCamera;outline=mark},get serial(){return serial},update(board){
  scene.fog.density=state.mist?(board?.004:.044):(board?0:.009)
  return +wind.value/32
 }}
}
