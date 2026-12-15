import { TransformControls } from './TransformControls.js';

// The host pauses the game loop before handing us its camera and canvas.
// Use the same renderer to preserve all of the game's shading and scene assets.
export function viewport({T,scene,camera,renderer,list,onSelect,onStart,onChange,onEnd}) {
  const canvas=renderer.domElement;
  const events=new AbortController();
  const watch=(target,type,handler)=>target.addEventListener(type,handler,
    {signal:events.signal,capture:true,passive:false});
  const original={
    position:camera.position.clone(), rotation:camera.rotation.clone(),
    fov:camera.fov, cursor:canvas.style.cursor, touchAction:canvas.style.touchAction,
    tab:canvas.getAttribute('tabindex')
  };
  const controls=new TransformControls(camera,canvas);
  // Route pointers ourselves so Orbit, fly, pick and transform never share a drag.
  controls.disconnect();
  controls.setSize(0.82);
  const gizmo=controls.getHelper();
  const bounds=new T.Box3(), outline=new T.Box3Helper(bounds,0x63dcff);
  outline.material.depthTest=false;
  outline.material.transparent=true;
  outline.material.opacity=0.86;
  outline.material.toneMapped=false;
  outline.renderOrder=900;
  outline.visible=false;
  for (const helper of [gizmo,outline]) {
    helper.userData.vcaEditor=true;
    scene.add(helper);
  }
  canvas.tabIndex=0;
  canvas.style.touchAction='none';
  canvas.style.cursor='default';
  const target=new T.Vector3(0,1.95,-37);
  camera.position.set(-3.3,3.5,-42.6);
  camera.rotation.order='YXZ';
  camera.fov=54;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  const ray=new T.Raycaster(), pointer=new T.Vector2();
  const dir=new T.Vector3(), delta=new T.Vector3(), size=new T.Vector3();
  const tm=new T.Matrix4(), part=new T.Box3();
  const keys=new Set();
  let selected=null, drag=null, snap=false, ctrl=false;

  function measure(item){
    bounds.makeEmpty();
    const root=item.object;
    root.updateWorldMatrix(true,true);
    // A batch can contain a whole district. Outline just the selected instance.
    if(item.batches?.length){
      // Offscreen instances aren't in the packed draw buffers. The proxy remains
      // authoritative for framing even before the next culling pass.
      for(const {mesh} of item.batches){
        mesh.updateWorldMatrix(true,false);
        if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
        tm.multiplyMatrices(mesh.matrixWorld,root.matrix);
        bounds.union(part.copy(mesh.geometry.boundingBox).applyMatrix4(tm));
      }
    }else if(item.mesh && item.instanceId>=0 && item.instanceId<item.mesh.count){
      const m=item.mesh;
      m.updateWorldMatrix(true,false);
      m.getMatrixAt(item.instanceId,tm);
      if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
      bounds.copy(m.geometry.boundingBox).applyMatrix4(tm.premultiply(m.matrixWorld));
    }else{
      root.traverseVisible(o=>{
        if(!o.isMesh || o.userData.vcaEditor) return;
        const source=o.isInstancedMesh||o.isSkinnedMesh ? o : o.geometry;
        if(!source.boundingBox)source.computeBoundingBox?.();
        if(source.boundingBox)bounds.union(part.copy(source.boundingBox).applyMatrix4(o.matrixWorld));
      });
    }
    if(bounds.isEmpty() || !Number.isFinite(bounds.max.x)){
      bounds.setFromCenterAndSize(root.getWorldPosition(dir),size.setScalar(1));
    }
  }
  function select(item){
    selected=item??null;
    outline.visible=!!item;
    if(!item){controls.detach();return;}
    measure(item);
    controls.attach(item.object);
    controls.enabled=true;
  }
  function focus(item=selected){
    if(!item)return;
    measure(item);
    bounds.getCenter(target);
    const radius=Math.max(0.9,bounds.getSize(size).length()/2);
    const halfFov=camera.fov*Math.PI/360;
    const halfAngle=Math.min(halfFov,Math.atan(camera.aspect*Math.tan(halfFov)));
    const distance=T.MathUtils.clamp(radius*1.15/Math.sin(halfAngle),3,180);
    camera.getWorldDirection(dir);
    if(item.extra)dir.set(-.35,-.58,-1).normalize();
    if(item.kind==='terrain'||item.kind==='road')dir.set(0,-1,-.24).normalize();
    if(item.id==='landmark/keep')dir.set(1,-.46,-.36).normalize();
    if(item.id==='story/queen')dir.set(3.3,-1.55,5.6).normalize();
    camera.position.copy(target).addScaledVector(dir,-distance);
    if(item.id==='review')camera.position.copy(target).add(new T.Vector3(4,14,8))
    camera.lookAt(target);
    camera.updateMatrixWorld();
    if(selected && selected!==item)measure(selected);
  }

  function pick(){
    const roots=new Map(), instances=new Map();
    for(const item of list()){
      if(item.batches?.length){
        for(const {mesh,indices} of item.batches){
          const packed=indices.indexOf(item.index);
          if(packed<0||packed>=mesh.count)continue;
          if(!instances.has(mesh))instances.set(mesh,new Map());
          instances.get(mesh).set(packed,item);
        }
      }else if(item.mesh && Number.isInteger(item.instanceId)){
        if(!instances.has(item.mesh))instances.set(item.mesh,new Map());
        instances.get(item.mesh).set(item.instanceId,item);
      }else roots.set(item.object,item);
    }
    // Ignore invisible and editor-only geometry, including the gizmo's hit areas.
    const candidates=[];
    scene.traverseVisible(o=>{
      if(!(o.isMesh||o.isSprite)||o.material?.visible===false||o.material?.opacity===0)return;
      if(instances.has(o)){candidates.push(o);return;}
      for(let p=o;p&&p!==scene;p=p.parent){
        if(p.userData.vcaEditor)return;
        if(roots.has(p)){candidates.push(o);return;}
      }
    });
    ray.layers.mask=camera.layers.mask;
    ray.setFromCamera(pointer,camera);
    for(const hit of ray.intersectObjects(candidates,false)){
      const instance=instances.get(hit.object)?.get(hit.instanceId);
      if(instance)return instance;
      for(let p=hit.object;p;p=p.parent)if(roots.has(p))return roots.get(p);
    }
    return null;
  }
  function updateSnap(){
    const active=snap||ctrl;
    controls.setTranslationSnap(active?0.5:null);
    controls.setRotationSnap(active?Math.PI/12:null);
    controls.setScaleSnap(active?0.1:null);
  }
  controls.addEventListener('mouseDown',()=>onStart());
  controls.addEventListener('objectChange',()=>{
    onChange();
    if(selected)measure(selected);
  });
  controls.addEventListener('mouseUp',()=>onEnd());
  function coords(e,button=e.button){
    const b=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
    pointer.button=button;
    camera.updateMatrixWorld();
    return pointer;
  }
  function consume(e){e.preventDefault();e.stopImmediatePropagation();}
  const fingers=new Map()
  function pair(){
    const [a,b]=fingers.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  function down(e){
    consume(e);
    if(e.pointerType==='touch'){
      if(fingers.size===2||drag?.type==='transform')return
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(fingers.size===2){
        canvas.setPointerCapture(e.pointerId)
        drag={type:'pinch',...pair()}
        return
      }
    }
    if(drag)return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    let type='pick';
    if(e.button===2)type='fly';
    else if(e.button===1)type='pan';
    else if(e.altKey)type='orbit';
    else if(selected){
      updateSnap();
      gizmo.updateMatrixWorld(true);
      controls.pointerHover(coords(e));
      if(controls.axis){
        controls.pointerDown(pointer);
        if(controls.dragging)type='transform';
      }
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,type,moved:0};
    canvas.style.cursor=type==='fly'?'crosshair':type==='pick'?'default':'grabbing';
  }
  function move(e){
    consume(e);
    const finger=fingers.get(e.pointerId)
    if(finger){
      finger.x=e.clientX;finger.y=e.clientY
      if(drag?.type==='pinch'){
        const next=pair(),distance=camera.position.distanceTo(target)
        const units=2*distance*Math.tan(camera.fov*Math.PI/360)/Math.max(1,canvas.clientHeight)
        delta.set((drag.x-next.x)*units,(next.y-drag.y)*units,0).applyQuaternion(camera.quaternion)
        target.add(delta)
        camera.position.copy(target).addScaledVector(camera.getWorldDirection(dir),-T.MathUtils.clamp(distance*drag.span/next.span,.5,200))
        Object.assign(drag,next)
        return
      }
    }
    if(!drag){
      if(selected){
        controls.pointerHover(coords(e));
        canvas.style.cursor=controls.axis?'grab':'default';
      }
      return;
    }
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.moved+=Math.hypot(dx,dy);
    if(finger&&drag.type==='pick'&&drag.moved>=5)drag.type='orbit'
    drag.x=e.clientX;drag.y=e.clientY;
    const distance=target.distanceTo(camera.position);
    if(drag.type==='transform'){
      controls.pointerMove(coords(e,-1));
    }else if(drag.type==='pan'){
      const scale=2*distance*Math.tan(camera.fov*Math.PI/360)/canvas.clientHeight;
      delta.set(-dx*scale,dy*scale,0).applyQuaternion(camera.quaternion);
      camera.position.add(delta);
      target.add(delta);
    }else if(drag.type==='orbit'||drag.type==='fly'){
      camera.rotation.set(T.MathUtils.clamp(camera.rotation.x-dy*.004,-1.56,1.56),
        camera.rotation.y-dx*.004,0,'YXZ');
      camera.getWorldDirection(dir);
      if(drag.type==='orbit')camera.position.copy(target).addScaledVector(dir,-distance);
      else target.copy(camera.position).addScaledVector(dir,distance);
    }
  }
  function release(e){
    if(e)consume(e);
    if(!e)fingers.clear()
    else if(fingers.delete(e.pointerId)&&drag?.type==='pinch'){
      const [id,point]=fingers.entries().next().value
      drag={id,...point,type:'orbit',moved:6}
      return
    }
    if(!e&&drag?.type==='pinch'){drag=null;keys.clear();return}
    if(!drag || (e&&e.pointerId!==drag.id))return;
    const ending=drag;drag=null;
    if(ending.type==='transform')controls.pointerUp({button:0});
    if(ending.type==='pick' && e?.type==='pointerup' && ending.moved<5){
      coords(e);
      onSelect(pick());
    }
    if(canvas.hasPointerCapture(ending.id))canvas.releasePointerCapture(ending.id);
    canvas.style.cursor='default';
    keys.clear();
  }
  watch(canvas,'pointerdown',down);
  watch(canvas,'pointermove',move);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])watch(canvas,event,release);
  watch(canvas,'contextmenu',consume);
  watch(canvas,'dblclick',e=>{consume(e);focus();});
  watch(canvas,'wheel',e=>{
    consume(e);
    if(drag?.type==='transform')return;
    const distance=camera.position.distanceTo(target);
    const ticks=T.MathUtils.clamp(e.deltaY*(e.deltaMode===1?16:1),-240,240);
    const next=T.MathUtils.clamp(distance*Math.exp(ticks*.0015),.5,200);
    camera.position.copy(target).addScaledVector(camera.getWorldDirection(dir),-next);
  });
  function key(e){
    if(ctrl!==e.ctrlKey){ctrl=e.ctrlKey;updateSnap();}
    if(drag?.type==='fly'&&/^(Key[WASDQE]|ShiftLeft|ShiftRight)$/.test(e.code)){
      consume(e);
      if(e.type==='keydown')keys.add(e.code);
      else keys.delete(e.code);
    }
  }
  watch(window,'keydown',key);
  watch(window,'keyup',key);
  watch(window,'blur',()=>{release();ctrl=false;updateSnap();});
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  function update(dt){
    if(drag?.type==='fly'&&keys.size){
      const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?55:13;
      delta.set(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).applyQuaternion(camera.quaternion);
      delta.y+=axis('KeyE','KeyQ');
      delta.normalize().multiplyScalar(speed*Math.min(.05,dt));
      camera.position.add(delta);
      target.add(delta);
    }
    if(selected){
      if(!controls.dragging)measure(selected);
      gizmo.visible=outline.visible=selected.object.visible;
    }
  }
  function dispose(){
    release();
    events.abort();
    controls.detach();
    scene.remove(gizmo,outline);
    controls.dispose();
    outline.dispose();
    canvas.style.cursor=original.cursor;
    canvas.style.touchAction=original.touchAction;
    if(original.tab===null)canvas.removeAttribute('tabindex');
    else canvas.setAttribute('tabindex',original.tab);
    camera.position.copy(original.position);
    camera.rotation.copy(original.rotation);
    camera.fov=original.fov;
    camera.updateProjectionMatrix();
  }
  return {update,select,focus,dispose,mode:value=>controls.setMode(value),
    space:value=>controls.setSpace(value),snap:value=>{snap=value;updateSnap();},
    get flying(){return drag?.type==='fly';}};
}
