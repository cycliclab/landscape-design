import {roundedBox} from './edges.js'
import * as T from 'three'

// Repeat length in metres, mean roughness, metal fraction, relief gain.
const recipes={
 sandstone:[1.48,.79,0,.43], concrete:[1.32,.72,0,.31], basalt:[1.1,.61,0,.38],
 oak:[1.86,.52,0,.27], brushed:[.62,.43,.8,.13], powder:[.8,.59,.32,.18],
 linen:[.43,.91,0,.51], soil:[1.7,.94,0,.66], ceramic:[.9,.26,0,.08]
}
const tau=Math.PI*2
// Periodic noise so opposite edges agree at every mip level.
function field(n,freq,random){
 const grid=Float32Array.from({length:freq*freq},()=>random()-.5)
 const at=(x,y)=>grid[(x%freq)+(y%freq)*freq]
 const smooth=t=>t*t*(3-2*t)
 return (i,j)=>{
  const x=i*freq/n,y=j*freq/n,a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  return ((1-u)*at(a,b)+u*at(a+1,b))*(1-v)+((1-u)*at(a,b+1)+u*at(a+1,b+1))*v
 }
}
function bake(name){
 const [scale,rough,metal,gain]=recipes[name],n=512,N=n*n
 let seed=name.charCodeAt(0)*227+name.length
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const [low,mid,fine]=[5,22,116].map(f=>field(n,f,random))
 const height=new Float32Array(N),tint=new Uint8ClampedArray(N)
 for(let i=0;i<N;i++){
  const x=i%n,y=i>>9,u=x*tau/n,v=y*tau/n
  const a=low(x,y),b=mid(x,y),c=fine(x,y),dust=random()-.5
  let h=.27*a+.2*b+.23*c+.24*dust
  let tone=227+32*a+17*b+10*c+16*dust
  if(name==='oak'){
   const p=v+.032*Math.sin(u*2+v)+.045*a+.009*b
   const vein=Math.pow(.5+.5*Math.sin(37*p+3*Math.sin(p*4)),5)
   h=.15*Math.sin(132*p)+.28*vein+.16*dust
   tone=228-40*vein+17*Math.sin(8*p)+16*h+18*a
  }else if(name==='linen'){
   const weave=Math.sin(82*u)*Math.sin(82*v)
   h=.32*weave+.13*dust;tone=226+58*h
  }else if(name==='brushed'){
   h=.42*mid(x,y*9)+dust*.22+.2*Math.sin(147*v)
   tone=228+58*h
  }else if(name==='sandstone'||name==='basalt'){
   const strata=Math.sin(9*v+5*a+1.6*b+.7*Math.sin(u))
   const pore=Math.max(0,-c-dust*.48-.34)
   h+=.11*strata-pore;tone+=9*strata-135*pore
  }else if(name==='soil'){
   h+=.3*dust;tone+=85*h
  }else if(name==='powder'||name==='ceramic')tone=237+11*dust
  height[i]=h;tint[i]=tone
 }
 const albedo=new Uint8ClampedArray(4*N),normal=albedo.slice(),orm=albedo.slice()
 for(let i=0;i<N;i++){
  const x=i%n,y=i-x,h=height[i],k=i*4
  const dx=(height[y+(x+n-1)%n]-height[y+(x+1)%n])*gain
  const dy=(height[(i+n)%N]-height[(i+N-n)%N])*gain
  const l=127/Math.sqrt(1+dx*dx+dy*dy)
  normal[k]=128+l*dx;normal[k+1]=128+l*dy;normal[k+2]=128+l
  albedo[k]=tint[i];albedo[k+1]=tint[i];albedo[k+2]=tint[i]
  orm[k]=255+Math.min(0,h)*107;orm[k+1]=255*rough-87*h;orm[k+2]=255*metal
  albedo[k+3]=normal[k+3]=orm[k+3]=255
 }
 function map(data,role){
  const c=document.createElement('canvas');c.width=c.height=n
  c.getContext('2d').putImageData(new ImageData(data,n,n),0,0)
  const tex=new T.CanvasTexture(c)
  tex.name=name+'-'+role;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  if(role==='base')tex.colorSpace=T.SRGBColorSpace
  return tex
 }
 return {scale,height,map:map(albedo,'base'),normalMap:map(normal,'normal'),orm:map(orm,'orm')}
}
export function palette(){
 const maps=new Map()
 function finish(color,name='concrete'){
  if(!maps.has(name))maps.set(name,bake(name))
  const {map,normalMap,orm}=maps.get(name)
  const m=new T.MeshStandardMaterial({color,map,normalMap,roughnessMap:orm,aoMap:orm,
   metalnessMap:orm,metalness:1,roughness:1})
  m.name=name
  return m
 }
 function panel(x,y,z,w,h,d,m,radius=0){
  const set=maps.get(m.name)
  const relief=m.name==='sandstone'&&y<0&&Math.abs(y+h/2)<1e-6
  const geo=radius?roundedBox(w,h,d,radius):new T.BoxGeometry(w,h,d,relief?8:1,1,relief?8:1)
  const {position:p,uv,normal}=geo.attributes
  const sizes=[w,h,d],origin=[x,y,z]
  const shift=(x*1.93+y*3.17+z*1.37)%1
  for(let i=0;i<p.count;i++){
   const a=radius?Math.floor(i*3/p.count):normal.getX(i)?0:normal.getY(i)?1:2
   let u=(a+1)%3,v=(a+2)%3
   if(sizes[v]>sizes[u])[u,v]=[v,u]
   const xyz=[p.getX(i),p.getY(i),p.getZ(i)],scale=set?.scale||1
   const s=(xyz[u]+origin[u])/scale+shift,t=(xyz[v]+origin[v])/scale+shift*.53
   uv.setXY(i,s,t)
   if(relief&&normal.getY(i)>0&&Math.abs(xyz[0])<w*.49&&Math.abs(xyz[2])<d*.49){
    const j=(Math.floor(s*512)&511)+512*(Math.floor(-t*512)&511)
    p.setY(i,xyz[1]+.0025*set.height[j])
   }
  }
  if(relief)geo.computeVertexNormals()
  return geo
 }
 return {maps,finish,panel}
}
