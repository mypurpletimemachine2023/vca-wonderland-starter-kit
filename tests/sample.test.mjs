import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeDriver } from '../sample/drive.mjs';

const wall=(breakable=true)=>({x:0,z:8,radius:.5,object:{visible:true,userData:{breakable}}});
const drive=(driver,frames,solids=[],hit=()=>false,forward=1)=>{
  for(let i=0;i<frames;i++)driver.step(1/120,{forward,strafe:0,drift:false},solids,hit,()=>0);
};

test('A stopped courier boards, can pass through a broken wall, exits beside the car',()=>{
  const d=makeDriver(),w=wall();
  assert.equal(d.toggle([w]),true);
  let strikes=0;
  drive(d,120,[w],b=>{b.object.visible=false;strikes++;return true});
  assert.equal(strikes,1);
  assert.ok(d.active.z<5);
  assert.equal(d.toggle([]),true);
  assert.equal(d.driving,false);
  assert.ok(Math.abs(d.hero.x)>2);
});
test('Unbreakable settings and custom impact thresholds preserve collision',()=>{
  for(const b of [true,false]){
    const d=makeDriver({rules:{smash:b?25:5}});
    d.toggle([]); drive(d,240,[wall(b)],()=>assert.fail('unexpected smash'));
    assert.ok(d.active.z>9);
  }
});
test('Blocked dismount keeps the driver in the car',()=>{
  const d=makeDriver();d.toggle([]);
  assert.equal(d.toggle([{x:d.car.x,z:d.car.z,radius:8}]),false);
  assert.equal(d.driving,true);
});
test('Original beacon GLB has no external resources and is grounded',()=>{
  const glb=readFileSync(new URL('../sample/example.glb',import.meta.url));
  assert.equal(glb.readUInt32LE(8),glb.length);
  const model=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
  assert.equal(model.accessors[0].min[1],0);
  assert.equal(model.buffers[0].uri,undefined);
  assert.equal(model.nodes[0].name,'Aurora Beacon');
});
