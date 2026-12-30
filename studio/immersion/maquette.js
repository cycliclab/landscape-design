import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

// Model coordinates in metres. The plinth is centred on X=1.
export function site(scene,box,mat,surface){
 const metal=mat(0x514337),sand=mat(0xb3a18a,{map:surface}),grass=mat(0x738054,{map:surface})
 box(1,-1.50,0,20.12,.15,24.12,metal)
 box(1,-1.39,0,20,.07,24,mat(0xc0a17a))
 // Soil stops at the outside of the concrete pool shell.
 for(const [y,h,m] of [[-1.02,.67,mat(0x87634b,{map:surface})],[-.49,.39,mat(0x5a4030,{map:surface})],[-.224,.148,grass]]){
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

export function survey(camera,canvas){
 const orbit=new OrbitControls(camera,canvas)
 orbit.enabled=false
 orbit.minDistance=1.1;orbit.maxPolarAngle=Math.PI*.489
 orbit.zoomToCursor=true;orbit.screenSpacePanning=true
 orbit.minTargetRadius=0;orbit.maxTargetRadius=15;orbit.cursor.set(1,0,0)
 const centre=new T.Vector3(1,.48,0)
 function fit(view='iso'){
  const directions={iso:[-.51,1.11,1],plan:[0,1,.0001],front:[0,.17,1],side:[-1,.16,0],back:[0,.19,-1]}
  const dir=new T.Vector3(...directions[view]).normalize()
  orbit.target.copy(centre)
  camera.position.copy(centre).add(dir);camera.lookAt(centre)
  const inv=camera.quaternion.clone().invert()
  const tan=Math.tan(camera.fov*Math.PI/360)
  const spaceX=innerWidth<650?.92:.88,spaceY=Math.max(.38,1-224/innerHeight)
  let distance=0
  for(const x of [-9.1,11.1])for(const z of [-12.1,12.1])for(const y of [-1.6,3.5]){
   const p=new T.Vector3(x,y,z).sub(centre).applyQuaternion(inv)
   distance=Math.max(distance,p.z+Math.max(Math.abs(p.x)/(tan*camera.aspect*spaceX),Math.abs(p.y)/(tan*spaceY)))
  }
  orbit.maxDistance=distance*2.4
  camera.position.copy(centre).addScaledVector(dir,distance)
  orbit.update()
 }
 function zoom(factor){
  const offset=camera.position.clone().sub(orbit.target)
  camera.position.copy(orbit.target).addScaledVector(offset,factor);orbit.update()
 }
 return {orbit,fit,zoom}
}
