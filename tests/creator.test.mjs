import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fresh,parse,migrate,validate,command} from '../creator/project.mjs'
import {definitions,sculpt} from '../creator/geometry.mjs'
import {inspectGLB} from '../creator/local.mjs'

test('Creator schema rejects incompatible projects, non-finite settings and oversized files',()=>{
 const original=fresh()
 const bad=[
  {...original,version:3},{...original,build:'other'},
  {...original,settings:{moon:Infinity}},
  {...original,settings:{drive:{top:-1}}},
  {...original,settings:{near:60,distance:30}},
  {...original,objects:{bad:{position:[0,1]}}},
 ]
 for(const value of bad)assert.throws(()=>migrate(value))
 assert.throws(()=>parse('{"__proto__":{}}'))
 assert.throws(()=>parse(' '.repeat(1048577)))
 assert.deepEqual(parse(JSON.stringify(original)),original)
})
test('Editor validates every procedural shape and cloned terrain edits',()=>{
 const scene=fresh()
 for(const [kind,def] of Object.entries(definitions)){
  scene.objects['custom/'+kind]={position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],visible:true,
   solid:true,added:'shape',kind,name:def.name,params:structuredClone(def.defaults)}
 }
 const terrain=scene.objects['custom/terrain']
 terrain.params=sculpt(terrain.params,0,0,'raise',2,.3)
 validate(scene)
 assert.deepEqual(parse(JSON.stringify(scene)),scene)
 const before=JSON.stringify(scene)
 assert.throws(()=>command(scene,[{op:'remove',id:'custom/terrain'},{op:'bad'}]))
 assert.equal(JSON.stringify(scene),before)
 terrain.params.heights[1681]=1
 assert.throws(()=>validate(scene))
})
test('Local model inspector accepts the sample and rejects invalid GLBs',()=>{
 const data=readFileSync(new URL('../sample/example.glb',import.meta.url))
 const bytes=Uint8Array.from(data).buffer
 const report=inspectGLB(bytes)
 assert.ok(report.triangles>0)
 assert.ok(Array.isArray(report.clips))
 assert.throws(()=>inspectGLB(bytes.slice(0,-10)))
 new DataView(bytes).setUint32(0,0)
 assert.throws(()=>inspectGLB(bytes))
})
