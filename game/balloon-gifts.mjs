import { HOVER } from './camera-flight.mjs';

// Street centres, clear of the ground traffic, the palace entrance and the highway.
const sites = [
  [0,-22,1], [-35,-17,2], [35,-14,1], [-19,0,1],
  [18,0,3], [-35,21,1], [35,20,2], [0,32,2],
];

// Bake the parcel and the trim separately so each instance can have its own
// lacquer colour but the ribbons and highlights stay gold. Two draws in total.
function parcel(T) {
  const shell=[],trim=[];
  const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,14,10);
  const knot=new T.ConeGeometry(.11,.18,8);
  const bow=new T.TorusGeometry(.18,.046,5,12);
  const pose=new T.Object3D();
  function put(parts,geo,x,y,z,w,h,d,roll=0){
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.z=roll;
    pose.updateMatrix();
    parts.push(geo.clone().applyMatrix4(pose.matrix));
  }
  put(shell,orb,0,0,0,.84,1,.84);
  put(shell,knot,0,-1.02,0,1,1,1);
  put(trim,orb,-.38,.49,.579,.084,.16,.05,-.45);
  put(trim,cube,0,-1.42,0,.028,.75,.028);
  put(shell,cube,0,-2.32,0,1.12,.86,1.12);
  put(shell,cube,0,-1.95,0,1.2,.19,1.2);
  put(trim,cube,0,-2.29,0,.18,.94,1.21);
  put(trim,cube,0,-2.29,0,1.21,.94,.18);
  put(trim,cube,0,-2.04,0,1.21,.05,1.21);
  for(const side of [-1,1])put(trim,bow,side*.18,-1.72,0,1.15,.62,1,side*.47);
  function join(parts){
    const result=new T.BufferGeometry();
    const indices=[],positions=[],normals=[];
    for(const g of parts){
      const start=positions.length/3;
      for(const i of g.index.array)indices.push(i+start);
      positions.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      g.dispose();
    }
    result.setIndex(indices);
    result.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    return result;
  }
  return [join(shell),join(trim)];
}

export function createGifts(T,scene) {
  const group=new T.Group();
  group.name='Sky parcels';
  scene.add(group);
  const [body,detail]=parcel(T);
  function batch(geometry,material,count){
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.count=0;
    group.add(mesh);
    return mesh;
  }
  const boxes=batch(body,new T.MeshPhongMaterial({specular:0xffefce,shininess:36,emissive:0x230717}),sites.length);
  const trim=batch(detail,new T.MeshPhongMaterial({color:0xffce58,emissive:0x94520c,shininess:24}),sites.length);
  const colors=[0xff2347,0x00e7e9,0xff3cae,0xb965ff].map(c=>new T.Color(c));
  const pose=new T.Object3D();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pieces=reduced?8:24;
  const confetti=batch(new T.BoxGeometry(.09,.23,.036),new T.MeshBasicMaterial({toneMapped:false}),pieces);
  const gold=new T.Color(0xffdd6a);
  for(let i=0;i<pieces;i++)confetti.setColorAt(i,i%2?gold:colors[(i>>1)%4]);
  const popped=new Uint8Array(sites.length);
  const origin=new T.Vector3();
  let burst=0,remaining=sites.length;
  function reset(){
    popped.fill(0);
    remaining=sites.length;
    burst=0;
    boxes.count=trim.count=confetti.count=0;
    group.visible=false;
  }
  function update(dt,time,vehicle,driving,flight,reward){
    group.visible=vehicle.z>=-155 && (remaining>0 || burst>0);
    if(!group.visible)return;
    let count=0;
    burst=Math.max(0,burst-dt);
    for(let i=0;i<sites.length;i++){
      if(popped[i])continue;
      const [x,z,tier]=sites[i];
      const phase=time*1.46+i*2.4;
      const y=tier*HOVER.step+1+(reduced?0:.14*Math.sin(phase));
      const dx=x-vehicle.x,dz=z-vehicle.z,dy=y-(vehicle.y+1);
      if(driving && flight>0 && Math.abs(dy)<1.55 && dx*dx+dz*dz<2.15*2.15){
        popped[i]=1;
        remaining--;
        origin.set(x,y,z);
        burst=.62;
        reward(25*tier);
        continue;
      }
      pose.position.set(x,y,z);
      pose.rotation.set(0,.48+(reduced?0:.21*Math.sin(.57*phase)),reduced?0:.046*Math.sin(phase));
      pose.scale.setScalar(1);
      pose.updateMatrix();
      boxes.setMatrixAt(count,pose.matrix);
      boxes.setColorAt(count,colors[i%colors.length]);
      trim.setMatrixAt(count++,pose.matrix);
    }
    boxes.count=trim.count=count;
    if(count){
      boxes.instanceMatrix.needsUpdate=trim.instanceMatrix.needsUpdate=true;
      boxes.instanceColor.needsUpdate=true;
    }
    confetti.count=burst>0?pieces:0;
    if(!burst)return;
    const t=.62-burst,r=(reduced?.75:2.4)*(1-Math.exp(-5*t));
    for(let i=0;i<pieces;i++){
      const a=i*2.4;
      pose.position.set(origin.x+r*Math.sin(a),origin.y+t*(i%7)-7*t*t,origin.z+r*Math.cos(a));
      pose.rotation.set(a,t*7,a+t*5);
      pose.scale.setScalar(Math.min(1,burst*5));
      pose.updateMatrix();
      confetti.setMatrixAt(i,pose.matrix);
    }
    confetti.instanceMatrix.needsUpdate=true;
  }
  reset();
  return {reset,update,snapshot:()=>({remaining,total:sites.length}),
    set visible(value){group.visible=value},get visible(){return group.visible}};
}
