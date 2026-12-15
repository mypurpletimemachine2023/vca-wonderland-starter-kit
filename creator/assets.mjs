import {localFetch as fetch} from './local.mjs'
// External dependencies load only when a thumbnail or placed model is needed.
const endpoint='/api/assets'
export async function loadAsset(T,asset){
  if(!/^(wh-[a-z-]+|[a-f0-9]{64})$/.test(asset?.id))throw Error('Missing library asset')
  const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js')
  const data=await fetch(endpoint+'/'+asset.id)
  if(!data.ok)throw Error('Cannot load '+asset.name)
  const manager=new T.LoadingManager()
  manager.setURLModifier(url=>{
    if(!url.startsWith('blob:'))throw Error('Cannot load external resources')
    return url
  })
  const gltf=await new GLTFLoader(manager).parseAsync(await data.arrayBuffer(),'')
  const group=new T.Group(), model=gltf.scene
  if(!model)throw Error('No default scene in this asset')
  const lights=[]
  model.traverse(o=>{if(o.isLight||o.isCamera)lights.push(o)})
  lights.forEach(o=>o.removeFromParent())
  const bounds=new T.Box3().setFromObject(model)
  if(bounds.isEmpty()||!Number.isFinite(bounds.min.y))throw Error('Model has no displayable surface')
  const center=bounds.getCenter(new T.Vector3())
  model.position.sub(center.setY(bounds.min.y))
  group.add(model);group.name=asset.name;group.animations=gltf.animations
  group.userData.vcaAsset=asset.id
  group.userData.dimensions=bounds.getSize(new T.Vector3()).toArray()
  group.updateMatrixWorld(true)
  return group
}

export function disposeAsset(group){
  const disposed=new Set()
  const free=r=>{if(r&&!disposed.has(r)){disposed.add(r);r.dispose?.();if(r.isTexture)r.image?.close?.()}}
  group.traverse(o=>{
    free(o.geometry);free(o.skeleton)
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m)continue
      Object.values(m).filter(v=>v?.isTexture).forEach(free)
      free(m)
    }
  })
}

