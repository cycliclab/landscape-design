import {detailNames} from './joinery.js'
import {poolSpec} from './pool.js'

// Engineering-only proxies never enter collision geometry or the numbered panel list.
export function quantities({schedule,current}){
 const rows=schedule.map(p=>{
  const [dx,dz]=current.offsets[p.family]||[0,0]
  return {...p,...current.surfaces[p.id],x:p.x+dx,z:p.z+dz}
 })
 function add(id,layer,finish,color,x,y,z,w,h,d,source='concept'){
  rows.push({id,layer,finish,color,x,y,z,w,h,d,source})
 }
 const {left:l,right:r,front:f,back:b}=poolSpec
 add('water',3,'water','#41b3bd',(l+r)/2,-.052,(f+b)/2,r-l,.008,f-b,'proxy')
 add('glass',4,'glass','#95bbc1',4.925,1.64,-2,.012,2.72,3.96,'proxy')
 for(const x of [4.95,9]){
  add('beam-'+x,1,'concrete','#9aa1a1',x,-.29,-1,.35,.36,14)
  for(let i=0;i<7;i++)add('pad-'+x+'-'+i,1,'concrete','#939696',x,-.78,-7+i*2,.85,.62,.85)
 }
 add('filter',3,'filter','#157486',2.6,-.5,-3,.61,.7,.9)
 function run(id,layer,a,b,diameter){
  const axis=a.findIndex((v,i)=>v!==b[i])
  const lengths=a.map((v,i)=>Math.abs(v-b[i])||diameter)
  add(id,layer,({2:'drain',3:'return',7:'conduit'})[layer],
   ({2:'#318acb',3:'#12bec2',7:'#fa9021'})[layer],...a.map((v,i)=>(v+b[i])/2),...lengths)
  rows.at(-1).axis=axis
 }
 run('drain',2,[3.035,-.75,-8],[3.035,-.75,10],.18)
 for(const z of [-7,0,5])run('inlet-'+z,2,[3.035,-.75,z],[3.035,0,z],.12)
 run('return',3,[2.6,-.42,-3],[2.6,-.42,7],.11)
 for(const z of [0,6])run('jet-'+z,3,[2,-.42,z],[2.6,-.42,z],.09)
 run('feed',7,[-3.4,-.26,-9],[2.75,-.26,-9],.08)
 for(const x of [-3.4,2.75]){
  run('light-'+x,7,[x,-.26,-9],[x,-.26,7],.08)
  for(const z of x<0?[-6,-1,3,7]:[-6.5,6.6])run('tap-'+x+'-'+z,7,[x,-.26,z],[x,0,z],.06)
 }
 return rows
}
export const area=p=>p.layer===5||p.id==='water'?p.w*p.d:0
export function csv(rows,layers,t){
 const head=t('Concept only,Layer,ID,Material,Colour,X m,Y m,Z m,Width m,Height m,Depth m,Top area m²,Run m,Diameter m,Component,Edge radius mm',
 '仅供概念参考,图层,编号,材质或类型,颜色,X 米,Y 米,Z 米,宽 米,高 米,深 米,铺装或水面投影 ㎡,管长 米,管径 米,构件,圆角半径 毫米')
 const source={concept:t('Indicative','补充示意'),proxy:t('Proxy','简化示意')}
 return '\ufeff'+[head,...rows.map(p=>{
  const dims=[p.w,p.h,p.d]
  return [source[p.source]||t('Model','模型'),layers[p.layer],p.id,p.finish,p.color,
   ...[p.x,p.y,p.z,...dims].map( (v,i)=>p.id==='water'&&i===4?'':v.toFixed(4)),area(p)?area(p).toFixed(6):'',
   dims[p.axis],p.axis==null?'':dims[(p.axis+1)%3],detailNames[p.group]?t(p.group,detailNames[p.group]):p.group||'',
   p.radius?(p.radius*1000).toFixed(2):''].join(',')
 })].join('\r\n')
}
