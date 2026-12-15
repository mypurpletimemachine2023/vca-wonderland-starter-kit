export const DAY=105, NIGHT=115;
export const PRACTICE=Object.freeze({
  center:Object.freeze([0,51]),radiusX:23.25,radiusZ:5,halfWidth:3.65,heading:Math.PI/2,
  spawn:Object.freeze([-6.4,52.5]),sleigh:Object.freeze([-4.6,54.78]),
  bounds:Object.freeze({minX:-28,maxX:28,minZ:40,maxZ:60})
});
export function inPracticeYard(x,z){
  const b=PRACTICE.bounds;
  return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
}
export const points={toy:[0,-27],crew:[-25,0],yard:[25,-24],deer:[25,24],battery:[-25,24],plaza:[0,0],spawn:PRACTICE.spawn,sleigh:PRACTICE.sleigh};
export const story=[
  ['Workshop Rush','Deliver the crew and round up a runaway reindeer.'],
  ['Blackout','Restore power to the North Pole.'],
  ['Gingerbread Blockade','Reopen the delivery route.'],
  ['Last Train North','Reconnect the rail line.'],
  ['One Reindeer Short','Find the last missing reindeer.'],
  ['Dress Rehearsal','Run a full sleigh rehearsal under siege.'],
  ['Christmas Eve','Defend the runway, hitch the team, and launch.']
];
export const waves=[
  {at:1, units:['penguin','penguin','penguin','penguin']},
  {at:13, units:['snowman','snowman','penguin','penguin']},
  {at:27, units:['golem','golem','snowman','penguin']},
  {at:46, units:['titan','penguin','snowman']}
];
export const TITAN = Object.freeze({ revealAt: waves.at(-1).at, fallbackDelay: 12, windup: 1.35, radius: 5.35, opening: 4.15, triggerRadius: 7.1, floatSpeed: 7, health: 8 });

export function titanReveal(state, handbrakeHit) {
  if (state.phase !== 'night' || state.reveal || state.t < TITAN.revealAt) return null;
  if (handbrakeHit) return 'crash';
  return state.t >= TITAN.revealAt + TITAN.fallbackDelay ? 'fallback' : null;
}

export function fresh(){
  return {phase:'day',day:1,t:0,gate:72,health:100,crew:0,deer:0,battery:0,nightSaved:0,
    wave:0,titan:false,reveal:null,light:false,boost:false,outcome:null,condition:{Toyworks:72,'Elf Row':100,'Reindeer Railyard':100},roster:[]};
}
export function beginNight(s){
  if(s.phase!=='day')return false;
  s.phase='night'; s.t=0;s.gate=s.crew===2?100:72;s.boost=s.deer===2;s.light=s.battery===2;s.condition.Toyworks=s.gate;
  return true;
}
export function stepClock(s,dt){
  s.t+=dt;
  if(s.phase==='day' && s.t>=DAY) return 'dusk';
  if(s.phase==='night'){
    s.condition.Toyworks=s.gate;
    if(s.health<=0||s.gate<=0||(!s.titan&&s.t>=NIGHT))return 'loss';
    if(s.titan)return 'win';
  }
}
export function finish(s,outcome){s.phase='results';s.outcome=outcome; return s;}
