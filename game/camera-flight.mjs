export const HOVER = Object.freeze({ levels: 10, step: 4.5, sharpness: 2.4 });
export const ORBIT = Object.freeze({ sensitivity: .006, keyboardRate: 1.8, returnDelay: 3, returnSharpness: 1.6, minDistance: 4.5, maxDistance: 12 });
import { CAMERA_TUNING } from './handling.mjs?v=alpha11';
export function createOrbit() { return { yaw: 0, pitch: .29, distance: CAMERA_TUNING.driving.distance, idle: 0, dragging: false }; }
export function dragOrbit(state, dx, dy) {
  state.yaw = Math.atan2(Math.sin(state.yaw - dx * ORBIT.sensitivity), Math.cos(state.yaw - dx * ORBIT.sensitivity));
  state.pitch = Math.max(.08, Math.min(.95, state.pitch + dy * .004));
  state.idle = 0;
}
export function tickOrbit(state, axis, moving, dt) {
  if (axis) dragOrbit(state, -axis * ORBIT.keyboardRate * dt / ORBIT.sensitivity, 0);
  else state.idle += dt;
  if (!state.dragging && !axis && moving && state.idle > ORBIT.returnDelay) {
    state.yaw *= Math.exp(-dt * ORBIT.returnSharpness);
    state.pitch += (.29 - state.pitch) * (1 - Math.exp(-dt * ORBIT.returnSharpness));
  }
}
export function canDescend(blockers, x, z, targetY) {
  return blockers.every(b => targetY > (b.height ?? 24) + 1.5 || Math.hypot(x - b.x, z - b.z) >= b.radius + 1.5);
}
