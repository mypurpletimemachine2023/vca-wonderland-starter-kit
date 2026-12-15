// One post-pardon checkpoint. Practice, ending and accessory state are independent.
const memory=new Map()
function read(k){try{return localStorage.getItem('tea1-'+k)??memory.get(k)}catch{return memory.get(k)}}
function write(k,v){memory.set(k,v);try{localStorage.setItem('tea1-'+k,v)}catch{}}
export function checkpoint(){
 try{const p=JSON.parse(read('pardon'));return p?.v===1&&Number.isFinite(p.points)?p:null}catch{return null}
}
export function createTax({T,ui,kingdom,car,roadsterRoot,scene,vehicle:v,queen,toast,refill,change}){
 const s=kingdom.state,cargo=new T.Group(),cart={x:-40.1,z:-38.8}
 car.v.add(cargo);cargo.visible=false
 const cube=new T.BoxGeometry(1,1,1)
 function piece(x,y,z,w,h,d,color){
  const o=new T.Mesh(cube,new T.MeshStandardMaterial({color,roughness:.47,metalness:.25}))
  o.position.set(x,y,z);o.scale.set(w,h,d);cargo.add(o);return o
 }
 for(let i=-1;i<=1;i++){
  piece(i*.57,.86,-1.18,.54,.47,.53,i?'#207576':'#9b1739')
  piece(i*.57,1.11,-1.18,.56,.06,.55,'#ffcf6e')
  piece(i*.57,.86,-1.18,.065,.53,.55,'#ffcc55')
 }
 let variant='',stage='',initial,choiceClean
 const earned=()=>read('paint')==='1'
 const paint=new Map()
 function gild(){
  if(!earned())return
  roadsterRoot.traverse(o=>{
   if(!o.isMesh||!o.material?.isMeshStandardMaterial||paint.has(o))return
   const m=o.material.clone();m.color.set('#ffbf58');m.metalness=.5;m.roughness=.31;m.emissive.set('#512002');m.emissiveIntensity=.55
   paint.set(o,m);o.material=m
  })
 }
 function reset(){stage=variant='';initial=null;cargo.visible=false;s.delivered=false;s.verdict='';s.trouble=false;ui.q('#uRetry').textContent='Retry from Rabbit';gild()}
 function pardon(saved){
  initial=saved||{v:1,points:s.points,clean:s.clean}
  if(!saved)write('pardon',JSON.stringify(initial))
  s.points=initial.points;s.clean=initial.clean;choiceClean=initial.clean
  stage='market';s.passenger=false;s.delivered=true;s.route='royal'
  const guard=kingdom.guard;scene.add(guard);guard.scale.setScalar(1);guard.position.set(queen.x+2,0,queen.z);guard.rotation.y=Math.PI
  change('tax');ui.q('#uRetry').textContent='Replay Tea Tax'
  toast('Checkpoint · Collect the royal steeping fee at Crooked Tea Market',4)
 }
 function objective(){
  if(!stage||s.hunt)return null
  return stage==='market'?{...cart,name:'Crooked Tea Market',task:'Talk to the tea vendor'}:
   {x:queen.x,z:queen.z,name:'Card Tower',task:variant==='cases'?'Deliver 3 tea cases':'Show the stamped receipt'}
 }
 function action(p,driving){
  const t=objective()
  if(!t||v.y>.6||Math.hypot(t.x-p.x,t.z-p.z)>(stage==='market'?7.1:6))return ''
  return stage==='market'?'Tea vendor':driving?'Report':''
 }
 function talk(){
  v.vx=v.vz=0
  if(stage==='market'){
   ui.start('vendor',answer=>{
    variant=answer;stage='return';cargo.visible=variant==='cases'
    toast(cargo.visible?'Three cases loaded · Return to Card Tower':'Stamped receipt collected · Return to Card Tower',3)
   })
  }else ui.start(variant,()=>{
   cargo.visible=false;s.verdict=variant
   if(variant==='cases'){write('paint','1');gild()}
   else{s.trouble=true;refill();write('refill','1')}
   s.clean=s.clean&&choiceClean;change('done');kingdom.finish('royal')
  })
 }
 return {reset,pardon,objective,action,talk,earned,get stage(){return stage},get variant(){return variant},
 snapshot:()=>({stage,variant,paint:earned(),refill:read('refill')==='1',checkpoint:!!initial})}
}