const previews=new Map()
async function thumbnail(T,renderer,item){
  const root=await loadAsset(T,item)
  try{
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.01,200)
    const dims=new T.Vector3(...root.userData.dimensions)
    const scale=2/Math.max(.00001,dims.length())
    root.scale.setScalar(scale);root.position.y=-dims.y*.5*scale
    camera.position.set(1.7,1.2,2.6);camera.lookAt(0,0,0)
    const key=new T.DirectionalLight(0xffedd9,3.1);key.position.set(5,6,4)
    scene.add(root,new T.HemisphereLight(0xdceafa,0xb895a8,1.9),key)
    renderer.render(scene,camera)
    return {url:renderer.domElement.toDataURL('image/png'),size:dims.toArray().map(x=>+x.toFixed(2)).join(' × ')}
  }finally{disposeAsset(root)}
}
const make=(tag,text='',css='')=>{
 const node=document.createElement(tag);node.textContent=text;node.style.cssText=css
 return node
}
async function read(response){
 const data=await response.json()
 if(!response.ok)throw Error(data.error||'Local library unavailable')
 return data
}
export function assets(panel,{place,replace,message}){
 const root=make('div','','padding:12px;display:grid;gap:9px;min-width:0')
 const file=make('input'),drop=make('button','＋  Import .GLB or drop here','border:1px dashed #bd834b;background:#391519;padding:15px 4px;color:#ffdc9f;width:100%')
 file.type='file';file.accept='.glb';file.hidden=true
 const query=make('input');query.type='search';query.placeholder='Search model library…'
 const result=make('div','','font-size:12px;color:#9db4c7;line-height:1.4;overflow-wrap:anywhere')
 const cards=make('div','','display:grid;gap:9px;min-width:0')
 const info=make('small','Self-contained GLB 2.0 • 64 MiB max. Local library. Project JSON references files by hash. Reimport your GLBs on another device.','font:11px/1.5 system-ui')
 root.append(drop,file,query,result,cards,info);panel.replaceChildren(root)
 let models=[],pending=false,queue=[],closed=false
 function warn(text){result.textContent=text;message(text)}
 async function process(){
   if(pending||!queue.length)return
   pending=true
   let renderer
   try{
     const T=await import('three')
     renderer=new T.WebGLRenderer({antialias:true,alpha:true})
     renderer.setSize(144,144,false)
     while(!closed&&queue.length&&root.isConnected){
       const {item,show,fail,card}=queue.shift()
       if(!card.isConnected)continue
       try{
         const cached=previews.get(item.id)||await thumbnail(T,renderer,item)
         if(previews.size>24)previews.delete(previews.keys().next().value);previews.set(item.id,cached);show(cached)
       }catch(e){fail(e.message)}
       await new Promise(r=>setTimeout(r,55))
     }
   }catch(e){warn('Preview unavailable • '+e.message)}
   finally{renderer?.dispose();renderer?.forceContextLoss();pending=false}
 }
 function draw(){
   const list=models.filter(a=>a.name.toLowerCase().includes(query.value.toLowerCase().trim()))
   result.textContent=list.length+' models • Local library'
   queue=[];cards.replaceChildren()
   for(const item of list){
     const card=make('div','','background:#201518;border:1px solid #333d49;border-radius:7px;padding:8px;min-width:0')
     const name=make('b',item.name,'display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px')
     const img=make('img','','width:78px;height:78px;object-fit:contain;background:radial-gradient(#445267,#311b20);border-radius:6px')
     img.alt='';name.title=item.name
     const line=make('div','','display:flex;align-items:center;gap:9px;margin:6px 0')
     const stats=make('div',(item.bundled?'Bundled':'Imported')+' • '+(item.bytes<1048576?Math.ceil(item.bytes/1024)+' KB':(item.bytes/1048576).toFixed(1)+' MB')+'\n'+item.triangles.toLocaleString()+' tris\n'+item.materials+' mats • '+item.images+' maps\n'+item.clips.length+' clips','white-space:pre-line;font-size:11px;line-height:1.55;color:#acbfd4')
     stats.title=item.clips.join(', ')
     const size=make('div','Loading preview…','font-size:11px;color:#a3b3c4;margin-bottom:7px')
     const row=make('div','','display:flex;gap:6px')
     const show=preview=>{img.src=preview.url;size.textContent=preview.size+' units';for(const b of row.children)b.disabled=false}
     const fail=text=>{size.textContent='Preview failed • '+text;size.style.color='#fbb398'}
     line.append(img,stats)
     for(const [label,fn] of [['Place',place],['Replace',replace]]){
       const action=make('button',label,'flex:1;border:1px solid #965728;background:#4b1623;color:#ffe2a7')
       action.disabled=true
       action.onclick=async()=>{try{await fn({...item})}catch(e){warn(e.message)}}
       row.append(action)
     }
     card.append(name,line,size,row);cards.append(card)
     if(previews.has(item.id))show(previews.get(item.id))
     else queue.push({item,show,fail,card})
   }
   process()
 }
 async function upload(f){
   if(!f||drop.disabled)return
   if(!/\.glb$/i.test(f.name)||f.size>64*1024*1024)return warn('Choose a .glb file up to 64 MiB')
   drop.disabled=true;result.textContent='Checking '+f.name+'…'
   try{
     const item=await read(await fetch(endpoint,{method:'POST',headers:{'Content-Type':'model/gltf-binary','X-Asset-Name':encodeURIComponent(f.name)},body:f}))
     models=[item,...models.filter(x=>x.id!==item.id)]
     query.value='';draw();message('Imported '+item.name)
   }catch(e){warn(e.message)}
   finally{drop.disabled=false;file.value=''}
 }
 drop.onclick=()=>file.click();file.onchange=()=>upload(file.files[0])
 drop.ondragover=e=>e.preventDefault()
 drop.ondrop=e=>{e.preventDefault();upload(e.dataTransfer.files[0])}
 query.oninput=draw
 fetch(endpoint).then(read).then(items=>{if(!closed){models=items;draw()}}).catch(e=>warn(e.message))
 return ()=>{closed=true;queue=[]}
}
