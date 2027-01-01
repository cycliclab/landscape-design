import assert from 'node:assert/strict'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {contactMotion,bakeFloor,conditions} from './sky.js'
import {underwater,glazing,poolSurface} from './detail.js'

const patches=['','chair-6-0.3','coffee'].map(key=>{
 const g=new T.PlaneGeometry(1,1)
 g.name=key
 return g
})
const batch=mergeGeometries(patches),move=contactMotion(batch,patches)
const p=batch.attributes.position,initial=p.array.slice()
for(let i=0;i<2;i++)move({'chair-6-0.3':[.125,-.25]})
assert.equal(p.getX(4),initial[12]+.125)
assert.equal(p.getZ(4),initial[14]-.25)
assert.equal(p.getX(0),initial[0])
assert.equal(p.getX(8),initial[24])
move({})
assert.deepEqual(p.array,initial)
for(const compact of [true,false]){
 const {width:n,data}=bakeFloor([[0,1,0,.2,2,6]],compact).image
 assert.equal(n,compact?192:384)
 const light=x=>data[(n*n/2+Math.floor(n*(.5+x/24)))*4+3]
 assert(light(.25)<light(1))
 assert.equal(light(2),255)
}
const glass=new Reflector(new T.PlaneGeometry()).material
const water=new Reflector(new T.PlaneGeometry()).material
glazing(glass)
poolSurface(water)
assert.match(glass.fragmentShader,/paneColor/)
assert.match(water.fragmentShader,/vec4\(poolColor,opacity\)/)
const tile=new T.MeshStandardMaterial()
underwater(tile,water)
const shader={...T.ShaderLib.standard,uniforms:{}}
tile.onBeforeCompile(shader)
assert.match(shader.fragmentShader,/caustic/)
assert.match(shader.vertexShader,/submerged=/)
assert.equal(shader.uniforms.waveClock,water.uniforms.time)
assert.equal(shader.uniforms.beam,water.uniforms.beam)
assert.equal(conditions(22,'clear').day,0)
console.log('PASS contact movement and restoration, floor AO, reflection and submerged tile hooks')
