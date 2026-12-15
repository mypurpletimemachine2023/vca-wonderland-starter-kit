const packed = ''; // Optional run-length encoded triangle labels for your own car.

const pi=Math.PI, clamp=x=>Math.max(0,Math.min(1,x))
const ease=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const ids=atob(packed), counts=new Uint32Array(10)
for(let i=0;i<ids.length;i++){const b=ids.charCodeAt(i);counts[b&15]+=3*((b>>4)+1)}

// Share the fitted Roadster's vertices, UVs, normals and lacquer. Only its index
// list is divided. Rear pods become shoulders and front pads unfold into boots.
function panels(T,src,base,rig){
 const original=src.geometry,indices=original.index.array
 if(indices.length!==counts.reduce((a,b)=>a+b,0))return null
 const bins=Array.from(counts,n=>new indices.constructor(n)),offsets=new Uint32Array(10)
 for(let i=0,j=0;i<ids.length;i++){
  const b=ids.charCodeAt(i),id=b&15,stop=j+3*((b>>4)+1)
  while(j<stop)bins[id][offsets[id]++]=indices[j++]
 }
 src.updateWorldMatrix(true,false)
 const matrix=base.matrixWorld.clone().invert().multiply(src.matrixWorld)
 const pivots=[[0,0,0],[0,.5,.78],[-.38,1,-1.1],[.38,1,-1.1],[-.83,.5,-.09],[.83,.5,-.09],
   [-1,.43,1.39],[1,.43,1.39],[-1,.44,-1.34],[1,.44,-1.34]]
 return bins.map((bin,i)=>{
  const part=new T.Group(),origin=new T.Vector3(...pivots[i]),geo=new T.BufferGeometry()
  part.name=['Pilot tub','Royal bonnet','Port fin','Starboard fin','Port bracer','Starboard bracer','Left shoe','Right shoe','Left pauldron','Right pauldron'][i]
  for(const [name,a] of Object.entries(original.attributes))geo.setAttribute(name,a)
  geo.setIndex(new T.BufferAttribute(bin,1))
  const shell=new T.Mesh(geo,src.material)
  shell.matrixAutoUpdate=false;shell.frustumCulled=false
  shell.matrix.makeTranslation(-origin.x,-origin.y,-origin.z).multiply(matrix)
  part.position.copy(origin);part.add(shell);rig.add(part)
  return {part,origin,shell}
 })
}

