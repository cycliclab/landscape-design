import * as T from 'three'
const {clamp,smoothstep}=T.MathUtils

// A design clock, not a site-specific astronomical simulation.
export function conditions(hour,weather){
 const arc=(hour-6)*Math.PI/12,alt=Math.sin(arc)
 const day=smoothstep(alt,-.13,.44),sunset=Math.exp(-((alt-.08)**2)/.043)
 const cloud=({clear:0,cloud:.88,mist:.65,rain:.34})[weather]
 const sun=new T.Vector3(Math.cos(arc)-.55,Math.max(.15,alt*1.36),.73).normalize()
 const lamps=1-smoothstep(alt,-.06,.38)
 return {day,lamps,sunset,cloud,sun,wet:weather==='rain',mist:weather==='mist'}
}

// Generate a linear, high-dynamic-range sky for indirect illumination only.
// The horizon and bright lobes are never drawn behind the model.
export function skyProbe(overcast){
 const w=256,h=128,pixels=new Uint16Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const lon=((x+.5)/w-.5)*2*Math.PI,lat=((y+.5)/h-.5)*Math.PI
  const z=Math.sin(lat),f=Math.cos(lat)
  const haze=Math.exp(-Math.abs(z)*5)
  const disc=Math.pow(Math.max(0,f*Math.cos(lon)*.78+z*.6258),180)
  const dome=z<0?[.15,.13,.1]:[.29,.51,.91]
  const i=4*(y*w+x)
  for(let k=0;k<3;k++){
   const sky=dome[k]*(1-haze)+haze*[1.07,.97,.82][k]+disc*[14,11,8][k]
   pixels[i+k]=T.DataUtils.toHalfFloat(overcast?(.34+.32*z+.27*haze+disc*.95):sky)
  }
  pixels[i+3]=T.DataUtils.toHalfFloat(1)
 }
 const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
 tex.mapping=T.EquirectangularReflectionMapping
 tex.colorSpace=T.LinearSRGBColorSpace;tex.needsUpdate=true
 return tex
}

// Bake a footprint light map once from the actual wall, step and cabinet
// schedule. R,G,B carry warm spill, alpha carries short-range horizon AO.
export function bakeFloor(boxes){
 const n=192,h=new Float32Array(n*n),data=new Uint8Array(n*n*4)
 const index=v=>clamp(Math.floor((v+12)*8),0,n-1)
 for(const [x,y,z,w,b,d] of boxes){
  if(y-b/2>.38||y+b/2<.03)continue
  for(let v=index(z-d/2);v<=index(z+d/2);v++)for(let u=index(x-w/2);u<=index(x+w/2);u++){
   const i=v*n+u;h[i]=Math.max(h[i],y+b/2)
  }
 }
 const rays=Array.from({length:12},(_,j)=>[Math.cos(j*Math.PI/6),Math.sin(j*Math.PI/6)])
 const lamps=[[-3.4,-6],[-3.4,-1],[-3.4,3],[-3.4,7],[2.75,6.6],[2.75,-6.5],[0,-4.8]]
 for(let i=0;i<n*n;i++){
  const u=i%n,v=Math.floor(i/n),x=(u+.5)/8-12,z=(v+.5)/8-12
  let occ=0,spill=.78*Math.exp(-2.4*Math.abs(x-3.15))*smoothstep(7.5-Math.abs(z+1),0,1)
  for(const [a,b] of rays){
   let horizon=0
   for(const r of [1,2,4,7,12]){
    const y=h[clamp(v+Math.round(b*r),0,n-1)*n+clamp(u+Math.round(a*r),0,n-1)]-h[i]
    horizon=Math.max(horizon,Math.min(1,y*8/r)*Math.exp(-.13*r))
   }
   occ+=horizon
  }
  for(const [a,b] of lamps)spill+=.86*Math.exp(-1.65*((x-a)**2+(z-b)**2))
  spill=Math.min(1,spill)
  data.set([255*spill,125*spill,42*spill,255*(1-.86*occ/12)],4*i)
 }
 const map=new T.DataTexture(data,n,n)
 map.channel=1;map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}

export function groundLighting(material,geometry,map){
 const p=geometry.attributes.position,uv=new Float32Array(p.count*2)
 for(let j=0;j<p.count;j++){
  uv[2*j]=.5+p.getX(j)/24;uv[2*j+1]=.5+p.getZ(j)/24
 }
 geometry.setAttribute('uv1',new T.BufferAttribute(uv,2))
 material.lightMap=map
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
    #include <aomap_fragment>
    float horizonAO=texture2D(lightMap,vLightMapUv).a;
    reflectedLight.indirectDiffuse*=horizonAO;
    reflectedLight.indirectSpecular*=horizonAO;
  `)
 }
}
