export const GRAPHICS = Object.freeze({ exposure:1.09, ambient: 1.04, moon:2.39, rim:1.55, poolOpacity:.19, contactCapacity:96, skyline:[
  {id:'far',radius:160,height:30,base:-7.15,opacity:.88},
  {id:'mid',radius:130,height:24,base:-4.08,opacity:.9},
  {id:'near',radius:105,height:18,base:-1.74,opacity:.94}
]});

export function createGraphicsPolish({T,scene,renderer,hemisphere,moon}) {
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=GRAPHICS.exposure;
  hemisphere.intensity=GRAPHICS.ambient;
  moon.intensity=GRAPHICS.moon;
  moon.color.set('#c5d7f5');
  const rim=new T.DirectionalLight('#ffd6a8',GRAPHICS.rim);
  rim.position.set(30,20,-30);
  scene.add(rim);
  const status={skylineLoaded:[],errors:[],decodedSkylineBytes:0};
  const contacts=[],tracked=new WeakSet();
  // Broad low-intensity road spill from existing lamps; one draw, no extra lights.
  const pools=[];
  for(let i=0;i<5;i++)pools.push([-41.5,-47.5+i*10,i%2?'#72c7d0':'#ffc587',10,11]);
  // Shallow washes straddle the sidewalk seams, leaving the driving line dark.
  for(const lane of [-35,0,35])for(const end of [-28,-7,7,28])for(const side of [-1,1]){
    const edge=lane+side*4.56;
    pools.push([edge,end,'#ffa448',5.8,8],[end,edge,'#ffaa59',8,5.8]);
  }
  for(const [x,z,color] of [[39,-21,'#56aebd'],[39,30,'#c56a91'],[-39,35,'#61afa3'],[0,-42,'#ffd09a']])pools.push([x,z,color,10,12]);
  // Broken amber puddle glints follow the existing west-to-east Keyhole route.
  for(const [x,z,w,d,color] of [[-25,-35,7,4,'#ffc173'],[-13,-35,5,7,'#ff9a54'],[2,-35,8,5,'#ffb25c'],[18,-35,6,8,'#e99752'],[34,-35,7,5,'#ffc36d'],[35,-20,5,8,'#ff9e59']])pools.push([x,z,color,w,d]);
  const poolGeometry=new T.PlaneGeometry(1,1),tints=new Float32Array(pools.length*3);
  pools.forEach((p,i)=>new T.Color(p[2]).toArray(tints,i*3));
  poolGeometry.setAttribute('aTint',new T.InstancedBufferAttribute(tints,3));
  const poolMaterial=new T.ShaderMaterial({
    uniforms:{uOpacity:{value:GRAPHICS.poolOpacity}},transparent:true,depthTest:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:'attribute vec3 aTint;varying vec2 vUv;varying vec3 vTint;void main(){vUv=uv;vTint=aTint;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uOpacity;varying vec2 vUv;varying vec3 vTint;void main(){float r=length((vUv-.5)*2.);float a=pow(1.-smoothstep(.08,1.,r),2.)*uOpacity;if(a<.002)discard;gl_FragColor=vec4(vTint,a);\n#include <colorspace_fragment>\n}'
  });
  const poolMesh=new T.InstancedMesh(poolGeometry,poolMaterial,pools.length),poolPose=new T.Object3D();
  poolMesh.name='Batched warm street-lamp pools';poolMesh.renderOrder=-1;poolMesh.frustumCulled=false;
  pools.forEach(([x,z,,w,d],i)=>{poolPose.position.set(x,.106,z);poolPose.rotation.x=-Math.PI/2;poolPose.scale.set(w,d,1);poolPose.updateMatrix();poolMesh.setMatrixAt(i,poolPose.matrix);});
  scene.add(poolMesh);
  // Blend the ground's fog into the supplied star sky rather than exposing
  // a hard far-clip horizon. The skyline remains ordinary depth-tested art.
  const haze=new T.Mesh(new T.SphereGeometry(245,48,24),new T.ShaderMaterial({
    uniforms:{hazeColor:{value:scene.fog.color.clone()}},
    vertexShader:'varying vec3 vDirection;void main(){vec4 world=modelMatrix*vec4(position,1.);vDirection=world.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*world;}',
    fragmentShader:'uniform vec3 hazeColor;varying vec3 vDirection;void main(){float y=normalize(vDirection).y;float a=1.-smoothstep(-.14,.24,y);gl_FragColor=vec4(hazeColor,a);\n#include <colorspace_fragment>\n}',
    side:T.BackSide,transparent:true,depthWrite:false,depthTest:true,toneMapped:false
  }));
  haze.name='Soft atmospheric horizon';haze.renderOrder=-40;scene.add(haze);
  const capacity=GRAPHICS.contactCapacity;
  const contactGeometry=new T.PlaneGeometry(1,1);
  const opacityValues=new Float32Array(capacity);
  contactGeometry.setAttribute('aOpacity',new T.InstancedBufferAttribute(opacityValues,1));
  const contactMaterial=new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,
    vertexShader:'attribute float aOpacity; varying vec2 vUv; varying float vOpacity; void main(){vUv=uv;vOpacity=aOpacity;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;varying float vOpacity;void main(){float r=length((vUv-.5)*2.);float falloff=pow(1.-smoothstep(.05,1.,r),1.7);float a=falloff*vOpacity;if(a<.003)discard;gl_FragColor=vec4(.015,.02,.032,a);}'
  });
  const contactMesh=new T.InstancedMesh(contactGeometry,contactMaterial,capacity);
  contactMesh.name='Batched soft contact shadows · presentation only';
  contactMesh.frustumCulled=false;
  contactMesh.count=0;
  scene.add(contactMesh);
  function track(target,{width=1.6,depth=1.1,opacity=.35,fadeHeight=2,respectScale=false}={}) {
    if(tracked.has(target)||contacts.length>=capacity)return;
    tracked.add(target);contacts.push({target,width,depth,opacity,fadeHeight,respectScale});
  }
  function addStatic(x,z,width,depth,opacity=.3) {
    if(contacts.length>=capacity)return;
    contacts.push({position:new T.Vector3(x,0,z),width,depth,opacity,fadeHeight:2});
  }
  const pose=new T.Object3D(),point=new T.Vector3(),direction=new T.Vector3(),scale=new T.Vector3();
  function update() {
    for(let i=0;i<contacts.length;i++) {
      const entry=contacts[i];let visible=true;
      if(entry.target){entry.target.getWorldPosition(point);let node=entry.target;while(node){if(!node.visible)visible=false;node=node.parent;}}
      else point.copy(entry.position);
      // Preserve the short hover cushion while the chassis bobs on the street.
      const height=Math.max(0,point.y-(entry.respectScale?.45:0)),fade=Math.max(0,1-height/entry.fadeHeight);
      pose.position.set(point.x,.112,point.z);
      if(entry.target)entry.target.getWorldDirection(direction);else direction.set(0,0,1);
      const yaw=Math.atan2(direction.x,direction.z);
      const size=entry.respectScale?entry.target.getWorldScale(scale).x:1;
      pose.rotation.set(-Math.PI/2,0,yaw);
      pose.scale.set(entry.width*(1+height*.07)*size,entry.depth*(1+height*.07)*size,1);
      pose.updateMatrix();contactMesh.setMatrixAt(i,pose.matrix);
      opacityValues[i]=visible?entry.opacity*fade*(entry.respectScale?1.22:1):0;
    }
    contactMesh.count=contacts.length;
    contactMesh.instanceMatrix.needsUpdate=true;
    contactGeometry.attributes.aOpacity.needsUpdate=true;
  }
  // A visual-only atmospheric apron hides the square ground edge from high flight.
  // It adds no streets, colliders, objectives or playable area.
  const apronMaterial=new T.MeshBasicMaterial({color:'#111a29',fog:true});
  const apron=new T.Mesh(new T.CircleGeometry(500,96),apronMaterial);
  apron.name='Distant atmospheric ground · no gameplay collision';
  apron.rotation.x=-Math.PI/2;apron.position.y=-.26;scene.add(apron);
  const ready=Promise.all(GRAPHICS.skyline.map(async layer=>{
    try {
      const encoded=globalThis.__WONDERLAND_INLINE_SKYLINE__?.[layer.id];
      const url=encoded?'data:image/png;base64,'+encoded:new URL(`./assets/wonderland/skyline/${layer.id}.png`,document.baseURI).href;
      const texture=await new T.TextureLoader().loadAsync(url);
      texture.colorSpace=T.SRGBColorSpace;
      texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
      status.decodedSkylineBytes+=texture.image.width*texture.image.height*4;
      texture.wrapS=T.RepeatWrapping;texture.repeat.x=2;
      texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.035,opacity:layer.opacity,depthTest:true,depthWrite:false,side:T.BackSide,toneMapped:false,fog:false});
      const mesh=new T.Mesh(new T.CylinderGeometry(layer.radius,layer.radius,layer.height,96,1,true),material);
      mesh.position.y=layer.base+layer.height/2;
      mesh.renderOrder=-30+GRAPHICS.skyline.findIndex(item=>item.id===layer.id);
      mesh.name=`Original vector skyline · ${layer.id}`;
      scene.add(mesh);status.skylineLoaded.push(layer.id);
    } catch(error){status.errors.push({id:layer.id,message:String(error)});}
  }));
  function setGroundMaterial(source) {
    const material=source.clone();
    if(source.map){material.map=source.map.clone();material.map.repeat.copy(source.map.repeat).multiplyScalar(1000/125);material.map.needsUpdate=true;}
    apron.material.dispose();apron.material=material;
  }
  return {track,addStatic,update,ready,setGroundMaterial,snapshot:()=>({status,contactCount:contacts.length,contactDrawCalls:1,streetPools:pools.length,streetPoolDrawCalls:1,lighting:{ambient:GRAPHICS.ambient,moon:GRAPHICS.moon,rim:GRAPHICS.rim},skylineLayers:GRAPHICS.skyline.length,exposure:renderer.toneMappingExposure})};
}
