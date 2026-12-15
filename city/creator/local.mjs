// Offline browser storage. No API route, account or upload server is required.
export const key='wonderland-creator02-project'
export const draftKey=key+'-draft'
const limit=64*1024*1024
function check(value,message='Malformed GLB'){
  if(!value)throw Object.assign(Error(message),{status:400})
}
function integer(n){return Number.isSafeInteger(n)&&n>=0}
export function inspectGLB(bytes){
  const data=new DataView(bytes)
  const b={length:bytes.byteLength,readUInt32LE:i=>data.getUint32(i,true),
    toString:(_,start,end)=>new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes,start,end-start))}
  check(b.length>=40 && b.length<=limit && b.readUInt32LE(0)===0x46546c67 &&
    b.readUInt32LE(4)===2 && b.readUInt32LE(8)===b.length,'Choose a binary glTF 2.0 file up to 64 MiB')
  const n=b.readUInt32LE(12),end=n+20
  check(n<=8*1024*1024 && end+8<b.length && !(n%4) && b.readUInt32LE(16)===0x4e4f534a &&
    b.readUInt32LE(end+4)===0x004e4942 && end+8+b.readUInt32LE(end)===b.length,'A single embedded BIN chunk is required')
  let g
  try{ g=JSON.parse(b.toString('utf8',20,end),(k,v)=>{
    check(!['__proto__','prototype','constructor','uri'].includes(k),'Use embedded buffers and images only')
    return v
  }) }catch(e){check(false,e.status?e.message:'Invalid GLB metadata')}
  check(g?.asset?.version==='2.0'&&g.buffers?.length===1&&integer(g.buffers[0]?.byteLength)&&g.buffers[0].byteLength<=b.length-end-8)
  for(const key of ['images','animations','materials','accessors','nodes','meshes','bufferViews','extensionsUsed','extensionsRequired']){
    g[key]??=[];check(Array.isArray(g[key])&&g[key].length<=30000)
  }
  check(![...g.extensionsUsed,...g.extensionsRequired].some(x=>/draco|meshopt|basisu/i.test(x)),'Re-export without Draco, Meshopt or KTX2 compression')
  check(g.images.length<=32 && g.meshes.length>0 && g.nodes.length>0 && g.nodes.length<=4096,'Expected a scene with meshes and at most 32 textures')
  for(const v of g.bufferViews){
    check(v?.buffer===0 && integer(v.byteOffset??0) && integer(v.byteLength) &&
      (v.byteOffset??0)+v.byteLength<=g.buffers[0].byteLength)
  }
  for(const i of g.images)check(i&&integer(i.bufferView)&&g.bufferViews[i.bufferView]&&['image/jpeg','image/png','image/webp'].includes(i.mimeType),'Use embedded JPEG, PNG or WebP textures')
  let elements=0
  for(const a of g.accessors){
    check(integer(a?.count)&&a.count<=3000000);elements+=a.count
    check(elements<=12000000,'Model exceeds the editor geometry budget')
  }
  // A shared child or cycle can multiply the number of scene objects without bound.
  const children=new Set()
  for(const node of g.nodes){
    check(node&&Array.isArray(node.children??[]))
    for(const child of node.children??[]){
      check(integer(child)&&g.nodes[child]&&!children.has(child),'Invalid node hierarchy')
      children.add(child)
    }
  }
  const visited=new Set()
  function visit(i,d){
    check(d<128&&!visited.has(i),'Invalid node hierarchy');visited.add(i)
    for(const child of g.nodes[i].children??[])visit(child,d+1)
  }
  g.nodes.forEach((_,i)=>{if(!children.has(i))visit(i,0)})
  check(visited.size===g.nodes.length,'Cyclic scene hierarchy')
  let triangles=0
  for(const mesh of g.meshes){
    check(Array.isArray(mesh?.primitives))
    for(const p of mesh.primitives){
      const position=g.accessors[p?.attributes?.POSITION]
      check(position&&position.type==='VEC3')
      const count=p.indices===undefined?position.count:g.accessors[p.indices]?.count
      check(integer(count))
      if((p.mode??4)===4)triangles+=Math.floor(count/3)
      else if([5,6].includes(p.mode))triangles+=Math.max(0,count-2)
    }
  }
  check(triangles>0&&triangles<=1000000,'Use a triangle model with at most 1 million triangles')
  return {bytes:b.length,triangles,materials:g.materials.length,images:g.images.length,clips:g.animations.slice(0,32).map((a,i)=>String(a?.name||'Clip '+(i+1)).slice(0,70))}
}

