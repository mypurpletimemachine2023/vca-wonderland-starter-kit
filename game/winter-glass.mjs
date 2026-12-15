// A low-resolution foreground layer that is removed after the opening.
export function winterGlass(reducedMotion){
  const pane=document.getElementById('winter-glass');
  const canvas=pane.firstElementChild,ctx=canvas.getContext('2d');
  const frost=document.createElement('canvas'),ice=frost.getContext('2d');
  let w,h,last=0,frame,flakes=[];
  function resize(){
    const scale=Math.min(1,1280/innerWidth);
    w=canvas.width=frost.width=Math.round(innerWidth*scale);
    h=canvas.height=frost.height=Math.round(innerHeight*scale);
    // Thin branching ice crystals grow in from the edges of the pane.
    ice.strokeStyle='#ddf7ff';
    function sprig(x,y,a,len,depth){
      ice.beginPath();ice.moveTo(x,y);
      const dx=Math.cos(a)*len,dy=Math.sin(a)*len;
      ice.lineTo(x+dx,y+dy);ice.stroke();
      if(depth>0)for(let i=1;i<6;i++)for(const sign of [-1,1]){
        sprig(x+dx*i/6,y+dy*i/6,a+sign*.93,len*(.42-i*.045),depth-1);
      }
    }
    for(let i=0;i<(w+h)/13;i++){
      const edge=i%4;
      ice.globalAlpha=.13+.44*Math.random();
      sprig(edge<2?Math.random()*w:edge===2?0:w,edge<2?edge*h:Math.random()*h,
        [Math.PI/2,-Math.PI/2,0,Math.PI][edge]+Math.random()-.5,9+Math.random()*Math.min(66,h*.09),2);
    }
    flakes=Array.from({length:Math.min(270,Math.ceil(w*h/2700))},()=>({
      x:Math.random()*w,y:Math.random()*h,r:.6+Math.random()**3*3.3,phase:Math.random()*6
    }));
    paint(0);
  }
  function paint(now){
    const dt=Math.min(.09,(now-last)/1000);last=now;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#f0faff';
    for(const f of flakes){
      f.y=(f.y+dt*(21+f.r*22))%h;
      f.x=(f.x+w+dt*(8+18*Math.sin(now*.0014+f.phase)))%w;
      ctx.globalAlpha=.58+.29*Math.sin(f.phase+now*.001);
      ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();
      if(f.r>2.8){
        ctx.globalAlpha=.13;ctx.beginPath();ctx.arc(f.x,f.y,f.r*2.2,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1;ctx.drawImage(frost,0,0);
  }
  function tick(now){
    if(now-last>=33)paint(now);
    frame=requestAnimationFrame(tick);
  }
  resize();addEventListener('resize',resize);
  if(!reducedMotion)frame=requestAnimationFrame(tick);
  return ()=>{
    if(!pane.isConnected)return;
    cancelAnimationFrame(frame);removeEventListener('resize',resize);
    pane.style.opacity='0';
    setTimeout(()=>{pane.remove();canvas.width=frost.width=0;flakes=[]},reducedMotion?0:650);
  };
}
