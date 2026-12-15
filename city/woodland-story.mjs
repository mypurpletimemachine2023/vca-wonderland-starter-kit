import {lanes,roadY} from './woodland-road.mjs';
export const castBounds=[{x:1,z:-344,radius:.6},{x:1,z:-294,radius:.95},{x:8,z:-294,radius:3.3}];
export const points={
 guard:{x:1,z:-344,name:'Spade Sentinel',task:'Speak to the Sentinel'},
 rabbit:{x:1,z:-294,name:'White Rabbit',task:'Follow the lanterns to Mossbelly'},
 queen:{x:0,z:-37,name:'Queen of Hearts',task:'Meet the Queen at Card Tower'}
};
export const roadBase=(z,x=0)=>z < -57 ? roadY(z,x):0;
export function nearest(x,z){
 return lanes(z).reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);
}
export function constrain(p,previousZ){
 if(p.z>=-57)return;
 const center=nearest(p.x,p.z);
 if(previousZ>=-57&&Math.abs(p.x-center)>6){p.z=-57;p.vz=0;return}
 const offset=p.x-center;
 if(Math.abs(offset)>6){
   p.x=center+Math.sign(offset)*6;
   if(p.vx*offset>0)p.vx*=.35;
 }
}
export function guide(step,player,driving,vehicle){
 if(step==='guard'||step==='rabbit')return points[step];
 if(!driving && step!=='queen' && step!=='done')return {...vehicle,name:'Roadster',task:'Enter the hovercar'};
 if(step==='drive'&&player.z<-65){
   const z=Math.min(-59,player.z+25);
   const fork=z>-145;
   const here=lanes(player.z);
   if(here.length>1&&player.z< -86&&nearest(player.x,player.z)===here.at(-1))
      return {x:lanes(z).at(-1),z,name:'Dragon Drop',task:'Follow the high road to the dragon'};
   if(player.z>=-263&&player.z< -226)return {x:lanes(z)[0],z,name:'Highway fork',task:'Left for Dragon Drop · straight for city gates'};
   return {x:nearest(player.x,z),z,name:fork?'City gates':'Royal Highway',task:fork?'Choose any city gate':'Take the highway to Wonderland'};
 }
 return step==='done'?null:points.queen;
}
export function storyMap(ctx,w,h,p,t){
 const X=x=>w*.5-x*w/104,Z=z=>h*.76-(z-p.z)*h/110;
 ctx.lineWidth=5;ctx.strokeStyle='#eac186';
 for(let i=0;i<4;i++){
   ctx.strokeStyle=i===3?'#83ffeb':'#eac186';ctx.beginPath();
   for(let z=Math.floor(p.z)-32;z<-56&&z<p.z+90;z+=2){
     const path=lanes(z);ctx.lineTo(X(i===3?path.at(-1):path.length<=2?path[0]:path[i]),Z(z));
   }
   ctx.stroke();
 }
 for(const [a,c] of [[t,'#ffbd55'],[p,'#79f9ff']]){
   if(!a)continue;
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(X(a.x),Z(a.z),5,0,Math.PI*2);ctx.fill();
 }
}

