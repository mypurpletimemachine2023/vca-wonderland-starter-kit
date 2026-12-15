import * as T from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
async function character(parent, name, x, y, z, height, angle) {
  const path = './woodland/' + name + '.glb';
  const data = globalThis.__WONDERLAND_INLINE_ASSETS__?.[path];
  const compact = !data && matchMedia('(pointer: coarse)').matches;
  const url = data && !data.startsWith('data:') ? 'data:model/gltf-binary;base64,' + data : data || path;
  const gltf = compact
    ? await loader.loadAsync('./woodland/mobile/'+name+'.glb').catch(()=>loader.loadAsync(path))
    : await loader.loadAsync(url);
  const root = new T.Group();
  const body = gltf.scene;
  if (name === 'spade') {
    // Sample a planted frame from Meshy's walk. Never play its root translation.
    const mixer = new T.AnimationMixer(body);
    mixer.clipAction(gltf.animations.find(a => a.name === 'Walking')).play();
    mixer.setTime(.12);
  }
  body.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.material.emissiveMap = mesh.material.map;
    mesh.material.emissive.setRGB(.22,.17,.15);
  });
  const box = new T.Box3().setFromObject(body,true);
  body.position.copy(box.getCenter(new T.Vector3())).negate();
  body.position.y = -box.min.y;
  root.name = 'Woodland ' + name;
  root.add(body);
  root.scale.setScalar(height / (box.max.y - box.min.y));
  root.rotation.y = Math.PI + angle;
  root.position.set(x,y,z);
  parent.add(root);
  return root;
}

// The raw sculpt rests with open eyes. Fit a velvet sleeping mask to its tilted brow.
function sleepMask(dragon) {
  const velvet = new T.MeshStandardMaterial({color:0x441946,roughness:.85});
  const edge = new T.MeshStandardMaterial({color:0xffbc48,emissive:0x6b340b});
  const cover = new T.SphereGeometry(1,20,12);
  const crescent = new T.TorusGeometry(.033,.004,5,14,Math.PI*.8);
  const bridge = new T.Mesh(new T.CylinderGeometry(.015,.015,.118,8),velvet);
  bridge.position.set(.05,-.14,.887);
  bridge.rotation.z=1.80;
  dragon.children[0].add(bridge);
  for(const side of [-1,1]){
    const patch = new T.Group();
    patch.position.set(.05+side*.103,-.16-side*.024,.858+side*.01);
    patch.rotation.order='ZYX';
    patch.rotation.z=-.23;
    patch.rotation.y=side*.35;
    const pad = new T.Mesh(cover,velvet);
    pad.scale.set(.108,.065,.038);
    const rim = new T.Mesh(cover,edge);
    rim.scale.set(.112,.069,.029);
    const eye = new T.Mesh(crescent,edge);
    eye.rotation.z=Math.PI*1.1;
    eye.position.set(0,.011,.037);
    patch.add(rim,pad,eye);
    dragon.children[0].add(patch);
  }
}

