import {definitions,normalize} from './geometry.mjs'
// Project v2 uses persistent authoring IDs mapped to the existing scene bindings.
// Scene runtime objects and GPU resources are never serialized.
export function migrate(input){
 if(![1,2].includes(input?.version)||!input.objects||!input.settings)throw Error('Unsupported project')
 validate(input)
 const p=structuredClone(input)
 p.version=2
 p.bindings??={}
 p.prefabs??={}
 p.build??='starter-v2'
 if(p.build!=='starter-v2')throw Error('Scene revision mismatch. Open with the matching editor.')
 for(const [key,v] of Object.entries(p.objects)){
  if(!v||typeof v!=='object')throw Error('Invalid object '+key)
  if(v.added)continue
  const id=p.bindings[key]??='entity/'+crypto.randomUUID()
  if(!id.startsWith('entity/'))throw Error('Invalid entity ID')
 }
 return p
}
export function bind(p,items){
 for(const i of items){
  if(!i.extra&&p.objects[i.id])i.uid=p.bindings[i.id]??='entity/'+crypto.randomUUID()
  else i.uid=p.bindings[i.id]||i.id
 }
}
export function delta(a,b){
 const keys=new Set([...Object.keys(a.objects),...Object.keys(b.objects)])
 const list=[...keys].filter(k=>JSON.stringify(a.objects[k])!==JSON.stringify(b.objects[k]))
 return {list,settings:JSON.stringify(a.settings)!==JSON.stringify(b.settings),prefabs:JSON.stringify(a.prefabs)!==JSON.stringify(b.prefabs)}
}
export function command(p,commands){
 // Evaluate the entire batch on a copy so partial failures cannot mutate the scene.
 const next=structuredClone(p)
 for(const c of commands){
  if(c.op==='put'&&/^[a-zA-Z0-9]/.test(c.id)&&!Object.hasOwn(Object.prototype,c.id))next.objects[c.id]=structuredClone(c.value)
  else if(c.op==='remove'&&Object.hasOwn(next.objects,c.id))delete next.objects[c.id]
  else if(c.op==='setting'&&['moon','ambient','distance','near','fog','moonColor'].includes(c.key))next.settings[c.key]=c.value
  else throw Error('Unsupported edit')
 }
 return next
}

export const maxBytes=1048576
export const fresh=()=>migrate({version:2,objects:{},settings:{}})
export function parse(text){
 if(typeof text!=='string'||text.length>maxBytes||new TextEncoder().encode(text).length>maxBytes)throw Error('Maximum project size is 1 MiB.')
 return migrate(JSON.parse(text,(key,value)=>{
  if(['__proto__','prototype','constructor'].includes(key))throw Error('Invalid project key')
  return value
 }))
}
function check(ok){if(!ok)throw Error('Invalid project value. Current project retained.')}
function record(m){check(m&&typeof m==='object'&&!Array.isArray(m))}
function range(v,min,max){check(Number.isFinite(v)&&v>=min&&v<=max)}
function color(v){check(typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))}
function fields(m,allowed){
 record(m)
 for(const k of Object.keys(m))check(allowed.includes(k))
}
function limits(m,rules){
 fields(m,Object.keys(rules))
 for(const [k,v] of Object.entries(m))range(v,...rules[k])
}
function object(p){
 fields(p,['added','kind','params','name','asset','visible','solid','breakable','position','rotation','scale','surface','power','tint'])
 check(typeof p.visible==='boolean')
 for(const k of ['solid','breakable'])if(k in p)check(typeof p[k]==='boolean')
 for(const k of ['position','rotation','scale']){
  check(Array.isArray(p[k])&&p[k].length===3)
  p[k].forEach(n=>k==='scale'?range(n,.001,100):range(n,-2000,2000))
 }
 if('surface' in p){
  fields(p.surface,['tint','roughness','metalness'])
  for(const [k,v] of Object.entries(p.surface))k==='tint'?color(v):range(v,0,1)
 }
 if('power' in p){range(p.power,0,5000);color(p.tint)}
 if('added' in p){
  check(typeof p.name==='string'&&p.name.length>0&&p.name.length<=80)
  check(typeof p.added==='string'&&/^[a-z0-9][a-z0-9_./-]{0,99}$/i.test(p.added))
 }
 if(p.kind!==undefined||p.added==='shape'){
  check(p.added==='shape'&&typeof p.kind==='string'&&Object.hasOwn(definitions,p.kind))
  const keys=Object.keys(definitions[p.kind].defaults)
  fields(p.params,p.kind==='terrain'?[...keys,'heights','paint']:keys)
  const expected=normalize(p.kind,p.params)
  for(const key of keys)check(p.params[key]===expected[key])
  if(p.kind==='terrain')for(const key of ['heights','paint']){
   const map=p.params[key]??{}
   record(map)
   for(const [i,v] of Object.entries(map)){check(/^\d{1,4}$/.test(i)&&+i<=1680);range(v,-20,20)}
  }
 }
 if(p.asset!==undefined||p.added==='asset'){
  check(p.added==='asset')
  fields(p.asset,['id','name','bytes','triangles','materials','images','clips','bundled'])
  check(typeof p.asset.id==='string'&&/^(wh-beacon|[a-f0-9]{64})$/.test(p.asset.id))
  check(typeof p.asset.name==='string'&&p.asset.name.length<=80)
 }
}
export function validate(p){
 fields(p,['version','build','objects','bindings','prefabs','settings'])
 check([1,2].includes(p.version)&&(!('build' in p)||p.build==='starter-v2'))
 record(p.objects);record(p.prefabs??{});record(p.bindings??{})
 check(Object.keys(p.objects).length<=160&&Object.keys(p.prefabs??{}).length<=40)
 const id=k=>check(/^[a-z0-9][a-z0-9_./-]{0,99}$/i.test(k)&&!Object.hasOwn(Object.prototype,k))
 for(const [k,v] of Object.entries(p.objects)){
  id(k);object(v)
  check(k.startsWith('custom/')===!!v.added)
 }
 for(const [k,v] of Object.entries(p.prefabs??{})){id(k);object(v);check(v.added)}
 const seen=new Set()
 for(const [k,v] of Object.entries(p.bindings??{})){
  id(k);check(typeof v==='string'&&/^entity\/[a-f0-9-]{36}$/.test(v)&&!seen.has(v));seen.add(v)
 }
 const {moonColor,fog,drive,rules,delivery,...numbers}=p.settings
 record(p.settings)
 if(moonColor!==undefined)color(moonColor)
 if(fog!==undefined)color(fog)
 limits(numbers,{moon:[0,12],ambient:[0,8],near:[0,160],distance:[20,800]})
 if(numbers.near!==undefined&&numbers.distance!==undefined)check(numbers.near<numbers.distance)
 if(drive!==undefined)limits(drive,{top:[1,45],steerLow:[.1,6]})
 if(rules!==undefined)limits(rules,{smash:[1,30]})
 if(delivery!==undefined){
  fields(delivery,['start','end','radius','reward'])
  check(typeof delivery.start==='string'&&typeof delivery.end==='string'&&delivery.start!==delivery.end&&delivery.radius===6&&delivery.reward===500)
  id(delivery.start);id(delivery.end)
 }
}
