import baked from './assets/winter-trees/baked.mjs';

// Coordinates are district planting beds, not traffic waypoints.
const beds=[
  [-27.9,-42,0,7.2],[-44,-42,1,4.5],[-47,-43,2,5.8],[-43,-49,1,3.9],
  [-27,-52,2,5.7],[-24,-50,1,3.8],[-43,-18,3,4.4],[-44,-15,1,4.6],
  [-26,-15,1,4.5],[-27,17,2,5.6],[-27,20,1,4.3],[-43,10,4,4.8],
  [-22,43,1,5.4],[-19,44,2,6],[-12,44,3,4.6],[10,44,1,4.8],[13,45,1,3.6],
  [26,43,2,5.6],[23,44,1,4.7],[44,15,2,5.7],[44,18,1,4.2],
  [26,-26,3,4.7],[26,-23,1,3.9],[20,-44,4,4.8],[16,-44,1,5.1],
  [10,12,1,4.3],[-10,16,2,5.4],[11,-22,1,4.1],[-11,-12,3,4.8],
  [-43,26,1,5],[-44,23,2,4.4],[44,26,1,4.8],[25,11,1,4.7],
];
const tau=Math.PI*2;
function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function winterSites(blockers,groundAt=()=>0){
  const rand=rng(122512),sites=[];
  for(const [baseX,baseZ,id,h] of beds){
    const yaw=rand()*tau;
    for(const dx of id===0?[0,2,4,-2]:[0,1,-1]){
      const x=baseX+dx,z=baseZ,r=id===0?2.15:1.04;
      if([-35,0,35].some(l=>Math.abs(x-l)<6.7||Math.abs(z-l)<6.7))continue;
      if(blockers.some(b=>Math.hypot(x-b.x,z-b.z)<b.radius+r))continue;
      if(sites.some(b=>Math.hypot(x-b.x,z-b.z)<2.45))continue;
      const y=groundAt(x,z);
      if(!Number.isFinite(y)||y>.35)continue;
      sites.push({x,y,z,id,h,yaw});
      break;
    }
  }
  return sites;
}