export function createMech({T,scene,car,vehicle,blockers=[],reducedMotion=false,hit,toast,tone,roadsterRoot}){
 const root=new T.Group(),skeleton=new T.Group(),fx=new T.Group()
 root.name='Candy Colossus · Roadster articulation';root.visible=false;root.add(skeleton);car.v.add(root)
 fx.name='Colossus sugar effects';fx.visible=false;scene.add(fx)
 const say=(msg)=>toast?.(msg,2)
 let stage='car',p=0,amount=0,source,pieces,steps=0,clock=0,walk=0,strike=0,recharge=0,pulse=0,ray=0,warm=true
 const trim=new T.MeshStandardMaterial({color:'#ffb33b',roughness:.28,metalness:.48})
 const berry=new T.MeshStandardMaterial({color:'#ae143a',roughness:.3,metalness:.13})
 const iron=new T.MeshStandardMaterial({color:'#341734',metalness:.43,roughness:.45})
 const cyan=new T.MeshBasicMaterial({color:'#5ffff9',toneMapped:false}),pink=new T.MeshBasicMaterial({color:'#ff4782',toneMapped:false})
 const vanilla=new T.MeshStandardMaterial({color:'#fff3bf',roughness:.4})
 const drum=new T.CylinderGeometry(.85,1,1,12),orb=new T.SphereGeometry(1,12,9),ring=new T.TorusGeometry(1,.09,6,24)
 const limb=(group,g,m,x,y,z,sx,sy=sx,sz=sx)=>{
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);return o
 }
 // Mint swirls at the knees and shoulder caps are one mesh each.
 const mint=new T.CircleGeometry(1,48).toNonIndexed(),colors=[]
 for(let i=0;i<48;i++){
  const c=new T.Color(i%8<4?'#ffe9c9':'#f32947')
  for(let k=0;k<3;k++)colors.push(c.r,c.g,c.b)
 }
 mint.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const stripe=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const core=limb(skeleton,orb,berry,0,.06,.04,1.06,.71,1.11)
 limb(skeleton,drum,iron,0,-.57,0,.85,.94,.69)
 limb(skeleton,drum,trim,0,-.62,0,.94,.19,.78)
 limb(skeleton,drum,berry,0,-.95,0,1.08,.52,.76)
 limb(skeleton,drum,cyan,0,-1.11,0,1,.1,.72)
 // A winding key and twin glow vents face the chase camera. Keep the space
 // above the windshield open so the seated character stays in view.
 limb(skeleton,orb,iron,0,.07,-1,.82,.66,.34)
 limb(skeleton,ring,trim,0,.05,-1.29,.58)
 const turbine=limb(skeleton,mint,stripe,0,.05,-1.325,.545)
 limb(skeleton,ring,cyan,0,.05,-1.35,.28)
 limb(skeleton,orb,trim,0,.05,-1.36,.17)
 limb(skeleton,orb,trim,0,.51,.81,.86,.18,.28)
 const sides=[-1,1].map(s=>{
  const arm=new T.Group(),shin=new T.Group()
  skeleton.add(arm,shin)
  limb(arm,orb,berry,0,0,0,.67,.58,.62)
  limb(arm,drum,trim,0,-.54,0,.34,.86)
  limb(arm,orb,iron,0,-1,0,.39)
  limb(arm,drum,berry,0,-1.53,0,.51,.94)
  limb(arm,drum,trim,0,-1.2,0,.49,.13)
  limb(arm,drum,s<0?cyan:pink,0,-1.35,0,.49,.065)
  limb(arm,drum,trim,0,-1.94,0,.55,.2)
  limb(arm,orb,vanilla,0,-2.25,.08,.44,.4,.45)
  limb(arm,orb,vanilla,-s*.3,-2.16,.32,.21)
  limb(arm,mint,stripe,0,.04,.605,.39)
  limb(arm,ring,trim,0,.04,.61,.4)
  limb(arm,ring,trim,0,-.12,-.59,.32)
  limb(arm,orb,s<0?cyan:pink,0,-.12,-.56,.28,.28,.14)
  limb(arm,orb,cyan,0,-2.17,.5,.15)
  const thigh=limb(skeleton,drum,trim,s*.67,-1.64,0,.36,1.19)
  limb(shin,drum,berry,0,-.41,0,.49,1.23)
  limb(shin,drum,trim,0,-.91,0,.51,.19)
  limb(shin,orb,iron,0,0,0,.52)
  limb(shin,mint,stripe,0,0,-.51,.38)
  limb(shin,ring,trim,0,0,-.52,.4)
  limb(shin,orb,trim,0,-1.01,.14,.6,.39,.84)
  limb(shin,orb,s<0?cyan:pink,0,-1.27,.1,.62,.12,.82)
  return {s,arm,shin,thigh}
 })
 const ripple=limb(fx,ring,cyan,0,.14,0,1);ripple.rotation.x=-pi/2
 const burst=new T.InstancedMesh(new T.OctahedronGeometry(.15),vanilla,26)
 burst.frustumCulled=false;fx.add(burst)
 const dummy=new T.Object3D()
 const beamRoot=new T.Group();scene.add(beamRoot);beamRoot.visible=false
 const beamCore=limb(beamRoot,drum,cyan,0,0,0,.14,1)
 const beamOuter=limb(beamRoot,drum,new T.MeshBasicMaterial({color:'#ff499c',opacity:.67,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,.34,1)
 const cap=limb(beamRoot,orb,pink,0,0,0,.74)
 const up=new T.Vector3(0,1,0),start=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3()
 const clear=()=>!blockers.some(b=>b&&b.height!==0&&!b.broken&&Math.hypot(vehicle.x-b.x,vehicle.z-b.z)<(b.radius||0)+3.2)
 function prepare(){
  if(pieces)return true
  const body=roadsterRoot||car.v.children.find(c=>c.userData.lacquer)
  body?.traverse(o=>{if(o.isMesh&&o.geometry?.index?.count===426144)source=o})
  if(!source)return false
  pieces=panels(T,source,car.v,root)
  return !!pieces
 }
 function toggle(){
  if(stage==='mech'){
   strike=0;stage='folding';vehicle.vx=vehicle.vz=0;tone?.(310,.26);return true
  }
  if(stage!=='car')return false
  if(Math.abs(vehicle.y||0)>.15||Math.hypot(vehicle.vx,vehicle.vz)>4){say('Land and slow down to transform');return false}
  if(!clear()){say('Find room in the street to unfold');return false}
  if(!prepare()){say('Roadster panels still loading');return false}
  for(const {shell} of pieces)shell.material=source.material
  source.visible=false;root.visible=true;vehicle.vx=vehicle.vz=0
  stage='unfolding';tone?.(160,.3);return true
 }
 function stomp(){
  if(stage!=='mech'||strike>0||vehicle.y>.3)return false
  strike=.88;tone?.(220,.13);return true
 }
 function beam(){
  if(stage!=='mech'||recharge>0)return false
  recharge=.74;ray=.4;beamRoot.visible=true
  tip.set(vehicle.x+8.5*Math.sin(vehicle.angle),car.g.position.y+.56,vehicle.z+8.5*Math.cos(vehicle.angle))
  cap.position.copy(tip);hit(tip.x,tip.z,3.4,'beam');tone?.(880,.21);return true
 }
 function land(){
  pulse=.55;fx.visible=true;fx.position.copy(car.g.position);tone?.(70,.36)
 }
 function reset(){
  if(source)source.visible=true
  if(stage!=='car')car.v.position.y=.18
  root.scale.setScalar(1);stage='car';p=amount=steps=walk=strike=recharge=pulse=ray=0
  root.visible=fx.visible=beamRoot.visible=false
 }
 function pose(index,t,x,y,z,rx=0,ry=0,rz=0){
  const {part,origin}=pieces[index]
  part.position.set(x,y,z).lerp(origin,1-t)
  part.rotation.set(rx*t,ry*t,rz*t)
 }
 function update(dt){
  clock+=dt
  if(stage==='car'){
   if(warm&&clock>1&&prepare())warm=false
   return
  }
  if(stage==='unfolding'){
   const prev=p;p=Math.min(1,p+dt/2.2)
   if(prev<.36&&p>=.36)tone?.(290,.13)
   if(prev<.64&&p>=.64)tone?.(470,.12)
   if(p===1){stage='mech';land()}
  }else if(stage==='folding'){
   p=Math.max(0,p-dt/1.35)
   if(!p){reset();return}
  }
  amount=ease(p,0,1)
  const grow=ease(p,.12,.8),spread=ease(p,.1,.58),fold=ease(p,.15,.66)
  const size=1+.8*grow
  root.scale.setScalar(size)
  const speed=Math.hypot(vehicle.vx,vehicle.vz)
  const run=ease(speed,5,16),float=ease(vehicle.y||0,.08,1.1)
  const direction=vehicle.vx*Math.sin(vehicle.angle)+vehicle.vz*Math.cos(vehicle.angle)<0?-1:1
  walk+=(clamp(speed*.33)*(1-float)-walk)*(1-Math.exp(-dt*9))
  const old=steps;steps+=Math.min(speed*.9,10.8)*dt*direction
  if(Math.floor(old/pi)!==Math.floor(steps/pi)&&walk>.4)tone?.(86,.1)
  const before=strike
  strike=Math.max(0,strike-dt);recharge=Math.max(0,recharge-dt)
  if(before>.48&&strike<=.48){land();hit(vehicle.x,vehicle.z,5.6,'stomp')}
  const lift=ease(.88-strike,0,.27)*(1-ease(.88-strike,.27,.4))
  const dip=strike>.48?0:.29*Math.sin(strike/.48*pi)
  const bob=(reducedMotion?0:.08*walk*Math.cos(steps*2)+.038*Math.sin(3*clock))
  const H=.18+grow*3.49+(reducedMotion?0:.32*Math.sin(pi*ease(p,.52,1)))+grow*(bob-dip)
  car.v.position.y=H*size;car.v.rotation.x=car.v.rotation.z=0
  skeleton.scale.set(Math.max(.001,spread),Math.max(.001,grow),Math.max(.001,spread))
  core.rotation.x=.13*run*walk;core.rotation.y=.16*walk*Math.sin(steps)
  turbine.rotation.z=reducedMotion?0:clock*.76
  pose(1,fold,0,.42,.87,1.14)
  for(let i=0;i<2;i++){
   const {s,arm,thigh,shin}=sides[i],stride=s*Math.cos(steps)*walk
   const foot=Math.max(0,Math.sin(steps)*s)*(.53+.25*run)*walk+.36*float+(s===1?lift*1.12:0)
   const kneeY=-2.08+foot*.82+(3.67-H)*grow*.55
   const ankleY=.48-H+foot
   const kneeZ=(.46+.28*run)*stride+.61*foot+.24*float
   shin.position.set(s*.87,kneeY,kneeZ)
   shin.rotation.x=Math.atan2(kneeZ-.54*stride-.28*foot,Math.max(.4,kneeY-ankleY))
   shin.scale.y=clamp((kneeY-ankleY)/1.08)+.04
   thigh.position.y=(-.97+kneeY)/2
   thigh.position.z=kneeZ*.5
   thigh.rotation.x=-Math.atan2(kneeZ,-.97-kneeY);thigh.rotation.z=s*.16
   thigh.scale.y=Math.hypot(.97+kneeY,kneeZ,.2)*1.07
   arm.position.set(s*1.48,.24,.05)
   arm.rotation.z=s*(.14+lift*.19+.43*float)
   arm.rotation.x=(.36+.28*run)*stride-(s===1&&ray>0?1.01:.11)
   pose(2+i,fold,s*.69,.63,-.74,1.04,s*-.4,s*-.21)
   pose(4+i,spread,s*1.68,-1.3,.22-(.52+.34*run)*stride,1.24+.25*stride,0,s*.16)
   pose(6+i,spread,s*.92,ankleY,.32+(.54+.29*run)*stride+.28*foot)
   pose(8+i,spread,s*1.59,.58,-.12,-.13,0,s*-.31)
  }
  if(ray>0){
   ray=Math.max(0,ray-dt);beamRoot.visible=ray>0
   sides[1].arm.updateWorldMatrix(true,false)
   start.set(0,-2.25,.46).applyMatrix4(sides[1].arm.matrixWorld)
   axis.subVectors(tip,start)
   const len=axis.length();axis.normalize()
   for(const b of [beamCore,beamOuter]){
    b.position.copy(start).lerp(tip,.5);b.scale.y=len;b.quaternion.setFromUnitVectors(up,axis)
   }
   cap.scale.setScalar(ray*2.2)
  }
  if(pulse>0){
   pulse=Math.max(0,pulse-dt);const t=1-pulse/.55
   fx.visible=pulse>0;ripple.scale.set(1+4.6*t,1+4.6*t,.2)
   for(let i=0;i<burst.count;i++){
    const a=i*2.4,r=1+t*(2+i%4)
    dummy.position.set(Math.cos(a)*r,Math.sin(t*pi)*(.5+i%5*.32),Math.sin(a)*r)
    dummy.scale.setScalar(1-t);dummy.updateMatrix();burst.setMatrixAt(i,dummy.matrix)
   }
   burst.instanceMatrix.needsUpdate=true
  }
 }
 return {toggle,stomp,beam,update,reset,get active(){return stage!=='car'},get amount(){return amount},get state(){return stage}}
}
