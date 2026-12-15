import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {PRACTICE} from './rules.mjs';
export const mats=new Map(), blocks=[], lamps=[], breakables=[], ramps=[];
export const shortcuts=[
 {district:'Toyworks',points:[[0,-19],[5,-19.65],[15,-20.1],[19,-21],[25,-24]],edge:'#a4672a'},
 {district:'Elf Row',points:[[0,-12],[-.6,-6.25],[-7,-2.6],[-22,-3],[-25,0]],edge:'#39846c'},
 {district:'Reindeer Railyard',points:[[6,0],[17.4,0],[21.4,-2],[23,-8],[23,-16],[25,-24]],edge:'#4c719d'}
];
const boxGeo=new T.BoxGeometry(), sphGeo=new T.SphereGeometry(1,12,8), icoGeo=new T.IcosahedronGeometry(1,0);
export function mat(c){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c);}
function snowTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#f8fcfd';ctx.fillRect(0,0,192,192);
 let seed=739391;const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 const grain=['rgba(116,151,166,.055)','rgba(143,174,186,.045)','rgba(255,255,255,.72)','rgba(190,215,224,.08)'];
 for(let i=0;i<2100;i++){
  ctx.fillStyle=grain[Math.floor(rand()*grain.length)];
  const w=.45+rand()*1.8,h=.45+rand()*1.8;
  ctx.fillRect(rand()*192,rand()*192,w,h);
 }
 ctx.lineCap='round';
 for(let i=0;i<54;i++){
  ctx.strokeStyle='rgba(117,153,170,.045)';ctx.lineWidth=.35+rand()*.55;
  const x=rand()*192,y=rand()*192,len=5+rand()*23;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+(rand()-.5)*1.6);ctx.stroke();
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(30,30);
 texture.anisotropy=2;texture.needsUpdate=true;return texture;
}
export function mesh(p,g,c,x,y,z,sx=1,sy=sx,sz=sx){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m;}
export const box=(p,c,x,y,z,sx,sy,sz)=>mesh(p,boxGeo,c,x,y,z,sx,sy,sz);
export const ball=(p,c,x,y,z,sx,sy=sx,sz=sx)=>mesh(p,sphGeo,c,x,y,z,sx,sy,sz);
export const flake=(p,c,x,y,z,s)=>mesh(p,icoGeo,c,x,y,z,s);
export function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function label(p,name,x,y,z,w=7){
 const can=document.createElement('canvas');can.width=512;can.height=96;
 const c=can.getContext('2d');c.fillStyle='#3b1727';c.fillRect(0,0,512,96);c.strokeStyle='#ffcf7c';c.lineWidth=7;c.strokeRect(7,7,498,82);c.fillStyle='#fff4d5';c.font='900 42px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(name,256,46,462);
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,w*.1875),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}));o.position.set(x,y,z);p.add(o);return o;
}
export function stripe(p,x,y,z,scale=1,rot=0){
 const g=group(p,x,y,z); g.rotation.z=rot; const geo=new T.CylinderGeometry(.22,.22,.39,10);
 for(let i=0;i<8;i++)mesh(g,geo,i%2?'#cb2c4d':'#fff2d5',0,i*.36,0);
 const curve=new T.TorusGeometry(.56,.22,7,12,Math.PI);mesh(g,curve,'#ce3651',.56,2.65,0);
 g.scale.setScalar(scale);return g;
}
function tree(p,x,z,s=1,lit=false){
 const g=group(p,x,0,z);g.scale.setScalar(s);
 box(g,'#72474e',0,.5,0,.5,1,.5);
 for(let i=0;i<3;i++){const y=1.55+i*.92;mesh(g,new T.ConeGeometry(1.45-i*.3,2.05,7),['#154f5a','#237865','#429a71'][i],0,y,0);mesh(g,new T.ConeGeometry(1.14-i*.25,1.16,7),'#e2f6fa',0,y+.32,0);if(lit)for(let k=0;k<5;k++){const a=k*6.28/5+i;ball(g,['#ffb743','#ff5361','#53d9db'][k%3],Math.cos(a)*(1.25-i*.24),y-.34,Math.sin(a)*(1.25-i*.24),.105);}}
 if(lit)flake(g,'#ffdc73',0,4.46,0,.3);return g;
}
function lamp(p,x,z){
 const g=group(p,x,0,z);box(g,'#28314a',0,1.5,0,.15,3,.15);box(g,'#3d3660',0,.13,0,.42,.26,.42);
 const bulb=box(g,'#ffd489',0,3.06,0,.51,.51,.51);bulb.material=new T.MeshBasicMaterial({color:'#ffda8c'});lamps.push(bulb);
 box(g,'#273350',0,3.38,0,.64,.16,.64);
}
function house(p,x,z,w,d,h,c,name){
 const g=group(p,x,0,z);const front=z>1?-1:1;
 blocks.push([x-w/2-.21,x+w/2+.21,z-d/2-.21,z+d/2+.21]);
 box(g,'#d0e1ed',0,.17,0,w+.38,.34,d+.36);
 box(g,c,0,h*.5,0,w,h,d);box(g,'#57324c',0,h-.11,0,w+.42,.32,d+.48);
 const roof=mesh(g,new T.CylinderGeometry(.42,Math.SQRT2/2,1,4),c,0,h+.68,0,w+.65,1.18,d+.65);roof.rotation.y=Math.PI/4;roof.scale.set(w+.65,1.18,d+.65);
 box(g,'#effcff',0,h+1.24,0,w*.68,.23,d*.68);
 const doorZ=front*(d/2+.04);box(g,'#352540',0,.87,doorZ,1.2,1.65,.10);box(g,'#e5b87b',.37,.83,doorZ+front*.063,.091,.091,.075);
 box(g,'#f6ddd0',0,1.74,doorZ,.1+1.2,.115,.14);
 for(const j of [-1,1]){box(g,'#f6ddd0',j*.64,.9,doorZ,.115,1.7,.15);box(g,'#51495f',j*(w/2-.28),.66,doorZ,.17,1.1,.14);}
 box(g,'#c8d5df',0,.1,doorZ+front*.34,1.75,.16,.70);

 for(const zz of [-1,1])for(let i=-1;i<=1;i++) if(i||h>4){const win=box(g,'#ffd582',i*w*.28,h*.61,zz*(d/2+.06),.9,.86,.12);win.material=new T.MeshBasicMaterial({color:'#ffd582'});lamps.push(win);
   box(g,'#f8d4aa',i*w*.28,h*.61+.52,zz*(d/2+.125),1.12,.15,.23);
   box(g,'#ecf5f5',i*w*.28,h*.61-.54,zz*(d/2+.153),1.15,.18,.30);
   box(g,'#6c3b54',i*w*.28,h*.61,zz*(d/2+.131),.075,.87,.033);
   box(g,'#6c3b54',i*w*.28,h*.61,zz*(d/2+.132),.92,.075,.033);}
 for(const xx of [-1,1])for(const z2 of [-.26,.26]){const win=box(g,'#ffc68b',xx*(w/2+.055),h*.60,d*z2,.10,.77,.83);win.material=new T.MeshBasicMaterial({color:'#ffc68b'});lamps.push(win);}
 if(name){for(const side of [-1,1])label(g,name,0,h+.47,side*(d/2+.44),Math.min(w+.15,9)).rotation.y=side<0?Math.PI:0;}
 for(let j=0;j<7;j++){const bulb=ball(g,j%2?'#f16b77':'#ffdc90',(j-3)*w*.14,h-.16,front*(d/2+.29),.075);bulb.material=new T.MeshBasicMaterial({color:j%2?'#ff5773':'#ffe09a'});}
 return g;
}
function laneStrip(scene,points,bands,y,color,ellipse){
 const positions=[],triangles=[];
 const normals=points.map((point,index)=>{
  if(ellipse){
   const {center:[cx,cz],radiusX, radiusZ}=ellipse;
   return new T.Vector2((point[0]-cx)/radiusX,(point[1]-cz)/radiusZ);
  }
  const previous=points[Math.max(0,index-1)], next=points[Math.min(points.length-1,index+1)];
  return new T.Vector2(previous[1]-next[1],next[0]-previous[0]).normalize();
 });
 for(const [left,right] of bands){
  const start=positions.length/3;
  points.forEach(([x,z],index)=>{
   const normal=normals[index];
   positions.push(x+normal.x*left,y,z+normal.y*left,x+normal.x*right,y,z+normal.y*right);
   if(index===0)return;
   const a=start+(index-1)*2;
   triangles.push(a,a+1,a+2,a+2,a+1,a+3);
  });
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setIndex(triangles);
 geometry.computeVertexNormals();
 return mesh(scene,geometry,color,0,0,0);
}
function trackPoint(angle,offset=0){
 const [cx,cz]=PRACTICE.center,{radiusX:rx,radiusZ:rz}=PRACTICE;
 const sin=Math.sin(angle),cos=Math.cos(angle);
 const yaw=Math.atan2(cos*rx,-sin*rz);
 return {x:cx+sin*(rx-offset),z:cz+cos*(rz-offset),yaw};
}
function trackInstances(scene,geometry,material,items){
 const props=new T.InstancedMesh(geometry,material,items.length);
 const pose=new T.Object3D();
 items.forEach(([x,y,z,w,h,d,yaw=0,color],index)=>{
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.y=yaw;pose.updateMatrix();
  props.setMatrixAt(index,pose.matrix);
  if(color)props.setColorAt(index,new T.Color(color));
 });
 props.instanceMatrix.needsUpdate=true;
 if(props.instanceColor)props.instanceColor.needsUpdate=true;
 props.computeBoundingSphere();
 scene.add(props);
}
function trackRamps(scene){
 const corner=new T.BufferGeometry();
 corner.setAttribute('position',new T.Float32BufferAttribute([
  -.5,0,-.5,.5,0,-.5,-.5,0,.5,.5,0,.5,-.5,1,.5,.5,1,.5
 ],3));
 corner.setIndex([0,4,1,1,4,5,0,2,4,1,5,3,2,3,4,3,5,4,0,1,2,1,3,2]);
 const rampGeometry=corner.toNonIndexed();
 rampGeometry.computeVertexNormals();
 const width=3.2,length=4.9,rise=1.04;
 const pitch=-Math.atan2(rise,length);
 for(const angle of [Math.PI/9,Math.PI*1.19]){
  const {x,z,yaw}=trackPoint(angle,1.28);
  const ramp=group(scene,x,.105,z);
  ramp.rotation.y=yaw;
  mesh(ramp,rampGeometry,'#38576a',0,0,0,width,rise,length);
  for(const side of [-1,1]){
   const stripe=box(ramp,'#ffe1a1',side*(width/2-.19),rise/2+.022,0,.23,.028,length);
   stripe.rotation.x=pitch;
  }
  const lip=box(ramp,'#e9ac60',0,rise-.035,length/2-.2,width,.032,.32);
  lip.rotation.x=pitch;
  for(const row of [-1.18,0,1.18])for(const side of [-1,1]){
   const tip=group(ramp,0,(row/length+.5)*rise+.037,row);
   tip.rotation.x=pitch;
   const stripe=box(tip,'#fff0c2',side*.37,0,0,.18,.026,.89);
   stripe.rotation.y=-side*.79;
  }
  ramps.push({x,z,yaw,width,length,rise});
 }
}
function trackGifts(scene){
 const material=new T.MeshLambertMaterial({vertexColors:true});
 const wrapColors=['#b92e57','#207c72','#7445a2'];
 const geometries=wrapColors.map(wrap=>{
  const pieces=[
   [0,.45,0,.96,.90,.88,0,wrap],
   [0,.455,0,.18,.92,.9,0,'#f8cf83'],
   [0,.46,0,.98,.93,.17,0,'#f8cf83'],
   [-.14,.97,0,.31,.10,.22,.4,'#f8cf83'],
   [.14,.97,0,.31,.10,.22,-.4,'#f8cf83']
  ].map(([x,y,z,w,h,d,yaw,paint])=>{
   const part=boxGeo.clone();
   part.scale(w,h,d);part.rotateY(yaw);part.translate(x,y,z);
   const color=new T.Color(paint),values=new Float32Array(part.attributes.position.count*3);
   for(let n=0;n<values.length;n+=3)color.toArray(values,n);
   part.setAttribute('color',new T.BufferAttribute(values,3));
   return part;
  });
  return mergeGeometries(pieces);
 });
 const placements=[[63,1.7],[72,1.92],[147,-1.5],[236,-1.55],[319,-1.6],[325,-1.62]];
 placements.forEach(([angle,offset],index)=>{
  const {x,z}=trackPoint(T.MathUtils.degToRad(angle),offset);
  const palette=index%wrapColors.length,object=new T.Mesh(geometries[palette],material);
  object.position.set(x,.12,z);scene.add(object);
  breakables.push({kind:'gift',object,x,z,halfX:.49,halfZ:.45,height:1.15,color:wrapColors[palette],broken:false});
 });
}
function trackLights(scene,startZ){
 const {halfWidth}=PRACTICE;
 const posts=[],bulbs=[],wire=[];
 for(let span=0;span<8;span++){
  const start=span*Math.PI/4,{x,z}=trackPoint(start,-halfWidth-.65);
  posts.push([x,1.25,z,.13,2.5,.13]);
  for(let step=0;step<=6;step++){
   const progress=step/6;
   const a=start+progress*Math.PI/4;
   const {x,z}=trackPoint(a,-halfWidth-.65);
   const y=2.48-Math.sin(progress*Math.PI)*.50;
   wire.push(x,y,z);
   if(step<6)bulbs.push([x,y-.055,z,.09,.12,.09,0,step%3?'#ffce83':'#fff1bf']);
  }
 }
 for(let i=-5;i<=5;i++){
  const z=startZ+i*(halfWidth+.35)/5;
  bulbs.push([.10,3,z,.10,.12,.10,0,i%2?'#ffcd7a':'#ffe9ac']);
 }
 trackInstances(scene,boxGeo,mat('#624552'),posts);
 trackInstances(scene,icoGeo,new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),bulbs);
 const cable=new T.BufferGeometry();
 cable.setAttribute('position',new T.Float32BufferAttribute(wire,3));
 scene.add(new T.Line(cable,new T.LineBasicMaterial({color:'#76595a'})));
}
function practiceTrack(scene){
 const [cx,cz]=PRACTICE.center,{radiusZ:rz,halfWidth}=PRACTICE;
 const path=Array.from({length:121},(_,i)=>{
  const {x,z}=trackPoint(i*Math.PI/60);
  return [x,z];
 });
 laneStrip(scene,path,[[-halfWidth,halfWidth]],.105,'#505d73',PRACTICE);
 laneStrip(scene,path,[[-halfWidth,-halfWidth+.30],[halfWidth-.30,halfWidth]],.145,'#dfaf6e',PRACTICE);
 const markings=[];
 for(let i=3;i<120;i+=6){
  const {x,z,yaw}=trackPoint(i*Math.PI/60);
  markings.push([x,.16,z,.145,.026,1.4,yaw,'#e8f0ed']);
 }
 const startZ=cz+rz,gate=group(scene,cx,0,startZ);
 for(const side of [-1,1]){
  const z=side*(halfWidth+.72);
  box(gate,side<0?'#9c3752':'#1d717e',0,1.52,z,.34,3.04,.34);
  box(gate,'#f3deb6',0,2.03,z,.38,.18,.38);
 }
 box(gate,'#4a3048',0,3.10,0,.38,.30,(halfWidth+.72)*2);
 for(const side of [-1,1])label(gate,'NORTH LOOP',side*.23,3.56,0,6.4).rotation.y=side*Math.PI/2;
 const tile=(halfWidth*2)/10;
 for(let row=0;row<2;row++)for(let col=0;col<10;col++){
  const color=(row+col)%2?'#f4e9d3':'#25273a';
  markings.push([cx+(row-.5)*.26,.155,startZ+(col-4.5)*tile,.26,.026,tile,0,color]);
 }
 trackInstances(scene,boxGeo,mat('#ffffff'),markings);
 trackRamps(scene);
 trackGifts(scene);
 trackLights(scene,startZ);
}
function routeSign(parent,text,y,depth,width){
 for(const side of [-1,1]){
  label(parent,text,0,y,side*depth,width).rotation.y=side<0?Math.PI:0;
 }
}
function districtLandmarks(scene,toyworks){
 for(const [x,height] of [[-2.35,4.35],[1.25,3.4]]){
  const stack=group(toyworks,x,6.13,-1.5);
  box(stack,'#8c3447',0,height/2,0,1.2,height,1.23);
  for(const y of [.53,height-.65])box(stack,'#f8e1c8',0,y,0,1.25,.23,1.28);
  box(stack,'#54263c',0,height,0,1.48,.37,1.5);
  box(stack,'#fcf4e7',0,height+.19,0,1.56,.14,1.58);
  box(stack,'#4c2336',0,height+.264,0,.72,.015,.74);
 }
 const dispatch=group(scene,5.7,0,-22);
 dispatch.rotation.y=Math.PI/2;
 box(dispatch,'#69473f',0,.86,0,.14,1.72,.14);
 routeSign(dispatch,'DISPATCH LANE',1.82,.095,2.6);
 blocks.push([5.54,5.86,-22.16,-21.84]);

 const arch=group(scene,-19.7,0,-3);
 arch.rotation.y=Math.PI/2;
 for(const side of [-1,1]){
  const x=side*2.85;
  box(arch,'#316957',x,1.24,0,.48,2.48,.56);
  box(arch,'#516257',x,.17,0,.68,.34,.70);
  box(arch,'#ffebc7',x,2.29,0,.61,.14,.67);
  const z=-3-x;
  blocks.push([-20.05,-19.35,z-.34,z+.34]);
 }
 const curve=new T.TorusGeometry(2.85,.20,7,24,Math.PI);
 mesh(arch,curve,'#2c6e5d',0,2.29,0);
 mesh(arch,new T.TorusGeometry(2.86,.055,5,24,Math.PI),'#fff1d5',0,2.39,.11);
 routeSign(arch,'ELF ROW',4.23,.26,3.4);
 for(let j=1;j<8;j++){
  const angle=Math.PI*j/8;
  const bulb=ball(arch,'#ffedac',Math.cos(angle)*2.85,2.29+Math.sin(angle)*2.85,.21,.075);
  bulb.material=new T.MeshBasicMaterial({color:j%2?'#ffda8a':'#d6ffca'});
  lamps.push(bulb);
 }

 const signal=group(scene,28.65,0,-29.1);
 signal.rotation.y=-Math.PI/2;
 box(signal,'#4f5360',0,.16,0,.87,.32,.89);
 box(signal,'#505867',0,2.45,0,.27,4.9,.32);
 const crossbuck=group(signal,0,4.76,0);
 for(const side of [-1,1]){
  box(crossbuck,'#e6eff0',0,0,0,2.30,.25,.19).rotation.z=side*.52;
  box(signal,'#31414e',side*.45,4.05,0,.62,.67,.40);
  for(const front of [-1,1]){
   const bulb=ball(signal,'#ffd192',side*.45,4.05,front*.24,.21,.21,.11);
   bulb.material=new T.MeshBasicMaterial({color:side<0?'#ffda8c':'#ff9b72'});
   lamps.push(bulb);
  }
 }
 routeSign(signal,'RAILYARD',2.75,.205,2.9);
 blocks.push([28.2,29.1,-29.55,-28.65]);
}
function mergeStaticWorld(scene,preserveRoots){
 scene.updateMatrixWorld(true);
 const preserved=new Set();
 for(const root of preserveRoots)root?.traverse?.(child=>preserved.add(child));
 const batches=new Map();
 scene.traverse(child=>{
  if(!child.isMesh||preserved.has(child)||child.isSkinnedMesh||Array.isArray(child.material)||!child.geometry||Object.keys(child.morphTargetInfluences||{}).length)return;
  const source=child.geometry,signature=Object.keys(source.attributes).sort().join(',')+':'+(source.index?'i':'n');
  const key=child.material.uuid+':'+signature;
  if(!batches.has(key))batches.set(key,{material:child.material,sources:[],geometries:[]});
  const batch=batches.get(key),geometry=source.clone();geometry.applyMatrix4(child.matrixWorld);
  batch.sources.push(child);batch.geometries.push(geometry);
 });
 let mergedBatches=0;
 for(const batch of batches.values()){
  if(batch.sources.length<2){for(const geometry of batch.geometries)geometry.dispose();continue;}
  const geometry=mergeGeometries(batch.geometries,false);
  for(const source of batch.geometries)source.dispose();
  if(!geometry)continue;
  const mesh=new T.Mesh(geometry,batch.material);mesh.name='Merged holiday streets';mesh.frustumCulled=true;scene.add(mesh);
  for(const source of batch.sources)source.removeFromParent();
  mergedBatches++;
 }
 return mergedBatches;
}
export function build(scene){
 blocks.length=0;lamps.length=0;breakables.length=0;ramps.length=0;
 const snowBase=box(scene,'#d8edf4',0,-.29,0,132,.52,132);
 snowBase.material=new T.MeshStandardMaterial({color:'#ffffff',map:snowTexture(),roughness:.96,metalness:0});
 const roads=[-25,0,25];
 for(const a of roads){
  box(scene,'#9cafc3',a,-.015,0,7,.17,103);box(scene,'#9cafc3',0,-.012,a,103,.17,7);
  for(let t=-48;t<=48;t+=4)if(roads.every(r=>Math.abs(t-r)>4)){box(scene,'#e0e7e9',a,.085,t,.085,.014,1.6);box(scene,'#e0e7e9',t,.085,a,1.6,.015,.085);}
 }
 for(const x of [-25,25])for(const z of [-25,25]){box(scene,'#bed2db',x,.068,z,7.1,.03,7.1);for(let j=-2;j<3;j++){box(scene,'#f8f8eb',x+j*.83,.09,z-2.4,.40,.016,1.1);box(scene,'#f8f8eb',x+j*.83,.09,z+2.4,.40,.016,1.1);}}
 const toyworks=house(scene,-9,-13,10,10,5.6,'#a02d49','TOYWORKS');
 house(scene,10,-12,10,10,5.1,'#3f7b85','GIFT DISPATCH');
 house(scene,11,13,10,9,4.1,'#ac485b','COCOA CLUB');
 house(scene,-13,13,9,9,4.7,'#5e5a91','ELF ROW');
 house(scene,-34,-9,9,8,4.6,'#427c84','POST OFFICE');
 house(scene,-35,11,9,8,4.4,'#a34965','ELF DEPOT');
 house(scene,34,-14,10,8,4.6,'#a95c49','RAILYARD');
 house(scene,35,13,9,8,4,'#527e87','STABLES');
 house(scene,-13,-39,10,9,5.2,'#765988','WRAP FACTORY');
 house(scene,12,-38,11,9,4.1,'#51778c','SLEIGH SHOP');
 house(scene,13,37,10,9,4.6,'#b75566','SUGAR MILL');
 house(scene,-13,37,10,9,4.2,'#677399','RADIO NORTH');
 for(const {points,edge} of shortcuts){
  laneStrip(scene,points,[[-2,2]],.097,'#7893a6');
  laneStrip(scene,points,[[-1.88,-1.66],[1.66,1.88]],.102,edge);
 }
 districtLandmarks(scene,toyworks);
 practiceTrack(scene);
 for(const x of [-31,-19,-6,6,19,31])for(const z of [-29,-4,5,29]){
  lamp(scene,x,x===-19&&z===-4?-7.5:z);
 }
 const anchors={trees:[],train:[]};
 for(const [x,z,s] of [[-19,-16,1.2],[18,-14,1],[-18,17,1.15],[18,17,1.25],[4,5,1.15],[-30,31,1.2],[32,30,1.35],[-33,-22,1.15],[38,-26,1.1],[-44,13,1.25],[-45,-17,1.6],[44,6,1.5],[19,-31,1.1],[-18,-31,1.2],[20,34,1.5]])anchors.trees.push([x,z,s*4.7,tree(scene,x,z,s,true)]);
 for(let i=0;i<42;i++){
  const a=i*2.399963,r=52+(i%6)*1.75,x=Math.cos(a)*r,z=Math.sin(a)*r,b=PRACTICE.bounds;
  if(x>b.minX-3&&x<b.maxX+3&&z>b.minZ-3&&z<b.maxZ+3)continue;
  tree(scene,x,z,1+(i%5)*.35);
 }
 for(let i=0;i<28;i++){const a=i*6.283/28,r=78+(i%4)*3;const g=mesh(scene,new T.ConeGeometry(1,1,5),i%2?'#969cc1':'#bac8de',Math.cos(a)*r,2.1,Math.sin(a)*r,13+i%3*3,18+i%5*3,14);g.rotation.y=i*.76;}
 for(const [x,z] of [[-4,3],[6,18],[-19,3],[21,7],[-22,19],[29,-24]])stripe(scene,x,0,z,1.05);
 for(const [x,z,ry] of [[19,-19,-.7],[-19,20,.8]]){
  const g=group(scene,x,0,z);g.rotation.y=ry;const ramp=box(g,'#57708a',0,.63,0,3.8,.45,6);ramp.rotation.x=.26;box(g,'#fff0d5',0,.23,3.14,3.7,.14,.21);
 }
 const station=group(scene,31.5,0,-31.5);anchors.train.push(station);
 box(station,'#5a4261',0,.36,0,2.55,.45,5.5);box(station,'#b54359',0,.87,.1,2.28,.70,5.1);
 box(station,'#3e7780',0,1.46,1.15,2.05,1.32,2.4);box(station,'#efcbc2',0,2.19,1.16,2.32,.17,2.62);
 box(station,'#ffcc7d',0,1.60,2.365,1.25,.63,.045);box(station,'#342b46',0,1.63,-1.80,.74,1.24,.68);
 for(let i=0;i<3;i++)for(const side of [-1,1]){const wheel=mesh(station,new T.CylinderGeometry(.43,.43,.25,10),'#513753',side*1.13,.46,(i-1)*1.38);wheel.rotation.z=Math.PI/2;}
 const dispatchVent=group(scene,13,0,-18);
 box(dispatchVent,'#387481',0,1.7,0,1.13,3.4,1.14);
 box(dispatchVent,'#775470',0,3.4,0,1.38,.28,1.40);
 box(dispatchVent,'#f5e5dd',0,3.53,0,1.15,.12,1.18);
 for(const [x,z,ry] of [[-20,2,0],[9,9,.42],[4,-12,.18],[-28,15,-.3],[29,-18,.25],[7,29,.4]]){
  const g=group(scene,x,.1,z);g.rotation.y=ry;
  for(let i=0;i<4;i++){
   const xx=(i%2)*.56-.3,zz=((i*3)%5)*.27-.38,yy=i===3?.67:.29,c=['#b33456','#3d8c82','#866db0','#b75753'][i];
   box(g,c,xx,yy,zz,.64,.50,.58);box(g,'#f2c47c',xx,yy+.012,zz,.15,.53,.60);box(g,'#f2c47c',xx,yy+.26,zz,.66,.045,.14);}
 }
 for(const x of [30.3,33.5]){for(const dx of [-.7,.7])box(scene,'#526678',x+dx,.14,-30,.12,.07,24);for(let i=-40;i<=-20;i+=2)box(scene,'#8a666b',x,.09,i,1.7,.09,.25);}
 for(let i=0;i<15;i++){const x=-42+(i*19)%83,z=-40+(i*37)%80;if(Math.min(...roads.map(r=>Math.abs(r-x)),...roads.map(r=>Math.abs(r-z)))>4){box(scene,i%2?'#bf3b54':'#3d8f86',x,.45,z,1,.9,1);box(scene,'#f3c275',x,.47,z,.17,.96,1.03);}}
 for(const z of [10,29]){
 const g=group(scene,0,0,z);
 for(const side of [-1,1])box(g,'#534157',side*4.22,2.25,0,.16,4.5,.16);
 for(let i=-5;i<=5;i++){const x=i*.74,y=4.05+.018*i*i;box(g,'#867080',x,y+.23,0,.78,.035,.035).rotation.z=i*.042;const f=mesh(g,new T.ConeGeometry(.23,.41,3),['#b33353','#e6ad68','#479794'][(i+6)%3],x,y,0);f.rotation.z=Math.PI;}
 }
 const parade=group(scene,0,0,22);box(parade,'#a9234c',0,.5,0,5.5,.8,2.4);box(parade,'#ffe399',0,.94,0,5.6,.17,2.45);tree(parade,0,0,.49,true);stripe(parade,-1.8,.9,0,.6);stripe(parade,1.8,.9,0,.6);breakables.unshift({kind:'parade',object:parade,x:0,z:22,broken:false});
 const townBell=group(scene,-4.35,0,-1.5);
 for(const i of [-1,1])box(townBell,'#675066',i*.66,1.98,0,.24,3.97,.25);
 box(townBell,'#a73558',0,4.01,0,1.90,.26,.82);
 const bell=group(townBell,0,3.94,0);
 mesh(bell,new T.CylinderGeometry(.27,.54,.62,12),'#f4af4a',0,-.39,0);
 ball(bell,'#af663a',0,-.76,0,.12);
 const light=new T.PointLight('#ffdc83',0,22,1.7);light.position.set(4,6,4);scene.add(light);
 const preserve=[bell,...lamps,...breakables.map(item=>item.object),...anchors.trees.map(item=>item[3]),...anchors.train];
 mergeStaticWorld(scene,preserve);
 return {light,anchors,bell};
}
function makeWildDeerGeometry(){
 const parts=[],sphere=new T.SphereGeometry(1,8,6),boxShape=new T.BoxGeometry(),horn=new T.CylinderGeometry(.025,.075,.48,5),branch=new T.CylinderGeometry(.018,.045,.29,5);
 const add=(geo,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{const m=new T.Mesh(geo);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rz;m.updateMatrix();const g=geo.clone();g.applyMatrix4(m.matrix);parts.push(g);};
 add(sphere,0,.79,-.13,.40,.43,.76);add(sphere,0,1.13,.43,.20,.39,.23);add(sphere,0,1.42,.60,.25,.30,.25);add(sphere,0,1.32,.80,.22,.14,.20);
 for(const side of [-1,1]){for(const fore of [-1,1])add(boxShape,side*.24,.35,fore*.42,.095,.62,.105);add(horn,side*.20,1.85,.47,1,1,1,side*.19);add(branch,side*.33,1.98,.47,1,1,1,-side*.62);}
 const merged=mergeGeometries(parts,false);merged.computeVertexNormals();
 for(const g of [...parts,sphere,boxShape,horn,branch])g.dispose();
 return merged;
}
let wildDeerGeometry;
export function actor(scene,type,x,z){
 const g=group(scene,x,0,z), v=group(g);
 let legs=[], arms=[],belly=null,cane=null,launcher=null;
 if(type==='santa'||type==='elf'){
  const santa=type==='santa', cloth=santa?'#bb2242':'#237c68';
  if(santa){
   box(v,'#231e33',0,.89,0,.98,.22,.68);box(v,'#ffca65',0,.9,.36,.28,.18,.10);
   ball(v,cloth,0,1.29,0,.57,.68,.42);belly=ball(v,'#c72c46',0,1.20,.28,.47,.47,.29);
   box(v,'#262238',0,.85,0,1.08,.15,.83);box(v,'#ffcb62',0,.85,.45,.27,.19,.09);
   for(const y of [1.18,1.39])ball(v,'#ffe6c6',0,y,.555,.033);
  }else{
   box(v,'#231e33',0,.89,0,1,.22,.68);box(v,'#ffca65',0,.9,.36,.28,.18,.10);
   ball(v,cloth,0,1.21,0,.65,.72,.46);box(v,'#262238',0,.85,0,1.1,.15,.83);box(v,'#ffcb62',0,.85,.45,.27,.19,.09);
  }
  ball(v,santa?'#9a5339':'#e9a36d',0,1.92,.045,.39,.39,.36);
  if(santa){ball(v,'#fff1dd',0,1.68,.22,.42,.31,.32);ball(v,'#f5e7d4',-.14,1.81,.37,.15,.085,.10);ball(v,'#f5e7d4',.14,1.81,.37,.15,.085,.10);}
  for(const i of [-1,1]){
   ball(v,'#251d32',i*.13,1.98,.36,.041);
   const arm=group(v,i*(santa?.48:.53),santa?1.52:1.44,0);
   box(arm,cloth,0,santa?-.31:-.22,.05,santa?.245:.30,santa?.76:.56,santa?.26:.32);
   ball(arm,'#fff0d7',0,santa?-.68:-.49,.06,santa?.17:.162);
   arms.push(arm);
   const leg=group(v,i*(santa?.23:.25),santa?.83:.76,0);
   box(leg,cloth,0,santa?-.30:-.22,0,santa?.27:.32,santa?.67:.48,santa?.29:.34);
   box(leg,'#2b263b',0,santa?-.72:-.57,.09,santa?.36:.39,santa?.31:.28,santa?.55:.54);legs.push(leg);
  }
  if(santa){
   const caneGroup=group(arms[1],0,-.67,.06);
   const curve=new T.CatmullRomCurve3([new T.Vector3(0,-.72,0),new T.Vector3(0,-.43,0),new T.Vector3(0,-.08,0),new T.Vector3(0,.30,0),new T.Vector3(.05,.55,0),new T.Vector3(.22,.61,0),new T.Vector3(.34,.48,0)]);
   const candy=new T.Mesh(new T.TubeGeometry(curve,22,.095,8,false),new T.MeshStandardMaterial({color:'#fff0d6',roughness:.44}));candy.castShadow=true;caneGroup.add(candy);
   for(const y of [-.57,-.34,-.11,.12,.35]){const band=new T.Mesh(new T.TorusGeometry(.094,.022,5,12),new T.MeshStandardMaterial({color:'#d62e50',roughness:.4}));band.rotation.x=Math.PI/2;band.position.set(0,y,0);caneGroup.add(band);}
   cane=caneGroup;
   launcher=group(v,-.43,1.56,-.29);box(launcher,'#326e78',0,0,0,.33,.36,.72);box(launcher,'#e8b84f',0,.17,.20,.36,.08,.24);
   const barrel=new T.Mesh(new T.CylinderGeometry(.13,.18,.62,10),new T.MeshStandardMaterial({color:'#6e5276',metalness:.28,roughness:.46}));barrel.rotation.x=Math.PI/2;barrel.position.set(0,.03,.46);launcher.add(barrel);
   ball(launcher,'#ffdb81',0,.22,-.02,.09);
  }
  ball(v,'#fff5dd',0,2.15,0,.45,.105,.42);const cap=mesh(v,new T.ConeGeometry(.40,.62,9),cloth,0,2.43,-.05);cap.rotation.z=-.47;ball(v,'#fff7df',.163,2.70,-.05,.13);
  g.scale.setScalar(santa?.60:.59);
 }else if(type==='deer'){
  ball(v,'#ad6755',0,.8,-.22,.43,.49,.85);ball(v,'#a8624e',0,1.24,.49,.30,.46,.34);ball(v,'#f2c2a0',0,1.13,.74,.28,.19,.24);ball(v,'#ff4b55',0,1.17,.94,.14);
  for(const i of [-1,1]){for(const j of [-1,1]){const leg=group(v,i*.26,.71,j*.48);box(leg,'#744050',0,-.28,0,.115,.58,.12);legs.push(leg);}box(v,'#713b43',i*.22,1.71,.47,.09,.59,.10);box(v,'#713b43',i*.31,1.79,.47,.28,.07,.10);ball(v,'#2a1d2b',i*.238,1.29,.65,.057);}
 }else if(type==='wild-deer'){
  const deer=new T.Mesh(wildDeerGeometry??=makeWildDeerGeometry(),mat('#a86d51'));deer.castShadow=true;deer.receiveShadow=true;v.add(deer);
 }else if(type==='penguin'){
  ball(v,'#27314d',0,.61,0,.48,.68,.42);ball(v,'#fff2d4',0,.60,.30,.31,.48,.18);
  for(const i of [-1,1]){box(v,'#f4a24b',i*.17,.09,.22,.24,.13,.37);ball(v,'#fa5068',i*.13,.91,.36,.063);const arm=group(v,i*.42,.74,0);ball(arm,'#27314d',i*.08,-.15,.04,.16,.32,.14).rotation.z=i*.47;arms.push(arm);}
  box(v,'#eaa645',0,.77,.44,.22,.1,.17);
 }else if(type==='snowman'){
  ball(v,'#d7f6ff',0,.56,0,.65);ball(v,'#eefaff',0,1.37,0,.52);ball(v,'#effdff',0,2,0,.39);box(v,'#441e3e',0,2.29,0,.86,.13,.8);box(v,'#441e3e',0,2.48,0,.61,.32,.58);box(v,'#f0804b',0,1.91,.40,.12,.12,.35);
  for(const i of [-1,1]){ball(v,'#693b62',i*.15,2.06,.34,.057);const arm=group(v,i*.43,1.42,0);box(arm,'#6c4557',i*.22,.04,0,.66,.095,.10).rotation.z=i*.4;arms.push(arm);}
 }else{
  const titan=type==='titan', color=titan?'#932d4d':'#a55242';
  box(v,color,0,1.04,0,1.48,1.44,.88);box(v,color,0,2.01,0,1.05,.85,.88);
  for(const i of [-1,1]){ball(v,titan?'#ff6e91':'#fff0cd',i*.24,2.12,.445,.113);const arm=group(v,i*.91,1.62,0);box(arm,color,i*.09,-.31,0,.48,1,.59);arms.push(arm);const leg=group(v,i*.405,.71,0);box(leg,color,0,-.30,0,.54,.67,.60);legs.push(leg);}
  for(let j=0;j<3;j++)ball(v,j%2?'#d34c56':'#ffe5bb',0,1.50-j*.28,.45,.11);
  if(titan){stripe(arms[1],.11,-.56,.20,1.12,-.30);g.scale.setScalar(2.35);box(v,'#fff0dc',0,2.47,0,.86,.18,.82);for(const i of [-1,1]){box(v,'#f6cbba',i*.23,2.23,.454,.28,.066,.058).rotation.z=i*.27;box(v,'#f6cbba',i*.72,1.47,.44,.095,.43,.06);box(v,'#f6cbba',i*.405,.33,.32,.49,.08,.07);}
  box(v,'#31213b',0,1.91,.454,.48,.13,.09);for(let i=-1;i<=1;i++)box(v,'#f6d4be',i*.133,1.946,.505,.075,.085,.042);}
 }
 v.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
 return {g,v,legs,arms,belly,cane,launcher,type,ragdoll:0,ragdollKick:0};
}
export function sleigh(scene,x,z,color='#a72c4e'){
 const g=group(scene,x,0,z),v=group(g);
 box(v,color,0,.62,0,1.94,.54,2.75);box(v,'#72324e',0,.93,-.32,1.64,.42,1.35);
 box(v,'#37273e',0,1.10,-.40,1.36,.14,.74);box(v,'#ffbb6c',0,.75,1.39,1.64,.18,.15);
 for(const i of [-1,1]){box(v,'#f2ba68',i*.87,.2,0,.17,.14,3.43);box(v,'#f2ba68',i*.87,.36,1.65,.17,.14,.70).rotation.x=-.44;box(v,'#ffe097',i*.70,.66,1.46,.37,.18,.27);box(v,color,i*.83,1.05,-.28,.25,.22,1.63);box(v,'#ffcf84',i*.82,1.19,-.28,.14,.07,1.59);}
 for(const side of [-1,1]){
   const strip=box(v,'#42eaff',side*.90,.28,0,.095,.08,3.1);
   strip.material=new T.MeshBasicMaterial({color:'#42eaff'});
   const engine=box(v,'#ff55cc',side*.68,.54,-1.44,.42,.21,.14);
   engine.material=new T.MeshBasicMaterial({color:'#ff55cc'});
 }
 const glow=new T.PointLight('#55ddff',7,5,2);
 glow.position.set(0,.35,0);v.add(glow);
 return {g,v};
}
