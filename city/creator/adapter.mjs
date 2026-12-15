// Runs in the private editor and local preview only. All source changes are in memory.
export function transformSource(filename,source) {
  const file=filename.split(/[\\/]/).pop().split('?')[0];
  function patch(find,replace){
    const result=source.replaceAll(find,replace);
    if(result===source)throw Error('Wonderland revision mismatch in '+file+': '+find);
    source=result;
  }
  if(file==='wonderland-night.mjs'&&source.includes('const ready = Promise.all([')){
    // Preserve snow, string lights, neon and the sprite crowds. Omit redundant actors
    // at creation time, before their colliders and animation mixers are registered.
    const i=source.indexOf('const ready = Promise.all([');
    const j=source.indexOf('function update(dt)',i);
    if(i<0||j<i)throw Error('Night actor setup changed');
    source=source.slice(0,i)+'const ready=Promise.resolve();\n'+source.slice(j);
    source=source.replace(/  loadAttachedAnimation\('walking'\).*;/,'');
  }
  if(file==='wonderland-mission01-game.mjs'){
    patch('mesh,transforms,bounds,indices,destroyed}', 'mesh,transforms,bounds,indices,destroyed,hidden}');
    patch('if(destroyed?.has(i))continue;', 'if(hidden?.has(i)||destroyed?.has(i))continue;');
    patch('distance(vehicle,0,-37)','distance(vehicle,points.queen.x,points.queen.z)');
    patch('distance(alice,1,-344)','distance(alice,points.guard.x,points.guard.z)');
    patch("const end=story==='guard'?-337:story==='rabbit'?-290:story==='car'?-282:57;",
          "const end=story==='guard'?Math.max(-337,points.guard.z+7):story==='rabbit'?Math.max(-290,points.rabbit.z+4):story==='car'?Math.max(-282,vehicle.z+5):57;");
    patch("{x:0,z:-37,name:'Card Tower'}","{...points.queen,name:'Card Tower'}");
    patch('tossedKeys.position.set(1-k,2+Math.sin(k*Math.PI)*1.5,-294+7*k)',
      'tossedKeys.position.set(points.rabbit.x*(1-k)+vehicle.x*k,2+Math.sin(k*Math.PI)*1.5,points.rabbit.z*(1-k)+vehicle.z*k)');
    patch('placeOnFoot({x:0,y:0,z:-350});','placeOnFoot({x:0,y:0,z:-350});scene.userData.vcaRestart?.();');
  }
  if(file==='ult-kingdom.mjs'){
    patch('guard.position.set(2,0,-37)','guard.position.set(queen.x+2,0,queen.z)');
  }
  if(file==='ult-damage.mjs'){
    patch('return {update,reset,nearest,snapshot,registerMarket,repel};',
      'return {update,reset,nearest,snapshot,registerMarket,repel,get vcaTargets(){return initialized?all:null},vcaRefresh(){targets=null;cost=structures.reduce((v,o)=>v+(o.vcaDisabled?0:o.weight),0)}};');
    source=source.replaceAll('if(o.broken||o.market)continue;', 'if(o.broken||o.market||o.vcaDisabled)continue;');
    patch('if(!o.broken){','if(!o.broken&&!o.vcaDisabled){');
    patch('filter(o=>!o.broken)','filter(o=>!o.broken&&!o.vcaDisabled)');
    source=source.replace(/function breakItem\(o,([^)]*)\)\{/, 'function breakItem(o,$1){if(o.vcaDisabled)return;');
  }
  return source;
}

const keyFor=o=>[o.name||o.type,...o.position.toArray().map(x=>Math.round(x*100))].join('_').replace(/[^a-z0-9_]+/gi,'-');
const categories={castle:'Card House',teaGardenArch:'Tea Garden Arch',candyCaneFence:'Candy Cane Fence'};

