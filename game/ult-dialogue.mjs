// Paint only the expression in use. The next conversation is decoded
// during the walk so rasterizing a full atlas never delays the first line.
const tiles=new Map();
function prepareFace(n){
 if(!tiles.has(n)){
   const image=new Image();
   image.src='expressions/'+n+'.webp';
   image.decode?.().catch(()=>{});
   tiles.set(n,image);
 }
 return tiles.get(n).src;
}
if(typeof Image!=='undefined')prepareFace(5);
const names=['Alice','Spade Sentinel','White Rabbit','Queen of Hearts','Cheshire'];
export const lines={
 guard:[[5,'Halt! Oh… Alice! Thank goodness. Her Majesty has been asking for you. Follow the lanterns, find the White Rabbit, and please… don’t mention that I was sleeping.','guard0'],[0,'Sleeping? I thought you were guarding the snow.']],
 rabbit:[[10,'Be quiet, Alice! Do you have any idea how difficult it is to get a dragon to sleep after twelve frosted doughnuts?','rabbit0'],[11,'Now listen carefully, Alice. The Queen wasn’t always like this. Once upon a time, Wonderland belonged to everyone.','rabbit1'],[13,'Then she started taxing Christmas. The presents. The peppermint. Even the snow! Yesterday she had three gingerbread men arrested for having too much icing.','rabbit2'],[20,'“Tea for two, tax for three.” That’s what the palace collector told me this morning.'],[2,'And what does that have to do with me?'],[11,'That poor Spade behind you? He let a family escape without paying. The Queen wants him delivered to her castle.','rabbit3'],[12,'Bring him to her, and she’ll give you the Key to the Kingdom. Or… you could take this magnificent little machine and give Her Majesty a very, very expensive Christmas.','rabbit4'],[14,'Here are the keys. Your call, Alice. You can still change your mind until the city loses more than 60%.']],
 pickup:[[6,'Your Majesty? Oh dear. I was rather hoping for a holiday.','guard1'],[1,'Hop in. I’ll do the talking.']],
 queen:[[15,'The missing Spade! Have you brought him here for punishment?'],[3,'I brought him for a pardon. You can keep the key if he goes to jail.'],[16,'Pardoned. And the key is yours, Alice. One little matter remains.'],[15,'The Queen’s Tea Tax! Collect three cases from Crooked Tea Market. My royal steeping fee.']],
 vendor:[
   [20,'Three cases? I paid on Tuesday. The Queen drank the evidence.'],
   [20,'Luckily I kept the receipt. That red heart is her stamp. The lipstick is also hers.'],
   [20,'Take the three cases or take her the stamped receipt. Which will it be?']
 ],
 cases:[[16,'One, two, three! At last, a respectable breakfast.'],[15,'I dub you Deputy of Steep Affairs. Gild that roadster at my expense!']],
 receipt:[[18,'PAID? Who gave that woman permission to keep paperwork?'],[17,'Mark Alice a troublemaker in every ledger in the city!'],[20,'Tea Vendor here, over the radio. Free refill, Alice. I kept a copy of that one too.']],
 attack:[[17,'My beautiful kingdom…'],[18,'ENOUGH! Cheshire! Eat that dreadful little girl!'],[9,'Run, little crumb. I like a chase.'],[4,'Dodge his bite! If I smash the last buildings, the spell will break.']]
};
function createPanel(){
 const root=document.createElement('div');
 root.id='ult';root.innerHTML=`
 <div id="uStatus" hidden></div><button id="uRoute" hidden></button><div id="uWarn" hidden></div>
 <section id="uTalk" role="dialog" hidden><div class="uPage"><div class="uFace"></div><div class="uBody"><b></b><p></p><div class="uButtons"><button id="uSkip">Skip</button><button id="uNext">Next ▸</button></div></div></div></section>
 <div id="uEnd" hidden><div><div id="uEmblem"></div><h2></h2><p></p><button id="uRetry">Retry from Rabbit</button><button id="uReset">Restart story</button><button id="uHome">Menu</button><a href="https://vibecodearcade.com/" target="_top">Return to arcade</a></div></div>`;
 return root;
}
const choiceLabels=['♛ Serve the Queen','♠ Cause trouble'];
const forks={
 rabbit:{labels:choiceLabels,answers:['royal','outlaw']},
 vendor:{labels:['Enforce it','Call her bluff'],answers:['cases','receipt']}
};
// Exercise the same CSS, glyphs and portrait compositing as the real fork.
// This panel is inert and detached before Play becomes available. It never
// creates a camera, audio player, input handler or story state.
export async function primeConversation(){
 const panel=createPanel();
 panel.inert=true;
 panel.setAttribute('aria-hidden','true');
 panel.style.opacity='.01';
 const find=selector=>panel.querySelector(selector);
 const box=find('#uTalk'),pic=find('.uFace');
 box.hidden=false;
 const [id,line]=lines.rabbit.at(-1);
 pic.style.backgroundImage='url("'+prepareFace(id)+'")';
 pic.style.backgroundSize='100% 100%';
 pic.style.backgroundPosition='center';
 find('.uBody b').textContent=names[2];
 find('.uBody p').textContent=line;
 find('#uSkip').textContent=choiceLabels[0];
 find('#uNext').textContent=choiceLabels[1];
 document.body.append(panel);
 try{
   await new Promise(requestAnimationFrame);
   await new Promise(requestAnimationFrame);
 }finally{panel.remove()}
}
export function dialogue({T,camera,actors,clear,duck,muted,still}){
 const root=createPanel();
 document.body.append(root);
 const q=s=>root.querySelector(s),box=q('#uTalk'),pic=q('.uFace'),body=q('.uBody p'),next=q('#uNext'),skip=q('#uSkip'),end=q('#uEnd');
 for(const n of [0,6,10,11,12,13,14,20,15])prepareFace(n);
 // Prepare the media pipeline while Alice walks. Never start playback here.
 const voicePath=file=>globalThis.__ULT?.['ult-voice/'+file+'.mp3']||'ult-voice/'+file+'.mp3';
 const voice=new Audio();voice.preload='auto';
 voice.src=voicePath('guard0');
 const rabbitVoice=new Audio();rabbitVoice.preload='auto';
 rabbitVoice.src=voicePath('rabbit0');
 let currentVoice=voice;
 let mode='',i=0,age=0,full='',done,choice=false,lastPad=false,gamepadRight=false;
 const old=new T.Quaternion(),origin=new T.Vector3(),orientation=new T.Quaternion(),dest=new T.Vector3(),focus=new T.Vector3();
 function face(el,n){
   el.style.backgroundImage='url("'+prepareFace(n)+'")';
   el.style.backgroundSize='100% 100%';
   el.style.backgroundPosition='center';
 }
 function woodlandPair(){
   const a=actors(0).getWorldPosition(new T.Vector3());
   const b=actors(mode==='rabbit'?11:5).getWorldPosition(new T.Vector3());
   const dx=b.x-a.x,dz=b.z-a.z,span=Math.max(.1,Math.hypot(dx,dz));
   const tan=Math.tan(camera.fov*Math.PI/360);
   const distance=Math.max(2.9,1.74/tan,(span*.5+.94)/(tan*camera.aspect*.88));
   focus.lerpVectors(a,b,.5);
   focus.y+=innerHeight<500?.68:1.16;
   // Keep the same side of the conversation across speakers. Check both
   // sightlines against the lantern posts and Mossbelly before choosing.
   let best=Infinity;
   for(const side of [-1,1])for(const offset of [0,-.24,.24,-.48,.48]){
     const angle=Math.atan2(dz,-dx)+offset;
     const x=focus.x+side*Math.sin(angle)*distance,z=focus.z+side*Math.cos(angle)*distance;
     let cost=Math.abs(offset)*4+Math.abs(x)*.16+(x>focus.x?1:0);
     for(const p of [a,b]){
       const vx=x-p.x,vz=z-p.z;
       function avoid(cx,cz,r){
         const f=Math.max(0,Math.min(1,((cx-p.x)*vx+(cz-p.z)*vz)/(vx*vx+vz*vz)));
         cost+=Math.max(0,r-Math.hypot(p.x+vx*f-cx,p.z+vz*f-cz))*50;
       }
       if(mode==='rabbit')avoid(8,-294,4);
       else for(const sx of [-3.45,3.45])for(const sz of [-355,-345,-335])avoid(sx,sz,.94);
     }
     if(cost<best){best=cost;dest.set(x,focus.y+1.08,z)}
   }
 }
 let framing='';
 function show(){
   const [n,text,file]=lines[mode][i];
   const nextLine=lines[mode][i+1];if(nextLine)prepareFace(nextLine[0]);
   age=0;full=text;face(pic,n);
   const heading=q('.uBody b');
   heading.textContent=n===20?(mode==='rabbit'?'Tea Vendor  ·  Rabbit’s story':'Tea Vendor'):names[n===9||n===19?4:Math.floor(n/5)];
   if(mode==='vendor'&&i>0){
     const stamp=document.createElement('span');
     stamp.textContent='♥ PAID';
     stamp.style.cssText='display:inline-block;margin-left:.8em;padding:.1em .45em;color:#a20e2b;background:#ffefc6;border:3px double #a20e2b;transform:rotate(-6deg);font-size:.85em;text-shadow:none';
     heading.append(stamp);
   }
   choice=!!forks[mode]&&i===lines[mode].length-1;
   body.textContent=choice?full:'';
   skip.textContent=choice?forks[mode].labels[0]:'Skip';
   next.textContent=choice?forks[mode].labels[1]:'Next ▸';
   currentVoice.pause();
   if(file){
     currentVoice=file==='rabbit0'?rabbitVoice:voice;
     currentVoice.muted=muted();
     const src=voicePath(file);
     if(currentVoice.getAttribute('src')!==src)currentVoice.src=src;
     else currentVoice.currentTime=0;
     const hare=file.startsWith('rabbit');
     currentVoice.preservesPitch=!hare;
     currentVoice.webkitPreservesPitch=!hare;
     currentVoice.playbackRate=1;
     currentVoice.play().catch(()=>{});
   }
   if(['rabbit','pickup'].includes(mode)){
     woodlandPair();framing=innerWidth+'x'+innerHeight;return;
   }
   framing='';
   const vendor=mode==='vendor';
   const actor=actors(n===20&&!vendor?(mode==='rabbit'?11:15):n);
   actor.updateWorldMatrix(true,false);
   actor.getWorldPosition(focus);
   const height=n<5?1.66:n<9?1.78:n<15||n===20?1.91:2.35;
   focus.y+=height;
   const angle=n<5||vendor?actor.rotation.y: n>=15&&mode!=='rabbit'?actor.rotation.y+Math.PI:Math.PI+.22;
   dest.copy(focus);dest.y+=.27;dest.x+=Math.sin(angle)*3.15;dest.z+=Math.cos(angle)*3.15;
   focus.y-=innerHeight<500?.64:.42;
 }
 function close(answer){
   const cb=done;stop();cb(answer);
 }
 function stop(){
   if(mode){camera.position.copy(origin);camera.quaternion.copy(orientation)}
   mode='';box.hidden=true;end.hidden=true;delete end.dataset.result;currentVoice.pause();duck(false);clear();document.getElementById('hud').inert=false;document.body.classList.remove('uBusy');
 }
 function advance(right){
   if(!mode)return;
   if(choice)return close(forks[mode].answers[Number(right)]);
   if(!right){if(forks[mode]){i=lines[mode].length-1;show()}else close();return}
   if(body.textContent!==full){age=99;body.textContent=full;return}
   if(++i>=lines[mode].length)close();else show();
 }
 next.onclick=()=>advance(true);skip.onclick=()=>advance(false);
 addEventListener('keydown',e=>{
   if(!mode&&end.hidden)return;
   e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
   if(!mode){if(e.code==='Enter')q('#uRetry').click();return}
   if(['Digit1','Escape','ArrowLeft'].includes(e.code))advance(false);
   if(['Digit2','ArrowRight','Space','Enter','KeyE'].includes(e.code))advance(true);
 },true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)currentVoice.pause();else if(mode&&lines[mode][i][2]&&!currentVoice.ended)currentVoice.play().catch(()=>{})});
 return {q,stop,get mode(){return mode},get index(){return i},get speaker(){return mode?lines[mode][i]?.[0]:null},get busy(){return !!mode||!end.hidden},
 start(id,cb){
   clear();duck(true);mode=id;i=0;done=cb;box.hidden=false;document.getElementById('hud').inert=true;document.body.classList.add('uBusy');
   origin.copy(camera.position);orientation.copy(camera.quaternion);show();
 },
 tick(dt){
   if(!mode)return;
   if(currentVoice.muted!==muted())currentVoice.muted=muted();age+=dt;
   const duration=currentVoice.duration,spoken=lines[mode][i][2]&&!currentVoice.paused&&duration>0;
   const text=choice||age>=99?full:full.slice(0,spoken?Math.max(body.textContent.length,Math.ceil(full.length*(currentVoice.currentTime+.55)/duration)):Math.floor(age*53));if(body.textContent!==text)body.textContent=text;
   const b=navigator.getGamepads?.()[0]?.buttons;
   const a=!!b?.[0]?.pressed,x=!!b?.[1]?.pressed;
   if((a&&!lastPad)||(x&&!gamepadRight))advance(a);
   lastPad=a;gamepadRight=x;if(!mode)return;
   if(framing&&framing!==innerWidth+'x'+innerHeight){framing=innerWidth+'x'+innerHeight;woodlandPair()}
   const f=still?1:1-Math.exp(-dt*7);
   camera.position.lerp(dest,f);
   old.copy(camera.quaternion);camera.lookAt(focus);camera.quaternion.slerp(old,1-f);
 },
  finish(id,score,best,clean,verdict,practice){
   clear();document.getElementById('hud').inert=true;document.body.classList.add('uBusy');end.hidden=false;
   q('#uEmblem').textContent=id==='escape'?'♛':id==='royal'?'⚿':id==='free'?'♛':'';
   q('#uEmblem').style.backgroundImage='';
   if(id==='eaten')face(q('#uEmblem'),19);
   end.dataset.result=id;
   if((id==='royal'&&verdict)||id==='free'){
    try{localStorage.setItem('wh-chaos-unlocked','yes')}catch{}
    document.getElementById('chaos').disabled=false
    document.getElementById('chaos').textContent='Chaos · Jail Lane'
    q('#uEnd h2').title='Chaos Lane unlocked'
   }
   const result=id==='royal'&&verdict||id;
   q('#uEnd h2').textContent={escape:'Jail Lane Escape',cases:'Deputy of Steep Affairs',receipt:'Troublemaker',royal:'Key to the Kingdom',free:'Wonderland Unchained',eaten:'Dinner Time'}[result];
   const reward={escape:'3 / 3 smashed · Cheshire pursuit escaped',cases:'Royal paint unlocked',receipt:'Free refill from the Tea Vendor',royal:'Next chapter coming soon',free:'The crown falls. Wonderland is free.',eaten:'Cheshire had the last laugh.'}[result];
   q('#uEnd p').textContent=reward+(((id==='royal'&&verdict)||id==='free')?' · Chaos Lane unlocked':'')+(id==='royal'&&clean?'  ·  Royal Chauffeur +500':'')+'  ·  '+score+' points'+(practice?'  ·  Practice only':'  ·  Best '+best);
 }
 };
}

