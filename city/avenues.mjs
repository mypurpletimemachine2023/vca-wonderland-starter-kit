// Local street coordinates: x runs along the curb and +z points towards the road.
import {paintArcade,paintRoses} from './arcades.mjs';
import {rosewood} from './rosewood.mjs';
export function createAvenues(T,scene,blockers){
  let seed=319;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function paint(w,h,draw){
    const canvas=document.createElement('canvas'); canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  // Stable ownership survives instancing. Sidestones and paths remain driveable.
  let owner=null;
  function assembly(kind,x,z,radius){
    const p=new T.Vector3(x,0,z).applyMatrix4(base);
    owner={kind,x:p.x,z:p.z,radius,solids:[]};
  }
  const batches=[],obj=new T.Object3D(),base=new T.Matrix4();
  function batch(name,geometry,material){
    const entries=[]; batches.push({name,geometry,material,entries});
    return (x,y,z,w,h,d,color=0xffffff,rx=0,ry=0,rz=0)=>{
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
      entries.push([obj.matrix.clone().premultiply(base),color,owner]);
    };
  }
  const enamel=new T.MeshStandardMaterial({roughness:.58,metalness:.13});
  const gold=0xe6a547, wine=0x741536,cream=0xffecd1;
  const box=batch('Plinths and cornices',new T.BoxGeometry(),enamel);
  const orb=batch('Royal finials',new T.SphereGeometry(.5,8,5),enamel);
  const clock={value:0},still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glow=batch('Firefly bulbs',new T.SphereGeometry(.5,6,4),new T.MeshBasicMaterial({toneMapped:false}));
  const {tree,shadow}=rosewood({T,batch,paint,glow,clock,still});
  function panel(name,map){
    return batch(name,new T.PlaneGeometry(),new T.MeshBasicMaterial({map,alphaTest:.42,side:T.DoubleSide,toneMapped:false}));
  }
  const paving=paint(1024,256,(c,w,h)=>{
    c.fillStyle='#241932';c.fillRect(0,0,w,h);
    for(let i=0;i<32;i++)for(let j=0;j<8;j++){
      c.fillStyle=['#68586a','#51455c','#695263','#746071'][(i+j)%2+2*(random()>.65)];
      c.fillRect(i*32+1,j*32+1,30,30);c.fillStyle='#aa8b8a';c.fillRect(i*32+1,j*32+1,30,1);
    }
    for(const y of [10,232]){
      c.fillStyle='#b48451';c.fillRect(0,y-2,w,20);c.fillStyle='#451d38';c.fillRect(0,y,w,16);
      for(let i=0;i<64;i++){c.save();c.translate(i*16+8,y+8);c.rotate(Math.PI/4);c.fillStyle=i%2?'#ecc489':'#bb4864';c.fillRect(-5,-5,10,10);c.restore()}
    }
    for(let i=0;i<28000;i++){c.fillStyle=random()<.5?'#fff1':'#0002';c.fillRect(random()*w,random()*h,2,1)}
  });
  const tiles=batch('Porcelain promenade',new T.PlaneGeometry(),new T.MeshStandardMaterial({map:paving,roughness:.54}));
  const rail=panel('Heart scroll ironwork',paint(1024,192,(c,w,h)=>{
    for(let n=0;n<6;n++){
      c.save();c.translate(n*170+86,0);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        for(const [color,line] of [['#401627',15],['#c18541',10],['#ffe19a',3]]){
          c.strokeStyle=color;c.lineWidth=line;c.beginPath();c.moveTo(0,180);c.bezierCurveTo(3,117,83,117,66,51);c.bezierCurveTo(55,7,3,39,28,64);c.stroke();
          c.beginPath();c.moveTo(78,0);c.lineTo(78,192);c.stroke()
        }c.restore()
      }
      c.fillStyle='#e5a74c';c.font='100px Georgia';c.textAlign='center';c.fillText('\u2665',0,113);
      c.fillStyle='#af1638';c.font='80px Georgia';c.fillText('\u2665',0,107);c.restore()
    }
  }));
  function railing(x,z){
    assembly("railing",x,z,1.4);
    rail(x,.61,z,4.5,.8,1);
    for(const y of [.22,1])box(x,y,z,4.56,.075,.1,gold);
    for(const a of [-2.25,0,2.25]){
      box(x+a,.63,z,.14,1.03,.14,0x582344);
      orb(x+a,1.18,z,.25,.28,.25,gold);
      glow(x+a,1.3,z,.095,.095,.095,0xffdc89)
    }
  }
  const roses=panel('Painted roses',paint(512,160,c=>paintRoses(c,random)));
  function planter(x,z){
    assembly("roses",x,z,.84);
    shadow(x,z,3.9,1.88);
    box(x,.3,z,2.25,.45,.88,cream);
    for(const y of [.16,.54])box(x,y,z,2.38,.09,.97,gold);
    for(const s of [-1,1])box(x+s*1.05,.34,z,.12,.38,.94,wine);
    for(const side of [-1,1])roses(x,.82,z+side*.39,2.25,.66,1,0xffffff,-.24*side);
    roses(x,1.01,z,2.24,.79,1,0xffffff,-Math.PI/2);
    for(let i=0;i<7;i++){
      const a=x-.91+.3*i;
      orb(a,.68,z,.78,.56,.84,i%2?0x1a593e:0x306949);
    }
  }
  function verge(swap,lane,side,middle){
    owner=null;
    const yaw=swap?(side===1?Math.PI:0):-side*Math.PI/2;
    const a=lane+side*4.84;
    base.makeRotationY(yaw).setPosition(swap?middle:a,0,swap?a:middle);
  }
  for(const swap of [false,true])for(const lane of [-35,0,35])for(const side of [-1,1])for(const middle of [-17.5,17.5]){
    verge(swap,lane,side,middle);
    const loop=(!swap&&lane===35)||(swap&&lane===0);
    const dir=Math.sign(middle)*(swap?-side:side);
    const offset=loop?dir*2.8:0,len=loop?18.6:24.2;
    tiles(offset,swap?.049:.044,-2.91,len,5.8,1,0xffffff,-Math.PI/2);
    box(offset,.08,-.16,len,.16,.29,0x9a7580);
    box(offset,.164,-.15,len,.022,.18,gold);
    const ramp=!swap&&lane===-35&&side!==Math.sign(middle);
    const gate=swap&&lane===-35&&middle<0;
    for(const s of [-1,1]){
      if(loop&&s===-dir)continue;
      planter(s*8.7,-.84);
      if(!gate)railing(s*4.98,-.68);
    }
    if(!ramp&&!gate&&lane===0)planter(0,-.84);
  }
  const trades=[
    ['TARTS & CO.','#8e143c','\u2665'],['TEA ROOM','#10605a','\u2663'],
    ['BONBONS','#78224c','\u2666'],['MOON TONIC','#303064','\u2660']
  ];
  // White marks the backlit glass and the lettering. Timber remains lit by the street.
  const mask=paint(512,384,c=>{
    c.fillStyle='#151515';c.fillRect(0,0,512,384);
    c.fillStyle='#999';c.fillRect(14,13,484,60);
    for(const x of [97,256,415]){
      const r=x===256?48:70;
      c.fillStyle='#fff';c.beginPath();c.arc(x,151+r,r,Math.PI,2*Math.PI);
      c.lineTo(x+r,x===256?220:344);c.lineTo(x-r,x===256?220:344);c.fill()
    }
  });
  const storefronts=trades.map(([name,color,icon],i)=>{
    const map=paint(1024,768,c=>paintArcade(c,name,color,icon,i));
    const surface=new T.MeshStandardMaterial({map,roughness:.64,metalness:.12,emissive:0xffe4bf,emissiveMap:map,emissiveIntensity:.71});
    surface.onBeforeCompile=s=>{
      s.uniforms.shopMask={value:mask};
      s.fragmentShader='uniform sampler2D shopMask;\n'+s.fragmentShader
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float pane=texture2D(shopMask,vMapUv).r;
        roughnessFactor=mix(roughnessFactor,.22,pane);`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance*=pane;
        float angle=1.-abs(dot(normalize(vViewPosition),normal));
        totalEmissiveRadiance+=vec3(.095,.16,.24)*pane*angle*angle;`);
    };
    return batch(name,new T.PlaneGeometry(),surface);
  });
  const spire=batch('Candy turrets',new T.CylinderGeometry(.07,.5,1,8),enamel);
  const spills=batch('Warm window glow',new T.PlaneGeometry(),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ff98438c');g.addColorStop(1,'#e2581900');c.fillStyle=g;c.fillRect(0,0,128,128)
    })
  }));
  const point=new T.Vector3();
  function solid(x,z,radius,height){
    point.set(x,0,z).applyMatrix4(base);const b={x:point.x,z:point.z,radius,height};
    blockers.push(b);owner?.solids.push(b);
  }
  const chimneys=[];
  function shop(kind,setback){
    const tint=trades[kind][1],front=setback,peak=kind%2?7.7:6.6;
    assembly("shop",0,front-2,3);
    box(0,2.56,front-2,6.84,5.12,3.98,tint);
    for(const x of [-1.62,1.62])solid(x,front-2,1.84,peak);
    storefronts[kind](0,2.57,front,6.8,5.06,1);
    shadow(0,front,12,4.3);
    shadow(0,front+.42,3.3,1.12);
    for(const s of [-1,1]){
      shadow(s*3.03,front+.62,1.86,1.75);
      shadow(s*3.36,front-1.8,2.36,6.6);
      const center=2.11*s;
      box(center,.46,front+.09,2.17,.15,.38,0x51213a);
      box(center,.56,front+.13,2.22,.08,.42,gold);
      for(const k of [-1,1]){
        const post=center+k*1.01;
        box(post,1.89,front+.063,.095,2.63,.16,0x4a2331);
        box(post,1.89,front+.153,.04,2.63,.035,gold);
        orb(post,.69,front+.13,.21,.19,.21,gold);
      }
      box(s*.72,1.6,front+.05,.107,3.12,.23,gold);
      orb(s*.14,1.36,front+.12,.16,.16,.13,gold);
      box(s*2.98,2.99,front+.52,.088,.11,1.36,gold,-.58);
      storefronts[kind](s*3.43,2.54,front-2,3.97,5,1,0xffffff,0,s*Math.PI/2);
      box(3.37*s,2.6,front,.21,5.18,.32,gold);
      for(const y of [.3,3.78,5.2])box(3.37*s,y,front,.38,.31,.48,cream);
      orb(3.37*s,5.52,front,.5,.58,.5,gold);
      glow(3.37*s,5.86,front,.18,.23,.18,0xffce75);
      spills(s*2,.088,front+.7,5,6,1,0xffffff,-Math.PI/2);
    }
    for(const y of [3.98,5.13]){
      box(0,y-.09,front-2,7.02,.13,4.31,0x451928);
      box(0,y,front-2,7.09,.14,4.36,gold);
    }
    for(let i=-6;i<=6;i++){
      const color=i%2?cream:tint;
      box(i*.5,3.62,front+.56,.505,.09,1.36,color,.42);
      orb(i*.5,3.32,front+1.16,.52,.43,.18,color);
      glow(i*.5,3.31,front+1.27,.071,.071,.071,0xffe6a3);
    }
    spire(0,(peak+5.16)/2,front-2,7.82,peak-5.16,4.56,kind%2?0x123349:0x4d1439,0,Math.PI/8);
    orb(0,peak,front-2,.49,.6,.49,gold);
    box(-2,6,front-2.62,.61,2.2,.61,wine);
    box(-2,7.12,front-2.62,.85,.23,.85,cream);
    chimneys.push({point:new T.Vector3(-2,7.25,front-2.62).applyMatrix4(base),owner});
    for(let j=0;j<12;j++){
      const dx=(j-5.5)*.58;
      orb(dx,5.19,front+.13,.82,.17+random()*.19,.35,cream);
    }
    // Articulated corner shrubs and inset entrance step.
    box(0,.105,front+.26,1.9,.17,.53,0xb89480);
    for(const s of [-1,1]){
      box(3.05*s,.37,front+.6,.62,.72,.62,cream);
      box(3.05*s,.65,front+.6,.72,.12,.72,gold);
      orb(3.05*s,1.07,front+.6,.88,1.06,.88,0x176052)
    }
  }
  // Hand placed outside travel lanes, including the garden ramp run-outs.
  const addresses=[
    [0,-35,-1,-25,0],[0,-35,-1,-11,1],[0,-35,1,-10.6,2],
    [0,-35,-1,25,3],[0,-35,1,12,1],[0,0,-1,-18,3],[0,0,1,17,0],
    [0,35,-1,-22,2],[0,35,-1,21,1],[0,35,1,19,3],[0,35,1,26,2],
    [1,35,1,-23,2],[1,35,1,-15.8,1],[1,35,-1,14,3],[1,35,1,16,0],
    [1,-35,-1,-24,1],[1,-35,1,12,3],[1,-35,-1,21,2],
    [1,0,1,-20,0],[1,0,-1,20,1],[1,0,1,21,2]
  ];
  for(const [swap,lane,side,mid,kind] of addresses){
    verge(swap,lane,side,mid);shop(kind,lane!==0?-4.62:-5.96)
  }
  // Gardens beyond the Keep junction and the two market exits.
  for(const [x,z,heading] of [[47,-46,-.7],[-47,46,2.35],[46,46,-2.35]]){
    owner=null;
    base.makeRotationY(heading).setPosition(x,0,z);
    tiles(0,.043,0,14,9,1,0xffffff,-Math.PI/2);
    for(const s of [-1,1]){
      railing(3*s,3.82);
      assembly("hedge",3*s,2,2.4);
      for(let j=0;j<3;j++){
        const dx=(2.2+j*1.36)*s;
        orb(dx,1.2,2,2.5,2.24,2.2,0x235044);
        roses(dx,1.78,2.61,2,1,1,0xffffff,-.5);
      }
      planter(s*1.65,3.35);
    }
    for(let j=0;j<3;j++){
      assembly("fir",0,1,2.6);
      const h=3.9-j*.98,x=(j-1)*2.6;
      box(x,.45,1,1.85,.84,1.85,cream);
      box(x,.84,1,1.97,.16,1.97,gold);
      spire(x,h/2+1,1,2.55,h,2.55,0x195747);
      orb(x,h+1,1,.44,.51,.44,gold);
      for(let k=0;k<24;k++){
        const r=1.26*(1-k/26),a=k*.9;
        glow(x+r*Math.cos(a),1+h*k/25,1+r*Math.sin(a),.13,.14,.13,0xffcf72);
      }
    }
  }
  // Rose standards in the corner squares. Keep trunks behind the promenades.
  for(const x of [-45,-24,-11,11,24,45])for(const z of [-45,-24,-11,11,24,45]){
    if((x>36&&z<0)||(x<-36&&z<-36)||blockers.some(b=>Math.hypot(b.x-x,b.z-z)<b.radius+2.1))continue;
    base.makeTranslation(x,0,z);
    const h=3+random()*1.9;
    assembly("rosewood",0,0,.38);
    tree(h);
    solid(0,0,.38,h);
    for(let j=0;j<3;j++)box(0,j*.16+.12,0,2.2-j*.28,.16,2.2-j*.28,[0x562d48,gold,cream][j]);
  }
  // Wind carries the tea steam. All puffs share one draw and one time uniform.
  if(!still){
    const steam=batch('Tea steam',new T.PlaneGeometry(),new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{clock},
      vertexShader:`uniform float clock;varying vec2 v;varying float age;
        void main(){
          vec4 p=instanceMatrix[3];v=uv*2.-1.;
          age=fract(.19*clock+instanceMatrix[0][0]);
          p.y+=age*3.;p.x+=age*(1.25+.36*sin(clock+p.z+age*5.));
          p=modelViewMatrix*p;p.xy+=position.xy*(.43+age*2.3);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying vec2 v;varying float age;
        void main(){float a=1.-smoothstep(.06,1.,length(v));gl_FragColor=vec4(.92,.8,.88,.14*a*sin(age*3.14159));}`
    }));
    base.identity();
    for(const c of chimneys){owner=c.owner;const p=c.point;for(let i=0;i<4;i++)steam(p.x,p.y,p.z,1+i*.25+Math.abs(p.x)*.17,1,1);}
  }
  for(const {name,geometry,material,entries} of batches){
    if(!entries.length)continue;
    const mesh=new T.InstancedMesh(geometry,material,entries.length);
    mesh.userData.assemblies=entries.map(e=>e[2]);
    mesh.name=name;entries.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
    mesh.computeBoundingSphere();scene.add(mesh)
  }
  return time=>{clock.value=time};
}
