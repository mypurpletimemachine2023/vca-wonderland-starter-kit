// Royal Roadster has a single fused dashboard. Add a moving tiller in the clear
// cockpit space and solve arm swing after the sitting clip, in world coordinates.
export function bindWheel(T,seat,model){
  const bones=new Map();
  model.traverse(b=>{if(b.isBone)bones.set(b.name.toLowerCase().replace(/^mixamorig\d*[:_]?/,''),b)});
  const V=()=>new T.Vector3(), Q=()=>new T.Quaternion();
  const arms=['left','right'].map((side,i)=>({
    sign:i?-1:1,upper:bones.get(side+'arm'),lower:bones.get(side+'forearm'),
    hand:bones.get(side+'hand'),knuckle:bones.get(side+'handmiddle1')
  }));
  if(arms.some(a=>!a.upper||!a.lower||!a.hand||!a.knuckle))return null;
  const column=new T.Group(),wheel=new T.Group();
  column.position.set(0,1.147,.191);column.rotation.x=.31;column.add(wheel);seat.add(column);
  wheel.name='Queen’s roadster · brass steering';
  const rim=.177;
  const brass=new T.MeshStandardMaterial({color:0xf4ac4d,metalness:.55,roughness:.32});
  const grip=new T.MeshStandardMaterial({color:0x73203d,metalness:.18,roughness:.52});
  wheel.add(new T.Mesh(new T.TorusGeometry(rim,.019,8,40),grip));
  const spokes=new T.InstancedMesh(new T.BoxGeometry(),brass,4),temp=new T.Object3D();
  for(let i=0;i<3;i++){
    const angle=i===2?-Math.PI/2:i*Math.PI;
    temp.rotation.z=angle;temp.scale.set(rim,.023,.024);
    temp.position.set(rim*.5*Math.cos(angle),rim*.5*Math.sin(angle),0);
    temp.updateMatrix();spokes.setMatrixAt(i,temp.matrix);
  }
  temp.rotation.z=Math.PI/4;temp.position.set(0,0,0);temp.scale.set(.07,.07,.052);
  temp.updateMatrix();spokes.setMatrixAt(3,temp.matrix);wheel.add(spokes);
  const stem=new T.Mesh(new T.CylinderGeometry(.024,.036,.43,10),brass);
  stem.rotation.x=Math.PI/2;stem.position.z=.216;column.add(stem);
  const shoulder=V(),joint=V(),wrist=V(),goal=V(),axis=V(),pole=V(),elbow=V(),target=V();
  const da=V(),db=V(),q=Q(),parent=Q(),rotation=Q(),size=V();
  function align(bone,child,current,dest){
    child.getWorldPosition(da).sub(current).normalize();
    db.subVectors(dest,current).normalize();
    q.setFromUnitVectors(da,db);
    bone.getWorldQuaternion(rotation);
    bone.parent.getWorldQuaternion(parent).invert();
    bone.quaternion.copy(parent).multiply(q).multiply(rotation).normalize();
    bone.updateWorldMatrix(false,false);
  }
  let turn=0,maxError=0;
  function update(dt,input){
    turn=T.MathUtils.damp(turn,T.MathUtils.clamp(input,-1,1)*.49,12,dt);
    wheel.rotation.z=turn;
    seat.updateWorldMatrix(true,false);
    const scale=seat.getWorldScale(size).x;
    if(scale<1e-5)return;
    maxError=0;
    for(const {upper,lower,hand,knuckle,sign} of arms){
      wheel.localToWorld(goal.set(sign*rim,0,0));
      upper.getWorldPosition(shoulder);lower.getWorldPosition(joint);hand.getWorldPosition(wrist);
      const a=joint.distanceTo(shoulder),b=wrist.distanceTo(joint);
      const handLength=knuckle.getWorldPosition(da).distanceTo(wrist);
      // First knuckle wraps the rim. Keep the wrist behind it, elbows out and down.
      target.copy(goal).addScaledVector(da.set(0,.08,1).transformDirection(column.matrixWorld),-handLength);
      axis.subVectors(target,shoulder);
      const d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+1e-5,(a+b)*.995);
      axis.normalize();
      target.copy(shoulder).addScaledVector(axis,d);
      const span=(a*a-b*b+d*d)/(2*d);
      pole.set(sign*.58,-1,-.16).transformDirection(seat.matrixWorld);
      pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      elbow.copy(shoulder).addScaledVector(axis,span).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-span*span)));
      align(upper,lower,shoulder,elbow);
      lower.getWorldPosition(joint);
      align(lower,hand,joint,target);
      hand.getWorldPosition(wrist);
      align(hand,knuckle,wrist,goal);
      maxError=Math.max(maxError,knuckle.getWorldPosition(da).distanceTo(goal)/scale);
    }
  }
  update(0,0);
  return {update,snapshot:()=>({turn,maxError})};
}
