import * as T from 'three';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

const mats=new Map();
function material(color,metalness=.08,roughness=.62){
 const key=`${color}:${metalness}:${roughness}`;
 if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,metalness,roughness}));
 return mats.get(key);
}
function mesh(parent,geometry,color){
 const m=new T.Mesh(geometry,material(color));m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function mergedBody(){
 const parts=[];
 for(const [w,h,d,x,y,z] of [[1.86,.48,2.48,0,1.10,.02],[1.70,.34,.72,0,1.48,.84],[1.40,.68,1.12,0,1.61,.02],[2.02,.15,1.34,0,.83,.25]]){
  const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);parts.push(g);
 }
 const g=mergeGeometries(parts,false);for(const p of parts)p.dispose();return g;
}
const bodyGeometry=mergedBody();
const tireGeometry=new T.CylinderGeometry(.46,.46,.34,12),hubGeometry=new T.CylinderGeometry(.19,.19,.36,10),lightGeometry=new T.BoxGeometry(.25,.14,.06);
function simpleElf(parent){
 const g=new T.Group();parent.add(g);g.position.set(0,1.36,-.20);
 mesh(g,new T.BoxGeometry(.44,.55,.34),'#257a67');
 const face=mesh(g,new T.SphereGeometry(.22,10,8),'#e9b188');face.position.y=.38;
 const hat=mesh(g,new T.ConeGeometry(.23,.44,7),'#2e9b78');hat.position.set(0,.70,-.02);hat.rotation.z=-.12;
 const pom=mesh(g,new T.SphereGeometry(.07,7,5),'#fff0bd');pom.position.set(-.045,.92,-.02);
 return {g,face,hat,pom};
}
export function monsterTruck(scene,color='#277b73'){
 const g=new T.Group();scene.add(g);
 g.scale.setScalar(.82);
 const body=mesh(g,bodyGeometry,color);body.castShadow=true;
 mesh(g,new T.BoxGeometry(1.12,.40,.08),'#273b49').position.set(0,1.62,.60);
 mesh(g,new T.BoxGeometry(1.88,.17,.24),'#41485a').position.set(0,.76,1.34);
 const tires=new T.InstancedMesh(tireGeometry,material('#202633',.02,.86),4);
 const hubs=new T.InstancedMesh(hubGeometry,material('#e9c36f',.38,.38),4);
 tires.castShadow=true;hubs.castShadow=true;g.add(tires,hubs);
 const tirePositions=[];for(const side of [-1,1])for(const axle of [-1,1])tirePositions.push([side*1.02,.55,axle*.91]);
 const lights=new T.InstancedMesh(lightGeometry,new T.MeshBasicMaterial({color:'#fff0b0',toneMapped:false}),2);g.add(lights);
 const lightMatrix=new T.Matrix4();
 for(let i=0;i<2;i++){lightMatrix.makeTranslation(i?-.59:.59,1.21,1.38);lights.setMatrixAt(i,lightMatrix);}
 lights.instanceMatrix.needsUpdate=true;
 const pilot=simpleElf(g),truck={g,tires,hubs,tirePositions,lights,pilot,spin:0};
 return truck;
}
export function updateMonsterTruck(truck,x,z,yaw,speed,dt){
 truck.g.position.set(x,0,z);truck.g.rotation.y=yaw;truck.spin+=speed*dt/.46;
 const matrix=new T.Matrix4(),position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(1,1,1);
 for(let i=0;i<truck.tirePositions.length;i++){
  const [px,py,pz]=truck.tirePositions[i];position.set(px,py,pz);rotation.setFromEuler(new T.Euler(truck.spin,0,Math.PI/2,'XYZ'));matrix.compose(position,rotation,scale);truck.tires.setMatrixAt(i,matrix);truck.hubs.setMatrixAt(i,matrix);
 }
 truck.tires.instanceMatrix.needsUpdate=true;truck.hubs.instanceMatrix.needsUpdate=true;
}
