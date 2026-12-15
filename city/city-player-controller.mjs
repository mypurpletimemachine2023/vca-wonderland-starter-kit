export const PLAYER_TUNING = Object.freeze({
  walkSpeed: (window.parent.vca?.project.settings.rules?.walkSpeed??2.45),
  sprintSpeed: (window.parent.vca?.project.settings.rules?.sprintSpeed??6.65),
  acceleration: (window.parent.vca?.project.settings.rules?.acceleration??15),
  deceleration: (window.parent.vca?.project.settings.rules?.deceleration??24),
  turnRate: (window.parent.vca?.project.settings.rules?.turnRate??12),
  collisionRadius: .48,
  worldLimit: 57
});

const BASELINE = {...PLAYER_TUNING, walkSpeed:7, sprintSpeed:10.5, acceleration:26, deceleration:36};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function separateFromBlockers(state, blockers, radius) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const blocker of blockers) {
      const minimum = blocker.radius + radius;
      let dx = state.x - blocker.x;
      let dz = state.z - blocker.z;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq >= minimum * minimum) continue;
      const distance = Math.sqrt(distanceSq) || 1;
      if (distanceSq < 1e-8) { dx = 1; dz = 0; }
      state.x = blocker.x + dx / distance * (minimum + .002);
      state.z = blocker.z + dz / distance * (minimum + .002);
      moved = true;
    }
    if (!moved) break;
  }
}

function sweepAgainstBlockers(state, moveX, moveZ, blockers, radius, skin) {
  let remainingX = moveX;
  let remainingZ = moveZ;
  for (let pass = 0; pass < 4; pass++) {
    const moveSq = remainingX * remainingX + remainingZ * remainingZ;
    if (moveSq < 1e-9) break;
    let nearest = 1;
    let hit = null;
    for (const blocker of blockers) {
      const combined = blocker.radius + radius;
      const fromX = state.x - blocker.x;
      const fromZ = state.z - blocker.z;
      const c = fromX * fromX + fromZ * fromZ - combined * combined;
      const b = 2 * (fromX * remainingX + fromZ * remainingZ);
      if (c <= 0 || b >= -1e-8) continue;
      const discriminant = b * b - 4 * moveSq * c;
      if (discriminant < 0) continue;
      const t = (-b - Math.sqrt(discriminant)) / (2 * moveSq);
      if (t >= 0 && t < nearest) { nearest = t; hit = blocker; }
    }
    if (!hit) {
      state.x += remainingX;
      state.z += remainingZ;
      break;
    }

    const moveLength = Math.sqrt(moveSq);
    const safeT = Math.max(0, nearest - skin / Math.max(skin, moveLength));
    state.x += remainingX * safeT;
    state.z += remainingZ * safeT;
    remainingX *= 1 - safeT;
    remainingZ *= 1 - safeT;

    let normalX = state.x - hit.x;
    let normalZ = state.z - hit.z;
    const normalLength = Math.hypot(normalX, normalZ) || 1;
    normalX /= normalLength;
    normalZ /= normalLength;

    const intoMotion = remainingX * normalX + remainingZ * normalZ;
    if (intoMotion < 0) {
      remainingX -= intoMotion * normalX;
      remainingZ -= intoMotion * normalZ;
    }
    const intoVelocity = state.vx * normalX + state.vz * normalZ;
    if (intoVelocity < 0) {
      state.vx -= intoVelocity * normalX;
      state.vz -= intoVelocity * normalZ;
    }
    state.x += normalX * skin;
    state.z += normalZ * skin;
  }
}

export function createPlayerControllerState(x, z, angle = Math.PI) {
  return { x, z, angle, vx: 0, vz: 0, speed: 0, animation: 'idle', sprinting: false, y: 0, localForward:0, localSide:0, reversing:false };
}

export function updatePlayerController(state, intent, cameraYaw, blockers, deltaSeconds, legacy=false) {
  if (!(deltaSeconds>0)) return state;
  if(legacy) return integrate(state,intent,cameraYaw,blockers,deltaSeconds,BASELINE);
  // Equal microsteps give reversals the same braking distance at 30/60/120 Hz.
  const span=Math.min(.12,deltaSeconds);
  const count=Math.ceil(span*120);
  for(let i=0;i<count;i++)integrate(state,intent,cameraYaw,blockers,span/count,PLAYER_TUNING);
  return state;
}

