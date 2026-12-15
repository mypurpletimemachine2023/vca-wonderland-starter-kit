import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createPlayerControllerState,
  PLAYER_TUNING,
  updatePlayerController
} from '../game/player-controller.mjs';

function step(state, intent, yaw = Math.PI, blockers = [], frames = 20, dt = .05) {
  for (let i = 0; i < frames; i++) updatePlayerController(state, intent, yaw, blockers, dt);
  return state;
}

test('camera-relative walking normalizes diagonals and accelerates to the walk cap', () => {
  const straight = step(createPlayerControllerState(0, 0), { forward: 1 });
  const diagonal = step(createPlayerControllerState(0, 0), { forward: 1, strafe: 1 });
  assert(Math.abs(straight.speed - PLAYER_TUNING.walkSpeed) < .01);
  assert(Math.abs(diagonal.speed - PLAYER_TUNING.walkSpeed) < .01);
  assert(Math.abs(diagonal.x - Math.abs(diagonal.z)) < .03);
  assert(diagonal.z < 0);
});

test('Shift sprint selects Running and releasing it blends back toward walking', () => {
  const state = createPlayerControllerState(0, 0);
  step(state, { forward: 1, sprint: true }, Math.PI, [], 12);
  assert.equal(state.animation, 'run');
  assert(state.speed > PLAYER_TUNING.walkSpeed);
  step(state, { forward: 1 }, Math.PI, [], 8);
  assert.equal(state.animation, 'walk');
  assert(state.speed > PLAYER_TUNING.walkSpeed - 1);
  step(state, { forward: 0 }, Math.PI, [], 18);
  assert.equal(state.animation, 'idle');
  assert(state.speed < .3);
});

test('camera-relative strafe moves right and facing turns smoothly', () => {
  const state = createPlayerControllerState(0, 0, 0);
  step(state, { forward: 1, strafe: 1 }, Math.PI, [], 1);
  assert(state.x > 0 && state.z < 0);
  assert(state.angle > 0 && state.angle < Math.PI, 'turning should not snap to the movement heading');
});

test('circle collision blocks penetration and slides along the obstacle', () => {
  const state = createPlayerControllerState(-2, -.5, 0);
  const blockers = [{ x: 0, z: 0, radius: 1 }];
  step(state, { forward: 1, strafe: -1 }, 0, blockers, 40);
  assert(Math.hypot(state.x, state.z) >= 1 + PLAYER_TUNING.collisionRadius - .01);
  assert(Math.hypot(state.x + 2, state.z + .5) > 1);
});

test('the player collider remains inside world bounds', () => {
  const state = createPlayerControllerState(56, 0, Math.PI);
  step(state, { strafe: 1 }, Math.PI, [], 30);
  assert(state.x <= PLAYER_TUNING.worldLimit - PLAYER_TUNING.collisionRadius);
});
