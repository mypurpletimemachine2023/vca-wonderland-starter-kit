import * as T from 'three';

// Local portrait coordinates, measured from the top left of each face.
const fragmentShader = `
uniform sampler2D portrait;
uniform vec2 atlas, gaze;
uniform float kitten, blink, grin, side, glow;
varying vec2 face;
void main(){
  vec2 p=face;
  float rightEye=step(.5,p.x);
  float signX=rightEye*2.-1.;
  vec2 center=mix(vec2(.501+signX*.144,.430),vec2(.508+signX*.150,.528),kitten);
  vec2 eye=p-center;
  float slope=mix(.41,.22,kitten);
  eye.y+=eye.x*signX*slope;
  vec2 radii=mix(vec2(.125,.068),vec2(.100,.104),kitten);
  float zone=1.-smoothstep(.65,1.23,length(eye/radii));
  // Compress the painted lids toward their slanted seam, keeping the brow fixed.
  float lid=blink*zone;
  p.y+=clamp(eye.y/(1.-.97*lid)-eye.y,-radii.y,radii.y);
  vec2 pupil=eye/radii;
  float iris=(1.-smoothstep(.29,1.,abs(pupil.x)))*(1.-smoothstep(.54,1.,abs(pupil.y)));
  p-=gaze*radii*iris*(1.-blink);
  // Lift one cheek first, then stretch the teeth into a wider smile.
  float x=p.x-.5;
  float mouthY=mix(.703,.764,kitten)-x*x*2.;
  float mouth=(1.-smoothstep(.055,.157,abs(p.y-mouthY)))*
    (1.-smoothstep(.265,.375,abs(x)))*smoothstep(.49,.60,p.y);
  if(kitten>.5){
    p.x-=x*grin*.14*mouth;
    p.y+=grin*mouth*(.30*abs(x)+side*.105*x-.019);
  }else{
    // Expand the dental arc about its center, keeping the nose and fur fixed.
    float jaw=smoothstep(.475,.615,p.y)*(1.-smoothstep(.80,.975,p.y))
      *(1.-smoothstep(.355,.475,abs(x)));
    p.x-=x*(.12+.175*grin)*jaw;
    p.y+=jaw*((.11+.25*grin)*(.675-p.y)+grin*.054*smoothstep(.12,.32,abs(x)));
  }
  vec4 c=texture2D(portrait,vec2(atlas.x+clamp(p.x,.002,.998)*atlas.y,1.-p.y));
  c.rgb*=1.-.95*lid;
  gl_FragColor=vec4(c.rgb,c.a*glow);
  #include <colorspace_fragment>
}`;

