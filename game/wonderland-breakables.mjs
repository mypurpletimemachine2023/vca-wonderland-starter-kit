// Bake the sugarwork into one coloured mesh per obstacle, retaining the
// original collision root as the sole owner of visibility and reset.
export function makeWonderlandBreakable(T, root, kind) {
  const cake=kind==='crate';
  root.name=cake?'Queen’s high tea cake':'Looking glass pocket watch';
  const position=[],normal=[],color=[];
  const vector=new T.Vector3(), transform=new T.Object3D(), norm=new T.Matrix3();
  const ball=new T.SphereGeometry(1,10,7), drum=new T.CylinderGeometry(1,1,1,36);
  const hoop=new T.TorusGeometry(1,.075,8,36), cone=new T.ConeGeometry(1,1,8);
  function place(geometry,tint,x,y,z,w,h,d,rx=0,rz=0) {
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    transform.rotation.set(rx,0,rz);transform.updateMatrix();norm.getNormalMatrix(transform.matrix);
    const shade=new T.Color(tint);
    for(const i of geometry.index.array){
      vector.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(transform.matrix);
      position.push(vector.x,vector.y,vector.z);
      vector.fromBufferAttribute(geometry.attributes.normal,i).applyNormalMatrix(norm);
      normal.push(vector.x,vector.y,vector.z);
      color.push(shade.r,shade.g,shade.b);
    }
  }
  const gold=0xffb034, cream=0xffebbf, ruby=0xcd0836, jam=0x730837;
  const tier=(r,y,h,c)=>place(drum,c,0,y,0,r,h,r);
  if(cake){
    tier(1.13,.082,.14,gold);
    for(const [r,y,icing] of [[.96,.16,0xff91ad],[.61,.84,cream]]){
      tier(r,y+.32,.64,jam);
      tier(r+.01,y+.16,.09,cream);
      tier(r+.01,y+.38,.06,gold);
      tier(r+.02,y+.61,.11,icing);
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10,x=r*Math.sin(a),z=r*Math.cos(a);
        place(ball,icing,x*.95,y+.56,z*.95,.17,i%2?.15:.235,.17);
        if(i%2===0)place(ball,ruby,x*.91,y+.72,z*.91,.106,.12,.106);
        place(ball,gold,x,y+.063,z,.044,.044,.044);
      }
    }
    tier(.36,1.59,.19,gold);
    for(let i=0;i<9;i++){
      const a=i*2*Math.PI/9,x=.29*Math.sin(a),z=.29*Math.cos(a);
      place(cone,gold,x,1.8,z,.145,.39,.145);
      place(ball,ruby,x,1.99,z,.055,.063,.055);
    }
    place(ball,ruby,0,1.81,0,.24,.27,.24);
  }else{
    const teal=0x097982;
    place(drum,teal,0,1.21,0,1.06,.24,1.06,Math.PI/2);
    for(const s of [-1,1]){
      place(hoop,gold,0,1.21,s*.13,1.03,1.03,1);
      place(ball,gold,s*.63,.15,0,.26,.15,.28);
      for(let i=0;i<3;i++){
        const x=s*(1.25-i*.054),y=1.58-i*.25;
        place(ball,gold,x,y,0,.44,.129,.084,0,s*.47);
        place(ball,0xa7f7f6,x,y,.04,.4,.095,.08,0,s*.47);
      }
      place(ball,teal,s*1.03,1.25,.18,.16,.21,.12);
    }
    tier(.17,2.35,.24,gold);
    place(hoop,gold,0,2.54,0,.22,.22,.54);
  }
  const geometry=new T.BufferGeometry();
  for(const [name,data] of Object.entries({position,normal,color}))geometry.setAttribute(name,new T.Float32BufferAttribute(data,3));
  root.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.16})));
  // Glazed enamel plaque or illuminated clock dial. No transmission pass.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');c.translate(256,256);
  const grad=c.createRadialGradient(0,-90,0,0,0,255);
  grad.addColorStop(0,cake?'#d52751':'#fff3b1');grad.addColorStop(1,cake?'#500b30':'#4ed6da');
  c.fillStyle=grad;c.fillRect(-256,-256,512,512);
  function ring(r,w,col){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  ring(244,21,'#ffbc45');ring(226,6,'#ffe9a0');
  c.textAlign='center';c.textBaseline='middle';
  if(cake){
    c.fillStyle='#ffe8a8';c.font='bold 104px Georgia';c.fillText('EAT ME',0,12,390);
    c.font='90px Georgia';c.fillText('\u2665',0,-106);c.fillText('\u2665',0,126);
  }else{
    ring(143,6,'#ac742f');
    c.fillStyle='#282044';c.font='bold 56px Georgia';
    for(let i=1;i<=12;i++){
      const a=i*Math.PI/6;c.fillText(i,182*Math.sin(a),-182*Math.cos(a));
    }
    for(const a of [-1.1,.18]){
      c.save();c.rotate(a);c.fillRect(-8,-146,16,185);c.restore()
    }
    c.fillStyle='#ab1747';c.font='90px Georgia';c.fillText('\u2665',0,6);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({map,toneMapped:false}));
  face.scale.set(cake?.48:.985,cake?.325:.985,1);
  face.position.set(0,cake?.55:1.21,cake?1.105:.147);root.add(face);
  if(!cake){
    const back=face.clone();back.position.z*=-1;back.rotation.y=Math.PI;root.add(back)
  }
  for(const g of [ball,drum,hoop,cone])g.dispose();
}
