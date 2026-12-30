import * as T from 'three'

// Separate random stream so material changes never reposition trees or furniture.
let state=720
const noise=()=> (state=state*16807%2147483647)/2147483647
function paint(size,draw){
 const c=document.createElement('canvas')
 c.width=c.height=size
 draw(c.getContext('2d'),size)
 const map=new T.CanvasTexture(c)
 map.anisotropy=4
 return map
}

export function limestone(){
 return paint(512,(ctx,n)=>{
  ctx.fillStyle='#ddd6cd';ctx.fillRect(0,0,n,n)
  // Superimpose mineral clouds at several scales, then add narrow fossil seams.
  for(let k=4;k<=512;k*=2){
   const tile=document.createElement('canvas')
   tile.width=tile.height=k
   const g=tile.getContext('2d'),im=g.createImageData(k,k)
   for(let i=0;i<k*k;i++){
    const v=120+135*noise()
    im.data.set([v,v,v,255],i*4)
   }
   g.putImageData(im,0,0)
   ctx.globalAlpha=k===512?.24:.14
   ctx.drawImage(tile,0,0,n,n)
  }
  ctx.globalAlpha=1
  for(let i=0;i<2400;i++){
   let x=noise()*n,y=noise()*n
   ctx.fillStyle=noise()<.6?'#39250f30':'#ffffee55'
   ctx.beginPath();ctx.ellipse(x,y,.4+noise()**4*4,noise()*1.15,-.17,0,7);ctx.fill()
  }
  for(let j=0;j<4;j++){
   const edge=ctx.createLinearGradient(0,0,0,6)
   edge.addColorStop(0,'#24130165');edge.addColorStop(.42,'#ffffed4a');edge.addColorStop(1,'#ffffff00')
   ctx.fillStyle=edge;ctx.fillRect(0,0,n,6)
   ctx.translate(n,0);ctx.rotate(Math.PI/2)
  }
 })
}

// Fine eucalyptus sprays on intersecting planes let daylight pass between leaves.
export function foliage(){
 return paint(512,(g,n)=>{
  function branch(x,y,angle,len,depth){
   const X=x+len*Math.cos(angle),Y=y+len*Math.sin(angle)
   g.strokeStyle='#716451';g.lineWidth=depth+1
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
   if(depth){
    for(let i=-1;i<=1;i++)branch(X,Y,angle+i*.66+noise()*.45-.225,len*.7,depth-1)
   }else for(let i=0;i<14;i++){
    const t=noise(),a=angle+(i%2?1:-1)*(.35+noise()*1.5)
    g.save();g.translate(x+(X-x)*t,y+(Y-y)*t);g.rotate(a)
    const l=18+noise()*42
    g.fillStyle='hsl('+(68+noise()*48)+' 24% '+(25+noise()*40)+'%)'
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.52,-11,l,6)
    g.quadraticCurveTo(l*.55,6,0,0);g.fill();g.restore()
   }
  }
  for(let i=0;i<6;i++)branch(n/2,n/2,i*1.047,70,3)
 })
}

export function poolSurface(water){
 water.uniforms.time={value:0}
 water.uniforms.sunlight={value:0}
 const pos='varying vec3 pointOnWater;\n'
 water.vertexShader=pos+water.vertexShader.replace('vUv =','pointOnWater=(modelMatrix*vec4(position,1.)).xyz; vUv =')
 water.fragmentShader=pos+'uniform float time, sunlight;\n'+water.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 p=pointOnWater.xz;
 vec3 eye=normalize(cameraPosition-pointOnWater);
 float a=sin(dot(p,vec2(8.,16.))+time*1.2+sin(p.x*5.));
 float b=sin(dot(p,vec2(-13.,24.))-time*1.6+cos(p.y*6.));
 float c=cos(dot(p,vec2(31.,-9.))+time*2.+a);
 vec2 slope=vec2(a-b+c,a+b*.6-c*.3);
 vec3 norm=normalize(vec3(slope.x*.024,1.,slope.y*.026));
 float fresnel=pow(1.-clamp(dot(eye,norm),0.,1.),3.);
 vec2 uv=clamp(vUv.xy/vUv.w+slope*vec2(.0019,.004),.001,.999);
 vec3 sky=texture2D(tDiffuse,uv).rgb;
 float edge=min(2.25-abs(p.x+.25),5.-abs(p.y-3.));
 vec2 tile=abs(fract(p*6.+slope*.07)-.5);
 float grout=smoothstep(.45,.5,max(tile.x,tile.y));
 float caustic=pow(max(0.,1.-abs(a+b+c*.4)),5.);
 vec3 bed=mix(vec3(.006,.065,.078),vec3(.018,.29,.31),sunlight);
 bed*= (.6+.4*smoothstep(0.,.52,edge))*(1.+.28*caustic-.14*grout);
 float shelf=smoothstep(6.58,6.63,p.y+slope.y*.014);
 float stair=(1.-smoothstep(-1.,-.95,p.x))*smoothstep(5.31,5.35,p.y);
 bed+=vec3(.025,.085,.09)*max(shelf,stair);
 float lamps=exp(-3.5*length(vec2(2.-p.x,mod(p.y+1.25,2.5)-1.25)))*step(-.9,p.y)*step(p.y,5.9);
 vec3 poolColor=mix(bed,sky*vec3(.78,.91,.96),.18+.76*fresnel)+vec3(.27,.72,.74)*lamps*(1.-sunlight);
 float opacity=mix(.68,.26,max(shelf,stair))+.2*fresnel;
 `).replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(poolColor,opacity)')
}
