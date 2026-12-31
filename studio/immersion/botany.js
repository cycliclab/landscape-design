import * as T from 'three'
const V=(...a)=>new T.Vector3(...a)
const radial=(a,r,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r)
const up=V(0,1,0)
const TAU=2*Math.PI
// Each detail level samples the same skeleton, down to individual stems.
function specimen(kind,far){
 let seed=107
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const pos=[],rgb=[],flex=[]
 function vertex(p,c,w){
  pos.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);flex.push(w)
 }
 function stem(p,q,r,s,color){
  const n=far?3:5,d=q.clone().sub(p).normalize()
  const u=d.clone().cross(Math.abs(d.y)>.98?V(1,0,0):up).normalize(),v=d.clone().cross(u)
  const c=new T.Color(color)
  for(let i=0;i<n;i++){
   const off=j=>u.clone().multiplyScalar(Math.cos(TAU*j/n)).addScaledVector(v,Math.sin(TAU*j/n))
   const a=off(i),b=off(i+1)
   for(const [point,axis,k] of [[p,a,r],[p,b,r],[q,a,s],[q,a,s],[p,b,r],[q,b,s]])
    vertex(point.clone().addScaledVector(axis,k),c,0)
  }
 }
 // A twisted, folded blade shades differently on either side of its midrib.
 function leaf(p,a,r,h,bend,width,color,light=1){
  const c=new T.Color(color).multiplyScalar(light)
  const tip=p.clone().add(radial(a,r,h))
  const roll=.72*Math.sin(3*a+p.y*5),turn=.16*Math.cos(a*7+p.x*3)
  if(far){
   if(kind==='Eucalyptus'){
    const mid=p.clone().add(radial(a+turn,r*.45,h*.45+bend))
    const span=radial(a+Math.PI/2,width*Math.cos(roll),width*Math.sin(roll))
    const left=mid.clone().sub(span),right=mid.clone().add(span)
    vertex(p,c,0);vertex(left,c,.36);vertex(right,c,.36)
    vertex(left,c,.36);vertex(tip,c,1);vertex(right,c,.36)
    return
   }
   const side=radial(a+1.571,width*1.28,0)
   vertex(p.clone().sub(side),c,0);vertex(p.clone().add(side),c,0);vertex(tip,c,1)
   return
  }
  const mid=p.clone().add(radial(a+turn,r*.45,h*.45+bend))
  const span=radial(a+Math.PI/2,width*Math.cos(roll),width*Math.sin(roll))
  const l=mid.clone().sub(span),right=mid.clone().add(span)
  mid.y+=width*.36
  const deep=c.clone().multiplyScalar(.46),sun=c.clone().multiplyScalar(1.28)
  for(const [u,v] of [[l,mid],[mid,right]]){
   vertex(p,deep,0);vertex(u,c,.36);vertex(v,c,.36)
   vertex(u,c,.36);vertex(tip,sun,1);vertex(v,c,.36)
  }
 }
 if(kind==='Eucalyptus'){
  for(let j=0;j<10;j++){
   const angle=j*2.4+rand()*.42,end=radial(angle,.62+rand()*.82,rand()*1.49-.32)
   const fork=end.clone().multiplyScalar(.51).add(radial(angle+1.5,.12,.2))
   stem(V(),fork,.04,.019,0x937964);stem(fork,end,.019,.008,0x786645)
   for(let k=0;k<7;k++){
    const a=angle+k*2.4,root=fork.clone().lerp(end,k/6)
    const bud=root.clone().add(radial(a,.34+rand()*.36,.52-rand()*.85))
    stem(root,bud,.01,.002,0x79704f)
    const tone=[0x647859,0x889968,0x466657,0x758a67,0x536d4c][(j+k)%5]
    for(let i=0;i<19;i++){
     const p=root.clone().lerp(bud,.06+.94*i/18)
     const length=.095+rand()*.19,drop=.095+rand()*.32
     const light=(.7+rand()*.5)*(.85+i*.017)
     const direction=a+(i%2?1:-1)*(.47+rand()*1.48)
     if(far&&i%2)continue
     leaf(p,direction,length,-drop,.05,far?.073:.036,tone,light)
    }
   }
  }
 }else if(kind==='Westringia'||kind==='Correa'){
  const pink=kind==='Correa'
  for(let j=0;j<16;j++){
   const a=j*2.4+rand()*.29,r=.12+rand()*.45
   const tip=radial(a,r,.93-r*.62+rand()*.22)
   const elbow=radial(a+.3,r*.61,tip.y*.47)
   stem(V(),elbow,.014,.008,0x70573e);stem(elbow,tip,.008,.002,0x786c43)
   for(let i=0;i<20;i++){
    const t=.21+.79*i/19
    const p=t<.47?elbow.clone().multiplyScalar(t/.47):elbow.clone().lerp(tip,(t-.47)/.53)
    const len=(pink?.088:.064)+rand()*.076
    if(far&&i%2)continue
    leaf(p,a+(pink?3.04:2.095)*i,len,.044,.022,pink?.051:.019,
     pink?[0x5c713a,0x738946,0x465e39][j%3]:[0x859b86,0x657f70,0x95a37b][j%3],.55+i*.041)
   }
   if(pink&&j%3===0){
    const bell=tip.clone().add(radial(a,.035,-.094))
    stem(tip,bell,.013,.024,0xc85a42)
    if(!far)for(let k=0;k<4;k++)leaf(bell,k*1.571,.026,-.022,.005,.015,0xeaa373)
   }else if(!pink&&!far&&j%2===0){
    for(let k=0;k<5;k++)leaf(tip,a+k*1.257,.027,.018,.007,.011,0xf1e9e3)
   }
  }
 }else{
  const paw=kind==='Anigozanthos'
  for(let i=0;i<45;i++){
   const h=.36+rand()*.45,r=.09+rand()*.45
   if(far&&i%2)continue
   leaf(radial(i*2.4,.042,0),i*2.4,r,h-r*.85,.17,.026,paw?0x8d923b:0x507669,.6+i*.017)
  }
  for(let j=0;j<4;j++){
   const a=j*2.4,p=radial(a,.29,.71+rand()*.41)
   stem(V(),p,.009,.005,0x88833a)
   for(let i=0;i<6;i++){
    const q=p.clone().multiplyScalar(.75+i*.05)
    const tip=q.clone().add(radial(i*2.4,.07,paw?.09:.03))
    stem(q,tip,.009,.016,paw?0xc7491b:0x6465aa)
    if(!far)for(let k=0;k<4;k++)leaf(tip,1.57*k,.032,.024,.007,.015,paw?0xffad32:0x999aea)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,values,size] of [['position',pos,3],['color',rgb,3],['flex',flex,1]])
  g.setAttribute(key,new T.Float32BufferAttribute(values,size))
 g.computeVertexNormals()
 return g
}
export function planting(scene,crowns){
 const time={value:0},wind={value:1},beds=[]
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 material.onBeforeCompile=shader=>{
  shader.uniforms.breeze=time;shader.uniforms.airflow=wind
  shader.vertexShader='uniform float breeze, airflow; attribute float flex;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float phase=root.x*.48+root.z*.79;
   float gust=sin(breeze*1.54+phase)+.32*sin(breeze*3.4+phase*.52);
   float ripple=sin(breeze*4.2+phase+dot(position,vec3(2.,3.,1.)));
   vec3 sway=vec3(.82,.05,.43)*(.032*gust*length(position)+.013*flex*ripple);
   transformed+=sway*mat3(instanceMatrix)*airflow;
  `)
 }
 function patch(name,rows){
  const near=specimen(name,false),far=specimen(name,true)
  const mesh=new T.InstancedMesh(near,material,rows.length)
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
  rows.forEach(([x,y,z,s,a],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(a).scale(V(s,s,s)).setPosition(x,y,z)))
  mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.5
  scene.add(mesh);beds.push({mesh,near,far})
 }
 patch('Eucalyptus',crowns)
 let seed=391
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const rows=[[],[],[],[]]
 for(const [x,z,r,n] of islands){
  for(let i=0;i<n;i++){
   const a=i*2.4,d=r*Math.sqrt(i/n)
   rows[i%4].push([x+d*Math.cos(a),-.16,z+d*Math.sin(a),(.6+.52*rand())*(i%4<2?1.24:.85),a+Math.sin(i*71+x)])
  }
 }
 ;['Westringia','Correa','Dianella','Anigozanthos'].forEach((name,i)=>patch(name,rows[i]))
 return {beds,update(sec,cam,strength=1){
  wind.value=sec===0?0:strength
  time.value=sec
  const d=cam.isOrthographicCamera?(cam.top-cam.bottom)/(cam.zoom*2*Math.tan(31*Math.PI/360)):cam.position.length()
  for(const {mesh,near,far} of beds){
   if(d>28)mesh.geometry=far
   if(d<24)mesh.geometry=near
  }
 }}
}
// Offset islands keep the entrance, pool coping and front sightline open.
export const islands=[[-6.55,-6,1.41,17],[-6.7,-1.7,1.46,20],[-6.68,3.4,1.4,19],
 [-6.45,7.8,1.33,14],[-3,-9.78,1.1,12],[1.65,-9.72,1.04,11],
 [-1.3,10.24,.94,10],[5.4,9.67,1.3,14],[8.35,7.94,1.18,13]]
