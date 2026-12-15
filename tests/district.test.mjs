import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {createStructures} from '../game/structures.mjs'
import {separatePatrol} from '../game/cheshire-police.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('Three distribution matches pinned bytes',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../vendor.lock.json',import.meta.url)))
 for(const [file,hash] of Object.entries(manifest))assert.equal(createHash('sha256').update(readFileSync(new URL('../'+file,import.meta.url))).digest('hex'),hash,file)
})
for (const reducedMotion of [false,true]) test('Jail Lane opens on a drive and resets cleanly, reduced motion '+reducedMotion,()=>{
 const blockers=[],v={x:-35,y:0,z:-48,vx:0,vz:10}
 const district=createStructures({T,scene:new T.Scene(),vehicle:v,blockers,reducedMotion,touchLayout:true})
 for(let pass=0;pass<3;pass++){
  assert.equal(blockers.length,21)
  const seen=new Set()
  for(let tick=0;tick<190;tick++){
   v.z=-48+tick/6;v.vz=10
   district.update(1/60,true)
   const snap=district.snapshot()
   seen.add(snap.states.jail)
   assert.ok(snap.debris<=snap.capacity)
  }
  assert.deepEqual([...seen],['intact','cracked','broken'])
  assert.ok(district.passedJail)
  assert.equal(district.brokenCount,3)
  assert.equal(blockers.length,6)
  v.z=-48;district.reset()
  assert.equal(district.snapshot().debris,0)
 }
})
test('pursuit recovers from overlap and only bursts once per impact',()=>{
 const sprite=()=>({mesh:{position:new T.Vector3()}})
 const u={cruiser:sprite(),officer:sprite(),smile:sprite(),path:[],flight:{},side:1}
 const v={x:0,z:0,y:0,vx:8,vz:0}
 let n=0
 for(let i=0;i<60;i++){
  separatePatrol(u,v,[u],1/60,0,()=>n++,false)
  assert.ok(u.cruiser.mesh.position.length()>=4.099)
 }
 assert.equal(n,1);assert.equal(u.flight.spin,0)
 assert.ok(u.cruiser.mesh.position.length()>8)
})

