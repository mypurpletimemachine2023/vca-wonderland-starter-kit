import * as T from 'three';
import { installWinterTrees } from './winter-trees.mjs';
import { pierPoints, pierIndices } from './woodland-pier.mjs';
import { loadWonderlandTexture } from './wonderland-textures.mjs';

const tau = Math.PI * 2;
const ease = n => (n = Math.max(0, Math.min(1,n)), n*n*(3-2*n));
export function roadY(z,x=0) {
 const base=10*ease((z+280)/104)*ease((-57-z)/119);
 if(z<=-198||z>=-86||x<8)return base;
 const row=lanes(z);
 return x<(row.at(-1)+row.at(-2))*.5?base:base+16*ease((z+198)/66)*ease((-86-z)/46);
}
export function lanes(z){
 const t=Math.max(0,(z+280)/135),main=4.1*Math.sin(t*tau)*Math.sin(t*Math.PI);
 const u=ease((z+145)/77),row=z<=-145?[main]:[-35*u,-12*u,35*u];
 if(z> -242&&z< -57){
   const rise=ease((z+242)/111);
   row.push((1-rise)*main+rise*(51-16*ease((z+85)/28)));
 }
 return row;
}
function dragonSign(group){
 const c=document.createElement('canvas');c.width=768;c.height=160;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#39132e';ctx.fillRect(0,0,768,160);
 ctx.strokeStyle='#ffce76';ctx.lineWidth=7;ctx.strokeRect(7,7,754,146);
 ctx.textAlign='center';ctx.fillStyle='#fff3ba';ctx.font='bold 60px Georgia';
 ctx.fillText('DRAGON DROP',384,79);
 ctx.fillStyle='#83ffeb';ctx.font='bold 34px sans-serif';ctx.fillText('HIGH ROAD   •   KEEP LEFT',384,129);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(8,1.67),new T.MeshBasicMaterial({map,toneMapped:false}));
 sign.rotation.y=Math.PI;sign.position.set(lanes(-237)[0]+2,roadY(-237)+5.3,-237);group.add(sign);
}
// Opaque static batches for piers, snow, ribbon inlay and lamp housings.
class Batch {
  constructor(){ this.p=[]; this.c=[]; this.tint=new T.Color(); this.lights=[]; this.spots=[]; }
  face(a,b,c,hex,light=1) {
    this.tint.setHex(hex).multiplyScalar(light);
    this.p.push(...a,...b,...c);
    for(let i=0;i<3;i++) this.c.push(this.tint.r,this.tint.g,this.tint.b);
  }
  quad(a,b,c,d,hex,light) {
    this.face(a,b,c,hex,light); this.face(a,c,d,hex,light);
  }
  ring(x,y,z,r,h,top,hex,sides=8) {
    const v=(i,t)=>[x+(t?top:r)*Math.cos(tau*i/sides),y+t*h,z+(t?top:r)*Math.sin(tau*i/sides)];
    for(let i=0;i<sides;i++) {
      this.quad(v(i,0),v(i,1),v(i+1,1),v(i+1,0),hex,.83+.16*Math.cos(tau*i/sides));
      if(top) this.face(v(i,1),[x,y+h,z],v(i+1,1),hex);
    }
  }
  finish(group,name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
    if(name==='Sugar Snow Valley'){
      const uv=new Float32Array(this.p.length/3*2);
      for(let i=0,j=0;i<this.p.length;i+=3){
        uv[j++]=(this.p[i]+this.p[i+2]*.24)/6;
        uv[j++]=(this.p[i+2]-this.p[i]*.24)/6;
      }
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      const powder=new T.TextureLoader().load('woodland/powder.webp');
      powder.wrapS=powder.wrapT=T.MirroredRepeatWrapping;
      powder.colorSpace=T.SRGBColorSpace;
      powder.anisotropy=4;
      mesh.material.map=powder;
      mesh.material.color.setRGB(1.47,1.29,1.12);
    }
    mesh.name=name;group.add(mesh);
  }
}

