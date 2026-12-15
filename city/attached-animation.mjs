import * as T from 'three';
const cache=new Map();
const canonical=name=>name.toLowerCase().replace(/mixamorig\d*[:_]?/g,'').replace(/[^a-z]/g,'');
// Original procedural reference skeleton. This package needs no FBX source rigs.
export async function loadAttachedAnimation(name) {
  if(cache.has(name))return cache.get(name);
  const walk=name==='walking', seated=name==='sitting-idle';
  const duration=walk?1.04:4;
  const scene=new T.Group();
  const tracks=[];
  for(const joint of ['Hips','Spine','Spine1','Spine2','Neck','Head','LeftArm','RightArm',
                      'LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot']){
    const bone=new T.Bone();
    bone.name=joint;
    scene.add(bone);
    const times=[],values=[];
    for(let k=0;k<=16;k++){
      const pulse=Math.sin(k*Math.PI/8);
      let x=0,z=0;
      if(joint==='Spine')z=.022*pulse;
      if(joint==='Spine2')x=.016*pulse;
      if(joint==='Head')z=-.012*pulse;
      // Alice's thigh extends along local Y, with the rest transform
      // turning it downwards. Positive X brings her knees forward.
      if(joint.endsWith('UpLeg'))x=seated?1.34:walk ? .49*pulse*(joint==='LeftUpLeg'?1:-1):0;
      else if(seated&&joint.endsWith('Leg'))x=-1.22;
      times.push(k*duration/16);
      new T.Quaternion().setFromEuler(new T.Euler(x,0,z)).toArray(values,values.length);
    }
    tracks.push(new T.QuaternionKeyframeTrack(joint+'.quaternion',times,values));
  }
  const result={scene,clip:new T.AnimationClip('Procedural '+name,duration,tracks)};
  cache.set(name,result);
  return result;
}
export function retargetAttached(source,target) {
  const targets=new Map(),sources=new Map();
  target.traverse(node=>{if(node.isBone)targets.set(canonical(node.name),node);});
  source.scene.traverse(node=>sources.set(canonical(node.name),node));
  const tracks=[];
  for(const track of source.clip.tracks) {
    if(!track.name.endsWith('.quaternion'))continue;
    const name=track.name.slice(0,-11),key=canonical(name),bone=targets.get(key),original=sources.get(key);
    if(!bone||!original)continue;
    const values=new Float32Array(track.values.length);
    const inverse=original.quaternion.clone().invert();
    const q=new T.Quaternion();
    for(let i=0;i<values.length;i+=4)q.fromArray(track.values,i).premultiply(inverse).premultiply(bone.quaternion).normalize().toArray(values,i);
    tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',track.times.slice(),values));
  }
  if(tracks.length<12)throw new Error(`Retarget mapped only ${tracks.length} bones`);
  return new T.AnimationClip(source.clip.name,source.clip.duration,tracks);
}
export function createClipMotion(source,fragment) {
  const track=source.clip.tracks.find(t=>t.name.endsWith('.quaternion')&&canonical(t.name.slice(0,-11)).endsWith(fragment.toLowerCase()));
  if(!track)return ()=>0;
  const values=new Float32Array(4),interpolant=track.createInterpolant(values);
  const baseline=new T.Quaternion().fromArray(track.values).invert(),q=new T.Quaternion(),e=new T.Euler();
  return seconds=>{
    interpolant.evaluate((seconds%source.clip.duration+source.clip.duration)%source.clip.duration);
    q.fromArray(values).premultiply(baseline);e.setFromQuaternion(q);
    return fragment.toLowerCase().includes('leg')?e.x:e.z+e.x*.5;
  };
}
export async function animateSeatedAlice(result,seat,anchor) {
  const source=await loadAttachedAnimation('sitting-idle');
  const clip=retargetAttached(source,result.model),mixer=new T.AnimationMixer(result.model);
  mixer.clipAction(clip).play();mixer.update(0);
  result.root.updateWorldMatrix(true,true);
  let hips;
  result.model.traverse(node=>{if(node.isBone&&canonical(node.name)==='hips')hips=node;});
  if(hips) {
    const point=seat.worldToLocal(hips.getWorldPosition(new T.Vector3()));
    result.root.position.add(new T.Vector3(...anchor).sub(point));
  }
  return {mixer,tracks:clip.tracks.length,duration:clip.duration};
}
// A static-mesh presentation adapter, not a skeletal retarget. The fitted root
// has its origin at the feet: breathing never translates that grounded origin.
export function sampleStaticIdle(time,sourceSway=0,reducedMotion=false) {
  if(reducedMotion)return {pitch:0,roll:0,breath:1};
  return {
    pitch:Math.sin(time*.83)*.014+T.MathUtils.clamp(sourceSway,-1,1)*.026,
    roll:Math.sin(time*.61+.7)*.012+T.MathUtils.clamp(sourceSway,-1,1)*.014,
    breath:1+Math.sin(time*1.8)*.009
  };
}
// The supplied hare is one unrigged mesh. Bake relative pose offsets once,
// leaving the shared finish-line hare, original UVs and planted boots intact.
// The Meshy hare is a single unrigged mesh. Bend its sleeves about two
// virtual joints, in height-normalized model space, before applying idles.
function relaxHareArms(geometry,min,max) {
  const H=max.y-min.y,cx=(min.x+max.x)*.5,cz=(min.z+max.z)*.5;
  const p=geometry.attributes.position,smooth=T.MathUtils.smoothstep;
  const arm=new Float32Array(p.count*3),side=new T.Vector3(),pivot=new T.Vector3();
  const point=new T.Vector3(),turn=new T.Quaternion(),bend=new T.Quaternion();
  for(const sign of [-1,1]){
    // One hand hangs by the coat, the other checks the pocket watch.
    const watch=sign===1;
    turn.setFromAxisAngle(side.set(0,0,1),watch?-.48:-.43);
    pivot.set(.165-.081,.56-.64,.03-.015).applyQuaternion(turn);
    bend.setFromEuler(new T.Euler(watch?-.91:-.17,watch?-.87:.07,0,'YXZ'));
    for(let i=0;i<p.count;i++){
      const x=sign*(p.getX(i)-cx)/H,y=(p.getY(i)-min.y)/H,z=(p.getZ(i)-cz)/H;
      if(x<.075||y<.366||y>.685)continue;
      const mask=smooth(x,.075,.137)*smooth(x+.8*y,.540,.574)*(1-smooth(y,.64,.685));
      if(!mask)continue;
      const forearm=smooth(x-.70*y,-.259,-.199);
      point.set(x-.081,y-.64,z-.015).applyQuaternion(turn).sub(pivot);
      side.copy(point).applyQuaternion(bend);
      point.lerp(side,forearm);
      arm[3*i+1]=mask*forearm*point.z*H*(watch?.19:.12);
      arm[3*i+2]=-mask*forearm*point.y*H*(watch?.19:.12);
      point.add(pivot);
      p.setXYZ(i,cx+sign*H*(x+mask*(point.x+.081-x)),
        min.y+H*(y+mask*(point.y+.64-y)),cz+H*(z+mask*(point.z+.015-z)));
    }
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return arm;
}
function openingHarePoses(model,reducedMotion) {
  const channels=[];
  model.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.geometry.morphAttributes.position)return;
    const geometry=mesh.geometry.clone();
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox, height=max.y-min.y;
    if(height<1e-5)return;
    const arm=relaxHareArms(geometry,min,max);
    mesh.geometry=geometry;
    if(reducedMotion){geometry.computeBoundingSphere();return;}
    const pos=geometry.attributes.position;
    const offsets=Array.from({length:3},()=>new Float32Array(pos.count*3));
    offsets.push(arm);
    for(let i=0;i<pos.count;i++){
      const h=(pos.getY(i)-min.y)/height;
      if(h<.15)continue;
      const x=pos.getX(i)-(min.x+max.x)*.5,z=pos.getZ(i)-(min.z+max.z)*.5;
      const head=T.MathUtils.smoothstep(h,.55,.71), chest=T.MathUtils.smoothstep(h,.15,.58);
      const ear=T.MathUtils.smoothstep(h,.79,.98);
      const j=i*3;
      // A short glance, a chin dip, and a delayed flick above the forehead.
      offsets[0][j]=z*.21*head;
      offsets[0][j+2]=-x*.21*head;
      offsets[1][j+1]=-z*.11*head-height*.009*chest;
      offsets[1][j+2]=(h-.61)*height*.11*head+height*.017*chest;
      offsets[2][j]=Math.sign(x)*ear*height*.024;
      offsets[2][j+2]=-ear*height*.025;
    }
    geometry.morphTargetsRelative=true;
    geometry.morphAttributes.position=offsets.map(data=>new T.BufferAttribute(data,3));
    geometry.computeBoundingSphere();
    mesh.updateMorphTargets();
    channels.push(mesh.morphTargetInfluences);
  });
  return time=>{
    const phase=time%6.4;
    const pulse=(center,width)=>Math.max(0,1-Math.abs(phase-center)/width)**2;
    const glance=.78*Math.sin(time*Math.PI/3.2)+.2*Math.sin(time*Math.PI/1.6);
    const nod=pulse(.95,.52)+.6*pulse(1.52,.35)+.22*Math.sin(time*2.7);
    const flick=pulse(1.17,.22)-.4*pulse(1.38,.18)+pulse(4.7,.21);
    const check=Math.sin(time*2.3)*.13+Math.exp(-((phase-1.1)**2)/.42);
    for(const weights of channels){weights[0]=glance;weights[1]=nod;weights[2]=flick;weights[3]=check;}
  };
}
export async function animateStaticIdle(result,{reducedMotion=false,label='hare'}={}) {
  const source=await loadAttachedAnimation('idle');
  let sample=()=>0,range=0,center=0,joint='none';
  for(const name of ['spine','spine2','neck','head']) {
    const candidate=createClipMotion(source,name),values=Array.from({length:64},(_,i)=>candidate(i*source.clip.duration/64));
    const low=Math.min(...values),high=Math.max(...values);
    if(high-low>range){range=high-low;center=(high+low)/2;sample=candidate;joint=name;}
  }
  const baseX=result.root.rotation.x,baseZ=result.root.rotation.z;
  const baseScaleY=result.root.scale.y;
  const gesture=label==='opening-white-rabbit'?openingHarePoses(result.model,reducedMotion):null;
  let time=0;
  let pose=sampleStaticIdle(0,0,reducedMotion);
  return {update(dt){
    time+=Math.max(0,Math.min(dt,.1));
    gesture?.(time);
    const sway=range>1e-6?(sample(time)-center)/(range*.5):0;
    pose=sampleStaticIdle(time,sway,reducedMotion);
    result.root.rotation.x=baseX+pose.pitch;
    result.root.rotation.z=baseZ+pose.roll;
    result.root.scale.y=baseScaleY*pose.breath;
  },duration:source.clip.duration,snapshot:()=>({
    label,adapter:'static-mesh source-clip sway and procedural breathing',
    time,pitch:result.root.rotation.x,roll:result.root.rotation.z,breath:pose.breath,
    joint,sourceRange:range,reducedMotion,
    localPosition:result.root.position.toArray(),localScale:result.root.scale.toArray(),
    actorPosition:result.root.parent?.position.toArray(),actorScale:result.root.parent?.scale.toArray()
  })};
}
