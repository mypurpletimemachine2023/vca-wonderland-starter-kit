import {bindWheel} from './cockpit-rig.mjs';
import {comicFilter} from './comic-filter.mjs';
import {livingLoot} from './living-loot.mjs';
import {createGifts} from './balloon-gifts.mjs';
import {installThumbstick} from './thumbstick.mjs';
import {createCheshireFamily} from './cheshire-family.mjs';
import {winterGlass} from './winter-glass.mjs';
import {installRadio} from './looking-glass-fm.mjs';
import {installMenu} from './alpha-menu.mjs';
import {releaseDistrict} from './district-queue.mjs';
import {createPadWake} from './pad-wake.mjs';
import {makeWonderlandBreakable} from './wonderland-breakables.mjs';
import {createSmash,lacquer} from './courier-finish.mjs';
import { createAlphaAudio } from './alpha-audio.mjs';
import { createPromenade } from './promenade.mjs';
import * as T from 'three';
import { ball as primitiveBall, box as primitiveBox, group, mats, sleigh } from './world.mjs';
import { BOOST_VFX_TUNING, CAMERA_TUNING, DRIVE, PLAYGROUND_TUNING, driveGear, drivePower, driftTick, steerRate, recoverWallVelocity, slideGrip } from './handling.mjs?v=alpha11';
import { createMission01, currentObjective, currentTarget, interactMission } from './mission01.mjs';
import { HIGHWAY_ROUTE, LONG_ROUTE, approachHint, createGetawayRun, getawayTarget, GETAWAY_START, startGetaway, tickGetaway } from './drive-getaway.mjs?v=alpha11';
import { loadWonderlandAsset, wonderlandAssetStatus } from './wonderland-assets.mjs';
import { loadWonderlandTexture, wonderlandTextureStatus } from './wonderland-textures.mjs';
import { createPlayerControllerState, updatePlayerController } from './player-controller.mjs';
import { createWinterMotion } from './winter-motion.mjs';
import { installWinterTrees } from './winter-trees.mjs';
import { findDoor, protectFootCamera } from './winter-handoff.mjs';
const reviewOptions=new URLSearchParams(location.search);
const enhanced=reviewOptions.get('motion')!=='0';
const foliageEnabled=reviewOptions.get('foliage')!=='0';
let winterMotion, winterTrees;
import { atlasFrameIndex, atlasFrameRect, CHESHIRE_ATLAS, setAtlasClip } from './cheshire-police.mjs';
import { createCardSkyWorld } from './wonderland-card-sky.mjs';
import { createNightWorld } from './wonderland-night.mjs';
import { HOVER, ORBIT, createOrbit, dragOrbit, tickOrbit, canDescend } from './camera-flight.mjs';
import { createCandyCitizens } from './candy-citizens.mjs';
import { createHovercarNeon } from './hovercar-neon.mjs';
import {animateSeatedAlice,animateStaticIdle} from './attached-animation.mjs';
import {createGraphicsPolish} from './graphics-polish.mjs';
import {createRegalSigns} from './regal-signs.mjs';
import {VEHICLE_PRESENTATION,createVehiclePresentation,resetVehiclePresentation,tickVehiclePresentation} from './vehicle-presentation.mjs';
import {createMaterialStyle} from './material-style.mjs';
import {createKeyholeShowpiece,createRouteBureau,createRouteLaneGuides} from './route-showpiece.mjs';

const materialStyle=createMaterialStyle(T);
function authoredPrimitive(make,args) {
  const mesh=make(...args),original=mesh.material;
  mesh.material=materialStyle.primitive(original);
  if(mesh.material!==original)mats.set(args[1],mesh.material);
  return mesh;
}
const box=(...args)=>authoredPrimitive(primitiveBox,args);
const ball=(...args)=>authoredPrimitive(primitiveBall,args);

import {addRoad} from './woodland-road.mjs';
import {addCast} from './woodland-cast.mjs';
import {nearest,guide,castBounds,points,constrain,roadBase,storyMap} from './woodland-story.mjs';
let story='',wood,roadTick,castTick,woodReady,keyTime=-10;
function prepareWood(){
 if(woodReady)return woodReady;
 wood=new T.Group();wood.visible=false;scene.add(wood);
 roadTick=addRoad(wood);
 woodReady=addCast(wood).then(tick=>{castTick=tick}).catch(e=>{
   console.error(e);scene.remove(wood);woodReady=null;throw e;
 });
 return woodReady;
}
// Open only the southern backdrop in Story. Home reloads the original district.
const skyLayers=[];
// Let the distant skyline and illuminated landmarks carry the view. Keep
// lights on layer zero so shader variants never change during the approach.
const approachDetails=[];
function classifyCity(){
 const protectedRoots=new Set([wood,car.g,alice.g,marker,tossedKeys,queen.g]);
 const collect=o=>{
   if(protectedRoots.has(o)||o.name.startsWith('TreeGen '))return;
   if((o.isMesh||o.isPoints||o.isSprite)&&!o.isInstancedMesh&&!o.isSkinnedMesh&&
      o.layers.mask===1&&o.material?.fog!==false&&!o.material?.isShaderMaterial){
     const g=o.geometry;
     if(g&&!g.boundingSphere)g.computeBoundingSphere();
     const radius=(g?.boundingSphere?.radius??1)*o.matrixWorld.getMaxScaleOnAxis();
     if(radius<9&&Number.isFinite(radius)){
       // Gradually admit identical props by their authored position. Every
       // object is visible by its original threshold, even on the return trip.
       const e=o.matrixWorld.elements;
       const lead=Number.isFinite(e[14])?Math.min(36,Math.max(0,18-e[14]*.32+Math.abs(e[12]%7))):0;
       approachDetails.push([o,95+radius*8+lead]);
     }
   }
   for(const c of o.children)collect(c);
 };
 scene.updateMatrixWorld(true);
 collect(scene);
}
let lastDetailZ=Infinity, districtDelta=0;
function updateApproach(z){
 if(Math.abs(z-lastDetailZ)<.55||z>-90&&lastDetailZ>-90&&lastDetailZ!==Infinity)return;
 lastDetailZ=z;
 for(const [o,range] of approachDetails)o.layers.mask=z < -range?2:1;
}
function openCauseway(){
 const matrix=new T.Matrix4();
 for(const m of scene.children){
   if(m.name.startsWith('Original vector skyline'))skyLayers.push(m);
   if(!m.userData.cityRim&&m.name!=='Looking Glass · lantern viaducts')continue;
   let count=0;
   for(let i=0;i<m.count;i++){
     m.getMatrixAt(i,matrix);
     const x=matrix.elements[12],z=matrix.elements[14];
     if(z < -58 && Math.abs(x)<49)continue;
     m.setMatrixAt(count++,matrix);
   }
   m.count=count;m.instanceMatrix.needsUpdate=true;
 }
}
import {createTax,checkpoint} from './tax.mjs'
import {createStructures} from './structures.mjs'
let structures,breaches=0,escapeReady=false
const escapeGoal={x:-35,z:-19,name:'Jail lane',task:'Escape through the broken arch'}
function cityBreak(dt,carMoving){
 structures.update(dt,carMoving)
 const count=structures.brokenCount
 if(count>breaches){
   breaches=count
   $('fury').hidden=false
   $('decree').textContent=['','My mint gates!','Guards! Seal Jail Lane!','Catch that driver!'][count]
   clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>$('fury').hidden=true,2300)
 }
 if(session!=='chaos'||count!==3||!carMoving)return
 if(!escapeReady)escapeReady=structures.passedJail
 if(escapeReady&&vehicle.y<1.5&&Math.abs(vehicle.x+35)<4&&Math.abs(vehicle.z+19)<3.5)kingdom.finish('escape')
}
import {createMarket} from './market.mjs'
import {createMech} from './mech.mjs'
import {flyBureau} from './cheshire-police.mjs'
import {createGummies} from './no-candy.mjs'
let tax,market,mech,gummies,workshop,session='story',reactionTimer
import {createWakeup,ignition} from './winter-intro.mjs'
const tempReveal=new T.Vector3()
let wakeup,firstRide=true,reveal=0
function beginStory(entry='story'){
 session=entry==='chaos'||entry==='sandbox'?entry:'story'

 if(escort){escort.mesh.visible=false;escort.age=0}
 if(!story){openCauseway();classifyCity()}
 startDriveDemo(true);
 wakeup??=createWakeup(T,scene)
 firstRide=entry==='story';reveal=0
 setupCampaign();loot.mesh.visible=true;kingdom.reset();market.reset();structures.reset();breaches=0;escapeReady=false;mech.reset();gummies.reset();tax.reset();kingdom.state.practice=session!=="story";$("fury").hidden=true;queen.g.rotation.z=0;story='guard';$('uReset').textContent='Restart story';getaway.active=false;getaway.complete=false;keyTime=-10;
 wood.visible=true;queen.g.visible=true;
 loadIntoActor('queenFar',queen,queen.body,{height:3.1,yaw:Math.PI});
 $('retry-delivery').textContent='Restart story';openingRabbit.g.visible=false;
 camera.far=620;camera.updateProjectionMatrix();
 Object.assign(vehicle,{x:0,z:-287,angle:0});
 car.g.position.set(0,0,-287);car.g.rotation.y=0;
 placeOnFoot({x:0,y:0,z:-350});
 camera.position.set(0,2.45,-355);camera.lookAt(0,1.55,-350);
 skylineLift=0;orbitControl.pitch=.16;
 if(entry!=='story'){
   const resume=entry==='resume',x=resume?0:-35,z=resume?-37:-48,angle=resume?-Math.PI/2:0
   driving=true;driverSeat.visible=true;alice.g.visible=false;vehicleTransition=null
   Object.assign(vehicle,{x,z,angle,vx:0,vz:0,y:0})
   car.g.position.set(x,0,z);car.g.rotation.y=angle
   camera.position.set(x-Math.sin(angle)*7,2.6,z-Math.cos(angle)*7);camera.lookAt(x,1,z)
   story='chaos';kingdom.state.route='outlaw'
   $('uRetry').textContent=resume?'Replay Tea Tax':'Retry block'
   $('uReset').textContent=resume?'Restart story':'Play Story'
   if(resume)tax.pardon(checkpoint())
   else{ $('retry-delivery').textContent='Reset market';toast('Break three gates · Escape through Jail Lane',3) }
   return
 }
 toast(touchLayout?'Push stick up to walk to the Sentinel':'W A S D  ·  Walk     Shift  ·  Run     Drag  ·  Look',4);
}
import {createBeauty} from './ult-beauty.mjs';
import {createDamage} from './ult-damage.mjs';
import {dialogue,primeConversation} from './ult-dialogue.mjs';
import {makeKingdom} from './ult-kingdom.mjs';
let kingdom,damage,ui,loot,gifts,oldMusic=1;
let bellCount=0
function bell(freq,duration,piano=false){
 if(piano && audioRig && !audioMuted && bellCount<5){
  const {context:c,master}=audioRig,t=c.currentTime
  for(const [ratio,level,tail] of [[1,.15,.67],[2.004,.059,.31],[3.01,.033,.14]]){
   const o=c.createOscillator(),g=c.createGain()
   bellCount++
   o.frequency.value=freq*ratio
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+tail)
   o.connect(g).connect(master);o.onended=()=>{bellCount--;o.disconnect();g.disconnect()};o.start(t);o.stop(t+tail)
  }
  return
 }
 if(!audioRig||audioMuted||bellCount>=6)return;
 bellCount++;const {context:c,master}=audioRig,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
 o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*1.48,t+duration*.6);
 g.gain.setValueAtTime(.21,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
 o.connect(g).connect(master);o.onended=()=>{bellCount--;o.disconnect();g.disconnect()};o.start();o.stop(t+duration);
}
function setupCampaign(){
 if(kingdom)return;
 ui=dialogue({T,camera,clear:clearInput,muted:()=>audioMuted,still:reducedMotion,
   actors:n=>n===20?market.vendor:n<5?(driving?driverSeat:alice.g):n<9?kingdom.guard:n<15?wood.getObjectByName('Woodland rabbit'):queen.g,
   duck:low=>{
     const bus=alphaAudio?.musicInput?.gain;
     if(!bus)return;
     if(low)oldMusic=bus.value;
     bus.setTargetAtTime(low?.12*oldMusic:oldMusic,audioRig.context.currentTime,.09);
   }});
 damage=createDamage({T,scene,districtReady,blockers,streetBatches,proceduralBuildings,crashProps,car,alice,queen,castleAnchor,teaCartAnchor,gardenAnchor,districtDressing,winterTrees,reducedMotion,tone:bell,onHit:e=>kingdom.hit(e)});
 kingdom=makeKingdom({T,scene,car,wood,alice,queen,vehicle,loot,gifts,policeUnits,ui,notify:toast,tone:bell,still:reducedMotion,damage,camera,
   restart:fromRabbit=>{
     if(fromRabbit&&(session!=="story"||tax.stage))return retryShow();
     beginStory();
     if(fromRabbit){
       placeOnFoot({x:0,y:0,z:-296.7});camera.position.set(0,2.45,-301);camera.lookAt(0,1.55,-296);
       story='rabbit';toast('The White Rabbit awaits.',2);
     }
   }});
 market=createMarket({T,scene,blockers,damage,toast,tone:bell,touchLayout,react:reactQueen})
 structures=createStructures({T,scene,blockers,vehicle,toast,tone:bell,touchLayout,reducedMotion,damage})
 const opts={T,scene,vehicle,car,roadsterRoot,driverSeat,camera,alice,blockers,toast,tone:bell,touchLayout,reducedMotion,hit:(...a)=>{const h=structures.hit(...a);return market.hit(...a)||h},targets:()=>[...market.targets(),...structures.targets()],getFootBlockers:()=>footBlockers,ground:sampleCardGroundY,orbit:()=>({yaw:footYaw+orbitControl.yaw,pitch:orbitControl.pitch})}
 mech=createMech(opts);gummies=createGummies(opts);gummies.setChaos(()=>session==='chaos')
 tax=createTax({T,ui,kingdom,car,roadsterRoot,scene,vehicle,queen,toast,refill:()=>boostCooldown=0,change:x=>story=x})
}
function retryShow(){beginStory(session==='story'&&tax?.stage?'resume':session)}
function reactQueen(){
 if(breaches&&session==='chaos')return
 const n=market.snapshot().percent
 $('fury').hidden=false;$('decree').textContent=n>80?'My biscuit empire! In crumbs!':n>40?'Guards! Save the shortbread!':'Who folded my market?!'
 clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>$('fury').hidden=true,3400)
}
function storyAction(){
 if(mech?.active)return ''
 if(tax?.stage&&!kingdom.state.hunt)return tax.action(active(),driving)||(driving?'Exit':nearbyVehicle()?'Enter':'')

 const s=kingdom.state;
 if(story==='guard'||story==='rabbit'){
   const t=points[story];
   return distance(alice,t.x,t.z)<(window.parent.vca?.project.settings.rules?.talk??4)?'Talk':'';
 }
 if(session==='story'&&!driving&&!s.hunt&&!s.passenger&&distance(alice,1,-344)<4)return 'Collect';
 if(story==='queen'&&s.passenger&&!s.hunt&&driving&&distance(vehicle,0,-37)<6)return 'Meet';
 return driving?'Exit':nearbyVehicle()?'Enter':'';
}
function objectiveFor(p){
 if(session==='chaos'){
    const first=structures.targets()[0]
    if(!driving)return {...vehicle,name:'Roadster',task:'Return to the car'}
    if(first)return {...first,task:breaches+'/3 · Break '+first.name}
    return escapeReady?escapeGoal:{x:-35,z:-25,name:'Jail lane',task:'Drive through the broken arch'}
 }
 if(session!=='story')return {...(market.targets()[0]||{x:-35,z:-40}),name:'Tea Market',task:market.targets().length?'Smash the candy block':'Block cleared · Retry to rebuild'}
 if(tax?.stage&&!kingdom.state.hunt)return !driving&&tax.stage==='return'?{...vehicle,name:'Roadster',task:'Enter the hovercar'}:tax.objective()

 const s=kingdom.state;
 if(story==='guard'||story==='rabbit')return points[story];
 if(!s.passenger&&s.route==='royal'&&!s.hunt){
   if(!driving&&distance(alice,1,-344)<4)return {...points.guard,task:'Collect the Sentinel'};
   if(!driving&&p.z>-280&&!nearbyVehicle())return {...vehicle,name:'Roadster',task:'Return to the car'};
   return {...points.guard,task:driving&&p.z<-284?'Exit and walk to the Sentinel':'Return for the Sentinel'};
 }
 if(!driving)return {...vehicle,name:'Roadster',task:'Enter the hovercar'};
 if(p.z<-65)return guide('drive',p,true,vehicle);
 if(s.hunt||(!s.passenger&&s.route==='outlaw')){
   const goal=damage.nearest(p)||{x:0,z:-37,name:'Card Tower'};
   return {...goal,task:s.hunt?'Break the city before the bite':'Ram buildings • Boost to smash'};
 }
 return points.queen;
}
function talk(){
 const action=storyAction();
 if(action==='Report'||action==='Tea vendor'){tax.talk();return true}
 if(action==='Meet'){
   vehicle.vx=vehicle.vz=0;
   ui.start('queen',()=>tax.pardon());return true;
 }
 if(action==='Collect'){
   ui.start('pickup',()=>{kingdom.board();footBlockers=footBlockers.filter(b=>b!==castBounds[0])});return true;
 }
 if(action==='Talk'){
   triggerInteractionPose('talk');
   if(story==='guard')ui.start('guard',()=>{story='rabbit';toast('Follow the lanterns to the White Rabbit.',3)});
   else ui.start('rabbit',route=>{
     story='car';keyTime=time;kingdom.state.route=route;bell(740,.35);
     toast(route==='royal'?'Walk back to the Sentinel and collect him.':'Get in. Give the Queen an expensive Christmas!',4);
   });
   return true;
 }
 if(action==='Enter'){
   if(story==='car')story='drive';
   beginVehicleTransition(true);return true;
 }
 return !driving;
}
function pursue(u,dt,index){
 const c=u.cruiser.mesh.position,heat=kingdom.state.wanted;
 const wanted=heat>index&&vehicle.z>=-58&&driving;
 if(!wanted){u.path=null;return false}
 // Route along the nearest city street, then turn at an intersection.
 const axis=n=>Math.max(-35,Math.min(35,Math.round(n/35)*35));
 const lead=heat>3?index*.75:0;
 const x=vehicle.x+vehicle.vx*lead,z=vehicle.z+vehicle.vz*lead;
 if(!u.path||Math.hypot(c.x-u.path.x,c.z-u.path.z)<1.1||u.path.until<time){
   const sx=axis(c.x),sz=axis(c.z),tx=axis(x),tz=axis(z);
   const point=Math.hypot(x-c.x,z-c.z)<11?{x,z}:Math.abs(c.x-sx)>1.5&&Math.abs(c.z-sz)>1.5?{x:sx,z:sz}:
    Math.abs(tx-c.x)>1.5&&Math.abs(c.z-sz)<=1.5?{x:tx,z:sz}:Math.abs(tz-c.z)>1.5?{x:sx,z:tz}:{x,z};
   u.path={...point,until:time+.8};
 }
 const dx=u.path.x-c.x,dz=u.path.z-c.z,k=Math.min(1,dt*(6+heat*1.85)/Math.max(.01,Math.hypot(dx,dz)));
 c.x+=dx*k;c.z+=dz*k;
 return true;
}

function updateStory(p){
 updateApproach(p.z);
 roadTick(time,p,camera);
 if(p.z<-215)castTick(time);
 const fade=T.MathUtils.smoothstep(-p.z,56,270);
 scene.fog.far=183+fade*326;
 for(const layer of skyLayers){
   const offset=Math.min(0,p.z+54)*.5;
   layer.position.z=offset;
   layer.scale.z=1-offset/layer.geometry.parameters.radiusTop;
 }
 if(story==='queen'||story==='tax'||story==='done')queen.g.rotation.y=Math.atan2(p.x-queen.x,p.z-queen.z)+Math.PI;
 const k=(time-keyTime)/1.25;
 if(k>=0&&k<=1){
   tossedKeys.visible=true;tossedKeys.position.set(1-k,2+Math.sin(k*Math.PI)*1.5,-294+7*k);
   tossedKeys.rotation.y=k*7;
 }else tossedKeys.visible=false;
 if(story==='drive'&&driving&&p.z>=-57){
   story='queen';toast(kingdom.state.passenger?'Follow the gold marker to Card Tower.':'Smash for cash · Fly into balloons for gifts',3);
 }
}

