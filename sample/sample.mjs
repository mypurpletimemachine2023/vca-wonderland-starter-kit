import {makeDriver} from './drive.mjs';
import {makeVillage} from './village.mjs';
import {makeInterface} from './interface.mjs';

function collisionMap(T,items){
  const list=[],point=new T.Vector3();
  for(const {object} of items){
    if(!object.visible||!(object.userData.solid||object.userData.breakable))continue;
    object.updateWorldMatrix(true,true);
    const scale=object.getWorldScale(new T.Vector3());
    const shapes=object.userData.solids;
    if(shapes?.length){
      for(const b of shapes){
        point.set(b.x,0,b.z).applyMatrix4(object.matrixWorld);
        list.push({x:point.x,z:point.z,radius:b.radius*Math.max(Math.abs(scale.x),Math.abs(scale.z)),object});
      }
    }else if(!shapes){
      const box=new T.Box3().setFromObject(object),size=box.getSize(new T.Vector3());
      if(box.isEmpty())continue;
      box.getCenter(point);
      list.push({x:point.x,z:point.z,radius:Math.max(size.x,size.z)*.5,object});
    }
  }
  return list;
}

// One fixed-size debris draw for all breakables. Collision is removed at
// impact, independently of the particle simulation or reduced-motion setting.
function makeBursts(T,scene){
  const pieces=Array.from({length:72},()=>({life:0}));
  const debris=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),pieces.length);
  debris.frustumCulled=false;debris.count=0;scene.add(debris);
  const pose=new T.Object3D(),color=new T.Color();
  let cursor=0;
  return {
    burst(x,z){
      for(let i=0;i<24;i++){
        const part=pieces[cursor++%pieces.length];
        Object.assign(part,{x,z,y:.5+i%4*.25,vx:Math.sin(i*2.4)*5,vz:Math.cos(i*2.4)*4,
          vy:2+i%5,life:.92,tint:['#ff3972','#ffdb77','#dffbff','#54f9ff'][i%4]});
      }
    },
    step(dt){
      let n=0;
      for(const p of pieces){
        if(p.life<=0)continue;
        p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=15*dt;p.y+=p.vy*dt;
        if(p.y<0||p.life<=0){p.life=0;continue}
        pose.position.set(p.x,p.y,p.z);pose.rotation.set(p.life*6,n,p.life*8);
        const s=Math.min(.34,p.life);pose.scale.set(s,s*.5,s*.64);pose.updateMatrix();
        debris.setMatrixAt(n,pose.matrix);debris.setColorAt(n++,color.set(p.tint));
      }
      debris.count=n;
      if(n){debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true}
    },
    reset(){for(const p of pieces)p.life=0;debris.count=0}
  };
}

