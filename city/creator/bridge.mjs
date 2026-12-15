// Build-time hooks for the city editor.
export function transform(filename,source){
 const rule=(key,v)=>'(window.parent.vca?.project.settings.rules?.'+key+'??'+v+')'
 if(filename==='player-controller.mjs'){
  for(const [key,v] of Object.entries({walkSpeed:2.45,sprintSpeed:6.65,acceleration:15,deceleration:24,turnRate:12})){
   source=source.replace(key+': '+v+',',key+': '+rule(key,v)+',')
  }
  return source
 }
 if(filename==='ult-damage.mjs')return source.replace('closing>=14','closing>='+rule('smash',14))
 if(filename==='ult-kingdom.mjs')return source.replaceAll('>60','>'+rule('hunt',60)).replace('clock-lastHit>6','clock-lastHit>'+rule('cooldown',6))
 if(filename==='handling.mjs')return source.replace('export const DRIVE = Object.freeze({','export const DRIVE = ({').replace('export const BOOST_VFX_TUNING', 'Object.assign(DRIVE,window.parent.vca?.project.settings.drive);export const BOOST_VFX_TUNING')
 if(filename!=='wonderland-mission01-game.mjs')return source
 source=source.replace('if(story&&z<-57)return roadBase(z);','if(story&&z<-57)return scene.userData.ground?.(x,z,roadBase(z))??roadBase(z);')
 .replace('return hit ? hit.point.y : 0;', 'return scene.userData.ground?.(x,z,hit?.point.y??0)??(hit?.point.y??0);')
 .replaceAll('roadBase(vehicle.z)+vehicle.y','(scene.userData.ground?.(vehicle.x,vehicle.z,roadBase(vehicle.z))??roadBase(vehicle.z))+vehicle.y')
 source=source.replace('distance(alice,t.x,t.z)<4','distance(alice,t.x,t.z)<'+rule('talk',4))
 .replace('distance(vehicle,points.queen.x,points.queen.z)<6','distance(vehicle,points.queen.x,points.queen.z)<'+rule('meet',6))
 const loop='renderer.setAnimationLoop(now => {'
 if(!source.includes(loop))throw Error('Unexpected Wonderland build')
 return source.replace(loop,`
 import {startEditor} from './runtime.mjs'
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
 ${loop}
 if(host && heroAssetsReady && !booting) {
  try{startEditorSession()}catch(e){host.fail(e.message);throw e}
 }
 if(editor){
   const dt=Math.min(.08,(now-previousFrame)/1000);previousFrame=now
   if(editor.frame(dt,now))return
 }
 `).replace('  beauty(dt,time,active(),boostTimer>0&&!paused&&!ui?.busy,story);','  beauty(dt,time,active(),boostTimer>0&&!paused&&!ui?.busy,story);editor?.beforeRender();')
}
