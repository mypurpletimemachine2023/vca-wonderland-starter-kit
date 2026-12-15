
import {viewport} from './viewport.mjs'
import {authoring} from './creation.mjs'
export function startEditor(ctx){
 const {host,T,scene,camera,renderer,moon,hemisphere,DRIVE}=ctx
 const editing=host.mode==='edit'
 const catalog=new Map(),originals=new Map(),extra=new Map()
 const studio=authoring(ctx,extra,editing)
 const defaults={moon:moon.intensity,ambient:hemisphere.intensity,moonColor:'#'+moon.color.getHexString(),fog:'#'+scene.fog.color.getHexString(),distance:scene.fog.far,near:scene.fog.near,drive:{...DRIVE}}
 const project=()=>host.project
 const snapshot=o=>({position:o.position.toArray(),rotation:o.rotation.toArray().slice(0,3),scale:o.scale.toArray(),visible:o.visible,solid:!!o.userData.solid,breakable:!!o.userData.breakable,...o.isLight?{power:o.intensity,tint:'#'+o.color.getHexString()}:{} })
 const list=()=>Array.from(catalog.values())
 const isolated=new WeakSet()
 function material(i){
   if(i.mesh||!['Barricades','Market','Gardens','Characters','Vehicles','Buildings','Props','Decorations'].includes(i.category))return
   let mesh
   i.object.traverseVisible(o=>{if(!mesh&&o.isMesh&&o.material?.color && (o.material.isMeshStandardMaterial||o.material.isMeshLambertMaterial||o.material.isMeshPhongMaterial))mesh=o})
   if(!mesh)return
   const m=mesh.material
   return {name:mesh.name||m.name||'Surface',tint:'#'+m.color.getHexString(),roughness:m.roughness,metalness:m.metalness}
 }
 function paint(i,p){
   if(!p.surface&&!i.painted)return
   i.object.traverse(o=>{
    if(!o.isMesh||!o.material?.color)return
    if(!isolated.has(o)){
     const copy=o.material.clone()
     o.material=copy;isolated.add(o)
     i.baseMaterials??=new Map()
     i.baseMaterials.set(o,{tint:'#'+copy.color.getHexString(),roughness:copy.roughness,metalness:copy.metalness})
    }
    const settings={...i.baseMaterials.get(o),...p.surface}
    o.material.color.set(settings.tint)
    o.material.metalness=settings.metalness
    o.material.roughness=settings.roughness
   })
   i.painted=!!p.surface
 }
 let controls,last=0,frames=0
 function apply(i,p){
   if(i.extra){
    const o=i.object
    if(p.kind||p.asset)studio.setGeometry(i,p)
    i.kind=p.kind
    i.name=o.name=p.name
    o.position.fromArray(p.position);o.rotation.set(...p.rotation);o.scale.fromArray(p.scale);o.visible=p.visible
   }else{
    i.object.position.fromArray(p.position);i.object.rotation.set(...p.rotation);i.object.scale.fromArray(p.scale);i.object.visible=p.visible
   }
   i.object.userData.solid=!!p.solid;i.object.userData.breakable=!!p.breakable
   if(i.object.isLight && p.tint){i.object.color.set(p.tint);i.object.intensity=p.power}
   paint(i,p)
 }
 function sync(newOnly=false){
   const saved=project().objects
   for(const [id,i] of extra)if(!saved[id]){
    i.object.removeFromParent();if(i.recipe)studio.dispose(i.object);else if(i.painted)i.object.traverse(o=>{if(isolated.has(o))o.material.dispose()});catalog.delete(id);extra.delete(id);ctx.items.splice(ctx.items.indexOf(i),1)
   }
   for(const [id,p] of Object.entries(saved)){
    if(!p.added || extra.has(id))continue
    let o
    if(p.kind||p.asset)o=new T.Group()
    else if(p.added==='lamp')o=new T.PointLight(0xffca85,30,22)
    else {
     const src=catalog.get(p.added)
     if(!src || src.object.isSkinnedMesh || src.mesh)continue
     o=src.object.clone()
    }
    o.name=p.name;o.userData.vcaOwned=true;scene.add(o)
    const item={id,object:o,name:p.name,extra:true,category:o.isLight?'Lights':'Decorations'}
    item.refreshAsset=()=>paint(item,project().objects[id]||{})
    extra.set(id,item);catalog.set(id,item);ctx.items.push(item)
   }
   for(const i of list()){
    if(newOnly&&i.edited)continue
    const p=saved[i.id]||originals.get(i.id)
    if(p && (saved[i.id]||i.edited)){apply(i,p);i.edited=!!saved[i.id]}
   }
   studio.rebuild()
   if(!Object.isFrozen(DRIVE))Object.assign(DRIVE,defaults.drive,project().settings.drive)
   beforeRender()
 }
 function refresh(){
   let changed=false
   for(const i of ctx.items){
    if(catalog.has(i.id))continue
    catalog.set(i.id,i);originals.set(i.id,snapshot(i.object));changed=true
   }
   if(changed){sync(!editing);if(controls)host.refresh()}
 }
 function beforeRender(){
   const settings=project().settings
   if(!editing&&!Object.keys(settings).length)return
   const s={...defaults,...settings}
   moon.intensity=s.moon;hemisphere.intensity=s.ambient
   moon.color.set(s.moonColor);scene.fog.color.set(s.fog)
   if(editing||settings.distance!==undefined)scene.fog.far=s.distance
   scene.fog.near=s.near
 }
 refresh();sync()
 if(editing){
   const style=document.createElement('style')
   style.textContent='body>*:not(#view){display:none!important}#view,canvas{display:block!important;visibility:visible!important;opacity:1!important;filter:none!important;pointer-events:auto!important}'
   document.head.append(style)
   camera.layers.enable(1)
   controls=viewport({T,scene,camera,renderer,list,onSelect:i=>host.select(i?.id),onStart:()=>host.begin(),onChange:()=>host.drag(),onEnd:()=>host.end()})
 }
 addEventListener('keydown',e=>{
   if(editing){
    if(!controls.flying)host.key(e)
    e.stopPropagation()
   }else if(e.code==='Escape'){e.stopImmediatePropagation();host.stop()}
 },!editing)
 const api={snapshotState:ctx.snapshot,list,sync,defaults,controls,snapshot,originals,apply,material,placement:studio.placement,frame(dt,now){


   if(!last)last=now
   if(now-last>=650){
    const r=renderer.info
    host.stats(Math.round(frames*1000/(now-last)),r.render.calls,r.render.triangles,r.memory.textures)
    frames=0;last=now
   }
   frames++
   if(!editing){ctx.play(dt,now);return false}
   controls.update(dt);ctx.draw();beforeRender()
   renderer.render(scene,camera)
   return true
 },beforeRender}
 api.visit=(x,z)=>{
   const marker=new T.Object3D()
   marker.position.set(x,1,z)
   controls.focus({id:'review',object:marker})
 }
 host.ready(api)
 return api
}
