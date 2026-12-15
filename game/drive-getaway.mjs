import { PLAYGROUND_TUNING as TUNING } from './handling.mjs?v=keyhole-20261208c';

export const GETAWAY_START = Object.freeze({ x: -35, z: -49, angle: 0 });

function turn(x, z, name) {
  return Object.freeze({ x, z, name });
}

// The highway winds through the existing three-by-three street grid. Every
// checkpoint is ordered, including repeated intersections approached from a new arm.
export const HIGHWAY_ROUTE = Object.freeze([
  turn(-35, 35, 'Join the highway · straight through the market'),
  turn(35, 35, 'Porcelain Mile · follow the bend'),
  turn(35, 0, 'Watchtower crossing · turn toward town'),
  turn(-35, 0, 'Market crossing · turn toward the garden'),
  turn(-35, 35, 'Garden verge · follow the gold marker'),
  turn(0, 35, 'Crown interchange · take the central avenue'),
  turn(0, 0, 'Looking Glass crossing · cross town'),
  turn(35, 0, 'Watchtower · turn up the promenade'),
  turn(35, 35, 'Take the garden flyover'),
  turn(0, 35, 'Crown interchange · take the palace exit'),
  turn(0, -35, 'Palace avenue · take the outer highway'),
  turn(35, -35, 'Drift past Graham Cracker Keep'),
  turn(35, 35, 'Follow the highway past the watchtower'),
  turn(-35, 35, 'Tea Garden · take the market exit'),
  turn(-35, -35, 'Market roundabout · turn toward the exits'),
  turn(-24, -35, 'Choose your exit')
]);

const MERGE = turn(0, 0, 'Looking Glass crossing · merge');
export const LONG_ROUTE = Object.freeze([
  turn(35, -35, 'Standard exit · Croquet Boulevard'),
  turn(35, 0, 'Cross street · take the garden crescent'),
  turn(35, 35, 'Porcelain Mile · cross town'),
  turn(0, 35, 'Central avenue · turn toward the Rabbit'),
  MERGE
]);
const KEYHOLE_ROUTE = Object.freeze([MERGE]);

export function createGetawayRun() {
  return {
    active: false, complete: false, phase: 'intro', elapsed: 0,
    clockStarted: false, tart: false, corner: false, branch: null,
    routeIndex: 0, shrunken: false, carScale: 1, shrinkElapsed: 0,
    forkElapsed: null, mergeElapsed: null, splitSeconds: null,
    lastX: GETAWAY_START.x, lastZ: GETAWAY_START.z, passedAperture: false,
    brokenProps: 0, rampHits: 0, crashCount: 0
  };
}

export function startGetaway() {
  return { ...createGetawayRun(), active: true, phase: 'highway', tart: true };
}

const paths = { highway: HIGHWAY_ROUTE, boulevard: LONG_ROUTE, shortcut: KEYHOLE_ROUTE };
const bottle = turn(TUNING.drinkMe.x, TUNING.drinkMe.z, 'DRINK ME straight · standard exit around the gate');
const clearance = turn(TUNING.keyhole.clearX + 1.5, TUNING.keyhole.z, 'Hold your line through the brass keyhole');
const delivery = turn(TUNING.finish.x, TUNING.finish.z, 'Deliver the tart to White Rabbit');

export function getawayTarget(run) {
  if (!run.active || run.complete) return null;
  if (paths[run.phase]) return paths[run.phase][run.routeIndex];
  if (run.phase === 'choice') return bottle;
  if (run.phase === 'shrink') return clearance;
  if (run.phase === 'finishApproach') return delivery;
  return null;
}

function setPhase(run, phase) {
  run.phase = phase;
  run.routeIndex = 0;
}

function selectBoulevard(run) {
  const restore = run.shrunken;
  run.branch = 'croquet-boulevard';
  run.shrunken = false;
  run.carScale = 1;
  setPhase(run, 'boulevard');
  return restore ? ['restoreSize', 'boulevard'] : ['boulevard'];
}

