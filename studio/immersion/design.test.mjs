import * as T from 'three'
import assert from 'node:assert/strict'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {blank,history,species,validate} from './plan.js'
import {ranges} from './inspect.js'
import {variants} from './variants.js'
const scene=new T.Scene(),roof=[]
function finish(color,name){
 const mat=new T.MeshStandardMaterial({color});mat.name=name;return mat
}
const boxes=[0,1,2].map(n=>{
 const g=new T.BoxGeometry(1,1,1).translate(n*2,0,0)
 g.userData={id:'panel-'+n,family:n<2?'coffee':''}
 return g
})
const batch=new T.Mesh(mergeGeometries(boxes.map(g=>g.toNonIndexed())),finish('white','oak'))
batch.userData.ranges=ranges(boxes)
scene.add(batch);roof.push(batch)
const plants=species.map(name=>{
 const o=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2)
 o.name=name;scene.add(o)
 o.setMatrixAt(0,new T.Matrix4().makeTranslation(2,0,3))
 return o
})
const catalog=variants(scene,finish,new Map([['oak',{scale:1}],['basalt',{scale:2}]]),roof)
const edits=history(catalog)
const plan=blank()
plan.surfaces['panel-0']={finish:'basalt',color:'#ba6031'}
plan.offsets.coffee=[.2,-.15]
plan.plants={'new-1':{kind:'Correa',x:-6.6,z:1},'Dianella-0':null,'Correa-1':'Westringia'}
const p=batch.geometry.attributes.position,base=p.array.slice()
const original=plants.map(o=>o.instanceMatrix.array.slice())
edits.push(JSON.parse(JSON.stringify(plan)))
catalog.render(edits.current)
assert.equal(roof.length,2)
assert.equal(roof[1].material.name,'basalt')
assert.equal(roof[1].material.color.getHexString(),'ba6031')
assert.ok(Math.abs(p.getX(36)-base[108]-.2)<1e-5)
assert.deepEqual(p.array.slice(216),base.slice(216))
assert.equal(plants[2].instanceMatrix.array[0],0)
assert.equal(scene.children.find(o=>o.userData.id==='Correa-1').name,'Westringia')
edits.undo();catalog.render(edits.current)
assert.deepEqual(base,p.array)
assert.equal(roof.length,1)
plants.forEach((o,i)=>assert.deepEqual(o.instanceMatrix.array,original[i]))
edits.redo()
assert.deepEqual(edits.current,plan)
for(const invalid of [
 {schema:'red-hill/23'},{offsets:{coffee:[10,0]}},{offsets:{coffee:[NaN,1]}},
 {plants:{'new-1':{kind:'Correa',x:0,z:2}}},{plants:{'new-1':{kind:'Invalid',x:-6,z:1}}},
 {surfaces:JSON.parse('{"__proto__":{}}')},{surfaces:{'panel-0':{finish:'oak',color:'wrong'}}},
 {surfaces:{malformed:{finish:'oak',color:'#112233'}}}
]){
 assert.throws(()=>edits.push({...plan,...invalid}))
 assert.deepEqual(edits.current,plan)
}
edits.undo();edits.push({...blank(),offsets:{coffee:[.1,0]}})
assert.equal(edits.redoable,false)
assert.deepEqual(validate(plan,catalog),plan)
console.log('PASS: component finishes, grouped movement, add/remove/swap, restoration and invalid imports')
const {allowed,layoutBounds}=await import('./path.js')
assert.equal(allowed(7.36,2.84),true)
layoutBounds({coffee:[.35,0]})
assert.equal(allowed(7.36,2.84),false)
layoutBounds({})
assert.equal(allowed(7.36,2.84),true)