// Each generated branch centreline and leaf-cell centroid is in thousandths of tree height.
// Bake soft light into opaque facets. This avoids alpha overdraw and per-bulb lighting.
function makeTree(T,id,tier){
  const {paths,clouds}=baked[id],rand=rng(3801+id);
  const positions=[],colors=[],color=new T.Color();
  function tri(a,b,c,hex,k=1){
    color.setHex(hex).multiplyScalar(k);
    for(const p of [a,b,c]){
      positions.push(p[0]*.001,p[1]*.001,p[2]*.001);
      colors.push(color.r,color.g,color.b);
    }
  }
  function crown([x,y,z],r,height,hex,snow=0,n=5){
    const top=[x,y+height,z],base=[x,y-height*.6,z];
    const theta=rand()*tau,ring=[];
    for(let i=0;i<n;i++){
      const a=theta+tau*i/n;
      ring.push([x+r*Math.sin(a),y+height*.2*(rand()-.5),z+r*Math.cos(a)]);
    }
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n];
      tri(base,a,b,hex,.49);
      tri(top,b,a,snow&&i%3!==0?0xd8e9ff:hex,.62+.43*rand());
    }
  }
  const red=id>=3,palette=[
    [0x144d4a,0x277467,0x438976],[0x164942,0x256859,0x498770],
    [0x286069,0x487987,0x669b9c],[0x54253e,0x813449,0xa24e5c],[0x451f39,0x662f49,0x8b4259],
  ][id];
  const trunk=paths[0];
  for(let k=0;k<paths.length;k++){
    const p=paths[k],root=k===0;
    if(!root&&tier===2&&k%2===0)continue;
    const step=root?3:tier===0?3:9;
    for(let j=0;j+step<p.length;j+=step){
      const a=p.slice(j,j+3),b=p.slice(j+step,j+step+3);
      const r=root?Math.max(6,25-a[1]*.019):red?9:4;
      if(root||red){
        const sides=root?6:3;
        for(let m=0;m<sides;m++){
          const pt=(q,i,s)=>[q[0]+s*Math.cos(tau*i/sides),q[1],q[2]+s*Math.sin(tau*i/sides)];
          const u=pt(a,m,r),v=pt(a,m+1,r),w=pt(b,m,r*.88),t=pt(b,m+1,r*.88);
          tri(u,v,w,0x764039,.72+m*.07);tri(v,t,w,0x764039,.72+m*.07);
        }
      }
    }
    if(root||red)continue;
    // Overlapping tapered fans follow each curved primary bough.
    const start=p.slice(0,3),end=p.slice(-3),az=Math.atan2(end[2]-start[2],end[0]-start[0]);
    const reach=Math.hypot(end[0]-start[0],end[2]-start[2]);
    const sideX=-Math.sin(az),sideZ=Math.cos(az);
    const count=[4,2,1][tier];
    for(let j=0;j<count;j++){
      const t=(j+1)/count;
      const x=start[0]+(end[0]-start[0])*t,y=start[1]+(end[1]-start[1])*t,z=start[2]+(end[2]-start[2])*t;
      const width=(24+reach*.32)*(1.13-t*.45)*(tier===2?1.28:1);
      const tip=[x,y-19,z],ridge=[x*.78,y+38,z*.78];
      for(const sign of [-1,1]){
        const rim=[x*.73+sideX*width*sign,y-13,z*.73+sideZ*width*sign];
        tri(start,ridge,rim,palette[0]);tri(start,rim,tip,palette[1],.7);
        tri(ridge,tip,rim,rand()<(id===2?.57:.23)?0xd5e5f8:palette[2],.69+rand()*.3);
      }
    }
  }
  const count=Math.ceil(clouds.length*[1,.65,.38][tier]);
  for(let i=0;i<count;i++){
    const c=clouds[i],r=(red?91:47)*(1+tier*.22)*(.86+.35*rand());
    if(red||tier===2){
      crown(c,r,red?r:r*1.55,palette[i%3],rand()<(red?.11:id===2?.34:.12),tier?4:6);
    }else{
      // Drooping sprays follow the baked cloud instead of repeating pointed cones.
      const [x,y,z]=c,az=Math.atan2(z,x),blades=tier?5:9;
      const fork=rng(7281+id*179+i),hub=[x*.86,y+r*.73,z*.86];
      const snowy=fork()<(id===2?.64:.32);
      for(let j=0;j<blades;j++){
        const angle=az+(j/(blades-1)-.5)*3.5,dx=Math.cos(angle),dz=Math.sin(angle);
        const spread=r*(.87+fork()*.76),w=r*(tier?.59:.35);
        const tip=[x+dx*spread,y-r*(.32+fork()*.65),z+dz*spread];
        const a=[x+.38*dx*r-w*dz,y,z+.38*dz*r+w*dx];
        const b=[x+.38*dx*r+w*dz,y,z+.38*dz*r-w*dx];
        const ridge=[x+.65*dx*r,y+r*.43,z+.65*dz*r];
        const tint=snowy&&j%3!==0?0xc7dfef:palette[1];
        tri(hub,a,ridge,tint,.74);tri(ridge,b,hub,tint,.97);
        tri(a,tip,ridge,palette[0],.83);tri(ridge,tip,b,palette[2],.62+fork()*.31);
      }
    }
  }
  if(!red)crown(trunk.slice(-3),39,73,0x50978b,true);
  // Small banks cluster around the root collar, interrupted by patches of holly.
  crown([0,3,0],139,23,0xacc3d9,true,9);
  for(let i=0;i<5-tier*2;i++)crown([96*Math.sin(i),13,93*Math.cos(i)],38,36,i%2?0x295945:0xbdcee9,i%2===0);
  if(!id){
    for(let i=0;i<116;i++){
      const t=i/116,a=i*.37,r=244*(1-t)+38;
      crown([r*Math.cos(a),136+t*839,r*Math.sin(a)],i%4?8:12,11,i%4?0xffdc79:0xff9b42,0,4);
    }
    for(let i=0;i<10;i++){
      const point=j=>[Math.cos(j*tau/10)*((j%2)?34:81),1080+Math.sin(j*tau/10)*((j%2)?34:81),0];
      for(const z of [-26,26])tri(point(i),point(i+1),[0,1080,z],i%2?0xffd266:0xfff6a8);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeBoundingSphere();
  return geo;
}

export function installWinterTrees({T,scene,blockers,touchLayout,reducedMotion,groundAt}){
  const sites=winterSites(blockers,groundAt);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false});
  const clock={value:0};
  if(!reducedMotion)material.onBeforeCompile=shader=>{
    shader.uniforms.winterClock=clock;
    shader.vertexShader='uniform float winterClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=.009*position.y*position.y*sin(winterClock*.9+instanceMatrix[3].z);');
  };
  const groups=[];
  for(let id=0;id<baked.length;id++){
    const members=sites.filter(s=>s.id===id);
    if(!members.length)continue;
    const layers=(id===0?[0]:[0,1,2]).map(level=>{
      const mesh=new T.InstancedMesh(makeTree(T,id,level),material,members.length);
      mesh.name='TreeGen '+id+' LOD '+level;mesh.count=0;mesh.visible=false;
      mesh.userData.slots=[];
      mesh.frustumCulled=false;scene.add(mesh);
      return mesh;
    });
    for(const s of members){
      s.transform=new T.Matrix4().makeRotationY(s.yaw).scale(new T.Vector3(s.h,s.h,s.h)).setPosition(s.x,s.y-.018,s.z);
      s.bounds=new T.Sphere(new T.Vector3(s.x,s.y+s.h*.55,s.z),s.h*.63);
      s.level=-1;
      blockers.push({x:s.x,z:s.z,radius:id===0?.57:.32,height:s.h,kind:'winter-tree'});
    }
    groups.push({members,layers});
  }
  const frustum=new T.Frustum(),projection=new T.Matrix4();
  function update(camera,time){
    clock.value=time;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {members,layers} of groups){
      for(const m of layers){m.count=0;m.userData.dirty=false}
      for(const s of members){
        if(s.destroyed||!frustum.intersectsSphere(s.bounds))continue;
        const d=camera.position.distanceTo(s.bounds.center);
        const near=(touchLayout?10:17)+(s.level===0?3:0),far=(touchLayout?24:37)+(s.level===1?4:0);
        s.level=!s.id?0:d<near?0:d<far?1:2;
        const m=layers[s.level];
        const slot=m.count++;
        // Wind is a shader uniform. Static trees only move between slots on
        // visibility/LOD changes, so avoid resending all matrices while driving.
        if(m.userData.slots[slot]!==s.transform){
          m.setMatrixAt(slot,s.transform);
          m.userData.slots[slot]=s.transform;
          m.userData.dirty=true;
        }
      }
      for(const m of layers){m.visible=m.count>0;if(m.userData.dirty)m.instanceMatrix.needsUpdate=true;}
    }
  }
  return {update,sites,ready:Promise.resolve(sites)};
}
