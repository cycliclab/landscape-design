import {BoxGeometry,Vector3} from 'three'

export function edgeRadius(layer,finish,w,h,d){
 const min=Math.min(w,h,d)
 if(min<.006||![4,8].includes(layer))return 0
 if(finish==='linen')return Math.min(.065,min*.31)
 if(finish==='oak')return Math.min(.009,min*.115)
 if(finish==='concrete')return Math.min(.008,min*.12)
 return Math.min(.004,min*.18)
}

// Keep face UV axes on each patch. Shared edge positions and normals follow
// a rounded cuboid without changing the dimensions used for picking.
export function roundedBox(w,h,d,r){
 const segments=r>.014?5:3
 const g=new BoxGeometry(w,h,d,segments,segments,segments)
 const p=g.attributes.position,n=g.attributes.normal
 const half=[w/2,h/2,d/2],core=new Vector3(),v=new Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  for(let a=0;a<3;a++){
   const x=v.getComponent(a),s=Math.sign(x)
   const level=Math.round((Math.abs(x)/half[a]*segments-1)/2)
   core.setComponent(a,s*(half[a]-r))
   v.setComponent(a,s*level)
  }
  v.normalize()
  n.setXYZ(i,v.x,v.y,v.z)
  core.addScaledVector(v,r)
  p.setXYZ(i,core.x,core.y,core.z)
 }
 return g
}