function integrate(state,intent,cameraYaw,blockers,deltaSeconds,tuning) {
  const legacy=tuning===BASELINE;
  const dt = clamp(deltaSeconds, 0, .05);
  const forward = Number(intent.forward || 0);
  const strafe = Number(intent.strafe || 0);
  let inputLength = Math.hypot(forward, strafe);
  let inputForward = forward;
  let inputStrafe = strafe;
  if (!legacy && inputLength < .08) inputLength=0;
  if (inputLength > 1) {
    inputForward /= inputLength;
    inputStrafe /= inputLength;
    inputLength = 1;
  }

  let directionX = 0;
  let directionZ = 0;
  if (inputLength > 1e-4) {
    const sine = Math.sin(cameraYaw);
    const cosine = Math.cos(cameraYaw);
    directionX = sine * inputForward - cosine * inputStrafe;
    directionZ = cosine * inputForward + sine * inputStrafe;
    const directionLength = Math.hypot(directionX, directionZ) || 1;
    directionX /= directionLength;
    directionZ /= directionLength;
  }

  const sprinting = Boolean(intent.sprint) && inputLength > 1e-4;
  const currentSpeed = Math.hypot(state.vx, state.vz);
  const targetSpeed = inputLength > 1e-4
    ? (sprinting ? tuning.sprintSpeed : tuning.walkSpeed) * (legacy?1:inputLength)
    : 0;
  const targetX = directionX * targetSpeed;
  const targetZ = directionZ * targetSpeed;
  let changeX = targetX - state.vx;
  let changeZ = targetZ - state.vz;
  const changeLength = Math.hypot(changeX, changeZ);
  const reverse=!legacy && directionX*state.vx + directionZ*state.vz < -.2;
  const rate = reverse ? tuning.deceleration*1.25 : targetSpeed < currentSpeed ? tuning.deceleration : tuning.acceleration;
  const maxChange = rate * dt;
  if (changeLength > maxChange && changeLength > 0) {
    changeX *= maxChange / changeLength;
    changeZ *= maxChange / changeLength;
  }
  state.vx += changeX;
  state.vz += changeZ;

  separateFromBlockers(state, blockers, PLAYER_TUNING.collisionRadius);
  const prevX=state.x,prevZ=state.z;
  sweepAgainstBlockers(
    state,
    state.vx * dt,
    state.vz * dt,
    blockers,
    PLAYER_TUNING.collisionRadius,
    // Smaller than the first 120 Hz movement increment. A large buffer
    // here lets a held key oscillate between retreat and approach forever.
    legacy ? .002 : .00001
  );

  const limit = PLAYER_TUNING.worldLimit - PLAYER_TUNING.collisionRadius;
  const clampedX = clamp(state.x, -limit, limit);
  const clampedZ = clamp(state.z, intent.minZ??-limit, limit);
  if (clampedX !== state.x) state.vx = 0;
  if (clampedZ !== state.z) state.vz = 0;
  state.x = clampedX;
  state.z = clampedZ;

  if (inputLength > 1e-4) {
    const wanted = !legacy && state.hasStrafes && Math.abs(inputForward)<.08 && Math.abs(inputStrafe)>.08
      ? cameraYaw : Math.atan2(directionX, directionZ);
    let turn = (wanted - state.angle + Math.PI) % (Math.PI * 2);
    if (turn < 0) turn += Math.PI * 2;
    turn -= Math.PI;
    state.angle += clamp(turn, -PLAYER_TUNING.turnRate * dt, PLAYER_TUNING.turnRate * dt);
  }

  if(!legacy){
    if(intent.groundAt){
      const floor=intent.groundAt(state.x,state.z);
      const before=intent.groundAt(prevX,prevZ);
      if(!Number.isFinite(floor) || (Number.isFinite(before) && Math.abs(floor-before)>.32)){
        state.x=prevX; state.z=prevZ; state.vx=state.vz=0;
      } else {
        state.y+=(floor-state.y)*(1-Math.exp(-32*dt));
      }
    }
    // Only locomote from displacement after the collision sweep. Wall pressure is idle.
    const vx=(state.x-prevX)/dt, vz=(state.z-prevZ)/dt;
    const sin=Math.sin(state.angle),cos=Math.cos(state.angle);
    state.speed=Math.hypot(vx,vz);
    state.localForward=sin*vx+cos*vz;
    state.localSide=-cos*vx+sin*vz;
    state.reversing=reverse||state.localForward<-.25;
    state.sprinting=sprinting && state.speed>tuning.walkSpeed+.25;
    const threshold=state.animation==='idle' ? .22 : .09;
    state.animation=state.speed<threshold ? 'idle' : !targetSpeed || reverse ? 'stop' :
      state.speed>tuning.walkSpeed+.65 ? 'run':'walk';
    return state;
  }
  state.speed = Math.hypot(state.vx, state.vz);
  state.sprinting = sprinting;
  state.animation = state.speed < .3 ? 'idle' : sprinting ? 'run' : 'walk';
  return state;
}
