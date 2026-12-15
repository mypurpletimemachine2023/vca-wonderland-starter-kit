import {lanes,roadY} from './woodland-road.mjs';
export function outcome(damage,grab,delivered){
 if(damage>=100)return 'free';
 if(damage>(window.parent.vca?.project.settings.rules?.hunt??60))return grab>=100?'eaten':'hunt';
 return delivered?'royal':'';
}
export function makeKingdom({T,scene,car,wood,alice,queen,vehicle:v,loot,gifts,policeUnits,ui,notify,tone,restart,still,damage,camera}){
 const q=ui.q,root=new T.Group();scene.add(root);
 const guard=wood.getObjectByName('Woodland spade'),base=guard.scale.x;
 const cat=scene.getObjectByName('Cheshire · market skyline');
 const initial=cat&&cat.position.clone(),size=cat&&cat.scale.clone();

 let lastChime=-1;
 function collect(value){
   state.cash+=value;state.points+=value*10;
   if(clock-lastChime>.16){tone(960,.09);lastChime=clock}
 }
 function prize(value){
   collect(value);state.gifts++;notify('Balloon popped!  +$'+value,1.5);
 }
 const state={};let clock=0,lastCoin=-10,lastHit=-10,beat=0,target=null,stage=0,ending='',flash=0,nextWarn=0;
 const pickup=[],gold=new T.MeshStandardMaterial({color:0xffc230,emissive:0x864200,roughness:.24,metalness:.54});
 for(let z=-275;z<-58;z+=5){
   const path=lanes(z);
   for(const [i,x] of path.entries()){
     const side=path.length>1&&i===path.length-1;
     const drift=side?2.8*Math.sin((z+242)*Math.PI/35):2.45*Math.sin((z+275)*Math.PI/32);
     const cx=x+drift;
     if(pickup.some(c=>c.z===z&&Math.abs(c.x-cx)<3.4))continue;
     pickup.push({x:cx,z,y:roadY(z,cx)});
   }
 }
 for(const a of [-35,0,35])for(let i=-48;i<50;i+=8)if(Math.abs(i)>3)pickup.push({x:a,z:i},{x:i,z:a+2});
 const coins=new T.InstancedMesh(new T.CylinderGeometry(.42,.42,.11,16),gold,pickup.length);
 coins.frustumCulled=false;root.add(coins);
 const sparkle=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:48},(_,i)=>Math.sin(i*7.1)),3)),new T.PointsMaterial({size:.115,color:0xffed93,toneMapped:false}));
 root.add(sparkle);
 const pose=new T.Object3D();
 const ring=new T.Mesh(new T.RingGeometry(3.8,4.3,40),new T.MeshBasicMaterial({color:0xff3864,side:T.DoubleSide,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;root.add(ring);
 const gate=new T.Group();root.add(gate);
 const key=new T.Group();gate.add(key);key.position.y=1.68;
 const bow=new T.Mesh(new T.TorusGeometry(.36,.075,8,24),gold);
 bow.position.y=.62;key.add(bow);
 for(const [x,y,w,h] of [[0,-.28,.14,1.28],[.14,-.82,.36,.15],[.12,-.54,.31,.13]]){
   const part=new T.Mesh(new T.BoxGeometry(w,h,.14),gold);
   part.position.set(x,y,0);key.add(part);
 }
 const bars=[];
 for(const side of [-1,1]){
   const panel=new T.Group();gate.add(panel);bars.push(panel);
   for(let j=0;j<6;j++){
     const m=new T.Mesh(new T.CylinderGeometry(.054,.083,3.9-j*.26,8),gold);
     m.position.set(side*(j*.35+.1),1.8,0);panel.add(m);
   }
 }
 const halo=new T.Mesh(new T.TorusGeometry(2.35,.11,8,48),gold);halo.position.y=1.6;gate.add(halo);
 const choice=q('#uRoute');
 choice.onclick=()=>{state.route=state.route==='royal'?'outlaw':'royal';notify(state.route==='royal'?'Return to the Sentinel in the woods':'Ram the marked structures. Boost for a bigger impact.')};
 q('#uHome').onclick=()=>location.reload();
 q('#uReset').onclick=()=>restart(false);
 q('#uRetry').onclick=()=>restart(true);
 function reset(){
   damage.reset();clock=beat=stage=nextWarn=flash=0;ending='';target=null;lastHit=lastCoin=-10;
   loot.reset();gifts.reset();lastChime=-1;
   Object.assign(state,{cash:0,gifts:0,runners:0,route:'',passenger:false,alarm:false,heat:0,wanted:0,coins:0,points:0,combo:0,broken:0,hunt:false,grab:0,ending:'',clean:true});
   for(const p of pickup)p.taken=false;
   wood.add(guard);guard.scale.setScalar(base);guard.position.set(1,0,-344);guard.rotation.y=Math.PI+.31;
   if(cat){cat.position.copy(initial);cat.scale.copy(size);cat.material.depthTest=true;cat.renderOrder=-2}
   for(const u of policeUnits){u.cruiser.mesh.position.set(u.x,5.4*(224/256-.5),u.z);u.path=null;u.flight=null;u.contact=false}
   ui.stop();gate.visible=ring.visible=false;q('#uWarn').hidden=true;q('#uStatus').hidden=false;choice.hidden=true;
   document.body.style.filter='';
 }
 function board(){
   state.passenger=true;state.route='royal';car.v.add(guard);
   guard.scale.setScalar(base*.37);guard.position.set(.43,.22,-.21);guard.rotation.y=.03;
   notify('Sentinel aboard  ·  Drive to Card Tower');
 }
 function hit(e){
   if(ending)return;
   state.clean=false;lastHit=clock;
   state.heat=Math.min(5,state.heat+(e.broken?.68:.19));
   if(e.broken){
     if(Number.isFinite(e.x))loot.scatter(e.x,e.z,e.major);
     if(!state.alarm)notify('Cheshire pursuit!  Catch the runaway cash.',2.5);
     state.alarm=true;state.points+=60;state.grab=Math.max(0,state.grab-6);tone(138,.19)}
 }
 function bellSequence(){tone(523,.8);setTimeout(()=>tone(659,.65),160);setTimeout(()=>tone(784,.65),340)}
 function finish(id){
   if(ending)return;
   ending=state.ending=id;stage=0;ui.q('#uWarn').hidden=true;
   v.vx=v.vz=0;ring.visible=false;choice.hidden=true;
   if(id==='royal'){
     bellSequence();gate.visible=true;
     gate.position.set(v.x+Math.sin(v.angle)*4.4,0,v.z+Math.cos(v.angle)*4.4);gate.rotation.y=v.angle;
     state.points+=state.clean?1500:1000;
     if(state.passenger){scene.add(guard);guard.scale.setScalar(base*.8);guard.position.set(2,0,-37);guard.rotation.y=Math.PI}
   }
   if(id==='escape'){state.points+=900;bellSequence()}
   if(id==='free'){state.points+=2500;bellSequence()}else if(id==='eaten')tone(49,1.8);
 }
 function cinematic(dt){
   if(!ending)return false;
   stage+=dt;
   if(ending==='royal')key.rotation.y=still?0:Math.sin(stage*2)*.8;
   if(ending==='royal')bars.forEach((p,i)=>p.position.x=(i?1:-1)*Math.min(2,stage*1.2));
   if(cat&&ending==='eaten'){
     cat.material.depthTest=false;cat.renderOrder=1000;
     cat.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new T.Vector3()),Math.max(1,12-stage*5));
     cat.scale.setScalar(12+stage*6);cat.material.uniforms.grin.value=1;
   }
   if(ending==='free'){queen.g.rotation.z=Math.min(1.55,stage);if(cat)cat.scale.copy(size).multiplyScalar(Math.max(.001,1-stage*.52))}
   if(stage>2&&!ui.busy){
     let best=state.points;
    if(!state.practice){
      try{const key='ult-v2-'+ending;best=Math.max(best,Number(localStorage.getItem(key))||0);localStorage.setItem(key,String(best))}catch{}
    }
    ui.finish(ending,state.points,best,state.clean,state.verdict,state.practice);
   }
   return true;
 }
 function tick(dt,p,drive,flight){
   if(ending)return;
   clock+=dt;
   state.runners=loot.update(dt,p,drive,collect);
   gifts.update(dt,clock,v,drive,flight,prize);
   const d=damage.snapshot();state.broken=d.percent;
   if(clock-lastHit>(window.parent.vca?.project.settings.rules?.cooldown??6)&&!state.hunt&&policeUnits.every(u=>Math.hypot(u.cruiser.mesh.position.x-p.x,u.cruiser.mesh.position.z-p.z)>12))state.heat=Math.max(0,state.heat-dt*.19);
   state.wanted=state.hunt?5:Math.ceil(state.heat);
   if(outcome(d.raw??d.percent,state.grab,false)==='free'){finish('free');return}
   if((d.raw??d.percent)>(window.parent.vca?.project.settings.rules?.hunt??60)&&!state.hunt){
     state.hunt=true;state.wanted=5;state.route='outlaw';ui.start('attack',()=>{beat=0});return;
   }
   if(state.hunt){
     beat+=dt;
     if(cat){cat.scale.copy(size).multiplyScalar(1.55);cat.position.set(p.x,31,p.z+86);cat.material.uniforms.grin.value=1}
     if(beat>=3&&!target){
       target={x:p.x+(drive?v.vx*.33:0),z:p.z+(drive?v.vz*.33:0)};
       ring.position.set(target.x,roadY(target.z,target.x)+.21,target.z);ring.visible=true;tone(82,.46);
     }
     if(target&&beat>=4.6){
       const caught=Math.hypot(target.x-p.x,target.z-p.z)<4.3;
       state.grab=Math.max(0,state.grab+(caught?25:-3));target=null;beat=0;ring.visible=false;
       if(caught){tone(65,.38);if(state.grab>=100)finish('eaten')}
     }
   }
   let n=0;
   for(const c of pickup){
     if(c.taken||Math.abs(c.z-p.z)>78)continue;
     if(drive&&v.y<2.4&&Math.hypot(c.x-v.x,c.z-v.z)<2.2){
       c.taken=true;state.coins++;state.combo=clock-lastCoin<2?Math.min(8,state.combo+1):1;lastCoin=clock;
       const piano=[523.25,587.33,659.25,698.46,783.99,880,987.77,1046.5];
       state.points+=10*state.combo;tone(piano[state.combo-1],.14,true);flash=.25;sparkle.position.set(c.x,(c.y??0)+1.05,c.z);continue;
     }
     pose.position.set(c.x,(c.y??0)+1.08+(still?0:.11*Math.sin(clock*3+c.z)),c.z);
     // Coins between the camera and driver must never cover the cockpit.
     if(pose.position.distanceToSquared(camera.position)<6.25)continue;
     pose.rotation.set(Math.PI/2,0,0);if(!still)pose.rotateZ(clock*2+c.z);
     pose.updateMatrix();coins.setMatrixAt(n++,pose.matrix);
   }
   coins.count=n;coins.instanceMatrix.needsUpdate=true;flash-=dt;sparkle.visible=flash>0&&!still;sparkle.scale.setScalar((.25-flash)*5);
   const meter=q('#uStatus');
   const info='City '+(100-state.broken)+'%　 Outlaw '+'♠'.repeat(state.wanted)+'♤'.repeat(5-state.wanted)+'　◉ '+state.coins+(state.cash?'  $'+state.cash:'')+(flash>0?' ✦ ×'+state.combo:'')+(state.passenger?'　♠ Aboard':'');
   if(meter.textContent!==info)meter.textContent=info;
   choice.hidden=!state.route||state.hunt||state.passenger||state.delivered||state.practice||ui.busy;
   const change=state.route==='royal'?'Switch to outlaw':'Collect Sentinel';if(choice.textContent!==change)choice.textContent=change;
   const warn=q('#uWarn');warn.hidden=!state.hunt;
   if(state.hunt)warn.textContent=(target?'DODGE THE BITE!':'Cheshire')+'  ·  '+state.grab+'% caught';
   if(state.wanted>0&&clock>nextWarn){nextWarn=clock+3;tone(320+40*state.wanted,.32)}
 }
 return {state,reset,board,hit,tick,finish,cinematic,guard};
}

