import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOST_VFX_TUNING, DRIVE, drivePower, recoverWallVelocity } from '../game/handling.mjs';

test('glancing walls preserve useful tangent speed and head-on contact separates',()=>{
  const scrape=recoverWallVelocity(10,-2,0,1);
  assert.equal(scrape.vx,9);
  assert(scrape.vz>0&&scrape.vz<1);
  assert(Math.hypot(scrape.vx,scrape.vz)<Math.hypot(10,-2));
  const headOn=recoverWallVelocity(0,-12,0,2);
  assert(headOn.vz>0&&headOn.vz<2);
  assert.deepEqual(recoverWallVelocity(4,3,0,1),{vx:4,vz:3});
  assert.deepEqual(recoverWallVelocity(4,3,0,0),{vx:4,vz:3});
});

test('Shift boost and drift-release kick have distinct speed caps', () => {
  assert.equal(drivePower(1, false, false, false, false), DRIVE.top);
  assert.equal(drivePower(1, false, true, false, false), DRIVE.slide);
  assert.equal(drivePower(1, false, false, true, false), DRIVE.kick);
  assert.equal(drivePower(1, false, false, false, true), DRIVE.boosted);
  assert.equal(drivePower(1, false, false, true, true), DRIVE.boosted);
  assert.equal(drivePower(-1, false, false, true, true), -DRIVE.reverse);
  assert.equal(drivePower(1, true, false, true, true), 0);
  assert(DRIVE.boostCooldown > DRIVE.boostTime);
});

test('boost, drift, and kick VFX use separate color and emission channels', () => {
  assert.notEqual(BOOST_VFX_TUNING.boostColor, BOOST_VFX_TUNING.driftColor);
  assert.notEqual(BOOST_VFX_TUNING.boostColor, BOOST_VFX_TUNING.kickColor);
  assert(BOOST_VFX_TUNING.ribbonCapacity >= 32);
  assert(BOOST_VFX_TUNING.particleCapacity >= 128);
});

test('boost VFX reserves enough pooled budget for a layered nozzle burst and tapered ribbons', () => {
  assert(BOOST_VFX_TUNING.particleCapacity >= 256);
  assert(BOOST_VFX_TUNING.ribbonCapacity >= 72);
  assert(BOOST_VFX_TUNING.boostRibbonBurstCount >= 12);
  assert(BOOST_VFX_TUNING.boostJetLength > 1);
  assert(BOOST_VFX_TUNING.boostJetPulseRate > 10);
  assert(BOOST_VFX_TUNING.boostParticleLife < .5);
  assert(BOOST_VFX_TUNING.boostSparkSize >= .2);
  assert(BOOST_VFX_TUNING.ribbonWidth >= .1);
  assert(BOOST_VFX_TUNING.boostJetOpacity >= .6);
});
