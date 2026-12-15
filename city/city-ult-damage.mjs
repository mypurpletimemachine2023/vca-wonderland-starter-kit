import {separatePatrol} from './cheshire-police.mjs'
import cells from './ult-fragments.mjs';

// Reuse all source attributes (including normals, UVs and authored texture maps).
// Only triangle indices differ. Each part rotates about its own local center.
function fragments(T,mesh,key){
  const g=mesh.geometry, recipe=cells[key];
  if(!recipe||!g.index||g.index.count!==recipe.triangles*3)return [];
  // A single typed allocation per shard, with the exact original triangle order.
  const labels=atob(recipe.labels),offsets=new Uint32Array(12);
  for(let i=0;i<recipe.triangles;i++)offsets[(labels.charCodeAt(i>>1)>>((i&1)*4))&15]+=3;
  const indices=g.index.array,sets=Array.from(offsets,n=>new indices.constructor(n));
  offsets.fill(0);
  if(!g.boundingSphere)g.computeBoundingSphere();
  for(let i=0;i<recipe.triangles;i++){
    const id=(labels.charCodeAt(i>>1)>>((i&1)*4))&15;
    const part=sets[id],j=offsets[id];
    part[j]=indices[3*i];part[j+1]=indices[3*i+1];part[j+2]=indices[3*i+2];
    offsets[id]+=3;
  }
  return sets.map(set=>{
    const shard=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))shard.setAttribute(name,attr);
    shard.setIndex(new T.BufferAttribute(set,1));
    // All pieces share the source position buffer. Avoid scanning it twelve
    // times on the first impact when Three sorts the new draw calls.
    shard.boundingSphere=g.boundingSphere.clone();
    const center=new T.Vector3(),v=new T.Vector3();
    for(const i of set)center.add(v.fromBufferAttribute(g.attributes.position,i));
    return {geometry:shard,center:center.divideScalar(set.length)};
  });
}