const SLICE = Object.freeze({ palette: ['#762f47', '#69958e', '#dbcda9', '#444959'], fog: '#514978', fogNear: 9, fogFar: 183 });
const $ = id => document.getElementById(id);
const touchLayout = matchMedia('(pointer: coarse)').matches;
const stick=installThumbstick(touchLayout);
if(touchLayout) $('drive-guide').innerHTML='<span><b>Stick</b> Drive & steer</span><span><b>Drift</b> Slide</span><span><b>Boost</b> Burst</span>';
const scene = new T.Scene();
const updatePadWake=createPadWake(scene);
scene.background = new T.Color(SLICE.fog);
scene.fog = new T.Fog(SLICE.fog, SLICE.fogNear, SLICE.fogFar);
// Keep the DOM UI at native resolution. Avoid the extra multisampled framebuffer
// on phones, where the promenade's adaptive resolution controls world detail.
const renderer = new T.WebGLRenderer({ antialias: !touchLayout });
const comic=comicFilter(renderer);
const comicButton=document.createElement('button');comicButton.id='comic-toggle';comicButton.textContent='Comic OFF';comicButton.setAttribute('aria-pressed','false');comicButton.type='button';
comicButton.setAttribute('aria-label','Comic book filter');
(touchLayout?$('touch-pause').parentElement:document.body).append(comicButton);
comicButton.onclick=()=>{const on=comic.toggle();comicButton.textContent=on?'Comic ON':'Comic OFF';comicButton.setAttribute('aria-pressed',String(on))};
// Driver log reads are synchronous on ANGLE. Keep validation opt-in for diagnostics.
renderer.debug.checkShaderErrors=reviewOptions.has('shaderDebug');
renderer.setPixelRatio(Math.min(devicePixelRatio, touchLayout ? .78 : 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = T.SRGBColorSpace;
$('view').append(renderer.domElement);

const hemisphere = new T.HemisphereLight('#c8d9f3', '#17202a', .8);
scene.add(hemisphere);
const moon = new T.DirectionalLight('#bcd3fa', 1.3);
moon.position.set(-18, 32, 15);
scene.add(moon);
const camera = new T.PerspectiveCamera(57, innerWidth / innerHeight, .1, 280);
const graphicsPolish=createGraphicsPolish({T,scene,renderer,hemisphere,moon});
const blockers = [];
const promenade=createPromenade(T,scene,renderer,blockers);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clearWindow=winterGlass(reducedMotion);
const smash=createSmash(T,scene,reducedMotion);
const normalFov = camera.fov;
const orbitControl = createOrbit();
let footYaw=0;
let footBlockers=[];
let skylineLift=0;
const updateCheshireFamily=createCheshireFamily(scene,reducedMotion);
let nightWorld = null;
let candyCitizens = null;
const rabbitIdleAdapters=[];
const vehiclePresentation=createVehiclePresentation();
const vehiclePoseInput={};
let worldPreparation=Promise.resolve();
const gpuWarmup={ready:false,textures:0,geometryViews:0,milliseconds:0};
const attachedAnimationStatus={seatedScaleMultiplier:1.4,seated:null,rabbitIdle:0,errors:[]};
let seatedPoseProbe=null;
const stuntRamps = [];
const practiceRampVisuals = [];
const crashProps = [];
const marketLights = [];
const palette = SLICE.palette;
const facadeSurfaces = [];
const proceduralBuildings = [];
const roadsAlongX = [];
const roadsAlongZ = [];
const roadMarkings = [];
const loopFallbacks = [];
const routeLaneGuides=createRouteLaneGuides({T,scene});
let routeBureau=null;
const worldAssetStatus = { loaded: [], errors: [] };
const districtDressing = Object.freeze({
  arches: [
    { x: -35, z: -12, yaw: 0 }, { x: 35, z: 23, yaw: 0 },
    { x: 0, z: -15, yaw: 0 }, { x: -15, z: 35, yaw: Math.PI / 2 }
  ],
  watchtower: { x: 54, z: 7, height: 18 },
  dragonCastle: {x:52,z:-21,width:29},
  fencing: [
    { x: 44, z: -34 }, { x: 54, z: -34 },
    { x: 44, z: -6 }, { x: 54, z: -6 },
    { x: 60, z: -27, yaw: Math.PI / 2 }, { x: 60, z: -15, yaw: Math.PI / 2 },
    { x: 41, z: -10, yaw: Math.PI / 2 }
  ]
});
const policeUnits = [];
let escort=null;
// The Bureau's ghost interceptor echoes the last turn from the driver's
// rear quarter. Existing street patrols retain all collision authority.
function tickInterceptor(dt){
 if(!escort)return;
 const {mesh,material}=escort;
 const wanted=!policeUnits.length&&story&&driving&&kingdom?.state.alarm&&kingdom.state.wanted>0&&!kingdom.state.ending&&vehicle.z>=-59;
 if(!wanted){mesh.visible=false;escort.age=0;return}
 const v=vehicle,fx=Math.sin(v.angle),fz=Math.cos(v.angle);
 if(!escort.age){
   escort.side=v.x>53?-1:1;escort.x=v.x;escort.z=v.z;
   mesh.position.set(v.x-6*fx+escort.side*3*fz,1.27,v.z-6*fz-escort.side*3*fx);
 }
 escort.age+=dt;
 const side=escort.side*(2.85+.17*Math.sin(time*1.6));
 const lag=.56+.22*Math.cos(time*1.9);
 const k=1-Math.exp(-5.8*dt);
 // Carry translation so speed alone cannot push the sprite behind the lens.
 mesh.position.x+=v.x-escort.x;mesh.position.z+=v.z-escort.z;
 escort.x=v.x;escort.z=v.z;
 mesh.position.x+=(v.x+side*fz-fx*lag-mesh.position.x)*k;
 mesh.position.z+=(v.z-side*fx-fz*lag-mesh.position.z)*k;
 mesh.position.y=1.05+(reducedMotion?0:.055*Math.sin(time*7));
 const range=mesh.position.distanceTo(camera.position);
 const clearance=Math.hypot(v.x-mesh.position.x,v.z-mesh.position.z);
 material.opacity=Math.min(1,escort.age*2)*T.MathUtils.smoothstep(range,1.9,3.5)*T.MathUtils.smoothstep(clearance,1.3,2.2);
 mesh.visible=material.opacity>.02;
 updateAtlasClip(escort,CHESHIRE_ATLAS.cruiser,escort.age<.35?'sideways_reveal':'pursuit',dt);
 flyBureau(escort,true,vehicle,blockers,dt,time,reducedMotion);
 mesh.scale.x=escort.side>0?1:-1;
}
const groundSurface = box(scene, '#324858', 0, -.2, 0, 125, .4, 125);
const cardWalkableSurfaces = [groundSurface];
const cardGroundRay = new T.Raycaster();
const cardGroundOrigin = new T.Vector3();
const cardGroundDown = new T.Vector3(0, -1, 0);
for (const lane of [-35, 0, 35]) {
  const alongZ = box(scene, '#252238', lane, .02, 0, 9.6, .08, 115);
  const alongX = box(scene, '#252238', 0, .025, lane, 115, .08, 9.6);
  roadsAlongZ.push(alongZ);
  roadsAlongX.push(alongX);
  cardWalkableSurfaces.push(alongZ, alongX);
}
const marketRoundaboutRoad = box(scene, '#252238', -35, .03, -35, 22, .1, 22);
roadsAlongX.push(marketRoundaboutRoad);
cardWalkableSurfaces.push(marketRoundaboutRoad);
for (let i = -11; i < 12; i++) {
  for (const lane of [-35, 0, 35]) {
    roadMarkings.push(box(scene, i % 2 ? '#e6cfa4' : '#514d65', i * 5, .08, lane - 3.5, 2.5, .03, .6));
    roadMarkings.push(box(scene, i % 2 ? '#e6cfa4' : '#514d65', lane - 3.5, .08, i * 5, .6, .03, 2.5));
  }
}

const regalSigns=createRegalSigns(scene);
const sign=regalSigns.sign;

let seed = 731;
function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
for (let x = -49; x <= 49; x += 14) {
  for (let z = -49; z <= 49; z += 14) {
    if (Math.abs(x) < 12 || Math.abs(z) < 12 || Math.hypot(x - 29, z - 24) < 15 || Math.abs(x - 35) < 9 || Math.abs(z - 35) < 9 || Math.abs(x + 35) < 9 || Math.abs(z + 35) < 9) continue;
    // Leave the opening orbit and market pickup clear of scenery and collision.
    if (Math.hypot(x - GETAWAY_START.x, z - GETAWAY_START.z) < 20) continue;
    const height = 5 + rand() * 10;
    const building = group(scene, x, 0, z);
    building.rotation.z = (rand() - .5) * .13;
    building.rotation.y = (rand() - .5) * .08;
    const fallback = group(building);
    const facade = box(fallback, palette[Math.floor(rand() * palette.length)], 0, height / 2, 0, 9, height, 9);
    if (Math.abs(Math.round((x + z) / 14)) % 2 === 0) facadeSurfaces.push(facade);
    box(fallback, '#f2d8ae', 0, height + .3, 0, 10, .6, 10);
    for (let y = 2; y < height - 1; y += 2.5) {
      for (const side of [-2.5, 2.5]) box(fallback, '#ffdca1', side, y, 4.55, 1.4, 1.4, .1);
    }
    proceduralBuildings.push({ root: building, fallback, x, z, height, index: proceduralBuildings.length });
    blockers.push({ x, z, radius: 5 });
  }
}

function landmark(name, x, z, color) {
  const root = group(scene, x, 0, z);
  root.userData.textureSurface = box(root, color, 0, 4, 0, 13, 8, 10);
  for (let i = 0; i < 4; i++) {
    const card = box(root, i % 2 ? '#f3d9a8' : color, (i - 1.5) * 3, 10 + i * .7, 0, 3.2, 5, 7);
    card.rotation.z = (i - 1.5) * .13;
  }
  // The supplied model carries landmark identity without floating poster signs.
  return root;
}

const teaLandmark = landmark('CROOKED TEA MARKET', -35, -23, '#3b9f9a');
const teaMarketSurface = teaLandmark.userData.textureSurface;
// The old placeholder wall spans the highway while the real tea cart streams.
teaLandmark.visible=false;
const croquetLandmark = group(scene, 35, 0, 20);
const towerLandmark = landmark("QUEEN'S CARD TOWER", 0, -49, '#7559ae');
towerLandmark.scale.set(1.15, 1.7, 1.15);
facadeSurfaces.push(towerLandmark.userData.textureSurface);

function texturedMaterial(source, repeatX, repeatY, roughness, metalness) {
  const map = source.clone();
  map.wrapS = T.RepeatWrapping;
  map.wrapT = T.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = Math.min(touchLayout ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({ map, color: '#ffffff', roughness, metalness });
}

Promise.all([
  loadWonderlandTexture('regalPorcelain').catch(()=>loadWonderlandTexture('cardFacade')),
  loadWonderlandTexture('moonlitGround'),
  loadWonderlandTexture('regalPaving').catch(()=>loadWonderlandTexture('midnightRoad')),
  loadWonderlandTexture('teaMarket')
]).then(([cardFacade, moonlitGround, midnightRoad, teaMarket]) => {
  const cardMaterial = materialStyle.surface(texturedMaterial(cardFacade, 1, 1, .48, .025),'porcelain');
  for (const surface of facadeSurfaces) surface.material = cardMaterial;

  groundSurface.material = texturedMaterial(moonlitGround, 6.5, 6.5, .88, 0);
  groundSurface.material.color.set('#433542');
  graphicsPolish.setGroundMaterial(groundSurface.material);

  const roadAlongX = materialStyle.surface(texturedMaterial(midnightRoad, 14.4, 1, .78, .035),'paving');
  const roadAlongZ = materialStyle.surface(texturedMaterial(midnightRoad, 1, 14.4, .78, .035),'paving');
  promenade.wet(roadAlongX);
  promenade.wet(roadAlongZ);
  for (const surface of roadsAlongX) surface.material = roadAlongX;
  for (const surface of roadsAlongZ) surface.material = roadAlongZ;

  teaMarketSurface.material = texturedMaterial(teaMarket, 1, 1, .56, .04);
}).catch(error => console.warn('Using the painted Wonderland material fallbacks:', error));
const croquetSign = sign('CROQUET MILE', 35, 12.2, 19.4, 13);
croquetSign.rotation.y = Math.PI;
for (const x of [28, 35, 42]) {
  const arch = new T.Mesh(new T.TorusGeometry(5, .38, 8, 24, Math.PI), new T.MeshLambertMaterial({ color: '#f5d486' }));
  arch.position.set(x, 5, 20);
  scene.add(arch);
  box(scene, '#be6d8c', x - 4.8, 2.6, 20, .5, 5.2, .5);
  box(scene, '#be6d8c', x + 4.8, 2.6, 20, .5, 5.2, .5);
  box(scene, '#f5d486', x - 4.8, 5.25, 20, .63, .22, .63);
  box(scene, '#f5d486', x + 4.8, 5.25, 20, .63, .22, .63);
}


sign('RABBIT HOLE', 0, 4, 12, 8);

function addPracticeRamp(x, z, alongX = false) {
  const root = group(scene, x, .23, z);
  const surface = box(root, '#eac993', 0, PLAYGROUND_TUNING.rampThickness / 2 + .03, 0,
    alongX ? PLAYGROUND_TUNING.rampLength : PLAYGROUND_TUNING.rampWidth,
    PLAYGROUND_TUNING.rampThickness,
    alongX ? PLAYGROUND_TUNING.rampWidth : PLAYGROUND_TUNING.rampLength);
  cardWalkableSurfaces.push(surface);
  surface.rotation.z = alongX ? -PLAYGROUND_TUNING.rampAngle : 0;
  surface.rotation.x = alongX ? 0 : -PLAYGROUND_TUNING.rampAngle;
  for (const side of [-1, 1]) {
    const stripe = box(root, '#f6d785', alongX ? 0 : side * PLAYGROUND_TUNING.rampWidth * .42,
      PLAYGROUND_TUNING.rampThickness + .08, alongX ? side * PLAYGROUND_TUNING.rampWidth * .42 : 0,
      alongX ? PLAYGROUND_TUNING.rampLength : .12, .045, alongX ? .12 : PLAYGROUND_TUNING.rampLength);
    stripe.rotation.z = alongX ? -PLAYGROUND_TUNING.rampAngle : 0;
    stripe.rotation.x = alongX ? 0 : -PLAYGROUND_TUNING.rampAngle;
  }
  stuntRamps.push({ x, z, radius: PLAYGROUND_TUNING.rampRadius, alongX, cooldown: 0 });
  return root;
}
for (const ramp of PLAYGROUND_TUNING.ramps.slice(0, 1)) practiceRampVisuals.push(addPracticeRamp(ramp.x, ramp.z, ramp.alongX));

function addLoopRoad(x, z, name, innerRadius, outerRadius) {
  const loopRoad = new T.Group();
  loopRoad.position.set(x, .075, z);
  const material = new T.MeshStandardMaterial({ color: '#332d42', roughness: .7, metalness: .08, side: T.DoubleSide });
  const loopSurface = new T.Mesh(new T.RingGeometry(innerRadius, outerRadius, 72), material);
  loopSurface.rotation.x = -Math.PI / 2;
  loopRoad.add(loopSurface);
  const loopStripe = new T.Mesh(new T.RingGeometry(innerRadius + .22, innerRadius + .4, 72), new T.MeshBasicMaterial({ color: '#f3d493', side: T.DoubleSide }));
  loopStripe.rotation.x = -Math.PI / 2;
  loopRoad.add(loopStripe);
  scene.add(loopRoad);
  loopFallbacks.push({ root: loopRoad, x, z });
  sign(name, x, 5.2, z, 10);
  return loopRoad;
}
for (const loop of PLAYGROUND_TUNING.loops.slice(0, 1)) addLoopRoad(loop.x, loop.z, loop.name, loop.innerRadius, loop.outerRadius);

for (let i = 0; i < 5; i++) {
  // Keep the Tea Market lamps beside the driving lane instead of across it.
  const x = -45.5;
  const z = -47.5 + i * 10;
  box(scene, '#483553', x, 2, z, .3, 4, .3);
  const bulb = ball(scene, i % 2 ? '#86e5e2' : '#ffd585', x, 4.15, z, .28, .34, .28);
  bulb.material = new T.MeshBasicMaterial({ color: i % 2 ? '#86e5e2' : '#ffd585' });
  // The batched warm/cool road pools already cover all five market lamps.
  if (touchLayout && i !== 1 && i !== 2) continue;
  const light = new T.PointLight(i % 2 ? '#69d9ed' : '#ffc66d', 18, 22, 2);
  light.position.set(x, 4.2, z);
  scene.add(light);
  marketLights.push({ light, baseX: x, phase: i * .7 });
}
const marketSweep = new T.SpotLight('#f4a8e4', 33, 58, .62, .72, 1.3);
marketSweep.position.set(-35, 11, -42);
marketSweep.target.position.set(-35, .6, -35);
scene.add(marketSweep, marketSweep.target);

function addCrashProp(kind, x, z, width) {
  const root = group(scene, x, .1, z);
  root.rotation.y = -Math.PI / 2;
  makeWonderlandBreakable(T, root, kind);
  crashProps.push({ kind, root, x, z, radius: width * .5, broken: false });
  return root;
}
addCrashProp('crate', -17, -35, 2.35);
addCrashProp('glass', 14, -35, 3.2);

const tartPickup = group(scene, PLAYGROUND_TUNING.tart.x, .15, PLAYGROUND_TUNING.tart.z);
const tartBase = new T.Mesh(new T.CylinderGeometry(.8, .94, .28, 12), new T.MeshStandardMaterial({ color: '#d89857', roughness: .7 }));
tartBase.position.y = .35;
tartPickup.add(tartBase);
const tartTop = new T.Mesh(new T.SphereGeometry(.73, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#f4bc72', roughness: .48 }));
tartTop.position.y = .48;
tartPickup.add(tartTop);
ball(tartPickup, '#cf4e67', 0, 1.15, 0, .19, .22, .19);
const tartSign = sign('HIGHWAY DELIVERY', -42, 4.8, -41, 7.2);
tartSign.rotation.y = Math.PI;

const drinkArch = createKeyholeShowpiece({T,scene,center:PLAYGROUND_TUNING.keyhole,sign:regalSigns.sign});
const standardExitSign = sign('CROQUET BOULEVARD', -8, 3.2, -29, 5.8);
standardExitSign.rotation.y = -Math.PI / 2;

function person(x, z, kind = 'townsfolk') {
  const root = group(scene, x, 0, z);
  const body = group(root);
  const colors = {
    alice: ['#4f769b', '#322745', '#f4d7bd'],
    guard: ['#f3e5cf', '#a93450', '#d8b27d'],
    queen: ['#972d4c', '#f0bd60', '#f5d9bc'],
    vendor: ['#397f79', '#d1a25e', '#efd7b9'],
    rabbit: ['#f2dfca', '#41334b', '#d4a45d'],
    older: ['#d0bf9e', '#422c4e', '#efdac2'],
    driver: ['#a35c77', '#372844', '#f1d8c5']
  }[kind] || ['#e49a48', '#241c2d', '#78442f'];
  box(body, colors[0], 0, 1, 0, .74, 1.15, .52);
  const head = ball(body, colors[2], 0, 1.82, 0, .34, .43, .34);
  ball(body, colors[1], 0, 2.08, 0, .43, .35, .4);
  if (kind === 'rabbit') {
    for (const side of [-1, 1]) {
      const ear = box(body, '#f0d9c8', side * .22, 2.73, 0, .15, .82, .16);
      ear.rotation.z = side * -.16;
      box(body, '#e290aa', side * .22, 2.73, .09, .07, .58, .035).rotation.z = side * -.16;
    }
    const watch = new T.Mesh(new T.TorusGeometry(.2, .045, 6, 14), new T.MeshBasicMaterial({ color: '#ffd17a' }));
    watch.position.set(.38, 1.2, .28);
    body.add(watch);
  }
  if (kind === 'alice' || kind === 'older') {
    for (let i = 0; i < 9; i++) ball(body, colors[1], Math.sin(i * .8) * .31, 2.08 + (i % 2) * .14, Math.cos(i * .8) * .3, .20, .22, .2);
    box(body, colors[0], 0, .62, 0, 1.03, .92, .78);
    box(body, '#f6e5d2', 0, .93, .42, .42, .47, .08);
    if (kind === 'older') {
      box(body, '#c6a967', .54, 1.25, .16, .12, .62, .12);
      box(body, '#c6a967', -.54, 1.25, .16, .12, .62, .12);
    }
  } else if (kind === 'guard') {
    box(body, '#a93450', 0, 1.16, .31, .56, .62, .12);
    box(body, '#fff0d8', 0, 1.2, .40, .28, .36, .04);
    // Legacy guard stays outside this slice; do not leave its floating sign behind.
    box(body, '#a93450', 0, 2.15, 0, .78, .16, .68);
  } else if (kind === 'queen') {
    const skirt = new T.Mesh(new T.ConeGeometry(.82, 1.45, 8), new T.MeshLambertMaterial({ color: '#972d4c' }));
    skirt.position.y = .64;
    body.add(skirt);
    const crown = new T.Mesh(new T.ConeGeometry(.4, .62, 5), new T.MeshLambertMaterial({ color: '#f0bd60' }));
    crown.position.y = 2.65;
    body.add(crown);
  } else if (kind === 'vendor') {
    box(body, '#f4dfbb', 0, 2.15, 0, .88, .18, .78);
    box(body, '#397f79', 0, 2.24, 0, .55, .36, .48);
  }
  for (const side of [-1, 1]) {
    box(body, '#29253f', side * .23, .36, 0, .23, .72, .28);
    box(body, colors[0], side * .48, 1.05, 0, .18, .74, .20);
    box(body, '#493548', side * .23, .08, .12, .38, .17, .56);
  }
  body.traverse(node => { if (node.isMesh) node.castShadow = true; });
  head.castShadow = true;
  return { g: root, body, x, z, angle: Math.PI };
}

const alice = person(29, 24, 'alice');
const guard = person(29, 27, 'guard');
guard.g.visible = false;
const queen = person(0, -37, 'queen');
const teaVendor = person(-31, -21, 'vendor');
const rabbit = person(0, 8, 'rabbit');
const olderAlice = person(35, -35, 'older');
for (const actor of [queen, teaVendor, olderAlice]) actor.g.visible = false;
const actors = { guard, queen, tea_vendor: teaVendor, rabbit, older_alice: olderAlice };
queen.g.scale.setScalar(1.1);
rabbit.g.scale.setScalar(.92);
olderAlice.g.scale.setScalar(1.05);
const openingRabbit = person(-32.5, -42, 'rabbit');
const OPENING_RABBIT_SCALE_MULTIPLIER=1.35;
openingRabbit.g.scale.setScalar(.82*OPENING_RABBIT_SCALE_MULTIPLIER);
openingRabbit.g.rotation.y = Math.atan2(GETAWAY_START.x - openingRabbit.x, GETAWAY_START.z - openingRabbit.z);
const tossedKeys = group(scene, -38.5, -8, -47.5);
const keyLoop = new T.Mesh(new T.TorusGeometry(.13, .04, 7, 15), new T.MeshStandardMaterial({ color: '#ffd87e', metalness: .82, roughness: .22 }));
tossedKeys.add(keyLoop);
box(tossedKeys, '#ffd87e', .18, 0, .03, .35, .07, .07);

const castleAnchor = group(scene, 0, 0, -49);
const teaCartAnchor = group(scene, -42, 0, -39);
const gardenAnchor = group(scene, -17, 0, -45);
gardenAnchor.visible = false;
let aliceMixer = null;
let olderMixer = null;
const mixers = [];
const actorAssets = new Set();
const propAssets = new Set();
const playerMotion = createPlayerControllerState(alice.x, alice.z, alice.angle);
const playerActions = { walk: null, run: null };
const playerBones = new Map();
const playerProceduralOffsets = new Map();
let playerRigRoot = null;
let seatAliceRigRoot = null, cockpitRig = null;
let activePlayerAction = null;
let seatAliceLoaded = false;
let vehicleTransition = null;
let interactionPose = null;

function cloneRigged(source) {
  const clone = source.clone(true);
  const bones = new Map();
  clone.traverse(node => { if (node.isBone) bones.set(node.name, node); });
  clone.traverse(node => {
    if (!node.isSkinnedMesh || !node.skeleton) return;
    const mapped = node.skeleton.bones.map(bone => bones.get(bone.name) || bone);
    const skeleton = new T.Skeleton(mapped, node.skeleton.boneInverses.map(matrix => matrix.clone()));
    node.bind(skeleton, node.bindMatrix.clone());
  });
  return clone;
}

const restBounds=new WeakMap();
function fitImported(model, { height = null, width = null, yaw = 0 } = {}) {
  model.updateMatrixWorld(true);
  // Both Alice instances share the same unanimated geometry and skin bind pose.
  // Fit only once. Derive a conservative culling sphere to avoid walking every
  // skinned vertex on the first dismount, when her walking mesh becomes visible.
  model.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    const cached=restBounds.get(node.geometry);
    if(cached)node.boundingBox=cached.clone();
    else{
      node.computeBoundingBox();
      restBounds.set(node.geometry,node.boundingBox.clone());
    }
    node.boundingSphere=node.boundingBox.getBoundingSphere(new T.Sphere());
    node.boundingSphere.radius*=1.35;
  });
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const factor = height ? height / Math.max(.001, size.y) : width / Math.max(.001, size.x, size.z);
  const fitted = new T.Group();
  model.scale.setScalar(factor);
  model.position.set(-center.x * factor, -bounds.min.y * factor, -center.z * factor);
  fitted.rotation.y = yaw;
  fitted.add(model);
  return fitted;
}

async function mountAsset(key, parent, options = {}) {
  const gltf = await loadWonderlandAsset(key);
  const model = cloneRigged(gltf.scene);
  const fitted = fitImported(model, options);
  parent.add(fitted);
  return { root: fitted, model, animations: gltf.animations };
}

function recordWorldAsset(key) {
  if (!worldAssetStatus.loaded.includes(key)) worldAssetStatus.loaded.push(key);
}

function addKenneyInstances(key, placements) {
  return loadWonderlandAsset(key).then(gltf => {
    gltf.scene.updateMatrixWorld(true);
    const sourceMeshes = [];
    gltf.scene.traverse(node => { if (node.isMesh) sourceMeshes.push(node); });
    if (!sourceMeshes.length) throw new Error(key + ' has no mesh');
    for (const source of sourceMeshes) {
      const geometry = source.geometry.clone().applyMatrix4(source.matrixWorld);
      const material = Array.isArray(source.material)
        ? source.material.map(item => item.clone())
        : source.material.clone();
      const instances = new T.InstancedMesh(geometry, material, placements.length);
      instances.castShadow = false;
      instances.receiveShadow = true;
      const transform = new T.Object3D();
      placements.forEach((placement, index) => {
        transform.position.set(placement.x, placement.y || 0, placement.z);
        transform.rotation.set(0, placement.yaw || 0, 0);
        const scale = placement.scale || 1;
        transform.scale.setScalar(scale);
        transform.updateMatrix();
        instances.setMatrixAt(index, transform.matrix);
      });
      instances.instanceMatrix.needsUpdate = true;
      scene.add(instances);
    }
    recordWorldAsset(key);
    return true;
  }).catch(error => {
    worldAssetStatus.errors.push({ key, message: String(error?.message || error) });
    console.warn('Using the original road fallback for ' + key + ':', error);
    return false;
  });
}

// Three tests a single sphere around an entire InstancedMesh. These Meshy
// batches span the whole city, so keep the draw call and compact only visible
// transforms into its prefix. Placements are immutable in world coordinates.
const streetBatches = [];
const streetFrustum = new T.Frustum(), streetProjection = new T.Matrix4();
function registerStreetBatch(mesh) {
  if (mesh.count < 2) return;
  const transforms = mesh.instanceMatrix.array.slice();
  const matrix = new T.Matrix4();
  mesh.geometry.computeBoundingSphere();
  const bounds = Array.from({length:mesh.count}, (_,i) =>
    mesh.geometry.boundingSphere.clone().applyMatrix4(matrix.fromArray(transforms,i*16)));
  mesh.frustumCulled = false;
  streetBatches.push({mesh,transforms,bounds,indices:bounds.map((_,i)=>i)});
}
function cullStreets() {
  camera.updateMatrixWorld();
  streetFrustum.setFromProjectionMatrix(streetProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for (const {mesh,transforms,bounds,indices,destroyed} of streetBatches) {
    let count=0, changed=false;
    for(let i=0;i<bounds.length;i++){
      if(destroyed?.has(i))continue;
      const sphere=bounds[i];
      if(story&&camera.position.z < -66 && sphere.center.z-camera.position.z>110+sphere.radius*5)continue;
      if(!streetFrustum.intersectsSphere(sphere)) continue;
      if(indices[count]!==i){
        indices[count]=i;
        for(let k=0;k<16;k++) mesh.instanceMatrix.array[count*16+k]=transforms[i*16+k];
        changed=true;
      }
      count++;
    }
    mesh.count=count;
    mesh.visible=count>0;
    if(changed){
      const attr=mesh.instanceMatrix;
      if(attr.clearUpdateRanges&&attr.addUpdateRange){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,count*16);
      }
      attr.needsUpdate=true;
    }
  }
}
function addWonderlandInstances(key, placements, fitOptions = {}) {
  return loadWonderlandAsset(key).then(gltf => {
    const fitted = fitImported(cloneRigged(gltf.scene), fitOptions);
    fitted.updateMatrixWorld(true);
    const sourceMeshes = [];
    fitted.traverse(node => { if (node.isMesh) sourceMeshes.push(node); });
    if (!sourceMeshes.length) throw new Error(key + ' has no mesh');
    for (const source of sourceMeshes) {
      const geometry = source.geometry.clone().applyMatrix4(source.matrixWorld);
      const material = Array.isArray(source.material)
        ? source.material.map(item => item.clone())
        : source.material.clone();
      const instances = new T.InstancedMesh(geometry, material, placements.length);
      instances.castShadow = false;
      instances.receiveShadow = true;
      const transform = new T.Object3D();
      placements.forEach((placement, index) => {
        transform.position.set(placement.x, placement.y || 0, placement.z);
        transform.rotation.set(0, placement.yaw || 0, 0);
        transform.scale.setScalar(placement.scale || 1);
        transform.updateMatrix();
        instances.setMatrixAt(index, transform.matrix);
      });
      instances.instanceMatrix.needsUpdate = true;
      instances.userData.fractureKey=key;
      registerStreetBatch(instances);
      scene.add(instances);
    }
    recordWorldAsset(key);
  }).catch(error => {
    worldAssetStatus.errors.push({ key, message: String(error?.message || error) });
    console.warn('Using the original Wonderland fence fallback for ' + key + ':', error);
  });
}

function addKenneyRoadNetwork() {
  const grid = [-35, 0, 35];
  const coordinates = Array.from({ length: 14 }, (_, index) => -52 + index * 8);
  const straight = [];
  const crossings = [];
  for (const lane of grid) {
    for (const along of coordinates) {
      if (grid.some(crossing => Math.abs(along - crossing) < 4.5)) continue;
      straight.push({ x: along, y: -.095, z: lane, yaw: 0, scale: 8 });
      straight.push({ x: lane, y: -.095, z: along, yaw: Math.PI / 2, scale: 8 });
    }
    for (const crossing of grid) crossings.push({ x: crossing, y: -.095, z: lane, scale: 8 });
  }
  return Promise.all([
    addKenneyInstances('kenneyRoadStraight', straight),
    addKenneyInstances('kenneyRoadCrossroad', crossings)
  ]).then(([straightReady, crossingsReady]) => {
    if (!straightReady || !crossingsReady) return;
    for (const surface of [...roadsAlongX, ...roadsAlongZ, ...roadMarkings]) surface.visible = false;
    return Promise.all(loopFallbacks.map(async loop => {
      const anchor = group(scene, loop.x, -.06, loop.z);
      try {
        const result = await mountAsset('kenneyRoadRoundabout', anchor, { width: 20 });
        loop.root.visible = false;
        result.root.position.y = 0;
        recordWorldAsset('kenneyRoadRoundabout');
      } catch (error) {
        anchor.visible = false;
        worldAssetStatus.errors.push({ key: 'kenneyRoadRoundabout', message: String(error?.message || error) });
      }
    }));
  });
}

function prepareWorldAssets() {
  const districtBuildings = proceduralBuildings.filter(b => !(b.x === 49 && (b.z === -21 || b.z === 7)));
  for(const b of districtBuildings)graphicsPolish.addStatic(b.x,b.z,9,8,.27);
  graphicsPolish.addStatic(52,-21,19,30,.32);
  graphicsPolish.addStatic(54,7,10,10,.3);
  graphicsPolish.addStatic(0,-49,18,15,.28);
  graphicsPolish.addStatic(-42,-39,4.8,3.8,.32);
  const buildings = addWonderlandInstances('castle', districtBuildings.map(b => ({ x: b.x, z: b.z, yaw: (b.index % 4) * Math.PI / 2 })), { width: 9 }).then(() => {
    for (const building of proceduralBuildings) building.root.visible = false;
  });
  const arches = addWonderlandInstances('teaGardenArch', districtDressing.arches, { width: 13 });
  const fence = addWonderlandInstances('candyCaneFence', districtDressing.fencing, { width: 9 });
  const dragonCastle=mountAsset('dragonCastle',scene,{width:districtDressing.dragonCastle.width,yaw:-Math.PI/2}).then(result=>{
    result.root.position.set(districtDressing.dragonCastle.x,0,districtDressing.dragonCastle.z);
    result.root.name='Graham Cracker Dragon Castle · actual supplied Meshy model';
    recordWorldAsset('dragonCastle');
  }).catch(error=>worldAssetStatus.errors.push({key:'dragonCastle',message:String(error)}));
  for(let i=blockers.length-1;i>=0;i--)if(blockers[i].x===49&&(blockers[i].z===-21||blockers[i].z===7))blockers.splice(i,1);
  for(const x of [48,56])for(const z of [-29,-21,-13])blockers.push({x,z,radius:3.6,height:17});
  blockers.push({x:54,z:7,radius:5,height:18});
  const tower = mountAsset('gingerbreadLighthouse', scene, { height: districtDressing.watchtower.height }).then(result => {
    result.root.position.set(districtDressing.watchtower.x, 0, districtDressing.watchtower.z);
    result.root.name = 'Graham Cracker Watchtower · supplied Meshy gingerbread lighthouse';
    recordWorldAsset('gingerbreadLighthouse');
  }).catch(error => worldAssetStatus.errors.push({ key: 'gingerbreadLighthouse', message: String(error) }));
  // Arch piers stay on the verge; the opening and route use existing vehicle collision.
  for (const arch of districtDressing.arches) {
    for(const side of [-1,1])graphicsPolish.addStatic(arch.x+Math.cos(arch.yaw)*side*5.5,arch.z-Math.sin(arch.yaw)*side*5.5,2.8,2.8,.3);
    for (const side of [-1, 1]) blockers.push({
      x: arch.x + Math.cos(arch.yaw) * side * 5.5,
      z: arch.z - Math.sin(arch.yaw) * side * 5.5, radius: .75
    });
  }
  for (const fence of districtDressing.fencing) {
    for (const offset of [-3.6, -1.8, 0, 1.8, 3.6]) blockers.push({
      x: fence.x + Math.cos(fence.yaw || 0) * offset,
      z: fence.z - Math.sin(fence.yaw || 0) * offset, radius: .55
    });
  }
  const watchSign = sign('GRAHAM CRACKER DRAGON CASTLE', 48.5, 9, -31.5, 14.5);
  watchSign.rotation.y = Math.PI / 2;
  const teaGardenSign=sign("QUEEN'S TEA GARDEN",35,8.2,18.2,14);
  teaGardenSign.rotation.y=0;
  return Promise.all([buildings, arches, fence, tower,dragonCastle]);
}

function makeAtlasSprite(sourceTexture, atlas, width, height, x, groundY, z) {
  const texture = sourceTexture.clone();
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.ClampToEdgeWrapping;
  texture.wrapT = T.ClampToEdgeWrapping;
  const frame = atlasFrameRect(atlas.columns, atlas.rows, 0, 0);
  texture.repeat.set(frame.repeatX, frame.repeatY);
  texture.offset.set(frame.offsetX, frame.offsetY);
  const material = new T.MeshBasicMaterial({
    map: texture, transparent: true, alphaTest: .015,
    side: T.DoubleSide, depthWrite: false, toneMapped: false
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), material);
  mesh.position.set(x, groundY + height * ((atlas.anchor?.[1] || 0) / 256 - .5), z);
  mesh.renderOrder = 3;
  scene.add(mesh);
  return { mesh, texture, material, x, z, clipName: 'tell', elapsed: 0, frame: -1 };
}

function applyAtlasFrame(sprite, atlas, column, row) {
  const rect = atlasFrameRect(atlas.columns, atlas.rows, column, row);
  sprite.texture.repeat.set(rect.repeatX, rect.repeatY);
  sprite.texture.offset.set(rect.offsetX, rect.offsetY);
  sprite.frame = column;
}

function updateAtlasClip(sprite, atlas, clipName, dt) {
  if (setAtlasClip(sprite, clipName)) sprite.elapsed = 0;
  sprite.elapsed += dt;
  const clip = atlas.clips[clipName];
  const frame = atlasFrameIndex(clip, sprite.elapsed);
  if (sprite.frame !== frame) applyAtlasFrame(sprite, atlas, frame, clip.row);
  sprite.mesh.lookAt(camera.position.x, sprite.mesh.position.y, camera.position.z);
}

function prepareCheshirePolice() {
  return Promise.all([
    loadWonderlandTexture('cheshireOfficer'),
    loadWonderlandTexture('cheshireCruiser'),
    loadWonderlandTexture('cheshireSmile'),
    loadWonderlandTexture('starSky')
  ]).then(async ([officerTexture, cruiserTexture, smileTexture, starSky]) => {
    await decodeScenery([starSky]);
    starSky.mapping = T.EquirectangularReflectionMapping;
    scene.background = starSky;
    scene.backgroundIntensity = .32;
    scene.fog.color.set(SLICE.fog);

    escort=makeAtlasSprite(cruiserTexture,CHESHIRE_ATLAS.cruiser,2.65,2.65,0,0,0);
    escort.age=0;escort.mesh.visible=false;escort.mesh.name='Bureau ghost interceptor';
    escort.material.forceSinglePass=true;
    for (const [x, z] of [[-44, -34], [44, 34]]) {
      const cruiser = makeAtlasSprite(cruiserTexture, CHESHIRE_ATLAS.cruiser, 5.4, 5.4, x, 0, z);
      const officer = makeAtlasSprite(officerTexture, CHESHIRE_ATLAS.officer, 3.8, 4.4, x + (x < 0 ? 4.6 : -4.6), 0, z + .25);
      const smile = makeAtlasSprite(smileTexture, CHESHIRE_ATLAS.smile, 3.4, 1.7, officer.mesh.position.x, 4.55, z + .25);
      policeUnits.push({
        x, z, officer, cruiser, smile,
        officerClip: 'tell', cruiserClip: 'tell', smileElapsed: 0, arrestTime: 0
      });
    }
    routeBureau=createRouteBureau({T,scene,camera,officerTexture,officerAtlas:CHESHIRE_ATLAS.officer,smileTexture,smileAtlas:CHESHIRE_ATLAS.smile,makeAtlasSprite,reducedMotion});
    for (const key of ['cheshireOfficer', 'cheshireCruiser', 'cheshireSmile', 'starSky']) recordWorldAsset(key);
  }).catch(error => {
    worldAssetStatus.errors.push({ key: 'cheshirePolice', message: String(error?.message || error) });
    console.warn('Using the paper-city night fallback:', error);
  });
}

function updateCheshirePolice(dt) {
  tickInterceptor(dt);
  for (const unit of policeUnits) {
    const speed = Math.hypot(vehicle.vx, vehicle.vz);
    const close = freeRoam && driving && distance(vehicle, unit.x, unit.z) < 11 && speed > 2.5;
    const following=story&&pursue(unit,dt,policeUnits.indexOf(unit));
    const pursuing = following||freeRoam && driving && speed > 4;
    // Slow local shuttles stay on the outer shoulders and turn well before intersections.
    const side = unit.x < 0 ? -1 : 1;
    const cruiser = unit.cruiser.mesh.position;
    if(!following){cruiser.x = side * 32;
    cruiser.z = 18 * Math.sin(time * .15 + (side > 0 ? Math.PI : 0))}
    if(story){
      unit.officer.mesh.position.x=cruiser.x+1.2;unit.officer.mesh.position.z=cruiser.z;
      unit.smile.mesh.position.x=cruiser.x;unit.smile.mesh.position.z=cruiser.z;
    }
    const above=flyBureau(unit,following,vehicle,blockers,dt,time,reducedMotion);
    if(following||unit.flight.remaining>0)damage?.repel(unit,vehicle,policeUnits,dt,above);
    const contact = !following && driving && Math.abs(vehicle.y-above)<1 && Math.hypot(vehicle.x - cruiser.x, vehicle.z - cruiser.z) < 1.8;
    if (contact && !unit.contact) {
      if(story)kingdom.hit({broken:false});
      vehicle.vx *= .72;
      vehicle.vz *= .72;
    }
    unit.contact = contact;
    const officerClip = close ? 'arrest_attempt' : pursuing ? 'pursuit' : openingActive ? 'reveal' : 'tell';
    const cruiserClip = close ? 'brake_block' : pursuing ? 'pursuit' : openingActive ? 'sideways_reveal' : 'tell';
    updateAtlasClip(unit.officer, CHESHIRE_ATLAS.officer, officerClip, dt);
    updateAtlasClip(unit.cruiser, CHESHIRE_ATLAS.cruiser, cruiserClip, dt);
    unit.cruiser.mesh.rotateZ(unit.flight.bank+(unit.flight.spin||0));
    unit.officer.mesh.visible=!following
    unit.smile.mesh.visible=!following||!!unit.flight.remaining
    unit.smileElapsed += dt;
    const smileFrame = Math.floor(unit.smileElapsed / CHESHIRE_ATLAS.smile.frameSeconds) % 8;
    const smileRow = Math.floor(smileFrame / CHESHIRE_ATLAS.smile.columns);
    const smileColumn = smileFrame % CHESHIRE_ATLAS.smile.columns;
    if (unit.smile.frame !== smileFrame) applyAtlasFrame(unit.smile, CHESHIRE_ATLAS.smile, smileColumn, smileRow);
    unit.smile.mesh.lookAt(camera.position.x, unit.smile.mesh.position.y, camera.position.z);
  }
  routeBureau?.update(dt,{active:started&&driving,x:vehicle.x,z:vehicle.z});
}

function loadIntoActor(key, actor, fallback, options = {}, animate = true, cacheKey = key) {
  if (actorAssets.has(cacheKey)) return;
  actorAssets.add(cacheKey);
  return mountAsset(key, actor.g, options).then(result => {
    fallback.visible = false;
    graphicsPolish.track(actor.g,{width:key==='hare'?1.6:1.5,depth:1.2,opacity:.33});
    if(key==='hare')animateStaticIdle(result,{reducedMotion,label:cacheKey}).then(adapter=>{rabbitIdleAdapters.push(adapter);attachedAnimationStatus.rabbitIdle++;}).catch(error=>attachedAnimationStatus.errors.push(String(error)));
    if (animate && key === 'alice') {
      playerRigRoot = result.root;
      result.model.traverse(node => {
        if (!node.isBone) return;
        playerBones.set(node.name, node);
      });
      const walk = result.animations.find(clip => /walk/i.test(clip.name));
      const run = result.animations.find(clip => /run/i.test(clip.name));
      if (walk || run) {
        const mixer = new T.AnimationMixer(result.model);
        for (const [name, clip] of [['walk', walk], ['run', run]]) {
          if (!clip) continue;
          const action = mixer.clipAction(clip);
          action.enabled = true;
          action.setLoop(T.LoopRepeat, Infinity);
          action.setEffectiveWeight(0);
          action.play();
          playerActions[name] = action;
        }
        mixers.push(mixer);
        aliceMixer = mixer;
        if(enhanced) winterMotion=createWinterMotion({T,mixer,model:result.model,actions:playerActions,reducedMotion});
        else setPlayerAnimation('idle', true);
      }
    }
  }).catch(error => { if(cacheKey==='opening-white-rabbit') throw error; console.warn('Actor unavailable', error); });
}

function setPlayerAnimation(mode, immediate = false) {
  const next = mode === 'walk' || mode === 'run' ? playerActions[mode] : null;
  if (next === activePlayerAction) return;
  if (activePlayerAction) {
    if (immediate) activePlayerAction.stop();
    else activePlayerAction.fadeOut(.16);
  }
  activePlayerAction = next;
  if (activePlayerAction) {
    if (immediate) activePlayerAction.reset().setEffectiveWeight(1).play();
    else activePlayerAction.reset().setEffectiveWeight(1).fadeIn(.16).play();
  }
}

function triggerInteractionPose(kind = 'talk') {
  interactionPose = { kind, elapsed: 0, duration: kind === 'talk' ? .7 : .48 };
}

function placeOnFoot(exit){
  footYaw=vehicle.angle;
  footBlockers=[...blockers,...crashProps.filter(p=>!p.broken),{x:vehicle.x,z:vehicle.z,radius:1.18,height:1.65}];
  if(story)footBlockers.push(...castBounds.slice(kingdom?.state.passenger?1:0));
  if(openingRabbit.g.visible)footBlockers.push({x:openingRabbit.x,z:openingRabbit.z,radius:.48,height:2.6});
  alice.x=exit.x; alice.z=exit.z; alice.angle=vehicle.angle;
  Object.assign(playerMotion,createPlayerControllerState(exit.x,exit.z,vehicle.angle),{y:exit.y??0});
  winterMotion?.reset();
  alice.g.position.set(exit.x,playerMotion.y,exit.z);
  alice.g.rotation.y=vehicle.angle;
  vehicle.vx=vehicle.vz=0;
  driverSeat.visible=driver.g.visible=driving=false;
  alice.g.visible=true;
}
function animatePlayer(dt) {
  if (vehicleTransition) vehicleTransition.elapsed = Math.min(vehicleTransition.duration, vehicleTransition.elapsed + dt);
  const transition = vehicleTransition;
  const progress = transition ? Math.min(1, transition.elapsed / transition.duration) : 0;
  if (transition && progress >= .5 && !transition.swapped) {
    transition.swapped = true;
    driving = transition.toDriving;
    if (driving) {
      ignition(audioRig,audioMuted)
      if(firstRide){firstRide=false;reveal=reducedMotion?0:1.55;orbitControl.yaw=0}
      else orbitControl.yaw+=footYaw-vehicle.angle;
      orbitControl.idle=0;
      orbitControl.pitch=Math.max(.08,orbitControl.pitch);
      playerMotion.vx = playerMotion.vz = playerMotion.speed = 0;
    } else placeOnFoot(transition.exit);
    driverSeat.visible = driving;
    alice.g.visible = !driving;
    driver.g.visible = driving && !seatAliceLoaded;
  }
  if (transition && progress >= 1) vehicleTransition = null;

  if (interactionPose) {
    interactionPose.elapsed += dt;
    if (interactionPose.elapsed >= interactionPose.duration) interactionPose = null;
  }

  if(winterMotion){
    winterMotion.update(dt,playerMotion,{driving,transition,progress,interactionPose});
    return;
  }
  const moving = playerMotion.speed > .3 && !driving && !vehicleTransition;
  const mode = moving ? (playerMotion.sprinting ? 'run' : 'walk') : 'idle';
  setPlayerAnimation(mode);
  if (activePlayerAction) {
    const nominal = mode === 'run' ? 4.4 : 2.35;
    activePlayerAction.setEffectiveTimeScale(T.MathUtils.clamp(playerMotion.speed / nominal, .75, 1.55));
  }
  if (aliceMixer) aliceMixer.update(dt);

  const breathing = Math.sin(time * 2.1) * .012;
  const walkLean = moving ? Math.min(.055, playerMotion.speed * .004) : 0;
  const gesture = interactionPose
    ? Math.sin(Math.PI * Math.max(0, Math.min(1, interactionPose.elapsed / interactionPose.duration)))
    : 0;
  for (const [name, bone] of playerBones) {
    const previous = playerProceduralOffsets.get(name) || { x: 0, y: 0, z: 0 };
    bone.rotation.x -= previous.x;
    bone.rotation.y -= previous.y;
    bone.rotation.z -= previous.z;
    const offset = { x: 0, y: 0, z: 0 };
    if (/Spine2/.test(name)) {
      offset.x = breathing - walkLean - (transition ? Math.sin(Math.PI * progress) * .10 : 0);
    } else if (/Head/.test(name)) {
      offset.x = interactionPose ? Math.sin(interactionPose.elapsed * 18) * .035 * gesture : 0;
    } else if (/RightArm/.test(name) && interactionPose) {
      const boardLift = interactionPose.kind === 'talk' ? .17 : .28;
      offset.z = -boardLift * gesture;
      offset.x = -.12 * gesture;
    } else if (/LeftArm/.test(name) && transition) {
      offset.z = Math.sin(Math.PI * progress) * .10;
    }
    bone.rotation.x += offset.x;
    bone.rotation.y += offset.y;
    bone.rotation.z += offset.z;
    if (offset.x || offset.y || offset.z) playerProceduralOffsets.set(name, offset);
    else playerProceduralOffsets.delete(name);
  }
  if (playerRigRoot) {
    playerRigRoot.position.y = moving ? Math.abs(Math.sin(time * (playerMotion.sprinting ? 15 : 11))) * (playerMotion.sprinting ? .055 : .025) : 0;
    playerRigRoot.rotation.z = transition ? (transition.toDriving ? -1 : 1) * Math.sin(Math.PI * progress) * .07 : 0;
  }
}

function beginVehicleTransition(toDriving, exit = null) {
  if (vehicleTransition) return false;
  stick.reset();
  vehicleTransition = { toDriving, exit, elapsed: 0, duration: .42, swapped: false };
  triggerInteractionPose(toDriving ? 'board' : 'exit');
  return true;
}

function blendSubject(t){
  const blend=T.MathUtils.smoothstep(t.elapsed/t.duration,0,1);
  const seat=t.toDriving?blend:1-blend;
  const outside=t.exit||alice;
  return {x:T.MathUtils.lerp(outside.x,vehicle.x,seat),z:T.MathUtils.lerp(outside.z,vehicle.z,seat),
    angle:vehicle.angle,seat};
}

const car = sleigh(scene, GETAWAY_START.x, GETAWAY_START.z, '#a5466a');
const driver = person(0, 0, 'driver');
scene.remove(driver.g);
car.v.add(driver.g);
driver.g.scale.setScalar(.45);
driver.g.position.set(0, .59, 0);
driver.g.visible = false;
driver.body.rotation.x = -.12;
  driver.g.rotation.y = 0;
driver.g.traverse(node => { if (node.isMesh) node.castShadow = true; });
let vehicleBaseScale = 1.65;
let vehicleVisualScale = 1;
car.v.scale.setScalar(vehicleBaseScale);
car.v.position.y=VEHICLE_PRESENTATION.rideHeight;
const roadsterRoot = new T.Group();
car.v.add(roadsterRoot);
const driverSeat = new T.Group();
car.v.add(driverSeat);
const cockpitFill = new T.PointLight('#ffe5c6', 8.4, 11, 2);
cockpitFill.position.set(0,3,0);
car.v.add(cockpitFill);
driverSeat.visible = false;
const fallbackVehicle = car.v.children.filter(child => child !== driver.g && child !== roadsterRoot && child !== driverSeat && child !== cockpitFill);
const roadsterAssetPromise = mountAsset('roadster', roadsterRoot, { width: 4.6, yaw: Math.PI / 2 }).then(() => {
  roadsterRoot.userData.lacquer= lacquer(T,roadsterRoot);
  for (const child of fallbackVehicle) child.visible = false;
  vehicleBaseScale = 1;
  setVehicleSize(vehicleVisualScale);
  return true;
}).catch(error => {
  console.warn('Using the hover-sleigh roadster fallback:', error);
  return false;
});
let teaBikeRoot = null;
let vehicleKind = 'roadster';

for (const side of [-1, 1]) {
  const glow = box(car.v, '#7be9ff', side * .88, .28, 0, .08, .08, 2.5);
  glow.material = new T.MeshBasicMaterial({ color: '#7be9ff' });
  const engine = ball(car.v, '#ff7ad8', side * .65, .45, -1.25, .19, .12, .22);
  engine.material = new T.MeshBasicMaterial({ color: '#ff7ad8' });
}

const boostJetRoot = new T.Group();
const underglow = createHovercarNeon({T,car,reducedMotion});
graphicsPolish.track(car.v,{width:4.2,depth:5.5,opacity:.4,fadeHeight:4,respectScale:true});
boostJetRoot.name = 'boost-afterburners';
boostJetRoot.frustumCulled = false;
car.v.add(boostJetRoot);
function makeBoostFlameMaterial(core = false) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    blending: T.AdditiveBlending, toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: core ? BOOST_VFX_TUNING.boostCoreOpacity : BOOST_VFX_TUNING.boostJetOpacity },
      uCore: { value: core ? 1 : 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewDirection;
      void main() {
        vUv = uv;
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
        vViewDirection = normalize(-viewPosition.xyz);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uCore;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewDirection;
      void main() {
        float axis = smoothstep(0.0, 0.075, vUv.y) * (1.0 - smoothstep(0.80, 1.0, vUv.y));
        float turbulence = 0.5 + 0.5 * sin(vUv.y * 35.0 - uTime * 27.0 + sin(vUv.x * 19.0 + uTime * 11.0));
        float filament = 0.82 + 0.18 * turbulence;
        float rim = pow(1.0 - abs(dot(normalize(vViewNormal), normalize(vViewDirection))), 1.25);
        float body = mix(0.36 + rim * 0.64, 0.88 + turbulence * 0.12, uCore);
        float alpha = axis * body * uOpacity * filament;
        if (alpha < 0.008) discard;
        vec3 cold = vec3(0.10, 0.70, 1.00);
        vec3 plasma = vec3(0.78, 0.97, 1.00);
        vec3 color = mix(cold, plasma, clamp(uCore * 0.9 + turbulence * 0.24, 0.0, 1.0));
        gl_FragColor = vec4(color * (1.0 + uCore * 0.35 + turbulence * 0.12), alpha);
      }
    `
  });
}
const boostJetOuterMaterial = makeBoostFlameMaterial(false);
const boostJetCoreMaterial = makeBoostFlameMaterial(true);
const boostNozzleMaterial = new T.MeshBasicMaterial({
  color: '#bafaff', transparent: true, opacity: .84,
  blending: T.AdditiveBlending, depthWrite: false, toneMapped: false
});
const boostJetSockets = [];
for (const [index, side] of [-1, 1].entries()) {
  const socket = new T.Group();
  socket.name = index ? 'right-boost-nozzle' : 'left-boost-nozzle';
  socket.position.set(side * .72, .64, -2.02);
  socket.visible = false;
  const outerFlame = new T.Mesh(
    new T.CylinderGeometry(.008, .205, BOOST_VFX_TUNING.boostJetLength, 12, 2, true),
    boostJetOuterMaterial
  );
  outerFlame.rotation.x = -Math.PI / 2;
  outerFlame.position.z = -BOOST_VFX_TUNING.boostJetLength * .5;
  socket.add(outerFlame);
  const hotCore = new T.Mesh(
    new T.CylinderGeometry(.004, .078, BOOST_VFX_TUNING.boostJetLength * .72, 10, 2, true),
    boostJetCoreMaterial
  );
  hotCore.rotation.x = -Math.PI / 2;
  hotCore.position.z = -BOOST_VFX_TUNING.boostJetLength * .36;
  socket.add(hotCore);
  const nozzleRing = new T.Mesh(new T.TorusGeometry(.19, .035, 8, 20), boostNozzleMaterial);
  nozzleRing.position.z = -.03;
  socket.add(nozzleRing);
  const plasmaSocket = new T.Mesh(new T.SphereGeometry(.115, 12, 8), boostNozzleMaterial);
  plasmaSocket.position.z = -.11;
  socket.add(plasmaSocket);
  boostJetRoot.add(socket);
  boostJetSockets.push(socket);
}

const rabbitHole = group(scene, 0, .04, 8);
const hole = new T.Mesh(new T.TorusGeometry(2, .22, 8, 26), new T.MeshBasicMaterial({ color: '#8d78cf' }));
hole.rotation.x = -Math.PI / 2;
rabbitHole.add(hole);

const marker = new T.Group();
const markerRing = new T.Mesh(new T.RingGeometry(1.55, 1.9, 32), new T.MeshBasicMaterial({ color: '#ffd77d', side: T.DoubleSide }));
markerRing.rotation.x = -Math.PI / 2;
marker.add(markerRing);
const markerGem = new T.Mesh(new T.OctahedronGeometry(.34), new T.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#9a5e20', emissiveIntensity: .8, metalness: .25, roughness: .3 }));
markerGem.position.y = 2.65;
marker.add(markerGem);
scene.add(marker);

const keys = new Set();
const pressed = new Set();
addEventListener('keydown', event => {
  if (!keys.has(event.code)) pressed.add(event.code);
  keys.add(event.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
});
addEventListener('keyup', event => keys.delete(event.code));
const clearInput = () => { stick.reset(); keys.clear(); pressed.clear(); };
addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });

let started = false;
let paused = false;
let driving = false;
let time = 0;
let toastUntil = 0;
let message = '';
let mission = createMission01();
let getaway = createGetawayRun();
let freeRoam = false;
let openingActive = false;
let openingElapsed = 0;
let audioRig = null;
let alphaAudio = null;
let audioMuted = false;
try { audioMuted = localStorage.getItem('wonderland-audio-muted') === 'true'; } catch {}
const audioButton = $('audio-toggle');
function updateAudioButton() {
  audioButton.textContent = audioMuted ? 'Sound off' : 'Sound on';
  audioButton.setAttribute('aria-pressed', String(audioMuted));
}
function syncMaster() {
  if (!audioRig) return;
  const audible=(started||radio.preview) && (!paused || getaway.complete) && !document.hidden && !audioMuted;
  const {master,context}=audioRig;
  const target=audible ? .32 : 0;
  if (audioRig.target===target) return;
  audioRig.target=target;
  master.gain.cancelScheduledValues(context.currentTime);
  master.gain.setValueAtTime(master.gain.value,context.currentTime);
  master.gain.linearRampToValueAtTime(target,context.currentTime+.028);
}
updateAudioButton();
audioButton.onclick = () => {
  audioMuted = !audioMuted;
  try { localStorage.setItem('wonderland-audio-muted', String(audioMuted)); } catch {}
  createVehicleAudio()?.context.resume().catch(() => {});
  syncMaster();
  updateAudioButton();
  radio.sync();
};
const radio=installRadio({
  connect(){
    const rig=createVehicleAudio();
    return rig&&{context:rig.context,music:alphaAudio.musicInput};
  },
  muted:()=>audioMuted,
  unmute(){if(audioMuted)audioButton.click()}
});
document.addEventListener('visibilitychange',()=>radio.suspend(document.hidden||paused));
let flight = 0;
let driftCharge = 0;
let turnLead = 0;
let driftKick = 0;
let boostTimer = 0;
let boostCooldown = 0;
let boostEmission = 0;
let driftEmission = 0;
let hoverEmission = 0;
let keyholeSparkTime = 0;
let keyholeSparkEmission = 0;
let nightTint = false;
let sceneChangeCount = 0;
let playerWalking = false;
const vehicle = { x: GETAWAY_START.x, z: GETAWAY_START.z, y: 0, angle: GETAWAY_START.angle, gear: 1, vx: 0, vz: 0, verticalVelocity: 0, rampCooldown: 0, visualBank: 0 };
let teaBikeReady = false;
const particlePositions = new Float32Array(BOOST_VFX_TUNING.particleCapacity * 3);
const particleColors = new Float32Array(BOOST_VFX_TUNING.particleCapacity * 3);
const particleSizes = new Float32Array(BOOST_VFX_TUNING.particleCapacity);
const particleOpacities = new Float32Array(BOOST_VFX_TUNING.particleCapacity);
const particleSparks = new Float32Array(BOOST_VFX_TUNING.particleCapacity);
const particleGeometry = new T.BufferGeometry();
particleGeometry.setAttribute('position', new T.BufferAttribute(particlePositions, 3));
particleGeometry.setAttribute('color', new T.BufferAttribute(particleColors, 3));
particleGeometry.setAttribute('aSize', new T.BufferAttribute(particleSizes, 1));
particleGeometry.setAttribute('aOpacity', new T.BufferAttribute(particleOpacities, 1));
particleGeometry.setAttribute('aSpark', new T.BufferAttribute(particleSparks, 1));
const particleMaterial = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: 'attribute vec3 color; attribute float aSize; attribute float aOpacity; attribute float aSpark; varying vec3 vColor; varying float vOpacity; varying float vSpark; uniform float uTime; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=clamp(aSize*320.0/max(1.0,-mv.z),1.0,72.0); gl_Position=projectionMatrix*mv; vColor=color; vOpacity=aOpacity; vSpark=aSpark; }',
  fragmentShader: 'varying vec3 vColor; varying float vOpacity; varying float vSpark; uniform float uTime; void main(){ vec2 p=gl_PointCoord-vec2(.5); float d=length(p*vec2(1.0,1.25)); float core=1.0-smoothstep(.04,.20,d); float halo=1.0-smoothstep(.12,.5,d); float roundGlow=core*.74+halo*.26; float diamond=1.0-smoothstep(.07,.34,abs(p.x)*1.1+abs(p.y)*.78); float sparkEdge=(1.0-smoothstep(.018,.13,abs(p.x)))*(1.0-smoothstep(.055,.47,abs(p.y))); float horizontalRay=(1.0-smoothstep(.018,.14,abs(p.y)))*(1.0-smoothstep(.035,.42,abs(p.x))); float sparkGlow=max(diamond*.58,max(sparkEdge,horizontalRay*.66)); float glow=mix(roundGlow,sparkGlow,vSpark); float pulse=.82+.18*sin(uTime*19.0+vOpacity*31.0); vec3 tint=mix(vColor,vec3(1.0,.995,.94),vSpark*core*.7); if(glow<.012) discard; gl_FragColor=vec4(tint,glow*vOpacity*pulse); }'
});
const particleMesh = new T.Points(particleGeometry, particleMaterial);
particleMesh.frustumCulled = false;
particleMesh.renderOrder = 2;
scene.add(particleMesh);
const particles = Array.from({ length: BOOST_VFX_TUNING.particleCapacity }, () => ({
  x: 0, y: -200, z: 0, vx: 0, vy: 0, vz: 0,
  life: 0, maxLife: 1, size: .2, spark: false, color: new T.Color('#ffffff')
}));
let particleCursor = 0;
// Keep the empty effects visible for shader warm-up, then skip idle frames.
particleMesh.visible=true;

const ribbonPositions = new Float32Array(BOOST_VFX_TUNING.ribbonCapacity * 4 * 3);
const ribbonColors = new Float32Array(BOOST_VFX_TUNING.ribbonCapacity * 4 * 3);
const ribbonOpacities = new Float32Array(BOOST_VFX_TUNING.ribbonCapacity * 4);
const ribbonBoosts = new Float32Array(BOOST_VFX_TUNING.ribbonCapacity * 4);
const ribbonIndices = new Uint16Array(BOOST_VFX_TUNING.ribbonCapacity * 6);
for (let i = 0; i < BOOST_VFX_TUNING.ribbonCapacity; i++) {
  const v = i * 4, f = i * 6;
  ribbonIndices.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], f);
}
const ribbonGeometry = new T.BufferGeometry();
ribbonGeometry.setAttribute('position', new T.BufferAttribute(ribbonPositions, 3));
ribbonGeometry.setAttribute('color', new T.BufferAttribute(ribbonColors, 3));
ribbonGeometry.setAttribute('aOpacity', new T.BufferAttribute(ribbonOpacities, 1));
ribbonGeometry.setAttribute('aBoost', new T.BufferAttribute(ribbonBoosts, 1));
ribbonGeometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(BOOST_VFX_TUNING.ribbonCapacity * 8), 2));
for (let i = 0; i < BOOST_VFX_TUNING.ribbonCapacity; i++) {
  ribbonGeometry.attributes.uv.array.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8);
}
ribbonGeometry.setIndex(new T.BufferAttribute(ribbonIndices, 1));
const ribbonMaterial = new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide,
  blending: T.AdditiveBlending, toneMapped: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: 'attribute vec3 color; attribute float aOpacity; attribute float aBoost; varying vec3 vColor; varying float vOpacity; varying float vBoost; varying vec2 vUv; void main(){ vColor=color; vOpacity=aOpacity; vBoost=aBoost; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'varying vec3 vColor; varying float vOpacity; varying float vBoost; varying vec2 vUv; uniform float uTime; void main(){ float across=abs(vUv.x-.5); float edge=1.0-smoothstep(.22,.5,across); float launch=smoothstep(0.0,.095,vUv.y); float tail=1.0-smoothstep(.73,1.0,vUv.y); float core=1.0-smoothstep(.022,.25,across); float wave=.5+.5*sin(vUv.y*41.0-uTime*22.0+sin(vUv.x*29.0+uTime*7.0)); float pulse=.80+.20*wave; float filament=pow(max(0.0,sin(vUv.x*88.0+vUv.y*19.0-uTime*20.0)),8.0); vec3 hot=mix(vColor,vec3(.94,1.0,1.0),core*(.52+.36*vBoost)); float alpha=vOpacity*edge*launch*tail*pulse; if(alpha<.008) discard; gl_FragColor=vec4(hot*(1.0+.2*vBoost+filament*.28),alpha); }'
});
const ribbonMesh = new T.Mesh(ribbonGeometry, ribbonMaterial);
ribbonMesh.frustumCulled = false;
ribbonMesh.renderOrder = 2;
scene.add(ribbonMesh);
const ribbons = Array.from({ length: BOOST_VFX_TUNING.ribbonCapacity }, () => ({
  x: 0, y: -200, z: 0, vx: 0, vy: 0, vz: 0, dx: 0, dz: 1, angle: 0,
  life: 0, maxLife: 1, width: .08, length: 1, boosted: false, color: new T.Color('#ffffff')
}));
let ribbonCursor = 0;
ribbonMesh.visible=true;

function active() { return driving ? vehicle : alice; }
function distance(a, x, z) { return Math.hypot(a.x - x, a.z - z); }
function sampleCardGroundY(x, z) {
  if(story&&z<-57)return roadBase(z,x);
  cardGroundOrigin.set(x, 55, z);
  cardGroundRay.set(cardGroundOrigin, cardGroundDown);
  const hit = cardGroundRay.intersectObjects(cardWalkableSurfaces, false)[0];
  return scene.userData.ground?.(x,z,hit?.point.y??0)??(hit?.point.y??0);
}
function cardActorBlocked(x, z, radius) {
  return blockers.some(blocker => Math.hypot(x - blocker.x, z - blocker.z) < blocker.radius + radius)
    || crashProps.some(prop => !prop.broken && Math.hypot(x - prop.x, z - prop.z) < prop.radius + radius);
}
let cardSkyWorld = null;
function toast(text, duration = 4) {
  message = text;
  toastUntil = time + duration;
  $('toast').textContent = text;
}
function createVehicleAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || audioRig) return audioRig;
  try {
    const context = new Audio();
    const master = context.createGain();
    master.gain.value = .32;
    master.connect(context.destination);
    const engine = context.createOscillator();
    const engineFilter = context.createBiquadFilter();
    const engineGain = context.createGain();
    engine.type = 'sawtooth';
    engine.frequency.value = 48;
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 360;
    engineGain.gain.value = .035;
    engine.connect(engineFilter).connect(engineGain).connect(master);
    engine.start();
    const slide = context.createOscillator();
    const slideFilter = context.createBiquadFilter();
    const slideGain = context.createGain();
    slide.type = 'triangle';
    slide.frequency.value = 210;
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 640;
    slideFilter.Q.value = .8;
    slideGain.gain.value = 0;
    slide.connect(slideFilter).connect(slideGain).connect(master);
    slide.start();
    const boost = context.createOscillator();
    const boostFilter = context.createBiquadFilter();
    const boostGain = context.createGain();
    boost.type = 'sawtooth';
    boost.frequency.value = 104;
    boostFilter.type = 'highpass';
    boostFilter.frequency.value = 360;
    boostGain.gain.value = 0;
    boost.connect(boostFilter).connect(boostGain).connect(master);
    boost.start();
    alphaAudio = createAlphaAudio(context, master);
    alphaAudio.routeVehicle(engineGain, slideGain, boostGain);
    audioRig = { context, engine, engineGain, engineFilter, slide, slideFilter, slideGain, boost, boostFilter, boostGain, master };
    return audioRig;
  } catch { return null; }
}
function updateVehicleAudio(speed, drifting, kick, boosting) {
  if (!audioRig) return;
  const { context, engine, engineFilter, slide, slideFilter, slideGain, boost, boostFilter, boostGain } = audioRig;
  // Web Audio interpolates each target. Avoid scheduling the same eight
  // curves every frame while parked, conversing or walking.
  const pitch=Math.round(speed*32);
  const flags=(driving?1:0)|(drifting?2:0)|(kick?4:0)|(boosting?8:0);
  if(audioRig.pitch===pitch && audioRig.flags===flags)return;
  audioRig.pitch=pitch;
  audioRig.flags=flags;
  const now = context.currentTime;
  engine.frequency.setTargetAtTime(42 + speed * 8.5 + (kick ? 25 : 0) + (boosting ? 48 : 0), now, .08);
  engineFilter.frequency.setTargetAtTime(260 + speed * 20 + (boosting ? 250 : 0), now, .1);
  slide.frequency.setTargetAtTime(180 + speed * 12, now, .07);
  slideFilter.frequency.setTargetAtTime(440 + speed * 24, now, .08);
  slideGain.gain.setTargetAtTime(driving && drifting ? .045 : 0, now, .06);
  boost.frequency.setTargetAtTime(92 + speed * 5.2, now, .05);
  boostFilter.frequency.setTargetAtTime(340 + speed * 16, now, .06);
  boostGain.gain.setTargetAtTime(driving && boosting ? .032 : 0, now, .07);
}
function setVehicleSize(scale) {
  vehicleVisualScale = scale;
  car.v.scale.setScalar(vehicleBaseScale * scale);
}
function actorDistance(actor) { return distance(alice, actor.x, actor.z); }
function targetActor() {
  const target = currentTarget(mission);
  return target?.actor ? actors[target.actor] : null;
}

function addFlowers() {
  const colors = ['#f2c3da', '#ffdb86', '#bee4d1', '#dfb8f4'];
  for (let i = 0; i < 28; i++) {
    const angle = i * 2.399;
    const radius = 6 + (i % 5) * 2.5;
    const x = Math.cos(angle) * radius - 5;
    const z = Math.sin(angle) * radius - 40;
    box(scene, '#398a63', x, .55, z, .12, 1.1 + (i % 3) * .25, .12);
    for (let petal = 0; petal < 5; petal++) {
      const a = petal * Math.PI * 2 / 5;
      ball(scene, colors[i % colors.length], x + Math.cos(a) * .28, 1.18 + (i % 3) * .25, z + Math.sin(a) * .28, .22, .13, .22);
    }
    ball(scene, '#ffd86e', x, 1.2 + (i % 3) * .25, z, .15, .15, .15);
  }
}

function transformTown() {
  if (nightTint) return;
  nightTint = true;
  sceneChangeCount++;
  const dreamPalette = ['#bc739f', '#6eb6a8', '#e3bb73', '#8374ba'];
  let index = 0;
  for (const material of mats.values()) {
    if (material.color) material.color.lerp(new T.Color(dreamPalette[index++ % dreamPalette.length]), .34);
  }
  if (scene.background?.isColor) scene.background.set('#50668b');
  scene.fog.color.set('#50668b');
  scene.fog.far = 160;
  hemisphere.color.set('#fce1ee');
  hemisphere.groundColor.set('#749a84');
  moon.color.set('#fff1c8');
  moon.intensity = 2.8;
  gardenAnchor.visible = true;
  addFlowers();
  mountAsset('teaGarden', gardenAnchor, { width: 20, yaw: -.14 })
    .catch(error => console.warn('Using the blooming street fallback:', error));
  toast('THE QUEEN SMILES · The same streets burst into bloom!', 6);
}

function makeTeaBike() {
  if (teaBikeRoot) return;
  roadsterRoot.visible = false;
  for (const child of fallbackVehicle) child.visible = false;
  vehicleBaseScale = 1;
  vehicleVisualScale = 1;
  car.v.scale.setScalar(1);
  teaBikeRoot = new T.Group();
  car.v.add(teaBikeRoot);
  const frame = new T.MeshStandardMaterial({ color: '#c14b68', metalness: .26, roughness: .43 });
  const porcelain = new T.MeshStandardMaterial({ color: '#f5e5c4', metalness: .04, roughness: .26 });
  const rubber = new T.MeshStandardMaterial({ color: '#342a42', roughness: .84 });
  function spoke(a, b, radius, material) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b), direction = new T.Vector3().subVectors(end, start);
    const segment = new T.Mesh(new T.CylinderGeometry(radius, radius, direction.length(), 8), material);
    segment.position.copy(start).add(end).multiplyScalar(.5);
    segment.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
    teaBikeRoot.add(segment);
    return segment;
  }
  for (const z of [-.96, .96]) {
    const wheel = new T.Mesh(new T.TorusGeometry(.62, .09, 8, 24), rubber);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, .68, z);
    teaBikeRoot.add(wheel);
    spoke([-.06, .68, z], [.06, .68, z], .065, frame);
    for (let spokeIndex = 0; spokeIndex < 8; spokeIndex++) {
      const angle = spokeIndex * Math.PI / 4;
      spoke([-.045, .68, z], [-.045, .68 + Math.sin(angle) * .54, z + Math.cos(angle) * .54], .018, porcelain);
    }
  }
  spoke([0, .68, -.96], [0, .70, .05], .085, frame);
  spoke([0, .68, .96], [0, 1.12, -.08], .085, frame);
  spoke([0, .70, .05], [0, 1.12, -.08], .085, frame);
  spoke([0, .70, .05], [0, .47, -.08], .075, frame);
  spoke([0, .47, -.08], [0, .68, .96], .075, frame);
  spoke([-.44, 1.22, -.22], [.44, 1.22, -.22], .065, porcelain);
  spoke([0, 1.12, -.08], [0, 1.42, -.08], .06, frame);
  const seat = new T.Mesh(new T.BoxGeometry(.64, .13, .40), frame);
  seat.position.set(0, 1.28, .36);
  teaBikeRoot.add(seat);
  const basket = new T.Mesh(new T.BoxGeometry(1.1, .48, .7), porcelain);
  basket.position.set(0, 1.15, .93);
  teaBikeRoot.add(basket);
  const canopy = new T.Mesh(new T.TorusGeometry(.56, .09, 8, 18, Math.PI), frame);
  canopy.position.set(0, 1.54, .93);
  canopy.rotation.x = Math.PI / 2;
  teaBikeRoot.add(canopy);
  ball(teaBikeRoot, '#83d9cb', 0, 1.65, .93, .42, .40, .42);
  for (const side of [-1, 1]) {
    const lamp = ball(teaBikeRoot, '#ffe69c', side * .16, 1.77, .93, .065);
    lamp.material = new T.MeshBasicMaterial({ color: '#ffe69c' });
  }
  mountAsset('teaCart', teaBikeRoot, { height: 2.35, yaw: Math.PI / 2 })
    .then(result => { result.root.position.set(0, .72, .97); result.root.scale.multiplyScalar(.65); })
    .catch(error => console.warn('Using the teapot cargo basket fallback:', error));
}

let heroAssetsReady = false;
let preparingAssets = null;
// Compile with the same lighting, output color space and tone mapping as gameplay.
// Referencing drawables in a temporary list preserves their real scene parents.
// TextureLoader stores an HTMLImageElement. Chrome may still have to decode
// and flip it synchronously on the first WebGL upload. Resolve each shared
// source once, with the same alpha/orientation conventions as WebGL.
async function decodeScenery(maps){
 if(typeof createImageBitmap!=='function')return;
 const seen=new Set(),queue=[];
 for(const map of maps){
   const img=map.image;
   if(!(img instanceof HTMLImageElement)||seen.has(map.source))continue;
   seen.add(map.source);
   queue.push(async()=>{
     const opts={imageOrientation:map.flipY?'flipY':'none',premultiplyAlpha:map.premultiplyAlpha?'premultiply':'none',colorSpaceConversion:'none'};
     const factor=touchLayout?Math.min(1,1024/img.naturalHeight,2048/img.naturalWidth):1;
     if(factor<1)Object.assign(opts,{resizeWidth:Math.max(1,Math.round(img.naturalWidth*factor)),resizeHeight:Math.max(1,Math.round(img.naturalHeight*factor)),resizeQuality:'high'});
     try{
       const bitmap=await createImageBitmap(img,opts);
       map.image=bitmap;map.needsUpdate=true;
     }catch{await img.decode?.().catch(()=>{});}
   });
 }
 async function worker(){while(queue.length)await queue.shift()()}
 await Promise.all([worker(),worker(),worker()]);
}
async function preparePrograms(){
  const list=new T.Group(),materials=new Set(),maps=new Set(cardSkyWorld.frameMaps().filter(Boolean));
  const collect=o=>{
    if(!o.material)return;
    // A material can be shared between instanced, skinned and regular meshes.
    list.children.push(o);
    if(Array.isArray(o.material))o.material.forEach(m=>materials.add(m));
    else materials.add(o.material);
  };
  scene.traverseVisible(collect);
  alice.g.traverse(o=>{if(o.isSkinnedMesh)collect(o)});
  // This flat list must not traverse children a second time or double-count lights.
  list.traverse=visit=>list.children.forEach(visit);
  list.traverseVisible=()=>{};

  for(const m of materials){
    // Custom sky shaders bind their maps as uniforms rather than material.map.
    for(const u of Object.values(m.uniforms||{})){
      const t=u?.value;
      if(t?.isTexture&&t.image?.width&&t.version>0)maps.add(t);
    }
    for(const key of ['map','normalMap','emissiveMap','roughnessMap','metalnessMap','alphaMap','aoMap']){
      const t=m[key];
      if(t?.isTexture&&t.image?.width&&t.image?.height&&t.version>0)maps.add(t);
    }
  }
  const decoding=decodeScenery(maps);
  const compiled=renderer.compileAsync(list,camera,scene);
  await decoding;
  // Interleave uploads with compilation. Do not block a whole frame on an atlas batch.
  let start=performance.now();
  for(const t of maps){
    renderer.initTexture(t);
    gpuWarmup.textures++;
    if(performance.now()-start>9){
      await new Promise(requestAnimationFrame);
      start=performance.now();
    }
  }
  // The draw below also completes program linking. Some drivers fail to
  // signal parallel compile completion despite having a usable program.
  let timer;
  try{await Promise.race([compiled,new Promise(resolve=>{timer=setTimeout(resolve,4500)})])}
  finally{clearTimeout(timer)}
}
// Prepaint the real HUD while the cover is up. Rasterizing the compass,
// text, shadows and stick for the first time during movement can stall Dawn.
async function primeOverlay(){
  const ids=['hud','route','touch','clock','route-name','route-range','prompt','toast','route-arrow'];
  const elements=ids.map(id=>$(id));
  const [hud,route,touch,clockLabel,name,range,prompt,toastLabel,arrow]=elements;
  const flags=[hud.hidden,route.hidden,touch.hidden,hud.inert,hud.style.opacity];
  const labels=[clockLabel,name,range,prompt,toastLabel],before=labels.map(el=>el.textContent);
  const heading=arrow.style.getPropertyValue('--heading');
  try{
    hud.inert=true;hud.style.opacity='.01';
    hud.hidden=route.hidden=false;touch.hidden=!touchLayout;
    name.textContent='White Rabbit';prompt.textContent='Talk';toastLabel.textContent='Follow the lanterns';
    for(let i=0;i<3;i++){
      arrow.style.setProperty('--heading',i*.07+'rad');
      if(i===1){
        name.textContent='Card Tower';prompt.textContent=touchLayout?'Tap Meet':'E · Meet';
      }
      range.textContent=(i===1?0:56-i)+' m';clockLabel.textContent='0:0'+i;
      await new Promise(requestAnimationFrame);
    }
  }finally{
    [hud.hidden,route.hidden,touch.hidden,hud.inert,hud.style.opacity]=flags;
    labels.forEach((el,i)=>el.textContent=before[i]);
    arrow.style.setProperty('--heading',heading);
  }
}
async function warmLoadedScene() {
  const began=performance.now();
  car.g.position.set(vehicle.x,0,vehicle.z);
  car.g.rotation.y=vehicle.angle;
  driverSeat.visible=true;
  alice.g.visible=false;
  tossedKeys.visible=false;
  $('start').textContent='Lighting the Tea Market...';
  cullStreets();
  // Share the first upload pass with the cast when available.
  if(castTick){wood.visible=true;roadTick(0,{x:0,z:-350},camera)}
  // Stage hidden LODs and impact effects in the same scissored pass.
  // One instance is enough to upload the shared vertex and instance buffers.
  winterTrees?.update(camera,0);
  const staged=[];
  function stage(mesh){
    if(!mesh || mesh.visible)return;
    staged.push([mesh,mesh.count]);
    if(mesh.isInstancedMesh)mesh.count=1;
    mesh.visible=true;
  }
  for(const {mesh} of streetBatches)stage(mesh);
  for(const mesh of scene.children){
    if(mesh.name.startsWith('TreeGen ')||mesh.name==='Candy fragments')stage(mesh);
  }
  stage(escort?.mesh);
  stage(queen.g);
  // Submit the actual tinted instances once under the loading cover. Setting
  // instanceColor before compiling selects the same program as the fork.
  gifts.update(0,0,{x:0,y:0,z:0},false,0,null);
  loot.mesh.count=1;
  try {
  await Promise.all([preparePrograms(),primeOverlay(),primeConversation()]);
  // A single scissored pass submits geometry even behind the first camera.
  // Otherwise ANGLE allocates buffers on the first corner and the first exit.
  const culled=[];
  scene.traverseVisible(o=>{
    if(o.frustumCulled&&o.geometry){o.frustumCulled=false;culled.push(o)}
  });
  const visibleBefore=alice.g.visible;
  renderer.setScissor(0,0,8,8);
  renderer.setScissorTest(true);
  try {
    alice.g.visible=true;
    alice.g.traverse(o=>{if(o.frustumCulled&&o.isSkinnedMesh){o.frustumCulled=false;culled.push(o)}});
    renderer.render(scene,camera);
    gpuWarmup.geometryViews++;
  } finally {
    for(const o of culled)o.frustumCulled=true;
    if(wood)wood.visible=false;
    alice.g.visible=visibleBefore;
    renderer.setScissorTest(false);
  }
  } finally {
    gifts.reset();
    loot.reset();
    for(const [mesh,count] of staged){
      mesh.visible=false;
      if(mesh.isInstancedMesh)mesh.count=count;
    }
  }
  // Restore the opening composition before displaying a frame.
  camera.position.set(vehicle.x-1.2,2.24,vehicle.z-5.67);
  camera.lookAt(vehicle.x+2,1.18,vehicle.z);
  winterTrees?.update(camera,0);
  cullStreets();
  performance.mark('winter-shaders-ready');
  renderer.render(scene,camera);
  // Submit outstanding uploads before handing control to the player.
  const gl=renderer.getContext();
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(fence){
    gl.flush();
    const until=performance.now()+1200;
    while(performance.now()<until&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
      await new Promise(requestAnimationFrame);
    gl.deleteSync(fence);
  }
  gpuWarmup.geometryViews++;
  await new Promise(requestAnimationFrame);
  gpuWarmup.milliseconds=Math.round(performance.now()-began);
  gpuWarmup.ready=true;
}
function prepareAssets() {
  if (preparingAssets) return preparingAssets;
  const meter=$('loading-progress');
  const progress=value=>{
    if(!meter)return;
    meter.value=value;
    $('load-percent').textContent=value+'%';
    $('load-stage').textContent=value===100?'Ready to play':value>=92?'Lighting the woods':value>=65?'Preparing the city':value>=25?'Fitting the hovercar':'Opening Wonderland';
  };
  progress(8);
  let count=0;
  const milestone=value=>Promise.resolve(value).then(result=>{progress(8+20*(++count));return result});
  loot=livingLoot(T,scene,camera,reducedMotion,blockers);
  gifts=createGifts(T,scene);
  const woodsPromise=prepareWood();
  // Reserve early bandwidth for the playable cast. Registration of city
  // colliders is synchronous. Heavy district GLBs start once Alice can be posed.
  Promise.allSettled([woodsPromise,roadsterAssetPromise]).then(releaseDistrict);
  const openingSet=Promise.all(['castle','teaGarden'].map(loadWonderlandAsset));

  const walkingReady=loadIntoActor('alice', alice, alice.body, { height: 2.15 }, true, 'player-alice');
  const rabbitReady=loadIntoActor('hare', openingRabbit, openingRabbit.body, { height: 2.05 }, false, 'opening-white-rabbit');
  const sittingReady=mountAsset('alice', driverSeat, { height: 1.7 }).then(async result => {
    seatAliceRigRoot = result.root;
    result.root.scale.multiplyScalar(.72*1.4);
    result.root.position.set(0, .22, -.18);
    const animation=await animateSeatedAlice(result,driverSeat,[0,.95,-.18]);
    mixers.push(animation.mixer);
    cockpitRig=bindWheel(T,driverSeat,result.model);
    attachedAnimationStatus.seated={tracks:animation.tracks,duration:animation.duration};
    let hipsBone,headBone;
    result.model.traverse(node=>{if(node.isBone&&/hips$/i.test(node.name))hipsBone=node;if(node.isBone&&/head$/i.test(node.name))headBone=node;});
    seatedPoseProbe=()=>({steering:cockpitRig?.snapshot(),hips:hipsBone?driverSeat.worldToLocal(hipsBone.getWorldPosition(new T.Vector3())).toArray():null,headQuaternion:headBone?.quaternion.toArray()});
    seatAliceLoaded = true;
    driver.g.visible = false;
  }).catch(error => {attachedAnimationStatus.errors.push(String(error));throw error;});
  mountAsset('castle', castleAnchor, { height: 32 }).then(result => {
    towerLandmark.visible = false;
    result.root.rotation.y = .05;
  }).catch(error => console.warn('Using the original card tower fallback:', error));
  loadIntoActor('hare', rabbit, rabbit.body, { height: 2.8, yaw: Math.PI });
  mountAsset('teaCart', teaCartAnchor, { width: 4.5, yaw: Math.PI / 2 }).catch(error=>worldAssetStatus.errors.push({key:'teaCart',message:String(error)}));
  mountAsset('teaGarden', gardenAnchor, { width: 20, yaw: -.14 }).then(() => { gardenAnchor.visible = true; }).catch(console.warn);
  return preparingAssets=Promise.all([openingSet, roadsterAssetPromise,Promise.all([sittingReady,walkingReady]),rabbitReady].map(milestone)).then(([, carReady]) => {
    if (!carReady) throw new Error('Roadster unavailable');
    // Stage district mesh decoding during the loading panel rather than first throttle.
    // A slow optional download must never block driving indefinitely.
    progress(92);
    // Include late district textures and the palace actor in the existing
    // decode/upload pass. Slow connections still have a bounded wait.
    const palace=loadIntoActor('queenFar',queen,queen.body,{height:3.1,yaw:Math.PI});
    const scenery=Promise.allSettled([worldPreparation,palace]);
    return Promise.all([woodsPromise,Promise.race([scenery,new Promise(resolve=>setTimeout(resolve,2400))])])
      .then(()=>{progress(94);return warmLoadedScene()});
  }).then(() => {
    progress(100);
    performance.mark('wonderland-playable');
    heroAssetsReady = true; $('story').disabled=false; $('start').disabled = false; $('start').textContent = 'Keyhole Getaway'; })
    .catch(error => { const retry=$('story');
      retry.disabled=false;retry.textContent='Loading interrupted - retry';
      retry.onclick=()=>location.reload();
      $('start').disabled = false; $('start').textContent = 'Assets unavailable · Retry'; $('start').onclick = () => location.reload(); console.error(error); });
}

function ensureMissionAssets() {
  if (mission.beat === 'queen') loadIntoActor('queen', queen, queen.body, { height: 3.1, yaw: Math.PI });
  if (mission.beat === 'tea' && !propAssets.has('teaCart')) {
    propAssets.add('teaCart');
    mountAsset('teaCart', teaCartAnchor, { width: 4.5, yaw: Math.PI / 2 }).then(() => {
      teaLandmark.visible = false;
    }).catch(error => console.warn('Using the original tea market fallback:', error));
  }
  if (mission.beat === 'rabbit') loadIntoActor('hare', rabbit, rabbit.body, { height: 2.8, yaw: Math.PI });
  if (mission.beat === 'olderAlice') loadIntoActor('alice', olderAlice, olderAlice.body, { height: 2.25, yaw: Math.PI }, false, 'older-alice');
}

function safeExitPosition() {
  if(story&&vehicle.z<-57)return findDoor(vehicle,castBounds,sampleCardGroundY,[],[],(x,z)=>z>-360&&Math.abs(x-nearest(x,z))<4.95);
  if(enhanced)return findDoor(vehicle,blockers,sampleCardGroundY,crashProps,
    openingRabbit.g.visible?[...policeUnits,openingRabbit]:policeUnits);
  const offsets = [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]];
  for (const [dx, dz] of offsets) {
    const candidate = { x: vehicle.x + dx, z: vehicle.z + dz };
    if (Math.abs(candidate.x)>56.4||Math.abs(candidate.z)>56.4||
        crashProps.some(prop=>!prop.broken&&distance(candidate,prop.x,prop.z)<prop.radius+.6))continue;
    if (blockers.every(blocker => distance(candidate, blocker.x, blocker.z) > blocker.radius + 1.4)) {
      return candidate;
    }
  }
  return null;
}

function nearbyVehicle() { return distance(alice, vehicle.x, vehicle.z) < 4.5; }
function interact() {
  if (vehicleTransition || paused) return;
  if(story&&talk())return;
  if (!driving && (freeRoam || getaway.active)) {
    if (nearbyVehicle()) beginVehicleTransition(true);
    else toast('Follow the marker back to the roadster.',1.6);
    return;
  }
  if (driving) {
    if (getaway.shrunken || vehicleVisualScale < .99) { toast('Clear the keyhole before getting out.'); return; }
    if (flight || vehicle.y > .45) { toast('Land on the street before getting out.'); return; }
    const exit = safeExitPosition();
    if (exit) {
      openingActive=false; tossedKeys.visible=false;
      vehicle.vx=vehicle.vz=vehicle.verticalVelocity=0;
      boostTimer=driftKick=driftCharge=0;
      updateVehicleAudio(0,false,false,false);
      beginVehicleTransition(false,exit);
      return;
    }
    toast('Move to a clear stretch of road to get out.');
    return;
  }

  const actor = targetActor();
  if (actor && actorDistance(actor) < 5.2) {
    const before = mission.beat;
    const result = interactMission(mission, currentTarget(mission).actor);
    if (!result.accepted) return;
    triggerInteractionPose('talk');
    mission = result.state;
    const names = { guard: 'Card Guard', queen: 'Queen of Hearts', tea_vendor: 'Tea Vendor', rabbit: 'White Rabbit', older_alice: 'Older Alice' };
    toast(`${names[currentTarget({ ...mission, beat: before })?.actor] || 'Wonderland'}: ${result.line}`, before === 'olderAlice' ? 6 : 5);
    if (before === 'guard') {
      $('onboarding').hidden = false;
      $('onboarding').textContent = 'Roadster: E enter · W accelerate · A/D steer.';
    }
    if (before === 'queen') $('onboarding').hidden = true;
    if (before === 'tea') {
      teaBikeReady = true;
      vehicleKind = 'tea-bike';
      makeTeaBike();
      vehicle.x = alice.x + 2.7;
      vehicle.z = alice.z;
      vehicle.y = flight = 0;
      vehicle.vx = vehicle.vz = 0;
      car.g.position.set(vehicle.x, 0, vehicle.z);
    }
    if (before === 'returnTea') transformTown();
    if (before === 'olderAlice') finish();
    return;
  }

  if (nearbyVehicle()) {
    if (mission.beat === 'guard') { toast('The Card Guard wants to show you the road first.'); return; }
    $('onboarding').hidden = true;
    toast(vehicleKind === 'tea-bike' ? 'Tea-bike ready · W to pedal, C to skid.' : 'Roadster ready · W to drive, C to handbrake drift.');
    beginVehicleTransition(true);
    return;
  }
  toast('Follow the gold marker to the next person.');
}

function finish() {
  paused = true;
  const bestKey = 'wonderland-mission-01-best';
  let best = Number(localStorage.getItem(bestKey) || 0);
  if (!best || time < best) {
    best = time;
    localStorage.setItem(bestKey, String(Math.round(time)));
  }
  $('hud').hidden = true;
  $('keys').hidden = true;
  $('touch').hidden = true;
  $('panel').innerHTML = `<div class="crest">LOOKING GLASS GARDEN</div><h1>Found<br><i>myself</i></h1><p>You and your older self step toward the way out. Wonderland will have to find its own way home.<br><br>Mission time: ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')} · Best: ${Math.floor(best / 60)}:${String(Math.floor(best % 60)).padStart(2, '0')}</p><button id="again">Replay Mission 1 <span aria-hidden="true">↻</span></button><div class="small">WONDERLAND HUSTLE · MISSION 1 COMPLETE</div>`;
  $('panel').hidden = false;
  $('again').onclick = () => location.reload();
}

function finishGetaway() {
  if (paused || !getaway.complete) return;
  paused = true;
  openingActive = false;
  clearInput();
  const key = 'wonderland-urgent-delivery-v1-best-' + getaway.branch;
  let best = getaway.elapsed;
  let newBest = true;
  let comparison = '';
  try {
    const previous = Number(localStorage.getItem(key));
    if (previous > 0 && Number.isFinite(previous)) {
      const delta = Number((getaway.elapsed - previous).toFixed(2));
      comparison = delta === 0 ? 'Matched your best' : Math.abs(delta).toFixed(2) + 's ' + (delta < 0 ? 'faster' : 'behind best');
    }
    if (previous > 0 && previous <= best) {
      best = previous;
      newBest = false;
    } else localStorage.setItem(key, String(best));
  } catch { /* Private profiles can still finish a delivery. */ }
  const routeName = getaway.branch === 'keyhole' ? 'DRINK ME shortcut' : 'Croquet Boulevard';
  $('hud').hidden = $('keys').hidden = $('touch').hidden = true;
  $('panel').innerHTML = `<div class="crest">THE KEYHOLE GETAWAY</div><h1>Tart<br><i>delivered</i></h1><p>${routeName}<br>Run time <b>${formatResultTime(getaway.elapsed)}</b><br>Exit split ${formatResultTime(getaway.splitSeconds)} · Personal best ${formatResultTime(best)}${newBest ? ' · New best!' : ''}${comparison ? '<br>' + comparison : ''}</p><button id="again">Retry delivery ↻</button><button id="roam">Free roam</button>`;
  $('panel').hidden = false;
  $('again').onclick = () => startDriveDemo(true);
  $('roam').onclick = () => {
    freeRoam = true;
    getaway.active=false;getaway.complete=false;
    paused = false;
    clearInput();
    $('panel').hidden = true;
    $('hud').hidden = false;
    $('touch').hidden = !touchLayout;
    $('keys').hidden = touchLayout;
    $('retry-delivery').hidden = false;
    renderHud(active());
  };
}

function formatResultTime(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const centiseconds = Math.round(seconds * 100);
  return formatRunTime(centiseconds / 100) + '.' + String(centiseconds % 100).padStart(2, '0');
}

function formatRunTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return String(Math.floor(total / 60)) + ':' + String(total % 60).padStart(2, '0');
}

function startDriveDemo(retry = false) {
  if (!heroAssetsReady) return;
  Object.assign(orbitControl, createOrbit());
  started = true;
  paused = false;
  promenade.settings.hidden=true;
  driving = true;
  time = 0;
  deliveryClockUpdatedAt = performance.now();
  getaway = startGetaway(getaway);
  freeRoam = false;
  if (retry === true) clearInput();
  vehicleTransition = null;
  winterMotion?.reset();
  interactionPose=null;
  Object.assign(playerMotion,createPlayerControllerState(alice.x,alice.z,alice.angle));
  endOrbit();
  $('retry-delivery').hidden = true;
  for (const particle of particles) particle.life = 0;
  for (const ribbon of ribbons) ribbon.life = 0;
  for (const unit of policeUnits) unit.contact = false;
  tartPickup.visible = false;
  for (const prop of crashProps) { prop.broken = false; prop.root.visible = true; }
  smash.reset();
  for (const ramp of stuntRamps) ramp.cooldown = 0;
  vehicleKind = 'roadster';
  openingActive = retry !== true && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  openingElapsed = 0;
  vehicle.x = GETAWAY_START.x;
  vehicle.z = GETAWAY_START.z;
  vehicle.y = 0;
  vehicle.angle = GETAWAY_START.angle;
  vehicle.gear = 1;
  vehicle.vx = vehicle.vz = vehicle.verticalVelocity = 0;
  vehicle.rampCooldown = 0;
  vehicle.visualBank = 0;
  resetVehiclePresentation(vehiclePresentation);
  flight = driftCharge = driftKick = boostTimer = boostCooldown = 0;
  turnLead = 0;
  keyholeSparkTime=keyholeSparkEmission=0;
  boostEmission = driftEmission = hoverEmission = 0;
  car.g.position.set(vehicle.x, 0, vehicle.z);
  car.g.rotation.y = vehicle.angle;
  car.v.position.y = VEHICLE_PRESENTATION.rideHeight;
  car.v.rotation.z = 0;
  car.v.rotation.x = 0;
  setVehicleSize(1);
  driverSeat.visible = true;
  alice.g.visible = false;
  driver.g.visible = !seatAliceLoaded;
  openingRabbit.g.visible = true;
  tossedKeys.visible = openingActive;
  const reducedMotion = !openingActive;
  const openingOrbit = vehicle.angle + (reducedMotion ? 0 : Math.PI / 2);
  camera.position.set(vehicle.x - Math.sin(openingOrbit) * (reducedMotion ? CAMERA_TUNING.driving.distance : CAMERA_TUNING.introDistance), reducedMotion ? 3.06 : 1.65, vehicle.z - Math.cos(openingOrbit) * (reducedMotion ? CAMERA_TUNING.driving.distance : CAMERA_TUNING.introDistance));
  camera.lookAt(vehicle.x, 1.15, vehicle.z);
  $('panel').hidden = true;
  $('hud').hidden = false;
  $('keys').hidden = !matchMedia('(pointer: coarse)').matches;
  $('touch').hidden = !matchMedia('(pointer: coarse)').matches;
  hudHidden('drive-guide',false);
  $('onboarding').hidden = true;
  hudHidden('route',false);
  toast('White Rabbit: “The tart is yours. Take the highway and drift past the Keep!”', 5);
  createVehicleAudio()?.context.resume().catch(() => {});
  clearWindow();
  radio.start();
  alphaAudio?.cue('start');
  prepareAssets();
  renderHud(active());
}

function emitParticle(color, x, y, z, vx, vy, vz, size, life) {
  particleMesh.visible=true;
  const particle = particles[particleCursor];
  particleCursor = (particleCursor + 1) % particles.length;
  particle.x = x; particle.y = y; particle.z = z;
  particle.vx = vx; particle.vy = vy; particle.vz = vz;
  particle.life = particle.maxLife = life;
  particle.size = size;
  particle.color.set(color);
  particle.spark = false;
}

function emitHoverTrail(color = '#d8e3e5', lateral = 0, boosted = false) {
  const sideX = Math.cos(vehicle.angle) * lateral;
  const sideZ = -Math.sin(vehicle.angle) * lateral;
  const rearX = -Math.sin(vehicle.angle);
  const rearZ = -Math.cos(vehicle.angle);
  const sparkSpeed = boosted ? 4.2 + Math.random() * 4.2 : 0;
  const randomSpread = boosted ? .22 : .7;
  emitParticle(color,
    vehicle.x - Math.sin(vehicle.angle) * 2.02 + sideX,
    roadBase(vehicle.z,vehicle.x)+vehicle.y + (boosted ? .34 : .16) + Math.random() * (boosted ? .11 : 0),
    vehicle.z - Math.cos(vehicle.angle) * 2.02 + sideZ,
    (Math.random() - .5) * randomSpread + rearX * sparkSpeed - vehicle.vx * (boosted ? .08 : .10),
    boosted ? .05 + Math.random() * .25 : .14 + Math.random() * .28,
    (Math.random() - .5) * randomSpread + rearZ * sparkSpeed - vehicle.vz * (boosted ? .08 : .10),
    boosted ? BOOST_VFX_TUNING.boostSparkSize * (.72 + Math.random() * .72) : .2 + Math.random() * .14,
    boosted ? BOOST_VFX_TUNING.boostParticleLife * (.72 + Math.random() * .55) : BOOST_VFX_TUNING.hoverParticleLife
  );
  const particleIndex = (particleCursor + particles.length - 1) % particles.length;
  const particle = particles[particleIndex];
  particle.spark = boosted;
  if (boosted) {
    const accent = Math.random();
    if (accent > .84) particle.color.set('#fff0ca');
    else if (accent > .67) particle.color.set('#f5fdff');
  }
}

function emitCrashBits(x, z, color, count = BOOST_VFX_TUNING.impactBurstCount) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.6 + Math.random() * 4.8;
    emitParticle(color, x, .42 + Math.random() * .95, z,
      Math.cos(angle) * speed, .9 + Math.random() * 3.6, Math.sin(angle) * speed,
      .18 + Math.random() * .28, .48 + Math.random() * .35);
  }
}

