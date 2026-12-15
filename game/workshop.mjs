// Visitor workspace. Only approved recipes can be instantiated. All state is
// local to this scene and discarded on reload, including the undo stack.
import {build,definitions,sculpt} from './geometry.mjs'

export function createWorkshop({T,scene,camera,vehicle,car,blockers=[]}){
 const area=new T.Group(),box=new T.Box3(),helper=new T.Box3Helper(box,0xffd064)
 area.name='Tea Market · visitor props';scene.add(area,helper)
 const keyLight=scene.children.find(o=>o.isDirectionalLight),baseLight=keyLight?.intensity||1
 const sky=scene.children.find(o=>o.isHemisphereLight),baseSky=sky?.intensity||1
 const light=new T.PointLight(0xffbe76,90,16);scene.add(light)
 const root=document.createElement('div');root.id='vca-work'
 const css=document.createElement('style')
 css.textContent=`
 body.vca-build>*:not(#view):not(#vca-work){display:none!important}
 #vca-work{position:fixed;inset:0;z-index:99999;pointer-events:none;font:13px system-ui;color:#f8e4b9;--brass:#cd9a49;--red:#74172b}
 #vca-work *{box-sizing:border-box}
 #vca-work .desk{position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:grab}
 #vca-work section,#vca-work .back{pointer-events:auto;border:1px solid var(--brass);border-radius:4px;background:linear-gradient(105deg,#31131afa,#120d12fa);box-shadow:0 4px 16px #0006,inset 0 0 0 3px #120d12,inset 0 0 0 4px #765029;padding:11px}
 #vca-work button{display:inline-flex;align-items:center;justify-content:center;position:static;pointer-events:auto;background:#25191b;color:#ffe8b7;cursor:pointer;padding:8px;border:1px solid #986334;border-radius:3px;font:600 12px system-ui;min-height:34px;min-width:32px;letter-spacing:.1px;box-shadow:none;text-transform:none}
 #vca-work button:disabled{opacity:.45}
 #vca-work button:hover,#vca-work .on{background:var(--red);border-color:#ffc968}
 #vca-work .play{color:#291413;background:linear-gradient(#ffdf8f,#dfa453);padding:9px 19px}
 #vca-work .bar{position:absolute;left:10px;right:10px;top:max(9px,env(safe-area-inset-top));display:flex;align-items:center;gap:6px;flex-wrap:wrap}
 #vca-work b{font:700 16px Georgia;color:#ffdb89;letter-spacing:1.3px;margin-right:auto}
 #vca-work .panel{position:absolute;left:10px;top:82px;width:212px;max-height:calc(100% - 144px);overflow:auto;touch-action:pan-y;scrollbar-width:thin}
 #vca-work .grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}
 #vca-work .wide{width:100%;margin-top:5px}
 #vca-work h4{font:700 13px Georgia;letter-spacing:1px;text-transform:uppercase;color:#edc477;margin:13px 0 7px}
 #vca-work p{font:12px/1.4 system-ui;margin:6px 0}
 #vca-work label{display:grid;grid-template-columns:75px 1fr;align-items:center;margin-top:5px}
 #vca-work input{width:100%;accent-color:#edbd61}
 #vca-work .note{position:absolute;bottom:max(8px,env(safe-area-inset-bottom));left:10px;right:10px;display:flex;gap:6px;align-items:center;padding:6px 10px}
 #vca-work .note span{flex:1;text-align:center}
 #vca-work .back{position:absolute;left:50%;top:max(9px,env(safe-area-inset-top));transform:translateX(-50%);font-size:12px;padding:7px 13px;white-space:nowrap}
 #vca-work [hidden]{display:none!important}
 @media(max-width:790px),(max-height:500px){
 #vca-work .bar{left:3px;right:3px;gap:3px;padding:7px}
 #vca-work b{font-size:12px;letter-spacing:0}
 #vca-work button{padding:6px;font-size:11px}
 #vca-work .play{padding:6px 9px}
 #vca-work .panel{top:66px;max-height:calc(100% - 132px);left:4px;width:177px}
 #vca-work .note{font-size:10px;left:3px;right:3px}
 }
 @media(max-width:560px){#vca-work b{display:none}#vca-work .bar{justify-content:space-evenly}#vca-work .note span{line-height:1.15}}
 `
 document.head.append(css);document.body.append(root)
 const add=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e}
 const button=(parent,text,fn,cls='')=>{const e=add(parent,'button',text,cls);e.type='button';e.onclick=fn;return e}
 const desk=add(root,'div','','desk'),bar=add(desk,'section','','bar'),panel=add(desk,'section','','panel'),bottom=add(desk,'section','','note')
 const back=button(root,'◆ Edit city',()=>switchTo(true),'back')
 add(bar,'b','◆ VCA GAME ENGINE')
 button(bar,'Tools',()=>panel.hidden=!panel.hidden)
 const undo=button(bar,'↶ Undo',()=>{if(history.length){data=history.pop();selection=data.items.length-1;rebuild()}})
 button(bar,'Reset',()=>{save();data=initial();selection=0;home();rebuild()})
 button(bar,'Menu',()=>location.reload())
 button(bar,'▶ Play',()=>switchTo(false),'play')
 const panBtn=button(bottom,'Pan',()=>{pan=!pan;panBtn.classList.toggle('on',pan)})
 const message=add(bottom,'span')
 button(bottom,'−',()=>zoom(1.18));button(bottom,'+',()=>zoom(.84));button(bottom,'Home',home)
 const limit=(v,l,h)=>Math.max(l,Math.min(h,v))
 const history=[],center=new T.Vector3(-35,1,-44),cursor=new T.Vector2(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
 let editing=true,selection=0,pan=false,brush='',drag=null,distance=19,yaw=.27,tilt=.67
 const recipe=(kind,x,z)=>({kind,x,z,yaw:0,size:1,params:{...definitions[kind].defaults}})
 const initial=()=>({items:[recipe('arch',-35,-41)],color:'#ffbe76',fill:1})
 let data=initial()
 function save(){
  history.push(structuredClone(data));if(history.length>32)history.shift()
  undo.disabled=false
 }
 function home(){center.set(-35,1,-44);distance=19;yaw=.27;tilt=.67}
 function zoom(n){distance=limit(distance*n,6,48)}
 function draw(){
  if(!editing)return
  const d=distance*Math.cos(tilt)
  camera.position.set(center.x+Math.sin(yaw)*d,center.y+distance*Math.sin(tilt),center.z-Math.cos(yaw)*d)
  camera.lookAt(center);camera.updateMatrixWorld()
  helper.visible=!!area.children[selection]
  if(helper.visible)box.setFromObject(area.children[selection])
 }
 function clear(){
  const free=new Set()
  area.traverse(o=>{
   if(o.isInstancedMesh)o.dispose()
   if(o.geometry)free.add(o.geometry)
   if(o.material)for(const m of [o.material].flat())free.add(m)
  })
  area.clear();free.forEach(v=>v.dispose())
 }
 function place(i){
  const o=area.children[i],a=data.items[i]
  o.position.set(a.x,0,a.z);o.rotation.y=a.yaw;o.scale.setScalar(a.size)
  o.updateMatrixWorld(true)
 }
 function lights(){
  light.position.set(-35,5,-43);light.color.set(data.color)
  if(keyLight)keyLight.intensity=baseLight*data.fill
  if(sky)sky.intensity=baseSky*data.fill
 }
 function rebuild(){
  clear()
  for(const [i,a] of data.items.entries()){
   const o=build(T,a.kind,a.params)
   o.userData.slot=i;area.add(o);place(i)
  }
  lights();inspect()
 }
 function addItem(kind,copy){
  if(data.items.length>=14){message.textContent='14 props maximum • remove one to continue';return}
  save()
  const a=copy?structuredClone(copy):recipe(kind,center.x,center.z)
  if(copy)a.x=limit(a.x+2,-47,-23)
  if(kind==='terrain')a.params.size=12
  data.items.push(a);selection=data.items.length-1;rebuild()
 }
 function slider(name,min,max,value,fn,step=.05){
  const label=add(panel,'label',name),input=add(label,'input')
  Object.assign(input,{type:'range',min,max,step,value})
  let changed=false
  input.oninput=()=>{if(!changed){save();changed=true}fn(+input.value)}
  input.onchange=()=>changed=false
 }
 function inspect(){
  panel.replaceChildren();brush='';undo.disabled=!history.length
  message.textContent='Drag a prop to move • Drag empty space to orbit • Temporary edits'
  add(panel,'h4','Build • '+data.items.length+'/14')
  const grid=add(panel,'div','','grid')
  for(const [k,label] of Object.entries({arch:'Arch',box:'Box',cylinder:'Column',pine:'Fir',shop:'Shop',terrain:'Snow'}))button(grid,label,()=>addItem(k))
  button(panel,'Generate market',()=>{
   save()
   data.items=[recipe('arch',-35,-42)]
   for(const s of [-1,1]){
    const shop=recipe('shop',-35+6*s,-44);shop.size=.65;shop.yaw=-s*Math.PI/2;data.items.push(shop)
    for(const z of [-48,-40])data.items.push(recipe('pine',-35+5*s,z))
   }
   selection=0;rebuild()
  },'wide')
  const a=data.items[selection]
  if(a){
   add(panel,'h4',definitions[a.kind].name)
   if(a.kind==='terrain'){
    const brushes=add(panel,'div','','grid')
    for(const mode of ['raise','lower','smooth','move'])button(brushes,mode,()=>{
     brush=mode==='move'?'':mode
     for(const el of brushes.children)el.classList.toggle('on',el.textContent===mode)
    })
   }
   slider('Rotate',-3.15,3.15,a.yaw,v=>{a.yaw=v;place(selection)})
   slider('Scale',.3,1.7,a.size,v=>{a.size=v;place(selection)})
   const ops=add(panel,'div','','grid')
   button(ops,'Duplicate',()=>addItem(a.kind,a))
   button(ops,'Remove',()=>{save();data.items.splice(selection,1);selection=data.items.length-1;rebuild()})
  }
  add(panel,'h4','Lighting')
  slider('Sky fill',.35,2,data.fill,v=>{data.fill=v;lights()})
  const swatch=add(add(panel,'label','Lamp'),'input')
  swatch.type='color';swatch.value=data.color
  swatch.onchange=()=>{save();data.color=swatch.value;lights()}
  add(panel,'p','Temporary sandbox • Reload to discard. Props are decorative in Play.')
 }
 function switchTo(value){
  editing=value;desk.hidden=!editing;back.hidden=editing;drag=null
  document.body.classList.toggle('vca-build',editing);helper.visible=editing
  vehicle.vx=vehicle.vz=0
  if(editing){draw();return}
  camera.position.set(vehicle.x-8*Math.sin(vehicle.angle),4.3,vehicle.z-8*Math.cos(vehicle.angle))
  camera.lookAt(vehicle.x,1.2,vehicle.z)
 }
 function target(e){
  cursor.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
  ray.setFromCamera(cursor,camera)
  return ray.ray.intersectPlane(ground,new T.Vector3())
 }
 function paint(e){
  const a=data.items[selection],obj=area.children[selection]
  const v=target(e)
  if(!v)return
  obj.worldToLocal(v)
  if(drag.last&&v.distanceTo(drag.last)<.4)return
  drag.last=v
  a.params=sculpt(a.params,v.x,v.z,brush,1.7,.27)
  const type=brush,top=panel.scrollTop
  rebuild();brush=type;panel.scrollTop=top
  for(const b of panel.querySelectorAll('button'))if(b.textContent===brush)b.classList.add('on')
 }
 desk.onpointerdown=e=>{
  if(e.target!==desk||drag)return
  e.preventDefault();desk.setPointerCapture(e.pointerId)
  const v=target(e),hit=ray.intersectObjects(area.children,true)[0]
  let obj=hit?.object
  while(obj&&obj.parent!==area)obj=obj.parent
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,mode:pan||e.button===2?'pan':'orbit'}
  if(drag.mode==='pan')return
  if(brush&&obj===area.children[selection]){save();drag.mode='paint';paint(e);return}
  if(obj&&v){
   selection=obj.userData.slot;inspect()
   Object.assign(drag,{mode:'move',dx:obj.position.x-v.x,dz:obj.position.z-v.z})
  }
 }
 desk.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY
  if(drag.mode==='orbit'){yaw+=dx*.009;tilt=limit(tilt+dy*.008,.19,1.46)}
  if(drag.mode==='pan'){
   const s=distance/innerHeight
   center.x=limit(center.x+s*(dx*Math.cos(yaw)-dy*Math.sin(yaw)),-47,-23)
   center.z=limit(center.z+s*(dx*Math.sin(yaw)+dy*Math.cos(yaw)),-53,-28)
  }
  if(drag.mode==='paint')paint(e)
  if(drag.mode==='move'){
   const v=target(e);if(!v)return
   if(!drag.saved){save();drag.saved=true}
   const a=data.items[selection]
   a.x=limit(v.x+drag.dx,-47,-23);a.z=limit(v.z+drag.dz,-53,-28);place(selection)
  }
 }
 desk.onlostpointercapture=desk.onpointercancel=desk.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null}
 desk.oncontextmenu=e=>e.preventDefault()
 desk.onwheel=e=>{if(e.target===desk){e.preventDefault();zoom(Math.exp(e.deltaY*.001))}}
 rebuild();switchTo(true)
 return {draw,get editing(){return editing}}
}