function createDebris(T,scene,reduced){
  const mobile=globalThis.matchMedia?.('(pointer: coarse)').matches;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  let seed=42;
  const shards=[],particles=[],scratch=new T.Object3D();
  const rot=new T.Quaternion(),angles=new T.Euler(),delta=new T.Vector3();
  const chunks=mobile?24:48;
  for(let i=0;i<chunks;i++)shards.push({
    body:null,origin:new T.Vector3(),relative:new T.Vector3(),v:new T.Vector3(),spin:new T.Vector3(),
    scale:new T.Vector3(),q:new T.Quaternion(),life:0
  });
  let slot=0;
  const crackers=[0xc96d30,0xe5a954,0x94481f],icing=[0xffecdd,0xffcce2,0xffffff],
        sprinkles=[0xff125a,0x72efee,0x8eff56,0xffbc02,0xfb8cff],cards=[0xb32c55,0xece6ba,0x411b64,0xefe2bd],
        glass=[0x95e4ff,0xcefdfa,0x2caaa8],leaf=[0x094837,0x62b07d,0xffffff,0xb73046];
  function pool(geometry,size,shape,palette){
    const n=mobile?size:2*size;
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),n);
    m.name='Candy fragments';m.visible=false;m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0,new T.Color());scene.add(m);
    particles.push({m,shape,palette,next:0,entries:Array.from({length:n},()=>({
      p:new T.Vector3(),v:new T.Vector3(),color:new T.Color(),spin:0,size:0,life:0
    }))});
  }
  pool(new T.DodecahedronGeometry(.5),54,[1,.4,.78],crackers);
  pool(new T.SphereGeometry(.5,6,4),36,[1,.65,1],icing);
  pool(new T.BoxGeometry(),82,[.23,1,.23],sprinkles);
  pool(new T.BoxGeometry(),28,[.7,1,.06],cards);
  function burst(item,vehicle,scale){
    const card=item.kind==='castle'||item.kind==='tower';
    const tree=['winter-tree','fir','rosewood','hedge','roses'].includes(item.kind);
    for(const [i,pool] of particles.entries()){
      const colors=i===0&&tree?leaf:i===0&&item.kind==='glass'?glass:pool.palette;
      const count=Math.ceil([14,12,26,card?18:3][i]*scale*(reduced?.35:1));
      for(let j=0;j<count;j++){
        const a=pool.entries[pool.next++%pool.entries.length];
        const ang=random()*Math.PI*2, speed=(2+random()*6)*Math.sqrt(scale);
        a.p.set(item.x+(random()-.5)*scale,.55+random()*scale*1.9,item.z+(random()-.5)*scale);
        a.v.set(Math.cos(ang)*speed+vehicle.vx*.16,3+random()*6,Math.sin(ang)*speed+vehicle.vz*.16);
        a.color.setHex(colors[j%colors.length]);a.spin=random()*9+3;
        a.size=(.25+random()*.65)*[.95,.63,.29,.89][i]*Math.sqrt(scale);
        a.life=(1+random()*.75)*(reduced?.55:1);
      }
    }
  }
  function split(item,velocity){
    for(const {geometry,center} of item.parts||[]){
      const s=shards[slot++%shards.length];
      if(!s.body){
        s.body=new T.Mesh(geometry,item.material);
        s.body.frustumCulled=false; s.body.name='Fractured '+item.kind;
        scene.add(s.body);
      }
      s.body.visible=true;s.body.geometry=geometry;s.body.material=item.material;
      item.matrix.decompose(s.origin,s.q,s.scale);
      s.relative.copy(center).multiply(s.scale);
      s.origin.copy(center).applyMatrix4(item.matrix);
      const a=Math.atan2(s.origin.x-item.x,s.origin.z-item.z),speed=2+random()*4;
      s.v.set(Math.sin(a)*speed+velocity.vx*.12,random()*4,Math.cos(a)*speed+velocity.vz*.12);
      s.spin.set(random()-.5,random()-.5,random()-.5).multiplyScalar(reduced?.35:2.7);
      s.life=1.65;
    }
  }
  function update(dt,camera){
    for(const s of shards){
      if(s.life<=0)continue;
      s.life-=dt;
      if(s.life<=0){s.body.visible=false;continue}
      s.v.y-=30*dt;s.origin.addScaledVector(s.v,dt);
      if(s.origin.y<.3){s.origin.y=.3;s.v.y=Math.abs(s.v.y)*.14;s.v.x*=.9;s.v.z*=.9}
      const k=1.65-s.life;
      rot.setFromEuler(angles.set(s.spin.x*k,s.spin.y*k,s.spin.z*k));
      s.body.quaternion.copy(s.q).premultiply(rot);
      const dissolve=Math.min(1,s.life/.7)*Math.max(.14,1-k*.75);
      s.body.scale.copy(s.scale).multiplyScalar(dissolve);
      delta.copy(s.relative).applyQuaternion(s.body.quaternion);
      s.body.position.copy(s.origin).addScaledVector(delta,-dissolve);
    }
    for(const {m,shape,entries} of particles){
      let n=0;
      for(const e of entries){
        if(e.life<=0)continue;
        e.life-=dt;e.v.y-=16*dt;e.p.addScaledVector(e.v,dt);
        if(e.p.y<.2){e.p.y=.2;e.v.y=Math.abs(e.v.y)*.33;e.v.x*=.85;e.v.z*=.85}
        const depth=camera?(camera.position.x-e.p.x)*camera.matrixWorld.elements[8]+(camera.position.y-e.p.y)*camera.matrixWorld.elements[9]+(camera.position.z-e.p.z)*camera.matrixWorld.elements[10]:10
        if(depth<1.1)continue
        scratch.position.copy(e.p);
        const k=e.life*e.spin;scratch.rotation.set(k,k*.6,k*.8);
        scratch.scale.fromArray(shape).multiplyScalar(e.size*Math.min(1,(depth-1.1)*.22,Math.max(0,e.life)*3));
        scratch.updateMatrix();m.setMatrixAt(n,scratch.matrix);m.setColorAt(n++,e.color);
      }
      m.visible=n>0;m.count=n;
      if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    }
  }
  function reset(){
    slot=0;seed=42;
    for(const s of shards){s.life=0;if(s.body)s.body.visible=false}
    for(const p of particles){p.next=0;p.m.visible=false;for(const e of p.entries)e.life=0}
  }
  return {update,reset,split,burst,counts:()=>({
 bodies:shards.reduce((n,s)=>n+(s.life>0),0),bodyLimit:shards.length,
 particles:particles.reduce((n,p)=>n+(p.m.visible?p.m.count:0),0),
 particleLimit:particles.reduce((n,p)=>n+p.entries.length,0)
 })};
}

