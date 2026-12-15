import {build,sampleGround,sculpt} from './geometry.mjs'
function dispose(root){
 const free=new Set()
 root.traverse(o=>{
  if(o.geometry)free.add(o.geometry)
  if(o.isInstancedMesh)o.dispose()
  for(const m of [o.material].flat().filter(Boolean)){
   free.add(m)
   for(const v of Object.values(m))if(v?.isTexture)free.add(v)
  }
 })
 free.forEach(r=>r.dispose())
 root.clear()
}
export function authoring(ctx,extra,editing){
 const {host,T,camera,renderer,scene}=ctx
 const point=new T.Vector3(),ray=new T.Raycaster(),mouse=new T.Vector2()
 const canvas=renderer.domElement
 const shapes=new Map()
 function setGeometry(i,p){
  const key=JSON.stringify([p.kind,p.params,p.asset?.id])
  if(i.recipe===key)return
  i.recipe=key
  const o=i.object
  if(p.kind){
   dispose(o)
   const shape=build(T,p.kind,p.params)
   o.add(shape);o.userData.solids=shape.userData.solids
   i.painted=false;i.baseMaterials?.clear()
  }else if(p.asset){
   import('./assets.mjs').then(m=>m.loadAsset(T,p.asset)).then(group=>{
    if(i.recipe!==key||!o.parent)return dispose(group)
    dispose(o);o.add(group);i.baseMaterials?.clear()
    const bounds=new T.Box3().setFromObject(group),size=bounds.getSize(new T.Vector3())
    o.userData.solids=[{x:0,z:0,radius:Math.max(.1,Math.max(size.x,size.z)*.45),height:size.y}]
    i.refreshAsset?.()
    if(editing)host.loaded(i.id)
    else rebuild()
   }).catch(e=>host.message('Import failed · '+e.message))
  }
 }
 function rebuild(){
  if(editing)return
  shapes.clear()
  const solids=[]
  for(const [id,i] of extra){
   const o=i.object,p=host.project.objects[id]
   if(!p||!o.visible)continue
   o.updateMatrixWorld(true)
   if(['terrain','road'].includes(p.kind))shapes.set(id,{p,o,inverse:o.matrixWorld.clone().invert()})
   if(!p.solid)continue
   for(const s of o.userData.solids||[]){
    point.set(s.x,0,s.z).applyMatrix4(o.matrixWorld)
    solids.push({x:point.x,z:point.z,radius:s.radius*Math.max(o.scale.x,o.scale.z),height:o.position.y+s.height*o.scale.y,vcaSolid:true})
   }
  }
  for(const a of [ctx.blockers,ctx.footBlockers]){
   for(let j=a.length-1;j>=0;j--)if(a[j].vcaSolid)a.splice(j,1)
   a.push(...solids)
  }
 }
 scene.userData.ground=(x,z,base)=>{
  let h=base
  for(const {o,p,inverse} of shapes.values()){
   point.set(x,0,z).applyMatrix4(inverse)
   const y=sampleGround(p.kind,p.params,point.x,point.z)
   if(y!==null)h=Math.max(h,o.position.y+o.scale.y*y)
  }
  return h
 }
 // Brush strokes use a stable root and a single history entry.
 let painting=null,previous=null
 function dab(e){
  const obj=extra.get(painting)?.object
  if(!obj)return
  const r=canvas.getBoundingClientRect()
  mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
  ray.setFromCamera(mouse,camera)
  const hit=ray.intersectObject(obj.getObjectByName('Brush surface')||obj,true)[0]
  if(!hit)return
  const v=obj.worldToLocal(hit.point),b=host.brush
  if(previous&&Math.hypot(v.x-previous.x,v.z-previous.z)<b.radius*.2)return
  previous=v
  const p=host.project.objects[painting]
  p.params=sculpt(p.params,v.x,v.z,b.mode,b.radius,b.strength)
  setGeometry(extra.get(painting),p)
 }
 if(editing){
  const listen=(type,fn)=>window.addEventListener(type,fn,true)
  const ring=new T.Mesh(new T.RingGeometry(.966,1,64),new T.MeshBasicMaterial({color:0x66dfff,transparent:true,opacity:.94,side:T.DoubleSide,depthTest:false,depthWrite:false}))
  const hideRing=()=>{ring.visible=false}
  window.addEventListener('blur',hideRing)
  ring.rotation.x=-Math.PI/2;ring.visible=false;ring.renderOrder=910;ring.userData.vcaEditor=true;scene.add(ring)
  listen('pointermove',e=>{
   ring.visible=false
   const b=host.brush,o=extra.get(b?.id)?.object
   if(!b||!o||e.target!==canvas)return
   const r=canvas.getBoundingClientRect()
   mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
   ray.setFromCamera(mouse,camera)
   const hit=ray.intersectObject(o.getObjectByName('Brush surface')||o,true)[0]
   if(hit){ring.position.copy(hit.point);ring.scale.set(b.radius*o.scale.x,b.radius*o.scale.z,1);ring.visible=true}
  })
  canvas.addEventListener('pointerleave',()=>ring.visible=false)
  listen('pointerdown',e=>{
   const b=host.brush
   if(e.target!==canvas||e.button!==0||!b||!extra.has(b.id)||e.altKey)return
   e.stopImmediatePropagation();e.preventDefault();painting=b.id;previous=null;host.begin()
   canvas.setPointerCapture(e.pointerId);dab(e)
  })
  listen('pointermove',e=>{if(painting){e.stopImmediatePropagation();dab(e)}})
  const done=()=>{if(painting){painting=null;host.end()}}
  for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])listen(ev,done)
 }
 function placement(){
  camera.getWorldDirection(point)
  const d=point.y<-.04?Math.min(50,-camera.position.y/point.y):10
  point.multiplyScalar(Math.max(2,d)).add(camera.position)
  return [Math.round(point.x),0,Math.round(point.z)]
 }
 return {rebuild,setGeometry,placement,dispose}
}