function clearing(group) {
  const bark = new T.MeshStandardMaterial({color:0x74361a,flatShading:true});
  const cut = new T.MeshStandardMaterial({color:0xe6a461});
  const gold = new T.MeshStandardMaterial({color:0xf8ac53,metalness:.4});
  const add = (g,m,x,y,z) => {
    const o = new T.Mesh(g,m);
    o.position.set(x,y,z);
    group.add(o);
    return o;
  };
  add(new T.CylinderGeometry(.67,.88,.83,15),bark,1,.41,-293.72);
  add(new T.CylinderGeometry(.60,.60,.05,15),cut,1,.84,-293.72);
  const rings = new T.TorusGeometry(.48,.015,4,20);
  for (const size of [.55,1]) {
    const rim = add(rings,bark,1,.87,-293.72);
    rim.rotation.x = Math.PI/2;
    rim.scale.setScalar(size);
  }
  // One batched string of festive bulbs and one cable around the nest.
  const sample = a => new T.Vector3(8+5.1*Math.cos(a),
    .30 + .18*Math.cos(a*8), -294+5.5*Math.sin(a));
  const strand = new T.CatmullRomCurve3(Array.from({length:96},(_,i)=>sample(i*Math.PI/48)),true);
  add(new T.TubeGeometry(strand,128,.029,4,true),gold,0,0,0);
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(.092,8,6),
    new T.MeshBasicMaterial({toneMapped:false}),96);
  const p = new T.Object3D();
  const palette = [0xffbb32,0xfff2c3,0xff4667,0x6bffde];
  for(let i=0;i<96;i++) {
    p.position.copy(sample(i*Math.PI/48));
    p.updateMatrix();
    bulbs.setMatrixAt(i,p.matrix);
    bulbs.setColorAt(i,new T.Color(palette[i%4]));
  }
  group.add(bulbs);
  const count=12;
  const dough = new T.InstancedMesh(new T.TorusGeometry(.35,.19,10,22),cut,count);
  const glaze = new T.InstancedMesh(new T.TorusGeometry(.35,.178,10,22),
    new T.MeshStandardMaterial({roughness:.29}),count);
  const sugar = new T.InstancedMesh(new T.BoxGeometry(.085,.031,.032),
    new T.MeshBasicMaterial(),count*18);
  const s = new T.Object3D();
  for(let i=0;i<count;i++){
    const a=2.73+i*.27;
    p.position.set(8+5.92*Math.cos(a),.19,-294+6.23*Math.sin(a));
    p.rotation.x=-Math.PI/2;
    p.updateMatrix();
    dough.setMatrixAt(i,p.matrix);
    p.position.y+=.055;
    p.updateMatrix();
    glaze.setMatrixAt(i,p.matrix);
    glaze.setColorAt(i,new T.Color([0xff79aa,0x712d22,0xffedc8,0x65dacd][i%4]));
    for(let j=0;j<18;j++){
      const b=i+j*.35;
      const r=.35+.074*Math.sin(j*2.63);
      s.position.set(p.position.x+r*Math.cos(b),.245+Math.sqrt(.178**2-(r-.35)**2),p.position.z+r*Math.sin(b));
      s.rotation.y=j*1.9;
      s.updateMatrix();
      sugar.setMatrixAt(i*18+j,s.matrix);
      sugar.setColorAt(i*18+j,new T.Color(palette[j%4]));
    }
  }
  group.add(dough,glaze,sugar);
  const shadow = new T.MeshBasicMaterial({color:0x211635,transparent:true,opacity:.41,depthWrite:false});
  const disk = new T.CircleGeometry(1,32);
  for(const [x,z,w,d] of [[1,-344,.59,.39],[1,-294,1.07,1.12],[8,-294,3.83,4.65]]){
    const patch=add(disk,shadow,x,.022,z);
    patch.rotation.x=-Math.PI/2;
    patch.scale.set(w,d,1);
  }
}

export async function addCast(group) {
  const [spade,rabbit,dragon] = await Promise.all([
    character(group,'spade',1,0,-344,2.44,.31),
    character(group,'rabbit',1,.27,-294,2.55,.25),
    character(group,'dragon',8,0,-294,4.1,.68)
  ]);
  clearing(group);
  sleepMask(dragon);
  const head = spade.children[0].getObjectByName('mixamorigHead');
  const idle = head?.quaternion.clone();
  const mist = new T.Mesh(new T.SphereGeometry(1,10,7),
    new T.MeshBasicMaterial({color:0xffedf9,transparent:true,depthWrite:false}));
  group.add(mist);
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return t => {
    const breath = Math.sin(1.41*t);
    dragon.scale.y = dragon.scale.x*(1 + .027*breath);
    rabbit.scale.y = rabbit.scale.x*(1 + .011*Math.sin(2.37*t));
    rabbit.rotation.y = Math.PI+.25+.055*Math.sin(1.65*t);
    if(head) {
      head.quaternion.copy(idle);
      head.rotateY(.16*Math.sin(1.47*t));
      head.rotateX(.067*Math.sin(2.26*t));
    }
    const exhale = (t*1.41/(2*Math.PI)+.75)%1;
    mist.visible = !reduce && exhale<.49;
    mist.position.set(5.03-exhale,.99+exhale*2,-297.65-exhale);
    mist.scale.setScalar(.13+exhale);
    mist.material.opacity = .24*Math.sin(Math.PI*exhale/.49);
  };
}
