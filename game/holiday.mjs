import * as T from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {palette,models} from './assets/holiday-data.mjs';
const manager=new T.LoadingManager();
manager.setURLModifier(url=>url.endsWith('Textures/colormap.png')?palette:url);
const loader=new GLTFLoader(manager);
export const holidayStatus={loaded:0,failed:[],placed:0};
const obj=new Map(),materials=new Map();
function fetchModel(name){
 if(!obj.has(name)){
  const bin=Uint8Array.from(atob(models[name]),s=>s.charCodeAt(0)).buffer;
  obj.set(name,loader.parseAsync(bin,'').then(g=>{
   const src=g.scene;
   src.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material?.map)return;
    const base=mesh.material;
    const k=base.color.getHexString()+':'+(base.side||0);
    if(!materials.has(k))materials.set(k,new T.MeshLambertMaterial({map:base.map,color:base.color,side:base.side,transparent:base.transparent,opacity:base.opacity,alphaTest:base.alphaTest}));
    mesh.material=materials.get(k);
   });
   src.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(src);
   const center=bounds.getCenter(new T.Vector3());
   const height=bounds.max.y-bounds.min.y;
   if(!(Number.isFinite(height)&&height>0))throw Error('Invalid prop bounds');
   holidayStatus.loaded++;
   return {src,center,height,bottom:bounds.min.y};
  }).catch(e=>{holidayStatus.failed.push(name);console.warn('Holiday model unavailable:',name,e);return null;}));
 }
 return obj.get(name);
}
export async function prop(parent,name,x,y,z,h,rot=0,fallback){
 const src=await fetchModel(name);if(!src)return null;
 const root=new T.Group();root.position.set(x,y,z);root.rotation.y=rot;root.scale.setScalar(h/src.height);
 const m=src.src.clone(true);m.position.sub(new T.Vector3(src.center.x,src.bottom,src.center.z));
 root.add(m);parent.add(root);if(fallback)fallback.visible=false;holidayStatus.placed++;return root;
}
export function holidayDress(scene,deer,anchors){
 const jobs=[];
 const add=(...q)=>{jobs.push(prop(...q));};
 for(const [x,z,h,old] of anchors.trees)add(scene,'tree-decorated-snow',x,0,z,h,.28,old);
 const [station]=anchors.train;add(scene,'train-locomotive',31.5,.09,-34,3.2,0,station);
 add(scene,'train-wagon',31.5,.09,-40,2.5,0);
 for(const [x,z,h] of [[-42,-4,2.8],[-41,5,4],[-12,41,3.5],[22,40,3.1],[40,33,3.6],[-17,29,2.7],[41,-9,3.9],[41,-21,4.3]])add(scene,'tree-snow-a',x,0,z,h,.6);
 for(const [x,z,h] of [[-4.6,-21,2.1],[4.9,-21,2.1],[-27,4.8,1.54],[-33,18,2.3],[31,10,1.75],[4.3,15,1.8]])add(scene,'nutcracker',x,0,z,h,Math.PI);
 for(const [x,z] of [[-19,-5],[-6,-5],[5,-3],[6,4],[19,24],[30,23],[-24,-5],[-18,3],[-30,14],[6,13],[3,27]]){
  add(scene,'present-a-cube',x,.07,z,.61,.15);add(scene,'present-a-round',x+.73,.08,z+.59,.44,1.1);add(scene,'present-b-rectangle',x-.62,.08,z+.39,.50,.3);
 }
 for(const [x,z,h] of [[-6,-7.91,1.35],[7,-6.90,1.30],[-10,8.46,1.18],[13,8.44,1.35],[-9,32.45,1.28],[10,32.45,1.30]])add(scene,'wreath-decorated',x,2.25,z,h,0);
 for(const [x,z,h] of [[-19,.1,2.1],[18,-1,2.15],[-3.6,21,2.35],[3.6,21,2.35],[27,7,2.16]])add(scene,'candy-cane-red',x,0,z,h,0);
 jobs.push(prop(deer.g,'reindeer',0,0,0,1.94,0,deer.v).then(m=>{if(m)deer.kenney=m;}));
 return Promise.allSettled(jobs).then(results=>{
  scene.updateMatrixWorld(true);
  const roots=results.map(result=>result.status==='fulfilled'?result.value:null).filter(root=>root?.parent===scene);
  const batches=new Map(),removable=[];
  for(const root of roots){
   const meshes=[];let supported=true;
   root.traverse(child=>{if(child.isMesh&&(!child.geometry||Array.isArray(child.material)||child.isSkinnedMesh))supported=false;if(child.isMesh)meshes.push(child);});
   if(!supported)continue;
   removable.push(root);
   for(const child of meshes){
    const geometry=child.geometry.clone();geometry.applyMatrix4(child.matrixWorld);
    const signature=Object.keys(geometry.attributes).sort().join(',')+':'+(geometry.index?'i':'n');
    const key=child.material.uuid+':'+signature;
    if(!batches.has(key))batches.set(key,{material:child.material,geometries:[]});
    batches.get(key).geometries.push(geometry);
   }
  }
  let mergedBatches=0;
  for(const batch of batches.values()){
   const geometry=mergeGeometries(batch.geometries,false);
   for(const source of batch.geometries)source.dispose();
   if(!geometry)continue;
   const mesh=new T.Mesh(geometry,batch.material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);mergedBatches++;
  }
  for(const root of removable)root.removeFromParent();
  holidayStatus.mergedBatches=mergedBatches;
  return results;
 });
}
