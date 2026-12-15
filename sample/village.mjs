// Original procedural holiday miniatures. All editable roots use Creator's
// ground-level origin convention. Distant scenery is a few instanced batches.
import {build} from '../creator/geometry.mjs';

export function makeVillage(T,scene){
  const items=[],coins=[],glass='#66f6ff',gold='#ffbe52',cream='#fff2cb',wine='#932240',
    red='#e92c50',navy='#241a43',teal='#167881';
  const materials=new Map(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,10);
  function mat(color,glow=false){
    const id=color+glow;
    if(!materials.has(id))materials.set(id,glow?new T.MeshBasicMaterial({color}):
      new T.MeshStandardMaterial({color,roughness:color===gold?.32:.63,metalness:color===gold?.42:.07}));
    return materials.get(id);
  }
  function group(root,x=0,y=0,z=0){
    const g=new T.Group();root.add(g);g.position.set(x,y,z);return g;
  }
  function shape(parent,geo,c,x,y,z,w,h,d,lit=false){
    const m=new T.Mesh(geo,mat(c,lit));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  const box=(p,...a)=>shape(p,cube,...a),ball=(p,...a)=>shape(p,sphere,...a);
  function item(id,name,category,object,x,z,solid,breakable=false){
    object.name=name;object.position.set(x,0,z);
    Object.assign(object.userData,{solid,breakable});
    items.push({id,name,category,object});scene.add(object);return object;
  }
  // A blue-violet, moonlit horizon. The sky mesh is always drawn behind geometry.
  const sky=new T.Mesh(new T.SphereGeometry(220,32,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 v;void main(){
      vec3 d=normalize(v);float t=smoothstep(0.,.48,d.y);
      vec3 col=mix(vec3(.27,.15,.34),vec3(.011,.013,.075),t);
      float r=length(d-normalize(vec3(-.39,.34,-1.)));
      col+=vec3(1.,.75,.39)*(1.-smoothstep(.056,.059,r)+.36*exp(-r*13.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }));scene.add(sky);sky.renderOrder=-9;
  box(scene,'#98b6de',0,-.14,0,165,.21,165);
  box(scene,'#3b355a',0,-.081,0,12,.16,70);
  for(const side of [-1,1]){
    box(scene,gold,side*5.35,.009,0,.07,.016,70);
    box(scene,'#dbecff',side*6,.06,0,.45,.18,70);
  }

  const batches=new Map(),pose=new T.Object3D();
  function stamp(geo,c,x,y,z,w,h,d,lit=false,rot=0){
    const id=geo.uuid+c+lit;
    if(!batches.has(id))batches.set(id,{geo,material:mat(c,lit),poses:[]});
    pose.position.set(x,y,z);pose.rotation.z=rot;pose.scale.set(w,h,d);pose.updateMatrix();
    batches.get(id).poses.push(pose.matrix.clone());
  }
  const roof=new T.ConeGeometry(1,1,8),gem=new T.OctahedronGeometry();
  for(let j=0;j<70;j++){
    const a=j*2.39996,r=34+(j*17)%22,h=4+(j*7)%12;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    stamp(cube,'#47355c',x,h/2,z,4,h,4);
    stamp(roof,j%3?wine:teal,x,h+2,z,3.4,5,3.4);
    stamp(roof,'#eef6ff',x,h+3.28,z,1.92,2.8,1.92);
    for(let i=0;i<4;i++)stamp(cube,'#ffce83',x+(i%2-.5)*1.6,h-1-(i>>1)*1.62,z-Math.sign(z)*2.04,.52,.84,.08,true);
  }
  for (const side of [-1,1]){
    for (let i=0;i<6;i++){
      const z=22-i*9,h=[5,7,4.6,5.8,7,5.3][i];
      const shop=build(T,'shop',{width:7.2,height:h,depth:6,color:[teal,wine,'#53528d'][i%3],awning:i%2?teal:red});
      shop.rotation.y=-side*Math.PI/2;
      const cap=shape(shop,roof,wine,0,h+2,0,5,4.6,5);cap.rotation.y=.3927;
      shape(shop,roof,'#d8e9ff',0,h+3.2,0,2.83,2.75,2.83).rotation.y=.3927;
      shape(shop,gem,gold,0,h+4.72,0,.24,.48,.24,true);
      item('shop-'+side+'-'+i,'Lantern row '+(side<0?'W':'E')+(i+1),'Market',shop,side*12,z,true);
      const fir=build(T,'pine',{radius:1.42,height:4.5+i%3*.75});
      item('fir-'+side+'-'+i,'Frost pine '+(side<0?'W':'E')+(i+1),'Gardens',fir,side*7.7,z-3.6,true);
      const x=side*5.84;
      stamp(cube,navy,x,1.63,z,.13,3.25,.13);
      stamp(cube,gold,x,.4,z,.39,.8,.39);
      stamp(cube,navy,x,.42,z,.43,.58,.43);
      stamp(cube,gold,x,3.19,z,.51,.12,.51);
      stamp(cube,'#ffe7a2',x,3.56,z,.42,.68,.42,true);
      stamp(roof,wine,x,4.06,z,.46,.56,.46);
      stamp(gem,cream,x,4.41,z,.11,.22,.11,true);
      if(i===5)continue;
      for(let j=0;j<12;j++){
        const t=j/12;
        stamp(gem,[gold,'#ff7484',cream,glass][j%4],x,3.82-.91*Math.sin(t*Math.PI),z-9*t,.09,.15,.09,true);
      }
    }
  }
  for (const {geo,material,poses} of batches.values()){
    const batch=new T.InstancedMesh(geo,material,poses.length);
    poses.forEach((m,i)=>batch.setMatrixAt(i,m));scene.add(batch);
  }

  const arch=build(T,'arch',{width:8.8,rise:2.9,thickness:1.1,color:wine});
  const heart=build(T,'heart',{width:2.1,height:2,depth:.45});heart.position.set(0,6.8,.85);
  arch.add(heart);
  item('bell-gate','Bell gate','Market',arch,0,-21,true);
  // Editor colliders and in-game travel share these same positions.
  for(let i=0;i<3;i++){
    const wall=build(T,'box',{width:6.8,height:1.32,depth:.62,bevel:.09,color:i===1?teal:wine});
    for (const s of [-1,1])box(wall,gold,0,.66+s*.55,0,6.83,.1,.68);
    for(let j=-5;j<=5;j++){
      box(wall,cream,j*.56,.66,0,.24,1.09,.63).rotation.z=-.44;
    }
    const heart=build(T,'heart',{width:1,height:.88,depth:.19});
    heart.position.set(0,.24,.41);wall.add(heart);
    item(['mint-wall','tea-wall','ruby-wall'][i],['Peppermint wall','Tea barricade','Ruby barricade'][i],
      'Barricades',wall,0,8-i*10,true,true);
  }
  for(const z of [11,5,1,-5,-9,-15]){
    const coin=group(scene,0,1,z);
    shape(coin,new T.CylinderGeometry(.38,.38,.1,18),gold,0,0,0,1,1,1).rotation.x=Math.PI/2;
    shape(coin,gem,cream,0,0,0,.17,.29,.1,true);coins.push(coin);
  }

  // Animated courier and stationmaster share one miniature rig.
  function doll(scarf,coat,hat){
    const root=group(scene);
    const legs=[-1,1].map(s=>{
      const foot=group(root,s*.15,.48,0);
      ball(foot,navy,0,-.23,.05,.144,.23,.18);
      ball(root,coat,s*.37,.87,0,.115,.30,.13).rotation.z=s*.23;
      ball(root,cream,s*.42,.66,.035,.12,.13,.14);return foot;
    });
    shape(root,new T.CylinderGeometry(.25,.41,.65,12),coat,0,.78,0,1,1,1);
    ball(root,scarf,0,1.08,0,.43,.16,.4);
    ball(root,cream,0,1.41,0,.42,.38,.42);
    for(const s of [-1,1]){
      ball(root,navy,s*.146,1.43,.378,.04,.068,.033);
      ball(root,'#ef7981',s*.235,1.345,.335,.058,.026,.026);
    }
    ball(root,hat,0,1.705,0,.45,.31,.455);
    ball(root,scarf,0,1.62,0,.48,.105,.48);
    ball(root,gold,0,2.04,0,.14,.14,.14);
    for(let i=0;i<2;i++)ball(root,gold,0,.73+i*.18,.35,.05,.05,.044);
    return {root,legs};
  }
  const hero=doll(red,teal,navy),keeper=doll(gold,wine,red);
  hero.root.position.set(0,0,18);hero.root.rotation.y=Math.PI;
  keeper.root.position.set(-1.94,0,17.1);
  const marker=shape(scene,gem,gold,-1.94,2.68,17.1,.23,.34,.23,true);
  const car=group(scene,0,.55,14.6);
  ball(car,wine,0,.16,0,1.08,.44,1.62);
  ball(car,gold,0,.08,0,1.13,.31,1.72);
  ball(car,teal,0,.32,0,1.07,.38,1.6);
  ball(car,navy,0,.52,-.18,.79,.52,.86);
  ball(car,'#5293bc',0,.54,-.14,.74,.49,.81);
  for(const s of [-1,1]){
    ball(car,gold,s*.98,0,-.17,.4,.3,1.24);
    ball(car,red,s*.98,.06,-.17,.37,.30,1.19);
    for(const k of [-1,1]){
      ball(car,navy,s*1.1,-.14,k*.85,.41,.26,.53);
      ball(car,glass,s*1.1,-.24,k*.85,.422,.13,.54,true);
      ball(car,k<0?'#ff5666':cream,s*.98,.1,k*1.16,.21,.133,.147,true);
    }
    box(car,gold,s*.79,.57,-1.14,.12,.6,.15).rotation.x=-.34;
  }
  box(car,wine,0,.85,-1.19,2.25,.14,.42);
  box(car,gold,0,.94,-1.2,2.3,.04,.43);
  box(car,glass,0,.02,-1.66,.8,.11,.09,true);
  const halo=shape(scene,new T.RingGeometry(1.9,2.02,40),glass,0,.04,14.6,1,1,1,true);
  halo.rotation.x=-Math.PI/2;
  car.rotation.y=Math.PI;

  let seed=8177;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const snow=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(
    Array.from({length:2304},(_,i)=>i%3===1?random()*35:(random()-.5)*82),3)),
    new T.PointsMaterial({color:'#fff4df',size:.066,transparent:true,opacity:.75,depthWrite:false}));
  scene.add(snow);
  const shadowMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.05,.02,.12,.72*(1.-smoothstep(.05,1.,length(v))));}'
  });
  function shadow(w,h){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),shadowMat);
    m.rotation.x=-Math.PI/2;scene.add(m);return m;
  }
  const boots=shadow(1.64,1.3),under=shadow(4.6,5.2);
  shadow(1.64,1.3).position.set(-1.94,.014,17.1);
  function contact(courier,car,floor){
    boots.visible=courier.visible;boots.position.copy(courier.position);boots.position.y+=.014;
    under.position.set(car.position.x,floor+.014,car.position.z);
  }
  contact(hero.root,car,0);
  return {items,coins,hero,car,keeper,marker,halo,snow,contact};
}
