import {joinery} from './joinery.js'
import {edgeRadius} from './edges.js'
import {terrace,poolView,step,slab} from './terrace.js'
import {quality} from './quality.js'
import {engineering} from './engineering.js'
import {variants} from './variants.js'
import {designer} from './designer.js'
import {inspect,ranges} from './inspect.js'
import {climate} from './climate.js'
import {bakeFloor,groundLighting,contactMotion} from './sky.js'
import {palette} from './finishes.js'
import {planting,islands} from './botany.js'
import {rooms} from './architecture.js'
import {basin,poolSpec} from './pool.js'
import {site,survey} from './maquette.js'
import {woodland,lantern} from './woodland.js'
import {allowed,route,planterZ} from './path.js'
import {poolSurface,underwater,glazing} from './detail.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const $=q=>document.querySelector(q), cn=document.documentElement.lang==='zh-CN'
const t=(en,zh)=>cn?zh:en, canvas=$('canvas'), status=$('#status')
const photo=files.photo||files.base+'red-hill.webp'

$('#home').title=t('Garden homepage','返回首页')
$('#reset').title=t('Reset view','重置视角')
$('#hint').textContent=t('Tap a clear path to walk · Drag to look · WASD','点击空地行走 · 拖动查看四周 · WASD 移动')
const names=['Lounge','Planter','Lomandra','Bollard','Boulder']
const loader=new GLTFLoader()
let loaded=0
async function asset(n){
 const data=files.models?Uint8Array.from(atob(files.models[n]),c=>c.charCodeAt(0)).buffer:
  await fetch(files.base+'models/'+n+'.glb').then(r=>{if(!r.ok)throw Error(n);return r.arrayBuffer()})
 const {scene}=await loader.parseAsync(data,'')
 scene.updateMatrixWorld()
 let part
 scene.traverse(o=>{if(o.isMesh)part=o})
 const g=part.geometry.clone()
 // Expand quantized positions before transforming them into world space.
 const pos=g.attributes.position
 const xyz=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3)
 for(let j=0;j<pos.count;j++)xyz.setXYZ(j,pos.getX(j),pos.getY(j),pos.getZ(j))
 g.setAttribute("position",xyz);g.applyMatrix4(part.matrixWorld)
 g.computeVertexNormals();g.computeBoundingBox()
 const box=g.boundingBox, center=box.getCenter(new T.Vector3())
 g.translate(-center.x,-box.min.y,-center.z)
 const mat=new T.MeshLambertMaterial({map:part.material.map,side:n==="Lomandra"?T.DoubleSide:T.FrontSide})
 status.textContent=t('Loading garden','正在加载庭院')+'  '+(++loaded)+' / 5'
 return {g,mat,h:box.max.y-box.min.y}
}
const V=(...xyz)=>new T.Vector3(...xyz)
// Preserve the V16 planting layout independently of the timber texture.
let seed=955783725
function random(){return (seed=seed*16807%2147483647)/2147483647}
const rand=(a,b)=>a+(b-a)*random()
function fallback(error){
 console.error(error)
 $('#cover').style.opacity=1
 status.hidden=false
 status.textContent=t('3D unavailable. Check WebGL or reload the page.','三维场景加载失败，请检查 WebGL 或刷新页面。')
 const retry=document.createElement('button')
 retry.textContent=t('Retry','重试');retry.onclick=()=>location.reload()
 status.append(document.createElement('br'),retry)
}
async function start(){
 $('#cover').src=photo
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 canvas.addEventListener('webglcontextlost',()=>fallback('WebGL context lost'))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(64,1,.045,650)
 const models=await Promise.all(names.map(asset))
 // Soft contact shading stays under each object in both lighting modes.
 const contacts=[]
 const placements=names.map(()=>[])
 function place(i,x,y,z,height,angle=0,stretch=1){
  const k=height/models[i].h
  if(i!==2){
   const width=[5.4,1.04,0,.62,height*2][i]
   contacts.push(new T.PlaneGeometry(width,width*(i===0?.74:1)).rotateX(-Math.PI/2)
    .translate(x,(y<-.15?-.15:Math.max(0,y))+.004,z))
  }
  placements[i].push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromAxisAngle(V(0,1,0),angle),V(k,k*stretch,k)))
 }
 function add(o,x=0,y=0,z=0){scene.add(o);o.position.set(x,y,z);return o}
 const {finish:mat,panel,maps}=palette(innerWidth<650||navigator.connection?.saveData||navigator.deviceMemory<=4)
 const solid=color=>new T.MeshBasicMaterial({color})
 const concrete=mat(0x998678), bronze=mat(0x654b39,"brushed"),charcoal=mat(0x282a28,"powder"),wood=mat(0x966348,"oak")
 const warm=solid(0xffc676),lamp=solid(0xffe6a8),floor=mat(0x74665a)
 lamp.map=lantern()
 const boxes=[]
 const batches=new Map(),roofMaterials=new Map(),roofParts=[]
 const finishes={hob:mat(0x18201f,"ceramic"),dark:charcoal,oak:wood,wood,metal:bronze,warm,stone:concrete,
  steel:mat(0xbfc1be,"brushed"),sage:mat(0x596543,"linen"),linen:mat(0xd4c2a4,"linen"),
  slate:mat(0x364349,"basalt"),tile:mat(0x568b91,"ceramic")}
 function buildPart(x,y,z,w,h,d,finish,group,family){
  box(x,y,z,w,h,d,finishes[finish],group,family)
 }
 const schedule=[]
 let phase=0,furniture=''
 function box(x,y,z,w,h,d,m,group='',family=furniture){
  boxes.push([x,y,z,w,h,d])
  if(!group&&y>=3.04)group='Roof'
  const layer=m===warm?7:m===floor?1:phase===0&&y>-.15?(y<0&&m.name==='sandstone'?5:1):phase
  const radius=edgeRadius(layer,m.name,w,h,d)
  schedule.push({group,radius,id:'panel-'+boxes.length,layer,x,y,z,w,h,d,family,finish:m===warm?'LED':m.name||'concrete',color:'#'+m.color.getHexString()})
  if(group==='Roof'||group==='Eaves'){
   if(!roofMaterials.has(m))roofMaterials.set(m,m.clone())
   m=roofMaterials.get(m)
  }
  if(!batches.has(m))batches.set(m,[])
  const geometry=panel(x,y,z,w,h,d,m,radius).translate(x,y,z)
  geometry.userData={id:'panel-'+boxes.length,family}
  geometry.name=group||m.name||'Structure'
  batches.get(m).push(geometry)
 }
 // Ground plane is y=0.
 site(scene,box,mat)
 phase=5
 const stones=[0xc3ad95,0xbfa990,0xb69f87,0xb7a28e].map(c=>mat(c,"sandstone"))
 terrace((...dims)=>box(...dims,stones[Math.floor(random()*4)]))
 phase=3
 basin(buildPart)
 phase=8
 rooms(buildPart)
 phase=2
 box(3.035,.002,-1,.093,.006,13.98,charcoal)
 for(let i=0;i<4;i++)box(3.002+.022*i,.007,-1,.009,.008,13.98,bronze)
 for(let i=0;i<28;i++)box(3.035,.011,-7.75+.5*i,.09,.008,.009,bronze)

 const {left,right,back,front}=poolSpec
 const pool=new Reflector(new T.PlaneGeometry(right-left,front-back),{textureWidth:768,textureHeight:512,clipBias:.001,multisample:0})
 pool.rotation.x=-Math.PI/2;add(pool,(left+right)/2,-.052,(front+back)/2)
 // One shared reflection pass across the two closed glazing bays. Skip nested
 // reflection passes and keep both maps cached while the viewer is still.
 const glass=new Reflector(new T.PlaneGeometry(3.96,2.72),{
  textureWidth:512,textureHeight:384,clipBias:.002,multisample:0
 })
 glass.rotation.y=-Math.PI/2;add(glass,4.925,1.64,-2)
 const tint=new T.MeshBasicMaterial({color:0x81b6ba,transparent:true,opacity:.075,depthWrite:false})
 const inner=add(new T.Mesh(glass.geometry,tint),4.935,1.64,-2)
 inner.rotation.y=Math.PI/2
 pool.name='Water';glass.name='Glass'
 const gl=glass.material
 glazing(gl)
 let revision=0
 for(const mirror of [glass,pool]){
  let cached=-1
  const reflect=mirror.onBeforeRender
  mirror.onBeforeRender=function(renderer,scene,camera,...args){
   if(camera!==cam||cached===revision)return
   const visible=glass.visible
   if(mirror===pool)glass.visible=false
   try{
    reflect.call(this,renderer,scene,camera,...args)
    cached=revision
   }finally{glass.visible=visible}
  }
 }
 poolSurface(pool.material)
 const water=pool.material
 underwater(finishes.tile,water)
 water.transparent=true;water.depthWrite=false
 // Timber pavilion, a screened dining room and stepped landing.
 phase=4
 box(6.7,.0585,-1,6.15,.337,14,floor)
 box(6.6,3.29,-1,7.5,.26,14.7,charcoal)
 const seam=mat(0x444540,"powder")
 for(let i=0;i<19;i++)box(2.99+i*.4,3.439,-1,.032,.044,14.63,seam)
 for(const z of [-8.32,6.32])box(6.6,3.445,z,7.5,.052,.055,seam)
 box(6.6,3.12,-1,7.44,.09,14.55,wood)
 box(3.06,3.006,-1,.05,.024,14.2,warm)
 box((step+slab)/2,-.0175,-1,slab-step,.265,14,concrete)
 box(slab-.019,.171,-1,.038,.112,14,concrete)
 box(step-.006,.096,-1,.012,.015,13.85,warm)
 // Recessed tracks, head and sill, timber fascia, sliding door pulls.
 for(const y of [.247,3.014])box(4.94,y,-2,.165,y<1?.020:.072,3.98,charcoal)
 for(const z of [-3,-1,-.09]){
  box(4.91,1.6175,z,.082,2.721,.043,bronze)
  box(4.825,1.32,z,.032,.64,.032,charcoal)
  for(const y of [1.04,1.60])box(4.86,y,z,.08,.025,.026,charcoal)
 }
 box(2.835,3.265,-1,.056,.14,14.72,wood)
 box(2.82,3.386,-1,.075,.065,14.76,charcoal)
 // Long oak boards with grain along each plank.
 phase=5
 const oak=[0x986443,0x93603d,0xa77452,0xa26d49].map(c=>mat(c,"oak"))
 for(let j=0;j<70;j++)for(let k=0;k<2;k++){
  const split=6.1+(j*7%11)*.12
  const a=k?split:3.64,b=k?9.75:split
  box((a+b)/2,.232,-7.9+j*.2,b-a-.004,.01,.196,oak[(j*7+k*3)%4])
 }
 // Side walls and low storage flank the dining room.
 const plaster=mat(0xe0d2bc)
 // Storage opening spans x=5.29 to 6.32.
 phase=4
 box(7.68,1.63,-5.95,2.72,2.86,.14,plaster)
 box(5.135,1.63,-5.95,.31,2.86,.14,plaster)
 box(5.805,2.81,-5.95,1.03,.5,.14,plaster)
 box(4.98,1.63,-7,.14,2.86,2,wood)
 box(4.98,1.63,5.46,.14,2.86,1.06,wood)
 for(const z of [4.94]){
  box(7,1.63,z,4.04,2.86,.14,plaster)
  box(7,.31,z-Math.sign(z)*.083,4,.14,.045,bronze)
  for(let i=0;i<9;i++)box(5.22+i*.135,1.6,z-Math.sign(z)*.105,.07,2.82,.08,wood)
 }
 const cloth=mat(0xbeb196,'linen')
 phase=8
 const rug=cloth.clone()
 box(7,.244,-1,3.47,.014,4.98,rug)
 for(const x of [5.36,8.64])box(x,.253,-1,.024,.005,4.84,bronze)
 for(const z of [-3.4,1.4])box(7,.253,z,3.3,.005,.024,bronze)
 for(const [x,z] of [[7.97,3.96]]){
  place(1,x,.237,z,.81)
  place(2,x,.86,z,1.16,z)
 }

 // Dining sideboard and shelves against the rear wall.
 for(const y of [.67,1.73,2.23])box(8.69,y,-1,.4,.045,5.3,wood)
 box(8.67,.46,-1,.41,.43,5.29,bronze)
 for(const y of [1.69,2.19])box(8.56,y,-1,.017,.012,5.2,warm)
 const ceramic=mat(0xc5bcaa,"ceramic")
 box(7,0.998,-1,.31,.006,3.95,cloth)
 const vase=mat(0x35534b,"ceramic")
 for(const z of [-1.88,-.14]){
  add(new T.Mesh(new T.CylinderGeometry(.075,.106,.22,24),vase),7,1.111,z)
  // Small sprays of rounded, alternating eucalyptus leaves.
  const sprig=new T.MeshLambertMaterial({color:0x506e48,side:T.DoubleSide})
  batches.set(sprig,[])
  for(let i=0;i<5;i++){
   const a=i*2.4+z,len=.25+.09*Math.cos(i*3)
   const v=V(.46*Math.cos(a),1,.46*Math.sin(a)).normalize()
   const stalk=new T.CylinderGeometry(.002,.004,len,5)
   stalk.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v))
   const root=V(7,1.204,z)
   batches.get(sprig).push(stalk.translate(...root.clone().addScaledVector(v,len/2).toArray()))
   for(let n=1;n<=6;n++){
    const leaf=new T.CircleGeometry(.029,10).scale(1.45,1,1)
    const theta=a+n*Math.PI
    leaf.rotateX(-1.08).rotateZ(.38).translate(.03,0,0).rotateY(theta)
    batches.get(sprig).push(leaf.translate(...root.clone().addScaledVector(v,n*len/6).toArray()))
   }
  }
 }
 const smoke=new T.MeshPhongMaterial({color:0xc2dfdb,transparent:true,opacity:.41,shininess:90})

 for(const z of [-2.4,-1.5,-.6,.3])for(const x of [6.6,7.4]){
  add(new T.Mesh(new T.CylinderGeometry(.044,.034,.124,16),smoke),x+(7-x)*.31,1.057,z-.18)
  for(const dz of [-.19,.19])box(x,0.9995,z+dz,.205,.009,.016,bronze)
  add(new T.Mesh(new T.CylinderGeometry(.155,.111,.023,24),ceramic),x,1.0065,z)
 }
 for(let i=0;i<12;i++){
  const h=.14+.11*Math.cos(i*4)**2
  add(new T.Mesh(new T.CylinderGeometry(.052,.09,h,16),i%2?concrete:ceramic),8.67,(i%2?1.7525:.6925)+h/2,-3.25+i*.4)
 }
 phase=4
 for(let z=-8;z<6;z+=.18)box(6.6,3.048,z,7.3,.06,.08,wood)
 for(let z=-8;z<=6;z+=2)box(4.95,1.62,z,.12,3,.12,charcoal)
 for(let z=-8;z<6;z+=.17)box(9,1.6,z,.19,2.94,.154,wood)
 for(let z of [-8,6]){
  box(7,1.6,z,4.2,3,.18,bronze)
  for(let i=0;i<31;i++)box(5+i*.132,1.64,z+Math.sign(z)*.107,.106,2.96,.05,wood)
 }
 box(9.13,1.62,-1,.085,3,14.1,bronze)
 for(let i=0;i<90;i++)box(9.2,1.62,-7.93+i*.156,.08,3,.125,wood)
 for(let z of [-6,-4,2,4])for(let i=0;i<12;i++)box(4.98,1.6,z+.16*i,.2,2.9,.1,wood)
 function shadeAt(id,x,y,z,w,d){
  const patch=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,y,z)
  patch.name=id
  contacts.push(patch)
 }
 shadeAt('sofa',6.4,.239,4.25,3.02,1.42)
 shadeAt('coffee',6.35,.239,2.965,1.56,.86)
 for(const x of [6.48,7.52])for(const z of [-2.7,.7])shadeAt('',x,.253,z,.36,.36)
 contacts.push(new T.PlaneGeometry(2.93,5.2).rotateX(-Math.PI/2).translate(7,.258,-1))
 phase=8
 box(7,.955,-1,1.35,.08,4,wood)
 for(let x of [6.48,7.52])for(let z of [-2.7,.7])box(x,.583,z,.09,.664,.09,bronze)
 for(let x of [6,8])for(let z of [-2.4,-1.5,-.6,.3]){
  furniture='chair-'+x+'-'+z
  shadeAt(furniture,x,.259,z,.94,.96)
  for(const dx of [-.19,.19])for(const dz of [-.19,.19])shadeAt(furniture,x+dx,.253,z+dz,.21,.21)
  for(const dx of [-.19,.19])for(const dz of [-.19,.19])
   box(x+dx,.46625,z+dz,.042,.4305,.042,bronze)
  box(x,.709,z,.48,.055,.52,wood)
  box(x,.7685,z,.48,.064,.52,finishes.linen)
  for(const dz of [-.21,.21])box(x+(x-7)*.2,.94,z+dz,.035,.46,.035,bronze)
  box(x+(x-7)*.2,1.114,z,.058,.185,.52,wood)
 }
 furniture=''
 phase=7
 for(let z of [-2.4,-1,.4]){
  box(7,2.75,z,.02,.8,.02,bronze)
  add(new T.Mesh(new T.CylinderGeometry(.14,.31,.29,32),lamp),7,2.31,z)
 }
 // Append V28 joinery after the last V27 pendant.
 joinery((group,finish,x,y,z,w,h,d,family='')=>{
  phase=['Sink','Tap','Hob','Cabinet','Oven','Chair','Table','Shelf','Sofa'].includes(group)?8:4
  box(x,y,z,w,h,d,finishes[finish],group,family)
 })
 // Garden assets use one draw call per model, including all repeated plants.
 place(0,0,0,-4.8,1.05,-2.62)
 for(let z of planterZ){
  place(1,4,.237,z,.72);place(2,4,.78,z,.83,z)
 }
 for(let z of [-6,-1,3,7])place(3,-3.4,0,z,.64)
 for(let z of [-6.5,6.6])place(3,2.75,0,z,.64)
 for(const [x,z,r] of islands){
  contacts.push(new T.PlaneGeometry(r*3,r*3).rotateX(-Math.PI/2).translate(x,-.146,z))
  for(let i=0;i<5;i++){
   const a=i*2.4+x
   place(2,x+Math.cos(a)*r*.82,-.2,z+Math.sin(a)*r*.82,rand(.58,1.08),a)
  }
  for(let i=0;i<3;i++){
   const a=i*.86+z,h=r*(.83-i*.22)
   place(4,x+Math.cos(a)*r*.89,-.23,z+Math.sin(a)*r*.89,h,a,.65+i*.09)
  }
 }
 const shade=document.createElement('canvas')
 shade.width=shade.height=64
 const shadeBrush=shade.getContext('2d')
 const falloff=shadeBrush.createRadialGradient(32,32,0,32,32,32)
 falloff.addColorStop(0,'#160c04be');falloff.addColorStop(.45,'#160c045e');falloff.addColorStop(1,'#160c0400')
 shadeBrush.fillStyle=falloff;shadeBrush.fillRect(0,0,64,64)
 const patches=mergeGeometries(contacts)
 const moveShade=contactMotion(patches,contacts)
 add(new T.Mesh(patches,new T.MeshBasicMaterial({
  map:new T.CanvasTexture(shade),transparent:true,depthWrite:false
 })))
 models.forEach(({g,mat},i)=>{
  const transforms=placements[i],o=add(new T.InstancedMesh(g,mat,transforms.length))
  o.castShadow=o.receiveShadow=true;o.name=names[i];transforms.forEach((m,j)=>o.setMatrixAt(j,m))
 })
 const grove=woodland(batches)
 const plants=planting(scene,grove.crowns)
 for(const m of stones)m.userData.exposed=true
 const ground=bakeFloor(boxes.filter((_,i)=>!schedule[i].family),innerWidth<650||navigator.deviceMemory<=4)
 for(const [material,list] of batches){
  const geo=mergeGeometries(list.map(g=>g.index?g.toNonIndexed():g))
  if(stones.includes(material)||oak.includes(material)||material===rug)groundLighting(material,geo,ground)
  const part=add(new T.Mesh(geo,material))
  part.userData.ranges=ranges(list)
  if(list===grove.trunks)part.name='Tree'
  if(list[0]===grove.blades)part.name='Grass'
  if([...roofMaterials.values()].includes(material))roofParts.push(part)
  part.receiveShadow=true
  part.castShadow=material!==floor
 }
 const hemi=add(new T.HemisphereLight(0xfff5e6,0x98816a,1.3))
 const sun=add(new T.DirectionalLight(0xffdc9d,1.85),-6,6,3)
 renderer.shadowMap.enabled=true
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 sun.position.set(-9,13,7);sun.castShadow=true
 sun.shadow.normalBias=.021;sun.shadow.bias=-.00016
 Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17,near:.5,far:40})
 sun.shadow.camera.updateProjectionMatrix()
 renderer.setClearColor(0x000000,0)
 scene.fog=new T.FogExp2(0x718081,.032)
 const light=(x,y,z,p,d)=>add(new T.PointLight(0xffa350,p,d,1.65),x,y,z)
 const pantry=light(6.85,2.41,-6.92,6,3.2)
 const fire=light(0,.94,-4.8,6,5)
 const pendants=[-2.4,-1,.4].map(z=>light(7,2.12,z,9,4))
 const uplight=add(new T.SpotLight(0xffaf65,28,8,.54,.77,1.5),-3.82,.21,-2.9)
 uplight.target=add(new T.Object3D(),-4,2.2,-3.84)
 const lights=[uplight,light(7.6,2.55,3.62,10,5),light(7.6,2.55,-4.55,10,5),light(3.8,2,3,12,6),light(-3.6,.8,-1,6,4),light(-3.6,.8,3,6,4)]
 const glow=document.createElement('canvas')
 glow.width=glow.height=128
 const brushFire=glow.getContext('2d')
 const ember=brushFire.createLinearGradient(0,128,0,0)
 ember.addColorStop(0,'#ff610c35');ember.addColorStop(.18,'#ffac35cd')
 ember.addColorStop(.42,'#ff9625b0');ember.addColorStop(.75,'#ff480663')
 ember.addColorStop(1,'#ff410000')
 brushFire.fillStyle=ember
 brushFire.beginPath();brushFire.moveTo(78,0)
 brushFire.bezierCurveTo(41,39,141,65,101,128)
 brushFire.lineTo(18,128);brushFire.bezierCurveTo(-2,81,64,75,78,0);brushFire.fill()
 const flameMat=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false})
 const flames=[]
 for(let i=0;i<24;i++){
  const a=i*2.4,r=.27*Math.sqrt(i/24)
  const f=add(new T.Sprite(flameMat),r*Math.cos(a),.51,-4.8+r*Math.sin(a))
  f.center.set(.5,0)
  f.scale.x=rand(.105,.21)
  flames.push(f)
 }
 const environment=climate({renderer,scene,cam,hemi,sun,water,gl,lamp,warm,pendants,pantry,lights,plants,t,showroom:files.showroom})
 const roof=$('#roof')
 function setRoof(visible){
  for(const part of roofParts)part.visible=visible
  roof.textContent=visible?t('Hide roof','隐藏屋顶'):t('Show roof','显示屋顶')
  roof.setAttribute('aria-pressed',String(!visible))
  renderer.shadowMap.needsUpdate=true;revision++
 }
 setRoof(true)
 roof.onclick=()=>setRoof(!roofParts[0].visible)
 const display=quality(renderer,sun,pool,glass,$('#quality'))
 const catalog=variants(scene,mat,maps,roofParts,moveShade)
 catalog.schedule=schedule
 controls(renderer,scene,cam,environment,catalog,display,(sec,changed,board,orbitCamera)=>{
  if(changed)revision++
  plants.update(sec,orbitCamera,environment.update(board))
  catalog.update()
  water.uniforms.time.value=sec
  fire.intensity=5.5+.7*Math.sin(7*sec)
  flames.forEach((f,i)=>{
   const phase=sec*(4+i%5)+i*3.7
   f.scale.y=(.49+.17*Math.sin(phase)+.08*Math.cos(phase*1.73))*(1-i*.019)
   f.center.x=.5+.14*Math.sin(phase*.8)
  })
 })
}

