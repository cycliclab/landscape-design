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
 // Bent blades taper from a shaded petiole to a free tip.
 function leaf(p,a,r,h,bend,width,color,light=1){
  const mid=p.clone().add(radial(a,r*.48,h*.47+bend))
  const l=mid.clone().add(radial(a+1.571,width,0)),right=mid.clone().add(radial(a-1.571,width,0))
  const tip=p.clone().add(radial(a,r,h)),c=new T.Color(color).multiplyScalar(light)
  if(far){
   const side=radial(a+1.571,width*1.55,0)
   vertex(p.clone().sub(side),c,0);vertex(p.clone().add(side),c,0);vertex(tip,c,1)
  }else{
   vertex(p,c.clone().multiplyScalar(.46),0);vertex(right,c,.35);vertex(l,c,.35)
   vertex(l,c,.35);vertex(right,c,.35);vertex(tip,c.clone().multiplyScalar(1.26),1)
  }
 }
 if(kind==='Eucalyptus'){
  for(let j=0;j<11;j++){
   const angle=j*2.4,end=radial(angle,.7+rand()*.8,rand()*1.55-.35)
   const fork=end.clone().multiplyScalar(.55);fork.y+=.22
   stem(V(),fork,.044,.021,0x907968);stem(fork,end,.022,.009,0x81725a)
   for(let k=0;k<7;k++){
    const a=angle+k*2.4,root=fork.clone().lerp(end,k/7)
    const bud=root.clone().add(radial(a,.38+rand()*.39,.54-rand()*.79))
    if(!far)stem(root,bud,.011,.003,0x79704f)
    for(let i=0;i<28;i++){
     const p=root.clone().lerp(bud,.16+.84*i/28)
     const length=.17+rand()*.29,drop=rand()*.36,light=.65+rand()*.65
     if(far&&i%2)continue
     leaf(p,i*2.4+a,length,-drop,.09,far?.1:.052,[0x62754d,0x819060,0x405c48,0x798961][i%4],light)
    }
   }
  }
 }else if(kind==='Westringia'||kind==='Correa'){
  const pink=kind==='Correa'
  for(let j=0;j<19;j++){
   const a=j*2.4,tip=radial(a,.14+rand()*.46,.42+rand()*.54)
   stem(V(),tip,.016,.003,0x6a5536)
   for(let i=0;i<23;i++){
    const p=tip.clone().multiplyScalar(.24+.76*i/23)
    const len=.11+rand()*.12
    if(far&&i%2)continue
    leaf(p,a+2.4*i,len,.07,.04,pink?.067:.038,pink?0x63743f:0x859679,.45+i*.042)
   }
   if(pink&&j%3===0)stem(tip,tip.clone().add(radial(a,.04,-.11)),.016,.029,0xcf6346)
  }
 }else{
  const paw=kind==='Anigozanthos'
  for(let i=0;i<45;i++){
   const h=.37+rand()*.45,r=.1+rand()*.45
   if(far&&i%2)continue
   leaf(V(),i*2.4,r,h-r*.85,.22,.034,paw?0x8d923b:0x507669,.6+i*.017)
  }
  for(let j=0;j<4;j++){
   const a=j*2.4,p=radial(a,.29,.71+rand()*.41)
   stem(V(),p,.009,.005,0x88833a)
   for(let i=0;i<6;i++){
    const q=p.clone().multiplyScalar(.8+i*.04)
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
   vec3 root=(instanceMatrix*vec4(position,1.)).xyz;
   transformed.x+=flex*.025*airflow*sin(1.63*breeze*(.65+.35*airflow)+root.z*.91+root.x*.42);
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
   rows[i%4].push([x+d*Math.cos(a),-.16,z+d*Math.sin(a),(.6+.52*rand())*(i%4<2?1.24:.85),a])
  }
 }
 ;['Westringia','Correa','Dianella','Anigozanthos'].forEach((name,i)=>patch(name,rows[i]))
 return {beds,update(sec,cam,strength=1){
  wind.value=sec===0?0:strength
  time.value=sec
  const d=cam.position.length()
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
