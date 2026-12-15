import {draftKey, checkAssets, localFetch as fetch} from './local.mjs'
import {studio} from './studio.mjs'
import {bind,migrate,validate,fresh,parse,maxBytes} from './project.mjs'
import {definitions} from './geometry.mjs'
const $=s=>document.getElementById(s), frame=document.querySelector('iframe')
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e}
const btn=(text,action)=>{const b=el('button',text);b.onclick=action;return b}
let api,selected='mint-wall',tab='object',tool='translate',local=false,snap=false,past=[],future=[],prior,saved,project,busy=false
let focusOnLoad,playCopy=null,bookmark=null,priorSelected,bootTimer
const current=()=>api?.list().find(i=>i.id===selected)
const message=t=>$('status').textContent=t
const json=()=>JSON.stringify(project)
function state(){
 const edit=api&&host.mode==='edit'
 for(const k of ['export','import','new'])$(k).disabled=!edit||busy
 $('dirty').textContent=json()===saved?'':'● Unsaved'
 $('undo').disabled=!edit||!past.length;$('redo').disabled=!edit||!future.length
 $('save').disabled=!edit||busy;$('play').disabled=!edit;$('stop').disabled=host.mode==='edit'
}
function begin(){prior=json();priorSelected=selected}
function end(){
 if(api)bind(project,api.list())
 try{validate(project)}catch(e){if(prior)project=JSON.parse(prior);prior=null;api.sync();message(e.message);return}
 if(prior&&prior!==json()){past.push([prior,priorSelected]);if(past.length>40)past.shift();future=[]}
 recovery()
 prior=null;state()
}
function recovery(){
 try{
  if(json()===saved)localStorage.removeItem(draftKey)
  else localStorage.setItem(draftKey,json())
 }catch{message('Recovery unavailable. Export a JSON copy.')}
}
function change(fn,rebuild=true){
 if(!api?.controls)return
 begin()
 try{
  fn();validate(project)
  if(new TextEncoder().encode(json()).length>maxBytes)throw Error('Project exceeds 1 MiB')
  api.sync();end()
 }catch(e){
  project=JSON.parse(prior);prior=null;api.sync();select(priorSelected);message(e.message)
  return false
 }
 if(rebuild){tree();inspect();api.controls.select(current())}
}
function restore(a,b){
 if(!a.length||host.mode!=='edit')return
 b.push([json(),selected]);const [source,id]=a.pop();project=JSON.parse(source);api.sync();select(id);state();panel.refresh();recovery()
}
async function save(){
 if(busy||!api||host.mode!=='edit')return
 busy=true;state()
 const body=json()
 try{
  validate(project)
  const r=await fetch('/api/project',{method:'POST',headers:{'Content-Type':'application/json'},body})
  if(!r.ok)throw Error('Save failed '+r.status)
  saved=body;recovery();message('Saved locally · '+new Date().toLocaleTimeString())
 }catch(e){message(e.message)}finally{busy=false;state()}
}
const icons={Barricades:'◇',Market:'⌂',Gardens:'♠',Characters:'♙',Lights:'☼',Vehicles:'◇',Buildings:'▦',Effects:'✧',Batches:'⧉',World:'◎',Props:'⬡'}
function tree(){
 const groups=new Map(),q=$('search').value.trim().toLowerCase(),root=$('tree')
 const open=new Set([...root.querySelectorAll('details[open]')].map(d=>d.dataset.group))
 const scroll=root.scrollTop;root.replaceChildren()
 for(const i of api.list()){
  if(q&&!(i.name+' '+i.id+' '+i.category).toLowerCase().includes(q))continue
  if(!groups.has(i.category))groups.set(i.category,[])
  groups.get(i.category).push(i)
 }
 $('count').textContent=api.list().length
 for(const [cat,items] of groups){
  const d=el('details'),h=el('summary',cat)
  d.dataset.group=cat;d.open=!!q||open.has(cat)||items.some(i=>i.id===selected)||(!open.size&&['Barricades','Market'].includes(cat))
  h.append(el('small',items.length));d.append(h)
  for(const i of items){
   const b=btn(i.name||i.id,()=>select(i.id));b.title=i.id;b.dataset.id=i.id
   b.prepend(el('i',i.object.visible?icons[cat]||'◇':'○'))
   b.classList.toggle('active',i.id===selected);b.classList.toggle('hidden',!i.object.visible)
   b.ondblclick=()=>focusItem();d.append(b)
  }
  root.append(d)
 }
 root.scrollTop=scroll
}
function select(id){
 host.brush=null
 selected=id;tab='object'
 if(!api?.controls)return
 api.controls.select(current()||null);tree();inspect()
 $('tree').querySelector('.active')?.scrollIntoView({block:'nearest'})
}
function focusItem(){focusOnLoad=selected;if(current())api.controls.focus(current());frame.focus()}
function row(label,value,fn,opts={}){
 const input=el('input'),l=el('label',label)
 input.type=typeof value==='boolean'?'checkbox':typeof value==='string'?'color':'number'
 if(input.type==='checkbox')input.checked=value
 else input.value=value
 Object.assign(input,opts)
 input.onchange=()=>{
  if(input.type==='number'&&(!input.value||!input.checkValidity())){input.value=value;return}
  fn(input.type==='checkbox'?input.checked:input.type==='number'?+input.value:input.value)
 }
 l.append(input);$('fields').append(l)
}
const getState=i=>({...project.objects[i.id],...api.snapshot(i.object)})
const round=n=>+n.toFixed(4)
function inspect(){
 host.brush=null
 const box=$('fields');box.replaceChildren()
 for(const b of $('tabs').children)b.classList.toggle('active',b.dataset.tab===tab)
 const section=t=>box.append(el('h3',t)),note=t=>box.append(el('p',t,'hint'))
 if(tab==='rules'){
  const rules=project.settings.rules||{}
  section('Impact response')
  row('Smash speed',rules.smash??5,v=>change(()=>{(project.settings.rules??={}).smash=v}),{min:1,max:30,step:'any'})
  const a=el('div','','actions')
  a.append(btn('Restore defaults',()=>change(()=>delete project.settings.rules)))
  box.append(a);note('Applied on Play. Mark a prop breakable to let the car destroy it.')
  return
 }
 if(tab!=='object'){
  const drive=tab==='drive',s=project.settings
  section(drive?'Hovercar handling':'Winter sky')
  const fields=drive?[['top','Top speed',1,45],['steerLow','Steering',.1,6]]:[['moon','Moonlight',0,12],['moonColor','Moon tint'],['ambient','Sky fill',0,8],['fog','Fog color'],['near','Fog start',0,160],['distance','Fog end',20,800]]
  for(const [k,name,min,max] of fields){
   const value=drive?s.drive?.[k]??api.defaults.drive[k]:s[k]??api.defaults[k]
   row(name,value,v=>change(()=>{
    if(drive)(s.drive??={})[k]=v
    else {
     s[k]=v
     if(k==='distance'||k==='near'){
      if((s.near??api.defaults.near)>=(s.distance??api.defaults.distance))s.distance=(s.near??api.defaults.near)+1
     }
    }
   }),min===undefined?{}:{min,max,step:'any'})
  }
  const a=el('div','','actions')
  a.append(btn('Restore defaults',()=>change(()=>{if(drive)delete s.drive;else fields.forEach(([k])=>delete s[k])})))
  if(!drive)a.append(btn('+ Point light',()=>add(true)))
  box.append(a);note(drive?'Press Play to test your changes. Values apply to this project only.':'Adjust the sun and sky fill. Add point lights sparingly.')
  return
 }
 const i=current()
 if(!i){note('Select a scene object or double-click a hierarchy item to fly to it.');return}
 const title=el('header',i.name);title.append(el('small',i.id));box.append(title)
 const set=(k,v)=>change(()=>project.objects[i.id]={...getState(i),[k]:v})
 row('Visible',i.object.visible,v=>set('visible',v))
 const authored=project.objects[i.id]
 if(!i.object.isLight&&!['terrain','road'].includes(authored?.kind)){
  row('Collision',!!i.object.userData.solid,v=>set('solid',v))
  row('Breakable',!!i.object.userData.breakable,v=>set('breakable',v))
 }
 if(authored?.kind||authored?.asset){
  const n=el('input');n.value=authored.name;n.maxLength=64;n.onchange=()=>set('name',n.value.trim()||authored.name)
  const label=el('label','Name');label.append(n);box.append(label)

  if(authored.kind){
   const def=definitions[authored.kind]
   section(def.name)
   for(const [k,name,min,max] of def.fields){
    row(name,authored.params[k],v=>set('params',{...authored.params,[k]:v}),min===undefined?{}:{min,max,step:'any'})
   }
   if(authored.kind==='terrain'){
    section('Brush · drag on snow')
    const a=el('div','','actions'),settings={id:i.id,radius:2.5,strength:.32}
    for(const mode of ['raise','lower','smooth','flatten','noise','snow','grass','off']){
     const b=btn(mode,()=>{
      host.brush=mode==='off'?null:settings;settings.mode=mode
      for(const other of a.children)other.classList.toggle('active',other===b)
     })
     a.append(b)
    }
    box.append(a)
    row('Radius',2.5,v=>settings.radius=v,{min:.3,max:20,step:'any'})
    row('Strength',.32,v=>settings.strength=v,{min:.01,max:1,step:'any'})
   }
  }
 }
 section('Transform   /   X    Y    Z')
 for(const k of ['position','rotation','scale']){
  const group=el('div','','axis')
  box.append(el('div',k==='rotation'?'Rotation (degrees)':k[0].toUpperCase()+k.slice(1),'hint'),group)
  for(let j=0;j<3;j++){
   const n=el('input');n.type='number';n.step=k==='rotation'?'1':'0.1';n.dataset.field=k;n.dataset.axis=j
   n.title=k+' '+'XYZ'[j]
   n.onchange=()=>{
    const a=getState(i)[k]
    if(!n.value||!Number.isFinite(+n.value)||(k==='scale'&&+n.value<=0)){updateXYZ();return}
    a[j]=+n.value*(k==='rotation'?Math.PI/180:1);set(k,a)
   }
   group.append(n)
  }
 }
 updateXYZ()
 if(i.object.isLight){
  section('Light')
  const p=getState(i)
  row('Intensity',p.power,v=>set('power',v),{min:0,step:'any'})
  row('Color',p.tint,v=>set('tint',v))
 }
 const surface=api.material(i)
 if(surface){
  section('Model materials')
  for(const [k,name] of [['tint','Tint'],['roughness','Roughness'],['metalness','Metallic']]){
   row(name,surface[k],v=>set('surface',{...getState(i).surface,[k]:v}),k==='tint'?{}:{min:0,max:1,step:'any'})
  }
  note('Overrides all standard surfaces on this model. Existing textures stay in place.')
 }
 const a=el('div','','actions')
 a.append(btn('Focus',focusItem),btn(i.extra?'Remove':'Reset object',()=>change(()=>delete project.objects[i.id])))
 if(canCopy(i))a.append(btn('Duplicate',()=>add(false)))
 box.append(a)
 note(authored?.kind||authored?.asset?'Terrain and road heights use upright surfaces. Rotate around Y only.':i.extra?'Decorative addition.':'Transforms are relative to the parent. Delete hides this object. Reset restores its authored state.')
}
function canCopy(i){return i&&(i.extra||(!i.mesh&&['Barricades','Market','Gardens','Props','Buildings'].includes(i.category)&&!i.object.getObjectByProperty('isSkinnedMesh',true)))}
function add(light){
 const i=current(),id='custom/'+crypto.randomUUID()
 if(!light&&!canCopy(i))return
 const p=light?{added:'lamp',name:'Warm lantern',position:[0,4,0],rotation:[0,0,0],scale:[1,1,1],visible:true,power:30,tint:'#ffc785'}:{...getState(i),name:i.name+' copy',added:i.id}
 if(!light){p.position[0]+=3;if(i.extra)p.added=project.objects[i.id].added}
 change(()=>project.objects[id]=p,false);select(id);focusItem()
}
function updateXYZ(){
 const p=api.snapshot(current().object)
 for(const n of $('fields').querySelectorAll('[data-field]')){
  const k=n.dataset.field;n.value=round(p[k][+n.dataset.axis]*(k==='rotation'?180/Math.PI:1))
 }
}
function mode(t){
 tool=t;api?.controls?.mode(t)
 for(const b of $('tools').children)b.classList.toggle('active',b.id===t)
}
function key(e){
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyS'){e.preventDefault();e.target?.blur?.();save();return}
 if(e.target?.matches?.('input,textarea,select')||!api||host.mode!=='edit'||e.repeat)return
 const ctrl=e.ctrlKey||e.metaKey
 const action=(ctrl?{KeyS:save,KeyZ:()=>$('undo').click(),KeyY:()=>$('redo').click(),KeyD:()=>add(false)}:{KeyF:focusItem,KeyW:()=>mode('translate'),KeyR:()=>mode('scale'),KeyE:()=>mode('rotate'),F11:()=>$('max').click(),Space:()=>$('play').click(),Delete:()=>{
 const i=current();if(i)change(()=>{if(i.extra)delete project.objects[i.id];else project.objects[i.id]={...getState(i),visible:false}})
 }})[e.code]
 if(action){e.preventDefault();action()}
}
function open(mode){
 focusOnLoad=null
 if(mode==='play'){
  if(!api?.controls)return
  bookmark=api.controls.bookmark()
  playCopy=structuredClone(project)
 }else playCopy=null
 panel.reset();host.brush=null
 api=null;host.mode=mode
 document.body.classList.toggle('playing',mode==='play')
 $('load').hidden=false;$('load').querySelector('strong').textContent=mode==='play'?'Starting playtest':'Opening starter district'
 message('Loading local scene…');state()
 clearTimeout(bootTimer);bootTimer=setTimeout(()=>host.fail('Scene unavailable. Check WebGL or reload the viewport.'),20000)
 $('reload').hidden=true
 frame.src='./scene.html?editor='+mode
}
const host=window.vca={
 message,loaded(id){if(api&&id===selected&&host.mode==='edit'&&focusOnLoad===id){select(id);focusItem()}},
 observe(...args){panel.observe(...args)},
 get project(){return playCopy??project},snapshot(){return api?.snapshotState()},mode:'edit',key,select,begin,end,
 drag(){const i=current();if(i){project.objects[i.id]=getState(i);api.apply(i,project.objects[i.id]);updateXYZ()}},
 refresh(){if(api?.controls)tree()},
 stats(f,c,t,m){$('perf').textContent=f+' FPS   ·   '+c+' draws   ·   '+(t/1000).toFixed(0)+'k tris   ·   '+m+' textures'},
 fail(e){clearTimeout(bootTimer);message(e);$('load').hidden=false;$('reload').hidden=false;$('load').querySelector('span').textContent=e},
 stop(){open('edit')},
 ready(a){
  clearTimeout(bootTimer);api=a;$('load').hidden=true;state()
  if(api.controls){
   if(bookmark){api.controls.restore(bookmark);bookmark=null}
   select(selected);mode(tool);api.controls.snap(snap);api.controls.space(local?'local':'world');panel.refresh()
   message('Source scene · Edit mode')
   try{if(localStorage.getItem(draftKey))message('Draft available in History')}catch{}
  }else {message('Play mode · Esc to stop');frame.focus()}
 }
}
const panel=studio({host,el,btn,$,api:()=>api,current,select,focusItem,change,message,restoreProject:p=>{change(()=>project=p,false);select(selected)}})
function drawer(id=''){
 document.body.dataset.drawer=id
 for(const name of ['browse','inspectTouch']){
  $(name).classList.toggle('active',name===id)
  $(name).setAttribute('aria-expanded',String(name===id))
 }
}
for(const id of ['browse','inspectTouch']) $(id).onclick=()=>drawer(document.body.dataset.drawer===id?'':id)
$('tree').addEventListener('click',e=>{if(e.target.closest('button'))drawer()})
$('places').addEventListener('click',()=>drawer())
$('play').addEventListener('click',()=>drawer())
$('save').onclick=save;$('play').onclick=()=>open('play');$('stop').onclick=host.stop
$('undo').onclick=()=>restore(past,future);$('redo').onclick=()=>restore(future,past)
$('search').oninput=()=>api&&tree()
$('focus').onclick=focusItem;$('max').onclick=()=>document.body.classList.toggle('big')
$('space').onclick=()=>{local=!local;$('space').textContent=local?'Local':'World';api?.controls?.space(local?'local':'world')}
$('snap').onclick=()=>{snap=!snap;$('snap').classList.toggle('active',snap);api?.controls?.snap(snap)}
for(const b of $('tools').children)b.onclick=()=>mode(b.id)
for(const b of $('tabs').children)b.onclick=()=>{tab=b.dataset.tab;if(api)inspect()}
$('wall').onclick=()=>{select('mint-wall');focusItem()}
$('reload').onclick=()=>open('edit')
$('new').onclick=()=>change(()=>{project=fresh();selected='mint-wall'})
$('export').onclick=()=>{
 const link=el('a')
 link.href=URL.createObjectURL(new Blob([json()],{type:'application/json'}));link.download='district.creator.json'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0],original=json();e.target.value=''
 if(!f)return
 try{
  if(f.size>maxBytes||!/\.json$/i.test(f.name))throw Error('Choose a .json project up to 1 MiB.')
  const p=parse(await f.text())
  await checkAssets(p)
  const known=new Set(api.list().filter(i=>!i.extra).map(i=>i.id))
  for(const [id,v] of Object.entries(p.objects)){
   if(!v.added&&!known.has(id))throw Error('Unknown scene object')
   if(v.added&&!['asset','lamp','shape'].includes(v.added)&&!known.has(v.added))throw Error('Unknown source object')
  }
  if(!api?.controls||json()!==original)throw Error('Scene changed. Import again.')
  if(change(()=>{project=p;selected='mint-wall'})!==false){panel.open('Scene');message('Project imported. Undo restores the previous scene.')}
 }catch(error){message('Import declined · '+error.message)}
}
addEventListener('keydown',key)
addEventListener('beforeunload',e=>{if(json()!==saved){e.preventDefault();e.returnValue=true}})
try{
 project=parse(await (await fetch('/api/project')).text())
}catch(e){project=fresh();$('education').textContent='Saved scene unavailable. Your browser copy is untouched until you save.'}
saved=json();open('edit')

