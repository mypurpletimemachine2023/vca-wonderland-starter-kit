import {winterWind} from './winter-wind.mjs';
import {loadAttachedAnimation,createClipMotion} from './attached-animation.mjs';
// Presentation and sidewalk actors; driving remains owned by the existing game.
export function createNightWorld({ T, scene, mountAsset, blockers, reducedMotion,touchLayout=false,contactShadow=()=>{} }) {
  const status = { loaded: [], errors: [], sentinelClips: [] };
  const sentinels = [];
  let walkMotion=null;
  loadAttachedAnimation('walking').then(source=>{walkMotion={duration:source.clip.duration,sample:createClipMotion(source,'leftupleg')};status.walkingSource='Locomotion Pack.zip / walking.fbx';}).catch(error=>status.errors.push(String(error)));
  const queenPosition = { x: -49, z: 42 };
  const weather=winterWind(T,scene,touchLayout,reducedMotion);
  const snowCount=weather.count;


  const bulbGeometry = new T.SphereGeometry(.105, 6, 5);
  const colors = ['#ff557c', '#42e9d9', '#ffd17b'];
  const materials = colors.map(color => new T.MeshBasicMaterial({ color }));
  // Strings run on sidewalks, with a handful of real lights instead of one per bulb.
  const bulbPlacements = [[],[],[]];
  for (const [row, x] of [-42, 42].entries()) {
    for (let i = 0; i < 55; i++) {
      const z = -48 + i * 1.8;
      bulbPlacements[(i+row)%3].push([x,4.8-Math.sin(i*Math.PI/9)**2*.45,z]);
    }
  }
  const bulbPose = new T.Object3D();
  bulbPlacements.forEach((placements,index)=>{
    const bulbs = new T.InstancedMesh(bulbGeometry,materials[index],placements.length);
    placements.forEach((p,i)=>{bulbPose.position.set(...p);bulbPose.updateMatrix();bulbs.setMatrixAt(i,bulbPose.matrix);});
    bulbs.instanceMatrix.needsUpdate=true;
    scene.add(bulbs);
  });
  for (const [x,z,color] of [[-42,-35,'#ff3f8e'],[42,-21,'#38e3ff'],[42,30,'#ff5c9c'],[-42,35,'#4cebdc']]) {
    const light = new T.PointLight(color, 18, 22, 2);
    light.position.set(x, 4, z);
    if(!touchLayout) scene.add(light);
    // Keep the cyan accent but leave the dragon and its stained glass unobstructed.
    if(x===42&&z===-21)continue;
    const neon = new T.Mesh(new T.TorusGeometry(2.0,.07,6,40), new T.MeshBasicMaterial({color}));
    neon.position.set(x,5.8,z);
    neon.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(neon);
  }
  const ready=Promise.resolve();
  function update(dt) {
    for(const actor of sentinels) {
      actor.elapsed+=dt;
      const length=Math.hypot(actor.path.endX-actor.path.x,actor.path.endZ-actor.path.z);
      const leg=length/.85, period=leg*2+2;
      const t=actor.elapsed%period;
      const returning=t>leg+1;
      const moving=t<leg || (t>leg+1 && t<leg*2+1);
      const fraction=t<leg? t/leg : returning ? Math.max(0,1-(t-leg-1)/leg):1;
      actor.root.position.set(actor.path.x+(actor.path.endX-actor.path.x)*fraction,0,actor.path.z+(actor.path.endZ-actor.path.z)*fraction);
      actor.root.rotation.y=Math.atan2(actor.path.endX-actor.path.x,actor.path.endZ-actor.path.z)+(returning?Math.PI:0);
      actor.collider.x=actor.root.position.x; actor.collider.z=actor.root.position.z;
      if(actor.mixer) actor.mixer.update(moving?dt:0);
      actor.gait.phase.value=walkMotion?Math.asin(T.MathUtils.clamp(walkMotion.sample(actor.elapsed)*1.8,-1,1)):actor.elapsed*6;
      actor.gait.moving.value=moving?1:0;
      // Static supplied meshes use restrained whole-body cadence, never claimed as a rigged walk.
      if(!actor.animated) { const cadence=walkMotion?walkMotion.sample(actor.elapsed):Math.sin(actor.elapsed*6);actor.art.position.y=moving&&!reducedMotion?Math.abs(cadence)*.035:0; actor.art.rotation.z=moving&&!reducedMotion?cadence*.025:0; }
    }
  }
  return {ready,update,weather,snapshot:()=>({snowCount,queenPosition,status,sentinels:sentinels.map(a=>({x:a.root.position.x,z:a.root.position.z,animatedWalk:a.animated,proceduralStride:!a.animated}))})};
}
