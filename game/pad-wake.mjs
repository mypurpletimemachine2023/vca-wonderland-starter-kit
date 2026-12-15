import * as T from 'three';

// Two tapered strips share one dynamic buffer. Samples stay in world space on turns.
export function createPadWake(scene) {
  const count=20, history=new Float32Array(count*7);
  const positions=new T.BufferAttribute(new Float32Array(count*12),3).setUsage(T.DynamicDrawUsage);
  const colors=[],indices=[],geo=new T.BufferGeometry();
  for(let i=0;i<count;i++){
    const fade=(1-i/count)**2;
    for(let j=0;j<4;j++) colors.push(...(j<2?[.95*fade,.05*fade,.43*fade]:[.03*fade,.8*fade,fade]));
    if(i)for(const k of [4*i,4*i+2])indices.push(k-4,k-3,k,k,k-3,k+1);
  }
  geo.setAttribute('position',positions);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,
    transparent:true,depthWrite:false,side:T.DoubleSide});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.visible=false;
  scene.add(mesh);
  let n=0,last=-1;
  return (v,scale,t,enabled)=>{
    const speed=Math.hypot(v.vx,v.vz);
    if(!enabled||speed<2){n=0;mesh.visible=false;return}
    const s=Math.sin(v.angle),c=Math.cos(v.angle);
    if(t-last>.3||t<last||Math.hypot(v.x-history[0],v.z-history[2])>6)n=0;
    if(!n||t-last>=.016){
      history.copyWithin(7,0,history.length-7);
      n=Math.min(count,n+1);last=t;
    }
    history[0]=v.x;history[1]=v.y+.31*scale;history[2]=v.z;
    history[3]=s;history[4]=c;history[5]=scale;history[6]=t;
    for(let i=0;i<n;i++){
      const p=i*7;
      if(t-history[p+6]>.34){n=i;break}
      for(let j=0;j<4;j++){
        const offset=(j<2?-1:1)*.83+(j%2?1:-1)*.105*(1-i/count);
        positions.setXYZ(4*i+j,history[p]+(offset*history[p+4]-1.24*history[p+3])*history[p+5],
          history[p+1],history[p+2]-(offset*history[p+3]+1.24*history[p+4])*history[p+5]);
      }
    }
    positions.needsUpdate=true;
    mat.opacity=Math.min(.76,(speed-2)*.055);
    geo.setDrawRange(0,12*(n-1));mesh.visible=n>1;
  };
}
