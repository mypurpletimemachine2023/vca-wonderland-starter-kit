// Crooked Tea Market. The staffed cart and the display stall are separate.
// All moving set pieces share five instanced batches. Only moving pieces
// rewrite transforms. Resets rewind the pieces instead of rebuilding them.
export function createMarket({T,scene,blockers,damage,toast,tone,touchLayout,react}){
 const root=new T.Group(),vendor=new T.Group(),actors=[],pieces=[],draws=new Map()
 root.name="Tea Tax • Crooked Market";vendor.name='Tea Vendor';scene.add(root)
 vendor.position.set(-40.1,.09,-38.8);vendor.rotation.y=1.86;root.add(vendor)
 const red=0xa71d40,coral=0xf15d4e,ivory=0xffefd0,gold=0xf4b344,cream=0xfff5f5,rose=0xff719e
 const teal=0x157b78,deep=0x143242,cocoa=0x592420,biscuit=0xdb853d,crust=0x99441e
 const geometry={
  box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,10,7),
  ring:new T.TorusGeometry(.38,.12,6,18),cone:new T.CylinderGeometry(.26,.5,1,14),
  bun:new T.CylinderGeometry(.5,.5,1,16)
 }
 const material=new T.MeshStandardMaterial({roughness:.56,metalness:.06,vertexColors:false})
 const a=new T.Object3D(),mat=new T.Matrix4(),color=new T.Color()
 function joint(parent,x,y,z,yaw=0){
  const o=new T.Group();o.position.set(x,y,z);o.rotation.y=yaw;parent.add(o);return o
 }
 function add(o,k,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const arr=draws.get(k)||[];draws.set(k,arr)
  a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(rx,ry,rz);a.updateMatrix()
  arr.push({o,c,local:a.matrix.clone()})
 }
 const box=(o,...v)=>add(o,'box',...v),ball=(o,...v)=>add(o,'ball',...v)
 function heart(o,x,y,z,r,c){
  box(o,c,x,y,z,.67*r,.67*r,.1*r,0,0,.785)
  for(const k of [-1,1])ball(o,c,x+k*.23*r,y+.22*r,z,.66*r,.66*r,.13*r)
 }
 function seal(o,x,y,z,r){
  add(o,'bun',gold,x,y,z,r,.09,r,Math.PI/2)
  add(o,'bun',ivory,x,y,z+.045,r*.88,.06,r*.88,Math.PI/2)
  heart(o,x,y,z+.085,r*.54,red)
 }
 function donut(o,x,y,z,r,c){
  add(o,'ring',biscuit,x,y,z,r,r,r)
  add(o,'ring',c,x,y,z+.075,r*.98,r*.98,r*.86)
  for(let i=0;i<9;i++){
   const t=i*2.4
   box(o,[ivory,teal,gold,red][i%4],x+r*.38*Math.cos(t),y+r*.38*Math.sin(t),z+.075+r*.098,r*.118,r*.035,.034,0,0,t*.7)
  }
 }
 // The supplied painted portrait floats over the matching physical costume.
 const figure=joint(vendor,0,0,0)
 add(figure,'cone',coral,0,.72,0,1.15,1.12,1.05)
 add(figure,'cone',teal,0,1.24,0,.69,.75,.6)
 add(figure,'bun',gold,0,.22,0,1.16,.08,1.06)
 box(figure,ivory,0,.73,.406,.59,.88,.045,-.26)
 heart(figure,0,.61,.49,.29,red)
 for(const k of [-1,1]){
  ball(figure,ivory,.38*k,1.46,0,.42,.46,.45)
  ball(figure,0xeeb186,.43*k,1.27,.21,.22,.49,.24,-1.1)
  ball(figure,cocoa,.25*k,.13,.16,.35,.28,.48)
 }
 add(figure,'bun',gold,0,1.35,.56,.97,.05,.73)
 add(figure,'cone',ivory,-.15,1.48,.61,.24,.22,.24,0,0,Math.PI)
 add(figure,'ring',gold,.015,1.5,.61,.18,.18,.12)
 box(figure,ivory,.25,1.6,.54,.32,.56,.04,-.11)
 heart(figure,.25,1.56,.585,.16,red)
 for(let i=0;i<3;i++)box(figure,cocoa,.25,1.72+i*.04,.56,.22,.018,.01)
 if(typeof document!=='undefined'){
  const tex=new T.TextureLoader().load('expressions/20.webp')
  tex.colorSpace=T.SRGBColorSpace
  const face=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.05}))
  face.scale.set(1.3,1.3,1);face.position.set(0,2.02,.025)
  figure.add(face)
 }
 // A mission-safe buffer. No destructible item references these blockers.
 blockers.push({x:-42,z:-39,radius:1.47,height:3.2},{x:-40.1,z:-38.8,radius:.44,height:2.4})
 let time=0,destroyed=0,lastSource='',lastSound=-10,lastReward=-10,alert=0,dirty=true
 const idleVelocity={vx:0,vz:0},ground=.107
 function piece(p,o,motion){
  pieces.push({p,o,motion,pos:o.position.clone(),rot:o.rotation.clone()})
 }
 function actor(name,x,z,radius,weight){
  const p={name,x,z,radius,weight,age:-1,wait:Infinity}
  actors.push(p)
  p.brk=damage.registerMarket({kind:name,x,z,radius,weight,collapse(){
   p.age=0;p.wait=Infinity;destroyed++;dirty=true
   if(p.index!=null){
    for(const q of actors)if(q.age<0&&q.index!=null){
     q.wait=Math.min(q.wait,.14*Math.abs(q.index-p.index))
    }
   }
  }})
  return p
 }
 // Step the line off the direct driving lane to leave a clean story route.
 for(let i=0;i<5;i++){
  const x=-34.7+i*.98,z=-43.5+i*.89,p=actor('Sugar card',x,z,.54,1)
  p.index=i
  const o=joint(root,x,ground,z,.78)
  piece(p,o,'card')
  box(o,cocoa,0,1.19,0,1.47,2.38,.17)
  box(o,gold,0,1.22,0,1.44,2.35,.18)
  box(o,ivory,0,1.22,0,1.34,2.25,.19)
  for(const k of [-1,1]){
   const side=joint(o,0,1.18,k*.097,k===1?0:Math.PI)
   if(i%2===0)heart(side,0,0,.012,.95,red)
   else box(side,deep,0,0,.01,.75,.75,.06,0,0,.785)
   for(const s of [-1,1]){
    heart(side,.46*s,.89*s,.008,.22,red)
    box(side,gold,.58*s,0,.008,.03,1.35,.02)
   }
  }
 }
 // Collapsing display, independent of the vendor's intact cart.
 const stall=actor('Tart stall',-31,-36,1.48,3)
 const kiosk=joint(root,stall.x,ground,stall.z,-1.96)
 const counter=joint(kiosk,0,0,0),canopy=joint(kiosk,0,3.03,0)
 piece(stall,counter,'fold');piece(stall,canopy,'roof')
 box(counter,teal,0,.65,0,3.43,1.3,1.44)
 box(counter,gold,0,1.29,0,3.6,.15,1.6)
 for(const k of [-1,1]){
  box(counter,gold,k*1.53,1.51,0,.13,3.02,.13)
  add(counter,'bun',cocoa,k*1.25,.45,.73,.81,.18,.81,Math.PI/2)
  seal(counter,k*1.25,.45,.85,.64)
 }
 seal(counter,0,.72,.77,.82)
 for(let i=-3;i<=3;i++){
  const c=i%2?cream:coral
  box(canopy,c,i*.54,0,0,.54,.16,2.27,.14)
  ball(canopy,c,i*.54,-.25,1.11,.555,.59,.15)
  if(i%2===0)donut(counter,i*.53,1.64,.41,.55,i===0?rose:cream)
 }
 // Each column and row is its own cookie slab with glaze, sprinkles and trim.
 const facade=actor('Biscuit palace',-29.7,-30.6,2.04,5)
 const facadeRoot=joint(root,facade.x,ground+.04,facade.z,-1.82)
 for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
  const o=joint(facadeRoot,i*1.62,.94+j*1.86,0)
  piece(facade,o,'cookie')
  box(o,crust,0,0,0,1.62,1.85,.84)
  box(o,biscuit,0,0,.13,1.55,1.77,.79)
  for(const k of [-1,1]){
   for(const s of [-1,1])ball(o,crust,k*.61,s*.65,.53,.12,.12,.05)
   box(o,cream,k*.71,0,.53,.09,1.71,.105)
  }
  box(o,cream,0,.81,.51,1.62,.18,.25)
  for(let k=-2;k<=2;k++)ball(o,cream,k*.3,.75,.55,.32,.34+.12*Math.cos(k*8+i),.25)
  if(j===0&&i===0){
   box(o,cocoa,0,-.08,.56,1,1.65,.14)
   seal(o,0,.15,.67,.64)
  }else if(j===2){
   donut(o,0,.02,.57,1.14,i===0?rose:cream)
   ball(o,i===0?red:teal,0,1.23,0,.92,.89,.91)
  }else{
   box(o,cocoa,0,-.08,.54,.92,1.1,.12)
   box(o,0xffbb48,0,-.08,.61,.78,.94,.06)
   box(o,crust,0,-.08,.65,.07,.95,.08)
   box(o,crust,0,-.08,.65,.79,.06,.08)
  }
 }

 // Upload each geometry once. Per-frame work is limited to animated pieces.
 for(const [k,arr] of draws){
  const m=new T.InstancedMesh(geometry[k],material,arr.length)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.name='Tea Market • '+k
  arr.forEach((r,i)=>m.setColorAt(i,color.setHex(r.c)))
  // Fixed conservative bounds cover all falling chunks.
  m.boundingSphere=new T.Sphere(new T.Vector3(-35,3,-37),18)
  arr.mesh=m;arr.idleCount=arr.filter(e=>e.o===figure).length;root.add(m)
 }
 function redraw(onlyVendor=false){
  if(onlyVendor)figure.updateWorldMatrix(true,true)
  else root.updateMatrixWorld(true)
  for(const entries of draws.values()){
   const m=entries.mesh
   const count=onlyVendor?entries.idleCount:entries.length
   if(!count)continue
   for(let i=0;i<count;i++){
    const e=entries[i];m.setMatrixAt(i,mat.multiplyMatrices(e.o.matrixWorld,e.local))
   }
   m.instanceMatrix.clearUpdateRanges()
   m.instanceMatrix.addUpdateRange(0,count*16)
   m.instanceMatrix.needsUpdate=true
  }
  dirty=false
 }
 function strike(p,source,v=idleVelocity){
  if(p.age>=0)return false
  // A domino row earns a single jackpot and a single police response.
  const report=p.index==null||time-lastReward>.91
  if(!p.brk(v,report))return false
  if(report)lastReward=time
  if(source!=='chain')lastSource=source
  if(time-lastSound>.115){
   lastSound=time;tone?.(p.index!=null?280+p.index*80:p===stall?184:112,.125)
  }
  return true
 }
 function hit(x,z,radius,source='gummy'){
  let changed=false
  for(const p of actors){
   if(p.age>=0||Math.hypot(x-p.x,z-p.z)>radius+p.radius)continue
   changed=strike(p,source)||changed
   if(p.index!=null||source==='gummy')break
  }
  return changed
 }
 const clamp=n=>Math.min(1,Math.max(0,n))
 function animate({p,o,motion,pos,rot}){
  const t=p.age
  if(t<0||t>1.9)return
  dirty=true
  const k=clamp(t/.75)
  if(motion==='card'){
   o.rotation.x=rot.x+1.54*clamp(t/.24)**1.5
   o.position.y=pos.y+.08*clamp(t/.2)
  }else if(motion==='fold'){
   o.rotation.z=.74*k
   o.scale.y=1-.86*k
  }else if(motion==='roof'){
   o.position.y=pos.y-2.42*k*k
   o.position.x=1.14*k
   o.rotation.z=-.51*k
  }else{
   const u=Math.max(0,t-(pos.x+2)*.051),sign=pos.x<0?-1:1
   o.position.set(pos.x*(1+.4*u),Math.max(.42,pos.y+u*(4-.32*pos.y)-11*u*u),.9*u+.43*pos.y*u)
   o.rotation.x=-1.25*u;o.rotation.y=sign*1.2*u
  }
  const shrink=clamp(1-(t-1.15)/.56)
  o.scale.x=o.scale.z=shrink
  o.scale.y=(motion==='fold'?1-.86*k:1)*shrink
 }
 function update(dt,v,driving){
  time+=dt
  const speed=driving?Math.hypot(v.vx,v.vz):0
  const near=Math.abs(v.z+37)<56&&Math.abs(v.x+35)<52
  const idle=near&&Math.floor(time*24)!==Math.floor((time-dt)*24)
  if(idle){
   figure.position.y=.032*Math.sin(time*2.7)
   figure.rotation.z=.033*Math.sin(time*1.6)
  }
  for(const p of actors){
   if(p.age>=0){p.age+=dt;continue}
   if(Number.isFinite(p.wait)){
    p.wait-=dt
    if(p.wait<=0)strike(p,'chain')
   }else if(speed>=3.6&&v.y<2.4&&Math.hypot(v.x-p.x,v.z-p.z)<p.radius+1.24){
    strike(p,'car',v)
   }
  }
  if(destroyed){
   for(const r of pieces)animate(r)
   const percent=Math.round(destroyed*100/actors.length)
   const stage=percent===100?3:percent>=70?2:percent>=14?1:0
   if(stage>alert){
    alert=stage
    react?.(percent)
   }
  }
  if(dirty)redraw()
  else if(idle)redraw(true)
 }
 function reset(){
  time=alert=destroyed=0;lastSound=lastReward=-10;lastSource=''
  for(const p of actors){p.age=-1;p.wait=Infinity}
  for(const r of pieces){
   r.o.position.copy(r.pos);r.o.rotation.copy(r.rot);r.o.scale.setScalar(1)
  }
  figure.position.y=figure.rotation.z=0;redraw()
 }
 const targets=()=>actors.filter(p=>p.age<0).map(({name,x,z})=>({name,x,z}))
 const snapshot=()=>({destroyed,total:actors.length,percent:Math.round(destroyed*100/actors.length),lastSource,alert,targets:targets()})
 reset()
 return {vendor,hit,targets,update,reset,snapshot}
}

