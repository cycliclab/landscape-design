import * as T from 'three'

// Local deterministic textures keep the scene self-contained.
let seed=71
const random=()=> (seed=seed*16807%2147483647)/2147483647
function texture(w,h,paint){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=4
 return tex
}
export function oakGrain(){
 return texture(256,512,(g,w,h)=>{
  const pixels=g.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const d=Math.hypot(x-78,(y-313)*.28)
   const p=x+.9*Math.sin(y*.023+x*.06)+5*Math.sin(x*.044+y*.007)+9*Math.exp(-d*d/180)
   const v=186+23*Math.sin(.37*p)+12*Math.cos(1.9*p)+20*random()-50*Math.exp(-d*d/24)
   pixels.data.set([v+9,v,v-11,255],(y*w+x)*4)
  }
  g.putImageData(pixels,0,0)
 })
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

export function woodland(batches,leaves){
 const bark=texture(512,512,(g,w,h)=>{
  g.fillStyle='#b7a795';g.fillRect(0,0,w,h)
  for(let i=0;i<2500;i++){
   const x=random()*w,y=random()*h,r=1+random()**4*16
   g.fillStyle=['#58423862','#f0ddc370','#86715c64','#514b4349','#dfb68960'][i%5]
   g.beginPath();g.ellipse(x,y,r*.55,r*2.6,random()*.22-.11,0,Math.PI*2);g.fill()
  }
 })
 const trunk=new T.MeshLambertMaterial({map:bark,color:0xd5c7b5})
 batches.set(trunk,[])
 function limb(points,r0,r1){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const tube=new T.TubeGeometry(curve,18,1,14,false)
  const {position,normal,uv}=tube.attributes
  for(let i=0;i<position.count;i++){
   const t=uv.getX(i),angle=uv.getY(i)*Math.PI*2
   const r=(r0+(r1-r0)*t)*(1+.048*Math.sin(angle*5+t*6)+.06*Math.sin(angle*3-t*2))
   const v=curve.getPointAt(t).addScaledVector(new T.Vector3().fromBufferAttribute(normal,i),r)
   position.setXYZ(i,...v.toArray());uv.setXY(i,uv.getY(i),t)
  }
  tube.computeVertexNormals()
  batches.get(trunk).push(tube)
 }
 for(const [x,z,s,k] of [[-4.7,-3.7,1,1],[-5.6,4.2,.81,-1],[1.6,-8.66,.76,1]]){
  function branch(path,a,b){
   const pts=path.map(([u,v,w])=>[x+u*s,v*s,z+w*s*k])
   limb(pts,a*s,b*s)
   if(b>.12)return
   const [tx,ty,tz]=pts.at(-1)
   for(let i=0;i<16;i++){
    const size=.86+random()*1.12
    const clump=new T.PlaneGeometry(size,size).rotateY(i*2.4).rotateX(i*.63)
    batches.get(leaves[i%4]).push(clump.translate(Math.max(-7.56,tx+random()*2-1),ty+random()-.5,Math.max(-10.55,tz+random()*2-1)))
   }
  }
  branch([[0,-.35,0],[.14,1,.04],[.62,2.85,-.18],[1.18,4.3,-.3],[2.15,6,-.8]],.48,.21)
  branch([[.44,2.32,-.08],[.01,3.54,.17],[-.55,4.3,.58],[-2.62,5.2,1.08]],.22,.042)
  branch([[1,3.9,-.24],[1.74,4.45,.08],[2.94,4.79,.98],[4.64,5.42,1.4]],.18,.036)
  branch([[1.58,5,-.5],[1.48,6.12,-1],[.8,7.8,-2.47]],.18,.04)
  branch([[2.06,5.84,-.77],[2.95,6.46,-1.14],[4.7,6.93,-1.92]],.2,.04)
 }
 // Each blade follows a bent ribbon with a darker root and a tapered tip.
 const pos=[],colors=[]
 for(let j=0;j<90;j++){
  const x=j<56?-4.42-random()*.54:random()*7.8-4.3
  const z=j<56?random()*16-7.5:-7.35-random()*1.14
  const h=.34+random()*.64
  for(let i=0;i<54;i++){
   const a=random()*6.283,dx=Math.cos(a),dz=Math.sin(a),lean=random()
   const height=h*(.65+random()*.46),width=.008+random()*.011
   const color=new T.Color([0x929252,0xa39a68,0x727b45,0x556239,0xc4aa72][i%5])
   function vertex(t,side){
    const r=.035+height*(.16*t+lean*t*t*.62),w=width*(1-t)*side
    pos.push(x+dx*r+dz*w,height*(t-lean*t*t*.56)-.02,z+dz*r-dx*w)
    const light=.18+t*.94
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
}
