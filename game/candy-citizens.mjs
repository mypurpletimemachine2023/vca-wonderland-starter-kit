import {loadAttachedAnimation} from './attached-animation.mjs';
export const CANDY_PATROLS = Object.freeze([
  {id:'gumdrop-courier',row:0,a:[-42,-29],b:[-42,-18],height:2.7},
  {id:'marshmallow-dandy',row:1,a:[-28,-42],b:[-15,-42],height:2.65},
  {id:'peppermint-citizen',row:2,a:[43,13],b:[43,27],height:2.8},
  {id:'licorice-imp',row:3,a:[-28,42],b:[-12,42],height:2.6},
  {id:'gumdrop-tea-runner',row:0,a:[7,-42],b:[19,-42],height:2.55},
  {id:'marshmallow-garden-walker',row:1,a:[-42,42],b:[-42,51],height:2.7}
]);

export function candyWalkFrame(seconds,moving) { return moving ? Math.floor(Math.max(0,seconds)*6)%4 : 1; }

export function createCandyCitizens({T,scene,camera,blockers,contactShadow=()=>{}}) {
  const status={loaded:false,errors:[]};
  const actors=[];
  let walkDuration=4/6;
  loadAttachedAnimation('walking').then(source=>{walkDuration=source.clip.duration;status.cadenceSource='Locomotion Pack.zip / walking.fbx';}).catch(error=>status.errors.push(String(error)));
  const url=globalThis.__WONDERLAND_INLINE_CANDY__
    ? 'data:image/png;base64,'+globalThis.__WONDERLAND_INLINE_CANDY__
    : new URL('./assets/wonderland/candy/candy-walk-atlas.png',document.baseURI).href;
  const ready=new T.TextureLoader().loadAsync(url).then(source=>{
    source.colorSpace=T.SRGBColorSpace;
    source.generateMipmaps=false;
    source.minFilter=T.LinearFilter;
    source.magFilter=T.LinearFilter;
    for(const [index,definition] of CANDY_PATROLS.entries()) {
      const texture=source.clone();
      texture.needsUpdate=true;
      texture.repeat.set(.25,.25);
      const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.4,depthTest:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
      const root=new T.Group();
      root.name='Candy citizen · '+definition.id;
      root.position.set(definition.a[0],0,definition.a[1]);
      contactShadow(root,{width:1.6,depth:1.1,opacity:.34});
      const art=new T.Mesh(new T.PlaneGeometry(definition.height,definition.height),material);
      // Normalized atlas feet at y=240/256; transparent padding stays below ground.
      art.position.y=definition.height*(240/256-.5);
      root.add(art);
      scene.add(root);
      const collider={x:root.position.x,z:root.position.z,radius:.46,height:2.5};
      blockers.push(collider);
      actors.push({definition,root,art,texture,collider,elapsed:index*1.7,frame:-1,flip:false,moving:false});
    }
    status.loaded=true;
  }).catch(error=>{status.errors.push(String(error));console.warn('Candy sprite atlas unavailable:',error);});

  function update(dt) {
    for(const actor of actors) {
      actor.elapsed+=dt;
      const {a,b,row}=actor.definition;
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const leg=length/.8, pause=1.2, phase=actor.elapsed%(leg*2+pause*2);
      const returning=phase>=leg+pause;
      const moving=phase<leg || (returning&&phase<leg*2+pause);
      const fraction=phase<leg?phase/leg:returning?Math.max(0,1-(phase-leg-pause)/leg):1;
      actor.root.position.set(a[0]+(b[0]-a[0])*fraction,0,a[1]+(b[1]-a[1])*fraction);
      actor.collider.x=actor.root.position.x;
      actor.collider.z=actor.root.position.z;
      const yaw=Math.atan2(camera.position.x-actor.root.position.x,camera.position.z-actor.root.position.z);
      actor.art.rotation.y=yaw;
      const screenDirection=((b[0]-a[0])*Math.cos(yaw)-(b[1]-a[1])*Math.sin(yaw))*(returning?-1:1)/length;
      if(moving&&Math.abs(screenDirection)>.15) actor.flip=screenDirection<0;
      const frame=candyWalkFrame(actor.elapsed*(4/6)/walkDuration,moving);
      actor.texture.repeat.x=actor.flip?-.25:.25;
      actor.texture.offset.set((frame+(actor.flip?1:0))*.25,(3-row)*.25);
      actor.frame=frame;
      actor.moving=moving;
    }
  }
  return {ready,update,snapshot:()=>({status,actors:actors.map(a=>({id:a.definition.id,row:a.definition.row,frame:a.frame,moving:a.moving,flip:a.flip,x:a.root.position.x,z:a.root.position.z}))})};
}
