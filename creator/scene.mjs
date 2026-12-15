import * as T from 'three'
import {createScene} from '../sample/sample.mjs'
import {startEditor} from './runtime.mjs'


const host=window.parent.vca, canvas=document.getElementById('view')
if(!host)location.replace('./index.html')
else boot().catch(e=>host.fail(e.message))

async function boot(){
 const editing=host.mode==='edit'
 const sceneRuntime=await createScene({T,canvas,editing,project:host.project})
 const {scene,camera,renderer,play,snapshot}=sceneRuntime
 const ctx={...sceneRuntime,T,host,blockers:[],footBlockers:[],DRIVE:{top:16.5,steerLow:1.95},
  draw(){},
  play(dt,now){
   play(dt,now)
   const state=snapshot()
   host.observe(state,eventState,now,state.mode==='car',toast)
  }}
 const eventState={route:'local',points:0}
 const notice=document.createElement('div')
 notice.style.cssText='position:fixed;top:26%;left:50%;transform:translateX(-50%);background:#36121a;color:#fbd88c;padding:10px;border:1px solid #c69947;pointer-events:none'
 let hide
 function toast(text,seconds){
  clearTimeout(hide);notice.textContent=text;document.body.append(notice)
  hide=setTimeout(()=>notice.remove(),seconds*1000)
 }
 function resize(){
  camera.aspect=innerWidth/Math.max(1,innerHeight)
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight,false)
 }
 resize()
 addEventListener('resize',resize)
 let ended=false,previous=0
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  if(ended)return
  renderer.setAnimationLoop(null)
  host.fail('Graphics interrupted. Reload the viewport to keep editing.')
 })
 const api=startEditor(ctx)
 addEventListener('pagehide',()=>{
  ended=true
  renderer.setAnimationLoop(null)
  api.controls?.dispose()
  sceneRuntime.dispose?.()

  renderer.forceContextLoss()
 },{once:true})
 document.addEventListener('visibilitychange',()=>{previous=0})
 renderer.setAnimationLoop(now=>{
  if(document.hidden||ended)return
  try{
   const dt=previous?Math.min(.06,(now-previous)/1000):0
   previous=now
   if(!api.frame(dt,now)){
    api.beforeRender()
    renderer.render(scene,camera)
   }
  }catch(error){
   renderer.setAnimationLoop(null)
   host.fail(error.message)
  }
 })
}