function emitSpeedRibbon(color, lateral = 0, boosted = false) {
  ribbonMesh.visible=true;
  const ribbon = ribbons[ribbonCursor];
  ribbonCursor = (ribbonCursor + 1) % ribbons.length;
  const speed = Math.hypot(vehicle.vx, vehicle.vz) || 1;
  const sideX = Math.cos(vehicle.angle), sideZ = -Math.sin(vehicle.angle);
  ribbon.x = vehicle.x - Math.sin(vehicle.angle) * 1.9 + sideX * lateral;
  ribbon.y = roadBase(vehicle.z,vehicle.x)+vehicle.y + .33;
  ribbon.z = vehicle.z - Math.cos(vehicle.angle) * 1.9 + sideZ * lateral;
  ribbon.dx = -vehicle.vx / speed;
  ribbon.dz = -vehicle.vz / speed;
  ribbon.angle = vehicle.angle;
  ribbon.vx = -vehicle.vx * .16;
  ribbon.vy = .015;
  ribbon.vz = -vehicle.vz * .16;
  ribbon.life = ribbon.maxLife = BOOST_VFX_TUNING.ribbonLife;
  ribbon.length = BOOST_VFX_TUNING.ribbonLength * (boosted ? 1.5 : 1);
  ribbon.width = BOOST_VFX_TUNING.ribbonWidth * (boosted ? 2 : 1);
  ribbon.boosted = boosted;
  ribbon.color.set(color);
}

