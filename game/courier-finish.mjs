// Reflected bands of streetlight, confined to the roadster's painted surfaces.
// Position drives the effect, so pausing or parking never scrolls the highlights.
export function lacquer(T,root){
  const seen=new Set();
  root.traverse(node=>{
    if(!node.isMesh)return;
    for(const m of [].concat(node.material)){
      if(!m?.isMeshStandardMaterial||seen.has(m)||m.transparent)continue;
      seen.add(m);
      const previous=m.onBeforeCompile;
      m.onBeforeCompile=function(shader,renderer){
        previous.call(this,shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 worldN=inverseTransformDirection(normal,viewMatrix);
          vec3 viewDir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
          vec3 ray=reflect(-viewDir,worldN);
          vec3 worldP=cameraPosition-inverseTransformDirection(vViewPosition,viewMatrix)*length(vViewPosition);
          float edge=pow(1.-clamp(dot(viewDir,worldN),0.,1.),3.);
          vec2 bands=abs(fract((worldP.xz+ray.xz*6.)/9.)-.5);
          float lamp=exp(-24.*min(bands.x,bands.y))*exp(-5.*abs(ray.y-.18));
          float trim=smoothstep(.015,.19,diffuseColor.r-diffuseColor.b);
          outgoingLight+=vec3(1.,.55,.22)*lamp*(.14+.32*trim)
            +vec3(.12,.15,.29)*edge*(.27+max(0.,worldN.y))
            +diffuseColor.rgb*(.09+.18*trim)*vec3(1.,.78,.58);
          #include <opaque_fragment>`);
      };
      m.needsUpdate=true;
    }
  });
  return seen.size;
}

// Two independent, bounded bursts. No new meshes or materials during a hit.
export function createSmash(T,scene,reduced){
  const anchor=new T.Object3D();
  const batches=[];
  function pool(geometry,colors,amount,shape,isCake){
    const n=reduced?Math.ceil(amount/3):amount;
    const material=new T.MeshStandardMaterial({roughness:isCake?.48:.23,metalness:isCake?.04:.35,side:T.DoubleSide});
    const mesh=new T.InstancedMesh(geometry,material,n);
    mesh.frustumCulled=false;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const pieces=Array.from({length:n},(_,i)=>{
      mesh.setColorAt(i,new T.Color(colors[i%colors.length]));
      const a=i*2.4+.57*shape;
      return {dx:Math.cos(a),dz:Math.sin(a),speed:1.7+(i*17%13)*.28,lift:2+(i*13%17)*.23,y:.5+i%5*.24,spin:(i%2?1:-1)*(3+i%8)};
    });
    scene.add(mesh);batches.push({mesh,pieces,isCake,shape,t:0,x:0,z:0,vx:0,vz:0});
  }
  pool(new T.SphereGeometry(.14,8,6),[0xdb1232,0xffedc2,0xff80ad],21,0,true);
  pool(new T.BoxGeometry(.25,.17,.33),[0x722031,0xffcc78,0xffc5cb],12,1,true);
  pool(new T.TorusGeometry(.23,.033,5,15),[0xffb946,0xf9df8b],8,2,false);
  pool(new T.OctahedronGeometry(.22),[0x76fff9,0xfff2c3,0x3788ae],23,3,false);
  function update(dt){
    for(const b of batches){
      if(!b.mesh.visible)continue;
      const t=b.t+=dt,limit=reduced?.42:1.28;
      if(t>=limit){b.mesh.visible=false;continue}
      const scale=Math.min(1,(limit-t)*4)*(reduced?.56:1);
      for(let i=0;i<b.pieces.length;i++){
        const p=b.pieces[i],fall=p.y+t*(p.lift-8*t);
        const bounce=fall<0?Math.max(0,-fall*.19-1.7*fall*fall*.08):fall;
        const travel=t*(reduced?.35:1)*(1-.24*t);
        anchor.position.set(b.x+(p.dx*p.speed+b.vx)*travel,.18+bounce,b.z+(p.dz*p.speed+b.vz)*travel);
        anchor.rotation.set(t*p.spin,i+t*p.spin*.6,i*.9+t*2);
        anchor.scale.set(scale,b.shape===3?scale*.35:scale,scale);
        anchor.updateMatrix();b.mesh.setMatrixAt(i,anchor.matrix);
      }
      b.mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {update,reset(){for(const b of batches)b.mesh.visible=false},
    hit(prop,vehicle){
      for(const b of batches)if(b.isCake===(prop.kind==='crate')){
        b.t=0;b.mesh.visible=true;b.x=prop.x;b.z=prop.z;
        b.vx=Math.max(-2,Math.min(2,vehicle.vx*.15));b.vz=Math.max(-2,Math.min(2,vehicle.vz*.15));
      }
      update(0);
    },active:()=>batches.filter(b=>b.mesh.visible).length};
}
