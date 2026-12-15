// All distances are in the controller's world units. Reject the entire swept exit,
// including the space between the door and Alice's destination.
export function findDoor(car, solids, groundAt, props=[], traffic=[],valid=null) {
  if(car.y>.15 || Math.hypot(car.vx,car.vz)>24)return null;
  const c=Math.cos(car.angle),s=Math.sin(car.angle);
  for(const side of [-1,1]){
    const x=car.x+side*2.35*c, z=car.z-side*2.35*s;
    if(valid?!valid(x,z):Math.max(Math.abs(x),Math.abs(z))>56.4)continue;
    const y=groundAt(x,z);
    if(!Number.isFinite(y)||Math.abs(y-groundAt(car.x,car.z))>.32)continue;
    const clear=b=>{
      const along=Math.min(2.35,Math.max(.7,side*((b.x-car.x)*c-(b.z-car.z)*s)));
      return Math.hypot(b.x-car.x-side*along*c,b.z-car.z+side*along*s)>b.radius+.56;
    };
    if(solids.every(clear)&&props.every(p=>p.broken||clear(p))&&
       traffic.every(t=>Math.hypot(t.x-x,t.z-z)>3.3))return {x,y,z};
  }
  return null;
}

// Clip the damped camera itself, because its interpolated path can cut a corner.
export function protectFootCamera(position,focus,solids){
  const dx=position.x-focus.x,dz=position.z-focus.z;
  const length=Math.hypot(dx,dz);
  if(length<.01)return;
  let keep=length;
  for(const b of solids){
    if((b.height??24)<focus.y-.2)continue;
    const x=b.x-focus.x,z=b.z-focus.z;
    const along=(x*dx+z*dz)/length;
    if(along<=0)continue;
    const disc=(b.radius+.19)**2-(x*x+z*z-along*along);
    if(disc<=0)continue;
    keep=Math.min(keep,Math.max(.18,along-Math.sqrt(disc)));
  }
  if(keep<length){
    position.x=focus.x+dx*keep/length;
    position.z=focus.z+dz*keep/length;
    position.y=focus.y+(position.y-focus.y)*keep/length;
  }
}