function updateParticles(dt) {
  if(particleMesh.visible) stepSparks(dt);
  if(ribbonMesh.visible) stepRibbons(dt);
}
function stepSparks(dt) {
  let alive=false;
  const positionAttribute = particleGeometry.attributes.position;
  const colorAttribute = particleGeometry.attributes.color;
  const sizeAttribute = particleGeometry.attributes.aSize;
  const opacityAttribute = particleGeometry.attributes.aOpacity;
  for (let i = 0; i < particles.length; i++) {
    const particle = particles[i];
    const offset = i * 3;
    if (particle.life > 0) {
      particle.life -= dt;
      alive ||= particle.life>0;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.z += particle.vz * dt;
      particle.vy -= dt * .55;
      const t = Math.max(0, particle.life / particle.maxLife);
      particlePositions[offset] = particle.x;
      particlePositions[offset + 1] = particle.y;
      particlePositions[offset + 2] = particle.z;
      particleColors[offset] = particle.color.r;
      particleColors[offset + 1] = particle.color.g;
      particleColors[offset + 2] = particle.color.b;
      particleSizes[i] = particle.size * (.62 + (1 - t) * .5);
      particleOpacities[i] = t * t * .95;
      particleSparks[i] = particle.spark ? 1 : 0;
    } else {
      particlePositions[offset + 1] = -200;
      particleSizes[i] = 0;
      particleOpacities[i] = 0;
      particleSparks[i] = 0;
    }
  }
  particleMesh.visible=alive;
  if(!alive)return;
  positionAttribute.needsUpdate = true;
  colorAttribute.needsUpdate = true;
  sizeAttribute.needsUpdate = true;
  opacityAttribute.needsUpdate = true;
  particleGeometry.attributes.aSpark.needsUpdate = true;
  particleMaterial.uniforms.uTime.value = time;

}
function stepRibbons(dt) {
  let alive=false;
  for (let i = 0; i < ribbons.length; i++) {
    const ribbon = ribbons[i];
    const vertex = i * 4;
    const position = vertex * 3;
    if (ribbon.life > 0) {
      ribbon.life -= dt;
      alive ||= ribbon.life>0;
      ribbon.x += ribbon.vx * dt;
      ribbon.y += ribbon.vy * dt;
      ribbon.z += ribbon.vz * dt;
      const fade = Math.max(0, ribbon.life / ribbon.maxLife);
      const halfWidth = ribbon.width * (.34 + fade * .66);
      const tailX = ribbon.x + ribbon.dx * ribbon.length;
      const tailZ = ribbon.z + ribbon.dz * ribbon.length;
      const sideX = Math.cos(ribbon.angle), sideZ = -Math.sin(ribbon.angle);
      ribbonPositions[position] = ribbon.x + sideX * halfWidth;
      ribbonPositions[position + 1] = ribbon.y;
      ribbonPositions[position + 2] = ribbon.z + sideZ * halfWidth;
      ribbonPositions[position + 3] = ribbon.x - sideX * halfWidth;
      ribbonPositions[position + 4] = ribbon.y;
      ribbonPositions[position + 5] = ribbon.z - sideZ * halfWidth;
      ribbonPositions[position + 6] = tailX + sideX * halfWidth * .28;
      ribbonPositions[position + 7] = ribbon.y - .02;
      ribbonPositions[position + 8] = tailZ + sideZ * halfWidth * .28;
      ribbonPositions[position + 9] = tailX - sideX * halfWidth * .28;
      ribbonPositions[position + 10] = ribbon.y - .02;
      ribbonPositions[position + 11] = tailZ - sideZ * halfWidth * .28;
      const alpha = Math.pow(fade, 1.25) * (ribbon.boosted ? 1 : .68);
      for (let corner = 0; corner < 4; corner++) {
        const colorOffset = (vertex + corner) * 3;
        ribbonColors[colorOffset] = ribbon.color.r;
        ribbonColors[colorOffset + 1] = ribbon.color.g;
        ribbonColors[colorOffset + 2] = ribbon.color.b;
        ribbonOpacities[vertex + corner] = alpha;
        ribbonBoosts[vertex + corner] = ribbon.boosted ? 1 : 0;
      }
    } else {
      ribbonPositions[position + 1] = -200;
      ribbonPositions[position + 4] = -200;
      ribbonPositions[position + 7] = -200;
      ribbonPositions[position + 10] = -200;
      for (let corner = 0; corner < 4; corner++) {
        ribbonOpacities[vertex + corner] = 0;
        ribbonBoosts[vertex + corner] = 0;
      }
    }
  }
  ribbonMesh.visible=alive;
  if(!alive)return;
  ribbonGeometry.attributes.position.needsUpdate = true;
  ribbonGeometry.attributes.color.needsUpdate = true;
  ribbonGeometry.attributes.aOpacity.needsUpdate = true;
  ribbonGeometry.attributes.aBoost.needsUpdate = true;
  ribbonMaterial.uniforms.uTime.value = time;
}

