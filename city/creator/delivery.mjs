export function delivery(project){
 let step=0
 return function observe(p,state,now,driving,toast){
  const job=project().settings.delivery
  if(!driving){if(!state.route)step=0;return}
  if(!job||step>1)return
  const objects=project().objects
  if(!objects[job.start]?.visible||!objects[job.end]?.visible)return
  const v=objects[step?job.end:job.start]
  if(Math.hypot(p.x-v.position[0],p.z-v.position[2])>job.radius)return
  if(step++===0)toast('Parcel collected · Deliver to '+objects[job.end].name,4)
  else{state.points+=job.reward;toast('Delivery complete · +'+job.reward,4)}
 }
}
