// HUD and input are private to a single Play session, including on touch.
export function makeInterface(action){
  const ui=document.createElement('div'),events=new AbortController(),{signal}=events;
  ui.id='sample';
  ui.innerHTML=`<style>
    #sample{position:fixed;inset:0;font:600 14px/1.4 system-ui;color:#fff5d8;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}
    #sample [hidden]{display:none!important}
    #sample .panel,#sample button{border:1px solid #e4b765;background:#19102dee;box-shadow:0 4px 20px #12041945;border-radius:12px;padding:.65em 1em}
    #sample button{font:inherit;cursor:pointer;pointer-events:auto;color:inherit;touch-action:none;min-height:44px}
    #sample button:hover,#sample button:focus-visible,#sample button:active{background:#ffdb83;color:#321735}
    #sample .task,#sample .score{position:absolute;top:14px;max-width:55%}
    #sample .task{left:14px}
    #sample .score{right:14px;color:#ffdb83}
    #sample .keys{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);white-space:nowrap}
    #sample .dialogue{position:absolute;left:50%;bottom:6%;transform:translateX(-50%);width:min(84%,450px);padding:1.35em;pointer-events:auto}
    #sample .dialogue strong{font:700 22px Georgia;color:#ffdb83}
    #sample .dialogue p{margin:.6em 0 1.1em}
    #sample .dialogue button{border-radius:7px;background:#873451;margin:2px}
    #sample .dialogue button:hover,#sample .dialogue button:focus-visible{background:#ffdb83}
    #sample nav{display:none;position:absolute;inset:auto 12px 12px;justify-content:space-between}
    #sample nav section{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
    #sample nav button{padding:0 8px;font-size:15px;min-width:46px}
    #sample nav section button:first-child{grid-column:2}
    #sample nav aside{display:flex;align-items:flex-end;gap:5px;flex-wrap:wrap;justify-content:end}
    #sample nav .retry{position:fixed;top:74px;right:14px;font-size:12px}
    @media(pointer:coarse),(max-width:620px){#sample{font-size:12px}#sample nav{display:flex}#sample .keys{display:none}#sample .score{max-width:28%;text-align:center}#sample .task{max-width:48%}}
    </style>
    <div class="panel task"></div><div class="panel score"></div>
    <div class="panel keys"></div>
    <nav><section><button data-key="KeyW" aria-label="Forward">▲</button><br>
      <button data-key="KeyA" aria-label="Left">◀</button><button data-key="KeyS" aria-label="Back">▼</button><button data-key="KeyD" aria-label="Right">▶</button></section>
      <aside><button class="retry" data-key="KeyR">Retry</button><button data-key="ShiftLeft">Run</button><button data-key="KeyF">Break</button><button data-key="KeyE">Talk</button></aside></nav>
    <div class="panel dialogue" hidden><strong></strong><p></p><div></div></div>`;
  document.body.append(ui);
  const q=s=>ui.querySelector(s),keys=new Set(),dialogue=q('.dialogue');
  const clear=()=>keys.clear();
  const alias={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'};
  function press(key,down){
    if(down&&!keys.has(key)){
      keys.add(key);action(key);
    } else if(!down)keys.delete(key);
  }
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const key=alias[e.code]||e.code;
    if(!['Space','KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','ShiftLeft','Digit1','Digit2','KeyR'].includes(key))return;
    e.preventDefault();if(!e.repeat)press(key,type==='keydown');
  },{signal});
  window.addEventListener('blur',clear,{signal});
  document.addEventListener('visibilitychange',clear,{signal});
  for(const el of ui.querySelectorAll('[data-key]')){
    el.addEventListener('pointerdown',e=>{
      el.setPointerCapture(e.pointerId);press(el.dataset.key,true);
    },{signal});
    for (const evt of ['lostpointercapture','pointercancel','pointerup'])
      el.addEventListener(evt,()=>press(el.dataset.key,false),{signal});
  }
  function set(el,text){if(el.textContent!==text)el.textContent=text}
  function say(title,line,options=[]){
    clear();
    dialogue.hidden=!title;q('nav').hidden=q('.keys').hidden=!!title;
    set(q('strong'),title||'');set(q('p'),line||'');
    const list=q('.dialogue div');list.replaceChildren();
    for(const [key,label] of options){
      const btn=document.createElement('button');btn.textContent=label;
      btn.onclick=()=>action(key);list.append(btn);
    }
  }
  const down=k=>Number(keys.has(k));
  return {
    say,
    read:()=>({forward:down('KeyW')-down('KeyS'),strafe:down('KeyD')-down('KeyA'),
      sprint:!!down('ShiftLeft'),drift:!!(down('ShiftLeft')||down('Space'))}),
    draw(task,score,verb,car) {
      set(q('.task'),task);set(q('.score'),score);
      set(q('[data-key=KeyE]'),verb);
      set(q('[data-key=ShiftLeft]'),car?'Drift':'Run');
      q('[data-key=KeyF]').hidden=car;
      set(q('.keys'),car?'WASD  Drive     ·     Shift  Drift     ·     E  Exit     ·     R  Retry':
        'WASD  Move     ·     Shift  Run     ·     E  '+verb+'     ·     F  Break     ·     R  Retry');
    },
    dispose(){events.abort();ui.remove()}
  };
}