function resolveCrashProps() {
  if (vehicle.y > 2.8) return;
  for (const prop of crashProps) {
    if (prop.broken) continue;
    const dx = vehicle.x - prop.x;
    const dz = vehicle.z - prop.z;
    const d = Math.hypot(dx, dz) || .001;
    const reach = PLAYGROUND_TUNING.colliderRadius + prop.radius;
    if (d >= reach) continue;
    const nx = dx / d, nz = dz / d;
    vehicle.x = prop.x + nx * (reach + .08);
    vehicle.z = prop.z + nz * (reach + .08);
    const normalSpeed = vehicle.vx * nx + vehicle.vz * nz;
    if (normalSpeed < 0) {
      const bounce = -(1 + PLAYGROUND_TUNING.collisionRestitution) * normalSpeed;
      vehicle.vx += nx * bounce;
      vehicle.vz += nz * bounce;
    }
    vehicle.vx *= 1 - PLAYGROUND_TUNING.collisionSpeedLoss;
    vehicle.vz *= 1 - PLAYGROUND_TUNING.collisionSpeedLoss;
    prop.broken = true;
    smash.hit(prop,vehicle);
    prop.root.visible = false;
    if (getaway.active) {
      getaway.crashCount++;
      getaway.brokenProps++;
    }
    const bits = prop.kind === 'glass' ? '#8ce4eb' : '#e7c98d';
    emitCrashBits(prop.x, prop.z, bits);
    alphaAudio?.cue(prop.kind==='crate'?'cake':'clock');
    alphaAudio?.cue('crash');
    toast(prop.kind === 'glass' ? 'CLOCK SHATTER · back on the line!' : 'CAKE SMASH · keep rolling!', 1.7);
  }
}