export function connect(ctx){
  const {T,scene,queen,alice,car,vehicle,castBounds,points,streetBatches=[],crashProps=[],districtDressing}=ctx;
  const items=new Map(), known=new WeakMap(), edits=new Map(), deferred=new Set();
  const bound=new WeakMap(), aliases=new Map();
  function register(id,name,category,object,info={}){
    if(!object||known.has(object))return;
    object.updateMatrix();
    const initial=object.matrix.clone();
    const row={id,name,category,object,...info};
    known.set(object,row);
    items.set(id,row);
    bound.set(row,{initial,offset:initial.clone().invert(),size:object.scale.clone()});
    return row;
  }
  function inspectBatches(){
    for(const batch of streetBatches){
      const {mesh,bounds,transforms}=batch;
      const kind=mesh.userData.fractureKey;
      if(!categories[kind]||known.has(mesh))continue;
      known.set(mesh,true);
      for(let i=0;i<bounds.length;i++){
        const id='district/'+kind+'/'+i;
        let row=items.get(id);
        if(!row){
          const p=new T.Group();
          p.name=categories[kind]+' '+(i+1);
          p.userData.vcaEditor=true;
          new T.Matrix4().fromArray(transforms,16*i).decompose(p.position,p.quaternion,p.scale);
          scene.add(p);
          row=register(id,p.name,'Buildings',p,{mesh,batches:[],index:i});
          // cullStreets repacks visible instances each frame.
          Object.defineProperty(row,'instanceId',{get:()=>batch.indices.indexOf(i)});
        }
        row.batches.push(batch);
      }
    }
  }
  function collect(){
    register('story/queen','Queen of Hearts','Characters',queen.g);
    register('player/alice','Alice','Characters',alice.g);
    register('player/car','Queen’s Roadster','Vehicles',car.g);
    const wood=ctx.wood;
    register('story/guard','Spade Sentinel','Characters',wood?.getObjectByName('Woodland spade'));
    register('story/rabbit','Timekeeper Rabbit','Characters',wood?.getObjectByName('Woodland rabbit'));
    register('story/dragon','Mossbelly Dragon','Characters',wood?.getObjectByName('Woodland dragon'));
    register('landmark/tower','Queen’s Card Tower','Buildings',ctx.castleAnchor);
    register('landmark/tea','Tea Cart','Buildings',ctx.teaCartAnchor);
    register('landmark/garden','Queen’s Tea Garden','Buildings',ctx.gardenAnchor);
    for(const [i,prop] of crashProps.entries())
      register('prop/'+i,prop.kind+' '+(i+1),'Props',prop.root,{prop});
    inspectBatches();
    for(const o of scene.children){
      if(o===wood||known.has(o)||o.userData.vcaEditor||o.userData.vcaOwned||o.isCamera||o.isHelper)continue;
      if(o.name.startsWith('Graham Cracker Dragon Castle')){
        register('landmark/keep','Graham Cracker Keep','Buildings',o);continue;
      }
      if(o.name.startsWith('Graham Cracker Watchtower')){
        register('landmark/watchtower','Graham Cracker Watchtower','Buildings',o);continue;
      }
      if(!o.isLight&&!o.visible&&!o.name)continue;
      if(!o.isLight&&!o.name&&!o.children.length&&!o.geometry)continue;
      const k=keyFor(o),n=(aliases.get(k)||0)+1;
      aliases.set(k,n);
      const label=o.name||o.geometry?.type?.replace('Geometry','')||o.type;
      const cat=o.isLight?'Lights':o.isPoints||o.isSprite?'Effects':o.isInstancedMesh?'Batches':'World';
      register('scene/'+k+'/'+n,label+(n>1?' '+n:''),cat,o);
    }
    return [...items.values()];
  }

  // Transform from the original authoring pose on every edit, including undo.
  // Never compound rotations or scale ratios.
  function place(row){
    const {object:o,id}=row;
    const {x,z}=o.position;
    const {offset,size}=bound.get(row);
    o.updateMatrix();o.updateMatrixWorld(true);
    const delta=o.matrix.clone().multiply(offset);
    const scale=Math.max(Math.abs(o.scale.x/size.x),Math.abs(o.scale.z/size.z));
    if(id==='story/queen'){
      Object.assign(queen,{x,z});
      Object.assign(points.queen,{x,z});
    }
    const n=['story/guard','story/rabbit','story/dragon'].indexOf(id);
    if(n!==-1){
      if(n<2)Object.assign(n?points.rabbit:points.guard,{x,z});
      Object.assign(castBounds[n],{x,z,radius:[.6,.95,3.3][n]*scale});
    }
    if(id==='player/alice'){
      Object.assign(alice,{x,z,angle:o.rotation.y});
      if(ctx.playerMotion)Object.assign(ctx.playerMotion,{x,z,angle:o.rotation.y,y:o.position.y});
    }
    if(id==='player/car'){
      const parked=ctx.footBlockers?.find(b=>b.radius===1.18&&b.height===1.65);
      if(parked)Object.assign(parked,{x,z});
      Object.assign(vehicle,{x,z,angle:o.rotation.y});
    }
    if(row.prop){
      const data=bound.get(row);
      data.radius??=row.prop.radius;
      Object.assign(row.prop,{x,z,radius:data.radius*scale});
    }
    if(id==='landmark/keep')Object.assign(districtDressing.dragonCastle,{x,z});
    if(id==='landmark/watchtower')Object.assign(districtDressing.watchtower,{x,z});
    for(const batch of row.batches||[]){
      const i=row.index;
      o.matrix.toArray(batch.transforms,16*i);
      batch.bounds[i].copy(batch.mesh.geometry.boundingSphere).applyMatrix4(o.matrix);
      batch.mesh.boundingSphere=null;
      batch.indices.fill(-1);
      (batch.hidden??=new Set())[o.visible?'delete':'add'](i);
    }
    if(row.batches||row.prop||id.startsWith('landmark/')){
      if(ctx.damage?.vcaTargets)syncTarget(row,delta,scale);
      else deferred.add(row);
    }
  }

  function syncTarget(row,delta,scale){
    const data=bound.get(row),o=row.object;
    const target=data.target??=ctx.damage.vcaTargets.find(t=>t.roots.some(r=>r.root===o)||
      t.batches.some(b=>b.index===row.index&&row.batches?.includes(b.batch)));
    if(!target)return;
    data.solids??=target.solids.map(b=>({...b}));
    if(target.matrix){
      // Source matrix may have been sampled after an override was already applied.
      if(row.batches)target.matrix.copy(o.matrix);
      else o.traverse(m=>{if(m.material===target.material)target.matrix.copy(m.matrixWorld)});
    }
    target.x=o.position.x;target.z=o.position.z;
    target.vcaDisabled=!o.visible;
    target.solids.forEach((b,i)=>{
      const orig=data.solids[i];
      const p=new T.Vector3(orig.x,0,orig.z).applyMatrix4(delta);
      Object.assign(b,{x:p.x,z:p.z,radius:o.visible?orig.radius*scale:0});
      if(orig.height)b.height=orig.height*Math.abs(o.scale.y/data.size.y);
      if(!o.visible){b.x=1e6;b.z=1e6}
    });
    ctx.damage.vcaRefresh();
  }
  function apply(item,state){
    const row=items.get(typeof item==='string'?item:item.id);
    if(!row||!bound.has(row))return;
    const o=row.object;
    if(state.position)o.position.fromArray(state.position);
    if(state.rotation)o.rotation.fromArray(state.rotation);
    if(state.scale)o.scale.fromArray(state.scale);
    if(typeof state.visible==='boolean')o.visible=state.visible;
    edits.set(row,{position:o.position.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray(),visible:o.visible});
    place(row);
  }
  scene.userData.vcaRestart=()=>{for(const [row,s] of edits)apply(row,s)};
  function tick(){
    if(deferred.size&&ctx.damage?.vcaTargets){
      for(const row of deferred)place(row);
      deferred.clear();
    }
  }
  return {list:collect,apply,tick};
}
