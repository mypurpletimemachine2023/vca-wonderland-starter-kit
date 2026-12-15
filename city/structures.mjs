// The Market Cut. Fracture state owns the collision change. Crumbs are cosmetic.
export function createStructures({T,scene,blockers,vehicle:v,toast,tone,touchLayout,reducedMotion=false,damage}){
 const X=-35,red=0xc22048,ivory=0xfff4db,biscuit=0xd88a43,edge=0x853a24,gold=0xfccb5d,
       cocoa=0x4a1928,icing=0xff80a2,green=0x207970,cut=0x36ffef
 const group=new T.Group()
 group.name='Crooked Market • Royal service cut'
 scene.add(group)
 const parts=[],solids=[],probe=new T.Object3D(),colour=new T.Color()
 function gate(id,name,z,height){
   const a={id,name,x:X,z,height,panels:[],state:'intact',clock:0,open:false}
   for(let i=-2;i<=2;i++){
     const b={x:X+1.23*i,z,radius:.64,height}
     a.panels.push(b);solids.push(b)
   }
   if(damage)a.reward=damage.registerMarket({kind:name,x:X,z,radius:2.6,weight:id==='jail'?4:2,collapse(){if(!a.open)open(a)}})
   return a
 }
 const fence=gate('fence','Peppermint fence',-41,1.95)
 const stall=gate('stall','Jam cart',-33,2.95)
 const jail=gate('jail','Graham jail gate',-25,4.8)
 const gates=[fence,stall,jail]
 function block(a,c,x,y,z,w,h,d,rz=0,mode='panel'){
   parts.push({a,c,x,y,z,w,h,d,rz,mode})
 }
 for(const a of gates){
   const panel=(...args)=>block(a,...args)
   const fixed=(c,x,y,z,w,h,d,r=0)=>panel(c,x,y,z,w,h,d,r,'fixed')
   // Static glaze-topped remnants frame the 6.4 m route after demolition.
   for(const s of [-1,1]){
     const x=3.62*s,H=a.height+.32
     solids.push({x:X+x,z:a.z,radius:.45,height:H})
     fixed(cocoa,x,.18,0,1,.33,1)
     fixed(gold,x,.43,0,.9,.16,.9)
     fixed(a===jail?edge:green,x,H/2,0,.72,H,.68)
     for(let j=0;j<4;j++) fixed(a===jail?biscuit:red,x,.67+j*(H-.67)/4,-.36,.73,.28,.13)
     fixed(gold,x,H,0,.97,.19,.87)
     fixed(ivory,x,H+.14,0,1,.17,.92)
     fixed(red,x,H+.47,0,.49,.49,.49,.785)
     // Inward arrows repeat on the reverse side.
     for(const t of [-1,1])for(const q of [-1,1]){
       fixed(gold,x,1.41+.15*q,t*.46,.41,.1,.08,s*q*.79)
     }
     // Amber lightning bolts appear only during the crack phase.
     for(let i=0;i<5;i++)for(const k of [-1,1]){
       const h=a.height/5
       panel(i%2?gold:ivory,s*.93,h*(i+.52),k*.67,.115,h*1.3,.07,(i%2?.59:-.59)*s,'crack')
     }
   }
 }
 for(let i=-4;i<=4;i++){
   const x=i*.715,h=1.33+.34*Math.cos(i*1.47)
   block(fence,ivory,x,h/2,0,.42,h,.25)
   for(let j=0;j<3;j++)for(const k of [-1,1])
     block(fence,red,x,.26+j*.37,k*.137,.47,.16,.045,.46)
   block(fence,gold,x,h,0,.47,.1,.32)
   block(fence,red,x,h+.16,0,.25,.25,.25,.785)
 }
 for(const y of [.34,1])block(fence,red,0,y,.22,6.7,.18,.14)
 for(const s of [-1,1]){
   block(stall,green,s*1.56,.57,0,3.12,1.08,.84)
   block(stall,gold,s*1.56,1.15,0,3.19,.14,1.04)
   block(stall,cocoa,s*2.83,1.72,0,.16,2.4,.16)
   for(let i=0;i<4;i++){
     const x=s*(.38+i*.67)
     block(stall,i%2?ivory:icing,x,1.46,0,.52,.5,.6)
     block(stall,red,x,1.74,0,.55,.08,.6)
   }
 }
 for(let i=-5;i<=5;i++){
   block(stall,i%2?red:ivory,i*.6,2.8,0,.61,.25,1.42)
   block(stall,i%2?red:ivory,i*.6,2.57,-.6,.6,.3,.2)
 }
 for(let i=-3;i<=3;i++){
   block(stall,i%2?red:icing,i*.73,.055,.45*Math.sin(i),1.05,.05,2.55+Math.cos(i),0,'jam')
 }
 // Cracker masonry, prison bars, chocolate voussoirs and royal keystone.
 for(let j=0;j<4;j++)for(let i=-2;i<=2;i++){
   const x=1.31*i,y=.575+j*1.15
   if(i===0&&j===1||Math.abs(i)<=1&&j===2){
     for(const side of [-1,1])block(jail,gold,x+side*.28,y,0,.11,1.15,.17)
     block(jail,edge,x,y+.52,0,1.32,.12,.32)
   }else{
     block(jail,edge,x,y,0,1.31,1.15,.66)
     block(jail,biscuit,x,y,-.32,1.24,1.08,.13)
     block(jail,ivory,x,y+.46,-.405,1.28,.12,.1)
     for(const s of [-1,1])for(const t of [-1,1])block(jail,edge,x+s*.36,y+t*.23,-.39,.11,.11,.06,.785)
   }
 }
 for(let i=-4;i<=4;i++){
   const x=i*.72
   block(jail,ivory,x,4.62,0,.73,.24,.87)
   if(i%2===0)block(jail,edge,x,4.93,0,.65,.48,.68)
 }
 block(jail,red,0,4.22,-.52,.71,.71,.15,.785)
 for(const s of [-1,1])block(jail,red,.25*s,4.5,-.52,.5,.48,.15,.785)
 for(const s of [-1,1])block(jail,cut,s*1.77,.05,2.3,.14,.03,3,0,'open')

 const shape=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.57,metalness:.07})
 const capacity=reducedMotion?6:touchLayout?16:32
 const bodies=new T.InstancedMesh(shape,mat,parts.length),crumbs=new T.InstancedMesh(shape,mat,capacity)
 const pool=Array.from({length:capacity},()=>({ttl:0}))
 group.add(bodies,crumbs)
 for(const mesh of [bodies,crumbs]){
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.boundingSphere=new T.Sphere(new T.Vector3(X,3,-33),19)
 }
 parts.forEach((p,i)=>bodies.setColorAt(i,colour.setHex(p.c)))
 for(let i=0;i<capacity;i++)crumbs.setColorAt(i,colour.setHex([gold,red,biscuit,ivory,icing,green][i%6]))
 let count=0,peak=0,lastZ=v.z,time=0,sound=-5,dirty=true
 const crossed={fence:false,jail:false}
 function draw(){
   for(let i=0;i<parts.length;i++){
     const p=parts[i],a=p.a,crack=a.state==='cracked',s=p.x<0?-1:1
     let visible=true,x=p.x,y=p.y,z=p.z,rz=p.rz,rx=0,scale=1
     if(p.mode==='crack')visible=crack
     else if(p.mode==='jam')visible=a.hazard>0
     else if(p.mode==='open')visible=a.open
     else if(p.mode==='panel'){
       if(crack){x+=s*.08;rz+=s*.045}
       else if(a.open){
         // Top of the jail peels away last. Never let rubble remain in the driving lane.
         const t=Math.min(1,Math.max(0,(a.clock-(a===jail?.053*p.y:0))/.65))
         x+=s*(3.52-Math.abs(x))*t
         y=Math.max(.13,y+t*(1.8-8*t))
         z+=Math.sin(i*4.1)*t*1.34
         rx=t*(1.15+.6*Math.sin(i));rz+=s*t*1.2
         scale=1-.62*t
         visible=t<1||i%4===0
       }
     }
     probe.position.set(X+x,.106+y,a.z+z)
     probe.rotation.set(rx,0,rz)
     if(visible)probe.scale.set(p.w*scale,p.h*scale,p.d*scale)
     else probe.scale.setScalar(0)
     probe.updateMatrix();bodies.setMatrixAt(i,probe.matrix)
   }
   bodies.instanceMatrix.needsUpdate=true;dirty=false
 }
 function burst(a){
   let left=a===jail?capacity:capacity/2
   for(let i=0;i<capacity&&left>0;i++){
     const p=pool[i]
     if(p.ttl>0)continue
     left--
     p.ttl=.78+.21*Math.sin(i)
     p.x=X+Math.sin(i*13)*2.7;p.y=.34+(i%8)*a.height*.11;p.z=a.z
     p.vx=Math.sin(i*2.4)*5;p.vz=Math.cos(i*2.4)*5;p.vy=3+i%5
   }
 }
 function particles(dt){
   let n=0
   for(let i=0;i<capacity;i++){
     const p=pool[i]
     if(p.ttl<=0)continue
     p.ttl-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=21*dt;p.y+=p.vy*dt
     if(p.ttl<=0||p.y<.12){p.ttl=0;continue}
     probe.position.set(p.x,p.y,p.z);probe.rotation.set(i+p.ttl*6,i*.23,p.ttl*8)
     const size=Math.min(.135,p.ttl)*(i%3?.54:1.6)
     probe.scale.set(size,size*.6,size*.42);probe.updateMatrix();crumbs.setMatrixAt(n++,probe.matrix)
   }
   count=crumbs.count=n;if(n)crumbs.instanceMatrix.needsUpdate=true;peak=Math.max(peak,n)
 }
 function open(a){
   a.state='broken';a.clock=0;a.open=true;dirty=true
   for(const b of a.panels){
     const i=blockers.indexOf(b)
     if(i>=0)blockers.splice(i,1)
     // A foot controller may still have references from the last dismount.
     b.destroyed=true;b.height=0;b.radius=0;b.z=-10000
   }
   if(a===stall)a.hazard=4.5
   burst(a)
   if(time-sound>.12){tone?.(a===jail?102:186,.22);sound=time}
   toast?.(a===stall?'Sticky jam • drive around or push through':a.name+' • shortcut open',1.45)
   a.reward?.(v,true)
 }
 function strike(a,source){
   if(a.open)return false
   if(a.state==='intact'){
     a.state='cracked';a.clock=0;a.lastSource=source
     dirty=true
     if(time-sound>.12){sound=time;tone?.(415,.09)}
   }else if(source!=='car')a.clock=Math.max(a.clock,.18)
   return true
 }
 function hit(x,z,radius,source='gummy'){
   let changed=false
   for(const a of gates){
     if(Math.hypot(Math.max(0,Math.abs(x-X)-2.95),z-a.z)>radius+.4)continue
     if(strike(a,source)){changed=true;if(source==='gummy')break}
   }
   return changed
 }
 function update(dt,driving){
   time+=dt
   const dx=Math.abs(v.x-X),speed=Math.hypot(v.vx,v.vz)
   for(const a of gates){
     const dz=Math.abs(v.z-a.z)
     if(!a.open&&driving&&dx<3.18&&dz<2.68&&speed>=2.55&&v.y<a.height+.1)strike(a,'car')
     a.clock+=dt
     // A boost can carry the car through the gate plane before its crack timer ends.
     // Finish opening on a centered crossing so the escape cannot miss that frame.
     const through=driving&&dx<=2.44&&v.y<1.6&&
       ((lastZ<a.z&&v.z>=a.z)||(lastZ>a.z&&v.z<=a.z))
     if(a.state==='cracked'&&(through||a.clock>=(a===jail?.32:.21)))open(a)
     if(!a.open)continue
     if(a.clock<1.1)dirty=true
     if(a.hazard>0){
       a.hazard-=dt
       if(driving&&dx<2.8&&dz<1.35&&v.y<.65){
         const slow=Math.exp(-3*dt);v.vx*=slow;v.vz*=slow
       }
       if(a.hazard<=0)dirty=true
     }
     if(a!==stall&&through)crossed[a.id]=true
   }
   lastZ=v.z
   if(dirty)draw()
   particles(dt)
 }
 const targets=()=>gates.filter(a=>!a.open).map(({x,z,id,name,state})=>({x,z,id,name,state}))
 function snapshot(){
   return {destroyed:gates.filter(a=>a.open).length,total:gates.length,targets:targets(),crossed:{...crossed},
    states:{fence:fence.state,stall:stall.state,jail:jail.state},debris:count,peakDebris:peak,capacity,hazard:stall.hazard>0}
 }
 function reset(){
   time=count=peak=crumbs.count=0;sound=-5;lastZ=v.z;crossed.fence=crossed.jail=false
   for(const a of gates){
     a.clock=a.hazard=0;a.state='intact';a.open=false
     for(const b of a.panels){b.destroyed=false;b.radius=.64;b.z=a.z;b.height=a.height}
   }
   for(const b of solids)if(!blockers.includes(b))blockers.push(b)
   for(const p of pool)p.ttl=0
   draw()
 }
 reset()
 return {update,hit,targets,reset,snapshot,get brokenCount(){return +fence.open + +stall.open + +jail.open},get passedJail(){return crossed.jail}}
}
