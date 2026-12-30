import assert from 'node:assert/strict'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {survey} from './maquette.js'
import {ranges,component} from './inspect.js'
const canvas={style:{},addEventListener(){},removeEventListener(){},getRootNode(){return this}}
globalThis.innerWidth=1100
globalThis.innerHeight=720
const cam=new T.PerspectiveCamera(31,1100/720,.045,650)
const rig=survey(cam,canvas,true)
rig.resize()
rig.fit()
const {orbit}=rig
function width(){
 const right=new T.Vector3().setFromMatrixColumn(orbit.object.matrixWorld,0)
 return orbit.target.clone().add(right).project(orbit.object).x
}
const original=width()
rig.projection(true)
assert.ok(orbit.object.isOrthographicCamera)
assert.ok(Math.abs(original-width())<1e-6)
rig.zoom(.5)
assert.ok(Math.abs(2*original-width())<1e-6)
rig.projection(false)
assert.ok(Math.abs(2*original-width())<1e-6)
rig.projection(true)
for(const [view,axis] of [['plan','y'],['side','x'],['front','z'],['back','z'],['right','x']]){
 rig.fit(view)
 if(view!=='plan')for(const y of [-1.6,9.8]){
  assert.ok(Math.abs(new T.Vector3(1,y,0).project(orbit.object).y)<.71)
 }
 assert.ok(Math.abs(orbit.object.getWorldDirection(new T.Vector3())[axis])>.99999)
}
const boxes=[0,1].map(x=>new T.BoxGeometry(1,1,1).translate(2*x,0,0))
const mesh=new T.Mesh(mergeGeometries(boxes.map(g=>g.toNonIndexed())))
mesh.userData.ranges=ranges(boxes)
const comp=component({object:mesh,point:new T.Vector3(),faceIndex:12})
assert.equal(comp.box.min.x,1.5)
const p=mesh.geometry.attributes.position.array,initial=p.slice(),undo=comp.hide()
assert.deepEqual(initial.slice(0,108),p.slice(0,108))
assert.ok(p.slice(108).every(n=>n===0))
undo()
assert.deepEqual(p,initial)
const instances=new T.InstancedMesh(boxes[0],new T.MeshBasicMaterial(),2)
instances.setMatrixAt(1,new T.Matrix4().makeTranslation(2,3,4))
const before=instances.instanceMatrix.array.slice()
const restore=component({object:instances,instanceId:1,point:new T.Vector3()}).hide()
assert.deepEqual(instances.instanceMatrix.array.slice(0,16),before.slice(0,16))
restore()
assert.deepEqual(instances.instanceMatrix.array,before)
const smooth=survey(cam,canvas,false)
smooth.resize()
smooth.fit('front',true)
smooth.fit('back')
smooth.tick(performance.now()+220)
const halfway=cam.position.clone()
smooth.stop()
smooth.tick(performance.now()+600)
assert.ok(cam.position.equals(halfway)&&Math.abs(halfway.x)>5)
console.log('PASS: projection scale, elevations, local batch and instance restore, interruptible motion')
