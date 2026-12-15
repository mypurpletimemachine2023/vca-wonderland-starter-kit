// Rebuild the starter's original flat-shaded brass + glass lamp with
// node sample/beacon.mjs (no dependencies). Ground-centred, metres, Y up.
import { writeFileSync } from 'node:fs';

const positions=[], normals=[], colors=[];
function triangle(a,b,c,color) {
  const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
  const normal=[y*w-z*v,z*u-x*w,x*v-y*u];
  const length=Math.hypot(...normal);
  if(length<1e-8)return;
  for (const p of [a,b,c]) {
    positions.push(...p); normals.push(...normal.map(n=>n/length));
    colors.push(...[16,8,0].map(k=>Math.pow(((color>>k)&255)/255,2.2)));
  }
}
function band(y,r,h,t,color,n=8,dx=0,dz=0){
  const point=(i,r,y)=>[dx+Math.cos(i*2*Math.PI/n)*r,y,dz+Math.sin(i*2*Math.PI/n)*r];
  for(let i=0;i<n;i++){
    const a=point(i,r,y),b=point(i,t,y+h),c=point(i+1,t,y+h),d=point(i+1,r,y);
    triangle(a,b,c,color); triangle(c,d,a,color);
    triangle([dx,y,dz],a,d,color); triangle([dx,y+h,dz],c,b,color);
  }
}
const brass=0xf9b849,ink=0x37204a,red=0xd82952;
band(0,.44,.18,.38,ink);
band(.18,.39,.12,.28,brass);
band(.30,.26,.52,.11,ink);
band(.82,.14,.08,.14,brass);
band(.90,.09,1.6,.065,ink);
band(2.5,.14,.25,.34,brass);
band(2.75,.34,.66,.47,0xffeb9c);
for(let i=0;i<6;i++)band(2.74,.027,.70,.02,ink,5,.36*Math.cos(i*Math.PI/3),.36*Math.sin(i*Math.PI/3));
band(3.41,.58,.08,.58,brass);
band(3.49,.53,.47,.074,red);
band(3.96,.06,.12,.13,brass);band(4.08,.13,.22,0,brass);

const arrays=[positions,normals,colors].map(a=>new Float32Array(a));
const views=arrays.map((data,i)=>({buffer:0,byteOffset:i*data.byteLength,byteLength:data.byteLength,target:34962}));
const data=Buffer.concat(arrays.map(a=>Buffer.from(a.buffer)));
const doc={asset:{version:'2.0',generator:'VCA Aurora Beacon'},scene:0,
 scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'Aurora Beacon'}],
 materials:[{pbrMetallicRoughness:{metallicFactor:.18,roughnessFactor:.53}}],
 meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],
 buffers:[{byteLength:data.length}],bufferViews:views,
 accessors:views.map((_,i)=>({bufferView:i,componentType:5126,count:positions.length/3,type:'VEC3'}))};
const axis=(i)=>arrays[0].filter((v,j)=>j%3===i);
doc.accessors[0].min=[0,1,2].map(i=>Math.min(...axis(i)));
doc.accessors[0].max=[0,1,2].map(i=>Math.max(...axis(i)));
const str=JSON.stringify(doc);
const header=Buffer.from(str.padEnd(Math.ceil(str.length/4)*4,' '));
const ints=(...ns)=>{const b=Buffer.alloc(4*ns.length);ns.forEach((n,i)=>b.writeUInt32LE(n,4*i));return b};
writeFileSync(new URL('./example.glb',import.meta.url),Buffer.concat([
 ints(0x46546c67,2,28+header.length+data.length,header.length,0x4e4f534a),header,
 ints(data.length,0x004e4942),data
]));
