// Two posts frame the open bay. Keep the chair backs and shelving clear.
export const planterZ=[-6.6,2.82,5.35]
export function allowed(x,z){
 if(x>=5.2)return x<8.26&&z>-5.57&&z<4.5&&
   !(x>5.52&&z>-3.28&&z<1.29)&&
   Math.hypot(x-7.97,z-3.96)>.61&&Math.hypot(x-7.95,z+5.05)>.59
 if(x>=4.59)return z>.29&&z<1.71
 return x>-3.85&&!(x>3.58&&z>5.91)&&z>-7.35&&z<8.6&&
  !(Math.abs(x)<2.19&&z> -2.2&&z<7.19)&&!(Math.abs(x)<2.75&&z< -2.65)&&
  !(x>3.47&&planterZ.some(p=>Math.abs(p-z)<.5))&&
  ![-6,-1,3,7].some(p=>Math.hypot(x+3.4,z-p)<.29)&&
  ![-6.5,6.6].some(p=>Math.hypot(x-2.75,z-p)<.29)

}

// Visibility graph around the pool, seating and narrow strips beside the lights.
const corners=[{x:4.36,z:1},{x:5.36,z:1},{x:5.36,z:1.58},{x:5.36,z:-3.56}]
for(const x of [-2.31,2.31])for(const z of [-2.39,7.37])corners.push({x,z})
for(const x of [-2.97,3.15])for(const z of [-6.99,-2.41,3,7.65])corners.push({x,z})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function clear(a,b){
 const count=Math.ceil(distance(a,b)/.025)
 for(let i=1;i<=count;i++){
  const t=i/count
  if(!allowed(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false
 }
 return true
}
export function route(start,end){
 if(!allowed(end.x,end.z))return []
 if(clear(start,end))return [end]
 const nodes=[start,...corners,end]
 const costs=nodes.map(()=>Infinity),prev=[],done=new Set()
 costs[0]=0
 for(;;){
  let i=-1
  for(let j=0;j<nodes.length;j++){
   if(!done.has(j)&&costs[j]<(i<0?Infinity:costs[i]))i=j
  }
  if(i<0)return []
  if(i===nodes.length-1){
   const path=[]
   for(;i>0;i=prev[i])path.unshift(nodes[i])
   return path
  }
  done.add(i)
  for(let j=1;j<nodes.length;j++){
   if(done.has(j))continue
   const next=costs[i]+distance(nodes[i],nodes[j])
   if(next<costs[j]&&clear(nodes[i],nodes[j])){
    costs[j]=next
    prev[j]=i
   }
  }
 }
}