function handleGetawayEvents(events) {
  for (const event of events) {
    alphaAudio?.cue(event);
    if (event === 'tart') {
      tartPickup.visible = false;
      toast('QUEEN’S TART SECURED · keep your speed through the corner!', 3);
    } else if (event === 'corner') {
      toast('DRINK ME · center for speed, wide for safety', 1.5);
    } else if (event === 'drinkMe') {
      setVehicleSize(PLAYGROUND_TUNING.drinkMe.scale);
      toast('DRINK ME! · same roadster, same momentum · hold the keyhole line.', 4);
      emitCrashBits(vehicle.x, vehicle.z, '#ffd27b', 20);
      keyholeSparkTime=.68;
      keyholeSparkEmission=0;
    } else if (event === 'restoreSize') {
      setVehicleSize(1);
      toast('FULL SIZE · turn toward the delivery lane', 1.5);
    } else if (event === 'boulevard') {
      toast('CROQUET BOULEVARD · follow the wide exit', 2);
    } else if (event === 'checkpoint') {
      const target = getawayTarget(getaway);
      if (target) toast(target.name, 1.3);
    } else if (event === 'finish') {
      finishGetaway();
    }
  }
}

const map = $('radar');
const mapContext = map.getContext('2d');
let nextMapTime=0,lastMapTarget;
function drawMap(player, target) {
  // Navigation stays responsive on a target change. Background map refresh caps at 25 Hz.
  if(time<nextMapTime && nextMapTime-time<=.081 && lastMapTarget===target?.name)return;
  nextMapTime=time+(touchLayout?.08:.04);
  lastMapTarget=target?.name;
  const ctx = mapContext;
  const w = map.width, h = map.height, pad = 8, scale = (w - pad * 2) / 120;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = nightTint ? '#192943' : '#191b2b';
  ctx.fillRect(0, 0, w, h);
  if(story&&player.z<-57)return storyMap(ctx,w,h,player,target);
  ctx.strokeStyle = nightTint ? '#83b9a466' : '#efcb9b66';
  ctx.lineWidth = 7;
  for (const lane of [-35, 0, 35]) {
    const x = w / 2 + lane * scale;
    const y = h / 2 - lane * scale;
    ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, h - pad); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
  }
  if (target) {
    const x = w / 2 - target.x * scale;
    const y = h / 2 - target.z * scale;
    const path = getaway.phase==='highway' ? HIGHWAY_ROUTE : getaway.phase==='boulevard' ? LONG_ROUTE : null;
    const next = path?.[getaway.routeIndex+1];
    if(driving && !freeRoam && next && target===path[getaway.routeIndex]){
      ctx.save();
      ctx.lineWidth=3; ctx.strokeStyle='#ffce78'; ctx.setLineDash([5,4]);
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.lineTo(w/2-next.x*scale,h/2-next.z*scale);ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe18d'; ctx.fill();
    ctx.strokeStyle = '#281b38'; ctx.lineWidth = 2; ctx.stroke();
  }
  if(story){
    const dot=(p,color,size)=>{ctx.fillStyle=color;ctx.fillRect(w/2-p.x*scale-size/2,h/2-p.z*scale-size/2,size,size)};
    if(kingdom.state.route==='outlaw')for(const t of damage.snapshot().targets)dot(t,'#ffd48d',3);
    if(kingdom.state.wanted)for(const u of policeUnits)dot(u.cruiser.mesh.position,'#ff4187',6);
  }
  const px = w / 2 - player.x * scale, py = h / 2 - player.z * scale;
  const angle = player.angle || 0;
  ctx.save(); ctx.translate(px, py); ctx.rotate(-angle);
  ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6); ctx.closePath();
  ctx.fillStyle = '#fff7e5'; ctx.fill(); ctx.restore();
}

function promptText(player, target) {
  if (!driving) return nearbyVehicle() ? (touchLayout?'Tap Enter to drive':'E · Enter roadster   ·   Drag to look around') : (touchLayout?'Drag to look around':'WASD walk · Shift run · Drag to look around');
  if (freeRoam) return touchLayout?'Tap Exit to explore on foot':'E · Exit roadster   ·   Drag to look around';

  if (getaway.active) {
    if (openingActive) return touchLayout ? 'Push stick up to leave the market' : 'Hold W or ↑ to leave the market';
    if (getaway.phase === 'choice') return 'Line up with DRINK ME or take the wide boulevard exit';
    if (getaway.phase === 'shrink') return 'Steer through the brass opening';
    if (getaway.phase === 'finishApproach') return 'Deliver the tart at the gold marker';
    if (/drift|keep/i.test(target?.name || '')) return touchLayout ? 'Hold Drift and steer · release on exit' : 'Hold C and steer · release on exit';
    if (driftCharge >= .94) return 'Release drift for a speed kick';
    return approachHint(getaway, player) || 'Follow the gold marker';
  }
  if (driving) {
    const near = target && distance(player, target.x, target.z) < 10;
    return near ? `Park and press E to meet ${target.name}` : 'W accelerate · A/D steer · S brake · C handbrake · Shift boost · Space hover';
  }
  const actor = targetActor();
  if (actor && actorDistance(actor) < 5.2) return `E ${mission.beat === 'tea' ? 'Take the tea' : mission.beat === 'returnTea' ? 'Deliver the tea' : mission.beat === 'olderAlice' ? 'Meet your older self' : mission.beat === 'guard' ? 'Talk to the Card Guard' : mission.beat === 'rabbit' ? 'Talk to the White Rabbit' : 'Speak to the Queen'}`;
  if (nearbyVehicle()) return `E ${teaBikeReady ? 'Ride the Tea-Bike' : 'Enter the Queen\'s Roadster'}`;
  return 'WASD move · Shift run · E interact';
}

function hudText(id,text) {
  const element=$(id);
  if(element.textContent!==text) element.textContent=text;
}
function hudHidden(id,hidden){
  const element=$(id);
  if(element.hidden!==hidden)element.hidden=hidden;
}
function renderHud(player) {
  const demo = getaway.active && !freeRoam;
  const storyTarget=story&&objectiveFor(player);
  const target = story?storyTarget:!driving ? {x:vehicle.x,z:vehicle.z,name:'Roadster'} : freeRoam ? null : demo ? getawayTarget(getaway) : currentTarget(mission);
  const objective = story?storyTarget?.task??'Invitation complete · Explore Wonderland':!driving ? (nearbyVehicle()?'Explore on foot':'Return to the roadster') : freeRoam ? 'Explore Wonderland' : demo ? ({
    highway: target?.name || 'Take the highway',
    choice: 'Choose the keyhole or Croquet Boulevard',
    shrink: 'Slip through the brass keyhole',
    boulevard: 'Follow the boulevard exit',
    shortcut: 'Rejoin the delivery lane',
    finishApproach: 'Deliver the tart'
  }[getaway.phase] || 'Deliver the tart') : currentObjective(mission).objective;
  hudText('task',objective);
  hudText('phase',session!=='story'?'CHAOS TEST DRIVE':tax?.stage?'THE QUEEN’S TEA TAX':story?"THE QUEEN’S ULTIMATUM" :freeRoam ? 'FREE ROAM' : demo ? 'KEYHOLE GETAWAY' : 'MISSION 01');
  const roadSpeed = Math.round(Math.hypot(vehicle.vx, vehicle.vz));
  hudText('clock',freeRoam ? '' : demo ? formatRunTime(getaway.elapsed) : formatRunTime(time));
  hudHidden('tiny-badge',!(demo && getaway.shrunken));
  hudText('bars',driving && demo
    ? 'ROADSTER · ' + roadSpeed + ' SPEED' + (boostTimer > 0 ? ' · BOOST' : '')
    : driving ? vehicleKind.toUpperCase() + ' · ' + roadSpeed + ' SPEED' : 'ALICE · ON FOOT');
  hudHidden('route',!target);
  if (target) {
    const dx = target.x - player.x, dz = target.z - player.z;
    const relative = (driving ? vehicle.angle + orbitControl.yaw : footYaw + orbitControl.yaw) - Math.atan2(dx,dz);
    const bearing = Math.atan2(Math.sin(relative),Math.cos(relative));
    hudText('route-name',objective===target.name ? (Math.abs(bearing)<.24 ? 'Straight ahead' : Math.abs(bearing)>2.6 ? 'Turn around' : bearing>0 ? 'Bear right' : 'Bear left') : target.name);
    hudText('route-range',`${Math.round(Math.hypot(dx, dz))} m`);
    // Update the arrow alone instead of invalidating inherited custom properties.
    const arrow=$('route-arrow'),rotation='rotate('+bearing.toFixed(4)+'rad)';
    if(arrow.style.transform!==rotation)arrow.style.transform=rotation;
    marker.visible = story?story!=='drive':started && (driving||!nearbyVehicle()) && (demo || mission.beat !== 'complete');
    marker.position.set(target.x, roadBase(target.z,target.x)+.12 + Math.sin(time * 2.6) * .08, target.z);
    markerGem.rotation.y = time * 1.4;
  } else marker.visible = false;
  hudText('prompt',vehicleTransition?'':story?(storyAction()&&(!driving||storyAction()==='Meet'||active().z>-260)?(touchLayout?'Tap ':'E · ')+storyAction():driving?(touchLayout?'Stick to drive & steer':'Steer A / D · Boost Shift'):touchLayout?'Push stick up to walk':'WASD · Shift to run'):promptText(player, target));
  const board=$('board-car');
  const locked=!!vehicleTransition||(story?!storyAction():!driving&&!nearbyVehicle());
  if(board.disabled!==locked){
    board.disabled=locked;
    board.style.visibility=locked?'hidden':'';
  }
  hudText('board-car',story?storyAction():driving?'Exit':'Enter');
  hudHidden('drive-guide',!driving || !demo || (!openingActive && getaway.elapsed > 12));
  const shiftTouch = $('touch-shift');
  if (shiftTouch && shiftTouch.textContent!==(driving ? 'Boost' : 'Run')) {
    shiftTouch.textContent = driving ? 'Boost' : 'Run';
    shiftTouch.setAttribute('aria-label', driving ? 'Press for the roadster boost' : 'Run while held');
  }
  if(document.body.dataset.driving!==String(driving)){
    $('touch').dataset.driving = String(driving);
    document.body.dataset.driving = String(driving);
  }
  drawMap(player, target);
}

