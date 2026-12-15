// The banks sit outside the playable boundary and leave the three approaches
// open. Their shape and colour are stable across resolution and camera changes.
function perimeter(T,scene){
  const source=scene.getObjectByName('TreeGen 3 LOD 2')||scene.getObjectByName('TreeGen 4 LOD 2');
  if(!source)return;
  // Tint only the baked maple leaves. Preserve the wood and frosted crowns.
  const maple=source.material.clone();
  maple.onBeforeCompile=shader=>{
    source.material.onBeforeCompile(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vColor.rgb = color.r > color.b && color.b > color.g
        ? instanceColor.rgb * dot(color,vec3(1.,.36,.45)) : color.rgb;
    `);
  };
  const clusters=[
    [-52,-63,0],[51,-64,3],[-24,-62,1],[12,-63,2],
    [-61,-45,2],[-63,-18,3],[-62,11,1],[-62,42,0],
    [63,-39,0],[62,-12,1],[63,21,3],[62,44,2],
    [-44,62,1],[-18,64,2],[18,61,0],[45,62,3]
  ];
  const trees=new T.InstancedMesh(source.geometry,maple,clusters.length*6);
  trees.name='Autumn sugar maples · exterior groves';
  let state=391;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pose=new T.Object3D(), tint=new T.Color();
  const palette=[0xff497e,0xffae48,0xbf79ff,0x36caac];
  let index=0;
  for(const [x,z,id] of clusters)for(let i=0;i<6;i++){
    const angle=i*2.4,r=i===0?0:2.3+random()*1.8;
    const h=4.1+random()*4.2+(i===0?3.8:0);
    pose.position.set(x+Math.cos(angle)*r,-.6,z+Math.sin(angle)*r);
    pose.rotation.y=random()*6.28;
    pose.scale.set(h*1.12,h,h*1.12);
    pose.updateMatrix();
    trees.setMatrixAt(index,pose.matrix);
    trees.setColorAt(index++,tint.setHex(palette[id]).multiplyScalar(1.4+random()*.8));
  }
  scene.add(trees);
}

// A low band of translucent mist masks the far boundary. Fade the bank when
// the camera passes through it so it never acts as a solid curtain.
function cityMist(T,scene,still){
  const material=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
    toneMapped:false,
    vertexShader:`
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform float clock;
      void main(){
        float d=length(cameraPosition-p);
        float wind=sin(p.x*.15+p.z*.09+clock)+.65*sin(p.z*.4+p.x*.3-clock*.7);
        float h=p.y+wind*1.28;
        float low=1.-smoothstep(-3.,15.,h);
        float a=low*smoothstep(-16.,-6.,h)*smoothstep(12.,70.,d);
        vec3 col=mix(vec3(.083,.07,.19),vec3(.37,.25,.51),smoothstep(-6.,9.,h));
        gl_FragColor=vec4(col,a*.62);
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  const mist=new T.Mesh(new T.CylinderGeometry(81,78,38,64,1,true),material);
  mist.name='Sugar mist · city rim';mist.renderOrder=-22;
  scene.add(mist);
  return time=>{material.uniforms.clock.value=still?0:time*.18};
}

// One edge-only speed effect. The native HUD stays on top and the centre
// remains clear. No offscreen render targets or scene copies.
export function createBeauty({T,scene,camera,reducedMotion,touchLayout}){
  perimeter(T,scene);
  const mist=cityMist(T,scene,reducedMotion);
  const u={strength:{value:0},timer:{value:0}};
  const streaks=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthWrite:false,depthTest:false,transparent:true,
    blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`varying vec2 v;void main(){
      v=position.xy;
      gl_Position=vec4(position.xy,0.,1.);
    }`,
    fragmentShader:`
      varying vec2 v;
      uniform float strength,timer;
      void main(){
        float edge=max(abs(v.x),abs(v.y));
        if(edge<.60)discard;
        vec2 ray=v+vec2(0.,.08);
        float beam=atan(ray.y,ray.x)*24.;
        float seed=fract(sin(floor(beam)*27.71)*345.13);
        float sweep=fract(length(ray)*.81-timer*1.7+seed);
        float light=1.-smoothstep(.005,.072,abs(fract(beam)-.52));
        float a=smoothstep(.6,1.,edge)*strength*(.12+light*smoothstep(.43,.96,sweep));
        gl_FragColor=vec4(mix(vec3(.15,.76,1.),vec3(1.,.53,.12),seed),a);
      }`
  }));
  streaks.name='Royal burst · speed rays';
  // A zero-alpha draw in the initial shader warmup avoids first-boost compile.
  streaks.frustumCulled=false;streaks.renderOrder=10000;
  scene.add(streaks);
  let wasBoosting=false,age=0,dx=0,dy=0;
  function restore(){
    if(!dx&&!dy)return;
    const m=camera.projectionMatrix.elements;
    m[8]-=dx;m[9]-=dy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    dx=dy=0;
  }
  streaks.onAfterRender=restore;
  return (dt,time,player,boosting,story)=>{
    restore();
    mist(time);
    const active=!!boosting&&!reducedMotion;
    if(active&&!wasBoosting)age=0;
    wasBoosting=active;
    age+=dt;
    u.strength.value=T.MathUtils.damp(u.strength.value,active?1:0,active?25:10,dt);
    u.timer.value=time;
    streaks.visible=u.strength.value>.01;
    if(!active||age>.36||!streaks.visible)return;
    const k=(1-age/.36)**2*(touchLayout?.0035:.005);
    dx=k*Math.sin(age*130);dy=k*Math.sin(age*93+1.4);
    const m=camera.projectionMatrix.elements;
    m[8]+=dx;m[9]+=dy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
}
