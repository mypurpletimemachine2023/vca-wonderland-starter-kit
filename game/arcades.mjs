// Original painted facades shared by all shops of a given trade.
export function paintArcade(c,title,hue,icon,variant){
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  const gild=gradient(0,160,'#77411b','#ffde85','#d08843','#fff1b2');
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();
  }
  function product(x,y,index){
    const pigment=['#811634','#01545d','#51305c','#892442'][index%4];
    const size=1+.15*Math.sin(index*34);
    c.save();c.translate(x,y);c.scale(.93,size);
    oval(0,4,23,5,'#360e23b0');
    if(variant===1){
      // Glazed pots with looping handles, curved spouts and gilt lids.
      oval(15,-17,10,10,'#512134');oval(15,-17,7,7,'#ffd479');
      c.fillStyle=pigment;c.beginPath();c.moveTo(-7,-8);c.lineTo(-23,-30);c.lineTo(-12,-26);c.lineTo(-5,-18);c.fill();
      oval(0,-16,17,16,pigment);oval(0,-31,12,3,'#9b5824');oval(0,-36,4,4,'#ffe59c');
      oval(-7,-20,3,7,'#fff7c7bb');fill('#d69043',-10,-5,20,3)
    }else if(variant===3){
      fill('#532345',-6,-55,12,34);oval(0,-18,17,19,pigment);
      fill('#9f5038',-8,-61,16,8);fill('#f7b85c',-16,-21,32,12);
      oval(-8,-27,3,5,'#fffbce');oval(0,-15,4,5,'#872349')
    }else{
      fill('#41182d',-21,-4,42,5);
      for(let l=0;l<(variant===2?4:2);l++){
        const b=-10-l*11;
        oval(0,b,18,8,l%2?pigment:'#a2314f');fill('#ffe5a6',-17,b-1,34,3);
      }
      if(variant===0){oval(0,-28,15,8,'#ffedca');oval(1,-38,6,6,'#c42b44');oval(-1,-40,2,2,'#fff8be')}
    }
    c.restore()
  }
  fill(hue,0,0,1024,768);
  for(let j=0;j<24;j++)for(let i=0;i<12;i++){
    fill('#ffe8aa15',i*96-(j%2)*48,j*32,94,30);
  }
  function arch(x,y,w,h){
    c.beginPath();c.arc(x,y+w/2,w/2,Math.PI,2*Math.PI);
    c.lineTo(x+w/2,y+h);c.lineTo(x-w/2,y+h);c.closePath();
  }
  function opening(x,y,w,h,door=false){
    c.save();arch(x,y,w,h);c.strokeStyle='#271124';c.lineWidth=30;c.stroke();
    c.strokeStyle='#e7aa59';c.lineWidth=14;c.stroke();
    c.strokeStyle='#fff0b9';c.lineWidth=4;c.stroke();c.clip();
    fill(gradient(y,h,'#963431','#ff9d28','#fff5b2','#e55c18','#622538'),x-w/2,y,w,h);
    if(door){
      fill(hue,x-w/2,y+138,w,h);
      for(const m of [-1,1]){
        c.strokeStyle='#efa858';c.lineWidth=4;c.strokeRect(x+m*38-29,y+158,58,220);
        fill('#d79948',x-3,y+132,6,h);
        c.fillStyle='#ffdea6';c.beginPath();c.arc(x+m*14,y+263,8,0,7);c.fill()
      }
    }else{
      c.fillStyle='#5d1a25';c.font='65px Georgia';c.textAlign='center';c.fillText(icon,x,y+102);
      c.lineWidth=3;c.strokeStyle='#683031';
      for(let k=-3;k<=3;k++){
        c.beginPath();c.moveTo(x,y+122);c.lineTo(x+k*64,y-14);c.stroke()
      }
      for(let k=0;k<2;k++){
        const shelf=y+240+k*94;
        fill(gradient(shelf,18,'#ffd26c','#59202e','#230e27'),x-w/2,shelf,w,18);
        for(let j=-2;j<=2;j++){
          const a=x+j*49,b=shelf-8;
          product(a,b,j+2+k);
        }
      }
    }
    for(const k of [-1,1])fill('#632b29',x+k*w*.29-4,y,8,h);
    fill('#672b27',x-w/2,y+125,w,9);
    const falloff=c.createLinearGradient(x-w/2,0,x+w/2,0);
    for(const [pos,color] of [[0,'#29081cca'],[.14,'#4b172125'],[.62,'#fff7c000'],[1,'#361326bc']])falloff.addColorStop(pos,color);
    fill(falloff,x-w/2,y,w,h);
    c.translate(x,y);c.rotate(.28);fill('#fffae53d',10,-150,34,750);fill('#fff8ea36',54,-150,7,750);c.restore()
  }
  opening(194,303,288,388);opening(830,303,288,388);opening(512,292,200,476,true);
  fill('#241126',0,0,1024,177);fill(gild,8,8,1008,156);fill(hue,15,15,994,142);
  fill(gradient(10,150,'#160c1dba','#ffe39418','#3a08189c'),16,15,992,143);
  c.strokeStyle='#f2c784';c.lineWidth=3;c.strokeRect(29,26,966,120);
  c.textAlign='center';c.shadowBlur=8;c.shadowColor='#1a051b';c.fillStyle='#46172a';
  c.font='bold 81px Georgia';c.fillText(title,512,119,760);
  c.fillStyle=gradient(42,72,'#ffc85e','#fff6cc','#f9b955');c.fillText(title,512,114,760);
  for(const x of [76,948])c.fillText(icon,x,115,78);
  c.shadowBlur=0;fill(gradient(177,230,'#150517ed','#170619b6','#20112300'),0,177,1024,230);
  for(let k=0;k<13;k++)oval(39+k*79,263,42,37,'#210c212e');
  fill(gradient(656,112,'#240c1c00','#160c20b8'),0,656,1024,112);
  // The same deterministic grain overlays every shop. Rasterize it once per build.
  if(!shopGrain){
    shopGrain=document.createElement('canvas');
    shopGrain.width=1024;shopGrain.height=768;
    const grain=shopGrain.getContext('2d');
    for(let i=0;i<18000;i++){
      grain.fillStyle=i%2?'#1a08151a':'#ffefa712';
      grain.fillRect((i*773.23)%1024,(i*i*13.47)%768,2,1);
    }
  }
  c.drawImage(shopGrain,0,0);
}
let shopGrain;
export function paintRoses(c,random){
  function oval(x,y,rx,ry,a,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,7);c.fill()
  }
  for(let i=0;i<220;i++)oval(random()*512,48+random()*101,22,7,random()*4,i%3?'#205338':'#74964c');
  for(let i=0;i<55;i++){
    const x=16+random()*480,y=27+random()*104,r=10+random()*14;
    const colors=[['#951641','#ed397b','#ff95ba'],['#e9788a','#ffb9be','#fff0de'],['#891032','#c91840','#ff665c']][i%3];
    for(let k=0;k<12;k++){
      const a=k*2.4,d=(12-k)*r/16;
      oval(x+d*Math.sin(a),y+d*Math.cos(a),r*.42,r*.28,-a,colors[Math.floor(k/4)])
    }
    oval(x,y,3,3,0,'#ffce69')
  }
}
