import {protectFootCamera} from './winter-handoff.mjs'
import {nearest,roadBase} from './woodland-story.mjs'

// Distances are scene meters. A sweet has exactly one owner from launch to pop.
const LIFE=12, RATE=.62, SEEK=19, STEP=.16
const flavours=[0xff144e,0xffc516,0x289aff]
const cream=0xffebc4,gold=0xffac3c,ink=0x230f28,mint=0x80ffdf
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>x*x*(3-2*x)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

export function createGummies({T,scene,camera,alice,blockers=[],touchLayout=false,
 getFootBlockers=()=>blockers,ground=()=>alice.g.position.y,orbit,hit,targets,toast=()=>{},tone=()=>{}}){
 const cap=touchLayout?4:6
 const pool=Array.from({length:cap},()=>({active:false,start:new T.Vector3(),end:new T.Vector3()}))
 const root=new T.Group()
 root.name='Sweet shop • Gumball familiars'
 scene.add(root)
 // A single dynamic batch holds candy, bears, sugar motes and the dotted preview.
 const sugar=new T.InstancedMesh(new T.SphereGeometry(1,12,9),
  new T.MeshStandardMaterial({roughness:.24,metalness:.04,emissive:0x221122,emissiveIntensity:.48}),cap*26+40)
 sugar.instanceMatrix.setUsage(T.DynamicDrawUsage)
 sugar.frustumCulled=false;sugar.count=0
 root.add(sugar)
 const stamp=new T.Object3D(),pigment=new T.Color()
 function sweet(x,y,z,w,h,d,color,turn=0,lean=0){
  stamp.position.set(x,y,z);stamp.scale.set(w,h,d)
  stamp.rotation.set(0,turn,lean,'YXZ');stamp.updateMatrix()
  sugar.setMatrixAt(sugar.count,stamp.matrix)
  sugar.setColorAt(sugar.count++,pigment.setHex(color))
 }
 // Floating confectioner's globe nestled at Alice's shoulder.
 const pot=new T.Group()
 pot.name='Gumball dispenser'
 root.add(pot)
 const brass=new T.MeshStandardMaterial({color:gold,metalness:.56,roughness:.23,emissive:0x351200})
 const enamel=new T.MeshStandardMaterial({color:0xc62251,roughness:.21,metalness:.22})
 const glow=new T.MeshBasicMaterial({color:mint})
 const glass=new T.MeshStandardMaterial({color:0x9dfffe,roughness:.15,transparent:true,opacity:.26,depthWrite:false})
 function attach(geo,mat,y,z,rx=0){
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(0,y,z);mesh.rotation.x=rx;pot.add(mesh)
 }
 // Peppermint glaze wraps the dispenser and its hand grip.
 const paint=document.createElement("canvas")
 paint.width=paint.height=128
 const ctx=paint.getContext("2d")
 ctx.fillStyle="#bb123b";ctx.fillRect(0,0,128,128)
 for(let i=-128;i<256;i+=64){
  ctx.fillStyle="#ffe5b9";ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+22,0);ctx.lineTo(i+150,128);ctx.lineTo(i+128,128);ctx.fill()
 }
 const syrup=new T.CanvasTexture(paint);syrup.colorSpace=T.SRGBColorSpace
 const mintStripe=new T.MeshStandardMaterial({map:syrup,metalness:.14,roughness:.21})
 attach(new T.CylinderGeometry(.055,.073,.27,12),mintStripe,-.26,0,.1)
 attach(new T.SphereGeometry(.075,10,8),brass,-.397,-.01)
 attach(new T.CylinderGeometry(.125,.142,.21,16),mintStripe,-.04,.228,Math.PI/2)
 const hoop=new T.TorusGeometry(.173,.023,6,20)
 attach(new T.CylinderGeometry(.145,.185,.24,16),enamel,-.04,0)
 attach(hoop,brass,-.15,0,Math.PI/2)
 attach(hoop,brass,.063,0,Math.PI/2)
 attach(new T.SphereGeometry(.202,18,12),glass,.184,0)
 attach(new T.CylinderGeometry(.071,.126,.055,16),brass,.36,0)
 attach(new T.SphereGeometry(.05,10,8),enamel,.413,0)
 attach(new T.CylinderGeometry(.16,.097,.25,16),brass,-.04,.23,Math.PI/2)
 attach(hoop,glow,-.04,.36)
 const marker=new T.Mesh(new T.RingGeometry(.395,.445,36),new T.MeshBasicMaterial({
  color:mint,side:T.DoubleSide,transparent:true,opacity:.95,depthTest:false,depthWrite:false
 }))
 marker.rotation.x=-Math.PI/2;marker.renderOrder=330;root.add(marker)
 marker.visible=pot.visible=false
 const aimDot=globalThis.document?.createElement('div')
 if(aimDot){
  aimDot.id='gummy-aim'
  aimDot.setAttribute('aria-hidden','true')
  aimDot.style.cssText='position:fixed;pointer-events:none;z-index:9;width:22px;aspect-ratio:1;left:50%;top:50%;transform:translate(-50%,-50%);border:2px solid #fff0c8;box-shadow:0 0 0 1px #32172b,0 0 10px #100818aa;border-radius:50%;background:radial-gradient(circle,#fff 0 2px,#331025 2px 3px,transparent 3px)'
  aimDot.hidden=true;document.body.append(aimDot)
 }
 const aimFrom=new T.Vector3(),land=new T.Vector3(),center=new T.Vector3(),view=new T.Vector3()
 const focus=new T.Vector3(),temp=new T.Vector3(),backup=camera.position.clone(),orientation=camera.quaternion.clone()
 let aiming=false,blend=0,cool=0,serial=0,pops=0,clock=0,pending=false,held=false,restoreNeeded=false
 let yaw=0,pitch=0,lastWarn=-5
 let chaos=()=>false,mode=0,owned=0,throwAge=1,arm,elbow,repeat=false
 const toys=['','Gumball rocket','Gummy bears']
 const spots=[-331,-309].map((z,i)=>{
  const g=new T.Group()
  const tex=new T.TextureLoader().load(i?'rocket.svg':'bear.svg')
  tex.colorSpace=T.SRGBColorSpace
  const icon=new T.Sprite(new T.SpriteMaterial({map:tex,toneMapped:false,depthWrite:false}))
  icon.scale.setScalar(1.28);g.add(icon)
  
  


  const halo=new T.Mesh(new T.TorusGeometry(.65,.05,6,24),brass)
  g.add(halo);g.position.set(nearest(0,z),roadBase(z)+1,z);scene.add(g)
  return g
 })
 const carousel=new T.Group();pot.add(carousel);carousel.position.set(0,-.04,.36)
 for(let i=0;i<5;i++){
  const bead=new T.Mesh(new T.SphereGeometry(.065,8,6),i%2?enamel:glow)
  bead.position.set(.125*Math.cos(i*1.257),.125*Math.sin(i*1.257),.06)
  carousel.add(bead)
 }
 const swap=document.createElement('button')
 swap.type='button';swap.hidden=true
 document.getElementById('toys')?.append(swap)
 function cycle(){if(owned===3){mode=3-mode;repeat=false;toast(toys[mode]+' selected',1)}}
 swap.onclick=cycle
 window.addEventListener('keydown',e=>{if(!swap.hidden&&!e.repeat&&e.code==='KeyR')cycle()})
 document.getElementById('toyShoot')?.addEventListener('pointerdown',()=>{if(mode===2)repeat=true})
 window.addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS'&&e.button===0&&mode===2)repeat=true})
 for(const ev of ['pointerup','pointercancel','blur'])window.addEventListener(ev,()=>repeat=false)
 function aim(on){aiming=!!on&&!!mode}
 function fire(){
  if(!mode){toast('Collect the glowing sweets along the forest road',2);return false}
  if(cool>0||pending)return false
  if(!pool.some(s=>!s.active)){
   if(clock-lastWarn>1){toast('All gummies are out for a stroll!',1.35);lastWarn=clock}
   return false
  }
  pending=true;return true
 }
 let palm
 const palmPoint=new T.Vector3()
 const upperRest=new T.Quaternion(),lowerRest=new T.Quaternion()
 let throwing=false
 function restore(){
  if(throwing){arm.quaternion.copy(upperRest);elbow?.quaternion.copy(lowerRest);throwing=false}
  if(!restoreNeeded)return
  camera.position.copy(backup);camera.quaternion.copy(orientation);restoreNeeded=false
 }
 function getY(x,z){
  const h=ground(x,z)
  return Number.isFinite(h)?h:alice.g.position.y
 }
 function parabola(a,b,t){
  temp.lerpVectors(a,b,t)
  temp.y+=4*t*(1-t)*(.72+.075*dist(a,b))
  return temp
 }
 function shoulder(dt,onFoot){
  if(!onFoot){aiming=pending=false;blend=0}
  held=onFoot&&(aiming||pending)
  blend+=(Number(held)-blend)*(1-Math.exp(-dt*19))
  if(!held&&blend<.018)blend=0
  marker.visible=held;pot.visible=blend>0
  if(aimDot)aimDot.hidden=!held
  if(!blend)return
  const rig=orbit?.()
  camera.getWorldDirection(view)
  yaw=rig?.yaw??Math.atan2(view.x,view.z)
  pitch=clamp(rig?.pitch??Math.asin(-view.y),-.15,.86)
  const dx=Math.sin(yaw),dz=Math.cos(yaw),offset=camera.aspect<.85?.46:.79
  focus.set(alice.x,alice.g.position.y+1.55,alice.z)
  center.copy(focus)
  center.x-=dz*offset;center.z+=dx*offset
  const behind=camera.aspect<.85?3.95:2.6
  view.set(center.x-dx*behind,center.y+.16+behind*Math.tan(pitch),center.z-dz*behind)
  const solids=getFootBlockers()||blockers
  backup.copy(camera.position);orientation.copy(camera.quaternion);restoreNeeded=true
  camera.position.lerp(view,blend)
  protectFootCamera(camera.position,focus,solids)
  camera.position.y=Math.max(camera.position.y,alice.g.position.y+.35)
  const range=clamp(1.65/Math.tan(Math.max(.075,pitch)),1.8,21)
  land.set(center.x+dx*range,0,center.z+dz*range)
  land.y=getY(land.x,land.z)+.045
  camera.lookAt(land);camera.quaternion.slerp(orientation,1-blend)
  if(held)alice.g.rotation.y=yaw
  if(!palm&&held)alice.g.traverse(o=>{
   if(!o.isBone)return
   if(/RightArm$/i.test(o.name))arm=o
   if(/RightForeArm$/i.test(o.name))elbow=o
   if(/RightHand$/i.test(o.name))palm=o
  })
  if(arm&&onFoot){
   upperRest.copy(arm.quaternion);if(elbow)lowerRest.copy(elbow.quaternion);throwing=true
   const recoil=throwAge<.38?Math.sin(Math.PI*throwAge/.38):0
   arm.rotateZ((.78+.15*recoil)*blend);arm.rotateY(-(.82+.14*recoil)*blend)
   elbow?.rotateY(-.55*blend)
  }
  pot.position.set(focus.x-.58*dz+.24*dx,focus.y-.23+Math.sin(clock*5)*.02,focus.z+.58*dx+.24*dz)
  pot.rotation.set(pitch,yaw,0,'YXZ');pot.scale.setScalar(.88*blend)
  if(palm&&onFoot){
   palm.getWorldPosition(palmPoint)
   pot.position.copy(palmPoint).add(temp.set(0,.27,.01).multiplyScalar(.88*blend).applyQuaternion(pot.quaternion))
  }
  // Each detail is tinted independently without adding a separate material.
  for(let j=0;j<14;j++){
   const radius=j<9?.112:.086
   temp.set(Math.cos(j*2.39)*radius,.13+(j%3)*.058,Math.sin(j*2.39)*radius)
   temp.multiplyScalar(.88*blend).applyQuaternion(pot.quaternion).add(pot.position)
   const r=.049*blend;sweet(temp.x,temp.y,temp.z,r,r,r,flavours[j%3])
  }
  if(!held)return
  aimFrom.set(0,-.04,.39).multiplyScalar(.88*blend).applyQuaternion(pot.quaternion).add(pot.position)
  // Sweep the intended arc against the existing blocker discs. Stop short of walls.
  for(let j=1;j<=16;j++){
   const v=parabola(aimFrom,land,j/16)
   if(solids.some(b=>v.y<(b.height??24)&&Math.abs(v.x-b.x)<b.radius+.09&&Math.hypot(v.x-b.x,v.z-b.z)<b.radius+.09)){
    land.lerpVectors(aimFrom,land,(j-1)/16)
    land.y=getY(land.x,land.z)+.045
    break
   }
  }
  marker.position.copy(land);marker.scale.setScalar(1+.08*Math.cos(clock*8))
  for(let j=1;j<12;j++){
   const v=parabola(aimFrom,land,j/12)
   sweet(v.x,v.y,v.z,.032,.032,.032,j%2?mint:cream)
  }
  if(pending){
   pending=false
   const a=pool.find(s=>!s.active)
   if(!a)return
   Object.assign(a,{active:true,age:0,flight:.32+dist(land,aimFrom)*.023,stage:'sweet',yaw:yaw+Math.PI,
    x:aimFrom.x,y:aimFrom.y,z:aimFrom.z,flavour:serial++%3,target:null,seek:0,pop:0})
   a.kind=mode;throwAge=0
   a.start.copy(aimFrom);a.end.copy(land);cool=mode===1?RATE:.23;tone(mode===1?330:660,.09)
   if(!arm)alice.g.traverse(o=>{if(!o.isBone)return;if(/RightArm$/i.test(o.name))arm=o;if(/RightForeArm$/i.test(o.name))elbow=o})
  }
 }
 function drawBear(a,t){
  const color=flavours[a.flavour],phase=t*13,scale=smooth(clamp(t/.48))
  const width=.48+.52*scale+.19*Math.cos(t*18)*Math.exp(-t*3)
  const height=.55+.45*scale-.25*Math.cos(t*18)*Math.exp(-t*3)
  const bob=Math.abs(Math.sin(phase))*.088
  const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
  function blob(x,y,z,w,h,d,tint,roll=0){
   sweet(a.x+(x*c+z*s)*width,a.y+y*height+bob,a.z+(-x*s+z*c)*width,w*width,h*height,d*width,tint,a.yaw,roll)
  }
  blob(0,.51,0,.36,.43,.29,color,Math.sin(phase)*.18)
  blob(0,.5,.224,.205,.254,.1,cream)
  blob(0,1.02,0,.44,.395,.34,color)
  for(const side of [-1,1]){
   const swing=Math.sin(phase)*side
   blob(side*.304,1.305,0,.156,.16,.122,color)
   blob(side*.304,1.315,.081,.09,.099,.065,cream)
   blob(side*.37,.61,-swing*.14,.124,.227,.13,color,side*.49)
   blob(side*.2,.15+Math.max(0,swing)*.126,swing*.2,.165,.158,.205,color)
   if(t>.14){
    const eye=clamp((t-.14)*6)
    blob(side*.158,1.08,.29,.084*eye,.115*eye,.06,ink)
    blob(side*.149,1.125,.344,.033*eye,.037*eye,.02,0xffffff)
    blob(side*.265,.94,.238,.071,.035,.038,0xff6387)
   }
  }
  blob(0,.915,.313,.155,.111,.067,cream)
  blob(0,.957,.374,.059,.046,.034,ink)
  blob(0,.864,.369,.046,.023,.016,ink)
 }
 function update(dt,onFoot){
  dt=clamp(dt,0,.1)
  clock+=dt;cool=Math.max(0,cool-dt);sugar.count=0
  if(chaos()&&owned!==3){owned=3;mode=2}
  spots.forEach((g,i)=>{
   g.visible=!(owned&(2>>i))
   if(!g.visible)return
   g.rotation.y=.7*Math.sin(clock*2);g.position.y=roadBase(g.position.z)+1+.14*Math.sin(clock*3)
   if(dist(g.position,alice.g.position)<3.4){
    owned|=2>>i;mode=2-i;g.visible=false;tone(i?988:784,.2);toast(toys[mode]+' collected · Aim • Shoot',2)
   }
  })
  swap.hidden=!onFoot||owned!==3
  if(!swap.hidden&&swap.textContent!==toys[3-mode])swap.textContent=toys[3-mode]
  const shoot=document.getElementById('toyShoot')
  if(onFoot&&shoot){
   shoot.dataset.candy=mode===2?'bear':'rocket'
   shoot.setAttribute('aria-label','Shoot '+toys[mode])
   shoot.disabled=!mode
  }else if(shoot){delete shoot.dataset.candy;shoot.disabled=false;shoot.removeAttribute('aria-label')}
  carousel.visible=mode===2;carousel.rotation.z=clock*(repeat?14:2)
  if(!onFoot)repeat=false
  if(repeat&&cool===0&&pool.some(a=>!a.active))fire()
  shoulder(dt,onFoot)
  throwAge+=dt
  for(const a of pool){
   if(!a.active)continue
   a.age+=dt
   const t=a.age-a.flight,color=flavours[a.flavour]
   if(t<0){
    const p=parabola(a.start,a.end,a.age/a.flight)
    a.x=p.x;a.y=p.y;a.z=p.z
    sweet(a.x,a.y,a.z,.22,.22,.22,color)
    sweet(a.x,a.y,a.z,.235,.053,.235,cream,0,t*12)
    continue
   }
   if(a.stage==='sweet'){a.stage='wobble';a.x=a.end.x;a.z=a.end.z;a.y=a.end.y;tone(420,.09)
    if(a.kind===1){a.stage='pop';pops++;hit(a.x,a.z,3.4,'gummy');tone(196,.18)}
   }
   if(t>.68&&a.stage==='wobble')a.stage='waddle'
   if(a.stage==='waddle'){
    a.seek-=dt
    if(a.seek<=0){
     a.target=null;a.seek=STEP
     let best=SEEK
     for(const p of targets()||[]){
      const d=dist(a,p)
      if(d<best){a.target=p;best=d}
     }
    }
    const b=a.target
    if(b){
     const d=dist(a,b),angle=Math.atan2(b.x-a.x,b.z-a.z)
     a.yaw+=Math.atan2(Math.sin(angle-a.yaw),Math.cos(angle-a.yaw))*(1-Math.exp(-dt*9))
     if(d<.92){
      a.stage='pop';pops++;hit(a.x,a.z,1.75,'gummy');tone(890,.1)
     }else{
      const step=Math.min(d,dt*4.25)
      a.x+=Math.sin(angle)*step;a.z+=Math.cos(angle)*step
     }
    }else{
     a.yaw+=dt*.9;a.x+=Math.sin(a.yaw)*dt*.55;a.z+=Math.cos(a.yaw)*dt*.55
    }
    a.y=getY(a.x,a.z)
   }
   if(a.age>LIFE-.38)a.stage='pop'
   if(a.stage==='pop'){
    a.pop+=dt
    const u=a.pop/.37
    if(u>=1||a.age>=LIFE){a.active=false;continue}
    for(let j=0;j<15;j++){
     const r=.094*(1-u),angle=j*2.4
     sweet(a.x+Math.sin(angle)*u*1.5,a.y+.4+u*(3+j%4)-4*u*u,a.z+Math.cos(angle)*u*1.5,r,r*1.7,r,j%2?color:cream,angle,u*11)
    }
   }else drawBear(a,t)
  }
  sugar.visible=sugar.count>0
  if(sugar.visible){sugar.instanceMatrix.needsUpdate=true;sugar.instanceColor.needsUpdate=true}
 }
 function reset(){
  repeat=false;throwAge=1;swap.hidden=true
  if(alice.g.position.z<-340)owned=mode=0
  aiming=held=pending=restoreNeeded=false;cool=serial=pops=blend=0;lastWarn=-5
  for(const a of pool)a.active=false
  marker.visible=pot.visible=sugar.visible=false;sugar.count=0
  if(aimDot)aimDot.hidden=true
 }
 function snapshot(){
  const bears=pool.filter(s=>s.active).map(({stage,x,y,z,flavour})=>({stage,x,y,z,flavour}))
  return {aiming,owned,mode:toys[mode],cap,active:bears.length,pops,bears,landing:held?land.toArray():null}
 }
 return {get hasCandy(){return !!owned},setChaos:fn=>chaos=fn,aim,fire,update,reset,restore,get aiming(){return aiming},snapshot}
}
