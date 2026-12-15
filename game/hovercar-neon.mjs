export function createHovercarNeon({T,car,reducedMotion}) {
  const rails=new T.Group();
  rails.name='Hovercar · cyan and fuchsia neon underbody';
  car.v.add(rails);
  const colors=['#37f7ed','#fa48cf'];
  const railMaterials=colors.map(color=>new T.MeshBasicMaterial({color,toneMapped:false}));
  for(const [index,side] of [-1,1].entries()) {
    const path=new T.CatmullRomCurve3([
      new T.Vector3(side*.75,.18,-1.8),new T.Vector3(side*1.1,.16,-1.35),
      new T.Vector3(side*1.14,.16,.8),new T.Vector3(side*.85,.21,1.35)
    ]);
    const strip=new T.Mesh(new T.TubeGeometry(path,20,.042,6,false),railMaterials[index]);
    rails.add(strip);
    const light=new T.PointLight(colors[index],6.5,7,2);
    light.position.set(side*.8,.25,-.2);
    rails.add(light);
  }
  const spillMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{uOpacity:{value:.72}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;uniform float uOpacity;
      void main(){vec2 p=(vUv-.5)*2.;float r=length(p*vec2(1.,.92));
      float glow=pow(max(0.,1.-smoothstep(.12,1.,r)),2.);
      if(glow<.003)discard;
      vec3 cyan=vec3(.03,.95,.85);vec3 pink=vec3(.95,.03,.62);
      vec3 tint=mix(cyan,pink,smoothstep(.2,.8,vUv.x));
      gl_FragColor=vec4(tint,glow*uOpacity);}`
  });
  const spill=new T.Mesh(new T.PlaneGeometry(6.4,7.2),spillMaterial);
  spill.name='Hovercar · ground-projected neon spill';
  spill.rotation.x=-Math.PI/2;
  spill.renderOrder=1;
  car.g.add(spill);
  function update(time,height,scale) {
    const pulse=reducedMotion?1:.96+Math.sin(time*2.1)*.04;
    const opacity=Math.max(0,1-height/12)*.65*pulse;
    spillMaterial.uniforms.uOpacity.value=opacity;
    spill.position.y=.13-height;
    spill.scale.setScalar(scale*(1+Math.min(height,10)*.035));
    spill.visible=opacity>.005;
  }
  update(0,0,1);
  return {update,snapshot:()=>({rails:2,groundSpillVisible:spill.visible,opacity:spillMaterial.uniforms.uOpacity.value})};
}
