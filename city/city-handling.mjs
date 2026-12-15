export const DRIVE = ({
  top: 16.5,
  reverse: 7,
  slide: 14.4,
  boosted: 22,
  kick: 20.2,
  chargeTime: .58,
  kickTime: .72,
  boostTime: 1.45,
  boostCooldown: 5.75,
  flipTime: 1.2,
  brakeThreshold: .8,
  radius: 1.45,
  throttleResponse: 5.9,
  driftResponse: 3.15,
  recoveryGrip: 4.15,
  steerLow: 1.95,
  steerHigh: 1.03,
  brakeResponse: 11.5,
  coastingResponse: 4.25,
  collisionRecovery: .35,
  wallTangentRetention: .9,
  wallRestitution: .08,
  kickResponse: 7.8,
  driftStartSpeed: 5.2,
  kickMinSpeed: 5.9,
  hoverBobAmplitude: .065,
  hoverBobFrequency: 3.1,
  driftLean: .22,
  turnLean: .09
});

Object.assign(DRIVE,window.parent.vca?.project.settings.drive);export const BOOST_VFX_TUNING = Object.freeze({
  particleCapacity: 256,
  ribbonCapacity: 72,
  boostEmissionRate: 60,
  driftEmissionRate: 18,
  hoverDustRate: 18,
  boostBurstCount: 42,
  boostRibbonBurstCount: 16,
  kickBurstCount: 18,
  impactBurstCount: 20,
  boostParticleLife: .44,
  boostSparkSize: .23,
  driftParticleLife: .34,
  hoverParticleLife: .46,
  ribbonLife: .40,
  ribbonLength: 3.05,
  ribbonWidth: .13,
  boostJetLength: 1.38,
  boostJetPulseRate: 19,
  boostJetOpacity: .64,
  boostCoreOpacity: .91,
  boostFov: 2.4,
  boostColor: '#89f7ff',
  driftColor: '#ff9eca',
  kickColor: '#ffd18c',
  glassColor: '#b3fbff',
  crateColor: '#ffd38b'
});

export const CAMERA_TUNING = Object.freeze({
  walking: Object.freeze({ distance: 6.4, targetY: 1.45, heightOffset: 1.273 }),
  driving: Object.freeze({ distance: 5.85, targetY: 1.2, heightOffset: 1.86 }),
  extraFlightHeight: .55,
  followSharpness: 7.5,
  lookAhead: 3.4,
  turnLead: .43,
  turnLeadSharpness: 5,
  keyholeApproachDistance: 1.3,
  keyholeApproachHeight: .72,
  keyholeApproachFov: 1.5,
  keyholeFramingRadius: 20,
  keepApproachDistance: .55,
  keepApproachHeight: 1.1,
  keepApproachFov: 1.6,
  keepFramingRadius: 40,
  speedFov: 5.5,
  boostFov: BOOST_VFX_TUNING.boostFov,
  fovSharpness: 3.6,
  introSeconds: 2.55,
  introDistance: 7.8,
  reducedMotionSharpness: 12
});

