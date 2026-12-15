export function livingLoot(T,scene,camera,still,blockers){
 const limit=80, pool=Array.from({length:limit},()=>({life:0}));
 const atlas=new T.TextureLoader().load(new URL('./woodland/money.svg',import.meta.url).href);
 atlas.colorSpace=T.SRGBColorSpace;
 const g=new T.PlaneGeometry(1,1);
 const cells=new T.InstancedBufferAttribute(new Float32Array(limit*3),3);
 g.setAttribute('cell',cells);
 const material=new T.MeshBasicMaterial({map:atlas,alphaTest:.36,side:T.DoubleSide,toneMapped:false});
 material.onBeforeCompile=s=>{
   s.vertexShader='attribute vec3 cell;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec2 uvCash=uv;
   if(cell.z<0.)uvCash.x=1.-uvCash.x;
   vMapUv=(vec2(cell.x,2.-cell.y)+.006+uvCash*.988)/vec2(4.,3.);`);
 };
 const mesh=new T.InstancedMesh(g,material,limit);
 mesh.name='Runaway treasury';mesh.count=0;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const pose=new T.Object3D();
 let next=0,seed=0;
 function scatter(x,z,major){
   const n=major?22:10;
   for(let i=0;i<n;i++){
     const a=seed++*2.4,r=3+i%6;
     Object.assign(pool[next],{x,z,y:1,vx:r*Math.cos(a),vz:r*Math.sin(a),vy:still?1:3+i%5,
       life:14,age:0,row:i%7===0?1:i%2===0?0:2,phase:a});
     next=(next+1)%limit;
   }
 }
 function update(dt,p,drive,reward){
   let count=0,gain=0;
   const yaw=Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]);
   for(const o of pool){
     if(o.life<=0)continue;
     o.age+=dt;o.life-=dt;
     const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)||.001;
     if(o.age>(o.row===2?.36:1.05)&&d<(drive?2.55:1.55)&&Math.abs((p.y||0)+.75-o.y)<2.1){
       gain+=[5,20,1][o.row];o.life=0;continue;
     }
     if(o.y>0){
       o.vy-=16*dt;o.y=Math.max(0,o.y+o.vy*dt);
     }else{
       const a=Math.atan2(dz,dx)+.72*Math.sin(o.age*3+o.phase);
       const speed=d<10?2.35:.38;
       o.vx=Math.cos(a)*speed;o.vz=Math.sin(a)*speed;
     }
     o.x+=o.vx*dt;o.z+=o.vz*dt;
     if(!o.y)for(const b of blockers){
       const x=o.x-b.x,z=o.z-b.z,r=b.radius+.4;
       if(!(r>0)||Math.abs(x)>r||Math.abs(z)>r||x*x+z*z>=r*r)continue;
       const k=r/(Math.hypot(x,z)||1);
       o.x=b.x+x*k;o.z=b.z+z*k;
     }
     o.x=T.MathUtils.clamp(o.x,-55,55);o.z=T.MathUtils.clamp(o.z,-55,55);
     const depth=(camera.position.x-o.x)*camera.matrixWorld.elements[8]+(camera.position.y-o.y)*camera.matrixWorld.elements[9]+(camera.position.z-o.z)*camera.matrixWorld.elements[10]
     if(depth<1.2)continue
     const size=[1.16,1.37,.98][o.row]*Math.min(1,o.life*2,(depth-1.2)*.18);
     pose.position.set(o.x,o.y+size*.5,o.z);pose.scale.setScalar(size);
     pose.rotation.set(0,yaw,still?0:Math.sin(12*o.age+o.phase)*(o.y?.45:.07),'YXZ');
     pose.updateMatrix();mesh.setMatrixAt(count,pose.matrix);
     cells.setXYZ(count++,Math.floor(o.age*10+o.phase)%4,o.row,o.vx*Math.cos(yaw)-o.vz*Math.sin(yaw));
   }
   mesh.count=count;
   if(count){mesh.instanceMatrix.needsUpdate=true;cells.needsUpdate=true}
   if(gain)reward(gain);
   return count;
 }
 return {mesh,update,scatter,reset(){for(const o of pool)o.life=0;mesh.count=next=seed=0}};
}
