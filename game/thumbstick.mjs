// Keep the original key path independent so keyboard and action touches coexist.
export function installThumbstick(enabled){
  const axis={x:0,y:0,reset(){}};
  if(!enabled)return axis;
  const pad=document.querySelector('#touch .direction-pad');
  const style=document.createElement('style');
  style.textContent=`
    #touch .direction-pad{position:relative;display:block;align-self:end;height:clamp(100px,30vh,124px);width:138px;pointer-events:none}
    #touch .direction-pad [data-k]{display:none!important}
    #touch .direction-pad #touch-pause{position:absolute;left:0;top:0;width:40px;min-width:40px;height:40px;min-height:40px;padding:0;pointer-events:auto;z-index:2}
    #move-stick{
      position:absolute;right:0;bottom:0;width:clamp(92px,26vh,108px);aspect-ratio:1;
      border:1.5px solid #ffcf80da;box-sizing:border-box;border-radius:50%;
      background:radial-gradient(circle,#21102555 13%,#30142bb5 68%,#130c21cf);
      box-shadow:inset 0 0 0 4px #231633aa,inset 0 0 0 5px #ffdb8d66,0 2px 6px #100c2166;
      pointer-events:auto;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent;
    }
    #move-stick::before{
      content:"";position:absolute;inset:9%;border-radius:50%;
      background:repeating-conic-gradient(from -6deg,#ffe4a3 0deg 12deg,transparent 12deg 90deg);
      mask:radial-gradient(circle,transparent 58%,black 60%);pointer-events:none;
    }
    #move-stick span{
      will-change:transform;position:absolute;inset:28%;border:2px solid #ffe39f;border-radius:50%;pointer-events:none;
      box-shadow:0 3px 6px #170b21, inset 0 0 0 3px #551d38;
      background:radial-gradient(circle at 45% 19%,#d85167,#820d32 60%,#350f27);
      display:grid;place-items:center;color:#ffdf91;font:bold 22px Georgia;line-height:1;
      text-shadow:0 1px 2px #36071c;
    }
    
    body.game-paused #move-stick{visibility:hidden}
  `;
  document.head.append(style);
  const ring=document.createElement('div'),knob=document.createElement('span');
  ring.id='move-stick';ring.setAttribute('aria-label','Movement joystick');ring.setAttribute('role','group');
  knob.textContent='♥';ring.append(knob);pad.append(ring);
  const tip=document.querySelector('.touch-tip');
  if(tip)tip.textContent='Drag the left stick to walk or drive. Push up to accelerate and pull down to brake or reverse. Hold Drift while steering, then release. Tap Ⅱ to pause or retry.';
  let owner=null,cx=0,cy=0,radius=1;
  function move(event){
    if(owner!==event.pointerId)return;
    event.preventDefault();
    const dx=(event.clientX-cx)/radius,dy=(cy-event.clientY)/radius;
    const length=Math.hypot(dx,dy),scale=1/Math.max(1,length);
    knob.style.transform='translate3d('+(dx*scale*radius)+'px,'+(-dy*scale*radius)+'px,0)';
    const magnitude=Math.min(1,Math.max(0,(length-.12)/.88));
    // Soft axial dead zones keep a straight highway line without direction snapping.
    const x=Math.sign(dx)*Math.max(0,Math.abs(dx)-.10*length);
    const y=Math.sign(dy)*Math.max(0,Math.abs(dy)-.10*length);
    const response=magnitude/(Math.hypot(x,y)||1);
    axis.x=x*response;axis.y=y*response;
  }
  axis.reset=()=>{
    const id=owner;
    owner=null;axis.x=axis.y=0;knob.style.transform='';
    if(id!==null&&ring.hasPointerCapture(id))ring.releasePointerCapture(id);
  };
  ring.addEventListener('pointerdown',e=>{
    if(owner!==null||e.button!==0)return;
    const b=ring.getBoundingClientRect();
    cx=b.left+b.width/2;cy=b.top+b.height/2;radius=b.width*.31;
    owner=e.pointerId;
    try{ring.setPointerCapture(owner)}catch{/* Synthetic pointers have no capture. */}
    move(e);
  });
  ring.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    ring.addEventListener(type,e=>{if(owner===e.pointerId)axis.reset()});
  }
  for(const type of ['blur','pagehide','resize'])window.addEventListener(type,axis.reset);
  document.addEventListener('visibilitychange',axis.reset);
  return axis;
}
