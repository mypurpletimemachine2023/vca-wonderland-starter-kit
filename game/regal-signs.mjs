import * as T from 'three';
import {loadWonderlandTexture} from './wonderland-textures.mjs';

// Generated transparent frames; exact labels stay live, legible and localizable.
export function createRegalSigns(scene) {
  const entries=[];
  let artwork;
  const status={loaded:false,count:0,error:null};
  const rowFor=text=>/TART|QUEEN/.test(text)?0:/TEA|DRINK/.test(text)?1:/RABBIT|CROQUET/.test(text)?2:3;
  function paint(entry) {
    const {canvas,texture,text}=entry,ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,768,128);
    if(artwork){const image=artwork.image;ctx.drawImage(image,0,rowFor(text)*image.height/4,image.width,image.height/4,0,0,768,128);}
    else {ctx.fillStyle='#491a32';ctx.fillRect(45,38,678,70);ctx.strokeStyle='#c59a59';ctx.strokeRect(45,38,678,70);}
    let label=text.replace('GRAHAM CRACKER DRAGON CASTLE','GRAHAM CRACKER KEEP').replace("QUEEN'S TART · DRIVE THROUGH","THE QUEEN'S TART");
    ctx.textAlign='center';ctx.textBaseline='middle';
    let size=36;ctx.font=`bold ${size}px Georgia,serif`;
    while(ctx.measureText(label).width>545&&size>18)ctx.font=`bold ${--size}px Georgia,serif`;
    ctx.shadowColor='#160d19';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    ctx.fillStyle='#fff0c5';ctx.fillText(label,384,83);
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;texture.needsUpdate=true;
  }
  const ready=loadWonderlandTexture('regalSigns').then(texture=>{artwork=texture;status.loaded=true;entries.forEach(paint);}).catch(error=>{status.error=String(error);});
  function sign(text,x,y,z,width=9) {
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=2;
    const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.035,depthTest:true,depthWrite:false,side:T.FrontSide,toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(width,width/6),material);
    const reverse=new T.Mesh(mesh.geometry,material);reverse.rotation.y=Math.PI;reverse.position.z=-.015;mesh.add(reverse);
    mesh.position.set(x,y,z);mesh.name=`Ornamental wayfinding · ${text}`;
    scene.add(mesh);entries.push({canvas,texture,text});status.count=entries.length;paint(entries.at(-1));return mesh;
  }
  return {sign,ready,status};
}
