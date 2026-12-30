import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

// Model coordinates in metres. The plinth is centred on X=1.
export function site(scene,box,mat){
 const metal=mat(0x514337,"brushed"),sand=mat(0xb3a18a,"sandstone"),grass=mat(0x738054,"soil")
 box(1,-1.50,0,20.12,.15,24.12,metal)
 box(1,-1.39,0,20,.07,24,mat(0xc0a17a))
 // Soil stops at the outside of the concrete pool shell.
 for(const [y,h,m] of [[-1.02,.67,mat(0x87634b,"soil")],[-.49,.39,mat(0x5a4030,"soil")],[-.224,.148,grass]]){
  box(-5.83,y,0,6.34,h,24,m)
  box(6.58,y,0,8.84,h,24,m)
  box(-.25,y,-7.08,4.82,h,9.84,m)
  box(-.25,y,10.08,4.82,h,3.84,m)
 }
 // Paths to the front boundary and low, interrupted retaining walls.
 for(let i=0;i<4;i++)box(2.2,-.082,9.39+i*.74,1.97,.145,.706,sand)
 for(let i=0;i<15;i++)box(-8.61,.145,-10.4+i*1.26,.36,.61,1.24,sand)
 for(let i=0;i<10;i++)box(-7.84+i*1.25,.145,-11.24,1.23,.61,.38,sand)
 for(let i=0;i<14;i++)box(10.6,.26,-10.2+i*1.25,.27,.83,1.23,sand)
 for(let i=0;i<35;i++)box(5.1+i*.155,.56,-11.2,.13,1.43,.11,metal)
 for(let x of [-5.46,8.12])box(x,-.092,11.7,x<0?6.95:5.68,.11,.19,metal)
 // A feathered contact shadow below the finite base, with no horizon plane.
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')
 g.filter='blur(10px)';g.fillRect(27,27,202,202)
 const shadow=new T.Mesh(new T.PlaneGeometry(25,30),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(c),transparent:true,opacity:.45,depthWrite:false
 }))
 shadow.position.set(1,-1.59,0);shadow.rotation.x=-Math.PI/2;scene.add(shadow)
}

const directions={iso:[-.51,1.11,1],plan:[0,1,.000001],front:[0,0,1],side:[-1,0,0],right:[1,0,0],back:[0,0,-1]}
const centre=new T.Vector3(1,.48,0)
const halfFov=Math.tan(31*Math.PI/360)
const v=()=>new T.Vector3()

// A vertical world-space span at the pivot keeps scale across projections.
export function survey(camera,canvas,reduced){
 const ortho=new T.OrthographicCamera(-20,20,20,-20,.01,250)
 const orbit=new OrbitControls(camera,canvas)
 Object.assign(orbit,{enabled:false,minDistance:1.1,maxPolarAngle:Math.PI/2,
  zoomToCursor:true,screenSpacePanning:true,maxTargetRadius:19,maxZoom:40/(2.2*halfFov)})
 orbit.cursor.set(1,0,0)
 let flight=null
 const stop=()=>{flight=null}
 orbit.addEventListener('start',stop)
 canvas.addEventListener('pointerdown',stop)
 const flat=()=>orbit.object===ortho
 function pose(){
  const delta=orbit.object.position.clone().sub(orbit.target)
  return {target:orbit.target.clone(),dir:delta.clone().normalize(),span:flat()?40/ortho.zoom:2*halfFov*delta.length()}
 }
 function apply({target,dir,span}){
  const c=orbit.object
  orbit.target.copy(target)
  c.position.copy(target).addScaledVector(dir,flat()?65:span/(2*halfFov))
  if(flat()){
   c.zoom=T.MathUtils.clamp(40/span,orbit.minZoom,orbit.maxZoom)
   c.updateProjectionMatrix()
  }
  orbit.update()
  c.updateMatrixWorld()
 }
 function projection(value){
  stop()
  if(flat()===value)return
  const state=pose()
  orbit.object=value?ortho:camera
  apply(state)
 }
 function move(to,instant){
  stop()
  if(instant||reduced)return apply(to)
  const from=pose(),a=new T.Spherical().setFromVector3(from.dir),b=new T.Spherical().setFromVector3(to.dir)
  const turn=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta))
  const start=performance.now()
  flight=now=>{
   const k=T.MathUtils.smoothstep(now-start,0,460)
   apply({target:v().lerpVectors(from.target,to.target,k),
    dir:v().setFromSphericalCoords(1,T.MathUtils.lerp(a.phi,b.phi,k),a.theta+turn*k),
    span:from.span*(to.span/from.span)**k})
   if(k===1)stop()
  }
 }
 function fit(view='iso',instant=false){
  const dir=new T.Vector3(...directions[view]).normalize()
  const inv=new T.Matrix4().lookAt(dir,v(),camera.up).transpose()
  const spaceX=innerWidth<650?.92:.88,spaceY=Math.max(.38,1-224/innerHeight)
  // Elevations must include the eucalyptus crowns above the roof line.
  const elevation=dir.y===0
  const target=elevation?new T.Vector3(1,4.1,0):centre
  let span=0
  for(const x of [-9.1,11.1])for(const z of [-12.1,12.1])for(const y of [-1.6,elevation?9.8:3.5]){
   const p=new T.Vector3(x,y,z).sub(target).applyMatrix4(inv)
   span=Math.max(span,2*(Math.max(Math.abs(p.x)/(camera.aspect*spaceX),Math.abs(p.y)/spaceY)+(flat()?0:p.z*halfFov)))
  }
  move({dir,target,span},instant)
 }
 function resize(){
  ortho.left=-20*camera.aspect;ortho.right=-ortho.left;ortho.updateProjectionMatrix()
  orbit.maxDistance=Math.max(180,90/camera.aspect)
  orbit.minZoom=40/(2*halfFov*orbit.maxDistance)
 }
 function zoom(factor){
  stop()
  const state=pose()
  state.span*=factor
  apply(state)
 }
 function focus(point,size){
  const state=pose()
  state.target.copy(point)
  state.span=T.MathUtils.clamp(size*1.42/Math.min(camera.aspect,1),2.4,11)
  move(state)
 }
 return {orbit,fit,zoom,resize,projection,flat,focus,stop,tick:now=>flight?.(now)}
}