export function createCheshireFamily(scene,reducedMotion){
  const loader=new T.TextureLoader();
  function map(name){
    const data=window.__WONDERLAND_INLINE_SKYLINE__?.[name];
    const texture=loader.load(data?'data:image/png;base64,'+data:'assets/wonderland/skyline/'+name+'.webp');
    texture.colorSpace=T.SRGBColorSpace;
    return texture;
  }
  const adult=map('cheshire'),pair=map('kittens'),geometry=new T.PlaneGeometry(1,1);
  const cats=[
    ['Cheshire',-35,45,133,74,0,5.9],
    ['Briar',4,32,93,21,1.8,4.3],
    ['Thistle',-74,33,93,22,3.7,5.1]
  ].map(([name,x,y,z,size,phase,period],i)=>{
    const u={
      portrait:{value:i?pair:adult},atlas:{value:new T.Vector2(i===2?.5:0,i?.5:1)},
      kitten:{value:i?1:0},gaze:{value:new T.Vector2()},blink:{value:0},
      grin:{value:0},side:{value:i===1?-1:1},glow:{value:.93}
    };
    const material=new T.ShaderMaterial({
      uniforms:u,transparent:true,depthWrite:false,toneMapped:false,fragmentShader,
      vertexShader:`varying vec2 face;
      void main(){
        face=vec2(uv.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name+' · market skyline';
    mesh.position.set(x,y,z);
    mesh.scale.set(size,i?size:size*2/3,1);
    mesh.renderOrder=i?-1:-2;
    scene.add(mesh);
    return {mesh,u,x,y,z,size,phase,period};
  });
  // Closed, mirrored spirals. Sample the same path a beat behind for a soft tail.
  const point=new T.Vector3();
  function place(cat,t,out){
    const a=t*(cat.phase===1.8?.78:.66)+cat.phase;
    const radius=1+.29*Math.sin(a*2);
    const sign=cat.phase===1.8?1:-1;
    return out.set(cat.x+sign*(-3.5+6.8*Math.cos(a)*radius),
      cat.y+2+7.6*Math.sin(a)*radius+2.7*Math.cos(2*a),cat.z+6*Math.sin(a*2));
  }
  const segments=22;
  const tailGeo=new T.BufferGeometry(),indices=[],colors=[];
  const pos=new T.BufferAttribute(new Float32Array(segments*12),3).setUsage(T.DynamicDrawUsage);
  for(let k=0;k<2;k++){
    const color=new T.Color(k?'#45dbff':'#fe57c9');
    for(let i=0;i<segments;i++){
      const v=(k*segments+i)*2,fade=(1-i/segments)**2;
      if(i)indices.push(v-2,v-1,v,v,v-1,v+1);
      for(let j=0;j<2;j++)colors.push(color.r,color.g,color.b,fade*(j?.12:.55));
    }
  }
  tailGeo.setAttribute('position',pos);
  tailGeo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  tailGeo.setIndex(indices);
  const tail=new T.Mesh(tailGeo,new T.MeshBasicMaterial({transparent:true,vertexColors:true,
    blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false}));
  tail.frustumCulled=false;tail.material.forceSinglePass=true;tail.renderOrder=-3;
  if(!reducedMotion)scene.add(tail);
  let t=0;
  return (camera,actor,dt)=>{
    if(!reducedMotion)t+=Math.min(.12,dt);
    for(const cat of cats){
      const {mesh,u,phase,period}=cat;
      const beat=t+phase;
      const wave=Math.sin(beat*(phase?1.12:.57));
      const smile=.5+.5*Math.sin(beat*(phase?1.55:1.12));
      const since=beat%period;
      const pulse=d=>1-T.MathUtils.smoothstep(Math.abs(d),.025,.175);
      u.blink.value=reducedMotion?0:Math.max(pulse(since-1.2),phase===1.8?pulse(since-1.52):0);
      u.grin.value=phase?smile*smile:reducedMotion?.8:.5-.5*Math.cos(t*.54);
      if(phase&&!reducedMotion){
        place(cat,t,mesh.position);
        u.glow.value=.79+.17*wave;
        const base=phase===1.8?0:segments*2;
        for(let i=0;i<segments;i++){
          place(cat,t-i*.127,point);
          const w=(1-i/segments)*3.8;
          pos.setXYZ(base+2*i,point.x,point.y-w,point.z);
          pos.setXYZ(base+2*i+1,point.x,point.y+w,point.z);
        }
      }
      mesh.quaternion.copy(camera.quaternion);
      if(phase)mesh.rotateZ(wave*.26);
      // The market faces +Z, so the viewer's right points toward -X.
      const depth=Math.max(12,mesh.position.z-actor.z);
      const dx=(mesh.position.x-actor.x)/depth;
      const dy=(mesh.position.y-(actor.y||0)-1.5)/depth;
      const gaze=u.gaze.value;
      gaze.x=T.MathUtils.damp(gaze.x,.40*Math.tanh(dx*3)+.056*Math.sin(beat*2.3),7,dt);
      gaze.y=T.MathUtils.damp(gaze.y,.20*Math.tanh(dy*3),7,dt);
    }
    if(!reducedMotion)pos.needsUpdate=true;
  };
}
