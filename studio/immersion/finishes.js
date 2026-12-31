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
// Generate the same physical repeat for both budgets. The export always
// requests the full maps. Only the height field driving paving is retained.
const detailed=new Set(['sandstone','oak','linen','brushed'])
export function surface(name,compact=false){
 const [scale,rough,metal,gain]=recipes[name]
 const n=!compact&&detailed.has(name)?1024:512,N=n*n
 let seed=37
 for(const ch of name)seed=seed*31%2147483647+ch.charCodeAt(0)
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const [low,mid,fine,micro]=[5,22,116,n/2].map(f=>field(n,f,random))
 const height=new Float32Array(N)
 const albedo=new Uint8ClampedArray(4*N),normal=albedo.slice(),orm=albedo.slice()
 for(let i=0;i<N;i++){
  const x=i%n,y=Math.floor(i/n),u=x*tau/n,v=y*tau/n,k=i*4
  const a=low(x,y),b=mid(x,y),c=fine(x,y),grain=micro(x,y),dust=random()-.5
  let h=.27*a+.2*b+.23*c+.16*dust
  let tone=227+32*a+17*b+10*c+16*dust
  let warmth=0,matte=0
  if(name==='oak'){
   // Bow the rings and latewood fibres together along the long UV axis.
   const p=v+.026*Math.sin(2*u+v)+.066*a+.007*b
   const ring=31*p+3*Math.sin(4*p)+.4*Math.sin(u+7*p)
   const band=Math.pow(.5+.5*Math.cos(ring),6)
   const strand=Math.sin(143*p+1.3*b)*(.35+.65*Math.abs(c))
   const vessel=Math.max(0,-mid(x,y*8)-.23)
   h=.09*strand-.18*band-.56*vessel+.09*grain+.06*dust
   tone=230+16*Math.sin(7*p)+20*a-36*band-93*vessel+11*strand+9*dust
   warmth=6*band+9*b;matte=.12*vessel+.05*b
  }else if(name==='linen'){
   // Two yarns per cycle. A raised warp crosses a recessed weft.
   const warp=Math.cos(84*u+.36*b),weft=Math.cos(84*v+.32*a)
   const over=warp*weft,loops=(warp*warp+weft*weft)/2
   const lint=.12*grain+.09*dust
   h=.28*loops+.19*over+lint
   tone=211+43*loops+14*over+82*lint+10*b
   matte=.045*grain+.024*b
  }else if(name==='brushed'){
   const scratch=.42*mid(x,y*11)+.58*low(x,y*(n===1024?89:43))
   h=.46*scratch+.16*dust
   tone=228+48*scratch+14*dust;matte=-.04*scratch+.06*grain
  }else if(name==='sandstone'){
   const bedding=Math.sin(6*v+3*a+1.25*b+.6*Math.sin(u))
   const seam=Math.pow(.5+.5*bedding,9)
   const pore=Math.max(0,-c-.46*grain-.22*dust-.31)
   h=.21*a+.15*b+.12*c+.14*grain+.095*dust-.92*pore-.08*seam
   tone=231+30*a+13*b+11*c+13*grain+11*dust-14*seam-144*pore
   warmth=11*a+5*b+6*seam;matte=.14*pore+.055*grain
  }else if(name==='basalt'){
   const pits=Math.max(0,-grain-.35*c-.29)
   h+=.2*grain-.85*pits;tone+=23*grain-90*pits;matte=.14*pits
  }else if(name==='soil'){
   h+=.3*dust;tone+=85*h
  }else if(name==='powder'){
   // Fine orange peel in the coating, without large metallic streaks.
   h=.22*c+.19*grain+.12*dust;tone=236+11*grain+7*dust
   matte=.07*grain+.035*b
  }else if(name==='ceramic')tone=237+11*dust
  height[i]=h
  albedo[k]=tone+warmth;albedo[k+1]=tone;albedo[k+2]=tone-warmth
  orm[k]=255+Math.min(0,h)*107;orm[k+1]=255*(rough+matte)-87*h;orm[k+2]=255*metal
  albedo[k+3]=normal[k+3]=orm[k+3]=255
 }
 const strength=gain*n/512
 for(let i=0;i<N;i++){
  const x=i%n,y=i-x,k=i*4
  const dx=(height[y+(x+n-1)%n]-height[y+(x+1)%n])*strength
  const dy=(height[(i+n)%N]-height[(i+N-n)%N])*strength
  const l=127/Math.sqrt(1+dx*dx+dy*dy)
  normal[k]=128+l*dx;normal[k+1]=128+l*dy;normal[k+2]=128+l
 }
 return {scale,n,height,albedo,normal,orm}
}
function bake(name,compact){
 const {scale,n,height,albedo,normal,orm}=surface(name,compact)
 function map(data,role){
  const c=document.createElement('canvas');c.width=c.height=n
  c.getContext('2d').putImageData(new ImageData(data,n,n),0,0)
  const tex=new T.CanvasTexture(c)
  tex.name=name+'-'+role;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  if(role==='base')tex.colorSpace=T.SRGBColorSpace
  return tex
 }
 return {scale,n,height:name==='sandstone'?height:null,map:map(albedo,'base'),normalMap:map(normal,'normal'),orm:map(orm,'orm')}
}
export function palette(compact=false){
 const maps=new Map()
 function finish(color,name='concrete'){
  if(!maps.has(name))maps.set(name,bake(name,compact))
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
    const {n}=set,mask=n-1
    const j=(Math.floor(s*n)&mask)+n*(Math.floor(-t*n)&mask)
    p.setY(i,xyz[1]+.0025*set.height[j])
   }
  }
  if(relief)geo.computeVertexNormals()
  return geo
 }
 return {maps,finish,panel}
}