function store(action,write=false){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('vca-creator-models-v2',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('assets')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   const t=db.transaction('assets',write?'readwrite':'readonly')
   const result=action(t.objectStore('assets'))
   t.oncomplete=()=>{db.close();resolve(result.result)}
   t.onabort=()=>{db.close();reject(t.error)}
  }
 })
}
const catalog=[{"id": "wh-alice-patchwork", "name": "alice-patchwork", "bytes": 3758320, "materials": 1, "images": 3, "clips": ["Running", "Walking"], "triangles": 10000, "bundled": true, "url": "../assets/wonderland/mission01/mobile/alice-patchwork.glb"}, {"id": "wh-candy-cane-fence", "name": "candy-cane-fence", "bytes": 1864004, "materials": 1, "images": 3, "clips": [], "triangles": 51908, "bundled": true, "url": "../assets/wonderland/mission01/mobile/candy-cane-fence.glb"}, {"id": "wh-clockwork-hare", "name": "clockwork-hare", "bytes": 6045568, "materials": 1, "images": 3, "clips": [], "triangles": 89138, "bundled": true, "url": "../assets/wonderland/mission01/mobile/clockwork-hare.glb"}, {"id": "wh-gingerbread-candy-lighthouse", "name": "gingerbread-candy-lighthouse", "bytes": 6295080, "materials": 1, "images": 3, "clips": [], "triangles": 196948, "bundled": true, "url": "../assets/wonderland/mission01/mobile/gingerbread-candy-lighthouse.glb"}, {"id": "wh-gingerbread-dragon-castle", "name": "gingerbread-dragon-castle", "bytes": 4591768, "materials": 1, "images": 3, "clips": [], "triangles": 92668, "bundled": true, "url": "../assets/wonderland/mission01/mobile/gingerbread-dragon-castle.glb"}, {"id": "wh-house-of-cards-castle", "name": "house-of-cards-castle", "bytes": 4390604, "materials": 1, "images": 3, "clips": [], "triangles": 89812, "bundled": true, "url": "../assets/wonderland/mission01/mobile/house-of-cards-castle.glb"}, {"id": "wh-queen-far", "name": "queen-far", "bytes": 2549232, "materials": 1, "images": 3, "clips": [], "triangles": 54670, "bundled": true, "url": "../assets/wonderland/mission01/mobile/queen-far.glb"}, {"id": "wh-queen-roadster", "name": "queen-roadster", "bytes": 8260008, "materials": 1, "images": 3, "clips": [], "triangles": 142048, "bundled": true, "url": "../assets/wonderland/mission01/mobile/queen-roadster.glb"}, {"id": "wh-queens-tea-garden", "name": "queens-tea-garden", "bytes": 2284560, "materials": 1, "images": 3, "clips": [], "triangles": 44248, "bundled": true, "url": "../assets/wonderland/mission01/mobile/queens-tea-garden.glb"}, {"id": "wh-spade-sentinel", "name": "spade-sentinel", "bytes": 1961692, "materials": 1, "images": 3, "clips": [], "triangles": 38706, "bundled": true, "url": "../assets/wonderland/mission01/mobile/spade-sentinel.glb"}, {"id": "wh-teapot-tea-cart", "name": "teapot-tea-cart", "bytes": 4816920, "materials": 1, "images": 3, "clips": [], "triangles": 104384, "bundled": true, "url": "../assets/wonderland/mission01/mobile/teapot-tea-cart.glb"}, {"id": "wh-dragon", "name": "dragon", "bytes": 2677972, "materials": 1, "images": 3, "clips": [], "triangles": 40000, "bundled": true, "url": "../woodland/mobile/dragon.glb"}, {"id": "wh-rabbit", "name": "rabbit", "bytes": 2990148, "materials": 1, "images": 3, "clips": [], "triangles": 40000, "bundled": true, "url": "../woodland/mobile/rabbit.glb"}, {"id": "wh-spade", "name": "spade", "bytes": 1687804, "materials": 1, "images": 3, "clips": ["Running", "Walking"], "triangles": 10000, "bundled": true, "url": "../woodland/mobile/spade.glb"}]
export async function localFetch(url, options={}){
 if(url==='/api/project'){
  const old=localStorage.getItem(key)
  if(options.method==='POST'){
   if(old)localStorage.setItem(key+'-backup',old)
   localStorage.setItem(key,options.body)
  }
  return new Response(localStorage.getItem(key)||'{"version":2,"objects":{},"settings":{}}')
 }
 if(url==='/api/history')return Response.json(localStorage.getItem(key+'-backup')?['previous.json']:[])
 if(url==='/api/history/previous.json')return new Response(localStorage.getItem(key+'-backup'))
 if(url==='/api/assets'){
  if(options.method==='POST'){
   const bytes=await options.body.arrayBuffer()
   const meta=inspectGLB(bytes)
   const digest=await crypto.subtle.digest('SHA-256',bytes)
   meta.id=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
   meta.name=decodeURIComponent(options.headers['X-Asset-Name']).slice(0,64)
   await store(s=>{s.put(bytes,meta.id);return s.put(meta,'meta/'+meta.id)},true)
   return Response.json(meta)
  }
  const imports=await store(s=>s.getAll(IDBKeyRange.bound('meta/','meta/~'))).catch(()=>[])
  return Response.json([...catalog,...imports])
 }
 const match=catalog.find(m=>url==='/api/assets/'+m.id);if(match)return fetch(new URL(match.url,import.meta.url))
 if(/^\/api\/assets\/[a-f0-9]{64}$/.test(url)){
  const bytes=await store(s=>s.get(url.slice('/api/assets/'.length)))
  if(bytes)return new Response(bytes)
 }
 return new Response(null,{status:404})
}
export async function checkAssets(p){
 const ids=new Set([...Object.values(p.objects),...Object.values(p.prefabs)].map(v=>v.asset?.id).filter(Boolean))
 for(const id of ids)if(!catalog.some(m=>m.id===id)&&!await store(s=>s.getKey(id)))throw Error('Import the referenced GLB in Assets before opening this project.')
}
