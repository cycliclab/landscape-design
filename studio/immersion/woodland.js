import * as T from 'three'

// Local deterministic textures keep the scene self-contained.
function texture(w,h,paint){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=4
 return tex
}
export function lantern(){
 return texture(256,128,(g,w,h)=>{
  const color=g.createRadialGradient(128,90,0,128,90,150)
  color.addColorStop(0,'#fffdeb');color.addColorStop(1,'#bf7a42')
  g.fillStyle=color;g.fillRect(0,0,w,h)
  g.fillStyle='#57351555'
  for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1)
  for(let x=0;x<w;x+=6)g.fillRect(x,0,1,h)
 })
}

export function woodland(batches){
 const crowns=[]
 let seed=71
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const bark=texture(512,512,(g,w,h)=>{
  g.fillStyle='#d5c5ab';g.fillRect(0,0,w,h)
  for(let i=0;i<260;i++){
   const u=random()*512,y=random()*512,length=12+random()**2*170,w=2+random()*24
   g.fillStyle=['#a0907480','#faf3d48a','#866d5c6b','#b36d415e','#f0e4c899'][i%5]
   const dx=(v)=>u+Math.sin(v*6+i)*w*.18
   for(const shift of [-512,0,512]){
    g.beginPath()
    for(let k=0;k<=12;k++)g.lineTo(dx(k/12)+w*Math.sin(k*.262)*(.52+.22*Math.cos(k*4+i)),y+shift+k*length/12)
    for(let k=12;k>=0;k--)g.lineTo(dx(k/12)-w*Math.sin(k*.262)*.39,y+shift+k*length/12)
    g.fill()
   }
  }
  for(let i=0;i<1800;i++){
   const x=random()*w,y=random()*h,r=.5+random()**4*7
   g.fillStyle=['#58423862','#f0ddc370','#86715c64','#514b4349','#dfb68960'][i%5]
   g.beginPath();g.ellipse(x,y,r*.55,r*2.6,random()*.22-.11,0,Math.PI*2);g.fill()
  }
 })
 bark.wrapT=T.RepeatWrapping
 const trunk=new T.MeshLambertMaterial({map:bark,color:0xd5c7b5})
 batches.set(trunk,[])
 // Each fork begins on its parent spline. The four scaffold limbs per tree
 // retain two indexed canopy anchors each, in the V28 order.
 const V=(...p)=>new T.Vector3(...p)
 function limb(points,r0,r1,steps=14,sides=10){
  const curve=new T.CatmullRomCurve3(points)
  const tube=new T.TubeGeometry(curve,steps,1,sides,false)
  const {position,normal,uv}=tube.attributes
  const total=curve.getLength(),phase=random()*6.28
  for(let i=0;i<position.count;i++){
   const t=uv.getX(i),u=uv.getY(i),a=u*2*Math.PI
   const flare=r0>.3?.29*Math.exp(-13*t):0
   const r=(r1+(r0-r1)*(1-t)**.87)*(1+flare+.052*Math.sin(5*a+4*t)+.045*Math.cos(3*a-2*t+phase))
   const v=curve.getPointAt(t).addScaledVector(V().fromBufferAttribute(normal,i),r)
   position.setXYZ(i,...v.toArray())
   uv.setXY(i,u,t*total/3+phase)
  }
  tube.computeVertexNormals()
  batches.get(trunk).push(tube)
  return curve
 }
 const trees=[
  [-4.7,-3.7,1,[[.08,1,-.03],[.55,2.72,-.14],[1.05,4.15,-.51],[1.83,5.9,-.76]],
   [[.39,3.01,2.64,2.91],[.63,.43,3.25,1.34],[.82,-2.05,1.42,2.68],[1,-.61,2.39,1.47]]],
  [-5.6,4.2,.84,[[-.16,1,.12],[-.15,2.7,.41],[.46,4.22,.38],[.97,6.12,.62]],
   [[.42,2.47,1.92,2.86],[.55,-.63,3.74,1.8],[.79,1.34,2.31,2.59],[1,-.2,1.58,1.18]]],
  [1.6,-8.44,.77,[[.03,1,.07],[.27,2.63,.02],[-.27,4.38,-.09],[-.22,5.89,.09]],
   [[.4,3.02,3.68,2.46],[.62,.56,2.94,1.88],[.76,-1.72,1.42,2.22],[1,.26,1.31,1.69]]]
 ]
 for(const [x,z,s,path,limbs] of trees){
  const point=([u,y,v])=>V(x+s*u,s*y,z+s*v)
  const parent=limb([point([0,-.4,0]),...path.map(point)],.405*s,.135*s,24,16)
  for(let j=0;j<6;j++){
   const a=j*1.047+random()*.34
   const root=t=>point([Math.cos(a)*t,.44-1.08*t,Math.sin(a)*t])
   limb([parent.getPointAt(.13),root(.33),root(.58),root(.84)],.16*s,.026*s,6,7)
  }
  for(const [at,angle,span,lift] of limbs){
   const origin=parent.getPointAt(at)
   const offset=(a,r,h)=>V(Math.cos(a)*r,h,Math.sin(a)*r).multiplyScalar(s)
   const branch=(t,a,h)=>origin.clone().add(offset(angle+a,t*span,h*lift))
   const fork=limb([origin,branch(.19,-.28,.36),branch(.52,.1,.67),branch(.81,.045,.76),branch(1,0,1)],(at===1?.14:.19)*s,.032*s)
   for(const [t,side,scale] of [[1,1,1.07],[.61,-1,.82]]){
    const anchor=fork.getPointAt(t)
    const bud=anchor.clone().add(offset(angle+side*1.19,.46+random()*.34,.29+random()*.46))
    limb([anchor,anchor.clone().lerp(bud,.54).add(offset(angle,.15,.12)),bud],t===1?.039:.075,.014,7,7)
    // Allow irregular asymmetry but keep the crown clear of the site edges.
    const margin=Math.min(bud.x+9,11-bud.x,12-Math.abs(bud.z))
    const size=Math.min(s*scale*(.96+random()*.18),margin/2.52)
    crowns.push([...bud.toArray(),size,angle+side*random()*2.4])
   }
  }
 }
 // Each blade follows a bent ribbon with a darker root and a tapered tip.
 const pos=[],colors=[]
 for(let j=0;j<90;j++){
  const x=j<56?-4.42-random()*.54:random()*7.1-4.05
  const z=j<56?random()*16-7.5:-8.12-random()*.84
  const h=.36+random()*.61
  const sweep=random()*6.283,dry=random()>.76
  for(let i=0;i<54;i++){
   const a=sweep+i*2.4+random()*.28,dx=Math.cos(a),dz=Math.sin(a),lean=.24+.7*(i/54)**.55
   const root=.09*Math.sqrt(i/54),twist=random()*1.45-.72
   const height=h*(.76+random()*.38),width=.005+random()*.009
   const color=new T.Color((dry?[0xcfac63,0xc4985b,0xbda878]:[0xa3a75d,0x8a9859,0x637f42,0x748044])[i%(dry?3:4)])
   function vertex(t,side){
    const r=root+height*(.12*t+lean*t*t*.66),w=width*(1-t*t)*side
    const bend=t*t*height*.11
    pos.push(x+dx*r+Math.sin(a+t*twist)*w+bend,height*(t-lean*t*t*.64)-.158,z+dz*r-Math.cos(a+t*twist)*w+bend*.36)
    const light=.23+t*.88
    colors.push(color.r*light,color.g*light,color.b*light)
   }
   for(let k=0;k<3;k++){
    const u=k/3,v=(k+1)/3
    vertex(u,-1);vertex(u,1);vertex(v,-1)
    if(k<2){vertex(v,-1);vertex(u,1);vertex(v,1)}
   }
  }
 }
 const blades=new T.BufferGeometry()
 blades.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 blades.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 blades.computeVertexNormals()
 batches.set(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),[blades])
 return {crowns,trunks:batches.get(trunk),blades}
}