// Calculate the upcoming turn from the ordered approach, including repeat visits.
export function approachHint(run, player) {
  const path = paths[run.phase];
  if (!path) return '';
  const at = path[run.routeIndex];
  if (!at || Math.hypot(at.x-player.x, at.z-player.z) > 24) return '';
  const before = path[run.routeIndex-1] ?? (run.phase === 'highway' ? GETAWAY_START : run.phase === 'shortcut' ? clearance : bottle);
  const after = path[run.routeIndex+1] ?? (run.phase === 'highway' ? bottle : delivery);
  if (after === bottle) return 'Center for DRINK ME · stay wide for Boulevard';
  const x = at.x-before.x, z = at.z-before.z;
  const dx = after.x-at.x, dz = after.z-at.z;
  const turn = z*dx-x*dz;
  if (x*dx+z*dz < 0) return 'Turn back at the marker for delivery';
  if (run.phase === 'shortcut') return 'Straight through to White Rabbit';
  return turn > 0 ? '← Left at the marker' : turn < 0 ? 'Right at the marker →' : 'Straight through the marker';
}

function insideAtCrossing(fromX, fromZ, to, planeX, halfWidth) {
  if (fromX >= planeX || to.x < planeX) return false;
  const fraction = (planeX - fromX) / (to.x - fromX);
  const z = fromZ + (to.z - fromZ) * fraction;
  return Math.abs(z - TUNING.keyhole.z) <= halfWidth;
}

export function tickGetaway(run, vehicle, dt, activeSeconds = dt) {
  if (!run.active || run.complete) return [];
  const { lastX, lastZ } = run;
  run.lastX = vehicle.x;
  run.lastZ = vehicle.z;
  run.clockStarted ||= Math.hypot(vehicle.x - GETAWAY_START.x, vehicle.z - GETAWAY_START.z) > .025;
  if (run.clockStarted) run.elapsed += Math.max(0, activeSeconds);

  const path = paths[run.phase];
  if (path) {
    const target = path[run.routeIndex];
    // Credit the inside line around a highway corner. Keep straight gates and the fork precise.
    const prev = path[run.routeIndex-1] ?? GETAWAY_START;
    const next = path[run.routeIndex+1];
    const bend = run.phase==='highway' && next &&
      (target.x-prev.x)*(next.z-target.z)!==(target.z-prev.z)*(next.x-target.x);
    if (Math.hypot(vehicle.x - target.x, vehicle.z - target.z) > (bend ? 9.5 : 4.5)) return [];
    if (++run.routeIndex < path.length) return ['checkpoint'];
    if (run.phase === 'highway') {
      run.forkElapsed = run.elapsed;
      run.corner = true;
      setPhase(run, 'choice');
      return ['corner'];
    }
    run.mergeElapsed = run.elapsed;
    run.splitSeconds = run.mergeElapsed - run.forkElapsed;
    setPhase(run, 'finishApproach');
    return ['teaStreet'];
  }

  const events = [];
  if (run.phase === 'choice') {
    if (insideAtCrossing(lastX, lastZ, vehicle, bottle.x, 1.15)) {
      run.shrunken = true;
      run.carScale = TUNING.drinkMe.scale;
      setPhase(run, 'shrink');
      events.push('drinkMe');
    } else if (vehicle.x >= TUNING.keyhole.x + 4) {
      return selectBoulevard(run);
    }
  }
  if (run.phase === 'shrink') {
    run.shrinkElapsed += Math.max(0, dt);
    run.passedAperture ||= insideAtCrossing(lastX, lastZ, vehicle, TUNING.keyhole.x, 1.2);
    if (vehicle.x < bottle.x - 3 || (vehicle.x > TUNING.keyhole.clearX && !run.passedAperture)) {
      return [...events, ...selectBoulevard(run)];
    }
    if (run.passedAperture && vehicle.x > TUNING.keyhole.clearX && run.shrinkElapsed >= TUNING.keyhole.shrinkHoldSeconds) {
      run.shrunken = false;
      run.carScale = 1;
      run.branch = 'keyhole';
      setPhase(run, 'shortcut');
      events.push('restoreSize');
    }
  }
  if (run.phase === 'finishApproach' && Math.hypot(vehicle.x - delivery.x, vehicle.z - delivery.z) <= 3.25) {
    run.complete = true;
    run.active = false;
    run.phase = 'complete';
    events.push('finish');
  }
  return events;
}