export function createDamage({T,scene,districtReady,blockers,streetBatches,proceduralBuildings,crashProps,
  castleAnchor,teaCartAnchor,gardenAnchor,districtDressing,winterTrees,reducedMotion,onHit,tone}){
  // One shared twelve-frame atlas for all six reusable impact sprites.
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=384
  const ctx=canvas.getContext('2d')
  for(let i=0;i<12;i++){
    const t=i/12
    ctx.save();ctx.translate(64+i%4*128,64+Math.floor(i/4)*128)
    ctx.globalAlpha=1-t*t
    ctx.strokeStyle='#f293ff';ctx.lineWidth=6*(1-t)
    ctx.beginPath();ctx.arc(0,0,8+41*Math.sqrt(t),0,2*Math.PI);ctx.stroke()
    for(let j=0;j<17;j++){
      ctx.save();ctx.rotate(j*2.4+t*.43);ctx.translate(0,7+Math.sqrt(t)*(33+j%4*5))
      ctx.scale((1-t)*5+1,(1-t)*9+1)
      ctx.fillStyle=['#ffffff','#aa41ff','#f186ff'][j%3]
      ctx.beginPath()
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4,r=k%2?.3:1
        ctx.lineTo(r*Math.cos(a),r*Math.sin(a))
      }
      ctx.closePath();ctx.fill();ctx.restore()
    }
    ctx.restore()
  }
  const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace
  atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
  const flashes=Array.from({length:6},()=>{
    const map=atlas.clone();map.repeat.set(.25,1/3)
    const star=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}))
    star.renderOrder=6;star.visible=false;scene.add(star)
    return star
  })
  let cursor=0,soundDelay=0
  function sparkle(x,y,z,police=false){
    if(!Number.isFinite(x+y+z))return
    const s=flashes[cursor++%flashes.length]
    s.position.set(x,y+(police?1.15:0),z);s.visible=true;s.userData.age=0
    s.material.color.set(police?0xffffff:0xffc753)
    s.material.opacity=reducedMotion?.55:.96
    s.scale.setScalar(police?6:4)
    s.material.map.offset.set(0,2/3)
    if(police||soundDelay<=0){
      soundDelay=.11
      tone?.(police?148:87,.24)
      tone?.(police?466:[523,659,784][cursor%3],.17)
    }
  }
  function repel(u,v,units,dt,h){separatePatrol(u,v,units,dt,h,sparkle,reducedMotion)}

  const debris=createDebris(T,scene,reducedMotion);
  const structures=[],all=[],removed=[],recipes=new WeakMap(),wallGroups=new Map();
  let initialized=false,hitCount=0,score=0,cost=0,destroyed=0;
  const d2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
  function item(kind,x,z,weight,solids,hp=1){
    const o={kind,x,z,weight,solids,health:hp,max:hp,broken:false,cd:0,roots:[],batches:[],attached:[],slots:[]};
    all.push(o);if(weight){structures.push(o);cost+=weight}
    return o;
  }
  function at(x,z,radius=.16){
    return blockers.filter(b=>Math.abs(x-b.x)<.025&&Math.abs(z-b.z)<.025&&Math.abs(b.radius-radius)<.025);
  }
  const disc=(x,z,radius,height=4)=>({x,z,radius,height});
  function bind(o,mesh,key,matrix){
    if(!mesh?.geometry)return;
    const g=mesh.geometry;
    if(!recipes.has(g))recipes.set(g,fragments(T,mesh,key));
    o.parts=recipes.get(g);o.matrix=matrix;o.material=mesh.material;
  }
  function attach(o,root,key){
    if(!root)return;
    o.roots.push({root,visible:root.visible});
    root.updateWorldMatrix(true,true);
    root.traverse(m=>{if(m.geometry?.index?.count===cells[key]?.triangles*3)bind(o,m,key,m.matrixWorld.clone())});
  }
  function* build(){
    const byKey=new Map();
    function add(key,obj){
      if(!byKey.has(key))byKey.set(key,[]);
      byKey.get(key).push(obj);
      return obj;
    }
    for(const b of proceduralBuildings){
      if(b.x===49&&(b.z===-21||b.z===7))continue;
      const o=add('castle',item('castle',b.x,b.z,4,at(b.x,b.z,5),2));
      if(b.root.visible)o.roots.push({root:b.root,visible:true});
    }
    const decor=districtDressing;
    for(const a of decor.arches){
      const solids=[-5.5,5.5].flatMap(k=>at(a.x+Math.cos(a.yaw)*k,a.z-Math.sin(a.yaw)*k,.75));
      add('teaGardenArch',item('arch',a.x,a.z,2,solids));
    }
    const keepSolids=blockers.filter(b=>b.radius===3.6&&b.x>=48);
    const keep=item('keep',52,-21,10,keepSolids,3);
    for(const f of decor.fencing){
      const solids=[-3.6,-1.8,0,1.8,3.6].flatMap(k=>at(f.x+Math.cos(f.yaw||0)*k,f.z-Math.sin(f.yaw||0)*k,.55));
      // The outer return at x=60 is beyond the playable edge, so attach it to the Keep.
      const o=add('candyCaneFence',item('fence',f.x,f.z,f.x>57?0:1,solids));
      if(!o.weight){keep.attached.push(o);o.owner=keep}
    }
    yield;
    for(const b of streetBatches){
      const key=b.mesh.userData.fractureKey,entries=byKey.get(key);
      if(!entries)continue;
      b.destroyed=new Set();
      entries.forEach((o,i)=>{
        o.batches.push({batch:b,index:i});
        bind(o,b.mesh,key,new T.Matrix4().fromArray(b.transforms,16*i));
      });
      yield;
    }
    const named=prefix=>scene.children.find(m=>m.name.startsWith(prefix));
    yield;
    attach(keep,named('Graham Cracker Dragon Castle'),'dragonCastle');
    const watch=item('watchtower',54,7,5,at(54,7,5),2);
    yield;
    attach(watch,named('Graham Cracker Watchtower'),'gingerbreadLighthouse');
    yield;
    attach(item('tower',0,-49,8,[disc(0,-49,6.9,32)],3),castleAnchor,'castle');
    yield;
    // The staffed cart is a permanent mission anchor. Only the adjacent
    // confectionery stall participates in structural damage.
    const garden=item('garden',-17,-45,3,[-8.4,8.4].map(k=>disc(-17+k,-45+.14*k,1.05,16)),2);
    yield;
    attach(garden,gardenAnchor,'teaGardenArch');
    for(const p of crashProps){
      const o=item(p.kind,p.x,p.z,1,[disc(p.x,p.z,p.radius,2.5)]);
      o.prop=p;o.roots.push({root:p.root,visible:true});
    }
    for(const s of winterTrees?.sites||[]){
      const o=item('winter-tree',s.x,s.z,0,at(s.x,s.z,s.id===0?.57:.32));o.site=s;
    }
    const lights=new Map(),matrix=new T.Matrix4();
    for(const mesh of [...scene.children]){
      if(mesh.name.startsWith('Ornamental wayfinding')){
        const o=mesh.name.includes('DRAGON')?keep:mesh.name.includes('GARDEN')?byKey.get('teaGardenArch')[1]:null;
        if(o)o.roots.push({root:mesh,visible:mesh.visible});
      }
      if(!mesh.isInstancedMesh)continue;
      const {assemblies,lanterns}=mesh.userData;
      if(!assemblies&&!lanterns)continue;
      yield;
      const lamps=[...new Set(lights.values())];
      const saved=mesh.instanceMatrix.array.slice();
      for(let i=0;i<mesh.count;i++){
        let o;
        if(assemblies){
          const a=assemblies[i];if(!a)continue;
          if(!wallGroups.has(a)){
            wallGroups.set(a,item(a.kind,a.x,a.z,a.kind==='shop'?3:0,a.solids.length?a.solids:[disc(a.x,a.z,a.radius,1.6)],a.kind==='shop'?2:1));
          }
          o=wallGroups.get(a);
        }else{
          matrix.fromArray(saved,i*16);
          const x=matrix.elements[12],z=matrix.elements[14],id=x+':'+z;
          if(!lights.has(id)){
            // The bronze lamp bases are batched before overhead string lights.
            // Associate each hanging bulb with a nearby post, never a phantom
            // collider on the ground beneath the strands.
            if(mesh.geometry.type==='CylinderGeometry')lights.set(id,item('lamp',x,z,0,[disc(x,z,.25,4)]));
            else{
              let best=Infinity;
              for(const post of lamps){
                const r=(post.x-x)**2+(post.z-z)**2;
                if(r<best){best=r;o=post}
              }
              if(!o)continue;
              lights.set(id,o);
            }
          }
          o=lights.get(id);
        }
        o.slots.push({mesh,saved,index:i});
      }
    }
    for(let i=0;i<5;i++){
      const x=-45.5,z=-47.5+i*10,o=item('lamp',x,z,0,[disc(x,z,.28,4)]);
      for(const m of scene.children){
        if(m.position.z!==z||Math.abs(m.position.x-x)>1.5)continue;
        if(m.isPointLight)o.light={node:m,intensity:m.intensity};
        if(m.isMesh&&!m.isInstancedMesh)o.roots.push({root:m,visible:m.visible});
      }
    }
    // Small ornaments break separately. Group any survivors with the nearest
    // structural collapse, so the last percentage cannot be gated by one bulb.
    yield;
    for(const o of all)if(!o.weight&&!o.owner){
      let closest=null,best=Infinity;
      for(const s of structures){
        if(s.prop)continue;
        const dist=d2(o,s);
        if(dist<best){best=dist;closest=s}
      }
      closest?.attached.push(o);o.owner=closest;
    }
  }

  // Prepare a batch at a time during the walk. A direct checkpoint jump
  // still has a synchronous path to register everything before first contact.
  const pending=build();
  function prepare(){
    if(initialized)return;
    initialized=pending.next().done;
    if(!initialized&&typeof requestAnimationFrame==='function')requestAnimationFrame(prepare);
  }
  // Do not snapshot a half-loaded batch after the player skips the menu.
  // Direct city starts await the same promise before gameplay begins.
  let assetsReady=!districtReady;
  const schedule=()=>{assetsReady=true;if(typeof requestAnimationFrame==='function')requestAnimationFrame(prepare)};
  if(districtReady)districtReady.then(schedule,schedule);else schedule();
  let bursts=0,targets=null;
  function breakItem(o,vehicle,cascade=false){
    if(o.broken)return;
    o.broken=true;o.health=0;
    score+=o.weight;if(o.weight){destroyed++;targets=null}
    for(const b of o.solids){
      const i=blockers.indexOf(b);
      if(i>=0){removed.push({b,i});b.destroyed=true;blockers.splice(i,1)}
    }
    for(const {root} of o.roots)root.visible=false;
    for(const {batch,index} of o.batches)batch.destroyed.add(index);
    for(const {mesh,index} of o.slots){
      mesh.instanceMatrix.array[index*16+13]=-2000;
      mesh.instanceMatrix.needsUpdate=true;
    }
    if(o.site)o.site.destroyed=true;
    if(o.light)o.light.node.intensity=0;
    if(o.prop)o.prop.broken=true;
    if(o.market)o.market();
    if(!cascade||o.weight)debris.split(o,vehicle);
    if(bursts<5&&(!cascade||o.weight)){
      sparkle(o.x,1.45,o.z);debris.burst(o,vehicle,o.market&&o.weight===1?.48:o.weight>=4?2.1:o.weight?1.2:.62);bursts++;
    }
    for(const child of o.attached)breakItem(child,vehicle,true);
  }
  // Use the same weighted city objective, cleanup, VFX pools, loot and
  // police events as a car crash. Market choreography owns contact timing.
  function registerMarket({kind,x,z,radius,weight,collapse}){
    const o=item(kind,x,z,weight,[disc(x,z,radius)]);
    o.market=collapse;targets=null;
    return (velocity,report=true)=>{
      if(o.broken)return false;
      breakItem(o,velocity);
      if(report){
        hitCount++;
        onHit?.({x,z,kind,broken:true,major:weight>=3});
      }
      return true;
    };
  }
  function reset(){
    for(let j=removed.length-1;j>=0;j--){
      const {b,i}=removed[j];delete b.destroyed;
      if(!blockers.includes(b))blockers.splice(i,0,b);
    }
    removed.length=0;
    for(const o of all){
      o.health=o.max;o.cd=0;
      if(!o.broken)continue;
      o.broken=false;
      for(const {root,visible} of o.roots)root.visible=visible;
      for(const {batch,index} of o.batches)batch.destroyed.delete(index);
      for(const {mesh,saved,index} of o.slots){
        mesh.instanceMatrix.array[index*16+13]=saved[index*16+13];mesh.instanceMatrix.needsUpdate=true;
      }
      if(o.site)delete o.site.destroyed;
      if(o.light)o.light.node.intensity=o.light.intensity;
      if(o.prop)o.prop.broken=false;
    }
    for(const s of flashes)s.visible=false;cursor=soundDelay=0;targets=null;destroyed=score=hitCount=0;debris.reset();
  }
  function update(dt,v,driving,boosting,camera){
    soundDelay-=dt
    for(const s of flashes)if(s.visible){
      const i=Math.floor((s.userData.age+=dt)*22)
      if(i>=12)s.visible=false
      else s.material.map.offset.set(i%4*.25,(2-Math.floor(i/4))/3)
    }
    if(assetsReady&&!initialized&&v.z>-120){while(!pending.next().done){}initialized=true}
    if(!initialized)return;
    bursts=0;
    const speed=Math.hypot(v.vx,v.vz);
    if(driving&&v.z>=-59){
      for(const o of all){
        if(o.broken||o.market)continue;
        if(o.cd>0){o.cd-=dt;continue}
        if(speed<3.6||Math.abs(v.x-o.x)>19||Math.abs(v.z-o.z)>19)continue;
        for(const b of o.solids){
          if(v.y>(b.height||10)+.75)continue;
          const dx=b.x-v.x,dz=b.z-v.z,d=dx*dx+dz*dz;
          if(d>(b.radius+1.42)**2)continue;
          const closing=(v.vx*dx+v.vz*dz)/Math.max(.25,Math.sqrt(d));
          if(closing<3.4&&!boosting)continue;
          // Ordinary props shatter, structural hits chip, full speed or boost
          // punches through. No new contact until a recovery window expires.
          o.cd=.56;
          o.health-=boosting||closing>=(window.parent.vca?.project.settings.rules?.smash??14)?3:closing>9?2:1;
          const broke=o.health<=0;
          if(broke){
            breakItem(o,v);
            if(boosting&&o.weight){
              for(const n of structures)if(!n.broken&&!n.market&&d2(n,o)<105)breakItem(n,v,true);
            }
          }else{
            debris.burst({kind:o.kind,x:v.x+dx*.25,z:v.z+dz*.25},v,.85);
          }
          hitCount++;
          onHit?.({x:v.x+dx*.62,z:v.z+dz*.62,kind:o.kind,broken:broke,major:o.weight>=3});
          break;
        }
      }
    }
    debris.update(dt,camera);
  }
  function nearest(v){
    let best=Infinity,goal=null;
    for(const o of structures)if(!o.broken){
      for(const b of o.solids){
        const d=d2(b,v);
        if(d<best){goal={x:b.x,z:b.z,kind:o.kind,name:'Smash '+o.kind};best=d}
      }
    }
    return goal;
  }
  function snapshot(){
    if(!initialized)return {destroyed:0,total:0,percent:0,hits:0,targets:[]};
    targets??=structures.filter(o=>!o.broken).map(o=>({x:o.solids[0]?.x??o.x,z:o.solids[0]?.z??o.z,kind:o.kind}));
    const percent=cost?Math.floor(100*score/cost):0;
    return {debris:debris.counts(),destroyed,total:structures.length,percent,raw:cost?100*score/cost:0,hits:hitCount,targets};
  }
  return {update,reset,nearest,snapshot,registerMarket,repel};
}

