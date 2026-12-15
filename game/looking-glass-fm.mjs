const songs=['Snowfall on the Glass','Keyhole Boogie'];
const get=id=>document.getElementById(id);
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

export function installRadio({connect,unmute,muted}){
  const deck=get('radio'),play=get('play-song'),dial=get('tune');
  const needle=deck.querySelector('.needle i'),audio=new Audio();
  let index=0,loaded=-1,context,enabled=true,activated=false,blocked=false,failed=false;
  try{index=Number(localStorage.getItem('wh-station'))===1?1:0}catch{}
  function compact(value){
    deck.classList.toggle('compact',value);
    dial.setAttribute('aria-expanded',String(!value));
  }
  function display(){
    const running=activated&&enabled&&!failed;
    deck.classList.toggle('playing',running&&!blocked&&!muted());
    get('song').textContent=failed?'Arcade score · Retry FM':songs[index];
    play.textContent=running&&!muted()?'Ⅱ':'▶';
    play.setAttribute('aria-label',running&&!muted()?'Pause music':'Play music');
    get('radio-time').textContent=muted()?'Muted':loaded===index&&Number.isFinite(audio.duration)?
      stamp(audio.currentTime)+' / '+stamp(audio.duration):'0'+(index+1)+' / 02';
    needle.style.transform='scaleX('+(audio.currentTime/audio.duration||0)+')';
  }
  function sync(){
    if(!activated||!enabled||blocked||muted()||failed){
      audio.pause();display();return;
    }
    if(loaded!==index){
      loaded=index;
      const inline=window.__WONDERLAND_RADIO__?.[index];
      audio.src=inline?'data:audio/mpeg;base64,'+inline:'assets/radio/track'+(index+1)+'.mp3';
    }
    const current=loaded;
    audio.play().catch(e=>{
      if(e.name==='AbortError'||current!==loaded)return;
      if(e.name==='NotAllowedError')activated=false;
      else failed=true;
      display();
    });
    display();
  }
  function activate(){
    if(!context){
      const rig=connect();
      if(!rig){failed=true;display();return}
      context=rig.context;
      const gain=context.createGain();
      gain.gain.value=1.35;
      context.createMediaElementSource(audio).connect(gain).connect(rig.music);
    }
    context.resume().catch(()=>{});
    activated=true;
    sync();
  }
  function select(delta){
    index=(index+delta+songs.length)%songs.length;
    try{localStorage.setItem('wh-station',index)}catch{}
    failed=false;enabled=true;unmute();activate();
  }
  audio.ontimeupdate=display;
  audio.onended=()=>select(1);
  audio.onerror=()=>{failed=true;loaded=-1;display()};
  dial.onclick=()=>compact(!deck.classList.contains('compact'));
  get('prev-song').onclick=()=>select(-1);
  get('next-song').onclick=()=>select(1);
  play.onclick=()=>{
    enabled=!activated||!enabled||muted()||failed;
    if(failed)loaded=-1;
    failed=false;unmute();activate();
  };
  deck.addEventListener('click',e=>e.target.closest('button')?.blur());
  deck.addEventListener('keydown',e=>{if(['Enter','Space'].includes(e.code))e.stopPropagation()});
  display();
  return {
    get preview(){return activated&&enabled&&!failed},
    get fallback(){return failed&&enabled},
    sync,
    suspend(value){if(value!==blocked){blocked=value;sync()}},
    start(){
      deck.classList.add('in-game');
      compact(matchMedia('(pointer:coarse),(max-width:840px)').matches);
      activate();
    }
  };
}
