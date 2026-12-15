// Only distant meshes wait. All road colliders and route triggers are registered at startup.
const order=['teaCart','dragonCastle','candyCaneFence','gingerbreadLighthouse','queenFar','spadeSentinel'];
export function createDistrictQueue(schedule,limit=1){
  const pending=[];
  let released=false,busy=0;
  function next(){
    if(!released||busy>=limit||!pending.length)return;
    busy++;
    const {start,resolve,reject}=pending.shift();
    schedule(async()=>{

      try{resolve(await start())}catch(error){reject(error)}
      finally{busy--;next()}
    });
    if(busy<limit)next();
  }
  return {
    load(key,start){
      const priority=order.indexOf(key);
      if(priority<0)return start();
      return new Promise((resolve,reject)=>{
        pending.push({priority,start,resolve,reject});
        pending.sort((a,b)=>a.priority-b.priority);
        next();
      });
    },
    release(){released=true;next()}
  };
}
// Give the renderer a frame between district uploads even on busy phones.
const queue=createDistrictQueue(task=>{
  // Two in-flight loads overlap network latency and bound decode work. Yield once between
  // models without six fixed 100 ms waits on the critical loading path.
  if(typeof requestIdleCallback==='function') requestIdleCallback(task,{timeout:50});
  else setTimeout(task,16);
},2);
export const districtLoad=queue.load,releaseDistrict=queue.release;