function addGlow(group,batches) {
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/31.5;
    pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**2)],i*4);
  }
  const map=new T.DataTexture(pixels,64,64);
  map.magFilter=T.LinearFilter; map.minFilter=T.LinearFilter; map.needsUpdate=true;
  const bulbs=batches.flatMap(b=>b.lights),spots=batches.flatMap(b=>b.spots);
  const glow=new T.BufferGeometry();
  glow.setAttribute('position',new T.Float32BufferAttribute(bulbs.flat(),3));
  group.add(new T.Points(glow,new T.PointsMaterial({
    color:0xffae52,size:3.6,map,transparent:true,opacity:.74,blending:T.AdditiveBlending,
    toneMapped:false,depthWrite:false
  })));
  const fairy=new T.BufferGeometry();
  fairy.setAttribute('position',new T.Float32BufferAttribute(batches.flatMap(b=>b.fairy||[]),3));
  if(fairy.attributes.position.count) group.add(new T.Points(fairy,new T.PointsMaterial({
    color:0xffbb68,size:1.25,map,transparent:true,opacity:.68,blending:T.AdditiveBlending,
    toneMapped:false,depthWrite:false
  })));
  const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const decals=new T.InstancedMesh(plane,new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false
  }),spots.length);
  spots.forEach(([x,y,z,w,tint],i)=>{
    decals.setMatrixAt(i,new T.Matrix4().makeScale(w,1,w).setPosition(x,y,z));
    decals.setColorAt(i,new T.Color(tint));
  });
  group.add(decals);
}

function snowY(x,z) {
  const valley = -12*ease((z+280)/26)*ease((-57-z)/27);
  const shoulder = 15 + 37*ease((z+280)/125);
  const peaks = ease((Math.abs(x)-shoulder)/49);
  return valley + peaks*(26+7*Math.sin(x*.25+z*.1)+4*Math.sin(z*.27)) * ease((-57-z)/37);
}

function addSnow(b) {
  const p=(x,z)=>[x,snowY(x,z)-.035,z];
  for(let z=-393;z< -57;z+=4) {
    for(let x=-128;x<128;x+=4){
      const tone = .95+.045*Math.cos(.16*x+.21*z);
      b.quad(p(x,z),p(x+4,z),p(x+4,z+4),p(x,z+4),0x9ab2ce,tone);
    }
  }
  // Compacted trail, with a scalloped drift on each verge.
  const edge=(s,z,n)=>[s*(2.1+.28*Math.sin(z*.42+s)+n*.41+3.9*ease((z+302)/22)),.002-n*.006,z];
  for(let z=-374;z< -280;z++){
    b.quad(edge(-1,z,0),edge(1,z,0),edge(1,z+1,0),edge(-1,z+1,0),0x748baa);
    for(const s of [-1,1]){
      b.quad(edge(s,z,0),edge(s,z,1),edge(s,z+1,1),edge(s,z+1,0),0xc0d6e8);
      if(z%4===0 && z< -302) b.ring(s*(1.52+.18*Math.sin(z)),.019,z,.056,.007,.055,0xeed09b,4);
    }
  }
}

function lamp(b,x,y,z,h=2.85) {
  b.lights.push([x,y+h-.12,z-.17]);
  b.ring(x,y,z,.26,.29,.18,0x532841);
  b.ring(x,y+.27,z,.21,.13,.14,0xf5b13b);
  b.ring(x,y+.4,z,.082,h-.87,.056,0x392539);
  b.ring(x,y+h-.47,z,.105,.15,.23,0xc47825);
  b.ring(x,y+h-.32,z,.15,.4,.205,0xffed9e,6);
  b.ring(x,y+h-.345,z,.212,.045,.192,0xffbc4f,12);
  b.ring(x,y+h+.045,z,.236,.052,.25,0xfcc46d,12);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    b.ring(x+.183*Math.cos(a),y+h-.32,z+.183*Math.sin(a),.014,.405,.014,0x743c28,4);
  }
  b.ring(x,y+h+.08,z,.3,.26,.038,0x892d48,6);
  b.ring(x,y+h+.34,z,.074,.15,0,0xffcf4c);
}

