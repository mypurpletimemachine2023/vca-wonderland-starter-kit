// Tapered limbs and layered, hand-shaped leaf sprays. All trees share three batches.
export function rosewood({T,batch,paint,glow,clock,still}){
  let state=8161;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const bark=paint(128,256,c=>{
    c.fillStyle='#673538';c.fillRect(0,0,128,256);
    for(let i=0;i<110;i++){
      const x=rand()*128;
      c.strokeStyle=i%2?'#260e27aa':'#cc89564a';c.lineWidth=rand()*3;c.beginPath();c.moveTo(x,0);
      c.bezierCurveTo(x+25*rand(),95,x-24*rand(),158,x,256);c.stroke();
    }
  });
  const limb=batch('Twisting rosewood',new T.CylinderGeometry(.34,.53,1,7,1,true),new T.MeshStandardMaterial({map:bark,roughness:.83}));
  const euler=new T.Euler(),quat=new T.Quaternion(),up=new T.Vector3(0,1,0);
  function joint(a,b,width){
    const dir=new T.Vector3().subVectors(b,a),len=dir.length();
    euler.setFromQuaternion(quat.setFromUnitVectors(up,dir.normalize()));
    limb((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,len+width*.21,width,0xffffff,euler.x,euler.y,euler.z)
  }
  const foliage=paint(512,384,c=>{
    for(let j=0;j<62;j++){
      const angle=rand()*6.283,r=Math.sqrt(rand()),x=256+181*r*Math.cos(angle),y=202+114*r*Math.sin(angle);
      for(let i=0;i<29;i++){
        const a=rand()*6.283,l=rand()*50,b=y+l*Math.sin(a),bright=(1-b/384)*33+rand()*16;
        c.save();c.translate(x+l*Math.cos(a),b);c.rotate(a*.91);
        c.fillStyle='hsl('+(331+rand()*26)+',68%,'+(9+bright)+'%)';
        c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-2,-16,18,0);
        c.quadraticCurveTo(0,14,-14,0);c.fill();
        c.fillStyle='#fff1cf33';c.fillRect(-8,0,20,1.4);
        c.restore()
      }
    }
  });
  const mat=new T.MeshBasicMaterial({map:foliage,side:T.DoubleSide,alphaTest:.39,toneMapped:false});
  if(!still)mat.onBeforeCompile=s=>{
    s.uniforms.windTime=clock;
    s.vertexShader='uniform float windTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.x+=.025*uv.y*sin(1.25*windTime+instanceMatrix[3].x+instanceMatrix[3].z);`);
  };
  const spray=batch('Burgundy leaf sprays',new T.PlaneGeometry(),mat);
  const shade=batch('Canopy and footing shade',new T.PlaneGeometry(),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,toneMapped:false,map:paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#100617e8');g.addColorStop(.46,'#18091fa6');g.addColorStop(1,'#14072000');
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
  }));
  const shadow=(x,z,w,d)=>shade(x,.071,z,w,d,1,0xffffff,-Math.PI/2);
  function tree(h){
    const v=(...p)=>new T.Vector3(...p),a=v(0,0,0),b=v(rand()*.58-.29,h*.37,.16),fork=v(-.19,h*.63,-.06);
    joint(a,b,.72);joint(b,fork,.51);
    shadow(.64,-.47,6.7,5.8);shadow(0,0,3.7,3.7);
    const phase=rand()*6.28;
    for(let j=0;j<9;j++){
      const angle=phase+2.4*j, dx=Math.sin(angle),dz=Math.cos(angle),r=2.46-j*.21;
      const start=j<2?b:fork;
      const bend=v(dx*r*.57,start.y+.62+j*.09,dz*r*.51);
      const end=v(dx*r,h*.82+j*.31+rand()*.34,dz*r);
      joint(start,bend,.32);joint(bend,end,.21);
      const twig=end.clone().add(v(dz*.55,.54,-dx*.55));
      joint(bend,twig,.12);
      for(let k=0;k<5;k++){
        const p=k<2?twig:end;
        spray(p.x+rand()*.52-.26,p.y+.26+rand()*.42,p.z+rand()*.6-.3,2.3+rand()*.9,1.95+rand()*.52,1,k===4?0xffcfab:0xffffff,rand()*.73-.34,angle+k*1.22,rand()*.62-.31)
      }
      for(let i=0;i<3;i++)glow(end.x+rand()*.9-.45,end.y-.22+rand()*.44,end.z+rand()*.9-.45,.091,.095,.091,0xffcb69);
    }
  }
  return {tree,shadow};
}
