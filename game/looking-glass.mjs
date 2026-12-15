// Measure rendered cadence, not the simulation delta (which is clamped).
// Resize only after sustained pressure, never during focus changes or loading.
export function cadenceController(setRatio) {
  let last=0, windowStart=0, frames=0, slow=0, fast=0, next=0, level=1, cap=1, ratio=1;
  function restart(now) { last=windowStart=now; frames=0; slow=fast=0; }
  function select(preset,deviceRatio,now) {
    level=preset; cap=Math.min(deviceRatio,[.78,1.15,1.6][level]);
    restart(now); next=now+5000;
    ratio=cap; setRatio(ratio);
  }
  function frame(now,hidden) {
    if(hidden||now-last>350||now<=last){restart(now);return}
    last=now;
    if(now<next){windowStart=now;frames=0;return}
    frames++;
    if(now-windowStart<2000)return;
    const ms=(now-windowStart)/frames;
    windowStart=now;frames=0;
    slow=ms>(level===0?36:24)?slow+1:0;
    fast=ms<(level===0?23:18)?fast+1:0;
    const floor=Math.min(cap,[.62,.74,.88][level]);
    const candidate=slow>=2?Math.max(floor,ratio-.16):fast>=5?Math.min(cap,ratio+.16):ratio;
    if(Math.abs(candidate-ratio)<.03)return;
    ratio=candidate; setRatio(ratio);
    restart(now); next=now+12000;
  }
  return {select,frame};
}

// An open arcade outside the playable map. The openings see through to the
// existing skyline. One texture and one instanced draw across four horizons.
export function addGlassViaduct(T,scene) {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=384;
  const c=canvas.getContext('2d');
  const stone=c.createLinearGradient(0,30,0,384);
  stone.addColorStop(0,'#633956');stone.addColorStop(.45,'#32203d');stone.addColorStop(1,'#15172d');
  c.fillStyle=stone;c.beginPath();
  c.moveTo(0,384);c.lineTo(0,69);c.quadraticCurveTo(256,35,512,69);
  c.lineTo(512,384);c.lineTo(457,384);c.lineTo(457,290);
  c.bezierCurveTo(457,50,55,50,55,290);c.lineTo(55,384);c.fill();
  function arc(width,color) {
    c.beginPath();c.moveTo(49,384);c.lineTo(49,290);
    c.bezierCurveTo(49,40,463,40,463,290);c.lineTo(463,384);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  arc(17,'#211c35');arc(5,'#ba6c50');arc(2,'#f9b15f');
  const block=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  for(const x of [0,512]){
    block(x-34,54,68,330,'#271f39');block(x-27,62,54,310,'#4a2d46');
    block(x-38,75,76,9,'#c58256');block(x-34,250,68,6,'#805165');
  }
  for(let i=0;i<=32;i++){
    const x=16*i,y=68-17*Math.sin(Math.PI*i/32);
    block(x-8,y-3,16,7,'#ed984a');block(x-8,y+7,16,4,'#7a4055');
    block(x-2,y-22,4,20,'#56283a');block(x-8,y-24,16,3,'#bb7351');
    if(i%4===0){
      c.shadowBlur=15;c.shadowColor='#ff9d34';
      block(x-4,y-35,8,13,'#ffdf84');c.shadowBlur=0;
    }
  }
  c.fillStyle='#ffcb6d';c.font='34px Georgia';c.textAlign='center';c.fillText('\u2665',256,93);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map,alphaTest:.43,side:T.DoubleSide,toneMapped:false
  }),28);
  const pose=new T.Object3D();
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    for(let i=-3;i<=3;i++){
      const h=j%2?12.2:10.6;
      pose.rotation.y=a;
      pose.position.set(Math.cos(a)*i*17+Math.sin(a)*64,h/2,Math.cos(a)*64-Math.sin(a)*i*17);
      pose.scale.set(17.01,h,1);pose.updateMatrix();mesh.setMatrixAt(7*j+i+3,pose.matrix);
    }
  }
  mesh.name='Looking Glass · lantern viaducts';scene.add(mesh);
}
