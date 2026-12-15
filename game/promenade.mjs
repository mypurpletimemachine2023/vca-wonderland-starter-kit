// One shared lantern atlas, batched architecture and a directional wet stone sheen.
import {createAvenues} from './avenues.mjs';
import {cadenceController,addGlassViaduct} from './looking-glass.mjs';
export function createPromenade(T,scene,renderer,blockers){
  const animate=createAvenues(T,scene,blockers);
  addGlassViaduct(T,scene);
  const cadence=cadenceController(ratio=>{
    if(Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio);
  });
  function update(time){animate(time);cadence.frame(performance.now(),document.hidden)}
  const bronze=[],lights=[],frames=[],halos=[],walls=[];
  const lanes=[-35,0,35];
  for(const swap of [false,true])for(const lane of lanes)for(const sign of [-1,1]){
    const at=(x,y,z)=>swap?[z,y,x]:[x,y,z];
    const edge=lane+sign*4.56;
    for(const z of [-46,-28,-7,7,28,46]){
      if(Math.abs(lane)===35&&z===-46)continue;
      const place=(y,r,h)=>[...at(edge,y,z),r,h,r];
      bronze.push(place(.26,.52,.5),place(1.65,.115,2.85),place(2.92,.54,.13),place(3.66,.65,.13),place(3.84,.17,.26));
      lights.push(place(3.3,.39,.65),place(.51,.53,.065));
      halos.push([...at(edge,3.3,z),3.55]);
      if(Math.abs(z)===7){
        const dir=Math.sign(z);
        frames.push([...at(edge,.11,z+dir*10.5),swap?21:.24,.16,swap?.24:21]);
        for(let i=1;i<21;i++){
          const y=3.4-.78*Math.sin(Math.PI*i/21);
          lights.push([...at(edge,y,z+dir*i),.116,.151,.116]);
          halos.push([...at(edge,y,z+dir*i),.75]);
        }
      }
    }
  }
  let outerRing=false;
  function batch(data,geo,mat){
    const m=new T.InstancedMesh(geo,mat,data.length),o=new T.Object3D();
    data.forEach(([x,y,z,w,h,d],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
    if(!outerRing&&data!==frames)m.userData.lanterns=true;
    if(outerRing)m.userData.cityRim=true;
    scene.add(m);return m;
  }
  const brass=new T.MeshStandardMaterial({color:0x995328,metalness:.36,roughness:.33});
  batch(bronze,new T.CylinderGeometry(.37,.55,1,8),brass);
  batch(frames,new T.BoxGeometry(),brass);
  batch(lights,new T.SphereGeometry(.56,7,5),new T.MeshBasicMaterial({color:0xffdf91,toneMapped:false}));
  const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec2 v;void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(mix(vec3(.94,.22,.12),vec3(1.,.61,.23),a),.76*a*a*a+.09*a*a);}'});
  const bloom=batch(halos,new T.PlaneGeometry(),glow);
  outerRing=true;
  // A ring of staggered arcade windows beyond the playable roads.
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const ctx=c.getContext('2d');ctx.fillStyle='#211932';ctx.fillRect(0,0,256,512);
  for(let j=0;j<6;j++){
    ctx.fillStyle='#58405c';ctx.fillRect(0,j*84,256,4);
    for(let i=0;i<5;i++){
      const x=i*51+25,y=j*84+36;
      ctx.fillStyle=(i*7+j*3)%5<2?'#392842':j%3?'#fda557':'#ffc686';
      ctx.shadowBlur=12;ctx.shadowColor=ctx.fillStyle;ctx.beginPath();ctx.arc(x,y,10,Math.PI,2*Math.PI);ctx.lineTo(x+10,y+27);ctx.lineTo(x-10,y+27);ctx.fill();ctx.shadowBlur=0;
      ctx.fillStyle='#311d38';ctx.fillRect(x-1,y-10,2,38);ctx.fillRect(x-11,y+4,22,3);
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  for(const side of [-1,1])for(let i=-6;i<=6;i++){
    const h=7+Math.cos(i*37+side)*3+Math.abs(i%3)*2;
    const other=8+Math.sin(i*13+side)*3+Math.abs((i+1)%3)*2;
    const depth=74+Math.cos(i*9)*3;
    walls.push([i*11,h/2,side*depth,10.8,h,7],[side*depth,other/2,i*11,7,other,10.8]);
  }
  batch(walls,new T.BoxGeometry(),new T.MeshBasicMaterial({map,color:0xc0b9dc}));
  // Stagger the district's roofline without extending the playable street grid.
  const roofs=[],rims=[],tips=[],towers=[];
  walls.forEach(([x,,z,,h],i)=>{
    const peak=3+(i*7%5);
    const w=i%2?8.2:12.3,d=i%2?12.3:8.2;
    roofs.push([x,h+peak*.48,z,w,peak,d]);
    rims.push([x,h,z,w*.91,.24,d*.91]);
    tips.push([x,h+peak,z,.45,.65,.45]);
    if(i%3===1){
      const top=h+peak+1.4;
      towers.push([x,top-2.4,z,3.5,4.8,3.5]);
      roofs.push([x,top+3,z,5.6,6.1,5.6]);
      tips.push([x,top+6.1,z,.61,1,.61]);
      rims.push([x,top,z,4,.25,4]);
    }
  });
  const roof=new T.CylinderGeometry(.02,.55,1,4);
  roof.rotateY(Math.PI/4);
  batch(roofs,roof,new T.MeshStandardMaterial({color:0x482043,roughness:.68}));
  batch(towers,new T.CylinderGeometry(.48,.57,1,8),new T.MeshBasicMaterial({map,color:0xcbb6ce}));
  batch(rims,new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x9a5943}));
  batch(tips,new T.OctahedronGeometry(.55),new T.MeshBasicMaterial({color:0xffce72}));
  outerRing=false;
  const strength={value:1};
  function wet(mat){
    mat.roughness=.43;
    mat.onBeforeCompile=s=>{
      s.uniforms.sheen=strength;
      s.vertexShader='varying vec3 streetPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nstreetPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader='varying vec3 streetPos;uniform float sheen;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray=normalize(streetPos-cameraPosition);
        vec2 q=streetPos.xz+ray.xz*3.25/max(.06,-ray.y);
        float noiseLine=fract(sin(dot(floor(streetPos.xz*vec2(47.,27.)),vec2(7.13,35.7)))*438.25);
        vec2 d=abs(abs(mod(q+17.5,35.)-17.5)-4.56);
        vec2 e=abs(abs(mod(q+17.5,35.)-17.5)-7.);
        float strip=min(d.x+.29*e.y,d.y+.29*e.x);
        float sparkle=exp(-strip*1.75)*smoothstep(.02,.2,-ray.y);
        outgoingLight+=sheen*(.36+noiseLine)*sparkle*vec3(.92,.34,.085);
        #include <opaque_fragment>`);
    };
  }
  const settings=document.createElement('button');
  settings.style.cssText='position:fixed;bottom:min(54px,12vh);left:50%;transform:translateX(-50%);z-index:48;background:#281523;color:#ffe3a6;border:1px solid #d4a551;border-radius:12px;padding:10px;font:14px Georgia';
  settings.hidden=true;document.body.append(settings);
  const presets=['Mobile','Balanced','High'];
  let level=matchMedia('(pointer:coarse)').matches?0:1;
  try{const v=presets.indexOf(localStorage.getItem('wh.graphics'));if(v>=0)level=v}catch{}
  function apply(){
    cadence.select(level,devicePixelRatio,performance.now());
    bloom.visible=level!==0;strength.value=[.48,.83,1][level];
    settings.textContent='Graphics \u00b7 '+presets[level];
  }
  settings.onclick=()=>{level=(level+1)%3;apply();try{localStorage.setItem('wh.graphics',presets[level])}catch{}};
  apply();return {wet,settings,update};
}
