// Presentation only: apply these offsets to the visual chassis, never its collider.
// Units: metres, seconds, radians. Positive pitch requests a nose lift.
// A Three.js chassis facing local +Z applies rotation.x = -state.pitch.
export const VEHICLE_PRESENTATION=Object.freeze({
  rideHeight:.18,
  maxDt:.05,pitchResponse:7,bankResponse:8,heaveResponse:9,
  accelerationPitch:.0045,maxPitch:.085,
  turnBank:.063,slipBank:.14,maxBank:.13,
  referenceSpeed:16.5,boostPitch:.014,kickPitch:.009,
  bobAmplitude:.023,bobSpeedAttenuation:.28,
  landingCompressionPerSpeed:.012,maxCompression:.12,
  landingSpringFrequency:12,maxHeave:.16
});
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const damp=(value,target,rate,dt)=>target+(value-target)*Math.exp(-rate*dt);

export function resetVehiclePresentation(state={},grounded=true) {
  state.pitch=0;state.bank=0;state.heave=0;state.baseHeave=0;state.time=0;
  state.compression=0;state.compressionVelocity=0;
  state.airborneDescent=0;state.previousGrounded=!!grounded;
  state.initialized=true;
  return state;
}
export function createVehiclePresentation(grounded=true) {
  return resetVehiclePresentation({},grounded);
}

// Mutates and returns state without allocating; state.pitch/bank/heave are the
// final visual offsets. Pass normalized signed turn [-1,1], slipAngle radians,
// actual forward acceleration, and the controller's grounded state. Pause by
// omitting this call. Reset at retry/teleport, not on changing hover altitude.
export function tickVehiclePresentation(state,input,tuning=VEHICLE_PRESENTATION) {
  const grounded=input.grounded!==false;
  if(!state.initialized)resetVehiclePresentation(state,grounded);
  if(input.reducedMotion)return resetVehiclePresentation(state,grounded);
  const dt=clamp(finite(input.dt),0,tuning.maxDt);
  if(dt===0)return state;
  state.time=Number.isFinite(input.time)?input.time:state.time+dt;
  const speed=finite(input.speed),speedWeight=clamp(Math.abs(speed)/tuning.referenceSpeed,0,1);
  const verticalVelocity=finite(input.verticalVelocity);
  if(!grounded)state.airborneDescent=Math.min(state.airborneDescent,verticalVelocity);
  if(grounded&&!state.previousGrounded) {
    const impact=Math.max(0,-Math.min(state.airborneDescent,verticalVelocity));
    state.compression=Math.max(-tuning.maxCompression,state.compression-impact*tuning.landingCompressionPerSpeed);
    state.compressionVelocity=0;
    state.airborneDescent=0;
  }
  state.previousGrounded=grounded;

  // Exact critically damped recovery stays stable across common frame rates.
  const omega=tuning.landingSpringFrequency;
  const decay=Math.exp(-omega*dt);
  const coupling=state.compressionVelocity+omega*state.compression;
  state.compressionVelocity=(state.compressionVelocity-omega*coupling*dt)*decay;
  state.compression=clamp((state.compression+coupling*dt)*decay,-tuning.maxCompression,0);

  const acceleration=clamp(finite(input.forwardAcceleration),-24,24);
  const pitchTarget=clamp(acceleration*tuning.accelerationPitch+
    (input.boost?tuning.boostPitch:0)+(input.kick?tuning.kickPitch:0),-tuning.maxPitch,tuning.maxPitch);
  const turn=clamp(finite(input.turn),-1,1);
  const slip=clamp(finite(input.slipAngle),-.8,.8);
  // A drift flag adds only modest emphasis; slip and turn determine direction.
  const bankTarget=clamp(-(turn*tuning.turnBank+slip*tuning.slipBank*(input.drifting?1.12:1))*speedWeight,-tuning.maxBank,tuning.maxBank);
  state.pitch=damp(state.pitch,pitchTarget,tuning.pitchResponse,dt);
  state.bank=damp(state.bank,bankTarget,tuning.bankResponse,dt);
  // Unequal frequencies avoid a metronomic up/down hover cycle. No yaw or shake.
  const time=state.time;
  const bob=(Math.sin(time*1.73)*.66+Math.sin(time*2.91+.8)*.24+Math.sin(time*.71+2)*.1)*
    tuning.bobAmplitude*(1-speedWeight*tuning.bobSpeedAttenuation);
  state.baseHeave=damp(state.baseHeave,bob,tuning.heaveResponse,dt);
  state.heave=clamp(state.baseHeave+state.compression,-tuning.maxHeave,tuning.maxHeave);
  return state;
}
