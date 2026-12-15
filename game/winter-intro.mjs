export function createWakeup(T,scene){
 function badge(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const node=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}))
  scene.add(node);return node
 }
 const sign=badge(768,336,c=>{
  c.fillStyle='#fff0cb';c.strokeStyle='#bf862c';c.lineWidth=10
  c.beginPath();c.roundRect(8,8,752,320,33);c.fill();c.stroke()
  c.strokeStyle='#7f1233';c.lineWidth=4;c.strokeRect(26,26,716,284)
  c.textAlign='center';c.fillStyle='#981733';c.font='bold 96px Georgia';c.fillText('HALT!',384,125)
  c.font='bold 68px Georgia';c.fillText('♥',88,100);c.fillText('♥',680,100)
  c.fillStyle='#28132b';c.font='bold 54px Georgia';c.fillText('Turn around',384,200);c.fillText('Talk to the Sentinel!',384,270)
 })
 sign.scale.set(3.7,1.62,1);sign.position.set(0,1.85,-336)
 const z=badge(256,144,c=>{c.lineWidth=8;c.strokeStyle='#291230';c.fillStyle='#ffe89e'
 for(let i=0;i<3;i++){c.font='italic bold '+(44+i*19)+'px Georgia';c.strokeText('Z',22+i*65,123-i*25);c.fillText('Z',22+i*65,123-i*25)}})
 z.scale.set(1.3,.73,1)
 return (t,active,pos)=>{z.visible=active;sign.visible=active&&pos> -343;z.position.set(1.3,2.94+.09*Math.sin(t*3),-344)}
}
export function ignition(r,mute){
 if(!r||mute)return
 const {context:c,master}=r
 for(const [i,hz] of [82,164,247,330,494].entries()){
  const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.087
  o.type=i?'sine':'triangle';o.frequency.setValueAtTime(hz*.46,t);o.frequency.exponentialRampToValueAtTime(hz,t+.14)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.095,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.78)
  o.connect(g).connect(master);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.8)
 }
}