function update(dt, activeSeconds = dt, present=true) {
  if (!started || paused) { pressed.clear(); return; }
  wakeup?.(time,story==='guard'&&!ui?.busy,alice.z)
  gummies?.restore()
  if(story&&present)toolHUD()
  if(story&&ui?.busy){
    marker.visible=false;alice.g.visible=!driving&&(ui.speaker<5||['rabbit','pickup'].includes(ui.mode));
    if(ui.mode){castTick(time+=dt);ui.tick(dt)}
    pressed.clear();return
  }
  if(story&&kingdom.cinematic(dt)){
    if(kingdom.state.ending==='escape'){
      structures.update(dt,false)
      market.update(dt,vehicle,false)
      damage.update(dt,vehicle,false,false,camera)
      loot.mesh.visible=false
      $('fury').hidden=true
    }
    pressed.clear();return
  }
  time += dt;
  mission.elapsed = time;
  if (time > toastUntil && message) { $('toast').textContent = ''; message = ''; }
  const player = active();
  if ((!driving||vehicleTransition)&&getaway.active&&getaway.clockStarted) getaway.elapsed+=activeSeconds;
  if(keyholeSparkTime>0){
    keyholeSparkTime=Math.max(0,keyholeSparkTime-dt);
    keyholeSparkEmission+=dt*25;
    while(keyholeSparkEmission>=1){
      emitSpeedRibbon('#ffd27b',(Math.random()-.5)*1.3);
      keyholeSparkEmission-=1;
    }
  }
  ensureMissionAssets();
  // Facing +Z, world +X is screen left. Positive turn subtracts yaw.
  const turn = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) || stick.x;
  const throttle = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) || Math.sign(stick.y);

  if (openingActive) {
    openingRabbit.g.rotation.y = Math.atan2(vehicle.x - openingRabbit.x, vehicle.z - openingRabbit.z);
    if (throttle !== 0 || turn !== 0 || keys.has('KeyC') || pressed.has('Space') || pressed.has('KeyQ') || pressed.has('KeyR') || keys.has('KeyZ') || keys.has('KeyX')) {
      openingActive = false;
      tossedKeys.visible = false;
    } else {
      openingElapsed += dt;
      if (openingElapsed >= CAMERA_TUNING.introSeconds) {
        openingActive = false;
        tossedKeys.visible = false;
      }
    }
  }
  if (openingActive) {
    const reveal = Math.min(1, openingElapsed / CAMERA_TUNING.introSeconds);
    const arc = reveal * reveal * (3 - 2 * reveal);
    tossedKeys.position.set(
      T.MathUtils.lerp(-38.5, vehicle.x - Math.sin(vehicle.angle) * .5, arc),
      1.8 + Math.sin(arc * Math.PI) * 2.1,
      T.MathUtils.lerp(-47.5, vehicle.z - Math.cos(vehicle.angle) * .5, arc)
    );
    openingRabbit.g.rotation.z = reducedMotion?0:Math.sin(reveal*Math.PI*2)*.052;
    tossedKeys.rotation.y=arc*Math.PI*4;
    tossedKeys.rotation.z=arc*Math.PI;
    openingRabbit.body.rotation.z = Math.sin(openingElapsed * 5.5) * .055;
  } else {
    openingRabbit.g.rotation.z=T.MathUtils.damp(openingRabbit.g.rotation.z,0,9,dt);
    openingRabbit.body.rotation.z = T.MathUtils.damp(openingRabbit.body.rotation.z, 0, 4.5, dt);
  }
  // The Rabbit stays at the curb after the key toss. Let distance and normal
  // scene culling take him out of view instead of popping him off on first input.
  if (openingRabbit.g.visible && distance(vehicle, GETAWAY_START.x, GETAWAY_START.z) > 28) {
    openingRabbit.g.visible = false;
  }
  for (const lamp of marketLights) lamp.light.position.x = lamp.baseX + Math.sin(time * .72 + lamp.phase) * .75;
  marketSweep.position.x = -35 + Math.sin(time * .8) * 10;
  marketSweep.target.position.x = -35 + Math.sin(time * .8 + .6) * 9;

  if (pressed.has('KeyE') && !vehicleTransition) interact();
  if(ui?.busy)return;
  if (vehicleTransition) {
    // Boarding and exiting are short, readable gestures. The simulation is
    // paused for this beat so no input is lost or applied to the wrong actor.
  } else if (!driving) {
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) || stick.y;
    const strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) || stick.x;
    const cameraYaw = footYaw+orbitControl.yaw;
    updatePlayerController(playerMotion, {
      forward,
      strafe,
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      minZ:story?-360:undefined, groundAt:sampleCardGroundY
    }, cameraYaw, footBlockers, dt,!enhanced);
    if(story){
      constrain(playerMotion,alice.z);
      const end=story==='guard'?-337:story==='rabbit'?-290:story==='car'?-282:57;
      if(playerMotion.z>end){playerMotion.z=end;playerMotion.vz=0}
    }
    alice.x = playerMotion.x;
    alice.z = playerMotion.z;
    alice.angle = playerMotion.angle;
    playerWalking = playerMotion.speed > .3;
    alice.g.position.set(alice.x,playerMotion.y||0,alice.z);
    alice.g.rotation.y = alice.angle;
  } else if (openingActive) {
    // The camera and tossed keys move while the car waits for the player.
  } else if(mech?.active&&mech.state!=='mech'){
    damage.update(dt,vehicle,false,false,camera)
  } else {
    if(mech?.active&&pressed.has('KeyJ')&&!flight&&vehicle.y<.05)vehicle.verticalVelocity=8.1;
    let boostJustStarted = false;
    const requestFlight = next => {
      if (next < flight && !canDescend(blockers, vehicle.x, vehicle.z, next * HOVER.step)) {
        toast('Roof below · move over a clear street before descending.', 2); return;
      }
      flight = T.MathUtils.clamp(next, 0, HOVER.levels);
      driftCharge = driftKick = 0;
      vehicle.verticalVelocity = 0;
      toast(flight ? `Hover ${flight}/${HOVER.levels} · ${Math.round(flight * HOVER.step)}m · Q up, R down` : 'Descending to the street.');
    };
    if (pressed.has('Space')) requestFlight(flight ? 0 : 1);
    if (pressed.has('KeyQ')) requestFlight(flight + 1);
    if (pressed.has('KeyR')) requestFlight(flight - 1);
    if (flight > 0) {
      vehicle.verticalVelocity = 0;
      vehicle.y = T.MathUtils.damp(vehicle.y, flight * HOVER.step, HOVER.sharpness, dt);
    } else {
      vehicle.verticalVelocity -= 13.5 * dt;
      vehicle.y = Math.max(0, vehicle.y + vehicle.verticalVelocity * dt);
      if (vehicle.y === 0) vehicle.verticalVelocity = 0;
    }
    vehicle.rampCooldown = Math.max(0, vehicle.rampCooldown - dt);
    boostCooldown = Math.max(0, boostCooldown - dt);
    boostTimer = Math.max(0, boostTimer - dt);
    if ((pressed.has('ShiftLeft') || pressed.has('ShiftRight')) && throttle > 0 && flight === 0 && boostCooldown <= 0) {
      boostTimer = DRIVE.boostTime;
      boostCooldown = DRIVE.boostCooldown;
      boostJustStarted = true;
      toast('STARFALL BOOST · Shift launches the cyan trail.', 1.6);
    }
    const boosting = boostTimer > 0;
    const speed = Math.hypot(vehicle.vx, vehicle.vz);
    const forwardBefore=vehicle.vx*Math.sin(vehicle.angle)+vehicle.vz*Math.cos(vehicle.angle);
    const drifting = keys.has('KeyC') && flight === 0;
    vehicle.gear = driveGear(vehicle.gear, throttle, speed);
    const braking = throttle !== 0 && throttle !== vehicle.gear;
    const drift = driftTick(driftCharge, drifting, !braking && throttle > 0 ? turn : 0, vehicle.gear > 0 ? speed : 0, dt);
    driftCharge = drift.charge;
    if (drift.kick && !braking) { driftKick = DRIVE.kickTime; toast('DRIFT RELEASE KICK · straighten out and carry it!'); }
    driftKick = Math.max(0, driftKick - dt);
    vehicle.angle -= turn * vehicle.gear * steerRate(speed, drifting) * dt * (throttle || speed > .45 ? 1 : .38);
    let targetSpeed = drivePower(throttle, braking, drifting, driftKick > 0, boosting);
    if(stick.y && !boosting && !braking && driftKick<=0)targetSpeed*=Math.min(1,Math.abs(stick.y)*1.46);
    if (vehicleKind === 'tea-bike') targetSpeed *= .82;
    const lateral = vehicle.vx * Math.cos(vehicle.angle) - vehicle.vz * Math.sin(vehicle.angle);
    const response = braking ? DRIVE.brakeResponse : drifting ? slideGrip(lateral, turn) : boosting ? 7.2 : driftKick > 0 ? DRIVE.kickResponse : throttle ? DRIVE.throttleResponse : DRIVE.coastingResponse;
    const grip = 1 - Math.exp(-dt * response*(story&&(boosting||drifting)?.84:1));
    vehicle.vx += (Math.sin(vehicle.angle) * targetSpeed - vehicle.vx) * grip;
    vehicle.vz += (Math.cos(vehicle.angle) * targetSpeed - vehicle.vz) * grip;
    vehicle.x += vehicle.vx * dt;
    vehicle.z += vehicle.vz * dt;
    vehicle.x = T.MathUtils.clamp(vehicle.x, -57, 57);
    vehicle.z = T.MathUtils.clamp(vehicle.z, story?-289:-57, 57);
    if(story)constrain(vehicle,vehicle.z-vehicle.vz*dt);
    for (const ramp of stuntRamps) {
      const aligned = ramp.alongX ? Math.abs(vehicle.vx) > Math.abs(vehicle.vz) * .72 : Math.abs(vehicle.vz) > Math.abs(vehicle.vx) * .72;
      if (vehicle.rampCooldown <= 0 && flight === 0 && speed > 4.2 && aligned && distance(vehicle, ramp.x, ramp.z) < ramp.radius) {
        vehicle.verticalVelocity = PLAYGROUND_TUNING.rampLift;
        vehicle.vx *= PLAYGROUND_TUNING.rampBoost;
        vehicle.vz *= PLAYGROUND_TUNING.rampBoost;
        vehicle.rampCooldown = PLAYGROUND_TUNING.rampCooldown;
        if (getaway.active) getaway.rampHits++;
        emitCrashBits(vehicle.x, vehicle.z, BOOST_VFX_TUNING.kickColor, 16);
        toast('RAMP LAUNCH · catch the next straight!', 1.6);
      }
    }
    if(story){cityBreak(dt,true);damage.update(dt,vehicle,true,boosting,camera)}
    {
      for (const blocker of blockers) {
        if(blocker.destroyed)continue;
        if (vehicle.y > (blocker.height ?? 24) + 1.5) continue;
        const d = distance(vehicle, blocker.x, blocker.z);
        if (d < blocker.radius + 1.35) {
          const angle = Math.atan2(vehicle.z - blocker.z, vehicle.x - blocker.x);
          vehicle.x = blocker.x + Math.cos(angle) * (blocker.radius + 1.45);
          vehicle.z = blocker.z + Math.sin(angle) * (blocker.radius + 1.45);
          const recovered=recoverWallVelocity(vehicle.vx,vehicle.vz,Math.cos(angle),Math.sin(angle));
          vehicle.vx=recovered.vx;vehicle.vz=recovered.vz;
          vehicle.verticalVelocity = Math.max(vehicle.verticalVelocity, .9);
          toast('Soft card wall · steer back to the street.', 1.3);
        }
      }
    }
    if(!story)resolveCrashProps();
    const runEvents = tickGetaway(getaway, vehicle, dt, activeSeconds);
    handleGetawayEvents(runEvents);
    const currentSpeed = Math.hypot(vehicle.vx, vehicle.vz);
    const driftingNow = drifting && Math.abs(turn) > .05;
    const forwardNow=vehicle.vx*Math.sin(vehicle.angle)+vehicle.vz*Math.cos(vehicle.angle);
    vehiclePoseInput.speed=currentSpeed;
    vehiclePoseInput.forwardAcceleration=(forwardNow-forwardBefore)/Math.max(dt,.001);
    vehiclePoseInput.turn=turn*vehicle.gear;
    vehiclePoseInput.slipAngle=Math.atan2(vehicle.vx*Math.cos(vehicle.angle)-vehicle.vz*Math.sin(vehicle.angle),Math.max(.25,Math.abs(forwardNow)));
    vehiclePoseInput.drifting=driftingNow;vehiclePoseInput.boost=boosting;vehiclePoseInput.kick=driftKick>0;
    vehiclePoseInput.verticalVelocity=vehicle.verticalVelocity;vehiclePoseInput.grounded=vehicle.y===0&&flight===0;
    vehiclePoseInput.dt=dt;vehiclePoseInput.time=time;vehiclePoseInput.reducedMotion=reducedMotion;
    tickVehiclePresentation(vehiclePresentation,vehiclePoseInput);
    vehicle.visualBank=vehiclePresentation.bank;
    car.v.rotation.z=vehiclePresentation.bank;
    car.v.rotation.x=-vehiclePresentation.pitch;
    car.v.position.y=(VEHICLE_PRESENTATION.rideHeight+vehiclePresentation.heave)*vehicleVisualScale;
    const boostJetsActive = boosting && currentSpeed > 2;
    boostJetRoot.visible = boostJetsActive;
    for (let i = 0; i < boostJetSockets.length; i++) {
      const pulse = .5 + .5 * Math.sin(time * BOOST_VFX_TUNING.boostJetPulseRate + i * Math.PI * .72);
      boostJetSockets[i].visible = boostJetsActive;
      boostJetSockets[i].scale.set(.94 + pulse * .12, .96 + pulse * .08, .82 + pulse * .36);
    }
    if (boostJetsActive) {
      boostJetOuterMaterial.uniforms.uTime.value = time;
      boostJetOuterMaterial.uniforms.uOpacity.value = BOOST_VFX_TUNING.boostJetOpacity * (.82 + .18 * Math.sin(time * 29));
      boostJetCoreMaterial.uniforms.uTime.value = time;
      boostJetCoreMaterial.uniforms.uOpacity.value = BOOST_VFX_TUNING.boostCoreOpacity * (.87 + .13 * Math.sin(time * 37));
    }
    if (boostJustStarted) {
      for (let i = 0; i < BOOST_VFX_TUNING.boostBurstCount; i++) {
        const side = i % 2 ? -.76 : .76;
        emitHoverTrail(BOOST_VFX_TUNING.boostColor, side, true);
      }
      for (let i = 0; i < BOOST_VFX_TUNING.boostRibbonBurstCount; i++) emitSpeedRibbon(BOOST_VFX_TUNING.boostColor, i % 2 ? -.78 : .78, true);
    }
    if (boosting && currentSpeed > 2) {
      boostEmission += dt * BOOST_VFX_TUNING.boostEmissionRate;
      while (boostEmission >= 1) {
        const side = Math.random() < .5 ? -.76 : .76;
        emitHoverTrail(BOOST_VFX_TUNING.boostColor, side, true);
        emitSpeedRibbon(BOOST_VFX_TUNING.boostColor, side, true);
        boostEmission -= 1;
      }
    } else boostEmission = 0;
    if (driftingNow && currentSpeed > 3) {
      driftEmission += dt * BOOST_VFX_TUNING.driftEmissionRate;
      while (driftEmission >= 1) {
        const side = turn > 0 ? -.86 : .86;
        emitHoverTrail(BOOST_VFX_TUNING.driftColor, side);
        emitSpeedRibbon(BOOST_VFX_TUNING.driftColor, side);
        driftEmission -= 1;
      }
    } else driftEmission = 0;
    if (currentSpeed > 2) {
      hoverEmission += dt * BOOST_VFX_TUNING.hoverDustRate;
      while (hoverEmission >= 1) {
        emitHoverTrail(vehicle.y > .45 ? '#94dcff' : '#d4e0e5', Math.random() < .5 ? -.72 : .72);
        hoverEmission -= 1;
      }
    } else hoverEmission = 0;
    if (driftKick > 0 && driftKick >= DRIVE.kickTime - dt) {
      emitCrashBits(vehicle.x, vehicle.z, BOOST_VFX_TUNING.kickColor, BOOST_VFX_TUNING.kickBurstCount);
      for (let i = 0; i < 8; i++) emitSpeedRibbon(BOOST_VFX_TUNING.kickColor, i % 2 ? -.76 : .76);
    }
    updateVehicleAudio(currentSpeed, driftingNow, driftKick > 0, boosting);
    car.g.position.set(vehicle.x, roadBase(vehicle.z,vehicle.x)+vehicle.y, vehicle.z);
    car.g.rotation.y = vehicle.angle;
    underglow.update(time,vehicle.y,vehicleVisualScale);
    alice.g.position.set(alice.x, 0, alice.z);
    alice.g.rotation.y = alice.angle;
  }
  animatePlayer(dt);
  if (!vehicleTransition) {
    driverSeat.visible = driving;
    alice.g.visible = !driving;
    driver.g.visible = driving && !seatAliceLoaded;
  }
  for (const mixer of mixers) if (mixer !== aliceMixer) mixer.update(dt);
  if(driverSeat.visible && present)cockpitRig?.update(dt,turn);
  // Only distant cosmetic animation runs at a lower cadence. Keep physics,
  // patrols, the sky and both Alice rigs on the full simulation tick.
  districtDelta+=dt;
  if(!story||active().z>-155||districtDelta>=.1){
    for(const adapter of rabbitIdleAdapters)adapter.update(districtDelta);
    nightWorld?.update(districtDelta);
    candyCitizens?.update(districtDelta);
    districtDelta=0;
  }
  updateParticles(dt);
  updateCheshirePolice(dt);
  if(present) promenade.update(time);
  smash.update(dt);

  const subject=active();
  if(story){
    if(!driving)damage.update(dt,vehicle,false,false,camera);
    if(!driving||(mech.active&&mech.state!=="mech")||vehicleTransition)cityBreak(dt,false);mech.update(dt);market.update(dt,vehicle,driving&&!mech.active)
    kingdom.tick(dt,subject,driving,flight);
    if(present)updateStory(subject);
  }
  const cameraPlayer=vehicleTransition ? blendSubject(vehicleTransition) : subject;
  const speed = driving ? Math.hypot(vehicle.vx, vehicle.vz) : playerMotion.speed;
  const keyholeDistance = driving ? Math.hypot(vehicle.x - PLAYGROUND_TUNING.keyhole.x, vehicle.z - PLAYGROUND_TUNING.keyhole.z) : Infinity;
  const keyholeCameraBlend = driving && !reducedMotion ? 1 - T.MathUtils.smoothstep(keyholeDistance, 10, CAMERA_TUNING.keyholeFramingRadius) : 0;
  const keepDistance = driving ? Math.hypot(vehicle.x - districtDressing.dragonCastle.x, vehicle.z - districtDressing.dragonCastle.z) : Infinity;
  const keepCameraBlend = freeRoam && driving && !reducedMotion ? 1 - T.MathUtils.smoothstep(keepDistance, 10, CAMERA_TUNING.keepFramingRadius) : 0;
  if (pressed.has('KeyV')) { if(!driving)footYaw=alice.angle; Object.assign(orbitControl, createOrbit()); }
  tickOrbit(orbitControl, Number(keys.has('KeyZ')) - Number(keys.has('KeyX')), driving && speed > 1, dt);
  const fovTarget = normalFov + (!reducedMotion && driving
    ? Math.min(1, speed / DRIVE.top) * CAMERA_TUNING.speedFov + (boostTimer > 0 ? CAMERA_TUNING.boostFov : 0) + keyholeCameraBlend * CAMERA_TUNING.keyholeApproachFov + keepCameraBlend * CAMERA_TUNING.keepApproachFov
    : 0);
  camera.fov = T.MathUtils.damp(camera.fov, fovTarget, CAMERA_TUNING.fovSharpness, dt);
  camera.updateProjectionMatrix();
  if (driving && openingActive) {
    const progress = Math.min(1, openingElapsed / CAMERA_TUNING.introSeconds);
    const eased = progress * progress * (3 - 2 * progress);
    const orbit = vehicle.angle + Math.PI / 2 * (1 - eased);
    const openingCamera = new T.Vector3(
      vehicle.x - Math.sin(orbit) * CAMERA_TUNING.introDistance,
      1.65 + Math.sin(progress * Math.PI) * .68,
      vehicle.z - Math.cos(orbit) * CAMERA_TUNING.introDistance
    );
    camera.position.lerp(openingCamera, 1 - Math.exp(-dt * 4.8));
    camera.lookAt(vehicle.x, vehicle.y + 1.05, vehicle.z);
  } else {
    const cameraProfile = driving ? CAMERA_TUNING.driving : CAMERA_TUNING.walking;
    const seat=cameraPlayer.seat??Number(driving);
    const walkDistance=(enhanced?4.85:CAMERA_TUNING.walking.distance)*orbitControl.distance/CAMERA_TUNING.driving.distance;
    const carDistance=(innerHeight>innerWidth ? 1.36 : 1) * orbitControl.distance + keyholeCameraBlend * CAMERA_TUNING.keyholeApproachDistance + keepCameraBlend * CAMERA_TUNING.keepApproachDistance;
    const distanceBehind=T.MathUtils.lerp(walkDistance,carDistance,seat)+9*(mech?.amount||0);
    const followYaw = (driving ? cameraPlayer.angle : footYaw) + orbitControl.yaw;
    const shoulderOffset = .34*seat;
    const cameraTargetY=T.MathUtils.lerp(CAMERA_TUNING.walking.targetY+(playerMotion.y||0),
      CAMERA_TUNING.driving.targetY+3.1*(mech?.amount||0)+roadBase(vehicle.z,vehicle.x)+vehicle.y+keyholeCameraBlend*CAMERA_TUNING.keyholeApproachHeight+keepCameraBlend*CAMERA_TUNING.keepApproachHeight,seat);
    const desired = new T.Vector3(
      cameraPlayer.x - Math.sin(followYaw) * distanceBehind - Math.cos(followYaw) * shoulderOffset,
      cameraTargetY + (Math.tan(orbitControl.pitch) * distanceBehind),
      cameraPlayer.z - Math.cos(followYaw) * distanceBehind + Math.sin(followYaw) * shoulderOffset
    );
    let clear = 1;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      const q = { x: cameraPlayer.x + (desired.x - cameraPlayer.x) * t, z: cameraPlayer.z + (desired.z - cameraPlayer.z) * t };
      const sampleY = cameraTargetY + (desired.y-cameraTargetY)*t;
      if (blockers.some(b => sampleY <= (b.height ?? 24) && distance(q, b.x, b.z) < b.radius + .2) || crashProps.some(p => !p.broken && sampleY < 3 && distance(q, p.x, p.z) < p.radius + .3)) { clear = (i - 1) / 12; break; }
    }
    desired.x = cameraPlayer.x + (desired.x - cameraPlayer.x) * Math.max(.18, clear);
    desired.z = cameraPlayer.z + (desired.z - cameraPlayer.z) * Math.max(.18, clear);
    const sharpness = reducedMotion ? CAMERA_TUNING.reducedMotionSharpness : !driving&&enhanced ? 12 : CAMERA_TUNING.followSharpness;
    camera.position.lerp(desired, 1 - Math.exp(-dt * sharpness));
    if(story&&camera.position.z< -57)camera.position.y=Math.max(camera.position.y,roadBase(camera.position.z,camera.position.x)+1.05);
    if(!driving&&enhanced){
      protectFootCamera(camera.position,{x:cameraPlayer.x,y:cameraTargetY,z:cameraPlayer.z},footBlockers);
      camera.position.y=Math.max(camera.position.y,(playerMotion.y||0)+.32);
    }
    const forwardX = driving ? Math.sin(vehicle.angle) : Math.sin(cameraPlayer.angle);
    const forwardZ = driving ? Math.cos(vehicle.angle) : Math.cos(cameraPlayer.angle);
    const lookAhead = !reducedMotion && driving ? Math.min(CAMERA_TUNING.lookAhead, speed / DRIVE.top * CAMERA_TUNING.lookAhead) * Math.max(0,Math.cos(orbitControl.yaw)) : 0;
    const lead = driving && !reducedMotion && vehicle.gear > 0 && !orbitControl.dragging
      ? -turn * CAMERA_TUNING.turnLead * (1-keyholeCameraBlend) * lookAhead / CAMERA_TUNING.lookAhead : 0;
    turnLead = T.MathUtils.damp(turnLead, lead, CAMERA_TUNING.turnLeadSharpness, dt);
    // Frame the sky while parked. Ease back to the road as the car accelerates.
    const lift = T.MathUtils.lerp(enhanced?.12:.83,.94*(1-T.MathUtils.smoothstep(speed,1,10)),seat);
    skylineLift=T.MathUtils.damp(skylineLift,lift*Math.min(1,clear*2),4,dt);
    const tilt=enhanced?Math.max(0,-orbitControl.pitch)*distanceBehind*2.8*(1-seat):0;
    camera.lookAt(cameraPlayer.x + forwardX * lookAhead + forwardZ * turnLead, cameraTargetY+skylineLift+tilt, cameraPlayer.z + forwardZ * lookAhead - forwardX * turnLead);
  }
  if(reveal>0&&driving&&!vehicleTransition){
    reveal=(throttle||turn||pressed.size||orbitControl.dragging||mech.active)?0:Math.max(0,reveal-dt)
    if(reveal){
      const u=reveal/1.55,k=u*u*(3-2*u),a=vehicle.angle+Math.PI*1.25*k
      const w=Math.min(1,5*k,5*(1-k))
      tempReveal.set(vehicle.x-5*Math.sin(a),car.g.position.y+1.45,vehicle.z-5*Math.cos(a));camera.position.lerp(tempReveal,w)
      camera.lookAt(vehicle.x,car.g.position.y+1.15,vehicle.z)
    }
  }
  if(story)gummies.update(dt,!driving&&!vehicleTransition&&unlocked())
  cardSkyWorld?.update({ time, dt, started, driving, vehicle, reducedMotion });
  if(present) renderHud(subject);
  pressed.clear();
}