// A shared world-space projection keeps the veins aligned through all three
// exits. A second attribute carries the local distance to the illuminated rails.
function marble(group,positions,rail){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('rail',new T.Float32BufferAttribute(rail,1));
  const material=new T.ShaderMaterial({
    side:T.DoubleSide, fog:true, toneMapped:false,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),slab:{value:null}},
    vertexShader:`
      attribute float rail;
      varying float edge;
      varying vec3 world;
      #include <fog_pars_vertex>
      void main(){
        world=position;
        edge=rail;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D slab;
      varying float edge;
      varying vec3 world;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=world.xz;
        vec3 stone=texture2D(slab,p/11.).rgb;
        float tile=texture2D(slab,vec2(p.y,-p.x)*.27).r;
        float fine=texture2D(slab,p*.91).g;
        // Gold hairlines carried by a smoky, low-frequency marble grain.
        float phase=p.x*.89+p.y*.69+sin(p.y*1.3+p.x*.34)+.37*sin(p.x*2.48+p.y*2.1)+tile*2.8;
        float vein=abs(sin(phase));
        float width=max(.012,fwidth(vein));
        float trace=(1.-smoothstep(.004,.013+width,vein))*(.012/width);
        float polished=clamp(.78+tile-.58*stone.r-fine,.36,1.);
        vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
        if(normal.y<0.)normal=-normal;
        normal.xz+=(vec2(tile,fine)-vec2(.04,.015))*.38;
        vec3 eye=normalize(cameraPosition-world);
        float graze=pow(1.-clamp(dot(eye,normalize(normal)),0.,1.),3.);
        vec3 color=stone*vec3(.75,.92,1.32)+vec3(.009,.008,.026);
        color+=vec3(.17,.087,.029)*trace+vec3(.02,.009,.04)*exp(-vein*6.);
        color+=vec3(.04,.043,.095)*graze*polished;
        // Stretched reflections of the amber lamps, spaced at 12 metres.
        float across=5.82-abs(edge);
        float along=abs(fract(p.y/12.+.5)-.5)*12.;
        float streak=across-mix(.35,1.5,graze)+tile*2.;
        float shine=1./(1.+streak*streak*3.+along*along*.31);
        color+=vec3(1.,.38,.07)*(shine*polished*.81+.18*exp(-abs(across)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Royal highway · veined midnight marble';
  group.add(mesh);
  loadWonderlandTexture('regalPaving').catch(()=>loadWonderlandTexture('midnightRoad')).then(texture=>{
    const slab=texture.clone();
    slab.wrapS=slab.wrapT=T.RepeatWrapping;
    slab.anisotropy=2;
    slab.needsUpdate=true;
    material.uniforms.slab.value=slab;
  }).catch(()=>{}); // The shader still draws veins and light pools offline.
}

function addBridge(b,group) {
  const positions=[],rail=[];dragonSign(group);
  const pier=(x,y,z)=>{
    const vertex=i=>[x+13*pierPoints[i*3],-13+(12.4+y)*pierPoints[i*3+1],z+17*pierPoints[i*3+2]];
    for(let i=0;i<pierIndices.length;i+=3) {
      b.face(...pierIndices.slice(i,i+3).map(vertex),0x614059,.7+(i%9)*.04);
    }
    b.ring(x,y-.98,z,1.68,.48,2.09,0x9a602e);
  };
  // Overlapping branches share a single top face until the median opens up.
  for(let z=-280;z< -57;z++){
    const A=lanes(z), B=lanes(z+1);
    if(A.length===1&&B.length===2)A.push(A[0]);
    if(A.length===2&&B.length===4)A.unshift(A[0],A[0]);
    if(B.length<A.length)B.push(B.at(-1));

    for(let i=0;i<A.length;i++){
      const x=A[i], x1=B[i],h=roadY(z,x),k=roadY(z+1,x1);
      const gap=(row,s)=>Math.abs(row[i+s]-row[i]) || (row[i+s]==null ? Infinity : 0);
      const span=(r,s)=>Math.min(7.2,gap(r,s)*.5);
      for(const [side,step] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
        const offset=side*span(step?B:A,side);
        positions.push((step?x1:x)+offset,step?k:h,z+step);
        rail.push(offset/1.2);
      }
      if(z%13===0 && (i===0||gap(A,-1)>6)) pier(x,h,z);
      if((A.length===1||gap(A,-1)>6||i===0) && z%8===0) {
        const v=(s,t)=>[x+.55*s,h+.018+(k-h)*t,z+t];
        b.quad(v(0,.93),v(1,.17),v(0,.54),v(-1,.17),0xf0b66e);
      }
      for(const s of [-1,1]){
        if(gap(A,s)<14.4) continue;
        const section=(d,e,u,v,hex)=>b.quad([x+s*d*1.2,h+u,z],[x+s*e*1.2,h+v,z],[x1+s*e*1.2,k+v,z+1],[x1+s*d*1.2,k+u,z+1],hex);
        section(5.96,5.96,-.78,.46,0x722b48);
        section(5.66,5.66,0,.46,0x9a4357);
        section(5.66,5.96,.46,.46,0xf2bf60);
        section(5.25,5.36,.012,.012,0xe6b662);
        section(5.05,5.09,.012,.012,0xf2ce99);
        if(z%3===0){
          const inlay=(d,t)=>[x+(x1-x)*t+s*d*1.2,h+.017+(k-h)*t,z+t];
          b.quad(inlay(4.72,.5),inlay(4.9,.81),inlay(5.08,.5),inlay(4.9,.19),0xf6c672);
          b.quad(inlay(4.81,.5),inlay(4.9,.65),inlay(4.99,.5),inlay(4.9,.35),0x922c4e);
        }
        if(z%4===0) section(5.64,5.64,.19,.32,0xffeb9c);
        if(z%12===0 && gap(A,s)>15) lamp(b,x+s*5.83*1.2,h+.46,z,3.25);
      }
    }
  }
  marble(group,positions,rail);
}

function trees(group,b,random){
  let root=group.parent;
  while(root?.parent) root=root.parent;
  if(!root?.getObjectByName('TreeGen 0 LOD 0')){
    root=new T.Group();
    installWinterTrees({T,scene:root,blockers:[],reducedMotion:true});
  }
  const buckets=new Map();
  const put=(x,z,size,id,tier=2)=>{
    const name='TreeGen '+id+' LOD '+(id===0?0:tier);
    if(!buckets.has(name)) buckets.set(name,[]);
    const y=snowY(x,z)-.08;
    buckets.get(name).push({x,y,z,size,yaw:id===0?.16:random()*tau});
    if(z< -280 && Math.abs(x)<12){
      b.spots.push([x,y+.094,z,size*.96,0x26223f]);
      if(id===0) for(let j=0;j<54;j++) {
        const a=j*.64, r=size*(.27-.23*j/54);
        (b.fairy??=[]).push(x+Math.cos(a)*r,y+size*(.18+.77*j/54)+.06,z+Math.sin(a)*r);
        b.ring(x+Math.cos(a)*r,y+size*(.18+.77*j/54),z+Math.sin(a)*r,.077,.13,0,j%6===0?0xff5461:0xffe988,5);
      }
    }
  };
  for(const s of [-1,1]){
    for(let z=-375;z< -279;z+=5){
      const x=s*(6.2+random()*2.4);
      if(z< -304||s<0) {
        const hero=z===-340 || z===-315 || z===-295;
        put(x,z+random()*1.9,hero?9.3:4+random()*4.3,hero?0:1+(random()>.42?1:0),1);
      }
    }
    for(let z=-376;z< -65;z+=6){
      const d=Math.max(...lanes(z).map(n=>Math.abs(n)));
      for(let j=0;j<3;j++){
        const x=s*(Math.max(13,d+12)+8*j+random()*5);
        if(s>0&&z> -307&&z< -281&&x<17) continue;
        put(x,z+random()*3,5+random()*10,random()<.52?1:2);
      }
    }
  }
  // Stagger the far tree line beyond the walkable end of Lantern Walk.
  for(let row=0;row<3;row++) for(let i=-6;i<=6;i++){
    const x=i*4.6+row*1.6+random()*1.2;
    put(x,-379-row*5-random()*2,6+row*2.8+random()*5,1+(random()>.5?1:0));
  }
  const patches=[], transform=new T.Object3D();
  for(const [name,sites] of buckets) {
    const source=root.getObjectByName(name);
    if(!source) continue;
    const chunks=new Map();
    for(const p of sites) {
      const key=Math.floor((p.z+385)/64);
      if(!chunks.has(key)) chunks.set(key,[]);
      chunks.get(key).push(p);
    }
    for(const list of chunks.values()){
      const mesh=new T.InstancedMesh(source.geometry,source.material,list.length);
      mesh.name='Woodland '+name;
      list.forEach(({x,y,z,size,yaw},i)=>{
        transform.position.set(x,y,z);
        transform.rotation.y=yaw;
        transform.scale.setScalar(size);
        transform.updateMatrix();
        mesh.setMatrixAt(i,transform.matrix);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);patches.push(mesh);
    }
  }
  return patches;
}

export function addRoad(group) {
  let seed=122513;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const glade=new Batch(), deck=new Batch(), valley=new Batch();
  addSnow(valley);
  addBridge(deck,group);
  const patches=trees(group,glade,random);
  for(let z=-355;z<=-305;z+=10) {
    for(const s of [-1,1]) {
      lamp(glade,s*3.45,0,z);
      glade.spots.push([s*3.45,.01,z,5.6,0xffc66c]);
      for(let k=0;k<10;k++){
        const t=k/10;
        (glade.fairy??=[]).push(s*3.45,2.91-.69*Math.sin(t*Math.PI),z+t*10);
        glade.ring(s*3.45,2.86-.69*Math.sin(t*Math.PI),z+t*10,.056,.14,.021,k%3?0xffde89:0xf79153,5);
      }
    }
  }
  for(const s of [-1,1]) lamp(glade,s*6.42,0,-280,3.25);
  glade.finish(group,'Lantern Walk');
  addGlow(group,[glade,deck]);
  deck.finish(group,'Queen’s Causeway');
  valley.finish(group,'Sugar Snow Valley');
  return (time,position)=>{
    for(const mesh of patches){
      const bounds=mesh.boundingSphere;
      mesh.visible=Math.abs(bounds.center.z-position.z)<bounds.radius+112;
    }
  };
}
