// Serializable overrides only. Never accept arbitrary geometry, code or asset URLs.
export const species=['Westringia','Correa','Dianella','Anigozanthos']
export const finishes=['oak','sandstone','basalt','concrete','brushed','powder','linen','ceramic','soil']
export const blank=()=>({schema:'red-hill/24',surfaces:{},offsets:{},plants:{}})
export function onSoil(x,z){
 return x>=-7.8&&x<=9.7&&z>=-10.45&&z<=11.05&&(
  x<=-5.55||z<=-9.05||z>=9.58&&(x<.62||x>3.85)||x>5.5&&z>=7.1)
}
export function within(key,x,z){
 if(key==='coffee')return x>=-.3&&x<=.55&&z>=-.7&&z<=.22
 if(key==='sofa')return x>=-.08&&x<=.05&&z>=-.22&&z<=.04
 const left=key.startsWith('chair-6-')
 return (left?x>=-.2&&x<=.08:x>=-.08&&x<=.18)&&Math.abs(z)<=.18
}
export function validate(plan,catalog){
 const check=v=>{if(!v)throw Error('Invalid design')}
 const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)
 check(dict(plan)&&plan.schema==='red-hill/24')
 const next=blank()
 for(const k of ['surfaces','offsets','plants'])check(dict(plan[k]))
 for(const [id,item] of Object.entries(plan.surfaces)){
  check(catalog.panels.has(id)&&dict(item)&&finishes.includes(item.finish)&&
   typeof item.color==='string'&&/^#[0-9a-f]{6}$/i.test(item.color))
  next.surfaces[id]={finish:item.finish,color:item.color}
 }
 for(const [key,value] of Object.entries(plan.offsets)){
  check(catalog.furniture.has(key)&&Array.isArray(value)&&value.length===2&&value.every(Number.isFinite)&&within(key,...value))
  next.offsets[key]=[...value]
 }
 let added=0
 for(const [id,v] of Object.entries(plan.plants)){
  if(catalog.stock.has(id)){
   check(v===null||species.includes(v))
   next.plants[id]=v
  }else{
   check(/^new-[1-9]\d{0,5}$/.test(id)&&++added<=80&&dict(v)&&species.includes(v.kind)&&
    Number.isFinite(v.x)&&Number.isFinite(v.z)&&onSoil(v.x,v.z))
   next.plants[id]={kind:v.kind,x:v.x,z:v.z}
  }
 }
 return next
}
export function history(catalog){
 let current=blank()
 const past=[],future=[]
 return {
  get current(){return current},
  get undoable(){return past.length>0},
  get redoable(){return future.length>0},
  push(input){
   const next=validate(input,catalog)
   if(JSON.stringify(next)===JSON.stringify(current))return
   past.push(current);if(past.length>60)past.shift()
   current=next;future.length=0
  },
  undo(){if(past.length){future.push(current);current=past.pop()}},
  redo(){if(future.length){past.push(current);current=future.pop()}}
 }
}
