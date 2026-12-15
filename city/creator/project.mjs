// Project v2 uses persistent authoring IDs mapped to the existing scene bindings.
// Scene runtime objects and GPU resources are never serialized.
export function migrate(input){
 if(![1,2].includes(input?.version)||!input.objects||!input.settings)throw Error('Unsupported project')
 const p=structuredClone(input)
 p.version=2
 p.bindings??={}
 p.prefabs??={}
 p.build??='38789e2c1b1b54'
 if(p.build!=='38789e2c1b1b54')throw Error('Scene revision mismatch. Open with the matching editor.')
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