export const PLAYGROUND_TUNING = Object.freeze({
  tart: Object.freeze({ x: -35, z: -41, radius: 2 }),
  marketCorner: Object.freeze({ x: -35, z: -35, radius: 2.8 }),
  drinkMe: Object.freeze({ x: -5, z: -35, radius: 2.2, scale: .43 }),
  keyhole: Object.freeze({ x: -3, z: -35, clearX: 1.4, laneHalfWidth: 2.4, shrinkHoldSeconds: .4 }),
  finish: Object.freeze({ x: 0, z: 8, radius: 5.5 }),
  roundabout: Object.freeze({ x: 35, z: 0, innerRadius: 6, outerRadius: 10.5 }),
  loops: Object.freeze([
    Object.freeze({ x: 35, z: 0, name: 'CROQUET LOOP', innerRadius: 6, outerRadius: 10.5 }),
    Object.freeze({ x: -35, z: 0, name: 'MIRROR TEACUP LOOP', innerRadius: 6.1, outerRadius: 10.5 }),
    Object.freeze({ x: 0, z: 35, name: 'TULIP SPIRAL', innerRadius: 5.7, outerRadius: 9.8 }),
    Object.freeze({ x: -35, z: 35, name: 'RABBIT HOLE DOUGHNUT', innerRadius: 5.7, outerRadius: 9.8 })
  ]),
  ramps: Object.freeze([
    Object.freeze({ x: 22, z: 35, alongX: true }),
    Object.freeze({ x: 0, z: 14, alongX: false }),
    Object.freeze({ x: 35, z: -16, alongX: false }),
    Object.freeze({ x: 35, z: 15, alongX: false }),
    Object.freeze({ x: -28, z: -18, alongX: true }),
    Object.freeze({ x: -42, z: 18, alongX: true }),
    Object.freeze({ x: 0, z: 48, alongX: true }),
    Object.freeze({ x: -49, z: 0, alongX: false }),
    Object.freeze({ x: 49, z: 0, alongX: false }),
    Object.freeze({ x: 0, z: -48, alongX: true })
  ]),
  rampWidth: 8,
  rampLength: 8,
  rampRadius: 3.4,
  rampThickness: .42,
  rampAngle: .19,
  rampLift: 5.8,
  rampBoost: 1.12,
  rampCooldown: 1.35,
  collisionRestitution: .24,
  collisionSpeedLoss: .76,
  colliderRadius: 1.55
});

export function driftTick(charge, held, steering, speed, dt) {
  if (!held) return { charge: 0, kick: charge >= .94 && speed >= DRIVE.kickMinSpeed };
  const valid = speed >= DRIVE.driftStartSpeed;
  const steerBonus = Math.abs(steering) > .2 ? 1.15 : .82;
  return { charge: Math.max(0, Math.min(1, charge + (valid ? dt / DRIVE.chargeTime * steerBonus : -dt * .35))), kick: false };
}

export function drivePower(throttle, braking, slide, kick, boost) {
  if (braking || !throttle) return 0;
  if (throttle < 0) return -DRIVE.reverse;
  return Math.max(slide ? DRIVE.slide : DRIVE.top, kick ? DRIVE.kick : 0, boost ? DRIVE.boosted : 0);
}

export function driveGear(gear, throttle, speed) {
  return throttle && (throttle === gear || speed <= DRIVE.brakeThreshold) ? throttle : gear;
}

export function steerRate(speed, slide) {
  const highway = Math.max(0, Math.min(1, (speed - 3) / (DRIVE.top - 3)));
  return slide ? 2.72 - .52 * highway : DRIVE.steerLow + (DRIVE.steerHigh - DRIVE.steerLow) * highway;
}

export function slideGrip(lateralSpeed, turn) {
  return lateralSpeed * turn < -1.4 ? DRIVE.recoveryGrip : DRIVE.driftResponse;
}

// A scrape should slide along the wall; only inward velocity needs reversing.
export function recoverWallVelocity(vx,vz,nx,nz) {
  const length=Math.hypot(nx,nz);
  if(length<1e-6)return {vx,vz};
  nx/=length;nz/=length;
  const inward=vx*nx+vz*nz;
  if(inward>=0)return {vx,vz};
  return {
    vx:(vx-inward*nx)*DRIVE.wallTangentRetention-inward*nx*DRIVE.wallRestitution,
    vz:(vz-inward*nz)*DRIVE.wallTangentRetention-inward*nz*DRIVE.wallRestitution
  };
}

export function gradeRun(s){
  const prep=Number(s.crew===2)+Number(s.deer===2)+Number(s.battery===2);
  const score=prep*125+s.nightSaved*160+Math.round(s.gate)*3+(s.outcome==='win'?750:0);
  const rank=s.outcome!=='win'?'NIGHT CUT SHORT':score>=1775?'S · NORTH POLE LEGEND':score>=1450?'A · SLEIGH CAPTAIN':score>=1130?'B · TOYWORKS HERO':'C · NIGHT SHIFT SURVIVOR';
  return {score,rank,prep};
}
