// Drive and walk use the same tuning and controller as Wonderland Hustle.
// The kit owns the smaller district, vehicle body and input bindings.
import { DRIVE, driveGear, drivePower, driftTick, steerRate, recoverWallVelocity } from '../game/handling.mjs';
import { createPlayerControllerState, updatePlayerController } from '../game/player-controller.mjs';

export const limits = {x:20, z:29};
const clamp = (n,k)=>Math.max(-k,Math.min(k,n));

export function makeDriver(settings = {}) {
  const hero = createPlayerControllerState(0,18);
  const car = {x:0,z:14.6,angle:Math.PI,vx:0,vz:0,speed:0,gear:1,charge:0,kick:0};
  const {top=DRIVE.top, steerLow=DRIVE.steerLow}=settings.drive??{};
  const smash = settings.rules?.smash??5;
  let driving=false;

  function toggle(solids) {
    if(!driving) {
      if(Math.hypot(hero.x-car.x,hero.z-car.z)>4.8)return false;
    } else {
      const spot = [1,-1,2].map(side=>{
        const angle=car.angle+side*Math.PI/2;
        return {x:car.x+Math.sin(angle)*2.5,z:car.z+Math.cos(angle)*2.5};
      }).find(({x,z})=>Math.abs(x)<limits.x&&Math.abs(z)<limits.z&&
        !solids.some(b=>Math.hypot(b.x-x,b.z-z)<b.radius+.55));
      if(!spot)return false;
      Object.assign(hero,createPlayerControllerState(spot.x,spot.z,car.angle));
    }
    driving=!driving;
    Object.assign(car,{vx:0,vz:0,speed:0,kick:0,charge:0});
    return true;
  }

  function step(dt, input, solids, hit, groundAt) {
    if (!driving) {
      updatePlayerController(hero, {...input,groundAt}, Math.PI, solids,dt);
      hero.x=clamp(hero.x,limits.x);
      hero.z=clamp(hero.z,limits.z);
      return;
    }
    const {forward,strafe,drift}=input;
    const slide=drift&&car.speed>=DRIVE.driftStartSpeed;
    const charge=driftTick(car.charge,drift,strafe,car.speed,dt);
    car.charge=charge.charge;
    car.kick=charge.kick?DRIVE.kickTime:Math.max(0,car.kick-dt);
    car.gear=driveGear(car.gear,forward,car.speed);
    const braking=forward&&forward!==car.gear;
    const target=drivePower(forward,braking,slide,car.kick>0,false)*top/DRIVE.top;
    const steer=steerRate(car.speed,slide)*steerLow/DRIVE.steerLow;
    car.angle-=strafe*steer*dt*car.gear*Math.min(1,car.speed*.5);
    const response=braking?DRIVE.brakeResponse:slide?DRIVE.driftResponse:forward?DRIVE.throttleResponse:DRIVE.coastingResponse;
    const k=1-Math.exp(-response*dt);
    car.vx+=(Math.sin(car.angle)*target-car.vx)*k;
    car.vz+=(Math.cos(car.angle)*target-car.vz)*k;
    car.x=clamp(car.x+car.vx*dt,limits.x);
    car.z=clamp(car.z+car.vz*dt,limits.z);
    for (const b of solids) {
      const dx=car.x-b.x,dz=car.z-b.z;
      const dist=Math.hypot(dx,dz),sep=b.radius+1.25;
      if(dist>=sep||b.object?.visible===false)continue;
      const nx=dist?dx/dist:0,nz=dist?dz/dist:1;
      const impact=-(nx*car.vx+nz*car.vz);
      if(b.object?.userData.breakable&&impact>=smash&&hit(b))continue;
      car.x=b.x+nx*sep;
      car.z=b.z+nz*sep;
      Object.assign(car,recoverWallVelocity(car.vx,car.vz,nx,nz));
    }
    car.speed=Math.hypot(car.vx,car.vz);
  }

  return {hero,car,toggle,step,get driving(){return driving},get active(){return driving?car:hero}};
}
