// Atlas layout matches the supplied Cheshire Bureau sprite metadata.
export const CHESHIRE_ATLAS = Object.freeze({
  officer: Object.freeze({
    texture: 'cheshireOfficer',
    columns: 4,
    rows: 4,
    anchor: Object.freeze([128, 224]),
    clips: Object.freeze({
      tell: Object.freeze({ row: 0, frameSeconds: .18, loop: true }),
      reveal: Object.freeze({ row: 1, frameSeconds: .09, loop: false }),
      pursuit: Object.freeze({ row: 2, frameSeconds: .105, loop: true }),
      arrest_attempt: Object.freeze({ row: 3, frameSeconds: .115, loop: false })
    })
  }),
  cruiser: Object.freeze({
    texture: 'cheshireCruiser',
    columns: 4,
    rows: 4,
    anchor: Object.freeze([128, 224]),
    clips: Object.freeze({
      tell: Object.freeze({ row: 0, frameSeconds: .18, loop: true }),
      sideways_reveal: Object.freeze({ row: 1, frameSeconds: .105, loop: false }),
      pursuit: Object.freeze({ row: 2, frameSeconds: .1, loop: true }),
      brake_block: Object.freeze({ row: 3, frameSeconds: .115, loop: false })
    })
  }),
  smile: Object.freeze({ texture: 'cheshireSmile', columns: 4, rows: 2, frameSeconds: .13 })
});

export function atlasFrameIndex(clip, elapsed, frameCount = 4) {
  const frame = Math.floor(Math.max(0, elapsed) / clip.frameSeconds);
  return clip.loop ? frame % frameCount : Math.min(frameCount - 1, frame);
}

export function atlasFrameRect(columns, rows, column, row) {
  const width = 1 / columns;
  const height = 1 / rows;
  return {
    repeatX: width - .003,
    repeatY: height - .003,
    offsetX: column * width + .0015,
    offsetY: 1 - (row + 1) * height + .0015
  };
}

export function setAtlasClip(player, clipName) {
  if (player.clipName === clipName) return false;
  player.clipName = clipName;
  player.elapsed = 0;
  player.frame = -1;
  return true;
}


// Keep existing street routing. Ascend over a blocked segment ahead of the
// cruiser and follow Alice's flight level with a damped, independent glide.
export function flyBureau(u, active, v, blockers, dt, time, still) {
  const escort=!u.cruiser, mesh=(u.cruiser||u).mesh, p=mesh.position
  const f=u.flight??={x:p.x,z:p.z,h:0,bank:0}
  const dx=p.x-f.x,dz=p.z-f.z,speed=Math.hypot(dx,dz)
  const ahead=Math.min(8/Math.max(.001,speed),.65/Math.max(.001,dt))
  let altitude=active?Math.max(0,v.y||0):0
  if(active && speed<4){
    const ax=dx*ahead,az=dz*ahead
    for(const b of blockers){
      if(!b.radius||b.disabled||b.broken)continue
      const x=b.x-p.x,z=b.z-p.z,r=b.radius+1.45
      if(Math.abs(x)>r+8||Math.abs(z)>r+8)continue
      const t=Math.min(1,Math.max(0,(x*ax+z*az)/(ax*ax+az*az+.0001)))
      if((x-t*ax)**2+(z-t*az)**2<r*r) altitude=Math.max(altitude,(b.height||7)+.65)
    }
  }
  if(!active || (escort&&u.age<=dt)){f.h=active?altitude:0;f.spin=f.remaining=f.lock=0}
  f.h+=(altitude-f.h)*(1-Math.exp(-dt*(altitude>f.h?9:3.6)))
  f.bank+=((active&&!still?Math.max(-.14,Math.min(.14,-dx/Math.max(dt,.001)*.011)):0)-f.bank)*(1-Math.exp(-dt*6))
  f.x=p.x;f.z=p.z
  const bob=still?0:Math.sin(time*4.8+(u.x??u.side??0))*.08
  p.y=(escort?1.05:2.025)+f.h+bob
  if(escort)mesh.rotateZ(f.bank)
  else{
    u.officer.mesh.position.y=1.65+f.h+2*bob
    u.smile.mesh.position.y=4.55+f.h-bob
    if(active)u.officer.mesh.position.x+=still?0:.36*Math.sin(time*2.8)
  }
  return f.h
}


// Preserve steering authority. Patrols may close the gap but never occupy the
// driver's footprint. On impact a short outward impulse overrides pursuit.
export function separatePatrol(u,v,units,dt,h,burst,still){
 const f=u.flight,p=(u.cruiser||u).mesh.position
 const side=Math.sign(u.side||u.x)||1
 f.lock=Math.max(0,(f.lock||0)-dt)
 const ox=p.x,oz=p.z
 if(f.remaining>0){
  f.remaining=Math.max(0,f.remaining-dt)
  const t=1-f.remaining/.82
  const r=8.2*(1-(1-t)**3)
  p.x=f.bx+f.nx*r;p.z=f.bz+f.nz*r
  f.spin=still||!f.remaining?0:side*Math.PI*2*(1-(1-t)**2)
 }
 for(const other of units){
  if(other===u||!other.path)continue
  const q=other.cruiser.mesh.position
  const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)
  if(d<5.3){p.x+=(d?dx/d:side)*(5.3-d);p.z+=(d?dz/d:0)*(5.3-d)}
 }
 const dx=p.x-v.x,dz=p.z-v.z,d=Math.hypot(dx,dz)
 const nx=d?dx/d:side,nz=d?dz/d:0
 if(d<4.1){
  p.x=v.x+nx*4.1;p.z=v.z+nz*4.1
  const approach=(v.vx||0)*nx+(v.vz||0)*nz
  if(!f.lock&&Math.abs((v.y||0)-h)<1.6&&approach>2){
   f.remaining=.82;f.lock=1.55;f.bx=p.x;f.bz=p.z
   f.nx=.94*nx-side*.34*nz;f.nz=.94*nz+side*.34*nx
   u.path=null
   burst(p.x,p.y,p.z,true)
  }
 }
 if(u.cruiser)for(const badge of [u.officer,u.smile]){
  badge.mesh.position.x+=p.x-ox;badge.mesh.position.z+=p.z-oz
 }
 f.x=p.x;f.z=p.z
}