$('start').disabled = true;
$('start').textContent = 'Preparing the Tea Market…';
prepareAssets();
const districtReady=prepareWorldAssets().catch(error => console.warn('Using the supplied scene fallbacks:', error));
nightWorld = createNightWorld({T, scene, mountAsset, blockers, reducedMotion,touchLayout,contactShadow:graphicsPolish.track});
if(foliageEnabled){
  for(const surface of cardWalkableSurfaces)surface.updateWorldMatrix(true,false);
  winterTrees=installWinterTrees({T,scene,blockers,touchLayout,reducedMotion,groundAt:sampleCardGroundY});
}
candyCitizens = createCandyCitizens({T,scene,camera,blockers,contactShadow:graphicsPolish.track});
const beauty=createBeauty({T,scene,camera,reducedMotion,touchLayout});
const policeReady=prepareCheshirePolice();
// Overlap GLB decoding with the existing district queue. Failure remains
// retryable from Story without blocking the race or Free Roam.
prepareWood().catch(()=>{});
cardSkyWorld = createCardSkyWorld({
  THREE: T,
  scene,
  camera,
  renderer,
  contactShadow:graphicsPolish.track,
  focused: false,
  sampleGroundY: sampleCardGroundY,
  isBlocked: cardActorBlocked
});
cardSkyWorld.ready.then(result => {
  if (result.errors.length) console.warn('Some card/sky cutouts did not load:', result.errors);
});
worldPreparation=Promise.allSettled([districtReady,policeReady,nightWorld.ready,candyCitizens.ready,cardSkyWorld.ready,graphicsPolish.ready,regalSigns.ready]).then(()=>performance.mark('wonderland-district'));

const qaMode = false;
window.wonderlandQA = qaMode ? {
  input() { return [...keys]; },
  at(x, z, angle = null) {
    const p = active(); p.x = x; p.z = z;
    if (driving) {
      vehicle.x = x; vehicle.z = z;
      if (Number.isFinite(angle)) vehicle.angle = angle;
    } else {
      playerMotion.x = alice.x = x; playerMotion.z = alice.z = z;
      playerMotion.vx = playerMotion.vz = playerMotion.speed = 0;
      if (Number.isFinite(angle)) playerMotion.angle = alice.angle = angle;
    }
  },
  interact(actor) { const result = interactMission(mission, actor); if (result.accepted) mission = result.state; },
  setBeat(beat) { mission.beat = beat; },
  startDemo() { if (!started) startDriveDemo(); },
  setMotion(x, z, angle, vx = 0, vz = 0) {
    vehicle.x = x; vehicle.z = z; vehicle.angle = angle; vehicle.vx = vx; vehicle.vz = vz;
    car.g.position.set(x, vehicle.y, z); car.g.rotation.y = angle;
  },
  resetDemo() { startDriveDemo(true); },
  snapshot() { return JSON.parse(window.render_game_to_text()); }
} : undefined;

function unlocked(){return started&&story&&story!=='guard'&&story!=='rabbit'&&!vehicleTransition&&!paused&&!ui?.busy&&!workshop?.editing}
function command(key){
 if(!unlocked())return
 if(key==='t'&&driving){if(mech.toggle()){boostTimer=0;updateVehicleAudio(0,false,false,false)}}
 if(key==='f'&&mech.active)mech.stomp()
 if(key==='a'&&!driving)gummies.aim(!gummies.aiming)
 if(key==='b'){if(mech.active)mech.beam();else if(!driving)gummies.fire()}
}
function toolHUD(){
 $('toys').hidden=!unlocked()||!driving
 if($('toys').hidden)return
 const label=driving?(mech.active?'Revert':'Transform'):gummies.aiming?'Lower':'Aim'
 if($('toyMode').dataset.mode===label)return
 $('toyMode').dataset.mode=label
 $('toyMode').textContent=(touchLayout?'':driving?'T · ':'Q · ')+label
 $('mechJump').hidden=!mech.active
 $('toyStomp').textContent=touchLayout?'Stomp':'F · Stomp';$('toyStomp').hidden=!mech.active
 $('toyShoot').hidden=driving&&!mech.active
 $('toyShoot').textContent=(touchLayout?'':'Click · ')+(driving?'Beam':'Shoot')
}
$('toyMode').onclick=()=>command(driving?'t':'a')
$('toyShoot').onclick=()=>command('b')
$('toyStomp').onclick=()=>command('f')
window.addEventListener('keydown',e=>{if(!e.repeat)command(({KeyT:'t',KeyF:'f',KeyQ:'a'})[e.code])})
window.addEventListener('mousedown',e=>{
 if(e.sourceCapabilities?.firesTouchEvents||e.target!==renderer.domElement||!unlocked())return
 if(e.button===2&&!driving)gummies.aim(true)
 if(e.button===0)command('b')
},true)
window.addEventListener('mouseup',e=>{if(e.button===2)gummies?.aim(false)})
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault())
$('resume-tax').hidden=!checkpoint()
function openLane(){try{return localStorage.getItem('wh-chaos-unlocked')==='yes'||localStorage.getItem('tea1-paint')==='1'||localStorage.getItem('tea1-refill')==='1'}catch{return false}}
function refreshLane(){
 const ready=openLane()
 $('chaos').textContent=ready?'Chaos · Jail Lane':'🔒 Chaos after Story'
 $('chaos').disabled=!ready||$('story').disabled
}
const syncMenu=()=>{$('resume-tax').disabled=$('story').disabled;refreshLane()}
new MutationObserver(syncMenu).observe($('story'),{attributes:true,attributeFilter:['disabled']})
syncMenu()
for(const [id,entry] of Object.entries({story:'story',chaos:'chaos','resume-tax':'resume'}))$(id).onclick=async()=>{
  const button=$('story');
  button.disabled=true;button.textContent='Lighting the forest…';
  createVehicleAudio()?.context.resume().catch(()=>{});
  try{await prepareWood();if(!started){
   if(entry!=='story'){
     button.textContent='Preparing the market...';
     await districtReady;
   }
   beginStory(entry)
 }}
  catch(error){console.error(error);button.disabled=false;button.textContent='Retry story'}
};
$('start').onclick = () => startDriveDemo();
installMenu({graphics:promenade.settings,ensureAudio:createVehicleAudio,startRoam:()=>{
  if(!heroAssetsReady)return;
  startDriveDemo(true);
  freeRoam=true;getaway.active=false;getaway.complete=false;
  if(enhanced){
    const spot=safeExitPosition();
    if(spot){
      placeOnFoot(spot);
      camera.position.set(spot.x,2.65,spot.z-4.8);
      camera.lookAt(spot.x,1.55,spot.z);
      skylineLift=0;
    }
  }
  $('retry-delivery').hidden=false;
  toast('Free roam · Explore Wonderland',2);
  renderHud(active());
}});
$('retry-delivery').onclick = () => story?retryShow():startDriveDemo(true);

let orbitPointer = null;
renderer.domElement.style.touchAction = 'none';
renderer.domElement.addEventListener('pointerdown', event => {
  if (!started || paused || orbitPointer) return;
  openingActive = false;
  tossedKeys.visible = false;
  orbitPointer = {id:event.pointerId,x:event.clientX,y:event.clientY};
  orbitControl.dragging = true;
  try { renderer.domElement.setPointerCapture(event.pointerId); } catch { /* Non-native test pointers may not own capture. */ }
});
renderer.domElement.addEventListener('pointermove', event => {
  if (!orbitPointer || orbitPointer.id !== event.pointerId) return;
  const pitch=orbitControl.pitch;
  dragOrbit(orbitControl, event.clientX-orbitPointer.x, event.clientY-orbitPointer.y);
  if(!driving&&enhanced)orbitControl.pitch=T.MathUtils.clamp(pitch+(event.clientY-orbitPointer.y)*.004,-.24,.95);
  orbitPointer.x=event.clientX; orbitPointer.y=event.clientY;
});
function endOrbit(event) {
  if (event && orbitPointer && event.pointerId !== orbitPointer.id) return;
  orbitPointer = null;
  orbitControl.dragging = false;
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) renderer.domElement.addEventListener(event,endOrbit);
addEventListener('blur',()=>endOrbit());
document.addEventListener('visibilitychange',()=>{if(document.hidden)endOrbit();});
renderer.domElement.addEventListener('dblclick',()=>Object.assign(orbitControl,createOrbit()));
renderer.domElement.addEventListener('wheel',event=>{
  if (!started || paused) return;
  event.preventDefault();
  orbitControl.distance=T.MathUtils.clamp(orbitControl.distance+event.deltaY*.008,ORBIT.minDistance,ORBIT.maxDistance);
  orbitControl.idle=0;
},{passive:false});

for (const button of document.querySelectorAll('[data-k]')) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    keys.add(button.dataset.k);
    pressed.add(button.dataset.k);
    try { button.setPointerCapture(event.pointerId); } catch { /* Synthetic test pointers have no capture target. */ }
  });
  button.addEventListener('pointerup', () => keys.delete(button.dataset.k));
  button.addEventListener('pointercancel', () => keys.delete(button.dataset.k));
  button.addEventListener('lostpointercapture', () => keys.delete(button.dataset.k));
}
function toggleDrivingPause() {
  if (!started || !$('panel').hidden) return;
  paused = !paused;
  syncMaster();
  promenade.settings.hidden=!paused;
  deliveryClockUpdatedAt = performance.now();
  clearInput();
  $('retry-delivery').hidden = !(paused || freeRoam);
  toast(paused ? 'Paused · resume or retry delivery' : 'Back to Wonderland.');
}
$('touch-pause').onclick = toggleDrivingPause;
addEventListener('keydown', event => {
  if (event.code === 'Escape' && started && $('panel').hidden) {
    toggleDrivingPause();
  }
  if (event.code === 'Backspace' && started && !event.repeat) { event.preventDefault(); story?retryShow():startDriveDemo(true); }
});

let last = performance.now();
let deliveryClockUpdatedAt = last;
document.addEventListener('visibilitychange', () => {
  syncMaster();
  last=deliveryClockUpdatedAt = performance.now();
  clearInput();
});
const fpsLabel=$('fps');
let sampleStart=0,rendered=0;
function resetFps(){sampleStart=0;rendered=0;fpsLabel.textContent='– FPS'}
document.addEventListener('visibilitychange',resetFps);
function recordFrame(now){
  if(!started||paused){if(sampleStart)resetFps();return}
  if(!sampleStart){sampleStart=now;return}
  rendered++;
  if(now-sampleStart<750)return;
  hudText('fps',Math.round(rendered*1000/(now-sampleStart))+' FPS');
  sampleStart=now;rendered=0;
}
let lastIdleRender = -Infinity;
let resultPainted=false,frameGap=null;
addEventListener('resize',()=>{resultPainted=false});
document.addEventListener('visibilitychange',()=>{resultPainted=false});
const recovery=document.createElement('dialog')
recovery.innerHTML='<p>Graphics paused. Your last saved checkpoint is safe.</p><button>Reload Wonderland</button>'
document.body.append(recovery)
recovery.querySelector('button').onclick=()=>location.reload()
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();clearInput();renderer.setAnimationLoop(null);recovery.showModal()})
document.addEventListener('visibilitychange',()=>{last=deliveryClockUpdatedAt=performance.now();clearInput()})

 import {startEditor} from './creator/runtime.mjs'
 const host=window.parent.vca
 let editor,booting=false,previousFrame=0
 function startEditorSession(){
  booting=true
  if(!started)beginStory(host.market?'chaos':'story')
  editor=startEditor({host,T,scene,camera,renderer,queen,alice,car,blockers,points,castBounds,get wood(){return wood},vehicle,castleAnchor,teaCartAnchor,gardenAnchor,proceduralBuildings,crashProps,get damage(){return damage},streetBatches,districtDressing,moon,hemisphere,DRIVE,
  playerMotion,get footBlockers(){return footBlockers},play(dt,now){
    if(!paused&&!ui?.busy)host.observe?.(active(),kingdom.state,now,driving,toast)
  },draw(){
   updateApproach(0)
   winterTrees?.update(camera,time)
   updateCheshireFamily(camera,camera.position,0)
   graphicsPolish.update()
   cullStreets()
  }})
 }
 renderer.setAnimationLoop(now => {
 if(host && heroAssetsReady && !booting) {
  try{startEditorSession()}catch(e){host.fail(e.message);throw e}
 }
 if(editor){
   const dt=Math.min(.08,(now-previousFrame)/1000);previousFrame=now
   if(editor.frame(dt,now))return
 }
 
 if(workshop?.editing){workshop.draw();updateApproach(-38);cullStreets();winterTrees?.update(camera,time);renderer.render(scene,camera);return}
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  const clockNow = performance.now();
  const activeSeconds = Math.max(0, (clockNow - deliveryClockUpdatedAt) / 1000);
  if(started&&!paused&&!document.hidden&&activeSeconds>.25){
    const sample={elapsed:Math.round(activeSeconds*1000),story,dialogue:ui?.mode||'',z:vehicle.z,comic:comic.enabled,calls:renderer.info.render.calls};
    if(!frameGap||sample.elapsed>frameGap.elapsed)frameGap=sample;
  }
  deliveryClockUpdatedAt = clockNow;
  // The opaque illustrated menu and frozen results need no 60 Hz 3D redraw.
  // Hidden previews must also release the GPU instead of competing with play.
  if (audioRig) {
    const audible = started && (!paused || getaway.complete) && !document.hidden && !audioMuted;
    syncMaster();
    radio.suspend(document.hidden||paused);
    const engineLevel=paused || !started || !driving ? 0 : .035;
    if(audioRig.engineLevel!==engineLevel){
      audioRig.engineLevel=engineLevel;
      audioRig.engineGain.gain.setTargetAtTime(engineLevel,audioRig.context.currentTime,.03);
    }
    if (paused && !audioRig.silenced) {
      audioRig.flags=null;
      audioRig.slideGain.gain.setTargetAtTime(0, audioRig.context.currentTime, .03);
      audioRig.boostGain.gain.setTargetAtTime(0, audioRig.context.currentTime, .03);
    }
    audioRig.silenced=paused;
    alphaAudio?.tick(audible && !paused && radio.fallback, getaway.phase, getaway.routeIndex, paused && $('panel').hidden);
  }
  if(document.hidden||!started)return;
  // Keep the final canvas composite while the DOM owns retry.
  const resultVisible=!!(story&&ui?.busy&&!ui.mode);
  if(resultVisible&&resultPainted)return;
  resultPainted=resultVisible;
  const menuDt=Math.min(.15,(now-lastIdleRender)/1000);
  if(paused){if(now-lastIdleRender<100)return;lastIdleRender=now;}
  if(!started){
    const yaw=reducedMotion?0:.21+Math.sin(now*.00031)*.26;
    const radius=innerWidth>innerHeight?5.8:Math.min(11,5.8*innerHeight/innerWidth*.82);
    camera.position.set(vehicle.x-Math.sin(yaw)*radius,2.24,vehicle.z-Math.cos(yaw)*radius);
    const pan=innerWidth>innerHeight?Math.min(3.2,1.51*camera.aspect):0;
    camera.lookAt(vehicle.x+Math.cos(yaw)*pan,innerWidth>innerHeight?1.18:2.82,vehicle.z-Math.sin(yaw)*pan);
    for(const mixer of mixers)mixer.update(menuDt);
    for(const adapter of rabbitIdleAdapters)adapter.update(menuDt);
  }
  // Preserve steering and acceleration through brief slow frames without simulating hidden time.
  const span=Math.min(.12,Math.max(dt,activeSeconds));
  const steps=started&&!paused&&!ui?.busy?Math.max(1,Math.ceil(span/.05)):1;
  for(let i=0;i<steps;i++)update(span/steps,activeSeconds/steps,i===steps-1);
  updateCheshireFamily(camera,started?active():vehicle,paused?0:dt);
  winterTrees?.update(camera,time);
  graphicsPolish.update();
  if(!paused)updatePadWake(vehicle,vehicleVisualScale,time,started&&driving&&!reducedMotion);
  cullStreets();
  nightWorld.weather.update(time);
  beauty(dt,time,active(),boostTimer>0&&!paused&&!ui?.busy,story);editor?.beforeRender();
  comic.render(scene, camera);
  recordFrame(now);
});
const openingOrbit = vehicle.angle + (reducedMotion ? 0 : Math.PI / 2);
camera.position.set(vehicle.x - Math.sin(openingOrbit) * (reducedMotion ? CAMERA_TUNING.driving.distance : CAMERA_TUNING.introDistance), reducedMotion ? 3.06 : 1.65, vehicle.z - Math.cos(openingOrbit) * (reducedMotion ? CAMERA_TUNING.driving.distance : CAMERA_TUNING.introDistance));
camera.lookAt(vehicle.x, 1.15, vehicle.z);
// Mobile browser chrome can resize the viewport every frame during a swipe.
let resizeTicket, lastWidth=innerWidth, lastHeight=innerHeight;
addEventListener('resize', () => {
  clearTimeout(resizeTicket);
  resizeTicket=setTimeout(()=>{
    if(!innerWidth||!innerHeight||(lastWidth===innerWidth&&lastHeight===innerHeight))return;
    lastWidth=innerWidth;lastHeight=innerHeight;
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  },touchLayout?90:0);
});

window.render_game_to_text = () => {
  const cameraPlayer = active();
  const facingRoot = driving ? (seatAliceRigRoot || driver.g) : (playerRigRoot || alice.g);
  const facing = new T.Vector3(0, 0, 1).applyQuaternion(facingRoot.getWorldQuaternion(new T.Quaternion()));
  const fittedRoadster = roadsterRoot.children[0];
  const roadsterForward = fittedRoadster
    ? new T.Vector3(-1, 0, 0).applyQuaternion(fittedRoadster.getWorldQuaternion(new T.Quaternion()))
    : new T.Vector3(0, 0, 1);
  const keyholeScreen = new T.Vector3(PLAYGROUND_TUNING.keyhole.x, 2.05, PLAYGROUND_TUNING.keyhole.z).project(camera);
  const openingRabbitScreen = new T.Vector3(openingRabbit.x, 1.2, openingRabbit.z).project(camera);
  const carScale = vehicleVisualScale;
  return JSON.stringify({
    showcase:story?{mode:session,mech:mech.state,bears:gummies.snapshot(),market:market.snapshot(),structures:structures.snapshot(),tax:tax.snapshot()}:null,
    woodland:story?{step:story,game:kingdom.state,dialogue:ui.mode,line:ui.index,damage:damage.snapshot(),x:cameraPlayer.x,z:cameraPlayer.z,angle:cameraPlayer.angle}:null,
    build:document.body.dataset.build,
    started, paused, stage: getaway.active ? getaway.phase : mission.beat, missionId: mission.id, elapsed: time, teaCollected: mission.teaCollected,
    worldChanged: mission.worldChanged, sceneChangeCount, driving, vehicleKind, flight, driftCharge, driftKick,
    orbit: orbitControl, hoverMaxHeight: HOVER.levels * HOVER.step, nightWorld: nightWorld?.snapshot(),
    candyCitizens: candyCitizens?.snapshot(), underglow: underglow.snapshot(),
    frameGap,attachedAnimations:{...attachedAnimationStatus,openingRabbitScaleMultiplier:OPENING_RABBIT_SCALE_MULTIPLIER,seatedPose:seatedPoseProbe?.(),rabbitPoses:rabbitIdleAdapters.map(a=>a.snapshot())},
    materialStyle:materialStyle.snapshot(),
    vehiclePresentation:{...vehiclePresentation},
    graphicsPolish:graphicsPolish.snapshot(),
    routePresentation:{gate:drinkArch.snapshot(),laneGuides:routeLaneGuides.snapshot(),bureau:routeBureau?.snapshot()||null},
    position: { x: cameraPlayer.x, z: cameraPlayer.z }, vehicle,
    getaway: { ...getaway, target: getawayTarget(getaway), carScale, carEntityId: car.g.uuid, roadsterLoaded: roadsterRoot.children.length > 0 },
    obstacles: { remaining: crashProps.filter(prop => !prop.broken).length, broken: crashProps.filter(prop => prop.broken).length, ramps: stuntRamps.length, loops: loopFallbacks.length, bursts:smash.active(),lacquer:roadsterRoot.userData.lacquer },
    boost: { active: boostTimer > 0, timer: boostTimer, cooldown: boostCooldown },
    vfx: {
      particles: particles.filter(particle => particle.life > 0).length,
      ribbons: ribbons.filter(ribbon => ribbon.life > 0).length,
      boostJets: boostJetSockets.filter(socket => socket.visible).length,
      boostJetsVisible: boostJetRoot.visible
    },
    audio: { initialized: !!audioRig, state: audioRig?.context.state || 'uninitialized', muted: audioMuted, masterGain: audioRig?.master.gain.value ?? 0, score: !!alphaAudio },
    freeRoam, deliveryTraffic: policeUnits.map(unit => ({x:unit.cruiser.mesh.position.x,z:unit.cruiser.mesh.position.z})),
    interceptor:escort?.mesh.visible?{x:escort.mesh.position.x,z:escort.mesh.position.z,frame:escort.frame,clip:escort.clipName}:null,
    police: policeUnits.map(unit => ({ officer: unit.officer.clipName, cruiser: unit.cruiser.clipName })),
    winter: {enhanced,foliage:!!winterTrees,sites:winterTrees?.sites.map(({x,z,id})=>[x,z,id]),ground:playerMotion.y,motion:winterMotion?.snapshot()},
    playerAnimation: playerMotion.animation, playerSpeed: playerMotion.speed, sprinting: playerMotion.sprinting,
    playerHeadingYaw: driving ? vehicle.angle : playerMotion.angle,
    playerFacingYaw: Math.atan2(facing.x, facing.z),
    roadsterFacingYaw: Math.atan2(roadsterForward.x, roadsterForward.z),
    cameraFollowDistance: Math.hypot(cameraPlayer.x - camera.position.x, cameraPlayer.z - camera.position.z),
    cameraPosition: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
    cameraFov: camera.fov,
    openingActive,
    keyholeScreen: { x: keyholeScreen.x, y: keyholeScreen.y, z: keyholeScreen.z, visible: keyholeScreen.z >= -1 && keyholeScreen.z <= 1 && Math.abs(keyholeScreen.x) <= 1 && Math.abs(keyholeScreen.y) <= 1 },
    vehicleTransition: vehicleTransition ? { toDriving: vehicleTransition.toDriving, progress: vehicleTransition.elapsed / vehicleTransition.duration } : null,
    openingRabbitVisible: openingRabbit.g.visible,
    openingRabbitScreen: {
      x: Number(openingRabbitScreen.x.toFixed(3)), y: Number(openingRabbitScreen.y.toFixed(3)), z: Number(openingRabbitScreen.z.toFixed(3))
    },
    missionRabbitVisible: rabbit.g.visible,
    tossedKeysVisible: tossedKeys.visible,
    onFootVisible: alice.g.visible, seatVisible: driverSeat.visible, seatAliceLoaded,
    cameraYaw: Math.atan2(cameraPlayer.x - camera.position.x, cameraPlayer.z - camera.position.z),
    target: currentTarget(mission),
    objective: currentObjective(mission).objective,
    assets: { ...wonderlandAssetStatus },
    textures: { loaded: wonderlandTextureStatus.loaded, errors: wonderlandTextureStatus.errors },
    regalSigns: regalSigns.status,
    worldAssets: { loaded: worldAssetStatus.loaded, errors: worldAssetStatus.errors },
    districtDressing,
    cardSky: cardSkyWorld?.snapshot() || { loaded: [], errors: [], actors: [], sky: {} },
    renderDiagnostics: {
      gpuWarmup,
      streetInstances:streetBatches.reduce((total,b)=>total+b.mesh.count,0),
      streetCapacity:streetBatches.reduce((total,b)=>total+b.bounds.length,0),
      pixelRatio:renderer.getPixelRatio(),
      drawingBuffer:[renderer.domElement.width,renderer.domElement.height],
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      points: renderer.info.render.points,
      lines: renderer.info.render.lines,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures
    }
  });
};
window.advanceTime = ms => {
  for (let frame = 0; frame < ms / 16.667; frame++) update(1 / 60);
  cullStreets();
  comic.render(scene, camera);
};