export function createScene({T,canvas,editing=false,project={}}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,300);
  const moon=new T.DirectionalLight('#ffdbc4',2.08),hemisphere=new T.HemisphereLight('#cee4ff','#d595bb',1.75);
  moon.position.set(-12,19,6);
  scene.add(moon,hemisphere);
  scene.fog=new T.Fog('#756094',14,70);
  const village=makeVillage(T,scene);
  const {items,coins,hero,car,keeper,marker,halo,snow}=village;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target=new T.Vector3(),eye=new T.Vector3(),bursts=makeBursts(T,scene);
  const ground=(x,z)=>scene.userData.ground?.(x,z,0)??0;
  const destroyed=new Set();
  let driver=makeDriver(project.settings),solids=null,phase='start',choice='',taken=0;
  let elapsed=0,steps=0,shake=0,flash='',until=0,turn=0,cameraReady=false;
  const ui=editing?null:makeInterface(action);
  camera.position.set(5,6,16);camera.lookAt(0,1,4);
  const distance=(p,b)=>Math.hypot(p.x-b.x,p.z-b.z);
  const nearKeeper=()=>distance(driver.hero,keeper.root.position)<3.2;
  const toast=(line)=>{flash=line;until=elapsed+1.6};

  function reset(){
    for(const object of destroyed)object.visible=true;
    destroyed.clear();bursts.reset();
    for(const coin of coins)coin.visible=true;
    driver=makeDriver(project.settings);phase='start';choice='';taken=elapsed=steps=shake=until=0;
    solids=null;turn=0;cameraReady=false;ui.say();
  }
  function hit({object,x,z}){
    if(!object.visible||!object.userData.breakable)return false;
    destroyed.add(object);object.visible=false;solids=solids.filter(b=>b.object!==object);
    bursts.burst(x,z);shake=reduced?0:.16;
    toast(destroyed.size===1?'Shortcut open!':'Barrier cleared   +100');
    return true;
  }
  function action(key){
    if(key==='KeyR'){reset();return}
    if(phase==='complete')return;
    if(phase==='dialogue'){
      if(!['Digit1','Digit2'].includes(key))return;
      choice=key==='Digit1'?'delivery':'chaos';phase='route';ui.say();return;
    }
    if(key==='KeyE'){
      if(!driver.driving&&!choice&&nearKeeper()){
        phase='dialogue';
        ui.say('Pip  /  Stationmaster','The bells need three gold notes. Or you could clear those peppermint walls. Either way, take the roadster to the arch.',
          [['Digit1','1   Deliver notes'],['Digit2','2   Clear the road']]);
      }else if(!driver.toggle(solids??[]))toast(driver.driving?'Park in an open spot':'Walk to the glowing roadster');
      else if(driver.driving&&!choice){phase='route';choice='chaos'}
    }
    if(key==='KeyF'&&!driver.driving){
      const target=solids?.find(b=>b.object.userData.breakable&&distance(driver.hero,b)<b.radius+2.5);
      if(target)hit(target);else toast('Stand beside a striped wall');
    }
  }
  function checkRoute(){
    const p=driver.active;
    for(const coin of coins)if(coin.visible&&distance(p,coin.position)<(driver.driving?1.8:1.1)){
      coin.visible=false;taken++;
    }
    const done=choice==='delivery'?taken>=3:destroyed.size>=3;
    // The gate in Play may have been moved or hidden in the editor.
    const arch=items.find(i=>i.id==='bell-gate')?.object;
    const goal=arch?.visible?arch.position:{x:0,z:-21};
    if(phase==='route'&&done&&Math.abs(p.z-goal.z)<2.2&&Math.abs(p.x-goal.x)<4.5){
      phase='complete';
      const points=choice==='delivery'?taken*100+Math.max(0,300-100*destroyed.size):taken*50+destroyed.size*100;
      ui.say(choice==='delivery'?'The bells are ringing!':'Clear all the way!',
        'Bell Gate   /   '+taken+' gold notes   ·   '+destroyed.size+' breaks   ·   '+points+' points',
        [['KeyR','R   Play again']]);
    }
  }
  function present(dt){
    const d=driver.driving,p=driver.active,v=driver.car,h=driver.hero;
    const floor=ground(v.x,v.z);
    car.position.set(v.x,.55+floor+(reduced?0:.05*Math.sin(elapsed*3)),v.z);
    car.rotation.y=v.angle;
    car.rotation.z=reduced?0:-.12*turn;
    hero.root.visible=!d;hero.root.position.set(h.x,h.y,h.z);hero.root.rotation.y=h.angle;
    steps+=h.speed*dt*2.4;
    for(let i=0;i<2;i++)hero.legs[i].rotation.x=(i?1:-1)*Math.sin(steps)*Math.min(.77,h.speed*.22);
    const npc=keeper.root;
    npc.rotation.y=Math.atan2(p.x-npc.position.x,p.z-npc.position.z);
    npc.rotation.z=reduced?0:.04*Math.sin(2.5*elapsed);
    marker.visible=!choice&&phase!=='dialogue';marker.position.y=2.74+(reduced?0:.13*Math.sin(elapsed*4));
    if(phase==='dialogue')npc.rotation.y=.7;
    village.contact(hero.root,car,floor);
    halo.visible=!d;halo.position.set(v.x,.04+floor,v.z);
    for(const coin of coins){
      coin.rotation.y=reduced?.5:elapsed*2+coin.position.z;
      coin.position.y=ground(coin.position.x,coin.position.z)+1+(reduced?0:.1*Math.sin(coin.rotation.y));
    }
    if(!reduced)snow.position.y=-elapsed%9;
    const yaw=d?v.angle:Math.PI,dist=d?7.5:5.9;
    const y=d?floor:h.y;
    target.set(p.x+Math.sin(yaw)*2,y+1.12,p.z+Math.cos(yaw)*2);
    eye.set(p.x-Math.sin(yaw)*dist,y+(d?4.4:3.7),p.z-Math.cos(yaw)*dist);
    if(phase==='dialogue'){
      eye.set(.25,2.36,20.82);
      target.set(-1.54,1,17.12);
    }
    shake=Math.max(0,shake-dt);eye.y+=shake*Math.sin(58*elapsed);
    camera.position.lerp(eye,cameraReady?1-Math.exp(-dt*12):1);cameraReady=true;
    camera.lookAt(target);
    const task=!choice?'Talk to Pip beside the car':choice==='delivery'&&taken<3?'Collect 3 gold notes':
      choice==='chaos'&&destroyed.size<3?'Break 3 striped walls':'Reach the heart arch';
    ui.draw(elapsed<until?flash:task,'♫ '+taken+'   ·   '+destroyed.size+' broken',d?'Exit':!choice&&nearKeeper()?'Talk':'Enter',d);
  }
  function play(delta){
    if(editing)return;
    if(!solids)solids=collisionMap(T,items);
    const dt=Math.max(0,Math.min(delta,.08));
    elapsed+=dt;
    if(phase!=='dialogue'&&phase!=='complete'){
      const input=ui.read(),n=Math.ceil(dt*90);
      turn=input.strafe*Math.min(driver.car.speed/8,1);
      for(let i=0;i<n;i++)driver.step(dt/n,input,solids,hit,ground);
      checkRoute();
    }
    bursts.step(dt);present(dt);
  }
  function snapshot(){
    const {x,z}=driver.active;
    return {mode:driver.driving?'car':'foot',phase,broken:destroyed.size,coins:taken,x,z,choice};
  }
  function dispose(){
    ui?.dispose();
    const resources=new Set();
    scene.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.material)for(const mat of [o.material].flat())resources.add(mat);
      if(o.isInstancedMesh)resources.add(o);
    });
    for(const resource of resources)resource.dispose();
    renderer.dispose();
  }
  return {scene,camera,renderer,moon,hemisphere,items,play,snapshot,dispose};
}
