import {localFetch as fetch} from './local.mjs'
import {delivery} from './delivery.mjs'
import {clusters} from './analysis.mjs'
import {definitions} from './geometry.mjs'
import {assets} from './assets.mjs'
import {command,delta,migrate} from './project.mjs'
export function studio({host,el,btn,$,api,current,select,focusItem,change,restoreProject,message}){
 const pane=$('palette'),dock=$('dock')
 let cleanup,active='Scene',log=false,last=0,previous=0,jobTick=delivery(()=>host.project)
 const cells=new Map()
 const note=t=>pane.append(el('p',t,'hint'))
 const title=t=>pane.append(el('h3',t))
 const option=(name,fn)=>pane.append(btn(name,fn))
 const fresh=()=> 'custom/'+crypto.randomUUID()
 const place=(value,pos)=>({op:'put',id:fresh(),value:{visible:true,rotation:[0,0,0],scale:[1,1,1],...structuredClone(value),position:pos}})
 const shape=(kind)=>({added:'shape',kind,name:definitions[kind].name,params:{...definitions[kind].defaults},solid:!['road','terrain'].includes(kind)})
 function batch(commands,focus=true){
  const result=command(host.project,commands)
  change(()=>Object.assign(host.project,result),false)
  if(focus){select(commands[0].id);focusItem()}
 }
 function onGround(){return api().placement()}
 function block(){
  const [x,,z]=onGround()
  const commands=[place({...shape('road'),params:{...definitions.road.defaults,bendA:0,bendB:0}},[x,.08,z])]
  for(const side of [-1,1]){
   for(const offset of [-9,0,9]){
    const item=shape('shop')
    item.rotation=[0,-side*Math.PI/2,0]
    item.params.color=side===1?'#773a60':'#174557'
    commands.push(place(item,[x+side*9,0,z+offset]))
    commands.push(place(shape('pine'),[x+side*6,0,z+offset+4]))
   }
  }
  return commands
 }
 function preview(description,commands){
  pane.querySelector('.preview')?.remove()
  const original=JSON.stringify(host.project)
  const box=el('div','','preview')
  box.append(el('p',description),btn('Apply changes',()=>{
   if(original!==JSON.stringify(host.project)){message('Scene changed. Preview again.');box.remove();return}
   batch(commands,commands[0].op==='put');box.remove();message('Applied · Ctrl+Z to undo')
  }),btn('Cancel',()=>box.remove()))
  pane.append(box);box.scrollIntoView({block:'nearest'})
 }
 function create(){
  title('Model & landscape')
  const grid=el('div','','shapes')
  const icons=['◇','◍','∩','♥','⌁','△','♠','⌂']
  let n=0
  for(const [kind,s] of Object.entries(definitions)){
   const b=btn(s.name,()=>batch([place(shape(kind),onGround())]))
   b.prepend(el('b',icons[n++]));grid.append(b)
  }
  pane.append(grid)
  note('New shapes land on the ground near the center of the view. Adjust their dimensions in the inspector.')
  title('City generator')
  option('Preview a tea market',()=>{
   const c=block(),[x,,z]=c[0].value.position
   preview('One 32 m avenue, six shops and six firs at X '+x+', Z '+z+'. Use open ground. Existing structures stay in place.',c)
  })
  title('My prefabs')
  option('Save selected as prefab',()=>{
   const i=current(),v=host.project.objects[i?.id]
   if(!v?.added){message('Select a new shape, import or lamp first');return}
   change(()=>host.project.prefabs[crypto.randomUUID()]=structuredClone(v));open('Build')
  })
  for(const [id,item] of Object.entries(host.project.prefabs)){
   const a=el('div','','preset')
   a.append(btn('+ '+item.name,()=>batch([place(item,onGround())])),btn('×',()=>{change(()=>delete host.project.prefabs[id]);open('Build')}));pane.append(a)
  }
 }
 async function history(){
  title('Local snapshots')
  note('Each save backs up the previous file. Restore loads a draft you can undo. Save explicitly to keep it.')
  option('Compare saved project',()=>compare('/api/project'))
  option('Compare recovery draft',()=>{
   const raw=localStorage.getItem('vca-creator-draft')
   if(raw)compare(null,JSON.parse(raw));else message('No unsaved recovery draft')
  })
  const entries=await (await fetch('/api/history')).json()
  if(active!=='History')return
  for(const file of entries)option(file.slice(0,19).replace('T','  ')+' UTC',()=>compare('/api/history/'+file))
 }
 async function compare(url,draft){
  const p=migrate(draft??await (await fetch(url)).json())
  if(active!=='History')return
  const d=delta(host.project,p)
  pane.querySelector('.preview')?.remove()
  const box=el('div','','preview')
  box.append(el('p',d.list.length+' object changes'+(d.settings?' · Settings':'')+(d.prefabs?' · Prefabs':'')))
  d.list.slice(0,10).forEach(id=>box.append(el('div',p.objects[id]?.name||host.project.objects[id]?.name||id)))
  box.append(btn('Restore as draft',()=>{restoreProject(p);open('Scene')}),btn('Cancel',()=>box.remove()))
  pane.append(box);box.scrollIntoView({block:'nearest'})
 }
 function copilot(){
  title('Local assistant')
  note('Lighting suggestions only. Sends your prompt to LM Studio on this PC. No online fallback.')
  const input=el('textarea');input.placeholder='Make the moon brighter and thin the fog…';input.maxLength=400;pane.append(input)
  option('Suggest lighting',async()=>{
   if(!input.value.trim())return
   message('Asking local model…')
   try{
    const r=await fetch('/api/assistant',{method:'POST',body:input.value})
    if(active!=='Assist')return
    if(!r.ok){note(await r.text());message('No edits applied');return}
    const edits=await r.json()
    preview(edits.map(c=>c.key+' → '+c.value).join(' • '),edits)
    message('Review proposed values')
   }catch{message('Local assistant unavailable')}
  })
  title('Scene diagnostics')
  option('Find overlapping objects',()=>{
   const seen=new Map(),results=[]
   for(const i of api().list().filter(i=>i.object.visible&&['Characters','Vehicles','Buildings','Decorations'].includes(i.category))){
    const id=i.object.position.toArray().map(v=>v.toFixed(1)).join(',')
    if(seen.has(id))results.push([seen.get(id),i])
    seen.set(id,i)
   }
   note(results.length+' coincident origins. Shared pivots may be intentional.')
   results.slice(0,12).forEach(([a,b])=>option(a.name+' / '+b.name,()=>{select(b.id);focusItem()}))
  })
 }
 function tests(){
  title('Private playtest')
  note('Optional session heatmap. Records position and frame gaps in memory until you clear it or reload.')
  option(log?'Disable recording':'Enable recording',()=>{log=!log;open('Test')})
  option('Clear samples',()=>{cells.clear();open('Test')})
  if(!cells.size)return
  const c=el('canvas');c.width=220;c.height=330;pane.append(c)
  const g=c.getContext('2d')
  g.fillStyle='#10141d';g.fillRect(0,0,220,330)
  for(const cell of cells.values()){
   g.fillStyle=cell.slow?'#ff9076':'#6cc5ff'
   g.fillRect(108+cell.x*.75,48-cell.z*.75,4,4)
  }
  note('City at top, woods below. Orange cells include a frame gap above 80 ms.')
  for(const kind of ['dwell','gaps']){
   title(kind==='dwell'?'Dwell clusters':'Frame gap clusters')
   const hotspots=clusters(cells.values(),kind)
   if(!hotspots.length)note('No dense sample groups yet.')
   for(const h of hotspots.slice(0,5)){
    option((kind==='dwell'?h.total+' samples':h.total+' gaps')+' · Visit '+h.x+', '+h.z,()=>api().visit(h.x,h.z))
   }
  }
  title('Raw cells')
  for(const a of [...cells.values()].sort((a,b)=>b.slow-a.slow).slice(0,6))note('X '+a.x+'  Z '+a.z+' · '+a.n+' samples · '+a.slow+' gaps')
 }
 function observe(p,state,now,driving,toast){
  if(log){
   const x=Math.floor(p.x/4)*4,z=Math.floor(p.z/4)*4,key=x+','+z
   const cell=cells.get(key)||{x,z,n:0,slow:0}
   if(previous&&now-previous>80&&now-previous<1000)cell.slow++
   if(now-last>200){cell.n++;last=now}
   previous=now;cells.set(key,cell)
  }
  jobTick(p,state,now,driving,toast)
 }
 function logic(){
  title('Delivery event')
  note('Choose two placed models. Drive within the pickup radius, then reach the second model to earn story points. Once per Play session.')
  const targets=Object.entries(host.project.objects).filter(([,p])=>p.visible&&p.added)
  const job=host.project.settings.delivery
  const fields=['start','end'].map((k,j)=>{
   const s=el('select')
   targets.forEach(([id,p],ix)=>{const opt=el('option',p.name+' · '+p.position.map(Math.round).join(', '));opt.value=id;opt.selected=job?job[k]===id:ix===j;s.append(opt)})
   note(j?'02   →   Deliver':'01   →   Collect');pane.append(s);return s
  })
  option('Connect · 6 m / +500 points',()=>{
   const [start,end]=fields.map(s=>s.value)
   if(!start||start===end){message('Select two different models');return}
   change(()=>host.project.settings.delivery={start,end,radius:6,reward:500})
   message('Delivery connected')
  })
  option('Remove delivery',()=>{change(()=>delete host.project.settings.delivery);open('Events')})
 }
 function open(name){
  if(!api()?.controls)return
  if(typeof cleanup==='function')cleanup()
  cleanup=null;active=name;pane.replaceChildren()
  for(const b of dock.children)b.classList.toggle('active',b.textContent===name)
  $('hierarchy').hidden=name!=='Scene';pane.hidden=name==='Scene'
  if(name==='Build')create()
  if(name==='Assets')cleanup=assets(pane,{place:asset=>batch([place({added:'asset',asset,name:asset.name,solid:false},onGround())]),replace:asset=>{
   const i=current(),v=host.project.objects[i?.id]
   if(!v?.asset){message('Select an imported asset to replace');return}
   batch([{op:'put',id:i.id,value:{...v,asset,name:asset.name}}])
  },message})
  if(name==='History')history().catch(()=>message('Snapshots unavailable'))
  if(name==='Assist')copilot()
  if(name==='Test')tests()
  if(name==='Events')logic()
 }
 for(const name of ['Scene','Build','Assets','Events','Assist','Test','History'])dock.append(btn(name,()=>open(name)))
 dock.firstChild.classList.add('active')
 return {observe,open,reset(){jobTick=delivery(()=>host.project);previous=last=0},refresh(){if(['Test','Build','Events'].includes(active))open(active)}}
}
