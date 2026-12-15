import {aliceClips} from './alice-clips.mjs';
// Both forward cycles reach left contact at ~30% phase.
// Ground displacement belongs exclusively to player-controller.
export const GAIT = Object.freeze({
  start:.16,stop:.20,up:.22,down:.18,reverse:.14,
  walkStride:1.84,runStride:3.84,walkCap:2.45,runThreshold:5.25
});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const damp=(v,target,dt,seconds)=>v+(target-v)*(1-Math.exp(-3.5*dt/seconds));

// Compose a relaxed pose from Alice's own two planted mid-stance samples.
// Keep each sole planted and animate chest and head independently of the legs.
function makeIdle(T,source,reduced){
  const times=[0,1,2,3,4];
  const tracks=source.tracks.map(track=>{
    const sample=track.createInterpolant();
    const left=/Left/.test(track.name);
    const phase=left ? .50 : 0;
    const v=Array.from(sample.evaluate(source.duration*phase));
    const values=[];
    for(const t of times){
      if(track.name.endsWith('.quaternion')){
        const q=new T.Quaternion().fromArray(v);
        // A small outward pitch opens the stance between Alice's boots.
        if(/LeftUpLeg/.test(track.name)) q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.063));
        const breath=reduced?0:Math.sin(t*Math.PI*.5);
        if(/Spine2/.test(track.name)) q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.018*breath));
        if(/Head/.test(track.name)) q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.045*breath));
        values.push(...q.normalize().toArray());
      }else values.push(...v);
    }
    return new track.constructor(track.name,times,values);
  });
  return new T.AnimationClip('Alice • grounded rest',4,tracks);
}

export function createWinterMotion({T,mixer,actions,reducedMotion=false,legacyClips=false}){
  const source=actions.walk||actions.run;
  const pack=!legacyClips&&new URLSearchParams(globalThis.location?.search).get('aliceClips')!=='legacy'&&aliceClips(T,source.getClip());
  const bind=key=>mixer.clipAction(pack[key]).setEffectiveWeight(0).setEffectiveTimeScale(0).play();
  const walk=pack?bind('walk'):source,run=pack?bind('run'):actions.run||walk;
  const idle=mixer.clipAction(pack?pack.idle:makeIdle(T,walk.getClip(),reducedMotion)).play();
  const sides=pack?['leftWalk','rightWalk','leftRun','rightRun','leftTurn','rightTurn'].map(bind):[];
  // Keep gestures additive and local. Never write offsets over the previous pose.
  function gesture(name,rotations){
    const tracks=[];
    for(const [suffix,x,y,z] of rotations){
      const track=walk.getClip().tracks.find(t=>t.name.endsWith(suffix+'.quaternion'));
      if(!track)continue;
      const q=new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
      tracks.push(new T.QuaternionKeyframeTrack(track.name,[0],q.toArray()));
    }
    const clip=new T.AnimationClip(name,1,tracks,T.AdditiveAnimationBlendMode);
    return mixer.clipAction(clip).play().setEffectiveWeight(0);
  }
  const board=gesture('Alice • boarding',[['Spine2',.1,0,0],['LeftArm',0,0,.1]]);
  const talk=gesture('Alice • gesture',[['Head',.035,0,0],['RightArm',-.12,0,.08]]);
  const walkDuration=walk.getClip().duration,runDuration=run.getClip().duration;
  let phase=0,travel=0,fast=0,state='idle',hidden=false;
  let side=0,turn=0,pivot=0,previousAngle;
  function apply(dt){
    walk.time=phase*walkDuration;
    run.time=phase*runDuration;
    const forward=travel*(1-Math.abs(side))*(1-Math.abs(turn));
    walk.setEffectiveWeight(forward*(1-fast));
    if(run!==walk)run.setEffectiveWeight(forward*fast);
    idle.setEffectiveWeight((1-travel)*(1-Math.abs(turn)));
    for(let i=0;i<sides.length;i++){
      const action=sides[i];
      action.time=(i>=4?pivot:phase)*action.getClip().duration;
      const direction=i%2===0?1:-1;
      const value=i>=4?turn:side*travel*(1-Math.abs(turn))*(i>=2?fast:1-fast);
      action.setEffectiveWeight(Math.max(0,direction*value));
    }
    mixer.update(dt);
  }
  function reset(){
    phase=travel=fast=idle.time=0;
    side=turn=pivot=0;
    previousAngle=undefined;
    state='idle';
    board.setEffectiveWeight(0);
    talk.setEffectiveWeight(0);
    for(const action of [walk,run])action.stopFading().setEffectiveTimeScale(0).play();
    apply(0);
  }
  reset();
  return {
    reset,
    update(dt,motion,{driving=false,transition=null,progress=0,interactionPose=null}={}){
      motion.hasStrafes=!!pack;
      if(driving){
        if(!hidden)reset();
        hidden=true;
        return;
      }
      hidden=false;
      const speed=transition?0:motion.speed;
      const reversing=!transition&&motion.reversing;
      const moving=speed>(travel>.1 ? .09 : .22);
      const target=run===walk?0:clamp((speed-GAIT.walkCap)/(GAIT.runThreshold-GAIT.walkCap),0,1);
      fast=damp(fast,target,dt,target>fast?GAIT.up:GAIT.down);
      // On a reversal brake through a planted pose instead of running backwards.
      const weight=moving?clamp(speed/1.25,0,1):0;
      travel=damp(travel,reversing?0:weight,dt,reversing?GAIT.reverse:moving?GAIT.start:GAIT.stop);
      if(travel<.001&&!moving)travel=0;
      if(!travel)phase=0;
      const along=Math.max(0,motion.localForward??speed);
      const lateral=motion.localSide||0;
      const delta=(motion.angle??0)-(previousAngle??motion.angle??0);
      previousAngle=motion.angle;
      if(pack){
        side=damp(side,moving&&!reversing&&Math.abs(lateral)>.35*speed?
          clamp(-lateral/speed,-1,1):0,dt,.12);
        const turning=!transition&&Math.abs(delta)>.001&&(reversing||speed<1.8);
        if(turning&&Math.abs(turn)<.02)pivot=0;
        if(turning)pivot=Math.min(.999,pivot+Math.abs(delta)/Math.PI);
        turn=damp(turn,turning?Math.sign(delta)*.68:0,dt,turning ? .11 : .16);
      }
      const distance=transition?0:Math.hypot(along,lateral)*dt;
      const stride=pack?1.68+1.21*fast:GAIT.walkStride+(GAIT.runStride-GAIT.walkStride)*fast;
      phase=(phase+distance/(stride+(1.88+.66*fast-stride)*Math.abs(side)))%1;
      state=transition?'idle':reversing?'reverse':!moving?(travel>.03?'stop':'idle'):
        motion.animation==='stop'?'stop':fast>.5?'run':'walk';
      board.setEffectiveWeight(transition&&!reducedMotion?Math.sin(Math.PI*progress):0);
      talk.setEffectiveWeight(interactionPose&&!reducedMotion?
        Math.sin(Math.PI*clamp(interactionPose.elapsed/interactionPose.duration,0,1)):0);
      apply(dt);
    },
    snapshot:()=>({state,phase,idle:idle.weight,walk:walk.weight,run:run===walk?0:run.weight,
      side:sides.slice(0,4).reduce((v,a)=>v+a.weight,0),turn:Math.abs(turn),
      source:pack?'Mixamo • Female Locomotion Pack':'Alice GLB'})
  };
}