function addCursor(scene){
 const ring=new T.Mesh(new T.RingGeometry(.13,.155,48),new T.MeshBasicMaterial({color:0xffedcc}))
 ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring)
 return ring
}

function controls(renderer,scene,cam,environment,catalog,display,animate){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const rig=survey(cam,canvas,reduced)
 const {orbit,fit,zoom:scale}=rig
 const inspection=inspect(scene,renderer,canvas,rig,t)
 const editor=designer({catalog,inspection,renderer,t,rig})
 const engineeringView=engineering({catalog,inspection,renderer,scene,t,rig,editor})
 environment.setView(()=>orbit.object,inspection.mark)
 const mode=$('#mode'),tools=$('#survey')
 let board=false,angle='iso'
 const hint=$('#hint'),walkHint=hint.textContent
 function switchMode(){
  if(board&&$('#roof').getAttribute('aria-pressed')==='true')$('#roof').click()
  if(board){engineeringView.close();editor.close();inspection.reset()}
  board=!board;orbit.enabled=board
  document.body.classList.toggle('board',board)
  mode.textContent=board?t('Walk →','进入漫游 →'):t('Overview','整体沙盘')
  hint.textContent=board?t('Drag to orbit · Double-click to focus · F focus · H hide','拖动旋转 · 双击聚焦 · 右键平移 · H 隐藏'):walkHint
  scene.fog.density=board?0:.012
  stopRoute();keys.clear();walking=false;drag=press=null
  if(board){angle='iso';resize()}else jump(current)
 }
 mode.onclick=switchMode
 for(const [key,en,zh] of [['iso','Fit','全景'],['plan','Top','俯视'],['front','Front','正面'],['side','Side','侧面'],['back','Rear','背面'],['minus','−','−'],['plus','+','+']]){
  const b=document.createElement('button')
  b.textContent=t(en,zh);b.dataset.view=key
  b.onclick=()=>{if(key==='plus'||key==='minus')scale(key==='plus'?.8:1.25);else{angle=key;fit(angle)}}
  tools.append(b)
 }
 const views=[
  [t('Pool','泳池'),...poolView],
  [t('Fire bowl','火盆'),-.68,1.54,-2.35,.2,.72,-4.9],
  [t('Pavilion','木亭'),2.44,1.60,1.02,6.88,1.29,1.50],
  [t('Garden','花园'),-3,1.62,-3.4,1.4,1,2.7],
  [t('Dining','餐厅'),7.99,1.83,2.95,5.78,1.26,-.62],
  [t('Kitchen','厨房'),6.67,1.79,-3.39,7.46,1.39,-5.53],
  [t('Lounge','休息区'),8.04,1.72,1.56,6.32,1.02,4.19]
 ]
 let previous='',rendered=0
 let yaw=0,pitch=0,drag=null,current=0,last=0,zoom=0
 const cursor=addCursor(scene)
 const ray=new T.Raycaster()
 let path=[],press=null
 function stopRoute(){
  path=[]
  if(cursor.visible){cursor.visible=false;previous=''}
 }
 let walking=false
 const keys=new Set(),nav=$('nav')
 cam.rotation.order='YXZ'
 function jump(i){
  stopRoute();current=i
  const [,x,y,z,u,v,w]=views[i]
  cam.position.set(x,y,z);cam.lookAt(u,v,w)
  yaw=cam.rotation.y;pitch=cam.rotation.x
  Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  keys.clear();walking=false;zoom=0;previous='';resize()
 }
 function resize(){
  previous=""
  cam.aspect=innerWidth/innerHeight;cam.fov=board?31:(cam.aspect<.9?79:current===0?54:63)+zoom
  cam.updateProjectionMatrix();rig.resize();if(board)fit(angle,true)
  display.apply()
 }
 addEventListener('resize',resize)
 views.forEach(([label],i)=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=()=>jump(i);nav.append(b)
 })
 $('#reset').onclick=()=>board?fit(angle='iso'):jump(current)
 const directions=[['w','↑',t('Forward','向前')],['a','←',t('Left','向左')],['s','↓',t('Back','向后')],['d','→',t('Right','向右')]]
 for(const [key,icon,name] of directions){
  const b=document.createElement('button')
  b.setAttribute('aria-label',name);b.textContent=icon
  if(key==='w')b.style.gridColumn='2'
  if(key==='a')b.style.gridColumn='1'
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);move(key,.1);keys.add(key)}
  b.onlostpointercapture=b.onpointercancel=()=>keys.delete(key)
  b.onclick=e=>{if(e.detail===0)move(key,.25)}
  $('#pad').append(b)
 }
 const keyOf=e=>({ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'}[e.key]||e.key.toLowerCase())
 addEventListener('keydown',e=>{
  if(e.target.closest?.('#climate,#designer,#engineering')||e.metaKey||e.ctrlKey||e.altKey)return
  if(board&&/^[1-7]$/.test(e.key)){current=Number(e.key)-1;switchMode();return}
  if(board){if(e.key==="+"||e.key==="=")scale(.8);if(e.key==="-")scale(1.25);if(e.key==="0")fit(angle="iso");return}
  if(['w','a','s','d'].includes(keyOf(e))){keys.add(keyOf(e));e.preventDefault()}
  if(/^[1-7]$/.test(e.key))jump(Number(e.key)-1)
 })
 addEventListener('keyup',e=>keys.delete(keyOf(e)))
 addEventListener('blur',()=>{keys.clear();stopRoute()})
 canvas.onpointerdown=e=>{if(board)return;stopRoute();canvas.setPointerCapture(e.pointerId);press=drag=e}
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  if(press&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<6)return
  press=null
  yaw+=(e.clientX-drag.clientX)*.005
  pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.clientY)*.005,-1.3,1.16)
  drag=e
 }
 canvas.onpointerup=e=>{
  if(press?.pointerId!==e.pointerId)return
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
  if(ray.ray.direction.y>=0)return
  const hit=V(0,0,0)
  ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),hit)
  if(hit.x>step&&Math.abs(hit.z+1)<7){
   ray.ray.intersectPlane(new T.Plane(V(0,1,0),hit.x>slab?-.237:-.115),hit)
  }
  const p=cam.position,d=Math.hypot(hit.x-p.x,hit.z-p.z)
  if(d<.12||d>18)return
  path=route(p,hit)
  cursor.visible=path.length>0&&!reduced
  cursor.position.copy(hit);cursor.position.y+=.024
 }
 canvas.onlostpointercapture=()=>{drag=press=null}
 canvas.onwheel=e=>{if(board)return;zoom=T.MathUtils.clamp(zoom+Math.sign(e.deltaY)*4,-25,12);resize()}
 function move(key,step){
  stopRoute()
  const a=yaw+({w:0,s:Math.PI,d:-Math.PI/2,a:Math.PI/2})[key]
  const p=cam.position,x=p.x-Math.sin(a)*step,z=p.z-Math.cos(a)*step
  walking=true
  if(allowed(x,p.z))p.x=x
  if(allowed(p.x,z))p.z=z
 }
 const requested=['poolside','hearth','pavilion'].indexOf(new URLSearchParams(location.search).get('view'))
 jump(Math.max(0,requested))
 mode.textContent=t('Overview','整体沙盘')
 if(files.showroom&&requested<0)switchMode()
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){previous='';last=performance.now()}
 })
 function draw(now){
  if(document.hidden){requestAnimationFrame(draw);return}
  const dt=Math.min(.08,(now-last)/1000);last=now
  for(const key of keys)move(key,dt*2/Math.sqrt(keys.size))
  if(path.length){
   const target=reduced?path.at(-1):path[0]
   const p=cam.position,dx=target.x-p.x,dz=target.z-p.z
   const f=reduced?1:Math.min(1,dt*2.15/Math.max(.001,Math.hypot(dx,dz)))
   p.x+=f*dx;p.z+=f*dz;walking=true
   if(f===1){path.shift();if(reduced||!path.length)stopRoute()}
  }
  if(walking){
   const {x,y,z}=cam.position
   const height=1.6+.237*T.MathUtils.smoothstep(x,step-.05,slab+.095)*T.MathUtils.smoothstep(7.2-Math.abs(z+1),0,.48)
   const settled=Math.abs(height-y)<.001
   cam.position.y=reduced||settled?height:T.MathUtils.damp(y,height,13,dt)
   walking=!settled&&!reduced
  }
  if(!board)cam.rotation.set(pitch,yaw,0)
  if(board)rig.tick(now)
  const active=orbit.object
  const frame=[inspection.version,active.zoom,environment.serial,$('#roof').textContent,board,...active.quaternion.toArray(),...active.position, yaw,pitch,cam.aspect,cam.fov,$('#light').textContent,innerWidth,innerHeight].join()
  const changed=frame!==previous
  const still=reduced||!!inspection.enginePick||$('#motion').value==='pause'
  if(!changed && (still || now-rendered<display.idle)){
   requestAnimationFrame(draw);return
  }
  previous=frame;rendered=now
  animate(still?0:now/1000,changed,board,active)
  if(board&&changed)inspection.update()
  renderer.render(scene,active)
  requestAnimationFrame(draw)
 }
 draw(performance.now());status.hidden=true;$('#cover').style.opacity=0
}
const id=new URLSearchParams(location.search).get('project')
if(id&&id!=='red-hill'){
 status.textContent=t('Coming soon','暂未开放')
 $('#climateOpen').remove();$('#climate').remove();$('#roof').remove();$('#cover').remove();$('#engineOpen').remove();$('#designOpen').remove();$('#mode').remove();$('#light').remove();$('#reset').remove();$('#hint').remove()
}else start().catch(fallback)
